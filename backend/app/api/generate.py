from fastapi import APIRouter
from app.models.schemas import GenerateRequest
from app.services.ai_client import generate_questions_from_ai
from app.db.supabase import fetch_all, insert_rows, insert_row
import json

router = APIRouter()


def check_duplicates(new_questions: list, existing_questions: list) -> list:
    """Filter out questions that are too similar to existing ones."""
    existing_texts = set()
    for q in existing_questions:
        if isinstance(q, dict) and "question_text" in q:
            # Normalize for comparison
            existing_texts.add(q["question_text"].strip().lower())

    unique = []
    for q in new_questions:
        # q is now a dict { "text": "...", "bloom": "..." }
        text = q.get("text", "")
        normalized = text.strip().lower()
        if normalized not in existing_texts:
            unique.append(q)
    return unique


@router.post("/generate")
def generate_questions(payload: GenerateRequest):
    # 1. Fetch extracted content for the selected modules
    module_texts = []
    
    # Get all modules for this subject
    subjects = fetch_all("subjects", {"name": f"eq.{payload.subject}"})
    subject_id = None
    if isinstance(subjects, list) and subjects:
        subject_id = subjects[0]["id"]
    
    if subject_id:
        # Fetch modules matching the selected names
        all_modules = fetch_all("modules", {"subject_id": f"eq.{subject_id}"})
        if isinstance(all_modules, list):
            for mod in all_modules:
                if mod["name"] in payload.modules:
                    # Fetch content for this module
                    contents = fetch_all("extracted_content", {"module_id": f"eq.{mod['id']}"})
                    if isinstance(contents, list):
                        for c in contents:
                            module_texts.append(c.get("content_text", ""))

    # 2. Combine all module content or use a fallback
    combined_text = "\n\n".join(module_texts) if module_texts else (
        f"Generate questions about {payload.subject} covering topics: {', '.join(payload.modules)}. "
        f"Include conceptual, analytical, and application-based questions."
    )
    
    # Truncate to avoid TPM (Tokens Per Minute) limits on free tier AI models
    if len(combined_text) > 5000:
        combined_text = combined_text[:5000] + "... [truncated]"

    # 3. Call AI
    print(f"\n=== DEBUG: Requested counts: Part A={payload.five_mark_questions}, Part B={payload.fifteen_mark_questions} ===")
    result = generate_questions_from_ai(
        text=combined_text,
        subject=payload.subject,
        difficulty=payload.difficulty,
        count_5_marks=payload.five_mark_questions,
        count_15_marks=payload.fifteen_mark_questions
    )
    print(f"=== DEBUG: AI returned: Part A={len(result.get('PART_A', []))}, Part B={len(result.get('PART_B', []))} ===")

    if "error" in result:
        return {
            "questions": result,
            "duplicates_removed": 0,
            "subject": payload.subject,
            "difficulty": payload.difficulty,
        }

    # 4. Duplicate Detection (best-effort, never reduce below requested count)
    duplicates_removed = 0
    if subject_id:
        existing_qs = fetch_all("generated_questions", {"subject_id": f"eq.{subject_id}"})
        if isinstance(existing_qs, list) and existing_qs:
            if "PART_A" in result:
                original_a = list(result["PART_A"])  # keep a copy
                result["PART_A"] = check_duplicates(result["PART_A"], existing_qs)
                # If filtering left us with fewer than requested, backfill from removed questions
                if len(result["PART_A"]) < payload.five_mark_questions:
                    unique_texts = {q.get("text", "").strip().lower() for q in result["PART_A"]}
                    for q in original_a:
                        if len(result["PART_A"]) >= payload.five_mark_questions:
                            break
                        if q.get("text", "").strip().lower() not in unique_texts:
                            result["PART_A"].append(q)
                            unique_texts.add(q.get("text", "").strip().lower())
                duplicates_removed += len(original_a) - len(result["PART_A"])

            if "PART_B" in result:
                original_b = list(result["PART_B"])  # keep a copy
                result["PART_B"] = check_duplicates(result["PART_B"], existing_qs)
                # If filtering left us with fewer than requested, backfill from removed questions
                if len(result["PART_B"]) < payload.fifteen_mark_questions:
                    unique_texts = {q.get("text", "").strip().lower() for q in result["PART_B"]}
                    for q in original_b:
                        if len(result["PART_B"]) >= payload.fifteen_mark_questions:
                            break
                        if q.get("text", "").strip().lower() not in unique_texts:
                            result["PART_B"].append(q)
                            unique_texts.add(q.get("text", "").strip().lower())
                duplicates_removed += len(original_b) - len(result["PART_B"])
    print(f"=== DEBUG: After duplicate filter: Part A={len(result.get('PART_A', []))}, Part B={len(result.get('PART_B', []))}, removed={duplicates_removed} ===")

    # 4b. Trim to the exact requested counts (in case AI generated more than needed)
    if "PART_A" in result:
        result["PART_A"] = result["PART_A"][:payload.five_mark_questions]
    if "PART_B" in result:
        result["PART_B"] = result["PART_B"][:payload.fifteen_mark_questions]
    print(f"=== DEBUG: Final output: Part A={len(result.get('PART_A', []))}, Part B={len(result.get('PART_B', []))} ===")


    # 5. Save new questions to DB
    if subject_id:
        questions_to_save = []
        # Get module IDs
        module_id_map = {}
        all_mods = fetch_all("modules", {"subject_id": f"eq.{subject_id}"})
        if isinstance(all_mods, list):
            for m in all_mods:
                module_id_map[m["name"]] = m["id"]
        
        first_module_id = module_id_map.get(payload.modules[0]) if payload.modules else None

        for q_obj in result.get("PART_A", []):
            questions_to_save.append({
                "subject_id": subject_id,
                "module_id": first_module_id,
                "question_text": q_obj.get("text", ""),
                "marks": 5,
                "difficulty": q_obj.get("bloom", payload.difficulty),
            })
        for q_obj in result.get("PART_B", []):
            questions_to_save.append({
                "subject_id": subject_id,
                "module_id": first_module_id,
                "question_text": q_obj.get("text", ""),
                "marks": 15,
                "difficulty": q_obj.get("bloom", payload.difficulty),
            })
        
        if questions_to_save:
            insert_rows("generated_questions", questions_to_save)

        # 6. Save generation log
        insert_row("generation_logs", {
            "subject_id": subject_id,
            "modules_included": json.dumps(payload.modules),
            "five_mark_count": payload.five_mark_questions,
            "fifteen_mark_count": payload.fifteen_mark_questions,
        })

    return {
        "questions": result,
        "duplicates_removed": duplicates_removed,
        "subject": payload.subject,
        "difficulty": payload.difficulty,
    }

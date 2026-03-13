from groq import Groq
from app.core.config import GROQ_API_KEY
import json

client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

def generate_questions_from_ai(text: str, subject: str, difficulty: str, count_5_marks: int, count_15_marks: int):
    if not client:
        return {"error": "Groq client not initialized"}
    
    # Request extra questions to account for potential duplicate filtering
    surplus_5 = max(count_5_marks + 4, int(count_5_marks * 1.5))
    surplus_15 = max(count_15_marks + 2, int(count_15_marks * 1.5))
        
    prompt = f"""
    You are an expert academic evaluator. Based on the provided syllabus/module text, 
    generate a set of unique exam questions for the subject: {subject}.
    Adhere strictly to Bloom's Taxonomy (L1 to L6).
    Current Target Difficulty level: {difficulty} (but use a mix of Bloom levels around this target).
    
    CRITICAL REQUIREMENTS - YOU MUST FOLLOW THESE EXACTLY:
    - PART_A (5 marks): You MUST generate EXACTLY {surplus_5} short-answer questions. Not less, not more. Do NOT include any bloom level or marks for Part A questions.
    - PART_B (15 marks): You MUST generate EXACTLY {surplus_15} questions. Each 15-mark question MUST have an internal choice with TWO distinct options separated by 'OR' (e.g., "A) ... OR B) ..."). Assign a Bloom Level (L1-L6) to each Part B question.
    
    IMPORTANT: The PART_A array MUST contain exactly {surplus_5} objects. The PART_B array MUST contain exactly {surplus_15} objects. Count them carefully before responding.
    
    Output format MUST be valid JSON with the following exact structure:
    {{
      "PART_A": [
        {{ "text": "Question 1 text" }},
        {{ "text": "Question 2 text" }}
      ],
      "PART_B": [
        {{ "text": "A) First option for Q1\\n\\nOR\\n\\nB) Second option for Q1", "bloom": "L3" }},
        {{ "text": "A) First option for Q2\\n\\nOR\\n\\nB) Second option for Q2", "bloom": "L4" }}
      ]
    }}
    
    Text material:
    {text}
    """

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": "You are a helpful assistant that outputs only JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.5,
            response_format={"type": "json_object"},
            max_tokens=4096,
        )
        
        response_text = completion.choices[0].message.content
        return json.loads(response_text)
    except Exception as e:
        return {"error": str(e)}

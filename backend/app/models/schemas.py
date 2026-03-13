from pydantic import BaseModel
from typing import List, Optional, Dict

class GenerateRequest(BaseModel):
    subject: str
    modules: List[str]
    five_mark_questions: int
    fifteen_mark_questions: int
    difficulty: str
    module_requirements: Optional[Dict[str, Dict[str, int]]] = None

class GenerateResponse(BaseModel):
    questions: dict

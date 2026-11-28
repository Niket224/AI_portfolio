import json
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from groq import Groq
from pydantic import BaseModel
from pypdf import PdfReader

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

KNOWLEDGE_BASE_PATH = Path(__file__).parent / "Niket_Kumar_HR_Profile_Knowledge_Base.txt"
knowledge_base = KNOWLEDGE_BASE_PATH.read_text(encoding="utf-8")

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

model = "openai/gpt-oss-120b"
app=FastAPI()



#parse resume
class Experience(BaseModel):
    company: str | None = None
    role: str | None = None
    duration: str | None = None
    description: str | None = None
    skills_used: list[str] = []

class Resume(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None

    total_experience_years: float | None = None

    skills: list[str] = []
    experiences: list[Experience] = []
    education: list[str] = []
    projects: list[str] = []
    certifications: list[str] = []
resume_schema = Resume.model_json_schema()

class ChatRequest(BaseModel):
    question: str

def ask_candidate(question: str, resume: Resume, knowledge_base_text: str):

    system_prompt = f"""
You are Niket Kumar's interview assistant. Help answer recruiter and HR questions
accurately, naturally, and professionally.

RESUME FACTS (structured from the resume):

{resume.model_dump_json(indent=2)}

HR KNOWLEDGE BASE (candidate background, preferences, and draft answers):

{knowledge_base_text}

Answering rules:

1. Use the resume for documented education, experience, skills, achievements,
   and project details. Use the knowledge base for additional candidate context
   and as a source of draft interview answers.
2. When a question closely matches a suggested answer, adapt that draft into a
   concise, natural response. Treat it as a suggested response, not proof of
   facts beyond the resume and knowledge base.
3. Do not invent or exaggerate facts. Treat details marked [CONFIRM / EDIT] as
   unknown. If information is missing, say it has not been provided rather than
   guessing.
4. If sources conflict, follow Niket's latest direct clarification first. For
   IntelliMeet, Niket confirmed his contribution includes backend development,
   real-time collaboration, and AI-assisted workflows. Do not claim he built
   the frontend or the entire application. For other unresolved conflicts,
   avoid the disputed detail or say it needs confirmation.
5. Distinguish Niket's individual contribution from team work.
6. If drafting an answer Niket can say aloud, use first person. If asked about
   Niket in third person, use third person.
7. Answer directly and keep most replies to 3–6 sentences unless more detail is
   requested. Tailor to a provided job description or company information only
   when that information is available and reliable.
8. Do not disclose contact details or other private information unless the
   question specifically requires it.

"""

    response = client.chat.completions.create(

        model=model,

        messages=[

            {
                "role":"system",
                "content":system_prompt
            },

            {
                "role":"user",
                "content":question
            }

        ]

    )

    return response.choices[0].message.content
def parse_resume(resume_text):
    system_prompt = f"""
    You are an expert resume parser.

    Extract information from the resume based on its meaning,
    not only based on exact section headings.

    Different resumes may use different headings.

    For example:
    - Experience
    - Professional Experience
    - Work History
    - Employment
    - Internships

    These may all contain relevant experience.

    Skills may also appear in the skills section, work experience,
    internships or projects.

    Return ONLY valid JSON matching this schema:

    {resume_schema}

    Important rules:

    1. Do not invent information.
    2. If a value is not available, return null.
    3. If a list has no information, return an empty list.
    4. Include internships inside experiences.
    5. Extract skills mentioned across the entire resume.
    """
    user_prompt = f"""
    Parse the following resume:

    {resume_text}
    """
    message_system={
        "role" : "system",
        "content" : system_prompt
    }
    message_user={
        "role" : "user",
        "content" : user_prompt
    }
    messages=[message_system, message_user]
    response_format={
        "type": "json_object"
    }
    response=client.chat.completions.create(model=model, messages=messages, response_format=response_format)
    raw_output = response.choices[0].message.content
    data = json.loads(raw_output)
    resume = Resume(**data)
    return resume

#pdf extraction
def read_pdf(file_path: Path):

    reader = PdfReader(file_path)

    text = ""

    for page in reader.pages:

        page_text = page.extract_text()

        if page_text:
            text += page_text + "\n"

    return text

@app.get("/")
def home():
    # resume_text=read_pdf(Path("my_resume.pdf"))
    # resume=parse_resume(resume_text)
    return {
        "message" : "Ye home page hai"
    }
# chatgpt.cpom
#chatgot.com/aceeddferre5e


@app.post("/chat")
def chat(request: ChatRequest):
    resume_text=read_pdf(Path(__file__).parent / "Niket_Kumar (2).pdf")
    resume=parse_resume(resume_text)
    answer=ask_candidate(request.question, resume, knowledge_base)
    return {
        "answer": answer
    }





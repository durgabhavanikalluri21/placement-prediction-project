"""
Resume Parser Utility
Extracts structured data (skills, education, experience, CGPA) from PDF/DOCX resumes.
"""
import re
import json

# ── PDF text extraction ──────────────────────────────────────────────────────
def _extract_text_pdf(path: str) -> str:
    try:
        import pdfplumber
        with pdfplumber.open(path) as pdf:
            return "\n".join(page.extract_text() or '' for page in pdf.pages)
    except Exception:
        return ""

# ── DOCX text extraction ─────────────────────────────────────────────────────
def _extract_text_docx(path: str) -> str:
    try:
        from docx import Document
        doc = Document(path)
        return "\n".join(p.text for p in doc.paragraphs)
    except Exception:
        return ""

# ── Skill keyword dictionary ─────────────────────────────────────────────────
SKILL_KEYWORDS = [
    "python", "java", "c++", "c#", "javascript", "typescript", "react", "angular",
    "vue", "node.js", "django", "flask", "spring boot", "sql", "mysql", "postgresql",
    "mongodb", "redis", "aws", "azure", "gcp", "docker", "kubernetes", "git",
    "machine learning", "deep learning", "tensorflow", "pytorch", "scikit-learn",
    "data analysis", "pandas", "numpy", "tableau", "power bi", "linux", "rest api",
    "graphql", "html", "css", "tailwind", "figma", "spark", "hadoop",
]

EDUCATION_PATTERNS = {
    'PhD':    r'\b(ph\.?d|doctorate)\b',
    'M.Tech': r'\b(m\.?tech|m\.?e\.?|master of technology)\b',
    'M.Sc':   r'\b(m\.?sc|master of science)\b',
    'MBA':    r'\b(mba|master of business)\b',
    'B.Tech': r'\b(b\.?tech|b\.?e\.?|bachelor of technology|bachelor of engineering)\b',
    'B.Sc':   r'\b(b\.?sc|bachelor of science)\b',
    'Diploma':r'\b(diploma)\b',
}

def _extract_skills(text: str) -> list:
    text_lower = text.lower()
    return [s for s in SKILL_KEYWORDS if s in text_lower]

def _extract_education(text: str) -> str:
    text_lower = text.lower()
    for level, pattern in EDUCATION_PATTERNS.items():
        if re.search(pattern, text_lower, re.IGNORECASE):
            return level
    return "Unknown"

def _extract_cgpa(text: str) -> float:
    match = re.search(r'(?:cgpa|gpa|score)[^\d]*(\d+\.?\d*)', text, re.IGNORECASE)
    if match:
        val = float(match.group(1))
        return val if val <= 10.0 else val / 10.0
    return 0.0

def _extract_experience(text: str) -> float:
    match = re.search(r'(\d+\.?\d*)\s*(?:\+)?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)', text, re.IGNORECASE)
    return float(match.group(1)) if match else 0.0

def _extract_certifications(text: str) -> list:
    cert_pattern = re.compile(
        r'(?:certified|certification|certificate)[^\n]*|'
        r'aws\s+(?:certified|solutions architect|developer)[^\n]*|'
        r'google\s+(?:certified|professional cloud)[^\n]*|'
        r'microsoft\s+(?:certified|azure)[^\n]*',
        re.IGNORECASE
    )
    return list({m.strip() for m in cert_pattern.findall(text)})[:10]

# ── Public API ────────────────────────────────────────────────────────────────
def parse_resume(path: str) -> dict:
    """
    Parse a resume file (PDF or DOCX) and return structured data.
    Returns a dict with keys: skills, education_level, cgpa, experience_years, certifications.
    """
    path_lower = path.lower()
    if path_lower.endswith('.pdf'):
        text = _extract_text_pdf(path)
    elif path_lower.endswith(('.docx', '.doc')):
        text = _extract_text_docx(path)
    else:
        text = ""

    return {
        'skills':           _extract_skills(text),
        'education_level':  _extract_education(text),
        'cgpa':             _extract_cgpa(text),
        'experience_years': _extract_experience(text),
        'certifications':   _extract_certifications(text),
        'raw_text_length':  len(text),
    }

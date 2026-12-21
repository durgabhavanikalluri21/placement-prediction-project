# 🎓 Job Role Based Placement Prediction System

A full-stack AI-powered placement prediction platform built with **Flask (Python)** backend and **React** frontend.

---

## 📦 Project Structure

```
placement_prediction/
├── backend/
│   ├── app.py                    ← Flask application entry point
│   ├── requirements.txt
│   ├── models/
│   │   └── db.py                 ← SQLAlchemy ORM models
│   ├── routes/
│   │   ├── auth.py               ← Module 1: Register / Login
│   │   ├── resume.py             ← Module 1: Resume upload & profile
│   │   ├── prediction.py         ← Module 2+3: Role selection & ML prediction
│   │   ├── skill_gap.py          ← Module 4: Skill gap analysis
│   │   ├── resources.py          ← Module 5: Resources + quizzes
│   │   ├── chatbot.py            ← Module 6: Mock interview chatbot
│   │   └── dashboard.py          ← Module 7: Dashboard & feedback
│   ├── ml/
│   │   └── predictor.py          ← ML prediction engine (heuristic + RF-ready)
│   └── utils/
│       └── resume_parser.py      ← PDF/DOCX resume text extraction
│
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx               ← Router + private routes
        ├── index.js
        ├── context/
        │   └── AuthContext.jsx   ← JWT auth state management
        ├── components/
        │   └── Navbar.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Profile.jsx       ← Module 1
            ├── Prediction.jsx    ← Module 2 + 3
            ├── SkillGap.jsx      ← Module 4
            ├── Resources.jsx     ← Module 5
            ├── MockInterview.jsx ← Module 6
            └── Dashboard.jsx     ← Module 7
```

---

## 🚀 Setup & Run

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Optional: set env vars
export JWT_SECRET_KEY="change-me-in-production"
export DATABASE_URL="sqlite:///placement.db"   # or PostgreSQL URL

python app.py
# Runs on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm start
# Runs on http://localhost:3000
# Proxy to backend is set in package.json
```

---

## 🔌 API Endpoints

| Module | Method | Endpoint | Description |
|--------|--------|----------|-------------|
| 1 | POST | `/api/auth/register` | Register new user |
| 1 | POST | `/api/auth/login` | Login & get JWT |
| 1 | POST | `/api/resume/upload` | Upload resume (PDF/DOCX) |
| 1 | GET/PUT | `/api/resume/profile` | Get / update user profile |
| 2 | GET | `/api/prediction/roles` | List all job roles |
| 3 | POST | `/api/prediction/predict` | Predict eligibility & probability |
| 3 | GET | `/api/prediction/history` | Past predictions |
| 4 | POST | `/api/skill-gap/analyze` | Skill gap analysis + recommendations |
| 5 | GET | `/api/resources/learning` | Learning resources by role |
| 5 | GET | `/api/resources/interview-questions` | Interview questions by role |
| 5 | GET | `/api/resources/quiz/<type>` | Get quiz questions |
| 5 | POST | `/api/resources/quiz/submit` | Submit quiz & get score |
| 6 | POST | `/api/chatbot/start` | Start mock interview |
| 6 | POST | `/api/chatbot/respond` | Send answer, receive feedback + next question |
| 7 | GET | `/api/dashboard/summary` | Full dashboard data |
| 7 | GET | `/api/dashboard/feedback` | Personalised improvement tips |

---

## 🧠 Module Descriptions

| # | Module | What It Does |
|---|--------|-------------|
| 1 | User Profile & Resume Upload | Register/login, upload PDF/DOCX resume, auto-extract skills |
| 2 | Job Role Selection | Choose from 10 pre-defined roles |
| 3 | Eligibility & Probability | ML heuristic scores eligibility (≥40% = eligible) |
| 4 | Skill Gap Analysis | Compares user skills vs required, recommends courses |
| 5 | Learning Resources & Quizzes | Role-specific links + aptitude/reasoning/soft-skills quizzes |
| 6 | Mock Interview Chatbot | AI chatbot simulates interviewer, gives per-answer feedback |
| 7 | Dashboard & Feedback | Charts, history, personalised improvement tips |

---

## 🔐 Authentication

All protected routes require `Authorization: Bearer <token>` header.
JWT tokens are stored in `localStorage` on the frontend.

---

## 🗄️ Database

SQLite by default (file: `backend/placement.db`).
Switch to PostgreSQL by setting `DATABASE_URL=postgresql://user:pass@host/db`.

Tables: `users`, `user_profiles`, `predictions`, `quiz_scores`

---

## 🧪 Upgrading the ML Model

Replace the heuristic in `ml/predictor.py → predict()` with a trained scikit-learn model:

```python
import joblib
model = joblib.load('ml/placement_model.pkl')
features = _encode_profile(profile, job_role).reshape(1, -1)
prob = model.predict_proba(features)[0][1] * 100
```

Train on a real placement dataset (e.g., from Kaggle) with features:
`skill_match, skill_count, education_level, cgpa, experience_years, certifications`.

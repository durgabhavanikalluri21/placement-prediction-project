from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    id            = db.Column(db.Integer, primary_key=True)
    name          = db.Column(db.String(100), nullable=False)
    email         = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    profile    = db.relationship('UserProfile', backref='user', uselist=False, cascade='all, delete')
    predictions = db.relationship('Prediction', backref='user', lazy=True, cascade='all, delete')
    quiz_scores = db.relationship('QuizScore', backref='user', lazy=True, cascade='all, delete')

class UserProfile(db.Model):
    __tablename__ = 'user_profiles'
    id              = db.Column(db.Integer, primary_key=True)
    user_id         = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    resume_path     = db.Column(db.String(300))
    skills          = db.Column(db.Text)          # JSON array stored as text
    projects        = db.Column(db.Text)
    experience_years= db.Column(db.Float, default=0)
    education_level = db.Column(db.String(50))    # e.g., "B.Tech", "M.Tech"
    cgpa            = db.Column(db.Float)
    certifications  = db.Column(db.Text)          # JSON array
    updated_at      = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Prediction(db.Model):
    __tablename__ = 'predictions'
    id              = db.Column(db.Integer, primary_key=True)
    user_id         = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    job_role        = db.Column(db.String(100), nullable=False)
    is_eligible     = db.Column(db.Boolean)
    probability     = db.Column(db.Float)         # 0.0 – 1.0
    missing_skills  = db.Column(db.Text)          # JSON array
    recommendations = db.Column(db.Text)          # JSON array
    created_at      = db.Column(db.DateTime, default=datetime.utcnow)

class QuizScore(db.Model):
    __tablename__ = 'quiz_scores'
    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    quiz_type  = db.Column(db.String(50))         # 'aptitude', 'reasoning', 'soft_skills'
    score      = db.Column(db.Integer)
    total      = db.Column(db.Integer)
    job_role   = db.Column(db.String(100))
    taken_at   = db.Column(db.DateTime, default=datetime.utcnow)

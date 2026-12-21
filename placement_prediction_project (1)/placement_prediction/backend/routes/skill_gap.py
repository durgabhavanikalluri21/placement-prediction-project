import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db import UserProfile
from ml.predictor import get_required_skills, ROLE_REQUIRED_SKILLS

skill_gap_bp = Blueprint('skill_gap', __name__)

# Curated learning resources per skill
SKILL_RESOURCES = {
    "python":           {"course": "Python for Everybody – Coursera", "url": "https://www.coursera.org/specializations/python"},
    "machine learning": {"course": "ML Specialization – Andrew Ng", "url": "https://www.coursera.org/specializations/machine-learning-introduction"},
    "deep learning":    {"course": "Deep Learning Specialization", "url": "https://www.coursera.org/specializations/deep-learning"},
    "react":            {"course": "React – The Complete Guide (Udemy)", "url": "https://www.udemy.com/course/react-the-complete-guide-incl-redux/"},
    "sql":              {"course": "SQL for Data Science – Coursera", "url": "https://www.coursera.org/learn/sql-for-data-science"},
    "docker":           {"course": "Docker Mastery – Udemy", "url": "https://www.udemy.com/course/docker-mastery/"},
    "aws":              {"course": "AWS Certified Solutions Architect", "url": "https://aws.amazon.com/certification/certified-solutions-architect-associate/"},
    "kubernetes":       {"course": "Kubernetes for Beginners – KodeKloud", "url": "https://kodekloud.com/courses/kubernetes-for-the-absolute-beginners/"},
    "tensorflow":       {"course": "TensorFlow Developer Certificate", "url": "https://www.tensorflow.org/certificate"},
    "data analysis":    {"course": "Data Analyst Nanodegree – Udacity", "url": "https://www.udacity.com/course/data-analyst-nanodegree--nd002"},
    "javascript":       {"course": "JavaScript – The Complete Guide", "url": "https://www.udemy.com/course/javascript-the-complete-guide-2020-beginner-advanced/"},
    "node.js":          {"course": "Node.js Complete Guide – Udemy", "url": "https://www.udemy.com/course/nodejs-the-complete-guide/"},
    "default":          {"course": "Search on Coursera / Udemy", "url": "https://www.coursera.org"},
}

def _get_resource(skill: str) -> dict:
    return SKILL_RESOURCES.get(skill.lower(), SKILL_RESOURCES["default"])


@skill_gap_bp.route('/analyze', methods=['POST'])
@jwt_required()
def analyze():
    user_id  = int(get_jwt_identity())
    data     = request.get_json()
    job_role = data.get('job_role', '').strip()

    if not job_role:
        return jsonify({'error': 'job_role required.'}), 400

    profile = UserProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        return jsonify({'error': 'Profile not found.'}), 404

    user_skills  = set(s.lower() for s in json.loads(profile.skills or '[]'))
    required     = set(get_required_skills(job_role))
    missing      = list(required - user_skills)
    matched      = list(required & user_skills)

    gap_details = []
    for skill in missing:
        res = _get_resource(skill)
        gap_details.append({
            'skill':   skill,
            'priority': 'High' if skill in required else 'Medium',
            'course':  res['course'],
            'url':     res['url'],
        })

    return jsonify({
        'job_role':       job_role,
        'required_skills': list(required),
        'matched_skills': matched,
        'missing_skills': gap_details,
        'match_percent':  round(len(matched) / max(len(required), 1) * 100, 1),
    }), 200

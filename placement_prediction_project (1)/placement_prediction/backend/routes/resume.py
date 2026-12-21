import os, json
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models.db import db, UserProfile
from utils.resume_parser import parse_resume

resume_bp = Blueprint('resume', __name__)
ALLOWED_EXTENSIONS = {'pdf', 'docx', 'doc'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@resume_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_resume():
    user_id = int(get_jwt_identity())
    if 'resume' not in request.files:
        return jsonify({'error': 'No file provided.'}), 400

    file = request.files['resume']
    if not allowed_file(file.filename):
        return jsonify({'error': 'Only PDF/DOCX files allowed.'}), 400

    filename = secure_filename(f"user_{user_id}_{file.filename}")
    path     = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
    file.save(path)

    extracted = parse_resume(path)     # returns dict with skills, education, experience…

    profile = UserProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        profile = UserProfile(user_id=user_id)
        db.session.add(profile)

    profile.resume_path      = path
    profile.skills           = json.dumps(extracted.get('skills', []))
    profile.experience_years = extracted.get('experience_years', 0)
    profile.education_level  = extracted.get('education_level', '')
    profile.cgpa             = extracted.get('cgpa', 0.0)
    profile.certifications   = json.dumps(extracted.get('certifications', []))
    db.session.commit()

    return jsonify({'message': 'Resume uploaded successfully.', 'extracted': extracted}), 200


@resume_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    profile = UserProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        return jsonify({'error': 'Profile not found.'}), 404
    return jsonify({
        'skills':           json.loads(profile.skills or '[]'),
        'experience_years': profile.experience_years,
        'education_level':  profile.education_level,
        'cgpa':             profile.cgpa,
        'certifications':   json.loads(profile.certifications or '[]'),
    }), 200


@resume_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    data    = request.get_json()
    profile = UserProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        profile = UserProfile(user_id=user_id)
        db.session.add(profile)

    profile.skills           = json.dumps(data.get('skills', []))
    profile.experience_years = data.get('experience_years', 0)
    profile.education_level  = data.get('education_level', '')
    profile.cgpa             = data.get('cgpa', 0.0)
    profile.certifications   = json.dumps(data.get('certifications', []))
    db.session.commit()
    return jsonify({'message': 'Profile updated successfully.'}), 200

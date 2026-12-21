import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db import db, UserProfile, Prediction
from ml.predictor import predict, get_all_roles, get_model_info, retrain

prediction_bp = Blueprint('prediction', __name__)


# ── Module 2 – Job Role Listing ───────────────────────────────────────────────
@prediction_bp.route('/roles', methods=['GET'])
def list_roles():
    return jsonify({'roles': get_all_roles()}), 200


# ── Module 3 – Predict Eligibility & Probability ─────────────────────────────
@prediction_bp.route('/predict', methods=['POST'])
@jwt_required()
def predict_role():
    """
    Runs Decision Tree, Random Forest, Gaussian Naive Bayes, KNN, and
    an ensemble VotingClassifier, plus a GBR probability regressor.

    Returns per-model breakdown alongside the final ensemble result.
    """
    user_id  = int(get_jwt_identity())
    data     = request.get_json()
    job_role = data.get('job_role', '').strip()

    if not job_role:
        return jsonify({'error': 'job_role is required.'}), 400

    profile = UserProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        return jsonify({'error': 'Please complete your profile first.'}), 404

    profile_dict = {
        'skills':           profile.skills,
        'education_level':  profile.education_level,
        'cgpa':             profile.cgpa,
        'experience_years': profile.experience_years,
        'certifications':   profile.certifications,
    }

    result = predict(profile_dict, job_role)

    # Persist best (ensemble) result
    pred = Prediction(
        user_id         = user_id,
        job_role        = job_role,
        is_eligible     = result['is_eligible'],
        probability     = result['probability'],
        missing_skills  = json.dumps(result['missing_skills']),
        recommendations = json.dumps([]),
    )
    db.session.add(pred)
    db.session.commit()

    result['prediction_id'] = pred.id
    return jsonify(result), 200


# ── Model Performance Info ────────────────────────────────────────────────────
@prediction_bp.route('/model-info', methods=['GET'])
def model_info():
    """
    Returns accuracy, cross-validation scores, confusion matrix, and
    classification report for all 4 classifiers + ensemble.
    """
    return jsonify(get_model_info()), 200


# ── Retrain ───────────────────────────────────────────────────────────────────
@prediction_bp.route('/retrain', methods=['POST'])
@jwt_required()
def retrain_models():
    """Force re-training of all models (admin use)."""
    retrain()
    return jsonify({'message': 'All models retrained successfully.'}), 200


# ── History ───────────────────────────────────────────────────────────────────
@prediction_bp.route('/history', methods=['GET'])
@jwt_required()
def prediction_history():
    user_id = int(get_jwt_identity())
    preds   = Prediction.query.filter_by(user_id=user_id).order_by(Prediction.created_at.desc()).all()
    return jsonify([{
        'id':          p.id,
        'job_role':    p.job_role,
        'is_eligible': p.is_eligible,
        'probability': p.probability,
        'created_at':  p.created_at.isoformat(),
    } for p in preds]), 200

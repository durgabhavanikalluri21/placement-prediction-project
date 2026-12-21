import json
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db import db, User, UserProfile, Prediction, QuizScore

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/summary', methods=['GET'])
@jwt_required()
def summary():
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)
    profile = UserProfile.query.filter_by(user_id=user_id).first()
    preds   = Prediction.query.filter_by(user_id=user_id).order_by(Prediction.created_at.desc()).all()
    scores  = QuizScore.query.filter_by(user_id=user_id).order_by(QuizScore.taken_at.desc()).all()

    latest_pred = preds[0] if preds else None

    quiz_summary = []
    for s in scores[:10]:
        quiz_summary.append({
            'quiz_type':  s.quiz_type,
            'score':      s.score,
            'total':      s.total,
            'percentage': round(s.score / max(s.total, 1) * 100, 1),
            'job_role':   s.job_role,
            'taken_at':   s.taken_at.isoformat(),
        })

    pred_history = [{
        'job_role':    p.job_role,
        'probability': p.probability,
        'is_eligible': p.is_eligible,
        'created_at':  p.created_at.isoformat(),
    } for p in preds[:5]]

    profile_completeness = 0
    if profile:
        checks = [
            bool(profile.skills and json.loads(profile.skills)),
            bool(profile.education_level),
            bool(profile.cgpa),
            bool(profile.experience_years is not None),
            bool(profile.resume_path),
        ]
        profile_completeness = int(sum(checks) / len(checks) * 100)

    return jsonify({
        'user': {
            'name':  user.name if user else '',
            'email': user.email if user else '',
        },
        'profile_completeness': profile_completeness,
        'latest_prediction': {
            'job_role':    latest_pred.job_role        if latest_pred else None,
            'probability': latest_pred.probability     if latest_pred else None,
            'is_eligible': latest_pred.is_eligible     if latest_pred else None,
            'missing_skills': json.loads(latest_pred.missing_skills or '[]') if latest_pred else [],
        },
        'prediction_history': pred_history,
        'quiz_scores':         quiz_summary,
        'total_predictions':   len(preds),
        'total_quizzes':       len(scores),
    }), 200


@dashboard_bp.route('/feedback', methods=['GET'])
@jwt_required()
def feedback():
    """Generate personalised feedback based on all user data."""
    user_id = int(get_jwt_identity())
    profile = UserProfile.query.filter_by(user_id=user_id).first()
    preds   = Prediction.query.filter_by(user_id=user_id).order_by(Prediction.created_at.desc()).all()
    scores  = QuizScore.query.filter_by(user_id=user_id).all()

    tips = []

    # Profile completeness
    if not profile or not profile.resume_path:
        tips.append("📄 Upload your resume to unlock AI-powered skill extraction.")
    if profile and (not profile.skills or profile.skills == '[]'):
        tips.append("🛠️  Add your skills to get accurate job probability predictions.")

    # Latest prediction
    if preds:
        latest = preds[0]
        prob   = latest.probability or 0
        if prob < 40:
            tips.append(f"📉 Your probability for {latest.job_role} is {prob}%. Focus on the missing skills listed in your skill gap report.")
        elif prob < 70:
            tips.append(f"📈 You're at {prob}% for {latest.job_role}. A few more skills could push you above 70%!")
        else:
            tips.append(f"🌟 Great job! You have a {prob}% probability for {latest.job_role}. Keep sharpening your interview skills.")

    # Quiz scores
    if scores:
        avg = sum(s.score / max(s.total, 1) for s in scores) / len(scores) * 100
        if avg < 50:
            tips.append("📚 Your quiz average is below 50%. Revise aptitude and reasoning topics regularly.")
        elif avg < 75:
            tips.append("🎯 Good quiz performance! Try timed practice to improve speed.")
        else:
            tips.append("🏆 Excellent quiz scores! You're well-prepared for aptitude rounds.")
    else:
        tips.append("📝 Take the aptitude, reasoning, and soft-skills quizzes to assess your readiness.")

    if not tips:
        tips.append("✅ Everything looks good! Keep practising mock interviews to stay sharp.")

    return jsonify({'tips': tips}), 200

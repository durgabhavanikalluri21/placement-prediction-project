from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import random

chatbot_bp = Blueprint('chatbot', __name__)

# ── Role-specific question banks ─────────────────────────────────────────────
QUESTION_BANK = {
    "Data Scientist": [
        "Can you explain the bias-variance tradeoff with an example?",
        "Walk me through how you would approach a classification problem.",
        "How do you handle imbalanced datasets?",
        "What is gradient descent and how does it work?",
        "Explain precision, recall, and F1-score.",
        "Have you worked on any real-world ML projects? Tell me about one.",
        "What is feature engineering?",
    ],
    "Web Developer": [
        "Explain the lifecycle of a React component.",
        "How would you optimize a slow-loading web page?",
        "What is the difference between authentication and authorization?",
        "Tell me about a challenging bug you fixed.",
        "How do you ensure responsive design across devices?",
        "Explain how the event loop works in JavaScript.",
    ],
    "Backend Developer": [
        "Design a URL shortener system.",
        "How would you handle 1 million concurrent database reads?",
        "Explain database normalization.",
        "What caching strategies have you used?",
        "How do you write unit tests for your code?",
        "Describe the SOLID principles.",
    ],
    "DevOps Engineer": [
        "Walk me through setting up a CI/CD pipeline.",
        "How would you troubleshoot a production outage?",
        "Explain how Kubernetes handles pod scheduling.",
        "What monitoring tools have you used?",
        "How do you manage secrets in a Kubernetes cluster?",
    ],
}

FOLLOW_UPS = [
    "Can you elaborate more on that?",
    "Interesting! Could you give a concrete example?",
    "How did you measure the success of that approach?",
    "What challenges did you face and how did you overcome them?",
    "If you could do it differently, what would you change?",
    "That's a great point. Can you connect it to a real project?",
]

FEEDBACK_TEMPLATES = {
    "good": [
        "Great answer! You covered the key points well.",
        "Excellent explanation — very clear and concise.",
        "Good response! You demonstrated solid understanding.",
    ],
    "average": [
        "Decent answer. Try to include a concrete example next time.",
        "You covered the basics. Consider going deeper into the technical details.",
        "Good start! Mentioning real-world experience would strengthen your answer.",
    ],
    "short": [
        "Your answer was a bit brief. Try to expand with more detail.",
        "Good point, but interviewers usually expect more depth.",
        "Consider structuring your answer using the STAR method.",
    ],
}


def _assess_answer(answer: str) -> dict:
    word_count = len(answer.split())
    if word_count >= 50:
        quality = "good"
    elif word_count >= 20:
        quality = "average"
    else:
        quality = "short"
    return {"quality": quality, "feedback": random.choice(FEEDBACK_TEMPLATES[quality])}


def _get_next_question(job_role: str, asked: list) -> str:
    bank    = QUESTION_BANK.get(job_role, QUESTION_BANK["Backend Developer"])
    remaining = [q for q in bank if q not in asked]
    if remaining:
        return random.choice(remaining)
    return "Thank you! That concludes our mock interview. You did great — review the feedback to improve further."


@chatbot_bp.route('/start', methods=['POST'])
@jwt_required()
def start_interview():
    data     = request.get_json()
    job_role = data.get('job_role', 'Backend Developer')
    bank     = QUESTION_BANK.get(job_role, QUESTION_BANK["Backend Developer"])
    question = random.choice(bank)
    return jsonify({
        'message': f"Welcome to your mock interview for the {job_role} role! I'll ask you a few questions to help you practice. Let's begin.",
        'question': question,
        'question_number': 1,
    }), 200


@chatbot_bp.route('/respond', methods=['POST'])
@jwt_required()
def respond():
    data          = request.get_json()
    job_role      = data.get('job_role', 'Backend Developer')
    user_answer   = data.get('answer', '').strip()
    asked_questions = data.get('asked_questions', [])
    question_number = data.get('question_number', 1)

    if not user_answer:
        return jsonify({'error': 'Answer is required.'}), 400

    assessment    = _assess_answer(user_answer)
    next_question = _get_next_question(job_role, asked_questions)
    done          = "concludes" in next_question

    response = {
        'feedback':        assessment['feedback'],
        'quality':         assessment['quality'],
        'next_question':   next_question if not done else None,
        'question_number': question_number + 1 if not done else question_number,
        'done':            done,
    }
    if done:
        response['closing_message'] = next_question
    return jsonify(response), 200

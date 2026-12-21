from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from routes.auth import auth_bp
from routes.resume import resume_bp
from routes.prediction import prediction_bp
from routes.skill_gap import skill_gap_bp
from routes.resources import resources_bp
from routes.chatbot import chatbot_bp
from routes.dashboard import dashboard_bp
from models.db import db
import os

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///placement.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

db.init_app(app)
JWTManager(app)

# Register Blueprints (one per module)
app.register_blueprint(auth_bp,       url_prefix='/api/auth')
app.register_blueprint(resume_bp,     url_prefix='/api/resume')
app.register_blueprint(prediction_bp, url_prefix='/api/prediction')
app.register_blueprint(skill_gap_bp,  url_prefix='/api/skill-gap')
app.register_blueprint(resources_bp,  url_prefix='/api/resources')
app.register_blueprint(chatbot_bp,    url_prefix='/api/chatbot')
app.register_blueprint(dashboard_bp,  url_prefix='/api/dashboard')

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True, port=5000)

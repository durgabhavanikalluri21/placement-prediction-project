"""
ML Predictor – Job Role Based Placement Prediction System
==========================================================
Trains on the REAL dataset: placement_dataset.csv (5000 records)

Columns used:
  ssc_percentage, hsc_percentage, degree_percentage, cgpa,
  entrance_exam_score, technical_skill_score, soft_skill_score,
  internship_count, live_projects, work_experience_months,
  certifications, attendance_percentage, backlogs,
  gender (encoded), extracurricular_activities (encoded)

Target:
  placement_status  (0 = Not Placed, 1 = Placed)

Models:
  1. Decision Tree         (DecisionTreeClassifier)
  2. Random Forest         (RandomForestClassifier)
  3. Gaussian Naive Bayes  (GaussianNB)
  4. K-Nearest Neighbours  (KNeighborsClassifier)
  5. Ensemble              (VotingClassifier – soft vote of all 4)
  6. Probability Regressor (GradientBoostingRegressor → salary proxy → 0-100 score)
"""

import os, json, joblib
import numpy as np
import pandas as pd
from sklearn.tree          import DecisionTreeClassifier
from sklearn.ensemble      import RandomForestClassifier, GradientBoostingRegressor, VotingClassifier
from sklearn.naive_bayes   import GaussianNB
from sklearn.neighbors     import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline      import Pipeline
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics       import (classification_report, accuracy_score,
                                   confusion_matrix, mean_absolute_error)

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE_DIR    = os.path.dirname(__file__)
DATASET     = os.path.join(BASE_DIR, 'placement_dataset.csv')
MODELS_DIR  = os.path.join(BASE_DIR, 'saved_models')
os.makedirs(MODELS_DIR, exist_ok=True)

DT_PATH     = os.path.join(MODELS_DIR, 'decision_tree.pkl')
RF_PATH     = os.path.join(MODELS_DIR, 'random_forest.pkl')
GNB_PATH    = os.path.join(MODELS_DIR, 'gaussian_nb.pkl')
KNN_PATH    = os.path.join(MODELS_DIR, 'knn.pkl')
ENS_PATH    = os.path.join(MODELS_DIR, 'ensemble.pkl')
REG_PATH    = os.path.join(MODELS_DIR, 'probability_reg.pkl')
META_PATH   = os.path.join(MODELS_DIR, 'model_meta.json')

# ── Feature columns (from dataset) ───────────────────────────────────────────
FEATURE_COLS = [
    'ssc_percentage', 'hsc_percentage', 'degree_percentage', 'cgpa',
    'entrance_exam_score', 'technical_skill_score', 'soft_skill_score',
    'internship_count', 'live_projects', 'work_experience_months',
    'certifications', 'attendance_percentage', 'backlogs',
    'gender_encoded', 'extracurricular_encoded'
]

TARGET_COL = 'placement_status'

# ── Role → required skills (kept for skill-gap module) ───────────────────────
ROLE_REQUIRED_SKILLS = {
    "Data Scientist": [
        "python","machine learning","deep learning","tensorflow","pytorch",
        "scikit-learn","data analysis","pandas","numpy","sql"
    ],
    "Web Developer": [
        "javascript","react","html","css","node.js","rest api","git","sql"
    ],
    "Backend Developer": [
        "python","java","django","flask","spring boot","sql","rest api",
        "docker","git","postgresql"
    ],
    "DevOps Engineer": [
        "docker","kubernetes","aws","linux","git","python","ci/cd","terraform"
    ],
    "Data Analyst": [
        "python","sql","pandas","numpy","tableau","power bi","data analysis","excel"
    ],
    "Machine Learning Engineer": [
        "python","machine learning","deep learning","tensorflow","pytorch",
        "scikit-learn","docker","sql","git"
    ],
    "Cloud Engineer": [
        "aws","azure","gcp","docker","kubernetes","linux","python","networking"
    ],
    "Full Stack Developer": [
        "javascript","react","node.js","html","css","sql","rest api","git","python"
    ],
    "Android Developer": [
        "java","kotlin","android sdk","rest api","sql","git","xml"
    ],
    "UI/UX Designer": [
        "figma","html","css","javascript","user research","prototyping","adobe xd"
    ],
}

ALL_ROLES = sorted(ROLE_REQUIRED_SKILLS.keys())


# ── Load & Preprocess Dataset ─────────────────────────────────────────────────
def load_dataset():
    df = pd.read_csv(DATASET)

    # Encode categorical columns
    df['gender_encoded']           = (df['gender'] == 'Male').astype(int)
    df['extracurricular_encoded']  = (df['extracurricular_activities'] == 'Yes').astype(int)

    X = df[FEATURE_COLS].values.astype(np.float32)
    y = df[TARGET_COL].values.astype(int)

    # Also keep salary for regressor (convert to 0-100 probability proxy)
    salary_max = df['salary_package_lpa'].max()
    y_prob = np.where(
        df['placement_status'] == 1,
        50 + (df['salary_package_lpa'] / salary_max) * 49,   # placed: 50–99%
        df[FEATURE_COLS[0:8]].mean(axis=1) / df[FEATURE_COLS[0:8]].max().max() * 39  # not placed: 0–39%
    ).astype(np.float32)

    return X, y, y_prob, df


# ── Feature Extraction from User Profile ─────────────────────────────────────
def extract_features(profile: dict, job_role: str) -> np.ndarray:
    """
    Maps a user profile dict → 15-feature vector matching the dataset columns.
    Profile keys (from UserProfile model):
      cgpa, experience_years, education_level, skills, certifications
    Extra quiz/profile fields are inferred from available data.
    """
    import json as _json

    cgpa       = float(profile.get('cgpa') or 0)
    exp_months = float(profile.get('experience_years') or 0) * 12
    skills     = _json.loads(profile.get('skills') or '[]')
    certs      = len(_json.loads(profile.get('certifications') or '[]'))

    # Map education level → degree/hsc/ssc percentage proxies
    edu_map = {
        'PhD': (90, 88, 86), 'M.Tech': (85, 82, 80), 'M.Sc': (82, 80, 78),
        'MBA': (80, 78, 75), 'B.Tech': (75, 72, 70), 'B.Sc': (72, 70, 68),
        'Diploma': (65, 62, 60), 'Unknown': (60, 58, 56),
    }
    edu = profile.get('education_level', 'Unknown')
    degree_pct, hsc_pct, ssc_pct = edu_map.get(edu, (60, 58, 56))

    # Skill-based scores
    required      = set(ROLE_REQUIRED_SKILLS.get(job_role, []))
    user_skills   = set(s.lower() for s in skills)
    skill_match   = len(user_skills & required) / max(len(required), 1)
    tech_score    = int(skill_match * 100)
    soft_score    = min(60 + len(skills) * 2, 100)
    entrance_score= int(cgpa * 9)
    internships   = min(int(exp_months / 6), 5)
    live_projects = min(len(skills) // 3, 5)
    attendance    = 80
    backlogs      = max(0, 3 - int(cgpa / 3))
    gender_enc    = 0   # neutral default
    extra_enc     = 1 if len(skills) > 5 else 0

    feats = [
        ssc_pct, hsc_pct, degree_pct, cgpa,
        entrance_score, tech_score, soft_score,
        internships, live_projects, exp_months,
        certs, attendance, backlogs,
        gender_enc, extra_enc
    ]
    return np.array(feats, dtype=np.float32)


# ── Build Model Pipelines ─────────────────────────────────────────────────────
def _build_models():
    dt = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', DecisionTreeClassifier(
            max_depth=8, min_samples_split=20,
            min_samples_leaf=10, criterion='gini',
            class_weight='balanced', random_state=42
        ))
    ])
    rf = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', RandomForestClassifier(
            n_estimators=300, max_depth=10,
            min_samples_leaf=5, class_weight='balanced',
            random_state=42, n_jobs=-1
        ))
    ])
    gnb = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', GaussianNB(var_smoothing=1e-8))
    ])
    knn = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', KNeighborsClassifier(
            n_neighbors=7, metric='euclidean', weights='distance'
        ))
    ])
    ensemble = Pipeline([
        ('scaler', StandardScaler()),
        ('clf', VotingClassifier(
            estimators=[
                ('dt',  DecisionTreeClassifier(max_depth=8, min_samples_leaf=10,
                                               class_weight='balanced', random_state=42)),
                ('rf',  RandomForestClassifier(n_estimators=300, max_depth=10,
                                               min_samples_leaf=5, class_weight='balanced',
                                               random_state=42, n_jobs=-1)),
                ('gnb', GaussianNB(var_smoothing=1e-8)),
                ('knn', KNeighborsClassifier(n_neighbors=7, weights='distance')),
            ],
            voting='soft'
        ))
    ])
    reg = Pipeline([
        ('scaler', StandardScaler()),
        ('gbr', GradientBoostingRegressor(
            n_estimators=300, learning_rate=0.05,
            max_depth=5, subsample=0.8, random_state=42
        ))
    ])
    return dt, rf, gnb, knn, ensemble, reg


# ── Train & Save ──────────────────────────────────────────────────────────────
def train_and_save():
    print("[ML] Loading real dataset…")
    X, y, y_prob, df = load_dataset()
    print(f"[ML] Dataset: {X.shape[0]} records, {X.shape[1]} features")
    print(f"[ML] Placed: {y.sum()} | Not Placed: {(y==0).sum()}")

    X_tr, X_te, yc_tr, yc_te, yr_tr, yr_te = train_test_split(
        X, y, y_prob, test_size=0.20, random_state=42, stratify=y
    )

    dt, rf, gnb, knn, ensemble, reg = _build_models()
    meta = {'models': {}, 'feature_names': FEATURE_COLS, 'dataset_size': int(X.shape[0])}

    for name, model, path in [
        ('Decision Tree',        dt,       DT_PATH),
        ('Random Forest',        rf,       RF_PATH),
        ('Gaussian Naive Bayes', gnb,      GNB_PATH),
        ('KNN',                  knn,      KNN_PATH),
        ('Ensemble (Voting)',     ensemble, ENS_PATH),
    ]:
        print(f"[ML] Training {name}…")
        model.fit(X_tr, yc_tr)
        y_pred    = model.predict(X_te)
        acc       = accuracy_score(yc_te, y_pred)
        cv_scores = cross_val_score(model, X, y, cv=5, scoring='accuracy', n_jobs=-1)
        cm        = confusion_matrix(yc_te, y_pred).tolist()
        report    = classification_report(yc_te, y_pred,
                                          target_names=['Not Placed', 'Placed'],
                                          output_dict=True)
        print(f"  → Accuracy: {acc:.4f} | CV: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
        joblib.dump(model, path)
        meta['models'][name] = {
            'test_accuracy':           round(acc, 4),
            'cv_mean':                 round(float(cv_scores.mean()), 4),
            'cv_std':                  round(float(cv_scores.std()), 4),
            'confusion_matrix':        cm,
            'classification_report':   report,
        }

    # Probability regressor
    print("[ML] Training GradientBoosting Probability Regressor…")
    reg.fit(X_tr, yr_tr)
    yr_pred = reg.predict(X_te)
    mae     = mean_absolute_error(yr_te, yr_pred)
    print(f"  → MAE: {mae:.2f}%")
    joblib.dump(reg, REG_PATH)
    meta['probability_regressor'] = {'mae': round(mae, 2)}

    # Feature importances from RF
    rf_clf = rf.named_steps['clf']
    meta['feature_importances'] = dict(zip(FEATURE_COLS, rf_clf.feature_importances_.tolist()))

    with open(META_PATH, 'w') as f:
        json.dump(meta, f, indent=2)

    print("[ML] ✅ All models trained on real dataset and saved.")
    return dt, rf, gnb, knn, ensemble, reg, meta


# ── Load or Train ─────────────────────────────────────────────────────────────
def _load_or_train():
    paths = [DT_PATH, RF_PATH, GNB_PATH, KNN_PATH, ENS_PATH, REG_PATH]
    if all(os.path.exists(p) for p in paths):
        print("[ML] Loading pre-trained models from disk…")
        dt  = joblib.load(DT_PATH)
        rf  = joblib.load(RF_PATH)
        gnb = joblib.load(GNB_PATH)
        knn = joblib.load(KNN_PATH)
        ens = joblib.load(ENS_PATH)
        reg = joblib.load(REG_PATH)
        meta = json.load(open(META_PATH)) if os.path.exists(META_PATH) else {}
        return dt, rf, gnb, knn, ens, reg, meta
    return train_and_save()

_dt, _rf, _gnb, _knn, _ens, _reg, _meta = _load_or_train()


# ── Public Predict API ────────────────────────────────────────────────────────
def predict(profile: dict, job_role: str) -> dict:
    """
    Predict placement eligibility and probability for a user profile + job role.
    Returns per-model breakdown + ensemble final result.
    """
    if job_role not in ROLE_REQUIRED_SKILLS:
        return {
            'is_eligible': False, 'probability': 0.0, 'confidence': 0.0,
            'skill_match_pct': 0.0, 'missing_skills': [], 'per_model': {},
            'feature_importances': {}
        }

    import json as _json
    feats = extract_features(profile, job_role).reshape(1, -1)

    # Individual model predictions
    per_model = {}
    for label, model in [
        ('Decision Tree',        _dt),
        ('Random Forest',        _rf),
        ('Gaussian Naive Bayes', _gnb),
        ('KNN',                  _knn),
    ]:
        pred  = int(model.predict(feats)[0])
        proba = model.predict_proba(feats)[0]
        per_model[label] = {
            'eligible':          bool(pred),
            'confidence':        round(float(proba.max()) * 100, 1),
            'prob_eligible':     round(float(proba[1]) * 100, 1),
            'prob_not_eligible': round(float(proba[0]) * 100, 1),
        }

    # Ensemble
    ens_pred  = int(_ens.predict(feats)[0])
    ens_proba = _ens.predict_proba(feats)[0]

    # Probability score
    probability = float(np.clip(_reg.predict(feats)[0], 0, 99))
    probability = round(probability, 2)

    # Skill gap
    user_skills = set(s.lower() for s in _json.loads(profile.get('skills') or '[]'))
    required    = set(ROLE_REQUIRED_SKILLS.get(job_role, []))
    missing     = list(required - user_skills)
    match_pct   = round(len(required & user_skills) / max(len(required), 1) * 100, 1)

    return {
        'is_eligible':         bool(ens_pred),
        'probability':         probability,
        'confidence':          round(float(ens_proba.max()) * 100, 1),
        'skill_match_pct':     match_pct,
        'missing_skills':      missing,
        'per_model':           per_model,
        'feature_importances': _meta.get('feature_importances', {}),
    }


def get_model_info() -> dict:
    return _meta

def retrain():
    global _dt, _rf, _gnb, _knn, _ens, _reg, _meta
    # Delete saved models to force retrain
    for p in [DT_PATH, RF_PATH, GNB_PATH, KNN_PATH, ENS_PATH, REG_PATH]:
        if os.path.exists(p):
            os.remove(p)
    _dt, _rf, _gnb, _knn, _ens, _reg, _meta = train_and_save()
    return True

def get_all_roles() -> list:
    return ALL_ROLES

def get_required_skills(job_role: str) -> list:
    return ROLE_REQUIRED_SKILLS.get(job_role, [])

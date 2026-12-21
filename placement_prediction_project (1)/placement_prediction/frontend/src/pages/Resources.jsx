import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';

const card  = { background: '#fff', borderRadius: 12, padding: 28, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: 24 };
const btn   = { padding: '10px 22px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' };
const tab   = (active) => ({ padding: '9px 22px', background: active ? '#1e3a5f' : '#f3f4f6', color: active ? '#fff' : '#374151', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 14 });

const JOB_ROLES   = ["Data Scientist","Web Developer","Backend Developer","DevOps Engineer","Data Analyst","Machine Learning Engineer","Cloud Engineer","Full Stack Developer"];
const QUIZ_TYPES  = ['aptitude', 'reasoning', 'soft_skills'];
const TYPE_LABEL  = { aptitude: '🔢 Aptitude', reasoning: '🧩 Reasoning', soft_skills: '🤝 Soft Skills' };
const TYPE_DESC   = {
  aptitude:   '30-question bank · 10 random questions per attempt · Topics: percentages, time & work, speed, interest, ratios',
  reasoning:  '30-question bank · 10 random questions per attempt · Topics: series, coding, analogies, syllogisms, directions',
  soft_skills:'15-question bank · 10 random questions per attempt · Topics: communication, teamwork, leadership, EQ',
};

export default function Resources() {
  const location = useLocation();
  const params   = new URLSearchParams(location.search);

  const [activeTab,    setActiveTab]    = useState('learning');
  const [role,         setRole]         = useState(params.get('role') || 'Data Scientist');
  const [resources,    setResources]    = useState([]);
  const [questions,    setQuestions]    = useState([]);

  // Quiz state
  const [quizType,     setQuizType]     = useState('aptitude');
  const [quizData,     setQuizData]     = useState([]);       // {q, options}[]
  const [questionKeys, setQuestionKeys] = useState([]);       // question texts for grading
  const [answers,      setAnswers]      = useState({});       // { index: selectedOption }
  const [quizResult,   setQuizResult]   = useState(null);     // { score, total, percentage, details }
  const [submitted,    setSubmitted]    = useState(false);
  const [loadingQuiz,  setLoadingQuiz]  = useState(false);

  useEffect(() => { loadLearning(); loadInterview(); }, [role]);

  const loadLearning  = async () => {
    try { const r = await axios.get(`/api/resources/learning?job_role=${encodeURIComponent(role)}`); setResources(r.data.resources); } catch {}
  };
  const loadInterview = async () => {
    try { const r = await axios.get(`/api/resources/interview-questions?job_role=${encodeURIComponent(role)}`); setQuestions(r.data.questions); } catch {}
  };

  // Load quiz — called on tab open or Retry
  const loadQuiz = useCallback(async (type) => {
    setLoadingQuiz(true);
    setQuizData([]);
    setAnswers({});
    setQuizResult(null);
    setSubmitted(false);
    try {
      const r = await axios.get(`/api/resources/quiz/${type}`);
      setQuizData(r.data.questions);
      setQuestionKeys(r.data.question_keys);
    } catch {}
    setLoadingQuiz(false);
  }, []);

  // Auto-load when quiz tab becomes active or quiz type changes
  useEffect(() => {
    if (activeTab === 'quiz') loadQuiz(quizType);
  }, [activeTab, quizType]);

  const submitQuiz = async () => {
    const ans = quizData.map((_, i) => answers[i] || '');
    try {
      const r = await axios.post('/api/resources/quiz/submit', {
        quiz_type:     quizType,
        answers:       ans,
        question_keys: questionKeys,
        job_role:      role,
      });
      setQuizResult(r.data);
      setSubmitted(true);
    } catch {}
  };

  const retryQuiz = () => loadQuiz(quizType);

  const typeColor = { Course: '#dbeafe', Documentation: '#dcfce7', Practice: '#fef9c3', Blog: '#fce7f3', GitHub: '#f3e8ff', Tutorial: '#e0f2fe', Roadmap: '#fff7ed' };
  const textColor = { Course: '#1d4ed8', Documentation: '#166534', Practice: '#92400e', Blog: '#9d174d', GitHub: '#6b21a8', Tutorial: '#0369a1', Roadmap: '#c2410c' };

  const answeredCount = Object.keys(answers).length;
  const allAnswered   = answeredCount === quizData.length && quizData.length > 0;

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 8 }}>📚 Learning Resources & Interview Prep</h2>
      <p style={{ color: '#6b7280', marginBottom: 20 }}>Role-specific resources, interview questions, and randomised quizzes.</p>

      {/* Role selector */}
      <div style={{ ...card, display: 'flex', gap: 16, alignItems: 'center' }}>
        <label style={{ fontWeight: 600, color: '#374151' }}>Job Role:</label>
        <select style={{ padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 }} value={role} onChange={e => setRole(e.target.value)}>
          {JOB_ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
      </div>

      {/* Main Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {['learning', 'interview', 'quiz'].map(t => (
          <button key={t} style={tab(activeTab === t)} onClick={() => setActiveTab(t)}>
            {t === 'learning' ? '📘 Resources' : t === 'interview' ? '💬 Interview Q&A' : '📝 Quizzes'}
          </button>
        ))}
      </div>

      {/* ── Learning Resources ──────────────────────────────────────────────── */}
      {activeTab === 'learning' && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Resources for {role}</h3>
          {resources.length === 0
            ? <p style={{ color: '#9ca3af' }}>No resources found.</p>
            : resources.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: i < resources.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                <div>
                  <span style={{ background: typeColor[r.type] || '#f3f4f6', color: textColor[r.type] || '#374151', borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 600, marginRight: 10 }}>{r.type}</span>
                  <span style={{ fontWeight: 600, color: '#1e3a5f' }}>{r.title}</span>
                </div>
                <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ padding: '7px 16px', background: '#0891b2', color: '#fff', borderRadius: 7, fontSize: 13, textDecoration: 'none', fontWeight: 600 }}>Open →</a>
              </div>
            ))
          }
        </div>
      )}

      {/* ── Interview Questions ─────────────────────────────────────────────── */}
      {activeTab === 'interview' && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Interview Questions – {role}</h3>
          {questions.map((q, i) => (
            <div key={i} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: i < questions.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
              <div style={{ background: '#1e3a5f', color: '#fff', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
              <p style={{ margin: 0, color: '#374151', lineHeight: 1.6 }}>{q}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Quiz ───────────────────────────────────────────────────────────── */}
      {activeTab === 'quiz' && (
        <div>
          {/* Quiz type tabs */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            {QUIZ_TYPES.map(t => (
              <button key={t} style={tab(quizType === t)} onClick={() => setQuizType(t)}>{TYPE_LABEL[t]}</button>
            ))}
          </div>

          {/* Quiz info banner */}
          <div style={{ ...card, background: '#f0f9ff', border: '1px solid #bae6fd', padding: '14px 20px', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: 700, color: '#0369a1' }}>{TYPE_LABEL[quizType]}</span>
                <span style={{ color: '#64748b', fontSize: 13, marginLeft: 10 }}>{TYPE_DESC[quizType]}</span>
              </div>
              {!loadingQuiz && (
                <button onClick={retryQuiz} style={{ ...btn, background: '#0891b2', padding: '7px 16px', fontSize: 13 }}>
                  🔄 New Questions
                </button>
              )}
            </div>
          </div>

          {/* Score result */}
          {quizResult && (
            <div style={{ ...card, background: quizResult.percentage >= 70 ? '#dcfce7' : quizResult.percentage >= 50 ? '#fef9c3' : '#fee2e2', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ color: quizResult.percentage >= 70 ? '#166534' : quizResult.percentage >= 50 ? '#92400e' : '#dc2626', marginBottom: 4 }}>
                    {quizResult.percentage >= 70 ? '🏆 Excellent!' : quizResult.percentage >= 50 ? '📈 Good Effort!' : '📚 Keep Practising!'}
                  </h3>
                  <p style={{ fontSize: 15, margin: 0 }}>
                    You scored <strong>{quizResult.score}/{quizResult.total}</strong> &nbsp;·&nbsp; <strong>{quizResult.percentage}%</strong>
                  </p>
                </div>
                <button onClick={retryQuiz} style={{ ...btn, background: '#1e3a5f' }}>🔄 Try Again (New Questions)</button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loadingQuiz && (
            <div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>⏳ Loading questions…</div>
          )}

          {/* Questions */}
          {!loadingQuiz && quizData.length > 0 && (
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ color: '#1e3a5f', margin: 0 }}>{TYPE_LABEL[quizType]} — 10 Questions</h3>
                {!submitted && (
                  <span style={{ fontSize: 13, color: '#6b7280' }}>
                    Answered: <strong style={{ color: '#1e3a5f' }}>{answeredCount}</strong> / {quizData.length}
                  </span>
                )}
              </div>

              {quizData.map((q, i) => {
                const detail     = submitted && quizResult?.details?.[i];
                const userAns    = answers[i];
                const correctAns = detail?.correct;

                return (
                  <div key={i} style={{
                    marginBottom: 28,
                    padding: 16,
                    borderRadius: 10,
                    background: submitted
                      ? (detail?.is_correct ? '#f0fdf4' : '#fef2f2')
                      : '#fafafa',
                    border: submitted
                      ? `1px solid ${detail?.is_correct ? '#86efac' : '#fca5a5'}`
                      : '1px solid #e5e7eb',
                  }}>
                    {/* Question */}
                    <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                      <div style={{
                        background: submitted
                          ? (detail?.is_correct ? '#22c55e' : '#ef4444')
                          : '#1e3a5f',
                        color: '#fff', borderRadius: '50%',
                        width: 28, height: 28, display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0,
                      }}>{i + 1}</div>
                      <p style={{ margin: 0, fontWeight: 600, color: '#1e293b', lineHeight: 1.6 }}>{q.q}</p>
                    </div>

                    {/* Options */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, paddingLeft: 40 }}>
                      {q.options.map(opt => {
                        let bg    = '#fff';
                        let border = '#e5e7eb';
                        let color  = '#374151';

                        if (submitted) {
                          if (opt === correctAns) { bg = '#dcfce7'; border = '#22c55e'; color = '#166534'; }
                          else if (opt === userAns && opt !== correctAns) { bg = '#fee2e2'; border = '#ef4444'; color = '#dc2626'; }
                        } else if (answers[i] === opt) {
                          bg = '#eff6ff'; border = '#1e3a5f'; color = '#1e3a5f';
                        }

                        return (
                          <label key={opt} style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '10px 14px', borderRadius: 8,
                            border: `2px solid ${border}`,
                            background: bg, color,
                            cursor: submitted ? 'default' : 'pointer',
                            fontSize: 14, fontWeight: opt === correctAns && submitted ? 700 : 400,
                          }}>
                            <input
                              type="radio"
                              name={`q${i}`}
                              value={opt}
                              checked={answers[i] === opt}
                              onChange={() => !submitted && setAnswers(a => ({ ...a, [i]: opt }))}
                              disabled={submitted}
                            />
                            {opt}
                            {submitted && opt === correctAns && <span style={{ marginLeft: 'auto' }}>✅</span>}
                            {submitted && opt === userAns && opt !== correctAns && <span style={{ marginLeft: 'auto' }}>❌</span>}
                          </label>
                        );
                      })}
                    </div>

                    {/* Show correct answer if wrong */}
                    {submitted && !detail?.is_correct && (
                      <div style={{ marginTop: 10, paddingLeft: 40, fontSize: 13, color: '#166534', fontWeight: 600 }}>
                        ✅ Correct Answer: {correctAns}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Submit / Retry */}
              {!submitted ? (
                <div style={{ marginTop: 8 }}>
                  <button
                    style={{ ...btn, opacity: allAnswered ? 1 : 0.5 }}
                    onClick={submitQuiz}
                    disabled={!allAnswered}
                  >
                    ✅ Submit Quiz
                  </button>
                  {!allAnswered && (
                    <span style={{ marginLeft: 14, fontSize: 13, color: '#6b7280' }}>
                      Please answer all {quizData.length} questions to submit.
                    </span>
                  )}
                </div>
              ) : (
                <button style={{ ...btn, background: '#0891b2', marginTop: 8 }} onClick={retryQuiz}>
                  🔄 Try Again with New Questions
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const card = { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: 20 };
const btn  = { padding: '9px 20px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' };

function StatCard({ icon, label, value, color = '#1e3a5f' }) {
  return (
    <div style={{ ...card, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ fontSize: 36 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
        <div style={{ fontSize: 13, color: '#6b7280' }}>{label}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data,    setData]    = useState(null);
  const [tips,    setTips]    = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      axios.get('/api/dashboard/summary'),
      axios.get('/api/dashboard/feedback'),
    ]).then(([sum, fb]) => {
      setData(sum.data);
      setTips(fb.data.tips);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Loading dashboard…</div>;
  if (!data)   return <div style={{ padding: 40, textAlign: 'center', color: '#dc2626' }}>Failed to load dashboard.</div>;

  const pred      = data.latest_prediction;
  const chartData = data.quiz_scores.map(s => ({ name: `${s.quiz_type} (${s.job_role?.split(' ')[0]})`, score: s.percentage }));
  const probColor = (p) => p >= 70 ? '#22c55e' : p >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 4 }}>👋 Welcome back, {data.user.name}!</h2>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Here's your placement readiness summary.</p>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard icon="📊" label="Total Predictions"    value={data.total_predictions} />
        <StatCard icon="📝" label="Quizzes Taken"        value={data.total_quizzes} />
        <StatCard icon="⚙️"  label="Profile Complete"    value={`${data.profile_completeness}%`} color={data.profile_completeness === 100 ? '#22c55e' : '#f59e0b'} />
        <StatCard icon="🎯" label="Latest Probability"   value={pred?.probability != null ? `${pred.probability}%` : '—'} color={pred?.probability != null ? probColor(pred.probability) : '#9ca3af'} />
      </div>

      {/* Latest Prediction */}
      {pred?.job_role && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Latest Prediction — {pred.job_role}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
                <span style={{ color: '#6b7280' }}>Job Probability</span>
                <span style={{ fontWeight: 700, color: probColor(pred.probability) }}>{pred.probability}%</span>
              </div>
              <div style={{ background: '#e5e7eb', borderRadius: 999, height: 14, overflow: 'hidden' }}>
                <div style={{ width: `${pred.probability}%`, background: probColor(pred.probability), height: '100%', borderRadius: 999 }} />
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 22 }}>{pred.is_eligible ? '✅' : '❌'}</span>
                <span style={{ fontWeight: 600, color: pred.is_eligible ? '#166534' : '#dc2626' }}>
                  {pred.is_eligible ? 'Eligible' : 'Not Yet Eligible'}
                </span>
              </div>
            </div>
            {pred.missing_skills?.length > 0 && (
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Skills to Gain:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {pred.missing_skills.slice(0, 6).map(s => (
                    <span key={s} style={{ background: '#fef3c7', color: '#92400e', borderRadius: 20, padding: '3px 12px', fontSize: 12 }}>{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
            <button style={btn} onClick={() => navigate('/predict')}>🔍 New Prediction</button>
            <button style={{ ...btn, background: '#0891b2' }} onClick={() => navigate(`/skill-gap?role=${encodeURIComponent(pred.job_role)}`)}>📊 Skill Gap</button>
          </div>
        </div>
      )}

      {/* Prediction History Chart */}
      {data.prediction_history.length > 1 && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Prediction History</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.prediction_history.slice().reverse()}>
              <XAxis dataKey="job_role" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={v => [`${v}%`, 'Probability']} />
              <Bar dataKey="probability" radius={[4, 4, 0, 0]}>
                {data.prediction_history.slice().reverse().map((entry, i) => (
                  <Cell key={i} fill={probColor(entry.probability)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quiz Scores Chart */}
      {chartData.length > 0 && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Quiz Performance</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={v => [`${v}%`, 'Score']} />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.score >= 70 ? '#22c55e' : entry.score >= 50 ? '#f59e0b' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Feedback Tips */}
      {tips.length > 0 && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 14 }}>💡 Personalised Feedback</h3>
          {tips.map((tip, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: i < tips.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
              <div style={{ fontSize: 18 }}></div>
              <p style={{ margin: 0, color: '#374151', lineHeight: 1.6, fontSize: 14 }}>{tip}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      {!pred?.job_role && (
        <div style={{ ...card, background: 'linear-gradient(135deg, #1e3a5f, #0891b2)', color: '#fff', textAlign: 'center' }}>
          <h3 style={{ marginBottom: 8 }}>Get Started</h3>
          <p style={{ opacity: 0.85, marginBottom: 16, fontSize: 14 }}>Complete your profile and run your first prediction to see personalised insights here.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button style={{ ...btn, background: '#fff', color: '#1e3a5f' }} onClick={() => navigate('/profile')}>📋 Build Profile</button>
            <button style={{ ...btn, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)' }} onClick={() => navigate('/predict')}>🎯 Start Predicting</button>
          </div>
        </div>
      )}
    </div>
  );
}

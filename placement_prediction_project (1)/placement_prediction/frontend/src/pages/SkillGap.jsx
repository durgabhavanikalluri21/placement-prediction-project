import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';

const card   = { background: '#fff', borderRadius: 12, padding: 28, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: 24 };
const btn    = { padding: '10px 24px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' };
const select = { padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, minWidth: 240 };

const JOB_ROLES = [
  "Data Scientist","Web Developer","Backend Developer","DevOps Engineer",
  "Data Analyst","Machine Learning Engineer","Cloud Engineer","Full Stack Developer",
  "Android Developer","UI/UX Designer",
];

export default function SkillGap() {
  const location      = useLocation();
  const params        = new URLSearchParams(location.search);
  const [role,   setRole]   = useState(params.get('role') || '');
  const [data,   setData]   = useState(null);
  const [loading,setLoading]= useState(false);
  const [error,  setError]  = useState('');

  useEffect(() => { if (role) analyze(); }, []); // auto-load if role param present

  const analyze = async () => {
    if (!role) return;
    setLoading(true); setError(''); setData(null);
    try {
      const r = await axios.post('/api/skill-gap/analyze', { job_role: role });
      setData(r.data);
    } catch (e) {
      setError(e.response?.data?.error || 'Analysis failed.');
    }
    setLoading(false);
  };

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 8 }}>📊 Skill Gap Analysis</h2>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Compare your skills with what top recruiters expect and get personalised improvement suggestions.</p>

      <div style={{ ...card, display: 'flex', gap: 16, alignItems: 'center' }}>
        <select style={select} value={role} onChange={e => setRole(e.target.value)}>
          <option value="">Select Job Role…</option>
          {JOB_ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
        <button style={btn} onClick={analyze} disabled={!role || loading}>{loading ? 'Analysing…' : '🔍 Analyse'}</button>
      </div>

      {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: 14, borderRadius: 8, marginBottom: 20 }}>{error}</div>}

      {data && (
        <>
          {/* Match Overview */}
          <div style={{ ...card, background: 'linear-gradient(135deg, #1e3a5f 0%, #0891b2 100%)', color: '#fff' }}>
            <h3 style={{ marginBottom: 16 }}>Match Overview – {data.job_role}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {[
                { label: 'Required Skills',  value: data.required_skills.length },
                { label: 'Skills You Have',  value: data.matched_skills.length },
                { label: 'Skills to Gain',   value: data.missing_skills.length },
              ].map(s => (
                <div key={s.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{s.value}</div>
                  <div style={{ fontSize: 13, opacity: 0.85 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                <span>Match Percentage</span><span style={{ fontWeight: 700 }}>{data.match_percent}%</span>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.25)', borderRadius: 999, height: 14 }}>
                <div style={{ width: `${data.match_percent}%`, background: '#fff', height: '100%', borderRadius: 999 }} />
              </div>
            </div>
          </div>

          {/* Matched Skills */}
          {data.matched_skills.length > 0 && (
            <div style={card}>
              <h3 style={{ color: '#166534', marginBottom: 12 }}>✅ Skills You Have</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {data.matched_skills.map(s => (
                  <span key={s} style={{ background: '#dcfce7', color: '#166534', borderRadius: 20, padding: '4px 14px', fontSize: 13 }}>{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Missing Skills with Recommendations */}
          {data.missing_skills.length > 0 && (
            <div style={card}>
              <h3 style={{ color: '#dc2626', marginBottom: 16 }}>⚠️ Skills to Gain</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data.missing_skills.map(item => (
                  <div key={item.skill} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fafafa', border: '1px solid #e5e7eb', borderRadius: 10, padding: '14px 18px' }}>
                    <div>
                      <div style={{ fontWeight: 600, color: '#1e3a5f', marginBottom: 3 }}>{item.skill}</div>
                      <div style={{ fontSize: 13, color: '#6b7280' }}>{item.course}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ background: item.priority === 'High' ? '#fee2e2' : '#fef9c3', color: item.priority === 'High' ? '#dc2626' : '#92400e', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>{item.priority}</span>
                      <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ padding: '7px 16px', background: '#0891b2', color: '#fff', borderRadius: 7, fontSize: 13, textDecoration: 'none', fontWeight: 600 }}>Learn →</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

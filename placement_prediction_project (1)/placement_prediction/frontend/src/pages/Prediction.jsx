import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';

const card  = { background: '#fff', borderRadius: 12, padding: 28, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: 24 };
const btn   = { padding: '11px 28px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const MODEL_COLORS = {
  'Decision Tree':        '#6366f1',
  'Random Forest':        '#22c55e',
  'Gaussian Naive Bayes': '#f59e0b',
  'KNN':                  '#0891b2',
  'Ensemble (Voting)':    '#1e3a5f',
};

function GaugeBar({ value }) {
  const color = value >= 70 ? '#22c55e' : value >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: '#6b7280' }}>Placement Probability</span>
        <span style={{ fontWeight: 700, color, fontSize: 22 }}>{value}%</span>
      </div>
      <div style={{ background: '#e5e7eb', borderRadius: 999, height: 20, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, background: color, height: '100%', borderRadius: 999, transition: 'width 1s ease' }} />
      </div>
    </div>
  );
}

function ModelCard({ name, data }) {
  const color  = MODEL_COLORS[name] || '#374151';
  const bgPass = data.eligible ? '#dcfce7' : '#fee2e2';
  const txtCol = data.eligible ? '#166534' : '#dc2626';
  return (
    <div style={{ background: '#fafafa', border: `2px solid ${color}`, borderRadius: 10, padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontWeight: 700, color, fontSize: 13 }}>{name}</span>
        <span style={{ background: bgPass, color: txtCol, borderRadius: 20, padding: '3px 12px', fontSize: 12, fontWeight: 700 }}>
          {data.eligible ? '✅ Eligible' : '❌ Not Eligible'}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div style={{ textAlign: 'center', background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color }}>{data.prob_eligible}%</div>
          <div style={{ fontSize: 11, color: '#6b7280' }}>Eligible Prob.</div>
        </div>
        <div style={{ textAlign: 'center', background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#6b7280' }}>{data.confidence}%</div>
          <div style={{ fontSize: 11, color: '#6b7280' }}>Confidence</div>
        </div>
      </div>
    </div>
  );
}

export default function Prediction() {
  const [roles,     setRoles]     = useState([]);
  const [selected,  setSelected]  = useState('');
  const [result,    setResult]    = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('results');
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    axios.get('/api/prediction/roles').then(r => setRoles(r.data.roles)).catch(() => {});
    axios.get('/api/prediction/model-info').then(r => setModelInfo(r.data)).catch(() => {});
  }, []);

  const predict = async () => {
    if (!selected) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const r = await axios.post('/api/prediction/predict', { job_role: selected });
      setResult(r.data);
      setActiveTab('results');
    } catch (e) {
      setError(e.response?.data?.error || 'Prediction failed. Please complete your profile first.');
    }
    setLoading(false);
  };

  // Radar chart data from feature importances
  const radarData = result?.feature_importances
    ? Object.entries(result.feature_importances).map(([k, v]) => ({
        feature: k.replace('_', ' ').replace('_norm','').replace('_ratio',''),
        importance: Math.round(v * 100),
      }))
    : [];

  // Bar chart: per-model eligible probability
  const barData = result?.per_model
    ? Object.entries(result.per_model).map(([name, d]) => ({
        name: name === 'Gaussian Naive Bayes' ? 'Naive Bayes' : name,
        probability: d.prob_eligible,
        fill: MODEL_COLORS[name] || '#374151',
      }))
    : [];

  // Model accuracy comparison from model-info
  const accuracyData = modelInfo?.models
    ? Object.entries(modelInfo.models).map(([name, d]) => ({
        name: name === 'Gaussian Naive Bayes' ? 'Naive Bayes' : name === 'Ensemble (Voting)' ? 'Ensemble' : name,
        accuracy: Math.round(d.test_accuracy * 100),
        cv: Math.round(d.cv_mean * 100),
        fill: MODEL_COLORS[name] || '#374151',
      }))
    : [];

  const tabBtn = (t, label) => (
    <button onClick={() => setActiveTab(t)} style={{
      padding: '9px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
      background: activeTab === t ? '#1e3a5f' : '#f3f4f6',
      color: activeTab === t ? '#fff' : '#374151', fontWeight: 600, fontSize: 14,
    }}>{label}</button>
  );

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 8 }}>🎯 Job Role Prediction</h2>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>
        Uses 4 ML models — Decision Tree, Random Forest, Gaussian Naive Bayes, KNN — plus a Voting Ensemble.
      </p>

      {/* Role Selection */}
      <div style={card}>
        <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Select Job Role</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          {roles.map(r => (
            <button key={r} onClick={() => setSelected(r)} style={{
              padding: '9px 18px', borderRadius: 24, border: '2px solid',
              borderColor: selected === r ? '#1e3a5f' : '#d1d5db',
              background: selected === r ? '#1e3a5f' : '#fff',
              color: selected === r ? '#fff' : '#374151',
              cursor: 'pointer', fontSize: 14, fontWeight: 500,
            }}>{r}</button>
          ))}
        </div>
        <button style={btn} onClick={predict} disabled={!selected || loading}>
          {loading ? '⏳ Analysing with 4 models…' : '🔍 Predict with ML Models'}
        </button>
      </div>

      {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: 14, borderRadius: 8, marginBottom: 20 }}>{error}</div>}

      {/* Tabs */}
      {(result || modelInfo) && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {result    && tabBtn('results',   '📊 Prediction Results')}
          {result    && tabBtn('models',    '🤖 Model Comparison')}
          {modelInfo && tabBtn('accuracy',  '📈 Model Accuracy')}
          {result    && tabBtn('importance','🔬 Feature Importance')}
        </div>
      )}

      {/* ── Tab: Results ───────────────────────────────────────────────────── */}
      {result && activeTab === 'results' && (
        <>
          {/* Ensemble result */}
          <div style={{ ...card, background: 'linear-gradient(135deg, #1e3a5f 0%, #0891b2 100%)', color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 20, marginBottom: 4 }}>Ensemble Verdict — {selected}</h3>
                <span style={{ opacity: 0.8, fontSize: 13 }}>Majority vote from all 4 classifiers</span>
              </div>
              <div style={{
                background: result.is_eligible ? '#22c55e' : '#ef4444',
                borderRadius: 30, padding: '8px 20px', fontSize: 16, fontWeight: 700,
              }}>
                {result.is_eligible ? '✅ Eligible' : '❌ Not Eligible'}
              </div>
            </div>
            <GaugeBar value={result.probability} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 16 }}>
              {[
                { label: 'Skill Match',    value: `${result.skill_match_pct}%` },
                { label: 'Ensemble Conf.', value: `${result.confidence}%` },
                { label: 'Missing Skills', value: result.missing_skills.length },
              ].map(s => (
                <div key={s.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{s.value}</div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing Skills */}
          {result.missing_skills.length > 0 && (
            <div style={card}>
              <h4 style={{ color: '#dc2626', marginBottom: 10 }}>⚠️ Missing Skills</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {result.missing_skills.map(s => (
                  <span key={s} style={{ background: '#fef3c7', color: '#92400e', borderRadius: 20, padding: '4px 14px', fontSize: 13 }}>{s}</span>
                ))}
              </div>
              <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                <button style={btn} onClick={() => navigate(`/skill-gap?role=${encodeURIComponent(selected)}`)}>📊 View Full Skill Gap</button>
                <button style={{ ...btn, background: '#0891b2' }} onClick={() => navigate(`/resources?role=${encodeURIComponent(selected)}`)}>📚 Learning Resources</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Tab: Model Comparison ──────────────────────────────────────────── */}
      {result && activeTab === 'models' && (
        <>
          <div style={{ ...card }}>
            <h3 style={{ color: '#1e3a5f', marginBottom: 20 }}>Individual Model Predictions</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {Object.entries(result.per_model).map(([name, data]) => (
                <ModelCard key={name} name={name} data={data} />
              ))}
            </div>
          </div>

          <div style={card}>
            <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Eligible Probability per Model</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={v => [`${v}%`, 'Eligible Probability']} />
                <Bar dataKey="probability" radius={[6, 6, 0, 0]}>
                  {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Comparison table */}
          <div style={card}>
            <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Model Verdict Summary</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Model','Verdict','Eligible Prob.','Confidence'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '2px solid #e5e7eb', color: '#374151', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(result.per_model).map(([name, d], i) => (
                  <tr key={name} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: MODEL_COLORS[name] }}>{name}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: d.eligible ? '#dcfce7' : '#fee2e2', color: d.eligible ? '#166534' : '#dc2626', borderRadius: 20, padding: '2px 12px', fontSize: 12, fontWeight: 700 }}>
                        {d.eligible ? 'Eligible' : 'Not Eligible'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600 }}>{d.prob_eligible}%</td>
                    <td style={{ padding: '10px 14px' }}>{d.confidence}%</td>
                  </tr>
                ))}
                <tr style={{ background: '#eff6ff', borderTop: '2px solid #1e3a5f' }}>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: '#1e3a5f' }}>Ensemble (Final)</td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{ background: result.is_eligible ? '#dcfce7' : '#fee2e2', color: result.is_eligible ? '#166534' : '#dc2626', borderRadius: 20, padding: '2px 12px', fontSize: 12, fontWeight: 700 }}>
                      {result.is_eligible ? 'Eligible' : 'Not Eligible'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: '#1e3a5f' }}>{result.probability}%</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>{result.confidence}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── Tab: Model Accuracy ────────────────────────────────────────────── */}
      {modelInfo && activeTab === 'accuracy' && (
        <>
          <div style={card}>
            <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Model Accuracy Comparison</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={accuracyData} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[70, 100]} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={v => [`${v}%`]} />
                <Legend />
                <Bar dataKey="accuracy" name="Test Accuracy" radius={[6,6,0,0]}>
                  {accuracyData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Bar>
                <Bar dataKey="cv" name="CV Mean" radius={[6,6,0,0]} fill="#94a3b8" opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={card}>
            <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Detailed Model Metrics</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Model','Test Accuracy','CV Mean','CV Std','MAE (Prob.)'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 14px', borderBottom: '2px solid #e5e7eb', color: '#374151', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(modelInfo.models || {}).map(([name, d], i) => (
                  <tr key={name} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: MODEL_COLORS[name] || '#374151' }}>{name}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: d.test_accuracy >= 0.85 ? '#166534' : d.test_accuracy >= 0.75 ? '#92400e' : '#dc2626' }}>
                      {(d.test_accuracy * 100).toFixed(2)}%
                    </td>
                    <td style={{ padding: '10px 14px' }}>{(d.cv_mean * 100).toFixed(2)}%</td>
                    <td style={{ padding: '10px 14px', color: '#6b7280' }}>±{(d.cv_std * 100).toFixed(2)}%</td>
                    <td style={{ padding: '10px 14px', color: '#6b7280' }}>{modelInfo.probability_regressor?.mae ?? '—'}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── Tab: Feature Importance ────────────────────────────────────────── */}
      {result && activeTab === 'importance' && radarData.length > 0 && (
        <div style={card}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Feature Importance (Random Forest)</h3>
          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 20 }}>
            How much each feature contributes to the eligibility decision.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="feature" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 50]} tick={{ fontSize: 10 }} />
                <Radar name="Importance" dataKey="importance" stroke="#1e3a5f" fill="#1e3a5f" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
            <div>
              {radarData.sort((a, b) => b.importance - a.importance).map(f => (
                <div key={f.feature} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
                    <span style={{ textTransform: 'capitalize', color: '#374151' }}>{f.feature}</span>
                    <span style={{ fontWeight: 700 }}>{f.importance}%</span>
                  </div>
                  <div style={{ background: '#e5e7eb', borderRadius: 999, height: 8 }}>
                    <div style={{ width: `${f.importance * 2}%`, background: '#1e3a5f', height: '100%', borderRadius: 999 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const card   = { background: '#fff', borderRadius: 12, padding: 28, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: 24 };
const label  = { display: 'block', fontWeight: 600, marginBottom: 6, color: '#374151', fontSize: 14 };
const input  = { width: '100%', padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' };
const select = { ...input };
const btn    = { padding: '10px 22px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' };
const tag    = { display: 'inline-block', background: '#dbeafe', color: '#1d4ed8', borderRadius: 20, padding: '3px 12px', fontSize: 12, margin: '3px' };

const SKILL_OPTIONS = [
  "Python","Java","C++","JavaScript","TypeScript","React","Angular","Vue","Node.js",
  "Django","Flask","Spring Boot","SQL","MySQL","PostgreSQL","MongoDB","Redis",
  "AWS","Azure","GCP","Docker","Kubernetes","Git","Machine Learning","Deep Learning",
  "TensorFlow","PyTorch","Scikit-Learn","Data Analysis","Pandas","NumPy",
  "Tableau","Power BI","Linux","REST API","GraphQL","HTML","CSS","Tailwind","Figma",
];

export default function Profile() {
  const [profile,     setProfile]     = useState({ skills: [], education_level: '', cgpa: '', experience_years: '', certifications: [] });
  const [skillInput,  setSkillInput]  = useState('');
  const [certInput,   setCertInput]   = useState('');
  const [file,        setFile]        = useState(null);
  const [msg,         setMsg]         = useState('');
  const [uploading,   setUploading]   = useState(false);

  useEffect(() => {
    axios.get('/api/resume/profile').then(r => {
      setProfile({
        skills:           r.data.skills           || [],
        education_level:  r.data.education_level  || '',
        cgpa:             r.data.cgpa             || '',
        experience_years: r.data.experience_years || '',
        certifications:   r.data.certifications   || [],
      });
    }).catch(() => {});
  }, []);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !profile.skills.includes(s)) {
      setProfile(p => ({ ...p, skills: [...p.skills, s] }));
    }
    setSkillInput('');
  };

  const removeSkill = (s) => setProfile(p => ({ ...p, skills: p.skills.filter(x => x !== s) }));

  const addCert = () => {
    const c = certInput.trim();
    if (c && !profile.certifications.includes(c)) {
      setProfile(p => ({ ...p, certifications: [...p.certifications, c] }));
    }
    setCertInput('');
  };

  const saveProfile = async () => {
    try {
      await axios.put('/api/resume/profile', profile);
      setMsg('✅ Profile saved successfully!');
    } catch { setMsg('❌ Failed to save profile.'); }
  };

  const uploadResume = async () => {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const r = await axios.post('/api/resume/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const ex = r.data.extracted;
      setProfile(p => ({
        ...p,
        skills:           ex.skills.length          ? ex.skills          : p.skills,
        education_level:  ex.education_level !== 'Unknown' ? ex.education_level : p.education_level,
        cgpa:             ex.cgpa                   || p.cgpa,
        experience_years: ex.experience_years       || p.experience_years,
      }));
      setMsg('✅ Resume uploaded & data extracted!');
    } catch { setMsg('❌ Upload failed.'); }
    setUploading(false);
  };

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 24 }}>📋 My Profile</h2>
      {msg && <div style={{ background: msg.startsWith('✅') ? '#dcfce7' : '#fee2e2', color: msg.startsWith('✅') ? '#166534' : '#dc2626', padding: 12, borderRadius: 8, marginBottom: 20, fontSize: 14 }}>{msg}</div>}

      {/* Resume Upload */}
      <div style={card}>
        <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>📄 Upload Resume</h3>
        <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 12 }}>Upload your PDF or DOCX resume to auto-extract skills, education, and experience.</p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input type="file" accept=".pdf,.docx,.doc" onChange={e => setFile(e.target.files[0])} />
          <button style={btn} onClick={uploadResume} disabled={uploading}>{uploading ? 'Uploading…' : 'Upload'}</button>
        </div>
      </div>

      {/* Academic Details */}
      <div style={card}>
        <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>🎓 Academic Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          <div>
            <label style={label}>Education Level</label>
            <select style={select} value={profile.education_level} onChange={e => setProfile(p => ({ ...p, education_level: e.target.value }))}>
              <option value="">Select…</option>
              {['B.Tech','B.Sc','M.Tech','M.Sc','MBA','PhD','Diploma'].map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label style={label}>CGPA</label>
            <input style={input} type="number" min="0" max="10" step="0.01" placeholder="e.g. 8.5" value={profile.cgpa} onChange={e => setProfile(p => ({ ...p, cgpa: e.target.value }))} />
          </div>
          <div>
            <label style={label}>Experience (years)</label>
            <input style={input} type="number" min="0" step="0.5" placeholder="e.g. 1.5" value={profile.experience_years} onChange={e => setProfile(p => ({ ...p, experience_years: e.target.value }))} />
          </div>
        </div>
      </div>

      {/* Skills */}
      <div style={card}>
        <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>🛠️ Skills</h3>
        <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
          <select style={{ ...input, flex: 1 }} value={skillInput} onChange={e => setSkillInput(e.target.value)}>
            <option value="">Select a skill…</option>
            {SKILL_OPTIONS.filter(s => !profile.skills.includes(s)).map(s => <option key={s}>{s}</option>)}
          </select>
          <input style={{ ...input, flex: 1 }} type="text" placeholder="Or type a custom skill" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSkill()} />
          <button style={btn} onClick={addSkill}>Add</button>
        </div>
        <div>{profile.skills.map(s => (
          <span key={s} style={tag}>{s} <span onClick={() => removeSkill(s)} style={{ cursor: 'pointer', marginLeft: 4, color: '#6b7280' }}>×</span></span>
        ))}</div>
      </div>

      {/* Certifications */}
      <div style={card}>
        <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>📜 Certifications</h3>
        <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
          <input style={{ ...input, flex: 1 }} type="text" placeholder="e.g. AWS Certified Solutions Architect" value={certInput} onChange={e => setCertInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCert()} />
          <button style={btn} onClick={addCert}>Add</button>
        </div>
        <div>{profile.certifications.map(c => (
          <span key={c} style={{ ...tag, background: '#fef9c3', color: '#854d0e' }}>{c} <span onClick={() => setProfile(p => ({ ...p, certifications: p.certifications.filter(x => x !== c) }))} style={{ cursor: 'pointer', marginLeft: 4, color: '#6b7280' }}>×</span></span>
        ))}</div>
      </div>

      <button style={{ ...btn, padding: '12px 36px', fontSize: 15 }} onClick={saveProfile}>💾 Save Profile</button>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const card = { maxWidth: 400, margin: '80px auto', background: '#fff', borderRadius: 12, padding: 32, boxShadow: '0 4px 20px rgba(0,0,0,0.1)' };
const inputStyle = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box', marginBottom: 14 };
const btnStyle   = { width: '100%', padding: '11px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' };

export default function Register() {
  const [form, setForm]   = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const { register }      = useAuth();
  const navigate          = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form.name, form.email, form.password);
      navigate('/profile');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    }
  };

  return (
    <div style={card}>
      <h2 style={{ textAlign: 'center', marginBottom: 24, color: '#1e3a5f' }}>Create Account</h2>
      {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: 10, borderRadius: 6, marginBottom: 14, fontSize: 13 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <input style={inputStyle} type="text"     placeholder="Full Name" value={form.name}     onChange={e => setForm({...form, name: e.target.value})}     required />
        <input style={inputStyle} type="email"    placeholder="Email"     value={form.email}    onChange={e => setForm({...form, email: e.target.value})}    required />
        <input style={inputStyle} type="password" placeholder="Password"  value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
        <button style={btnStyle} type="submit">Register</button>
      </form>
      <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>Already have an account? <Link to="/login" style={{ color: '#1e3a5f' }}>Login</Link></p>
    </div>
  );
}

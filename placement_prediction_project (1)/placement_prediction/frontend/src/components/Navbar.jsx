import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const styles = {
  nav:   { background: '#1e3a5f', padding: '0 24px', display: 'flex', alignItems: 'center', height: 56 },
  brand: { color: '#fff', fontWeight: 700, fontSize: 18, textDecoration: 'none', marginRight: 32 },
  links: { display: 'flex', gap: 20, flex: 1 },
  link:  { color: '#cbd5e1', textDecoration: 'none', fontSize: 14 },
  btn:   { background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', fontSize: 14 },
};

export default function Navbar() {
  const { token, logout } = useAuth();
  const navigate          = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>🎓 PlacementPredictor</Link>
      {token && (
        <div style={styles.links}>
          <Link to="/dashboard" style={styles.link}>Dashboard</Link>
          <Link to="/profile"   style={styles.link}>Profile</Link>
          <Link to="/predict"   style={styles.link}>Predict</Link>
          <Link to="/skill-gap" style={styles.link}>Skill Gap</Link>
          <Link to="/resources" style={styles.link}>Resources</Link>
          <Link to="/interview" style={styles.link}>Mock Interview</Link>
        </div>
      )}
      {token && <button style={styles.btn} onClick={handleLogout}>Logout</button>}
    </nav>
  );
}

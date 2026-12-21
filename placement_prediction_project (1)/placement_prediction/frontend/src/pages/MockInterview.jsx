import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const JOB_ROLES = ["Data Scientist","Web Developer","Backend Developer","DevOps Engineer","Data Analyst","Machine Learning Engineer","Full Stack Developer"];

const qualityColors = { good: '#22c55e', average: '#f59e0b', short: '#ef4444' };
const qualityBg     = { good: '#dcfce7', average: '#fef9c3', short: '#fee2e2' };

export default function MockInterview() {
  const [role,         setRole]         = useState('');
  const [started,      setStarted]      = useState(false);
  const [messages,     setMessages]     = useState([]);
  const [answer,       setAnswer]       = useState('');
  const [askedQuestions, setAsked]      = useState([]);
  const [qNumber,      setQNumber]      = useState(1);
  const [done,         setDone]         = useState(false);
  const [loading,      setLoading]      = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const startInterview = async () => {
    setLoading(true);
    try {
      const r = await axios.post('/api/chatbot/start', { job_role: role });
      setMessages([
        { type: 'bot', text: r.data.message },
        { type: 'question', text: r.data.question, number: 1 },
      ]);
      setAsked([r.data.question]);
      setStarted(true);
      setQNumber(1);
    } catch {}
    setLoading(false);
  };

  const sendAnswer = async () => {
    if (!answer.trim() || done) return;
    setLoading(true);
    const userText = answer.trim();
    setMessages(m => [...m, { type: 'user', text: userText }]);
    setAnswer('');

    try {
      const r = await axios.post('/api/chatbot/respond', {
        job_role: role, answer: userText, asked_questions: askedQuestions, question_number: qNumber,
      });

      const newMsgs = [{ type: 'feedback', text: r.data.feedback, quality: r.data.quality }];

      if (r.data.done) {
        newMsgs.push({ type: 'bot', text: r.data.closing_message });
        setDone(true);
      } else {
        newMsgs.push({ type: 'question', text: r.data.next_question, number: r.data.question_number });
        setAsked(a => [...a, r.data.next_question]);
        setQNumber(r.data.question_number);
      }
      setMessages(m => [...m, ...newMsgs]);
    } catch {}
    setLoading(false);
  };

  const reset = () => { setStarted(false); setMessages([]); setAsked([]); setQNumber(1); setDone(false); setAnswer(''); };

  const msgBubble = (m, i) => {
    if (m.type === 'user') return (
      <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <div style={{ background: '#1e3a5f', color: '#fff', borderRadius: '18px 18px 4px 18px', padding: '12px 18px', maxWidth: '65%', fontSize: 14, lineHeight: 1.6 }}>{m.text}</div>
      </div>
    );
    if (m.type === 'question') return (
      <div key={i} style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>Question {m.number}</div>
        <div style={{ background: '#f0f9ff', border: '2px solid #0891b2', borderRadius: '4px 18px 18px 18px', padding: '14px 18px', maxWidth: '70%', fontSize: 14, lineHeight: 1.6, fontWeight: 600, color: '#0c4a6e' }}>{m.text}</div>
      </div>
    );
    if (m.type === 'feedback') return (
      <div key={i} style={{ marginBottom: 12 }}>
        <div style={{ background: qualityBg[m.quality], border: `1px solid ${qualityColors[m.quality]}`, borderRadius: '4px 18px 18px 18px', padding: '10px 16px', maxWidth: '65%', fontSize: 13 }}>
          <span style={{ fontWeight: 700, color: qualityColors[m.quality] }}>
            {m.quality === 'good' ? '✅ ' : m.quality === 'average' ? '⚡ ' : '📝 '}
          </span>
          {m.text}
        </div>
      </div>
    );
    return (
      <div key={i} style={{ marginBottom: 12 }}>
        <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '4px 18px 18px 18px', padding: '12px 18px', maxWidth: '65%', fontSize: 14, lineHeight: 1.6, color: '#374151' }}>{m.text}</div>
      </div>
    );
  };

  return (
    <div>
      <h2 style={{ color: '#1e3a5f', marginBottom: 8 }}>🤖 Mock Interview Chatbot</h2>
      <p style={{ color: '#6b7280', marginBottom: 24 }}>Practise with an AI interviewer tailored to your target job role.</p>

      {!started ? (
        <div style={{ background: '#fff', borderRadius: 12, padding: 32, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', maxWidth: 480 }}>
          <h3 style={{ color: '#1e3a5f', marginBottom: 16 }}>Select Role & Begin</h3>
          <select style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, marginBottom: 16 }} value={role} onChange={e => setRole(e.target.value)}>
            <option value="">Choose a job role…</option>
            {JOB_ROLES.map(r => <option key={r}>{r}</option>)}
          </select>
          <button style={{ width: '100%', padding: 12, background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' }} onClick={startInterview} disabled={!role || loading}>
            {loading ? 'Starting…' : '🎤 Start Interview'}
          </button>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', height: 540 }}>
          {/* Header */}
          <div style={{ background: '#1e3a5f', borderRadius: '12px 12px 0 0', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ color: '#fff', fontWeight: 700 }}>🤖 AI Interviewer — {role}</div>
            <button onClick={reset} style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 14px', cursor: 'pointer', fontSize: 13 }}>New Interview</button>
          </div>

          {/* Chat area */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 20px 0 20px' }}>
            {messages.map(msgBubble)}
            {loading && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                {[0.1, 0.2, 0.3].map(d => (
                  <div key={d} style={{ width: 8, height: 8, background: '#9ca3af', borderRadius: '50%', animation: `bounce 1s infinite ${d}s` }} />
                ))}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input area */}
          {!done && (
            <div style={{ padding: 16, borderTop: '1px solid #f3f4f6', display: 'flex', gap: 10 }}>
              <textarea
                style={{ flex: 1, padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, resize: 'none', lineHeight: 1.5, fontFamily: 'inherit' }}
                rows={3}
                placeholder="Type your answer here… (Shift+Enter for new line, Enter to send)"
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAnswer(); } }}
              />
              <button onClick={sendAnswer} disabled={!answer.trim() || loading} style={{ padding: '10px 18px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', alignSelf: 'flex-end' }}>Send</button>
            </div>
          )}
          {done && (
            <div style={{ padding: 16, textAlign: 'center', borderTop: '1px solid #f3f4f6' }}>
              <button onClick={reset} style={{ padding: '10px 24px', background: '#0891b2', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}>🔄 Try Another Interview</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

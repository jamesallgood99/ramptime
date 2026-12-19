import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Icon } from './ui.jsx';
import { roleShort } from '../lib/model.js';

function Grade({ data, grade }) {
  const pass = grade.overall >= 75;
  return (
    <div className="panel grade">
      <div className="grade-top">
        <div className={`grade-score ${pass ? 'pass' : ''}`}><b>{grade.overall}</b><span>{pass ? 'Pass' : 'Pass mark 75'}</span></div>
        <p>{grade.verdict}</p>
      </div>
      <div className="role-bars">
        {data.rubric.map((r) => {
          const v = grade.scores[r.id] ?? 0;
          return (
            <div key={r.id} className="rb-row grade-row">
              <span className="rb-label">{r.label}<small>{r.what}</small></span>
              <span className="tv-bar-track"><span style={{ width: `${v}%`, background: v >= 75 ? 'var(--b)' : v >= 60 ? 'var(--mid)' : 'var(--hi)' }} /></span>
              <b className="grade-v">{v}</b>
            </div>
          );
        })}
      </div>
      <ul className="grade-notes">
        {grade.notes.map((n, i) => <li key={i} className={n.kind}><b>{n.kind === 'good' ? 'Keep' : 'Fix'}</b>{n.text}</li>)}
      </ul>
    </div>
  );
}

export default function Practice({ data, live, busy, demo, onReply, onGrade, needKey }) {
  const [sid, setSid] = useState(demo.scenario);
  const [runs, setRuns] = useState({ [demo.scenario]: { transcript: demo.transcript, grade: demo.grade, demo: true } });
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);
  const s = data.scenarios.find((x) => x.id === sid);
  const run = runs[sid] ?? { transcript: [], grade: null };
  const persona = data.personas[s.persona];
  const buyerName = s.buyer.split(',')[0];

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [run.transcript.length]);

  const send = async () => {
    const t = draft.trim();
    if (!t) return;
    if (!live) return needKey();
    const base = run.demo ? [] : run.transcript;
    const next = [...base, { role: 'rep', text: t }];
    setRuns((r) => ({ ...r, [sid]: { transcript: next, grade: null } }));
    setDraft('');
    const reply = await onReply(s, next);
    if (reply) setRuns((r) => ({ ...r, [sid]: { transcript: [...next, { role: 'buyer', text: reply }], grade: null } }));
  };
  const grade = async () => {
    if (!live) return needKey();
    const g = await onGrade(s, run.transcript);
    if (g) setRuns((r) => ({ ...r, [sid]: { ...r[sid], grade: g } }));
  };
  const reset = () => setRuns((r) => ({ ...r, [sid]: { transcript: [], grade: null } }));

  return (
    <div className="talk">
      <div className="persona-pick">
        <span className="nav-group-label" style={{ padding: '0 2px 4px' }}>Scenarios, one per role</span>
        {data.scenarios.map((x) => (
          <button key={x.id} className="persona-option" aria-pressed={x.id === sid} onClick={() => setSid(x.id)}>
            <Avatar name={x.buyer.split(',')[0]} />
            <span>
              <span className="why">{roleShort(data, x.role)} certification</span>
              <span className="name" style={{ display: 'block' }}>{x.title}</span>
              <span className="meta">{x.buyer}</span>
            </span>
          </button>
        ))}
        <p className="note" style={{ marginTop: 6 }}>Buyers are built from the Hivemind personas, so when a persona changes, the buyer changes with it. Grading uses the current curriculum.</p>
      </div>

      <div>
        <div className="chat">
          <div className="chat-head">
            <Avatar name={buyerName} size="lg" />
            <div style={{ flex: 1 }}>
              <b>{s.buyer}</b>
              <div className="meta">{s.setup}</div>
            </div>
          </div>
          <div className="pains">
            <span className="pain-pill"><b>Goal:</b> {s.goal}</span>
            {persona?.criteria.map((c, i) => <span key={c} className="pain-pill industry">{i === 0 ? 'Buys on: ' : ''}{c}</span>)}
          </div>
          <div className="msgs">
            {run.demo && <p className="note" style={{ textAlign: 'center' }}>A demo run by Priya Natarajan, SDR, graded on demo data. Add an API key to run your own.</p>}
            {run.transcript.length === 0 && <div className="empty">You're the {roleShort(data, s.role)}. Open the conversation.</div>}
            {run.transcript.map((t, i) => <div key={i} className={`msg ${t.role === 'rep' ? 'user' : 'persona'}`}>{t.text}</div>)}
            {busy && run.transcript.at(-1)?.role === 'rep' && <div className="msg persona typing">{buyerName} is typing…</div>}
            <div ref={endRef} />
          </div>
          <div className="chat-input">
            <textarea rows={2} value={draft} placeholder={live ? 'Say something to the buyer…' : 'Add your Claude API key in Settings to practice live'}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button className="btn primary" disabled={busy} onClick={send}><Icon name="send" />Send</button>
          </div>
        </div>
        <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
          <button className="btn small" onClick={reset} disabled={busy || !run.transcript.length}>Start over</button>
          <button className="btn small accent" onClick={grade} disabled={busy || run.transcript.length < 4 || run.demo}>Grade this run</button>
        </div>
        {run.grade && <div className="section"><div className="section-head"><h2>Grade</h2><p>Scored against the rubric and the current curriculum</p></div><Grade data={data} grade={run.grade} /></div>}
      </div>
    </div>
  );
}

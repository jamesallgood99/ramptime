import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Dialog, Icon } from './ui.jsx';
import { roleShort, scenariosFor, unlockText } from '../lib/model.js';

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

function TraitBars({ data, traits, small }) {
  return (
    <div className={`traits ${small ? 'small' : ''}`}>
      {data.traits.map((t) => (
        <div key={t.id} className="trait">
          <span>{t.label}</span>
          <span className="trait-track"><span style={{ width: `${traits[t.id]}%` }} /></span>
        </div>
      ))}
    </div>
  );
}

function BuyerEditor({ data, buyer, onSave, onClose }) {
  const [b, setB] = useState(() => JSON.parse(JSON.stringify(buyer)));
  const set = (k) => (e) => setB({ ...b, [k]: e.target.value });
  return (
    <Dialog title={`Personality: ${buyer.name}`} onClose={onClose} footer={<button className="btn primary" onClick={() => onSave(b)}>Save buyer</button>}>
      <div className="row">
        <label className="field" style={{ flex: 1 }}>Name<input type="text" value={b.name} onChange={set('name')} /></label>
        <label className="field" style={{ flex: 1 }}>Title<input type="text" value={b.title} onChange={set('title')} /></label>
      </div>
      <div className="row">
        <label className="field" style={{ flex: 1 }}>Company<input type="text" value={b.company} onChange={set('company')} /></label>
        <label className="field" style={{ flex: 1 }}>Hivemind persona
          <select value={b.persona} onChange={set('persona')}>{Object.entries(data.personas).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}</select>
        </label>
      </div>
      <label className="field">Situation<small>What's true about their company right now.</small><input type="text" value={b.about} onChange={set('about')} /></label>
      <div className="sliders">
        {data.traits.map((t) => (
          <label key={t.id} className="slider">
            <span className="slider-top"><b>{t.label}</b><span>{b.traits[t.id]}</span></span>
            <input type="range" min="0" max="100" step="5" value={b.traits[t.id]} onChange={(e) => setB({ ...b, traits: { ...b.traits, [t.id]: Number(e.target.value) } })} />
            <span className="slider-ends"><span>{t.low}</span><span>{t.high}</span></span>
          </label>
        ))}
      </div>
      <label className="field">Quirks<small>Habits, history and hot buttons, in plain words. The buyer plays these on every call.</small>
        <textarea rows={3} value={b.quirks} onChange={set('quirks')} />
      </label>
      <label className="field">First line<small>What they say when the call connects.</small><input type="text" value={b.opener} onChange={set('opener')} /></label>
    </Dialog>
  );
}

function LadderEditor({ data, ladder, onChange }) {
  const unlockValue = (u) => (u.cert ? `cert:${u.cert}` : `p:${u.progress ?? 0}`);
  const parse = (v) => (v.startsWith('cert:') ? { cert: v.slice(5) } : { progress: Number(v.slice(2)) });
  const set = (i, patch) => onChange(ladder.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="ladder">
      {ladder.map((l, i) => (
        <div key={l.level} className="ladder-row panel">
          <span className={`level-badge l${l.level}`}>{l.level}</span>
          <div className="ladder-main">
            <input type="text" className="ladder-name" value={l.name} onChange={(e) => set(i, { name: e.target.value })} aria-label={`Level ${l.level} name`} />
            <textarea rows={2} value={l.behavior} onChange={(e) => set(i, { behavior: e.target.value })} aria-label={`Level ${l.level} behavior`} />
          </div>
          <label className="field ladder-unlock">Unlocks
            <select value={unlockValue(l.unlock)} onChange={(e) => set(i, { unlock: parse(e.target.value) })}>
              {[0, 0.2, 0.35, 0.5, 0.6, 0.75, 0.9].map((p) => <option key={p} value={`p:${p}`}>{p ? `At ${Math.round(p * 100)}% of path` : 'From day one'}</option>)}
              <option value="cert:core">After core certification</option>
              <option value="cert:role">After role certification</option>
            </select>
          </label>
        </div>
      ))}
    </div>
  );
}

function Call({ data, ladder, buyer, scenario, level, live, busy, demo, onReply, onGrade, needKey, me }) {
  const key = `${buyer.id}|${scenario.id}|${level}`;
  const isDemo = demo && demo.buyer === buyer.id && demo.scenario === scenario.id && demo.level === level;
  const [runs, setRuns] = useState({});
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);
  const run = runs[key] ?? (isDemo ? { transcript: demo.transcript, grade: demo.grade, demo: true } : { transcript: [{ role: 'buyer', text: buyer.opener }], grade: null });
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [run.transcript.length]);
  const lvl = ladder.find((l) => l.level === level);

  const send = async () => {
    const t = draft.trim();
    if (!t) return;
    if (!live) return needKey();
    const base = run.demo ? [{ role: 'buyer', text: buyer.opener }] : run.transcript;
    const next = [...base, { role: 'rep', text: t }];
    setRuns((r) => ({ ...r, [key]: { transcript: next, grade: null } }));
    setDraft('');
    const reply = await onReply(buyer, scenario, level, next);
    if (reply) setRuns((r) => ({ ...r, [key]: { transcript: [...next, { role: 'buyer', text: reply }], grade: null } }));
  };
  const grade = async () => {
    if (!live) return needKey();
    const g = await onGrade(scenario, level, run.transcript);
    if (g) setRuns((r) => ({ ...r, [key]: { ...run, grade: g } }));
  };

  return (
    <>
      <div className="chat">
        <div className="chat-head">
          <Avatar name={buyer.name} size="lg" />
          <div style={{ flex: 1 }}>
            <b>{buyer.name}, {buyer.title} at {buyer.company}</b>
            <div className="meta">{scenario.setup}</div>
          </div>
          <span className={`level-badge l${level}`} title={lvl?.behavior}>{level}</span>
        </div>
        <div className="pains">
          <span className="pain-pill"><b>Goal:</b> {scenario.goal}</span>
          <span className="pain-pill industry"><b>Level {level}, {lvl?.name}:</b> {lvl?.behavior}</span>
        </div>
        <div className="msgs">
          {run.demo && <p className="note" style={{ textAlign: 'center' }}>A demo run by Priya Natarajan, SDR, at level {level}, graded on demo data. Add an API key to make your own calls.</p>}
          {run.transcript.map((t, i) => <div key={i} className={`msg ${t.role === 'rep' ? 'user' : 'persona'}`}>{t.text}</div>)}
          {busy && run.transcript.at(-1)?.role === 'rep' && <div className="msg persona typing">{buyer.name.split(' ')[0]} is typing…</div>}
          <div ref={endRef} />
        </div>
        <div className="chat-input">
          <textarea rows={2} value={draft} placeholder={live ? `You're ${me}. Say something to ${buyer.name.split(' ')[0]}…` : 'Add your Claude API key in Settings to run a call'}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <button className="btn primary" disabled={busy} onClick={send}><Icon name="send" />Send</button>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
        <button className="btn small" onClick={() => setRuns((r) => ({ ...r, [key]: { transcript: [{ role: 'buyer', text: buyer.opener }], grade: null } }))} disabled={busy}>Start over</button>
        <button className="btn small accent" onClick={grade} disabled={busy || run.demo || run.transcript.filter((t) => t.role === 'rep').length < 2}>End call and grade</button>
      </div>
      {run.grade && <div className="section"><div className="section-head"><h2>Grade</h2><p>Scored against the rubric and the current curriculum</p></div><Grade data={data} grade={run.grade} /></div>}
    </>
  );
}

export default function Buyers({ data, buyers, ladder, person, admin, initialBuyer, pitch, onPitchGraded, onBackToStep, live, busy, onSaveBuyer, onLadder, onReply, onGrade, needKey, unlocked }) {
  const role = person?.role;
  const preferred = role && data.scenarios.find((s) => s.role === role)?.buyer;
  const [bid, setBid] = useState(initialBuyer ?? preferred ?? data.practice_demo.buyer);
  const buyer = buyers.find((b) => b.id === bid) ?? buyers[0];
  const scenarios = useMemo(() => scenariosFor(data, buyer, role), [data, buyer, role]);
  const [sid, setSid] = useState(null);
  const scenario = scenarios.find((s) => s.id === sid) ?? scenarios[0];
  const maxLevel = Math.max(...unlocked);
  const [level, setLevel] = useState(admin ? data.practice_demo.level : maxLevel);
  const [editing, setEditing] = useState(false);
  const certScenario = role && data.certifications.find((c) => c.role === role);

  if (pitch) {
    // A persona pitch from the path: fixed buyer and level. The buyer's instructions go to the model only.
    const pb = buyers.find((b) => b.id === pitch.buyer) ?? buyers[0];
    const sc = { id: `pitch-${pitch.id}`, role: role ?? 'all', buyer: pb.id, title: pitch.title, setup: pitch.hire_brief, goal: pitch.goal, hidden: pitch.buyer_brief };
    return (
      <>
        <div className="panel level-card">
          <span className={`level-badge big l${pitch.level}`}>{pitch.level}</span>
          <div>
            <span className="eyebrow">Step {pitch.n} of your path · persona pitch</span>
            <h3>{pitch.title}</h3>
            <p className="note">Pass mark {pitch.pass}. When you end the call, it's graded and the step is marked done if you pass.</p>
          </div>
          <button className="btn small" onClick={onBackToStep}>Back to the step</button>
        </div>
        <div className="section">
          <Call key={sc.id} data={data} ladder={ladder} buyer={pb} scenario={sc} level={pitch.level} live={live} busy={busy}
            demo={null} onReply={onReply} needKey={needKey} me={person ? `${person.name.split(' ')[0]}, the new hire` : 'the rep'}
            onGrade={async (scn, lvl, transcript) => { const g = await onGrade(scn, lvl, transcript); if (g) onPitchGraded?.(g); return g; }} />
        </div>
        {!live && <p className="note section">Add a Claude API key in Settings to run the call. For the demo, you can <button className="toggle-link" onClick={() => onPitchGraded?.({ overall: pitch.pass, skipped: true })}>skip this call</button> and keep going.</p>}
      </>
    );
  }

  return (
    <>
      {!admin && (
        <div className="panel level-card">
          <span className={`level-badge big l${maxLevel}`}>{maxLevel}</span>
          <div>
            <span className="eyebrow">Your buyer difficulty</span>
            <h3>Level {maxLevel}: {ladder.find((l) => l.level === maxLevel)?.name}</h3>
            <p className="note">{maxLevel < 5 ? `Level ${maxLevel + 1} ${unlockText(ladder, maxLevel + 1).toLowerCase()}.` : 'Every level is unlocked.'} {certScenario?.roleplay ? `Your ${roleShort(data, role)} certification call has to be run at level ${certScenario.roleplay_level} or higher.` : ''}</p>
          </div>
          <div className="level-steps">
            {ladder.map((l) => <span key={l.level} className={`level-step ${unlocked.includes(l.level) ? 'on' : ''}`} title={`${l.name}: ${unlockText(ladder, l.level)}`}>{l.level}</span>)}
          </div>
        </div>
      )}

      <div className="talk section">
        <div className="persona-pick">
          <span className="nav-group-label" style={{ padding: '0 2px 4px' }}>Buyers</span>
          {buyers.map((b) => {
            const p = data.personas[b.persona];
            return (
              <button key={b.id} className="persona-option buyer-option" aria-pressed={b.id === buyer.id} onClick={() => { setBid(b.id); setSid(null); }}>
                <Avatar name={b.name} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="why">{p?.name}{preferred === b.id ? ' · your certification buyer' : ''}</span>
                  <span className="name" style={{ display: 'block' }}>{b.name}</span>
                  <span className="meta">{b.company}</span>
                  <TraitBars data={data} traits={b.traits} small />
                </span>
              </button>
            );
          })}
        </div>

        <div>
          <div className="panel buyer-profile">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className="eyebrow">{data.personas[buyer.persona]?.name} persona from Hivemind</span>
                <h3>{buyer.name}, {buyer.title}</h3>
                <p className="note">{buyer.company}: {buyer.about}</p>
              </div>
              {admin && <button className="btn small" onClick={() => setEditing(true)}><Icon name="edit" />Edit personality</button>}
            </div>
            <div className="two-col" style={{ marginTop: 12 }}>
              <TraitBars data={data} traits={buyer.traits} />
              <p className="quirks">“{buyer.quirks}”</p>
            </div>
            <div className="call-setup">
              <label className="field">Scenario
                <select value={scenario.id} onChange={(e) => setSid(e.target.value)}>
                  {scenarios.map((s) => <option key={s.id} value={s.id}>{s.open ? s.title : `${roleShort(data, s.role)} certification: ${s.title}`}</option>)}
                </select>
              </label>
              <div className="field">Difficulty
                <div className="level-pick" role="radiogroup" aria-label="Difficulty">
                  {ladder.map((l) => {
                    const open = unlocked.includes(l.level);
                    return (
                      <button key={l.level} type="button" role="radio" aria-checked={level === l.level} disabled={!open}
                        className={`level-opt ${level === l.level ? 'on' : ''}`} onClick={() => setLevel(l.level)}
                        title={open ? l.behavior : unlockText(ladder, l.level)}>
                        {!open && <Icon name="lock" className="i12" />}{l.level} {l.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          <div className="section" style={{ marginTop: 14 }}>
            <Call key={`${buyer.id}-${scenario.id}-${level}`} data={data} ladder={ladder} buyer={buyer} scenario={scenario} level={level} live={live} busy={busy}
              demo={data.practice_demo} onReply={onReply} onGrade={onGrade} needKey={needKey} me={person ? `${person.name.split(' ')[0]}, the ${roleShort(data, person.role)}` : 'the rep'} />
          </div>
        </div>
      </div>

      {admin && (
        <>
          <div className="section-head section">
            <h2>Difficulty ladder</h2>
            <p>Buyers get harder as a new hire moves through the course. Set what each level does and when it unlocks.</p>
          </div>
          <LadderEditor data={data} ladder={ladder} onChange={onLadder} />
        </>
      )}
      {editing && <BuyerEditor data={data} buyer={buyer} onClose={() => setEditing(false)} onSave={(b) => { onSaveBuyer(b); setEditing(false); }} />}
    </>
  );
}

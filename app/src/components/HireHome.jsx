import React from 'react';
import { Avatar, Icon } from './ui.jsx';
import { roleLabel, fmtDate, unlockText } from '../lib/model.js';
import { typeMeta } from '../lib/paths.js';
import { StepStatus } from './StepView.jsx';

function Ring({ pct }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--line-2)" strokeWidth="9" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--b)" strokeWidth="9" strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 42 42)" />
    </svg>
  );
}

export default function HireHome({ data, person: p, path, sched, thread, ladder, unlocked, buyers, onGo, onOpenStep, onCallBuyer }) {
  const first = p.name.split(' ')[0];
  const next = sched.next;
  const latest = [...thread].reverse().find((m) => m.from === 'chloe' && m.kind !== 'quiz-result');
  const maxLevel = Math.max(...unlocked);
  const preview = latest?.kind === 'step'
    ? `${latest.live ? 'Ready for you' : 'Sent'}: ${latest.step.title}`
    : latest?.kind === 'launch' ? `What changed: ${latest.launch.name}` : latest?.kind === 'nudge' ? `Checking in on ${latest.step.title}` : latest?.text;

  return (
    <>
      <div className="hire-hero panel">
        <Avatar name={p.name} size="lg" />
        <div style={{ flex: 1 }}>
          <span className="eyebrow">{p.title ?? roleLabel(data, p.role)} · day {p.day} of 90 · {path?.name} path</span>
          <h2 className="brief-name">Welcome back, {first}</h2>
          <p className="note">Started {fmtDate(p.start)} · manager {p.manager} · buddy {p.buddy}</p>
        </div>
        <div className="hire-ring"><Ring pct={sched.pct} /><div><b>{Math.round(sched.pct * 100)}%</b><span>{sched.done} of {sched.total} steps</span></div></div>
      </div>

      <div className="hire-cards section">
        <button className="panel hire-card chloe-card" onClick={() => onGo('chloe')}>
          <span className="eyebrow"><span className="slack-av chloe tiny">C</span>{data.chloe.name} in Slack</span>
          <b>{preview}</b>
          <small>Your steps come from {data.chloe.name} in Slack as they unlock. Finish them there or here; your progress is the same.</small>
          <span className="toggle-link">Open the thread →</span>
        </button>
        {next ? (
          <button className="panel hire-card" onClick={() => onOpenStep(next.id)}>
            <span className="eyebrow">Ready now · step {next.n} · {typeMeta(next.type).label}</span>
            <b>{next.title}</b>
            <small>{next.type === 'pitch' ? next.hire_brief : next.note || next.body || (next.type === 'quiz' ? `${next.questions.length} questions, pass mark ${next.pass}%.` : '')}</small>
            <span className="toggle-link">Start →</span>
          </button>
        ) : (
          <div className="panel hire-card">
            <span className="eyebrow">Up next</span>
            <b>{sched.done === sched.total ? 'Path complete' : "You're caught up"}</b>
            <small>{sched.steps.find((x) => x.status === 'scheduled') ? `The next step arrives ${fmtDate(sched.steps.find((x) => x.status === 'scheduled').release)}.` : 'Chloe will message you when something new is ready.'}</small>
          </div>
        )}
        <button className="panel hire-card" onClick={() => onGo('buyers')}>
          <span className="eyebrow">Buyer difficulty</span>
          <b><span className={`level-badge l${maxLevel}`}>{maxLevel}</span> {ladder.find((l) => l.level === maxLevel)?.name}</b>
          <small>{maxLevel < 5 ? `Level ${maxLevel + 1} ${unlockText(ladder, maxLevel + 1).toLowerCase()}.` : 'Every level is unlocked.'}</small>
          <span className="toggle-link">Practice a call →</span>
        </button>
      </div>

      <div className="two-col section">
        <div>
          <div className="section-head"><h2>Your path</h2><p>{sched.done} of {sched.total} steps done</p></div>
          <ol className="panel path hire-steps">
            {sched.steps.map((st) => (
              <li key={st.id}>
                <button className={`path-row ${st.status === 'done' ? 'done' : ''} ${st.status === 'available' ? 'next' : ''} ${st.status === 'waiting' || st.status === 'scheduled' ? 'later' : ''}`} onClick={() => onOpenStep(st.id)}>
                  <span className={`tl-icon sm t-${st.type}`}><Icon name={typeMeta(st.type).icon} /></span>
                  <span className="path-title">{st.n}. {st.title}<small>{typeMeta(st.type).label}{st.type === 'pitch' ? ` · ${buyers.find((b) => b.id === st.buyer)?.name}, level ${st.level}` : ''}</small></span>
                  {p.recert.includes(st.module) && <span className="chip flagged">Refresher</span>}
                  <StepStatus s={st} />
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <div className="section-head"><h2>Certification gates</h2></div>
          <div className="panel">
            {p.certs.map((c) => (
              <div key={c.id} className="cert">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{c.label}</b>
                  {c.passed ? <span className="chip current">Passed · {c.score}</span> : <span className="chip neutral">{c.left.length ? `${c.left.length} modules to go` : 'Ready to test'}</span>}
                </div>
                {c.roleplay && <p className="note">Plus a graded call at level {c.roleplay_level}+ with {buyers.find((b) => b.id === data.scenarios.find((s) => s.id === c.roleplay)?.buyer)?.name}.</p>}
              </div>
            ))}
          </div>

          <div className="section-head section"><h2>Buyers to practice with</h2><button className="toggle-link" onClick={() => onGo('buyers')}>All buyers</button></div>
          <div className="panel">
            {buyers.slice(0, 4).map((b) => (
              <button key={b.id} className="attn-row" onClick={() => onCallBuyer(b.id)}>
                <Avatar name={b.name} />
                <span><b>{b.name}</b>, {b.title} at {b.company}<br /><small className="note">{b.quirks.split('.')[0]}.</small></span>
              </button>
            ))}
          </div>

          <div className="section-head section"><h2>Your people</h2></div>
          <div className="panel people-mini">
            <div><Avatar name={p.manager} /><span><b>{p.manager}</b><small>Manager · owns your 30/60/90 plan</small></span></div>
            <div><Avatar name={p.buddy} /><span><b>{p.buddy}</b><small>Buddy · for the questions you'd rather not ask your manager</small></span></div>
            <div><span className="slack-av chloe">C</span><span><b>{data.chloe.name}</b><small>Onboarding assistant · in Slack, any time</small></span></div>
          </div>
        </div>
      </div>
      <p className="note section">{path?.description}</p>
    </>
  );
}

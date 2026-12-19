import React from 'react';
import { Avatar, Icon } from './ui.jsx';
import { roleLabel, roleShort, fmtDate, unlockText } from '../lib/model.js';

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

export default function HireHome({ data, person: p, pending, thread, ladder, unlocked, buyers, onGo, onOpenModule, onCallBuyer }) {
  const first = p.name.split(' ')[0];
  const done = new Set(p.done);
  const latest = [...thread].reverse().find((m) => m.from === 'chloe' && m.kind !== 'quiz-result');
  const maxLevel = Math.max(...unlocked);
  const preview = latest?.kind === 'module'
    ? `${latest.live ? 'Next up' : 'Sent'}: ${latest.module.title}`
    : latest?.kind === 'launch' ? `What changed: ${latest.launch.name}` : latest?.kind === 'nudge' ? `Checking in on ${latest.module.title}` : latest?.text;

  return (
    <>
      <div className="hire-hero panel">
        <Avatar name={p.name} size="lg" />
        <div style={{ flex: 1 }}>
          <span className="eyebrow">{roleLabel(data, p.role)} · day {p.day} of 90</span>
          <h2 className="brief-name">Welcome back, {first}</h2>
          <p className="note">Started {fmtDate(p.start)} · manager {p.manager} · buddy {p.buddy}</p>
        </div>
        <div className="hire-ring"><Ring pct={p.pct} /><div><b>{Math.round(p.pct * 100)}%</b><span>{p.complete} of {p.total} modules</span></div></div>
      </div>

      <div className="hire-cards section">
        <button className="panel hire-card chloe-card" onClick={() => onGo('chloe')}>
          <span className="eyebrow"><span className="slack-av chloe tiny">C</span>{data.chloe.name} in Slack</span>
          <b>{preview}</b>
          <small>Your reading, videos and quizzes come from {data.chloe.name}. Answer her quizzes in Slack and your progress updates here.</small>
          <span className="toggle-link">Open the thread →</span>
        </button>
        {p.next && (
          <button className="panel hire-card" onClick={() => onOpenModule(p.next.id)}>
            <span className="eyebrow">Up next · {p.next.format} · {p.next.minutes} min</span>
            <b>{p.next.title}</b>
            <small>{p.next.summary}</small>
            <span className="toggle-link">Start →</span>
          </button>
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
          <div className="section-head"><h2>Your content</h2><p>{p.complete} of {p.total} done</p></div>
          {data.sections.map((sec) => {
            const list = p.path.filter((m) => m.section === sec);
            if (!list.length) return null;
            return (
              <div key={sec} className="hire-sec">
                <div className="nav-group-label" style={{ padding: '4px 2px' }}>{sec}</div>
                <div className="panel path">
                  {list.map((m) => {
                    const isDone = done.has(m.id);
                    return (
                      <button key={m.id} className={`path-row ${isDone ? 'done' : ''} ${p.next?.id === m.id ? 'next' : ''}`} onClick={() => onOpenModule(m.id)}>
                        <span className="path-mark">{isDone ? <Icon name="check" /> : null}</span>
                        <span className="path-title">{m.title}<small>{m.video ? `Video with ${m.video.who.split(',')[0]} · ` : ''}{m.format} · {m.minutes} min</small></span>
                        {p.recert.includes(m.id) && <span className="chip flagged">Refresher</span>}
                        {pending[m.id] && !p.recert.includes(m.id) && <span className="chip flagged">Being updated</span>}
                        {p.next?.id === m.id && <span className="chip src-a">Up next</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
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
      <p className="note section">{roleShort(data, p.role)} path: core modules for everyone, then your role track. Everything here comes from the same sources the rest of the company uses, and it changes when a launch does.</p>
    </>
  );
}

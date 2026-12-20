import React from 'react';
import { Avatar, Icon } from './ui.jsx';
import { roleLabel, roleShort, fmtDate, moduleById } from '../lib/model.js';

const MILESTONES = [['first_meeting', 'First meeting'], ['first_opp', 'First opp'], ['first_deal', 'First deal']];
// Only the milestones a role is measured on.
const ROLE_MILESTONES = { sdr: ['first_meeting'], ae: ['first_meeting', 'first_opp', 'first_deal'] };

function CertPill({ c }) {
  if (c.passed) return <span className="chip current">{c.label.replace(' certification', '')} {c.score}</span>;
  if (c.score != null) return <span className="chip weak">{c.label.replace(' certification', '')} {c.score}</span>;
  return <span className="chip neutral">{c.label.replace(' certification', '')}: {c.left.length} to go</span>;
}

export function PersonDetail({ data, person: p, onBack, onOpenModule, onPractice }) {
  const done = new Set(p.done);
  return (
    <div>
      <button className="btn ghost small back" onClick={onBack}>← Everyone</button>
      <div className="person-head panel">
        <Avatar name={p.name} size="lg" />
        <div>
          <h2 className="brief-name">{p.name}</h2>
          <p className="note">{roleLabel(data, p.role)} · started {fmtDate(p.start)} · day {p.day} · manager {p.manager} · buddy {p.buddy}</p>
        </div>
        <div className="person-pct"><b>{Math.round(p.pct * 100)}%</b><span>{p.complete} of {p.total} modules</span></div>
      </div>

      <div className="two-col section">
        <div>
          <div className="section-head"><h2>Path</h2><p>Core modules first, then the {roleShort(data, p.role)} track</p></div>
          <div className="panel path">
            {p.path.map((m) => {
              const isDone = done.has(m.id);
              const isNext = p.next?.id === m.id;
              const re = p.recert.includes(m.id);
              return (
                <button key={m.id} className={`path-row ${isDone ? 'done' : ''} ${isNext ? 'next' : ''}`} onClick={() => onOpenModule(m.id)}>
                  <span className="path-mark">{isDone ? <Icon name="check" /> : null}</span>
                  <span className="path-title">{m.title}<small>{m.section} · {m.minutes} min</small></span>
                  {re && <span className="chip flagged">Refresher</span>}
                  {isNext && !p.stuck && <span className="chip src-a">Up next</span>}
                  {p.stuck?.module === m.id && <span className="chip weak">Stuck {p.stuck.days} days</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="section-head"><h2>Certification gates</h2></div>
          <div className="panel">
            {p.certs.map((c) => (
              <div key={c.id} className="cert">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{c.label}</b>
                  {c.passed ? <span className="chip current">Passed · {c.score}</span> : <span className="chip neutral">Pass mark {c.pass}</span>}
                </div>
                <p className="note">
                  {c.left.length ? `${c.left.length} module${c.left.length > 1 ? 's' : ''} left: ${c.left.map((id) => moduleById(data, id)?.title).join('; ')}.` : 'All modules done.'}
                  {c.roleplay && ` Plus a graded role-play (${data.scenarios.find((s) => s.id === c.roleplay)?.title}).`}
                </p>
              </div>
            ))}
            {p.roleplay != null && <p className="note">Last role-play score: <b>{p.roleplay}</b></p>}
            <button className="btn small" style={{ marginTop: 10 }} onClick={onPractice}><Icon name="talk" />Open role-play practice</button>
          </div>

          {ROLE_MILESTONES[p.role] && <>
          <div className="section-head section"><h2>Ramp milestones</h2><p>Days from start</p></div>
          <div className="panel milestones" style={{ gridTemplateColumns: `repeat(${ROLE_MILESTONES[p.role].length}, 1fr)` }}>
            {MILESTONES.filter(([k]) => ROLE_MILESTONES[p.role].includes(k)).map(([k, label]) => (
              <div key={k}><b>{p.milestones?.[k] ?? '–'}</b><span>{label}</span></div>
            ))}
          </div>
          </>}
        </div>
      </div>
    </div>
  );
}

export default function People({ data, people, openId, onOpen, onOpenModule, onPractice }) {
  const open = openId && people.find((p) => p.id === openId);
  if (open) return <PersonDetail data={data} person={open} onBack={() => onOpen(null)} onOpenModule={onOpenModule} onPractice={onPractice} />;
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr><th>New hire</th><th>Role</th><th>Day</th><th style={{ minWidth: 170 }}>Path</th><th>Certifications</th><th>Role-play</th><th>Milestones</th><th>Flags</th></tr>
        </thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.id} className="clickable" onClick={() => onOpen(p.id)}>
              <td><div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={p.name} /><b>{p.name}</b></div></td>
              <td>{p.title ?? roleShort(data, p.role)}</td>
              <td>{p.day}</td>
              <td>
                <div className="mini-bar"><span style={{ width: `${(p.steps?.pct ?? p.pct) * 100}%` }} /></div>
                <small className="note">{p.steps ? `${p.steps.done} of ${p.steps.total} steps · ${p.steps.path?.name}` : `${p.complete} of ${p.total}`}</small>
              </td>
              <td><div className="row" style={{ gap: 4 }}>{p.certs.map((c) => <CertPill key={c.id} c={c} />)}</div></td>
              <td>{p.roleplay ?? '–'}</td>
              <td className="pain-cell">{MILESTONES.filter(([k]) => p.milestones?.[k] != null).map(([k, l]) => `${l} day ${p.milestones[k]}`).join(', ') || '–'}</td>
              <td>
                <div className="row" style={{ gap: 4 }}>
                  {p.stuck && <span className="chip weak">Stuck {p.stuck.days}d</span>}
                  {p.recert.length > 0 && <span className="chip flagged">{p.recert.length} refreshers</span>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

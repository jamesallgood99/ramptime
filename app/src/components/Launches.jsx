import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { fmtDate, launchProgress, launchStatus, moduleById, roleShort } from '../lib/model.js';

const STATUS = { review: ['In review', 'flagged'], done: ['Curriculum updated', 'current'], scheduled: ['Scheduled', 'src-a'] };

function StatusChip({ l }) {
  const [label, cls] = STATUS[launchStatus(l)];
  return <span className={`chip ${cls}`}>{label}</span>;
}

function ReviewItem({ data, r, onSet, onOpenModule }) {
  const m = moduleById(data, r.module);
  return (
    <div className={`review ${r.state}`}>
      <div className="review-top">
        <div>
          <button className="toggle-link" onClick={() => onOpenModule(r.module)}>{m?.title ?? r.module}</button>
          <span className="note"> · {r.where} · owner {r.owner}</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {r.state === 'approved'
            ? <><span className="chip current"><Icon name="check" className="i12" />Approved</span><button className="btn small ghost" onClick={() => onSet(r.id, 'pending')}>Undo</button></>
            : r.state === 'rejected'
              ? <><span className="chip neutral">Rejected</span><button className="btn small ghost" onClick={() => onSet(r.id, 'pending')}>Undo</button></>
              : <><button className="btn small" onClick={() => onSet(r.id, 'rejected')}>Reject</button><button className="btn small accent" onClick={() => onSet(r.id, 'approved')}>Approve</button></>}
        </div>
      </div>
      <p className="review-issue">{r.issue}</p>
      <div className="diff">
        <div className="diff-before"><span>Now</span>{r.before}</div>
        <div className="diff-after"><span>Proposed</span>{r.after}</div>
      </div>
    </div>
  );
}

export function LaunchDetail({ data, launch: l, live, busy, onBack, onSet, onOpenModule, onRunReview }) {
  const [notes, setNotes] = useState('');
  const p = launchProgress(l);
  const status = launchStatus(l);
  const byModule = {};
  for (const r of l.reviews) (byModule[r.module] ??= []).push(r);
  return (
    <div>
      <button className="btn ghost small back" onClick={onBack}>← All launches</button>
      <div className="panel launch-head">
        <div style={{ flex: 1 }}>
          <span className="eyebrow">{l.kind} launch · {fmtDate(l.date)}</span>
          <h2 className="brief-name">{l.name}</h2>
          <p className="brief-summary">{l.summary}</p>
          <div className="trace">
            {l.hivemind.map((s) => <a key={s.id} className={`chip src ${s.kind}`} href={data.meta.hivemind} target="_blank" rel="noreferrer">{s.kind === 'claim' ? s.id : 'Doc'} · {s.label}</a>)}
          </div>
        </div>
        <div className="ready">
          <StatusChip l={l} />
          {status !== 'scheduled' && (
            <>
              <b>{p.approved}/{p.total}</b>
              <span>edits approved</span>
              <div className="progress"><span style={{ width: `${(p.approved / Math.max(1, p.total)) * 100}%`, background: 'var(--b)' }} /></div>
              <small>{p.ready ? 'Ready check passed. The launch is done.' : 'The launch stays open until every edit is approved or rejected.'}</small>
            </>
          )}
        </div>
      </div>

      {status === 'scheduled' ? (
        <>
          <div className="section-head section"><h2>Modules this launch will touch</h2><p>Mapped from the Hivemind sources each module depends on. Reviews open on launch day.</p></div>
          <div className="module-grid">
            {l.predicted.map((id) => {
              const m = moduleById(data, id);
              return (
                <button key={id} className="module-card" onClick={() => onOpenModule(id)}>
                  <span className="module-fmt"><Icon name="layers" />{m.section}</span>
                  <b>{m.title}</b>
                  <span className="module-foot"><span className="owner">{m.owner}</span></span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="section-head section">
            <h2>Proposed edits</h2>
            <p>RampTime read the launch, checked every lesson, quiz answer and exec video against it, and drafted these edits for each module's owner.</p>
          </div>
          <div className="reviews">
            {Object.entries(byModule).map(([mid, rs]) => rs.map((r) => <ReviewItem key={r.id} data={data} r={r} onSet={onSet} onOpenModule={onOpenModule} />))}
          </div>
        </>
      )}

      {l.whatChanged && (
        <>
          <div className="section-head section"><h2>“What changed” lesson</h2><p>Sent to everyone already on the team in {l.whatChanged.roles.map((r) => (r === 'all' ? 'every role' : roleShort(data, r))).join(', ')}, with a re-take of any quiz question it affects.</p></div>
          <div className="panel what-changed">
            <b>{l.whatChanged.title}</b>
            <ul className="checks">{l.whatChanged.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
        </>
      )}

      {status !== 'done' && (
        <>
          <div className="section-head section"><h2>Run the review again</h2><p>Paste launch notes, a release brief or the messaging update. Claude checks the whole curriculum against it.</p></div>
          <div className="panel composer">
            <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={l.summary} />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn primary" disabled={busy} onClick={() => onRunReview(l, notes)}><Icon name="play" />{live ? 'Review the curriculum' : 'Add API key to run'}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function Launches({ data, launches, live, busy, openId, onOpen, onSet, onOpenModule, onRunReview, onNewLaunch }) {
  const open = openId && launches.find((l) => l.id === openId);
  if (open) return <LaunchDetail data={data} launch={open} live={live} busy={busy} onBack={() => onOpen(null)} onSet={onSet} onOpenModule={onOpenModule} onRunReview={onRunReview} />;
  return (
    <>
      <div className="how panel">
        {[
          ['launch', 'A launch ships', 'Product, pricing, positioning or a persona change is logged in Hivemind.'],
          ['layers', 'RampTime finds what it touched', 'Every module lists the Hivemind sources it depends on, so the launch maps straight to modules.'],
          ['edit', 'Edits go to each owner', 'Claude drafts the change for every lesson, quiz answer and exec video line the launch made wrong.'],
          ['check', 'The launch closes', 'Only when every edit is approved. Current staff get a “what changed” lesson.'],
        ].map(([icon, t, d], i) => (
          <div key={t} className="how-step"><span className="how-n">{i + 1}</span><Icon name={icon} /><b>{t}</b><small>{d}</small></div>
        ))}
      </div>
      <div className="section-head section">
        <h2>Launches</h2>
        <button className="btn small" onClick={onNewLaunch}><Icon name="launch" />Log a launch</button>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Launch</th><th>Type</th><th>Date</th><th>Modules touched</th><th>Edits approved</th><th>Status</th></tr></thead>
          <tbody>
            {[...launches].sort((a, b) => b.date.localeCompare(a.date)).map((l) => {
              const p = launchProgress(l);
              const mods = new Set(l.reviews.map((r) => r.module));
              return (
                <tr key={l.id} className="clickable" onClick={() => onOpen(l.id)}>
                  <td><b>{l.name}</b></td>
                  <td>{l.kind}</td>
                  <td>{fmtDate(l.date)}</td>
                  <td>{l.status === 'scheduled' ? `${l.predicted.length} predicted` : mods.size}</td>
                  <td>{l.status === 'scheduled' ? '–' : `${p.approved} of ${p.total}`}</td>
                  <td><StatusChip l={l} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

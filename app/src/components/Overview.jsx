import React from 'react';
import { Icon } from './ui.jsx';
import { launchProgress, launchStatus, fmtDate, roleShort } from '../lib/model.js';

export default function Overview({ data, launches, pending, people, gaps, onGo, onOpenLaunch, onOpenPerson }) {
  const inReview = launches.filter((l) => launchStatus(l) === 'review');
  const scheduled = launches.filter((l) => l.status === 'scheduled');
  const flagged = Object.keys(pending).length;
  const openGaps = gaps.filter((g) => g.status !== 'closed');
  const stuck = people.filter((p) => p.stuck);
  const recert = people.filter((p) => p.recert.length);
  const max = Math.max(...data.ramp.metrics.map((m) => m.before));

  return (
    <>
      <div className="kpis">
        <div className="kpi"><b>{people.length}</b><span>New hires ramping</span></div>
        <div className="kpi"><b>{data.modules.length - flagged}<small className="kpi-of"> / {data.modules.length}</small></b><span>Modules current</span></div>
        <div className="kpi"><b className={flagged ? 'warn' : ''}>{flagged}</b><span>Modules waiting on a launch review</span></div>
        <div className="kpi"><b>{openGaps.length}</b><span>Questions RampTime couldn't answer</span></div>
      </div>

      {inReview.map((l) => {
        const p = launchProgress(l);
        return (
          <div key={l.id} className="alert-card section">
            <div className="alert-icon"><Icon name="launch" /></div>
            <div className="alert-body">
              <span className="eyebrow">Launch review open · {fmtDate(l.date)}</span>
              <h3>{l.name}</h3>
              <p>{p.total - p.approved} of {p.total} proposed edits still need their owner's approval. Until they're approved, {flagged} module{flagged === 1 ? '' : 's'} carry a review flag and anyone certified on them gets a refresher.</p>
              <div className="progress" style={{ marginTop: 10, maxWidth: 420 }}><span style={{ width: `${(p.approved / p.total) * 100}%`, background: 'var(--b)' }} /></div>
            </div>
            <button className="btn primary" onClick={() => onOpenLaunch(l.id)}>Review edits</button>
          </div>
        );
      })}

      <div className="two-col section">
        <div>
          <div className="section-head"><h2>Ramp time, before and after</h2><p>Median days from start date</p></div>
          <div className="panel">
            <div className="dumbbell">
              {data.ramp.metrics.map((m) => (
                <div key={m.id} className="db-row">
                  <div className="db-label">{m.label}<small className="db-sub">{m.roles}</small></div>
                  <div className="db-track">
                    <div className="db-grid" />
                    <div className="db-bar grow" style={{ left: `${(m.after / max) * 100}%`, width: `${((m.before - m.after) / max) * 100}%` }} />
                    <div className="db-dot d90" style={{ left: `${(m.before / max) * 100}%` }} title={`Before: ${m.before} days`} />
                    <div className="db-dot d12 grow" style={{ left: `${(m.after / max) * 100}%` }} title={`With RampTime: ${m.after} days`} />
                  </div>
                  <div className="db-val grow">{m.before} → {m.after} days</div>
                </div>
              ))}
            </div>
            <div className="matrix-legend">
              <span><span className="db-key ring" />Q2 cohort, before RampTime</span>
              <span><span className="db-key fill grow" />Q4 cohort, with RampTime</span>
            </div>
            <p className="note" style={{ marginTop: 8 }}>{data.ramp.note}</p>
          </div>
        </div>

        <div>
          <div className="section-head"><h2>Needs attention</h2></div>
          <div className="panel attn">
            {stuck.map((p) => (
              <button key={p.id} className="attn-row" onClick={() => onOpenPerson(p.id)}>
                <span className="attn-dot hi" /><span><b>{p.name}</b> ({roleShort(data, p.role)}) has been on one module for {p.stuck.days} days. Their manager has been told.</span>
              </button>
            ))}
            {recert.length > 0 && (
              <button className="attn-row" onClick={() => onGo('people')}>
                <span className="attn-dot flag" /><span><b>{recert.length} people</b> were certified on modules a launch changed. They get a short refresher and a re-take of those quiz questions.</span>
              </button>
            )}
            {openGaps.slice(0, 2).map((g) => (
              <button key={g.id} className="attn-row" onClick={() => onGo('gaps')}>
                <span className="attn-dot lo" /><span>Asked {g.asked} times with no approved answer: <b>“{g.q}”</b></span>
              </button>
            ))}
            {scheduled.map((l) => (
              <button key={l.id} className="attn-row" onClick={() => onOpenLaunch(l.id)}>
                <span className="attn-dot a" /><span><b>{l.name}</b> ships {fmtDate(l.date)}. {l.predicted.length} modules are mapped for review on launch day.</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

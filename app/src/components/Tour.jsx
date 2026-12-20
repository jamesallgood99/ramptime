import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { launchProgress } from '../lib/model.js';

// Product tour for the public demo, in the same shape as the GTM Simulator's: an intro and the
// four features worth seeing. Opens on a first visit or with ?tour, and the ribbon button reopens it.
// Every number comes from the demo data.

const SEEN_KEY = 'ramptime-tour-seen';
const seen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ } };

function IntroVisual({ t }) {
  const modes = [
    ['book', 'Curriculum', 'Founder story to battlecards'],
    ['people', 'People', 'Every hire’s path and gates'],
    ['talk', 'Buyers', 'Calls that get harder as you learn'],
    ['ask', 'Chloe', 'Lessons and quizzes in Slack'],
    ['launch', 'Launches', 'Each launch updates the course'],
    ['gap', 'Gaps', 'What it couldn’t answer'],
  ];
  return (
    <div className="tv-intro">
      <div className="tv-market">
        <div className="tv-market-num">{t.modules}</div>
        <div className="tv-market-sub">modules, fed by<br />Hivemind</div>
        <div className="tv-roles">{t.roles.map((r) => <span key={r}>{r}</span>)}</div>
      </div>
      <ul className="tv-modes">{modes.map(([i, n, w]) => <li key={n}><Icon name={i} /><b>{n}</b><span>{w}</span></li>)}</ul>
    </div>
  );
}

function PathVisual({ t }) {
  return (
    <div className="tv-adopt">
      <div>
        <span className="tv-label">{t.person.name}, {t.person.roleLabel}, day {t.person.day}</span>
        {t.person.path.slice(0, 7).map((m) => (
          <div key={m.id} className="tv-bar"><span>{m.title}</span><span className="tv-bar-track"><span style={{ width: t.person.done.includes(m.id) ? '100%' : '0%' }} /></span><b>{t.person.done.includes(m.id) ? '✓' : ''}</b></div>
        ))}
      </div>
      <div className="tv-curves">
        <span className="tv-label">Gates</span>
        {t.person.certs.map((c) => (
          <div key={c.id} className={`tv-curve ${c.passed ? 'tv-grow' : ''}`}><span className="tv-curve-name">{c.label}</span><span className="tv-curve-nums">{c.passed ? `Passed with ${c.score}` : `${c.left.length} modules to go${c.roleplay ? ', plus a role-play' : ''}`}</span></div>
        ))}
      </div>
    </div>
  );
}

function PracticeVisual({ t }) {
  return (
    <div className="tv-comp">
      <div className="tv-chat">
        {t.practice.transcript.slice(4, 7).map((m, i) => <div key={i} className={`msg ${m.role === 'rep' ? 'user' : 'persona'}`}>{m.text}</div>)}
      </div>
      <ul className="tv-findings">
        <li><b>{t.practice.grade.overall}</b> overall. {t.practice.grade.notes[0].text}</li>
      </ul>
    </div>
  );
}

function LaunchVisual({ t }) {
  const r = t.launch.reviews.find((x) => x.module === 'messaging');
  return (
    <div className="tv-flow tv-flow-2">
      <div className="tv-col">
        <span className="tv-label">Launch</span>
        <div className="tv-pull"><b>{t.launch.name}</b></div>
        <div className="tv-pull">{t.launch.reviews.length} edits across {new Set(t.launch.reviews.map((x) => x.module)).size} modules, including the CEO video</div>
      </div>
      <div className="tv-arrow" aria-hidden="true">→</div>
      <div className="tv-col">
        <span className="tv-label">Proposed edit</span>
        <div className="diff-before tv-diff"><span>Now</span>{r.before}</div>
        <div className="diff-after tv-diff"><span>Proposed</span>{r.after}</div>
      </div>
    </div>
  );
}

function GapsVisual({ t }) {
  return (
    <ul className="tv-findings">
      {t.gaps.slice(0, 3).map((g) => <li key={g.id}><b>{g.asked}×</b> {g.q} <span className="note">→ {g.owner}</span></li>)}
    </ul>
  );
}

export default function Tour({ facts, onGo }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const dialogRef = useRef(null);
  const nextRef = useRef(null);
  const openerRef = useRef(null);
  const start = () => { openerRef.current = document.activeElement; setStep(0); setOpen(true); };
  const close = () => { markSeen(); setOpen(false); openerRef.current?.focus?.(); };

  useEffect(() => {
    if (!facts) return undefined;
    if (new URLSearchParams(location.search).has('tour') || !seen()) start();
    const onClick = (e) => { if (e.target.closest?.('[data-tour-open]')) start(); };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [Boolean(facts)]);

  const steps = useMemo(() => {
    if (!facts) return [];
    const t = facts;
    const lp = launchProgress(t.launch);
    return [
      { intro: true, kicker: 'Product tour', title: 'Onboard every new hire on the Product Marketing OS', body: `RampTime teaches the company, the market and each role, from the same Hivemind sources every other tool reads. The demo onboards ${t.people} new hires at ${t.company}, a fictional AP automation company. When a launch changes the story, the curriculum changes with it.`, Visual: IntroVisual, view: 'overview' },
      { kicker: 'Feature 1 of 4', title: 'Build a path, and Chloe runs it in Slack', body: `PMM builds a path for each kind of hire in the path builder: content, videos, Drive documents, quizzes and persona pitches, each sent after a delay or when an earlier step is done. Chloe, the onboarding assistant, sends each step in Slack as it unlocks and quizzes them in the thread. Switch “Viewing as” to any new hire to see their homepage and their thread.`, Visual: PathVisual, view: 'chloe' },
      { kicker: 'Feature 2 of 4', title: 'Sales calls with buyers who have a personality', body: `Every buyer is built from a Hivemind persona, with a personality you set: patience, skepticism, talkativeness, warmth and quirks. They get harder as the course goes on, from a friendly warm-up to a boardroom call. The grade checks the current curriculum, so this SDR lost points for opening with close speed after the CFO launch.`, Visual: PracticeVisual, view: 'buyers' },
      { kicker: 'Feature 3 of 4', title: 'Every launch updates the curriculum', body: `When ${t.launch.name.toLowerCase()} shipped, RampTime checked every lesson, quiz answer and exec video against it and drafted ${lp.total} edits for their owners. The launch stays open until they're approved, and current staff get a “what changed” lesson.`, Visual: LaunchVisual, view: 'launches' },
      { kicker: 'Feature 4 of 4', title: 'What it can’t answer becomes the to-do list', body: 'RampTime answers only from the approved curriculum. When it can’t, it says so and logs the question for the module’s owner. What new hires ask this week is what prospects will ask them next.', Visual: GapsVisual, view: 'gaps' },
    ];
  }, [facts]);

  useEffect(() => { if (open && steps[step]) onGo(steps[step].view); }, [open, step, steps]);
  useEffect(() => { if (open) { nextRef.current?.focus({ preventScroll: true }); if (dialogRef.current) dialogRef.current.scrollTop = 0; } }, [open, step]);

  if (!open || !steps.length) return null;
  const s = steps[step];
  const last = step === steps.length - 1;
  const go = (i) => setStep(Math.max(0, Math.min(steps.length - 1, i)));
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); if (!last) go(step + 1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(step - 1); return; }
    if (e.key !== 'Tab') return;
    const els = [...dialogRef.current.querySelectorAll('button')].filter((el) => !el.disabled);
    if (e.shiftKey && document.activeElement === els[0]) { e.preventDefault(); els.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === els.at(-1)) { e.preventDefault(); els[0].focus(); }
  };

  return (
    <div className="tour" onKeyDown={onKey}>
      <div className="tour-backdrop" onMouseDown={close} />
      <div ref={dialogRef} className={`tour-dialog ${s.intro ? 'is-intro' : ''}`} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
        <div className="tour-bar">
          <span className="tour-kicker">{s.kicker}</span>
          <button className="btn ghost small" type="button" onClick={close} aria-label="Close the tour"><Icon name="close" /></button>
        </div>
        <div className="tour-visual" key={step}><s.Visual t={facts} /></div>
        <div className="tour-copy">
          <h2 id="tour-title">{s.title}</h2>
          <p id="tour-body">{s.body}</p>
        </div>
        <div className="tour-foot">
          <ol className="tour-steps" aria-label="Tour steps">
            {steps.map((x, i) => <li key={i}><button type="button" aria-label={i === 0 ? 'Intro' : x.title} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)} /></li>)}
          </ol>
          <div className="tour-buttons">
            <button type="button" className="btn" onClick={() => (s.intro ? close() : go(step - 1))}>{s.intro ? "Skip, I'll explore" : 'Back'}</button>
            <button ref={nextRef} type="button" className="btn primary" onClick={() => (last ? close() : go(step + 1))}>{s.intro ? 'Show me around' : last ? 'Start exploring' : 'Next'}</button>
          </div>
        </div>
        <p className="visually-hidden" aria-live="polite">{s.intro ? '' : `${s.kicker}: ${s.title}`}</p>
      </div>
    </div>
  );
}

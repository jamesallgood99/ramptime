import React, { useState } from 'react';
import { Avatar, Icon } from './ui.jsx';
import { ModuleDetail } from './Curriculum.jsx';
import { detectLink, typeMeta } from '../lib/paths.js';
import { fmtDate } from '../lib/model.js';

export function StepStatus({ s }) {
  if (s.status === 'done') return <span className="chip current"><Icon name="check" className="i12" />Done {fmtDate(s.doneOn).replace(/, \d{4}$/, '')}</span>;
  if (s.status === 'available') return <span className="chip src-a">Ready now</span>;
  if (s.status === 'scheduled') return <span className="chip neutral"><Icon name="clock" className="i12" />Arrives {fmtDate(s.release).replace(/, \d{4}$/, '')}</span>;
  return <span className="chip neutral"><Icon name="lock" className="i12" />After step {s.waitingOn?.n}</span>;
}

export function QuizBlock({ questions, pass, done, onPassed }) {
  const [picked, setPicked] = useState({});
  const [checked, setChecked] = useState(false);
  const [err, setErr] = useState('');
  const right = questions.filter((q, i) => picked[i] === q.answer).length;
  const score = Math.round((right / questions.length) * 100);
  const submit = () => {
    if (Object.keys(picked).length < questions.length) { setErr('Answer every question first.'); return; }
    setErr('');
    setChecked(true);
    if (score >= pass) onPassed?.();
  };
  return (
    <div className="quiz">
      {questions.map((q, i) => (
        <div key={i} className="quiz-q">
          <b>{i + 1}. {q.q}</b>
          <div className="quiz-opts">
            {q.options.map((o, j) => (
              <button key={j} type="button" disabled={done || (checked && score >= pass)}
                className={`quiz-opt ${picked[i] === j ? 'picked' : ''} ${checked && picked[i] === j ? (j === q.answer ? 'right' : 'wrong') : ''} ${done && j === q.answer ? 'right' : ''}`}
                onClick={() => { setPicked({ ...picked, [i]: j }); setChecked(false); setErr(''); }}>{o}</button>
            ))}
          </div>
          {checked && <p className={`quiz-why ${picked[i] === q.answer ? 'right' : 'wrong'}`}>{picked[i] === q.answer ? `Right. ${q.why}` : 'Not this one.'}</p>}
        </div>
      ))}
      {!done && (
        <div className="row">
          <button className="btn primary" onClick={submit}>Check my answers</button>
          {err && <span className="field-err">{err}</span>}
          {checked && <span className={score >= pass ? 'quiz-pass' : 'quiz-fail'}>{score}%. {score >= pass ? 'Passed.' : `The pass mark is ${pass}%. Change your answers and check again.`}</span>}
        </div>
      )}
    </div>
  );
}

function Frame({ step, module }) {
  const link = detectLink(step.url);
  if (link?.embed && !/acme-/.test(step.url)) return <div className="embed big"><iframe src={link.embed} title={step.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" /></div>;
  return (
    <div className="video-frame big" aria-hidden="true"><Icon name="play" /><span>{step.presenter || module?.video?.who}{step.length ? ` · ${step.length}` : ''}</span><small>Demo video. In your own copy, paste a Vimeo or Google Drive link in the path builder and it plays here.</small></div>
  );
}

export default function StepView({ data, step: s, buyers, ladder, pending, onBack, onComplete, onStartCall, onOpenLaunch }) {
  const m = typeMeta(s.type);
  const module = s.module && data.modules.find((x) => x.id === s.module);
  const done = s.status === 'done';
  const locked = s.status === 'scheduled' || s.status === 'waiting';
  const buyer = s.type === 'pitch' && buyers.find((b) => b.id === s.buyer);
  const lvl = s.type === 'pitch' && ladder.find((l) => l.level === s.level);
  const link = s.url && detectLink(s.url);

  return (
    <div className="step-view">
      <button className="btn ghost small back" onClick={onBack}>← My path</button>
      <div className="row step-head">
        <span className={`tl-icon t-${s.type}`}><Icon name={m.icon} /></span>
        <div style={{ flex: 1 }}>
          <span className="eyebrow">Step {s.n} · {m.label}</span>
          <h2 className="module-title">{s.title}</h2>
        </div>
        <StepStatus s={s} />
      </div>

      {locked && (
        <div className="review-note neutral-note">
          {s.status === 'scheduled' ? `Chloe will send this on ${fmtDate(s.release)}.` : `This opens when you finish step ${s.waitingOn?.n}: ${s.waitingOn?.title}.`} You can look ahead, but it won't count until then.
        </div>
      )}

      {s.type === 'content' && module && (
        <ModuleDetail data={data} module={module} pending={pending} onBack={null} onOpenLaunch={onOpenLaunch} hire={{ role: 'hire' }} done={done} embedded
          onComplete={() => !locked && onComplete(s)} />
      )}
      {s.type === 'content' && !module && (
        <>
          <div className="panel lessons"><div className="lesson">{s.body.split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div></div>
          {!done && !locked && <div className="complete-bar"><span>Read it?</span><button className="btn small primary" onClick={() => onComplete(s)}>Mark as done</button></div>}
        </>
      )}

      {s.type === 'video' && (
        <>
          <Frame step={s} module={module} />
          {s.note && <p className="brief-summary section">{s.note}</p>}
          {module?.video && (
            <div className="panel section">
              <h3 className="panel-title">Transcript</h3>
              <ol className="transcript">{module.video.transcript.map((t) => <li key={t.t}><span className="ts">{t.t}</span><span>{t.text}</span></li>)}</ol>
            </div>
          )}
          {module?.quiz?.length > 0 && !locked && (
            <div className="section"><div className="section-head"><h2>Check yourself</h2></div><div className="panel"><QuizBlock questions={module.quiz} pass={100} done={done} onPassed={() => onComplete(s)} /></div></div>
          )}
          {!module?.quiz?.length && !done && !locked && <div className="complete-bar"><span>Watched it?</span><button className="btn small primary" onClick={() => onComplete(s)}>Mark as watched</button></div>}
          {done && <div className="complete-bar done"><Icon name="check" className="i14" /><b>Done.</b></div>}
        </>
      )}

      {s.type === 'document' && (
        <>
          <div className="panel doc-card">
            <span className="doc-icon"><Icon name="doc" /></span>
            <div style={{ flex: 1 }}>
              <b>{s.title}</b>
              <small>{link?.provider ?? 'Link'}{s.demo_link ? ' · demo link' : ''}</small>
            </div>
            {s.demo_link
              ? <span className="note">In your own copy, this opens the file in Google Drive.</span>
              : <a className="btn primary small" href={s.url} target="_blank" rel="noreferrer">Open in {link?.provider ?? 'a new tab'}</a>}
          </div>
          {s.note && <div className="panel section"><h3 className="panel-title">What to do with it</h3><p>{s.note}</p></div>}
          {!done && !locked && <div className="complete-bar"><span>Done with it?</span><button className="btn small primary" onClick={() => onComplete(s)}>Mark as read</button></div>}
          {done && <div className="complete-bar done"><Icon name="check" className="i14" /><b>Done.</b></div>}
        </>
      )}

      {s.type === 'quiz' && (
        <div className="panel section">
          <p className="note" style={{ marginBottom: 12 }}>{s.questions.length} questions. Pass mark {s.pass}%. Chloe sends the same quiz in Slack.</p>
          {locked ? <p className="note">The questions open when this step does.</p> : <QuizBlock questions={s.questions} pass={s.pass} done={done} onPassed={() => onComplete(s)} />}
          {done && <div className="complete-bar done"><Icon name="check" className="i14" /><b>Passed.</b></div>}
        </div>
      )}

      {s.type === 'pitch' && buyer && (
        <>
          <div className="panel pitch-brief">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <Avatar name={buyer.name} size="lg" />
              <div style={{ flex: 1 }}>
                <span className="eyebrow">You're calling</span>
                <h3>{buyer.name}, {buyer.title} at {buyer.company}</h3>
                <p className="note">{buyer.quirks.split('.')[0]}.</p>
              </div>
              <span className={`level-badge big l${s.level}`} title={lvl?.behavior}>{s.level}</span>
            </div>
            <div className="brief-hire-view">
              <span className="eyebrow">Your brief</span>
              <p>{s.hire_brief}</p>
              <p><b>Goal:</b> {s.goal}</p>
              <p className="note">Level {s.level}, {lvl?.name}: {lvl?.behavior} Pass mark {s.pass}.</p>
            </div>
          </div>
          {!locked && !done && <div className="row section"><button className="btn primary" onClick={() => onStartCall(s)}><Icon name="talk" />Start the call</button></div>}
          {done && <div className="complete-bar done"><Icon name="check" className="i14" /><b>Passed.</b></div>}
        </>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { fmtDate, roleShort } from '../lib/model.js';

const FORMAT_ICON = { Video: 'video', Read: 'book', Demo: 'play', 'Role-play': 'talk', Quiz: 'check' };

function Sources({ sources, hivemind }) {
  return (
    <div className="trace">
      {sources.map((s) => (
        <a key={s.id} className={`chip src ${s.kind}`} href={hivemind} target="_blank" rel="noreferrer" title={`From Hivemind (${s.kind})`}>
          {s.kind === 'claim' ? s.id : s.kind === 'tool' ? 'Tool' : 'Doc'} · {s.label}
        </a>
      ))}
    </div>
  );
}

function Quiz({ quiz, flagged, onPassed }) {
  const [picked, setPicked] = useState({});
  const passed = quiz.every((q, i) => picked[i] === q.answer);
  React.useEffect(() => { if (passed && Object.keys(picked).length) onPassed?.(); }, [passed]);
  return (
    <div className="quiz">
      {quiz.map((q, i) => {
        const p = picked[i];
        return (
          <div key={i} className={`quiz-q ${q.flag && flagged.has(q.flag) ? 'is-flagged' : ''}`}>
            <b>{i + 1}. {q.q}</b>
            <div className="quiz-opts">
              {q.options.map((o, j) => (
                <button key={j} type="button" disabled={p === q.answer}
                  className={`quiz-opt ${p != null && j === q.answer ? 'right' : ''} ${p === j && j !== q.answer ? 'wrong' : ''}`}
                  onClick={() => setPicked({ ...picked, [i]: j })}>{o}</button>
              ))}
            </div>
            {p != null && <p className={`quiz-why ${p === q.answer ? 'right' : 'wrong'}`}>{p === q.answer ? `Right. ${q.why}` : 'Not quite. Try again.'}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function ModuleDetail({ data, module: m, pending, onBack, onOpenLaunch, hire, done, onComplete, embedded }) {
  const reviews = pending[m.id] ?? [];
  const flagged = new Set(reviews.map((r) => r.launch.id));
  const isFlag = (x) => x?.flag && flagged.has(x.flag);
  return (
    <div className="module-detail">
      {!embedded && <button className="btn ghost small back" onClick={onBack}>← All modules</button>}
      {embedded ? <p className="brief-summary">{m.summary}</p> : <div className="module-head">
        <div>
          <span className="eyebrow">{m.section} · {m.format} · {m.minutes} min</span>
          <h2 className="module-title">{m.title}</h2>
          <p className="brief-summary">{m.summary}</p>
          <div className="module-meta">
            <span>Owner: <b>{m.owner}</b></span>
            <span>Version {m.version}, approved {fmtDate(m.approved)}</span>
            <span>For: {m.roles.map((r) => roleShort(data, r)).join(', ')}</span>
            {m.restricted && <span className="chip flagged"><Icon name="lock" className="i12" />Restricted</span>}
          </div>
        </div>
      </div>}

      {reviews.length > 0 && !hire && (
        <div className="review-note">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b><Icon name="flag" className="i14" /> A launch changed this module. {reviews.length} edit{reviews.length > 1 ? 's are' : ' is'} waiting for {reviews[0].owner}.</b>
            <button className="btn small" onClick={() => onOpenLaunch(reviews[0].launch.id)}>Open the launch review</button>
          </div>
          <p>Until the owner approves, new hires see the current text with the proposed change beside it, so nobody learns the old version.</p>
        </div>
      )}

      {reviews.length > 0 && hire && (
        <div className="review-note"><b><Icon name="flag" className="i14" /> This module is being updated after a launch.</b><p>The highlighted parts show what's changing, so you learn the new version.</p></div>
      )}
      <div className="section-head section"><h2>Sources in Hivemind</h2><p>The module is checked against these every time a launch touches them.</p></div>
      <Sources sources={m.sources} hivemind={data.meta.hivemind} />

      {m.video && (
        <>
          <div className="section-head section"><h2>Video: {m.video.title}</h2><p>{m.video.who} · {m.video.length}</p></div>
          <div className="video-card panel">
            <div className="video-frame" aria-hidden="true"><Icon name="play" /><span>{m.video.who}</span></div>
            <ol className="transcript">
              {m.video.transcript.map((t) => {
                const r = isFlag(t) && reviews.find((x) => x.where.includes(t.t));
                return (
                  <li key={t.t} className={r ? 'is-flagged' : ''}>
                    <span className="ts">{t.t}</span>
                    <span>{t.text}{r && <span className="proposed"><b>Proposed:</b> {r.after}</span>}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      )}

      <div className="section-head section"><h2>Lessons</h2></div>
      <div className="panel lessons">
        {m.lessons.map((l, i) => {
          const r = isFlag(l) && reviews.find((x) => x.where.startsWith(`Lesson ${i + 1}`));
          return (
            <div key={i} className={`lesson ${r ? 'is-flagged' : ''}`}>
              <h3>{i + 1}. {l.title}</h3>
              <p className={r ? 'struck' : ''}>{l.body}</p>
              {r && <p className="proposed"><b>Proposed after the launch:</b> {r.after}</p>}
            </div>
          );
        })}
      </div>

      {m.quiz?.length > 0 && (
        <>
          <div className="section-head section"><h2>Check yourself</h2><p>Quiz questions count toward certification.</p></div>
          <div className="panel"><Quiz quiz={m.quiz} flagged={flagged} onPassed={hire && !done ? () => onComplete(m.id) : undefined} /></div>
        </>
      )}
      {hire && (
        <div className={`complete-bar ${done ? 'done' : ''}`}>
          {done
            ? <><Icon name="check" className="i14" /><b>Done.</b> This module counts toward your path and certification.</>
            : m.quiz?.length
              ? <>Pass the quiz above to mark this done, or answer it when Chloe sends it in Slack.</>
              : <><span>No quiz for this one.</span><button className="btn small primary" onClick={() => onComplete(m.id)}>Mark as done</button></>}
        </div>
      )}
    </div>
  );
}

export default function Curriculum({ data, pending, openId, onOpen, onOpenLaunch, hire, onComplete }) {
  const [role, setRole] = useState(hire?.role ?? 'all');
  const mods = useMemo(() => data.modules.filter((m) => role === 'all' || m.roles.includes('all') || m.roles.includes(role)), [data, role]);
  const open = openId && data.modules.find((m) => m.id === openId);
  if (open) return <ModuleDetail data={data} module={open} pending={pending} onBack={() => onOpen(null)} onOpenLaunch={onOpenLaunch} hire={hire} done={hire?.done.includes(open.id)} onComplete={onComplete} />;

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        {hire ? <span className="note">Your {hire.role.toUpperCase()} path: core modules, then your role track</span> : <div className="tabs" role="tablist" aria-label="Path">
          {data.roles.map((r) => (
            <button key={r.id} role="tab" aria-selected={role === r.id} onClick={() => setRole(r.id)}>{r.id === 'all' ? 'All modules' : `${r.label} path`}</button>
          ))}
        </div>}
        <span className="note">{mods.length} modules · {mods.reduce((s, m) => s + m.minutes, 0)} minutes</span>
      </div>
      {data.sections.map((sec) => {
        const list = mods.filter((m) => m.section === sec);
        if (!list.length) return null;
        return (
          <div key={sec} className="section" style={{ marginTop: 18 }}>
            <div className="section-head"><h2>{sec}</h2></div>
            <div className="module-grid">
              {list.map((m) => {
                const pr = pending[m.id];
                return (
                  <button key={m.id} className={`module-card ${pr ? 'is-flagged' : ''}`} onClick={() => onOpen(m.id)}>
                    <span className="module-fmt"><Icon name={FORMAT_ICON[m.format] ?? 'book'} />{m.format} · {m.minutes} min</span>
                    <b>{m.title}</b>
                    <small>{m.summary}</small>
                    <span className="module-foot">
                      {hire ? (hire.done.includes(m.id) ? <span className="chip current">Done</span> : <span className="chip neutral">To do</span>) : pr ? <span className="chip flagged">In launch review</span> : <span className="chip current">Current</span>}
                      {m.restricted && <span className="chip neutral">Restricted</span>}
                      {!m.roles.includes('all') && <span className="chip neutral">{m.roles.map((r) => roleShort(data, r)).join(' · ')}</span>}
                      <span className="owner">{m.owner}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

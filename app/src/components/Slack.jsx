import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Icon } from './ui.jsx';
import { shortDate } from '../lib/model.js';
import { detectLink } from '../lib/paths.js';
import { QuizBlock } from './StepView.jsx';

const dayLabel = (d, today) => (d === today ? 'Today' : new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));

function ChloeAvatar() {
  return <span className="slack-av chloe" aria-hidden="true">C</span>;
}

function InlineQuiz({ questions, onPassed, passed }) {
  const [picked, setPicked] = useState({});
  const [tries, setTries] = useState({});
  useEffect(() => {
    if (!passed && questions.length && questions.every((q, i) => picked[i] === q.answer)) onPassed?.();
  }, [picked]);
  return (
    <div className="slack-quiz">
      {questions.map((q, i) => {
        const p = picked[i];
        const right = p === q.answer;
        return (
          <div key={i} className="slack-q">
            <b>{q.q}</b>
            <div className="slack-btns">
              {q.options.map((o, j) => (
                <button key={j} type="button" disabled={right || passed}
                  className={`slack-btn ${p === j ? (right ? 'right' : 'wrong') : ''} ${passed && j === q.answer ? 'right' : ''}`}
                  onClick={() => { setPicked({ ...picked, [i]: j }); setTries({ ...tries, [i]: (tries[i] ?? 0) + 1 }); }}>{o}</button>
              ))}
            </div>
            {p != null && <p className={`slack-why ${right ? 'right' : 'wrong'}`}>{right ? 'Correct. ' : 'Not quite, try again. '}{right ? q.why : ''}</p>}
          </div>
        );
      })}
    </div>
  );
}

function ModuleBlock({ m, onOpen }) {
  const intro = m.video ? `Watch: ${m.video.title}` : m.format === 'Demo' ? `Demo: ${m.title}` : m.format === 'Role-play' ? `Read, then practice: ${m.title}` : `Read: ${m.title}`;
  return (
    <div className="slack-card">
      {m.video && (
        <button className="slack-video" onClick={onOpen} aria-label={`Watch ${m.video.title}`}>
          <Icon name="play" /><span>{m.video.who}<small>{m.video.length}</small></span>
        </button>
      )}
      <div className="slack-card-body">
        <b>{intro}</b>
        <span>{m.summary}</span>
        <small>{m.section} · {m.minutes} min · owner {m.owner}</small>
      </div>
      <div className="slack-btns"><button className="slack-btn primary" onClick={onOpen}>{m.video ? 'Watch and read' : 'Open module'}</button></div>
    </div>
  );
}

function StepBlock({ data, step: s, buyers, live, onOpen, onComplete, onStartCall }) {
  const module = s.module && data.modules.find((m) => m.id === s.module);
  const buyer = s.type === 'pitch' && buyers?.find((b) => b.id === s.buyer);
  const link = s.url && detectLink(s.url);
  const checkQuiz = (s.type === 'content' || s.type === 'video') && module?.quiz?.length ? module.quiz : null;
  return (
    <>
      <div className="slack-card">
        {s.type === 'video' && (
          <button className="slack-video" onClick={onOpen} aria-label={`Watch ${s.title}`}>
            <Icon name="play" /><span>{s.presenter || module?.video?.who}<small>{s.length || module?.video?.length}{link ? ` · ${link.provider}` : ''}</small></span>
          </button>
        )}
        <div className="slack-card-body">
          <b>{{ content: 'Read', video: 'Watch', document: 'Open', quiz: 'Quiz', pitch: 'Practice call' }[s.type]}: {s.title}</b>
          {s.type === 'pitch' ? (
            <>
              <span>{buyer?.name}, {buyer?.title} at {buyer?.company} · level {s.level}</span>
              <span className="slack-brief">{s.hire_brief}</span>
              <span><b>Goal:</b> {s.goal}</span>
            </>
          ) : s.type === 'quiz' ? (
            <span>{s.questions.length} questions. Pass mark {s.pass}%.</span>
          ) : (
            <span>{s.note || s.body || module?.summary}</span>
          )}
          <small>Step {s.n}{s.type === 'document' && link ? ` · ${link.provider}` : ''}{module ? ` · ${module.minutes} min` : ''}</small>
        </div>
        <div className="slack-btns">
          {s.type === 'pitch'
            ? <button className="slack-btn primary" onClick={() => onStartCall(s)}>Start the call</button>
            : s.type === 'document' && !s.demo_link
              ? <a className="slack-btn primary" href={s.url} target="_blank" rel="noreferrer">Open in {link?.provider ?? 'a new tab'}</a>
              : s.type !== 'quiz' && <button className="slack-btn primary" onClick={onOpen}>{s.type === 'video' ? 'Watch' : 'Open'}</button>}
        </div>
      </div>
      {live && s.type === 'quiz' && <QuizBlock questions={s.questions} pass={s.pass} onPassed={() => onComplete(s)} />}
      {live && checkQuiz && <><p>When you're done, answer {checkQuiz.length > 1 ? 'these' : 'this'} and I'll mark it complete:</p><InlineQuiz questions={checkQuiz} onPassed={() => onComplete(s)} /></>}
      {live && !checkQuiz && (s.type === 'content' || s.type === 'video' || s.type === 'document') && (
        <div className="slack-btns"><button className="slack-btn" onClick={() => onComplete(s)}>{s.type === 'video' ? 'I watched it' : 'Done'}</button></div>
      )}
    </>
  );
}

function Message({ msg, data, person, buyers, live, onOpenModule, onOpenStep, onComplete, onStartCall, isLive }) {
  const first = person.name.split(' ')[0];
  const mine = msg.from === 'me';
  const head = (
    <div className="slack-meta">
      <b>{mine ? person.name : data.chloe.name}</b>
      {!mine && <span className="slack-app">APP</span>}
      <span>{msg.time}</span>
    </div>
  );
  let body = null;
  switch (msg.kind) {
    case 'text':
      body = <p>{msg.text}</p>;
      break;
    case 'module':
      body = (
        <>
          <p>{msg.live ? `Good morning, ${first}. Here's what's next on your path:` : `Up next for you:`}</p>
          <ModuleBlock m={msg.module} onOpen={() => onOpenModule(msg.module.id)} />
          {msg.live && (
            msg.module.quiz?.length ? (
              <>
                <p>When you're done, answer {msg.module.quiz.length > 1 ? 'these' : 'this'} and I'll mark it complete:</p>
                <InlineQuiz questions={msg.module.quiz} onPassed={() => onComplete(msg.module.id)} />
              </>
            ) : <div className="slack-btns"><button className="slack-btn" onClick={() => onComplete(msg.module.id)}>Mark as done</button></div>
          )}
        </>
      );
      break;
    case 'step':
      body = (
        <>
          <p>{msg.live ? (msg.step.type === 'pitch' ? `Time to practice, ${first}:` : msg.step.type === 'quiz' ? `Quick check, ${first}:` : `${msg.step.type === 'video' ? 'Here’s a video for you' : 'Here’s your next step'}, ${first}:`) : `Step ${msg.step.n} for you:`}</p>
          <StepBlock data={data} step={msg.step} buyers={buyers} live={msg.live} onOpen={() => onOpenStep(msg.step.id)} onComplete={onComplete} onStartCall={onStartCall} />
        </>
      );
      break;
    case 'step-done':
      body = <p className="slack-result"><Icon name="check" className="i14" />Step {msg.step.n} done: <b>{msg.step.title}</b>.{msg.step.type === 'quiz' ? ' Quiz passed.' : msg.step.type === 'pitch' ? ' Call passed.' : ''}</p>;
      break;
    case 'quiz-result':
      body = <p className="slack-result"><Icon name="check" className="i14" />Quiz on <b>{msg.module.title}</b>: {msg.right} of {msg.of} right. Marked complete.</p>;
      break;
    case 'launch':
      body = (
        <>
          <p>Heads up, {first}: the {msg.launch.name} launch {msg.closed ? 'changed' : 'is changing'} {msg.touched.length === 1 ? 'a module' : `${msg.touched.length} modules`} you've already finished ({msg.touched.map((m) => m.title).join('; ')}).{msg.closed ? '' : ' The owners are approving the edits now, and you\'ll see the changes highlighted in each module.'}</p>
          <div className="slack-card slack-launch">
            <div className="slack-card-body">
              <b>{msg.launch.whatChanged.title}</b>
              <ul>{msg.launch.whatChanged.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
            </div>
          </div>
          {msg.quiz && <><p>One refresher question:</p><InlineQuiz questions={[msg.quiz.q]} /></>}
        </>
      );
      break;
    case 'nudge':
      body = (
        <>
          <p><b>{msg.step.title}</b> has been waiting {msg.days} days. Want to pick it up now, or should I ask {person.buddy} to walk you through it?</p>
          <div className="slack-btns">
            <button className="slack-btn" onClick={() => onOpenStep(msg.step.id)}>Pick it up</button>
            <button className="slack-btn">Ask {person.buddy.split(' ')[0]}</button>
          </div>
        </>
      );
      break;
    case 'answer':
      body = (
        <>
          <p>{msg.text}</p>
          {msg.cites?.length > 0 && (
            <div className="slack-cites">From: {msg.cites.map((id) => data.modules.find((m) => m.id === id)).filter(Boolean).map((m, i) => (
              <React.Fragment key={m.id}>{i > 0 && ', '}<button className="toggle-link" onClick={() => onOpenModule(m.id)}>{m.title}</button></React.Fragment>
            ))}</div>
          )}
          {msg.gap && !/logged/i.test(msg.text) && <p className="slack-gap"><Icon name="gap" className="i14" />I've logged this for {msg.owner}. I'll message you when it's answered.</p>}
        </>
      );
      break;
    default:
      body = <p>{msg.text}</p>;
  }
  return (
    <div className={`slack-msg ${isLive ? 'live' : ''}`}>
      {mine ? <Avatar name={person.name} /> : <ChloeAvatar />}
      <div className="slack-content">{head}{body}</div>
    </div>
  );
}

export default function ChloeSlack({ data, person, thread, live, busy, buyers, onOpenModule, onOpenStep, onComplete, onStartCall, onReply, compact }) {
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);
  const today = data.meta.as_of;
  useEffect(() => { if (!compact) endRef.current?.scrollIntoView({ block: 'nearest' }); }, [thread.length]);
  let lastDate = null;
  const send = () => { const t = draft.trim(); if (!t) return; onReply(t); setDraft(''); };
  return (
    <div className="slack">
      <div className="slack-side" aria-hidden="true">
        <div className="slack-ws">{data.chloe.workspace}</div>
        <div className="slack-sec">Channels</div>
        <div className="slack-ch"># general</div>
        <div className="slack-ch"># sales</div>
        <div className="slack-ch"># launches</div>
        <div className="slack-sec">Direct messages</div>
        <div className="slack-ch on"><span className="slack-dot" />{data.chloe.name}</div>
        <div className="slack-ch">{person.manager}</div>
        <div className="slack-ch">{person.buddy}</div>
      </div>
      <div className="slack-main">
        <div className="slack-head"><ChloeAvatar /><div><b>{data.chloe.name}</b><span>{data.chloe.title} · DM with {person.name}</span></div></div>
        <div className="slack-msgs">
          {thread.map((m) => {
            const divider = m.date !== lastDate ? <div className="slack-day"><span>{dayLabel(m.date, today)}</span></div> : null;
            lastDate = m.date;
            return (
              <React.Fragment key={m.id}>
                {divider}
                <Message msg={m} data={data} person={person} buyers={buyers} live={live} onOpenModule={onOpenModule} onOpenStep={onOpenStep} onComplete={onComplete} onStartCall={onStartCall} isLive={m.live} />
              </React.Fragment>
            );
          })}
          {busy && <div className="slack-typing">{data.chloe.name} is typing…</div>}
          <div ref={endRef} />
        </div>
        <div className="slack-input">
          <input type="text" value={draft} placeholder={`Message ${data.chloe.name}${live ? '' : ' (try a sample question, or add an API key)'}`}
            onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} />
          <button className="btn small primary" disabled={busy || !draft.trim()} onClick={send}><Icon name="send" /></button>
        </div>
        {!live && (
          <div className="slack-samples">
            {data.ask_demo.map((x) => <button key={x.q} className="btn small" onClick={() => onReply(x.q)}>{x.q}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}

/** PMM view of Chloe: her rules and a preview of any new hire's thread. */
export function ChloeAdmin({ data, people, selected, onSelect, children }) {
  return (
    <>
      <div className="two-col chloe-admin">
        <div className="panel">
          <h3 className="panel-title">How Chloe works</h3>
          <ul className="checks">{data.chloe.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="panel">
          <h3 className="panel-title">Schedule</h3>
          <dl className="brief-dl">
            <dt>Sends at</dt><dd>{data.chloe.cadence.send_time}, workdays</dd>
            <dt>What she sends</dt><dd>Each step on the hire's path, when its trigger fires</dd>
            <dt>Quizzes</dt><dd>In the thread, with the step's pass mark</dd>
            <dt>Nudges</dt><dd>When a step has waited {data.chloe.cadence.nudge_after_days} days</dd>
          </dl>
        </div>
      </div>
      <div className="section-head section">
        <h2>Preview a thread</h2>
        <select value={selected} onChange={(e) => onSelect(e.target.value)} style={{ width: 'auto' }}>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}, {p.role === 'team' ? 'non-sales' : p.role.toUpperCase()}, day {p.day}</option>)}
        </select>
      </div>
      {children}
    </>
  );
}

export { shortDate };

import React, { useState } from 'react';
import { Avatar, Icon } from './ui.jsx';
import { STEP_TYPES, typeMeta, detectLink, triggerText, newStep } from '../lib/paths.js';

// Paths are assigned to one of three groups of people.
const GROUPS = [
  { id: 'team', label: 'Non-sales', roles: ['team'] },
  { id: 'customer', label: 'AEs, CSMs and AMs', roles: ['ae', 'cs', 'am'] },
  { id: 'sdr', label: 'SDRs and BDRs', roles: ['sdr'] },
];
// Inside the AE, CSM and AM group, a step can go to just some of those roles.
const ROLE_OPTS = [['ae', 'AEs'], ['cs', 'CSMs'], ['am', 'AMs']];
const groupOf = (roles) => GROUPS.find((g) => g.roles.some((r) => roles.includes(r)));

function LinkField({ label, help, value, onChange, want }) {
  const link = detectLink(value);
  const wrongKind = link && want && !['invalid', 'link'].includes(link.kind) && !want.includes(link.kind);
  return (
    <label className="field">
      {label}
      <small>{help}</small>
      <input type="text" value={value} placeholder="Paste a link" onChange={(e) => onChange(e.target.value)} />
      {link && (
        <span className={`link-detect ${link.kind === 'invalid' || wrongKind ? 'bad' : ''}`}>
          <Icon name={link.kind === 'video' ? 'video' : 'layers'} className="i12" />
          {link.kind === 'invalid' ? 'That isn’t a full link yet. Paste the whole URL, starting with https://' : wrongKind ? `${link.provider} link. That works, but it isn’t the usual kind for this step.` : `${link.provider}${link.embed ? ' · will play inside RampTime' : ' · opens in a new tab'}`}
        </span>
      )}
    </label>
  );
}

function Preview({ url }) {
  const link = detectLink(url);
  if (!link?.embed || /acme-/.test(url)) return null;
  return <div className="embed"><iframe src={link.embed} title="Preview" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" loading="lazy" /></div>;
}

function QuizEditor({ step, set }) {
  const qs = step.questions;
  const setQ = (i, patch) => set({ questions: qs.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  return (
    <div className="quiz-edit">
      {qs.map((q, i) => (
        <div key={i} className="qe">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>Question {i + 1}</b>
            {qs.length > 1 && <button className="btn small ghost" onClick={() => set({ questions: qs.filter((_, j) => j !== i) })}>Remove</button>}
          </div>
          <input type="text" value={q.q} placeholder="Ask something a new hire should know" onChange={(e) => setQ(i, { q: e.target.value })} aria-label={`Question ${i + 1}`} />
          {q.options.map((o, j) => (
            <div key={j} className="qe-opt">
              <input type="radio" name={`ans-${step.id}-${i}`} checked={q.answer === j} onChange={() => setQ(i, { answer: j })} aria-label={`Answer ${j + 1} is correct`} />
              <input type="text" value={o} placeholder={`Answer ${j + 1}`} onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} />
              {q.options.length > 2 && <button className="btn small ghost" aria-label="Remove answer" onClick={() => setQ(i, { options: q.options.filter((_, k) => k !== j), answer: q.answer >= j && q.answer > 0 ? q.answer - 1 : q.answer })}><Icon name="close" /></button>}
            </div>
          ))}
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button className="toggle-link" onClick={() => setQ(i, { options: [...q.options, ''] })}>+ Add an answer</button>
            <small className="note">Pick the right answer with the circle.</small>
          </div>
          <input type="text" value={q.why} placeholder="Why it's right, shown after they answer" onChange={(e) => setQ(i, { why: e.target.value })} aria-label="Explanation" />
        </div>
      ))}
      <button className="btn small" onClick={() => set({ questions: [...qs, { q: '', options: ['', '', ''], answer: 0, why: '' }] })}><Icon name="plus" />Add a question</button>
    </div>
  );
}

function StepEditor({ data, buyers, ladder, step, steps, onChange, onDelete, onMove, index, shared }) {
  const set = (patch) => onChange({ ...step, ...patch });
  const t = step.trigger;
  const earlier = steps.slice(0, index);
  const module = step.module && data.modules.find((m) => m.id === step.module);
  return (
    <div className="panel step-editor">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">Step {index + 1} · {typeMeta(step.type).label}</span>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn small ghost" disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
          <button className="btn small ghost" disabled={index === steps.length - 1} onClick={() => onMove(1)}>Move down</button>
          <button className="btn small ghost danger-text" onClick={onDelete}>Delete</button>
        </div>
      </div>
      <label className="field">Title<input type="text" value={step.title} onChange={(e) => set({ title: e.target.value })} /></label>

      <fieldset className="trigger">
        <legend>When does this step go out?</legend>
        <div className="seg" role="radiogroup">
          <button type="button" role="radio" aria-checked={t.kind === 'delay'} className={t.kind === 'delay' ? 'on' : ''} onClick={() => set({ trigger: { kind: 'delay', days: t.days ?? 0 } })}>After a delay</button>
          <button type="button" role="radio" aria-checked={t.kind === 'completed'} disabled={!earlier.length} className={t.kind === 'completed' ? 'on' : ''} onClick={() => set({ trigger: { kind: 'completed', step: earlier.at(-1)?.id, days: 0 } })}>When a step is done</button>
        </div>
        {t.kind === 'delay' ? (
          <div className="row trig-row">
            <input type="number" min="0" max="90" value={t.days} onChange={(e) => set({ trigger: { ...t, days: Math.max(0, Number(e.target.value)) } })} aria-label="Days" />
            <span>days after the new hire's start date{t.days === 0 ? ' (day one)' : ''}</span>
          </div>
        ) : (
          <div className="row trig-row">
            <span>When</span>
            <select value={t.step} onChange={(e) => set({ trigger: { ...t, step: e.target.value } })} aria-label="Step">
              {earlier.map((s, i) => <option key={s.id} value={s.id}>Step {i + 1}: {s.title}</option>)}
            </select>
            <span>is done, plus</span>
            <input type="number" min="0" max="30" value={t.days} onChange={(e) => set({ trigger: { ...t, days: Math.max(0, Number(e.target.value)) } })} aria-label="Extra days" />
            <span>days</span>
          </div>
        )}
      </fieldset>

      {shared && <div className="field">Who in this group gets this step
        <div className="role-checks">
          {ROLE_OPTS.map(([id, label]) => (
            <label key={id}><input type="checkbox" checked={!step.roles?.length || step.roles.includes(id)}
              onChange={(e) => {
                const cur = step.roles?.length ? step.roles : ROLE_OPTS.map((r) => r[0]);
                const next = e.target.checked ? [...new Set([...cur, id])] : cur.filter((r) => r !== id);
                set({ roles: next.length === ROLE_OPTS.length ? undefined : next });
              }} />{label}</label>
          ))}
        </div>
        <small className="note">Leave all three ticked for everyone on the path.</small>
      </div>}

      {step.type === 'content' && (
        <>
          <label className="field">From the curriculum<small>Link a module, and its lessons and launch reviews come with it. Or write the lesson here.</small>
            <select value={step.module ?? ''} onChange={(e) => set({ module: e.target.value || undefined })}>
              <option value="">Write my own</option>
              {data.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </label>
          <label className="field">{module ? 'Intro from Chloe' : 'Lesson'}<textarea rows={module ? 2 : 6} value={step.body} onChange={(e) => set({ body: e.target.value })} placeholder={module ? module.summary : 'Write the lesson. Short paragraphs work best in Slack.'} /></label>
        </>
      )}

      {step.type === 'video' && (
        <>
          <LinkField label="Video link" help="Vimeo, Google Drive, YouTube or Loom. Make sure sharing lets anyone at the company view it." value={step.url} onChange={(url) => set({ url })} want={['video', 'drive']} />
          <Preview url={step.url} />
          <div className="row">
            <label className="field" style={{ flex: 2 }}>Who's in it<input type="text" value={step.presenter} onChange={(e) => set({ presenter: e.target.value })} placeholder="Maya Chen, CEO" /></label>
            <label className="field" style={{ flex: 1 }}>Length<input type="text" value={step.length} onChange={(e) => set({ length: e.target.value })} placeholder="6:40" /></label>
          </div>
          <label className="field">What to watch for<textarea rows={2} value={step.note} onChange={(e) => set({ note: e.target.value })} /></label>
          <label className="field">Transcript from the curriculum<small>Optional. Lets launch reviews check what's said in the video.</small>
            <select value={step.module ?? ''} onChange={(e) => set({ module: e.target.value || undefined })}>
              <option value="">None</option>
              {data.modules.filter((m) => m.video).map((m) => <option key={m.id} value={m.id}>{m.video.title} ({m.video.who})</option>)}
            </select>
          </label>
        </>
      )}

      {step.type === 'document' && (
        <>
          <LinkField label="Google Drive link" help="A Google Doc, Sheet, Slides deck, or any Drive file. Use 'Anyone at Acme with the link can view'." value={step.url} onChange={(url) => set({ url })} want={['document', 'drive']} />
          <Preview url={step.url} />
          <label className="field">What to do with it<textarea rows={3} value={step.note} onChange={(e) => set({ note: e.target.value })} placeholder="Skim sections 2 and 3. Make a copy of the template." /></label>
        </>
      )}

      {step.type === 'quiz' && (
        <>
          <label className="field" style={{ maxWidth: 200 }}>Pass mark (%)<input type="number" min="0" max="100" value={step.pass} onChange={(e) => set({ pass: Number(e.target.value) })} /></label>
          <QuizEditor step={step} set={set} />
        </>
      )}

      {step.type === 'pitch' && (
        <>
          <div className="row">
            <label className="field" style={{ flex: 2 }}>Buyer
              <select value={step.buyer} onChange={(e) => set({ buyer: e.target.value })}>
                {buyers.map((b) => <option key={b.id} value={b.id}>{b.name}, {b.title}, {b.company}</option>)}
              </select>
            </label>
            <label className="field" style={{ flex: 1 }}>Difficulty
              <select value={step.level} onChange={(e) => set({ level: Number(e.target.value) })}>
                {ladder.map((l) => <option key={l.level} value={l.level}>{l.level}. {l.name}</option>)}
              </select>
            </label>
            <label className="field" style={{ flex: 1 }}>Pass mark<input type="number" min="0" max="100" value={step.pass} onChange={(e) => set({ pass: Number(e.target.value) })} /></label>
          </div>
          <div className="brief-pair">
            <label className="field brief-buyer">
              <span><Icon name="lock" className="i12" />Instructions for the buyer</span>
              <small>What the buyer is trying to do, what they know, and what they'll only reveal to good questions. Never shown to the new hire.</small>
              <textarea rows={5} value={step.buyer_brief} onChange={(e) => set({ buyer_brief: e.target.value })} />
            </label>
            <label className="field brief-hire">
              <span><Icon name="people" className="i12" />Instructions for the new hire</span>
              <small>The situation and what they're trying to do. This is all the new hire sees.</small>
              <textarea rows={5} value={step.hire_brief} onChange={(e) => set({ hire_brief: e.target.value })} />
            </label>
          </div>
          <label className="field">Goal<small>Shown to the new hire, and used to grade the call.</small><input type="text" value={step.goal} onChange={(e) => set({ goal: e.target.value })} /></label>
        </>
      )}
    </div>
  );
}

export default function PathBuilder({ data, paths, buyers, ladder, people, onChange, onAddPath, onPreview }) {
  const [pid, setPid] = useState(paths[0]?.id);
  const [sid, setSid] = useState(null);
  const [adding, setAdding] = useState(false);
  const path = paths.find((p) => p.id === pid) ?? paths[0];
  const steps = path.steps;
  const sel = steps.find((s) => s.id === sid);
  const setPath = (patch) => onChange({ ...path, ...patch });
  const setSteps = (next) => setPath({ steps: next });
  const assigned = people.filter((p) => path.roles.includes(p.role));

  const addStep = (type) => {
    const s = newStep(type, steps);
    setSteps([...steps, s]);
    setSid(s.id);
    setAdding(false);
  };
  const del = (id) => {
    const i = steps.findIndex((s) => s.id === id);
    const prev = steps[i - 1];
    // Anything waiting on the deleted step now waits on the one before it.
    setSteps(steps.filter((s) => s.id !== id).map((s) => (s.trigger.kind === 'completed' && s.trigger.step === id
      ? { ...s, trigger: prev ? { ...s.trigger, step: prev.id } : { kind: 'delay', days: s.trigger.days ?? 0 } } : s)));
    setSid(null);
  };
  const move = (id, dir) => {
    const i = steps.findIndex((s) => s.id === id);
    const j = i + dir;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    // A step can only wait on an earlier one.
    const fixed = next.map((s, k) => {
      if (s.trigger.kind !== 'completed') return s;
      const dep = next.findIndex((x) => x.id === s.trigger.step);
      return dep < k ? s : { ...s, trigger: k > 0 ? { ...s.trigger, step: next[k - 1].id } : { kind: 'delay', days: 0 } };
    });
    setSteps(fixed);
  };

  return (
    <div className="builder">
      <div className="builder-paths">
        <span className="nav-group-label" style={{ padding: '0 2px 4px' }}>Paths</span>
        {paths.map((p) => (
          <button key={p.id} className="persona-option" aria-pressed={p.id === path.id} onClick={() => { setPid(p.id); setSid(null); }}>
            <span style={{ flex: 1 }}>
              <span className="name" style={{ display: 'block' }}>{p.name}</span>
              <span className="meta">{p.steps.length} steps · {groupOf(p.roles)?.label ?? 'Not assigned yet'}</span>
            </span>
          </button>
        ))}
        <button className="btn small" onClick={() => { const id = onAddPath(); setPid(id); setSid(null); }}><Icon name="plus" />New path</button>
      </div>

      <div className="builder-main">
        <div className="panel path-meta">
          <div className="row">
            <label className="field" style={{ flex: 2 }}>Path name<input type="text" value={path.name} onChange={(e) => setPath({ name: e.target.value })} /></label>
            <label className="field" style={{ flex: 1 }}>Owner<input type="text" value={path.owner} onChange={(e) => setPath({ owner: e.target.value })} /></label>
          </div>
          <label className="field">Who it's for<input type="text" value={path.audience} onChange={(e) => setPath({ audience: e.target.value })} /></label>
          <div className="field">Assigned to
            <div className="role-checks">
              {GROUPS.map((g) => {
                const taken = paths.find((p) => p.id !== path.id && g.roles.some((r) => p.roles.includes(r)));
                const on = g.roles.some((r) => path.roles.includes(r));
                return (
                  <label key={g.id} title={taken ? `Assigned to ${taken.name}` : ''}>
                    <input type="radio" name={`group-${path.id}`} checked={on} disabled={Boolean(taken)} onChange={() => setPath({ roles: g.roles })} />
                    {g.label}{taken ? ' (has its own path)' : ''}
                  </label>
                );
              })}
            </div>
            <small className="note">Every new hire in the group gets this path. Each group has one path.</small>
          </div>
          {assigned.length > 0 && (
            <div className="row assigned">
              <span className="note">On this path now:</span>
              {assigned.map((p) => <button key={p.id} className="chip neutral" onClick={() => onPreview(p.id)} title="See it as them"><Avatar name={p.name} />{p.name}</button>)}
            </div>
          )}
        </div>

        <div className="section-head section"><h2>Steps</h2><p>Chloe sends each step in Slack when its trigger fires.</p></div>
        <ol className="timeline">
          {steps.map((s, i) => {
            const m = typeMeta(s.type);
            return (
              <li key={s.id} className={`tl-step ${s.id === sid ? 'on' : ''}`}>
                <button className="tl-card" onClick={() => setSid(s.id === sid ? null : s.id)} aria-expanded={s.id === sid}>
                  <span className={`tl-icon t-${s.type}`}><Icon name={m.icon} /></span>
                  <span className="tl-body">
                    <span className="tl-trigger">{triggerText(s, steps)}</span>
                    <b>{i + 1}. {s.title}</b>
                    <small>
                      {m.label}
                      {s.type === 'pitch' && ` · ${buyers.find((b) => b.id === s.buyer)?.name}, level ${s.level}`}
                      {s.type === 'quiz' && ` · ${s.questions.length} questions, pass at ${s.pass}%`}
                      {(s.type === 'video' || s.type === 'document') && (s.url ? ` · ${detectLink(s.url)?.provider}` : s.module ? ' · from the curriculum' : ' · no link yet')}
                      {s.type === 'content' && (s.module ? ' · from the curriculum' : ' · written here')}
                    </small>
                  </span>
                  {s.roles?.length > 0 && <span className="chip neutral">{s.roles.map((r) => ROLE_OPTS.find((x) => x[0] === r)?.[1]).join(', ')} only</span>}
                </button>
                {s.id === sid && (
                  <StepEditor data={data} buyers={buyers} ladder={ladder} step={s} steps={steps} index={i}
                    shared={groupOf(path.roles)?.id === 'customer'} onChange={(ns) => setSteps(steps.map((x) => (x.id === s.id ? ns : x)))} onDelete={() => del(s.id)} onMove={(dir) => move(s.id, dir)} />
                )}
              </li>
            );
          })}
        </ol>

        {adding ? (
          <div className="panel add-step">
            <b>Add a step</b>
            <div className="add-grid">
              {STEP_TYPES.map((t) => (
                <button key={t.id} className="add-type" onClick={() => addStep(t.id)}>
                  <span className={`tl-icon t-${t.id}`}><Icon name={t.icon} /></span><b>{t.label}</b><small>{t.blurb}</small>
                </button>
              ))}
            </div>
            <button className="btn small ghost" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        ) : (
          <button className="btn add-btn" onClick={() => setAdding(true)}><Icon name="plus" />Add a step</button>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Overview from './components/Overview.jsx';
import Curriculum from './components/Curriculum.jsx';
import People from './components/People.jsx';
import Buyers from './components/Buyers.jsx';
import HireHome from './components/HireHome.jsx';
import ChloeSlack, { ChloeAdmin } from './components/Slack.jsx';
import Ask from './components/Ask.jsx';
import Launches from './components/Launches.jsx';
import Gaps from './components/Gaps.jsx';
import Tour from './components/Tour.jsx';
import { SettingsDialog, LaunchDialog } from './components/Dialogs.jsx';
import { Icon } from './components/ui.jsx';
import { pendingByModule, personView, roleLabel, launchStatus, unlockedLevels } from './lib/model.js';
import { buildThread } from './lib/chloe.js';
import { pathFor, schedule, demoCompletions } from './lib/paths.js';
import PathBuilder from './components/PathBuilder.jsx';
import StepView, { StepStatus } from './components/StepView.jsx';
import { typeMeta } from './lib/paths.js';
const typeMetaIcon = (t) => typeMeta(t).icon;
const TYPE_LABEL = { content: 'Content', video: 'Video', document: 'Document', quiz: 'Quiz', pitch: 'Persona pitch' };
import { runAsk, runBuyerReply, runGrade, runLaunchReview } from './lib/agent.js';

const REPO_URL = 'https://github.com/jamesallgood99/ramptime';

const NAV = [
  { group: 'Start', items: [{ id: 'overview', label: 'Overview', icon: 'home' }] },
  { group: 'Learn', items: [
    { id: 'builder', label: 'Path builder', hint: 'steps', icon: 'layers' },
    { id: 'curriculum', label: 'Curriculum', hint: 'modules', icon: 'book' },
    { id: 'people', label: 'People', hint: 'paths', icon: 'people' },
    { id: 'chloe', label: 'Chloe', hint: 'in Slack', icon: 'ask' },
    { id: 'buyers', label: 'Buyers', hint: 'calls', icon: 'talk' },
    { id: 'ask', label: 'Ask', hint: 'Q&A', icon: 'check' },
  ] },
  { group: 'Keep it current', items: [
    { id: 'launches', label: 'Launches', hint: 'reviews', icon: 'launch' },
    { id: 'gaps', label: 'Gaps', hint: 'unanswered', icon: 'gap' },
  ] },
];

const HIRE_NAV = [
  { group: 'My onboarding', items: [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'chloe', label: 'Chloe', hint: 'in Slack', icon: 'ask' },
    { id: 'content', label: 'My path', hint: 'steps', icon: 'book' },
    { id: 'buyers', label: 'Buyers', hint: 'calls', icon: 'talk' },
  ] },
];

const store = {
  get(k, fallback, session = false) {
    try { const v = (session ? sessionStorage : localStorage).getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(k, v, session = false) { try { (session ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

function loadSettings() {
  const prefs = store.get('rt.prefs', {});
  const key = store.get('rt.key', '', false) || store.get('rt.key', '', true);
  return { apiKey: key, rememberKey: Boolean(store.get('rt.key', '', false)), model: prefs.model ?? 'claude-sonnet-5-5' };
}

const track = (name, params) => { try { window.gtag?.('event', name, params); } catch { /* analytics blocked */ } };

function HirePath({ sched, buyers, onOpen }) {
  return (
    <ol className="timeline hire-timeline">
      {sched.steps.map((st) => (
        <li key={st.id} className={`tl-step s-${st.status}`}>
          <button className="tl-card" onClick={() => onOpen(st.id)}>
            <span className={`tl-icon t-${st.type}`}><Icon name={typeMetaIcon(st.type)} /></span>
            <span className="tl-body">
              <b>{st.n}. {st.title}</b>
              <small>{TYPE_LABEL[st.type]}{st.type === 'pitch' ? ` · ${buyers.find((b) => b.id === st.buyer)?.name}, level ${st.level}` : ''}{st.type === 'quiz' ? ` · ${st.questions.length} questions` : ''}</small>
            </span>
            <StepStatus s={st} />
          </button>
        </li>
      ))}
    </ol>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [launches, setLaunches] = useState([]);
  const [gaps, setGaps] = useState([]);
  const [askHistory, setAskHistory] = useState([]);
  const [settings, setSettings] = useState(loadSettings);
  const [view, setView] = useState(() => (store.get('rt.viewAs', 'pmm') === 'pmm' ? 'overview' : 'home'));
  const [openModule, setOpenModule] = useState(null);
  const [openPerson, setOpenPerson] = useState(null);
  const [openLaunch, setOpenLaunch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [viewAs, setViewAs] = useState(() => store.get('rt.viewAs', 'pmm'));
  const [progress, setProgressState] = useState(() => store.get('rt.progress', {}));
  const [stepDone, setStepDoneState] = useState(() => store.get('rt.steps', {}));
  const [paths, setPaths] = useState(null);
  const [openStep, setOpenStep] = useState(null);
  const [pitch, setPitch] = useState(null);
  const [replies, setReplies] = useState({});
  const [buyers, setBuyers] = useState(null);
  const [ladder, setLadder] = useState(null);
  const [callBuyer, setCallBuyer] = useState(null);
  const [chloePreview, setChloePreview] = useState('p3');
  const abortRef = useRef(null);

  useEffect(() => {
    fetch('./data/ramptime.json')
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => { setData(d); setLaunches(d.launches); setGaps(d.gaps); setBuyers(store.get('rt.buyers', null) ?? d.buyers); setLadder(store.get('rt.ladder', null) ?? d.difficulty); setPaths(store.get('rt.paths', null) ?? d.paths); })
      .catch(() => setLoadError('Could not load data/ramptime.json.'));
  }, []);

  useEffect(() => { track('page_view_tab', { tab: view }); }, [view]);

  const live = Boolean(settings.apiKey);
  const pending = useMemo(() => pendingByModule(launches), [launches]);
  // Progress a visitor makes while viewing as a new hire is saved in this browser and merged over the demo data.
  const people = useMemo(() => (data ? data.people.map((p) => {
    const extra = progress[p.id] ?? [];
    return personView(data, { ...p, done: [...p.done, ...extra.filter((id) => !p.done.includes(id))] }, launches);
  }) : []), [data, launches, progress]);
  // Each person's path and schedule. Demo completions come from the modules they've done; steps finished in this browser are added on top.
  const scheds = useMemo(() => {
    if (!data || !paths) return {};
    const out = {};
    for (const p of people) {
      const path = pathFor(paths, p.role);
      const completions = { ...demoCompletions(path, data.people.find((x) => x.id === p.id)), ...(stepDone[p.id] ?? {}) };
      out[p.id] = { path, ...schedule({ path, person: p, completions, today: data.meta.as_of }) };
    }
    return out;
  }, [data, paths, people, stepDone]);
  const hire = viewAs !== 'pmm' ? people.find((p) => p.id === viewAs) : null;
  const liveData = useMemo(() => (data && buyers && ladder ? { ...data, buyers, difficulty: ladder } : data), [data, buyers, ladder]);
  const threadFor = (person) => person && scheds[person.id] && buildThread({ data, person, path: scheds[person.id].path, sched: scheds[person.id], launches, replies: replies[person.id] ?? [] });
  const facts = useMemo(() => {
    if (!data) return null;
    const p = personView(data, data.people.find((x) => x.id === 'p3'), data.launches);
    return {
      modules: data.modules.length, company: data.meta.company, people: data.people.length,
      roles: data.roles.filter((r) => r.id !== 'all').map((r) => r.short),
      person: { ...p, roleLabel: roleLabel(data, p.role) },
      practice: data.practice_demo, launch: data.launches[0], gaps: [...data.gaps].sort((a, b) => b.asked - a.asked),
      paths: data.paths, buyers: data.buyers,
      sched: (() => { const raw = data.people.find((x) => x.id === 'p3'); const path = pathFor(data.paths, raw.role); return { path, ...schedule({ path, person: p, completions: demoCompletions(path, raw), today: data.meta.as_of }) }; })(),
    };
  }, [data]);

  const setProgress = (next) => { setProgressState(next); store.set('rt.progress', next); };
  const complete = (pid, mid) => {
    const p = people.find((x) => x.id === pid);
    if (!p || p.done.includes(mid)) return;
    track('module_complete', { module: mid });
    setProgress({ ...progress, [pid]: [...(progress[pid] ?? []), mid] });
  };
  const switchView = (v) => { setViewAs(v); store.set('rt.viewAs', v); setView(v === 'pmm' ? 'overview' : 'home'); setOpenModule(null); setOpenPerson(null); setOpenLaunch(null); setCallBuyer(null); track('view_as', { as: v === 'pmm' ? 'pmm' : 'new_hire' }); };
  const completeStep = (pid, step) => {
    const sc = scheds[pid];
    const row = sc?.steps.find((x) => x.id === step.id);
    if (!row || row.status !== 'available') return;
    track('step_complete', { type: step.type });
    const next = { ...stepDone, [pid]: { ...(stepDone[pid] ?? {}), [step.id]: data.meta.as_of } };
    setStepDoneState(next);
    store.set('rt.steps', next);
    if (step.module) complete(pid, step.module);
  };
  const savePath = (np) => { const next = paths.map((p) => (p.id === np.id ? np : p)); setPaths(next); store.set('rt.paths', next); };
  const addPath = () => {
    const np = { id: `path-${Date.now().toString(36)}`, name: 'New path', audience: '', roles: [], description: '', owner: 'PMM lead', steps: [] };
    const next = [...paths, np]; setPaths(next); store.set('rt.paths', next); return np.id;
  };
  const openStepView = (id) => { setView('content'); setOpenStep(id); setPitch(null); window.scrollTo?.(0, 0); };
  const startCall = (step) => { setPitch(step); setView('buyers'); window.scrollTo?.(0, 0); };
  const saveBuyer = (b) => { const next = buyers.map((x) => (x.id === b.id ? b : x)); setBuyers(next); store.set('rt.buyers', next); };
  const saveLadder = (l) => { setLadder(l); store.set('rt.ladder', l); };
  const resetDemo = () => { ['rt.progress', 'rt.buyers', 'rt.ladder', 'rt.steps', 'rt.paths'].forEach((k) => store.del(k)); setProgressState({}); setStepDoneState({}); setBuyers(data.buyers); setLadder(data.difficulty); setPaths(data.paths); setReplies({}); };

  const chloeReply = async (person, q) => {
    const add = (m) => setReplies((r) => ({ ...r, [person.id]: [...(r[person.id] ?? []), m] }));
    add({ from: 'me', kind: 'text', text: q });
    track('chloe_question', { role: person.role });
    if (!live) {
      const hit = data.ask_demo.find((x) => x.q === q);
      const gap = hit?.gap && gaps.find((g) => g.id === hit.gap);
      if (gap) setGaps((gs) => gs.map((g) => (g.id === hit.gap ? { ...g, asked: g.asked + 1 } : g)));
      add({ from: 'chloe', kind: 'answer', text: hit ? hit.a : 'Add a Claude API key in Settings and I can answer anything from your curriculum. In demo mode I only know the sample questions.', cites: hit?.cites ?? [], gap: Boolean(gap), owner: gap?.owner });
      return;
    }
    const res = await guard(null, (signal) => runAsk({ settings, data, role: person.role, question: q, signal, name: data.chloe.name }));
    if (!res) return;
    const owner = res.answered ? null : logGap(person.role, q, res.suggested_module).owner;
    add({ from: 'chloe', kind: 'answer', text: res.answer, cites: res.cites, gap: !res.answered, owner });
  };

  const go = (v) => { setView(v); setOpenModule(null); setOpenPerson(null); setOpenLaunch(null); setCallBuyer(null); setOpenStep(null); setPitch(null); window.scrollTo?.(0, 0); };
  const toModule = (id) => { setView('curriculum'); setOpenModule(id); window.scrollTo?.(0, 0); };
  const toLaunch = (id) => { setView('launches'); setOpenLaunch(id); window.scrollTo?.(0, 0); };
  const toPerson = (id) => { setView('people'); setOpenPerson(id); window.scrollTo?.(0, 0); };
  const needKey = () => setDialog('settings');

  const saveSettings = (s) => {
    store.del('rt.key');
    if (s.apiKey) store.set('rt.key', s.apiKey, !s.rememberKey);
    store.set('rt.prefs', { model: s.model });
    setSettings(s);
    setDialog(null);
  };

  async function guard(label, fn) {
    setError('');
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    if (label) setStatus({ label });
    try { return await fn(ctrl.signal); } catch (e) { if (e.name !== 'AbortError') setError(e.message); return null; } finally { setBusy(false); setStatus(null); }
  }

  const logGap = (role, q, module) => {
    const m = data.modules.find((x) => x.id === module);
    const gap = { id: `g${Date.now()}`, q, asked: 1, roles: [role], module: m?.id ?? null, owner: m?.owner ?? 'PMM lead', status: 'open', note: 'Logged from Ask in this session.' };
    setGaps((g) => [gap, ...g]);
    return gap;
  };

  const ask = async (role, q) => {
    track('ask_question', { role });
    if (!live) {
      const hit = data.ask_demo.find((x) => x.q === q);
      if (!hit) return needKey();
      const owner = hit.gap ? gaps.find((g) => g.id === hit.gap)?.owner : null;
      if (hit.gap) setGaps((gs) => gs.map((g) => (g.id === hit.gap ? { ...g, asked: g.asked + 1 } : g)));
      setAskHistory((h) => [...h, { role, q, a: hit.a, cites: hit.cites, answered: hit.answered, owner }]);
      return;
    }
    const res = await guard('Checking the curriculum', (signal) => runAsk({ settings, data, role, question: q, signal }));
    if (!res) return;
    let owner = null;
    if (!res.answered) owner = logGap(role, q, res.suggested_module).owner;
    setAskHistory((h) => [...h, { role, q, a: res.answer, cites: res.cites, answered: res.answered, owner }]);
  };

  const buyerReply = (buyer, scenario, level, transcript) => guard(null, (signal) => runBuyerReply({ settings, data: liveData, buyer, scenario, level, transcript, signal }));
  const grade = (scenario, level, transcript) => { track('grade_roleplay', { scenario: scenario.id, level }); return guard('Grading the call', (signal) => runGrade({ settings, data: liveData, scenario, level, transcript, signal })); };

  const setReview = (rid, state) => {
    setLaunches((ls) => ls.map((l) => ({ ...l, reviews: l.reviews.map((r) => (r.id === rid ? { ...r, state } : r)) })));
  };

  const reviewLaunch = async (launch, notes) => {
    if (!live) return needKey();
    track('launch_review', { kind: launch.kind });
    const res = await guard(`Checking ${data.modules.length} modules against the launch`, (signal) => runLaunchReview({ settings, data, launch, notes, signal }));
    if (!res) return;
    const valid = new Set(data.modules.map((m) => m.id));
    const owners = Object.fromEntries(data.modules.map((m) => [m.id, m.owner]));
    const fresh = res.reviews.filter((r) => valid.has(r.module)).map((r, i) => ({ ...r, id: `${launch.id}-ai${Date.now()}-${i}`, owner: owners[r.module], state: 'pending' }));
    setLaunches((ls) => ls.map((l) => (l.id === launch.id ? {
      ...l, status: l.status === 'scheduled' ? 'review' : l.status,
      reviews: [...l.reviews.filter((r) => r.state !== 'pending'), ...fresh],
      whatChanged: { roles: ['all'], title: `What changed: ${l.name}`, bullets: res.what_changed },
    } : l)));
  };

  const newLaunch = async (form) => {
    setDialog(null);
    const l = { id: `launch-${Date.now()}`, name: form.name, date: form.date, kind: form.kind, status: 'review', summary: form.notes, hivemind: [], reviews: [] };
    setLaunches((ls) => [l, ...ls]);
    toLaunch(l.id);
    if (live) await reviewLaunch(l, form.notes);
  };

  if (loadError) return <div className="main"><div className="banner error">{loadError}</div></div>;
  if (!data || !buyers || !paths) return <div className="main"><p className="note">Loading…</p></div>;

  const inReview = launches.filter((l) => launchStatus(l) === 'review').length;
  const heads = {
    overview: ['RampTime', `Onboarding for ${data.meta.company}, built on the Product Marketing OS. Every new hire learns the company, the market and their role from the same sources every other tool reads, and every launch updates what they learn.`],
    curriculum: ['Curriculum', 'Core modules for everyone, then a track for each role. Each module names its owner and the Hivemind sources it depends on.'],
    people: ['People', 'Every new hire’s path, certification gates and ramp milestones.'],
    buyers: ['Buyers', 'Synthetic buyers built from the Hivemind personas. Give each one a personality, and set how hard they get as new hires move through the course.'],
    builder: ['Path builder', 'Build an onboarding path for each kind of hire. Every step is content, a video, a document, a quiz or a persona pitch, and goes out after a delay or when an earlier step is done.'],
    chloe: ['Chloe', 'The onboarding assistant. She messages each new hire in Slack with what to read and watch next, quizzes them in the thread, and answers questions from the curriculum.'],
    ask: ['Ask', 'New hires ask anything. RampTime answers from the approved curriculum or says it doesn’t know.'],
    launches: ['Launches', 'After every launch, RampTime checks the whole curriculum against it and drafts the edits. A launch isn’t done until its curriculum is.'],
    gaps: ['Gaps', 'Questions RampTime couldn’t answer, routed to the people who own the answer.'],
  };

  const hireHeads = hire && {
    home: null,
    chloe: [`${data.chloe.name}`, 'Your onboarding assistant in Slack. She sends your reading and videos, quizzes you in the thread, and answers questions from the curriculum.'],
    content: ['My path', 'Every step on your onboarding path, in order. Steps unlock on a set day or when you finish the one before.'],
    buyers: ['Buyers', 'Practice sales calls with synthetic buyers. They get harder as you move through the course.'],
  };
  const unlocked = unlockedLevels(ladder, hire);
  const nav = hire ? HIRE_NAV : NAV;
  const head = hire ? hireHeads[view] : heads[view];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--ink)" />
            <path d="M7 24h5v-5h5v-5h5V9h3" fill="none" stroke="var(--b)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="brand-name">RampTime</span>
        </div>
        <label className="view-as">
          <span>Viewing as</span>
          <select value={viewAs} onChange={(e) => switchView(e.target.value)}>
            <option value="pmm">PMM lead (admin)</option>
            <optgroup label="A new hire">
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}, {p.role === 'team' ? (p.title ?? 'non-sales') : p.role.toUpperCase()}</option>)}
            </optgroup>
          </select>
        </label>
        <nav className="nav" aria-label="Main">
          {nav.map((g) => (
            <React.Fragment key={g.group}>
              <div className="nav-group-label">{g.group}</div>
              {g.items.map((it) => (
                <button key={it.id} aria-current={view === it.id ? 'page' : undefined} onClick={() => go(it.id)}>
                  <Icon name={it.icon} />{it.label}
                  {it.id === 'launches' && inReview > 0 ? <span className="nav-count">{inReview}</span> : it.hint && <span className="verb-hint">{it.hint}</span>}
                </button>
              ))}
            </React.Fragment>
          ))}
        </nav>
        {!hire && <><div className="side-card">
          <h4>Company</h4>
          <div className="big">{data.meta.company}</div>
          <div className="sub">{data.modules.length} modules, {data.roles.length - 1} role tracks</div>
        </div>
        <div className="side-card">
          <h4>Context from</h4>
          <a className="big" href={data.meta.hivemind} target="_blank" rel="noreferrer">Hivemind</a>
          <div className="sub">Personas, messaging, pricing, competitors and launches</div>
        </div></>}
        {hire && (
          <div className="side-card">
            <h4>Your progress</h4>
            <div className="big">{scheds[hire.id].done} of {scheds[hire.id].total} steps</div>
            <div className="mini-bar" style={{ marginTop: 8 }}><span style={{ width: `${scheds[hire.id].pct * 100}%` }} /></div>
            <div className="sub">Day {hire.day} · buyer level {Math.max(...unlocked)}</div>
          </div>
        )}
        <div className="sidebar-foot">
          <span className={`mode-pill ${live ? 'live' : 'demo'}`}>{live ? `Live: ${settings.model}` : 'Demo data'}</span>
          <button className="btn small" onClick={() => setDialog('settings')}><Icon name="settings" />Settings</button>
          {(Object.keys(progress).length > 0 || Object.keys(stepDone).length > 0 || store.get('rt.paths', null)) && <button className="btn small ghost" onClick={resetDemo}>Reset demo progress</button>}
          <a className="btn small ghost" href={REPO_URL} target="_blank" rel="noreferrer"><Icon name="github" />Source and PRD</a>
        </div>
      </aside>

      <main className="main">
        {!live && (
          <div className="banner">
            <span>You're looking at demo data for a fictional company. Add your Claude API key to ask questions, role-play with buyers and run launch reviews live.</span>
            <button className="btn small" onClick={() => setDialog('settings')}>Add API key</button>
          </div>
        )}
        {error && (
          <div className="banner error" role="alert"><span>{error}</span><button className="btn small" onClick={() => setError('')}>Dismiss</button></div>
        )}
        {status && (
          <div className="panel" style={{ marginBottom: 18 }} role="status">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <span>{status.label}…</span>
              <button className="btn small" onClick={() => abortRef.current?.abort()}>Stop</button>
            </div>
            <div className="progress"><span style={{ width: '40%' }} /></div>
          </div>
        )}

        {!(openModule || openPerson || openLaunch || (hire && openStep && view === 'content')) && head && (
          <header className="page-head">
            <div><h1>{head[0]}</h1><p>{head[1]}</p></div>
          </header>
        )}

        {hire && view === 'home' && <HireHome data={data} person={hire} path={scheds[hire.id].path} sched={scheds[hire.id]} thread={threadFor(hire)} ladder={ladder} unlocked={unlocked} buyers={buyers}
          onGo={go} onOpenStep={openStepView} onCallBuyer={(id) => { setCallBuyer(id); setPitch(null); setView('buyers'); }} />}
        {hire && view === 'chloe' && <ChloeSlack data={data} person={hire} thread={threadFor(hire)} live={live} busy={busy} buyers={buyers}
          onOpenModule={toModule} onOpenStep={openStepView} onComplete={(st) => completeStep(hire.id, st)} onStartCall={startCall} onReply={(q) => chloeReply(hire, q)} />}
        {hire && view === 'content' && (() => {
          const sc = scheds[hire.id];
          const st = openStep && sc.steps.find((x) => x.id === openStep);
          if (st) return <StepView data={data} step={st} buyers={buyers} ladder={ladder} pending={pending} onBack={() => setOpenStep(null)} onComplete={(x) => completeStep(hire.id, x)} onStartCall={startCall} onOpenLaunch={toLaunch} />;
          return <HirePath sched={sc} buyers={buyers} onOpen={openStepView} />;
        })()}
        {view === 'buyers' && <Buyers key={`${viewAs}-${callBuyer}-${pitch?.id}`} data={liveData} buyers={buyers} ladder={ladder} person={hire} admin={!hire} initialBuyer={callBuyer} live={live} busy={busy}
          pitch={hire ? pitch : null} onBackToStep={() => openStepView(pitch.id)}
          onPitchGraded={(g) => { if (g.overall >= pitch.pass) { completeStep(hire.id, pitch); openStepView(pitch.id); } }}
          unlocked={unlocked} onSaveBuyer={saveBuyer} onLadder={saveLadder} onReply={buyerReply} onGrade={grade} needKey={needKey} />}
        {!hire && view === 'builder' && <PathBuilder data={data} paths={paths} buyers={buyers} ladder={ladder} people={people} onChange={savePath} onAddPath={addPath} onPreview={(pid) => switchView(pid)} />}
        {!hire && view === 'chloe' && (() => { const p = people.find((x) => x.id === chloePreview); return (
          <ChloeAdmin data={data} people={people} selected={chloePreview} onSelect={setChloePreview}>
            <ChloeSlack data={data} person={p} thread={threadFor(p)} live={live} busy={busy} compact buyers={buyers}
              onOpenModule={toModule} onOpenStep={() => switchView(p.id)} onComplete={(st) => completeStep(p.id, st)} onStartCall={() => switchView(p.id)} onReply={(q) => chloeReply(p, q)} />
          </ChloeAdmin>); })()}

        {!hire && view === 'overview' && <Overview data={data} launches={launches} pending={pending} people={people} gaps={gaps} onGo={go} onOpenLaunch={toLaunch} onOpenPerson={toPerson} />}
        {!hire && view === 'curriculum' && <Curriculum data={data} pending={pending} openId={openModule} onOpen={setOpenModule} onOpenLaunch={toLaunch} />}
        {!hire && view === 'people' && <People data={data} people={people.map((p) => ({ ...p, steps: scheds[p.id] }))} openId={openPerson} onOpen={setOpenPerson} onOpenModule={toModule} onPractice={() => go('buyers')} />}
        {!hire && view === 'ask' && <Ask data={data} live={live} busy={busy} history={askHistory} onAsk={ask} onOpenModule={toModule} onGo={go} />}
        {!hire && view === 'launches' && (
          <Launches data={data} launches={launches} live={live} busy={busy} openId={openLaunch} onOpen={setOpenLaunch}
            onSet={setReview} onOpenModule={toModule} onRunReview={reviewLaunch} onNewLaunch={() => setDialog('launch')} />
        )}
        {!hire && view === 'gaps' && <Gaps data={data} gaps={gaps} onOpenModule={toModule} onSetStatus={(id, status) => setGaps((gs) => gs.map((g) => (g.id === id ? { ...g, status } : g)))} />}
      </main>

      {dialog === 'settings' && <SettingsDialog settings={settings} onSave={saveSettings} onClose={() => setDialog(null)} />}
      {dialog === 'launch' && <LaunchDialog live={live} onSave={newLaunch} onClose={() => setDialog(null)} />}
      <Tour facts={facts} onGo={(v) => { if (viewAs !== 'pmm') { setViewAs('pmm'); store.set('rt.viewAs', 'pmm'); } go(v); }} />
    </div>
  );
}

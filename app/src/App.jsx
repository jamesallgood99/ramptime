import React, { useEffect, useMemo, useRef, useState } from 'react';
import Overview from './components/Overview.jsx';
import Curriculum from './components/Curriculum.jsx';
import People from './components/People.jsx';
import Practice from './components/Practice.jsx';
import Ask from './components/Ask.jsx';
import Launches from './components/Launches.jsx';
import Gaps from './components/Gaps.jsx';
import Tour from './components/Tour.jsx';
import { SettingsDialog, LaunchDialog } from './components/Dialogs.jsx';
import { Icon } from './components/ui.jsx';
import { pendingByModule, personView, roleLabel, launchStatus } from './lib/model.js';
import { runAsk, runBuyerReply, runGrade, runLaunchReview } from './lib/agent.js';

const REPO_URL = 'https://github.com/jamesallgood99/ramptime';

const NAV = [
  { group: 'Start', items: [{ id: 'overview', label: 'Overview', icon: 'home' }] },
  { group: 'Learn', items: [
    { id: 'curriculum', label: 'Curriculum', hint: 'modules', icon: 'book' },
    { id: 'people', label: 'People', hint: 'paths', icon: 'people' },
    { id: 'practice', label: 'Practice', hint: 'role-play', icon: 'talk' },
    { id: 'ask', label: 'Ask', hint: 'Q&A', icon: 'ask' },
  ] },
  { group: 'Keep it current', items: [
    { id: 'launches', label: 'Launches', hint: 'reviews', icon: 'launch' },
    { id: 'gaps', label: 'Gaps', hint: 'unanswered', icon: 'gap' },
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

export default function App() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [launches, setLaunches] = useState([]);
  const [gaps, setGaps] = useState([]);
  const [askHistory, setAskHistory] = useState([]);
  const [settings, setSettings] = useState(loadSettings);
  const [view, setView] = useState('overview');
  const [openModule, setOpenModule] = useState(null);
  const [openPerson, setOpenPerson] = useState(null);
  const [openLaunch, setOpenLaunch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    fetch('./data/ramptime.json')
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => { setData(d); setLaunches(d.launches); setGaps(d.gaps); })
      .catch(() => setLoadError('Could not load data/ramptime.json.'));
  }, []);

  useEffect(() => { track('page_view_tab', { tab: view }); }, [view]);

  const live = Boolean(settings.apiKey);
  const pending = useMemo(() => pendingByModule(launches), [launches]);
  const people = useMemo(() => (data ? data.people.map((p) => personView(data, p, launches)) : []), [data, launches]);
  const facts = useMemo(() => {
    if (!data) return null;
    const p = personView(data, data.people.find((x) => x.id === 'p3'), data.launches);
    return {
      modules: data.modules.length, company: data.meta.company, people: data.people.length,
      roles: data.roles.filter((r) => r.id !== 'all').map((r) => r.short),
      person: { ...p, roleLabel: roleLabel(data, p.role) },
      practice: data.practice_demo, launch: data.launches[0], gaps: [...data.gaps].sort((a, b) => b.asked - a.asked),
    };
  }, [data]);

  const go = (v) => { setView(v); setOpenModule(null); setOpenPerson(null); setOpenLaunch(null); window.scrollTo?.(0, 0); };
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
    if (label) setProgress({ label });
    try { return await fn(ctrl.signal); } catch (e) { if (e.name !== 'AbortError') setError(e.message); return null; } finally { setBusy(false); setProgress(null); }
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

  const buyerReply = (scenario, transcript) => guard(null, (signal) => runBuyerReply({ settings, data, scenario, transcript, signal }));
  const grade = (scenario, transcript) => { track('grade_roleplay', { scenario: scenario.id }); return guard('Grading the role-play', (signal) => runGrade({ settings, data, scenario, transcript, signal })); };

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
  if (!data) return <div className="main"><p className="note">Loading…</p></div>;

  const inReview = launches.filter((l) => launchStatus(l) === 'review').length;
  const heads = {
    overview: ['RampTime', `Onboarding for ${data.meta.company}, built on the Product Marketing OS. Every new hire learns the company, the market and their role from the same sources every other tool reads, and every launch updates what they learn.`],
    curriculum: ['Curriculum', 'Core modules for everyone, then a track for each role. Each module names its owner and the Hivemind sources it depends on.'],
    people: ['People', 'Every new hire’s path, certification gates and ramp milestones.'],
    practice: ['Practice', 'Role-play against AI buyers built from the Hivemind personas, then get graded against the current curriculum.'],
    ask: ['Ask', 'New hires ask anything. RampTime answers from the approved curriculum or says it doesn’t know.'],
    launches: ['Launches', 'After every launch, RampTime checks the whole curriculum against it and drafts the edits. A launch isn’t done until its curriculum is.'],
    gaps: ['Gaps', 'Questions RampTime couldn’t answer, routed to the people who own the answer.'],
  };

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
        <nav className="nav" aria-label="Main">
          {NAV.map((g) => (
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
        <div className="side-card">
          <h4>Company</h4>
          <div className="big">{data.meta.company}</div>
          <div className="sub">{data.modules.length} modules, {data.roles.length - 1} role tracks</div>
        </div>
        <div className="side-card">
          <h4>Context from</h4>
          <a className="big" href={data.meta.hivemind} target="_blank" rel="noreferrer">Hivemind</a>
          <div className="sub">Personas, messaging, pricing, competitors and launches</div>
        </div>
        <div className="sidebar-foot">
          <span className={`mode-pill ${live ? 'live' : 'demo'}`}>{live ? `Live: ${settings.model}` : 'Demo data'}</span>
          <button className="btn small" onClick={() => setDialog('settings')}><Icon name="settings" />Settings</button>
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
        {progress && (
          <div className="panel" style={{ marginBottom: 18 }} role="status">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <span>{progress.label}…</span>
              <button className="btn small" onClick={() => abortRef.current?.abort()}>Stop</button>
            </div>
            <div className="progress"><span style={{ width: '40%' }} /></div>
          </div>
        )}

        {!(openModule || openPerson || openLaunch) && (
          <header className="page-head">
            <div><h1>{heads[view][0]}</h1><p>{heads[view][1]}</p></div>
          </header>
        )}

        {view === 'overview' && <Overview data={data} launches={launches} pending={pending} people={people} gaps={gaps} onGo={go} onOpenLaunch={toLaunch} onOpenPerson={toPerson} />}
        {view === 'curriculum' && <Curriculum data={data} pending={pending} openId={openModule} onOpen={setOpenModule} onOpenLaunch={toLaunch} />}
        {view === 'people' && <People data={data} people={people} openId={openPerson} onOpen={setOpenPerson} onOpenModule={toModule} onPractice={() => go('practice')} />}
        {view === 'practice' && <Practice data={data} live={live} busy={busy} demo={data.practice_demo} onReply={buyerReply} onGrade={grade} needKey={needKey} />}
        {view === 'ask' && <Ask data={data} live={live} busy={busy} history={askHistory} onAsk={ask} onOpenModule={toModule} onGo={go} />}
        {view === 'launches' && (
          <Launches data={data} launches={launches} live={live} busy={busy} openId={openLaunch} onOpen={setOpenLaunch}
            onSet={setReview} onOpenModule={toModule} onRunReview={reviewLaunch} onNewLaunch={() => setDialog('launch')} />
        )}
        {view === 'gaps' && <Gaps data={data} gaps={gaps} onOpenModule={toModule} onSetStatus={(id, status) => setGaps((gs) => gs.map((g) => (g.id === id ? { ...g, status } : g)))} />}
      </main>

      {dialog === 'settings' && <SettingsDialog settings={settings} onSave={saveSettings} onClose={() => setDialog(null)} />}
      {dialog === 'launch' && <LaunchDialog live={live} onSave={newLaunch} onClose={() => setDialog(null)} />}
      <Tour facts={facts} onGo={go} />
    </div>
  );
}

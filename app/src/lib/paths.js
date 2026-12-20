// Onboarding paths: steps, triggers, links and each new hire's schedule.

export const STEP_TYPES = [
  { id: 'content', label: 'Content', icon: 'book', blurb: 'A lesson, written here or from the curriculum' },
  { id: 'video', label: 'Video', icon: 'video', blurb: 'From Vimeo, Google Drive, YouTube or Loom' },
  { id: 'document', label: 'Document', icon: 'doc', blurb: 'A Google Doc, Sheet, Slides deck or Drive file' },
  { id: 'quiz', label: 'Quiz', icon: 'check', blurb: 'Multiple-choice questions with a pass mark' },
  { id: 'pitch', label: 'Persona pitch', icon: 'talk', blurb: 'A practice call with a synthetic buyer' },
];
export const typeMeta = (id) => STEP_TYPES.find((t) => t.id === id) ?? STEP_TYPES[0];

/** Recognize a pasted link and say how to embed or open it. */
export function detectLink(raw) {
  const url = (raw ?? '').trim();
  if (!url) return null;
  let m;
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return { provider: 'Vimeo', kind: 'video', embed: `https://player.vimeo.com/video/${m[1]}` };
  if ((m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/))) return { provider: 'YouTube', kind: 'video', embed: `https://www.youtube.com/embed/${m[1]}` };
  if ((m = url.match(/loom\.com\/(?:share|embed)\/([\w-]+)/))) return { provider: 'Loom', kind: 'video', embed: `https://www.loom.com/embed/${m[1]}` };
  if ((m = url.match(/docs\.google\.com\/(document|spreadsheets|presentation|forms)\/d\/([\w-]+)/))) {
    const label = { document: 'Google Doc', spreadsheets: 'Google Sheet', presentation: 'Google Slides', forms: 'Google Form' }[m[1]];
    return { provider: label, kind: 'document', embed: `https://docs.google.com/${m[1]}/d/${m[2]}/preview` };
  }
  if ((m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/))) return { provider: 'Google Drive', kind: 'drive', embed: `https://drive.google.com/file/d/${m[1]}/preview` };
  if (/^https?:\/\//.test(url)) return { provider: new URL(url).hostname.replace(/^www\./, ''), kind: 'link', embed: null };
  return { provider: 'Not a link yet', kind: 'invalid', embed: null };
}

export const triggerText = (step, steps) => {
  const t = step.trigger;
  if (t.kind === 'delay') return t.days ? `${t.days} day${t.days === 1 ? '' : 's'} after start` : 'On day one';
  const i = steps.findIndex((s) => s.id === t.step);
  const name = i >= 0 ? `step ${i + 1}` : 'a removed step';
  return t.days ? `${t.days} day${t.days === 1 ? '' : 's'} after ${name} is done` : `When ${name} is done`;
};

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export const pathFor = (paths, role) => paths.find((p) => p.roles.includes(role));

/** The steps this person sees: role-only steps for other roles are dropped. */
export function stepsFor(path, role) {
  return path ? path.steps.filter((s) => !s.roles?.length || s.roles.includes(role)) : [];
}

/**
 * Work out each step's release date and status for one person.
 * completions: { stepId: 'YYYY-MM-DD' } for steps they've finished.
 * A step waiting on a step this role skips waits on the nearest earlier step instead.
 */
export function schedule({ path, person, completions, today }) {
  const all = path?.steps ?? [];
  const mine = stepsFor(path, person.role);
  const mineIds = new Set(mine.map((s) => s.id));
  const resolveDep = (id) => {
    let i = all.findIndex((s) => s.id === id);
    while (i >= 0 && !mineIds.has(all[i].id)) i -= 1;
    return i >= 0 ? all[i].id : null;
  };
  const out = [];
  const byId = {};
  for (const s of mine) {
    let release = null;
    let waitingOn = null;
    if (s.trigger.kind === 'delay') release = addDays(person.start, s.trigger.days ?? 0);
    else {
      const dep = resolveDep(s.trigger.step);
      if (!dep) release = person.start;
      else if (completions[dep]) release = addDays(completions[dep], s.trigger.days ?? 0);
      else waitingOn = byId[dep];
    }
    const doneOn = completions[s.id] ?? null;
    const status = doneOn ? 'done' : release && release <= today ? 'available' : release ? 'scheduled' : 'waiting';
    const row = { ...s, n: out.length + 1, release, doneOn, status, waitingOn };
    byId[s.id] = row;
    out.push(row);
  }
  const done = out.filter((s) => s.status === 'done').length;
  return { steps: out, done, total: out.length, pct: out.length ? done / out.length : 0, next: out.find((s) => s.status === 'available') };
}

/**
 * Demo completions: a step linked to a curriculum module is done when the person finished the module.
 * Quizzes, documents and pitches count as done when a later step on the path is done.
 * Completion dates follow release order, one or two a day, so the schedule reads like a real one.
 */
export function demoCompletions(path, person) {
  const steps = stepsFor(path, person.role);
  const ids = new Set(steps.map((s) => s.id));
  const doneMods = new Set(person.done);
  let lastDone = -1;
  steps.forEach((s, i) => { if (s.module && doneMods.has(s.module)) lastDone = i; });
  const all = path?.steps ?? [];
  const dep = (id) => { let i = all.findIndex((s) => s.id === id); while (i >= 0 && !ids.has(all[i].id)) i -= 1; return i >= 0 ? all[i].id : null; };
  const result = {};
  const perDay = {};
  steps.forEach((s, i) => {
    const isDone = s.module ? doneMods.has(s.module) : i < lastDone;
    if (!isDone) return;
    // Done no earlier than the step was released, and two steps a day at most.
    const t = s.trigger;
    let date = t.kind === 'delay' ? addDays(person.start, t.days ?? 0) : (dep(t.step) && result[dep(t.step)] ? addDays(result[dep(t.step)], t.days ?? 0) : person.start);
    const prev = Object.values(result).sort().at(-1);
    if (prev && prev > date) date = prev;
    while ((perDay[date] ?? 0) >= 2) date = addDays(date, 1);
    perDay[date] = (perDay[date] ?? 0) + 1;
    result[s.id] = date;
  });
  return result;
}

export function newStep(type, steps) {
  const id = `st-${Date.now().toString(36)}`;
  const prev = steps.at(-1);
  const base = { id, type, title: `New ${typeMeta(type).label.toLowerCase()}`, trigger: prev ? { kind: 'completed', step: prev.id, days: 0 } : { kind: 'delay', days: 0 } };
  if (type === 'content') return { ...base, body: '' };
  if (type === 'video') return { ...base, url: '', presenter: '', length: '', note: '' };
  if (type === 'document') return { ...base, url: '', note: '' };
  if (type === 'quiz') return { ...base, pass: 80, questions: [{ q: '', options: ['', '', ''], answer: 0, why: '' }] };
  return { ...base, buyer: 'gloria', level: 1, hire_brief: '', buyer_brief: '', goal: '', pass: 70 };
}

// Builds Chloe's Slack DM with one new hire from their path, their progress and the launches.
// Nothing here is stored: the thread is derived, so it always matches the curriculum as it is now.

import { roleShort, launchStatus } from './model.js';

const addWorkdays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  let left = n;
  while (left > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) left -= 1; }
  while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};
const min = (a, b) => (a < b ? a : b);

/** Messages are { id, date, time, from: 'chloe' | 'me', kind, ... } in date order. */
export function buildThread({ data, person, launches, sessionDone = [], replies = [] }) {
  const today = data.meta.as_of;
  const first = person.name.split(' ')[0];
  const perDay = data.chloe.cadence.modules_per_day;
  const msgs = [];
  const push = (m) => msgs.push({ time: data.chloe.cadence.send_time, from: 'chloe', ...m });

  push({
    id: 'welcome', date: person.start, kind: 'text',
    text: `Welcome to ${data.meta.company}, ${first}! I'm Chloe, your onboarding assistant. Each workday at ${data.chloe.cadence.send_time} I'll send you what to read and watch next, then quiz you right here. Your path has ${person.total} modules: the core every new hire takes, then the ${roleShort(data, person.role)} track. Ask me anything along the way. Your manager is ${person.manager} and your buddy is ${person.buddy}.`,
  });

  // Modules finished before today, spread over workdays at the cadence. Ones finished in this session land today.
  const earlier = person.path.filter((m) => person.done.includes(m.id) && !sessionDone.includes(m.id));
  earlier.forEach((m, i) => {
    const date = min(addWorkdays(person.start, Math.floor(i / perDay)), today);
    push({ id: `send-${m.id}`, date, kind: 'module', module: m });
    push({ id: `quiz-${m.id}`, date, time: '', kind: 'quiz-result', module: m, right: m.quiz?.length ?? 0, of: m.quiz?.length ?? 0 });
  });

  // Launch notes for anyone who had already finished a module the launch changed.
  for (const l of launches) {
    if (l.status === 'scheduled' || l.date < person.start || !l.whatChanged) continue;
    const touched = [...new Set(l.reviews.map((r) => r.module))].filter((id) => person.done.includes(id));
    if (!touched.length) continue;
    const quizMod = data.modules.find((m) => touched.includes(m.id) && m.quiz?.some((q) => q.flag === l.id));
    push({
      id: `launch-${l.id}`, date: min(addWorkdays(l.date, 1), today), kind: 'launch', launch: l, closed: launchStatus(l) === 'done',
      touched: touched.map((id) => data.modules.find((m) => m.id === id)),
      quiz: quizMod ? { module: quizMod, q: quizMod.quiz.find((q) => q.flag === l.id) } : null,
    });
  }

  const stuckMod = person.stuck && person.path.find((m) => m.id === person.stuck.module);
  if (stuckMod && !person.done.includes(stuckMod.id)) {
    push({ id: 'nudge', date: today, time: '8:45 AM', kind: 'nudge', module: stuckMod, days: person.stuck.days });
  }

  sessionDone.forEach((id) => {
    const m = data.modules.find((x) => x.id === id);
    if (!m) return;
    push({ id: `send-${id}`, date: today, kind: 'module', module: m });
    push({ id: `quiz-${id}`, date: today, time: '', kind: 'quiz-result', module: m, right: m.quiz?.length ?? 0, of: m.quiz?.length ?? 0 });
  });

  // Today's drop: the next modules on the path, with the quiz open in the thread.
  const next = person.path.filter((m) => !person.done.includes(m.id)).slice(0, 1);
  next.forEach((m) => push({ id: `today-${m.id}`, date: today, kind: 'module', module: m, live: true }));
  if (!next.length) push({ id: 'finished', date: today, kind: 'text', text: `That's your whole path, ${first}. Nice work. I'll still message you when a launch changes something you've learned.` });

  replies.forEach((r, i) => msgs.push({ id: `r${i}`, date: today, time: 'now', ...r }));

  return msgs.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
}

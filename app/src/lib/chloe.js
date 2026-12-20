// Builds Chloe's Slack DM with one new hire from their onboarding path, their progress and the launches.
// Nothing here is stored: the thread is derived, so it always matches the path as it is now.

import { launchStatus } from './model.js';

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const min = (a, b) => (a < b ? a : b);
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

/** Messages are { id, date, time, from: 'chloe' | 'me', kind, ... }, in date order. */
export function buildThread({ data, person, path, sched, launches, replies = [] }) {
  const today = data.meta.as_of;
  const first = person.name.split(' ')[0];
  const time = data.chloe.cadence.send_time;
  const msgs = [];
  let seq = 0;
  const push = (m) => msgs.push({ time, from: 'chloe', seq: seq++, ...m });

  push({
    id: 'welcome', date: person.start, kind: 'text',
    text: `Welcome to ${data.meta.company}, ${first}! I'm ${data.chloe.name}, your onboarding assistant. You're on the ${path?.name ?? 'core'} path: ${sched.total} steps, sent here as they unlock. Some arrive on a set day, others as soon as you finish the one before. I'll quiz you right here, and you can ask me anything along the way. Your manager is ${person.manager} and your buddy is ${person.buddy}.`,
  });

  for (const s of sched.steps) {
    if (!s.release || s.release > today) continue;
    push({ id: `step-${s.id}`, date: s.release, kind: 'step', step: s, live: s.status === 'available' });
    if (s.doneOn) push({ id: `done-${s.id}`, date: s.doneOn, time: '', kind: 'step-done', step: s });
  }

  // Launch heads-ups for anyone who had already finished a module the launch changed.
  for (const l of launches) {
    if (l.status === 'scheduled' || l.date < person.start || !l.whatChanged) continue;
    const touched = [...new Set(l.reviews.map((r) => r.module))].filter((id) => person.done.includes(id));
    if (!touched.length) continue;
    const quizMod = data.modules.find((m) => touched.includes(m.id) && m.quiz?.some((q) => q.flag === l.id));
    push({
      id: `launch-${l.id}`, date: min(addDays(l.date, 1), today), kind: 'launch', launch: l, closed: launchStatus(l) === 'done',
      touched: touched.map((id) => data.modules.find((m) => m.id === id)),
      quiz: quizMod ? { module: quizMod, q: quizMod.quiz.find((q) => q.flag === l.id) } : null,
    });
  }

  // Nudge on anything that has sat untouched for too long.
  const stale = sched.steps.find((s) => s.status === 'available' && daysBetween(s.release, today) >= data.chloe.cadence.nudge_after_days);
  if (stale) push({ id: 'nudge', date: today, time: '8:45 AM', kind: 'nudge', step: stale, days: daysBetween(stale.release, today), early: true });

  if (sched.total && sched.done === sched.total) {
    push({ id: 'finished', date: today, kind: 'text', text: `That's your whole path, ${first}. Nice work. I'll still message you when a launch changes something you've learned.` });
  } else if (!sched.next) {
    const upcoming = sched.steps.find((s) => s.status === 'scheduled');
    const when = upcoming && new Date(`${upcoming.release}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    push({ id: 'waiting', date: today, kind: 'text', text: upcoming ? `You're caught up, ${first}. Next up is "${upcoming.title}" on ${when}.` : `You're caught up for now, ${first}.` });
  }

  replies.forEach((r, i) => msgs.push({ id: `r${i}`, date: today, time: 'now', seq: seq++, ...r }));

  return msgs.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.early !== b.early ? (a.early ? -1 : 1) : a.seq - b.seq));
}

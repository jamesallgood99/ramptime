// Derived state: which modules a launch has put under review, each person's path, and progress.

export const DAY = 86400000;
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY);
export const fmtDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const shortDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** All reviews across launches, flattened, with their launch. */
export function allReviews(launches) {
  return launches.flatMap((l) => l.reviews.map((r) => ({ ...r, launch: l })));
}

/** moduleId -> pending reviews that block it. A module is "in review" until every edit a launch proposed is approved. */
export function pendingByModule(launches) {
  const out = {};
  for (const r of allReviews(launches)) if (r.state === 'pending') (out[r.module] ??= []).push(r);
  return out;
}

export function launchProgress(l) {
  const total = l.reviews.length;
  const approved = l.reviews.filter((r) => r.state === 'approved').length;
  return { total, approved, ready: total > 0 && approved === total };
}

/** Status a launch should show, given its reviews. A launch is only done when its curriculum is. */
export function launchStatus(l) {
  if (l.status === 'scheduled') return 'scheduled';
  const p = launchProgress(l);
  return p.ready ? 'done' : 'review';
}

/** The modules on a person's path: core plus their role track, in curriculum order. */
export function pathFor(data, role) {
  return data.modules.filter((m) => m.roles.includes('all') || m.roles.includes(role));
}

export function certsFor(data, role) {
  return data.certifications.filter((c) => c.role === 'all' || c.role === role);
}

export function personView(data, p, launches) {
  const path = pathFor(data, p.role);
  const done = new Set(p.done);
  const complete = path.filter((m) => done.has(m.id)).length;
  const day = daysBetween(p.start, data.meta.as_of) + 1;
  const certs = certsFor(data, p.role).map((c) => {
    const score = p.certs?.[c.id];
    const left = c.modules.filter((id) => !done.has(id));
    return { ...c, score, passed: score != null && score >= c.pass, left };
  });
  // A launch after your start date that changed a module you'd already done means a refresher and a quiz re-take.
  const changed = new Set(launches
    .filter((l) => l.status !== 'scheduled' && l.date >= p.start)
    .flatMap((l) => l.reviews.map((r) => r.module))
    .filter((id) => done.has(id)));
  const next = path.find((m) => !done.has(m.id));
  return { ...p, path, complete, total: path.length, pct: complete / path.length, day, certs, recert: [...changed], next };
}

export const roleLabel = (data, id) => data.roles.find((r) => r.id === id)?.label ?? id;
export const roleShort = (data, id) => data.roles.find((r) => r.id === id)?.short ?? id;
export const moduleById = (data, id) => data.modules.find((m) => m.id === id);

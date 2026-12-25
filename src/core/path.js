// One balloon is one line. These functions find out whether a figure can be drawn in one line, and in which order.
// An edge is { a, b, w }: the two joints a bubble connects, and its length.

const degrees = (edges) => { const d = new Map(); for (const { a, b } of edges) { d.set(a, (d.get(a) ?? 0) + 1); d.set(b, (d.get(b) ?? 0) + 1); } return d; };
export const oddJoints = (edges) => [...degrees(edges)].filter(([, n]) => n % 2).map(([v]) => v);

export function pieces(edges) { // the separate parts of a figure, as lists of edge numbers
  const at = new Map(), out = [], seen = new Set();
  edges.forEach((e, i) => { for (const v of [e.a, e.b]) at.set(v, [...(at.get(v) ?? []), i]); });
  edges.forEach((_, first) => {
    if (seen.has(first)) return; const todo = [first], got = []; seen.add(first);
    while (todo.length) { const i = todo.pop(); got.push(i); for (const v of [edges[i].a, edges[i].b]) for (const j of at.get(v)) if (!seen.has(j)) { seen.add(j); todo.push(j); } }
    out.push(got.sort((x, y) => x - y));
  });
  return out;
}

// Theorem 2 of Demaine, Demaine and Hart: a connected figure with o > 0 odd joints takes o/2 balloons, and one with none takes 1.
export const fewest = (edges) => pieces(edges).reduce((n, p) => n + Math.max(1, oddJoints(p.map((i) => edges[i])).length / 2), 0);

// Walks along every edge once (Hierholzer). Returns [{ e, from, to }], or null when there is no such walk.
export function walk(edges, start) {
  if (!edges.length || pieces(edges).length > 1) return null;
  const odd = oddJoints(edges); if (odd.length > 2) return null;
  const first = odd.length ? (odd.includes(start) ? start : odd[0]) : start ?? edges[0].a;
  const at = new Map(), used = new Set(); edges.forEach((e, i) => { for (const v of new Set([e.a, e.b])) at.set(v, [...(at.get(v) ?? []), i]); });
  if (!at.has(first)) return null;
  const stack = [{ v: first, by: null }], out = [];
  while (stack.length) {
    const top = stack.at(-1), l = at.get(top.v); while (l.length && used.has(l[0])) l.shift();
    if (l.length) { const e = l.shift(); used.add(e); stack.push({ v: edges[e].a === top.v ? edges[e].b : edges[e].a, by: { e, from: top.v } }); }
    else { stack.pop(); if (top.by) out.push({ ...top.by, to: top.v }); }
  }
  return out.reverse();
}

// Splits a figure into the fewest walks: join the odd joints in pairs, walk around everything, and cut the added joins again.
export function split(edges) {
  const out = [];
  for (const p of pieces(edges)) {
    const mine = p.map((i) => edges[i]), odd = oddJoints(mine), added = []; for (let i = 0; i + 1 < odd.length; i += 2) added.push({ a: odd[i], b: odd[i + 1], w: 0 });
    const all = walk([...mine, ...added]), parts = [[]];
    for (const s of all) if (s.e >= mine.length) parts.push([]); else parts.at(-1).push({ ...s, e: p[s.e] });
    if (added.length) { const last = parts.pop(); parts[0] = [...last, ...parts[0]]; }
    out.push(...parts.filter((x) => x.length));
  }
  return out;
}

// The shortest set of bubbles to double so that at most `keep` odd joints are left (the Chinese postman's trick).
export function doubling(edges, keep = 2) {
  const odd = oddJoints(edges); if (odd.length <= keep) return { extra: [], cm: 0 };
  if (odd.length > 14 || pieces(edges).length > 1) return null;
  const near = new Map(); edges.forEach((e, i) => { if (e.a !== e.b) { near.set(e.a, [...(near.get(e.a) ?? []), [e.b, i]]); near.set(e.b, [...(near.get(e.b) ?? []), [e.a, i]]); } });
  const from = odd.map((s) => { const far = new Map([[s, 0]]), by = new Map(), done = new Set(); for (;;) { let v = null; for (const [k, d] of far) if (!done.has(k) && (v === null || d < far.get(v))) v = k; if (v === null) return { far, by }; done.add(v); for (const [u, i] of near.get(v) ?? []) if (far.get(v) + edges[i].w < (far.get(u) ?? Infinity)) { far.set(u, far.get(v) + edges[i].w); by.set(u, [v, i]); } } });
  const memo = new Map();
  const best = (left, skips) => { // left: which odd joints are still open, as bits
    if (!left) return { cm: 0, pairs: [] }; const key = left * 16 + skips; if (memo.has(key)) return memo.get(key);
    const i = 31 - Math.clz32(left), rest = left & ~(1 << i); let win = { cm: Infinity, pairs: [] };
    if (skips) { const r = best(rest, skips - 1); if (r.cm < win.cm) win = r; }
    for (let j = 0; j < i; j++) if (rest & (1 << j)) { const r = best(rest & ~(1 << j), skips), cm = r.cm + from[i].far.get(odd[j]); if (cm < win.cm) win = { cm, pairs: [...r.pairs, [i, j]] }; }
    memo.set(key, win); return win;
  };
  const { cm, pairs } = best((1 << odd.length) - 1, keep), extra = [];
  for (const [i, j] of pairs) for (let v = odd[j]; v !== odd[i];) { const [u, e] = from[i].by.get(v); extra.push(e); v = u; }
  return { extra, cm };
}

// When does each twist stop coming undone? A twist is safe once its joint is twisted together with another one, or once it is a
// corner of a closed loop. Twist p sits after bubble p. The answer has the number of bubbles that exist at that moment.
export function safeAt(seq) {
  const at = [seq[0].from, ...seq.map((s) => s.to)], m = seq.length, out = [];
  for (let p = 1; p < m; p++) {
    let t = Infinity;
    for (let q = 0; q <= m; q++) if (q !== p && at[q] === at[p]) t = Math.min(t, Math.max(p, q));
    for (let i = 0; i < p; i++) for (let j = p + 1; j < t && j <= m; j++) if (at[i] === at[j]) t = j;
    out.push(t);
  }
  return out;
}
// How many bubbles are in your hands, added up over all steps.
export function effort(seq) {
  const safe = safeAt(seq); let sum = 0, most = 0;
  for (let t = 1; t < seq.length; t++) { let first = 0; for (let p = 1; p <= t && !first; p++) if (safe[p - 1] > t) first = p; const n = first ? t - first + 2 : 0; sum += n; most = Math.max(most, n); }
  return { sum, most, loose: safe.flatMap((t, i) => (t === Infinity ? [i + 1] : [])) };
}

// Looks for the order that leaves the least to hold on to. Tries up to `tries` turns, so big figures get a good order, not always the best.
export function bestWalk(edges, { start = null, tries = 12000 } = {}) {
  const plain = walk(edges, start ?? edges[0]?.a); if (!plain) return null;
  const score = (seq) => { const e = effort(seq); let jumps = 0; seq.forEach((s, i) => { if (i && s.e < seq[i - 1].e) jumps += 0.02; }); return e.sum + 3 * e.most + (seq[0].from === edges[0].a ? 0 : 2.5) + jumps; };
  let best = plain, cost = score(plain), left = tries; const odd = oddJoints(edges), used = new Uint8Array(edges.length), seq = [];
  const starts = start !== null && (!odd.length || odd.includes(start)) ? [start] : odd.length ? odd : [...degrees(edges).keys()];
  const whole = (v) => { const rest = edges.filter((_, i) => !used[i]); return !rest.length || (pieces(rest).length === 1 && rest.some((e) => e.a === v || e.b === v)); };
  const go = (v) => {
    if (left-- <= 0) return;
    if (seq.length === edges.length) { const c = score(seq); if (c < cost - 1e-9) { cost = c; best = seq.slice(); } return; }
    const same = new Set();
    for (let i = 0; i < edges.length && left > 0; i++) {
      const e = edges[i]; if (used[i] || (e.a !== v && e.b !== v)) continue; const to = e.a === v ? e.b : e.a, key = `${typeof to}${to}|${e.w}`; if (same.has(key)) continue; same.add(key);
      used[i] = 1; if (whole(to)) { seq.push({ e: i, from: v, to }); go(to); seq.pop(); } used[i] = 0;
    }
  };
  const share = Math.ceil(tries / starts.length); for (const s of starts.sort((a, b) => (b === edges[0].a) - (a === edges[0].a))) { left = share; go(s); }
  return best;
}

// One long balloon curls itself into the figure. Every stretch keeps its length: only the bends between them open and close.
import { V } from "./shape.js";
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), clamp = (x) => Math.min(1, Math.max(0, x));
// Three directions that belong together: along the balloon, and two across it.
const frame = (d, near) => { let x = V.sub(near, V.mul(d, V.dot(near, d))); if (V.len(x) < 1e-3) x = V.cross(d, Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1]); x = V.unit(x); return [d, x, V.cross(d, x)]; };
const local = (F, v) => F.map((a) => V.dot(a, v)), world = (F, v) => [0, 1, 2].map((c) => F[0][c] * v[0] + F[1][c] * v[1] + F[2][c] * v[2]);
const spin = (F, axis, k) => F.map((a) => V.turn(a, axis, k));
// The turn that takes frame A to frame B.
function between(A, B) {
  const m = (i, j) => A[0][i] * B[0][j] + A[1][i] * B[1][j] + A[2][i] * B[2][j], k = Math.acos(Math.min(1, Math.max(-1, (m(0, 0) + m(1, 1) + m(2, 2) - 1) / 2)));
  let ax = [m(1, 2) - m(2, 1), m(2, 0) - m(0, 2), m(0, 1) - m(1, 0)]; if (V.len(ax) < 1e-4) ax = k > 1 ? [0, 1, 2].map((c) => A[0][c] + B[0][c]) : [0, 0, 1]; if (V.len(ax) < 1e-4) ax = [0, 1, 2].map((c) => A[1][c] + B[1][c]); return { axis: V.unit(ax), k };
}

// along: the direction of the long balloon, aside: where a second balloon lies. Returns at(t), with t from 0 (straight) to 1 (done), and `long`.
export function unroll(fig, along = [1, 0, 0], aside = [0, 0, 1]) {
  const { final, line, balloons } = fig, start = frame(V.unit(along), aside), chains = balloons.map((b, n) => {
    const ks = line.flatMap((s, k) => (s.b === b.c ? [k] : [])), pts = [final.P[ks[0]][0]], owner = [];
    for (const k of ks) for (let j = 1; j < final.P[k].length; j++) { pts.push(final.P[k][j]); owner.push(k); }
    const body = pts.length - 1; for (const p of final.flats[n].slice(1)) { pts.push(p); owner.push(-1); }
    const step = pts.slice(1).map((p, i) => V.len(V.sub(p, pts[i]))), dirs = pts.slice(1).map((p, i) => V.unit(V.sub(p, pts[i]))), turns = [], frames = [frame(dirs[0], [1, 0, 0])];
    for (let i = 1; i < dirs.length; i++) { // carried along the line without extra twisting
      const a = dirs[i - 1], c = V.cross(a, dirs[i]), l = V.len(c), k = Math.atan2(l, V.dot(a, dirs[i])), axis = l > 1e-8 ? V.mul(c, 1 / l) : frames[i - 1][1]; turns.push({ axis: local(frames[i - 1], axis), k }); frames.push(spin(frames[i - 1], axis, k));
    }
    const total = step.reduce((s, x) => s + x, 0), mid = body >> 1, flat = b.pump?.flat ?? 0, end = step.slice(body).reduce((s, x) => s + x, 0) || 1; return { ks, pts, step, turns, frames, body, mid, total, grow: Math.max(1, flat / end), home: between(start, frames[mid]), n };
  });
  const height = (chains.length - 1) * 3.2 + 7, long = Math.max(...chains.map((c) => c.total + (c.grow - 1) * c.step.slice(c.body).reduce((s, x) => s + x, 0)));
  const at = (t) => {
    const P = [], flats = [], tight = [], twist = clamp(t / 0.4), bend = clamp((t - 0.26) / 0.74), go = ease(bend);
    for (const c of chains) {
      const m = c.step.length, part = (i) => ease(clamp((bend - 0.34 * (i / m)) / 0.66)), step = c.step.map((s, i) => (i >= c.body ? s * (1 + (c.grow - 1) * (1 - go)) : s)), F = []; // the knot end curls first
      F[c.mid] = spin(start, c.home.axis, c.home.k * go);
      for (let i = c.mid + 1; i < m; i++) { const q = c.turns[i - 1]; F[i] = spin(F[i - 1], world(F[i - 1], q.axis), q.k * part(i)); }
      for (let i = c.mid - 1; i >= 0; i--) { const q = c.turns[i], ax = world(F[i + 1], q.axis); F[i] = spin(F[i + 1], ax, -q.k * part(i + 1)); }
      const p = [[0, 0, 0]]; for (let i = 0; i < m; i++) p.push(V.add(p[i], F[i][0], step[i]));
      const mean = (l) => V.mul(l.reduce((s, x) => V.add(s, x), [0, 0, 0]), 1 / l.length), lay = V.add([0, 0, height], aside, (c.n - (chains.length - 1) / 2) * 6), to = V.add(V.mul(lay, 1 - go), mean(c.pts), go), shift = V.sub(to, mean(p)); for (let i = 0; i < p.length; i++) p[i] = V.add(p[i], shift);
      let i = 0; c.ks.forEach((k, j) => { const l = final.P[k].length; P[k] = p.slice(i, i + l).map((q) => q.slice()); i += l - 1; tight[k] = j ? ease(clamp((twist * 1.35 - (j / c.ks.length)) / 0.35)) : 1; }); flats[c.n] = p.slice(c.body).map((q) => q.slice());
    }
    const low = Math.min(...P.flat().map((q) => q[2])), floor = Math.min(2.5, ...final.P.flat().map((q) => q[2])), lift = Math.max(0, 2.5 + (floor - 2.5) * go - low); if (lift > 1e-9) for (const l of [...P, ...flats]) for (const q of l) q[2] += lift; // never through the table
    return { P, flats, left: line.map((_, k) => tight[k]), right: line.map((s, k) => (line[k + 1]?.b === s.b ? tight[k + 1] : 1)), shown: line.map(() => true) };
  };
  return { at, long };
}

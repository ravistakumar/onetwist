// Finds the 3D shape: tubes of fixed length that share joints, resist bending and push each other away.
import { thick, LOOP } from "./size.js";
export const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], len: (a) => Math.hypot(a[0], a[1], a[2]), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a, other = [0, 0, 1]) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : other; },
  turn: (p, axis, k) => { const c = Math.cos(k), s = Math.sin(k), d = V.dot(p, axis), x = V.cross(axis, p); return [0, 1, 2].map((i) => p[i] * c + x[i] * s + axis[i] * d * (1 - c)); },
};
// Always an odd number of pieces, so that left and right come out the same.
export const segments = (cm, loop) => Math.min(loop ? 13 : 15, Math.max(loop ? 9 : 3, Math.round(cm / 3.4) * 2 + 1));
// The line through the middle of a small ear twist is longer than the bubble was, because the bubble bulges when it is folded.
export const drawn = (cm, loop) => (loop && cm < LOOP ? 2 * Math.PI * thick(cm, true) : cm);
// How thick the tube is at a distance d from a twist.
export const taper = (d, r, cap) => (d >= cap ? r : r * Math.sqrt(Math.max(0, 1 - (1 - d / cap) ** 2)));
export const NECK_R = 0.32;

// A folded bubble has the shape of a drop, with its point at the twist. This is a drop with a length of 1 around its edge.
const drop = (t) => { const w = t * 2 * Math.PI; return [((1 - Math.cos(w)) / 2) * 0.365, Math.sin(w) * Math.sin(w / 2) * 0.1866]; };

export function relax(recipe) {
  const joints = Object.entries(recipe.joints), index = new Map(joints.map(([k], i) => [k, i])), J = joints.map(([, p]) => p.slice()), start = joints.map(([, p]) => p), n = recipe.bubbles.length;
  const heart = [0, 1, 2].map((i) => start.reduce((s, p) => s + p[i], 0) / start.length);
  const groups = new Map(); recipe.bubbles.forEach((b, i) => { const k = JSON.stringify([b.from, b.to].sort()); groups.set(k, [...(groups.get(k) ?? []), i]); });
  const tubes = recipe.bubbles.map((b, i) => {
    const loop = b.from === b.to, seg = segments(b.cm, loop), long = drawn(b.cm, loop), r = thick(b.cm, loop), a = start[index.get(b.from)], z = start[index.get(b.to)], twins = groups.get(JSON.stringify([b.from, b.to].sort())), k = twins.indexOf(i);
    const tube = { a: index.get(b.from), z: index.get(b.to), loop, seg, step: long / seg, r, cap: Math.min(long / 2, r * 1.15), twin: twins.length > 1, hint: b.middle ?? null, p: [] };
    if (loop) { // starts as a ring that points away from the figure, or towards "middle"
      let out = b.middle ? V.sub(b.middle, a) : V.sub(a, heart); if (V.len(out) < 0.5) out = [0, 0, 1]; out = V.unit(out);
      if (!b.middle && twins.length > 1) { const side = V.unit(V.cross(out, Math.abs(out[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])); const w = (2 * Math.PI * k) / twins.length; out = V.unit(V.add(V.mul(side, Math.cos(w)), V.unit(V.cross(side, [0, 1, 0]), [0, 0, 1]), Math.sin(w))); }
      const flat = V.turn(V.unit(V.cross(out, Math.abs(out[0]) < 0.25 || Math.abs(out[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), out, ((b.turn ?? 0) * Math.PI) / 180); tube.out = out; tube.flat = flat;
      for (let s = 0; s <= seg; s++) { const [x, y] = drop(s / seg); tube.p.push(V.add(V.add(a, out, x * long), flat, y * long)); }
      tube.hint = null;
    } else {
      const d = V.sub(z, a), axis = V.unit(d); let side = V.sub([1, 0, 0], V.mul(axis, axis[0])); side = V.len(side) < 0.3 ? V.unit(V.cross(axis, [0, 0, 1]), [0, 1, 0]) : V.unit(side); const up = V.cross(axis, side), w = (2 * Math.PI * k) / twins.length, off = twins.length > 1 && !b.middle ? r * 1.1 : 0, m = b.middle ? V.sub(b.middle, V.mul(V.add(a, z), 0.5)) : [0, 0, 0];
      for (let s = 0; s <= seg; s++) { const t = s / seg, bow = 4 * t * (1 - t); tube.p.push(V.add(V.add(V.add(V.add(a, d, t), side, off * bow * Math.cos(w)), up, off * bow * Math.sin(w)), m, bow)); }
    }
    return tube;
  });
  const touch = (i, j) => tubes[i].a === tubes[j].a || tubes[i].a === tubes[j].z || tubes[i].z === tubes[j].a || tubes[i].z === tubes[j].z, kin = tubes.map((_, i) => tubes.map((_, j) => (touch(i, j) ? 0.68 : 0.84))); // bubbles that meet squash each other more
  const spots = tubes.flatMap((t, i) => t.p.map((_, s) => ({ i, s, r: Math.max(NECK_R, taper(Math.min(s, t.seg - s) * t.step, t.r, t.cap)) }))), rounds = 260;
  const loads = J.map(() => 0); for (const t of tubes) { loads[t.a]++; loads[t.z]++; }
  for (let it = 0; it < rounds; it++) {
    const k = it / rounds, pull = 0.22 * (1 - k) ** 2 + 0.012;
    J.forEach((p, j) => { for (let c = 0; c < 3; c++) p[c] += (start[j][c] - p[c]) * pull; });
    for (const t of tubes) {
      if (t.hint) { const h = t.seg >> 1, m = t.p[h], o = t.p[h + 1]; for (let c = 0; c < 3; c++) { const d = (t.hint[c] - (m[c] + o[c]) / 2) * pull; m[c] += d; o[c] += d; } }
      if (t.loop) { // stays a round ring through its joint, and turns when something pushes it
        const m = [0, 1, 2].map((c) => t.p.reduce((s, p) => s + p[c], 0) / t.p.length), j = J[t.a], out = V.unit(V.add(V.unit(V.sub(m, j), t.out), t.out, 0.25 * (1 - k) + 0.04)), flat = V.unit(V.sub(t.flat, V.mul(out, V.dot(out, t.flat)))), L = t.step * t.seg;
        t.p.forEach((p, s) => { const [x, y] = drop(s / t.seg), q = V.add(V.add(j, out, x * L), flat, y * L); for (let c = 0; c < 3; c++) p[c] += (q[c] - p[c]) * 0.6; }); continue;
      }
      const old = t.p.map((p) => p.slice()), stiff = 0.5; for (let s = 1; s < t.seg; s++) for (let c = 0; c < 3; c++) t.p[s][c] += ((old[s - 1][c] + old[s + 1][c]) / 2 - old[s][c]) * stiff;
      if (!t.twin && !t.hint) for (let s = 1; s < t.seg; s++) for (let c = 0; c < 3; c++) t.p[s][c] += (t.p[0][c] + (t.p[t.seg][c] - t.p[0][c]) * (s / t.seg) - t.p[s][c]) * 0.4;
    }
    const push = spots.map(() => [0, 0, 0]);
    for (let x = 0; x < spots.length; x++) {
      const A = spots[x], p = tubes[A.i].p[A.s]; if (A.r < 0.9) continue;
      for (let y = x + 1; y < spots.length; y++) {
        const B = spots[y]; if (B.i === A.i || B.r < 0.9) continue; const q = tubes[B.i].p[B.s], room = (A.r + B.r) * kin[A.i][B.i], dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= room * room) continue;
        const d = Math.sqrt(d2) || 1e-6, f = ((room - d) / d) * 0.16; push[x][0] += dx * f; push[x][1] += dy * f; push[x][2] += dz * f; push[y][0] -= dx * f; push[y][1] -= dy * f; push[y][2] -= dz * f;
      }
    }
    push.forEach((f, x) => { const l = Math.max(1, V.len(f)), p = tubes[spots[x].i].p[spots[x].s]; for (let c = 0; c < 3; c++) p[c] += f[c] / l; });
    if (recipe.stands) for (const { i, s, r } of spots) { const p = tubes[i].p[s]; if (p[2] < r) p[2] = r; } // the table is at z = 0
    for (let again = 0; again < 6; again++) {
      const sum = J.map(() => [0, 0, 0]);
      for (const t of tubes) {
        for (const odd of [0, 1]) for (let s = odd; s < t.seg; s += 2) { const p = t.p[s], q = t.p[s + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1e-6, f = ((d - t.step) / d) * 0.5; for (let c = 0; c < 3; c++) { const m = (q[c] - p[c]) * f; p[c] += m; q[c] -= m; } }
        for (let c = 0; c < 3; c++) { sum[t.a][c] += t.p[0][c]; sum[t.z][c] += t.p[t.seg][c]; }
      }
      J.forEach((p, j) => { for (let c = 0; c < 3; c++) p[c] = sum[j][c] / loads[j]; });
      for (const t of tubes) { t.p[0] = J[t.a].slice(); t.p[t.seg] = J[t.z].slice(); }
    }
  }
  const off = joints.map(([k], j) => ({ joint: k, cm: V.len(V.sub(J[j], start[j])) }));
  return { tubes, J, off, index };
}

// Where will it come to rest? Finds the plane that touches the figure from below, right under its middle of weight.
// balls: [{ c: [x, y, z], r, w }]. Returns how far the figure tips over, in degrees, and how safe it stands, in cm.
export function rest(balls) {
  const mass = balls.reduce((s, b) => s + b.w, 0), G = [0, 1, 2].map((i) => balls.reduce((s, b) => s + b.c[i] * b.w, 0) / mass), FAR = 1e4;
  let tri = [0, 1, 2].map((i) => [G[0] + FAR * Math.cos((i * 2 * Math.PI) / 3 + 0.3), G[1] + FAR * Math.sin((i * 2 * Math.PI) / 3 + 0.3), 1e5]), n = [0, 0, 1];
  const plane = ([a, b, c]) => { let m = V.unit(V.cross(V.sub(b, a), V.sub(c, a))); if (m[2] < 0) m = V.mul(m, -1); return m; };
  const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (let it = 0; it < 200; it++) {
    n = plane(tri); let low = -1e-6, best = null; for (const b of balls) { const d = V.dot(V.sub(b.c, tri[0]), n) - b.r; if (d < low) { low = d; best = V.add(b.c, n, -b.r); } }
    if (!best) break;
    const next = [0, 1, 2].map((i) => tri.map((p, j) => (i === j ? best : p))).find((t) => { const s = [side(G, t[0], t[1]), side(G, t[1], t[2]), side(G, t[2], t[0])]; return s.every((x) => x >= -1e-9) || s.every((x) => x <= 1e-9); });
    if (!next) break; tri = next;
  }
  const real = tri.every((p) => Math.abs(p[2]) < 5e4), tilt = (Math.acos(Math.min(1, n[2])) * 180) / Math.PI;
  // Everything within 5 mm of that plane also touches the table, because balloons are soft.
  const x = V.unit(V.cross([0, 1, 0], n)), y = V.cross(n, x), flat = (p) => [V.dot(p, x), V.dot(p, y)], g = flat(G);
  const feet = balls.filter((b) => V.dot(V.sub(b.c, tri[0]), n) - b.r < 0.5).map((b) => flat(b.c)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && side(p, h.at(-2), h.at(-1)) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(feet), ...half(feet.slice().reverse())];
  const safe = hull.length < 3 ? 0 : Math.min(...hull.map((p, i) => { const q = hull[(i + 1) % hull.length]; return side(g, p, q) / Math.hypot(q[0] - p[0], q[1] - p[1]); }));
  return { stands: real && tilt < 12 && safe >= 0.5, tilt, safe: Math.max(0, safe), n, G };
}

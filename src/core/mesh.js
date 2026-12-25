// Blows skin around the lines: every bubble becomes a smooth closed tube, pinched where the balloon is twisted.
import { V, NECK_R } from "./shape.js";
const circle = (n) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)]);
const curve = (p, u) => { // a smooth line through the points
  const n = p.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(u))), t = u - i, b = p[i], c = p[i + 1], out = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const a = i ? p[i - 1][k] : 2 * b[k] - c[k], d = i < n - 1 ? p[i + 2][k] : 2 * c[k] - b[k]; out[k] = 0.5 * (2 * b[k] + (c[k] - a) * t + (2 * a - 5 * b[k] + 4 * c[k] - d) * t * t + (3 * b[k] - a - 3 * c[k] + d) * t * t * t); }
  return out;
};
const lengthOf = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += V.len(V.sub(p[i], p[i - 1])); return s; };

// tube: { p: points, r: radius when pinched, full: radius before that, l, z: how tight each end is (0 to 1), air: 0 to 1 }
export function radius(t, u, long = lengthOf(t.p)) {
  const d = u * long, r = t.full + (t.r - t.full) * Math.min(t.l, t.z), cap = Math.min(long / 2, r * 1.15) || 0.1, f = (x) => (x >= cap ? 1 : Math.sqrt(Math.max(0, 1 - (1 - x / cap) ** 2)));
  return Math.max(NECK_R, r * (1 - t.l * (1 - f(d))) * (1 - t.z * (1 - f(long - d)))) * (t.air ?? 1) + (1 - (t.air ?? 1)) * NECK_R;
}
const frameAt = (t, u) => { const n = t.p.length - 1, a = curve(t.p, Math.max(0, u * n - 0.15)), b = curve(t.p, Math.min(n - 1e-6, u * n + 0.15)); return { c: curve(t.p, Math.min(n - 1e-6, u * n)), T: V.unit(V.sub(b, a)) }; };

export class Mesh {
  constructor(size = 26000, around = 18) { this.around = around; this.C = circle(around); this.pos = new Float32Array(size * 3); this.nor = new Float32Array(size * 3); this.col = new Float32Array(size * 4); this.ao = new Float32Array(size); this.id = new Uint16Array(size); this.idx = new Uint32Array(size * 6); this.max = size; this.clear(); }
  clear() { this.n = 0; this.m = 0; }
  put(p, n, c, gloss, id) { const i = this.n++; if (i >= this.max) { this.n = this.max; return i; } this.pos.set(p, i * 3); this.nor.set(n, i * 3); this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = gloss; this.ao[i] = 1; this.id[i] = id; return i; }
  tri(a, b, c) { if (Math.max(a, b, c) >= this.max) return; this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c; }
  tube(t, color, id) {
    const { around: AROUND, C } = this, long = lengthOf(t.p), rings = Math.round(Math.min(48, (t.loop ? 20 : 12) + long / 1.1) * (AROUND / 18)), first = this.n; let side = null, last = null;
    for (let j = 0; j <= rings; j++) {
      const k = j / rings, ends = Math.max(t.l, t.z), u = k + (0.5 - 0.5 * Math.cos(Math.PI * k) - k) * ends * 0.92, { c, T } = frameAt(t, u), r = radius(t, u, long), e = 0.004, slope = (radius(t, Math.min(1, u + e), long) - radius(t, Math.max(0, u - e), long)) / ((Math.min(1, u + e) - Math.max(0, u - e)) * long || 1);
      if (!side) side = V.unit(V.cross(T, Math.abs(T[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])); else side = V.unit(V.sub(side, V.mul(T, V.dot(side, T))), last); last = side;
      const up = V.cross(T, side), g = 1 / Math.hypot(1, slope), shade = 0.72 + 0.28 * Math.min(1, r / 1.1), paint = [color[0] * shade, color[1] * shade, color[2] * shade];
      for (let i = 0; i <= AROUND; i++) { const [a, b] = C[i], d = [side[0] * a + up[0] * b, side[1] * a + up[1] * b, side[2] * a + up[2] * b]; this.put([c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r], [(d[0] - T[0] * slope) * g, (d[1] - T[1] * slope) * g, (d[2] - T[2] * slope) * g], paint, 1, id); }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < AROUND; i++) { const a = first + j * (AROUND + 1) + i, b = a + AROUND + 1; this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1); }
    return first;
  }
  string(p, r0, r1, color, id) { // the flat end, and the nozzle
    const { around: AROUND, C } = this, first = this.n; let side = null; const n = p.length - 1;
    p.forEach((c, j) => { const T = V.unit(V.sub(p[Math.min(n, j + 1)], p[Math.max(0, j - 1)])); side = V.unit(side ? V.sub(side, V.mul(T, V.dot(side, T))) : V.cross(T, Math.abs(T[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])); const up = V.cross(T, side), r = r0 + (r1 - r0) * (j / n); for (let i = 0; i <= 8; i++) { const [a, b] = C[Math.round((i * AROUND) / 8) % (AROUND + 1)], d = [side[0] * a + up[0] * b, side[1] * a + up[1] * b, side[2] * a + up[2] * b]; this.put(V.add(c, d, r), d, color, 0.4, id); } });
    for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) { const a = first + j * 9 + i, b = a + 9; this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1); }
    const cap = this.put(p[n], V.unit(V.sub(p[n], p[n - 1])), color, 0.4, id); for (let i = 0; i < 8; i++) this.tri(first + n * 9 + i, first + n * 9 + i + 1, cap);
  }
  mark(t, m, color, id) { // something drawn on a bubble with a marker
    const { around: AROUND, C } = this;
    const long = lengthOf(t.p), base = frameAt(t, m.along), dir = V.unit(m.side), flat = V.sub(dir, V.mul(base.T, V.dot(dir, base.T))), out = V.len(flat) > 0.05 ? V.unit(flat) : V.unit(V.cross(base.T, [1, 0, 0]), [0, 0, 1]);
    let up = V.sub([0, 0, 1], V.mul(out, out[2])); if (V.len(up) < 0.55) up = V.sub([0, 1, 0], V.mul(out, out[1])); up = V.unit(up); const right = V.cross(up, out);
    const mid = [0, 1, 2].map((c) => t.p.reduce((x, p) => x + p[c], 0) / t.p.length), beads = t.loop ? Array.from({ length: 48 }, (_, i) => ({ c: curve(t.p, ((i + 0.5) / 48) * (t.p.length - 1)), r: radius(t, (i + 0.5) / 48, long) })) : [];
    let sup = V.sub([0, 0, 1], V.mul(dir, dir[2])); sup = V.unit(V.len(sup) < 0.3 ? V.sub([0, 1, 0], V.mul(dir, dir[1])) : sup); const sri = V.cross(sup, dir);
    const over = (a, b, lift) => { const o = V.add(V.add(mid, sri, a), sup, b); let far = 0, n = dir; for (const s of beads) { const w = V.sub(o, s.c), h = V.dot(w, dir), q = h * h - V.dot(w, w) + s.r * s.r; if (q > 0 && Math.sqrt(q) - h > far) { far = Math.sqrt(q) - h; n = V.unit(V.sub(V.add(o, dir, far), s.c)); } } return [V.add(o, dir, far + lift + 0.05), n]; }; // on a folded bubble: straight out from its middle
    const on = (a, b, lift = 0.05) => { if (t.loop) return over(a, b, lift); const w = V.add(V.mul(right, a), up, b), u = Math.min(0.99, Math.max(0.01, m.along + V.dot(w, base.T) / long)), f = frameAt(t, u), r = radius(t, u, long), across = V.sub(w, V.mul(base.T, V.dot(w, base.T))), d0 = V.add(V.mul(out, r), across), d = V.unit(V.sub(d0, V.mul(f.T, V.dot(d0, f.T)))); return [V.add(f.c, d, r + lift), d]; };
    const blob = (x, y, w, h, c, lift) => { const mid = this.put(...on(x, y, lift), c, 0.5, id), rings = [0.34, 0.68, 1].map((far) => Array.from({ length: 17 }, (_, i) => { const k = (i / 16) * 2 * Math.PI; return this.put(...on(x + Math.cos(k) * w * far, y + Math.sin(k) * h * far, lift), c, 0.5, id); })); for (let i = 0; i < 16; i++) { this.tri(mid, rings[0][i], rings[0][i + 1]); for (const j of [0, 1]) { const p = rings[j], q = rings[j + 1]; this.tri(p[i], p[i + 1], q[i]); this.tri(q[i], p[i + 1], q[i + 1]); } } };
    const line = (f, w) => { let a = null; for (let i = 0; i <= 16; i++) { const k = i / 16, p = f(k), q = f(Math.min(1, k + 0.02)), o = f(Math.max(0, k - 0.02)), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = (-(q[1] - o[1]) / l) * w, ny = ((q[0] - o[0]) / l) * w, b = [this.put(...on(p[0] + nx, p[1] + ny), color, 0.5, id), this.put(...on(p[0] - nx, p[1] - ny), color, 0.5, id)]; if (a) { this.tri(a[0], a[1], b[0]); this.tri(b[0], a[1], b[1]); } a = b; } for (const k of [0, 1]) blob(f(k)[0], f(k)[1], w, w, color, 0.055); };
    const s = m.size;
    if (m.draw === "eye") { blob(0, 0, s * 0.38, s * 0.52, color, 0.05); blob(-s * 0.1, s * 0.2, s * 0.13, s * 0.15, [1, 1, 1], 0.09); }
    else if (m.draw === "nose") { blob(0, 0, s * 0.55, s * 0.42, color, 0.05); blob(-s * 0.15, s * 0.14, s * 0.13, s * 0.08, [1, 1, 1], 0.09); }
    else if (m.draw === "dot") blob(0, 0, s * 0.5, s * 0.5, color, 0.05);
    else if (m.draw === "smile") line((k) => { const a = Math.PI * (1.12 + 0.76 * k); return [Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.5 + s * 0.3]; }, 0.13);
    else if (m.draw === "wink") line((k) => { const a = Math.PI * (0.1 + 0.8 * k); return [Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.4 - s * 0.2]; }, 0.13);
    else if (m.draw === "ring") { const half = s / 2 / long, a = this.n; for (const u of [m.along - half, m.along + half]) { const v = Math.min(0.99, Math.max(0.01, u)), f = frameAt(t, v), r = radius(t, v, long) + 0.05, x = V.unit(V.cross(f.T, Math.abs(f.T[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])), y = V.cross(f.T, x); for (const [c, d] of C) { const w = V.add(V.mul(x, c), y, d); this.put(V.add(f.c, w, r), w, color, 0.5, id); } } for (let i = 0; i < AROUND; i++) { const p = a + i, q = p + AROUND + 1; this.tri(p, p + 1, q); this.tri(q, p + 1, q + 1); } }
  }
}

// Balls inside the bubbles. They are used for soft shadows.
export function balls(tubes) {
  const out = []; tubes.forEach((t, k) => { const n = t.p.length - 1, long = lengthOf(t.p), many = Math.min(n * 2, Math.max(2, Math.round(long / 2.2))); for (let i = 0; i < many; i++) { const u = (i + 0.5) / many, r = radius(t, u, long); if (r > 0.6) out.push({ k, c: curve(t.p, u * n), r }); } }); return out;
}
// Darkens skin that is close to other bubbles.
export function occlude(mesh, from, to, near, own) {
  for (let i = from; i < to; i++) {
    const x = mesh.pos[i * 3], y = mesh.pos[i * 3 + 1], z = mesh.pos[i * 3 + 2], nx = mesh.nor[i * 3], ny = mesh.nor[i * 3 + 1], nz = mesh.nor[i * 3 + 2]; let dark = 0;
    for (const b of near) { if (b.k === own) continue; const dx = b.c[0] - x, dy = b.c[1] - y, dz = b.c[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 49) continue; const d = Math.sqrt(d2) || 0.1, f = (dx * nx + dy * ny + dz * nz) / d; if (f > -0.2) dark += ((f + 0.2) / 1.2) * Math.min(1, (b.r * b.r) / d2) * 0.42; }
    mesh.ao[i] = Math.max(0.22, 1 - dark) * (1 - 0.35 * Math.max(0, -nz) * Math.exp(-Math.max(0, z) / 3));
  }
}
// The soft shadow on the table: a small picture of a square of the floor, 0 is dark.
export const SHADOW = 96;
export function shadow(near, reach, out = new Float32Array(SHADOW * SHADOW)) {
  out.fill(1); const s = (2 * reach) / SHADOW;
  for (const b of near) {
    const h = Math.max(0, b.c[2] - b.r), x = b.c[0] + b.c[2] * 0.22, y = b.c[1] + b.c[2] * 0.16, R = b.r * 1.05 + h * 0.28, k = 0.62 / (1 + (h / 5) ** 1.3), i0 = Math.max(0, Math.floor((x - 2.2 * R + reach) / s)), i1 = Math.min(SHADOW - 1, Math.ceil((x + 2.2 * R + reach) / s)), j0 = Math.max(0, Math.floor((y - 2.2 * R + reach) / s)), j1 = Math.min(SHADOW - 1, Math.ceil((y + 2.2 * R + reach) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + 0.5) * s - reach - x, dy = (j + 0.5) * s - reach - y; out[j * SHADOW + i] *= 1 - k * Math.exp(-(dx * dx + dy * dy) / (R * R)); }
  }
  for (let j = 0; j < SHADOW; j++) for (let i = 0; i < SHADOW; i++) { const e = Math.min(1, Math.min(i, j, SHADOW - 1 - i, SHADOW - 1 - j) / 14); out[j * SHADOW + i] = 1 - (1 - out[j * SHADOW + i]) * e; }
  return out;
}

export const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
// Everything to show for one pose. look: { tight(k) -> [l, z], air(balloon), face: 0 to 1 }
export function dress(fig, pose, look = {}) {
  const out = []; fig.line.forEach((s, k) => { const n = fig.balloons.findIndex((b) => b.c === s.b), air = (look.air?.(n) ?? 1) * (pose.shown[k] ? 1 : 0), b = fig.recipe.bubbles[s.i], loop = b.from === b.to; if (air > 0.01) out.push({ k, i: s.i, n, p: pose.P[k], ...fig.girths[k], l: pose.left[k], z: pose.right[k], air, loop, id: k && !pose.left[k] ? out.at(-1)?.id ?? k : k }); });
  return out;
}
export function build(mesh, fig, tubes, pose, { face = true } = {}) {
  mesh.clear(); const spans = [], colors = fig.balloons.map((b) => linear(b.color));
  for (const t of tubes) { const from = mesh.n; mesh.tube(t, colors[t.n], (t.id ?? t.k) + 1); spans.push([from, mesh.n, t.k]); }
  fig.balloons.forEach((b, n) => {
    const first = fig.line.findIndex((s) => s.b === b.c), t = tubes.find((x) => x.k === first); if (!t) return; const dark = colors[n].map((x) => x * 0.72), d = V.unit(V.sub(t.p[0], t.p[1]));
    mesh.string([V.add(t.p[0], d, -0.2), V.add(t.p[0], d, 0.35), V.add(t.p[0], d, 0.7), V.add(t.p[0], d, 1.15)], 0.3, 0.62, dark, 900 + n); if (pose.flats[n]) mesh.string(pose.flats[n], 0.36, 0.3, dark, 950 + n);
  });
  if (face) fig.recipe.face.forEach((m, j) => { const t = tubes.find((x) => fig.recipe.bubbles[x.i].name === m.on); if (t) { const flip = fig.line[t.k].flip; mesh.mark(t, { ...m, along: flip ? 1 - m.along : m.along }, linear(m.color), 1000 + j); } });
  return spans;
}

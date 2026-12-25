// Draws a mesh without a graphics card: a glossy picture for the preview, or a line drawing for the printed card.
import { V } from "./shape.js";
import { Mesh, balls, build, dress, linear, occlude, shadow, SHADOW } from "./mesh.js";

// A camera that looks along `view` and fits everything (points with a radius) into a box of the picture.
export function camera(view, spots, width, height, box = [0, 0, width, height], focal = 2.6, least = 0) {
  const back = V.unit(view), right = V.unit(V.cross([0, 0, 1], back), [1, 0, 0]), up = V.cross(back, right), w = box[2] - box[0], h = box[3] - box[1], f = focal * Math.min(width, height);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, near = -Infinity; const at = spots.map(({ c, r }) => [V.dot(c, right), V.dot(c, up), V.dot(c, back), r]);
  for (const [x, y, z, r] of at) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); near = Math.max(near, z + r); }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, far = Math.max((Math.max(least, x1 - x0) * f) / w, (Math.max(least * 0.8, y1 - y0) * f) / h) + near * 0.5, mid = V.add(V.mul(right, mx), up, my);
  return { eye: V.add(mid, back, far + near * 0.5), right, up, back, f, cx: (box[0] + box[2]) / 2, cy: (box[1] + box[3]) / 2 };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KEY = V.unit([-0.62, -0.38, 0.78]), KX = V.unit(V.cross([0, 0, 1], KEY)), KY = V.cross(KEY, KX), SIDE = V.unit([0.85, -0.42, 0.25]), SX = V.unit(V.cross([0, 0, 1], SIDE)), SY = V.cross(SIDE, SX);
// Latex: colour that deepens towards the edge, light that shines through, and the reflection of a window. view.js does the same on the graphics card.
export function skin(n, v, c, gloss, ao, floor) {
  const f = Math.max(0, V.dot(n, v)), edge = (1 - f) ** 2.2, key = V.dot(n, KEY), lit = 0.56 + 0.6 * (key * 0.5 + 0.5) ** 1.4, through = Math.max(0, -key * 0.8 + 0.1) ** 2 * 0.55, r = [0, 1, 2].map((i) => 2 * V.dot(n, v) * n[i] - v[i]);
  const w = V.dot(r, KEY), u = V.dot(r, KX) / w, t = V.dot(r, KY) / w; let shine = 0; if (w > 0) shine = smooth(0.4, 0.34, Math.abs(u)) * smooth(0.5, 0.44, Math.abs(t)) * (0.12 + 0.88 * smooth(0.02, 0.05, Math.abs(u)) * smooth(0.02, 0.05, Math.abs(t + 0.05)));
  const w2 = V.dot(r, SIDE); if (w2 > 0) shine += 0.4 * smooth(0.16, 0.1, Math.abs(V.dot(r, SX) / w2)) * smooth(0.75, 0.6, Math.abs(V.dot(r, SY) / w2));
  const fres = 0.03 + 0.6 * (1 - f) ** 4, sky = 0.55 + 0.45 * r[2], g = gloss;
  return c.map((x, i) => { const body = x * (1.12 - 0.5 * edge) * lit + x * through + x * floor[i] * Math.max(0, -n[2]) * 0.35; return body * ao + g * (shine * 0.92 * (0.35 + 0.65 * ao) + fres * (r[2] > 0 ? sky : 1 + r[2]) * floor[i] * 0.5 * ao); });
}

function raster(mesh, cam, W, H) {
  const z = new Float32Array(W * H).fill(Infinity), id = new Uint16Array(W * H), tri = new Int32Array(W * H).fill(-1), ba = new Float32Array(W * H), bb = new Float32Array(W * H), sx = new Float32Array(mesh.n), sy = new Float32Array(mesh.n), sz = new Float32Array(mesh.n);
  for (let i = 0; i < mesh.n; i++) { const d = [mesh.pos[i * 3] - cam.eye[0], mesh.pos[i * 3 + 1] - cam.eye[1], mesh.pos[i * 3 + 2] - cam.eye[2]], w = -V.dot(d, cam.back); sx[i] = cam.cx + (V.dot(d, cam.right) / w) * cam.f; sy[i] = cam.cy - (V.dot(d, cam.up) / w) * cam.f; sz[i] = w; }
  for (let t = 0; t < mesh.m; t += 3) {
    const a = mesh.idx[t], b = mesh.idx[t + 1], c = mesh.idx[t + 2]; if (sz[a] < 1 || sz[b] < 1 || sz[c] < 1) continue; const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sy[b] - sy[a]) * (sx[c] - sx[a]); if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), x1 = Math.min(W - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c]))), y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), y1 = Math.min(H - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5, wb = ((px - sx[a]) * (sy[c] - sy[a]) - (py - sy[a]) * (sx[c] - sx[a])) / area, wc = ((sx[b] - sx[a]) * (py - sy[a]) - (sy[b] - sy[a]) * (px - sx[a])) / area; if (wb < 0 || wc < 0 || wb + wc > 1) continue; const d = sz[a] * (1 - wb - wc) + sz[b] * wb + sz[c] * wc, k = y * W + x; if (d < z[k]) { z[k] = d; tri[k] = t; ba[k] = wb; bb[k] = wc; id[k] = mesh.id[a]; } }
  }
  return { z, id, tri, ba, bb };
}
const look = (fig, pose, face) => { const tubes = dress(fig, pose), mesh = new Mesh(3500 + tubes.length * 2600, 32), spans = build(mesh, fig, tubes, pose, { face }), near = balls(tubes); return { tubes, mesh, spans, near }; };

// A glossy picture. Returns { width, height, data, solid }: 3 bytes for each dot, and how much of the dot is balloon, 0 to 1.
// box: where in the picture the balloon has to fit. crop: which balls count for that.
export function photo(fig, { width = 640, height = 640, pose = fig.final, face = true, floor = "#ffd76a", sharp = 2, view = fig.view, box = null, crop = null } = {}) {
  const W = width * sharp, H = height * sharp, { mesh, spans, near } = look(fig, pose, face), base = linear(floor), m = Math.round(W * 0.08), seen = crop ? near.filter(crop) : near, cam = camera(view, seen.length ? seen : near, W, H, box ? box.map((v) => v * sharp) : [m, m, W - m, H - m * 1.2], 2.6, crop ? 20 : 0), solid = new Float32Array(width * height);
  for (const [a, b, k] of spans) occlude(mesh, a, b, near, k);
  const g = raster(mesh, cam, W, H), reach = Math.max(20, ...near.map((b) => Math.hypot(b.c[0], b.c[1]) + b.c[2] * 0.35 + 12)), dark = shadow(near, reach), out = new Uint8Array(width * height * 3), acc = new Float32Array(width * height * 3), at = (arr, t, wb, wc, n) => { const a = mesh.idx[t], b = mesh.idx[t + 1], c = mesh.idx[t + 2], wa = 1 - wb - wc, o = []; for (let i = 0; i < n; i++) o.push(arr[a * n + i] * wa + arr[b * n + i] * wb + arr[c * n + i] * wc); return o; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, ray = V.unit(V.sub(V.add(V.mul(cam.right, (x + 0.5 - cam.cx) / cam.f), cam.up, (cam.cy - y - 0.5) / cam.f), cam.back)); let c;
    if (g.tri[k] >= 0) { const col = at(mesh.col, g.tri[k], g.ba[k], g.bb[k], 4); let n = V.unit(at(mesh.nor, g.tri[k], g.ba[k], g.bb[k], 3)); const v = V.mul(ray, -1); if (V.dot(n, v) < 0) n = V.unit(V.sub(n, V.mul(v, V.dot(n, v)))); c = skin(n, v, col.slice(0, 3), col[3], at(mesh.ao, g.tri[k], g.ba[k], g.bb[k], 1)[0], base); }
    else { c = base; if (ray[2] < -0.02) { const s = -cam.eye[2] / ray[2], fx = ((cam.eye[0] + ray[0] * s + reach) / (2 * reach)) * SHADOW - 0.5, fy = ((cam.eye[1] + ray[1] * s + reach) / (2 * reach)) * SHADOW - 0.5, i = Math.floor(fx), j = Math.floor(fy); if (i >= 0 && j >= 0 && i < SHADOW - 1 && j < SHADOW - 1) { const u = fx - i, w = fy - j, q = j * SHADOW + i, d = (dark[q] * (1 - u) + dark[q + 1] * u) * (1 - w) + (dark[q + SHADOW] * (1 - u) + dark[q + SHADOW + 1] * u) * w; c = base.map((b, n) => b * (d + (1 - d) * [0.42, 0.16, 0.2][n])); } } }
    const o = (Math.floor(y / sharp) * width + Math.floor(x / sharp)) * 3; if (g.tri[k] >= 0) solid[o / 3] += 1 / (sharp * sharp); for (let i = 0; i < 3; i++) acc[o + i] += Math.min(1, Math.max(0, c[i])) ** (1 / 2.2);
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.round((acc[i] / (sharp * sharp)) * 255);
  return { width, height, data: out, solid };
}

// A line drawing in black, white and grey for the printed card. fresh: the bubbles to tint, by their place in the order.
export function sketch(fig, { width = 700, height = 460, pose = fig.final, face = true, fresh = () => false, view = fig.view, crop = null } = {}) {
  const { mesh, near } = look(fig, pose, face), m = 14, seen = crop ? near.filter(crop) : near, cam = camera(view, seen.length ? seen : near, width, height, [m, m, width - m, height - m], 2.6, crop ? 20 : 0), g = raster(mesh, cam, width, height), n = width * height, edge = new Uint8Array(n), out = new Uint8Array(n).fill(255), light = V.unit([-0.4, -0.5, 0.8]);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const k = y * width + x, id = g.id[k]; if (g.tri[k] >= 0) {
      if (id >= 1000) out[k] = 0.3 * mesh.col[mesh.idx[g.tri[k]] * 4] + 0.6 * mesh.col[mesh.idx[g.tri[k]] * 4 + 1] > 0.5 ? 255 : 30; else { const t = g.tri[k], a = mesh.idx[t], b = mesh.idx[t + 1], c = mesh.idx[t + 2], wb = g.ba[k], wc = g.bb[k], wa = 1 - wb - wc, d = [0, 1, 2].reduce((s, i) => s + (mesh.nor[a * 3 + i] * wa + mesh.nor[b * 3 + i] * wb + mesh.nor[c * 3 + i] * wc) * light[i], 0), tint = id < 900 && fresh(id - 1); out[k] = tint ? (d > 0.86 ? 250 : d < -0.05 ? 168 : 200) : d < -0.05 ? 232 : 255; }
    }
    for (const j of [x + 1 < width ? k + 1 : k, y + 1 < height ? k + width : k]) if (j !== k && (g.id[j] !== id || (g.tri[k] >= 0 && Math.abs(g.z[j] - g.z[k]) > 1.1)) && !(id >= 1000 && g.id[j] >= 1000) && (id < 1000 && g.id[j] < 1000)) edge[k] = 1;
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (edge[y * width + x]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 5 && x + i >= 0 && y + j >= 0 && x + i < width && y + j < height) out[(y + j) * width + x + i] = 20;
  return { width, height, data: out, to: (p) => { const d = V.sub(p, cam.eye), w = -V.dot(d, cam.back); return [cam.cx + (V.dot(d, cam.right) / w) * cam.f, cam.cy - (V.dot(d, cam.up) / w) * cam.f]; } };
}

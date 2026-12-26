import { parseRecipe, RecipeError } from "../core/recipe.js";
import { study } from "../core/figure.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { V } from "../core/shape.js";
import { Mesh, balls, build, dress, linear, occlude, shadow } from "../core/mesh.js";
import { camera, photo } from "../core/paint.js";
import { crowded } from "../core/card.js";
import { viewer } from "./view.js";
import { fill } from "./print.js";
import { sound } from "./sound.js";
import { PARTS, USUAL, animal, stretch } from "../core/stretch.js";
import { unroll } from "../core/unroll.js";
import { send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id); let canvas = $("stage"); const online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, NS = "http://www.w3.org/2000/svg", FLOOR = linear("#ffd76a");
let show = null; try { show = viewer(canvas); } catch (e) { console.error(e); }
if (!show) { const plain = canvas.cloneNode(); canvas.replaceWith(plain); canvas = plain; } // a canvas that once tried WebGL can't draw anything else
const flatStage = show ? null : canvas.getContext("2d");
let fig = null, problems = [], failed = null, link = "", at = 0, mode = "done", auto = null, key = null, reveal = null; // mode: "reveal", "done", "steps" or "stretch"
const mine = shelfOf("onetwist"), narrow = () => innerWidth <= 860, lying = () => matchMedia("(max-height: 540px) and (orientation: landscape)").matches; // a phone on its side: balloon on the left, words on the right

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const chatter = () => typeof failed === "string" && !/\{\s*["\u201c\u201d]/.test(failed); // ordinary chat text, not a recipe
function trouble(title, list, { fixable = true } = {}) { $("print").textContent = list.length && failed && fig?.works && fig.recipe.name ? `Print “${fig?.recipe.name}” instead` : "Print the step card"; problems = list; $("fix").textContent = chatter() ? "Copy my request again" : "Copy a fix request"; $("trouble").querySelector("p").textContent = chatter() ? "Copy your AI's whole answer, with the part between { and }. Did it ask you something? Answer it there first." : "Your AI can fix this. Copy the request and paste it into the same chat."; $("trouble").querySelector("details").hidden = chatter(); $("fix").hidden = $("trouble").querySelector("p").hidden = !fixable; $("trouble").querySelector("details").open = !fixable || list.length === 1 && list[0].length < 130; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title; $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p }))); }

// ---- The live balloon. Every point is pulled towards the pose of the current step by a soft spring, so it wobbles.
const mesh = new Mesh(60000, 28); let goal = null, from = null, body = null, clock = 0, long = 1, spin = null, shards = [], stress = 0, press = null, gone = false, air = [], face = 0, turn = { yaw: 0, tilt: 0 }, lens = null, spans = [], near = [], dark = null, tubes = [], lazy = 0;
const copyPose = (p) => ({ P: p.P.map((l) => l.map((q) => q.slice())), left: [...p.left], right: [...p.right], shown: [...p.shown], flats: p.flats.map((l) => l.map((q) => q.slice())) });
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function aim(pose, step, quick) {
  from = body ? { P: body.P.map((l) => l.map((q) => q.slice())), left: [...body.left], right: [...body.right], flats: body.flats.map((l) => l.map((q) => q.slice())) } : copyPose(pose); goal = pose; clock = 0; spin = null; const lock = step && step.spin; long = calm ? 0.001 : (lock ? 1.35 : 0.6) * (quick ? 0.6 : 1);
  if (lock) { const [a, b] = step.spin, pivot = pose.P[b].at(-1), all = pose.P.slice(a, b + 1).flat(), mid = V.mul(all.reduce((s, p) => V.add(s, p), [0, 0, 0]), 1 / all.length); spin = { a, b, pivot, axis: V.unit(V.sub(mid, pivot)) }; }
  if (!body) { body = { ...copyPose(pose), v: pose.P.map((l) => l.map(() => [0, 0, 0])), dent: pose.P.map(() => [0, 0]) }; }
}
function live(dt) {
  if (mode === "reveal") { twistItself(dt); return; }
  clock += dt; const u = Math.min(1, clock / long), k = ease(spin ? u / 0.45 : u), w = spin ? (1 - ease((u - 0.35) / 0.65)) * Math.PI * 4 : 0, spinning = spin && u > 0.3 && u < 1;
  const steps = Math.max(1, Math.ceil(dt / 0.009)), h = dt / steps;
  body.left = goal.left.map((x, i) => from.left[i] + (x - from.left[i]) * ease(u * 1.4)); body.right = goal.right.map((x, i) => from.right[i] + (x - from.right[i]) * ease(u * 1.4)); body.shown = goal.shown;
  goal.P.forEach((l, i) => {
    const p = body.P[i], v = body.v[i], turning = spinning && i >= spin.a && i <= spin.b, stiff = turning ? 900 : 260, slow = turning ? 48 : 11, d = body.dent[i];
    for (let s = 0; s < l.length; s++) { let g = mix(from.P[i][s], l[s], k); if (spin && i >= spin.a && i <= spin.b && w > 0) g = V.add(spin.pivot, V.turn(V.sub(g, spin.pivot), spin.axis, w * Math.min(1, k * 1.2))); if (calm) { p[s] = g; continue; } for (let n = 0; n < steps; n++) for (let c = 0; c < 3; c++) { v[s][c] += ((g[c] - p[s][c]) * stiff - v[s][c] * slow) * h; p[s][c] += v[s][c] * h; } }
    for (let n = 0; n < steps; n++) { d[1] += (-d[0] * 520 - d[1] * 13) * h; d[0] += d[1] * h; }
  });
  // Bubbles that share a twist stay together.
  for (let i = 1; i < body.P.length; i++) if (fig.line[i].b === fig.line[i - 1].b) { const a = body.P[i - 1], b = body.P[i], m = mix(a.at(-1), b[0], 0.5); a[a.length - 1] = m; b[0] = m.slice(); }
  body.flats = goal.flats.map((l, n) => { const e = body.P[lastOf(n)].at(-1), shift = V.sub(e, mix(from.flats[n][0], l[0], k)); return l.map((p, j) => V.add(mix(from.flats[n][j], p, k), shift)); });
  air = air.map((a) => (gone ? a : Math.min(1, a + dt * (calm ? 99 : 1.5)))); stress = Math.max(0, stress - dt * 0.3); face = Math.min(1, face + dt * 2.5);
  if (press && !press.moved && press.hit !== null && mode !== "stretch") { press.t += dt; if (press.t > 0.3) { stress += dt * 0.95; body.dent[press.hit][0] = -Math.min(0.3, 0.1 + (press.t - 0.3) * 0.2); if (stress > 1) burst(press.hit); } }
  shards = shards.filter((s) => s.life > 0); for (const s of shards) { s.life -= dt; s.v[2] -= 60 * dt; for (let c = 0; c < 3; c++) { s.v[c] *= 1 - dt * 2.2; s.p[c] += s.v[c] * dt; } if (s.p[2] < 0.1) { s.p[2] = 0.1; s.v = [0, 0, 0]; } s.a += s.w * dt; }
}
// The big moment: one long balloon fills with air, gets all its twists in a row, and curls up into the figure.
const PUMP = 0.75, CURL = 3.3;
function twistItself(dt) {
  const r = reveal, b = air.length > 1 ? 1.2 : 1; r.t += dt; air = air.map(() => Math.min(1, 0.02 + r.t / PUMP)); const u = Math.min(1, Math.max(0, (r.t - PUMP) / (CURL * b))), p = r.at(u), old = body.P; goal = p; body.left = p.left; body.right = p.right; body.shown = p.shown; body.P = p.P; body.flats = p.flats; clock += dt;
  if (dt > 0) body.v = p.P.map((l, i) => l.map((q, s) => V.mul(V.sub(q, old[i][s]), 0.4 / dt)));
  const made = p.right.filter((x, k) => x > 0.5 && fig.line[k + 1]?.b === fig.line[k].b).length; if (made > r.made) { r.made = made; sound.squeak(620 + made * 40, 0.1, 0.09); } if (!r.bent && u > 0.5) { r.bent = true; sound.lock(); }
  if (u === 1) { finish(); body.v.forEach((l) => l.forEach((v) => { v[2] += 26; })); body.dent.forEach((d) => { d[1] = 4; }); sound.tada(); } // a little jump at the end
}
function startReveal() {
  const back = V.unit(fig.view), right = V.unit(V.cross([0, 0, 1], back), [1, 0, 0]), up = V.cross(back, right), [x0, y0, x1, y1] = stageBox(), a = Math.min(1, Math.atan2(Math.max(60, y1 - y0), x1 - x0) * (narrow() ? 0.95 : 0.35));
  mode = "reveal"; reveal = { t: 0, made: 0, ...unroll(fig, V.add(V.mul(right, Math.cos(a)), up, -Math.sin(a)), V.add(V.mul(right, Math.sin(a)), up, Math.cos(a))) }; aim(reveal.at(0), null); at = Math.max(0, fig.steps.length - 1); face = 0; run(false); words(); sound.pump(3);
}
const lastOf = (n) => fig.line.findLastIndex((s) => s.b === fig.balloons[n].c), blownUp = (n) => ease(air[n] ?? 0);
function burst(k) {
  const n = fig.balloons.findIndex((b) => b.c === fig.line[k].b), color = linear(fig.balloons[n].color); sound.pop(); press = null; stress = 0; gone = true;
  for (const b of near) if (tubes[b.k]?.n === n && body.shown[tubes[b.k].k]) for (let i = 0; i < 4; i++) { const d = V.unit([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.35]); shards.push({ p: V.add(b.c, d, b.r), v: V.mul(d, 25 + Math.random() * 55), a: Math.random() * 6, w: 6 + Math.random() * 14, axis: V.unit([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), size: 0.6 + Math.random() * 1.3, life: 1.6 + Math.random() * 0.8, color }); }
  air[n] = 0; toast("Pop! Real pieces go in the bin at once."); setTimeout(() => { gone = false; sound.pump(3); }, calm ? 300 : 1500);
}
const stageBox = () => { const W = canvas.clientWidth, H = canvas.clientHeight, dock = $("dock").offsetHeight, own = mode === "stretch"; if (lying()) return [18, 78, W / 2 - 14, H - (own ? 18 : 84)]; return narrow() ? [20, own ? 74 : 184, W - 20, H - dock - (own ? 20 : 34)] : [Math.max(40, W * 0.12), 104, W - Math.max(120, W * 0.12), H - dock - (own ? 50 : 74)]; };
// Nothing may stick out of the box, also not a tall balloon that leans towards you.
const flatten = (cam, p, r) => { const d = V.sub(p, cam.eye), w = Math.max(1, -V.dot(d, cam.back)); return [cam.cx + (V.dot(d, cam.right) / w) * cam.f, cam.cy - (V.dot(d, cam.up) / w) * cam.f, (r * cam.f) / w, w]; };
function fit(cam, spots, [x0, y0, x1, y1]) {
  for (let i = 0; i < 4; i++) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity, w = 0; for (const s of spots) { const [x, y, r, z] = flatten(cam, s.c, s.r); a = Math.min(a, x - r); b = Math.max(b, x + r); c = Math.min(c, y - r); d = Math.max(d, y + r); w += z / spots.length; }
    cam.eye = V.add(V.add(V.add(cam.eye, cam.right, (((a + b) / 2 - (x0 + x1) / 2) * w) / cam.f), cam.up, (((y0 + y1) / 2 - (c + d) / 2) * w) / cam.f), cam.back, w * (Math.max((b - a) / (x1 - x0), (d - c) / Math.max(60, y1 - y0)) - 1));
  }
}
function look(dt) {
  const sway = calm || press ? 0 : Math.sin(performance.now() / 1900) * 0.07, a = turn.yaw + sway, c = Math.cos(a), s = Math.sin(a), v = fig.view, flat = Math.hypot(v[0], v[1]), tilt = Math.min(1.35, Math.max(-0.15, Math.atan2(v[2], flat) + turn.tilt)), view = [((v[0] * c - v[1] * s) / flat) * Math.cos(tilt), ((v[0] * s + v[1] * c) / flat) * Math.cos(tilt), Math.sin(tilt)];
  const step = fig.steps[at], whole = mode !== "steps" || !step || step.kind === "pump" || step.kind === "face", box = stageBox(), upTo = whole ? Infinity : step.at - 1, thin = air.some((x) => x < 0.9), spots = thin ? body.P.flatMap((l, k) => (k <= upTo && goal.shown[k] ? l.map((c) => ({ c, r: 2.4 })) : [])) : near.filter((b) => tubes[b.k].k <= upTo); // a flat balloon gets the room it will need
  if (!whole) { const k = step.at; const next = goal.P[k]; if (next && fig.line[k].b === fig.line[k - 1].b) spots.push({ c: next[Math.min(next.length - 1, 2)], r: 2.4 }); }
  if (whole) body.flats.forEach((l, n) => { if (goal.shown[lastOf(n)]) spots.push({ c: l.at(-1), r: 0.6 }); });
  const W = canvas.width, H = canvas.height, dpr = W / canvas.clientWidth, cam = camera(view, spots.length ? spots : [{ c: [0, 0, 8], r: 10 }], W, H, box.map((x) => x * dpr));
  if (whole && spots.length) fit(cam, spots, box.map((x) => x * dpr));
  // Glide: the middle and the distance move softly, the direction follows your hand.
  const far = V.dot(V.sub(cam.eye, spots[0]?.c ?? [0, 0, 8]), cam.back), mid = V.add(cam.eye, cam.back, -far); if (!lens) lens = { mid, far }; const g = calm ? 1 : 1 - Math.exp(-dt * 5); lens.mid = mix(lens.mid, mid, g); lens.far += (far - lens.far) * g; cam.eye = V.add(lens.mid, cam.back, lens.far);
  // The rest of the balloon runs out of the picture. Move everything down a little if it would cover the name of the page.
  let low = 0, high = Infinity; const down = (p, r) => flatten(cam, p, r), edge = (lying() ? W / dpr / 2 : innerWidth > 860 ? 600 : W) * dpr;
  if (!whole) { for (const s of spots) { const [, y, r] = down(s.c, s.r); low = Math.max(low, y + r); } for (const t of tubes) if (body.shown[t.k]) for (let j = 1; j < t.p.length; j++) for (const u of [0, 0.5, 1]) { const [x, y, r] = down(mix(t.p[j - 1], t.p[j], u), t.full); if (x > 0 && x < edge) high = Math.min(high, y - r); } }
  const top = (lying() ? 70 : innerWidth > 860 ? 92 : 172) * dpr, want = whole ? 0 : Math.max(0, Math.min(top - high, H - (lying() ? 40 : $("dock").offsetHeight) * dpr - (innerWidth > 860 ? 44 : 24) * dpr - low)); lens.down = (lens.down ?? 0) + (want - (lens.down ?? 0)) * g; cam.cy += lens.down; return cam;
}
let cam = null;
function paint(dt) {
  const pose = { ...body, shown: goal.shown }; tubes = dress(fig, pose, { air: blownUp }); tubes.forEach((t) => { const d = body.dent[t.k][0]; t.r *= 1 + d; t.full *= 1 + d; t.l = body.left[t.k]; t.z = body.right[t.k]; }); near = balls(tubes); spans = build(mesh, fig, tubes, pose, { face: (mode === "done" || fig.steps[at]?.kind === "face" || !fig.steps.length) && !gone && air.every((a) => a > 0.95) && face > 0.5 });
  for (const s of shards) { const e = V.turn([s.size, 0, 0], s.axis, s.a), f = V.turn([0, s.size, 0], s.axis, s.a), n = V.unit(V.cross(e, f)), i = [V.add(s.p, e), V.add(s.p, f), V.add(s.p, V.add(e, f), -0.7)].map((p) => mesh.put(p, n, s.color, 0.7, 2000)); mesh.tri(...i); }
  spans.forEach(([a, b], k) => { if (near.length < 70 || (k + lazy) % 2 === 0) occlude(mesh, a, b, near, k); else occlude(mesh, a, b, near.filter((_, j) => j % 2), k); }); lazy++;
  const reach = Math.max(24, ...near.map((b) => Math.hypot(b.c[0], b.c[1]) + b.c[2] * 0.35 + 12)); dark = shadow(near, reach, dark ?? undefined); cam = look(dt); show(mesh, cam, dark, reach, FLOOR); notes();
}
const onScreen = (p) => { const d = V.sub(p, cam.eye), w = -V.dot(d, cam.back), k = canvas.clientWidth / canvas.width; return [(cam.cx + (V.dot(d, cam.right) / w) * cam.f) * k, (cam.cy - (V.dot(d, cam.up) / w) * cam.f) * k, w]; };
const mark = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text) e.textContent = text; return e; };
// The measure next to the new bubble, and a ring around the place to lock.
function notes() {
  const s = fig.steps[at], out = []; if (mode === "steps" && s && !gone && clock > long * 0.5) {
    const seen = (p) => { const [x, y] = onScreen(p); return [x, y]; };
    if (s.kind === "twist" || s.kind === "ear" || s.kind === "pump") {
      const k0 = s.kind === "pump" ? s.at : s.at - 1, k1 = s.kind === "pump" ? lastOf(s.b) : k0, a = seen(body.P[k0][0]), loop = s.kind === "ear", b = seen(loop ? body.P[k0][body.P[k0].length >> 1] : body.P[k1].at(-1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (ny < 0) { nx = -nx; ny = -ny; }
      const off = (3.3 / (onScreen(body.P[k0][0])[2] || 1)) * cam.f * (canvas.clientWidth / canvas.width), p = [a[0] + nx * off, a[1] + ny * off], q = [b[0] + nx * off, b[1] + ny * off];
      if (!loop) out.push(mark("path", { d: `M${p} L${q}M${p[0] - nx * 7} ${p[1] - ny * 7}l${nx * 14} ${ny * 14}M${q[0] - nx * 7} ${q[1] - ny * 7}l${nx * 14} ${ny * 14}` })); out.push(mark("text", { x: (p[0] + q[0]) / 2 + nx * 24, y: (p[1] + q[1]) / 2 + ny * 24 + 7 }, `${Math.round(s.cm * (s.kind === "pump" ? 1 : 10)) / (s.kind === "pump" ? 1 : 10)} cm`));
    } else if (s.kind === "lock" && clock < long + 1.6) { const p = seen(body.P[s.at - 1].at(-1)); out.push(mark("circle", { cx: p[0], cy: p[1], r: 24 + Math.sin(performance.now() / 160) * 3 })); }
  }
  $("notes").replaceChildren(...out);
}

// ---- Steps
const tag = (s) => `${at + 1} of ${fig.steps.length}`;
function words() {
  const s = fig.steps[at], steps = mode === "steps" && s, broken = !fig.steps.length;
  $("count").textContent = steps ? tag(s) : broken ? "Almost there" : `${fig.balloons.length === 1 ? "One balloon" : `${fig.balloons.length} balloons`}, ${fig.recipe.bubbles.length} bubbles. Not yet tried by hand`;
  $("title").textContent = steps ? s.title : fig.recipe.name; $("text").textContent = steps ? s.text : broken ? "It can't be twisted like this yet. Copy the fix request below and paste it into your AI." : fig.recipe.line;
  $("hold").textContent = steps ? (s.kind === "pump" ? "Use a pump. Balloons are not for children under 8." : s.hold) : broken ? "" : "A job for adults: use a pump and glasses. Keep flat balloons away from children under 8."; $("hold").classList.toggle("safe", !steps); $("hold").classList.toggle("free", !!steps && !s.loose && s.kind !== "pump");
  document.body.dataset.mode = mode; $("next").querySelector("span").textContent = !steps ? (broken ? "Show me" : "Show me how") : at === fig.steps.length - 1 ? "Again" : "Next"; $("prev").disabled = !steps; $("hands").hidden = !steps; $("scrub").max = Math.max(0, fig.steps.length - 1); $("scrub").value = at; $("scrub").setAttribute("aria-valuetext", steps ? `${tag(s)}: ${s.title}` : fig.recipe.name); map();
}
const talk = (s) => { // reads a step aloud, with a voice that is on this computer
  speechSynthesis.cancel(); const voices = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.startsWith("en")); if (!voices.length || sound.isMuted()) return false; const t = new SpeechSynthesisUtterance(`${s.title}. ${s.text} ${s.loose ? s.hold : ""}`.replace(/"/g, "").replace(/\bcm\b/g, "centimetres")); t.voice = voices.find((v) => v.default) ?? voices[0]; t.rate = 0.95; speechSynthesis.speak(t); return true;
};
function noise(s) { if (!s) return; if (s.kind === "pump") sound.pump(); else if (s.kind === "twist") sound.twist(s.cm); else if (s.kind === "lock" || s.kind === "tie") sound.lock(); else if (s.kind === "ear") { sound.twist(s.cm); sound.lock(); } else if (s.kind === "tail") sound.squeak(420, 0.4, 0.12); else sound.tada(); }
function go(n, { quick = false, loud = true } = {}) {
  if (!fig.steps.length) return; const old = at; at = Math.max(0, Math.min(fig.steps.length - 1, n)); const s = fig.steps[at]; if (s.kind === "pump") air[s.b] = calm ? 1 : 0.02; face = 0; aim(fig.poses[at], at === old + 1 || quick ? s : null, quick); if (loud) noise(s); words(); if (!show) still(); if (auto) wait();
}
function finish() { mode = "done"; reveal = null; air = air.map(() => 1); at = Math.max(0, fig.steps.length - 1); if (goal !== fig.final) aim(fig.final, null); face = 0; run(false); words(); if (!show) still(); }
function next() { sound.wake(); if (!fig.steps.length) { $("make").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); return; } if (mode !== "steps") { mode = "steps"; body = null; go(0); return; } if (at === fig.steps.length - 1) { body = null; go(0); return; } go(at + 1); }
$("next").onclick = next; $("prev").onclick = () => { sound.wake(); if (at) go(at - 1); else finish(); };
// Hands-free: reads each step aloud, then waits long enough to do it.
function run(on) { $("hands").setAttribute("aria-pressed", String(!!on)); $("hands").textContent = on ? "Stop running by itself" : "Hands full? Let it run"; auto = on ? { t: 0, long: 12 } : null; ring(0); if (!on && window.speechSynthesis) speechSynthesis.cancel(); }
function wait() { const s = fig.steps[at]; auto.t = auto.said = 0; auto.long = { pump: 30, twist: 11, ear: 13, lock: 14, tie: 16, tail: 10, face: 20 }[s.kind]; if (window.speechSynthesis) talk(s); if (at === fig.steps.length - 1) run(false); }
$("hands").onclick = () => { sound.wake(); if (auto) run(false); else { run(true); wait(); } }; const ring = (k) => $("next").querySelector("circle").style.strokeDasharray = `${k * 100} 100`;

// The balloon as a map: every bubble in its place, and you can slide along it.
let slots = [];
function map() {
  const svg = $("map").querySelector("svg"), W = svg.clientWidth || 600, H = svg.clientHeight || 70, out = [], n = fig.balloons.length, gap = 14, flat = 26; slots = []; if (!fig.line.length) { svg.replaceChildren(); return; }
  const total = fig.line.reduce((s, l) => s + Math.max(3, fig.recipe.bubbles[l.i].cm), 0), k = (W - n * (flat + gap) - 10) / total; let x = 8; const doneTo = mode === "steps" ? fig.steps[at]?.at ?? 0 : fig.line.length, now = mode === "steps" ? fig.steps[at] : null;
  fig.line.forEach((l, i) => {
    const b = fig.recipe.bubbles[l.i], w = Math.max(3, b.cm) * k, c = fig.balloons.find((q) => q.c === l.b).color, first = !i || fig.line[i - 1].b !== l.b, last = i === fig.line.length - 1 || fig.line[i + 1].b !== l.b, r = Math.min(w / 2 - 0.5, 17), h = Math.min(34, w + 8), done = i < doneTo, here = now && now.name && i === now.at - 1, y = H / 2;
    if (first) out.push(mark("path", { d: `M${x + 2} ${y}l-8 -6v12z`, fill: c })); if (last) out.push(mark("path", { d: `M${x + w} ${y}q${flat / 2} -9 ${flat - 6} 2`, stroke: c, "stroke-width": 5, fill: "none", "stroke-linecap": "round" }));
    out.push(mark("rect", { x: x + 0.7, y: y - h / 2 - (here ? 4 : 0), width: Math.max(3, w - 1.4), height: h + (here ? 8 : 0), rx: Math.max(1, r), fill: done ? c : "#fff", stroke: c, "stroke-width": 3 })); if (done && w > 14) out.push(mark("path", { d: `M${x + r * 0.75} ${y - h * 0.24}h${Math.max(1, w - r * 1.6)}`, stroke: "#fff", "stroke-width": 3.4, "stroke-linecap": "round", opacity: 0.75 }));
    slots.push([x, x + w, i]); x += w; if (last) x += flat + gap;
  });
  svg.replaceChildren(...out);
}
function slide(e) { const x = e.clientX - $("map").getBoundingClientRect().left, hit = slots.find(([, b]) => x <= b) ?? slots.at(-1); if (!hit || !fig.steps.length) return; let n = fig.steps.findLastIndex((s) => s.at === hit[2] + 1 && s.kind !== "face"); if (hit === slots[0] && x < hit[0] + 8) n = 0; if (hit === slots.at(-1) && x > hit[1] - 4) n = fig.steps.length - 1; if (mode !== "steps" || n !== at) { mode = "steps"; go(n, { quick: true }); } }
$("map").addEventListener("pointerdown", (e) => { sound.wake(); $("map").setPointerCapture(e.pointerId); $("map").drag = true; slide(e); }); $("map").addEventListener("pointermove", (e) => { if ($("map").drag) slide(e); }); for (const t of ["pointerup", "pointercancel"]) $("map").addEventListener(t, () => { $("map").drag = false; });
$("scrub").oninput = () => { sound.wake(); mode = "steps"; go(Number($("scrub").value), { quick: true }); };
addEventListener("keydown", (e) => { if (mode === "stretch" || e.target.closest("textarea, input") || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === "ArrowRight") { e.preventDefault(); if (mode === "steps" && at === fig.steps.length - 1) return; next(); } else if (e.key === "ArrowLeft") { e.preventDefault(); if (mode === "steps") $("prev").onclick(); } else if ((e.key === "Enter" || e.key === " ") && e.target === canvas) { e.preventDefault(); sound.wake(); if (near.length) poke(near[Math.floor(Math.random() * near.length)], V.mul(cam.back, -1)); } });

// Poke it. A tap pushes, a drag turns it around, and pressing for long is a bad idea.
function find(e) { const x = e.offsetX, y = e.offsetY; let best = null, z = Infinity; for (const b of near) { const [bx, by, w] = onScreen(b.c), r = (b.r / w) * cam.f * (canvas.clientWidth / canvas.width); if (Math.hypot(bx - x, by - y) < r * 1.1 + 4 && w < z) { z = w; best = b; } } return best; }
function poke(b, dir) { const k = tubes[b.k].k; if (calm) { sound.boing(); stress += 0.3; if (stress > 1 && mode !== "stretch") burst(k); return; } if (mode === "reveal") return; body.P.forEach((l, i) => l.forEach((p, s) => { const d = V.len(V.sub(p, b.c)), f = 75 * Math.exp(-(d * d) / 50); for (let c = 0; c < 3; c++) body.v[i][s][c] += dir[c] * f; })); body.dent[k][1] -= 6; sound.boing(); stress += 0.3; if (stress > 1 && mode !== "stretch") burst(k); }
canvas.addEventListener("pointerdown", (e) => { if (!show || !cam) return; sound.wake(); const b = mode === "reveal" ? null : find(e); press = { x: e.clientX, y: e.clientY, ...turn, hit: b ? tubes[b.k].k : null, ball: b, t: 0, moved: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { if (!press) { if (show && cam) canvas.classList.toggle("over", !!find(e)); return; } const dx = e.clientX - press.x, dy = e.clientY - press.y; if (Math.hypot(dx, dy) > 7) press.moved = true; if (press.moved) { turn.yaw = press.yaw - dx * 0.009; if (e.pointerType !== "touch") turn.tilt = Math.max(-0.8, Math.min(1, press.tilt + dy * 0.006)); } });
canvas.addEventListener("pointerup", () => { if (press && !press.moved && press.ball) poke(press.ball, V.mul(cam.back, -1)); press = null; }); canvas.addEventListener("pointercancel", () => { press = null; });

// ---- Open a recipe
const rest = () => new Promise((r) => setTimeout(r));
async function open(input, { key: name = null, shared = false, play = false } = {}) {
  let recipe, f;
  try { recipe = parseRecipe(input); f = study(recipe); } catch (e) { if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input; trouble(chatter() ? "That isn\'t a balloon yet" : "This recipe needs a fix first", e instanceof RecipeError ? e.problems : ["onetwist couldn't work this out. Ask your AI for a simpler figure."], { fixable: !shared }); return false; }
  fig = f; failed = null; link = ""; key = name; $("stretch").hidden = true; trouble(f.works ? "" : "It can't be twisted like this yet", f.problems); for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); if (!f.works) { fig.steps = []; fig.poses = []; }
  if (!f.line.length) { f.line = recipe.bubbles.map((b, i) => ({ i, b: b.balloon ? b.balloon - 1 : 0, from: b.from, to: b.to, flip: false })); f.balloons = recipe.balloons.map((color, c) => ({ c, color, seq: [], pump: null })).filter((b) => f.line.some((l) => l.b === b.c)); f.girths = f.shape.tubes.map((t) => ({ r: t.r, full: 2.4 })); f.final = { P: f.shape.tubes.map((t) => t.p), left: f.line.map(() => 1), right: f.line.map(() => 1), shown: f.line.map(() => true), flats: f.balloons.map((b) => { const p = f.shape.tubes[f.line.findLastIndex((l) => l.b === b.c)].p; return [p.at(-1), V.add(p.at(-1), [0, 0, 0.01])]; }) }; }
  body = null; lens = null; air = fig.balloons.map(() => (calm || !play ? 1 : 0.02)); gone = false; shards = []; stress = 0; turn = { yaw: 0, tilt: 0 }; at = 0; run(false); document.title = `${recipe.name}: a onetwist balloon`; canvas.setAttribute("aria-label", `${recipe.name}, made from ${fig.balloons.length} balloon${fig.balloons.length > 1 ? "s" : ""}. Press Enter to poke it.`);
  if (play && fig.steps.length && !calm && show) startReveal(); else { finish(); if (!calm && show) { body.dent.forEach((d) => { d[1] = 4; }); } }
  const b = fig.balloons, one = b.length === 1; $("need").textContent = f.works ? `You need ${one ? "one long 260 balloon" : `${b.length} long 260 balloons`}, a pump${recipe.face.length ? ", a marker" : ""} and some patience the first time.${crowded(f) ? " It is easier with two people." : ""}${f.tips.length ? ` ${f.tips.join(" ")}` : ""}` : "First fix the recipe. Then you can print it."; $("print").disabled = $("share").disabled = !f.works; makeLink(); return true;
}
function still() { // one picture for each step. The wall is see-through, so that the picture has no visible edge
  const w = canvas.clientWidth, h = canvas.clientHeight, steps = mode === "steps", s = fig.steps[at], wall = [255, 215, 106];
  const im = photo(fig, { width: w, height: h, sharp: 1, floor: "#ffd76a", pose: steps ? fig.poses[at] : fig.final, face: !steps || s.kind === "face", box: stageBox(), crop: steps && s.kind !== "face" && s.kind !== "pump" ? (b) => b.k <= s.at : null }), out = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) { const p = [0, 1, 2].map((c) => im.data[i * 3 + c]), a = Math.max(im.solid[i], ...p.map((v, c) => (wall[c] - v) / wall[c])); if (a > 0.01) { p.forEach((v, c) => { out.data[i * 4 + c] = (v - (1 - a) * wall[c]) / a; }); out.data[i * 4 + 3] = a * 255; } }
  canvas.width = w; canvas.height = h; flatStage.putImageData(out, 0, 0);
}

let last = 0, slow = 0, sharp = 1;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (fig && auto) { auto.t += dt; if (window.speechSynthesis?.speaking && (auto.said += dt) < 15) auto.t = Math.min(auto.t, auto.long * 0.35); ring(Math.min(1, auto.t / auto.long)); if (auto.t > auto.long) go(at + 1); }
  if (fig && show && goal && canvas.getBoundingClientRect().bottom > 0) {
    slow += ((dt > 0.03 ? 1 : 0) - slow) * 0.05; if (slow > 0.8 && sharp > 0.7) { sharp *= 0.8; slow = 0.3; } // fewer pixels on a slow computer
    const dpr = Math.min(2, devicePixelRatio || 1) * sharp, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; lens = null; map(); }
    live(dt); paint(dt);
  }
  requestAnimationFrame(tick);
}
addEventListener("resize", () => { if (fig) { map(); if (!show) still(); } });

const kind = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Our dog Biscuit, but as a giraffe", change: "Longer ears, and make it look guilty" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[kind()]; })); $("wish").placeholder = hints.new;
$("mine").onclick = () => $("make").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
const request = () => (kind() === "change" && fig ? changePrompt($("wish").value, fig.recipe) : chatPrompt($("wish").value));
const travel = chatTrip({ shelf: mine, say: toast, request, answer: async (t) => { $("answer").value = t; await readAnswer(); if (problems.length) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave(chatter() ? request() : fixPrompt(problems, failed ?? fig.recipe));
const toTop = () => scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
let typing;
async function readAnswer() {
  if (!$("answer").value.trim()) { failed = null; trouble("", []); return; } if (travel.own($("answer").value)) return;
  if (await open($("answer").value, { play: true })) { history.replaceState(null, "", location.pathname + location.search); travel.home(!problems.length); if (fig.works) { keepIt(); toTop(); } }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const ICON = (d) => `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = ICON("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"), OFF = ICON("m17 9 5 6m0-6-5 6"); $("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !sound.isMuted(); sound.wake(); sound.mute(m); if (m && window.speechSynthesis) speechSynthesis.cancel(); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); if (!m) sound.boing(); };
$("print").onclick = async () => { if (!fig?.works) return; const says = $("print").textContent; $("print").disabled = true; $("print").textContent = "Drawing the steps"; await rest(); await rest(); try { await fill($("paper"), fig); print(); } finally { $("print").disabled = false; $("print").textContent = says; } };

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 60000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a balloon opens, because Safari only allows copying right at the click.
function makeLink() { const r = fig.recipe; if (online) pack(r).then((z) => { if (r === fig.recipe) link = `${location.origin}${location.pathname}#balloon=${z}`; }, () => {}); }
$("share").onclick = () => { if (fig?.works) send({ title: `${fig.recipe.name}, a balloon animal`, url: link, text: JSON.stringify(fig.recipe, null, 2), say: toast, copied: link ? "Link copied. Send it to someone with a pump." : "Copied. Your friend can paste it into step 2." }); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new balloon."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#balloon=")) return false; const m = location.hash.match(/^#balloon=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 20000) throw new Error("too long"); return await open(JSON.parse(await unpack(m[1])), { shared: true, play: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

// What you made comes first, then the examples. Small portraits, one at a time, by the same painter that makes the preview pictures.
const drawn = new Map(), queue = [];
function chip(name, raw) {
  const b = document.createElement("button"), id = JSON.stringify(raw), own = name.startsWith("mine"); let c = drawn.get(id); if (!c) { c = Object.assign(document.createElement("canvas"), { width: 132, height: 132 }); drawn.set(id, c); queue[own ? "unshift" : "push"]([c, raw]); }
  b.dataset.key = name; b.title = raw.name; b.setAttribute("aria-label", own ? `Yours: ${raw.name}` : raw.name); b.append(c); b.onclick = () => { sound.wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(raw, { key: name, play: true }); }; return b;
}
function outline(c, f) { // a quick one with a thick pen, so that the balloon in the middle can move without a hitch
  const x = c.getContext("2d"), back = V.unit(f.view), right = V.unit(V.cross([0, 0, 1], back)), up = V.cross(back, right), l = f.final.P.map((p) => p.map((q) => [V.dot(q, right), -V.dot(q, up), V.dot(q, back)])), xs = l.flat().map((q) => q[0]), ys = l.flat().map((q) => q[1]), x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, w = Math.max(...xs) + 3 - x0, h = Math.max(...ys) + 3 - y0, k = 104 / Math.max(w, h);
  x.lineCap = x.lineJoin = "round"; l.map((p, n) => [p, n]).sort((a, b) => a[0].reduce((s, q) => s + q[2], 0) / a[0].length - b[0].reduce((s, q) => s + q[2], 0) / b[0].length).forEach(([p, n]) => { x.beginPath(); for (const q of p.slice(1, -1).length > 1 ? p.slice(1, -1) : p) x.lineTo((q[0] - x0) * k + (132 - w * k) / 2, (q[1] - y0) * k + (132 - h * k) / 2); x.strokeStyle = f.balloons.find((b) => b.c === f.line[n].b).color; x.lineWidth = f.girths[n].r * 1.9 * k; x.stroke(); });
}
async function portraits() {
  if (portraits.busy) return; portraits.busy = true;
  while (queue.length) { await new Promise((r) => setTimeout(r, 60)); const next = mode === "reveal" && show ? queue.find((q) => !q[2]) : queue.shift(); if (!next) continue; const [c, raw] = next, f = (next[2] ??= study(parseRecipe(raw))); if (mode === "reveal" && show) { outline(c, f); continue; } const im = photo(f, { width: 132, height: 132, sharp: 1, floor: "#fff1c4" }), x = c.getContext("2d"), d = x.createImageData(132, 132); for (let i = 0; i < 132 * 132; i++) { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = im.data[i * 3 + k]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); }
  portraits.busy = false;
}
function chips() {
  const own = mine.list().flatMap((r, i) => { try { return [chip(`mine${i}`, parseRecipe(r))]; } catch { return []; } }); $("forget").hidden = !own.length && !mine.wish;
  $("shelf").replaceChildren(...own, ...Object.entries(EXAMPLES).map(([k, r]) => chip(k, r))); for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); portraits();
}
function keepIt() { mine.keep(fig.recipe); key = "mine0"; chips(); $("shelf").scrollTo(0, 0); }
$("forget").onclick = () => { mine.clear(); $("wish").value = ""; travel.home(); if (key?.startsWith("mine")) key = null; chips(); $("answer").value = ""; failed = null; trouble("", []); if (!(key in EXAMPLES)) document.querySelector("#shelf [data-key]").click(); /* yours leaves the screen too */ toast("Forgotten. Nothing of yours is kept here now."); };
$("wish").addEventListener("input", () => { if ($("wish").value) $("forget").hidden = false; });

// ---- Your own animal, with four sliders and a colour. It goes through the same checks as a recipe from an AI.
const INKS = { red: "#e8173a", orange: "#ff8a1f", yellow: "#f5c400", green: "#5fc13a", blue: "#2f8fe8", purple: "#8a5be0", pink: "#ff6fa5" }, LABEL = { neck: "Neck", legs: "Legs", body: "Body", tail: "Tail" }, pulls = {}; let ink = INKS.blue, sizes = { ...USUAL }, held = sizes, before = null, soon = 0, squeaked = 0;
for (const [name, c] of Object.entries(INKS)) { const l = document.createElement("label"), i = Object.assign(document.createElement("input"), { type: "radio", name: "ink", checked: c === ink }); i.setAttribute("aria-label", name); i.onchange = () => { ink = c; redo(); if (!show) still(); }; l.style.setProperty("--ink-now", c); l.append(i, document.createElement("i")); $("inks").append(l); }
for (const [k, [min, max]] of Object.entries(PARTS)) {
  const l = document.createElement("label"), i = Object.assign(document.createElement("input"), { type: "range", min, max, step: 0.5 }), out = document.createElement("b"); l.append(Object.assign(document.createElement("span"), { textContent: LABEL[k] }), i, out); $("pulls").append(l); pulls[k] = { i, out, min, max };
  i.oninput = () => { sound.wake(); sizes = stretch(held, k, Number(i.value)); redo(); const now = performance.now(); if (now - squeaked > 130) { squeaked = now; sound.squeak(1050 - sizes[k] * 20, 0.08, 0.07); } }; i.onchange = () => { held = sizes; if (!show) still(); }; // while you hold a slider, the others can still come back
}
// The balloon you see has another number of points when a part gets longer.
const again = (l, n) => Array.from({ length: n }, (_, j) => { const u = (j / (n - 1)) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(u)); return mix(l[i], l[i + 1], u - i); });
function redo() {
  $("stretch").style.setProperty("--ink-now", ink); for (const [k, p] of Object.entries(pulls)) { p.i.value = sizes[k]; p.i.style.setProperty("--at", (sizes[k] - p.min) / (p.max - p.min)); p.i.setAttribute("aria-valuetext", `${sizes[k]} cm`); p.out.textContent = `${sizes[k]} cm`; }
  if (!soon) soon = requestAnimationFrame(() => {
    soon = 0; if (mode !== "stretch") return; const f = study(parseRecipe(animal(sizes, ink))); if (!f.works) return; fig = f; link = ""; if ($("kind").textContent !== f.recipe.name) $("kind").textContent = f.recipe.name;
    if (body) for (const w of ["P", "v"]) body[w] = body[w].map((l, i) => again(l, f.final.P[i].length)); aim(f.final, null); from = copyPose(f.final); makeLink(); // the springs do the moving
  });
}
async function stretching() {
  sound.wake(); if (mode !== "stretch") before = fig ? { recipe: fig.recipe, key } : null; held = sizes; if (!(await open(animal(sizes, ink)))) return; run(false); mode = "stretch"; $("stretch").hidden = false; document.body.dataset.mode = mode; $("answer").value = ""; redo(); if (!show) still(); toTop(); pulls.neck.i.focus({ preventScroll: true });
}
$("pen").onclick = stretching; $("nostretch").onclick = () => { if (before) open(before.recipe, { key: before.key }); $("pen").focus({ preventScroll: true }); };
$("stretch").addEventListener("keydown", (e) => { if (e.key === "Escape") $("nostretch").click(); });
$("twist").onclick = async () => { sound.wake(); history.replaceState(null, "", location.pathname + location.search); if (await open(animal(sizes, ink), { play: true })) { keepIt(); $("next").focus({ preventScroll: true }); } };

chips();
const given = $("balloon-recipe"); // set when an AI agent saved this page with a balloon inside
if (!(await fromLink())) { const [name, r] = Object.entries(EXAMPLES)[0]; if (!(given && (await open(given.textContent, { shared: true, play: true })))) await open(r, { key: name, play: true }); if (location.hash.startsWith("#balloon=")) brokenLink(); }
requestAnimationFrame(tick);
window.onetwist = { get fig() { return fig; }, get at() { return at; }, get mode() { return mode; }, get tubes() { return near.map((b) => { const [x, y, w] = onScreen(b.c); return [x, y, (b.r / w) * cam.f * (canvas.clientWidth / canvas.width)]; }); }, box: stageBox, get body() { return body; }, go: (n) => { mode = "steps"; go(n, { loud: false }); }, fill: () => fill($("paper"), fig), finish };

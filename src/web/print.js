// Fills the page for the printer. All text goes in as text, never as HTML.
import { sketch } from "../core/paint.js";
import { panels, marks, rulers, tooLong, letters, where, crowded, RULER } from "../core/card.js";
const NS = "http://www.w3.org/2000/svg";
const el = (tag, text, kids = []) => { const e = document.createElement(tag); if (text) e.textContent = text; e.append(...kids); return e; };
const svg = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
function picture({ width, height, data, to }, tags = []) {
  const c = document.createElement("canvas"); c.width = width; c.height = height; const im = new ImageData(width, height); for (let i = 0; i < data.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = data[i]; im.data[i * 4 + 3] = 255; }
  const g = c.getContext("2d"), R = height * 0.062; g.putImageData(im, 0, 0); g.font = `800 ${R * 1.45}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = R * 0.16;
  for (const [p, l] of tags) { if (!p) continue; const [x, y] = to(p); if (!l) { g.beginPath(); g.arc(x, y, R * 0.75, 0, 7); g.fillStyle = "#000"; g.fill(); g.strokeStyle = "#fff"; g.stroke(); continue; } g.beginPath(); g.arc(Math.min(width - R - 3, Math.max(R + 3, x)), Math.min(height - R - 3, Math.max(R + 3, y)), R, 0, 7); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = g.fillStyle = "#000"; g.stroke(); g.fillText(l, Math.min(width - R - 3, Math.max(R + 3, x)), Math.min(height - R - 3, Math.max(R + 3, y)) + R * 0.08); }
  const img = new Image(); img.alt = ""; img.src = c.toDataURL("image/png"); return img;
}
function ruler(fig) {
  const s = svg("svg", { viewBox: "0 0 190 22", fill: "#000", "font-family": "Arial, sans-serif" }); s.append(svg("rect", { x: 1, y: 1, width: 188, height: 20, fill: "none", stroke: "#000", "stroke-width": 0.3, "stroke-dasharray": "2 1.4" }));
  for (let i = 0; i <= RULER * 2; i++) { const x = 3 + i * 5, whole = i % 2 === 0; s.append(svg("path", { d: `M${x} 21v${whole ? -5.5 : -3}`, stroke: "#000", "stroke-width": whole ? 0.4 : 0.25 })); if (whole) s.append(svg("text", { x, y: 14.4, "font-size": 3.4, "font-weight": 700, "text-anchor": "middle" }, i / 2)); }
  const rows = [[], []]; for (const m of marks(fig).reverse()) { // from the right, so that no arrow runs through a name
    const x = 3 + m.cm * 10, w = m.text.length * 1.35 + 2, flip = x + w > 187, a = flip ? x - w : x - 1, b = flip ? x + 1 : x + w, free = (lines) => rows.findIndex((l) => l.every(([p, q, line]) => (line && !lines) || b < p || a > q)); let r = free(true); if (r < 0) r = free(false); if (r < 0) continue; rows[r].push([a, b]); if (!r) rows[1].push([x - 0.3, x + 0.3, true]);
    s.append(svg("path", { d: `M${x} 11.3v${r ? -3.8 : -7.4}`, stroke: "#000", "stroke-width": 0.35 }), svg("path", { d: `M${x - 1} 9.9l1 1.5 1-1.5z` }), svg("text", { x: flip ? x - 0.8 : x + 0.8, y: r ? 9.2 : 5.4, "font-size": 2.7, "text-anchor": flip ? "end" : "start", "paint-order": "stroke", stroke: "#fff", "stroke-width": 0.9 }, m.text));
  }
  return s;
}
// How to hold and lock, drawn once on every card. Each drawing is 60 x 20 mm.
const sausage = (x, y, w, h = 7, fill = "#fff") => svg("rect", { x, y, width: w, height: h, rx: h / 2, fill, stroke: "#000", "stroke-width": 0.5 });
const arrow = (d, tip) => [svg("path", { d, fill: "none", stroke: "#000", "stroke-width": 0.6 }), svg("path", { d: tip })];
function lesson(fig) {
  const kinds = fig.steps.map((s) => s.kind), box = (kids) => { const s = svg("svg", { viewBox: "0 0 60 20" }); s.append(...kids); return s; }, knot = (y) => svg("path", { d: `M56 ${y + 3.5}l3-1.8v3.6z`, stroke: "#000", "stroke-width": 0.4 }), t = (x, y, s) => svg("text", { x, y, "font-size": 3.1, "font-weight": 700, "text-anchor": "middle", "font-family": "Arial, sans-serif" }, s);
  const out = [["Twist", "Start at the knot. Measure a bubble, pinch, and turn it 3 times, always in the same direction.", box([sausage(1, 9, 38), sausage(39, 9, 17, 7, "#ccc"), knot(9), ...arrow("M35.5 7a4 5 0 0 1 7.5 0", "M44.3 6.200l-1.1 2.6-1.9-1.900z"), t(39, 2.9, "3 times")])]];
  if (fig.steps.some((s) => s.kind === "lock" && s.spin)) out.push(["Hold, then lock", "Hold the first and the last loose bubble, or all of them come undone. Fold, so the two dots meet. Turn both bubbles 3 times. Now let go.", box([sausage(-6, 9, 21), sausage(15, 9, 13, 7, "#ccc"), sausage(28, 9, 13, 7, "#ccc"), sausage(41, 9, 15), knot(9), ...arrow("M15 8.500C17 0 39 0 40.6 7", "M41 8.900l-1.9-2.3 2.7-.4z"), svg("circle", { cx: 15, cy: 12.5, r: 1.5 }), svg("circle", { cx: 41, cy: 12.5, r: 1.5 })])]);
  if (kinds.includes("ear")) out.push(["Ear twist or loop", "Fold one bubble so its own two ends meet, and turn it 3 times. It stays by itself.", box([sausage(-6, 11, 32), sausage(34, 11, 22), knot(11), svg("circle", { cx: 30, cy: 7.5, r: 6, fill: "#ccc", stroke: "#000", "stroke-width": 0.5 }), svg("path", { d: "M30 14v-5", stroke: "#000", "stroke-width": 0.5 }), ...arrow("M39 4.500a9.5 9.5 0 0 1 0 6", "M37.9 11.900l.2-2.7 2 1.100z"), t(48, 7.5, "3 times")])]);
  if (fig.steps.some((s) => s.kind === "lock" && !s.spin)) out.push(["Two balloons", "Press the two twists against each other, and turn the balloons around each other 3 times.", box([sausage(2, 3, 28), sausage(30, 3, 28), sausage(2, 10, 28, 7, "#ccc"), sausage(30, 10, 28, 7, "#ccc"), svg("circle", { cx: 30, cy: 10, r: 4.6, fill: "none", stroke: "#000", "stroke-width": 0.6, "stroke-dasharray": "1.4 1" })])]);
  const e = el("div", "", out.slice(0, 3).map(([h, p, s]) => el("div", "", [s, el("p", "", [el("b", `${h}. `), p])]))); e.className = "lesson"; return e;
}
export async function fill(paper, fig) {
  const { list, all } = letters(fig, panels(fig)), beside = list.length > 6 && list.length <= 8, cols = list.length <= 4 || beside ? 2 : list.length <= 9 ? 3 : 4, rows = Math.ceil(list.length / cols), size = { width: cols === 2 ? 900 : 640, height: Math.round((cols === 2 ? 900 : 640) * (beside ? 0.8 : rows === 1 ? 1.1 : rows === 2 ? 0.55 : 0.5)) }, waits = [];
  const top = el("div"), words = el("div", "", [el("h1", fig.recipe.name), el("p", fig.recipe.line)]); top.className = "top"; words.children[1].className = "line";
  // Balloons that are pumped the same way share a line.
  const same = []; fig.balloons.forEach((b, n) => { const round = Math.round(b.pump.round), flat = Math.round(b.pump.flat), g = same.find((x) => x.round === round && x.flat === flat); if (g) g.n.push(n + 1); else same.push({ round, flat, n: [n + 1] }); });
  for (const g of same) { const p = el("p"), one = fig.balloons.length === 1, last = g.n.at(-1); p.className = "big"; p.append(one ? "Pump a 260 balloon until the round part is " : `${g.n.length > 1 ? `Balloons ${g.n.slice(0, -1).join(", ")} and ${last}` : `Balloon ${last}`}: pump `, el("b", `${g.round} cm`), one ? `. About ${g.flat} cm stays flat.` : ` round, ${g.flat} cm flat.`, same.length > 1 ? el("small", ` That is ${rulers(g.round)}.`) : ""); if (same.length > 2) p.style.fontSize = "8.5pt"; words.append(p); }
  const long = tooLong(fig), first = Math.round(fig.balloons[0].pump.round);
  words.append(el("p", `${same.length === 1 ? `${first} cm is ${rulers(first)}, with the paper ruler below. ` : ""}Then let out one small puff, so the balloon is soft, and tie a knot.${long.length ? ` Longer bubbles: ${long.slice(0, 3).join(", ")}.` : ""}`));
  words.append(el("p", `Grey bubbles are the new ones.${all.length ? " Letters show where balloons meet." : ""}${crowded(fig) ? " Easier with two people: one holds, one twists." : ""}`)); words.lastChild.className = "rule";
  const main = picture(sketch(fig, { width: 780, height: 645 }), all.map(([n, l]) => [where(fig, fig.final, n, 99), l])); waits.push(main.decode()); top.append(words, main);
  const steps = el("div"); steps.className = beside ? "steps beside" : "steps"; steps.style.setProperty("--cols", cols); const wordy = Math.max(...list.map((p) => p.words.reduce((n, w) => n + (w.b ?? w).length, p.hold.length))); if (cols > 2 && wordy > 230) steps.style.fontSize = "8.4pt"; if (list.length > 6) steps.style.fontSize = list.length > 9 ? "7.6pt" : "8.6pt";
  list.forEach((p, n) => {
    const to = p.fresh[1], pose = p.step === null ? fig.final : fig.poses[p.step], img = picture(sketch(fig, { ...size, pose, face: p.face, fresh: (k) => k >= p.fresh[0] && k <= to, crop: p.face ? null : (b) => b.k <= to }), p.seen.map(([n, l]) => [where(fig, pose, n, to), l]));
    const first = p.early && cols === 2 && !beside ? picture(sketch(fig, { ...size, width: Math.round(size.width * 0.6), pose: fig.poses[p.early.step], face: false, fresh: (k) => k >= p.fresh[0] && k < fig.steps[p.early.step].at, crop: (b) => b.k < fig.steps[p.early.step].at + (p.early.dots ? 0 : 1) }), p.early.dots ? [[fig.poses[p.early.step].P[p.early.dots[0]][0], ""], [fig.poses[p.early.step].P[p.early.dots[1]].at(-1), ""]] : []) : null, pair = first ? el("div", "", [first, img]) : img; if (first) { pair.className = "pair"; waits.push(first.decode()); }
    waits.push(img.decode()); const h = el("h3", "", [el("i", String(n + 1)), p.title]), t = el("p"); for (const w of p.words) t.append(typeof w === "string" ? w : el("b", w.b)); if (p.hold) t.append(` ${p.hold}`); const d = el("div", "", [h, pair, t]); d.className = "step"; const long = t.textContent.length, room = beside ? 270 : cols === 2 || rows < 3 ? 700 : cols === 3 ? 400 : 330, pt = beside ? 7.9 : list.length > 9 ? 7.6 : list.length > 6 ? 8.6 : 9.6; if (long > room) d.style.fontSize = `${Math.max(5.5, pt * Math.sqrt(room / long)).toFixed(1)}pt`; steps.append(d);
  });
  const spare = cols * rows - list.length; if (spare) steps.lastChild.style.gridColumn = `span ${spare + 1}`;
  const safe = el("p", "", [el("b", "Choking hazard. "), "Children under 8 can choke or suffocate on flat or broken balloons. An adult should be there. Throw broken pieces away at once. Use a pump and wear glasses. Latex allergy: ask first. Nobody has twisted this figure yet, and real balloons differ, so keep a spare. ", el("b", "Ruler: 0 to 5 has to be 5 cm long. If it isn't, print again at 100%. onetwist")]); safe.className = "safe";
  paper.replaceChildren(top, lesson(fig), steps, safe, ruler(fig)); await Promise.all(waits);
}

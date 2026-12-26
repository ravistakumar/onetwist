// Reads what a chatbot wrote and turns it into a clean figure, or a list of things to fix.
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const MARKS = ["eye", "wink", "smile", "nose", "dot", "ring"];
export const MOST = { joints: 40, bubbles: 40, balloons: 6, face: 16 };
const COLOR = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  // An answer that was cut off hides the ones after it, so look for a later recipe that is whole.
  if (depth && like.length) for (let at = text.lastIndexOf("{"), tries = 0; at > start && tries < 400; at = text.lastIndexOf("{", at - 1), tries++) {
    for (let end = text.lastIndexOf("}"), k = 0; end > at && k < 6; end = text.lastIndexOf("}", end - 1), k++) { const t = text.slice(at, end + 1); if (keys(t).filter((k) => like.includes(k)).length > 2) return { whole: [t], cut: false }; }
  }
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a balloon."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([/\{\s*["\u201c\u201d]/.test(text) ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no balloon in this text. If your AI asked you something, answer it there first. Then copy its whole answer, with the part between { and }."]);
}
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim() : "");

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object" || v === "") { problems.push(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100; };
  const spot = (v, what) => { if (v === undefined || v === null) return null; if (!Array.isArray(v) || v.length !== 3) { problems.push(`${what} should be a list of 3 numbers.`); return null; } return v.map((x) => num(x, what, -150, 150, 0)); };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (COLOR(v)) return v.toLowerCase(); problems.push(`${what} should look like "#e8173a".`); return usual; };
  const many = (v, what, most) => { if (v === undefined || v === null) return []; if (!Array.isArray(v)) { problems.push(`"${what}" should be a list.`); return []; } if (v.length > most) problems.push(`"${what}" can hold at most ${most}.`); return v.slice(0, most); };
  const recipe = { name: text(raw.name, 40) || "Something squeaky", line: text(raw.line, 120), stands: raw.stands === true, balloons: many(raw.balloons, "balloons", MOST.balloons).map((c, i) => color(c, `Balloon ${i + 1}`, "#e8173a")), joints: {}, bubbles: [], face: [] };
  if (!recipe.balloons.length) recipe.balloons = ["#e8173a"];
  const joints = new Map(), all = Object.entries(obj(raw.joints) ?? {});
  if (raw.joints !== undefined && !obj(raw.joints)) problems.push('"joints" should look like { "head": [0, -8, 20], "ear tips": [0, -6, 30] }.');
  if (all.length > MOST.joints) problems.push(`"joints" can hold at most ${MOST.joints}.`);
  for (const [k, v] of all.slice(0, MOST.joints)) { const name = text(k, 30), at = spot(v, `Joint "${name}"`); if (name && at) joints.set(name, at); else if (name && (v === null || v === undefined)) problems.push(`Joint "${name}" should be a list of 3 numbers.`); }
  const names = new Set();
  many(raw.bubbles, "bubbles", MOST.bubbles).forEach((l, i) => {
    const o = obj(l); if (!o) { problems.push(`Bubble ${i + 1} should look like { "name": "nose", "from": "nose tip", "to": "head", "cm": 5 }.`); return; }
    let name = text(o.name, 30) || `bubble ${i + 1}`; for (let n = 2, first = name; names.has(name); n++) name = `${first} ${n}`; names.add(name);
    const w = `"${name}"`, from = text(o.from, 30), to = text(o.to, 30);
    for (const [end, v] of [["from", from], ["to", to]]) if (!v) problems.push(`${w} needs a "${end}": the name of a joint.`); else if (!joints.has(v)) problems.push(`${w} goes ${end} "${v}", but there is no joint with that name in "joints".`);
    if (o.cm === undefined || o.cm === null) problems.push(`${w} needs "cm": its length in centimetres.`);
    const b = { name, from, to, cm: num(o.cm, `${w}: "cm"`, 0, 150, 5) }, middle = spot(o.middle, `${w}: "middle"`); if (middle) b.middle = middle;
    const turn = num(o.turn, `${w}: "turn"`, -180, 180, 0); if (turn && from === to) b.turn = turn;
    if (o.balloon !== undefined && o.balloon !== null) { const n = Number(o.balloon); if (Number.isInteger(n) && n >= 1 && n <= recipe.balloons.length) b.balloon = n; else problems.push(`${w}: "balloon" should be a number from 1 to ${recipe.balloons.length}, the place of its color in "balloons".`); }
    recipe.bubbles.push(b);
  });
  const used = new Set(recipe.bubbles.flatMap((b) => [b.from, b.to]));
  recipe.joints = Object.fromEntries([...joints].filter(([k]) => used.has(k)));
  if (raw.start !== undefined && raw.start !== null) { const s = text(raw.start, 30); if (used.has(s)) recipe.start = s; else problems.push(`"start" should be the name of a joint where a bubble ends.`); }
  const view = spot(raw.view, '"view"'); if (view && Math.hypot(view[0], view[1]) > 0.05) recipe.view = [view[0], view[1], Math.max(-0.2 * Math.hypot(view[0], view[1]), Math.min(2 * Math.hypot(view[0], view[1]), view[2]))];
  many(raw.face, "face", MOST.face).forEach((l, i) => {
    const o = obj(l), w = `Mark ${i + 1} in "face"`; if (!o) { problems.push(`${w} should look like { "draw": "eye", "on": "nose", "side": [1, -0.5, 1] }.`); return; }
    const draw = text(o.draw, 20).toLowerCase(), on = text(o.on, 30), side = spot(o.side, `${w}: "side"`) ?? [0, -1, 0];
    if (!MARKS.includes(draw)) problems.push(`${w}: "draw" should be one of: ${MARKS.join(", ")}.`);
    if (!names.has(on)) problems.push(`${w} is on "${on}", but there is no bubble with that name.`);
    recipe.face.push({ draw, on, side: Math.hypot(...side) < 0.01 ? [0, -1, 0] : side, along: num(o.along, `${w}: "along"`, 0.05, 0.95, 0.5), size: num(o.size, `${w}: "size"`, 0.3, 6, { eye: 0.9, wink: 1.2, smile: 1.8, nose: 1.1, dot: 0.7, ring: 0.5 }[draw] ?? 1), color: color(o.color, `${w}: "color"`, "#22141f") });
  });
  if (!recipe.bubbles.length && !problems.length) problems.push('The recipe needs "joints" and "bubbles", for example "bubbles": [{ "name": "nose", "from": "nose tip", "to": "head", "cm": 5 }].');
  if (problems.length) throw new RecipeError(problems.slice(0, 12));
  return recipe;
}

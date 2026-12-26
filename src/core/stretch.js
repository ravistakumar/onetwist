// An animal from four sliders. One balloon only has so much rubber: stretch one part and the others give some back.
export const PARTS = { neck: [4, 32], legs: [6, 13], body: [5, 34], tail: [3, 32] }; // the shortest and the longest, in cm
export const USUAL = { neck: 7, legs: 9, body: 12, tail: 9 };
const FIXED = { nose: 5, ear: 6 }, COUNT = { neck: 1, legs: 4, body: 1, tail: 1 }; // each leg is one bubble down and one bubble up, or the balloon could not go on
export const ROOM = 92 - FIXED.nose - 2 * FIXED.ear; // ten bubbles and nine twists leave 92 cm, see pump() in size.js
const half = (n) => Math.floor(n * 2 + 1e-6) / 2, keys = Object.keys(PARTS), clean = (v, k) => { const n = Number(v); return half(Math.min(PARTS[k][1], Math.max(PARTS[k][0], Number.isFinite(n) && v !== null ? n : USUAL[k]))); };
export const used = (p) => keys.reduce((s, k) => s + p[k] * COUNT[k], 0);

// Gives `part` the length you ask for, and takes what is missing from the parts that can spare it.
export function stretch(from, part, cm) {
  const p = Object.fromEntries(keys.map((k) => [k, clean(k === part ? cm : from?.[k], k)])), over = used(p) - ROOM; if (over <= 0) return p;
  const rest = keys.filter((k) => k !== part), spare = rest.reduce((s, k) => s + (p[k] - PARTS[k][0]) * COUNT[k], 0), keep = spare > 0 ? Math.max(0, 1 - over / spare) : 0;
  for (const k of rest) p[k] = half(PARTS[k][0] + (p[k] - PARTS[k][0]) * keep);
  return p;
}

// What did you make? The most stretched part decides.
const KINDS = [
  [(p) => p.neck >= 16 && p.legs >= 8, "Giraffe, more or less", "Can see your birthday cake from here."],
  [(p) => p.neck >= 16, "Long story, short legs", "Always first to know, last to arrive."],
  [(p) => p.body >= 19 && p.legs <= 7, "Extra long sausage dog", "The back half arrives in a minute."],
  [(p) => p.body >= 19, "Stretch limo with ears", "Seats six. Barks at corners."],
  [(p) => p.tail >= 19, "Mostly tail", "Wags the whole room."],
  [(p) => p.legs >= 11.5, "Dog on stilts", "Still can't reach the biscuits."],
  [(p) => p.legs <= 6, "Low rider", "Dusts the floor for free."],
];
const PLAIN = [null, "Good dog, slightly squeaky", "Has never bitten anyone. Has no teeth."];

export function animal(sizes, color = "#e8173a") {
  const p = stretch(sizes, "neck", sizes?.neck), { neck, legs, body, tail } = p, [, name, line] = KINDS.find(([f]) => f(p)) ?? PLAIN, top = legs + 3, b = body / 2;
  const lean = Math.min(3, neck * 0.3), up = Math.sqrt(neck * neck - lean * lean), head = [0, -b - lean, top + up], back = Math.min(4, tail * 0.35), high = Math.sqrt(tail * tail - back * back), r1 = (n) => Math.round(n * 10) / 10, at = (...v) => v.map(r1);
  return {
    name, line, balloons: [color], stands: true,
    joints: { "nose tip": at(0, head[1] - FIXED.nose, head[2] - 0.5), head: at(...head), "ear tips": at(0, head[1] + 2, head[2] + 6), shoulders: at(0, -b, top), "front paws": at(0, -b - 2, 3), hips: at(0, b, top), "back paws": at(0, b + 2, 3), "tail tip": at(0, b + back, top + high) },
    bubbles: [["nose", "nose tip", "head", FIXED.nose], ["left ear", "head", "ear tips", FIXED.ear], ["right ear", "ear tips", "head", FIXED.ear], ["neck", "head", "shoulders", neck], ["left front leg", "shoulders", "front paws", legs], ["right front leg", "front paws", "shoulders", legs], ["body", "shoulders", "hips", body], ["left back leg", "hips", "back paws", legs], ["right back leg", "back paws", "hips", legs], ["tail", "hips", "tail tip", tail]].map(([name, from, to, cm]) => ({ name, from, to, cm })),
    face: [{ draw: "eye", on: "nose", along: 0.62, side: [-1, -0.25, 0.8], size: 1 }, { draw: "eye", on: "nose", along: 0.62, side: [1, -0.25, 0.8], size: 1 }, { draw: "nose", on: "nose", along: 0.1, side: [0, -0.6, 1], size: 1.4 }],
  };
}

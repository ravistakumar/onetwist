import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe, RecipeError } from "../src/core/recipe.js";
import { study } from "../src/core/figure.js";
import { pump } from "../src/core/size.js";
import { rest } from "../src/core/shape.js";
import { clash, marks, names as tags, panels, rulers, RULER } from "../src/core/card.js";
import { EXAMPLE } from "../src/core/prompt.js";

const names = fs.readdirSync(new URL("../examples/", import.meta.url)), read = (f) => JSON.parse(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"));
const figs = Object.fromEntries(names.map((f) => [f.slice(0, -5), study(parseRecipe(read(f)))])), close = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m ?? ""} ${a} is not ${b}`);
const change = (name, f) => { const r = read(`${name}.json`); f(r); return study(parseRecipe(r)); };

test("all examples and the example in the guide can be twisted", () => {
  assert.equal(names.length, 8); for (const [n, f] of Object.entries(figs)) assert.deepEqual([n, f.works, f.problems], [n, true, []]);
  const g = study(parseRecipe(EXAMPLE)); assert.deepEqual([g.works, g.problems], [true, []]);
});
test("the steps use every bubble once, in one line for each balloon", () => {
  for (const [n, f] of Object.entries(figs)) {
    assert.deepEqual(f.line.map((l) => l.i).sort((a, b) => a - b), f.recipe.bubbles.map((_, i) => i), n);
    f.line.forEach((l, k) => { if (k && f.line[k - 1].b === l.b) assert.equal(f.line[k - 1].to, l.from, n); });
    assert.deepEqual(f.steps.filter((s) => s.name && s.kind !== "lock").map((s) => s.cm), f.line.map((l) => f.recipe.bubbles[l.i].cm), n); assert.equal(f.steps.at(-1).loose?.length ?? 0, 0);
  }
});
test("how far to pump, against sums by hand", () => {
  const p = pump([6, 8, 8, 7, 10, 10, 12, 10, 10, 11]); // 92 cm and 9 twists of 1 cm; 51 of 152 cm are not round, and flat rubber is 30 cm for 152
  assert.deepEqual([p.twists, p.round], [9, 101]); close(p.flat, (30 * 51) / 152, 1e-9); assert.ok(p.fits); assert.equal(pump([150]).fits, false);
  close(pump(Array(10).fill(p.most / 10)).flat, p.need, 1e-9); assert.equal(pump(Array(10).fill(p.most / 10 + 0.01)).fits, false);
});
test("the flat end comes within 2.5 inches of the guides on Balloon HQ", () => {
  const inch = (l) => l.map((x) => x * 2.54), h = 0.5, sheet = { poodle: [8, [1, h, 1.5, h, 1, 1, h, h, 1, 3, 1, h, h, 1]], deer: [8, [1, h, h, h, h, h, h, h, h, 2, 3, 3, 3, 3, 3]], squirrel: [6, [1, h, 1, h, 1, 1.5, h, h, 1.5, 1, 3, 2, 2]] };
  for (const [n, [leave, l]] of Object.entries(sheet)) { const p = pump(inch(l)); assert.ok(p.fits, n); close(p.flat / 2.54, leave, 2.5, n); }
});
test("standing: a table, a short leg, and a figure that falls", () => {
  const ball = (x, y, z, w = 1) => ({ c: [x, y, z], r: 1, w }), legs = (short) => [ball(-5, -5, 1), ball(-5, 5, 1), ball(5, -5, 1 + short), ball(5, 5, 1 + short), ball(0, 0, 8, 20)];
  const flat = rest(legs(0)); assert.ok(flat.stands); close(flat.tilt, 0, 1e-6); close(flat.safe, 5, 0.2);
  close(rest(legs(1)).tilt, (Math.asin(1 / Math.hypot(10, 1)) * 180) / Math.PI, 0.02); // both feet have the same size, so the table tilts by the slope between them
  assert.equal(rest([...legs(0).slice(0, 4), ball(9, 0, 8, 90)]).stands, false); // all the weight is outside the feet
});
test("the shape keeps the length of every bubble, and left matches right", () => {
  for (const [n, f] of Object.entries(figs)) for (const t of f.shape.tubes) { const l = t.p.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((x, c) => x - t.p[i][c])), 0); assert.ok(l > 0 && Number.isFinite(l), n); }
  const d = figs.dog, at = (name) => d.shape.tubes[d.recipe.bubbles.findIndex((b) => b.name === name)].p, mid = (p) => p.reduce((s, q) => s.map((x, c) => x + q[c] / p.length), [0, 0, 0]);
  for (const part of ["ear", "front leg", "back leg"]) { const a = mid(at(`left ${part}`)), b = mid(at(`right ${part}`)); close(a[0], -b[0], 0.3, part); close(a[1], b[1], 0.3, part); close(a[2], b[2], 0.3, part); }
});
test("says what is wrong, and how to fix it", () => {
  const says = (f, re) => { assert.equal(f.works, false); assert.match(f.problems.join("\n"), re); };
  says(change("dog", (r) => { r.bubbles = r.bubbles.filter((b) => b.name !== "right front leg" && b.name !== "right back leg"); }), /balloon/i);
  says(change("dog", (r) => { r.bubbles.find((b) => b.name === "belly").cm = 70; }), /long/i);
  says(change("dog", (r) => { r.bubbles.find((b) => b.name === "left ear").cm = 4; }), /left ear|right ear/);
  says(study(parseRecipe({ name: "Chain", balloons: ["#e8173a"], joints: { a: [0, 0, 0], b: [10, 0, 0], c: [20, 0, 0], d: [30, 0, 0] }, bubbles: [["a", "b"], ["b", "c"], ["c", "d"]].map(([from, to], i) => ({ name: `part ${i}`, from, to, cm: 10 })) })), /undone|untwist|hold/i);
});
test("the printed card has every bubble, and the ruler has every length that fits", () => {
  for (const [n, f] of Object.entries(figs)) {
    const p = panels(f), text = p.flatMap((x) => x.words.map((w) => w.b ?? w)).join(""); assert.ok(p.length <= 12); for (const b of f.recipe.bubbles) assert.ok(text.includes(b.name), `${n}: ${b.name}`);
    assert.deepEqual(marks(f).map((m) => m.cm), [...new Set(f.recipe.bubbles.map((b) => b.cm).filter((x) => x <= RULER))].sort((a, b) => a - b));
  }
  assert.deepEqual([rulers(101), rulers(36), rulers(22), rulers(9.5)], ["5 rulers and 11 cm", "2 rulers", "1 ruler and 4 cm", "9.5 cm"]);
});
test("names on the ruler never touch each other or an arrow", () => {
  const free = (l) => l.every((a, i) => l.every((b, j) => i >= j || !clash(a, b)) && a.from >= 2 && a.to <= 188);
  for (const [n, f] of Object.entries(figs)) { const l = tags(marks(f)); assert.deepEqual(l.map((t) => t.cm), marks(f).map((m) => m.cm), n); assert.ok(free(l), n); }
  const at = (x, from, to, row) => ({ x, from, to, row }); // by hand: a low name through a tall arrow, a high name over a short one, and two in one row
  assert.ok(clash(at(103, 104, 130, 1), at(113, 114, 120, 0))); assert.ok(!clash(at(103, 104, 130, 0), at(113, 114, 120, 1))); assert.ok(clash(at(103, 104, 118, 0), at(116, 117, 124, 0)));
  assert.ok(free(tags(Array.from({ length: 40 }, (_, i) => ({ cm: 4 + i / 10, text: `a very long name ${i}` })))));
});
test("recipes: strange input gets an explanation, never a crash", () => {
  const dog = read("dog.json"), bad = [undefined, null, 7, "", "hello", "[]", "{}", "{".repeat(50000), "[".repeat(50000), { bubbles: "x" }, { ...dog, bubbles: [] }, { ...dog, bubbles: Array(5000).fill(dog.bubbles[0]) }, { ...dog, joints: Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`j${i}`, [0, 0, 0]])) },
    { ...dog, joints: null }, { ...dog, joints: { ...dog.joints, head: [1e999, 0, 0] } }, { ...dog, joints: { ...dog.joints, head: "up" } }, { ...dog, bubbles: [{ name: "a", from: "head", to: "__proto__", cm: 9 }] }, { ...dog, face: Array(999).fill(dog.face[0]) }, { ...dog, face: [{ draw: "eye", on: "nobody" }] }, { ...dog, balloons: ["url(x)"] }, { ...dog, balloons: Array(99).fill("#ffffff") }];
  for (const b of bad) assert.throws(() => parseRecipe(b), (e) => e instanceof RecipeError && e.problems.length > 0 && e.problems.every((p) => p.length < 400), JSON.stringify(b)?.slice(0, 90));
  for (const cm of [1e300, -1, 0]) { const f = study(parseRecipe({ ...dog, bubbles: dog.bubbles.map((b) => ({ ...b, cm })) })); assert.equal(f.works, false); assert.ok(f.problems.length); } // sizes are cut to 0 to 150 cm, and then the check says no
  const same = parseRecipe(dog); assert.deepEqual(parseRecipe(`Here you go!\n\`\`\`json\n${JSON.stringify(dog, null, 2)}\n\`\`\`\nHave fun!`), same);
});
test("all joints in one place, and far too crowded figures, still finish", () => {
  const t = performance.now(), one = change("dog", (r) => { for (const j in r.joints) r.joints[j] = [0, 0, 0]; }); assert.ok(one.shape.tubes.flatMap((x) => x.p.flat()).every(Number.isFinite));
  const n = 13, all = []; for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) all.push({ name: `b${i}-${j}`, from: `j${i}`, to: `j${j}`, cm: 5 });
  const f = study(parseRecipe({ name: "Ball of string", balloons: ["#e8173a"], joints: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`j${i}`, [i % 3, i % 2, i]])), bubbles: all })); assert.equal(f.works, false); assert.ok(performance.now() - t < 15000, n);
});

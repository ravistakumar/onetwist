import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { study } from "../src/core/figure.js";
import { pump } from "../src/core/size.js";
import { animal, stretch, used, PARTS, ROOM, USUAL } from "../src/core/stretch.js";
import { unroll } from "../src/core/unroll.js";

const make = (p) => study(parseRecipe(animal(p))), ends = (k) => PARTS[k], keys = Object.keys(PARTS);
test("the room in one balloon is what the pump sum says", () => {
  const cms = animal(USUAL).bubbles.map((b) => b.cm), most = Math.floor(pump(cms).most); assert.equal(cms.length, 10); assert.equal(ROOM, most - 5 - 12);
});
test("every slider reaches both ends, and the balloon is never too long", () => {
  for (const k of keys) for (const v of ends(k)) assert.equal(stretch({ neck: 40, legs: 40, body: 40, tail: 40 }, k, v)[k], v);
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) { const p = stretch(Object.fromEntries(keys.map((k) => [k, rnd() * 40])), keys[i % 4], rnd() * 40); assert.ok(used(p) <= ROOM); for (const k of keys) assert.ok(p[k] >= PARTS[k][0] && p[k] <= PARTS[k][1] && Number.isInteger(p[k] * 2), JSON.stringify(p)); }
  assert.deepEqual(stretch(null, "neck", NaN), USUAL); assert.deepEqual(stretch({ neck: "x", legs: null }, "tail", undefined), USUAL);
});
test("whatever you stretch, it stands, it holds and it fits in one balloon", () => {
  const seen = new Set(), mids = (k) => [0, 0.3, 1].map((t) => PARTS[k][0] + (PARTS[k][1] - PARTS[k][0]) * t);
  const check = (p) => { const key = JSON.stringify(p); if (seen.has(key)) return; seen.add(key); const f = make(p); assert.deepEqual([key, f.problems], [key, []]); assert.equal(f.balloons.length, 1); };
  for (const k of keys) for (const v of [...mids(k), PARTS[k][0] + 3.5]) check(stretch(USUAL, k, v));
  for (const neck of mids("neck")) for (const legs of mids("legs")) for (const body of mids("body")) for (const tail of mids("tail")) check(stretch({ neck, legs, body, tail }, "body", body));
  assert.ok(seen.size > 45);
});
test("the balloon starts straight, keeps its length, stays above the table and ends as the figure", () => {
  const long = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((x, c) => x - l[i][c])), 0), figs = [make(USUAL), ...fs.readdirSync(new URL("../examples/", import.meta.url)).map((f) => study(parseRecipe(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"))))];
  for (const f of figs) {
    const { at, long: far } = unroll(f, [0.8, -0.6, 0]), n = f.recipe.name, first = at(0);
    for (const b of f.balloons) { const ks = f.line.flatMap((s, k) => (s.b === b.c ? [k] : [])), a = first.P[ks[0]][0], z = first.P[ks.at(-1)].at(-1), all = ks.reduce((s, k) => s + long(first.P[k]), 0); assert.ok(Math.abs(Math.hypot(...a.map((x, c) => x - z[c])) - all) < 1e-6, `${n} is not straight`); assert.ok(far >= all); }
    for (const t of [0, 0.2, 0.45, 0.7, 0.9, 1]) { const p = at(t); p.P.forEach((l, k) => { assert.ok(Math.abs(long(l) - long(f.final.P[k])) < 1e-6, `${n} ${t}`); assert.ok(l.every((q) => q.every(Number.isFinite) && q[2] > 0), `${n} ${t}`); if (k && f.line[k].b === f.line[k - 1].b) assert.deepEqual(l[0], p.P[k - 1].at(-1)); }); }
    const last = at(1); last.P.forEach((l, k) => l.forEach((q, j) => q.forEach((x, c) => assert.ok(Math.abs(x - f.final.P[k][j][c]) < 1e-6, `${n} ends elsewhere`)))); assert.deepEqual([last.left, last.right], [f.final.left, f.final.right]);
  }
});

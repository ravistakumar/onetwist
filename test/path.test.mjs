import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { doubling, fewest, oddJoints, pieces, safeAt, split, walk } from "../src/core/path.js";

let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const graph = (text) => text.split(" ").map((e) => ({ a: e[0], b: e[1], w: 1 }));
const some = (joints, n) => Array.from({ length: n }, () => ({ a: `v${rnd(joints)}`, b: `v${rnd(joints)}`, w: 1 + rnd(9) }));

// The slow way, which knows nothing about odd joints: find every line that uses no bubble twice, then try all ways to cover the figure.
function slowFewest(edges) {
  const lines = new Set(), all = (1 << edges.length) - 1;
  const go = (at, used) => { if (used) lines.add(used); edges.forEach((e, i) => { if (used & (1 << i)) return; if (e.a === at) go(e.b, used | (1 << i)); if (e.b === at) go(e.a, used | (1 << i)); }); };
  for (const v of new Set(edges.flatMap((e) => [e.a, e.b]))) go(v, 0);
  const best = new Array(all + 1).fill(Infinity); best[0] = 0;
  for (let m = 1; m <= all; m++) { const low = m & -m; for (const l of lines) if (l & low && (l & m) === l) best[m] = Math.min(best[m], best[m & ~l] + 1); }
  return best[all];
}
const follows = (edges, steps) => steps.every((s, i) => { const e = edges[s.e]; return ((e.a === s.from && e.b === s.to) || (e.b === s.from && e.a === s.to)) && (!i || steps[i - 1].to === s.from); });

test("the fewest balloons agree with trying every way, on 250 small figures", () => {
  for (let k = 0; k < 250; k++) {
    const g = some(2 + rnd(4), 1 + rnd(6)), slow = slowFewest(g), parts = split(g);
    assert.equal(fewest(g), slow, JSON.stringify(g)); assert.equal(parts.length, slow);
    assert.ok(parts.every((p) => follows(g, p))); assert.deepEqual(parts.flat().map((s) => s.e).sort((a, b) => a - b), g.map((_, i) => i));
    const w = walk(g); assert.equal(!!w, slow === 1); if (w) { assert.equal(w.length, g.length); assert.ok(follows(g, w)); }
  }
});
test("the bubbles to double agree with trying every set, on 150 small figures", () => {
  let checked = 0; while (checked < 150) {
    const g = some(3 + rnd(4), 4 + rnd(6)); if (pieces(g).length > 1) continue; checked++;
    let best = Infinity; for (let m = 0; m < 1 << g.length; m++) { const extra = g.filter((_, i) => m & (1 << i)); if (oddJoints([...g, ...extra]).length <= 2) best = Math.min(best, extra.reduce((s, e) => s + e.w, 0)); }
    const d = doubling(g); assert.equal(d.cm, best); assert.equal(d.extra.reduce((s, i) => s + g[i].w, 0), best); assert.ok(walk([...g, ...d.extra.map((i) => g[i])]));
  }
});
// Figure 6 of Demaine, Demaine and Hart (2008) and the text next to it.
test("the numbers of balloons in the paper on balloon polyhedra", () => {
  const near = (n, far) => { const e = []; for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (Math.abs(Math.hypot(...n[i].map((x, c) => x - n[j][c])) - far) < 1e-6) e.push({ a: i, b: j, w: 1 }); return e; };
  const signs = (l) => l.flatMap((p) => { let out = [[]]; for (const x of p) out = out.flatMap((o) => (x ? [[...o, x], [...o, -x]] : [[...o, 0]])); return out; }), turns = (p) => [p, [p[2], p[0], p[1]], [p[1], p[2], p[0]]], f = (1 + Math.sqrt(5)) / 2;
  const cube = near(signs([[1, 1, 1]]), 2), octa = near(signs(turns([1, 0, 0])), Math.SQRT2), icosa = near(signs(turns([0, 1, f])), 2), dodeca = near(signs([[1, 1, 1], ...turns([0, 1 / f, f])]), 2 / f), cubocta = near(signs(turns([1, 1, 0])), Math.SQRT2);
  assert.deepEqual([cube, octa, icosa, dodeca, cubocta].map((e) => e.length), [12, 12, 30, 30, 24]);
  assert.deepEqual([graph("ab ac ad bc bd cd"), cube, octa, icosa, dodeca, cubocta].map(fewest), [2, 4, 1, 6, 10, 1]);
  assert.equal(fewest(graph("ab bc ca ad bd cd ae be ce")), 1); assert.equal(fewest(graph("ab ac ad ae bc bd be cd ce de")), 1); // two pyramids on a triangle; the 4-simplex
  assert.equal(fewest(graph("ab ab ac ac ad bd cd")), 2); // the bridges of Königsberg
});
test("dog, sword and flower are one line; a stick dog isn't", () => {
  for (const g of ["ab bc cb bd de ed df fg gf fh", "ab bb bb bb bc", "aa aa aa aa aa ab"]) assert.equal(fewest(graph(g)), 1);
  assert.equal(fewest(graph("ab bc bd be ef eg eh")), 3); // legs that do not come back: 6 loose ends
});
test("when a twist holds", () => {
  const seq = (s) => [...s].slice(1).map((to, i) => ({ from: s[i], to }));
  assert.deepEqual(safeAt(seq("abcd")), [Infinity, Infinity]); // a plain chain comes undone
  assert.deepEqual(safeAt(seq("abcbd")), [3, 3, 3]); // three bubbles, and the last two are folded together
  assert.deepEqual(safeAt(seq("abbc")), [2, 2]); // an ear twist
  assert.deepEqual(safeAt(seq("abcad")), [3, 3, 3]); // the corners of a triangle
  assert.deepEqual(safeAt(seq("abcdb")), [4, 4, 4]); // the first twist waits for the last one
});
test("every example keeps to its own bubbles", () => {
  for (const f of fs.readdirSync(new URL("../examples/", import.meta.url))) { const r = JSON.parse(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8")); assert.ok(fewest(r.bubbles.map((b) => ({ a: b.from, b: b.to, w: b.cm }))) <= r.balloons.length, f); }
});

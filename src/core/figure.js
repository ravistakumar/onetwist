// From a clean recipe to a balloon you can twist: the order, the checks, every step in words, and the shape after every step.
import { pump, thick, WIDE, NECK, SHORTEST, EAR, LOOP } from "./size.js";
import { bestWalk, doubling, fewest, oddJoints, pieces, split, walk } from "./path.js";
import { relax, rest, V, taper, NECK_R } from "./shape.js";

const q = (s) => `"${s}"`, and = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`), cm = (n) => `${Math.round(n * 10) / 10} cm`;
export const VIEW = V.unit([-0.82, -0.72, 0.36]);
const HANDS = 7; // more loose bubbles than this at once get a warning
export const TURNS = 3; // Balloon HQ: turn a twist 2 or 3 times, and an ear twist about 3 times

// Which bubbles belong to which balloon, and in which order.
function share(recipe, problems, tips) {
  const edges = recipe.bubbles.map((b) => ({ a: b.from, b: b.to, w: b.cm })), n = recipe.balloons.length, told = recipe.bubbles.some((b) => b.balloon);
  let sets; if (told || n === 1) sets = recipe.balloons.map((_, c) => edges.flatMap((_, i) => ((recipe.bubbles[i].balloon ?? 1) === c + 1 ? [i] : [])));
  else { sets = split(edges).map((s) => s.map((x) => x.e)); if (sets.length > n) { problems.push(`This figure takes at least ${sets.length} balloons, because ${sets.length * 2} joints have an odd number of bubble ends. "balloons" lists only ${n} colors.`); return []; } if (sets.length < n) tips.push(`${sets.length === 1 ? "One balloon is" : `${sets.length} balloons are`} enough. The other colors are not used.`); }
  const out = [], empty = sets.findIndex((s) => !s.length); if (empty >= 0) problems.push(`Balloon ${empty + 1} has no bubbles. Give some bubbles "balloon": ${empty + 1}, or take its color out of "balloons".`);
  sets.forEach((set, c) => {
    if (!set.length) return; const mine = set.map((i) => edges[i]), which = sets.length > 1 ? `Balloon ${c + 1}` : "One balloon", odd = oddJoints(mine), name = (e) => recipe.bubbles[set[e]].name;
    if (pieces(mine).length > 1) { const lost = pieces(mine)[1].map(name); problems.push(`${sets.length > 1 ? which : "The balloon"} is one line, but ${and(lost.slice(0, 3).map(q))} ${lost.length > 1 ? "are" : "is"} not joined to the rest of it. Let a bubble start at a joint that is already used.`); return; }
    if (odd.length > 2) {
      const d = doubling(mine), both = d && d.extra.length ? ` The shortest way to fix it is to make ${and(d.extra.map((e) => q(name(e))))} double: add a second bubble between the same two joints (${cm(d.cm)} more in total).` : "";
      problems.push(`${which} can't make this in one line. The joints ${and(odd.slice(0, 8).map(q))} have an odd number of bubble ends, and only two joints may: where the balloon starts and where it ends.${both} It would also work with ${fewest(mine)} balloons.`); return;
    }
    let start = null; if (recipe.start && mine.some((e) => e.a === recipe.start || e.b === recipe.start)) { if (!odd.length || odd.includes(recipe.start)) start = recipe.start; else tips.push(`The balloon can't start at ${q(recipe.start)}. It has to start at ${and(odd.map(q))}, so that is what you get.`); }
    const seq = bestWalk(mine, { start }) ?? walk(mine); out.push({ c, color: recipe.balloons[c], seq: seq.map((s) => ({ ...s, i: set[s.e] })) });
  });
  return out;
}

// For every twist: the number of bubbles that exist when it can no longer come undone. Counts all balloons together.
export function locks(line) { // line: [{ b: balloon, from, to }], in the order of making
  const twists = [], visits = []; line.forEach((s, k) => { const first = !k || line[k - 1].b !== s.b, last = k === line.length - 1 || line[k + 1].b !== s.b; if (first) visits.push({ v: s.from, t: k + 1 }); visits.push({ v: s.to, t: k + 1 }); if (!last) twists.push({ k, v: s.to }); });
  return twists.map(({ k, v }) => {
    for (let t = k + 1; t <= line.length; t++) {
      if (visits.filter((x) => x.v === v && x.t <= t).length > 1) return { k, v, t, by: "joint" };
      if (t < k + 2) continue; const goal = line[k + 1].to, seen = new Set([line[k].from]), todo = [line[k].from];
      while (todo.length) { const u = todo.pop(); if (u === goal) return { k, v, t, by: "corner" }; for (let j = 0; j < t; j++) { const s = line[j], w = s.from === u ? s.to : s.to === u ? s.from : null; if (w !== null && w !== v && !seen.has(w)) { seen.add(w); todo.push(w); } } }
    }
    return { k, v, t: Infinity, by: null };
  });
}

export function study(recipe) {
  const problems = [], tips = [], names = recipe.bubbles.map((b) => b.name);
  // Lengths that a real balloon can do.
  for (const b of recipe.bubbles) {
    const loop = b.from === b.to;
    if (b.cm < SHORTEST) problems.push(`${q(b.name)} is ${cm(b.cm)} long. Bubbles shorter than ${cm(SHORTEST)} slip away.`);
    else if (loop && b.cm < EAR[0]) problems.push(`${q(b.name)} is an ear twist of ${cm(b.cm)}. Make it at least ${cm(EAR[0])}, so that it can fold.`);
    else if (loop && b.cm > EAR[1] && b.cm < LOOP) problems.push(`${q(b.name)} is a loop of ${cm(b.cm)}. That is too long for an ear twist (up to ${cm(EAR[1])}) and too short for a ring (from ${cm(LOOP)}).`);
  }
  // Left and right.
  for (const b of recipe.bubbles) { const twin = recipe.bubbles.find((o) => o !== b && /\bleft\b/i.test(b.name) && o.name.toLowerCase() === b.name.toLowerCase().replace(/\bleft\b/, "right")); if (twin && Math.abs(twin.cm - b.cm) > 0.25) problems.push(`${q(b.name)} is ${cm(b.cm)} and ${q(twin.name)} is ${cm(twin.cm)}. Make them the same length.`); }
  const edges = recipe.bubbles.map((b) => ({ a: b.from, b: b.to, w: b.cm })), parts = pieces(edges);
  const balloons = share(recipe, problems, tips), whole = balloons.length > 0 && balloons.reduce((n, b) => n + b.seq.length, 0) === recipe.bubbles.length;
  if (parts.length > 1 && whole) problems.push(`The figure is in ${parts.length} separate parts. ${and(parts[1].slice(0, 3).map((i) => q(names[i])))} should share a joint with the rest.`);
  // Length: does it fit in one balloon, with enough left flat?
  for (const b of balloons) {
    b.pump = pump(b.seq.map((s) => recipe.bubbles[s.i].cm)); const which = balloons.length > 1 ? `Balloon ${b.c + 1}` : "The balloon", sum = b.seq.reduce((s, x) => s + recipe.bubbles[x.i].cm, 0);
    if (!b.pump.fits) problems.push(b.pump.most < 10 ? `${which} has ${b.pump.twists} twists. That is too many for one balloon. Leave out some bubbles.` : `${which} is too long. Its bubbles add up to ${cm(sum)}, and with ${b.pump.twists} twists there is room for ${cm(Math.floor(b.pump.most))}, because ${cm(b.pump.need)} has to stay flat for the air that the twists push along. Make the bubbles about ${Math.ceil((1 - Math.floor(b.pump.most) / sum) * 100)}% shorter, or use fewer.`);
  }
  const shape = relax(recipe), far = shape.off.filter((o) => o.cm > 7).sort((a, b) => b.cm - a.cm);
  if (far.length) problems.push(`The bubble lengths and the joint positions don't fit together. Joint ${q(far[0].joint)} ended up ${cm(far[0].cm)} away from where you put it. The distance between two joints should be about the length of the bubble between them.`);
  // Does every twist hold?
  const line = balloons.flatMap((b) => b.seq.map((s) => ({ ...s, b: b.c, flip: recipe.bubbles[s.i].from !== s.from })));
  const twists = whole ? locks(line) : [];
  for (const t of twists.filter((x) => x.t === Infinity).slice(0, 4)) problems.push(`The twist between ${q(names[line[t.k].i])} and ${q(names[line[t.k + 1].i])} would come undone, because nothing locks it. Make them one bubble, or put an ear twist at ${q(t.v)}: a bubble of 3 cm from ${q(t.v)} to ${q(t.v)}.`);
  const path = (k) => { const s = line[k], p = shape.tubes[s.i].p; return s.flip ? p.slice().reverse() : p; };
  for (const t of twists.filter((x) => x.by === "corner")) { const a = path(t.k), b = path(t.k + 1), d = V.dot(V.unit(V.sub(a.at(-1), a[0])), V.unit(V.sub(b.at(-1), b[0]))); if (d > Math.cos((15 * Math.PI) / 180)) problems.push(`The twist between ${q(names[line[t.k].i])} and ${q(names[line[t.k + 1].i])} has almost no bend, so it would come undone. Make them one bubble, or bend the figure at ${q(t.v)}.`); }
  const steps = whole && !twists.some((t) => t.t === Infinity) ? explain(recipe, balloons, line, twists) : [], hold = Math.max(0, ...steps.map((s) => s.loose));
  if (hold > HANDS) tips.push(`At one point you hold ${hold} loose bubbles at once. A second pair of hands helps.`);
  // Does it stand?
  const balls = shape.tubes.flatMap((t) => t.p.slice(0, -1).map((p, s) => { const c = V.mul(V.add(p, t.p[s + 1]), 0.5), d = Math.min(s + 0.5, t.seg - s - 0.5) * t.step; return { c, r: Math.max(NECK_R, taper(d, t.r, t.cap)), w: recipe.bubbles[shape.tubes.indexOf(t)].cm / t.seg }; }));
  for (const b of balloons) { const s = b.seq.at(-1), p = shape.tubes[s.i].p, end = recipe.bubbles[s.i].from === s.from ? p.at(-1) : p[0]; if (b.pump) balls.push({ c: end, r: NECK_R, w: b.pump.spare * 5, }); }
  const stand = rest(balls); let up = null;
  if (recipe.stands) {
    if (!stand.stands) problems.push(stand.tilt >= 12 && stand.tilt < 80 ? `It leans over by ${Math.round(stand.tilt)} degrees when you put it down. Give the legs the same length, or move the feet apart.` : `It falls over when you put it down. Put feet further apart, below its middle, or leave out "stands" if it is for holding.`);
    else up = V.cross(stand.n, [0, 0, 1]);
  }
  if (up && V.len(up) > 1e-6) { const k = Math.asin(Math.min(1, V.len(up))), ax = V.unit(up); for (const t of shape.tubes) t.p = t.p.map((p) => V.turn(p, ax, k)); for (const b of balls) b.c = V.turn(b.c, ax, k); }
  const low = Math.min(...balls.map((b) => b.c[2] - b.r)), lift = (recipe.stands ? 0 : 6) - low, mid = [0, 1].map((i) => (Math.min(...balls.map((b) => b.c[i] - b.r)) + Math.max(...balls.map((b) => b.c[i] + b.r))) / 2);
  for (const t of shape.tubes) t.p = t.p.map((p) => [p[0] - mid[0], p[1] - mid[1], p[2] + lift]);
  const size = [0, 1, 2].map((i) => Math.max(...balls.map((b) => b.c[i] + b.r)) - Math.min(...balls.map((b) => b.c[i] - b.r)));
  if (Math.max(...size) > 160) problems.push("The figure is far too big. Keep it under 150 cm.");
  const fig = { recipe, shape, line, balloons, steps, twists, tips, problems, works: !problems.length, hold, stand, size: size.map((x) => Math.round(x)) };
  fig.girths = line.map((s) => { const b = recipe.bubbles[s.i]; return { r: thick(b.cm, b.from === b.to), full: (WIDE / 2) * 0.96 }; }); fig.view = recipe.view ? V.unit(recipe.view) : VIEW;
  fig.aim = pick(fig, path); fig.poses = steps.map((s) => pose(fig, s)); fig.final = pose(fig, { kind: "face", at: line.length, folded: line.length, b: balloons.length - 1 });
  return fig;
}
export const report = (f) => ({ name: f.recipe.name, works: f.works, balloons: f.balloons.filter((b) => b.pump).map((b) => ({ color: b.color, pump_cm: Math.round(b.pump.round), flat_cm: Math.round(b.pump.flat), bubbles: b.seq.length, order: b.seq.map((s) => f.recipe.bubbles[s.i].name) })), size_cm: f.size, most_loose: f.hold, problems: f.problems, tips: f.tips });

// Every step in words. at: how many bubbles exist. folded: how many of them are in their final place.
function explain(recipe, balloons, line, twists) {
  const steps = [], B = (k) => recipe.bubbles[line[k].i], many = balloons.length > 1; let k = 0, group = 0;
  const visits = new Set(), looseAt = (s) => twists.filter((x) => x.k < s.at && (s.kind === "twist" ? x.t >= s.at : x.t > s.at)); // a twist step comes before its lock
  const add = (s) => { const l = looseAt(s), first = l.length ? l[0].k : null; s.loose = l.length ? s.at - first : 0; s.hold = !l.length ? "" : s.loose <= 2 ? `Keep holding ${and(Array.from({ length: s.loose }, (_, i) => q(B(first + i).name)))}.` : `Keep holding ${q(B(first).name)} and ${q(B(s.at - 1).name)}. The ones in between can't move.`; s.group = group; steps.push(s); if (!l.length) group++; };
  balloons.forEach((b, n) => {
    const m = b.seq.length, p = b.pump, tag = many ? `Balloon ${n + 1}: ` : "", joined = visits.has(b.seq[0].from);
    if (steps.length && steps.at(-1).group === group) group++;
    add({ kind: "pump", b: n, at: k, folded: k, title: `${tag}pump it up`, cm: p.round, text: `Pump until the round part is ${Math.round(p.round)} cm long. About ${Math.round(p.flat)} cm stays flat. Let out one small puff and tie a knot.${joined ? ` Tie the knot around ${q(b.seq[0].from)}.` : n ? " The knot stays loose for now." : ""}` });
    for (let t = 1; t <= m; t++, k++) {
      const s = line[k], me = B(k), loop = s.from === s.to, last = t === m, at = k + 1, back = loop || visits.has(s.to) || b.seq.slice(0, t).some((x) => x.from === s.to), from = t === 1 ? "the knot" : "the last twist";
      const other = visits.has(s.to) && !b.seq.slice(0, t).some((x) => x.from === s.to), i0 = back && !other ? b.seq.slice(0, t).findLastIndex((x) => x.from === s.to) : t - 1, loopFrom = k - t + 1 + i0;
      const meet = i0 === 0 && t > 1 ? "the knot" : `the twist before ${q(B(loopFrom).name)}`, base = { b: n, at, name: me.name, cm: me.cm };
      if (loop && !last) add({ ...base, kind: "ear", folded: at, spin: [k, k], title: me.cm < LOOP ? `Ear twist: ${me.name}` : `Loop: ${me.name}`, text: `Twist off ${cm(me.cm)} from ${from}. Fold that bubble so its two ends meet, and turn it ${TURNS} times.` });
      else if (last && !back) add({ ...base, kind: "tail", folded: at, title: `The rest: ${me.name}`, text: `What is left is ${q(me.name)}, about ${cm(me.cm)}. Squeeze gently to push air into its end.` });
      else if (last) add({ ...base, kind: "tie", folded: at, spin: other ? null : [loopFrom, k], title: `Close it: ${me.name}`, text: `What is left is ${q(me.name)}, about ${cm(me.cm)}. ${loop && me.cm >= LOOP ? "Bend it into a loop. " : ""}Wrap the flat end ${other ? `around ${q(s.to)}` : `around ${meet}`} and tie it.` });
      else {
        const folded = Math.max(k - t + 1, ...steps.map((x) => x.folded));
        add({ ...base, kind: "twist", folded, title: `Twist: ${me.name}`, text: `Measure ${cm(me.cm)} from ${from}. Pinch, and turn the bubble ${TURNS} times.` });
        if (back) add({ ...base, kind: "lock", folded: at, spin: other ? null : [loopFrom, k], title: "Lock it", text: other ? `Press the new twist against ${q(s.to)}, where the balloons meet, and turn them around each other ${TURNS} times.` : `Fold ${k - loopFrom === 1 ? `${q(B(loopFrom).name)} and ${q(me.name)}` : `everything from ${q(B(loopFrom).name)} to ${q(me.name)}`}, so that their two outer ends meet. Hold the ends together, and turn ${k - loopFrom === 1 ? "both" : "all"} bubbles ${TURNS} times.` });
      }
    }
    for (const s of b.seq) { visits.add(s.from); visits.add(s.to); }
  });
  steps.push({ kind: "face", b: balloons.length - 1, at: line.length, folded: line.length, group, loose: 0, hold: "", title: recipe.face.length ? "Draw the face" : "Done", text: recipe.face.length ? "Use a soft marker and press lightly. Then bend everything into place." : "Bend everything into place." });
  for (const s of steps) if (!s.hold && (s.kind === "lock" || s.kind === "ear")) s.hold = "It holds by itself now.";
  return steps;
}

// The unfinished rest of the balloon sticks out where it is least in the way.
function pick(fig, path) {
  const dirs = [[0, 1, 0.1], [0.8, 0.6, 0.1], [-0.8, 0.6, 0.1], [1, 0, 0.1], [-1, 0, 0.1], [0, 0, 1]].map((d) => V.unit(d)); let best = dirs[0], least = Infinity; if (!fig.line.length) return best;
  dirs.forEach((d, n) => { let c = n * 1.5; fig.line.forEach((s, k) => { const v = path(k)[0]; for (let j = 0; j < k; j++) for (const p of path(j)) { const w = V.sub(p, v), a = V.dot(w, d); if (a > 2 && V.len(V.sub(w, V.mul(d, a))) < 4) c++; } }); if (c < least) { least = c; best = d; } });
  return best;
}

// The balloon after a step: points for every bubble in the order of the line, how tight each twist is, and the flat end.
function pose(fig, step) {
  const { line, shape, recipe, balloons, aim } = fig, P = [], left = [], right = [], shown = [], flats = [];
  let at = null, before = null;
  line.forEach((s, k) => {
    const t = shape.tubes[s.i], F = s.flip ? t.p.slice().reverse() : t.p, first = !k || line[k - 1].b !== s.b, last = k === line.length - 1 || line[k + 1].b !== s.b, n = balloons.findIndex((b) => b.c === s.b);
    shown.push(n < step.b || (n === step.b && step.b >= 0)); if (first) { at = F[0]; before = null; }
    if (k < step.folded || n < step.b) { P.push(F.map((p) => p.slice())); at = F.at(-1); before = V.unit(V.sub(F.at(-1), F.at(-2))); }
    else { const cm = recipe.bubbles[s.i].cm + (last ? 0 : NECK), o = at; P.push(F.map((_, j) => V.add(o, aim, (cm * j) / t.seg))); at = V.add(o, aim, cm); before = aim; }
    left.push(first || k <= step.at ? 1 : 0); right.push(last || k < step.at ? 1 : 0);
    if (last) { const b = balloons[n], made = Math.max(0, Math.min(b.seq.length, step.at - (k + 1 - b.seq.length))), tied = step.folded > k && recipe.bubbles[s.i] && line.some((x, j) => (j !== k && (x.from === s.to || x.to === s.to)) || (j === k && x.from === s.to)); const long = tied ? 1.6 : b.pump.flat + (b.pump.spare - b.pump.flat) * (made / b.seq.length); const pts = [at]; let d = tied ? V.unit(V.sub(at, [0, 0, 10])) : before; for (let j = 0; j < 6; j++) { pts.push(V.add(pts.at(-1), d, long / 6)); d = V.unit(V.add(d, [0, 0, tied ? 0 : -0.16])); } flats.push(pts); }
  });
  return { P, left, right, shown, flats };
}

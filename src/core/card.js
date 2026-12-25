// The printed card: steps that belong together share one picture, and a ruler shows every bubble in real size.
const cm = (n) => `${Math.round(n * 10) / 10} cm`, bold = (x) => ({ b: x });
export const RULER = 18;
export const MOST_PANELS = 12;

// Two people are better when loose bubbles have to be held while another balloon is twisted.
export const crowded = (fig) => fig.steps.some((s) => s.kind === "pump" && s.b > 0 && s.loose > 0) || fig.hold > 3;
export const tooLong = (fig) => [...new Set(fig.line.map(({ i }) => fig.recipe.bubbles[i].cm).filter((x) => x > RULER))].sort((a, b) => a - b).map((x) => `${cm(x)} is ${rulers(x)}`);
// Panels: [{ title, words: [text or { b: text }], pose, fresh: [from, to], hold }]
export function panels(fig) {
  const out = []; const kinds = (g) => g.map((s) => s.kind);
  const groups = []; for (const s of fig.steps) { const last = groups.at(-1); if (last && last[0].group === s.group) last.push(s); else groups.push([s]); }
  for (const g of groups) { // ear twists in a row, a pump step and what follows, and the tail and the face go together
    const last = out.at(-1), k = kinds(g);
    if (last && ((k.every((x) => x === "ear") && kinds(last).at(-1) === "ear") || (kinds(last).every((x) => x === "pump")) || (k.length === 1 && k[0] === "face"))) last.push(...g); else out.push([...g]);
  }
  while (out.length > MOST_PANELS) { let best = 0; for (let i = 0; i + 1 < out.length; i++) if (out[i].length + out[i + 1].length < out[best].length + out[best + 1].length) best = i; out.splice(best, 2, [...out[best], ...out[best + 1]]); }
  let held = false;
  return out.map((g) => {
    const words = [], made = g.filter((s) => s.name), first = g[0].kind === "pump" ? g[0].at : g[0].at - 1; let run = [];
    const flush = () => { if (!run.length) return; words.push("Twist off "); run.forEach((s, i) => words.push(i ? (i === run.length - 1 ? " and " : ", ") : "", bold(`${s.name} (${cm(s.cm)})`))); words.push(". "); run = []; };
    for (const s of g) {
      if (s.kind === "twist") run.push(s); else { flush();
        if (s.kind === "pump") { if (s.b) words.push(bold(`Take balloon ${s.b + 1}. `), / (Tie|The) (the )?knot [^]*/.test(s.text) ? `${s.text.match(/(Tie the knot around|The knot stays)[^]*/)[0]} ` : ""); } else if (s.kind === "lock") { const held = fig.steps[fig.steps.indexOf(s) - 1]; if (s.spin && held?.loose) words.push(bold(`${held.hold.replace(" The ones in between can't move.", "").replace("Keep holding", "Don't let go of")} `)); words.push(`${s.text.replace("their two outer ends meet", g.filter((x) => x.kind === "lock" && x.spin).length === 1 ? "the two dots meet" : "their two outer ends meet").replace("Hold the ends together, and", "Then")} `); }
        else if (s.kind === "ear") { const near = g.filter((x) => x.kind === "ear"); if (s === near[0]) { words.push(near.length > 1 ? "One after the other: " : "Twist off "); near.forEach((x, i) => words.push(i ? ", " : "", bold(`${x.name} (${cm(x.cm)})`))); words.push(near.length > 1 ? ". Fold each bubble so its two ends meet, and turn it 3 times. " : ". Fold it so its two ends meet, and turn it 3 times. "); } }
        else if (s.kind === "face") words.push(s.text); else words.push(`${s.text} `); }
    }
    flush(); const end = g.at(-1), locked = g.some((s) => s.kind === "lock");
    if (held && !end.loose) words.push(bold(" You can let go now.")); held = !!end.loose;
    // A second drawing: just before the first fold, or after the first of many ear twists.
    const fold = g.find((s) => s.kind === "lock" && s.spin), ears = g.filter((s) => s.kind === "ear"), early = fold ? { step: fig.steps.indexOf(fold) - 1, dots: fold.spin } : ears.length > 2 ? { step: fig.steps.indexOf(ears[0]), dots: null } : null;
    const title = g.length === 1 && g[0].kind === "face" ? g[0].title : made.length ? [...new Set(made.map((s) => s.name.replace(/\b(left|right|upper|lower)\b ?/gi, "").replace(/ \d+$/, "").trim() || s.name))].slice(0, 4).join(", ") : g[0].title;
    return { title: title[0].toUpperCase() + title.slice(1), words: words.filter(Boolean), step: end.kind === "face" ? null : fig.steps.indexOf(end), face: end.kind === "face", fresh: [Math.max(0, first), Math.max(first, end.at - 1)], early, hold: end.loose ? end.hold.replace(" The ones in between can't move.", "") : "", locked };
  });
}
// Places where balloons meet get a letter, on the drawings and in the words.
export function letters(fig, list) {
  const at = new Map(); const swap = (w) => (typeof w === "string" ? w.replace(/, where the balloons meet, and turn them around each other (\d) times/g, " and twist the two balloons together $1 times").replace(/(around|against) "([^"]+)"/g, (all, how, name) => { if (!Object.hasOwn(fig.recipe.joints, name)) return all; if (!at.has(name)) at.set(name, String.fromCharCode(65 + at.size)); return `${how} ${at.get(name)}`; }) : w);
  const out = list.map((p) => { const words = p.words.map(swap), text = words.map((w) => w.b ?? w).join(""); return { ...p, words, seen: [...at].filter(([, l]) => new RegExp(`(around|against) ${l}\\b`).test(text)) }; });
  return { list: out, all: [...at] };
}
// Where a joint is in a pose, among the bubbles that exist.
export function where(fig, pose, name, made) { for (let k = 0; k <= made && k < fig.line.length; k++) { if (fig.line[k].from === name) return pose.P[k][0]; if (fig.line[k].to === name) return pose.P[k].at(-1); } return null; }
// Marks for the ruler: every length once, with the names of its bubbles.
export function marks(fig) {
  const at = new Map(); for (const { i } of fig.line) { const b = fig.recipe.bubbles[i]; if (b.cm <= RULER) at.set(b.cm, [...(at.get(b.cm) ?? []), b.name]); }
  return [...at].sort((a, b) => a[0] - b[0]).map(([x, names]) => { const l = [...new Set(names.map((n) => n.replace(/\b(left|right)\b ?/gi, "").replace(/ \d+$/, "").trim() || n))], t = l.join(", "); return { cm: x, text: t.length > 24 ? `${t.slice(0, 23)}…` : t }; });
}
export const rulers = (n) => { const k = Math.floor(n / RULER), rest = Math.round((n - k * RULER) * 10) / 10; return k ? `${k} ruler${k > 1 ? "s" : ""}${rest ? ` and ${rest} cm` : ""}` : `${rest} cm`; };

// Places the names on the ruler, in mm. A name sits in one of 3 rows, to the right or left of its arrow, and an arrow starts at
// the height of its name. So a name may pass above the shorter arrows of its neighbours, but never through a taller one.
export const ROWS = [4.2, 7.3, 10.4];
export function clash(a, b) { return (a.row === b.row && a.from < b.to && b.from < a.to) || (b.row <= a.row && b.x > a.from - 0.5 && b.x < a.to + 0.5) || (a.row <= b.row && a.x > b.from - 0.5 && a.x < b.to + 0.5); }
export function names(list) {
  for (const most of [24, 16, 10, 7]) {
    const tags = list.map((m) => ({ ...m, x: 3 + m.cm * 10, text: m.text.length > most ? `${m.text.slice(0, most - 1).trimEnd()}\u2026` : m.text })), done = []; let tries = 0;
    const place = (i) => {
      if (i === tags.length) return true; if (++tries > 4000) return false; const t = tags[i], w = t.text.length * 1.45 + 0.6;
      for (const flip of [false, true]) for (let row = 0; row < ROWS.length; row++) { const n = { ...t, row, flip, from: flip ? t.x - 0.8 - w : t.x + 0.8, to: flip ? t.x - 0.8 : t.x + 0.8 + w }; if (n.from < 2 || n.to > 188 || done.some((d) => clash(n, d))) continue; done.push(n); if (place(i + 1)) return true; done.pop(); }
      return false;
    };
    if (place(0)) return done;
  }
  return names(list.filter((_, i) => i % 2 === 0)); // far too many: every second one, the steps have all lengths anyway
}

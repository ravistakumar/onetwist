// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["dog", "snail", "rabbit", "flower", "dragonfly", "sausage", "sword", "cube"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: onetwist
description: Design a balloon animal, and work out how to twist it from long 260 balloons, with the order of the twists, the length of every bubble, and a card to print. Use when someone asks for balloon animals, balloon twisting or modelling steps, a balloon dog, sword, flower or hat, or party entertainment with long balloons.
license: MIT
---

# onetwist

You describe the finished figure as joints and bubbles in a JSON recipe. The onetwist program finds the order of the twists, checks that they hold and that the balloon is long enough, and makes a page with every step. Don't work out the steps yourself.

## Steps

1. Write the recipe to a file such as \`balloon.json\`, following the guide below.
2. Run \`node <onetwist folder>/bin/onetwist.mjs make balloon.json --picture\`. The onetwist folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With \`--picture\` it also saves a PNG of the finished balloon. Look at it if you can. Fix anything that looks wrong or unclear.
5. Give the user the HTML page. Tell them how far to pump, to use a pump and not their mouth, and that balloons and broken pieces are a choking hazard for children under 8. Say that nobody has twisted this one yet, and that real balloons differ.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>onetwist: balloon animals, twist by twist</title>
<meta property="og:title" content="A balloon dog that twists itself">
<meta property="og:description" content="Ask any AI for a balloon animal, and get the twists in order. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/onetwist/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("onetwist.html" + location.hash)</script>
<a href="onetwist.html">Open onetwist</a>
</html>
`;
const files = { "onetwist.html": html, "index.html": front, "skills/onetwist/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;

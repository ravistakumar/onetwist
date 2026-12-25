#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { RecipeError } from "../src/core/recipe.js";
import { chatPrompt } from "../src/core/prompt.js";
import { saveBalloon, version } from "../src/node.js";

const HELP = `onetwist ${version}: ask any AI for a balloon animal, and get the twists in order

  onetwist make dog.json            check the balloon, and write a page to twist along with and print
  onetwist prompt "a sleepy giraffe"  print the text to paste into any chatbot
  onetwist mcp                      run as an MCP server, for apps that support it

Options for make
  --out FOLDER   where to write the page (default: this folder)
  --picture      also save a PNG of the finished balloon
  --json         print the result as JSON, for scripts and agents

Use "-" instead of a file name to read the recipe from standard input.
Exit codes: 0 it can be twisted, 1 the recipe needs changes, 2 wrong command.`;

function wrong(message) { console.error(`${message}\nRun "onetwist help" to see what it can do.`); process.exit(2); }

const [command, ...rest] = process.argv.slice(2);
if (!command || ["help", "--help", "-h"].includes(command) || rest.includes("--help")) console.log(HELP);
else if (["--version", "-v", "version"].includes(command)) console.log(version);
else if (command === "prompt") console.log(chatPrompt(rest.join(" ")));
else if (command === "mcp") (await import("../src/mcp.js")).serve();
else if (command === "make") make(rest);
else wrong(`onetwist has no command called "${command}".`);

function make(args) {
  const files = [];
  let json = false, withPicture = false, folder = process.cwd();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") json = true;
    else if (a === "--picture") withPicture = true;
    else if (a === "--out") { if (!args[i + 1]) wrong("--out needs a folder."); folder = path.resolve(args[++i]); }
    else if (a.startsWith("--")) wrong(`make has no option called "${a}".`);
    else files.push(a);
  }
  if (files.length !== 1) wrong("make needs one recipe file, for example: onetwist make dog.json");
  let text, result;
  try { text = fs.readFileSync(files[0] === "-" ? 0 : files[0], "utf8"); } catch (e) { wrong(e.code === "ENOENT" ? `There is no file called ${files[0]}.` : `Can't read ${files[0]}: ${e.message}`); }
  try { result = saveBalloon(text, folder, { withPicture }); } catch (e) {
    if (!(e instanceof RecipeError)) { if (["EACCES", "EPERM", "EEXIST", "ENOTDIR", "ENOSPC", "EROFS"].includes(e.code)) wrong(`Can't write to ${folder}: ${e.message}`); throw e; }
    result = { works: false, problems: e.problems };
  }
  const { fig, ...plain } = result;
  if (json) console.log(JSON.stringify({ ...plain, ...(fig?.steps.length && { steps: fig.steps.map((x) => [x.title, x.text, x.hold].filter(Boolean).join(". ").replace(/([.!?])\. /g, "$1 ")) }) }, null, 2));
  else if (!result.works) console.log(`It can't be twisted like this yet. Change the recipe and run this again:\n${result.problems.map((p) => `  - ${p}`).join("\n")}`);
  else {
    console.log(result.name);
    for (const b of result.balloons) console.log(`  Pump ${result.balloons.length > 1 ? `the ${b.color} balloon` : "it"} until the round part is ${b.pump_cm} cm long and ${b.flat_cm} cm stays flat.\n  Then twist: ${b.order.join(", ")}.`);
    for (const t of result.tips) console.log(`  Tip: ${t}`);
    console.log(`  Open and print: ${result.html}`);
    if (result.picture) console.log(`  Picture: ${result.picture}`);
  }
  process.exitCode = result.works ? 0 : 1;
}

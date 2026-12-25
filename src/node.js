// Shared by the command line and the MCP server: check a balloon and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe } from "./core/recipe.js";
import { report, study } from "./core/figure.js";
import { photo } from "./core/paint.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "balloon";

export function balloonPage(recipe) {
  const page = fs.readFileSync(path.join(root, "onetwist.html"), "utf8");
  const data = `<script type="application/json" id="balloon-recipe">${JSON.stringify(recipe).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}
export function png({ width, height, data }, colors = 3) {
  const rows = Buffer.alloc((width * colors + 1) * height);
  for (let j = 0; j < height; j++) Buffer.from(data.buffer, data.byteOffset + j * width * colors, width * colors).copy(rows, j * (width * colors + 1) + 1);
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = colors === 3 ? 2 : 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}
// What the finished balloon looks like, as a PNG file. This is how an AI can look at its own balloon.
export const snapshot = (fig, size = 560) => png(photo(fig, { width: size, height: size }));

// Writes <name>.html, and <name>.png if a picture is wanted, once every check passes. Existing files are
// never replaced: the next balloon with the same name gets a number.
export function saveBalloon(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), fig = study(recipe), result = report(fig);
  if (!fig.works) return { ...result, fig };
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, balloonPage(recipe), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(fig), { flag: "wx" });
  return { ...result, fig, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) };
}

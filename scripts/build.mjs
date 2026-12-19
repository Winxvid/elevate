import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

const PAGES = [
  "index.html",
  "about.html",
  "services.html",
  "wraps.html",
  "ppf.html",
  "quote.html",
];

const COPY_FILES = [
  "navbar.js",
  "unicorn.js",
  "dark-mode.js",
  "dark-mode.css",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "favicon-32x32.png",
  "favicon-192x192.png",
  "apple-touch-icon.png",
];

const COPY_DIRS = ["assets", "hero", "css"];

function injectPartial(html, id, partial) {
  const pattern = new RegExp(
    `<div id="${id}"([^>]*)>\\s*</div>`,
    "i"
  );
  if (!pattern.test(html)) {
    throw new Error(`Missing empty #${id} placeholder`);
  }
  return html.replace(pattern, `<div id="${id}"$1>\n${partial.trim()}\n</div>`);
}

function copyDir(name) {
  const from = join(root, name);
  if (!existsSync(from)) return;
  cpSync(from, join(dist, name), { recursive: true });
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const navbar = readFileSync(join(root, "navbar.html"), "utf8");
const footer = readFileSync(join(root, "footer.html"), "utf8");

for (const page of PAGES) {
  const sourcePath = join(root, page);
  if (!existsSync(sourcePath)) {
    throw new Error(`Missing page: ${page}`);
  }
  let html = readFileSync(sourcePath, "utf8");
  html = injectPartial(html, "navbar-container", navbar);
  html = injectPartial(html, "footer-container", footer);
  if (html.includes("cdn.tailwindcss.com")) {
    throw new Error(`${page} still references the Tailwind Play CDN`);
  }
  if (/fetch\(\s*['"]navbar\.html['"]\s*\)/.test(html) || /fetch\(\s*['"]footer\.html['"]\s*\)/.test(html)) {
    throw new Error(`${page} still fetches navbar/footer at runtime`);
  }
  writeFileSync(join(dist, page), html);
}

for (const file of COPY_FILES) {
  const from = join(root, file);
  if (!existsSync(from)) {
    throw new Error(`Missing build asset: ${file}`);
  }
  cpSync(from, join(dist, file));
}

for (const dir of COPY_DIRS) {
  copyDir(dir);
}

const cssPath = join(dist, "css", "tailwind.css");
if (!existsSync(cssPath) || statSync(cssPath).size < 1000) {
  throw new Error("Compiled Tailwind CSS is missing or unexpectedly small");
}

console.log(`Built ${PAGES.length} pages into dist/`);

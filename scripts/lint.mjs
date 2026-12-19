import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distMode = process.argv.includes("--dist");
const base = distMode ? join(root, "dist") : root;

const PAGES = [
  "index.html",
  "about.html",
  "services.html",
  "wraps.html",
  "ppf.html",
  "quote.html",
];

const errors = [];

function fail(message) {
  errors.push(message);
}

function read(path) {
  return readFileSync(path, "utf8");
}

function checkJs(file) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    fail(`JS syntax error in ${file}: ${result.stderr || result.stdout}`);
  }
}

if (!distMode) {
  for (const required of [
    "package.json",
    "package-lock.json",
    "tailwind.config.js",
    "src/input.css",
    "navbar.html",
    "footer.html",
    "navbar.js",
    "unicorn.js",
    "robots.txt",
    "sitemap.xml",
    "favicon.ico",
    "vercel.json",
    ".gitignore",
    ".github/workflows/ci.yml",
  ]) {
    if (!existsSync(join(root, required))) fail(`Missing required file: ${required}`);
  }

  if (existsSync(join(root, "PPFPage.html"))) {
    fail("PPFPage.html should be renamed to ppf.html");
  }
  const trackedDs = spawnSync("git", ["ls-files", ".DS_Store"], { cwd: root, encoding: "utf8" });
  if ((trackedDs.stdout || "").trim()) {
    fail(".DS_Store is tracked in git and should be removed");
  }

  const navbar = read(join(root, "navbar.html"));
  const footer = read(join(root, "footer.html"));
  if (!navbar.includes('aria-label="Open menu"') && !navbar.includes("aria-label=\"Open navigation menu\"")) {
    fail("Hamburger button is missing a descriptive aria-label");
  }
  if (!navbar.includes("aria-expanded=")) fail("Hamburger button is missing aria-expanded");
  if (!navbar.includes('aria-label="Instagram"')) fail("Navbar Instagram link needs aria-label");
  if (!footer.includes('aria-label="Instagram"')) fail("Footer Instagram link needs aria-label");
  if (!footer.includes("2026")) fail("Footer copyright should use 2026 as the static fallback");
  if (footer.includes("© 2024") || footer.includes("&copy; 2024")) {
    fail("Footer still contains the 2024 copyright");
  }
  if (navbar.includes("PPFPage")) fail("navbar.html still links to PPFPage");
}

const titles = new Map();

for (const page of PAGES) {
  const path = join(base, page);
  if (!existsSync(path)) {
    fail(`Missing page: ${distMode ? "dist/" : ""}${page}`);
    continue;
  }
  const html = read(path);

  if (html.includes("cdn.tailwindcss.com")) {
    fail(`${page} still loads cdn.tailwindcss.com`);
  }
  if (!html.includes('css/tailwind.css')) {
    fail(`${page} does not link the compiled Tailwind stylesheet`);
  }
  if (!html.includes('name="viewport" content="width=device-width, initial-scale=1.0"')) {
    fail(`${page} viewport must allow pinch-to-zoom`);
  }
  if (html.includes("user-scalable=no") || html.includes("maximum-scale=1")) {
    fail(`${page} still restricts zoom`);
  }
  if (!html.includes('rel="icon"')) fail(`${page} is missing a favicon link`);
  if (!html.includes('name="description"')) fail(`${page} is missing a meta description`);
  if (!html.includes('property="og:title"')) fail(`${page} is missing Open Graph tags`);

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch) {
    fail(`${page} is missing a <title>`);
  } else {
    const title = titleMatch[1].trim();
    if (titles.has(title)) fail(`Duplicate title "${title}" on ${page} and ${titles.get(title)}`);
    titles.set(title, page);
  }

  if (html.includes("PPFPage")) fail(`${page} still references PPFPage`);
  if (/src=["']\s*["']/.test(html)) fail(`${page} still has an empty-src image`);

  if (!html.includes('src="unicorn.js"')) {
    fail(`${page} does not load unicorn.js`);
  }

  if (distMode) {
    if (html.includes('id="navbar-container"></div>') || html.includes('id="navbar-container" class="reveal-on-scroll"></div>')) {
      fail(`dist/${page} still has an empty navbar placeholder`);
    }
    if (!html.includes('id="main-nav"')) fail(`dist/${page} is missing inlined navbar`);
    if (!html.includes("<footer")) fail(`dist/${page} is missing inlined footer`);
    if (/fetch\(\s*['"]navbar\.html['"]\s*\)/.test(html) || /fetch\(\s*['"]footer\.html['"]\s*\)/.test(html)) {
      fail(`dist/${page} still fetches navbar/footer`);
    }
  } else {
    if (!html.includes('id="navbar-container"')) fail(`${page} is missing navbar placeholder`);
    if (!html.includes('id="footer-container"')) fail(`${page} is missing footer placeholder`);
    if (/fetch\(\s*['"]navbar\.html['"]\s*\)/.test(html) || /fetch\(\s*['"]footer\.html['"]\s*\)/.test(html)) {
      fail(`${page} still fetches navbar/footer at runtime`);
    }
  }
}

const quote = existsSync(join(base, "quote.html")) ? read(join(base, "quote.html")) : "";
if (quote) {
  if (!quote.includes('type="tel"')) fail("Quote page phone input must use type=\"tel\"");
  if (!quote.includes('autocomplete="tel"')) fail("Quote page phone input needs autocomplete=\"tel\"");
  if (!quote.includes('aria-pressed=')) fail("Quote service toggles need aria-pressed");
}

if (!distMode) {
  checkJs(join(root, "navbar.js"));
  checkJs(join(root, "unicorn.js"));
  checkJs(join(root, "dark-mode.js"));
  checkJs(join(root, "scripts/build.mjs"));
  checkJs(join(root, "scripts/lint.mjs"));
  checkJs(join(root, "scripts/preview.mjs"));

  const sitemap = read(join(root, "sitemap.xml"));
  for (const loc of [
    "https://elevatedwraps.vercel.app/",
    "https://elevatedwraps.vercel.app/about",
    "https://elevatedwraps.vercel.app/services",
    "https://elevatedwraps.vercel.app/wraps",
    "https://elevatedwraps.vercel.app/ppf",
    "https://elevatedwraps.vercel.app/quote",
  ]) {
    if (!sitemap.includes(loc)) fail(`sitemap.xml missing ${loc}`);
  }

  const robots = read(join(root, "robots.txt"));
  if (!robots.includes("Sitemap: https://elevatedwraps.vercel.app/sitemap.xml")) {
    fail("robots.txt must reference the sitemap");
  }

  const vercel = JSON.parse(read(join(root, "vercel.json")));
  if (vercel.cleanUrls !== true) fail("vercel.json must enable cleanUrls");
}

if (distMode) {
  const css = join(base, "css", "tailwind.css");
  if (!existsSync(css) || statSync(css).size < 1000) {
    fail("dist/css/tailwind.css is missing or too small");
  }
  if (!existsSync(join(base, "favicon.ico"))) fail("dist/favicon.ico is missing");
}

if (errors.length) {
  console.error(`Lint failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(distMode ? "Production output lint passed." : "Source lint passed.");

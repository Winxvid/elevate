import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const port = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".glb": "model/gltf-binary",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

const REDIRECTS = {
  "/PPFPage.html": "/ppf",
  "/PPFPage": "/ppf",
  "/ppf.html": "/ppf",
  "/index.html": "/",
  "/about.html": "/about",
  "/services.html": "/services",
  "/wraps.html": "/wraps",
  "/quote.html": "/quote",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function resolvePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (REDIRECTS[clean]) return { redirect: REDIRECTS[clean] };

  let relative = clean === "/" ? "/index.html" : clean;
  if (!extname(relative)) {
    const htmlCandidate = `${relative}.html`;
    if (existsSync(join(dist, htmlCandidate))) relative = htmlCandidate;
  }

  const resolved = normalize(join(dist, relative));
  if (!resolved.startsWith(dist)) return { status: 403 };
  if (!existsSync(resolved) || !statSync(resolved).isFile()) return { status: 404 };
  return { file: resolved };
}

const server = createServer((req, res) => {
  const result = resolvePath(req.url || "/");
  if (result.redirect) {
    send(res, 301, "", { Location: result.redirect });
    return;
  }
  if (result.status) {
    send(res, result.status, result.status === 404 ? "Not found" : "Forbidden");
    return;
  }
  const type = MIME[extname(result.file)] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  createReadStream(result.file).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Preview: http://127.0.0.1:${port}`);
});

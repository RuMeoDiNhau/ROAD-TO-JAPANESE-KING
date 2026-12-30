#!/usr/bin/env node
/**
 * Minna Master — Windows Desktop App-Mode Launcher
 * Serves the static Next.js export (web/out) on a fixed loopback origin (127.0.0.1:45890)
 * and opens Microsoft Edge / Google Chrome in standalone --app mode with an isolated
 * user-data-dir (web/.app-profile) so IndexedDB SRS progress is never wiped by browser cleanup.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(WEB_DIR, "out");
const PROFILE_DIR = path.join(WEB_DIR, ".app-profile");
const HOST = "127.0.0.1";
const PORT = 45890;
const APP_URL = `http://${HOST}:${PORT}/`;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

function findBrowserExecutable() {
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function resolveStaticFile(urlPath) {
  const safePath = decodeURIComponent(urlPath.split("?")[0]).replace(/^\/+/, "");
  const normalized = path.normalize(safePath);
  if (normalized.startsWith("..")) return null;

  const direct = path.join(OUT_DIR, normalized);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return direct;
  }
  const asDirIndex = path.join(OUT_DIR, normalized, "index.html");
  if (fs.existsSync(asDirIndex) && fs.statSync(asDirIndex).isFile()) {
    return asDirIndex;
  }
  const asHtml = path.join(OUT_DIR, `${normalized}.html`);
  if (fs.existsSync(asHtml) && fs.statSync(asHtml).isFile()) {
    return asHtml;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const filePath = resolveStaticFile(req.url || "/");
      if (!filePath) {
        const notFound = path.join(OUT_DIR, "404.html");
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        if (fs.existsSync(notFound)) {
          fs.createReadStream(notFound).pipe(res);
        } else {
          res.end("404 Not Found");
        }
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        // Server already running from an earlier instance — reuse it
        resolve(null);
      } else {
        reject(err);
      }
    });

    server.listen(PORT, HOST, () => resolve(server));
  });
}

async function main() {
  if (!fs.existsSync(path.join(OUT_DIR, "index.html"))) {
    console.error("Chưa có thư mục web/out/. Hãy chạy: pnpm --dir web build");
    process.exit(1);
  }

  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const server = await startStaticServer();
  const browserPath = findBrowserExecutable();

  if (!browserPath) {
    console.error("Không tìm thấy Microsoft Edge hoặc Google Chrome trên máy.");
    if (server) server.close();
    process.exit(1);
  }

  const child = spawn(
    browserPath,
    [
      `--app=${APP_URL}`,
      `--user-data-dir=${PROFILE_DIR}`,
      "--window-size=1320,860",
      "--no-first-run",
      "--no-default-browser-check",
    ],
    {
      stdio: "ignore",
      detached: false,
    }
  );

  child.on("exit", () => {
    if (server) {
      server.close(() => process.exit(0));
    } else {
      process.exit(0);
    }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

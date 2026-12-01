// MyKiwi website server. No dependencies. Serves the site on http://localhost:3000
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../site/", import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const REPO = process.env.GITHUB_REPO || "femiboy97-commits/gpu-";
const TOKEN = process.env.GITHUB_TOKEN || "";
const VERSION = process.env.APP_VERSION || "1.0.0";

const ROUTES = { "/": "index.html", "/my-browser": "my-browser.html", "/dashboard": "dashboard.html" };
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".zip": "application/zip", ".apk": "application/vnd.android.package-archive" };

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: "application/vnd.github+json", "User-Agent": "mykiwi-site", ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }) } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return res.json();
}

let cache = { at: 0, data: null };
async function status() {
  if (cache.data && Date.now() - cache.at < 60_000) return cache.data;
  const out = { fetchedAt: new Date().toISOString(), version: VERSION };
  try {
    const [repo, runs, rel] = await Promise.all([
      gh(`/repos/${REPO}`),
      gh(`/repos/${REPO}/actions/workflows/build_apk.yml/runs?per_page=10`),
      gh(`/repos/${REPO}/releases/latest`)
    ]);
    if (repo) {
      out.repo = { url: repo.html_url, default_branch: repo.default_branch, private: repo.private, parent: repo.parent?.full_name || (repo.fork ? "kiwibrowser/src" : null), stars: repo.stargazers_count, open_issues: repo.open_issues_count, size_kb: repo.size, pushed_at: repo.pushed_at };
      const commits = await gh(`/repos/${REPO}/commits?per_page=1&sha=${repo.default_branch}`);
      const c = commits?.[0];
      if (c) out.commit = { sha: c.sha, message: c.commit.message, author: c.commit.author?.name, date: c.commit.author?.date };
    }
    out.runs = (runs?.workflow_runs || []).map(r => ({ id: r.id, run_number: r.run_number, display_title: r.display_title, status: r.status, conclusion: r.conclusion, head_branch: r.head_branch, created_at: r.created_at, updated_at: r.updated_at, html_url: r.html_url }));
    if (rel) {
      const apk = rel.assets?.find(a => a.name.endsWith(".apk") && /arm64/.test(a.name)) || rel.assets?.find(a => a.name.endsWith(".apk"));
      out.release = { tag: rel.tag_name, url: rel.html_url, apk: apk ? { name: apk.name, size: apk.size, url: apk.browser_download_url } : null };
    }
  } catch (e) { out.error = String(e.message || e); }
  cache = { at: Date.now(), data: out };
  return out;
}

async function sendFile(res, file, extraHeaders = {}) {
  try {
    const safe = normalize(join(ROOT, file));
    if (!safe.startsWith(ROOT)) throw new Error("bad path");
    const s = await stat(safe); if (!s.isFile()) throw new Error("not file");
    const body = await readFile(safe);
    res.writeHead(200, { "Content-Type": TYPES[extname(safe)] || "application/octet-stream", "Cache-Control": extname(safe) === ".html" ? "no-cache" : "public, max-age=3600", ...extraHeaders });
    res.end(body);
  } catch { notFound(res); }
}
function notFound(res) { res.writeHead(404, { "Content-Type": "text/html" }); res.end('<body style="background:#0b0418;color:#fff;font-family:system-ui;text-align:center;padding:80px"><h1>404</h1><a style="color:#39ff14" href="/my-browser">Go to My Browser</a></body>'); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  let path = url.pathname.replace(/\/+$/, "") || "/";
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (path === "/healthz") { res.writeHead(200); return res.end("ok"); }
  if (path === "/api/status") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify(await status())); }
  if (path === "/download/apk") {
    const s = await status();
    // Prefer a local APK dropped into site/downloads/, then the latest GitHub release, then the releases page.
    try { await stat(join(ROOT, "downloads/mykiwi.apk")); return sendFile(res, "downloads/mykiwi.apk", { "Content-Disposition": 'attachment; filename="MyKiwi-Browser.apk"' }); } catch {}
    res.writeHead(302, { Location: s.release?.apk?.url || `https://github.com/${REPO}/releases` }); return res.end();
  }
  if (path === "/download/extension") return sendFile(res, "downloads/mykiwi-cloud-tools.zip", { "Content-Disposition": 'attachment; filename="mykiwi-cloud-tools.zip"' });
  if (ROUTES[path]) return sendFile(res, ROUTES[path]);
  return sendFile(res, path.slice(1));
});

server.listen(PORT, () => console.log(`MyKiwi site running → http://localhost:${PORT}/my-browser`));

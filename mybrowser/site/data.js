// Edit brand values here. They are used across every page.
export const BRAND = {
  name: "MyKiwi Browser",
  short: "MyKiwi",
  owner: "Femi Boy",
  package: "com.femiboy.mybrowser",
  repo: "femiboy97-commits/gpu-",
  version: "1.0.0"
};

export const FEATURES = [
  ["⚡", "Fast Chromium engine", "Built on the Kiwi Browser Chromium source, tuned for Android phones."],
  ["🛡️", "Built-in Adblock", "Blocks intrusive ads, pop-ups and trackers without installing anything."],
  ["🌙", "Night mode", "Forces a dark theme on any website, with contrast and grayscale controls."],
  ["🧩", "Chrome extensions", "Install extensions straight from the Chrome Web Store, just like on desktop."],
  ["⬇️", "Bottom address bar", "Reach the address bar with your thumb. Move it top or bottom any time."],
  ["🖥️", "Desktop mode", "Request the full desktop version of a site with one tap."],
  ["🏠", "Custom homepage", "Pick your own start page, tiles and search engine."],
  ["📥", "Downloads manager", "Fast downloads with pause, resume and a clear history."],
  ["🔒", "Privacy first", "Blocks crypto-miners and tracking scripts, plus incognito tabs."],
  ["☁️", "Cloud edits", "Change words and numbers on any site and keep them saved in the cloud."]
];

// Built-in browser features kept from the Kiwi fork, and the MyKiwi Cloud Tools extension modules.
export const EXTENSIONS = [
  { id: "chrome-store", name: "Chrome Web Store support", purpose: "Install any Chrome extension from the Web Store.", group: "Kiwi core" },
  { id: "adblock", name: "Adblock", purpose: "Removes ads, pop-ups and trackers on every site.", group: "Kiwi core" },
  { id: "night-mode", name: "Night Mode", purpose: "Dark theme for every website.", group: "Kiwi core" },
  { id: "bottom-bar", name: "Bottom address bar", purpose: "Address bar at the bottom, in thumb reach.", group: "Kiwi core" },
  { id: "desktop-mode", name: "Desktop mode", purpose: "Loads the desktop version of websites.", group: "Kiwi core" },
  { id: "downloads", name: "Downloads", purpose: "Download manager with pause and resume.", group: "Kiwi core" },
  { id: "cloud-editor", name: "Cloud Element Editor", purpose: "Click any text or number on a site, change it, and keep it permanently in the cloud.", group: "Cloud Tools" },
  { id: "word-number-injector", name: "Words & Numbers Injector", purpose: "Add new words or numbers next to any element; saved to the cloud and restored on every visit.", group: "Cloud Tools" },
  { id: "session-tracker", name: "Session Tracker", purpose: "Records which sites you open, when, and for how long.", group: "Cloud Tools" },
  { id: "endpoint-monitor", name: "Endpoint Monitor", purpose: "Lists the API endpoints (fetch/XHR) each website calls.", group: "Cloud Tools" },
  { id: "realtime-sync", name: "Realtime Sync", purpose: "Polls the cloud every few seconds so edits from other devices appear live.", group: "Cloud Tools" }
];

export function layout(active) {
  const nav = document.createElement("nav");
  nav.className = "top";
  nav.innerHTML = `<div class="wrap">
    <a class="brand" href="/"><img src="/logo.svg" alt=""><div>${BRAND.short}<span>.</span></div></a>
    <div class="links">
      <a href="/" ${active === "home" ? 'class="active"' : ""}>Home</a>
      <a href="/my-browser" ${active === "browser" ? 'class="active"' : ""}>My Browser</a>
      <a href="/dashboard" ${active === "dashboard" ? 'class="active"' : ""}>Dashboard</a>
      <a href="https://github.com/${BRAND.repo}" target="_blank" rel="noopener">GitHub</a>
    </div>
    <a class="btn neon" href="/my-browser#download" style="padding:10px 16px">Download</a>
  </div>`;
  document.body.prepend(nav);
  const f = document.createElement("footer");
  f.innerHTML = `<div class="wrap">© ${new Date().getFullYear()} ${BRAND.name} by ${BRAND.owner}. Based on the open-source Kiwi Browser and Chromium (BSD licence).</div>`;
  document.body.append(f);
}

// Live status from the MyKiwi Cloud Tools extension, when it's installed in this browser.
export function listenForExtension(cb) {
  window.addEventListener("message", (e) => { if (e.source === window && e.data?.source === "mykiwi-ext") cb(e.data); });
  const ping = () => window.postMessage({ source: "mykiwi-site", type: "PING" }, location.origin);
  ping(); setInterval(ping, 5000);
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

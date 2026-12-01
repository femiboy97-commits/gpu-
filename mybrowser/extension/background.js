// background.js - service worker: cloud sync, session tracking, endpoint logging, extension status.
import { fetchEdits, upsertEdit, deleteEdit, pingCloud } from "./cloud.js";

const MAX_LOG = 200;

export const BUILT_IN = [
  { id: "cloud-editor", name: "Cloud Element Editor", purpose: "Click any text or number on a site, change it, and keep it permanently in the cloud." },
  { id: "word-number-injector", name: "Words & Numbers Injector", purpose: "Add new words or numbers next to any element; saved to the cloud and restored on every visit." },
  { id: "session-tracker", name: "Session Tracker", purpose: "Records which sites you open, when, and for how long." },
  { id: "endpoint-monitor", name: "Endpoint Monitor", purpose: "Lists the API endpoints (fetch/XHR) each website calls." },
  { id: "realtime-sync", name: "Realtime Sync", purpose: "Polls the cloud every few seconds so edits from other devices appear live." }
];

chrome.runtime.onInstalled.addListener(async () => {
  const cur = await chrome.storage.local.get(["sessions", "endpoints", "localEdits", "enabled"]);
  await chrome.storage.local.set({
    sessions: cur.sessions || [],
    endpoints: cur.endpoints || [],
    localEdits: cur.localEdits || {},
    enabled: cur.enabled || Object.fromEntries(BUILT_IN.map(e => [e.id, true]))
  });
  chrome.alarms.create("realtime", { periodInMinutes: 0.5 });
});

async function isOn(id) { const { enabled = {} } = await chrome.storage.local.get("enabled"); return enabled[id] !== false; }

async function pushLog(key, entry) {
  const data = await chrome.storage.local.get(key);
  const list = data[key] || [];
  list.unshift(entry);
  await chrome.storage.local.set({ [key]: list.slice(0, MAX_LOG) });
}

// Endpoint monitor
chrome.webRequest.onCompleted.addListener(async (d) => {
  if (!["xmlhttprequest", "fetch", "other"].includes(d.type) || d.tabId < 0) return;
  if (!(await isOn("endpoint-monitor"))) return;
  let site = ""; try { site = new URL(d.initiator || d.url).host; } catch {}
  await pushLog("endpoints", { url: d.url, method: d.method, status: d.statusCode, type: d.type, site, at: Date.now() });
}, { urls: ["<all_urls>"] });

// Session tracker
const openSessions = new Map();
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status !== "complete" || !tab.url || !/^https?:/.test(tab.url)) return;
  if (!(await isOn("session-tracker"))) return;
  closeSession(tabId);
  openSessions.set(tabId, { url: tab.url, title: tab.title || tab.url, start: Date.now() });
});
chrome.tabs.onRemoved.addListener(closeSession);
async function closeSession(tabId) {
  const s = openSessions.get(tabId);
  if (!s) return;
  openSessions.delete(tabId);
  await pushLog("sessions", { ...s, end: Date.now(), durationMs: Date.now() - s.start });
}

// Local fallback storage
async function localGet(pageKey) { const { localEdits = {} } = await chrome.storage.local.get("localEdits"); return Object.values(localEdits[pageKey] || {}); }
async function localPut(edit) {
  const { localEdits = {} } = await chrome.storage.local.get("localEdits");
  localEdits[edit.page_key] = localEdits[edit.page_key] || {};
  localEdits[edit.page_key][edit.selector] = { ...edit, updated_at: new Date().toISOString() };
  await chrome.storage.local.set({ localEdits });
}
async function localDel(pageKey, selector) {
  const { localEdits = {} } = await chrome.storage.local.get("localEdits");
  if (localEdits[pageKey]) delete localEdits[pageKey][selector];
  await chrome.storage.local.set({ localEdits });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    try {
      switch (msg.type) {
        case "GET_EDITS": {
          const cloud = await fetchEdits(msg.pageKey).catch(e => ({ error: String(e) }));
          if (Array.isArray(cloud)) return reply({ source: "cloud", edits: cloud });
          return reply({ source: "local", edits: await localGet(msg.pageKey), error: cloud?.error });
        }
        case "SAVE_EDIT": {
          await localPut(msg.edit);
          const r = await upsertEdit(msg.edit).catch(e => ({ error: String(e) }));
          return reply({ ok: !r.error, source: r.local ? "local" : "cloud", error: r.error });
        }
        case "DELETE_EDIT": {
          await localDel(msg.pageKey, msg.selector);
          await deleteEdit(msg.pageKey, msg.selector).catch(() => {});
          return reply({ ok: true });
        }
        case "STATUS": {
          const { enabled = {} } = await chrome.storage.local.get("enabled");
          return reply({ extensions: BUILT_IN.map(e => ({ ...e, on: enabled[e.id] !== false })), cloud: await pingCloud() });
        }
        case "TOGGLE": {
          const { enabled = {} } = await chrome.storage.local.get("enabled");
          enabled[msg.id] = msg.on; await chrome.storage.local.set({ enabled });
          return reply({ ok: true });
        }
        default: reply({ error: "unknown message" });
      }
    } catch (e) { reply({ error: String(e) }); }
  })();
  return true;
});

// Realtime: ask every tab to re-pull its edits
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== "realtime" || !(await isOn("realtime-sync"))) return;
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  for (const t of tabs) chrome.tabs.sendMessage(t.id, { type: "REFRESH" }).catch(() => {});
});

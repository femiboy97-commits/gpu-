const $ = (s) => document.querySelector(s);
const send = (msg) => new Promise(r => chrome.runtime.sendMessage(msg, (res) => r(res || {})));
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function activeTab() { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t; }

async function render() {
  const tab = await activeTab();
  const status = await send({ type: "STATUS" });
  const c = status.cloud || {};
  $("#cloud").textContent = c.ok ? "Cloud connected · edits sync in real time" : c.reason === "not-configured" ? "Cloud not set up · edits saved on this device only" : `Cloud error (${c.status || c.reason})`;
  $("#cloud").className = c.ok ? "ok" : "warn";

  $("#exts").innerHTML = (status.extensions || []).map(e => `
    <li class="ext"><span class="dot ${e.on ? "on" : ""}"></span><div><b>${esc(e.name)}</b><small>${esc(e.purpose)}</small></div>
    <input type="checkbox" data-id="${e.id}" ${e.on ? "checked" : ""} title="Turn on/off"></li>`).join("");
  document.querySelectorAll("#exts input").forEach(i => i.onchange = async () => { await send({ type: "TOGGLE", id: i.dataset.id, on: i.checked }); render(); });

  let host = ""; try { host = new URL(tab.url).host; } catch {}
  const { endpoints = [], sessions = [] } = await chrome.storage.local.get(["endpoints", "sessions"]);
  const mine = endpoints.filter(e => e.site === host);
  $("#epc").textContent = `(${mine.length})`;
  $("#eps").innerHTML = mine.slice(0, 25).map(e => `<li><span class="m">${esc(e.method)} ${e.status}</span> ${esc(e.url)}</li>`).join("") || "<li>No endpoints seen yet. Reload the page.</li>";
  $("#sess").innerHTML = sessions.slice(0, 15).map(s => `<li>${esc(s.title)}<br><small>${Math.round(s.durationMs / 1000)}s · ${new Date(s.start).toLocaleString()}</small></li>`).join("") || "<li>No sessions yet.</li>";

  chrome.tabs.sendMessage(tab.id, { type: "GET_MODE" }, (r) => {
    if (chrome.runtime.lastError || !r) { $("#page").textContent = "This page can't be edited (browser pages are protected)."; return; }
    $("#page").textContent = `${r.count} saved edit(s) on this page`;
    document.querySelectorAll(".modes button").forEach(b => b.classList.toggle("on", b.dataset.mode === r.mode && r.mode !== "off"));
  });
}

document.querySelectorAll(".modes button").forEach(b => b.onclick = async () => {
  const tab = await activeTab();
  chrome.tabs.sendMessage(tab.id, { type: "SET_MODE", mode: b.dataset.mode }, () => { void chrome.runtime.lastError; window.close(); });
});

render();

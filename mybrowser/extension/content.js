// content.js - Cloud Element Editor + Words & Numbers Injector. Runs on every website.
(() => {
  if (window.__mykiwiLoaded) return; window.__mykiwiLoaded = true;
  const PAGE_KEY = location.origin + location.pathname;
  let mode = "off";            // "off" | "edit" | "insert"
  let hovered = null;
  let lastSignature = "";
  let applying = false;

  const send = (msg) => new Promise(r => chrome.runtime.sendMessage(msg, (res) => r(res || {})));

  // ---------- selectors ----------
  function selectorFor(el) {
    if (el.id && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) return `#${CSS.escape(el.id)}`;
    const parts = [];
    while (el && el.nodeType === 1 && el !== document.body) {
      let part = el.tagName.toLowerCase();
      const parent = el.parentElement;
      if (parent) {
        const same = [...parent.children].filter(c => c.tagName === el.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(el) + 1})`;
      }
      parts.unshift(part);
      el = parent;
    }
    return "body > " + parts.join(" > ");
  }

  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // ---------- apply saved edits ----------
  function applyEdit(e) {
    let el; try { el = document.querySelector(e.selector); } catch { return; }
    if (!el) return;
    if (e.kind === "replace") {
      if (!el.hasAttribute("data-mykiwi-original")) el.setAttribute("data-mykiwi-original", el.textContent);
      if (el.textContent !== e.content) el.textContent = e.content;
      el.setAttribute("data-mykiwi-modified", "true");
    } else if (e.kind === "insert") {
      const id = "mk-" + hash(e.selector);
      let span = document.getElementById(id);
      if (!span) { span = document.createElement("mykiwi-ins"); span.id = id; span.className = "mykiwi-inserted"; el.insertAdjacentElement("afterend", span); }
      if (span.textContent !== e.content) span.textContent = e.content;
    }
  }

  async function refresh() {
    const res = await send({ type: "GET_EDITS", pageKey: PAGE_KEY });
    const edits = res.edits || [];
    const sig = JSON.stringify(edits.map(e => [e.selector, e.kind, e.content, e.updated_at]));
    if (sig === lastSignature && !document.querySelector("[data-mykiwi-pending]")) { reapply(edits); return; }
    lastSignature = sig;
    reapply(edits);
  }
  let cached = [];
  function reapply(edits) { cached = edits; applying = true; edits.forEach(applyEdit); applying = false; }

  // Re-apply when single-page apps re-render
  new MutationObserver(() => { if (!applying && cached.length) { clearTimeout(window.__mkT); window.__mkT = setTimeout(() => reapply(cached), 300); } })
    .observe(document.documentElement, { childList: true, subtree: true });

  // Realtime: poll every 5s while visible, plus background alarm
  setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 5000);
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.type === "REFRESH") refresh();
    if (m.type === "SET_MODE") { setMode(m.mode); reply({ mode }); }
    if (m.type === "GET_MODE") reply({ mode, pageKey: PAGE_KEY, count: cached.length });
  });

  // ---------- toolbar ----------
  const bar = document.createElement("div");
  bar.id = "mykiwi-bar";
  bar.innerHTML = `<b>MyKiwi</b><span id="mykiwi-mode"></span><button data-m="edit">Edit text</button><button data-m="insert">Add words/numbers</button><button data-m="off">Done</button>`;
  bar.addEventListener("click", (e) => { const m = e.target.dataset?.m; if (m) { e.stopPropagation(); setMode(m); } });

  function setMode(m) {
    mode = m;
    document.documentElement.classList.toggle("mykiwi-active", m !== "off");
    if (m === "off") { bar.remove(); hovered?.classList.remove("mykiwi-hover"); }
    else { if (!bar.isConnected) document.documentElement.appendChild(bar); bar.querySelector("#mykiwi-mode").textContent = m === "edit" ? "Click text to change it" : "Click where to add text"; }
  }

  document.addEventListener("mouseover", (e) => {
    if (mode === "off" || bar.contains(e.target)) return;
    hovered?.classList.remove("mykiwi-hover"); hovered = e.target; hovered.classList.add("mykiwi-hover");
  }, true);

  document.addEventListener("click", async (e) => {
    if (mode === "off" || bar.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    const el = e.target.closest(".mykiwi-inserted") ? e.target.previousElementSibling : e.target;
    const selector = selectorFor(el);
    if (mode === "edit") {
      const current = el.textContent.trim();
      const next = prompt("Change this text or number (saved permanently).\nLeave empty to restore the original.", current);
      if (next === null) return;
      if (next === "") {
        const orig = el.getAttribute("data-mykiwi-original");
        if (orig !== null) el.textContent = orig;
        el.removeAttribute("data-mykiwi-modified");
        await send({ type: "DELETE_EDIT", pageKey: PAGE_KEY, selector });
      } else {
        await save({ page_key: PAGE_KEY, selector, kind: "replace", content: next, site: location.host });
      }
    } else if (mode === "insert") {
      const text = prompt("Words or numbers to add after this element (saved permanently):", "");
      if (!text) return;
      await save({ page_key: PAGE_KEY, selector, kind: "insert", content: text, site: location.host });
    }
  }, true);

  async function save(edit) {
    applyEdit(edit);
    cached = cached.filter(c => c.selector !== edit.selector).concat(edit);
    const r = await send({ type: "SAVE_EDIT", edit });
    toast(r.ok ? (r.source === "cloud" ? "Saved to cloud" : "Saved on this device (cloud not set up)") : "Save failed: " + (r.error || "unknown"));
  }

  function toast(text) {
    const t = document.createElement("div"); t.className = "mykiwi-toast"; t.textContent = text;
    document.documentElement.appendChild(t); setTimeout(() => t.remove(), 2500);
  }

  // Announce live extension status to the page (the MyKiwi website reads this to show real-time indicators)
  async function announce() {
    const st = await send({ type: "STATUS" });
    document.documentElement.setAttribute("data-mykiwi-extension", chrome.runtime.getManifest().version);
    window.postMessage({ source: "mykiwi-ext", version: chrome.runtime.getManifest().version, extensions: st.extensions || [], cloud: st.cloud || {} }, location.origin);
  }
  window.addEventListener("message", (e) => { if (e.source === window && e.data?.source === "mykiwi-site" && e.data.type === "PING") announce(); });
  announce();
  setInterval(() => { if (document.visibilityState === "visible") announce(); }, 10000);

  refresh();
})();

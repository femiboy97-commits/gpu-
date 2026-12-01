// cloud.js - talks to a Supabase-compatible REST backend (Lovable Cloud or Supabase).
// Configure the URL + anon key on the Options page. Without config, edits stay local.
const TABLE = "page_edits";

export async function getConfig() {
  const { cloudUrl = "", cloudKey = "", deviceId } = await chrome.storage.sync.get(["cloudUrl", "cloudKey", "deviceId"]);
  let id = deviceId;
  if (!id) { id = crypto.randomUUID(); await chrome.storage.sync.set({ deviceId: id }); }
  return { url: cloudUrl.replace(/\/$/, ""), key: cloudKey, deviceId: id, enabled: Boolean(cloudUrl && cloudKey) };
}

function headers(cfg, extra = {}) {
  return { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json", ...extra };
}

export async function fetchEdits(pageKey) {
  const cfg = await getConfig();
  if (!cfg.enabled) return null;
  const q = `${cfg.url}/rest/v1/${TABLE}?page_key=eq.${encodeURIComponent(pageKey)}&select=*&order=updated_at.asc`;
  const res = await fetch(q, { headers: headers(cfg) });
  if (!res.ok) throw new Error(`Cloud read failed: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function upsertEdit(edit) {
  const cfg = await getConfig();
  if (!cfg.enabled) return { local: true };
  const body = { ...edit, device_id: cfg.deviceId, updated_at: new Date().toISOString() };
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}?on_conflict=page_key,selector`, {
    method: "POST",
    headers: headers(cfg, { Prefer: "resolution=merge-duplicates,return=representation" }),
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`Cloud save failed: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function deleteEdit(pageKey, selector) {
  const cfg = await getConfig();
  if (!cfg.enabled) return { local: true };
  const q = `${cfg.url}/rest/v1/${TABLE}?page_key=eq.${encodeURIComponent(pageKey)}&selector=eq.${encodeURIComponent(selector)}`;
  const res = await fetch(q, { method: "DELETE", headers: headers(cfg) });
  if (!res.ok) throw new Error(`Cloud delete failed: ${res.status}`);
  return { ok: true };
}

export async function pingCloud() {
  const cfg = await getConfig();
  if (!cfg.enabled) return { ok: false, reason: "not-configured" };
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${TABLE}?select=id&limit=1`, { headers: headers(cfg) });
    return { ok: res.ok, status: res.status };
  } catch (e) { return { ok: false, reason: String(e) }; }
}

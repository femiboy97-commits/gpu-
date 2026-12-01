const url = document.getElementById("url"), key = document.getElementById("key"), out = document.getElementById("out");
chrome.storage.sync.get(["cloudUrl", "cloudKey"], (v) => { url.value = v.cloudUrl || ""; key.value = v.cloudKey || ""; });
document.getElementById("save").onclick = async () => {
  await chrome.storage.sync.set({ cloudUrl: url.value.trim(), cloudKey: key.value.trim() });
  chrome.runtime.sendMessage({ type: "STATUS" }, (r) => {
    const c = r?.cloud || {};
    out.textContent = c.ok ? "Connected. Your edits now sync to the cloud." : `Not connected: ${c.status || c.reason}. Check the URL, key, and that the page_edits table exists.`;
    out.className = c.ok ? "ok" : "warn";
  });
};

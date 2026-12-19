chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action !== "SYNC_TO_SHEET") return;

  const { scriptUrl, job } = msg;
  if (!scriptUrl || !scriptUrl.startsWith("https://script.google.com/")) {
    sendResponse({ ok: false, error: "Setup Sheet URL" });
    return;
  }

  fetch(scriptUrl, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(job)
  })
    .then(async (res) => {
      const rawText = await res.text();
      try {
        const result = JSON.parse(rawText);
        if (result && ["saved", "updated", "duplicate"].includes(result.status)) {
          sendResponse({ ok: true, status: result.status });
        } else {
          sendResponse({ ok: false, error: result?.message || "Sheet Error" });
        }
      } catch (_err) {
        const snippet = rawText.replace(/\s+/g, " ").slice(0, 120);
        sendResponse({ ok: false, error: "Auth/URL Error (Check Access=Anyone): " + snippet });
      }
    })
    .catch((err) => {
      sendResponse({ ok: false, error: "Background Fetch Failed: " + (err?.message || "") });
    });

  return true;
});

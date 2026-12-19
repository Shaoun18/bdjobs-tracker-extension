(function () {
  if (document.getElementById("bdjt-container")) return;

  const container = document.createElement("div");
  container.id = "bdjt-container";
  container.innerHTML = `
    <div id="bdjt-card">
      <p class="bdjt-card-title" id="bdjt-c-title">No job saved yet</p>
      <p class="bdjt-card-meta" id="bdjt-c-meta">Open a BDJobs listing & click Apply</p>
      <div class="bdjt-card-msg" id="bdjt-c-msg">Waiting for job capture...</div>
      <div class="bdjt-card-actions">
        <button class="bdjt-btn bdjt-btn-primary" id="bdjt-c-save">Save Now</button>
        <button class="bdjt-btn" id="bdjt-c-close">Close</button>
      </div>
    </div>
    <button id="bdjt-pill" title="BDJobs Auto Tracker">
      <span id="bdjt-dot"></span>
      <span id="bdjt-pill-text">BDJobs Tracker: Ready</span>
    </button>
  `;
  document.body.appendChild(container);

  const pill = document.getElementById("bdjt-pill");
  const pillText = document.getElementById("bdjt-pill-text");
  const card = document.getElementById("bdjt-card");
  const cTitle = document.getElementById("bdjt-c-title");
  const cMeta = document.getElementById("bdjt-c-meta");
  const cMsg = document.getElementById("bdjt-c-msg");
  const btnSave = document.getElementById("bdjt-c-save");
  const btnClose = document.getElementById("bdjt-c-close");

  pill.addEventListener("click", () => card.classList.toggle("bdjt-open"));
  btnClose.addEventListener("click", () => card.classList.remove("bdjt-open"));

  function cleanText(text) {
    return (text || "").replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
  }

  function pickText(selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText && el.innerText.trim().length > 0) {
        return cleanText(el.innerText);
      }
    }
    return "";
  }

  function extractEmployerMessage() {
    const bodyText = document.body.innerText || "";
    const emails = [...new Set(bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])]
      .filter((e) => !e.toLowerCase().includes("bdjobs.com"));

    const confirmSelectors = [
      ".apply-success", ".confirmation-message", ".alert-success",
      ".modal-body", "[class*='confirm']", "[class*='success']", "[class*='message']"
    ];
    let msg = pickText(confirmSelectors);
    if (!msg) {
      const lines = bodyText.split("\n").map((l) => l.trim()).filter(Boolean);
      const hit = lines.find((l) =>
        /applied successfully|thank you for applying|application received|shortlist|send your cv/i.test(l)
      );
      msg = hit || "";
    }

    const parts = [];
    if (emails.length) parts.push(`Email: ${emails.join(", ")}`);
    if (msg) parts.push(`Message: ${msg.slice(0, 500)}`);
    return parts.join(" | ") || "None detected on page";
  }

  function scrapeJob() {
    const title = pickText(["h1.job-title", "h1", ".job-title", ".jtitle", "[class*='job-title']"]) || document.title;
    const company = pickText([".company-name", ".cname", "[class*='company-name']", "[class*='company']"]) || "Unknown Company";
    const experience = pickText(["[class*='experience']", ".exp"]) || "See description";
    const deadline = pickText([".deadline", "[class*='deadline']"]) || "Not listed";
    const description = pickText([
      ".job-description", "#job-description", ".job_req", ".job-details", ".job-content", "article"
    ]) || cleanText(document.body.innerText).slice(0, 5000);

    const url = window.location.href;
    const jobIdMatch = url.match(/jobid=(\d+)/i) || url.match(/\/jobs\/(\d+)/i);
    const jobId = jobIdMatch ? jobIdMatch[1] : url;

    return {
      jobId,
      dateApplied: new Date().toLocaleString(),
      title: title.slice(0, 200),
      company: company.slice(0, 150),
      experience: experience.slice(0, 150),
      deadline: deadline.slice(0, 100),
      description: description.slice(0, 12000),
      employerMessage: extractEmployerMessage(),
      url,
      status: "Applied"
    };
  }

  function updateBadgeUI(state, text, job) {
    pill.className = "";
    if (state === "saved") pill.classList.add("bdjt-saved");
    if (state === "error") pill.classList.add("bdjt-error");
    pillText.textContent = text;
    if (job) {
      cTitle.textContent = `${job.title} — ${job.company}`;
      cMeta.textContent = `Exp: ${job.experience} | Deadline: ${job.deadline}`;
      cMsg.textContent = job.employerMessage;
    }
  }

  async function syncToSheet(triggerSource = "manual") {
    const job = scrapeJob();
    return new Promise((resolve) => {
      chrome.storage.local.get(["scriptUrl", "autoSave"], async (cfg) => {
        if (triggerSource === "apply" && cfg.autoSave === false) return resolve({ skipped: true });
        if (!cfg.scriptUrl || !cfg.scriptUrl.startsWith("https://script.google.com/")) {
          updateBadgeUI("error", "Setup Sheet URL", job);
          card.classList.add("bdjt-open");
          return resolve({ ok: false });
        }

        pillText.textContent = "Saving...";
        try {
          // text/plain avoids CORS preflight so we can read the real JSON response
          const res = await fetch(cfg.scriptUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(job)
          });

          const result = await res.json();
          if (result.status === "saved" || result.status === "updated" || result.status === "duplicate") {
            chrome.storage.local.set({ lastJob: job });
            const label =
              result.status === "updated"
                ? "✓ Message Updated!"
                : result.status === "duplicate"
                ? "✓ Already Saved"
                : "✓ Saved to Sheet!";
            updateBadgeUI("saved", label, job);
            card.classList.add("bdjt-open");
            resolve({ ok: true, status: result.status });
          } else {
            updateBadgeUI("error", "Sheet Error", job);
            card.classList.add("bdjt-open");
            resolve({ ok: false });
          }
        } catch (err) {
          updateBadgeUI("error", "Sync Failed", job);
          card.classList.add("bdjt-open");
          resolve({ ok: false });
        }
      });
    });
  }

  btnSave.addEventListener("click", () => syncToSheet("manual"));

  // Auto-trigger on Apply click + delayed re-scan for post-apply confirmation message
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest("button, a, input[type='submit']");
      if (!target) return;
      const label = (target.innerText || target.value || "").trim().toLowerCase();
      if (label.includes("apply")) {
        syncToSheet("apply");
        setTimeout(() => {
          syncToSheet("apply");
        }, 2500);
      }
    },
    true
  );

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === "SAVE_NOW") {
      syncToSheet("manual").then((res) => sendResponse(res));
      return true;
    }
  });
})();
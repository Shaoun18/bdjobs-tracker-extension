(function () {
  if (document.getElementById("bdjt-container")) return;

  const container = document.createElement("div");
  container.id = "bdjt-container";
  container.innerHTML = `
    <div id="bdjt-card">
      <p class="bdjt-card-title" id="bdjt-c-title">No job saved yet</p>
      <p class="bdjt-card-meta" id="bdjt-c-meta">Auto-saves when you click Apply</p>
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
    return (text || "")
      .replace(/\s+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function isNoise(text) {
    const t = text.toLowerCase();
    return [
      "our valuable partners",
      "company profile",
      "matching details",
      "see details",
      "view company insight",
      "bdjobs pro",
      "follow"
    ].some((bad) => t === bad || t.startsWith(bad));
  }

  function extractJobId(url) {
    const match =
      url.match(/\/details\/(\d+)/i) ||
      url.match(/jobid=(\d+)/i) ||
      url.match(/\/jobs\/(\d+)/i);
    return match ? match[1] : url;
  }

  function extractTitleAndCompany() {
    const candidates = [...document.querySelectorAll("h1, h2, h3, a, div, span")]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0 || rect.height > 90) return false;
        const txt = cleanText(el.innerText);
        return txt.length >= 4 && txt.length <= 140 && !isNoise(txt);
      });

    // Prefer the main job heading near the top-left/center of the listing
    const h1 = document.querySelector("h1");
    let title = h1 && !isNoise(cleanText(h1.innerText)) ? cleanText(h1.innerText) : "";

    if (!title) {
      const heading = candidates.find((el) => /^H[12]$/.test(el.tagName));
      title = heading ? cleanText(heading.innerText) : "";
    }
    if (!title) {
      title = document.title.replace(/[-|]\s*bdjobs.*$/i, "").trim() || "Untitled Job";
    }

    // Look for company name right below/near the title
    let company = "";
    const companySelectors = [
      ".company-name",
      ".cname",
      "[class*='company-name']",
      "[class*='comp-name']",
      "a[href*='company']"
    ];
    for (const sel of companySelectors) {
      const el = document.querySelector(sel);
      if (el) {
        const txt = cleanText(el.innerText);
        if (txt && txt.length >= 2 && txt.length <= 120 && !isNoise(txt)) {
          company = txt;
          break;
        }
      }
    }

    if (!company && h1) {
      const parent = h1.parentElement;
      const next = parent && parent.nextElementSibling;
      const nearText = next ? cleanText(next.innerText) : "";
      if (nearText && nearText.length <= 100 && !isNoise(nearText)) {
        company = nearText.split("\n")[0];
      }
    }

    return { title, company: company || "Unknown Company" };
  }

  function extractEmployerMessage() {
    const bodyText = document.body.innerText || "";
    const emails = [
      ...new Set(bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
    ].filter((e) => !e.toLowerCase().includes("bdjobs.com"));

    const lines = bodyText.split("\n").map((l) => l.trim()).filter(Boolean);
    const hit = lines.find((l) =>
      /applied successfully|thank you for applying|application received|shortlist|send your cv|interview/i.test(l)
    );

    const parts = [];
    if (emails.length) parts.push(`Email: ${emails.join(", ")}`);
    if (hit) parts.push(`Message: ${hit.slice(0, 500)}`);
    return parts.join(" | ") || "None detected on page";
  }

  // function scrapeJob() {
  //   const { title, company } = extractTitleAndCompany();
  //   const bodyText = cleanText(document.body.innerText || "");

  //   const expMatch = bodyText.match(/Experience\s*:?\s*([^\n]{2,60})/i);
  //   const deadMatch = bodyText.match(/(?:Application\s+)?Deadline\s*:?\s*([^\n]{2,40})/i);

  //   const experience = expMatch ? cleanText(expMatch[1]) : "See description";
  //   const deadline = deadMatch ? cleanText(deadMatch[1]) : "Not listed";

  //   const mainContainer =
  //     document.querySelector(".job-details, .job-description, #job-description, main, article") ||
  //     document.body;
  //   const description = cleanText(mainContainer.innerText).slice(0, 12000);

  //   const url = window.location.href;
  //   const jobId = extractJobId(url);

  //   return {
  //     jobId,
  //     dateApplied: new Date().toLocaleString(),
  //     title: title.slice(0, 200),
  //     company: company.slice(0, 150),
  //     experience: experience.slice(0, 150),
  //     deadline: deadline.slice(0, 100),
  //     description,
  //     employerMessage: extractEmployerMessage(),
  //     url,
  //     status: "Applied"
  //   };
  // }

  function extractSection(text, startLabel, endLabels) {
    const startRegex = new RegExp(startLabel, "i");
    const startMatch = text.search(startRegex);
    if (startMatch === -1) return "";
    let sub = text.slice(startMatch);
    sub = sub.replace(startRegex, "").trim();

    let minEnd = sub.length;
    for (const end of endLabels) {
      const idx = sub.search(new RegExp(end, "i"));
      if (idx > 0 && idx < minEnd) minEnd = idx;
    }
    return cleanText(sub.slice(0, minEnd));
  }

  function scrapeJob() {
    const { title, company } = extractTitleAndCompany();
    const bodyText = cleanText(document.body.innerText || "");

    const getField = (regex, fallback = "") => {
      const m = bodyText.match(regex);
      return m ? cleanText(m[1]) : fallback;
    };

    const vacancy = getField(/Vacancy\s*:?\s*([^\n]{1,20})/i);
    const age = getField(/Age\s*:?\s*([^\n]{2,40})/i);
    const location = getField(/(?:Job\s+)?Location\s*:?\s*([^\n]{2,80})/i);
    const salary = getField(/Salary\s*:?\s*([^\n]{2,60})/i);
    const publishedDate = getField(/Published\s*:?\s*([^\n]{2,40})/i);
    const deadline = getField(/(?:Application\s+)?Deadline\s*:?\s*([^\n]{2,40})/i);
    const education = getField(/Education\s*\n+([^\n]{2,120})/i);
    const workplace = getField(/Workplace\s*\n+([^\n]{2,60})/i);
    const employmentStatus = getField(/Employment\s+Status\s*\n+([^\n]{2,60})/i);

    const context = extractSection(bodyText, "Responsibilities\\s*&\\s*Context", [
      "Key responsibilities", "Skills & Expertise", "Workplace"
    ]).slice(0, 1500);

    const responsibilities = extractSection(bodyText, "Key\\s+responsibilities", [
      "Skills & Expertise", "Other Relevant Skills", "Workplace"
    ]).slice(0, 3000);

    const skills = extractSection(bodyText, "Skills\\s*&\\s*Expertise", [
      "Workplace", "Employment Status", "Job Location", "Read Before Apply"
    ]).replace(/\n+/g, ", ").slice(0, 800);

    const experience = getField(/Experience\s*:?\s*([^\n]{2,80})/i, "See description");

    const url = window.location.href;
    const jobId = extractJobId(url);

    return {
      jobId,
      dateApplied: new Date().toLocaleString(),
      title: title.slice(0, 200),
      company: company.slice(0, 150),
      vacancy,
      age,
      location,
      salary,
      publishedDate,
      deadline,
      education,
      experience,
      workplace,
      employmentStatus,
      context,
      responsibilities,
      skills,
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
      cMeta.textContent = `ID: ${job.jobId} | Exp: ${job.experience}`;
      cMsg.textContent = job.employerMessage;
    }
  }

  let isSaving = false;
  let lastSavedSignature = "";

  async function syncToSheet(triggerSource = "manual") {
    if (isSaving) return { ok: false, busy: true };
    const job = scrapeJob();
    const signature = `${job.jobId}::${job.employerMessage}`;

    if (triggerSource !== "manual" && signature === lastSavedSignature) {
      return { ok: true, deduped: true };
    }

    isSaving = true;
    return new Promise((resolve) => {
      chrome.storage.local.get(["scriptUrl", "autoSave"], async (cfg) => {
        if (triggerSource === "apply" && cfg.autoSave === false) {
          isSaving = false;
          return resolve({ skipped: true });
        }
        if (!cfg.scriptUrl || !cfg.scriptUrl.startsWith("https://script.google.com/")) {
          updateBadgeUI("error", "Setup Sheet URL", job);
          card.classList.add("bdjt-open");
          isSaving = false;
          return resolve({ ok: false });
        }

        pillText.textContent = "Saving...";
        try {
          const res = await fetch(cfg.scriptUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(job)
          });

          const result = await res.json();
          if (["saved", "updated", "duplicate"].includes(result.status)) {
            lastSavedSignature = signature;
            chrome.storage.local.set({ lastJob: job });
            const label =
              result.status === "updated"
                ? "✓ Message Updated!"
                : result.status === "duplicate"
                  ? "✓ Already in Sheet"
                  : "✓ Saved to Sheet!";
            updateBadgeUI("saved", label, job);
            resolve({ ok: true, status: result.status });
          } else {
            updateBadgeUI("error", result.message || "Sheet Error", job);
            resolve({ ok: false });
          }
        } catch (_err) {
          updateBadgeUI("error", "Sync Failed (Check Access=Anyone)", job);
          resolve({ ok: false });
        } finally {
          isSaving = false;
        }
      });
    });
  }

  btnSave.addEventListener("click", () => syncToSheet("manual"));

  // Auto-save on Apply click + delayed re-scan for post-apply email/message
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest("button, a, input[type='submit']");
      if (!target) return;
      const label = (target.innerText || target.value || "").trim().toLowerCase();
      if (label.includes("apply") && !label.includes("already applied")) {
        syncToSheet("apply");
        setTimeout(() => syncToSheet("apply"), 2500);
      }
    },
    true
  );

  // Also auto-save once on job detail pages already marked "Already Applied"
  setTimeout(() => {
    const pageText = (document.body.innerText || "").toLowerCase();
    if (/\/details\/\d+/i.test(window.location.pathname) && pageText.includes("already applied")) {
      syncToSheet("apply");
    }
  }, 1800);

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === "SAVE_NOW") {
      syncToSheet("manual").then((res) => sendResponse(res));
      return true;
    }
  });
})();
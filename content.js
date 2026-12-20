(function () {
  if (document.getElementById("bdjt-container")) return;

  const container = document.createElement("div");
  container.id = "bdjt-container";
  container.innerHTML = `
    <div id="bdjt-card">
      <p class="bdjt-card-title" id="bdjt-c-title">No job saved yet</p>
      <p class="bdjt-card-meta" id="bdjt-c-meta">Auto-saves only after final Apply</p>
      <div class="bdjt-card-msg" id="bdjt-c-msg">Waiting for completed application...</div>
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

  function detectPortal() {
    const h = window.location.hostname.toLowerCase();
    if (h.includes("bdjobs.com")) return "BDJobs";
    if (h.includes("roadtocareer.net")) return "Road to Career";
    if (h.includes("skill.jobs")) return "Skill.jobs";
    if (h.includes("atb-jobs.com")) return "ATB Jobs";
    if (h.includes("careerjet.com.bd")) return "Careerjet BD";
    if (h.includes("joblagbe.online")) return "JobLagbe";
    if (h.includes("thecvguy.net")) return "The CV Guy";
    if (h.includes("nextjobz.com.bd")) return "NextJobz";
    return h;
  }

  function cleanText(text) {
    return (text || "")
      .replace(/\s+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function isJobCount(text) {
    return /^\d+\s*\+?\s*jobs?$/i.test(text.trim());
  }

  function isNoise(text) {
    const t = text.toLowerCase().trim();
    return [
      "our valuable partners",
      "company profile",
      "matching details",
      "see details",
      "view company insight",
      "bdjobs pro",
      "follow",
      "already applied",
      "apply now",
      "apply online"
    ].some((bad) => t === bad || t.startsWith(bad));
  }

  function isNotEligiblePage() {
    const bodyText = (document.body.innerText || "").toLowerCase();
    return (
      bodyText.includes("not eligible for this job") ||
      bodyText.includes("you are not eligible") ||
      bodyText.includes("you can apply for this job only after completing all the mandatory fields")
    );
  }

  function isApplyOnlinePage() {
    return /\/apply-online\//i.test(window.location.pathname) || /\/apply-online\//i.test(window.location.href);
  }

  function getExpectedSalaryInput() {
    // Check explicit salary inputs commonly used by BDJobs apply-online form
    const direct = document.querySelector(
      'input[name*="salary" i], input[id*="salary" i], input[placeholder*="50000" i], input[placeholder*="salary" i]'
    );
    if (direct) return direct;

    // Fallback: look near any label/text containing "Expected Salary"
    const labels = Array.from(document.querySelectorAll("label, p, div, span"));
    for (const el of labels) {
      if (/your expected salary/i.test(el.textContent || "") && el.textContent.length < 80) {
        const input = el.parentElement?.querySelector("input");
        if (input) return input;
      }
    }
    return null;
  }

  function extractJobId(url) {
    const match =
      url.match(/\/details\/(\d+)/i) ||
      url.match(/\/apply-online\/(\d+)/i) ||
      url.match(/jobid=(\d+)/i) ||
      url.match(/\/jobs\/(\d+)/i);
    return match ? match[1] : url;
  }

  function extractTitleAndCompany() {
    const h1 = document.querySelector("h1");
    let rawTitle = "";
    if (h1) {
      const t = cleanText(h1.innerText);
      if (t && !isNoise(t) && !isJobCount(t)) rawTitle = t;
    }
    if (!rawTitle) {
      rawTitle = document.title.replace(/[-|]\s*bdjobs.*$/i, "").trim() || "Untitled Job";
    }

    let title = rawTitle;
    let company = "";

    const parts = rawTitle
      .split(/\s*(?:\||:|\s+-\s+|–|—)\s*/)
      .map((s) => s.replace(/\|+$/g, "").trim())
      .filter((s) => s && !isJobCount(s) && !isNoise(s));

    if (parts.length >= 2) {
      title = parts[0];
      company = parts[1];
    }

    if (!company) {
      const companySelectors = [
        ".company-name",
        ".cname",
        "[class*='company-name']",
        "[class*='comp-name']",
        "[class*='company'] a",
        "a[href*='company']"
      ];

      for (const sel of companySelectors) {
        for (const el of document.querySelectorAll(sel)) {
          const txt = cleanText(el.innerText);
          if (
            txt &&
            txt.length >= 2 &&
            txt.length <= 120 &&
            !isNoise(txt) &&
            !isJobCount(txt) &&
            !/vacancy|followers?|jobs?$/i.test(txt)
          ) {
            company = txt;
            break;
          }
        }
        if (company) break;
      }
    }

    if (!company && h1) {
      const block = cleanText(h1.parentElement?.innerText || "");
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const h1Idx = lines.findIndex((l) => cleanText(l) === cleanText(h1.innerText));
      const nextLine = h1Idx >= 0 ? lines[h1Idx + 1] : "";
      if (nextLine && nextLine.length <= 100 && !isNoise(nextLine) && !isJobCount(nextLine)) {
        company = nextLine;
      }
    }

    return {
      title: title.replace(/\|+$/g, "").trim(),
      company: (company || "Unknown Company").replace(/\|+$/g, "").trim()
    };
  }

  function extractEmployerMessage() {
    const bodyText = document.body.innerText || "";
    const emails = [
      ...new Set(bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
    ].filter((e) => !e.toLowerCase().includes("bdjobs.com"));

    const lines = bodyText.split("\n").map((l) => l.trim()).filter(Boolean);
    const hit = lines.find((l) =>
      /applied successfully|thank you for applying|application received|shortlist|send your cv|interview|video cv/i.test(l)
    );

    const parts = [];
    if (emails.length) parts.push(`Email: ${emails.join(", ")}`);
    if (hit) parts.push(`Message: ${hit.slice(0, 500)}`);
    return parts.join(" | ") || "None detected on page";
  }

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

    const vacancy = getField(/\bVacancy\s*:?\s*(\d{1,4})/i);
    const age = getField(
      /\bAge(?:\s+Requirement)?\s*:?\s*([0-9]{1,2}\s*(?:to|-)\s*[0-9]{1,2}\s*years?)/i
    );
    const location = getField(/(?:Job\s+)?Location\s*:?\s*([^\n]{2,80})/i);
    const salary = getField(/Salary\s*:?\s*([^\n]{2,60})/i);
    const publishedDate = getField(/Published\s*:?\s*([^\n]{2,40})/i);
    const deadline = getField(/(?:Application\s+)?Deadline\s*:?\s*([^\n]{2,40})/i);
    const education = getField(/\bEducation\s*\n+([^\n]{2,120})/i);
    const workplace = getField(/\bWorkplace\s*\n+([^\n]{2,60})/i);
    const employmentStatus = getField(/\bEmployment\s+Status\s*\n+([^\n]{2,60})/i);

    const context = extractSection(bodyText, "Responsibilities\\s*&\\s*Context", [
      "Key responsibilities",
      "Skills & Expertise",
      "Workplace"
    ]).slice(0, 1500);

    const responsibilities = extractSection(bodyText, "Key\\s+responsibilities", [
      "Skills & Expertise",
      "Other Relevant Skills",
      "Workplace"
    ]).slice(0, 3000);

    const skills = extractSection(bodyText, "Skills\\s*&\\s*Expertise", [
      "Workplace",
      "Employment Status",
      "Job Location",
      "Read Before Apply"
    ])
      .replace(/\n+/g, ", ")
      .slice(0, 800);

    const experience = getField(/\bExperience\s*:?\s*([^\n]{2,80})/i, "See description");

    const url = window.location.href;
    const portal = detectPortal();
    const rawId = extractJobId(url);
    const jobId = portal === "BDJobs" ? rawId : `${portal}:${rawId}`;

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
      cMeta.textContent = `ID: ${job.jobId} | Age: ${job.age || "N/A"}`;
      cMsg.textContent = job.employerMessage;
    }
  }

  function cachePendingJob(job) {
    chrome.storage.local.set({ pendingJob: job });
  }

  function clearPendingJob() {
    chrome.storage.local.remove("pendingJob");
  }

  let isSaving = false;
  let lastSavedSignature = "";

  async function syncToSheet(triggerSource = "manual", overrideJob = null) {
    if (isSaving) return { ok: false, busy: true };

    // HARD BLOCK #1: Never auto-save on "Not eligible for this job" pages
    if (triggerSource !== "manual" && isNotEligiblePage()) {
      clearPendingJob();
      updateBadgeUI("error", "Not Eligible (Skipped)");
      return { ok: false, skipped: "not_eligible" };
    }

    const job = overrideJob || scrapeJob();

    // HARD BLOCK #2: Never auto-save placeholder "Apply Online" / "Unknown Company" rows
    if (
      triggerSource !== "manual" &&
      job.title.toLowerCase() === "apply online" &&
      job.company.toLowerCase() === "unknown company"
    ) {
      updateBadgeUI("ready", "Waiting for final Apply...");
      return { ok: false, skipped: "apply_online_placeholder" };
    }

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
          const result = await new Promise((res) => {
            chrome.runtime.sendMessage(
              { action: "SYNC_TO_SHEET", scriptUrl: cfg.scriptUrl, job },
              (response) => {
                if (chrome.runtime.lastError) {
                  res({ ok: false, error: chrome.runtime.lastError.message });
                } else {
                  res(response || { ok: false, error: "No response" });
                }
              }
            );
          });

          if (result.ok) {
            lastSavedSignature = signature;
            clearPendingJob();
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
            updateBadgeUI("error", result.error || "Sheet Error", job);
            card.classList.add("bdjt-open");
            resolve({ ok: false });
          }
        } catch (_err) {
          updateBadgeUI("error", "Sync Failed", job);
          card.classList.add("bdjt-open");
          resolve({ ok: false });
        } finally {
          isSaving = false;
        }
      });
    });
  }

  btnSave.addEventListener("click", () => syncToSheet("manual"));

  // Check immediately if landed on "Not eligible for this job"
  if (isNotEligiblePage()) {
    clearPendingJob();
    updateBadgeUI("error", "Not Eligible (Skipped)");
  }

  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest("button, a, input[type='submit']");
      if (!target) return;

      // Ignore disabled buttons
      if (target.disabled || target.getAttribute("aria-disabled") === "true") return;

      const label = (target.innerText || target.value || "").trim().toLowerCase();
      if (!label.includes("apply") || label.includes("already applied")) return;

      // Case A: User is on the job details page and clicks "Apply Now"
      // ONLY cache the job details as pending — DO NOT save to Sheet yet!
      if (!isApplyOnlinePage() && label.includes("apply now")) {
        const job = scrapeJob();
        if (job.title.toLowerCase() !== "apply online") {
          cachePendingJob(job);
          updateBadgeUI("ready", "Pending Salary & Final Apply", job);
        }
        return;
      }

      // Case B: User is on the apply-online / salary form page
      if (isApplyOnlinePage() || getExpectedSalaryInput()) {
        const salaryInput = getExpectedSalaryInput();
        if (salaryInput && !salaryInput.value.trim()) {
          updateBadgeUI("error", "Enter Expected Salary first");
          return;
        }

        const currentJobId = extractJobId(window.location.href);
        const expectedSalary = salaryInput ? salaryInput.value.trim() : "";

        chrome.storage.local.get(["pendingJob"], (res) => {
          const pending = res.pendingJob;
          let finalJob = scrapeJob();

          // Merge full details from the cached job details page if IDs match
          if (pending && String(pending.jobId) === String(currentJobId)) {
            finalJob = {
              ...pending,
              dateApplied: new Date().toLocaleString(),
              employerMessage: expectedSalary
                ? `Expected Salary: ${expectedSalary} | ${pending.employerMessage}`
                : pending.employerMessage
            };
          } else if (expectedSalary) {
            finalJob.employerMessage = `Expected Salary: ${expectedSalary} | ${finalJob.employerMessage}`;
          }

          // Wait slightly to ensure BDJobs didn't block the submission
          setTimeout(() => {
            if (isNotEligiblePage()) {
              clearPendingJob();
              updateBadgeUI("error", "Not Eligible (Skipped)");
              return;
            }
            syncToSheet("apply", finalJob);
          }, 1200);
        });
      }
    },
    true
  );

  // Fallback: only auto-save on job details page if page explicitly says "already applied" AND is eligible
  setTimeout(() => {
    if (isNotEligiblePage()) {
      clearPendingJob();
      updateBadgeUI("error", "Not Eligible (Skipped)");
      return;
    }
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

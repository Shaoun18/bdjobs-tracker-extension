const scriptUrlInput = document.getElementById("scriptUrl");
const sheetUrlInput = document.getElementById("sheetUrl");
const autoSaveToggle = document.getElementById("autoSave");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const saveNowBtn = document.getElementById("saveNowBtn");
const openSheetLink = document.getElementById("openSheetLink");
const lastTitle = document.getElementById("lastTitle");
const lastSub = document.getElementById("lastSub");

function updateStatus(url) {
    if (url && url.startsWith("https://script.google.com/")) {
        statusDot.classList.add("ok");
        statusText.textContent = "Connected to Sheets";
    } else {
        statusDot.classList.remove("ok");
        statusText.textContent = "Setup Needed";
    }
}

chrome.storage.local.get(["scriptUrl", "sheetUrl", "autoSave", "lastJob"], (data) => {
    if (data.scriptUrl) scriptUrlInput.value = data.scriptUrl;
    if (data.sheetUrl) {
        sheetUrlInput.value = data.sheetUrl;
        openSheetLink.href = data.sheetUrl;
    }
    autoSaveToggle.checked = data.autoSave !== false;
    updateStatus(data.scriptUrl);

    if (data.lastJob) {
        lastTitle.textContent = `${data.lastJob.title} (${data.lastJob.company})`;
        lastSub.textContent = `Saved: ${data.lastJob.dateApplied} • ${data.lastJob.deadline}`;
    }
});

scriptUrlInput.addEventListener("change", () => {
    const val = scriptUrlInput.value.trim();
    chrome.storage.local.set({ scriptUrl: val });
    updateStatus(val);
});

sheetUrlInput.addEventListener("change", () => {
    const val = sheetUrlInput.value.trim();
    chrome.storage.local.set({ sheetUrl: val });
    openSheetLink.href = val || "#";
});

autoSaveToggle.addEventListener("change", () => {
    chrome.storage.local.set({ autoSave: autoSaveToggle.checked });
});

saveNowBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    saveNowBtn.textContent = "Saving...";
    chrome.tabs.sendMessage(tab.id, { action: "SAVE_NOW" }, () => {
        setTimeout(() => {
            saveNowBtn.textContent = "Save Current Job";
        }, 800);
    });
});
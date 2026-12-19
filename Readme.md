# BDJobs & BD Job Boards Auto Tracker (v1.0.0)

A Manifest V3 Chrome extension and Google Apps Script integration that automatically captures job postings and application states into a unified 21-column Google Sheet across BDJobs Bangladesh job portals.

## Supported Portals

- **BDJobs** (`*.bdjobs.com`)

## Project Structure

```text
job-auto-tracker/
├── background.js     # Service worker handling Apps Script POST requests and responses
├── badge.css         # Floating tracker pill and status card styles
├── code.gs           # Google Apps Script Web App backend (deduplication, 21-column schema, status styling)
├── content.js        # DOM scraper, portal detector, apply-click listener, and badge UI
├── icon.png          # Extension icon
├── manifest.json     # MV3 permissions, host rules, and content script matches
├── popup.html        # Extension popup interface
├── popup.js          # Storage bindings for Web App URL, Sheet link, auto-save toggle, and last job
└── Readme.md         # Project documentation
```

## Setup Guide

### 1. Configure Google Sheets & Apps Script

1. Open your target Google Sheet (21-column schema: `A` Job ID through `U` Interview Notes).
2. Navigate to **Extensions → Apps Script** and paste the `code.gs` implementation.
3. Click **Deploy → New deployment**, select **Web app**, set **Execute as** to **Me**, and set **Who has access** to **Anyone**.
4. Copy the generated `/exec` deployment URL.

### 2. Fix Dropdown Chip Colors (Column `T` — Status)

`appendRow()` writes plain values without preserving Google Sheets dropdown chip styling on newly added rows:

1. Select column **T** (`Status`).
2. Open **Data → Data validation** and apply the rule to `T2:T1000`.
3. Set **Display style** to **Chip** and configure colors for:
   - `Applied`
   - `Interview Call`
   - `Written/Tech`
   - `Offer`
   - `Rejected`

### 3. Install the Chrome Extension

1. Extract `job-auto-tracker-multi-site.zip` to a local folder.
2. Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** (or **Reload** if updating an existing installation).
3. Open the extension popup, paste your Apps Script `/exec` URL (and optional Google Sheet URL), and ensure **Auto-Save on Apply** is enabled.

## How It Works

- **Portal Namespacing:** Non-BDJobs records prefix `jobId` with the detected portal name (for example, `Skill.jobs:12345`) to prevent collisions in the shared sheet, while BDJobs numeric IDs remain unchanged.
- **Deduplication & Updates:** `Code.gs` matches existing `Job ID` values in Column `A`. If a new employer message or email is detected in Column `R`, it updates the row (`updated`); otherwise it returns `duplicate`.
- **Manual & Automatic Capture:** Clicking an apply control triggers an immediate sync plus a follow-up check at 2.5 seconds; job pages showing already-applied or submitted states also sync automatically, and **Save Current Job** supports on-demand capture.

## Troubleshooting

- **Auth / URL errors in popup:** Confirm the Apps Script deployment uses `/exec` and **Who has access** is set to **Anyone**.
- **Missing data on a portal:** Use **Save Current Job** after the job description finishes rendering, then verify selectors in `content.js` for custom layouts.
- **Unstyled status cells:** Re-verify the **Chip** data validation rule on `T2:T1000` and confirm `applyStatusStyle_()` is active in `Code.gs`.

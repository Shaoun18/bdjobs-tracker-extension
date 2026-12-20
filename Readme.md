# BDJobs & BD Job Boards Auto Tracker (v1.1.0)

A Manifest V3 Chrome extension integrated with Google Apps Script that automatically captures job postings and application statuses from **BDJobs and seven additional Bangladesh job portals**, synchronizing everything into a unified 21-column Google Sheet.

The extension supports automatic job detection, application tracking, duplicate prevention, employer message updates, and manual job capture through a convenient browser interface.

## Supported Job Portals

The extension currently supports the following eight job portals:

| # | Job Portal           | Website                                          |
| - | -------------------- | ------------------------------------------------ |
| 1 | BDJobs               | [bdjobs.com](https://www.bdjobs.com/)             |
| 2 | Road to Career       | [roadtocareer.net](https://roadtocareer.net/)     |
| 3 | Skill.jobs           | [skill.jobs](https://skill.jobs/)                 |
| 4 | ATB Jobs             | [atb-jobs.com](https://www.atb-jobs.com/)         |
| 5 | Careerjet Bangladesh | [careerjet.com.bd](https://www.careerjet.com.bd/) |
| 6 | JobLagbe             | [joblagbe.online](https://joblagbe.online/)       |
| 7 | The CV Guy           | [thecvguy.net](https://thecvguy.net/)             |
| 8 | NextJobz             | [nextjobz.com.bd](https://nextjobz.com.bd/)       |

## Key Features

- **Multi-Portal Support:** Captures job information from eight Bangladesh job portals.
- **Automatic Job Capture:** Detects application interactions and synchronizes relevant job information.
- **Manual Job Capture:** Save the currently viewed job using the extension popup.
- **Application Status Tracking:** Tracks application states in a centralized Google Sheet.
- **Portal-Namespaced Job IDs:** Prevents job ID collisions between different portals.
- **Duplicate Prevention:** Identifies previously captured jobs and avoids unnecessary duplicate records.
- **Employer Message Updates:** Updates existing records when new employer messages or emails are detected.
- **Already-Applied Detection:** Automatically synchronizes job pages showing already-applied or submitted states.
- **Google Sheets Integration:** Stores job information in a structured 21-column spreadsheet.
- **Status Styling:** Supports colored dropdown chips for application statuses.

## Project Structure

```text
job-auto-tracker/
├── background.js     # Service worker handling Apps Script POST requests and responses
├── badge.css         # Floating tracker pill and status card styles
├── code.gs           # Google Apps Script backend, deduplication, schema, and status styling
├── content.js        # DOM scraper, portal detection, apply listener, and badge UI
├── icon.png          # Extension icon
├── manifest.json     # MV3 permissions, host permissions, and content script matches
├── popup.html        # Extension popup interface
├── popup.js          # Storage bindings, Apps Script URL, Sheet link, and auto-save settings
└── Readme.md         # Project documentation
```

## Setup Guide

### 1. Configure Google Sheets and Apps Script

1. Create or open the target Google Sheet.
2. Ensure the spreadsheet follows the 21-column schema, from Column `A` (Job ID) through Column `U` (Interview Notes).
3. Navigate to **Extensions → Apps Script**.
4. Paste the provided `code.gs` implementation into the Apps Script editor.
5. Click **Deploy → New deployment**.
6. Select **Web app** as the deployment type.
7. Set **Execute as** to `Me`.
8. Set **Who has access** to `Anyone`.
9. Deploy the application and copy the generated `/exec` Web App URL.

### 2. Configure Application Status Dropdown Chips

The application status is stored in Column `T` (Status).

To configure colored status chips:

1. Open the Google Sheet.
2. Select the range `T2:T1000`.
3. Navigate to **Data → Data validation**.
4. Configure the dropdown options.
5. Set the display style to **Chip**.
6. Configure the following application statuses:

   - `Applied`
   - `Interview Call`
   - `Written/Tech`
   - `Offer`
   - `Rejected`

**Note:** Google Sheets `appendRow()` does not automatically guarantee that newly appended rows inherit the desired dropdown chip formatting. Configure the validation rule for the full target range.

### 3. Install the Chrome Extension

1. Download `bdjobs-tracker-extension.zip` from the GitHub Releases section.
2. Extract the ZIP archive into a local folder.
3. Open Google Chrome and navigate to:

   `chrome://extensions`
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted extension folder.
7. Open the extension popup.
8. Enter the Google Apps Script `/exec` Web App URL.
9. Optionally configure the Google Sheet URL.
10. Ensure **Auto-Save on Apply** is enabled.

For an existing installation, click **Reload** after replacing the extension files.

## How It Works

### 1. Job Detection and Data Extraction

The content script identifies the supported job portal and extracts available job information from the current job page.

The extension uses portal-specific detection logic to handle different website layouts and application interfaces.

### 2. Portal-Specific Job IDs

To prevent job ID collisions across multiple job portals, the extension uses portal namespacing for non-BDJobs records.

Examples:

```text
BDJobs:       12345
Skill.jobs:   Skill.jobs:12345
Road to Career: Road to Career:12345
```

BDJobs numeric job IDs remain unchanged, while non-BDJobs records receive a portal-specific prefix.

### 3. Automatic Application Detection

The extension uses the following detection mechanisms:

- `detectPortal()` identifies the current supported job portal.
- `isApplyTrigger()` identifies application-related interactions.
- Clicking an apply control triggers an immediate synchronization.
- A follow-up synchronization runs after 2.5 seconds.
- Already-applied and submitted job pages can trigger automatic synchronization.

### 4. Manual Job Capture

The extension popup provides a **Save Current Job** option to capture the currently viewed job without requiring an application interaction.

This is useful when a job description has finished loading but automatic detection has not captured it.

### 5. Google Sheets Synchronization

The extension sends captured job information to the Google Apps Script Web App through HTTP POST requests.

The backend maintains the unified 21-column spreadsheet structure:

- Columns `A` through `U`
- Job ID through Interview Notes

The backend also handles duplicate detection and updates existing records when applicable.

### 6. Deduplication and Employer Message Updates

The Apps Script backend checks existing Job IDs in Column `A`.

- **New job:** Creates a new spreadsheet record.
- **Existing job with new employer message or email:** Updates the existing record and returns `updated`.
- **Existing job without new employer information:** Skips unnecessary duplication and returns `duplicate`.

The employer message or email information is checked in Column `R`.

### 7. Application Status Styling

The Apps Script backend includes `applyStatusStyle_()` to apply fallback application status styling.

The Google Sheets dropdown chip configuration provides the corresponding visual status labels.

## Google Sheets Column Structure

The spreadsheet maintains a unified 21-column schema.

| Column | Field                           |
| ------ | ------------------------------- |
| A      | Job ID                          |
| B–Q   | Existing job information fields |
| R      | Employer Message / Email        |
| S      | Existing job information field  |
| T      | Application Status              |
| U      | Interview Notes                 |

The exact field definitions for Columns B–Q and S should follow the corresponding `code.gs` implementation.

## Troubleshooting

### Apps Script Authentication or URL Errors

- Confirm that the configured URL ends with `/exec`.
- Verify that the Apps Script Web App deployment uses **Execute as: Me**.
- Confirm that **Who has access** is set to `Anyone`.
- Redeploy the Web App after making backend changes.

### Job Information Is Missing

- Wait until the job description has completely loaded.
- Use **Save Current Job** from the extension popup.
- Verify the portal-specific selectors in `content.js`.
- Check whether the website has changed its DOM structure.

### Automatic Application Detection Is Not Working

- Verify that the current website is included in `manifest.json`.
- Check the portal detection logic in `content.js`.
- Verify the apply trigger detection through `isApplyTrigger()`.
- Reload the extension after updating its files.

### Duplicate Job Records

- Verify that the Job ID is correctly extracted.
- Check portal-specific namespacing for non-BDJobs records.
- Confirm that the Apps Script backend checks existing IDs in Column `A`.

### Application Status Chips Are Not Displaying Correctly

- Verify the data validation rule on `T2:T1000`.
- Confirm that the display style is set to **Chip**.
- Check the configured status values.
- Verify that `applyStatusStyle_()` is available in `code.gs`.

## Technologies Used

- JavaScript
- Chrome Extension Manifest V3
- HTML5
- CSS3
- Google Apps Script
- Google Sheets
- Chrome Storage API
- HTTP POST Requests
- DOM Manipulation

## Installation Package

Download the latest extension package from the GitHub Releases section.

**Latest Version:** v1.1.0

**Package:** `bdjobs-tracker-extension.zip`

## Version History

| Version | Updates                                                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v1.0.0  | Initial BDJobs job tracking extension with Google Sheets integration.                                                                                  |
| v1.1.0  | Added seven additional job portals, portal-specific job IDs, improved application detection, employer message updates, and documentation improvements. |

## License

See the repository's LICENSE file for licensing information.

---

## Recent Fixes (v1.1.0 - December 20, 2026)

- **Expected Salary Gate:** Clicking **Apply Now** only caches the job details locally. The row is saved to your Google Sheet **only after** entering your Expected Salary and submitting the final **Apply** button.
- **Not Eligible Protection:** Pages showing *"Not eligible for this job"* are automatically skipped and never stored in your sheet.
- **No More "Apply Online" Duplicates:** Extracts numeric Job IDs from `/apply-online/<id>` URLs and merges them with the cached job details.
- See `changelog.md` for full release notes and `License.txt` for MIT licensing details.

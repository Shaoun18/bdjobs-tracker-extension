# Changelog

All notable changes to **BDJobs Auto Tracker** are documented in this file.

## [v1.1.0] - 2026-12-20
### Fixed
- **Premature Save & Duplicate "Apply Online" Rows:** Clicking **Apply Now** on a job details page no longer writes immediately to Google Sheets. Full job metadata is now cached locally as a pending draft and only synced **after** you enter your **Expected Salary** and click the final **Apply** button.
- **"Not Eligible" Jobs Auto-Saved:** Added strict detection for BDJobs **"Not eligible for this job"** / mandatory requirements warning pages. When detected, the pending draft is cleared and nothing is saved to Google Sheets.
- **Job ID Parsing on `/apply-online/`:** Updated `extractJobId()` to parse numeric Job IDs from `/apply-online/{id}` URLs so duplicate URL-based rows (`Apply Online` / `Unknown Company`) are no longer created.
- **Disabled Button Guard:** Ignored disabled `Apply` buttons before final submission.
- **Documentation & Licensing:** Added MIT License to `License.txt`, created `changelog.md`, and updated `Readme.md`.

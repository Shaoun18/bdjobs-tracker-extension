function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    var headers = [
      "Job ID",
      "Date Applied",
      "Job Title",
      "Company",
      "Vacancy",
      "Age Requirement",
      "Location",
      "Salary",
      "Published Date",
      "Deadline",
      "Education",
      "Experience / Requirements",
      "Workplace",
      "Employment Status",
      "Responsibilities & Context",
      "Key Responsibilities",
      "Skills & Expertise",
      "Employer Message / Email",
      "Job URL",
      "Status",
      "Interview Notes"
    ];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    }

    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(raw);
    var lastRow = sheet.getLastRow();

    if (lastRow > 1 && data.jobId) {
      var existingIds = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(String);
      var matchIdx = existingIds.indexOf(String(data.jobId));

      if (matchIdx !== -1) {
        var rowNum = matchIdx + 2;
        var currentMsg = String(sheet.getRange(rowNum, 18).getValue() || "");
        var incomingMsg = data.employerMessage || "";

        if (incomingMsg && incomingMsg !== "None detected on page" && incomingMsg !== currentMsg) {
          sheet.getRange(rowNum, 18).setValue(incomingMsg);
          return ContentService.createTextOutput(JSON.stringify({ status: "updated" }))
            .setMimeType(ContentService.MimeType.JSON);
        }

        return ContentService.createTextOutput(JSON.stringify({ status: "duplicate" }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }

    sheet.appendRow([
      data.jobId || "",
      data.dateApplied || "",
      data.title || "",
      data.company || "",
      data.vacancy || "",
      data.age || "",
      data.location || "",
      data.salary || "",
      data.publishedDate || "",
      data.deadline || "",
      data.education || "",
      data.experience || "",
      data.workplace || "",
      data.employmentStatus || "",
      data.context || "",
      data.responsibilities || "",
      data.skills || "",
      data.employerMessage || "",
      data.url || "",
      data.status || "Applied",
      ""
    ]);

    var newRow = sheet.getLastRow();
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["Applied", "Interview Call", "Written/Tech", "Offer", "Rejected"], true)
      .build();
    sheet.getRange(newRow, 20).setDataValidation(rule);

    return ContentService.createTextOutput(JSON.stringify({ status: "saved" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ status: "ok", service: "BDJobs Tracker" }))
    .setMimeType(ContentService.MimeType.JSON);
}

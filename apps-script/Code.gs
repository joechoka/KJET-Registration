// VOFA member form receiver. Deploy this as a Google Apps Script Web App.
// Keep ACCESS_CODE private and share it with the 30 group members separately.
const SPREADSHEET_ID = 'PASTE_PRIVATE_GOOGLE_SHEET_ID_HERE';
const ACCESS_CODE = 'CHANGE-THIS-TO-A-PRIVATE-GROUP-CODE';
const MAX_MEMBERS = 30;
const SHEET_NAME = 'Member submissions';
const FIELDS = [
  'Timestamp', 'Full name', 'Position', 'National ID number', 'Gender',
  'Date of birth', 'Phone number', 'Email', 'County', 'Sub-county', 'Ward',
  'Landmark', 'Postal address', 'Postal code', 'Business type', 'Main activity',
  'Annual turnover (KES)', 'Projected turnover (KES)', 'Current employees',
  'Projected employees', 'Consent given'
];
const INPUTS = [
  'name', 'position', 'idNo', 'gender', 'dob', 'phone', 'email', 'county',
  'subCounty', 'ward', 'landmark', 'postalAddress', 'postalCode', 'business',
  'activity', 'annualTurnover', 'projectedTurnover', 'actualEmployees',
  'projectedEmployees'
];

function doPost(e) {
  try {
    if (SPREADSHEET_ID.indexOf('PASTE_') === 0 || ACCESS_CODE.indexOf('CHANGE-') === 0) {
      return result_(false, 'The form receiver is not configured. Contact the register keeper.');
    }
    const p = e && e.parameter ? e.parameter : {};
    if (!constantTimeEquals_(String(p.groupCode || ''), ACCESS_CODE)) {
      return result_(false, 'The access code was not accepted. Ask the register keeper for the correct code.');
    }
    if (p.consent !== 'yes') return result_(false, 'Consent is required before submitting.');
    const name = clean_(p.name, 120);
    const idNo = clean_(p.idNo, 30);
    const phone = clean_(p.phone, 30);
    if (!name || !idNo || !phone) return result_(false, 'Name, National ID number, and phone number are required.');

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(FIELDS);
        sheet.setFrozenRows(1);
      }
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const existingIds = sheet.getRange(2, 4, lastRow - 1, 1).getDisplayValues().flat();
        if (existingIds.some(value => String(value).trim().toLowerCase() === idNo.toLowerCase())) {
          return result_(false, 'This National ID number has already submitted a form. Contact the register keeper if you need a correction.');
        }
      }
      if (lastRow - 1 >= MAX_MEMBERS) return result_(false, 'The register has reached its limit of 30 submissions. Contact the register keeper.');

      const values = [new Date()].concat(INPUTS.map(key => clean_(p[key], key === 'email' ? 160 : 300))).concat(['Yes']);
      // Prevent spreadsheet formula injection from text fields.
      const safeValues = values.map(value => typeof value === 'string' && /^[=+@-]/.test(value) ? "'" + value : value);
      sheet.appendRow(safeValues);
      return result_(true, 'Thank you. Your details have been received.');
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error(err);
    return result_(false, 'We could not save your submission. Please try again later or contact the register keeper.');
  }
}

function clean_(value, maxLength) {
  return String(value == null ? '' : value).trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, maxLength);
}

function constantTimeEquals_(a, b) {
  let mismatch = a.length ^ b.length;
  const size = Math.max(a.length, b.length);
  for (let i = 0; i < size; i++) mismatch |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  return mismatch === 0;
}

function result_(ok, message) {
  const payload = JSON.stringify({ type: 'vofa-registration-result', ok: !!ok, message: String(message) }).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>parent.postMessage(' + payload + ', "*");</script><p>' + (ok ? 'Submission received.' : 'Submission not accepted.') + '</p>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

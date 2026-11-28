const VOFA_HEADERS = [
  'Google account email',
  'Full name',
  'Position in group',
  'National ID No.',
  'Gender',
  'Date of birth',
  'Phone number',
  'Contact email',
  'County',
  'Sub-county',
  'Ward',
  'Landmark',
  'Postal address',
  'Postal code',
  'Business type',
  'Main activity',
  'Annual turnover (KES)',
  'Projected turnover (KES)',
  'Current employees',
  'Projected employees',
  'Consent',
  'Created at',
  'Updated at'
];

const VOFA_FIELDS = [
  'name', 'position', 'idNo', 'gender', 'dob', 'phone', 'email', 'county',
  'subCounty', 'ward', 'landmark', 'postalAddress', 'postalCode', 'business',
  'activity', 'annualTurnover', 'projectedTurnover', 'actualEmployees',
  'projectedEmployees'
];

function doGet() {
  return HtmlService.createHtmlOutput('VOFA member registration endpoint is active. Submit through the official registration page.')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  const params = e && e.parameter ? e.parameter : {};
  const nonce = String(params.nonce || '');
  let result;

  try {
    if (!/^[a-f0-9-]{36}$/i.test(nonce)) {
      throw new Error('Invalid submission request. Reload the registration page and try again.');
    }

    const identity = verifyGoogleIdentity_(String(params.token || ''));
    const submission = validateSubmission_(String(params.payload || ''));
    saveSubmission_(identity.email, submission);
    result = {
      type: 'vofa-save-result',
      nonce: nonce,
      ok: true
    };
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    result = {
      type: 'vofa-save-result',
      nonce: nonce,
      ok: false,
      message: error && error.message
        ? error.message
        : 'The register could not save your details. Please try again.'
    };
  }

  return responsePage_(result);
}

function verifyGoogleIdentity_(token) {
  if (!token || token.length > 10000) {
    throw new Error('Sign in with Google again, then retry your submission.');
  }

  const clientId = PropertiesService.getScriptProperties().getProperty('VOFA_GOOGLE_CLIENT_ID');
  if (!clientId) {
    throw new Error('The register keeper has not completed Google sign-in setup.');
  }

  const response = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true }
  );
  if (response.getResponseCode() !== 200) {
    throw new Error('Your Google sign-in expired or could not be verified. Sign in again.');
  }

  const claims = JSON.parse(response.getContentText());
  const expiresAt = Number(claims.exp || 0);
  if ((claims.iss !== 'accounts.google.com' && claims.iss !== 'https://accounts.google.com') ||
      claims.aud !== clientId || claims.email_verified !== 'true' ||
      !claims.email || expiresAt <= Math.floor(Date.now() / 1000)) {
    throw new Error('Your Google account could not be verified for this submission.');
  }

  return { email: String(claims.email).trim().toLowerCase() };
}

function validateSubmission_(payload) {
  if (!payload || payload.length > 20000) {
    throw new Error('The submitted details are empty or too large.');
  }

  let data;
  try {
    data = JSON.parse(payload);
  } catch (error) {
    throw new Error('The submitted details could not be read. Please retry.');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('The submitted details are invalid.');
  }

  const limits = {
    name: 160, position: 120, idNo: 40, gender: 20, dob: 10, phone: 40,
    email: 254, county: 120, subCounty: 120, ward: 120, landmark: 200,
    postalAddress: 120, postalCode: 20, business: 160, activity: 200
  };
  const submission = {};
  VOFA_FIELDS.forEach(function (field) {
    const value = data[field] == null ? '' : String(data[field]).trim();
    if (value.length > (limits[field] || 20)) {
      throw new Error('One or more fields exceed the allowed length.');
    }
    submission[field] = value;
  });

  if (!submission.name || !submission.idNo || !submission.phone || data.consent !== true) {
    throw new Error('Full name, national ID, phone number, and consent are required.');
  }
  if (submission.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
    throw new Error('Enter a valid contact email address.');
  }
  if (submission.dob && !/^\d{4}-\d{2}-\d{2}$/.test(submission.dob)) {
    throw new Error('Enter a valid date of birth.');
  }
  if (submission.gender && ['Male', 'Female', 'Other'].indexOf(submission.gender) === -1) {
    throw new Error('Select a valid gender option.');
  }

  submission.annualTurnover = parseOptionalNumber_(submission.annualTurnover, true, 'Annual turnover');
  submission.projectedTurnover = parseOptionalNumber_(submission.projectedTurnover, true, 'Projected turnover');
  submission.actualEmployees = parseOptionalNumber_(submission.actualEmployees, false, 'Current employees');
  submission.projectedEmployees = parseOptionalNumber_(submission.projectedEmployees, false, 'Projected employees');
  return submission;
}

function parseOptionalNumber_(value, allowDecimals, label) {
  if (!value) return '';
  const pattern = allowDecimals ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
  if (!pattern.test(value)) {
    throw new Error(label + ' must be a valid ' + (allowDecimals ? 'number.' : 'whole number.'));
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number > 1000000000000) {
    throw new Error(label + ' is outside the allowed range.');
  }
  return number;
}

function saveSubmission_(accountEmail, data) {
  const properties = PropertiesService.getScriptProperties();
  const spreadsheetId = properties.getProperty('VOFA_SPREADSHEET_ID');
  const sheetName = properties.getProperty('VOFA_SHEET_NAME') || 'Member Submissions';
  if (!spreadsheetId) {
    throw new Error('The register keeper has not connected the Google Sheet yet.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    let sheet = spreadsheet.getSheetByName(sheetName);
    if (!sheet) sheet = spreadsheet.insertSheet(sheetName);
    ensureHeaders_(sheet);

    const lastRow = sheet.getLastRow();
    const rows = lastRow > 1
      ? sheet.getRange(2, 1, lastRow - 1, VOFA_HEADERS.length).getValues()
      : [];
    let targetRow = 0;
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]).trim().toLowerCase() === accountEmail) targetRow = i + 2;
      if (String(rows[i][3]).trim() === data.idNo && String(rows[i][0]).trim().toLowerCase() !== accountEmail) {
        throw new Error('That national ID is already registered under another Google account. Contact the VOFA register keeper.');
      }
    }

    const now = new Date();
    const createdAt = targetRow ? sheet.getRange(targetRow, 22).getValue() || now : now;
    const row = [
      accountEmail,
      safeText_(data.name),
      safeText_(data.position),
      safeText_(data.idNo),
      safeText_(data.gender),
      safeText_(data.dob),
      safeText_(data.phone),
      safeText_(data.email),
      safeText_(data.county),
      safeText_(data.subCounty),
      safeText_(data.ward),
      safeText_(data.landmark),
      safeText_(data.postalAddress),
      safeText_(data.postalCode),
      safeText_(data.business),
      safeText_(data.activity),
      data.annualTurnover,
      data.projectedTurnover,
      data.actualEmployees,
      data.projectedEmployees,
      'Yes',
      createdAt,
      now
    ];

    if (!targetRow) targetRow = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(targetRow, 1, 1, 16).setNumberFormat('@');
    sheet.getRange(targetRow, 21).setNumberFormat('@');
    sheet.getRange(targetRow, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function ensureHeaders_(sheet) {
  const range = sheet.getRange(1, 1, 1, VOFA_HEADERS.length);
  const current = range.getValues()[0];
  if (current.every(function (value) { return value === ''; })) {
    range.setValues([VOFA_HEADERS]);
    sheet.setFrozenRows(1);
    return;
  }
  if (VOFA_HEADERS.some(function (header, index) { return current[index] !== header; })) {
    throw new Error('The member submissions tab has unexpected headers. Do not edit its header row.');
  }
}

function safeText_(value) {
  const text = String(value || '');
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function responsePage_(result) {
  const message = JSON.stringify(result)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.top.postMessage(' + message + ',"*");' +
    '</script></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

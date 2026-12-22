/**
 * FlowIQ Workshop Contacts – receives the welcome-form data from the Next.js app.
 * Paste into the Contacts sheet: Extensions → Apps Script. See README step 1.
 * Script property SHARED_SECRET must equal CONTACTS_WEBHOOK_SECRET in Vercel.
 *
 * It also keeps the website DPDP assessments: one row each in the "DPDP Assessments" tab, with the PDF in a Drive folder.
 * Run setupDpdp once from the editor and allow access BEFORE you deploy this version.
 */
var SHEET = 'Contacts';
var DPDP_SHEET = 'DPDP Assessments', DPDP_FOLDER = 'FlowIQ DPDP Assessments', DPDP_PER_DAY = 3, DPDP_TRIES_PER_DAY = 10;
var DPDP_COLS = ['Started at', 'Updated at', 'Status', 'Name', 'Mobile', 'Email', 'Company', 'Website', 'Business found', 'Sector', 'Score %', 'In place', 'Partly', 'Missing', 'To confirm', 'Does not apply',
  'Items answered by user', 'PDF link', 'Checklist', 'Assessment data (JSON)', 'Pages read', 'AI model', 'AI cost (USD)', 'Consent at', 'Note', 'User ID', 'Assessment ID'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET') || '';
    if (!secret || d.secret !== secret) return out_({ ok: false, error: 'unauthorised' });

    if (/^dpdp-/.test(String(d.kind || ''))) return out_(dpdp_(d, lock));

    var clean = clean_;
    var email = clean(d.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out_({ ok: false, error: 'bad email' });

    lock.waitLock(10000);
    SpreadsheetApp.getActive().getSheetByName(SHEET).appendRow([
      new Date(), clean(d.name, 80), clean(d.mobile, 15), email,
      clean(d.company, 120), clean(d.consent, 5), clean(d.id, 40)
    ]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n); }

/* ---- website DPDP assessments */
function setupDpdp() { dpdpSheet_(); dpdpFolder_(); }

function dpdpSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(DPDP_SHEET);
  if (!sh) {
    sh = ss.insertSheet(DPDP_SHEET, ss.getNumSheets());
    sh.getRange(1, 1, 1, DPDP_COLS.length).setValues([DPDP_COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
// The folder is private. Only the PDFs themselves can be opened by people who have their link.
function dpdpFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('DPDP_FOLDER_ID');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var made = DriveApp.createFolder(DPDP_FOLDER);
  props.setProperty('DPDP_FOLDER_ID', made.getId());
  return made;
}

function dpdp_(d, lock) {
  var u = d.user || {}, id = clean_(d.id, 40), uid = clean_(u.id, 40);
  if (!id || !uid) return { ok: false, error: 'bad request' };
  var file = null, shared = false;
  if (d.kind === 'dpdp-save') {   // Drive is slow, so this is done before the lock
    file = dpdpFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', String(d.pdfName || 'DPDP_Readiness.pdf').slice(0, 150)));
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); shared = true; } catch (x) {}   // some Google Workspace accounts do not allow this
  }
  lock.waitLock(20000);
  var sh = dpdpSheet_(), col = function (n) { return DPDP_COLS.indexOf(n); }, now = new Date();
  var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, DPDP_COLS.length).getValues() : [];
  var put = function (row, o) { DPDP_COLS.forEach(function (n, i) { if (o[n] !== undefined) row[i] = o[n]; }); return row; };

  if (d.kind === 'dpdp-start') {
    var tz = Session.getScriptTimeZone(), day = function (x) { return Utilities.formatDate(new Date(x), tz, 'yyyy-MM-dd'); }, today = day(now);
    var mine = rows.filter(function (r) { return r[col('User ID')] === uid; }), todays = mine.filter(function (r) { return r[0] && day(r[0]) === today; });
    var counted = todays.filter(function (r) { return r[col('Status')] !== 'Failed'; });
    if (counted.length >= DPDP_PER_DAY || todays.length >= DPDP_TRIES_PER_DAY) return { ok: false, error: 'limit', limit: DPDP_PER_DAY };
    var agreed = mine.map(function (r) { return r[col('Consent at')]; }).filter(Boolean)[0] || (d.consent === true ? now : null);
    if (!agreed) return { ok: false, error: 'consent' };
    var c = dpdpContact_(uid);
    sh.appendRow(put(DPDP_COLS.map(function () { return ''; }), { 'Started at': now, 'Updated at': now, 'Status': 'Started', 'Name': clean_(u.name, 80), 'Mobile': c.mobile, 'Email': clean_(u.email, 120), 'Company': c.company,
      'Website': clean_(d.url, 300), 'Consent at': agreed, 'User ID': uid, 'Assessment ID': id }));
    return { ok: true };
  }

  var at = -1;
  for (var i = rows.length - 1; i >= 0; i--) if (rows[i][col('Assessment ID')] === id && rows[i][col('User ID')] === uid) { at = i; break; }
  if (at < 0) { if (file) file.setTrashed(true); return { ok: false, error: 'not found' }; }
  var row = rows[at];
  if (d.kind === 'dpdp-fail') {
    if (row[col('Status')] === 'Started') put(row, { 'Updated at': now, 'Status': 'Failed', 'Note': clean_(d.note, 300) });
  } else if (d.kind === 'dpdp-save') {
    put(row, { 'Updated at': now, 'Status': clean_(d.status, 30), 'Business found': clean_(d.business, 100), 'Sector': clean_(d.sector, 80), 'Score %': Number(d.score), 'In place': Number(d.met), 'Partly': Number(d.partial), 'Missing': Number(d.missing),
      'To confirm': Number(d.confirm), 'Does not apply': Number(d.na), 'Items answered by user': Number(d.answered), 'PDF link': file.getUrl(), 'Checklist': clean_(d.checklist, 49000), 'Assessment data (JSON)': clean_(d.data, 49900),
      'Pages read': Number(d.pages), 'AI model': clean_(d.model, 40), 'AI cost (USD)': Number(d.usd), 'Note': shared ? '' : 'PDF is private: link sharing is not allowed in this Google account' });
  } else return { ok: false, error: 'bad request' };
  // Text that starts like a formula gets its apostrophe again, because reading a cell removes it.
  sh.getRange(at + 2, 1, 1, DPDP_COLS.length).setValues([row.map(function (v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; })]);
  return { ok: true, pdfUrl: file ? file.getUrl() : '', shared: shared };
}

// Mobile and company come from the sign-up row with the same user ID.
function dpdpContact_(uid) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET), none = { mobile: '', company: '' };
  if (!sh || sh.getLastRow() < 2) return none;
  var hit = sh.getRange(1, 7, sh.getLastRow(), 1).createTextFinder(uid).matchEntireCell(true).findNext();
  if (!hit) return none;
  var r = sh.getRange(hit.getRow(), 1, 1, 7).getValues()[0];
  return { mobile: clean_(r[2], 20), company: clean_(r[4], 120) };
}

function doGet() { return out_({ ok: true, service: 'FlowIQ contacts' }); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

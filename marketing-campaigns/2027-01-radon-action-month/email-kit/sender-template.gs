// Silverhouse Radon Action Month sender. Lives in your own Google account and sends from your own Gmail.
// Deploy: Web app, Execute as Me, access Anyone. Requests without TOKEN are refused.
// "queue" only adds rows. Nothing sends until "go". An agent gets this campaign once.
const TOKEN = '{{TOKEN}}';
const FROM = '{{EMAIL}}';
const FROM_NAME = '{{NAME}}';
const TZ = '{{TIMEZONE}}';
const MAX_PER_DAY = {{MAX_PER_DAY}};
const LAST_DAY = '{{LAST_DAY}}';
const QUIET_DAYS = 14; // skip anyone this Gmail wrote to this recently, such as under-contract emails
const HDR = ['Batch Date', 'Agent', 'Email', 'Office', 'City', 'Address', 'Subject', 'Body', 'Html', 'Sent', 'Logged in FIRE Hub'];

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function day_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d); }
function low_(s) { return String(s || '').trim().toLowerCase(); }

function sheet_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  if (!id) {
    const ss = SpreadsheetApp.create('Radon Month Emails - {{MARKET}}');
    ss.setSpreadsheetTimeZone(TZ);
    ss.getSheets()[0].getRange(1, 1, 1, HDR.length).setValues([HDR]);
    ss.getSheets()[0].setFrozenRows(1);
    id = ss.getId();
    props.setProperty('SHEET_ID', id);
  }
  return SpreadsheetApp.openById(id).getSheets()[0];
}
function rows_() { return sheet_().getDataRange().getValues().slice(1); }
function canSendAs_() { return low_(Session.getEffectiveUser().getEmail()) === low_(FROM); }
function closed_() {
  const now = new Date();
  if (day_(now) > LAST_DAY) return 'The campaign ended ' + LAST_DAY;
  if (Number(Utilities.formatDate(now, TZ, 'u')) > 5) return 'Weekend: this campaign sends Monday to Friday';
  return '';
}
function stop_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendOne') ScriptApp.deleteTrigger(t); });
}
// Everyone already handled. Someone skipped for a recent email can come back once the quiet days have passed.
// A row left over from a day that was stopped early, never sent, can come back the next day.
function handled_() {
  const today = day_(new Date()), cut = day_(new Date(Date.now() - QUIET_DAYS * 864e5)), have = {};
  rows_().forEach(function (r) {
    const quiet = String(r[9]).indexOf('SKIPPED') === 0;
    if (quiet ? day_(r[0]) > cut : (r[9] || day_(r[0]) === today)) have[low_(r[2])] = true;
  });
  return have;
}

function doPost(e) {
  const req = JSON.parse(e.postData.contents);
  if (req.token !== TOKEN) return out_({ ok: false, error: 'bad token' });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const today = day_(new Date());
    if (req.action === 'history') return out_({ ok: true, emails: Object.keys(handled_()) });
    if (req.action === 'queue') {
      const sh = sheet_(), have = handled_();
      let added = 0, dupes = 0;
      (req.rows || []).forEach(function (r) {
        const to = low_(r[1]);
        if (!to || have[to]) { dupes++; return; }
        sh.appendRow([today, r[0], to, r[2], r[3], r[4], r[5], r[6], r[7], '', '']);
        have[to] = true;
        added++;
      });
      return out_({ ok: true, added: added, already_in_campaign: dupes });
    }
    if (req.action === 'go') {
      if (!canSendAs_()) return out_({ ok: false, error: 'This script is not running in the Google account ' + FROM });
      if (closed_()) return out_({ ok: false, error: closed_() });
      stop_();
      ScriptApp.newTrigger('sendOne').timeBased().everyMinutes(1).create();
      return out_({ ok: true, sending: true });
    }
    if (req.action === 'preview') { GmailApp.sendEmail(FROM, req.subject, req.body, { htmlBody: req.html, name: FROM_NAME }); return out_({ ok: true, preview_sent_to: FROM }); }
    if (req.action === 'stop') { stop_(); return out_({ ok: true, sending: false }); }
    if (req.action === 'status') {
      const t = rows_().filter(function (r) { return day_(r[0]) === today; });
      return out_({ ok: true, can_send_as: canSendAs_(), closed: closed_(), sending: ScriptApp.getProjectTriggers().length > 0,
        rows: t.map(function (r) { return { agent: r[1], email: r[2], address: r[5], sent: String(r[9]) }; }) });
    }
    return out_({ ok: false, error: 'unknown action' });
  } finally { lock.releaseLock(); }
}

// Runs once a minute while sending. Only today's rows go out, so a missed day is never sent late.
function sendOne() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const today = day_(new Date()), rows = rows_();
    const sentToday = rows.filter(function (r) { return day_(r[0]) === today && r[9] && String(r[9]).indexOf('SKIPPED') !== 0; }).length;
    const i = rows.findIndex(function (r) { return day_(r[0]) === today && !r[9]; });
    if (i < 0 || sentToday >= MAX_PER_DAY || closed_() || !canSendAs_()) { stop_(); return; }
    const r = rows[i], cell = sheet_().getRange(i + 2, 10);
    cell.setValue('SENDING'); // claimed first, so a crash can never send it twice
    SpreadsheetApp.flush();
    try {
      if (GmailApp.search('in:sent to:' + r[2] + ' newer_than:' + QUIET_DAYS + 'd', 0, 1).length) {
        cell.setValue('SKIPPED: emailed in the last ' + QUIET_DAYS + ' days');
        return;
      }
      GmailApp.sendEmail(r[2], r[6], r[7], { htmlBody: r[8], name: FROM_NAME });
      cell.setValue(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'));
    } catch (err) { cell.setValue('FAILED: ' + err); stop_(); }
  } finally { lock.releaseLock(); }
}

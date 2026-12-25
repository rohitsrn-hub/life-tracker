// Life Tracker auto-sync. This runs in your own Google account only.
// Every hour it reads ICICI Bank spend alerts in your Gmail, logs each spend
// in a sheet in your Drive, and hands the list to Life Tracker when Life
// Tracker asks with your private key. It never sends mail or changes Gmail.
// Rows with Source 'statement' (your monthly tracker) replace the alert rows
// for the same dates when Life Tracker reads them.
// The 'Updates' tab holds short weekly or daily notes from your other
// dashboards (Date, Source, Headline, Detail, Link); Life Tracker shows the
// newest one from each source.
var KEY = '__KEY__';
var VERSION = 3;
var QUERY = 'from:(icici.bank.in OR icicibank.com) -subject:(declined OR otp OR statement OR password)';

// Run this once from the editor. It makes the sheet, sets the hourly timer
// and reads the last 60 days of alerts. Running it again rereads those alerts
// and keeps your statement rows.
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create('Life Tracker spends (auto)');
    ss.getSheets()[0].appendRow(['Id', 'Date', 'Amount', 'Paid to', 'Category', 'Source']);
    p.setProperty('SHEET_ID', ss.getId());
  }
  updatesSheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'syncAlerts') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('syncAlerts').timeBased().everyHours(1).create();
  var sh = sheet_(), n = sh.getLastRow();
  if (n > 1) {
    var keep = sh.getRange(2, 1, n - 1, 6).getValues().filter(function (r) { return r[5] !== 'alert' && r[5] !== 'alert-si'; });
    sh.getRange(2, 1, n - 1, 6).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, 6).setValues(keep);
  }
  syncAlerts(60);
}

function updatesSheet_() {
  var ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  var sh = ss.getSheetByName('Updates');
  if (!sh) { sh = ss.insertSheet('Updates'); sh.appendRow(['Date', 'Source', 'Headline', 'Detail', 'Link']); }
  return sh;
}

function sheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Run setup first.');
  return SpreadsheetApp.openById(id).getSheets()[0];
}

function parse_(msg) {
  var subj = msg.getSubject() || '';
  if (/declin|revers|refund|upcoming|registration|registered|password|\botp\b|statement/i.test(subj)) return null;
  var body = (msg.getPlainBody() || '').replace(/\s+/g, ' ');
  // Read only the opening of the mail: the footer always says "never share
  // your OTP" and talks about credit limits, which are not part of the spend.
  var cut = body.search(/In case you|never share|click here|The Available|This is an? (?:auto|system)/i);
  var lead = (cut > 0 ? body.slice(0, cut) : body).slice(0, 600);
  if (/declin|revers|refund|has been credited|is credited|credited to your|payment received|received (?:a )?payment|thank you for (?:the )?payment|will be debited|is due on/i.test(lead)) return null;
  if (!/(used for a transaction|purchase of|debited|has been used|spent|processed your payment)/i.test(lead)) return null;
  var m = lead.match(/(?:INR|Rs\.?)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!m) return null; // foreign-currency charges wait for the statement
  var amount = parseFloat(m[1].replace(/,/g, ''));
  if (!(amount > 0)) return null;
  var info = lead.match(/Info:?\s*(.+?)\.(?:\s|$)/i) || lead.match(/towards\s+(.+?)(?:,|\s+with\s|\s+through\s|\.\s)/i);
  var to = info ? info[1].trim().slice(0, 60) : '';
  var date = Utilities.formatDate(msg.getDate(), 'Asia/Kolkata', 'yyyy-MM-dd');
  return ['gm' + msg.getId(), date, amount, to, '', /processed your payment/i.test(lead) ? 'alert-si' : 'alert'];
}

function syncAlerts(days) {
  var sh = sheet_(), have = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { have[r[0]] = 1; });
  var q = QUERY + ' newer_than:' + (typeof days === 'number' ? days : 3) + 'd';
  var rows = [];
  for (var start = 0; start < 2000; start += 100) {
    var threads = GmailApp.search(q, start, 100);
    threads.forEach(function (t) {
      t.getMessages().forEach(function (msg) {
        var id = 'gm' + msg.getId();
        if (have[id]) return;
        var r = parse_(msg);
        if (r) { rows.push(r); have[id] = 1; }
      });
    });
    if (threads.length < 100) break;
  }
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  dedupe_();
}

// An auto-pay ("standing instruction") charge on some cards sends two mails:
// the auto-pay notice and the card alert. Keep the card alert, which has the
// amount actually charged, and drop the matching auto-pay row: same day or
// the next, the card amount equal or up to 6% more (tax or currency), and
// the auto-pay merchant's first word inside the card merchant's name.
function dedupe_() {
  var sh = sheet_(), n = sh.getLastRow();
  if (n < 3) return;
  var rows = sh.getRange(2, 1, n - 1, 6).getValues(), used = {};
  var keep = rows.filter(function (r) {
    if (r[5] !== 'alert-si') return true;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][5] === 'alert' && !used[i] && sameCharge_(r, rows[i])) { used[i] = 1; return false; }
    }
    return true;
  });
  if (keep.length === rows.length) return;
  sh.getRange(2, 1, n - 1, 6).clearContent();
  sh.getRange(2, 1, keep.length, 6).setValues(keep);
}

function day_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd') : String(v).slice(0, 10); }

function sameCharge_(si, card) {
  var a = Number(si[2]), b = Number(card[2]);
  if (!(b >= a - 0.01 && b <= a * 1.06 + 0.01)) return false;
  if (Math.abs(new Date(day_(si[1])) - new Date(day_(card[1]))) / 864e5 > 1) return false;
  var w = String(si[3]).toLowerCase().replace(/[^a-z]+/g, ' ').split(' ').filter(function (x) { return x.length >= 4; })[0];
  return !!w && String(card[3]).toLowerCase().replace(/[^a-z]/g, '').indexOf(w) >= 0;
}

function doGet(e) {
  var out;
  if (!e || !e.parameter || e.parameter.key !== KEY) {
    out = { error: 'wrong key' };
  } else {
    var since = e.parameter.since || '2000-01-01', sh = sheet_();
    var vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues() : [];
    out = { format: 'lifetracker.expenses', v: VERSION, generatedAt: new Date().toISOString(), items: [] };
    vals.forEach(function (r) {
      var d = r[1] instanceof Date ? Utilities.formatDate(r[1], 'Asia/Kolkata', 'yyyy-MM-dd') : String(r[1]);
      if (d >= since && Number(r[2]) > 0) out.items.push({ date: d, amount: Number(r[2]), note: String(r[3] || 'ICICI'), cat: String(r[4] || ''), src: String(r[5] || 'alert'), ref: String(r[0]) });
    });
    var us = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheetByName('Updates');
    out.updates = [];
    if (us && us.getLastRow() > 1) us.getRange(2, 1, us.getLastRow() - 1, 5).getValues().slice(-200).forEach(function (r) {
      var d = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kolkata', 'yyyy-MM-dd') : String(r[0]).slice(0, 10);
      if (r[1] && r[2]) out.updates.push({ date: d, source: String(r[1]), headline: String(r[2]), detail: String(r[3] || ''), link: String(r[4] || '') });
    });
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Life Tracker auto-sync. This runs in your own Google account only.
// Every hour it reads ICICI Bank spend alerts in your Gmail, logs each spend
// in a sheet in your Drive, and hands the list to Life Tracker when Life
// Tracker asks with your private key. It never sends mail or changes Gmail.
// Rows with Source 'statement' (your monthly tracker) replace the alert rows
// for the same dates when Life Tracker reads them.
var KEY = '__KEY__';
var QUERY = 'from:(icici.bank.in OR icicibank.com) -subject:(declined OR otp OR statement OR password)';

// Run this once from the editor. It makes the sheet, sets the hourly timer
// and reads the last 60 days of alerts.
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create('Life Tracker spends (auto)');
    ss.getSheets()[0].appendRow(['Id', 'Date', 'Amount', 'Paid to', 'Category', 'Source']);
    p.setProperty('SHEET_ID', ss.getId());
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'syncAlerts') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('syncAlerts').timeBased().everyHours(1).create();
  syncAlerts(60);
}

function sheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Run setup first.');
  return SpreadsheetApp.openById(id).getSheets()[0];
}

function parse_(msg) {
  var subj = msg.getSubject() || '';
  var body = (msg.getPlainBody() || '').replace(/\s+/g, ' ');
  var text = subj + ' ' + body;
  if (/declin|revers|refund|one time password|\botp\b|has been credited|is credited|credited to your|payment received|received (?:a )?payment|thank you for (?:the )?payment/i.test(text)) return null;
  if (!/(used for a transaction|purchase of|debited|has been used|spent)/i.test(body)) return null;
  var m = body.match(/(?:INR|Rs\.?)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!m) return null;
  var amount = parseFloat(m[1].replace(/,/g, ''));
  if (!(amount > 0)) return null;
  var info = body.match(/Info:?\s*(.+?)\.(?:\s|$)/i);
  var to = info ? info[1].trim().slice(0, 60) : '';
  var date = Utilities.formatDate(msg.getDate(), 'Asia/Kolkata', 'yyyy-MM-dd');
  return ['gm' + msg.getId(), date, amount, to, '', 'alert'];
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
}

function doGet(e) {
  var out;
  if (!e || !e.parameter || e.parameter.key !== KEY) {
    out = { error: 'wrong key' };
  } else {
    var since = e.parameter.since || '2000-01-01', sh = sheet_();
    var vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues() : [];
    out = { format: 'lifetracker.expenses', generatedAt: new Date().toISOString(), items: [] };
    vals.forEach(function (r) {
      var d = r[1] instanceof Date ? Utilities.formatDate(r[1], 'Asia/Kolkata', 'yyyy-MM-dd') : String(r[1]);
      if (d >= since && Number(r[2]) > 0) out.items.push({ date: d, amount: Number(r[2]), note: String(r[3] || 'ICICI'), cat: String(r[4] || ''), src: String(r[5] || 'alert'), ref: String(r[0]) });
    });
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

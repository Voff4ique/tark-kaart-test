/**
 * tarkkinnisvara.ee - read-only feed of SOLD flats from the project table "PROJEKTID TÖÖS ÕIGE".
 * Standalone script under office.kinnisvara (owner of the table), opens it by SHEET_ID. Deploy as Web app: Execute as = Me, Who has access = Anyone.
 * Returns ONLY: id, address, status, sale date, area, rooms - for rows whose status is "Müüdud".
 * Prices, loans, contractors and notes never leave the table. Needs ?t=<TOKEN>.
 * Consumed by tools/sync_sheet.py (GitHub Actions, every 30 min).
 */
var SHEET_ID = '1XJ5pedn2hHmOsEur6_RjM-lyRae-k25i6Ct19w18JcA';
var TOKEN = 'SET-A-LONG-RANDOM-STRING-IN-THE-DEPLOYED-COPY';
var COLS = {id: 'ID', a: 'Adress', st: 'Staatus', sd: 'Müügi', m: 'm2', r: 'Tubade'};

function doGet(e) {
  if (!e || !e.parameter || e.parameter.t !== TOKEN) return out_({ok: false, error: 'forbidden'});
  try {
    var sheets = SpreadsheetApp.openById(SHEET_ID).getSheets();
    var v, h = -1, i, j, ix = {}, s;
    for (s = 0; s < sheets.length && h < 0; s++) {  // the tab with the "Adress" header row (FinData)
      v = sheets[s].getDataRange().getValues();
      for (i = 0; i < Math.min(v.length, 10) && h < 0; i++) {
        for (j = 0; j < v[i].length; j++) if (String(v[i][j]).replace(/\s+/g, ' ').trim() === 'Adress') h = i;
      }
    }
    if (h < 0) return out_({ok: false, error: 'header not found'});
    for (var k in COLS) {
      for (j = 0; j < v[h].length; j++) {
        var t = String(v[h][j]).replace(/\s+/g, ' ').trim();
        if (t === COLS[k] || (k === 'sd' && t.indexOf('Müügi kpv') === 0) || (k === 'r' && t.indexOf('Tubade arv') === 0)) { ix[k] = j; break; }
      }
      if (ix[k] === undefined) return out_({ok: false, error: 'column missing: ' + COLS[k]});
    }
    var rows = [];
    for (i = h + 1; i < v.length; i++) {
      if (String(v[i][ix.st]).trim() !== 'Müüdud') continue;
      var d = v[i][ix.sd];
      if (d instanceof Date) d = Utilities.formatDate(d, 'Europe/Tallinn', 'dd.MM.yyyy');
      rows.push({id: String(v[i][ix.id]), a: String(v[i][ix.a]).trim(), st: 'Müüdud', sd: String(d || ''), m: String(v[i][ix.m] || ''), r: String(v[i][ix.r] || '')});
    }
    return out_({ok: true, rows: rows});
  } catch (err) {
    return out_({ok: false, error: String(err)});
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

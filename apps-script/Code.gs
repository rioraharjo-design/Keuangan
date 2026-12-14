/**
 * Keuangan Rio: penghubung antara aplikasi Android dan sheet ASET.
 * Tempel seluruh isi file ini di Ekstensi > Apps Script dari sheet ASET,
 * lalu Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Ganti teks di dalam tanda kutip di bawah dengan kode rahasia
 * yang tampil di aplikasi (menu pengaturan, tombol Salin kode).
 */
const TOKEN = 'TEMPEL_KODE_DARI_APLIKASI';

function doGet(e) { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) {}
  return handle_(b);
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function handle_(p) {
  if (TOKEN === 'TEMPEL_KODE_DARI_APLIKASI' || p.token !== TOKEN) return out_({ ok: false, error: 'token' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheets()[0];
  try {
    if (p.action === 'append') {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const res = append_(ss, sh, p.block || {}, p.requestId);
        return out_(Object.assign({ ok: true }, res, read_(ss, sh)));
      } finally { lock.releaseLock(); }
    }
    return out_(Object.assign({ ok: true }, read_(ss, sh)));
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---------- membaca sheet ---------- */
function low_(v) { return typeof v === 'string' ? v.toLowerCase().replace(/\s+/g, ' ').trim() : ''; }
function n_(v) { return typeof v === 'number' ? v : 0; }

function grid_(sh) {
  const last = sh.getLastRow();
  if (last < 1) return { g: [], last: 0 };
  const vals = sh.getRange(1, 1, last, 26).getValues();
  return { g: vals, last: last };
}

function parse_(ss, g) {
  const tz = ss.getSpreadsheetTimeZone();
  const at = (r, c) => { const row = g[r]; if (!row) return null; const v = row[c]; return v === '' ? null : v; };
  const cashRows = [];
  g.forEach((row, r) => { if (low_(at(r, 2)) === 'cash') cashRows.push(r); });
  let last = 0;
  g.forEach((row, r) => { if (row.some(v => v !== '' && v !== null)) last = r; });
  return cashRows.map((c, i) => {
    const end = i + 1 < cashRows.length ? cashRows[i + 1] - 1 : last;
    const s = { cashRow: c + 1, end: c + 1, piut: [], aff: [], jago: [], coins: {} };
    for (let r = c - 1; r >= Math.max(0, c - 8); r--) {
      const v = at(r, 5);
      if (v instanceof Date) { s.date = Utilities.formatDate(v, tz, 'yyyy-MM-dd'); s.dateRow = r + 1; break; }
    }
    const map = { cash: 'cash', shopeepay: 'spay', jago: 'jagoNum', bitcoin: 'btc', spus: 'spus', bibit: 'bibit', affiliate: 'affBelum', hutang: 'piutTotal', cicilan: 'cicilan' };
    let inAset = false;
    for (let r = c; r <= end; r++) {
      if ((g[r] || []).some(v => v !== '' && v !== null)) s.end = r + 1;
      const lc = low_(at(r, 2));
      if (map[lc] && r < c + 12) s[map[lc]] = n_(at(r, 3));
      const lf = low_(at(r, 5));
      if (lf === 'total aset') inAset = true;
      else if (lf === 'affiliate' && inAset) { s.kt = n_(at(r, 6)); s.kd = n_(at(r, 7)); }
      else if (lf === 'cicilan' && inAset) { s.bt = n_(at(r, 6)); s.bd = n_(at(r, 7)); }
      else if (lf === 'liquid') s.liquid = n_(at(r, 6));
      else if (lf === 'liquid + bibit') s.liqBibit = n_(at(r, 6));
      else if (lf === 'pluang') s.pluang = n_(at(r, 6));
    }
    let hr = null;
    for (let r = c; r <= end; r++) if (low_(at(r, 9)) === 'hutang') { hr = r; break; }
    if (hr !== null) for (let r = hr + 1; r <= end; r++) {
      const nm = at(r, 9);
      if (low_(nm) === 'total') break;
      if (nm !== null) s.piut.push({ name: String(nm), amt: n_(at(r, 10)) });
    }
    let ar = null;
    for (let r = c; r <= end; r++) if (low_(at(r, 12)) === 'affiliate') { ar = r; break; }
    if (ar !== null) {
      let r = ar + 1;
      for (; r <= end; r++) {
        const nm = at(r, 12);
        if (low_(nm) === 'total') break;
        if (nm !== null) s.aff.push({ label: nm instanceof Date ? Utilities.formatDate(nm, tz, 'd/MM') : String(nm), amt: n_(at(r, 13)) });
      }
      for (; r <= end + 3; r++) {
        const l = low_(at(r, 12));
        if (l === 'bayaran') s.bayaran = n_(at(r, 13));
        if (l === 'menunggu dibayar') s.menunggu = n_(at(r, 13));
      }
    }
    let jr = null;
    for (let r = c; r <= end; r++) if (low_(at(r, 15)) === 'jago') { jr = r; break; }
    if (jr !== null) for (let r = jr + 1; r <= end; r++) {
      const nm = at(r, 15);
      if (nm === null) break;
      s.jago.push({ name: String(nm), amt: n_(at(r, 16)) });
    }
    for (let r = c; r <= end; r++) {
      const l = low_(at(r, 15));
      if (l === 'koin' || l === 'receh' || l === 'ratusan') s.coins[l] = n_(at(r, 16));
    }
    s.jagoC = s.jago.length ? s.jago.reduce((a, x) => a + x.amt, 0) : (s.jagoNum || 0);
    const parts = [s.cash, s.spay, s.jagoNum, s.btc, s.spus, s.bibit, s.affBelum].map(n_);
    if (s.kt == null) s.kt = parts.reduce((a, b) => a + b, 0);
    if (s.kd == null) s.kd = s.kt + n_(s.piutTotal);
    if (s.bt == null) s.bt = s.kt - n_(s.cicilan);
    if (s.bd == null) s.bd = s.kd - n_(s.cicilan);
    return s;
  }).filter(s => s.date);
}

function read_(ss, sh) {
  const { g, last } = grid_(sh);
  return { title: ss.getName(), lastRow: last, snaps: parse_(ss, g) };
}

/* ---------- menambah blok baru ---------- */
function append_(ss, sh, o, requestId) {
  const props = PropertiesService.getScriptProperties();
  if (requestId && props.getProperty('req_' + requestId)) return { duplicate: true, note: 'sudah tersimpan sebelumnya' };
  const { g, last } = grid_(sh);
  const snaps = parse_(ss, g);
  const prev = snaps[snaps.length - 1];
  if (prev && prev.date === o.date && !o.force) throw new Error('Blok tanggal ' + o.date + ' sudah ada di sheet');

  const b = last + 3;
  const c = b + 4;
  const piut = (o.piut || []).filter(x => x.name);
  const aff = (o.aff || []).filter(x => x.label);
  const jago = o.jago || [];
  const pt = c + Math.max(piut.length + 2, 9);
  const at = c + Math.max(aff.length, 5) + 1;
  const kj = jago.length;
  const coin = c + Math.max(kj + 3, 7);
  const end = Math.max(pt, at + 4, coin + 2, c + 9);

  if (sh.getMaxRows() < end + 5) sh.insertRowsAfter(sh.getMaxRows(), end + 50 - sh.getMaxRows());

  // salin format (warna, garis, format angka) dari blok terakhir
  if (prev && prev.dateRow) {
    const r0 = prev.dateRow - 1, h = prev.end + 2 - r0 + 1;
    sh.getRange(r0, 1, h, 19).copyFormatToRange(sh, 1, 19, b - 1, b - 1 + h - 1);
  }

  const rows = end - b + 1;
  const vals = [];
  for (let i = 0; i < rows; i++) vals.push(new Array(18).fill(''));
  const put = (r, col, v) => { vals[r - b][col] = v; };
  const D = k => 'D' + (c + k);
  const p = o.date.split('-').map(Number);
  put(b, 5, new Date(p[0], p[1] - 1, p[2]));

  [['Cash', '=SUM(Q' + coin + ':Q' + (coin + 2) + ')'], ['Shopeepay', n_(o.spay)], ['Jago', kj ? '=SUM(Q' + (c + 1) + ':Q' + (c + kj) + ')' : 0],
   ['Bitcoin', n_(o.btc)], ['SPUS', n_(o.spus)], ['Bibit', n_(o.bibit)], ['Affiliate', '=N' + (at + 4)], ['Hutang', '=K' + pt], ['Cicilan', n_(o.cicilan)]]
    .forEach((x, i) => { put(c + i, 2, x[0]); put(c + i, 3, x[1]); });

  put(c, 5, 'Total Saldo'); put(c, 6, '=SUM(' + D(1) + ':' + D(2) + ')');
  put(c + 1, 5, 'Pluang'); put(c + 1, 6, '=SUM(' + D(3) + ':' + D(4) + ')'); put(c + 1, 7, 'No Cash');
  put(c + 2, 5, 'Liquid'); put(c + 2, 6, '=SUM(' + D(0) + ':' + D(2) + ')'); put(c + 2, 7, '=G' + (c + 2) + '-' + D(0));
  put(c + 3, 5, 'Liquid  + Bibit'); put(c + 3, 6, '=' + D(0) + '+' + D(1) + '+' + D(2) + '+' + D(5)); put(c + 3, 7, '=G' + (c + 3) + '-' + D(0));
  put(c + 4, 5, 'Upcoming Liquid'); put(c + 4, 6, '=SUM(' + D(0) + ':' + D(2) + ')+N' + (at + 2)); put(c + 4, 7, '=G' + (c + 4) + '-' + D(0));
  put(c + 5, 5, 'Upcoming Liquid + Bibit'); put(c + 5, 6, '=G' + (c + 4) + '+' + D(5)); put(c + 5, 7, '=G' + (c + 5) + '-' + D(0));
  put(c + 7, 5, 'Total Aset'); put(c + 7, 6, 'Tanpa hutang'); put(c + 7, 7, 'Dengan hutang');
  put(c + 8, 5, 'Affiliate'); put(c + 8, 6, '=SUM(' + D(0) + ':' + D(6) + ')'); put(c + 8, 7, '=SUM(' + D(0) + ':' + D(7) + ')');
  put(c + 9, 5, 'Cicilan'); put(c + 9, 6, '=G' + (c + 8) + '-' + D(8)); put(c + 9, 7, '=H' + (c + 8) + '-' + D(8));

  put(c, 9, 'Hutang'); put(c, 10, 'Jumlah');
  piut.forEach((x, i) => { put(c + 1 + i, 9, x.name); put(c + 1 + i, 10, n_(x.amt)); });
  put(pt, 9, 'Total'); put(pt, 10, '=SUM(K' + (c + 1) + ':K' + (pt - 1) + ')');

  put(c, 12, 'Affiliate'); put(c, 13, 'Jumlah');
  aff.forEach((x, i) => { put(c + 1 + i, 12, "'" + x.label); put(c + 1 + i, 13, n_(x.amt)); });
  put(at, 12, 'Total'); put(at, 13, '=SUM(N' + (c + 1) + ':N' + (at - 1) + ')');
  put(at + 1, 12, 'Bayaran'); put(at + 1, 13, n_(o.bayaran));
  put(at + 2, 12, 'Menunggu dibayar'); put(at + 2, 13, n_(o.menunggu));
  put(at + 3, 12, 'Sudah dibayar'); put(at + 3, 13, '=N' + (at + 1) + '-N' + (at + 2));
  put(at + 4, 12, 'Belum dibayar'); put(at + 4, 13, '=N' + at + '-N' + (at + 3));

  if (kj) { put(c, 15, 'Jago'); jago.forEach((k, i) => { put(c + 1 + i, 15, k.name); put(c + 1 + i, 16, n_(k.amt)); }); }
  [['Koin', o.koin], ['Receh', o.receh], ['Ratusan', o.ratusan]].forEach((x, i) => { put(coin + i, 15, x[0]); put(coin + i, 16, n_(x[1])); });

  sh.getRange(b, 1, rows, 18).setValues(vals);
  SpreadsheetApp.flush();
  if (requestId) props.setProperty('req_' + requestId, String(Date.now()));
  return { appendedAt: b };
}

/** Jalankan sekali dari editor (tombol Run) buat ngecek sheet kebaca. */
function tesBaca() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = read_(ss, ss.getSheets()[0]);
  Logger.log(r.snaps.length + ' blok, terakhir ' + (r.snaps.length ? r.snaps[r.snaps.length - 1].date : '-'));
}

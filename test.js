// Sort Guard 2.6: dán mã vận đơn → lọc trùng → tìm → Apply → confirmLabelPrint; Undo chỉ bỏ dấu đơn trước đó chưa in.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SCRIPT = path.join(__dirname, 'mark-printed.user.js');
const html = '<html><head><meta charset="utf-8"></head><body><div id=app>Orders</div></body></html>';
// 1.250 đơn ở tab Shipping: id 1000+i, mã TRK<i>; i chẵn đã in. Thêm 1 mã đã giao (DELIV1) chỉ thấy khi tìm mọi tab.
const N = 1250;
const db = {};
for (let i = 0; i < N; i++) db['TRK' + i] = { id: 1000 + i, trackingNo: 'TRK' + i, printLabelMark: i % 2 === 0 ? 1 : 0, printNum: i % 2 === 0 ? 1 : 0, viewStatus: 'toShip' };
const shipped = { DELIV1: { id: 9001, trackingNo: 'DELIV1', printLabelMark: 1, printNum: 1, viewStatus: 'shipped' } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  await p.route('https://script.google.com/**', r => r.fulfill({ status: 200, body: 'ok' }));   // không gửi Sheet / Lark thật khi chạy test
  let errs = 0; p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  const calls = { list: [], mark: [], undo: [] };
  await p.route('https://www.bigseller.com/**', r => {
    const u = r.request().url();
    if (!/\/api\//.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    const body = r.request().postData() || '';
    if (/pageList/.test(u)) {
      const q = JSON.parse(body); calls.list.push(q);
      const want = q.searchContent.split(',');
      const src = q.status === '' ? Object.assign({}, db, shipped) : db;
      const rows = want.map(t => src[t]).filter(Boolean);
      const page = rows.slice((q.pageNo - 1) * q.pageSize, q.pageNo * q.pageSize);
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ code: 0, data: { page: { totalSize: rows.length, rows: page } } }) });
    }
    const ids = decodeURIComponent(body.replace(/^orderIds=/, '')).split(',').map(Number);
    if (/confirmLabelPrint/.test(u)) { calls.mark.push(ids); for (const k in db) if (ids.includes(db[k].id)) { db[k].printLabelMark = 1; db[k].printNum++; } }
    if (/cancelLabelPrint/.test(u)) { calls.undo.push(ids); for (const k in db) if (ids.includes(db[k].id)) { db[k].printLabelMark = 0; db[k].printNum = 0; } }
    setTimeout(() => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ code: 0, msg: 'ok', data: null }) }), 60);
  });
  await p.addInitScript({ content: fs.readFileSync(SCRIPT, 'utf8') });
  await p.goto('https://www.bigseller.com/web/order/index.htm?status=processing');
  await p.waitForTimeout(800);
  await p.evaluate(() => { const m = window.__bssgMP; m.PAUSE_MS = 20; m.LOOKUP_PAUSE_MS = 20; m.VERIFY_PAUSE_MS = 50; });
  let fail = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  — ' + x : '')); if (!ok) fail++; };
  const msg = () => p.$eval('[data-mp="msg"]', e => e.textContent);
  const waitIdle = async () => { for (let i = 0; i < 200; i++) { const busy = await p.$eval('[data-mp="check"]', e => e.disabled); if (!busy) return; await p.waitForTimeout(100); } };

  check('có nút Mark printed', !!(await p.$('[data-bssg="mp-btn"]')));
  await p.click('[data-bssg="mp-btn"]');
  // dán: 1.250 mã + 300 mã lặp lại + dòng trống + mã đã giao + 2 mã không có
  const lines = [];
  for (let i = 0; i < N; i++) lines.push('TRK' + i);
  for (let i = 0; i < 300; i++) lines.push('TRK' + i);
  lines.push('', '  ', 'DELIV1', 'NOPE1', 'NOPE2');
  await p.fill('[data-mp="txt"]', lines.join('\r\n'));
  const cnt = await p.$eval('[data-mp="count"]', e => e.textContent);
  check('đếm dòng + lọc trùng', /1553 lines · 1253 unique · 300 duplicates/.test(cnt), cnt);
  await p.click('[data-mp="check"]'); await waitIdle();
  let m = await msg();
  check('tìm thấy 1250 ở Shipping, 625 chưa in', /Found in Shipping \(To Ship\): 1250 orders\s+— not printed yet: 625 · already printed: 625/.test(m), m);
  check('mã đã giao bị bỏ qua có lý do', /Skipped, not in Shipping: 1\s+\(shipped 1\)/.test(m), m);
  check('2 mã không thấy', /Not found anywhere: 2/.test(m), m);
  check('tìm theo searchType tackingNo, ≤1000 mã/lần', calls.list.every(q => q.searchType === 'tackingNo' && q.waveSearchType === 2 && q.searchContent.split(',').length <= 1000));
  check('lần tìm chính chỉ ở tab Shipping', calls.list.filter(q => q.status === 'processing').length >= 2);
  // Apply: bấm 1 lần chỉ hỏi lại
  await p.click('[data-mp="apply"]'); await p.waitForTimeout(200);
  check('bấm Apply lần 1 chưa gửi gì', calls.mark.length === 0, await p.$eval('[data-mp="apply"]', e => e.textContent));
  await p.click('[data-mp="apply"]'); await p.waitForTimeout(400);
  const mid = await p.$eval('[data-mp="speed"]', e => e.textContent);
  check('đang chạy hiện x/y · orders/s', /Marking [\d,]+\/625 · .* orders\/s/.test(mid), mid);
  await p.screenshot({ path: '/tmp/mp_mid.png' });
  await waitIdle(); await p.waitForTimeout(300);
  const marked = calls.mark.flat();
  check('chỉ đánh dấu 625 đơn chưa in', marked.length === 625 && marked.every(id => (id - 1000) % 2 === 1), marked.length);
  check('lô ≤ 50', calls.mark.every(a => a.length <= 50), calls.mark.map(a => a.length).join(','));
  check('không đụng đơn đã giao', !marked.includes(9001));
  m = await msg();
  check('đọc lại: 625/625 đã in', /DONE ✓ 625\/625/.test(m), m);
  const sp = await p.$eval('[data-mp="speed"]', e => e.textContent);
  check('dòng tốc độ', /Marked 625 in \d+s · \d+ orders\/s/.test(sp), sp);
  const rows = await p.$$eval('[data-mp="list"] [data-st]', es => es.map(e => e.textContent));
  check('bảng từng đơn: 625 dòng ✔', rows.length === 625 && rows.every(x => x === '✔'), rows.length + ' ' + rows.slice(0, 3).join(''));
  await p.screenshot({ path: '/tmp/mp_done.png' });
  // Undo
  const undoTxt = await p.$eval('[data-mp="undo"]', e => e.textContent);
  check('có nút Undo 625', /Undo last run \(625\)/.test(undoTxt), undoTxt);
  await p.click('[data-mp="undo"]'); await p.waitForTimeout(100);
  check('Undo lần 1 chưa gửi', calls.undo.length === 0);
  await p.click('[data-mp="undo"]'); await waitIdle(); await p.waitForTimeout(300);
  const undone = calls.undo.flat();
  check('Undo đúng 625 đơn vừa đánh dấu, không đụng đơn vốn đã in', undone.length === 625 && undone.every(id => (id - 1000) % 2 === 1), undone.length);
  check('không lỗi JS', errs === 0, errs);
  await b.close();
  console.log(fail ? 'Script: FAIL ' + fail : 'Script: PASS ALL');
  process.exit(fail ? 1 : 0);
})();

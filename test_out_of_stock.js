// 5.14: cột OSS của tab Dispatch → ký hiệu «Hết hàng» + ngày. Mặc định tắt, chỉ ghi đơn đủ điều kiện, đọc lại sau khi ghi, không có mã file trong code.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const SHEET = 'TESTSHEETID_0123456789abcdef';
const mk = (id, x) => Object.assign({ id, trackingNo: 'TRACK000' + id, packageNo: 'BSPK' + id, platformOrderId: 'ORDER' + id, state: 'processing', viewStatus: 'To Ship', warehouseId: 22168, inCancel: null, labelList: [], orderRemarksList: [], orderItemList: [], itemTotalNum: 1 }, x);
const fresh = () => [mk(1), mk(2, { state: 'voided' }), mk(3, { state: 'new' }), mk(4, { state: 'canceled' }), mk(5, { state: 'shipped' }), mk(6, { inCancel: 1 }), mk(7, { warehouseId: 9 }),
  mk(8, { labelList: [{ id: 2315, title: 'Hết hàng' }], orderRemarksList: [{ remaType: 2, content: 'Out of stock: 2026-12-01' }] }), mk(9, { labelList: [{ id: 1606, title: 'BULK ORDER 2' }], orderRemarksList: [{ remaType: 2, content: 'SL-1 | Packer: X' }] }), mk(10), mk(11)];
let db = fresh(), head = [[6], ['OSS']], count = 0, lose = false, signedOut = false;
const many = Array.from({ length: 620 }, (_, i) => mk(1000 + i, { trackingNo: 'MANY' + (1000 + i) }));
// ô trống xen giữa, cách dòng, trùng, chữ thường, dấu cách thừa, ô không phải mã
let col = ['TRACK0001', null, '', 'track0002 ', 'TRACK0003', null, null, null, 'TRACK0001', 'TRACK0004', 'TRACK0005', 'TRACK0006', 'TRACK0007', null, 'TRACK0008', 'TRACK0009', ' TRACK00010', 'NOTFOUND99', 'hello', null, null, 'TRACK00011'];
const dates = [['Skip it', null], ['TRACK0001', 'Date(2026,11,30)'], ['track0001', 'Date(2026,11,28)'], ['TRACK0009', 'Date(2026,11,29)'], ['0', null]];
const labels = [], notes = [], other = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url(), json = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (/docs\.google\.com/.test(u)) {
      if (/export/.test(u)) return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/csv', body: head.map(x => x[0]).concat(col.map(x => x == null ? '' : x)).join('\r\n') });
      const rows = dates;
      if (!u.includes(SHEET)) other.push(u);
      return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/javascript', body: '/*O_o*/\ngoogle.visualization.Query.setResponse(' + JSON.stringify({ status: 'ok', table: { cols: [], rows: rows.map(c => ({ c: c.map(v => v == null ? null : { v }) })) } }) + ');' });
    }
    if (!/\/api\//.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
    if (/getLables/.test(u)) return json({ code: 0, data: signedOut ? [] : [{ id: 212, title: 'OOS', status: false }, { id: 2315, title: 'Hết hàng', status: true }] });
    const q = JSON.parse(r.request().postData() || '{}');
    if (/pageList/.test(u)) { const w = q.searchContent.toUpperCase().split(','), a = db.filter(x => w.includes(x.trackingNo.toUpperCase())); return json({ code: 0, data: { page: { totalSize: a.length, rows: a.slice((q.pageNo - 1) * q.pageSize, q.pageNo * q.pageSize) } } }); }
    if (/batchAddOrDeleteLabel/.test(u)) { labels.push(q); const ids = q.orderIdsStr.split(','); if (!lose) db.forEach(x => { if (ids.includes(String(x.id))) x.labelList = x.labelList.concat({ id: Number(q.lableIdStr), title: 'Hết hàng' }); }); return json({ code: 0, data: { successNum: ids.length } }); }
    if (/batchEdit\/remark/.test(u)) { notes.push(q); q.forEach(n => { db.find(x => x.id === n.orderId).orderRemarksList = [{ remaType: 2, content: n.content }]; }); return json({ code: 0 }); }
    other.push(u); return json({ code: 0 });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: SRC.replace("PAUSE_MS: 1200, READ_MS: 2000, WAREHOUSE", "PAUSE_MS: 5, READ_MS: 5, WAREHOUSE").replace('FIRST_MS: 20000', 'FIRST_MS: 900') });
  const URL_ = 'https://www.bigseller.com/web/order/index.htm', btn = '[data-bssg="os-btn"]', msg = () => p.textContent('[data-os="msg"]');
  const idle = () => p.waitForFunction(() => /^(Done|Stopped|Check only)/.test(document.querySelector('[data-os="msg"]').textContent), null, { timeout: 20000 });
  const open = async h => { await p.goto('about:blank'); await p.goto(URL_ + (h || '')); await p.waitForTimeout(450); };
  await open(); await p.waitForTimeout(900);
  check('mặc định tắt: không nút, không đọc, không ghi', !(await p.$(btn)) && !labels.length && !notes.length);
  await open('#phoos=' + SHEET); check('link bật, dấu # được xoá', !!(await p.$(btn)) && !/#/.test(p.url()));
  await idle(); let t = await msg(); console.log(t);
  check('tự chạy, đúng đơn', labels.map(l => l.orderIdsStr).join() === '1,2,3,9,10,11' || labels[0].orderIdsStr.split(',').sort((a, b) => a - b).join() === '1,2,3,9,10,11', labels.map(l => l.orderIdsStr).join(';'));
  check('đúng ký hiệu, chỉ thêm', labels.every(l => l.lableIdStr === '2315' && l.type === 'add'));
  const note = id => (db.find(x => x.id === id).orderRemarksList[0] || {}).content || '', today = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  check('ngày sớm nhất trong tab Data', note(1) === 'Out of stock: 2026-12-28', note(1));
  check('chưa có ngày trong sheet: ngày hôm nay', note(2) === 'Out of stock: ' + today, note(2));
  check('giữ ghi chú cũ', note(9) === 'SL-1 | Packer: X | Out of stock: 2026-12-29', note(9));
  check('ngày đã ghi không đổi', note(8) === 'Out of stock: 2026-12-01'); check('huỷ, đã giao, kho khác không bị ghi', [4, 5, 6, 7].every(i => !note(i) && !db.find(x => x.id === i).labelList.length));
  check('báo đủ: 12 mã, không thấy, ô lạ', /^12 tracking/m.test(t) && /6 orders marked now, 1 had/.test(t) && /NOTFOUND99/.test(t) && /HELLO/.test(t) && !/WARNING/.test(t));
  let n = labels.length, m = notes.length; await open(); await p.waitForTimeout(1200); check('mở lại trước 2 giờ: không chạy lại', labels.length === n && notes.length === m);
  await p.click(btn); await p.click('[data-os="run"]'); await idle(); check('chạy lại: không ghi trùng', labels.length === n && notes.length === m && /0 orders marked now, 7 had/.test(await msg()));
  db = db.concat(many); col = col.concat(many.map(x => x.trackingNo)); head = [[633], ['OSS']];
  await p.click('[data-os="look"]'); await idle(); check('Check only: chỉ đếm', /620 orders will get the mark/.test(await msg()) && labels.length === n);
  await p.evaluate(() => { const l = JSON.parse(localStorage.bssg_oos_last); l.at = l.tried = Date.now() - 7300000; localStorage.bssg_oos_last = JSON.stringify(l); }); await open(); await idle(); t = await msg();
  check('sau 2 giờ tự chạy, lô 50, đủ 620', /620 orders marked now/.test(t) && labels.slice(n).every(l => l.orderIdsStr.split(',').length <= 50) && labels.slice(n).length === 13 && many.every(x => x.labelList.length === 1));
  head = [[700], ['OSS']]; await p.click(btn); await p.click('[data-os="look"]'); await idle(); check('sheet đếm nhiều hơn: báo', /WARNING: the sheet counts 67 more/.test(await msg()));
  head = [[1], ['Cancelled']]; n = labels.length; await p.click('[data-os="run"]'); await idle(); check('cột bị dời: dừng, không ghi', /Stopped\..*OSS/.test(await msg()) && labels.length === n);
  head = [[634], ['OSS']]; db.push(mk(12)); col.push('TRACK00012'); lose = true; await p.click('[data-os="run"]'); await idle(); lose = false; check('ký hiệu không giữ được: báo', /WARNING: 1 orders did not keep the mark/.test(await msg()));
  signedOut = true; await open(); await p.click(btn); await p.click('[data-os="run"]'); await idle(); check('hết đăng nhập: dừng', /not signed in/.test(await msg())); signedOut = false;
  await open('#phoos=off'); check('link tắt', !(await p.$(btn)));
  check('repo không có mã file thật', !/1sfPgIEION/.test(SRC)); check('không gọi gì khác', !other.length, other.join()); check('không lỗi trang', !errs);
  console.log(fail ? 'FAIL ' + fail : 'PASS ALL'); await b.close(); process.exit(fail ? 1 : 0);
})();

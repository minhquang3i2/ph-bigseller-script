// 5.14: cột OSS của tab Dispatch → ký hiệu «Hết hàng» + ngày. Mặc định tắt, chỉ ghi đơn đủ điều kiện, đọc lại sau khi ghi, không có mã file trong code.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const SHEET = 'TESTSHEETID_0123456789abcdef';
const mk = (id, x) => Object.assign({ id, trackingNo: 'TRACK000' + id, packageNo: 'BSPK' + id, platformOrderId: 'ORDER' + id, state: 'processing', viewStatus: 'To Ship', warehouseId: 22168, inCancel: null, labelList: [], orderRemarksList: [], orderItemList: [], itemTotalNum: 1 }, x);
const fresh = () => [mk(1), mk(2, { state: 'voided' }), mk(3, { state: 'new' }), mk(4, { state: 'canceled' }), mk(5, { state: 'shipped' }), mk(14, { state: 'voided', inCancel: 'Canceled' }), mk(6, { inCancel: 1 }), mk(7, { warehouseId: 9 }),
  mk(8, { labelList: [{ id: 2315, title: 'Hết hàng' }], orderRemarksList: [{ remaType: 2, content: 'Out of stock: 2026-12-01' }] }), mk(9, { labelList: [{ id: 1606, title: 'BULK ORDER 2' }], orderRemarksList: [{ remaType: 2, content: 'SL-1 | Packer: X' }] }), mk(10), mk(11)];
const dmy = d => new Date(Date.now() + 288e5 + d * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/');
let sheetDay = dmy(0);
let db = fresh(), head = [[14], ['OSS']], count = 0, lose = false, signedOut = false;
const many = Array.from({ length: 620 }, (_, i) => mk(1000 + i, { trackingNo: 'MANY' + (1000 + i) }));
// ô trống xen giữa, cách dòng, trùng, chữ thường, dấu cách thừa, ô không phải mã
let col = ['TRACK0001', null, '', 'track0002 ', 'TRACK0003', null, null, null, 'TRACK0001', 'TRACK0004', 'TRACK0005', 'TRACK00014', 'TRACK0006', 'TRACK0007', null, 'TRACK0008', 'TRACK0009', ' TRACK00010', 'NOTFOUND99', 'hello', null, null, 'TRACK00011'];
const labels = [], notes = [], other = [], finds = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url(), json = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (/docs\.google\.com/.test(u)) {
      if (/export/.test(u) && u.includes(SHEET) && /range=AL3:AL$/.test(u)) return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/csv', body: [sheetDay, '', ''].concat(head.map(x => x[0])).concat(col.map(x => x == null ? '' : x)).join('\r\n') });
      other.push(u); return r.abort();
    }
    if (!/\/api\//.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
    if (/getLables/.test(u)) return json({ code: 0, data: signedOut ? [] : [{ id: 212, title: 'OOS', status: false }, { id: 2315, title: 'Hết hàng', status: true }] });
    const q = JSON.parse(r.request().postData() || '{}');
    if (/pageList/.test(u)) { finds.push(q.searchContent); const w = q.searchContent.toUpperCase().split(','), a = db.filter(x => w.includes(x.trackingNo.toUpperCase())); return json({ code: 0, data: { page: { totalSize: a.length, rows: a.slice((q.pageNo - 1) * q.pageSize, q.pageNo * q.pageSize) } } }); }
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
  const row = await p.evaluate(() => ['pd-btn', 'os-btn'].map(k => document.querySelector('[data-bssg="' + k + '"]').getBoundingClientRect().toJSON()));
  check('nút cùng hàng, ngay cạnh Pickup, không đè', row[0].bottom === row[1].bottom && row[1].left - row[0].right >= 8 && row[1].left - row[0].right <= 20, Math.round(row[1].left - row[0].right) + ' px');
  await p.click(btn); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.click('[data-bssg="pd-btn"]'); check('mở khung khác thì khung này đóng', !(await p.isVisible('[data-bssg="os-box"]')) && await p.isVisible('[data-bssg="pd-box"]'));
  await p.click(btn); check('và ngược lại', await p.isVisible('[data-bssg="os-box"]') && !(await p.isVisible('[data-bssg="pd-box"]'))); await p.click(btn);
  check('tự chạy, đúng đơn', labels.map(l => l.orderIdsStr).join() === '1,2,3,6,9,10,11', labels.map(l => l.orderIdsStr).join(';'));
  check('đúng ký hiệu, chỉ thêm', labels.every(l => l.lableIdStr === '2315' && l.type === 'add'));
  const note = id => (db.find(x => x.id === id).orderRemarksList[0] || {}).content || '', today = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  check('ngày của ô AL3, không đọc tab Data', note(1) === 'Out of stock: ' + today, note(1));
  check('mã khác cũng cùng ngày', note(2) === 'Out of stock: ' + today, note(2));
  check('giữ ghi chú cũ', note(9) === 'SL-1 | Packer: X | Out of stock: ' + today, note(9));
  check('ngày đã ghi không đổi', note(8) === 'Out of stock: 2026-12-01'); check('huỷ, đã giao, kho khác không bị ghi', [4, 5, 7, 14].every(i => !note(i) && !db.find(x => x.id === i).labelList.length));
  check('báo đủ: 12 mã, không thấy, ô lạ', /^13 tracking/m.test(t) && /7 orders marked now, 1 had/.test(t) && /NOTFOUND99/.test(t) && /HELLO/.test(t) && !/WARNING/.test(t));
  let n = labels.length, m = notes.length; await open(); await p.waitForTimeout(1200); check('mở lại trước 15 phút: không chạy lại', labels.length === n && notes.length === m);
  await p.click(btn); await p.click('[data-os="run"]'); await idle(); check('chạy lại: không ghi trùng', labels.length === n && notes.length === m && /0 orders marked now, 8 had/.test(await msg()));
  db = db.concat(many); col = col.concat(many.map(x => x.trackingNo)); head = [[634], ['OSS']];
  await p.click('[data-os="look"]'); await idle(); check('Check only: chỉ đếm', /620 orders will get the mark/.test(await msg()) && labels.length === n);
  await p.evaluate(() => { const l = JSON.parse(localStorage.bssg_oos_last); l.at = l.tried = Date.now() - 960000; localStorage.bssg_oos_last = JSON.stringify(l); }); await open(); await idle(); t = await msg();
  check('sau 15 phút tự chạy, lô 50, đủ 620', /620 orders marked now/.test(t) && labels.slice(n).every(l => l.orderIdsStr.split(',').length <= 50) && labels.slice(n).length === 13 && many.every(x => x.labelList.length === 1));
  // lượt 15 phút trong cùng tab: không có mã mới thì không gọi BigSeller; có mã mới thì chỉ tra mã đó
  const due = () => p.evaluate(() => { const l = JSON.parse(localStorage.bssg_oos_last); l.at = l.tried = Date.now() - 960000; localStorage.bssg_oos_last = JSON.stringify(l); document.querySelector('[data-os="msg"]').textContent = ''; __bssgOS.tick(); });
  let f = finds.length; n = labels.length; await due(); await idle(); check('lượt thường không có mã mới: không tra BigSeller', finds.slice(f).every(x => x === 'NOTFOUND99') && labels.length === n && /1 of them new/.test(await msg()), finds.slice(f).join());
  db.push(mk(13)); col.push(null, 'TRACK00013'); head = [[635], ['OSS']]; f = finds.length; await due(); await idle(); check('có mã mới: chỉ tra và ghi mã đó', finds[f] === 'NOTFOUND99,TRACK00013' && labels.length === n + 1 && labels[n].orderIdsStr === '13' && /1 orders marked now/.test(await msg()), finds.slice(f).join(' ; '));
  col.push('track0001'); head = [[636], ['OSS']]; await p.click(btn); await p.click('[data-os="look"]'); await idle(); check('cùng mã, chữ hoa và chữ thường: không báo thiếu nhầm', !/WARNING: the sheet/.test(await msg()), (await msg()).slice(0, 90)); await p.click(btn);
  head = [[703], ['OSS']]; await p.click(btn); await p.click('[data-os="look"]'); await idle(); check('sheet đếm nhiều hơn: báo', /WARNING: the sheet counts 67 more/.test(await msg()));
  head = [[1], ['Cancelled']]; n = labels.length; await p.click('[data-os="run"]'); await idle(); check('cột bị dời: dừng, không ghi', /Stopped\..*OSS/.test(await msg()) && labels.length === n);
  head = [[637], ['OSS']]; db.push(mk(12)); col.push('TRACK00012'); lose = true; await p.click('[data-os="run"]'); await idle(); lose = false; check('ký hiệu không giữ được: báo', /WARNING: 1 orders did not keep the mark/.test(await msg()));
  // ô ngày sai hoặc để ngày cũ: vẫn đánh dấu, dùng ngày Manila và báo; ngày đã ghi vẫn giữ
  for (const bad of ['', dmy(-9), dmy(3)]) { const id = 20 + db.length; db.push(mk(id)); col.push('TRACK000' + id); head = [[head[0][0] + 1], ['OSS']]; sheetDay = bad; const keep = note(8); await p.click('[data-os="run"]'); await idle(); check('ô ngày «' + bad + '»: dùng hôm nay, có báo', note(id) === 'Out of stock: ' + today && note(8) === keep && /WARNING: the date in cell C2/.test(await msg()), note(id)); }
  sheetDay = dmy(0); signedOut = true; await open(); await p.click(btn); await p.click('[data-os="run"]'); await idle(); check('hết đăng nhập: dừng', /not signed in/.test(await msg())); signedOut = false;
  await open('#phoos=off'); check('link tắt', !(await p.$(btn)));
  check('repo không có mã file thật', !/1sfPgIEION/.test(SRC)); check('không gọi gì khác', !other.length, other.join()); check('không lỗi trang', !errs);
  console.log(fail ? 'FAIL ' + fail : 'PASS ALL'); await b.close(); process.exit(fail ? 1 : 0);
})();

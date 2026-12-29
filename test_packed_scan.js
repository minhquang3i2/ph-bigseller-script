// 5.11: quét kiện → gắn mark «PACKED SCAN». Mặc định ẩn, chỉ gắn đúng đơn đủ điều kiện, không bao giờ gọi scanShip hay đổi cờ in.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const mk = (id, x) => Object.assign({ id, trackingNo: 'TRACK' + id, packageNo: 'BSPK' + id, platformOrderId: 'ORDER' + id, state: 'processing', viewStatus: 'Shipping', printLabelMark: 1, warehouseId: 22168, inCancel: null, printLabelTimeStr: '20 Dec 2026 09:00', itemTotalNum: 1, orderItemList: [], orderRemarksList: [], labelList: [] }, x);
const db = [mk(1), mk(2, { state: 'canceled' }), mk(3, { inCancel: 1 }), mk(4, { warehouseId: 9 }), mk(5, { printLabelMark: 0, printNum: 3 }), mk(6, { state: 'pickup', viewStatus: 'To Pickup' }),
  mk(7, { state: 'new' }), mk(8, { trackingNo: 'SAME00' }), mk(9, { trackingNo: 'SAME00' }), mk(10, { labelList: [{ id: 1606, title: 'BULK ORDER 2' }] }), mk(11), mk(12), mk(13), mk(14, { state: 'voided' })];
let marks = [{ id: 1595, title: 'PACKED', status: false }, { id: 2439, title: 'PACKED SCAN', status: true }], refuse = false, noNote = false, lost = false, stray = false;
const writes = [], notes = [], F = { tackingNo: 'trackingNo', packageNo: 'packageNo', orderNo: 'platformOrderId' };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url(), json = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (!/\/api\//.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
    if (/getLables/.test(u)) return json({ code: 0, data: marks });
    if (/pageList/.test(u)) { const q = JSON.parse(r.request().postData()); const rows = stray ? db.slice(10, 12) : db.filter(x => x[F[q.searchType]].toUpperCase() === q.searchContent.toUpperCase()); return json({ code: 0, data: { page: { totalSize: rows.length, rows } } }); }
    if (/batchAddOrDeleteLabel/.test(u)) {
      const q = JSON.parse(r.request().postData()); writes.push(q); if (refuse) return json({ code: 0, data: { successNum: 0, failNum: 1 } });
      const o = db.find(x => String(x.id) === q.orderIdsStr); if (!lost) { o.labelList = o.labelList.filter(l => String(l.id) !== q.lableIdStr); if (q.type === 'add') o.labelList.push({ id: Number(q.lableIdStr), title: 'x' }); }
      return json({ code: 0, data: { successNum: 1, failNum: 0 } });
    }
    if (/batchEdit\/remark/.test(u)) { const q = JSON.parse(r.request().postData()); notes.push(q); if (!noNote) q.forEach(n => { db.find(x => x.id === n.orderId).orderRemarksList = n.content ? [{ remaType: 2, content: n.content }] : []; }); return json({ code: 0 }); }
    writes.push({ other: u }); return json({ code: 0 });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: SRC });
  const URL = 'https://www.bigseller.com/web/order/index.htm', $ = k => '[data-pk="' + k + '"]';
  await p.goto(URL); await p.waitForTimeout(300);
  check('mặc định ẩn', !(await p.$('[data-bssg="pk-btn"]')) && writes.length === 0);
  await p.goto('about:blank'); await p.goto(URL + '#phpacked=on'); await p.waitForTimeout(300);
  check('link bật, dấu # được xoá', !!(await p.$('[data-bssg="pk-btn"]')) && !/#/.test(p.url()));
  await p.click('[data-bssg="pk-btn"]');
  const send = async c => { await p.fill($('scan'), c); await p.press($('scan'), 'Enter'); };
  const scan = async c => { await send(c); await p.waitForFunction(() => document.querySelector('[data-pk="big"]').getAttribute('data-st') !== 'run'); return [await p.getAttribute($('big'), 'data-st'), await p.innerText($('big'))]; };
  let r = await scan('TRACK1'); check('chưa có tên thì không gắn', r[0] === 'bad' && /name/.test(r[1]) && !writes.length);
  await p.fill($('name'), 'Test A'); await p.press($('name'), 'Enter');
  r = await scan('track1'); check('gắn được, đúng mark, đúng đơn', r[0] === 'ok' && JSON.stringify(writes) === '[{"orderIdsStr":"1","lableIdStr":"2439","type":"add"}]', JSON.stringify(writes));
  check('tên và giờ ghi vào ghi chú của đơn', /^Packed: Test A \d{4}-\d\d-\d\d \d\d:\d\d$/.test(notes[0][0].content) && notes[0][0].remarkType === 2 && notes.length === 1, notes[0][0].content);
  await p.evaluate(() => localStorage.removeItem('bssg_packed_log'));      // như một máy khác: chỉ còn dữ liệu trên BigSeller
  await p.waitForTimeout(2600); r = await scan('TRACK1'); check('quét lại: báo đã đóng, ai, không ghi thêm', r[0] === 'warn' && /Already PACKED by Test A/.test(r[1]) && writes.length === 1, r[1]);
  for (const [i, st, re, n] of [[2, 'bad', /CANCELED/, 'đơn huỷ'], [14, 'bad', /CANCELED/, 'đơn void'], [3, 'bad', /asked to cancel/, 'khách xin huỷ'], [4, 'bad', /another warehouse/, 'kho khác'], [5, 'bad', /NOT marked as printed/, 'chưa in, dù từng in'], [6, 'warn', /To Pickup/, 'đã giao courier'], [7, 'bad', /not ready/, 'đơn mới']]) {
    r = await scan('TRACK' + i); check('từ chối: ' + n, r[0] === st && re.test(r[1]) && writes.length === 1, r[1]);
  }
  r = await scan('SAME00'); check('trùng mã: từ chối', r[0] === 'bad' && /2 orders/.test(r[1]) && writes.length === 1);
  r = await scan('NOTHERE1'); check('không thấy', r[0] === 'bad' && /Not found/.test(r[1]));
  r = await scan('A,B,TRACK11'); check('mã lạ không được gửi', r[0] === 'bad' && /Wrong barcode/.test(r[1]) && writes.length === 1);
  stray = true; r = await scan('ZZZZZZ1'); stray = false; check('BigSeller trả đơn khác mã: không gắn', r[0] === 'bad' && writes.length === 1);
  r = await scan('BSPK10'); check('quét số kiện, mark khác giữ nguyên', r[0] === 'ok' && db[9].labelList.map(l => l.id).join() === '1606,2439');
  db[12].orderRemarksList = [{ remaType: 2, content: 'SL-1229-A01 | Packer: X | Picker: Y' }]; db[12].labelList = [];
  let n = writes.length; await p.click($('mode')); r = await scan('BSPK10');
  check('gỡ đúng mark của mình', r[0] === 'ok' && /removed/.test(r[1]) && writes[n].type === 'delete' && db[9].labelList.map(l => l.id).join() === '1606');
  check('gỡ xong tự về chế độ thường', /Scan the sticker/.test(await p.innerText($('hint'))));
  await p.click($('mode')); r = await scan('TRACK11'); check('gỡ kiện chưa có mark: không ghi', r[0] === 'warn' && writes.length === n + 1);
  refuse = true; r = await scan('TRACK12'); refuse = false; check('code 0 nhưng successNum 0: báo CHƯA LƯU', r[0] === 'bad' && /NOT SAVED/.test(r[1]), r[1]);
  lost = true; await p.waitForTimeout(2600); r = await scan('TRACK12'); lost = false; check('đọc lại không thấy mark: báo CHƯA LƯU', r[0] === 'bad' && /Not confirmed/.test(r[1]));
  n = writes.length; await p.waitForTimeout(2600); for (const c of ['TRACK11', 'TRACK11', 'TRACK12', 'ORDER13']) await send(c);
  check('đang chạy thì không tự F5', (await p.evaluate(() => { const d = Date.now; Date.now = () => d() + 9e5; const x = __phmpIdle(); Date.now = d; return x; })) === false);
  await p.waitForFunction(() => /: 3 parcels$/.test(document.querySelector('[data-pk="count"]').textContent), null, { timeout: 15000 });
  check('quét nhanh: xếp hàng đủ, súng bắn đúp chỉ tính một', writes.slice(n).map(w => w.orderIdsStr).join() === '11,12,13');
  await p.reload(); await p.waitForTimeout(400);
  check('F5: mở lại, còn tên, còn số đếm', await p.isVisible($('scan')) && /Test A today on this computer: 3/.test(await p.innerText($('count'))));
  check('ghi chú tên list được giữ nguyên', /^SL-1229-A01 \| Packer: X \| Picker: Y \| Packed: Test A 20/.test(db[12].orderRemarksList[0].content), db[12].orderRemarksList[0].content);
  await p.click($('mode')); r = await scan('TRACK13'); check('gỡ: chỉ bỏ phần Packed', r[0] === 'ok' && db[12].orderRemarksList[0].content === 'SL-1229-A01 | Packer: X | Picker: Y');
  noNote = true; r = await scan('ORDER13'); noNote = false; check('ghi chú không lưu được: mark có, báo vàng', r[0] === 'warn' && /PACKED\. The name and time were not saved/.test(r[1]) && db[12].labelList.length === 1, r[1]);
  db[0].printLabelTimeStr = '01 Jan 2099 09:00'; n = writes.length; r = await scan('TRACK1'); check('đơn đi lại vòng mới: mark cũ không tính, ghi giờ mới', r[0] === 'ok' && writes.length === n, r[1]);
  marks = marks.slice(0, 1); await p.reload(); await p.waitForTimeout(400); n = writes.length; r = await scan('TRACK1');
  check('thiếu mark PACKED SCAN: dừng, không dùng mark cũ', r[0] === 'bad' && /missing/.test(r[1]) && writes.length === n);
  check('không gọi gì khác ngoài gắn/gỡ mark', writes.every(w => !w.other && w.lableIdStr === '2439'));
  await p.screenshot({ path: '/tmp/pk.png' });
  await p.goto('about:blank'); await p.goto(URL + '#phpacked=off'); await p.waitForTimeout(300); check('link tắt', !(await p.$('[data-bssg="pk-btn"]')));
  check('không lỗi trang', !errs); console.log(fail ? 'FAIL ' + fail : 'PASS ALL'); await b.close(); process.exit(fail ? 1 : 0);
})();

// 5.13: chỗ ẩn «Test tools» + Late list. Đọc thì không ghi gì, tách đúng nhóm, đưa về vòng mới chỉ chạy với đơn tự tạo.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const mnl = d => new Date(Date.now() + 8 * 36e5 - d * 864e5).toISOString().slice(0, 10);
const bs = (d, t) => { const [y, m, x] = mnl(d).split('-'); return x + ' ' + 'JanFebMarAprMayJunJulAugSepOctNovDec'.substr((m - 1) * 3, 3) + ' ' + y + ' ' + t; };
const M = [{ id: 2439, title: 'PACKED SCAN' }], note = (d, t) => [{ remaType: 2, content: 'Packed: Ana B ' + mnl(d) + ' ' + t }];
const it = (...s) => s.map(x => ({ inventorySku: x, varSku: x, quantity: 1 }));
let id = 0; const mk = x => (id++, Object.assign({ id, trackingNo: 'TRK' + (1e5 + id), platformOrderId: 'ORD' + (1e5 + id), packageNo: 'P' + id, platform: 'shopee', state: 'processing', viewStatus: 'Shipping', printLabelMark: 1, warehouseId: 22168, shippingCarrierName: 'SPX', printLabelTimeStr: bs(1, '09:00'), labelList: [], orderRemarksList: [], orderItemList: it('AA-1') }, x));
const T = {
  wait: mk({ labelList: M, orderRemarksList: note(1, '19:00') }), late: mk({}), late2: mk({ printLabelTimeStr: bs(5, '09:00'), orderItemList: it('BB-2', 'thankyoucard') }),
  oos: mk({ orderItemList: it('AA-1', 'zz-9') }), oosCombo: mk({ orderItemList: [{ inventorySku: 'CB', varSku: 'CB', group: 1, varSkuGroupVoList: [{ varSku: 'ZZ-9', num: 2 }] }] }),
  find: mk({ printLabelTimeStr: bs(4, '09:00'), labelList: M, orderRemarksList: note(3, '19:00') }), noTime: mk({ labelList: M }), stale: mk({ labelList: M, orderRemarksList: note(2, '08:00') }),
  koc: mk({ platform: 'manual' }), other: mk({ labelList: [{ id: 1606, title: 'BULK ORDER 2' }] }), noscan: mk({ shippingCarrierName: 'STO' }), noscan2: mk({ shippingCarrierName: 'STO', labelList: M, orderRemarksList: note(3, '19:00'), printLabelTimeStr: bs(4, '09:00') }),
  cancel: mk({ inCancel: 1 }), noTrack: mk({ trackingNo: '' }), today: mk({ printLabelTimeStr: bs(0, '00:01') }),
  m1: mk({ platform: 'manual', trackingNo: 'TESTPACK1' }), m2: mk({ platform: 'manual', trackingNo: 'TESTPACK2' }), m3: mk({ platform: 'manual', trackingNo: 'TESTPACK3' }), m4: mk({ platform: 'manual', trackingNo: 'TESTPACK4' })
};
const base = id, db = Object.values(T); for (let i = 0; i < 620; i++) db.push(mk({ shippingCarrierName: 'J&T' }));
let leave = false, reads = 0, drop = false, lie = false; const writes = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ timezoneId: 'America/New_York' }); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url(), json = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (!/\/api\//.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
    if (/getLables/.test(u)) return json({ code: 0, data: [{ id: 2439, title: 'PACKED SCAN', status: true }] });
    if (/pageList/.test(u)) {
      const q = JSON.parse(r.request().postData()); let a;
      if (q.searchContent) { const w = q.searchContent.split(','); a = db.filter(x => w.includes(x.platformOrderId)); }
      else { if (q.timeType !== 3 || q.printLabelMark !== 1 || q.packState !== '3' || q.endDate !== mnl(1) || String(q.warehouseIdList) !== '22168') writes.push({ badQuery: q }); a = db.slice(); }
      if (leave && !q.searchContent && ++reads === 3) { for (const k of ['wait', 'late', 'oos']) db.splice(db.indexOf(T[k]), 1); a = db.slice(); }
      const total = a.length; a = a.slice((q.pageNo - 1) * q.pageSize, q.pageNo * q.pageSize); if (drop && q.pageNo === 2) { a = a.slice(5); if (drop !== 'always') drop = false; }
      return json({ code: 0, data: { page: { totalSize: total, rows: a } } });
    }
    const f = new URLSearchParams(r.request().postData()); writes.push(u.split('/').pop() + ':' + f.get('orderIds'));
    if (/cancelLabelPrint/.test(u) && !lie) f.get('orderIds').split(',').forEach(i => { db.find(x => String(x.id) === i).printLabelMark = 0; });
    return json({ code: 0, data: [] });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { errs++; console.log('ERR', e.message); }); await p.addInitScript({ content: SRC });
  const URL = 'https://www.bigseller.com/web/order/index.htm', $ = k => '[data-ls="' + k + '"]';
  await p.goto(URL); await p.waitForTimeout(300); check('mặc định ẩn hết', !(await p.$('[data-bssg="tt-btn"], [data-bssg="pk-btn"], [data-bssg="ls-box"]')));
  await p.goto('about:blank'); await p.goto(URL + '#phtest=on'); await p.waitForTimeout(300);
  check('bật: chỉ thêm một nút', await p.isVisible('[data-bssg="tt-btn"]') && !(await p.isVisible('[data-bssg="pk-btn"]')) && !/#/.test(p.url()));
  await p.click('[data-bssg="tt-btn"]'); check('danh sách có đủ', (await p.$$eval('[data-bssg="tt-box"] button', a => a.map(x => x.textContent).join())) === 'Packed scan,Late list');
  await p.click('text=Packed scan'); check('mở Packed scan', await p.isVisible('[data-pk="scan"]')); await p.click('[data-pk="close"]');
  await p.click('[data-bssg="tt-btn"]'); await p.click('text=Late list'); await p.evaluate(() => { __bssgLS.PAUSE_MS = 5; __bssgLS.READ_MS = 5; });
  const read = async () => { await p.click($('read')); await p.waitForFunction(() => /still in Shipping|Nothing was changed/.test(document.querySelector('[data-ls="msg"]').textContent)); return p.innerText($('msg')); };
  await p.fill($('oos'), 'ZZ-9\nQQ'); drop = true; let m = await read();
  check('đọc đủ dù danh sách trôi', m.startsWith(db.length + ' orders'), m); drop = false;
  const copy = async g => { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await p.click($('copy-' + g)); await p.waitForTimeout(60); return (await p.evaluate(() => navigator.clipboard.readText())).split('\n').slice(1).map(l => l.split('\t')[0]).sort().join(); };
  check('chưa xác nhận hãng nào: late trống', !(await p.$($('copy-late'))));
  check('hiện số kiện đã quét theo hãng', /SPX: 1 scanned as packed, 10 without a scan/.test(await p.innerText($('g-noscan'))), (await p.innerText($('g-noscan'))).replace(/\n/g, ' / '));
  await p.check('[data-car="SPX"]');
  const want = (...k) => k.map(x => T[x].platformOrderId).sort().join();
  check('late', (await copy('late')) === want('late', 'late2', 'other', 'koc', 'm1', 'm2', 'm3', 'm4')); check('hết hàng, cả trong combo', (await copy('oos')) === want('oos', 'oosCombo'));
  check('chờ hãng', (await copy('wait')) === want('wait')); check('đi tìm kiện', (await copy('find')) === want('find', 'noTime', 'noscan2'));
  check('để admin xem: xin huỷ, không mã vận, mark cũ', (await copy('ask')) === want('cancel', 'noTrack', 'stale'));
  const g = k => p.$eval('[data-ls="g-' + k + '"] span', e => Number(e.textContent));
  check('hãng chưa xác nhận: không đưa vào late', (await g('noscan')) === 621);
  check('mỗi đơn đúng một nhóm, đơn in lại hôm nay không có', (await Promise.all(['late', 'oos', 'noscan', 'wait', 'find', 'ask'].map(g))).reduce((a, x) => a + x, 0) === db.length - 1);
  await p.check('[data-car="STO"]'); check('xác nhận STO đã quét → vào late, J&T vẫn chờ', (await g('late')) === 9 && (await g('noscan')) === 620);
  await p.fill($('oos'), ''); check('hàng đã về → vào late ngay', (await g('late')) === 11 && (await g('oos')) === 0);
  // hãng lấy 3 đơn ở đầu danh sách giữa lúc đang đọc: không được sót đơn nào khác
  const back = db.slice(); leave = true; reads = 0; m = await read(); leave = false;
  const seen = (await copy('noscan')).split(','), must = back.filter(x => !['wait', 'late', 'oos'].some(k => T[k] === x) && !['cancel', 'noTrack', 'today', 'find', 'noTime', 'stale', 'noscan2'].some(k => T[k] === x)).map(x => x.platformOrderId);
  check('hãng lấy hàng trong lúc đọc: không sót đơn', must.every(x => seen.includes(x)), m + ' thiếu ' + must.filter(x => !seen.includes(x)).length);
  db.length = 0; db.push(...back); await read(); await p.check('[data-car="SPX"]'); await p.check('[data-car="STO"]');
  check('đọc và tách: không ghi gì', !writes.length, JSON.stringify(writes));
  // giữa lúc xem và lúc bấm: m2 vừa được quét đóng, m3 bị huỷ
  T.m2.labelList = M; T.m3.state = 'canceled'; T.m3.viewStatus = 'Canceled';
  await p.click($('back')); check('bấm một lần chưa làm gì', !writes.length && /Click again: 4 orders/.test(await p.innerText($('back'))), await p.innerText($('back')));
  await p.click($('back')); await p.waitForFunction(() => /^Done/.test(document.querySelector('[data-ls="msg"]').textContent)); m = await p.innerText($('msg'));
  check('chỉ đơn tự tạo, đơn vừa đổi thì bỏ qua', writes.join() === 'cancelLabelPrint.json:' + [T.m1.id, T.m4.id].join() && T.koc.printLabelMark === 1 && /PACKED just now/.test(m) && /Canceled/.test(m), writes.join() + ' | ' + m.replace(/\n/g, ' / '));
  check('đơn xong thì ra khỏi danh sách', (await g('late')) === 9);
  T.m1.printLabelMark = T.m4.printLabelMark = 1; T.m2.labelList = []; T.m3.state = 'processing'; lie = true; await read(); await p.check('[data-car="SPX"]'); await p.click($('back')); await p.click($('back')); await p.waitForFunction(() => /^Done/.test(document.querySelector('[data-ls="msg"]').textContent));
  check('BigSeller báo xong mà chưa đổi: báo NOT CONFIRMED', /Done\. 0 orders/.test(await p.innerText($('msg'))) && /NOT CONFIRMED/.test(await p.innerText($('msg')))); lie = false;
  ['m1', 'm2', 'm3', 'm4'].forEach(k => { T[k].platform = 'shopee'; }); await read(); await p.check('[data-car="SPX"]'); const n = writes.length; await p.click($('back')); await p.click($('back'));
  check('đơn thật: khoá', writes.length === n && /Locked/.test(await p.innerText($('msg'))));
  drop = 'always'; m = await read(); check('đọc thiếu mãi thì dừng, không đưa danh sách', /Read only/.test(m) && !(await p.$($('copy-late'))), m); drop = false;
  await read(); await p.check('[data-car="SPX"]'); await p.screenshot({ path: '/tmp/ls.png' });
  await p.goto('about:blank'); await p.goto(URL + '#phtest=off'); await p.waitForTimeout(300); check('tắt', !(await p.$('[data-bssg="tt-btn"]')));
  check('không lỗi trang', !errs); console.log(fail ? 'FAIL ' + fail : 'PASS ALL'); await b.close(); process.exit(fail ? 1 : 0);
})();

// 5.2: sticker ra theo sản phẩm. Tắt: thứ tự như cũ. Bật (#phstickers=on): xếp theo hàng thật, bỏ quà, có bảng số sticker.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const PRINT = `<html><head><meta charset="utf-8"></head><body><div id=app></div><script>
 const v=sessionStorage.getItem(new URLSearchParams(location.search).get('storeKey'))||''; window.print=()=>{};
 setTimeout(()=>{document.getElementById('app').innerHTML='<div class="print_group"><div class="print_head"><div>SL2612280099</div><div>Package Qty: '+v.split(',').length+'</div><div>Total Items: 999</div></div><table class="table"><thead><tr><th><div class="summary_col_header"><div>Item</div><div class="quantity">Qty</div></div></th></tr></thead><tbody><tr class="list_item"><td><div class="summary_col_item"><div>x</div><div>1</div></div></td></tr></tbody></table></div><div class="q">'+v+'</div>'},50);
</script></body></html>`;
const one = (sku, q, t) => ({ varSku: sku, inventorySku: sku, inventorySkuTitle: t || sku, quantity: q || 1 });
const GIFT = one('TNT2.2000gift', 1, 'Online Voucher'), CARD = one('thankyoucardbrand', 1, 'Card'), VOU = one('VCPH002', 1, 'Voucher');
const combo = (sku, q, parts) => ({ varSku: sku, inventorySku: sku, inventorySkuTitle: sku, quantity: q, group: 1, varSkuGroupVoList: parts.map(x => ({ varSku: x[0], varSkuTitle: x[2], num: x[1] })) });
const N = ['TNT2.20007-1', 'Natural <b>'], I = ['TNT2.20007-2', 'Ivory'];
// quà đứng trước, hai màu xen kẽ
const kinds = [
  () => [GIFT, one(N[0], 1, N[1])], () => [GIFT, one(I[0], 1, I[1])], () => [one(N[0], 1, N[1]), GIFT],
  () => [GIFT, combo('TNT2.20007-1cb2', 1, [[N[0], 2, N[1]]])], () => [one('tnt2.20007-2', 1, I[1]), CARD, VOU]];
const db = {}, tr = i => 'JT' + (1000000000 + i);
for (let i = 0; i < 25; i++) db[tr(i)] = { id: 1000 + i, orderItemList: kinds[i % 5]() };
db[tr(25)] = { id: 1025, orderItemList: [GIFT, one('ZZ', 1, 'Zebra')] };
db[tr(26)] = { id: 1026, orderItemList: [GIFT, one('AA', 1, 'Apple')] };
db[tr(27)] = { id: 1027, orderItemList: [GIFT, one(N[0], 1, N[1]), one(I[0], 1, I[1])] };
db[tr(28)] = { id: 1028, orderItemList: [GIFT] };
db[tr(29)] = { id: 1029, orderItemList: [GIFT, one(N[0], 5, N[1])] };
for (const t in db) Object.assign(db[t], { trackingNo: t, state: 'processing' });
const row = (t, l) => { const c = Array(22).fill(''); c[0] = t; c[21] = l; return c.join('\t'); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0; const writes = [];
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (/\/api\//.test(u)) {
      if (!/pageList/.test(u)) { writes.push(u); return r.fulfill({ contentType: 'application/json', body: '{"code":0}' }); }
      const rows = JSON.parse(r.request().postData()).searchContent.split(',').map(t => db[t]).filter(Boolean);
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ code: 0, data: { page: { totalSize: rows.length, rows } } }) });
    }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: /summaryList/.test(u) ? PRINT : '<html><body>Orders</body></html>' });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: SRC });
  const URL = 'https://www.bigseller.com/web/order/index.htm';
  await p.goto(URL); await p.waitForTimeout(300);
  const print = async () => {
    await p.evaluate(() => { document.querySelector('[data-bssg="sl-box"]').style.display = 'block'; });
    await p.evaluate(t => { const d = new DataTransfer(); d.setData('text/plain', t); document.querySelector('[data-sl="txt"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, Object.keys(db).map(t => row(t, 'SL-1228-9')).join('\n'));
    await p.click('[data-sl="print"]'); await p.waitForSelector('[data-sl="go-todo"]');
    const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-sl="go-todo"]')]);
    await w.waitForSelector('[data-bssg="sl-stamp"]'); await w.waitForTimeout(700); return w;
  };
  const ids = w => w.$eval('.q', e => e.textContent.split(',').map(Number));
  let w = await print(), a = await ids(w);
  check('tắt: thứ tự như cũ, không có bảng, không có nút', a.length === 30 && a.every((x, i) => x === 1000 + i) && !(await w.$('[data-bssg="st-map"]')) && !(await p.$('[data-sl="scan"]')));
  await w.close();
  await p.goto(URL + '#phstickers=on'); await p.reload(); await p.waitForTimeout(400);
  await p.goto('about:blank'); await p.goto(URL + '#phstickers=on'); await p.waitForTimeout(400);
  check('link bật: có nút, dấu # được xoá', !!(await p.$('[data-sl="scan"]')) && !/phstickers/.test(p.url()));
  w = await print(); a = await ids(w);
  const name = {}; for (const t in db) { const s = {}; db[t].orderItemList.forEach(x => (x.group ? x.varSkuGroupVoList : [x]).forEach(y => { if (!/gift|card|VCPH/i.test(y.varSku)) s[y.varSku.toUpperCase()] = 1; })); name[db[t].id] = Object.keys(s).sort().join('+'); }
  const seq = a.map(x => name[x]), runs = seq.filter((x, i) => !i || x !== seq[i - 1]);
  check('đủ 30 đơn, không trùng', new Set(a).size === 30);
  check('mỗi sản phẩm một đoạn, đúng thứ tự', runs.join('|') === 'TNT2.20007-2|TNT2.20007-1|AA|ZZ|TNT2.20007-1+TNT2.20007-2|', runs.join('|'));
  check('trong nhóm: số lượng ít trước (cb2 rồi 5 cái ở cuối)', a[25] === 1029 && a.slice(20, 25).every(x => (x - 1000) % 5 === 3), a.slice(10, 26).join());
  const map = await w.$$eval('[data-bssg="st-map"] > div', e => e.slice(1).map(x => [...x.children].map(y => y.textContent).join('/')));
  check('bảng số sticker khớp', map.join(' | ') === '1-10/Ivory/10 | 11-26/Natural <b>/16 | 27-28/Other products, A to Z/2 | 29/Other orders with 2 or more products/1 | 30/No product found, read the sticker/1', map.join(' | '));
  check('nhắc cách in sticker', /Scan to Print/.test(await p.$eval('[data-sl="msg"]', e => e.textContent)));
  await w.setViewportSize({ width: 384, height: 576 }); await w.emulateMedia({ media: 'print' }); await w.screenshot({ path: '/tmp/st.png' });
  await w.close();
  await p.goto('about:blank'); await p.goto(URL + '#phstickers=off'); await p.waitForTimeout(400);
  w = await print(); a = await ids(w);
  check('link tắt: về như cũ', a.every((x, i) => x === 1000 + i) && !(await p.$('[data-sl="scan"]')) && !(await w.$('[data-bssg="st-map"]')));
  // ST.plan: phần in sticker dùng, máy đang TẮT vẫn chạy
  const plan = list => p.evaluate(l => window.__bssgST.plan(l), list.map((x, i) => ({ id: 500 + i, orderItemList: x })));
  const free = (sku, t) => ({ ...one(sku, 1, t), amount: 0 }), rep = (n, f) => Array.from({ length: n }, f);
  const V1 = () => [GIFT, one('TNT2.20007-1', 1, 'VELLIA Foundation - Natural')], V2 = () => [one('TNT2.20007-2', 1, 'VELLIA Foundation - Ivory')];
  check('6 mã anh duyệt đều được bỏ qua', (await plan([[one('test', 1, 'testtt'), one('thankyoucardbrand', 1, 'Thank You!'), one('VCPH001'), one('VCPH002'), one('VCPH003'), GIFT, one('A1', 1, 'Apple')]])).map[0][2] === 'Other products, A to Z');
  const HOE = () => [one('L2TGD0445', 1, 'Garden Hoe')], RAKE = () => [one('L2TGD0424-1', 1, 'Garden Rake'), one('L2TGD0445', 1, 'Garden Hoe')];
  const ICE = () => [one('TNT2.20009-1', 1, 'Strawberry Ice Cream'), free('TNT2.200010', 'Hair Remove Spatula')];
  const mix = [].concat(...rep(4, () => [RAKE(), V1(), ICE(), HOE(), V2()]), [[one('L2TGD0256-3', 1, 'Round Plastic - 1000ml')], [one('L2TGD0256-1', 1, 'Round Plastic - 500ml')], [one('L2TGD0256-5', 1, 'Round Plastic - 2000ml')], [one('X1', 1, 'Apple')], [one('X1', 1, 'Apple'), one('X2', 1, 'Pear')], [GIFT]]);
  let r = await plan(mix);
  check('họ A→Z, màu cùng họ cạnh nhau, mix cuối, quà giá 0 vẫn là sản phẩm', r.map.map(x => x[0] + '-' + x[1] + ' ' + x[2]).join(' | ') ===
    '1-4 Garden Hoe | 5-5 Round Plastic - 500ml | 6-6 Round Plastic - 1000ml | 7-7 Round Plastic - 2000ml | 8-11 VELLIA Foundation - Ivory | 12-15 VELLIA Foundation - Natural | 16-16 Other products, A to Z | 17-20 Garden Hoe + Garden Rake | 21-24 Hair Remove Spatula + Strawberry Ice Cream | 25-25 Other orders with 2 or more products | 26-26 No product found, read the sticker', r.map.map(x => x[0] + '-' + x[1] + ' ' + x[2]).join(' | '));
  check('vạch xé = sticker cuối mỗi tập', r.cuts.join() === r.map.map(x => r.ids[x[1] - 1]).join() && r.cuts.length === r.map.length, r.cuts.join());
  check('không mất, không trùng đơn', r.ids.length === mix.length && new Set(r.ids).size === mix.length);
  r = await plan([].concat(...rep(40, (_, i) => rep(3 + (i > 19), () => [one('P' + i, 1, 'Product ' + i)]))));
  check('quá nhiều sản phẩm: tối đa 24 tập, đủ đơn', r.map.length <= 24 && r.ids.length === 140 && r.cuts.length === r.map.length, r.map.length);
  r = await p.evaluate(() => { const o = { id: 7, orderItemList: [] }; return [window.__bssgST.plan([]), window.__bssgST.plan([o, o])]; });
  check('danh sách rỗng, đơn trùng', !r[0].ids.length && !r[0].cuts.length && r[1].ids.join() === '7' && r[1].cuts.join() === '7');
  check('không gửi lệnh nào làm đổi đơn', writes.length === 0, writes.join());
  check('không lỗi trang', errs === 0);
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'PASS ALL'); process.exit(fail ? 1 : 0);
})();

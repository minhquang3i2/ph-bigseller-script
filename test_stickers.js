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
  check('mỗi sản phẩm một đoạn, đúng thứ tự', runs.join('|') === 'TNT2.20007-1|TNT2.20007-2|AA|ZZ|TNT2.20007-1+TNT2.20007-2|', runs.join('|'));
  check('trong nhóm: số lượng ít trước (cb2 rồi 5 cái ở cuối)', a[15] === 1029 && a.slice(10, 15).every(x => (x - 1000) % 5 === 3), a.slice(0, 16).join());
  const map = await w.$$eval('[data-bssg="st-map"] > div', e => e.slice(1).map(x => [...x.children].map(y => y.textContent).join('/')));
  check('bảng số sticker khớp', map.join(' | ') === '1-16/Natural <b>/16 | 17-26/Ivory/10 | 27-28/Other products, A to Z/2 | 29/Other orders with 2 or more products/1 | 30/No product found, read the sticker/1', map.join(' | '));
  check('nhắc cách in sticker', /Scan to Print/.test(await p.$eval('[data-sl="msg"]', e => e.textContent)));
  await w.setViewportSize({ width: 384, height: 576 }); await w.emulateMedia({ media: 'print' }); await w.screenshot({ path: '/tmp/st.png' });
  await w.close();
  await p.goto('about:blank'); await p.goto(URL + '#phstickers=off'); await p.waitForTimeout(400);
  w = await print(); a = await ids(w);
  check('link tắt: về như cũ', a.every((x, i) => x === 1000 + i) && !(await p.$('[data-sl="scan"]')) && !(await w.$('[data-bssg="st-map"]')));
  check('không gửi lệnh nào làm đổi đơn', writes.length === 0, writes.join());
  check('không lỗi trang', errs === 0);
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'PASS ALL'); process.exit(fail ? 1 : 0);
})();

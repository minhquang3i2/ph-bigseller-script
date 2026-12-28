// 5.0: nút Lists (thử). BigSeller giả: đọc đơn, ghi ghi chú, đọc lại; không được gửi lệnh ghi nào khác ngoài ghi chú.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ORDER = '<html><head><meta charset="utf-8"></head><body><div id=app>Orders</div></body></html>';
const PRINT = `<html><head><meta charset="utf-8"></head><body><div id=app></div><script>
 const k=new URLSearchParams(location.search).get('storeKey'), v=sessionStorage.getItem(k)||''; window.print=()=>{window.__printed=1}; const n=v.split(',').length;
 setTimeout(()=>{document.getElementById('app').innerHTML='<div class="print_group pick_list"><div class="print_head"><div><h1>Summary List</h1><div>SL2612280099</div></div><div>Package Qty: '+n+'</div><div>Total Items: '+n+' </div><div class="q list_item">'+v+'</div></div></div>'},200);
</script></body></html>`;
let db = {}, writes = [], mode = '', other = [];
const add = (id, sku, o) => { db[id] = Object.assign({ id, trackingNo: 'JT' + (1e9 + id), packageNo: 'BS' + id, itemTotalNum: 1, warehouseId: 22168, state: 'processing', printLabelMark: 0, printNum: 0, shippingCarrierName: 'Shopee-PH-SPX Express',
  labelList: [], orderRemarksList: [], orderItemList: [{ varSku: sku, inventorySku: sku, quantity: 1, group: false }] }, o); };
const note = r => (r.orderRemarksList[0] || {}).content || '';
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  let errs = 0, fail = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + JSON.stringify(x).slice(0, 220) : '')); if (!ok) fail++; };
  await ctx.route('**/*', r => {
    const u = r.request().url(), body = r.request().postData() || '', J = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (/pageList/.test(u)) {
      const q = JSON.parse(body); let rows = Object.values(db);
      if (q.searchContent) { const w = q.searchContent.split(','); rows = rows.filter(x => w.includes(x.trackingNo)); }
      else rows = rows.filter(x => x.state === 'processing' && x.warehouseId === q.warehouseIdList[0] && x.printLabelMark === q.printLabelMark);
      return J({ code: 0, data: { page: { totalSize: rows.length, rows: rows.slice((q.pageNo - 1) * q.pageSize, q.pageNo * q.pageSize) } } });
    }
    if (/sign\/batchEdit\/remark/.test(u)) {
      const a = JSON.parse(body); writes.push(a);
      if (mode === 'fail') return J({ code: 1, msg: 'too frequent' });
      a.forEach((x, i) => { if (mode === 'part' && i >= 8) return; db[x.orderId].orderRemarksList = [{ remaType: 2, content: x.content }]; });
      return J({ code: 0, msg: 'Successfully' });
    }
    if (/\/api\//.test(u)) { other.push(u); return J({ code: 0 }); }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: /summaryList/.test(u) ? PRINT : ORDER });
  });
  const open = async pc => { const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); }); await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8') });
    await p.goto('https://www.bigseller.com/web/order/index.htm?status=processing' + (pc ? '#phlists=' + pc : '')); await p.waitForTimeout(300);
    await p.evaluate(() => { __bssgMP.LOOKUP_PAUSE_MS = 5; __bssgLT.PAUSE_MS = 5; __bssgLT.READBACK_MS = 5; }); return p; };
  const q = k => `[data-lt="${k}"]`, idle = p => p.waitForFunction(() => !document.querySelector('[data-lt="make"]').disabled), msg = p => p.textContent(q('msg'));

  let p = await open(''); check('mặc định ẩn', await p.locator('[data-bssg="lt-btn"]').count() === 0); await p.close();

  for (let i = 0; i < 130; i++) add(i + 1, 'A-1');
  for (let i = 0; i < 70; i++) add(200 + i, 'B-1');
  for (let i = 0; i < 40; i++) add(400 + i, 'MIX-' + (i < 10 ? '0' : '') + i);
  for (let i = 0; i < 40; i++) add(500 + i, 'MIX-' + i, { shippingCarrierName: 'TikTok-PH-J&T Express' });
  for (let i = 0; i < 5; i++) add(600 + i, 'A-1', { labelList: [{ title: 'BULK ORDER 2' }] });
  add(700, 'A-1', { printLabelMark: 1, printNum: 1 }); add(701, 'A-1', { warehouseId: 57274 }); add(702, 'A-1', { inCancel: 'x' });
  add(703, 'A-1', { orderRemarksList: [{ remaType: 2, content: 'fragile' }] });
  p = await open('a'); await p.click('[data-bssg="lt-btn"]');
  check('không để chữ máy trên địa chỉ', !(await p.url()).includes('phlists'));
  await p.fill(q('max'), '50'); await p.click(q('make')); await idle(p);
  const names = () => { const o = {}; Object.values(db).forEach(r => { const n = note(r); if (n) (o[n] = o[n] || []).push(r); }); return o; };
  let L = names(); delete L.fragile; const mk = await msg(p);
  check('chia xong', /^Done\. 4 lists/.test(mk), mk);
  check('list lẫn nhiều hàng được để lại (không phải J&T)', /40 mixed orders wait|\d+ mixed orders wait/.test(mk) && !note(db[439]));
  check('J&T vẫn chia dù lẫn nhiều hàng, không trộn hãng', Object.values(L).some(a => a.length === 40 && a.every(r => /J&T/.test(r.shippingCarrierName))));
  check('đơn BULK đi riêng', Object.values(L).some(a => a.length === 5 && a.every(r => r.labelList.length)));
  check('không đụng đơn đã in, kho khác, xin huỷ, ghi chú khác', !note(db[700]) && !note(db[701]) && !note(db[702]) && note(db[703]) === 'fragile');
  check('mỗi list tối đa 100', Object.values(L).every(a => a.length <= 100), Object.entries(L).map(([k, a]) => [k, a.length]));
  check('list ít sản phẩm có số nhỏ', L[Object.keys(L).sort()[0]] && new Set(L[Object.keys(L).sort()[0]].map(r => r.orderItemList[0].varSku)).size === 1);
  check('chừa chỗ báo lý do', /Cancel requested: 1\. Has another note: 1|Has another note: 1/.test(await p.textContent(q('left'))), await p.textContent(q('left')));
  await p.click(q('make')); await idle(p);
  check('đợt sau không để lại lần hai', /^Done\. 1 lists/.test(await msg(p)) && !!note(db[439]), await msg(p));
  await p.click(q('make')); await idle(p); check('hết đơn thì không ghi gì', /No new orders/.test(await msg(p)));

  // Giao list
  const first = await p.inputValue(q('list')), n1 = Object.values(db).filter(r => note(r) === first); n1[0].state = 'canceled';
  await p.click(q('give')); check('bắt buộc có packer', /Choose the packer/.test(await msg(p)));
  await p.fill(q('packer'), 'Ana | X'); await p.fill(q('picker'), 'Ben');
  let [w] = await Promise.all([ctx.waitForEvent('page'), p.click(q('give'))]); await idle(p); await w.waitForSelector('[data-bssg="sl-stamp"]');
  const want = first + ' | Packer: Ana X | Picker: Ben';
  check('tên lên đủ đơn, bỏ đơn huỷ', n1.slice(1).every(r => note(r) === want) && note(n1[0]) === first, await msg(p));
  await w.waitForFunction(() => window.__printed, null, { timeout: 8000 }).catch(async () => console.log('DBG', await w.evaluate(() => document.body.innerText.slice(0, 600)), '|', await p.evaluate(() => document.querySelector('[data-sl="msg"]').textContent))); const st = await w.textContent('[data-bssg="sl-stamp"]');
  check('tờ in có tên packer, picker, đơn bỏ ra', /Ana X/.test(st) && /Ben/.test(st) && st.includes(n1[0].trackingNo) && !/Pickup file/.test(st), st);
  check('tờ in ghi đúng số đơn', /Orders: ?\n?99 of 100/.test(st) && !/STOP/.test(st)); check('tờ in đúng đơn', (await w.textContent('.q')).split(',').length === n1.length - 1); await w.close();
  await p.click(q('copy')); await p.waitForTimeout(100);
  check('copy mã vận đơn', (await p.evaluate(() => navigator.clipboard.readText())).split('\n').length === n1.length - 1);
  await p.reload(); await p.waitForTimeout(300); await p.evaluate(() => { __bssgMP.LOOKUP_PAUSE_MS = 5; __bssgLT.PAUSE_MS = 5; __bssgLT.READBACK_MS = 5; }); await p.click('[data-bssg="lt-btn"]');
  check('trang tự F5 vẫn copy được mã', await p.locator(q('copy')).isVisible()); await p.click(q('read')); await idle(p);
  check('list đã giao không còn trong hàng chờ', (await p.inputValue(q('list'))) !== first);

  // Máy khác vừa giao trước
  const s2 = await p.inputValue(q('list')), n2 = Object.values(db).filter(r => note(r) === s2); n2[3].orderRemarksList[0].content = s2 + ' | Packer: Zoe | Picker: ';
  let nw = writes.length; await p.fill(q('packer'), 'Ana'); await p.click(q('give')); await idle(p);
  check('đã giao cho người khác thì dừng, không ghi', /already given to Zoe/.test(await msg(p)) && writes.length === nw, await msg(p));
  n2[3].orderRemarksList[0].content = s2;
  // BigSeller báo xong nhưng mới ghi 8 đơn
  const s3 = Object.keys(L).sort()[2], n3 = Object.values(db).filter(r => note(r) === s3); await p.selectOption(q('list'), s3);
  mode = 'part'; await p.fill(q('packer'), 'Ana'); await p.click(q('give')); await idle(p); await p.waitForTimeout(200);
  check('ghi thiếu thì không in', /saved on 8 of \d+ orders[\s\S]*Not printed/.test(await msg(p)) && ctx.pages().length === 1, await msg(p));
  mode = ''; n3.forEach(r => { r.orderRemarksList[0].content = s3; });
  mode = 'fail'; await p.selectOption(q('list'), s3); await p.fill(q('packer'), 'Ana'); await p.click(q('give')); await idle(p);
  check('BigSeller lỗi thì không in, nêu lỗi', /saved on 0 of[\s\S]*too frequent/.test(await msg(p)), await msg(p)); mode = '';
  { await p.selectOption(q('list'), s3); await p.fill(q('packer'), 'Solo'); await p.fill(q('picker'), ''); const [w9] = await Promise.all([ctx.waitForEvent('page'), p.click(q('give'))]); await idle(p); await w9.waitForSelector('[data-bssg="sl-stamp"]'); await w9.waitForTimeout(700); await w9.close();
    check('chưa có picker vẫn giao được', n3.every(r => note(r) === s3 + ' | Packer: Solo'), await msg(p)); }
  // F5: đọc lại từ BigSeller
  await p.close(); p = await open(''); await p.click('[data-bssg="lt-btn"]'); await p.click(q('read')); await idle(p);
  const opts = await p.locator(q('list') + ' option').allTextContents();
  check('F5 vẫn còn list chờ', opts.some(o => o.startsWith(s2)) && !opts.some(o => o.startsWith(first)), opts.length);
  check('hiện list đã giao mà chưa in tem', (await p.textContent(q('given'))).includes(first));
  // Mất bộ nhớ máy: không trùng tên
  await p.evaluate(() => localStorage.removeItem('bssg_lt_seq')); for (let i = 0; i < 3; i++) add(900 + i, 'C-1');
  await p.click(q('make')); await idle(p); check('mất bộ nhớ không trùng tên list', !L[note(db[900])] && /-A\d{2,4}$/.test(note(db[900])), note(db[900]));
  // Ghi thiếu lúc chia
  for (let i = 0; i < 30; i++) add(950 + i, 'D-1'); mode = 'part'; await p.click(q('make')); await idle(p); mode = '';
  check('ghi thiếu lúc chia thì dừng và nói rõ', /STOPPED[\s\S]*22 of 30/.test(await msg(p)), await msg(p));
  check('chỉ gửi lệnh ghi ghi chú, không lệnh ghi nào khác', other.length === 0, other);
  check('chỉ ghi loại ghi chú xuất hàng', writes.flat().every(x => x.remarkType === 2 && x.orderId && x.packageNo && x.orderItemList));
  await p.click(q('make')); await idle(p); await p.screenshot({ path: '/tmp/lists.png' });
  await p.goto('https://www.bigseller.com/web/order/index.htm#phlists=off'); await p.waitForTimeout(300); check('tắt được', await p.locator('[data-bssg="lt-btn"]').count() === 0);
  check('không lỗi trang', errs === 0); await b.close(); console.log(fail ? fail + ' FAIL' : 'ALL PASS'); process.exit(fail ? 1 : 0);
})();

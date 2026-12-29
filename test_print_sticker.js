// 5.3: Print sticker. Plugin in và BigSeller đều là giả, không in thật.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const two = x => String(x).padStart(2, '0'), D = new Date(), day = d => { const x = new Date(D.getFullYear(), D.getMonth(), D.getDate() + d); return two(x.getMonth() + 1) + two(x.getDate()); };
const T = day(0), Y = day(-1);
const db = {}, tr = i => 'JT' + (1000000000 + i);
for (let i = 0; i < 40; i++) db[1000 + i] = { id: 1000 + i, trackingNo: tr(i), platformOrderId: 'OD' + i, state: 'processing', orderItemList: [{ varSku: i % 2 ? 'B' : 'A', inventorySku: i % 2 ? 'B' : 'A', inventorySkuTitle: 'x', quantity: 1 }] };
const range = (a, b) => Array.from({ length: b - a }, (_, i) => 1000 + a + i);
const byGoods = (a, b) => { const g = [0, 1].map(k => range(a, b).filter(i => i % 2 === k)); return (g[1].length > g[0].length && g[1].length > 2 ? [g[1], g[0]] : g).flat().join(); };
const SLS = { SL2612280001: range(0, 5).reverse(), SL2612280002: range(5, 10), SL2612280003: range(10, 15) };
// PDF nhỏ giống kiểu iText: mỗi trang một chữ, nén Flate.
const zlib = require('zlib'), pdf = texts => {
  const o = [], add = (h, d) => { o.push(d ? Buffer.concat([Buffer.from(`${o.length + 1} 0 obj\n<<${h}/Length ${d.length}>>stream\n`), d, Buffer.from('\nendstream\nendobj\n')]) : Buffer.from(`${o.length + 1} 0 obj\n<<${h}>>\nendobj\n`)); };
  add('/Type/Catalog/Pages 2 0 R'); add(`/Type/Pages/Count ${texts.length}/Kids[${texts.map((_, i) => 4 + i * 2 + ' 0 R').join(' ')}]`); add('/Type/Font/Subtype/Type1/BaseFont/Helvetica');
  texts.forEach((t, i) => { add(`/Type/Page/Parent 2 0 R/Resources<</Font<</F1 3 0 R>>>>/Contents ${5 + i * 2} 0 R`); add('/Filter/FlateDecode', zlib.deflateSync(Buffer.from(`BT /F1 9 Tf (${t}) Tj ET`))); });
  return Buffer.concat([Buffer.from('%PDF-1.4\n'), ...o]);
}, W = { calls: [], by: {}, two: 0, blind: 0, fail: 0, busy: 0, held: {}, n: 0 };
const printed = new Set(), row = (t, l) => { const c = Array(22).fill(''); c[0] = t; c[21] = l; return c.join('\t'); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(); let fail = 0, errs = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  — ' + x : '')); if (!ok) fail++; };
  let logs = 0; const jobs = [], marks = [], bad = [], P = { on: true, busy: false, printer: 'P1', failAt: 0, dropAt: 0, stuck: 0, logFail: 0, noMark: false, ver: '1.2.6.3', other: 0 };
  const H = { on: false, jobs: {}, seq: [], live: 0, max: 0, err: '', lost: 0 };
  await ctx.route('**/*', r => {
    if (/localhost:21420/.test(r.request().url())) {
      if (!H.on) return r.abort();
      const u = new URL(r.request().url()), R = o => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(o) });
      if (u.pathname === '/ping') return R(Object.assign({ ok: true, version: '1.0', printers: H.pdf ? [{ name: 'P1' }, { name: 'P2' }, { name: 'P3' }] : [] }, H.pdf ? { pdf: true } : {}, H.auto === undefined ? {} : { autostart: H.auto }));
      if (u.pathname === '/autostart') { if (H.autoErr) return R({ ok: false, error: H.autoErr }); H.auto = JSON.parse(r.request().postData()).on; return R({ ok: true, autostart: H.auto }); }
      if (u.pathname === '/pdf') { const id = 'pdf' + (++W.n); W.held[id] = r.request().postDataBuffer().toString('latin1'); return R({ ok: true, id }); }
      if (u.pathname === '/print') {
        const j = JSON.parse(r.request().postData());
        if (!H.jobs[j.id]) { H.jobs[j.id] = { state: 'printing', done: 0, pages: j.orders.length }; H.seq.push(j); H.live++; H.max = Math.max(H.max, H.live); setTimeout(() => { H.live--; Object.assign(H.jobs[j.id], H.err ? { state: 'error', done: 2, error: H.err } : { state: 'done' }); }, 600); }
        if (H.lost-- > 0) return r.abort(); return R({ ok: true });
      }
      return R(Object.assign({ ok: true }, H.jobs[u.searchParams.get('id')]));
    }
    if (/script\.google\.com/.test(r.request().url())) {
      const j = JSON.parse(r.request().postData()), ids = range(32, 35).map(i => tr(i - 1000));
      return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(j.list ? { ok: true, file: 'F', orders: ids.map(t => [t]) } : { ok: true, file: 'F', lists: { ['SL-' + T + '-55']: ids.join() }, people: { ['SL-' + T + '-55']: ['ANA', 'BEN'] } }) });
    }
    const u = r.request().url(), q = new URLSearchParams(r.request().postData() || ''), J = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (/b1\.bigseller\.pro/.test(u)) { const ids = W.by[/(\d+)\.pdf/.exec(u)[1]]; return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/pdf', body: pdf(ids.flatMap(i => [W.blind === i ? 'no text' : 'Order ' + db[i].platformOrderId + 'X' + db[i].trackingNo, ...(W.two === i ? ['page two'] : [])])) }); }
    if (/abel\/many/.test(u)) { const B = JSON.parse(r.request().postData()); if (W.busy-- > 0) return J({ code: -1, msg: 'The request is too frequent. Please try again later' }); const ids = B.orderIds.map(Number); W.calls.push(ids); W.by[B.mark] = ids; return J({ code: 0 }); }
    if (/getOrderPrintProgress/.test(u)) { const m = new URL(u).searchParams.get('mark'); return J({ code: 0, data: W.by[m].includes(W.fail) ? { code: 200, status: 'build_failed', error: 'no label' } : { code: 200, status: 'upload_completed', fileUrl: 'http://b1.bigseller.pro/x/' + m + '.pdf' } }); }
    if (/getPuidNew/.test(u)) return J({ code: 0, data: { encryptId: 'e', uid: 1 } });
    if (/orderByPackingListNo/.test(u)) return J({ code: 0, data: (SLS[q.get('packingListNo')] || []).map(i => db[i]) });
    if (/beforeCheck/.test(u)) return J({ code: 0, data: { allList: q.get('orderIdList').split(',').map(Number).sort().map(i => ({ orderId: i, trackingNo: db[i].trackingNo, supportPrint: db[i].state === 'processing' && !db[i].why, reason: db[i].why || '', printed: true, platformOrderId: db[i].platformOrderId, platform: i % 3 ? 'tiktok' : 'shopee', shippingCarrierName: 'JT', templateType: 'self' })) } });
    if (/operate\/log/.test(u)) {
      const id = +new URL(u).searchParams.get('id'); logs++; if (r.request().headers().language !== 'en_US') bad.push('log không tiếng Anh'); if (P.logFail-- > 0) return J({ code: -1, msg: P.logMsg || 'busy' });
      if (P.noLog === id) return J({ code: 0, data: [] });
      const L = [{ contentKey: 'Print Summary List', operateDate: '28/12/2026 23:02:06', userName: 'admin@1' }, { contentKey: 'Mark as shipping label printed successfully', operateDate: '28/12/2026 22:23:27', userName: 'admin@1' }];
      if (printed.has(id)) L.unshift({ contentKey: 'Auto mark as shipping label printed successfully', operateDate: id % 2 ? '28 Dec 2026 23:56:27' : '28 Dec 2026 23:50:01', userName: 'printer_a@5XK1' });
      return J({ code: 0, data: [{ orderId: id, orderStatus: 'x', logs: L }] });
    }
    if (/confirmLabelPrint/.test(u)) { marks.push(q.get('markCode') + ':' + q.get('orderIds')); return J({ code: 0 }); }
    if (/pageList/.test(u)) { const B = JSON.parse(r.request().postData()), w = B.searchContent.split(','), rows = Object.values(db).filter(x => w.includes(B.searchType === 'orderNo' ? x.platformOrderId : x.trackingNo)).map(x => Object.assign({ printNum: printed.has(x.id) ? 2 : 1 }, x)); return J({ code: 0, data: { page: { totalSize: rows.length, rows } } }); }
    if (/\/api\//.test(u)) { bad.push(u); return J({ code: 0 }); }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html><body>Orders</body></html>' });
  });
  await ctx.routeWebSocket('ws://localhost:21319', ws => {
    if (!P.on) { ws.close(); return; }
    const S = o => ws.send(JSON.stringify(o));
    ws.onMessage(m => {
      m = JSON.parse(m);
      if (m.method === 'getPrinter') S({ method: 'getPrinterResponse', code: 'SUCCESS', data: ['P1', 'P2', 'P3', 'Batch Export'], message: P.printer });
      if (m.method === 'getVersion') S({ method: 'getVersion', code: 'SUCCESS', data: P.ver });
      if (m.method === 'changePrinter') { if (P.stuck > 0 && m.params[0] !== 'Batch Export') P.stuck--; else P.printer = m.params[0]; S({ method: 'changePrinterResponse', code: 'SUCCESS' }); }
      if (m.method !== 'scanPrint') return;
      if (P.busy || P.other > 0) { P.other--; S({ method: 'print', code: 'FAIL', message: 'The current client is under printing, please wait until printing is complete!' }); return; }
      const l = m.params[0].orderList, job = { printer: P.printer, ids: l.map(x => x.orderId) }; jobs.push(job); P.busy = true; let ok = 0, err = 0; const got = [];
      S({ method: 'scanPrint', code: 'SUCCESS' });
      const t = setInterval(() => {
        if (P.dropAt && ok + 1 === P.dropAt) { clearInterval(t); P.busy = false; P.dropAt = 0; ws.close(); return; }
        if (P.failAt && ok + 1 === P.failAt) { err++; P.failAt = 0; } else { const o = l[ok + err].orderId; printed.add(o); got.push({ orderId: o, markSuccess: !P.noMark, localFile: 'D:\\BigSeller Print Plugin\\temp\\' + o + '.pdf' }); ok++; }
        const end = ok + err === l.length; if (end) { clearInterval(t); P.busy = false; }
        S({ method: 'printProcess', code: 'SUCCESS', data: { printing: l, printSuccess: got.slice(), printError: [], printSuccessCount: ok, printErrorCount: err, printCount: l.length } });
      }, 15);
    });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs++; console.log('ERR', e.message); });
  await p.addInitScript({ content: SRC }); await p.addInitScript(() => { Object.assign(window.__bssgPS, { BUSY_EVERY_MS: 40, BACK_MS: 30, LOG_WAIT_MS: 10, POLL_MS: 30, TITLE_WAIT_MS: 5 }); window.__bssgMP.LOOKUP_PAUSE_MS = 5; });
  await p.goto('https://www.bigseller.com/web/order/index.htm'); await p.waitForTimeout(300);
  await p.evaluate(t => { const d = new DataTransfer(); d.setData('text/plain', t); document.querySelector('[data-sl="txt"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); },
    [...range(0, 5).map(i => row(tr(i - 1000), `SL-${T}-1`)), ...range(15, 20).map(i => row(tr(i - 1000), `SL-${T}-2`)), ...range(20, 24).map(i => row(tr(i - 1000), `SL-LATE-${T}-02`)), ...range(24, 28).map(i => row(tr(i - 1000), `SL-${Y}-7`)), ...range(28, 32).map(i => row(tr(i - 1000), `SL-${Y}-2`))].join('\n'));
  await p.evaluate(() => localStorage.setItem('bssg_sl_log_v1', JSON.stringify([{ list: 'SL-X-9', bs: 'SL2612280002' }])));
  await p.click('[data-bssg="ps-btn"]'); await p.waitForFunction(() => document.querySelectorAll('[data-ps="p0"] option').length === 4);
  let cur = 0; const box = () => `[data-ps-slot="${cur}"] input`;
  const scan = async t => { await p.click(box()); await p.keyboard.type(t); await p.keyboard.press('Enter'); };
  const enter = async () => { await p.click(box()); await p.keyboard.press('Enter'); await idle(); };
  const idle = async () => { await p.waitForTimeout(30); await p.waitForFunction(() => !document.querySelector('[data-ps-state="wait"],[data-ps-state="run"],[data-ps-state="look"]'), null, { timeout: 15000 }); };
  const top = () => p.$$eval('[data-ps-id]', a => a.sort((x, y) => y.getAttribute('data-ps-id') - x.getAttribute('data-ps-id'))[0]).then(() => p.evaluate(() => { const e = [...document.querySelectorAll('[data-ps-id]')].sort((x, y) => y.getAttribute('data-ps-id') - x.getAttribute('data-ps-id'))[0]; return e.getAttribute('data-ps-state') + '|' + e.textContent; }));
  const btn = async t => { await p.click(`[data-ps="jobs"] button:has-text("${t}")`); await idle(); };
  check('chưa cài máy in → không có khung, mở sẵn phần cài', !(await p.$('[data-ps-slot]')) && await p.isVisible('[data-ps="p0"]'));
  await p.selectOption('[data-ps="p0"]', 'P2'); await p.click('[data-ps-slot="0"] input');
  await scan('sl2612280001'); await idle();
  check('quét một cái là in, hàng giống nhau liền nhau, đúng máy', jobs.length === 1 && jobs[0].printer === 'P2' && jobs[0].ids.join() === '1004,1002,1000,1003,1001', JSON.stringify(jobs));
  check('đã Mark printed lúc upload → vẫn in, không hỏi; plugin tự đánh dấu nên không đánh dấu thêm', !marks.length && (await top()).startsWith(`ok|✓ SL-${T}-1`), await top());
  check('ô quét trống, vẫn đang chọn', await p.$eval('[data-ps-slot="0"] input', e => e.value === '' && document.activeElement === e));
  await scan('SL2612280001'); await idle();
  check('quét lại → dừng', jobs.length === 1 && /^stop.*ALREADY PRINTED: all 5 stickers. Last: 28 Dec 2026 23:56 by printer_a. On this computer: Printer 1, /.test(await top()), await top());
  await btn('Print all 5 again'); check('bấm in lại → in đủ', jobs.length === 2 && jobs[1].ids.length === 5);
  // ba list, ba máy in, lúc plugin còn đang bận list của tab khác
  P.other = 3; printed.clear(); jobs.length = 0;
  await p.selectOption('[data-ps="p1"]', 'P2'); check('một máy in không chọn hai lần', /already Printer 1/.test(await p.textContent('[data-ps="msg"]')) && !(await p.$('[data-ps-slot="1"]')));
  await p.selectOption('[data-ps="p1"]', 'P1'); await p.selectOption('[data-ps="p2"]', 'P3'); await p.evaluate(() => { document.querySelector('[data-ps="setup"]').open = false; });
  await scan('SL2612280001');
  check('nhiều máy: quét xong khung tự bỏ chọn', await p.evaluate(() => !document.activeElement.closest('[data-ps-slot]')));
  const nj = await p.$$eval('[data-ps-id]', a => a.length); await p.keyboard.type('SL2612280003'); await p.keyboard.press('Enter');
  check('quét khi chưa chọn khung → không in, nhắc', /Not printed. Click the box/.test(await p.textContent('[data-ps="msg"]')) && (await p.$$('[data-ps-id]')).length === nj);
  await p.keyboard.type('PRINTER-2'); await p.keyboard.press('Enter'); check('quét mã máy in → chọn đúng khung', await p.evaluate(() => document.activeElement.closest('[data-ps-slot]').getAttribute('data-ps-slot') === '1'));
  await p.keyboard.type('SL2612280002'); await p.keyboard.press('Enter'); await scan('SL2612280002'); check('quét trùng khi đang chờ → báo, bỏ qua', /already in line/.test(await p.textContent('[data-ps="msg"]'))); cur = 2; await scan('SL2612280003');
  await idle();
  check('xếp hàng: đủ 3 list, đúng máy, không gửi trùng', jobs.map(j => j.printer + j.ids[0]).join() === 'P21004,P11005,P31010', JSON.stringify(jobs));
  jobs.length = 0; await scan('2'); await idle();
  check('gõ số → hiện list, packer, số đơn, chưa in', !jobs.length && new RegExp('^ask.*SL-' + T + '-2.*Packer: .*5 orders. Press Enter to print').test(await top()), await top());
  await enter();
  check('gõ 2 → list 2 hôm nay (không phải LATE, không phải hôm qua)', jobs.length === 1 && jobs[0].ids.join() === byGoods(15, 20) && jobs[0].printer === 'P3', JSON.stringify(jobs) + await top());
  await scan('late 2'); await idle(); await enter(); check('gõ late 2', jobs.length === 2 && jobs[1].ids.join() === byGoods(20, 24));
  await scan('7'); await idle(); check('list hôm qua → hỏi trước', jobs.length === 2 && /not for today/.test(await top()), await top());
  await btn('Print SL-' + Y + '-7'); check('đồng ý → in', jobs.length === 3 && jobs[2].ids.join() === byGoods(24, 28));
  await scan('2'); await idle(); await scan('late 2'); await idle(); check('gõ số khác → thẻ cũ mất, Enter không in list cũ', (await p.$$('[data-ps-state="ask"]')).length === 1 && jobs.length === 3 && /LATE/.test(await top()), await top());
  await p.evaluate(() => { window.__bssgPS.IDLE_MS = 60; }); await scan('2'); await idle(); await p.waitForTimeout(150); await enter(); check('không bấm Enter thì thẻ tự mất, không in', jobs.length === 3 && !(await p.$('[data-ps-state="ask"]'))); await p.evaluate(() => { window.__bssgPS.IDLE_MS = 30000; });
  printed.clear(); await scan(Y.slice(0, 4) + '-7'); await idle(); check('gõ cả ngày → đúng list hôm qua, không hỏi lại ngày', new RegExp('^ask.*SL-' + Y + '-7').test(await top()), await top()); await enter(); check('… Enter → in', jobs.length === 4); jobs.pop();
  await scan('99'); await idle(); check('không có list', jobs.length === 3 && /List not found: 99/.test(await top()));
  await scan('SL2612289999'); await idle(); check('số SL lạ', jobs.length === 3 && /cannot find SL2612289999/.test(await top()));
  // huỷ: bỏ qua. Lý do khác: hỏi.
  printed.clear(); jobs.length = 0; db[1005].state = 'canceled';
  await scan('SL2612280002'); await idle(); check('đơn huỷ → bỏ, in phần còn lại', jobs.length === 1 && jobs[0].ids.join() === '1006,1008,1007,1009' && /List: 5 orders, 1 canceled/.test(await top()), await top());
  db[1010].why = 'No label'; await scan('SL2612280003'); await idle(); check('đơn lỗi khác → hỏi', jobs.length === 1 && /List 5 orders. 1 cannot print: 1 No label/.test(await top()), await top());
  await btn('Print the other 4'); check('đồng ý → in 4', jobs.length === 2 && jobs[1].ids.length === 4);
  // tờ thiếu đơn so với file Pickup
  printed.clear(); const keep = SLS.SL2612280001; SLS.SL2612280001 = keep.slice(1); db[1004].state = 'canceled'; jobs.length = 0; await scan('SL2612280001'); await idle();
  check('đơn huỷ trước khi in tờ → vẫn đếm đủ 5', jobs.length === 1 && jobs[0].ids.length === 4 && /List: 5 orders, 1 canceled/.test(await top()), await top());
  printed.clear(); db[1004].state = 'processing'; await scan('SL2612280001'); await idle(); check('đơn còn sống mà không có trên tờ → dừng', jobs.length === 1 && /in the Pickup file but not on this sheet/.test(await top()), await top()); SLS.SL2612280001 = keep;
  db[1003].state = 'shipped'; await scan('SL2612280001'); await idle(); check('đơn đã giao → dừng', jobs.length === 1 && /1 already shipped/.test(await top()), await top()); db[1003].state = 'processing';
  // in dở ở máy khác, và nhật ký bận
  printed.clear(); printed.add(1004); printed.add(1003); P.logFail = 2; await scan('SL2612280001'); await idle(); check('đã in dở → hỏi, có nút in phần còn lại', /ALREADY PRINTED: 2 of 5/.test(await top()), await top());
  await btn('Print only the 3 not printed'); check('in phần còn lại', jobs.length === 2 && jobs[1].ids.join() === '1002,1000,1001');
  P.logFail = 99; await scan('SL2612280001'); await idle(); check('không đọc được lịch sử → không in', jobs.length === 2 && /Cannot read the print history/.test(await top()), await top()); P.logFail = 0;
  P.logMsg = 'The request is too frequent. Please try again later'; P.logFail = 20; printed.add(1004); await scan('SL2612280001'); await idle();
  check('BigSeller khoá vì gọi dồn → chờ rồi đọc tiếp, không báo lỗi', jobs.length === 2 && /ALREADY PRINTED: /.test(await top()), await top()); P.logFail = 0; P.logMsg = '';
  P.noMark = true; printed.clear(); await scan('SL2612280001'); await idle(); check('plugin không đánh dấu được → đánh dấu hộ', marks[0] === '9:1004,1002,1000,1003,1001', marks.join()); P.noMark = false;
  // hỏng giữa chừng: không tự in lại, không đánh dấu
  printed.clear(); jobs.length = 0; marks.length = 0; P.dropAt = 3;
  await scan('SL2612280001'); await idle(); check('plugin tắt giữa chừng → dừng, không tự in lại', jobs.length === 1 && !marks.length && /closed while printing.*Printed: 2 of 5/.test(await top()), await top());
  await btn('Print only the 3 not printed'); check('in nốt 3 tem', jobs.length === 2 && jobs[1].ids.join() === '1000,1003,1001');
  printed.clear(); jobs.length = 0; P.failAt = 2; await scan('SL2612280001'); await idle(); check('một tem lỗi → dừng', /1 of 5 stickers did not print. Printed: 4 of 5/.test(await top()), await top());
  db[1010].why = ''; P.on = false; await scan('SL2612280003'); await idle(); check('plugin chưa mở', /plugin/.test(await top()) && jobs.length === 1, await top()); P.on = true;
  P.ver = '1.2.5.9'; printed.clear(); await scan('SL2612280003'); await idle(); check('plugin cũ', /too old/.test(await top()) && jobs.length === 1, await top()); P.ver = '1.2.6.3';
  // sticker tiêu đề
  await p.evaluate(() => { window.__t = 0; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.id === 'bssg-ps-title') n.contentWindow.print = () => { window.__t++; }; }))).observe(document.body, { childList: true }); });
  await p.evaluate(() => { document.querySelector('[data-ps="setup"]').open = true; }); await p.click('[data-ps="title"]'); printed.clear(); jobs.length = 0;
  await scan('SL2612280001'); await idle(); await p.waitForTimeout(100); await p.waitForFunction(() => document.getElementById('bssg-ps-title'));
  const h = await p.evaluate(() => document.getElementById('bssg-ps-title') && document.getElementById('bssg-ps-title').contentDocument.documentElement.outerHTML);
  check('sticker tiêu đề: tên, số tem, mã', !!h && h.includes(T) && /5 stickers/.test(h) && h.includes('SL2612280001'));
  const w = await ctx.newPage(); await w.setContent(h); await w.setViewportSize({ width: 384, height: 576 }); await w.screenshot({ path: '/tmp/ps_title.png' });
  check('vừa đúng 1 tem', (await w.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g).length === 1);
  check('mã QR không bị cắt', await w.evaluate(() => { const s = document.querySelector('svg').getBoundingClientRect(), d = document.body.firstElementChild.getBoundingClientRect(); return s.height > 90 && s.bottom < d.bottom - 10; }));
  await w.screenshot({ path: '/tmp/ps_title.png' }); await w.close();
  await p.screenshot({ path: '/tmp/ps.png' });
  // có print-helper: plugin xuất PDF từng list, ba máy in chạy cùng lúc
  P.stuck = 2; H.on = true; printed.clear(); jobs.length = 0; marks.length = 0; db[1005].state = 'processing';
  for (const [sl, pr] of [['SL2612280001', 1], ['SL2612280002', 0], ['SL2612280003', 2]]) { cur = pr; await scan(sl); }
  await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector('[data-ps="setup"]').open = false; }); await p.click('[data-ps-slot="1"] input'); await p.screenshot({ path: '/tmp/ps3.png' });
  await idle();
  check('helper: plugin chỉ xuất PDF, 3 list ra 3 máy', jobs.length === 3 && jobs.every(j => j.printer === 'Batch Export') && H.seq.map(j => j.printer + j.orders.length).join() === 'P15,P25,P35', JSON.stringify(H.seq.map(j => [j.printer, j.name, j.orders.length])));
  check('helper: có chỗ cài plugin', H.seq.every(j => /batch|temp|pdf/i.test(j.near)), H.seq[0].near);
  check('helper: ba máy chạy cùng lúc', H.max === 3, H.max);
  check('helper: file hàng giống nhau liền nhau', H.seq[0].orders.join() === [1004, 1002, 1000, 1003, 1001].map(i => db[i].platformOrderId).join());
  check('helper: có dữ liệu sticker tiêu đề', H.seq[0].title.code === 'SL2612280001' && H.seq[0].title.qr.length === 21 && /^[01]{21}$/.test(H.seq[0].title.qr[20]) && H.seq[0].title.big[1][0] === '1' && H.seq[0].title.rows[0].join('|') === 'List: 5 orders|5 stickers' && /Printer 2$/.test(H.seq[0].title.rows[3][1]), JSON.stringify(H.seq[0].title));
  jobs.length = 0; const n0 = H.seq.length; for (const i of range(15, 24)) printed.delete(i); SLS.SL2612280004 = [1016, 1018, 1020, 1015, 1017, 1019, 1021];
  await scan('SL2612280004'); await idle(); check('helper: vạch xé ở tem cuối mỗi nhóm', JSON.stringify(H.seq[n0].cuts) === '[2]', JSON.stringify(H.seq[n0].cuts)); H.seq.splice(n0, 1);
  await p.waitForTimeout(300);
  check('helper: xuất xong trả máy in của plugin về như cũ, plugin bận thì thử lại', P.stuck === 0 && P.printer !== 'Batch Export' && !(await p.evaluate(() => localStorage.getItem('bssg_ps_was'))), P.printer);
  check('helper: báo xong', (await p.$$('[data-ps-state="ok"]')).length >= 3 && !marks.length, await top());
  H.lost = 2; await scan('SL2612280001'); await idle(); await btn('Print all 5 again'); check('helper: mất trả lời → hỏi lại cùng mã, chỉ in một lần', H.seq.length === 4 && /^ok/.test(await top()), await top());
  H.err = 'Out of paper'; await scan('SL2612280002'); await idle(); await btn('Print all 5 again'); check('helper: máy in lỗi → dừng, hỏi', /^stop.*stopped at 2 of 5: Out of paper.*Print all 5 again/.test(await top()), await top());
  H.err = ''; await btn('Print all 5 again'); check('helper: in lại được', /^ok/.test(await top()) && H.seq.length === 6);
  await p.evaluate(() => { document.querySelector('[data-ps="setup"]').open = true; }); await p.click('[data-ps="t1"]'); await p.waitForTimeout(200);
  check('tem số máy ra đúng máy', H.seq[6] && H.seq[6].printer === 'P1' && H.seq[6].title.code === 'PRINTER-2' && !H.seq[6].orders.length);
  // helper 1.5: lấy tem thẳng từ BigSeller, không qua plugin
  const nJobs = jobs.length, real = j => j.pdfs.map(e => { const s = W.held[e.id], t = []; for (const m of s.matchAll(/stream\n([\s\S]*?)\nendstream/g)) t.push(zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString().replace(/^.*\((.*)\).*$/, '$1')); return (e.pages || t.map((_, i) => i + 1)).map(p => t[p - 1]).join('+'); }).join(), want = (j, f) => j.orders.map(c => { const o = Object.values(db).find(x => x.platformOrderId === c), t = 'Order ' + c + 'X' + o.trackingNo; return f ? f(c, t) : t; }).join();
  H.pdf = true; P.on = false; marks.length = 0; printed.clear(); W.busy = 2; await p.evaluate(() => { __bssgPS.WEB_BUSY_MS = 50; __bssgPS.WEB_POLL_MS = 30; __bssgPS.WEB_CHUNK = 3; });
  await scan('SL2612280001'); await idle(); let hj = H.seq[H.seq.length - 1];
  check('1.5: plugin tắt vẫn in được, không gọi plugin', /^ok/.test(await top()) && jobs.length === nJobs, await top());
  check('1.5: đúng tem của đúng đơn, đúng thứ tự', hj.pdfs.length === 5 && real(hj) === want(hj), real(hj));
  check('1.5: gộp theo sàn và hãng', W.calls.length === 3 && W.calls.every(a => new Set(a.map(i => i % 3 ? 1 : 0)).size === 1), JSON.stringify(W.calls));
  check('1.5: đánh dấu đã in đúng 1 lần, đủ đơn', marks.length === 1 && marks[0].split(':')[1].split(',').length === 5 && /^9:/.test(marks[0]), marks.join(' '));
  W.calls.length = 0; W.two = 1002; await scan('SL2612280001'); await idle(); if (/ALREADY/.test(await top())) { await btn('Print all 5 again'); } hj = H.seq[H.seq.length - 1];
  check('1.5: đơn có tem 2 trang', real(hj) === want(hj, (c, t) => t + (c === db[1002].platformOrderId ? '+page two' : '')), real(hj)); W.two = 0;
  W.calls.length = 0; W.blind = 1001; printed.clear(); await scan('SL2612280001'); await idle(); if (/ALREADY/.test(await top())) await btn('Print all 5 again'); hj = H.seq[H.seq.length - 1];
  check('1.5: trang không đọc được mã → lấy lại từng đơn', real(hj) === want(hj, (c, t) => c === db[1001].platformOrderId ? 'no text' : t) && W.calls.some(a => a.length === 1 && a[0] === 1001), real(hj)); W.blind = 0;
  let nh = H.seq.length; marks.length = 0; W.fail = 1003; await scan('SL2612280001'); await idle(); if (/ALREADY/.test(await top())) await btn('Print all 5 again');
  check('1.5: một tem lỗi → không in gì, không đánh dấu, nói rõ đơn nào', H.seq.length === nh && !marks.length && /NOT ON PAPER.*OD3.*Try again/.test(await top()), await top()); W.fail = 0;
  await btn('Try again'); check('1.5: thử lại → in đủ', H.seq.length === nh + 1 && real(H.seq[nh]) === want(H.seq[nh]) && marks.length === 1, await top());
  H.err = 'Out of paper'; marks.length = 0; await scan('SL2612280001'); await idle(); if (/ALREADY/.test(await top())) await btn('Print all 5 again');
  check('1.5: máy in dừng giữa chừng → báo và vẫn đánh dấu', /stopped at 2 of 5/.test(await top()) && marks.length === 1, await top()); H.err = '';
  P.noLog = 1002; printed.clear(); printed.add(1002); await scan('SL2612280001'); await idle(); check('nhật ký trống nhưng đã in 2 lần → vẫn báo đã in', /ALREADY PRINTED: 1 of 5/.test(await top()), await top());
  P.noLog = 1002; printed.clear(); nh = H.seq.length; await scan('SL2612280001'); await idle(); check('nhật ký trống, mới đánh dấu 1 lần → in bình thường', H.seq.length === nh + 1, await top()); P.noLog = 0;
  P.on = true; H.pdf = false;
  // tự mở cùng Windows
  const reopen = async () => { await p.click('[data-bssg="ps-btn"]'); await p.click('[data-bssg="ps-btn"]'); await p.waitForTimeout(150); }, auto = () => p.evaluate(() => [document.querySelector('[data-ps="autobox"]').style.display, document.querySelector('[data-ps="auto"]').checked].join());
  await reopen(); check('helper cũ → không hiện ô tự mở', await auto() === 'none,false', await auto());
  H.auto = false; await reopen(); check('helper 1.4 → có ô, đang tắt', await auto() === 'block,false', await auto());
  await p.click('[data-ps="auto"]'); await p.waitForTimeout(100); check('bật tự mở', H.auto === true && await auto() === 'block,true'); await reopen(); check('mở lại khung vẫn đang bật', await auto() === 'block,true');
  await p.screenshot({ path: '/tmp/ps_auto.png' });
  await p.click('[data-ps="auto"]'); await p.waitForTimeout(100); check('tắt tự mở', H.auto === false && await auto() === 'block,false');
  H.autoErr = 'Access denied'; await p.click('[data-ps="auto"]'); await p.waitForTimeout(100); check('Windows không cho → báo lỗi, ô trở về tắt', await auto() === 'block,false' && /Access denied/.test(await p.textContent('[data-ps="msg"]'))); H.autoErr = '';
  // gợi ý khi đang gõ
  const hints = () => p.$$eval('[data-ps-hint]', a => a.map(e => e.getAttribute('data-ps-hint') + (/not today/.test(e.textContent) ? '*' : '') + (/printed \d/.test(e.textContent) ? '!' : '')));
  const type = async t => { await p.click(box()); await p.keyboard.type(t); await p.waitForTimeout(30); };
  const clear = async () => { await p.evaluate(b => { document.querySelector(b).value = ''; }, box()); };
  cur = 0; printed.clear(); await type('2'); let hh = await hints(); check('gõ 2 → gợi ý list 2 hôm nay trước, rồi LATE 2, không có hôm qua', hh.map(x => x.replace('!', '')).join() === ['SL-' + T + '-2', 'SL-LATE-' + T + '-02'].join(), hh.join()); check('gợi ý ghi rõ list đã in ở máy này', /!$/.test(hh[0]), hh[0]);
  await clear(); await type('7'); hh = await hints(); check('chỉ có hôm qua → gợi ý kèm «not today»', hh.join().replace('!', '') === 'SL-' + Y + '-7*', hh.join());
  await clear(); await type('la'); hh = await hints(); check('gõ la → list LATE', hh.length === 1 && /LATE/.test(hh[0]), hh.join());
  await clear(); await type('SL2612280001'); check('quét mã SL → không gợi ý', !(await hints()).length); await clear();
  let nq = H.seq.length; await type('2'); await p.click('[data-ps-hint]'); await idle(); check('bấm gợi ý → in luôn, đúng list, đúng máy', H.seq.length === nq + 1 && H.seq[nq].name === 'SL-' + T + '-2' && H.seq[nq].printer === 'P2' && !(await hints()).length, await top());
  printed.clear(); nq = H.seq.length; await type('2'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await idle(); check('mũi tên xuống + Enter → in list đang chọn', H.seq.length === nq + 1 && H.seq[nq].name === 'SL-LATE-' + T + '-02', await top());
  // list vừa thêm vào file Pickup: đọc lại file rồi mới tìm
  await p.evaluate(() => { localStorage.setItem('bssg_sl_conn_v1', 'https://script.google.com/macros/s/AKtest/exec#' + 'k'.repeat(64)); window.__bssgPS.AGAIN_MS = 0; });
  H.on = true; printed.clear(); P.printer = 'P1'; await scan('55'); await idle(); check('list mới thêm → tự đọc lại file, thấy list và tên packer', new RegExp('SL-' + T + '-55.*Packer: ANA · 3 orders').test(await top()), await top());
  const n5 = H.seq.length; await enter(); check('… in đúng 3 tem', H.seq.length === n5 + 1 && H.seq[n5].orders.length === 3 && H.seq[n5].name === 'SL-' + T + '-55' && H.seq[n5].title.rows[2][1] === 'ANA', await top());
  check('không gửi lệnh lạ, không lỗi trang', !bad.length && !errs, bad.join());
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'PASS ALL'); process.exit(fail ? 1 : 0);
})();

// ==UserScript==
// @name         BigSeller Mark Printed (PH)
// @namespace    bigseller-auto-counter
// @version      5.17
// @description  Mark printed, sort alarm and summary list for the PH warehouse. Checks for a new version every 5 minutes.
// @match        https://www.bigseller.com/web/order/*
// @match        https://bigseller.com/web/order/*
// @grant        none
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/mark-printed.user.js
// @downloadURL  https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/mark-printed.user.js
// ==/UserScript==

// FILE NÀY DO build.py GHÉP RA, đừng sửa tay. Sửa tính năng ở core.js.

// Chạy bản mới nhất trong hai bản: bản đã tải về máy (localStorage) và bản kèm sẵn ở cuối file.
// 5 phút hỏi link phát một lần. Có bản mới thì lưu lại, rồi tự F5 khi người dùng đã nghỉ tay 3 phút (__phmpIdle).
// Bản tải về chạy lỗi thì bỏ bản đó, dùng bản kèm sẵn, và không tải lại đúng số bản lỗi đó.
(function () {
  'use strict';
  if (window.__phmpLoader) return;
  window.__phmpLoader = '5.17';
  function idle() { try { return typeof window.__phmpIdle === 'function' ? !!window.__phmpIdle() : true; } catch (e) { return false; } }

  var B = { RAW: 'https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/core.js', API: 'https://api.github.com/repos/minhquang3i2/ph-bigseller-script/contents/core.js?ref=main', EVERY_MS: 300000, KEY: 'phmp_core_v1', BAD_KEY: 'phmp_bad_v1' };
  window.__phmpBridge = B;
  var bundled = { v: '5.17' };
  var running = '', pending = '';

  function newer(a, b) {
    var x = String(a).split('.'), y = String(b).split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (Number(x[i]) || 0) - (Number(y[i]) || 0); if (d) return d > 0; }
    return false;
  }
  function get(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) {   // localStorage của BigSeller hay đầy → để tạm ở sessionStorage của tab này
    try { localStorage.setItem(k, v); try { sessionStorage.removeItem(k); } catch (e0) {} return true; } catch (e) {}
    try { localStorage.removeItem(k); sessionStorage.setItem(k, v); return true; } catch (e2) { return false; }
  }
  function parse(code) {
    var m = /^\s*\/\/ ==UserScript==[\s\S]*?\/\/ @version\s+(\d+(?:\.\d+)*)[\s\S]*?\/\/ ==\/UserScript==/.exec(code);
    if (!m || code.indexOf('__phmpStarted') < 0) throw new Error('the release link did not return the script');
    new Function(code);                            // chỉ dịch thử, chưa chạy: file tải dở / sai cú pháp thì báo lỗi ở đây
    return { v: m[1], code: code };
  }
  function run(c) {
    try { new Function(c.code)(); } catch (e) { console.error('[PH loader] v' + c.v, e); }
    if (String(window.__phmpStarted || '') === c.v) { running = c.v; return true; }
    return false;
  }

  function start() {
    var c = null;
    try { c = JSON.parse(get(B.KEY) || 'null'); } catch (e) {}
    if (c && c.code && newer(c.v, bundled.v) && c.v !== get(B.BAD_KEY)) {
      if (run(c)) return;
      put(B.BAD_KEY, c.v);
      try { localStorage.removeItem(B.KEY); sessionStorage.removeItem(B.KEY); } catch (e2) {}
      if (window.__phmpStarted) { running = c.v; return; }   // đã chạy dở: không chạy chồng bản thứ hai, F5 sẽ về bản kèm sẵn
    }
    try { bundledRun(); } catch (e3) { console.error('[PH loader] bundled', e3); }
    running = String(window.__phmpStarted || '');
  }

  function load(url, opt) {
    return fetch(url, opt).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(parse);
  }
  // Trả {status: 'new' | 'latest', version}. now = hỏi thẳng API (raw có thể trễ tới 5 phút), lỗi thì quay về raw.
  function check(now) {
    var raw = function () { return load(B.RAW, { cache: 'no-store', credentials: 'omit' }); };
    var p = now ? load(B.API, { cache: 'no-store', credentials: 'omit', headers: { Accept: 'application/vnd.github.raw' } }).catch(raw) : raw();
    return p.then(function (c) {
      if (c.v === get(B.BAD_KEY) || !newer(c.v, running || bundled.v)) return { status: 'latest', version: running };
      if (pending !== c.v) {
        if (!put(B.KEY, JSON.stringify(c))) throw new Error('browser storage is full');
        pending = c.v;
      }
      return { status: 'new', version: c.v };
    });
  }
  window.__phmpUpdate = function () { return check(true); };

  // Bản kèm sẵn: chạy thẳng, không qua new Function → trang có chặn eval thì vẫn dùng được.
  function bundledRun() {
// ==UserScript==
// @name         BigSeller Mark Printed (PH)
// @namespace    bigseller-auto-counter
// @version      5.17
// @description  Trang Orders > Processing: nếu ô sắp xếp KHÔNG phải «Merchant SKU» thì hiện viền ĐỎ + còi. 2.6: nút «Mark printed» dán mã vận đơn → đánh dấu đã in hàng loạt.
// @match        https://www.bigseller.com/web/order/*
// @match        https://bigseller.com/web/order/*
// @grant        none
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/mark-printed.user.js
// @downloadURL  https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/mark-printed.user.js
// ==/UserScript==

// Soi trang thật 07/12/2026 (tài khoản chủ dự án, giao diện tiếng Anh):
//   Ô sắp xếp = div.bs_sort (component Vue «BsSort», cha «OrderListSort»), nằm ở div.list_sort phía trên bảng đơn.
//   __vue__.$props.value = { sortFieldId: 'commoditySkuSort', sortType: 'ASC' }  ← 'commoditySkuSort' = «Merchant SKU».
//   Đọc theo MÃ (sortFieldId) nên giao diện tiếng Việt / tiếng Anh đều đúng. Không đọc được mã thì đọc chữ trên ô.
//   Lưu ý: «Merchant SKU Packages» (commoditySkuOrderCountSort:…) KHÁC «Merchant SKU» → vẫn cảnh báo.
//   Chỉ chạy khi URL có status=processing (tab «In Process»). Chiều tăng / giảm (sortType) không kiểm.
// 1.1 (07/12, «đổi màu đỏ cho sợ + âm thanh báo động»): viền + hộp đỏ, còi sóng vuông lặp mỗi ALARM_EVERY_MS khi còn sai.
//   Trình duyệt chỉ cho phát tiếng sau khi người dùng bấm / gõ trên trang → mở khoá âm thanh ở lần bấm đầu tiên.
// 1.2 (07/12, «phải tự update, không muốn vào Tampermonkey»): chạy qua BỘ NẠP (bigseller-loader-sort-guard.user.js).
//   window.__phmpIdle() = 3 phút không bấm / gõ → bộ nạp được tự F5 để lên bản mới.
// 2.2 (07/12, «báo động giả lúc load»): vừa mở trang BigSeller hiện kiểu sắp xếp mặc định 1–2 giây rồi mới đổi về Merchant SKU
//   → chỉ báo khi sai liên tục GRACE_MS; về đúng / rời trang thì đếm lại từ đầu.
// 2.3 (09/12): giao diện tiếng Việt Merchant SKU = «SKU hàng hóa» (mã vẫn commoditySkuSort); «SKU gian hàng» = Store SKU (khác)
//   → hộp đỏ thêm dòng «(Tiếng Việt: chọn SKU hàng hóa — KHÔNG phải SKU gian hàng)»; chữ dự phòng nhận cả «SKU hàng hóa».
// 2.4 (09/12, «ấn vào thông báo là tự chuyển sang Merchant SKU»): bấm hộp đỏ → tự mở ô sắp xếp, bấm dòng có value
//   'commoditySkuSort' (nhãn lấy từ __vue__.$props.list → đúng cả tiếng Việt «SKU hàng hóa» / tiếng Anh «Merchant SKU»).
//   Soi trang thật 09/12: ô mở bằng span.ready_select_block.ant-dropdown-trigger, menu div.bs_sort_dropdown li.ant-dropdown-menu-item;
//   bấm như vậy → value.sortFieldId = 'commoditySkuSort'. Không tìm được dòng → cuộn tới ô như cũ để chọn tay.
// 2.6 (14/12, chủ dự án cho đội Philippines): nút «Mark printed» góc trái dưới (mọi trang /web/order/). Dán 1 cột mã vận đơn từ Excel
//   (có thể trùng) → lọc trùng → tìm đơn ở tab Shipping (order/v2/new/pageList.json, searchType 'tackingNo' – BigSeller viết thiếu r,
//   ≤ 1.000 mã/lần) → mã không thấy thì tìm mọi tab chỉ để báo lý do → xem trước → Apply bấm 2 lần → confirmLabelPrint.json
//   orderIds=<id nội bộ> từng lô 500, nghỉ 3 s → đọc lại kiểm. Chỉ đặt cờ «đã in», KHÔNG in thật. Mặc định bỏ qua đơn đã in.
// 2.7 (14/12, thử thật): waveSearchType 0 = chỉ đơn CHƯA vào đợt → 20 đơn đã in trong Wave Picking bị báo «not in Shipping».
//   Đổi sang 2 = cả trong lẫn ngoài đợt (1 = chỉ trong đợt). Kiểm thật: 0 → 0/3 và 50/50; 1 → 3/3 và 0/50; 2 → 3/3 và 50/50.
// 2.8 (15/12 «muốn nhìn tốc độ, tiến độ từng đơn»): lô 50 đơn, nghỉ 0,5 s (BigSeller ~14 ms/đơn dù lô to hay nhỏ →
//   tổng thời gian gần như không đổi); dòng «x/y · N đơn/giây · còn ~…»; bảng từng đơn (mã vận đơn · mã đơn · shop) đổi
//   ⏳ → ✓ khi lô của nó xong, ✔ khi đọc lại thấy đã in; nút Copy kết quả (CSV).
// 2.9 (thử thật 300 đơn): nút Undo chỉ đếm / hiện khi có đơn lần đó đổi chưa in → đã in; dòng tốc độ đặt dưới kết quả.
//   «Undo last run» = cancelLabelPrint.json: trả cờ «chưa in» nhưng số lần in bị xoá, Order Log giữ dòng cũ (thử thật 14/12, 4 đơn đã in).

// 3.6 (28/12 «ở tab nào cũng in được, lỗi gì cũng phải hiện, đối chiếu cả hai bên»): tìm đơn ở MỌI tab; trước khi in so từng đơn với file Pickup
//   (đủ đơn, mã hàng, số lượng, trùng list, đã huỷ, đã giao). Có gì lệch thì dừng, hiện hết ra, người dùng chọn rồi mới in.
// 3.4 (28/12 «có làm tự động được không»): mở link cài đặt một lần là máy tự nối, không phải dán mã.
// 3.3 (anh 28/12): nút «Summary list» cạnh «Mark printed»: dán link file Pickup, chọn list → mở tờ summary list của
//   BigSeller có sẵn tên list, picker, packer, last tracking trên đầu tờ. Không đổi trạng thái đơn, không đụng phần Mark printed / Sort Guard.

(function () {
  'use strict';
  // In ấn (anh 21/12 «lúc in nó bị hiện cái script khung ở dưới»): khi in (Ctrl+P / phiếu xuất hàng / tem) ẩn MỌI khung, nút của các script.
  //   Cùng 1 đoạn ở mọi script (id bs-noprint-css chống chèn 2 lần): CSS @media print theo tiền tố id/class/data của script + lúc beforeprint ẩn thêm
  //   mọi phần tử position:fixed có z-index ≥ 2147480000 (chỉ script dùng mức này; hộp thoại BigSeller ~1000) – phòng khung mới chưa có tiền tố.
  (function bsNoPrint() {
    try {
      return;   // 21/12 15:35 TẮT GẤP: in picklist ra giấy trắng (anh) – tìm nguyên nhân rồi bật lại
      if (window.__bsNoPrint) return; window.__bsNoPrint = 1;
      var sel = '[id^="bs-auto"],[id^="bsac"],[class^="bsac"],[class*=" bsac"],[id^="bsgw"],[id^="bsgd"],[id^="bswa"],[id^="bsdk"],[id^="bsws"],[id^="bsgbt"],[id^="bswl"],[id^="bsld"],[id^="bsadv"],[id^="bsPda"],[data-bssg],[data-bsnp],.bsnp-hide';
      var add = function () {
        if (document.getElementById('bs-noprint-css')) return true;
        var h = document.head || document.documentElement; if (!h) return false;
        var st = document.createElement('style'); st.id = 'bs-noprint-css';
        st.textContent = '@media print{' + sel + '{display:none!important;visibility:hidden!important}}';
        h.appendChild(st); return true;
      };
      if (!add()) document.addEventListener('DOMContentLoaded', add);
      window.addEventListener('beforeprint', function () {
        add();
        if (!document.body) return;
        var a = document.querySelectorAll('body > *, html > *:not(head):not(body)');
        for (var i = 0; i < a.length; i++) {
          var e = a[i], cs = null; try { cs = getComputedStyle(e); } catch (eC) { }
          if (cs && cs.position === 'fixed' && Number(cs.zIndex) >= 2147480000) e.classList.add('bsnp-hide');
        }
      });
      window.addEventListener('afterprint', function () {
        var a = document.querySelectorAll('.bsnp-hide'); for (var i = 0; i < a.length; i++) a[i].classList.remove('bsnp-hide');
      });
    } catch (eN) { }
  })();
  var VERSION = '5.17';
  var WANT_ID = 'commoditySkuSort';
  var WANT_TEXT = /^(merchant\s*sku|sku\s*hàng\s*h(ó|ó)a|sku\s*hàng\s*hoá)$/i;
  var FONT = '"Segoe UI", Roboto, Arial, sans-serif';
  var ALARM_EVERY_MS = 3000;
  var GRACE_MS = 4000;   // sai LIÊN TỤC từng này mới báo
  var badSince = 0;
  var frame = null, banner = null, lastState = '';
  var actx = null, lastAlarm = 0;

  if (window.__phmpStarted) return;
  window.__phmpStarted = VERSION;

  function onProcessingPage() {
    return /\/web\/order\/index\.htm/.test(location.pathname) && /[?&#]status=processing\b/.test(location.href);
  }

  function readSort() {
    var box = document.querySelector('div.bs_sort');
    if (!box || !box.offsetParent) return null;
    var vm = box.__vue__;
    var id = '';
    try {
      var v = vm && vm.$props && vm.$props.value;
      if (v && v.sortFieldId) id = String(v.sortFieldId);
    } catch (e) {}
    var txtEl = box.querySelector('.over_block') || box.querySelector('.bs_text') || box;
    var text = (txtEl.textContent || '').replace(/Copy/g, '').replace(/\s+/g, ' ').trim();
    return { box: box, id: id, text: text };
  }

  function isOk(s) {
    if (s.id) return s.id === WANT_ID;
    return WANT_TEXT.test(s.text);
  }

  function build() {
    if (frame) return;
    frame = document.createElement('div');
    frame.setAttribute('data-bssg', 'frame');
    frame.style.cssText = 'position:fixed;inset:0;border:16px solid #dc2626;box-sizing:border-box;' +
      'pointer-events:none;z-index:2147483646;display:none;animation:bssgPulse 1s ease-in-out infinite alternate;';
    banner = document.createElement('div');
    banner.setAttribute('data-bssg', 'banner');
    banner.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:2147483647;' +
      'background:#dc2626;color:#ffffff;font:700 18px/1.35 ' + FONT + ';padding:10px 22px;border-radius:8px;' +
      'box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;text-align:center;cursor:pointer;max-width:90vw;';
    banner.title = 'Click to switch the sort to Merchant SKU';
    banner.addEventListener('click', function () {
      var s = readSort();
      if (s) autoFix(s);
    });
    var st = document.createElement('style');
    st.textContent = '@keyframes bssgPulse{from{border-color:#dc2626}to{border-color:#7f1d1d}}' +
      '.bssg-mark{outline:4px solid #dc2626 !important;outline-offset:2px;border-radius:4px;}';
    (document.head || document.documentElement).appendChild(st);
    document.body.appendChild(frame);
    document.body.appendChild(banner);
  }

  function show(s) {
    build();
    var cur = s.text || s.id || '?';
    var html = '&#9888; STOP: wrong sort. Use <u>Merchant SKU</u><br>' +
      '<span style="font-weight:400;font-size:15px">Current sort: <b>' + escapeHtml(cur) +
      '</b>. Fix it before printing.</span>' +
      '<br><span style="display:inline-block;margin-top:6px;background:#ffffff;color:#dc2626;font-size:15px;padding:3px 12px;border-radius:6px">' +
      '&#128073; Click here to fix</span>' +
      '<br><span style="font-weight:400;font-size:12px;opacity:.85">Sort Guard v' + VERSION + '</span>';
    if (banner.__h !== html) { banner.innerHTML = html; banner.__h = html; }
    frame.style.display = 'block';
    banner.style.display = 'block';
    s.box.classList.add('bssg-mark');
    var now = Date.now();
    if (now - lastAlarm >= ALARM_EVERY_MS) { lastAlarm = now; alarm(); }
  }

  function hide() {
    lastAlarm = 0;
    if (frame) frame.style.display = 'none';
    if (banner) banner.style.display = 'none';
    var marked = document.querySelectorAll('.bssg-mark');
    for (var i = 0; i < marked.length; i++) marked[i].classList.remove('bssg-mark');
  }

  // ===== 2.4: BẤM HỘP ĐỎ → TỰ CHỌN MERCHANT SKU =====
  var fixing = false;
  function wantLabel(s) {
    try {
      var list = s.box.__vue__ && s.box.__vue__.$props && s.box.__vue__.$props.list;
      for (var i = 0; list && i < list.length; i++) if (list[i].value === WANT_ID) return String(list[i].label).trim();
    } catch (e) {}
    return '';
  }
  function findItem(label) {
    var lis = document.querySelectorAll('.bs_sort_dropdown li.ant-dropdown-menu-item');
    for (var i = 0; i < lis.length; i++) {
      var t = (lis[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (label ? t === label : WANT_TEXT.test(t)) return lis[i];
    }
    return null;
  }
  function autoFix(s) {
    if (fixing) return;
    fixing = true;
    var label = wantLabel(s);
    var trg = s.box.querySelector('.ant-dropdown-trigger') || s.box;
    var evs = ['mouseenter', 'mouseover', 'mousedown', 'mouseup', 'click'];
    for (var i = 0; i < evs.length; i++) {
      try { trg.dispatchEvent(new MouseEvent(evs[i], { bubbles: true })); } catch (e) {}
    }
    var tries = 0;
    var t = setInterval(function () {
      var li = findItem(label);
      if (li || ++tries > 20) {
        clearInterval(t);
        fixing = false;
        if (li) li.click();
        else s.box.scrollIntoView({ block: 'center', behavior: 'smooth' });   // không tìm được → chọn tay như cũ
      }
    }, 100);
  }

  // ===== ÂM THANH =====
  function audio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
    }
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  function tone(freq, at, dur) {
    var c = audio();
    if (!c || c.state !== 'running') return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'square';
    o.frequency.value = freq;
    var t0 = c.currentTime + at;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.01);
    g.gain.setValueAtTime(0.3, t0 + dur - 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function alarm() {
    // 2.5 (13/12 «cho ngắn hơn»): 8 nhịp ~1,8 giây → 4 nhịp ~0,7 giây
    for (var i = 0; i < 4; i++) tone(i % 2 ? 620 : 1240, i * 0.18, 0.16);
  }
  var lastInput = Date.now();
  function unlockAudio() { lastInput = Date.now(); audio(); }
  // Rảnh = 3 phút không bấm/gõ VÀ (nếu máy có Auto Counter) Auto Counter cũng rảnh → không F5 giữa đợt đóng hàng.
  window.__phmpIdle = function () {
    if (Date.now() - lastInput <= 180000) return false;
    // 4.3 (tự cập nhật mỗi 5 phút): đang chạy, đang mở tờ in, đang chờ xem khung đỏ, đang tích đơn hay mở hộp thoại thì KHÔNG F5.
    if (mpBusy || slBusy || slWait || slPlan || mpFound || pdBusy || pkBusy || pkQueue.length || pkMem || lsBusy || osBusy || (lsRows && lsBox.style.display !== 'none')) return false;
    if (psJobs.some(function (j) { return j.state === 'wait' || j.state === 'run' || j.state === 'look' || j.ask; })) return false;      // 5.3: đang in tem, hoặc đang chờ người bấm
    if (document.querySelector('.ant-checkbox-checked, .ant-checkbox-indeterminate, .vxe-table .is--checked')) return false;
    var md = document.querySelectorAll('.ant-modal, .ant-drawer-open, .el-dialog');
    for (var i = 0; i < md.length; i++) if (md[i].getClientRects().length) return false;
    if (typeof window.__bsacIdle === 'function') { try { return !!window.__bsacIdle(); } catch (e) { return false; } }
    return true;
  };
  window.addEventListener('pointerdown', unlockAudio, true);
  window.addEventListener('keydown', unlockAudio, true);

  function escapeHtml(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function tick() {
    var s = onProcessingPage() ? readSort() : null;
    var state = !s ? 'none' : (isOk(s) ? 'ok' : 'bad:' + s.id + '|' + s.text);
    if (state.indexOf('bad:') === 0) {
      if (!badSince) badSince = Date.now();
      if (Date.now() - badSince < GRACE_MS) return;
      show(s);
    } else if (lastState.indexOf('bad:') === 0 || state !== lastState) {
      hide();
    }
    if (state.indexOf('bad:') !== 0) badSince = 0;
    lastState = state;
  }

  // ===== 2.6: DÁN MÃ VẬN ĐƠN → ĐÁNH DẤU ĐÃ IN (không in thật) =====
  var MP = {
    LIST_URL: '/api/v1/order/v2/new/pageList.json',
    MARK_URL: '/api/v1/order/confirmLabelPrint.json',
    UNDO_URL: '/api/v1/order/cancelLabelPrint.json',
    SEARCH_TYPE: 'tackingNo',      // ô «Tracking No.» – BigSeller viết THIẾU chữ r (soi request thật 14/12)
    CHUNK: 1000,                   // số mã / 1 lần tìm (đã thử 1.000–1.200 mã đơn / lần)
    PAGE_SIZE: 300,
    BATCH: 50,                     // số đơn / 1 lần đánh dấu (~14 ms/đơn → ~0,7 s/lô) – lô nhỏ để tiến độ chạy đều
    PAUSE_MS: 500,                 // nghỉ giữa 2 lần gọi (dồn quá → «too frequent» → tự thử lại sau 5 s)
    VERIFY_PAUSE_MS: 3000,
    LOOKUP_PAUSE_MS: 1500,
    TRACK_FIELDS: ['trackingNo', 'trackingNumber', 'trackNo', 'logisticsNo', 'waybillNo', 'expressNo'],
    LAST_KEY: 'bssg_mp_last_v1'
  };
  window.__bssgMP = MP;   // để test / chỉnh tay khi cần
  var mpBox = null, mpBtn = null, mpBusy = false, mpStop = false, mpFound = null, mpArm = 0;

  // 4.1: tab BigSeller nằm sau tab khác thì Chrome hãm setTimeout (có lúc 1 phút mới chạy 1 lần) → hẹn giờ thêm bằng Worker (không bị hãm).
  // Cái nào tới trước thì chạy, chỉ chạy 1 lần. Không tạo được Worker thì vẫn còn setTimeout.
  var bgWorker = null, bgSeq = 0, bgWait = {};
  function bgTimer(ms, fn) {
    var id = ++bgSeq;
    bgWait[id] = function () { delete bgWait[id]; fn(); };
    function fire() { if (bgWait[id]) bgWait[id](); }
    setTimeout(fire, ms);
    try {
      if (!bgWorker) {
        bgWorker = new Worker(URL.createObjectURL(new Blob(['onmessage=function(e){setTimeout(function(){postMessage(e.data[0])},e.data[1])}'], { type: 'text/javascript' })));
        bgWorker.onmessage = function (e) { if (bgWait[e.data]) bgWait[e.data](); };
      }
      bgWorker.postMessage([id, ms]);
    } catch (e) {}
  }
  function mpSleep(ms) { return new Promise(function (r) { bgTimer(ms, r); }); }

  function mpParse(text) {
    var parts = String(text || '').split(/[\s,;|]+/);
    var seen = {}, uniq = [], total = 0;
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i].replace(/^["']+|["']+$/g, '').trim();
      if (!t) continue;
      total++;
      var k = t.toUpperCase();
      if (seen[k]) continue;
      seen[k] = 1;
      uniq.push(t);
    }
    return { total: total, uniq: uniq, dup: total - uniq.length };
  }

  function mpPost(url, body, isForm) {
    var opt = { method: 'POST', credentials: 'include', headers: {} };
    if (isForm) { opt.headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'; opt.body = body; }
    else { opt.headers['Content-Type'] = 'application/json;charset=UTF-8'; opt.body = JSON.stringify(body); }
    return fetch(url, opt).then(function (r) { return r.text(); }).then(function (t) {
      var j = null;
      try { j = JSON.parse(t); } catch (e) { throw new Error('Not JSON: ' + t.slice(0, 120)); }
      if (j && j.code !== 0 && j.code !== '0' && j.code !== 200) throw new Error(j.msg || j.message || ('code ' + j.code));
      return j;
    });
  }
  function mpPostRetry(url, body, isForm) {
    var tries = 0;
    function go() {
      return mpPost(url, body, isForm).catch(function (e) {
        if (++tries <= 3 && /frequent|busy|timeout|Failed to fetch/i.test(String(e.message))) {
          return mpSleep(5000 * tries).then(go);
        }
        throw e;
      });
    }
    return go();
  }

  // scope 'ship' = chỉ tab Shipping (In Process, packState 3) → đơn được đánh dấu · 'all' = mọi tab (chỉ để báo lý do bỏ qua)
  function mpListBody(list, pageNo, scope) {
    var all = scope === 'all';
    return { status: all ? '' : 'processing', searchType: MP.SEARCH_TYPE, searchContent: list.join(','), inquireType: 2,
      timeType: 1, days: '', beginDate: '', endDate: '', historyOrder: 0, packState: all ? null : '3', desc: 0, orderBy: 'paidTime',
      waveSearchType: 2, allOrder: false, pageNo: pageNo, pageSize: MP.PAGE_SIZE };   // 2.7: 0 = chỉ đơn CHƯA vào đợt, 1 = chỉ đã vào đợt, 2 = cả hai
  }

  // Mã vận đơn của 1 dòng đơn: thử các tên trường hay gặp, rồi mọi chuỗi cấp 1 (khớp với mã đã dán).
  function mpRowTracks(row, want) {
    var out = [];
    for (var i = 0; i < MP.TRACK_FIELDS.length; i++) {
      var v = row[MP.TRACK_FIELDS[i]];
      if (v && want[String(v).toUpperCase()]) out.push(String(v).toUpperCase());
    }
    if (!out.length) {
      for (var k in row) {
        if (!Object.prototype.hasOwnProperty.call(row, k)) continue;
        var x = row[k];
        if (typeof x === 'string' && want[x.toUpperCase()]) out.push(x.toUpperCase());
      }
    }
    return out;
  }
  function mpPrinted(row) {
    return String(row.printLabelMark) === '1' || Number(row.printNum) > 0;
  }

  // Tìm đơn theo danh sách mã. Trả {rows: {id: row}, byTrack: {TRACK: id}}
  function mpLookup(list, onProg, scope) {
    var want = {};
    for (var i = 0; i < list.length; i++) want[list[i].toUpperCase()] = 1;
    var res = { rows: {}, byTrack: {}, all: {} };
    var chunks = [];
    for (var c = 0; c < list.length; c += MP.CHUNK) chunks.push(list.slice(c, c + MP.CHUNK));
    var ci = 0;
    function nextChunk() {
      if (mpStop) return Promise.reject(new Error('Stopped'));
      if (ci >= chunks.length) return Promise.resolve(res);
      var ch = chunks[ci++], page = 1;
      function nextPage() {
        return mpPostRetry(MP.LIST_URL, mpListBody(ch, page, scope)).then(function (j) {
          var pg = (j && j.data && j.data.page) || {};
          var rows = pg.rows || [];
          for (var r = 0; r < rows.length; r++) {
            var row = rows[r];
            var tr = mpRowTracks(row, want);
            if (!tr.length || row.id == null) continue;
            res.rows[row.id] = row;
            for (var t = 0; t < tr.length; t++) {
              res.byTrack[tr[t]] = row.id;
              var same = res.all[tr[t]] || (res.all[tr[t]] = []);
              if (same.indexOf(row.id) < 0) same.push(row.id);
            }
          }
          if (onProg) onProg(Math.min(list.length, (ci - 1) * MP.CHUNK + Math.min(ch.length, page * MP.PAGE_SIZE)), list.length);
          var total = Number(pg.totalSize || 0);
          if (rows.length && page * MP.PAGE_SIZE < total) { page++; return mpSleep(MP.LOOKUP_PAUSE_MS).then(nextPage); }
          return mpSleep(ci < chunks.length ? MP.LOOKUP_PAUSE_MS : 0).then(nextChunk);
        });
      }
      return nextPage();
    }
    return nextChunk();
  }

  // onProg(done, total, partIds) sau mỗi lô; tiến độ + tốc độ hiện ở mpSpeed.
  function mpCallIds(url, ids, onProg) {
    var done = 0, bi = 0;
    function next() {
      if (mpStop) return Promise.reject(new Error('Stopped after ' + done + ' orders'));
      if (bi >= ids.length) return Promise.resolve(done);
      var part = ids.slice(bi, bi + MP.BATCH);
      bi += MP.BATCH;
      return mpPostRetry(url, 'orderIds=' + encodeURIComponent(part.join(',')), true).then(function () {
        done += part.length;
        if (onProg) onProg(done, ids.length, part);
        return bi < ids.length ? mpSleep(MP.PAUSE_MS).then(next) : done;
      });
    }
    return next();
  }
  function mpDur(sec) {
    sec = Math.max(0, Math.round(sec));
    return sec >= 60 ? Math.floor(sec / 60) + 'm' + ('0' + (sec % 60)).slice(-2) + 's' : sec + 's';
  }
  function mpSpeed(verb, done, total, t0) {
    var el = (Date.now() - t0) / 1000, rate = el > 0 ? done / el : 0;
    return verb + ' ' + done.toLocaleString('en-US') + '/' + total.toLocaleString('en-US') +
      ' · ' + (rate ? rate.toFixed(rate < 10 ? 1 : 0) : '…') + ' orders/s · elapsed ' + mpDur(el) +
      (rate && done < total ? ' · ~' + mpDur((total - done) / rate) + ' left' : '');
  }

  // Bảng từng đơn: 1 dòng / đơn, trạng thái ⏳ chờ · ✓ đã gửi · ✔ đọc lại đã in · ⚠ chưa thấy · ✗ lỗi
  var mpRowEl = {};
  var MP_ST = { wait: ['⏳', '#9ca3af'], sent: ['✓', '#2563eb'], ok: ['✔', '#16a34a'], bad: ['⚠', '#b45309'], err: ['✗', '#dc2626'] };
  function mpTableBuild(ids) {
    var box = mpQ('list');
    box.innerHTML = '';
    mpRowEl = {};
    var frag = document.createDocumentFragment();
    for (var i = 0; i < ids.length; i++) {
      var r = (mpFound.rowsById || {})[ids[i]] || {};
      var d = document.createElement('div');
      d.style.cssText = 'display:flex;gap:6px;padding:1px 2px;border-bottom:1px solid #f1f1f1;white-space:nowrap';
      d.innerHTML = '<span data-st style="width:16px;color:#9ca3af">⏳</span><span style="width:26px;color:#999;text-align:right">' + (i + 1) +
        '</span><span style="width:130px;overflow:hidden;text-overflow:ellipsis">' + escapeHtml(r.trackingNo || '') +
        '</span><span style="width:140px;overflow:hidden;text-overflow:ellipsis;color:#555">' + escapeHtml(r.platformOrderId || r.id || '') +
        '</span><span style="overflow:hidden;text-overflow:ellipsis;color:#777">' + escapeHtml(r.shopName || '') + '</span>';
      d.__st = 'wait';
      mpRowEl[ids[i]] = d;
      frag.appendChild(d);
    }
    box.appendChild(frag);
    box.style.display = ids.length ? 'block' : 'none';
  }
  function mpRowSet(id, st) {
    var d = mpRowEl[id];
    if (!d) return;
    d.__st = st;
    var c = d.querySelector('[data-st]');
    c.textContent = MP_ST[st][0];
    c.style.color = MP_ST[st][1];
  }
  function mpRowsScroll(id) {
    var d = mpRowEl[id], box = mpQ('list');
    if (d && box) box.scrollTop = Math.max(0, d.offsetTop - box.offsetTop - box.clientHeight + 20);
  }

  function mpEl(tag, css, html) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    return e;
  }
  var MP_BTN_CSS = 'font:600 13px ' + FONT + ';padding:6px 12px;border-radius:6px;border:1px solid #1d4ed8;cursor:pointer;margin:4px 6px 0 0;';
  function mpButton(label, primary) {
    var b = mpEl('button', MP_BTN_CSS + (primary ? 'background:#1d4ed8;color:#fff;' : 'background:#fff;color:#1d4ed8;'), label);
    b.type = 'button';
    return b;
  }

  function mpLast() { try { return JSON.parse(localStorage.getItem(MP.LAST_KEY) || 'null'); } catch (e) { return null; } }

  function mpBuild() {
    if (mpBox) return;
    mpBtn = mpEl('div', 'position:fixed;left:14px;bottom:14px;z-index:2147483600;background:#1d4ed8;color:#fff;' +
      'font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);',
      '&#128424; Mark printed');
    mpBtn.setAttribute('data-bssg', 'mp-btn');
    mpBtn.title = 'Paste tracking numbers → mark orders as printed (no real print)';
    mpBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483600;width:440px;max-width:92vw;max-height:80vh;overflow:auto;' +
      'background:#fff;color:#111;border:2px solid #1d4ed8;border-radius:8px;padding:12px 14px;font:13px/1.45 ' + FONT +
      ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;');
    mpBox.setAttribute('data-bssg', 'mp-box');
    mpBox.innerHTML =
      '<div style="font-weight:700;font-size:15px;margin-bottom:4px">Mark as printed ' +
      '<span style="float:right;cursor:pointer;font-size:18px" data-mp="close">&times;</span></div>' +
      '<div style="color:#555;font-size:12px">Paste tracking numbers. This only marks them as printed. It does not print.</div>' +
      '<textarea data-mp="txt" style="width:100%;height:150px;margin-top:6px;font:12px monospace;box-sizing:border-box" placeholder="SPXVN0123456789&#10;JT0001234567&#10;..."></textarea>' +
      '<div data-mp="count" style="font-size:12px;color:#333">0 lines</div>' +
      '<label style="font-size:12px;display:block;margin-top:4px"><input type="checkbox" data-mp="re"> Include orders already printed</label>' +
      '<div data-mp="btns"></div>' +
      '<div data-mp="bar" style="height:8px;background:#e5e7eb;border-radius:4px;margin-top:8px;overflow:hidden;display:none"><div style="height:100%;width:0;background:#16a34a"></div></div>' +
      '<div data-mp="msg" style="margin-top:6px;white-space:pre-wrap"></div>' +
      '<div data-mp="speed" style="margin-top:4px;font:600 13px ' + FONT + ';color:#1d4ed8"></div>' +
      '<div data-mp="list" style="display:none;margin-top:6px;max-height:220px;overflow:auto;border:1px solid #e5e7eb;border-radius:6px;font:11px/1.5 monospace"></div>' +
      '<div style="color:#888;font-size:11px;margin-top:6px">Sort Guard v' + VERSION + '</div>';
    var btns = mpBox.querySelector('[data-mp="btns"]');
    var bCheck = mpButton('1. Check', true), bApply = mpButton('2. Apply', true), bStop = mpButton('Stop', false),
      bCopy = mpButton('Copy not found', false), bUndo = mpButton('Undo last run', false), bRes = mpButton('Copy result (CSV)', false);
    bCheck.setAttribute('data-mp', 'check'); bApply.setAttribute('data-mp', 'apply'); bStop.setAttribute('data-mp', 'stop');
    bCopy.setAttribute('data-mp', 'copy'); bUndo.setAttribute('data-mp', 'undo'); bRes.setAttribute('data-mp', 'res');
    btns.appendChild(bCheck); btns.appendChild(bApply); btns.appendChild(bStop); btns.appendChild(bCopy); btns.appendChild(bUndo); btns.appendChild(bRes);
    document.body.appendChild(mpBtn);
    document.body.appendChild(mpBox);

    var txt = mpBox.querySelector('[data-mp="txt"]');
    mpBtn.addEventListener('click', function () { mpBox.style.display = mpBox.style.display === 'none' ? 'block' : 'none'; mpRefresh(); });
    mpBox.querySelector('[data-mp="close"]').addEventListener('click', function () { mpBox.style.display = 'none'; });
    txt.addEventListener('input', function () { mpFound = null; mpArm = 0; mpRefresh(); });
    mpBox.querySelector('[data-mp="re"]').addEventListener('change', function () { mpArm = 0; mpRefresh(); });
    bCheck.addEventListener('click', mpCheck);
    bApply.addEventListener('click', mpApply);
    bStop.addEventListener('click', function () { mpStop = true; });
    bCopy.addEventListener('click', function () {
      if (!mpFound) return;
      var s = mpFound.notFound.join('\n');
      try { navigator.clipboard.writeText(s); } catch (e) {}
      mpMsg('Copied ' + mpFound.notFound.length + ' not-found tracking numbers.', '#1d4ed8');
    });
    bUndo.addEventListener('click', mpUndo);
    bRes.addEventListener('click', function () {
      var lines = ['tracking_no,order_no,shop,result'], name = { wait: 'not sent', sent: 'sent', ok: 'printed (verified)', bad: 'NOT confirmed', err: 'error' };
      for (var id in mpRowEl) {
        if (!Object.prototype.hasOwnProperty.call(mpRowEl, id)) continue;
        var sp = mpRowEl[id].querySelectorAll('span');
        lines.push([sp[2].textContent, sp[3].textContent, sp[4].textContent, name[mpRowEl[id].__st]].map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','));
      }
      try { navigator.clipboard.writeText(lines.join('\n')); } catch (e) {}
      mpMsg('Copied ' + (lines.length - 1) + ' rows (paste into Excel).', '#1d4ed8');
    });
  }

  function mpQ(k) { return mpBox.querySelector('[data-mp="' + k + '"]'); }
  function mpMsg(t, color) { var m = mpQ('msg'); m.textContent = t; m.style.color = color || '#111'; }
  function mpBar(done, total) {
    var b = mpQ('bar');
    b.style.display = total ? 'block' : 'none';
    b.firstChild.style.width = total ? Math.round(done * 100 / total) + '%' : '0';
  }
  function mpTargets() {
    if (!mpFound) return [];
    return mpQ('re').checked ? mpFound.ids : mpFound.unprinted;
  }
  function mpRefresh() {
    if (!mpBox) return;
    var p = mpParse(mpQ('txt').value);
    mpQ('count').textContent = p.total + ' lines · ' + p.uniq.length + ' unique · ' + p.dup + ' duplicates removed';
    var n = mpTargets().length;
    mpQ('apply').disabled = mpBusy || !mpFound || !n;
    mpQ('apply').style.opacity = mpQ('apply').disabled ? '.45' : '1';
    mpQ('apply').textContent = mpArm ? ('Click again to mark ' + n + ' orders') : ('2. Apply' + (mpFound ? ' (' + n + ' orders)' : ''));
    mpQ('apply').style.background = mpArm ? '#dc2626' : '#1d4ed8';
    mpQ('check').disabled = mpBusy;
    mpQ('stop').style.display = mpBusy ? 'inline-block' : 'none';
    mpQ('copy').style.display = mpFound && mpFound.notFound.length ? 'inline-block' : 'none';
    var hasRows = false;
    for (var rk in mpRowEl) if (Object.prototype.hasOwnProperty.call(mpRowEl, rk)) { hasRows = true; break; }
    mpQ('res').style.display = !mpBusy && hasRows ? 'inline-block' : 'none';
    var last = mpLast(), nUndo = 0, was = {};
    if (last && last.ids) {
      for (var w = 0; w < (last.wasPrinted || []).length; w++) was[last.wasPrinted[w]] = 1;
      for (var u = 0; u < last.ids.length; u++) if (!was[last.ids[u]]) nUndo++;
    }
    mpQ('undo').style.display = !mpBusy && nUndo ? 'inline-block' : 'none';
    if (nUndo && !mpQ('undo').__arm) mpQ('undo').textContent = 'Undo last run (' + nUndo + ')';
  }

  function mpCheck() {
    if (mpBusy) return;
    var p = mpParse(mpQ('txt').value);
    if (!p.uniq.length) { mpMsg('Paste tracking numbers first.', '#dc2626'); return; }
    mpBusy = true; mpStop = false; mpFound = null; mpArm = 0; mpRowEl = {}; mpQ('list').style.display = 'none'; mpQ('speed').textContent = ''; mpRefresh();
    var tLook = Date.now();
    mpMsg('Looking up ' + p.uniq.length + ' tracking numbers…');
    mpLookup(p.uniq, function (d, t) { mpBar(d, t); mpQ('speed').textContent = mpSpeed('Looking up', d, t, tLook); }, 'ship').then(function (res) {
      var ids = [], unprinted = [], printed = 0, notFound = [];
      for (var i = 0; i < p.uniq.length; i++) if (res.byTrack[p.uniq[i].toUpperCase()] == null) notFound.push(p.uniq[i]);
      for (var id in res.rows) {
        if (!Object.prototype.hasOwnProperty.call(res.rows, id)) continue;
        ids.push(res.rows[id].id);
        if (mpPrinted(res.rows[id])) printed++; else unprinted.push(res.rows[id].id);
      }
      mpFound = { ids: ids, unprinted: unprinted, printed: printed, notFound: notFound, uniq: p.uniq, other: {}, rowsById: res.rows };
      if (!notFound.length) return;
      // Mã không có ở tab Shipping → tìm khắp mọi tab chỉ để nói lý do (đã giao, đã huỷ…). KHÔNG đánh dấu các đơn này.
      mpMsg('Checking where the ' + notFound.length + ' other tracking numbers are…');
      return mpSleep(MP.LOOKUP_PAUSE_MS).then(function () { return mpLookup(notFound, null, 'all'); }).then(function (r2) {
        for (var t in r2.byTrack) {
          if (!Object.prototype.hasOwnProperty.call(r2.byTrack, t)) continue;
          var row = r2.rows[r2.byTrack[t]], st = String(row.viewStatus || row.status || '?');
          mpFound.other[st] = (mpFound.other[st] || 0) + 1;
        }
        var still = [];
        for (var k = 0; k < notFound.length; k++) if (r2.byTrack[notFound[k].toUpperCase()] == null) still.push(notFound[k]);
        mpFound.notFound = still;
        mpFound.skipped = notFound.length - still.length;
      });
    }).then(function () {
      if (!mpFound) return;
      var f = mpFound, other = [];
      for (var st in f.other) if (Object.prototype.hasOwnProperty.call(f.other, st)) other.push(st + ' ' + f.other[st]);
      mpMsg('Pasted lines: ' + p.total + ' · unique: ' + p.uniq.length + ' (duplicates removed: ' + p.dup + ')' +
        '\nFound in Shipping (To Ship): ' + f.ids.length + ' orders  — not printed yet: ' + f.unprinted.length + ' · already printed: ' + f.printed +
        (f.skipped ? '\nSkipped, not in Shipping: ' + f.skipped + '  (' + other.join(', ') + ')' : '') +
        '\nNot found anywhere: ' + f.notFound.length +
        (f.notFound.length ? '\n  ' + f.notFound.slice(0, 5).join(', ') + (f.notFound.length > 5 ? ' …' : '') : '') +
        '\n\nWill mark: ' + mpTargets().length + ' orders. Press «2. Apply».', '#111');
      mpQ('speed').textContent = 'Check took ' + mpDur((Date.now() - tLook) / 1000);
    }).catch(function (e) {
      mpMsg('Lookup failed: ' + e.message + '\nNothing was changed.', '#dc2626');
    }).then(function () { mpBusy = false; mpBar(0, 0); mpRefresh(); });
  }

  function mpApply() {
    if (mpBusy || !mpFound) return;
    var ids = mpTargets();
    if (!ids.length) return;
    if (!mpArm || Date.now() - mpArm > 8000) { mpArm = Date.now(); mpRefresh(); return; }
    mpArm = 0; mpBusy = true; mpStop = false; mpRefresh();
    var run = { at: new Date().toISOString(), ids: [], wasPrinted: [] };
    for (var i = 0; i < ids.length; i++) if (mpFound.unprinted.indexOf(ids[i]) < 0) run.wasPrinted.push(ids[i]);
    mpMsg('Marking ' + ids.length + ' orders… (do not close this tab)');
    mpTableBuild(ids);
    var marked = 0, t0 = Date.now();
    var tmr = setInterval(function () { if (mpBusy) mpQ('speed').textContent = mpSpeed('Marking', marked, ids.length, t0); }, 250);
    mpCallIds(MP.MARK_URL, ids, function (d, t, part) {
      marked = d; mpBar(d, t);
      for (var k = 0; k < part.length; k++) mpRowSet(part[k], 'sent');
      mpRowsScroll(part[part.length - 1]);
      mpQ('speed').textContent = mpSpeed('Marking', d, t, t0);
      run.ids = ids.slice(0, d);
      try { localStorage.setItem(MP.LAST_KEY, JSON.stringify(run)); } catch (e) {}
    }).then(function () {
      clearInterval(tmr);
      var markSec = (Date.now() - t0) / 1000;
      mpQ('speed').textContent = 'Marked ' + marked.toLocaleString('en-US') + ' in ' + mpDur(markSec) + ' · ' + (marked / Math.max(markSec, 0.1)).toFixed(0) + ' orders/s';
      mpMsg('Marked ' + marked + '/' + ids.length + '. Checking again on BigSeller…', '#16a34a');
      return mpSleep(MP.VERIFY_PAUSE_MS).then(function () { return mpLookup(mpFound.uniq, null, 'ship'); }).then(function (res) {
        var ok = 0, bad = 0;
        for (var i = 0; i < ids.length; i++) { var r = res.rows[ids[i]]; if (r && mpPrinted(r)) { ok++; mpRowSet(ids[i], 'ok'); } else { bad++; mpRowSet(ids[i], 'bad'); } }
        mpMsg('DONE ✓ ' + ok + '/' + ids.length + ' orders now show «printed».' + (bad ? '\n⚠ ' + bad + ' orders not confirmed — press Check again.' : ''), bad ? '#b45309' : '#16a34a');
      });
    }).catch(function (e) {
      clearInterval(tmr);
      mpMsg('Stopped: ' + e.message + '\nMarked so far: ' + marked + '. You can press Check then Apply again (already printed are skipped).', '#dc2626');
    }).then(function () { mpBusy = false; mpFound = null; mpBar(0, 0); mpRefresh(); });
  }

  function mpUndo() {
    var last = mpLast();
    if (mpBusy || !last || !last.ids || !last.ids.length) return;
    // Chỉ bỏ dấu đơn mà lần chạy đó đổi từ «chưa in» → «đã in»; đơn vốn đã in trước đó thì giữ nguyên.
    var skip = {}, ids = [];
    for (var i = 0; i < (last.wasPrinted || []).length; i++) skip[last.wasPrinted[i]] = 1;
    for (var j = 0; j < last.ids.length; j++) if (!skip[last.ids[j]]) ids.push(last.ids[j]);
    if (!ids.length) { mpMsg('Last run only re-marked orders that were already printed — nothing to undo.'); localStorage.removeItem(MP.LAST_KEY); mpRefresh(); return; }
    var b = mpQ('undo');
    if (!b.__arm || Date.now() - b.__arm > 8000) { b.__arm = Date.now(); b.textContent = 'Click again to UNDO ' + ids.length + ' orders'; b.style.background = '#fee2e2'; return; }
    b.__arm = 0; b.style.background = '#fff';
    mpBusy = true; mpStop = false; mpRefresh();
    var n = 0;
    mpCallIds(MP.UNDO_URL, ids, function (d, t) { n = d; mpBar(d, t); mpMsg('Undoing… ' + d + '/' + t); }).then(function () {
      localStorage.removeItem(MP.LAST_KEY);
      mpMsg('Undo done: ' + n + ' orders set back to «not printed». Note: print count is cleared and the Order Log keeps the old lines.', '#16a34a');
    }).catch(function (e) {
      mpMsg('Undo stopped: ' + e.message + ' (' + n + ' done)', '#dc2626');
    }).then(function () { mpBusy = false; mpBar(0, 0); mpRefresh(); });
  }

  // ===== 3.3: NÚT CẬP NHẬT =====  (bản cầu nối khai window.__phmpUpdate: tải bản mới, kiểm, lưu; ở đây chỉ gọi rồi tải lại trang)
  var RELEASE_URL = 'https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/mark-printed.user.js';
  function upLink(box) {
    var a = mpEl('a', 'color:#1d4ed8;cursor:pointer;text-decoration:underline;font-size:11px;margin-left:6px', 'Update now');
    a.setAttribute('data-bssg', 'update');
    var say = mpEl('span', 'color:#555;font-size:11px;margin-left:6px');
    a.addEventListener('click', function () {
      if (mpBusy) { say.textContent = 'Wait until the current run finishes.'; return; }
      if (typeof window.__phmpUpdate !== 'function') { window.open(RELEASE_URL, '_blank'); say.textContent = 'Click Update in the new tab, then press F5 here.'; return; }
      say.textContent = 'Checking…';
      window.__phmpUpdate().then(function (r) {
        if (r.status !== 'new') { say.textContent = 'v' + VERSION + ' is the latest version.'; return; }
        if (mpBusy) { say.textContent = 'v' + r.version + ' is ready. Press F5 after this run.'; return; }
        say.textContent = 'Updating to v' + r.version + '…';
        setTimeout(function () { location.reload(); }, 600);
      }).catch(function (e) { say.textContent = 'Update failed: ' + e.message; });
    });
    box.lastElementChild.appendChild(a); box.lastElementChild.appendChild(say);
  }

  // ===== 3.3: IN SUMMARY LIST CỦA BIGSELLER KÈM TÊN LIST NỘI BỘ + PICKER =====
  //   Soi trang thật 28/12: Bulk Print › Print Summary List chỉ ghi chuỗi «id,id,…» vào localStorage['bsSummaryList-<giờ>-<tài khoản>'] rồi mở
  //   /web/print/summaryList.htm?isInventory=1&storeKey=<khoá đó>. Trang in là trang web cùng miền → script mở đúng như vậy với các đơn của list
  //   đã chọn, rồi chèn khung tên list lên đầu tờ. KHÔNG đổi trạng thái đơn nào (không bấm «Mark as Printed» thay người dùng).
  //   Dữ liệu list: nhân viên dán LINK file Pickup một lần, script đọc qua Web app riêng (chỉ có quyền xem, có khoá). Địa chỉ + khoá đó là
  //   «connect code», nhập một lần trên mỗi máy, KHÔNG nằm trong mã này (mã công khai).
  //   Dự phòng khi không đọc được file: dán các cột G → AB của PICKUP (mã ở G, tên list ở AB) và C → H của PACKER (list, packer ở G, picker ở H). Không cần lọc.
  var SL = {
    PRINT_URL: '/web/print/summaryList.htm?isInventory=1&storeKey=',
    KEY_PREFIX: 'bsSummaryList-',
    DATA_KEY: 'bssg_sl_data_v1',     // sessionStorage (localStorage của BigSeller hay đầy)
    LOG_KEY: 'bssg_sl_log_v1',       // localStorage: list nào đã mở in, ứng với số sum list nào của BigSeller
    LOG_MAX: 400,
    CONN_KEY: 'bssg_sl_conn_v1',     // localStorage: connect code của máy này
    CONN_RE: /^(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)#(\w{16,})$/,
    STALE_MS: 60000,                 // dữ liệu cũ hơn 1 phút thì tự đọc lại (lúc mở khung và ngay trước khi in; đọc thật mất ~2–4 giây)
    LIST_RE: /^SL-[A-Z0-9][A-Z0-9-]*$/i,
    TRACK_RE: /^(?=.*\d)[A-Z0-9-]{8,}$/i,
    PICKUP_GAP: 21,                  // cột AB cách cột G 21 cột
    LINK_RE: /#phcode=([\w-]{20,})\.(\w{16,})/,   // link cài đặt: …/web/order/index.htm#phcode=<mã triển khai>.<khoá>
    INST_RE: /(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)\?k=(\w{16,})/,   // link riêng «cài + nối» trong một lần (nằm mã hoá trong link tampermonkey.net/script_installation.php#url=…)
    NAME_W: 64, SIDE_W: 30, NAME_MAX: 20,   // % bề ngang tờ in: tên list bên trái, cột người nhặt bên phải, cỡ chữ tối đa
    READ_MAX_MS: 60000,
    STAMP_EVERY_MS: 400,
    PLAN_MS: 180000,                 // kết quả kiểm quá 3 phút thì phải kiểm lại
    // Trạng thái thật trên BigSeller (soi 28/12): còn phải nhặt · đã giao (chỉ in khi người dùng chọn) · còn lại không bao giờ in
    TODO: { 'new': 'New Orders', processing: 'Shipping', pickup: 'To Pickup', platformprocessing: 'Platform Processing' },
    DONE: { shipped: 'Shipped', completed: 'Completed' },
    DEAD: { canceled: 'Canceled', cancelled: 'Canceled', 'in cancel': 'Cancel requested', voided: 'Voided', unpaid: 'Unpaid' }
  };
  window.__bssgSL = SL;
  var slBox = null, slBtn = null, slData = { lists: {}, people: {} }, slPlan = null, slBusy = false, slWait = '', slLoading = null, slEdit = '', slOldOk = 0;

  // TSV của Google Sheets: ô có xuống dòng được bọc "…", dấu " bên trong viết thành "".
  function slRows(text) {
    var s = String(text || '').replace(/\r\n?/g, '\n'), rows = [], row = [], i = 0, n = s.length;
    while (i <= n) {
      var cell, m = s.charAt(i) === '"' ? /^"((?:[^"]|"")*)"(?=[\t\n]|$)/.exec(s.slice(i, i + 5000)) : null;
      if (m) { cell = m[1].replace(/""/g, '"'); i += m[0].length; }
      else {
        var j = i; while (j < n && s.charAt(j) !== '\t' && s.charAt(j) !== '\n') j++;
        cell = s.slice(i, j); i = j;
      }
      row.push(cell.trim());
      if (i >= n) { rows.push(row); break; }
      if (s.charAt(i) === '\n') { rows.push(row); row = []; }
      i++;
    }
    return rows;
  }
  function slParse(text) {
    var rows = slRows(text), out = { lists: {}, people: {}, nTrack: 0, nPeople: 0 };
    for (var r = 0; r < rows.length; r++) {
      var c = rows[r], at = -1;
      for (var k = 0; k < c.length; k++) if (SL.LIST_RE.test(c[k])) { at = k; break; }
      if (at < 0) continue;
      var name = c[at].toUpperCase(), track = '';
      if (at >= SL.PICKUP_GAP) track = c[at - SL.PICKUP_GAP];
      else if (at === 1 && SL.TRACK_RE.test(c[0])) track = c[0];         // chỉ 2 cột: mã, list
      if (track) {
        if (!SL.TRACK_RE.test(track)) continue;
        var l = out.lists[name] || (out.lists[name] = []);
        track = track.toUpperCase();
        // giữ thứ tự dòng: mã của DÒNG CUỐI là «Last Tracking ID» như For Picker
        var had = l.indexOf(track); if (had >= 0) l.splice(had, 1); else out.nTrack++;
        l.push(track);
      } else if (at <= 2) {
        out.people[name] = { packer: c[at + 4] || '', picker: c[at + 5] || '' };
        out.nPeople++;
      }
    }
    return out;
  }
  function slAdd(text) {
    var p = slParse(text), k, nl = 0;
    for (k in p.lists) if (Object.prototype.hasOwnProperty.call(p.lists, k)) { slData.lists[k] = p.lists[k]; nl++; }
    for (k in p.people) if (Object.prototype.hasOwnProperty.call(p.people, k)) slData.people[k] = p.people[k];
    if (nl) { slData.file = ''; slData.at = Date.now(); }     // đã dán tay thì không tự đọc đè lên
    slSave();
    slPlanClear();
    slFill();
    slConnShow();
    if (!nl && !p.nPeople) slMsg('No SL-… list found in what you pasted. Copy PICKUP columns G to AB, or PACKER columns C to H.', '#dc2626');
    else slMsg('Loaded: ' + nl + ' lists (' + p.nTrack + ' tracking numbers)' + (p.nPeople ? ' · names for ' + p.nPeople + ' lists' : '') + '.', '#16a34a');
  }
  function slSave() { try { sessionStorage.setItem(SL.DATA_KEY, JSON.stringify(slData)); } catch (e) {} }

  // ----- đọc file Pickup qua Web app -----
  function slConn() {
    var m = null; try { m = SL.CONN_RE.exec(localStorage.getItem(SL.CONN_KEY) || ''); } catch (e) {}
    return m ? { url: m[1], key: m[2] } : null;
  }
  // Nhận cả link cài đặt lẫn mã kết nối. Trả mã chuẩn, sai thì ''.
  function slCode(v) {
    v = String(v || '').trim();
    var m = SL.LINK_RE.exec(v);
    if (m) v = 'https://script.google.com/macros/s/' + m[1] + '/exec#' + m[2];
    try { m = SL.INST_RE.exec(decodeURIComponent(v)); } catch (e) { m = null; }
    if (m) v = m[1] + '#' + m[2];
    return SL.CONN_RE.test(v) ? v : '';
  }
  function slConnSave(code) {
    try { localStorage.setItem(SL.CONN_KEY, code); } catch (e) { slMsg('Browser storage is full. Setup not saved.', '#dc2626'); return; }
    slConnShow();
    slData.at = 0;
    slLoad();
  }
  function slConnSet() {
    var code = slCode(slQ('conn').value);
    if (!code) { slMsg('Wrong link. Copy the whole link.', '#dc2626'); return; }
    slQ('conn').value = '';
    slConnSave(code);
  }
  // 3.4: mở link cài đặt một lần là xong. Mã nằm sau dấu # nên không gửi lên máy chủ BigSeller; lưu xong xoá khỏi thanh địa chỉ.
  // 3.5: trang thật đổi địa chỉ thành ?status=new và làm mất phần # trước khi script chạy → đọc địa chỉ lúc mở trang.
  // Link KHÔNG được có «?status=…»: khi đó BigSeller gộp phần # vào tham số và gửi lên máy chủ.
  function slFromLink(ev) {
    var first = '';
    if (!ev) { try { first = performance.getEntriesByType('navigation')[0].name; } catch (e) {} }
    var code = slCode(location.hash) || slCode(first);
    if (!code) return;
    if (location.hash) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} }
    slBox.style.display = 'block'; mpBox.style.display = 'none';
    var c = slConn();
    // Máy đã nối với Web app khác thì không cho một link lạ đổi sang chỗ khác.
    if (c && code.indexOf(c.url + '#') !== 0) { slConnShow(); slMsg('This computer is already set up. Link not used.', '#b45309'); return; }
    slConnSave(code);
  }
  function slConnShow() {
    var on = !!slConn();
    slQ('connbox').style.display = on ? 'none' : 'block';
    slQ('main').style.display = on || Object.keys(slData.lists).length ? 'block' : 'none';
    slQ('filebox').style.display = on ? 'block' : 'none';
  }
  function slStale() { return !!slConn() && (slData.file || !Object.keys(slData.lists).length) && Date.now() - (slData.at || 0) > SL.STALE_MS; }
  function slRead(body) {
    var c = slConn();
    if (!c) return Promise.reject(new Error('This computer is not set up.'));
    body.key = c.key;
    // text/plain: Web app của Google không nhận kiểu JSON từ trang khác
    var stop = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (stop) stop.abort(); }, SL.READ_MAX_MS);
    return fetch(c.url, { signal: stop ? stop.signal : undefined, method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.text(); }).then(function (t) {
        clearTimeout(tm);
        var j; try { j = JSON.parse(t); } catch (e) { throw new Error('Google is busy. Try again in 1 minute.'); }
        if (!j.ok) throw new Error(j.error || 'unknown error');
        return j;
      }).catch(function (e) { clearTimeout(tm); throw e.name === 'AbortError' ? new Error('Google is too slow. Try again.') : e; });
  }
  // Đọc cả file. Trả Promise<true/false>; đang đọc dở thì dùng chung lần đọc đó.
  function slLoad() {
    var link = slQ('link').value.trim(), was = slData.file;
    if (!slConn()) return Promise.resolve(false);
    if (slLoading) return link ? slLoading.then(slLoad) : slLoading;     // dán link lúc đang đọc dở: đọc xong thì đọc tiếp link mới
    slQ('refresh').textContent = 'Reading…';
    slMsg(link ? 'Checking the new file…' : 'Reading the Pickup file…');
    slLoading = slRead(link ? { link: link } : {}).then(function (j) {
        var d = { lists: {}, people: {}, file: j.file, at: Date.now() }, n = 0, orders = 0, k;
        for (k in j.lists) if (Object.prototype.hasOwnProperty.call(j.lists, k)) { d.lists[k] = String(j.lists[k]).split(','); orders += d.lists[k].length; n++; }
        for (k in j.people) if (Object.prototype.hasOwnProperty.call(j.people, k)) d.people[k] = { packer: j.people[k][0] || '', picker: j.people[k][1] || '' };
        slData = d; slPlanClear(); slSave();
        if (link) { slQ('link').value = ''; slQ('linkbox').style.display = 'none'; }
        slFill();
        if (!n) slMsg('This file has no lists yet: ' + j.file, '#dc2626');
        else slMsg((link ? 'New file OK: ' + j.file + '\n' : 'Ready. ') + n + ' lists, ' + orders.toLocaleString('en-US') + ' orders.', '#16a34a');
        return true;
      }).catch(function (e) {
        slMsg((link ? 'Cannot use this link: ' : 'Cannot read the Pickup file: ') + e.message + (link && was ? '\nStill using: ' + was : ''), '#dc2626');
        if (/connect code/i.test(e.message)) slQ('connbox').style.display = 'block';
        if (/link first|not an? /i.test(e.message)) slQ('linkbox').style.display = 'block';
        return false;
      }).then(function (ok) { slLoading = null; slQ('refresh').textContent = 'Refresh'; return ok; });
    return slLoading;
  }
  // 4.2: list HÔM NAY (đồng hồ máy) lên đầu, rồi tới ngày gần hôm nay nhất; trong cùng ngày theo số.
  function slDay(name) {      // cách hôm nay mấy ngày (âm = đã qua), null = tên không có ngày; tên không ghi năm nên lấy năm gần nhất
    var m = /-(\d{2})(\d{2})-/.exec(name); if (!m) return null;
    var n = new Date(), t = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()), best = null;
    for (var y = -1; y <= 1; y++) { var d = Math.round((Date.UTC(n.getFullYear() + y, m[1] - 1, m[2]) - t) / 864e5); if (best === null || Math.abs(d) < Math.abs(best)) best = d; }
    return best;
  }
  function slOrder(names, lateLast) {
    var info = {};
    for (var i = 0; i < names.length; i++) { var d = slDay(names[i]); info[names[i]] = { d: d === null ? 9999 : d, late: /LATE/.test(names[i]) === !!lateLast ? 1 : 0 }; }
    return names.sort(function (a, b) {
      var x = info[a], y = info[b];
      return Math.abs(x.d) - Math.abs(y.d) || y.d - x.d || x.late - y.late || a.localeCompare(b, 'en', { numeric: true });
    });
  }
  // Ô tìm hiểu: 79 · late · late 1 · late1 · 1228-79 · SL-LATE-1228-01. Trả null nếu không phải kiểu này (khi đó tìm theo chữ).
  function slAsk(q) {
    var m = /^(?:SL\b[\s-]*)?(L(?:A(?:TE?)?)?)?[\s-]*(?:(\d{4})(?![\d])[\s-]*)?(\d+)?$/.exec(q);
    return m ? { late: !!m[1], day: m[2] || '', no: m[3] ? m[3].replace(/^0+/, '') : '' } : null;
  }
  function slHit(name, q, ask) {
    if (!ask) return name.indexOf(q) >= 0;
    return (!ask.late || /LATE/.test(name)) && (!ask.day || name.indexOf('-' + ask.day + '-') >= 0) &&
      (!ask.no || name.slice(name.lastIndexOf('-') + 1).replace(/^0+/, '') === ask.no);
  }
  function slLog() { try { return JSON.parse(localStorage.getItem(SL.LOG_KEY) || '[]') || []; } catch (e) { return []; } }
  function slLogAdd(rec) {
    var a = slLog(); a.push(rec);
    try { localStorage.setItem(SL.LOG_KEY, JSON.stringify(a.slice(-SL.LOG_MAX))); } catch (e) {}
  }
  function slQ(k) { return slBox.querySelector('[data-sl="' + k + '"]'); }
  function slMsg(t, color) { var m = slQ('msg'); m.textContent = t; m.style.color = color || '#111'; if (ltSheet && color === '#dc2626' && t.indexOf(ltSheet) >= 0) ltMsg(t, color); }
  function slFill(fresh) {
    var sel = slQ('list'), keep = sel.value, names = Object.keys(slData.lists), done = {}, log = slLog(), find = slQ('find').value.trim().toUpperCase();
    var ask = find ? slAsk(find) : null;
    if (find) names = names.filter(function (x) { return slHit(x, find, ask); });
    for (var i = 0; i < log.length; i++) done[log[i].list] = log[i];
    slOrder(names, !!ask && !ask.late);      // gõ số trơn thì list thường đứng trước list LATE cùng số
    slQ('file').textContent = slData.file ? slData.file + ' · ' + new Date(slData.at).toTimeString().slice(0, 5) : '';
    sel.innerHTML = '';
    for (var n = 0; n < names.length; n++) {
      var o = document.createElement('option'), d = done[names[n]];
      o.value = names[n];
      o.textContent = names[n] + ' (' + slData.lists[names[n]].length + ')' + (d ? '  ✓ opened ' + String(d.at).slice(5, 16).replace('T', ' ') : '');
      sel.appendChild(o);
    }
    if (!fresh && keep && names.indexOf(keep) >= 0) sel.value = keep;   // đang gõ tìm thì luôn lấy dòng đầu (list hôm nay)
    if (fresh && ask && !ask.no && names.length) {      // gõ «late» / «1228»: chọn sẵn list chưa in đầu tiên của ngày đó
      for (var f = 0; f < names.length && slDay(names[f]) === slDay(names[0]); f++) if (!done[names[f]]) { sel.value = names[f]; break; }
    }
    slHints(find ? names : [], done);
    slInfo();
  }
  // Gợi ý bấm được khi gõ mà có nhiều list trùng (late → LATE 01, 02…; 79 → 79 hôm nay, 79 hôm qua)
  function slHints(names, done) {
    var box = slQ('hints'); box.innerHTML = '';
    if (names.length < 2) return;
    names.slice(0, 12).forEach(function (n) {
      var b = mpEl('button', 'font:600 13px ' + FONT + ';padding:5px 9px;margin:4px 5px 0 0;border-radius:6px;cursor:pointer;border:1px solid #94a3b8', escapeHtml(n.replace(/^SL-/, '')) + (done[n] ? ' ✓' : ''));
      b.type = 'button'; b.setAttribute('data-name', n);
      b.addEventListener('click', function () { slQ('list').value = n; slPlanClear(); slEdit = ''; slInfo(); });
      box.appendChild(b);
    });
    if (names.length > 12) box.appendChild(mpEl('span', 'font-size:12px;color:#555', '+' + (names.length - 12) + ' more in the list below'));
  }
  function slInfo() {
    var name = slQ('list').value, who = slData.people[name] || {}, l = slData.lists[name];
    if (slEdit !== name) { slEdit = ''; slQ('picker').value = who.picker || ''; slQ('packer').value = who.packer || ''; }   // tên gõ tay thì giữ
    slQ('info').textContent = l ? l.length + ' orders · last: ' + l[l.length - 1] : (Object.keys(slData.lists).length ? 'List not found.' : '');
    var off = l ? slDay(name) : 0, hs = slQ('hints').children;
    slQ('day').textContent = off ? 'Not today: this list is for ' + /-(\d{4})-/.exec(name)[1].replace(/(..)(..)/, '$1/$2') + (off === -1 ? ' (yesterday)' : off === 1 ? ' (tomorrow)' : '') + '.' : '';
    for (var h = 0; h < hs.length; h++) if (hs[h].tagName === 'BUTTON') { var on = hs[h].getAttribute('data-name') === name; hs[h].style.background = on ? '#0f766e' : '#fff'; hs[h].style.color = on ? '#fff' : '#111'; }
    slBtnState();
  }
  function slBtnState() {
    var b = slQ('print'), name = slQ('list').value, plan = slPlan && slPlan.name === name;
    b.disabled = slBusy || !!slWait || !name;
    b.style.opacity = b.disabled ? '.45' : '1';
    b.style.background = plan ? '#fff' : '#1d4ed8';
    b.style.color = plan ? '#1d4ed8' : '#fff';
    b.textContent = slBusy ? 'Checking…' : slWait ? 'Opening ' + slWait + '…' : plan ? 'CHECK AGAIN' : 'PRINT ' + name;
    slQ('check').style.display = plan && !slBusy ? 'block' : 'none';
  }
  function slPlanClear() { slPlan = null; if (slBox) { slQ('check').innerHTML = ''; slBtnState(); } }

  // ----- 3.6: đối chiếu hai chiều file Pickup ↔ BigSeller -----
  function slState(row) { return String(row.state || row.viewStatus || '').trim().toLowerCase(); }
  function slSum(pairs) {
    var m = {};
    for (var i = 0; i < pairs.length; i++) { var k = String(pairs[i][0] || '(no SKU)').trim().toUpperCase(); m[k] = (m[k] || 0) + (Number(pairs[i][1]) || 0); }
    return m;
  }
  // Trả '' nếu giống nhau, không thì nêu đúng mã hàng lệch (cả mã chỉ có ở một bên).
  function slDiff(file, big) {
    var a = slSum(file), b = slSum(big), out = [], k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k) && a[k] !== (b[k] || 0)) out.push(k + ': file ' + a[k] + ', BigSeller ' + (b[k] || 0));
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k) && !Object.prototype.hasOwnProperty.call(a, k)) out.push(k + ': file 0, BigSeller ' + b[k]);
    return out.join('; ');
  }
  // 5.1 (28/12): kho ghi CB-2SHORT, BigSeller ghi CB2-SHORT → cùng hàng, không chặn in. Bỏ dấu gạch rồi so lại.
  // Gạch nằm GIỮA HAI CHỮ SỐ thì giữ: TNT2.20001-1CB2 và TNT2.200011-CB2 có thể là hai hàng khác nhau → vẫn dừng.
  function slDash(pairs) {
    return pairs.map(function (x) { return [String(x[0] || '').trim().replace(/-+/g, function (m, at, all) { return /\d/.test(all.charAt(at - 1)) && /\d/.test(all.charAt(at + m.length)) ? '-' : ''; }), x[1]]; });
  }
  // Trong cùng một đơn có hai mã chỉ khác dấu gạch thì không gộp, để người xem.
  function slSameButDash(file, big) {
    function n(o) { return Object.keys(slSum(o)).length; }
    var a = slDash(file), b = slDash(big);
    return n(a) === n(file) && n(b) === n(big) && !slDiff(a, b);
  }
  // «mã trong file = mã BigSeller» cho các mã chỉ khác dấu gạch, để ghi dòng nhắc trên tờ.
  function slDashPairs(file, big) {
    var by = {}, out = [], i, b = slDash(big), f = slDash(file);
    function up(x) { return String(x || '').trim().toUpperCase(); }
    for (i = 0; i < big.length; i++) by[up(b[i][0])] = up(big[i][0]);
    for (i = 0; i < file.length; i++) { var x = up(file[i][0]), y = by[up(f[i][0])]; if (y && y !== x) out.push(x + ' = ' + y); }
    return out;
  }
  // orders = [[mã, [[SKU, SL], …] | null], …] theo thứ tự trong file; more = { badRows, also }
  function slCompare(orders, res, more) {
    var p = { todo: [], done: [], dead: [], diff: [], dash: [], noItems: 0, tabs: {}, lines: [] }, i, k;
    for (i = 0; i < orders.length; i++) {
      var t = orders[i][0], ids = res.all[t] || [], todo = [], done = [], why = [];
      for (k = 0; k < ids.length; k++) {
        var row = res.rows[ids[k]], st = slState(row);
        if (SL.TODO[st]) todo.push(row); else if (SL.DONE[st]) done.push(row);
        else why.push(SL.DEAD[st] || 'unknown status "' + st + '"');
      }
      var use = todo.length ? todo : done;
      if (!use.length) { p.dead.push([t, why.length ? why.join(', ') : 'not found in BigSeller']); continue; }
      var big = [], qty = 0, ok = true, id = [], combo = false;
      for (k = 0; k < use.length; k++) {
        var it = use[k].orderItemList, tab = SL.TODO[slState(use[k])] || SL.DONE[slState(use[k])];
        id.push(use[k].id);
        if (k === 0) p.tabs[tab] = (p.tabs[tab] || 0) + 1;
        if (!it || !it.length) { ok = false; continue; }
        for (var n = 0; n < it.length; n++) { big.push([it[n].varSku || it[n].inventorySku, it[n].quantity]); qty += Number(it[n].quantity) || 0; if (it[n].group) combo = true; }
      }
      (todo.length ? p.todo : p.done).push({ t: t, rows: use, ids: id, qty: ok ? qty : NaN, combo: combo });
      if (!ok || !orders[i][1]) p.noItems++;
      else { var d = slDiff(orders[i][1], big); if (d) { if (slSameButDash(orders[i][1], big)) p.dash.push([t, slDashPairs(orders[i][1], big)]); else p.diff.push([t, d]); } }
    }
    // Mọi điểm lệch đều thành dòng báo, không cắt bớt.
    for (i = 0; i < p.dead.length; i++) p.lines.push(p.dead[i][0] + ': ' + p.dead[i][1] + '. Will not print.');
    for (i = 0; i < p.diff.length; i++) p.lines.push(p.diff[i][0] + ': products differ. ' + p.diff[i][1]);
    for (k in more.also) if (Object.prototype.hasOwnProperty.call(more.also, k)) p.lines.push(k + ': also in ' + more.also[k] + ' in the Pickup file.');
    if (more.badRows.length) p.lines.push('PICKUP rows without a good tracking number: ' + more.badRows.join(', '));
    if (p.noItems) p.lines.push('Products not checked for ' + p.noItems + ' orders.');
    return p;
  }

  // 4.0 (28/12 «cho sản phẩm to ra, lề đang bị chèn»): chữ sản phẩm 15 → 30px, số lượng 40px, chừa lề hai bên (~3mm trên tem 4 inch).
  // BigSeller đặt cứng cột theo px và vòng tròn số lượng theo cỡ chữ cũ (style ngay trên thẻ) → phải ghi đè bằng !important.
  SL.SHEET_CSS = (function () {
    var G = '.print_group ', H = G + '.summary_col_header>div', I = G + '.summary_col_item>div', c = '';
    function both(tail, css) { c += H + tail + ',' + I + tail + '{' + css + '}'; }
    c += '.print_group{box-sizing:border-box!important;padding:2mm 6mm 6mm!important}';
    c += G + '.info_a4{display:flex!important;justify-content:space-between;margin-top:4px!important}' + G + '.info_a4>div{width:auto!important;font-size:20px!important}';
    // Giữ đúng kiểu bảng: Chrome lặp lại phần đầu bảng (có tên list) trên từng tem khi tờ dài hơn một tem.
    c += G + 'table.table{display:table!important;table-layout:fixed!important;width:100%!important;border-collapse:collapse}' + G + 'table.table thead{display:table-header-group!important}' + G + 'table.table tbody{display:table-row-group!important}';
    c += G + 'table.table tr{display:table-row!important}' + G + 'table.table th,' + G + 'table.table td{display:table-cell!important;box-sizing:border-box!important;width:100%!important}';
    c += G + '.summary_col_header,' + G + '.summary_col_item{display:flex!important;width:100%!important;box-sizing:border-box;align-items:center!important}';
    both('', 'box-sizing:border-box;min-width:0!important;padding-right:8px!important;overflow-wrap:anywhere');
    // Cột BigSeller bật tắt được trong cài đặt (tem thật 28/12 không có V Name) → nhận cột theo data-ph do slCols gắn, không theo thứ tự.
    both('[data-ph="item"]', 'flex:1 1 0!important;width:auto!important');
    both('[data-ph="name"]', 'flex:0 0 30%!important;width:30%!important');
    both('[data-ph="shelf"]', 'flex:0 0 13%!important;width:13%!important;font-size:18px!important');
    both('[data-ph="qty"]', 'flex:0 0 16%!important;width:16%!important;padding-right:0!important');
    c += H + '{font-size:20px!important;line-height:1.3!important}' + G + '.item_info{width:100%!important}';
    c += G + '.item_info,' + G + '.item_info *,' + I + '[data-ph="name"] *{font-size:30px!important;line-height:1.15!important;font-weight:700!important}';
    c += G + '.list_item{break-inside:avoid}' + G + '.list_item td{padding-top:6px!important;padding-bottom:6px!important}';
    c += G + '.summary_quantity_main,' + G + '.summary_quantity_main *{font-size:40px!important;font-weight:700!important;line-height:1.2!important}';
    c += G + '.summary_quantity_main .circle{display:inline-block!important;width:auto!important;height:auto!important;min-width:52px;box-sizing:border-box;padding:0 9px!important;border:3px solid #000!important;border-radius:26px!important;text-align:center}';
    return c;
  })();
  // Gắn tên cho từng cột của bảng hàng (cột Shelf giữ nguyên theo ý anh 28/12). Thêm dòng tên list nhỏ vào đầu bảng để tem thứ 2 trở đi cũng có tên.
  function slCols(doc, job) {
    var g = doc.querySelector('.print_group'), hd = g && g.querySelector('.summary_col_header'), rows = g ? g.querySelectorAll('.summary_col_item') : [], i, k;
    if (!hd || !rows.length || hd.getAttribute('data-ph-done')) return;
    for (i = 0; i < hd.children.length; i++) {
      var c = hd.children[i], t = c.textContent.trim().toLowerCase(), kind = /quantity/.test(c.className) || i === hd.children.length - 1 ? 'qty' : i === 0 ? 'item' : /shelf/.test(t) ? 'shelf' : 'name';
      c.setAttribute('data-ph', kind);
      for (k = 0; k < rows.length; k++) if (rows[k].children[i]) rows[k].children[i].setAttribute('data-ph', kind);
    }
    hd.setAttribute('data-ph-done', '1');
    var nm = doc.createElement('div');
    nm.setAttribute('data-bssg', 'sl-again');
    nm.style.cssText = 'font:700 22px/1.2 Arial,Helvetica,sans-serif;color:#000;text-align:left;padding:2px 0';
    nm.textContent = job.name;
    hd.parentNode.insertBefore(nm, hd);
    // Số tem «1/2» ở lề dưới (Chrome cũ hoặc in không lề thì không có, không sao).
    var pg = doc.createElement('style');
    pg.textContent = '@page{@bottom-right{content:"' + job.name.replace(/[^A-Za-z0-9-]/g, '') + '  " counter(page) "/" counter(pages);font:700 8pt Arial,sans-serif;color:#000}}';
    doc.head.appendChild(pg);
  }
  // 3.8: tờ in ra giấy 4x6 inch → mọi cỡ chữ tính theo bề ngang khung (cqw = 1% bề ngang), giấy nào cũng to như nhau.
  // Cỡ chữ lớn nhất để một dòng nằm gọn trong «width» % bề ngang, không quá «max».
  function slFit(doc, text, width, max) {
    var g = doc.createElement('canvas').getContext('2d');
    g.font = '700 100px Arial,Helvetica,sans-serif';
    return Math.floor(Math.min(max, width / g.measureText(text).width * 100) * 10) / 10;
  }
  // Tên list tách 2 dòng ở dấu «-» nào cho chữ to nhất (SL-1228-79 → «SL-1228-» / «79»; SL-LATE-1228-01 → «SL-LATE-» / «1228-01»).
  function slNameRows(doc, name) {
    var best = [[name, slFit(doc, name, SL.NAME_W, SL.NAME_MAX)]], min = best[0][1];
    for (var i = name.indexOf('-'); i >= 0; i = name.indexOf('-', i + 1)) {
      if (i === name.length - 1) break;
      var a = name.slice(0, i + 1), b = name.slice(i + 1), x = slFit(doc, a, SL.NAME_W, SL.NAME_MAX), y = slFit(doc, b, SL.NAME_W, SL.NAME_MAX);
      if (Math.min(x, y) >= min) { min = Math.min(x, y); best = [[a, x], [b, y]]; }
    }
    return best;
  }
  // Mã QR (anh 28/12: «mã QR vuông, không muốn barcode»). Chữ hoa, số, gạch: tối đa 16 ký tự bản 1 mức Q, 38 ký tự bản 2 mức M. Trả các dòng '0101…'.
  function qrRows(text) {
    var A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', v = text.length <= 16 ? 1 : 2, nData = v === 1 ? 13 : 28, nEc = v === 1 ? 13 : 16, size = 17 + 4 * v;
    var bits = '', i, k, x, y, data = [], m = [], used = [];
    function put(n, len) { for (var b = len - 1; b >= 0; b--) bits += (n >> b) & 1; }
    if (text.length > 38) throw new Error('Too long for a QR code: ' + text);
    put(2, 4); put(text.length, 9);
    for (i = 0; i < text.length; i += 2) {
      var a = A.indexOf(text[i]), c = A.indexOf(text[i + 1] || '0'); if (a < 0 || c < 0) throw new Error('Cannot make a QR code: ' + text);
      if (i + 1 < text.length) put(a * 45 + c, 11); else put(a, 6);
    }
    bits += '0000'.slice(0, Math.min(4, nData * 8 - bits.length)); while (bits.length % 8) bits += '0';
    for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.substr(i, 8), 2));
    for (i = 0; data.length < nData; i++) data.push(i % 2 ? 17 : 236);
    // Reed-Solomon trên GF(256)
    var exp = [], log = []; for (i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 285; }
    function mul(p, q) { return p && q ? exp[(log[p] + log[q]) % 255] : 0; }
    var gen = [1]; for (i = 0; i < nEc; i++) { var g = gen.concat(0); for (k = 0; k < gen.length; k++) g[k + 1] ^= mul(gen[k], exp[i]); gen = g; }
    var rem = data.concat(gen.slice(1).map(function () { return 0; }));
    for (i = 0; i < nData; i++) { var f = rem[i]; if (f) for (k = 0; k < gen.length; k++) rem[i + k] ^= mul(gen[k], f); }
    var all = data.concat(rem.slice(nData)).map(function (n) { return ('0000000' + n.toString(2)).slice(-8); }).join('');
    for (y = 0; y < size; y++) { m.push([]); used.push([]); for (x = 0; x < size; x++) { m[y].push(0); used[y].push(0); } }
    function set(px, py, on) { if (px >= 0 && py >= 0 && px < size && py < size) { m[py][px] = on ? 1 : 0; used[py][px] = 1; } }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (p) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)); set(p[0] + dx, p[1] + dy, d !== 2 && d !== 4); } });
    for (i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    if (v === 2) for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) set(18 + x, 18 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    var fmt = (v === 1 ? 3 : 0) << 3, r = fmt; for (i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 1335); fmt = ((fmt << 10) | r) ^ 21522;      // mặt nạ 0
    function fb(n) { return (fmt >> n) & 1; }
    for (i = 0; i <= 5; i++) set(8, i, fb(i)); set(8, 7, fb(6)); set(8, 8, fb(7)); set(7, 8, fb(8)); for (i = 9; i < 15; i++) set(14 - i, 8, fb(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, fb(i)); for (i = 8; i < 15; i++) set(8, size - 15 + i, fb(i)); set(8, size - 8, 1);
    for (i = 0, x = size - 1; x > 0; x -= 2) { if (x === 6) x = 5; for (k = 0; k < size; k++) for (var j = 0; j < 2; j++) { var cx = x - j, up = ((x + 1) & 2) === 0, cy = up ? size - 1 - k : k; if (!used[cy][cx]) { m[cy][cx] = (all[i++] === '1' ? 1 : 0) ^ ((cx + cy) % 2 === 0 ? 1 : 0); } } }
    return m.map(function (row) { return row.join(''); });
  }
  function qrSvg(text, css) {
    var q = qrRows(text), n = q.length, r = '';
    q.forEach(function (row, y) { for (var x = 0; x < n; x++) if (row[x] === '1') r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>'; });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" style="display:block;' + css + '">' + r + '</svg>';
  }
  // BigSeller vẽ mã vạch dài của số SL → ẩn đi, thay bằng QR cùng nội dung. Không thấy mã vạch hay số SL thì để nguyên tờ của BigSeller.
  function slQr(head, sl, no) {
    var c = head.querySelector('canvas'), d;
    if (!c || !sl || head.querySelector('[data-bssg="sl-qr"]')) return;
    d = head.ownerDocument.createElement('div'); d.setAttribute('data-bssg', 'sl-qr'); d.style.cssText = 'padding:14px 14px 8px;display:inline-block;background:#fff';
    d.innerHTML = qrSvg(sl, 'width:168px;height:168px');
    c.style.display = 'none'; c.parentNode.insertBefore(d, c);
    no.style.cssText += ';font-size:28px;font-weight:700;line-height:1.1';      // máy quét không đọc được thì gõ số này
  }
  // Khung tên list, chèn trên cùng tờ in. Gọi lại nhiều lần vẫn chỉ có 1 khung (F5 trang in thì chèn lại).
  function slStamp(doc, job) {
    var head = doc.querySelector('.print_group .print_head') || doc.querySelector('.print_group');
    if (!head) return '';
    if (!doc.querySelector('[data-bssg="sl-stamp"]')) {
      var d = doc.createElement('div');
      d.setAttribute('data-bssg', 'sl-stamp');
      d.style.cssText = 'container-type:inline-size;border:2px solid #000;margin-bottom:8px;color:#000;overflow:hidden;font-family:Arial,Helvetica,sans-serif;line-height:1.25';
      var rows = slNameRows(doc, job.name), big = '', side = '';
      for (var r = 0; r < rows.length; r++) big += '<div style="font-size:' + rows[r][1] + 'cqw;font-weight:700;line-height:1;white-space:nowrap">' + escapeHtml(rows[r][0]) + '</div>';
      var info = [['Picker', job.picker || '__________'], ['Packer', job.packer || '__________'], ['Orders', job.found + (job.found !== job.total ? ' of ' + job.total : '')], ['Last tracking', job.last]];
      for (r = 0; r < info.length; r++) side += '<div style="font-size:2.6cqw">' + info[r][0] + ': </div><div style="font-size:' + (r < 3 ? 3.6 : slFit(doc, info[r][1], SL.SIDE_W, 3.6)) + 'cqw;font-weight:700;line-height:1.1;margin-bottom:.8cqw;overflow-wrap:anywhere">' + escapeHtml(info[r][1]) + ' </div>';
      d.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:1cqw 1.5cqw">' +
        '<div data-bssg="sl-name">' + big + '</div><div style="width:' + SL.SIDE_W + 'cqw;flex:none">' + side + '</div></div>' +
        '<div style="font-size:2.9cqw;padding:.5cqw 1.5cqw 1cqw;overflow-wrap:anywhere">' + (job.notes.length ? job.notes.map(escapeHtml).join('<br>') : 'Checked: same as the Pickup file.') + (job.dash ? '<br>' + escapeHtml(job.dash) : '') + '</div>';
      head.insertBefore(d, head.firstChild);
      // Tờ BigSeller rộng cố định 210mm, bảng hàng 771px: in giấy 4 inch bị cắt bên phải (mất cả cột Qty).
      // Giấy hẹp thì thu cả tờ cho vừa bề ngang, từng nấc 2mm (không dàn lại dòng vì cột rộng cố định). Giấy A4 giữ nguyên.
      var css = doc.createElement('style'), fit = '';
      for (var mm = 160; mm >= 50; mm -= 2) fit += '@media print and (max-width:' + mm + 'mm){.print_group{zoom:' + ((mm - 2) / 210).toFixed(3) + '}}';
      css.textContent = fit + SL.SHEET_CSS;
      doc.head.appendChild(css);
      doc.title = job.name;
    }
    var els = head.querySelectorAll('div,span,p');
    for (var i = 0; i < els.length; i++) {
      if (!els[i].children.length && /^SL\d{8,}$/.test((els[i].textContent || '').trim())) { slQr(head, els[i].textContent.trim(), els[i]); return els[i].textContent.trim(); }
    }
    return '';
  }
  // Tờ BigSeller vẽ ra phải đủ số kiện, số món như đã kiểm; lệch hoặc không đọc được thì đóng dấu STOP và không tự in.
  function slSheetBad(doc, job) {
    var tx = (doc.querySelector('.print_group') || doc.body).textContent, out = [];
    function num(re) { var m = re.exec(tx); return m ? Number(m[1].replace(/,/g, '')) : null; }
    var pk = num(/Package Qty:\s*([\d,]+)/i), it = num(/Total Items:\s*([\d,]+)/i);
    if (pk !== job.packages) out.push('BigSeller sheet shows ' + (pk == null ? '?' : pk) + ' packages, expected ' + job.packages);
    // BigSeller tách hàng combo thành từng món lẻ (thử thật: 167 món trên đơn → 203 món trên tờ) → có combo thì chỉ bắt lỗi thiếu
    if (!isNaN(job.items) && (it == null || it < job.items || (!job.combo && it !== job.items)))
      out.push('BigSeller sheet shows ' + (it == null ? '?' : it) + ' items, expected ' + job.items);
    if (doc.querySelectorAll('.print_group').length > 1) out.push('BigSeller made more than one sheet');
    return out.join('. ');
  }
  function slWatch(w, job) {
    var t0 = Date.now(), logged = false, stop = false;
    slWait = job.name; slBtnState();
    function free() { if (slWait === job.name) { slWait = ''; slBtnState(); } }
    function tick() {
      if (stop) return;
      bgTimer(logged ? 1000 : SL.STAMP_EVERY_MS, tick);
      try {
        if (w.closed) { stop = true; free(); if (!logged) slMsg(job.name + ': the sheet was closed before it was ready. Not printed.', '#dc2626'); return; }
        if (!logged && Date.now() - t0 > 60000) {
          t0 = Infinity; free();
          slMsg(job.name + ' did not open. Close that tab and print again.', '#dc2626');
        }
        if (!/summaryList\.htm/.test(w.location.pathname)) return;
        var no = slStamp(w.document, job), doc = w.document;
        slCols(doc, job); stMap(doc, job);
        if (no && !logged && doc.querySelector('.print_group .list_item')) {   // đủ số list + bảng hàng rồi mới in
          logged = true;
          job.bad = slSheetBad(doc, job);
          if (!job.bad) slLogAdd({ list: job.name, bs: no, orders: job.found, at: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19) });
          free();
          if (job.bad) slFill(); else slNext(job.name);
          if (job.bad) slMsg(job.name + ': STOP. ' + job.bad + '. Do not use this sheet. Print again.', '#dc2626');
          else slMsg(job.name + ' is ready. ' + job.found + ' orders.' + (job.gone ? '\n' + job.gone + ' not on the sheet (see the note on it).' : '') + (job.picker ? '' : '\nNo picker name in PACKER.') + (job.map ? '\nStickers: open Scan to Print (button below), choose the document tab, scan the barcode of this sheet.' : ''), job.picker && !job.gone ? '#16a34a' : '#b45309');
          if (job.auto && !job.bad) bgTimer(300, function () { try { w.focus(); w.print(); } catch (e2) { slMsg('Press Ctrl+P in the new tab to print ' + job.name + '.', '#b45309'); } });
        }
        if (job.bad && !doc.querySelector('[data-bssg="sl-stop"]') && doc.querySelector('[data-bssg="sl-stamp"]')) {
          var x = doc.createElement('div');
          x.setAttribute('data-bssg', 'sl-stop');
          x.style.cssText = 'background:#dc2626;color:#fff;font-size:5cqw;font-weight:700;padding:1cqw 1.5cqw';
          x.textContent = 'STOP: ' + job.bad;
          doc.querySelector('[data-bssg="sl-stamp"]').insertBefore(x, doc.querySelector('[data-bssg="sl-stamp"]').firstChild);
        }
      } catch (e) {}
    }
    tick();
  }
  function slTab() {
    // Mở cửa sổ ngay trong cú bấm, nếu chờ tìm đơn xong mới mở thì Chrome chặn popup.
    var w = window.open('about:blank', '_blank');
    if (!w) slMsg('Chrome blocked the new tab. Allow pop-ups for bigseller.com, then print again.', '#dc2626');
    return w;
  }

  // Đọc list từ file + tìm đơn ở mọi tab + so. Khớp hết thì in luôn, có gì lệch thì dừng và hiện ra.
  function slPrint() {
    var name = slQ('list').value;
    if (slBusy || slWait) return;
    if (!name || !slData.lists[name]) { slMsg('List not found. Check the number.', '#dc2626'); return; }
    if (mpBusy) { slMsg('Mark printed is still running. Please wait.', '#b45309'); return; }
    var w = slTab(); if (!w) return;
    try { w.document.body.textContent = 'Checking ' + name + '…'; } catch (e) {}
    mpBusy = slBusy = true; mpStop = false; slPlanClear(); mpRefresh();
    slMsg('Checking ' + name + '…');
    var live = false, more = { badRows: [], also: {} }, orders = null;
    var saved = function () { return slData.lists[name].map(function (t) { return [t, null]; }); };
    (slLoading || Promise.resolve()).then(function () {
    if (!slData.lists[name]) throw new Error('This list is not in the Pickup file.');
    slMsg('Checking ' + name + '…');
    live = !!slConn() && !!slData.file;
    return live ? slRead({ list: name }).catch(function (e) {
      // Google lỗi: không lặng lẽ dùng bản cũ, phải bấm lần nữa.
      if (Date.now() - slOldOk < 120000) return null;
      slOldOk = Date.now();
      throw new Error(e.message + '\nPress PRINT again to use the list read at ' + new Date(slData.at || 0).toTimeString().slice(0, 5) + '.');
    }) : null;
    }).then(function (j) {
      if (j && j.file !== slData.file) {
        return slLoad().then(function () { throw new Error('The Pickup file was changed to: ' + j.file + '\nCheck the list number and press PRINT again.'); });
      }
      if (j && !j.orders) j = null;
      if (j) {
        if (!j.orders.length && !j.badRows.length) throw new Error(name + ' is not in the Pickup file any more.');
        orders = j.orders; more = { badRows: j.badRows || [], also: j.also || {} };
        slData.lists[name] = orders.map(function (o) { return o[0]; });
        var pp = j.people && j.people[name];
        slData.people[name] = { packer: pp ? pp[0] : '', picker: pp ? pp[1] : '' };
        slSave();
        if (slQ('list').value === name) slInfo();
      } else orders = saved();
      if (!orders.length) throw new Error('No good tracking numbers in ' + name + '.');
      return mpLookup(orders.map(function (o) { return o[0]; }), null, 'all');
    }).then(function (res) {
      var p = slCompare(orders, res, more);
      p.name = name; p.at = Date.now(); p.total = orders.length; p.last = orders[orders.length - 1][0];
      p.picker = slQ('list').value === name ? slQ('picker').value.trim() : (slData.people[name] || {}).picker || '';
      p.packer = slQ('list').value === name ? slQ('packer').value.trim() : (slData.people[name] || {}).packer || '';
      // 4.2 (28/12 «miễn in đúng, loại trừ cancelled là được»): chỉ vướng đơn đã huỷ thì bỏ các đơn đó, in luôn phần còn lại
      // (tờ in ghi rõ mã đã bỏ). Khách mới xin huỷ, không tìm thấy, lệch hàng, đã giao… vẫn dừng để người dùng xem.
      var gone = p.dead.filter(function (x) { return /^(Canceled|Voided)(, (Canceled|Voided))*$/.test(x[1]); }).length;
      if (p.lines.length === gone && !p.done.length && p.todo.length) { slOpen(w, p, false); return; }
      w.close();
      slPlan = p; slReport(p);
    }).catch(function (e) {
      try { w.close(); } catch (e3) {}
      slMsg('NOT PRINTED: ' + name + '\n' + e.message, '#dc2626');
    }).then(function () { mpBusy = slBusy = false; slBtnState(); mpRefresh(); });
  }

  function slReport(p) {
    var box = slQ('check'), nTodo = p.todo.length, nDone = p.done.length, tabs = [], k;
    for (k in p.tabs) if (Object.prototype.hasOwnProperty.call(p.tabs, k)) tabs.push(k + ' ' + p.tabs[k]);
    if (p.dead.length) tabs.push('Cannot print ' + p.dead.length);
    box.innerHTML = '';
    box.appendChild(mpEl('div', 'font-weight:700;font-size:15px;color:#dc2626', 'NOT PRINTED YET. Please check:'));
    box.appendChild(mpEl('div', 'font-weight:600', escapeHtml('File: ' + p.total + ' orders. BigSeller: ' + (tabs.join(' · ') || 'none'))));
    var ls = mpEl('div', 'max-height:150px;overflow:auto;font-size:12px;margin-top:4px;white-space:pre-wrap');
    ls.textContent = (nDone ? [nDone + ' orders are already shipped.'] : []).concat(p.lines).map(function (x) { return '• ' + x; }).join('\n');
    box.appendChild(ls);
    function btn(key, label, withDone, color) {
      var b = mpButton(label, true);
      b.style.cssText += ';background:' + color + ';border-color:' + color + ';font-size:15px;padding:8px 12px';
      b.setAttribute('data-sl', key);
      b.addEventListener('click', function () {
        if (slBusy || slWait || mpBusy || slPlan !== p) return;
        if (Date.now() - p.at > SL.PLAN_MS) { slPrint(); return; }
        p.picker = slQ('picker').value.trim(); p.packer = slQ('packer').value.trim();
        var w = slTab(); if (w) slOpen(w, p, withDone);
      });
      box.appendChild(b);
    }
    if (nTodo) btn('go-todo', 'Print ' + nTodo + (nDone ? ' not shipped' : ' orders'), false, '#dc2626');
    if (nDone) btn('go-all', nTodo ? 'Print all ' + (nTodo + nDone) : 'Print ' + nDone + ' shipped orders again', true, '#b45309');
    slMsg(nTodo + nDone ? '' : 'Nothing to print for ' + p.name + '.', '#dc2626');
  }

  // ===== 5.2: STICKER RA THEO SẢN PHẨM (bản thử, mặc định TẮT) =====
  //   Bật trên MỘT máy: mở …/web/order/index.htm#phstickers=on. Tắt: #phstickers=off.
  //   BigSeller giữ đúng thứ tự mã đơn lúc mở tờ summary list: quét số SL… ở trang Scan to Print thì tem ra theo thứ tự đó (thử 28/12).
  //   → xếp đơn theo sản phẩm thật trước khi mở tờ, rồi in lên tờ bảng «sticker số mấy là hàng gì».
  //   Sort Merchant SKU của BigSeller không dùng được cho đơn có quà: hai sản phẩm chính nằm xen kẽ nhau.
  var ST = {
    ON_KEY: 'bssg_stickers', SCAN_URL: '/web/order/scanToPrint.htm',
    GIFT: /^(VCPH\d*|TNT2\.2000gift)$/i,      // quà, voucher: không dùng để xếp. Cùng LT.IGNORE (thankyoucard, test) là 6 mã anh đã duyệt 28/12
    MIN: 3, LINES: 24                         // họ từ 3 đơn mới tách tập riêng, tối đa 24 tập một list
  };
  window.__bssgST = ST;
  function stOn() { try { return localStorage.getItem(ST.ON_KEY) === 'on'; } catch (e) { return false; } }
  function stFlag() {
    var m = /#phstickers=(on|off)$/.exec(location.hash); if (!m) return;
    try { if (m[1] === 'on') localStorage.setItem(ST.ON_KEY, 'on'); else localStorage.removeItem(ST.ON_KEY); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
    slMsg('Stickers by product: ' + (stOn() ? 'ON' : 'OFF') + ' on this computer.', '#16a34a');
  }
  // Hàng thật trong một đơn, combo bóc ra từng món: { MÃ: [số lượng, tên] }
  function stGoods(rows) {
    var m = {};
    function add(sku, n, title) {
      sku = String(sku || '').trim();
      if (!sku || LT.IGNORE.test(sku) || ST.GIFT.test(sku)) return;
      var k = sku.toUpperCase(), o = m[k] || (m[k] = [0, '']);
      o[0] += n; o[1] = o[1] || String(title || '').trim() || sku;
    }
    rows.forEach(function (r) {
      (r.orderItemList || []).forEach(function (it) {
        var q = Number(it.quantity) || 1, g = it.varSkuGroupVoList;
        if (it.group && g && g.length) g.forEach(function (x) { add(x.varSku, q * (Number(x.num) || 1), x.varSkuTitle); });
        else add(it.inventorySku || it.varSku, q, it.inventorySkuTitle);
      });
    });
    return m;
  }
  // Xếp thành từng tập để packer xé ra (28/12):
  //   đơn một sản phẩm trước, các họ hàng theo tên A→Z; cùng mã, chỉ khác đuôi (-1, -2, -CB4) là một họ, nằm cạnh nhau.
  //   Họ có từ MIN đơn: mỗi màu/cỡ một tập, kể cả màu chỉ có 1 đơn (anh chốt 28/12). Họ ít đơn hơn gom chung một tập A→Z.
  //   Đơn nhiều sản phẩm để cuối: giống hệt nhau từ MIN đơn là một tập, còn lại gom một tập. Món giá 0 vẫn là sản phẩm.
  // Trả { use: đơn đã xếp, map: [[từ, đến, tên, có tên riêng], …], cuts: mã đơn cuối mỗi tập }. Mỗi mã đơn BigSeller (kiện) là một sticker.
  function stCmp(a, b) { return a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }) || (a < b ? -1 : a > b ? 1 : 0); }
  function stSort(use) {
    var g = {}, fam = {}, fams = [], few = [], mixes = [], none = [], out = [], map = [], cuts = [], n = 0, piles;
    use.forEach(function (u, i) {
      var m = stGoods(u.rows || []), ks = Object.keys(m), sum = 0;
      ks.sort(function (a, b) { return stCmp(m[a][1], m[b][1]) || stCmp(a, b); });
      ks.forEach(function (k) { sum += m[k][0]; });
      var key = ks.slice().sort().join('\n'), o = g[key] || (g[key] = { key: key, sku: ks[0], kinds: ks.length, name: ks.map(function (k) { return m[k][1]; }).join(' + '), orders: [] });
      o.orders.push([sum, i, u]);
    });
    function byName(a, b) { return stCmp(a.name, b.name) || stCmp(a.key, b.key); }
    function size(list) { return list.reduce(function (t, o) { return t + o.orders.length; }, 0); }
    Object.keys(g).forEach(function (k) {
      var o = g[k];
      if (!o.kinds) none.push(o);
      else if (o.kinds > 1) mixes.push(o);
      else { var f = o.sku.replace(/-(\d+|CB[^-]*(-BOX)?)$/, ''); if (!fam[f]) fams.push(fam[f] = []); fam[f].push(o); }
    });
    fams.forEach(function (f) { f.sort(byName); });
    fams.sort(function (a, b) { return byName(a[0], b[0]); });
    mixes.sort(byName);
    // min: số đơn để có tập riêng. List quá nhiều tập thì nâng dần cho bảng vừa tờ.
    function cut(min) {
      var res = [], rest = [];
      few = [];
      function add(name, list, own) { if (list.length) res.push({ name: name, list: list, own: own }); }
      fams.forEach(function (f) {
        if (size(f) < min) { few = few.concat(f); return; }
        f.forEach(function (o) { add(o.name, [o], true); });
      });
      add('Other products, A to Z', few, false);
      mixes.forEach(function (o) { if (o.orders.length >= min) add(o.name, [o], true); else rest.push(o); });
      add('Other orders with 2 or more products', rest, false);
      add('No product found, read the sticker', none, false);
      return res;
    }
    for (var min = ST.MIN; (piles = cut(min)).length > ST.LINES && min < use.length; min++);
    piles.forEach(function (p) {
      var from = n + 1;
      p.list.forEach(function (o) {
        o.orders.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (x) { out.push(x[2]); n += x[2].ids.length; });
      });
      map.push([from, n, p.name, p.own]);
      cuts.push(out[out.length - 1].ids.slice(-1)[0]);
    });
    return { use: out, map: map, cuts: cuts };
  }
  // Cho phần in sticker: rows = đơn BigSeller sẽ in → thứ tự in, và đơn nào là sticker cuối của một tập (chỗ kẻ vạch xé).
  ST.plan = function (rows) {
    var seen = {}, so = stSort(rows.filter(function (r) { return !seen[r.id] && (seen[r.id] = 1); }).map(function (r) { return { ids: [r.id], rows: [r] }; }));
    return { ids: so.use.map(function (u) { return u.ids[0]; }), cuts: so.cuts, map: so.map };
  };
  // Bảng số sticker, nằm dưới khung tên list.
  function stMap(doc, job) {
    var st = doc.querySelector('[data-bssg="sl-stamp"]');
    if (!job.map || !st || doc.querySelector('[data-bssg="st-map"]')) return;
    var d = doc.createElement('div');
    d.setAttribute('data-bssg', 'st-map');
    d.style.cssText = 'border-top:2px solid #000;padding:.8cqw 1.5cqw;font-size:3.4cqw;line-height:1.2';
    d.innerHTML = '<div style="font-size:2.9cqw">Stickers in this order. Only when you scan the QR code of this sheet to print them:</div>' + job.map.map(function (x) {
      return '<div style="display:flex;gap:2cqw;break-inside:avoid"><b style="flex:0 0 17cqw">' + x[0] + (x[1] > x[0] ? '-' + x[1] : '') + '</b><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + escapeHtml(x[2].length > 70 ? x[2].slice(0, 69) + '…' : x[2]) + '</span><b style="flex:none">' + (x[1] - x[0] + 1) + '</b></div>';
    }).join('');
    st.appendChild(d);
  }

  function slOpen(w, p, withDone) {
    var use = withDone ? p.todo.concat(p.done) : p.todo, map = null, ids = [], seen = {}, items = 0, combo = false, i, k, notes = [];
    if (stOn()) {
      // Hai đơn chung một mã BigSeller thì số thứ tự sẽ lệch → bỏ trùng trước khi đánh số.
      var once = {}, uniq = use.every(function (u) { return u.ids.every(function (x) { return !once[x] && (once[x] = 1); }); });
      var so = stSort(use); use = so.use; if (uniq) map = so.map;
    }
    for (i = 0; i < use.length; i++) { items += use[i].qty; combo = combo || use[i].combo; for (k = 0; k < use[i].ids.length; k++) if (!seen[use[i].ids[k]]) { seen[use[i].ids[k]] = 1; ids.push(use[i].ids[k]); } }
    if (p.done.length) notes.push(p.done.length + ' orders already shipped' + (withDone ? ' (on this sheet)' : ' (not on this sheet)'));
    if (p.dead.length) notes.push('Not on this sheet: ' + p.dead.map(function (x) { return x[0] + ' (' + x[1] + ')'; }).join(', '));
    if (p.diff.length) notes.push('Products differ from the Pickup file: ' + p.diff.map(function (x) { return x[0]; }).join(', '));
    if (p.lines.length > p.dead.length + p.diff.length) notes.push.apply(notes, p.lines.slice(p.dead.length + p.diff.length));
    // Dòng nhắc nhỏ, không tính là lỗi: tờ in vẫn đúng, chỉ là cách ghi mã khác nhau.
    var dash = '', pairs = {};
    if (p.dash && p.dash.length) {
      p.dash.forEach(function (x) { x[1].forEach(function (y) { pairs[y] = 1; }); });
      pairs = Object.keys(pairs);
      dash = 'Same product, only the dash in the code is different (' + p.dash.length + ' orders). File = BigSeller: ' + pairs.slice(0, 4).join(', ') + (pairs.length > 4 ? ' and ' + (pairs.length - 4) + ' more' : '') + '.';
    }
    var job = { name: p.name, dash: dash, gone: p.dead.length, picker: p.picker, packer: p.packer, total: p.total, found: use.length, last: p.last, auto: slQ('auto').checked,
      packages: ids.length, items: items, combo: combo, notes: notes, map: map, key: SL.KEY_PREFIX + Date.now() + '-phmp' };
    var v = ids.join(','), saved = false;
    // sessionStorage của tab in là đủ (thử thật 28/12) → không làm đầy thêm localStorage của BigSeller.
    try { w.sessionStorage.setItem(job.key, v); saved = true; } catch (e1) {}
    if (!saved) { try { localStorage.setItem(job.key, v); saved = true; } catch (e2) {} }
    if (!saved) { w.close(); slMsg('NOT PRINTED: browser storage is full.', '#dc2626'); return; }
    w.location.href = location.origin + SL.PRINT_URL + encodeURIComponent(job.key);
    slWatch(w, job);
    slPlanClear();
    slMsg('Opening ' + job.name + '…');
  }
  // Tờ in ra đủ rồi mới nhảy sang list kế tiếp CÙNG NGÀY. Nhảy sớm thì bấm PRINT lần nữa sẽ in nhầm list (anh gặp 28/12).
  // Bỏ ô tìm, không thì tìm «74» sẽ nhảy sang list 74 của hôm trước. Hết ngày, hoặc người dùng đã chọn list khác, thì đứng yên.
  function slNext(name) {
    if (slQ('list').value !== name) { slFill(); return; }
    slEdit = '';
    slQ('find').value = ''; slFill();
    var sel = slQ('list'), nx = null, day = /-\d{4}-/.exec(name);
    for (var o = 0; o < sel.options.length - 1; o++) if (sel.options[o].value === name) nx = sel.options[o + 1].value;
    sel.value = nx && day && nx.indexOf(day[0]) >= 0 ? nx : name;
    slInfo();
  }

  // Nút mở trang quét in của BigSeller, chỉ hiện trên máy đang bật thử.
  function slStickBtn() {
    var old = slBox && slBox.querySelector('[data-sl="scan"]');
    if (!slBox) return;
    if (!stOn()) { if (old) old.remove(); return; }
    if (old) return;
    var b = mpButton('Print stickers (Scan to Print)', false);
    b.setAttribute('data-sl', 'scan'); b.style.cssText += ';display:block;width:100%;margin:8px 0 0;font-size:15px;padding:8px';
    b.addEventListener('click', function () { window.open(ST.SCAN_URL, '_blank'); });
    slQ('btns').appendChild(b);
  }

  function slBuild() {
    if (slBox) return;
    slBtn = mpEl('div', 'position:fixed;left:156px;bottom:14px;z-index:2147483600;background:#0f766e;color:#fff;' +
      'font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', '&#128203; Summary list');
    slBtn.setAttribute('data-bssg', 'sl-btn');
    slBtn.title = 'Print the BigSeller summary list with our list name and picker on it';
    slBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483601;width:440px;max-width:92vw;max-height:80vh;overflow:auto;' +
      'background:#fff;color:#111;border:2px solid #0f766e;border-radius:8px;padding:12px 14px;font:13px/1.45 ' + FONT +
      ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;');
    slBox.setAttribute('data-bssg', 'sl-box');
    var inp = 'width:100%;box-sizing:border-box;font-family:inherit;font-size:14px;padding:6px 8px;margin-top:2px', lnk = 'color:#1d4ed8;cursor:pointer;text-decoration:underline;margin-left:8px';
    slBox.innerHTML =
      '<div style="font-weight:700;font-size:16px;margin-bottom:4px">Print summary list ' +
      '<span style="float:right;cursor:pointer;font-size:18px" data-sl="close">&times;</span></div>' +
      '<div data-sl="connbox" style="display:none;background:#fef3c7;padding:8px;border-radius:6px">First time: open the install link from your manager, or paste it here.' +
      '<input data-sl="conn" type="password" autocomplete="off" style="' + inp + '"><span data-sl="connbtn"></span></div>' +
      '<div data-sl="main">' +
      '<label style="display:block;font-weight:700">List number<input data-sl="find" autocomplete="off" placeholder="79 or late 1" style="' + inp + ';font-size:22px;font-weight:700"></label>' +
      '<div data-sl="hints"></div><select data-sl="list" style="' + inp + '"></select>' +
      '<div data-sl="info" style="font-size:12px;color:#333;margin-top:2px"></div>' +
      '<div data-sl="day" style="font-size:13px;font-weight:700;color:#b45309"></div>' +
      '<div style="display:flex;gap:8px;margin-top:4px"><label style="flex:1">Picker<input data-sl="picker" style="' + inp + '"></label>' +
      '<label style="flex:1">Packer<input data-sl="packer" style="' + inp + '"></label></div>' +
      '<div data-sl="btns"></div>' +
      '<div data-sl="check" style="display:none;margin-top:8px;padding:8px;border:2px solid #dc2626;border-radius:6px;background:#fef2f2"></div></div>' +
      '<div data-sl="msg" style="margin-top:6px;white-space:pre-wrap;font-weight:600"></div>' +
      '<div data-sl="filebox" style="margin-top:8px;border-top:1px solid #e5e7eb;padding-top:6px;font-size:12px"><span data-sl="file" style="color:#0f766e"></span>' +
      '<span data-sl="refresh" style="' + lnk + '">Refresh</span><span data-sl="change" style="' + lnk + '">New file</span>' +
      '<div data-sl="linkbox" style="display:none">Paste the new Pickup file link:<input data-sl="link" autocomplete="off" style="' + inp + '"></div></div>' +
      '<details style="margin-top:4px;font-size:12px;color:#555"><summary style="cursor:pointer">More</summary>' +
      '<label style="display:block"><input type="checkbox" data-sl="auto" checked> Open the print window for me</label>' +
      'File cannot be read? Paste PICKUP columns <b>G to AB</b> here, then PACKER columns <b>C to H</b>.' +
      '<textarea data-sl="txt" style="width:100%;height:40px;margin-top:4px;font:12px monospace;box-sizing:border-box" placeholder="Ctrl+V"></textarea></details>' +
      '<div style="color:#888;font-size:11px;margin-top:6px">v' + VERSION + '</div>';
    var b = mpButton('PRINT', true);
    b.style.cssText += ';display:block;width:100%;font-size:18px;padding:10px;margin:8px 0 0';
    b.setAttribute('data-sl', 'print');
    slQ('btns').appendChild(b);
    var bc = mpButton('Save', true);
    slQ('refresh').addEventListener('click', slLoad);
    slQ('change').addEventListener('click', function () { slQ('linkbox').style.display = 'block'; slQ('link').focus(); });
    slQ('link').addEventListener('input', function () { if (!this.value.trim()) return;
      if (/\/spreadsheets\/d\/[\w-]{20,}/.test(this.value)) slLoad();       // dán link là đọc luôn
      else slMsg('This is not a Google Sheet link.' + (slData.file ? '\nStill using: ' + slData.file : ''), '#dc2626');
    });
    slQ('find').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) slPrint(); });
    slQ('picker').addEventListener('input', function () { slEdit = slQ('list').value; });
    slQ('packer').addEventListener('input', function () { slEdit = slQ('list').value; });
    slQ('connbtn').appendChild(bc); bc.addEventListener('click', slConnSet);
    slQ('find').addEventListener('input', function () { slPlanClear(); slFill(true); });
    document.body.appendChild(slBtn);
    document.body.appendChild(slBox);
    slBtn.addEventListener('click', function () {
      var open = slBox.style.display === 'none';
      slBox.style.display = open ? 'block' : 'none';
      if (open) { mpBox.style.display = 'none'; slConnShow(); slBtnState(); if (slStale() && !slBusy) slLoad(); slQ(slConn() ? 'find' : 'conn').focus(); }
    });
    mpBtn.addEventListener('click', function () { slBox.style.display = 'none'; });
    slQ('close').addEventListener('click', function () { slBox.style.display = 'none'; });
    // Dán hàng chục nghìn dòng: đọc thẳng clipboard, không đổ vào ô chữ cho đỡ đơ.
    slQ('txt').addEventListener('paste', function (ev) {
      var t = ev.clipboardData && ev.clipboardData.getData('text/plain');
      if (!t) return;
      ev.preventDefault(); slAdd(t);
    });
    slQ('txt').addEventListener('change', function () { if (this.value.trim()) { slAdd(this.value); this.value = ''; } });
    slQ('list').addEventListener('change', function () { slPlanClear(); slEdit = ''; slInfo(); });
    b.addEventListener('click', slPrint);
    slStickBtn();
    try { var old = JSON.parse(sessionStorage.getItem(SL.DATA_KEY) || 'null'); if (old && old.lists && old.people) slData = old; } catch (e) {}
    slFill();
  }

  // ===== 5.3: PRINT STICKER: quét mã trên tờ summary list (hoặc gõ tên list) là in cả tập tem =====
  //   Dùng plugin in của BigSeller (ws://localhost:21319), cùng lệnh với trang Scan to Print. Thử thật 28/12 bằng đơn thủ công:
  //   · tem ra đúng thứ tự gửi đi; · plugin chỉ nhận MỘT list một lúc, list gửi thêm bị từ chối (không in nhầm máy) → ở đây xếp hàng chờ;
  //   · máy in đang chọn là chung cho cả plugin → chọn lại máy in ngay trước mỗi list.
  //   In song song (thử 28/12): máy nào đang chạy print-helper thì plugin chỉ xuất PDF («Batch Export», ~0,2 giây/tem), rồi helper gửi cả tập
  //   ra máy in đã chọn. Mỗi máy in một hàng riêng nên 3 máy chạy cùng lúc, sticker tiêu đề nằm cuối cùng một lệnh in. Không có helper thì plugin in thẳng như cũ.
  //   Không tự gửi lại khi không chắc đã in tới đâu: đọc lại cờ «đã in» rồi để người dùng quyết định.
  var PS = {
    LABEL_URL: '/api/v1/print/print/', PROGRESS_URL: '/api/v1/print/print/getOrderPrintProgress.json', WEB_CHUNK: 25, WEB_LINES: 4, WEB_POLL_MS: 600, WEB_MAX_MS: 120000, WEB_BUSY_MS: 1500, WEB_BUSY_MAX: 60,
    LOG_URL: '/api/v1/order/operate/log.json', REAL: /^auto mark .*label printed/i, LOG_WAIT_MS: 700, LOG_BUSY_MAX: 60, DONE_KEY: 'bssg_ps_done_v1',
    WS: 'ws://localhost:21319', PUID_URL: '/api/v1/print/getPuidNew.json', SL_URL: '/api/v1/order/orderByPackingListNo.json', CHECK_URL: '/api/v1/order/scanPrint/beforeCheck.json',
    SLOT_KEY: 'bssg_ps_slots', WAS_KEY: 'bssg_ps_was', BACK_MS: 1500, COLORS: ['#1d4ed8', '#c2410c', '#15803d', '#7e22ce'], IDLE_MS: 30000, CONFIRM: true, AGAIN_MS: 5000, TITLE_KEY: 'bssg_ps_title', MIN_VER: '1.2.6.3', HELPER: 'http://localhost:21420', EXPORT: 'Batch Export', POLL_MS: 700,
    OPEN_MS: 4000, REPLY_MS: 10000, QUIET_MS: 60000,      // im lặng 60 giây khi đang in = coi như đứt
    BUSY_EVERY_MS: 3000, BUSY_MAX_MS: 1200000, TITLE_WAIT_MS: 1500
  };
  window.__bssgPS = PS;
  var psBox = null, psBtn = null, psJobs = [], psRunning = false, psSeq = 0;

  function psQ(k) { return psBox.querySelector('[data-ps="' + k + '"]'); }
  function psGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function psPut(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // ----- nói chuyện với plugin -----
  function psWs() {
    return new Promise(function (ok, no) {
      var bad = function () { no(new Error('The BigSeller print plugin is not running on this computer. Open it, then scan again.')); }, w, tm;
      try { w = new WebSocket(PS.WS); } catch (e) { bad(); return; }
      tm = setTimeout(function () { bad(); try { w.close(); } catch (e) {} }, PS.OPEN_MS);
      w.onopen = function () { clearTimeout(tm); ok(w); };
      w.onerror = function () { clearTimeout(tm); bad(); };
    });
  }
  // Gửi một lệnh, chờ câu trả lời của đúng lệnh đó.
  function psCall(w, method, params, reply) {
    return new Promise(function (ok, no) {
      var tm = setTimeout(function () { end(); no(new Error('The print plugin does not answer (' + method + '). Restart it, then scan again.')); }, PS.REPLY_MS);
      function end() { clearTimeout(tm); w.removeEventListener('message', on); w.removeEventListener('close', shut); }
      function shut() { end(); no(new Error('The print plugin was closed. Open it, then scan again.')); }
      function on(e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && reply.indexOf(m.method) >= 0) { end(); ok(m); } }
      w.addEventListener('message', on); w.addEventListener('close', shut);
      w.send(JSON.stringify({ method: method, params: params }));
    });
  }
  function psPrinters() {
    return psWs().then(function (w) {
      return psCall(w, 'getPrinter', null, ['getPrinter', 'getPrinterResponse']).then(function (m) { w.close(); return Array.isArray(m.data) ? m.data : []; }, function (e) { w.close(); throw e; });
    });
  }
  // ----- lấy tem thẳng từ BigSeller, không qua plugin (helper 1.5+) -----
  // Đường «Batch Export» của plugin mở hộp «Select an export location» sau mỗi list và không tắt được (29/12) → dùng đường in PDF thường của BigSeller.
  // Đo 29/12: gộp 50 đơn cùng sàn cùng hãng mất ~15 giây; từng đơn một ~0,6 giây nhưng gọi dồn thì bị chặn; trộn hãng thì bị từ chối. Đường này KHÔNG đánh dấu «đã in».
  // Trang nào của đơn nào: đọc mã đơn trong lớp chữ của PDF. Không chắc 100% thì bỏ bản gộp, lấy lại từng đơn một.
  function psLabel(list) {      // các đơn cùng sàn, cùng hãng → ArrayBuffer của PDF
    var mark = '' + Date.now() + Math.floor(Math.random() * 1000000), x = list[0], end = Date.now() + PS.WEB_MAX_MS, busy = 0, lost = 0;
    var body = { orderIds: list.map(function (o) { return String(o.orderId); }), mark: mark };
    if (/lazada/i.test(x.platform || '')) body.isLazada = true;
    function start() {
      return mpPost(PS.LABEL_URL + (x.templateType === 'self' ? 'selfLabel' : 'label') + '/many.json', body).catch(function (e) {
        if (!/frequent|busy|频繁|thường xuyên/i.test(String(e.message)) || ++busy > PS.WEB_BUSY_MAX) throw e;
        return mpSleep(PS.WEB_BUSY_MS).then(start);
      });
    }
    function poll() {
      if (Date.now() > end) throw new Error('BigSeller is too slow.');
      return fetch(PS.PROGRESS_URL + '?mark=' + mark + '&type=lable', { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (j) { lost = 0; return j; }, function (e) { if (++lost > 5) throw e; return {}; }).then(function (j) {
        var d = j.data && typeof j.data === 'object' ? j.data : j, st = String(d.status || '');
        if (d.fileUrl && /^(finish|upload_completed)$/.test(st)) return String(d.fileUrl).replace(/^http:/, 'https:');
        if (/fail/.test(st)) throw new Error(String(d.error || 'BigSeller could not make this sticker.'));
        return mpSleep(PS.WEB_POLL_MS).then(poll);
      });
    }
    function load(url, n) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('Sticker file: ' + r.status); return r.arrayBuffer(); }).catch(function (e) { if (n >= 3) throw e; return mpSleep(1000).then(function () { return load(url, n + 1); }); });
    }
    return start().then(function () { end = Date.now() + PS.WEB_MAX_MS; return poll(); }).then(function (u) { return load(u, 1); });
  }
  // Chữ của từng trang. Chỉ hiểu kiểu PDF mà BigSeller tạo (iText); gặp gì lạ thì ném lỗi, nơi gọi sẽ lấy từng đơn một.
  function psPdfText(buf) {
    var u = new Uint8Array(buf), s = new TextDecoder('latin1').decode(u), ob = {}, fonts = {}, re = /(?:^|[\r\n])(\d+) 0 obj/g, m;
    while ((m = re.exec(s))) {
      var a = m.index + m[0].length, e = s.indexOf('endobj', a), st = s.indexOf('stream', a), has = st > 0 && st < e;
      ob[m[1]] = { h: s.slice(a, has ? st : e), at: has ? st + (s.charAt(st + 6) === '\r' ? 8 : 7) : 0 };
      if (has) { var ln = /\/Length (\d+)(?! 0 R|\d)/.exec(ob[m[1]].h); if (ln) re.lastIndex = ob[m[1]].at + Number(ln[1]); }
    }
    function all(rx, t) { var o = [], x; while ((x = rx.exec(t))) o.push(x); return o; }
    function data(n) {
      var o = ob[n]; if (!o || !o.at) return Promise.resolve('');
      if (!o.p) {
        var l = /\/Length (\d+)( 0 R)?/.exec(o.h), b = u.slice(o.at, o.at + Number(l[2] ? ob[l[1]].h : l[1]));
        o.p = (/FlateDecode/.test(o.h) ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer() : Promise.resolve(b)).then(function (x) { return new TextDecoder('latin1').decode(x); });
      }
      return o.p;
    }
    function chars(hex) { return hex.match(/.{4}/g).map(function (c) { return String.fromCharCode(parseInt(c, 16)); }).join(''); }
    function cmap(n) {
      return data(n).then(function (t) {
        var r = {};
        all(/beginbfchar([\s\S]*?)endbfchar/g, t).forEach(function (b) { all(/<(\w+)>\s*<(\w+)>/g, b[1]).forEach(function (p) { r[parseInt(p[1], 16)] = chars(p[2]); }); });
        all(/beginbfrange([\s\S]*?)endbfrange/g, t).forEach(function (b) { all(/<(\w+)>\s*<(\w+)>\s*<(\w+)>/g, b[1]).forEach(function (p) { var x = parseInt(p[1], 16), y = parseInt(p[2], 16), z = parseInt(p[3], 16); for (var i = x; i <= y; i++) r[i] = String.fromCharCode(z + i - x); }); });
        return r;
      });
    }
    function dict(h, k) {      // «/Font << … >>» hoặc «/Font 12 0 R»
      var i = h.indexOf('/' + k); if (i < 0) return '';
      var v = h.slice(i + k.length + 1), r = /^\s*(\d+) 0 R/.exec(v), d = 0, j;
      if (r) return ob[r[1]].h;
      for (j = 0; j < v.length; j++) { var w = v.substr(j, 2); if (w === '<<') { d++; j++; } else if (w === '>>') { d--; j++; if (!d) break; } }
      return v.slice(0, j + 1);
    }
    function font(n) { return fonts[n] || (fonts[n] = Promise.resolve().then(function () { var h = ob[n].h, t = /\/ToUnicode (\d+)/.exec(h); return (t ? cmap(t[1]) : Promise.resolve(null)).then(function (map) { return { two: /Identity-H/.test(h), map: map }; }); })); }
    function text(h, parts, deep) {
      var res = dict(h, 'Resources') || h, F = {}, X = {}, out = [];
      all(/\/([\w.+-]+) (\d+) 0 R/g, dict(res, 'XObject')).forEach(function (x) { X[x[1]] = x[2]; });
      return Promise.all(all(/\/([\w.+-]+) (\d+) 0 R/g, dict(res, 'Font')).map(function (x) { return font(x[2]).then(function (f) { F[x[1]] = f; }); })).then(function () { return Promise.all(parts.map(data)); }).then(function (ts) {
        var f = null;
        all(/\/([\w.+-]+) [\d.]+ Tf|\/([\w.+-]+) Do\b|\(((?:\\[\s\S]|[^\\()])*)\)|<([0-9A-Fa-f]+)>|\bET\b/g, ts.join('\n')).forEach(function (x) {
          if (x[1]) { f = F[x[1]]; return; }
          if (x[2]) { var n = X[x[2]]; if (n && deep < 5 && /\/Form/.test(ob[n].h)) out.push(text(ob[n].h, [n], deep + 1)); return; }
          if (x[3] === undefined && !x[4]) { out.push(' '); return; }
          var r = x[4] ? (x[4].match(/../g) || []).map(function (c) { return String.fromCharCode(parseInt(c, 16)); }).join('')
            : x[3].replace(/\\([0-7]{1,3}|[\s\S])/g, function (z, c) { return /^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[c] || c; });
          var o = '', i; if (f && f.two) for (i = 0; i + 1 < r.length; i += 2) o += (f.map && f.map[r.charCodeAt(i) * 256 + r.charCodeAt(i + 1)]) || ''; else for (i = 0; i < r.length; i++) o += (f && f.map && f.map[r.charCodeAt(i)]) || r.charAt(i);
          out.push(o);
        });
        return Promise.all(out);
      }).then(function (a) { return a.join(''); });
    }
    return Promise.resolve().then(function () {
      var pages = [], root = Object.keys(ob).filter(function (n) { return /\/Type\s*\/Catalog/.test(ob[n].h); })[0];
      (function walk(n) { var k = /\/Kids\s*\[([^\]]*)\]/.exec(ob[n].h); if (k) all(/(\d+) 0 R/g, k[1]).forEach(function (x) { walk(x[1]); }); else pages.push(n); })(/\/Pages (\d+)/.exec(ob[root].h)[1]);
      return Promise.all(pages.map(function (n) { var c = /\/Contents\s*(\[[^\]]*\]|\d+ 0 R)/.exec(ob[n].h); return text(ob[n].h, all(/(\d+) 0 R/g, c[1]).map(function (x) { return x[1]; }), 0); }));
    });
  }
  // → [[số trang của đơn 1], [của đơn 2], …] hoặc null khi không chắc. Đủ mọi đơn, đúng thứ tự đã xin; trang không có mã chỉ được là trang 2 của đơn ngay trước nó.
  function psPages(texts, list) {
    var out = list.map(function () { return []; }), now = -1;
    for (var p = 0; p < texts.length; p++) {
      var t = texts[p].replace(/\s+/g, '').toUpperCase(), hit = [];
      list.forEach(function (x, i) { if ([x.platformOrderId, x.trackingNo].some(function (c) { c = String(c || '').toUpperCase(); return c.length > 5 && t.indexOf(c) >= 0; })) hit.push(i); });
      if (hit.length > 1 || (!hit.length && now < 0)) return null;
      if (hit.length) { if (hit[0] !== now && hit[0] !== now + 1) return null; now = hit[0]; }
      out[now].push(p + 1);
    }
    return now === list.length - 1 ? out : null;
  }
  function psUpload(buf) {
    return fetch(PS.HELPER + '/pdf', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: buf }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'The sticker helper refused a sticker.'); return j.id; });
  }
  function psWeb(good, onProg) {      // → [{ id, pages }] theo đúng thứ tự in
    var groups = {}, todo = [], by = {}, got = 0, dead = false;
    good.forEach(function (x) { var k = [x.platform, x.shippingCarrierName, x.templateType].join('|'); (groups[k] = groups[k] || []).push(x); });
    Object.keys(groups).forEach(function (k) { for (var i = 0; i < groups[k].length; i += PS.WEB_CHUNK) todo.push(groups[k].slice(i, i + PS.WEB_CHUNK)); });
    function keep(list, buf, pages) { return psUpload(buf).then(function (id) { list.forEach(function (x, i) { by[x.orderId] = pages ? { id: id, pages: pages[i] } : { id: id }; }); got += list.length; if (!dead) onProg(got); }); }
    function one(list) {
      if (list.length === 1) return psLabel(list).then(function (buf) { return keep(list, buf, null); }, function (e) { throw new Error('Sticker of order ' + list[0].platformOrderId + ': ' + e.message); });
      return psLabel(list).then(function (buf) { return psPdfText(buf).then(function (t) { return psPages(t, list); }).catch(function () { return null; }).then(function (pages) { return { buf: buf, pages: pages }; }); }, function () { return { pages: null }; }).then(function (r) {
        if (r.pages) return keep(list, r.buf, r.pages);
        list.forEach(function (x) { todo.push([x]); });
      });
    }
    function line() { return todo.length && !dead ? one(todo.shift()).then(line) : null; }
    function run() { var a = []; for (var i = 0; i < PS.WEB_LINES; i++) a.push(Promise.resolve().then(line)); return Promise.all(a).then(function () { return todo.length ? run() : null; }); }
    return run().then(function () { return good.map(function (x) { if (!by[x.orderId]) throw new Error('Sticker of order ' + x.platformOrderId + ' is missing.'); return by[x.orderId]; }); }).catch(function (e) { dead = true; throw e; });
  }
  // ----- print-helper: chương trình nhỏ trên PC, nhận PDF và in song song -----
  function psHelp(path, body) {
    return fetch(PS.HELPER + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) } : {}).then(function (r) { return r.json(); });
  }
  function psHasHelper() { return psHelp('/ping').then(function (j) { return j && j.ok ? j : null; }, function () { return null; }); }
  // Vạch xé ở đáy tem cuối mỗi tập (ST.plan). Có sticker tiêu đề thì tem cuối list không cần vạch, để tiêu đề dính liền với tập cuối.
  function psCuts(job, good) {
    var is = {}, out = [];
    job.cuts.forEach(function (x) { is[x] = 1; });
    good.forEach(function (x, i) { if (is[x.orderId] && !(i === good.length - 1 && psTitleOn())) out.push(i); });
    return out;
  }
  function psPaper(job, f, good, near) {
    var id = job.id + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), n = 0;
    function lost() { var e = new Error('The sticker helper stopped.'); e.unsure = true; return e; }
    function send() { return psHelp('/print', { id: id, printer: job.printer, name: job.name, orders: good.map(function (x) { return x.platformOrderId; }), near: near, pdfs: job.pdfs || undefined, cuts: psCuts(job, good), title: psTitleOn() ? psTitleData(job, f, good) : null }).catch(function () { if (++n > 3) throw lost(); return mpSleep(1000).then(send); }); }
    return send().then(function (j) {
      if (!j.ok) throw new Error('NOT ON PAPER: ' + j.error);
      var miss = 0;
      function look() {
        return psHelp('/job?id=' + encodeURIComponent(id)).then(function (s) { miss = 0; return s; }, function () { if (++miss > 10) throw lost(); return null; }).then(function (s) {
          if (s && !s.ok) throw lost();
          if (s && s.done > 0 && job.onPaper) job.onPaper();
          if (s && s.state === 'done') return;
          if (s && s.state === 'error') { var e = new Error('The printer stopped at ' + s.done + ' of ' + s.pages + ': ' + s.error + '.'); e.unsure = true; throw e; }
          if (s) psSet(job, s.state === 'waiting' ? 'Waiting for this printer…' : 'Sending to the printer ' + s.done + ' of ' + (s.pages || good.length));
          return mpSleep(PS.POLL_MS).then(look);
        });
      }
      return look();
    });
  }
  function psVerOk(v) {
    var a = String(v || '').split('.'), b = PS.MIN_VER.split('.');
    for (var i = 0; i < b.length; i++) { var d = (Number(a[i]) || 0) - Number(b[i]); if (d) return d > 0; }
    return true;
  }
  function psBusyMsg(m) { return /under printing/i.test(String(m.message || '')); }
  // Gửi đúng MỘT lần. Trả { sent, ok, err }. e.busy = plugin đang in list khác (chưa in gì) → được phép gửi lại.
  function psSend(w, list, onProg) {
    return new Promise(function (ok, no) {
      var tm, last = { ok: 0, err: 0 };
      function end() { clearTimeout(tm); w.removeEventListener('message', on); w.removeEventListener('close', shut); }
      function lost(t) { end(); var e = new Error(t); e.unsure = true; e.done = (last.files || []).map(function (x) { return x.orderId; }); no(e); }
      function shut() { lost('The print plugin was closed while printing.'); }
      function beat() { clearTimeout(tm); tm = setTimeout(function () { lost('The print plugin stopped answering while printing.'); }, PS.QUIET_MS); }
      function on(ev) {
        var m; try { m = JSON.parse(ev.data); } catch (x) { return; }
        if (!m) return;
        if (m.method !== 'printProcess' && m.code && m.code !== 'SUCCESS' && /print/i.test(m.method || '')) {
          end(); var e = new Error(m.message || 'The print plugin refused this list.'); if (psBusyMsg(m)) e.busy = true; no(e); return;
        }
        beat();
        if (m.method !== 'printProcess' || !m.data) return;
        var done = Array.isArray(m.data.printSuccess) ? m.data.printSuccess : [];
        last = { ok: Number(m.data.printSuccessCount) || 0, err: Number(m.data.printErrorCount) || 0, files: done };
        onProg(last);
        if (last.ok + last.err >= list.length) { end(); ok(last); }
      }
      w.addEventListener('message', on); w.addEventListener('close', shut); beat();
      w.send(JSON.stringify({ method: 'scanPrint', params: [{ orderList: list }] }));
    });
  }

  // ----- tìm list -----
  function psAsk(text, opts) { var e = new Error(text); e.ask = opts || []; return e; }
  function psNameOf(sl, tracks) {      // số SL… của BigSeller → tên list của kho: nhật ký máy này, không có thì dò mã vận đơn trong file Pickup
    var log = slLog(), i, k, hit = {}, best = '';
    for (i = log.length - 1; i >= 0; i--) if (log[i].bs === sl) return log[i].list;
    var has = {}; tracks.forEach(function (t) { if (t) has[String(t).toUpperCase()] = 1; });
    for (k in slData.lists) if (Object.prototype.hasOwnProperty.call(slData.lists, k)) slData.lists[k].forEach(function (t) { if (has[String(t).toUpperCase()]) hit[k] = (hit[k] || 0) + 1; });
    for (k in hit) if (hit[k] * 2 > tracks.length && (!best || hit[k] > hit[best])) best = k;
    return best;
  }
  function psFresh() { return slStale() ? slLoad() : Promise.resolve(); }
  function psPick(job) {               // chữ gõ tay → một tên list, không chắc thì hỏi
    var q = job.text, ask = slAsk(q), names = Object.keys(slData.lists), full = names.filter(function (n) { return n.toUpperCase() === q; });
    if (full.length) return full[0];
    if (!names.length) throw new Error(slConn() ? 'Cannot read the Pickup file. Open Summary list, press Refresh, then try again.' : 'This computer is not set up. Ask the manager for the setup link and open it one time.');
    names = slOrder(ask && !ask.no ? [] : names.filter(function (n) { return slHit(n, q, ask) && (!ask || ask.late || !/LATE/.test(n)); }), false);
    if (!names.length) throw new Error('List not found: ' + q);
    var now = names.filter(function (n) { return slDay(n) === 0; });
    if (now.length === 1 && !(ask && ask.day)) return now[0];
    if (names.length === 1 && (slDay(names[0]) === 0 || (ask && ask.day))) return names[0];
    throw psAsk(now.length || names.length > 1 ? 'Which list?' : 'This list is not for today. Print it?', names.slice(0, 6).map(function (n) { return ['Print ' + n, { text: n.toUpperCase() }]; }));
  }
  // Trả { name, sl, ids theo thứ tự in, rows }
  // Chữ gõ tay → tên list. Không thấy list hôm nay thì đọc lại file một lần: list có thể vừa mới thêm.
  function psFind1(job) {
    function today() { var a = slAsk(job.text); return Object.keys(slData.lists).some(function (n) { return n.toUpperCase() === job.text || (slDay(n) === 0 && slHit(n, job.text, a) && (!a || a.late || !/LATE/.test(n))); }); }
    return psFresh().then(function () { return !today() && slConn() && Date.now() - (slData.at || 0) > PS.AGAIN_MS ? slLoad() : null; }).then(function () { return psPick(job); });
  }
  function psFind(job) {
    if (/^SL\d{8,}$/.test(job.text)) {
      return mpPostRetry(PS.SL_URL, 'packingListNo=' + encodeURIComponent(job.text), true).then(function (j) {
        var a = (j && j.data) || []; if (!Array.isArray(a)) a = a.rows || a.list || a.orderList || [];
        if (!a.length) throw new Error('BigSeller cannot find ' + job.text + '. Scan again.');
        return { sl: job.text, name: '', rows: a, ids: a.map(function (x) { return x.id; }) };
      });
    }
    return psFind1(job).then(function (name) {
      job.name = name; psDraw();
      return (slConn() && slData.file ? slRead({ list: name }) : Promise.resolve(null)).then(function (j) {
        if (j && j.file !== slData.file) throw new Error('The Pickup file was changed. Open Summary list, press Refresh, then try again.');
        var tr = j && j.orders ? j.orders.map(function (o) { return o[0]; }) : slData.lists[name].slice();
        if (!tr.length) throw new Error(name + ' has no orders in the Pickup file.');
        return mpLookupNow(tr).then(function (res) {
          var use = [], miss = [];
          tr.forEach(function (t) { var ids = res.all[String(t).toUpperCase()] || res.all[t] || []; if (ids.length) use.push({ t: t, rows: ids.map(function (i) { return res.rows[i]; }), ids: ids }); else miss.push(t); });
          var seen = {}, ids = [], rows = [];
          use.forEach(function (u) { u.ids.forEach(function (x, i) { if (!seen[x]) { seen[x] = 1; ids.push(x); rows.push(u.rows[i]); } }); });
          if (!ids.length) throw new Error('BigSeller has no orders of ' + name + '.');
          var log = slLog(), sl = ''; for (var i = log.length - 1; i >= 0 && !sl; i--) if (log[i].list === name) sl = log[i].bs;
          return { sl: sl, name: name, rows: rows, ids: ids, miss: miss };
        });
      });
    });
  }
  // Đơn có trong file Pickup mà không nằm trong những gì sắp in (tờ summary list in lúc trước đã bỏ đơn huỷ) → tra xem vì sao.
  function psRest(f, all) {
    var out = { canceled: 0, bad: [] }, has = {}, miss;
    all.forEach(function (x) { if (x.trackingNo) has[String(x.trackingNo).toUpperCase()] = 1; });
    miss = (f.miss || ((f.name && slData.lists[f.name]) || [])).filter(function (t) { return !has[String(t).toUpperCase()]; });
    if (!miss.length) return Promise.resolve(out);
    return mpLookupNow(miss).then(function (res) {
      miss.forEach(function (t) {
        var st = (res.all[String(t).toUpperCase()] || res.all[t] || []).map(function (i) { return slState(res.rows[i]); });
        if (!st.length) out.bad.push('not found in BigSeller');
        else if (st.every(function (x) { return /^(canceled|cancelled|voided)$/.test(x); })) out.canceled++;
        else out.bad.push(f.miss ? 'not found in BigSeller' : 'in the Pickup file but not on this sheet');
      });
      return out;
    });
  }
  // mpLookup dừng khi mpStop = true (nút Stop của Mark printed) → chờ phần đó xong rồi mới tìm.
  function mpLookupNow(list) {
    if (mpBusy) return mpSleep(1000).then(function () { return mpLookupNow(list); });
    mpStop = false; return mpLookup(list, null, 'all');
  }
  function psCheck(ids) {
    return mpPostRetry(PS.CHECK_URL, 'orderIdList=' + encodeURIComponent(ids.join(',')) + '&pluginVersion=' + PS.MIN_VER, true).then(function (j) {
      var a = (j && j.data && j.data.allList) || [], by = {};
      a.forEach(function (x) { by[x.orderId] = x; });
      return ids.map(function (i) { return by[i]; }).filter(Boolean);      // luôn theo thứ tự của mình
    });
  }

  // ----- đã in ra giấy chưa? -----
  // Đơn nào cũng được Mark printed một lần lúc upload, nên cờ «đã in» của BigSeller không nói lên gì. Nhật ký từng đơn thì phân biệt được (soi 28/12):
  //   «Mark as … printed» = bấm đánh dấu tay · «Auto mark as shipping label printed» = plugin đã in tem thật. Có giờ và tài khoản, máy nào cũng đọc được.
  // Đọc từng đơn mất ~0,2 giây và gọi dồn thì bị từ chối → chia đơn theo số lần in (printNum), xem vài đơn mỗi nhóm; thấy có tem thật mới đọc hết nhóm.
  function psNums(list) {
    var body = mpListBody(list.map(function (x) { return x.platformOrderId; }), 1, 'all'), n = {}, got = 0;
    body.searchType = 'orderNo';
    function page() {
      return mpPostRetry(MP.LIST_URL, body).then(function (j) {
        var pg = (j && j.data && j.data.page) || {}, rows = pg.rows || [];
        rows.forEach(function (x) { n[x.id] = Number(x.printNum) || 0; }); got += rows.length;
        if (rows.length && got < Number(pg.totalSize || 0)) { body.pageNo++; return page(); }
        return n;
      });
    }
    return page();
  }
  // Có đơn đã in mà nhật ký trống trơn (gặp 2 trên 99 đơn, 29/12) → tin số lần in: từ 2 trở lên là đã ra giấy (lần 1 là đánh dấu lúc upload).
  function psHistory(id, num, tries) {      // → các lần in tem thật: [{ at, who }]
    return fetch(PS.LOG_URL + '?id=' + id, { credentials: 'include', headers: { language: 'en_US' } }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.code !== 0) throw new Error(j.msg || 'code ' + j.code);
      var out = [], any = false;
      (j.data || []).forEach(function (g) { Object.keys(g).forEach(function (k) { if (Array.isArray(g[k])) g[k].forEach(function (x) { any = true; if (x && PS.REAL.test(x.contentKey || '')) out.push({ at: x.operateDate || '', who: String(x.userName || '').split('@')[0] }); }); }); });
      return any || !(num >= 2) ? out : [{ at: '', who: '' }];
    }).catch(function (e) {
      // Đo 29/12: gọi dồn thì BigSeller khoá khoảng 10 giây («too frequent») → chờ cho hết khoá, tối đa ~2 phút. Lỗi khác thì chỉ thử 5 lần.
      var slow = /frequent/i.test(String(e.message)); tries = tries || 0;
      if (tries >= (slow ? PS.LOG_BUSY_MAX : 4)) throw new Error('Cannot read the print history. Not printed. Scan again.');
      return mpSleep(PS.LOG_WAIT_MS * (slow ? 3 : Math.min(tries + 1, 4))).then(function () { return psHistory(id, num, tries + 1); });
    });
  }
  function psPaperHistory(list, onProg) {      // → { mã đơn: [{ at, who }] }, chỉ các đơn đã ra giấy
    var out = {};
    return psNums(list).then(function (num) {
      var groups = {};
      list.forEach(function (x) { var n = num[x.orderId]; if (n === undefined) n = '?'; if (n !== 0) (groups[n] = groups[n] || []).push(x.orderId); });
      function read(ids) { var i = 0; function next() { if (i >= ids.length) return null; var id = ids[i++]; return (out[id] !== undefined ? Promise.resolve(out[id]) : psHistory(id, num[id])).then(function (h) { out[id] = h; if (onProg) onProg(Object.keys(out).length); return next(); }); } return Promise.resolve(next()); }
      return Object.keys(groups).reduce(function (p, n) {
        return p.then(function () {
          var ids = groups[n], pick = ids.length <= 10 ? ids : [0, 1, 2, 3, 4].map(function (i) { return ids[Math.round(i * (ids.length - 1) / 4)]; });
          return read(pick).then(function () { if (pick.length < ids.length && pick.some(function (i) { return out[i].length; })) return read(ids); });
        });
      }, Promise.resolve());
    }).then(function () { var r = {}; Object.keys(out).forEach(function (k) { if (out[k].length) r[k] = out[k]; }); return r; });
  }
  // Nhật ký của máy này, để nói được máy in số mấy.
  function psLog() { try { return JSON.parse(psGet(PS.DONE_KEY) || '[]') || []; } catch (e) { return []; } }
  function psLogAdd(job, n) { var a = psLog(); a.push({ list: job.name, sl: job.sl || '', n: n, p: psSlots().indexOf(job.printer) + 1, at: psNow() }); psPut(PS.DONE_KEY, JSON.stringify(a.slice(-300))); }
  function psWhen(hist, job) {
    var last = null; Object.keys(hist).forEach(function (k) { hist[k].forEach(function (h) { if (!last || psTime(h.at) > psTime(last.at)) last = h; }); });
    var here = psLog().filter(function (x) { return x.list === job.name || (x.sl && x.sl === job.sl); }).pop();
    return (last && last.at ? ' Last: ' + last.at.replace(/:\d\d$/, '') + ' by ' + last.who + '.' : '') + (here ? ' On this computer: Printer ' + here.p + ', ' + here.at + '.' : '');
  }
  // BigSeller viết ngày theo cài đặt từng tài khoản: «28/12/2026 23:56:27» hoặc «29 Dec 2026 01:01:59» → đổi ra dạng so sánh được.
  function psTime(t) {
    var m = /(\d+)[\/ ](\w+)[\/ ](\d{4}) (\d+:\d+(?::\d+)?)/.exec(t); if (!m) return String(t);
    var k = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2]);
    return m[3] + (/^\d+$/.test(m[2]) ? m[2] : ('0' + (k / 3 + 1)).slice(-2)) + ('0' + m[1]).slice(-2) + m[4];
  }

  // ----- một list -----
  function psRun(job) {
    var f, all, good, canceled = 0, helper = null, web = false, marked = null, printer = job.printer;
    psSet(job, 'Checking…');
    return psFind(job).then(function (x) { f = x; return psCheck(f.ids); }).then(function (a) {
      all = a;
      if (!f.name) f.name = psNameOf(f.sl, all.map(function (x) { return x.trackingNo; }));
      job.name = f.name || f.sl; job.sl = f.sl; psDraw();
      return psRest(f, all);
    }).then(function (rest) {
      // Đối chiếu: số đơn trong file Pickup = in ra + huỷ + không in được. Lệch thì dừng.
      var other = {}, nOther = 0, state = {}, o = job.opt || {}, only = null;
      function bad(why) { nOther++; other[why] = (other[why] || 0) + 1; }
      f.rows.forEach(function (r) { state[r.id] = slState(r); });
      canceled = rest.canceled; rest.bad.forEach(bad);
      good = all.filter(function (x) {
        var st = state[x.orderId] || '';
        if (/^(canceled|cancelled|voided)$/.test(st)) { canceled++; return false; }
        if (SL.DONE[st]) { bad('already ' + SL.DONE[st].toLowerCase()); return false; }
        if (SL.DEAD[st]) { bad(SL.DEAD[st].toLowerCase()); return false; }
        if (!x.supportPrint) { bad(String(x.reason || 'cannot print')); return false; }
        return true;
      });
      for (var k = all.length; k < f.ids.length; k++) bad('not found in BigSeller');
      job.total = good.length + canceled + nOther;
      if (!good.length) throw new Error('No sticker can print in ' + job.name + '. ' + (nOther ? psWhy(other) : 'All orders are canceled.'));
      if (nOther && !o.some) throw psAsk('List ' + job.total + ' orders' + (canceled ? ', ' + canceled + ' canceled' : '') + '. ' + nOther + ' cannot print: ' + psWhy(other) + '.', [['Print the other ' + good.length, { some: true }]]);
      if (o.only) { only = {}; o.only.forEach(function (x) { only[x] = 1; }); good = good.filter(function (x) { return only[x.orderId]; }); }
      if (!good.length) throw new Error('Nothing left to print in ' + job.name + '.');
      // Quét hay gõ đều in theo cùng một cách xếp: hàng giống nhau liền nhau (cùng cách với bảng số sticker trên tờ).
      var pos = {}, can = {}, plan; good.forEach(function (x) { can[x.orderId] = x; });
      plan = ST.plan(f.rows.filter(function (r) { return can[r.id]; }));
      plan.ids.forEach(function (x, i) { pos[x] = i; }); job.cuts = plan.cuts;
      good.sort(function (x, y) { return pos[x.orderId] - pos[y.orderId]; });
      if (o.again || o.only) return null;
      psSet(job, 'Checking the print history…');
      return psPaperHistory(good, function (n) { if (n > 10) psSet(job, 'Checking the print history… ' + n + ' of ' + good.length); });
    }).then(function (hist) {
      var done = hist ? Object.keys(hist).length : 0;
      if (done) {
        var left = good.filter(function (x) { return !hist[x.orderId]; }).map(function (x) { return x.orderId; });
        throw psAsk('ALREADY PRINTED: ' + (left.length ? done + ' of ' + good.length : 'all ' + done) + ' stickers.' + psWhen(hist, job),
          (left.length ? [['Print only the ' + left.length + ' not printed', { only: left, some: true }]] : []).concat([['Print all ' + good.length + ' again', { again: true, some: true }]]));
      }
      job.count = good.length; job.canceled = canceled;
      return psHasHelper().then(function (h) { helper = h; web = !!(h && h.pdf && !(job.opt && job.opt.plugin)); if (web) return null; if (h) printer = PS.EXPORT; return mpPostRetry(PS.PUID_URL, {}, false); });
    }).then(function (j) {
      job.pdfs = null; job.onPaper = null;
      if (web) {
        psSet(job, 'Getting stickers 0 of ' + good.length);
        return psWeb(good, function (n) { psSet(job, 'Getting stickers ' + n + ' of ' + good.length); }).then(function (p) { job.pdfs = p; return { files: [] }; }, function (e) {
          throw psAsk('NOT ON PAPER. ' + e.message, [['Try again', job.opt || {}], ['Use the BigSeller print plugin', Object.assign({}, job.opt || {}, { plugin: true })]]);
        });
      }
      var d = (j && j.data) || {}, t0 = Date.now();
      if (!d.encryptId || !d.uid) throw new Error('BigSeller did not give the print key. Reload this page and scan again.');
      function go() {
        return psWs().then(function (w) {
          w.send(JSON.stringify({ method: 'setPuid', params: [d.encryptId, d.uid] }));
          return psCall(w, 'getVersion', null, ['getVersion', 'getVersionResponse']).then(function (v) {
            if (!psVerOk(v.data)) throw new Error('The print plugin is too old (' + v.data + '). Update it, then scan again.');
            return psCall(w, 'getPrinter', null, ['getPrinter', 'getPrinterResponse']).then(function (g) { if (helper && !psGet(PS.WAS_KEY)) psPut(PS.WAS_KEY, g.message && g.message !== PS.EXPORT ? g.message : job.printer); return psCall(w, 'changePrinter', [printer], ['changePrinterResponse', 'changePrinter']); });
          }).then(function (m) {
            if (m.code && m.code !== 'SUCCESS') { var e = new Error(psBusyMsg(m) ? 'busy' : 'Cannot use printer ' + printer + '. ' + (m.message || '')); e.busy = psBusyMsg(m); throw e; }
            psSet(job, (helper ? 'Getting stickers' : 'Printing') + ' 0 of ' + good.length);
            return psSend(w, good, function (p) { psSet(job, (helper ? 'Getting stickers ' : 'Printing ') + p.ok + ' of ' + good.length); });
          }).then(function (r) { w.close(); return r; }, function (e) { try { w.close(); } catch (x) {} throw e; });
        }).catch(function (e) {
          if (!e.busy) throw e;
          if (Date.now() - t0 > PS.BUSY_MAX_MS) throw new Error('The printer computer is still busy. Nothing printed for this list. Scan again.');
          psSet(job, 'Waiting for another list…');
          return mpSleep(PS.BUSY_EVERY_MS).then(go);
        });
      }
      return go();
    }).then(function (r) {
      if (web) return '';
      if (r.err) { var e = new Error(r.err + ' of ' + good.length + ' stickers did not print.'); e.unsure = true; e.done = r.files.map(function (x) { return x.orderId; }); throw e; }
      // Plugin tự đánh dấu «đã in» ngay khi xuất xong PDF → từ đây lỗi gì cũng phải báo rõ là CHƯA ra giấy.
      job.near = String((r.files[0] || {}).localFile || '');      // cho helper biết plugin cài ở đâu trên máy này
      if (helper && r.files.length !== good.length) throw new Error('NOT ON PAPER: some sticker files are missing. Scan again and print all.');
      // Plugin tự đánh dấu «đã in». Chỉ đánh dấu hộ đơn nào plugin báo chưa đánh dấu được, đánh thêm nữa thì BigSeller đếm thành in 2 lần.
      var need = r.files.filter(function (x) { return !x.markSuccess; }).map(function (x) { return x.orderId; });
      if (!need.length) return '';
      return mpPostRetry(MP.MARK_URL, 'orderIds=' + encodeURIComponent(need.join(',')) + '&markCode=9&markType=auto', true)
        .then(function () { return ''; }, function () { return ' BigSeller did not save the printed mark.'; });
    }).then(function (warn) {
      job.warn = warn;
      if (!helper) return psFinish(warn);
      // Plugin đã rảnh: cho list kế tiếp chạy, phần ra giấy tự chạy riêng theo từng máy in.
      psSet(job, 'Sending to the printer…');
      // Đường không qua plugin: chưa ai đánh dấu «đã in». Đánh dấu một lần, ngay khi tờ đầu tiên đã sang máy in, để máy khác quét cùng list thì được cảnh báo.
      function mark() {
        if (!web) return Promise.resolve(warn);
        return marked || (marked = mpPostRetry(MP.MARK_URL, 'orderIds=' + encodeURIComponent(good.map(function (x) { return x.orderId; }).join(',')) + '&markCode=9&markType=auto', true).then(function () { return ''; }, function () { return ' BigSeller did not save the printed mark.'; }));
      }
      job.onPaper = mark;
      job.paper = psPaper(job, f, good, job.near).then(mark).then(function (warn) { job.pdfs = null; psLogAdd(job, good.length); psSet(job, psDoneText() + warn, warn ? 'warn' : 'ok'); }, function (e) {
        job.pdfs = null; if (e.unsure) mark();
        job.ask = [['Print all ' + good.length + ' again', { again: true, some: true }]];
        psSet(job, e.message + (e.unsure ? ' Count the stickers and check the printer.' : ''), 'stop');
      });
      return;
    }).catch(function (e) {
      if (!e.unsure) throw e;
      return psUnsure(e);
    });
    function psWhy(o) { return Object.keys(o).map(function (k) { return o[k] + ' ' + k; }).join(', '); }
    function psDoneText() { return good.length + ' stickers sent to the printer.' + (job.total > good.length ? ' List: ' + job.total + ' orders' + (canceled ? ', ' + canceled + ' canceled' : '') + '.' : ''); }
    function psFinish(warn) {
      var tx = psDoneText() + warn; psLogAdd(job, good.length);
      if (!psTitleOn()) { psSet(job, tx, warn ? 'warn' : 'ok'); return; }
      psSet(job, 'Printing the title sticker…');
      return mpSleep(PS.TITLE_WAIT_MS).then(function () { psTitle(job, f, good); psSet(job, tx, warn ? 'warn' : 'ok'); });
    }
    function psUnsure(e) {
      // Plugin dừng giữa chừng. Bản xuất PDF thì chưa có gì ra giấy; in thẳng thì plugin báo từng tem đã gửi.
      if (helper) throw psAsk('NOT ON PAPER. ' + e.message, [['Print all ' + good.length, { again: true, some: true }]]);
      var ok = {}, left; (e.done || []).forEach(function (x) { ok[x] = 1; }); left = good.filter(function (x) { return !ok[x.orderId]; }).map(function (x) { return x.orderId; });
      throw psAsk(e.message + ' Printed: ' + (good.length - left.length) + ' of ' + good.length + '. Count the stickers and check the printer.',
        (left.length && left.length < good.length ? [['Print only the ' + left.length + ' not printed', { only: left, some: true }]] : []).concat([['Print all ' + good.length + ' again', { again: true, some: true }]]));
    }
  }

  // ----- hàng chờ -----
  function psSet(job, tx, st) { job.msg = tx; if (st) job.state = st; psDraw(); }
  function psAdd(text, opt, printer) {
    text = String(text || '').trim().toUpperCase(); if (!text) return;
    if (!printer) { psMsg('Choose the printer first.'); return; }
    if (psJobs.some(function (j) { return (j.text === text || j.name === text) && (j.state === 'wait' || j.state === 'run'); })) { psMsg(text + ' is already in line.'); return; }
    psJobs = psJobs.filter(function (j) { return !(j.text === text || j.name === text) || j.state === 'ok'; });      // quét lại thì bỏ thẻ lỗi cũ
    psMsg('');
    psJobs.unshift({ id: ++psSeq, text: text, printer: printer, opt: opt || null, state: 'wait', msg: 'In line', name: '' });
    psJobs = psJobs.filter(function (j, i) { return i < 20 || j.state === 'wait' || j.state === 'run'; });
    psDraw(); psNext();
  }
  // Xuất xong thì trả máy in của plugin về như cũ, không thì người in bằng nút của BigSeller sẽ ra file thay vì ra giấy.
  // Plugin còn bận thì không nhận lệnh đổi (thử thật 29/12) → đổi xong phải đọc lại, chưa được thì thử tiếp. Tên máy cũ nằm trong localStorage để lần mở trang sau vẫn trả được.
  function psBack(n) {
    var was = psGet(PS.WAS_KEY);
    if (!was || psRunning) return;
    psWs().then(function (w) {
      return psCall(w, 'changePrinter', [was], ['changePrinterResponse', 'changePrinter']).then(function () { return psCall(w, 'getPrinter', null, ['getPrinter', 'getPrinterResponse']); })
        .then(function (g) { w.close(); return g.message === was; }, function (e) { w.close(); throw e; });
    }).catch(function () { return false; }).then(function (ok) {
      if (psRunning) return;
      if (ok) localStorage.removeItem(PS.WAS_KEY); else if (n < 20) bgTimer(PS.BACK_MS, function () { psBack(n + 1); });
    });
  }
  function psNext() {
    if (psRunning) return;
    var job = null; psJobs.forEach(function (j) { if (j.state === 'wait') job = j; });      // thẻ cũ nhất đang chờ
    if (!job) { psBack(0); return; }
    psRunning = true; job.state = 'run';
    Promise.resolve().then(function () { return psRun(job); }).catch(function (e) {
      job.ask = e.ask || null; psSet(job, e.message, 'stop');
    }).then(function () { psRunning = false; psDraw(); psNext(); });
  }
  function psMsg(t) { psQ('msg').textContent = t; }
  // ----- sticker tiêu đề, in sau cùng để nằm trên mặt tập tem -----
  function psTitleOn() { return psQ('title').checked; }
  function psNow() { var n = new Date(); function two(x) { return (x < 10 ? '0' : '') + x; } return n.getFullYear() + '-' + two(n.getMonth() + 1) + '-' + two(n.getDate()) + ' ' + two(n.getHours()) + ':' + two(n.getMinutes()); }
  function psCount(job, good) { return good.length + ' stickers' + (job.opt && job.opt.only ? ' (rest)' : job.opt && job.opt.again ? ' (reprint)' : ''); }
  function psSum(job, good) { var x = job.total - good.length - (job.canceled || 0); return 'List: ' + job.total + ' orders' + (job.canceled ? ', ' + job.canceled + ' canceled' : '') + (x > 0 ? ', ' + x + ' not printed now' : ''); }
  // Cho print-helper vẽ: big = [chữ, cao tối đa so với tờ], rows = [nhãn, chữ], qr = các dòng ô đen trắng.
  function psTitleData(job, f, good) {
    var who = slData.people[f.name] || {}, code = f.sl || f.name, name = f.name || f.sl, cut = name.lastIndexOf('-'), blank = '______________';
    return { big: cut > 0 ? [[name.slice(0, cut), 0.09], [name.slice(cut + 1), 0.2]] : [[name, 0.2]], rows: [[psSum(job, good), psCount(job, good)], ['Picker', who.picker || blank], ['Packer', who.packer || blank], ['Printed', psNow() + '  Printer ' + (psSlots().indexOf(job.printer) + 1)]], qr: qrRows(code), code: code };
  }
  function psTitleHtml(job, f, good) {
    var who = slData.people[f.name] || {}, code = f.sl || f.name, name = f.name || f.sl, cut = name.lastIndexOf('-'), at = psNow(), blank = '______________';
    function big(t, max) { return '<div style="font-size:' + Math.min(max, 88 / (t.length * 0.62)).toFixed(1) + 'mm;font-weight:700;line-height:1.05;white-space:nowrap">' + escapeHtml(t) + '</div>'; }
    function row(k, v) { return '<div style="font-size:4mm;margin-top:1.5mm">' + k + '</div><div style="font-size:' + Math.min(7.5, 88 / (Math.max(1, v.length) * 0.62)).toFixed(1) + 'mm;font-weight:700;line-height:1.1;white-space:nowrap;overflow:hidden">' + escapeHtml(v) + '</div>'; }
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeHtml(name) + '</title><style>@page{size:4in 6in;margin:0}html,body{margin:0;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif}</style></head><body>' +
      '<div style="box-sizing:border-box;width:4in;height:5.95in;padding:6mm;overflow:hidden">' + (cut > 0 ? big(name.slice(0, cut), 13) + big(name.slice(cut + 1), 30) : big(name, 30)) +
      '<div style="font-size:9mm;font-weight:700;border-top:1mm solid #000;margin-top:2mm;padding-top:1.5mm">' + psCount(job, good) + '</div>' +
      '<div style="font-size:4mm">' + escapeHtml(psSum(job, good)) + '</div>' + row('Picker', who.picker || blank) + row('Packer', who.packer || blank) + row('Printed', at) +
      '<div style="display:flex;align-items:center;gap:6mm;margin-top:4mm">' + qrSvg(code, 'width:27mm;height:27mm;flex:none') + '<b style="font-size:5mm">' + escapeHtml(code) + '</b></div></div></body></html>';
  }
  // Chrome in tờ này, không phải plugin (plugin chỉ in được tem đơn hàng). Chrome mở bằng --kiosk-printing thì ra thẳng máy in mặc định, không hỏi.
  function psTitle(job, f, good) {
    var old = document.getElementById('bssg-ps-title'); if (old) old.remove();
    var fr = mpEl('iframe', 'position:fixed;left:-9999px;top:0;width:4in;height:6in;border:0'); fr.id = 'bssg-ps-title';
    document.body.appendChild(fr);
    fr.contentDocument.open(); fr.contentDocument.write(psTitleHtml(job, f, good)); fr.contentDocument.close();
    fr.contentWindow.focus(); fr.contentWindow.print();
  }

  // ----- giao diện: mỗi máy in một khung màu riêng; quét vào khung nào thì ra máy đó (anh 28/12) -----
  // Có từ 2 máy: quét xong khung tự bỏ chọn, người sau buộc phải bấm vào khung của mình, không quét nhầm vào khung người trước.
  // Không cần chuột: quét mã PRINTER-1, PRINTER-2… (dán ở máy in) cũng chọn được khung.
  function psSlots() { var a = []; try { a = JSON.parse(psGet(PS.SLOT_KEY) || '[]') || []; } catch (e) {} return a; }
  function psMany() { return psSlots().filter(Boolean).length > 1; }
  function psIn(i) { return psBox.querySelector('[data-ps-slot="' + i + '"] input'); }
  function psFocus(i) { var e = psIn(i); if (e) e.focus(); }
  function psHome() {      // một máy in thì luôn sẵn sàng quét; nhiều máy thì bỏ chọn
    if (psMany()) { if (document.activeElement && psBox.contains(document.activeElement)) document.activeElement.blur(); return; }
    var e = psBox.querySelector('[data-ps-slot] input'); if (e) e.focus();
  }
  // Gõ số list: hiện tên list, packer, số đơn trước, Enter lần nữa mới in (gõ nhầm số là in cả tập của người khác). Tra ngay, không chờ list đang in.
  function psTyped(i, text) {
    var printer = psSlots()[i], job = { id: ++psSeq, text: text, printer: printer, opt: null, state: 'look', msg: 'Looking for the list…', name: '' };
    if (!printer) { psMsg('Choose the printer first.'); return; }
    psMsg(''); psJobs = psJobs.filter(function (j) { return !(j.printer === printer && (j.state === 'ask' || j.state === 'look')); }); psJobs.unshift(job); psDraw();
    psFind1(job).then(function (name) {
      if (psJobs.indexOf(job) < 0) return;
      var who = (slData.people[name] || {}).packer; job.name = name;
      job.ask = [['Print', { text: name }]]; psSet(job, 'Packer: ' + (who || 'no name yet') + ' · ' + slData.lists[name].length + ' orders. Press Enter to print.', 'ask');
      setTimeout(function () { if (job.state === 'ask' && psJobs.indexOf(job) >= 0) { psJobs.splice(psJobs.indexOf(job), 1); psDraw(); } }, PS.IDLE_MS);      // người sau không bấm nhầm Enter của người trước
    }).catch(function (e) { if (psJobs.indexOf(job) >= 0) { job.ask = e.ask || null; psSet(job, e.message, 'stop'); } });
  }
  // Đang gõ: gợi ý list, đúng số trước, rồi list hôm nay, rồi các ngày khác. Bấm vào gợi ý là in luôn (đã thấy tên list, packer, số đơn).
  function psHints(text) {
    var q = String(text || '').trim().toUpperCase(), a = slAsk(q), log = {}, near = a && a.no ? { late: a.late, day: a.day, no: '' } : a;
    if (!q || /^SL\d{5,}/.test(q) || (a && !a.no && !a.day && !a.late)) return [];
    function no(n) { return n.slice(n.lastIndexOf('-') + 1).replace(/^0+/, ''); }
    psLog().forEach(function (x) { log[x.list] = x; });
    var names = slOrder(Object.keys(slData.lists).filter(function (n) { return slHit(n, q, near) && (!a || !a.no || no(n).indexOf(a.no) === 0); }), !!a && !a.late);
    if (a && a.no) names = names.filter(function (n) { return no(n) === a.no; }).concat(names.filter(function (n) { return no(n) !== a.no; }));
    if (names.some(function (n) { return slDay(n) === 0; }) && !(a && a.day)) names = names.filter(function (n) { return slDay(n) === 0; });
    return names.slice(0, 5).map(function (n) { return { name: n, packer: (slData.people[n] || {}).packer || '', orders: slData.lists[n].length, old: slDay(n) !== 0, done: log[n] }; });
  }
  function psAsked(i) { return psJobs.filter(function (j) { return j.state === 'ask' && j.printer === psSlots()[i]; })[0]; }
  function psYes(j, a) {
    var o = {}, k; for (k in j.opt || {}) o[k] = j.opt[k]; for (k in a[1]) if (k !== 'text') o[k] = a[1][k];
    psJobs = psJobs.filter(function (x) { return x !== j; }); psAdd(a[1].text || j.text, o, j.printer); psHome();
  }
  function psScan(i, text) {
    var m = /^\s*PRINTER[\s-]?(\d)\s*$/i.exec(text);
    if (m) { if (psIn(m[1] - 1)) { psMsg(''); psFocus(m[1] - 1); } else psMsg('Printer ' + m[1] + ' is not set up on this computer.'); return; }
    if (!String(text).trim()) { var j = i === null ? null : psAsked(i); if (j) psYes(j, j.ask[0]); return; }
    if (i === null) { psMsg('Not printed. Click the box of your printer first, then scan.'); return; }
    if (PS.CONFIRM && !/^\s*SL\d{8,}\s*$/i.test(text)) { psTyped(i, String(text).trim().toUpperCase()); return; }
    psAdd(text, null, psSlots()[i]); psHome();
  }
  function psDraw() {
    var C = { wait: ['#475569', '#f8fafc'], look: ['#475569', '#f8fafc'], ask: ['#1d4ed8', '#fef9c3'], run: ['#1d4ed8', '#eff6ff'], ok: ['#15803d', '#f0fdf4'], warn: ['#b45309', '#fffbeb'], stop: ['#dc2626', '#fef2f2'] };
    [].forEach.call(psBox.querySelectorAll('[data-ps-slot]'), function (col) {
      var name = psSlots()[col.getAttribute('data-ps-slot')], box = col.querySelector('[data-ps="jobs"]');
      box.innerHTML = '';
      psJobs.filter(function (j) { return j.printer === name; }).slice(0, 6).forEach(function (j) {
        var c = C[j.state], d = mpEl('div', 'border-left:6px solid ' + c[0] + ';background:' + c[1] + ';padding:7px 9px;margin-top:6px;border-radius:4px',
          '<b style="font-size:18px">' + (j.state === 'ok' ? '✓ ' : j.state === 'stop' ? 'STOP ' : '') + escapeHtml(j.name || j.text) + '</b><div style="font-size:14px;color:' + c[0] + ';font-weight:600">' + escapeHtml(j.msg) + '</div>');
        d.setAttribute('data-ps-state', j.state); d.setAttribute('data-ps-id', j.id);
        if ((j.state === 'stop' || j.state === 'ask') && j.ask) j.ask.forEach(function (a) {
          var b = mpButton(a[0], true); b.style.cssText += ';margin:5px 6px 0 0;font-size:14px;padding:7px 10px;background:' + c[0] + ';border-color:' + c[0];
          b.addEventListener('click', function () { psYes(j, a); });
          d.appendChild(b);
        });
        box.appendChild(d);
      });
    });
  }
  function psCols() {
    var box = psQ('cols'), s = psSlots(), n = s.filter(Boolean).length; box.innerHTML = '';
    psBox.style.width = Math.max(440, n * 310) + 'px';
    s.forEach(function (name, i) {
      if (!name) return;
      var c = PS.COLORS[i], d = mpEl('div', 'flex:1 1 0;min-width:0;border:3px solid ' + c + ';border-radius:10px;padding:8px;box-sizing:border-box',
        '<div style="background:' + c + ';color:#fff;border-radius:6px;text-align:center;font-weight:700;font-size:15px;padding:4px">PRINTER<div style="font-size:52px;line-height:1">' + (i + 1) + '</div></div>' +
        '<input autocomplete="off"><div data-ps="hints"></div><div data-ps="off" style="font-weight:700;color:#dc2626"></div><div data-ps="jobs"></div>');
      d.setAttribute('data-ps-slot', i);
      var e = d.querySelector('input'), tm = 0, hints = d.querySelector('[data-ps="hints"]'), on = -1, list = [];
      e.style.cssText = 'width:100%;box-sizing:border-box;font:700 22px ' + FONT + ';padding:12px 8px;margin-top:8px;border:3px solid ' + c + ';border-radius:6px;text-align:center;color:#111;outline:none';
      function look() { var on = document.activeElement === e; e.placeholder = on ? 'LIST NO. OR SCAN' : 'Click here'; e.style.background = on ? '#fef08a' : '#fff'; d.style.boxShadow = on ? '0 0 0 5px ' + c : 'none'; }
      function take(n) { e.value = ''; hint(); psAdd(n, null, psSlots()[i]); psHome(); }
      function hint(keep) {
        list = psHints(e.value); if (!keep || on >= list.length) on = -1; hints.innerHTML = '';
        list.forEach(function (h, k) {
          var b = mpEl('div', 'border:2px solid ' + (k === on ? c : '#cbd5e1') + ';background:' + (k === on ? '#fef08a' : '#fff') + ';border-radius:6px;padding:6px 8px;margin-top:4px;cursor:pointer',
            '<b style="font-size:18px">' + escapeHtml(h.name) + '</b><div style="font-size:13px;color:#475569">' + escapeHtml((h.packer || 'no packer yet') + ' · ' + h.orders + ' orders') + (h.old ? ' · <b style="color:#b45309">not today</b>' : '') + (h.done ? ' · <b style="color:#dc2626">printed ' + escapeHtml(String(h.done.at).slice(-5)) + '</b>' : '') + '</div>');
          b.setAttribute('data-ps-hint', h.name);
          b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });      // giữ con trỏ trong ô
          b.addEventListener('click', function (ev) { ev.stopPropagation(); take(h.name); });
          hints.appendChild(b);
        });
      }
      function rest() { clearTimeout(tm); if (psMany()) tm = setTimeout(function () { e.value = ''; e.blur(); }, PS.IDLE_MS); }
      e.addEventListener('focus', function () { psMsg(''); look(); rest(); psFresh().then(function () { hint(true); }); }); e.addEventListener('blur', function () { clearTimeout(tm); look(); hints.innerHTML = ''; });
      e.addEventListener('input', function () { hint(); });
      e.addEventListener('keydown', function (ev) { rest(); ev.stopPropagation(); if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && list.length) { ev.preventDefault(); on = (on + (ev.key === 'ArrowDown' ? 1 : on < 0 ? 0 : -1) + list.length) % list.length; hint(true); return; } if (ev.key !== 'Enter' || ev.isComposing) return; ev.preventDefault(); var t = this.value; if (on >= 0 && list[on]) { take(list[on].name); return; } this.value = ''; hint(); psScan(i, t); });
      d.addEventListener('click', function (ev) { if (ev.target.tagName !== 'BUTTON') e.focus(); });      // bấm chỗ nào trong khung cũng được
      look(); box.appendChild(d);
    });
    psQ('setup').open = psQ('setup').open || !n;
    psDraw();
  }
  // Tem số máy: để biết «Printer 1» là máy nào ngoài đời, rồi dán lên máy đó. Mã QR trên tem dùng để chọn khung bằng máy quét.
  function psCard(i) {
    var name = psSlots()[i], code = 'PRINTER-' + (i + 1);
    if (!name) { psMsg('Choose Printer ' + (i + 1) + ' first.'); return; }
    psHelp('/print', { id: 'card-' + i + '-' + Date.now(), printer: name, name: code, orders: [], cuts: [], title: { big: [['PRINTER', 0.12], [String(i + 1), 0.4]], rows: [['', 'Stick this on the printer']], qr: qrRows(code), code: code } })
      .then(function (j) { psMsg(j.ok ? '' : j.error); }, function () { psMsg('The sticker helper is not running on this computer.'); });
  }
  // Helper 1.4+: ô tự mở cùng Windows. Helper cũ không có mục này thì ẩn ô. Trạng thái luôn đọc từ máy, không nhớ ở trang.
  function psAuto(h) { var has = !!h && typeof h.autostart === 'boolean'; psQ('autobox').style.display = has ? 'block' : 'none'; if (has) psQ('auto').checked = h.autostart; }
  function psAutoSet() {
    var box = psQ('auto'), on = box.checked; box.disabled = true;
    psHelp('/autostart', { on: on }).then(function (j) { if (!j.ok || j.autostart !== on) throw new Error(j.error || 'Windows did not save it.'); psMsg(''); }, function () { throw new Error('The sticker helper is not running on this computer.'); })
      .catch(function (e) { box.checked = !on; psMsg(e.message); }).then(function () { box.disabled = false; });
  }
  function psLoadPrinters() {
    return psHasHelper().then(function (h) {      // helper 1.5+ tự biết máy in, plugin tắt cũng được
      return psPrinters().then(function (a) { return [a, h]; }, function (e) { if (h && h.pdf && h.printers.length) return [h.printers.map(function (p) { return p.name; }), h]; throw e; });
    }).then(function (x) {
      var a = x[0].filter(function (n) { return n !== PS.EXPORT; }), s = psSlots(), off = {};
      ((x[1] && x[1].printers) || []).forEach(function (p) { off[p.name] = p.offline; });
      psQ('mode').textContent = x[1] ? 'All printers can work at the same time.' : 'One list at a time: the sticker helper is not running on this computer.';
      psAuto(x[1]);
      if (!psGet(PS.TITLE_KEY)) psQ('title').checked = !!x[1];      // có helper thì mặc định in sticker tiêu đề (không có thì Chrome sẽ hiện hộp in)
      for (var i = 0; i < PS.COLORS.length; i++) {
        var sel = psQ('p' + i); sel.innerHTML = '<option value="">Not used</option>';
        a.concat(s[i] && a.indexOf(s[i]) < 0 ? [s[i]] : []).forEach(function (n) { var o = document.createElement('option'); o.value = o.textContent = n; sel.appendChild(o); });
        sel.value = s[i] || '';
        var col = psBox.querySelector('[data-ps-slot="' + i + '"] [data-ps="off"]');
        if (col) col.textContent = a.indexOf(s[i]) < 0 ? 'Printer not found' : off[s[i]] ? 'Printer is OFF' : '';
      }
    }).catch(function (e) { psMsg(e.message); });
  }
  function psBuild() {
    if (psBox) return;
    psBtn = mpEl('div', 'position:fixed;left:300px;bottom:14px;z-index:2147483600;background:#6d28d9;color:#fff;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', '&#127991; Print sticker');
    psBtn.setAttribute('data-bssg', 'ps-btn');
    psBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483601;max-width:96vw;box-sizing:border-box;max-height:86vh;overflow:auto;background:#fff;color:#111;border:2px solid #6d28d9;border-radius:8px;padding:12px 14px;font:13px/1.45 ' + FONT + ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;');
    psBox.setAttribute('data-bssg', 'ps-box');
    var pick = PS.COLORS.map(function (c, i) { return '<label style="display:block;margin-top:4px"><b style="color:' + c + '">Printer ' + (i + 1) + '</b> <select data-ps="p' + i + '" style="width:60%;font-family:inherit;font-size:14px;padding:4px"></select> <button type="button" data-ps="t' + i + '" style="font-family:inherit;font-size:13px;padding:4px 8px;cursor:pointer">Test</button></label>'; }).join('');
    psBox.innerHTML = '<div style="font-weight:700;font-size:18px">Print sticker <span style="float:right;cursor:pointer;font-size:20px" data-ps="close">&times;</span></div>' +
      '<div style="font-size:15px;margin-bottom:6px">1. Click the box of your printer. &nbsp;2. Type your list number + Enter, or scan the summary list.</div>' +
      '<div data-ps="msg" style="color:#dc2626;font-weight:700;font-size:17px;margin:4px 0"></div><div data-ps="cols" style="display:flex;gap:10px;align-items:flex-start"></div>' +
      '<details data-ps="setup" style="margin-top:8px"><summary style="cursor:pointer">Set up printers</summary>' + pick + '<label style="display:block;margin-top:6px"><input type="checkbox" data-ps="title"> Title sticker at the end</label>' +
      '<label data-ps="autobox" style="display:none;margin-top:6px"><input type="checkbox" data-ps="auto"> Open the sticker helper when Windows starts</label></details>' +
      '<div data-ps="mode" style="font-size:12px;color:#555;margin-top:4px"></div><div style="color:#888;font-size:11px;margin-top:6px">v' + VERSION + '</div>';
    document.body.appendChild(psBtn); document.body.appendChild(psBox);
    psQ('title').checked = psGet(PS.TITLE_KEY) === 'on';
    psQ('title').addEventListener('change', function () { psPut(PS.TITLE_KEY, this.checked ? 'on' : 'off'); });
    psQ('auto').addEventListener('change', psAutoSet);
    PS.COLORS.forEach(function (c, i) {
      psQ('t' + i).addEventListener('click', function (ev) { ev.preventDefault(); psCard(i); });
      psQ('p' + i).addEventListener('change', function () {
        var s = psSlots(), at = s.indexOf(this.value);
        if (this.value && at >= 0 && at !== i) { psMsg('This printer is already Printer ' + (at + 1) + '.'); this.value = s[i] || ''; return; }
        while (s.length <= i) s.push(''); s[i] = this.value; psPut(PS.SLOT_KEY, JSON.stringify(s)); psMsg(''); psCols(); psLoadPrinters();
      });
    });
    psCols(); psBack(0);
    function shut() { psBox.style.display = 'none'; }
    psQ('close').addEventListener('click', shut); mpBtn.addEventListener('click', shut); if (slBtn) slBtn.addEventListener('click', shut);
    psBtn.addEventListener('click', function () {
      var open = psBox.style.display === 'none'; psBox.style.display = open ? 'block' : 'none';
      if (!open) return;
      mpBox.style.display = 'none'; if (slBox) slBox.style.display = 'none';
      psLoadPrinters(); if (slStale() && !slBusy) slLoad(); psHome();
    });
    // Quét khi chưa chọn khung nào: không in, nhắc chọn khung. Mã PRINTER-n thì chọn khung đó.
    var buf = '', at = 0;
    window.addEventListener('keydown', function (ev) {
      var t = ev.target; if (psBox.style.display === 'none' || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      if (Date.now() - at > 1000) buf = ''; at = Date.now();
      if (ev.key === 'Enter') { var x = buf; buf = ''; if (x.length > 1) { ev.preventDefault(); psScan(null, x); } } else if (ev.key.length === 1) buf += ev.key;
    }, true);
    window.addEventListener('beforeunload', function (ev) { if (psRunning || psJobs.some(function (j) { return j.state === 'run'; })) { ev.preventDefault(); ev.returnValue = ''; } });
  }

  // ===== 5.0: CHIA LIST + GIAO LIST NGAY TRÊN BIGSELLER (bản thử, mặc định ẨN) =====
  //   Bật trên MỘT máy: mở …/web/order/index.htm#phlists=A (A = chữ của máy đó, mỗi máy một chữ). Tắt: #phlists=off.
  //   Nơi giữ dữ liệu là BigSeller: tên list, packer, picker nằm trong «ghi chú xuất hàng» của từng đơn (remarkType 2) → xuất file ra được,
  //   máy khác hay F5 vẫn đọc lại được. Máy này chỉ nhớ thêm số list kế tiếp và nhật ký.
  //   Không đổi trạng thái đơn, không đánh dấu đã in. Tem vẫn in bằng nút của BigSeller.
  //   Đơn được chia = kho Bulacan, tab Shipping, CHƯA in tem, chưa có ghi chú. Ghi xong luôn đọc lại từng đơn.
  var LT = {
    ON_KEY: 'bssg_lt_pc', SEQ_KEY: 'bssg_lt_seq', LOG_KEY: 'bssg_lt_log_v1', TRACK_KEY: 'bssg_lt_tracks', NAMES_KEY: 'bssg_lt_names',
    NOTE_URL: '/api/v1/order/sign/batchEdit/remark.json', WAREHOUSE: 22168,
    HOLD_OVER: 12, HELD_KEY: 'bssg_lt_held_v1',
    PAUSE_MS: 1200, READBACK_MS: 1500, MAX_PAGES: 40, LOG_MAX: 3000, MISSING_MAX: 0.1,
    IGNORE: /^(thankyoucard.*|test|.*voucher.*)$/i,      // không phải hàng phải nhặt
    NAME_RE: /^SL-\d{4}-[A-Z]\d{2,4}$/
  };
  window.__bssgLT = LT;
  var ltBox = null, ltBtn = null, ltPc = '', ltFree = [], ltLists = [], ltOdd = [], ltBusy = false, ltAt = 0, ltTracks = [], ltSheet = '';

  // Mã hàng thật của 1 đơn (combo bóc ra từng món).
  function ltSkus(row) {
    var m = {}, it = row.orderItemList || [];
    for (var i = 0; i < it.length; i++) {
      var g = it[i].varSkuGroupVoList, parts = it[i].group && g && g.length ? g.map(function (x) { return x.varSku; }) : [it[i].inventorySku || it[i].varSku];
      for (var k = 0; k < parts.length; k++) if (parts[k] && !LT.IGNORE.test(parts[k])) m[String(parts[k]).trim().toUpperCase()] = 1;
    }
    return Object.keys(m).sort();
  }
  // Nhóm không trộn với nhau: J&T, STO, và các ký hiệu Phi đang gắn (BULK ORDER…). Còn lại đi chung.
  function ltGroup(row) {
    var c = String(row.shippingCarrierName || ''), g = /J&T/i.test(c) ? 'J&T' : /STO\b/i.test(c) ? 'STO' : 'Mixed';
    var l = (row.labelList || []).map(function (x) { return x.title; }).filter(Boolean).sort();
    return l.length ? g + ' · ' + l.join(' + ') : g;
  }
  // Luật chia (đã đo trên đơn thật, 28/12): trong mỗi nhóm sắp A→Z theo mã hàng thật rồi cắt đủ số đơn. Làm tay được y như vậy.
  // List lẫn quá HOLD_OVER mã (không phải J&T) được để lại cho đợt sau, mỗi đơn tối đa một lần; đợt cuối ngày thì không để lại.
  function ltPlan(rows, size, last, held) {
    var g = {}, make = [], hold = [];
    rows.forEach(function (r) { var k = ltGroup(r); (g[k] || (g[k] = [])).push({ row: r, skus: ltSkus(r) }); });
    Object.keys(g).sort().forEach(function (k) {
      var a = g[k].map(function (o) { return [o.skus.join('\n'), String(o.row.id), o]; });
      a.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : 1; });
      for (var i = 0; i < a.length; i += size) {
        var os = a.slice(i, i + size).map(function (x) { return x[2]; }), s = {};
        os.forEach(function (o) { o.skus.forEach(function (x) { s[x] = 1; }); });
        var l = { group: k, skus: Object.keys(s), orders: os };
        var wait = !last && k.indexOf('J&T') !== 0 && l.skus.length > LT.HOLD_OVER && !os.some(function (o) { return held[o.row.id]; });
        (wait ? hold : make).push(l);
      }
    });
    make.sort(function (a, b) { return a.skus.length - b.skus.length; });      // ít mã giao trước
    return { make: make, hold: hold };
  }
  function ltHeld() {      // đơn đã bị để lại một lần, quên sau 24 giờ
    var h = ltJson(LT.HELD_KEY, {}), now = Date.now(), out = {};
    for (var k in h) if (Object.prototype.hasOwnProperty.call(h, k) && now - h[k] < 86400000) out[k] = h[k];
    return out;
  }

  function ltNote(row) {
    var l = row.orderRemarksList || [];
    for (var i = 0; i < l.length; i++) if (String(l[i].remaType) === '2') return String(l[i].content || '').trim();
    return '';
  }
  function ltParse(note) {
    var p = note.split('|').map(function (x) { return x.trim(); }), o = { name: p[0], packer: '', picker: '' };
    for (var i = 1; i < p.length; i++) { var m = /^(Packer|Picker):\s*(.*)$/i.exec(p[i]); if (m) o[m[1].toLowerCase()] = m[2]; }
    return LT.NAME_RE.test(o.name) ? o : null;
  }
  function ltText(name, packer, picker) { return name + (packer ? ' | Packer: ' + packer : '') + (picker ? ' | Picker: ' + picker : ''); }
  function ltJson(key, def) { try { return JSON.parse(localStorage.getItem(key) || 'null') || def; } catch (e) { return def; } }
  function ltKeep(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function ltDay() { var d = new Date(); return ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  // Số list kế tiếp. Máy mất bộ nhớ thì bắt đầu ở <giờ>01 để không trùng tên với list đã làm trong ngày.
  function ltNames(n) {
    var day = ltDay(), s = ltJson(LT.SEQ_KEY, null), from = s ? (s.day === day ? s.n : 0) : new Date().getHours() * 100, out = [];
    ltLists.forEach(function (l) { var m = new RegExp('^SL-' + day + '-' + ltPc + '(\\d+)$').exec(l.name); if (m) from = Math.max(from, Number(m[1])); });
    for (var i = 1; i <= n; i++) out.push('SL-' + day + '-' + ltPc + ('0' + (from + i)).slice(from + i > 99 ? -String(from + i).length : -2));
    if (!ltKeep(LT.SEQ_KEY, { day: day, n: from + n })) throw new Error('Browser storage is full. Nothing was changed.');
    return out;
  }

  // Đọc mọi đơn Bulacan chưa in tem ở tab Shipping. Danh sách trôi trong lúc đọc thì lọc trùng theo id.
  function ltRead(onProg) {
    var rows = {}, page = 1;
    function next() {
      return mpPostRetry(MP.LIST_URL, { status: 'processing', searchType: 'orderNo', searchContent: '', inquireType: 2, timeType: 1, days: '', beginDate: '', endDate: '',
        historyOrder: 0, packState: '3', hasLable: '', printLabelMark: 0, desc: 0, orderBy: 'orderCreateTime', waveSearchType: 0, allOrder: false,
        warehouseIdList: [LT.WAREHOUSE], pageNo: page, pageSize: MP.PAGE_SIZE }).then(function (j) {
        var pg = j && j.data && j.data.page; if (!pg || !pg.rows) throw new Error('BigSeller did not send the order list.');
        pg.rows.forEach(function (r) { rows[r.id] = r; });
        var total = Number(pg.totalSize || 0);
        if (onProg) onProg(Math.min(total, page * MP.PAGE_SIZE), total);
        if (pg.rows.length && page * MP.PAGE_SIZE < total && page < LT.MAX_PAGES) { page++; return mpSleep(LT.PAUSE_MS).then(next); }
        return Object.keys(rows).map(function (k) { return rows[k]; });
      });
    }
    return next();
  }
  function ltSort(rows) {
    ltFree = []; ltOdd = []; var by = {};
    rows.forEach(function (r) {
      if (Number(r.warehouseId) !== LT.WAREHOUSE || slState(r) !== 'processing' || r.inCancel) { ltOdd.push([r, r.inCancel ? 'Cancel requested' : 'Not ready to pack']); return; }
      if (mpPrinted(r)) return;
      var note = ltNote(r), p = note && ltParse(note);
      if (!r.trackingNo) ltOdd.push([r, 'No tracking number']);
      else if (!note) { if (ltSkus(r).length) ltFree.push(r); else ltOdd.push([r, 'No product to pick']); }
      else if (!p) ltOdd.push([r, 'Has another note']);
      else {
        var l = by[p.name] || (by[p.name] = { name: p.name, rows: [], packer: '', picker: '' });
        l.rows.push(r); if (p.packer) { l.packer = p.packer; l.picker = p.picker; }
      }
    });
    ltLists = Object.keys(by).sort().map(function (k) { var l = by[k], s = {}; l.rows.forEach(function (r) { ltSkus(r).forEach(function (x) { s[x] = 1; }); }); l.skus = Object.keys(s).length; l.group = ltGroup(l.rows[0]); return l; });
    ltAt = Date.now();
  }

  // Ghi ghi chú rồi ĐỌC LẠI từng đơn. Trả { ok: [id], bad: [[mã, lý do]] }. BigSeller từng báo thành công khi mới xong một phần (bên VN).
  function ltWrite(rows, text) {
    var body = rows.map(function (r) { return { orderId: r.id, itemTotalNum: r.itemTotalNum, packageNo: r.packageNo, orderItemList: r.orderItemList, remarkType: 2, content: text, orderNotApproved: false }; });
    // Không tự gửi lại khi lỗi: đọc lại trước đã, vì lệnh có thể đã ghi xong.
    return mpPost(LT.NOTE_URL, body).catch(function (e) { return { err: e.message }; }).then(function (res) {
      return mpSleep(LT.READBACK_MS).then(function () { return ltLook(rows); }).then(function (now) {
        var out = { ok: [], bad: [] };
        rows.forEach(function (r) { var x = now[r.id]; if (x && ltNote(x) === text) out.ok.push(r.id); else out.bad.push([r.trackingNo, x ? 'note is "' + ltNote(x) + '"' : 'not found']); });
        out.err = res && res.err; return out;
      });
    });
  }
  function ltLook(rows) {
    return mpLookup(rows.map(function (r) { return r.trackingNo; }), null, 'all').then(function (res) { return res.rows; });
  }

  function ltQ(k) { return ltBox.querySelector('[data-lt="' + k + '"]'); }
  function ltMsg(t, color) { var m = ltQ('msg'); m.textContent = t; m.style.color = color || '#111'; }
  function ltLock(v) { ltBusy = mpBusy = v; ['make', 'give', 'read'].forEach(function (k) { ltQ(k).disabled = v; ltQ(k).style.opacity = v ? .5 : 1; }); mpRefresh(); }
  function ltRun(fn) {
    if (ltBusy) return;
    if (mpBusy || slBusy || slWait) { ltMsg('Another job is still running. Please wait.', '#b45309'); return; }
    mpStop = false; ltLock(true);
    return Promise.resolve().then(fn).catch(function (e) { ltMsg('STOPPED: ' + e.message, '#dc2626'); }).then(function () { ltLock(false); ltDraw(); });
  }
  function ltReload() { ltMsg('Reading orders…'); return ltRead(function (a, b) { ltMsg('Reading orders… ' + a + ' / ' + b); }).then(function (r) { ltSort(r); ltMsg(''); }); }

  function ltDraw() {
    var wait = ltLists.filter(function (l) { return !l.packer; }), mine = wait.filter(function (l) { return l.name.split('-')[2].charAt(0) === ltPc; }), sel = ltQ('list'), was = sel.value;
    var why = {}; ltOdd.forEach(function (x) { why[x[1]] = (why[x[1]] || 0) + 1; });
    ltQ('left').textContent = ltAt ? ltFree.length + ' orders not in a list yet.' + Object.keys(why).map(function (k) { return ' ' + k + ': ' + why[k] + '.'; }).join('') : '';
    sel.innerHTML = '';
    mine.concat(wait.filter(function (l) { return mine.indexOf(l) < 0; })).forEach(function (l) {
      var o = document.createElement('option'); o.value = l.name;
      o.textContent = l.name + '  ·  ' + l.rows.length + ' orders  ·  ' + l.skus + ' products  ·  ' + l.group + (mine.indexOf(l) < 0 ? '  (other PC)' : '');
      sel.appendChild(o);
    });
    if (wait.some(function (l) { return l.name === was; })) sel.value = was;
    ltQ('wait').textContent = ltAt ? mine.length + ' lists waiting' : 'Press Refresh to read the orders.';
    var given = ltLists.filter(function (l) { return l.packer; });
    ltQ('given').textContent = given.length ? 'Given, labels not printed yet: ' + given.map(function (l) { return l.name + ' (' + l.packer + ')'; }).join(', ') : '';
    ltQ('copy').style.display = ltTracks.length ? '' : 'none';
    var dl = ltQ('names'); dl.innerHTML = ''; ltJson(LT.NAMES_KEY, []).forEach(function (n) { var o = document.createElement('option'); o.value = n; dl.appendChild(o); });
  }

  function ltMake() {
    var size = Number(ltQ('size').value), max = Math.max(1, Math.min(500, Number(ltQ('max').value) || 1));
    return ltRun(function () {
      var plan, names, held, note = '', i = 0, done = 0, left = [], last = ltQ('last').checked;
      return ltReload().then(function () {                       // luôn đọc lại ngay trước khi chia
        if (!ltFree.length) throw new Error('No new orders. Nothing was changed.');
        held = ltHeld();
        var all = ltPlan(ltFree, size, last, held); plan = all.make.slice(0, max);
        if (all.hold.length) {
          var n = 0; all.hold.forEach(function (l) { l.orders.forEach(function (o) { n++; held[o.row.id] = Date.now(); }); });
          if (!ltKeep(LT.HELD_KEY, held)) throw new Error('Browser storage is full. Nothing was changed.');
          note = '\n' + n + ' mixed orders wait for the next round.';
        }
        if (!plan.length) throw new Error('Only mixed orders are left.' + note + '\nTick "Last round today" to make them now.');
        names = ltNames(plan.length);
        function next() {
          if (i >= plan.length) return;
          var x = plan[i], nm = names[i]; i++;
          ltMsg('Making list ' + i + ' of ' + plan.length + '…');
          return ltWrite(x.orders.map(function (o) { return o.row; }), nm).then(function (r) {
            done += r.ok.length; left = left.concat(r.bad);
            if (r.bad.length > x.orders.length * LT.MISSING_MAX) throw new Error(nm + ': ' + r.bad.length + ' of ' + x.orders.length + ' orders were not saved.' + (r.err ? ' BigSeller: ' + r.err : '') + '\nPress Refresh. Only saved orders are in lists.');
            return mpSleep(LT.PAUSE_MS).then(next);
          });
        }
        return next();
      }).then(function () { return ltReload(); }).then(function () {
        ltMsg('Done. ' + names.length + ' lists, ' + done + ' orders.' + (left.length ? '\n' + left.length + ' orders were not saved and are still free.' : '') + note, left.length ? '#b45309' : '#16a34a');
      });
    });
  }

  function ltGive() {
    var name = ltQ('list').value, packer = ltClean(ltQ('packer').value), picker = ltClean(ltQ('picker').value), l = ltLists.filter(function (x) { return x.name === name; })[0];
    if (ltBusy) return;
    if (!l) { ltMsg('No list waiting. Press Refresh.', '#dc2626'); return; }
    if (!packer) { ltMsg('Choose the packer first.', '#dc2626'); ltQ('packer').focus(); return; }
    if (mpBusy || slBusy || slWait) { ltMsg('Another job is still running. Please wait.', '#b45309'); return; }
    var w = slTab(); if (!w) { ltMsg('Chrome blocked the new tab. Allow pop-ups for bigseller.com.', '#dc2626'); return; }
    try { w.document.body.textContent = 'Preparing ' + name + '…'; } catch (e) {}
    var opened = false;
    return ltRun(function () {
      var use = [], gone = [];
      ltMsg('Checking ' + name + '…');
      return ltLook(l.rows).then(function (now) {
        l.rows.forEach(function (r) {
          var x = now[r.id], p = x && ltParse(ltNote(x)), st = x ? slState(x) : '';
          if (p && p.packer) throw new Error(name + ' was already given to ' + p.packer + '. Press Refresh.');
          if (!x) gone.push([r.trackingNo, 'not found']);
          else if (st !== 'processing' || x.inCancel) gone.push([r.trackingNo, SL.DEAD[st] || (x.inCancel ? 'Cancel requested' : SL.TODO[st] || SL.DONE[st] || st)]);
          else if (!p || p.name !== name) gone.push([r.trackingNo, 'moved to another list']);
          else use.push(x);
        });
        if (!use.length) throw new Error('No orders left in ' + name + '.');
        if (gone.some(function (x) { return x[1] === 'not found'; }) && gone.length > l.rows.length * LT.MISSING_MAX) throw new Error(gone.length + ' of ' + l.rows.length + ' orders are missing. Press Refresh and try again.');
        ltMsg('Saving names on ' + use.length + ' orders…');
        return ltWrite(use, ltText(name, packer, picker));
      }).then(function (r) {
        if (r.bad.length) throw new Error('Names were saved on ' + r.ok.length + ' of ' + use.length + ' orders.' + (r.err ? ' BigSeller: ' + r.err : '') + '\nNot printed. Fix these first: ' + r.bad.map(function (x) { return x[0]; }).join(', '));
        var qty = 0, combo = false;
        use.forEach(function (x) { (x.orderItemList || []).forEach(function (it) { qty += Number(it.quantity) || 0; if (it.group) combo = true; }); });
        var log = ltJson(LT.LOG_KEY, []); log.push([new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19), name, packer, picker, use.length, l.skus, qty, l.group]);
        ltKeep(LT.LOG_KEY, log.slice(-LT.LOG_MAX));
        var nm = ltJson(LT.NAMES_KEY, []); [packer, picker].forEach(function (n) { if (n && nm.indexOf(n) < 0) nm.push(n); }); ltKeep(LT.NAMES_KEY, nm.sort());
        ltTracks = use.map(function (x) { return x.trackingNo; });
        try { sessionStorage.setItem(LT.TRACK_KEY, ltTracks.join('\n')); } catch (e) {}      // trang tự F5 vẫn copy được
        l.packer = packer; l.picker = picker;
        opened = true; ltSheet = name;      // tờ in hỏng thì khung Lists cũng phải báo đỏ
        slOpen(w, { name: name, picker: picker, packer: packer, total: l.rows.length, last: ltTracks[ltTracks.length - 1], done: [], diff: [], dead: gone,
          todo: use.map(function (x) { return { rows: [x], ids: [x.id], qty: (x.orderItemList || []).reduce(function (a, it) { return a + (Number(it.quantity) || 0); }, 0), combo: combo }; }), lines: gone.concat([0]).map(function () { return 'Made from BigSeller orders.'; }) }, false);
        ltQ('packer').value = '';
        ltMsg(name + ' is given to ' + packer + '. ' + use.length + ' orders.' + (gone.length ? '\n' + gone.length + ' not on the sheet (see the note on it).' : '') + '\nNow print the labels: press Copy tracking numbers, paste in the BigSeller search box, then print.', '#16a34a');
      });
    }).then(function () { if (!opened) { try { w.close(); } catch (e) {} } });
  }
  function ltClean(s) { return String(s || '').replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
  function ltCsv() {
    var q = function (v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var t = [['Time', 'List', 'Packer', 'Picker', 'Orders', 'Products', 'Items', 'Group']].concat(ltJson(LT.LOG_KEY, [])).map(function (r) { return r.map(q).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = 'lists-' + ltPc + '-' + ltDay() + '.csv'; a.click();
  }

  function ltBuild() {
    var m = /#phlists=(off|[A-Za-z])$/.exec(location.hash);
    try {
      if (m && m[1] === 'off') localStorage.removeItem(LT.ON_KEY); else if (m) localStorage.setItem(LT.ON_KEY, m[1].toUpperCase());
      ltPc = localStorage.getItem(LT.ON_KEY) || '';
    } catch (e) {}
    if (m) history.replaceState(null, '', location.pathname + location.search);
    if (ltBox) { ltBox.remove(); ltBtn.remove(); ltBox = ltBtn = null; }
    if (!/^[A-Z]$/.test(ltPc)) return;
    try { ltTracks = (sessionStorage.getItem(LT.TRACK_KEY) || '').split('\n').filter(Boolean); } catch (e) {}
    ltBtn = mpEl('div', 'position:fixed;left:432px;bottom:14px;z-index:2147483600;background:#7c2d12;color:#fff;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', 'Lists (test)');
    ltBtn.setAttribute('data-bssg', 'lt-btn');
    ltBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483601;width:480px;max-width:92vw;max-height:80vh;overflow:auto;background:#fff;color:#111;border:2px solid #7c2d12;border-radius:8px;padding:12px 14px;font:13px/1.45 ' + FONT + ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;');
    ltBox.setAttribute('data-bssg', 'lt-box');
    var inp = 'width:100%;box-sizing:border-box;font-family:inherit;font-size:15px;padding:6px 8px;margin-top:2px', big = ';display:block;width:100%;font-size:17px;padding:9px;margin:8px 0 0';
    ltBox.innerHTML = '<div style="font-weight:700;font-size:16px">Lists · PC ' + ltPc + ' <span style="float:right;cursor:pointer;font-size:18px" data-lt="close">&times;</span></div>' +
      '<div data-lt="left" style="margin:4px 0"></div>' +
      '<div style="display:flex;gap:8px;align-items:end"><label style="flex:1">Orders per list<select data-lt="size" style="' + inp + '"><option>50</option><option selected>100</option><option>200</option></select></label>' +
      '<label style="flex:1">How many lists<input data-lt="max" type="number" min="1" max="500" value="1" style="' + inp + '"></label></div><label style="display:block;margin-top:4px"><input type="checkbox" data-lt="last"> Last round today (do not hold mixed orders)</label><div data-lt="b1"></div>' +
      '<div style="border-top:1px solid #e5e7eb;margin-top:12px;padding-top:8px"><b data-lt="wait"></b><select data-lt="list" style="' + inp + '"></select>' +
      '<div style="display:flex;gap:8px;margin-top:4px"><label style="flex:1">Packer<input data-lt="packer" list="bssg-lt-names" autocomplete="off" style="' + inp + '"></label>' +
      '<label style="flex:1">Picker<input data-lt="picker" list="bssg-lt-names" autocomplete="off" style="' + inp + '"></label></div><datalist id="bssg-lt-names" data-lt="names"></datalist><div data-lt="b2"></div></div>' +
      '<div data-lt="msg" style="margin-top:8px;white-space:pre-wrap;font-weight:600"></div><div data-lt="b3"></div><div data-lt="given" style="font-size:12px;color:#b45309;margin-top:6px"></div>' +
      '<div style="color:#888;font-size:11px;margin-top:6px">v' + VERSION + ' · test</div>';
    function btn(at, key, label, fn, css) { var b = mpButton(label, true); b.style.cssText += css || ''; b.setAttribute('data-lt', key); b.addEventListener('click', fn); ltQ(at).appendChild(b); }
    btn('b1', 'make', 'Make lists', ltMake, big + ';background:#7c2d12;border-color:#7c2d12');
    btn('b2', 'give', 'Give list and print', ltGive, big);
    btn('b3', 'copy', 'Copy tracking numbers', function () { navigator.clipboard.writeText(ltTracks.join('\n')).then(function () { ltMsg(ltTracks.length + ' tracking numbers copied.', '#16a34a'); }, function () { ltMsg('Could not copy. Click the page and try again.', '#dc2626'); }); });
    btn('b3', 'read', 'Refresh', function () { ltRun(ltReload); });
    btn('b3', 'csv', 'Save log', ltCsv);
    ltQ('close').addEventListener('click', function () { ltBox.style.display = 'none'; });
    ltBtn.addEventListener('click', function () { var o = ltBox.style.display === 'none'; ltBox.style.display = o ? 'block' : 'none'; if (o) { mpBox.style.display = 'none'; if (slBox) slBox.style.display = 'none'; if (psBox) psBox.style.display = 'none'; ltDraw(); } });
    document.body.appendChild(ltBtn); document.body.appendChild(ltBox); ltDraw();
  }

  // ===== 5.9: PICKUP DOWNLOAD: tải đơn hãng đã lấy của ĐÚNG một ngày (kho Bulacan + mọi kho FBS-PH) =====
  //   Trang All Orders không cho lọc theo Transit Time, nhưng lệnh xuất của chính BigSeller nhận timeType 9 = Transit (soi thật 29/12).
  //   Kiểm 23–27/12: 77.593 mã trong file Pickup cũ đều có trong bản xuất này, không thiếu mã nào.
  //   Thêm đơn hoàn thành đúng ngày đó (timeType 11) mà trống Transit Time, ghi rõ ở cột Note. Chỉ ĐỌC, không đổi gì trên đơn.
  //   Bản xuất có một dòng cho mỗi SKU → gộp theo mã đơn + mã vận đơn. Số đơn phải khớp số BigSeller đếm riêng, lệch thì không lưu file.
  //   Có lần lệnh xuất đứng yên giữa chừng (29/12: 753/10.753 suốt 5 phút) → đứng quá STALL_MS thì gửi lại lệnh mới.
  var PD = {
    COUNT_URL: '/api/v1/order/getOrderStatusCount.json', TPL_URL: '/api/v1/order/getOrderExportTemplate.json', X: '/api/v1/excel/',
    TPL_NAME: 'Trạng thái đơn hàng (c.h)', HOME: 'Kho PH - Bulacan', FBS: /^FBS-PH/, COLS: ['Tracking Number', 'Order No', 'Marketplace Status', 'Order Shipped Time', 'Transit Time'],
    POLL_MS: 3000, STALL_MS: 90000, TRIES: 3, MAX: 150000, SEEN_KEY: 'bssg_pd_done_v1', NOTE: 'Completed, no transit time'
  };
  window.__bssgPD = PD;
  var pdBox = null, pdBtn = null, pdBusy = false;
  function pdQ(k) { return pdBox.querySelector('[data-pd="' + k + '"]'); }
  function pdMsg(t, color) { var m = pdQ('msg'); m.textContent = t; m.style.color = color || '#111'; }
  function pdIso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pdYesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return pdIso(d); }
  function pdShow(iso) { var a = iso.split('-'); return a[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[a[1] - 1] + ' ' + a[0]; }      // giống cách BigSeller ghi ngày
  function pdQuery(type, day, wh) {
    return { status: '', searchType: 'orderNo', searchContent: '', inquireType: 2, historyOrder: 0, desc: 1, orderBy: 'orderTime', allOrder: true,
      timeType: type, days: '', beginDate: day, endDate: day, warehouseIdList: wh };
  }
  function pdForm(o) { return Object.keys(o).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function pdCount(type, day, wh) {
    var q = pdQuery(type, day, wh); q.pageNo = 1; q.pageSize = 1;
    return mpPostRetry(MP.LIST_URL, q).then(function (j) {
      var n = j.data && j.data.page && j.data.page.totalSize;
      if (typeof n !== 'number') throw new Error('BigSeller did not give the number of orders.');
      return n;
    });
  }
  function pdWarehouses() {      // KHÔNG gửi status: có status '' thì BigSeller không trả danh sách kho (thử thật 29/12)
    return mpPostRetry(PD.COUNT_URL, { timeType: 1, days: '', beginDate: '', endDate: '', searchType: 'orderNo', searchContent: '', inquireType: 2, showLogisticsArr: 0, showStoreArr: 0, historyOrder: 0, allOrder: true, desc: 1, orderBy: 'orderTime' }).then(function (j) {
      var m = (j.data && j.data.warehouseMap) || {}, home = [], fbs = [];
      Object.keys(m).forEach(function (id) { if (m[id] === PD.HOME) home.push(id); else if (PD.FBS.test(m[id])) fbs.push(id); });
      if (home.length !== 1 || !fbs.length) throw new Error('Cannot find the warehouses "' + PD.HOME + '" and "FBS-PH…" on this account.');
      return home.concat(fbs).map(Number);
    });
  }
  function pdTemplate() {
    return fetch(PD.TPL_URL, { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (j) {
      var l = (j.data && (j.data.exportTemplateList || j.data)) || [], t = Array.isArray(l) && l.filter(function (x) { return x.templateName === PD.TPL_NAME; })[0];
      if (!t) throw new Error('The export template "' + PD.TPL_NAME + '" is not on this account.');
      return t.id;
    });
  }
  function pdUnzip(buf) {      // zip của BigSeller → [chữ của từng file]
    var v = new DataView(buf), u = new Uint8Array(buf), e = buf.byteLength - 22, out = [];
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('The file from BigSeller is damaged.');
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), jobs = [];
    for (var i = 0; i < n; i++) {
      var how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), lo = v.getUint32(p + 42, true);
      var at = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u.slice(at, at + size);
      jobs.push(how === 0 ? Promise.resolve(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      p += 46 + v.getUint16(p + 28, true) + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return Promise.all(jobs).then(function (a) { return a.map(function (x) { return new TextDecoder('utf-8').decode(x); }); });
  }
  function pdCsv(t) {
    var rows = [], row = [], cell = '', q = false; t = t.replace(/^\ufeff/, '');
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); });
  }
  function pdMerge(files) {      // mỗi đơn một dòng, theo thứ tự PD.COLS
    var seen = {}, out = [];
    files.forEach(function (t) {
      var rows = pdCsv(t), head = (rows.shift() || []).map(function (x) { return x.trim(); }), at = PD.COLS.map(function (c) { return head.indexOf(c); });
      if (at.some(function (x) { return x < 0; })) throw new Error('The columns of the BigSeller file changed. Set BigSeller to English and try again.');
      rows.forEach(function (r) {
        var o = at.map(function (i) { return String(r[i] || '').trim(); }), k = o[1] + '|' + o[0];
        if (!seen[k]) { seen[k] = 1; out.push(o); }
      });
    });
    return out;
  }
  function pdExport(type, day, wh, tpl, want, say, tries) {
    var mark = Date.now(), q = pdQuery(type, day, wh);
    q.warehouseIdList = wh.join(','); q.templateId = tpl; q.exportType = 0; q.exportFileType = 'csv'; q.orderExportProgressMark = mark;
    function again(why) { if ((tries || 1) >= PD.TRIES) throw new Error(why); say('BigSeller is slow. Trying again…'); return mpSleep(PD.POLL_MS).then(function () { return pdExport(type, day, wh, tpl, want, say, (tries || 1) + 1); }); }
    return mpPostRetry(PD.X + 'orderExport.json', pdForm(q), true).then(function () {
      var last = '', since = Date.now();
      function poll() {
        return mpSleep(PD.POLL_MS).then(function () { return mpPostRetry(PD.X + 'getOrderExportProgress.json', pdForm({ exportMark: mark }), true); }).then(function (j) {
          var d = j.data || {}, now = String(d.currentNum || 0);
          if (d.status === 'finish') return true;
          if (d.status === 'empty') return false;
          if (d.status === 'fail') return null;
          if (Number(d.totalNum) > PD.MAX) throw new Error('BigSeller wants to export ' + d.totalNum + ' orders. That is too many for one day.');
          say(now + ' / ' + (d.totalNum || want) + ' orders');
          if (now !== last) { last = now; since = Date.now(); }
          return Date.now() - since > PD.STALL_MS ? null : poll();
        });
      }
      return poll();
    }).then(function (ok) {
      if (ok === null) return again('BigSeller could not make the file. Please try again later.');
      if (ok === false) { if (want) return again('BigSeller gave an empty file, but ' + want + ' orders are expected.'); return []; }
      return mpPostRetry(PD.X + 'downloadOrderExportUrl.json', pdForm({ exportMark: mark }), true).then(function (j) {
        var urls = [].concat((j.data && j.data.downloadUrls) || []);
        if (!urls.length) throw new Error('BigSeller did not give the file.');
        return Promise.all(urls.map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('Cannot get the file (' + r.status + ').'); return r.arrayBuffer(); }).then(pdUnzip); }));
      }).then(function (a) {
        var rows = pdMerge([].concat.apply([], a));
        if (rows.length !== want) return again('The file has ' + rows.length + ' orders, but BigSeller counts ' + want + '.');
        return rows;
      });
    });
  }
  // Đơn đã giao cho kế toán theo ngày hoàn thành: nhớ lại, để sau này BigSeller điền Transit Time thì không vào file ngày khác lần nữa.
  function pdSeen() { try { return JSON.parse(localStorage.getItem(PD.SEEN_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function pdBuildRows(day, transit, done) {
    var show = pdShow(day), seen = pdSeen(), have = {}, out = [], skip = 0, add = 0;
    function key(r) { return r[0] || r[1]; }
    transit.forEach(function (r) {
      if (r[4].indexOf(show) !== 0) throw new Error('BigSeller gave an order of another day (' + (r[4] || 'no transit time') + ').');
      have[key(r)] = 1;
      if (seen[key(r)] && seen[key(r)] !== day) { skip++; return; }
      out.push(r.concat(show, ''));
    });
    done.forEach(function (r) {
      var k = key(r); if (r[4] || have[k]) return;
      if (seen[k] && seen[k] !== day) { skip++; return; }
      have[k] = 1; add++; out.push(r.concat(show, PD.NOTE));
    });
    return { rows: out, transit: transit.length, added: add, skipped: skip };
  }
  function pdRemember(day, rows) {
    var s = pdSeen(), old = new Date(); old.setDate(old.getDate() - 90); old = pdIso(old);
    Object.keys(s).forEach(function (k) { if (s[k] < old) delete s[k]; });
    rows.forEach(function (r) { if (r[6]) s[r[0] || r[1]] = day; });
    try { localStorage.setItem(PD.SEEN_KEY, JSON.stringify(s)); } catch (e) {}
  }
  var pdCrcT = null;
  function pdCrc(u) {
    if (!pdCrcT) { pdCrcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; pdCrcT.push(c >>> 0); } }
    var x = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) x = pdCrcT[(x ^ u[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0;
  }
  function pdXlsx(rows) {      // Excel, mọi ô là CHỮ: mã đơn dài không bị Excel đổi thành số
    function esc(s) { return String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    var ns = 'http://schemas.openxmlformats.org/', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var sheet = X + '<worksheet xmlns="' + ns + 'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="5" width="22" customWidth="1"/><col min="6" max="6" width="13" customWidth="1"/><col min="7" max="7" width="28" customWidth="1"/></cols><sheetData>' +
      rows.map(function (r, i) { return '<row r="' + (i + 1) + '">' + r.map(function (c, j) { return c === '' ? '' : '<c r="' + 'ABCDEFG'[j] + (i + 1) + '" t="inlineStr"><is><t>' + esc(c) + '</t></is></c>'; }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
    var parts = [
      ['[Content_Types].xml', X + '<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + ns + 'officeDocument/2006/relationships"><sheets><sheet name="Pickup" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
      ['xl/worksheets/sheet1.xml', sheet]];
    var enc = new TextEncoder();
    return Promise.all(parts.map(function (p) {
      var raw = enc.encode(p[1]);
      return new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (z) { return { name: enc.encode(p[0]), size: raw.length, crc: pdCrc(raw), z: new Uint8Array(z) }; });
    })).then(function (fs) {
      var out = [], dir = [], at = 0, dirLen = 0;
      function head(f, central) {
        var b = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 2 : 0;
        b.setUint32(0, central ? 0x02014b50 : 0x04034b50, true); if (central) b.setUint16(4, 20, true);
        b.setUint16(4 + o, 20, true); b.setUint16(8 + o, 8, true); b.setUint16(12 + o, 33, true); b.setUint32(14 + o, f.crc, true); b.setUint32(18 + o, f.z.length, true); b.setUint32(22 + o, f.size, true); b.setUint16(26 + o, f.name.length, true);
        if (central) b.setUint32(42, f.at, true);
        return b.buffer;
      }
      fs.forEach(function (f) { f.at = at; out.push(head(f), f.name, f.z); at += 30 + f.name.length + f.z.length; });
      fs.forEach(function (f) { dir.push(head(f, true), f.name); dirLen += 46 + f.name.length; });
      var e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, fs.length, true); e.setUint16(10, fs.length, true); e.setUint32(12, dirLen, true); e.setUint32(16, at, true);
      return new Blob(out.concat(dir, [e.buffer]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    });
  }
  function pdRun() {
    if (pdBusy) return;
    var day = pdQ('day').value;
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) { pdMsg('Choose the pickup date.', '#dc2626'); return; }
    if (day > pdYesterday()) { pdMsg('This day is not finished. Choose yesterday or an earlier day.', '#dc2626'); return; }
    pdBusy = true; pdQ('go').disabled = true; pdQ('go').style.opacity = .5; pdQ('day').disabled = true;
    var wh, tpl, nT, nD, transit, res;
    function step(i, t) { pdMsg('Step ' + i + ' of 3: ' + t + '\nKeep this tab open.'); }
    step(1, 'counting orders…');
    return pdWarehouses().then(function (w) { wh = w; return pdTemplate(); }).then(function (t) { tpl = t; return pdCount(9, day, wh); }).then(function (n) { nT = n; return mpSleep(800); })
      .then(function () { return pdCount(11, day, wh); }).then(function (n) {
        nD = n;
        if (!nT) throw new Error('BigSeller has no picked-up orders on ' + pdShow(day) + '.');
        if (nT > PD.MAX || nD > PD.MAX) throw new Error('Too many orders for one day (' + Math.max(nT, nD) + ').');
        step(2, 'picked-up orders…');
        return pdExport(9, day, wh, tpl, nT, function (t) { step(2, 'picked-up orders… ' + t); });
      }).then(function (r) {
        transit = r; step(3, 'completed orders without a transit time…');
        return nD ? pdExport(11, day, wh, tpl, nD, function (t) { step(3, 'completed orders without a transit time… ' + t); }) : [];
      }).then(function (done) { res = pdBuildRows(day, transit, done); return pdXlsx([PD.COLS.concat('Pickup Date', 'Note')].concat(res.rows)); })
      .then(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Pickup ' + day + '.xlsx';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
        pdRemember(day, res.rows);
        pdMsg('Done. ' + res.rows.length + ' orders for ' + pdShow(day) + '.\nPicked up: ' + res.transit + ' (same as BigSeller).\nCompleted without a transit time: ' + res.added + '.' +
          (res.skipped ? '\nLeft out, already in the file of another day: ' + res.skipped + '.' : ''), '#16a34a');
      }).catch(function (e) { pdMsg('No file was saved. ' + (e && e.message || e), '#dc2626'); })
      .then(function () { pdBusy = false; pdQ('go').disabled = false; pdQ('go').style.opacity = 1; pdQ('day').disabled = false; });
  }
  function pdBuild() {
    if (pdBox) return;
    pdBtn = mpEl('div', 'position:fixed;left:' + (/^[A-Z]$/.test(ltPc) ? 548 : 432) + 'px;bottom:14px;z-index:2147483600;background:#0369a1;color:#fff;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', '&#11015; Pickup');
    pdBtn.setAttribute('data-bssg', 'pd-btn');
    pdBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483601;width:440px;max-width:92vw;max-height:80vh;overflow:auto;background:#fff;color:#111;border:2px solid #0369a1;border-radius:8px;padding:12px 14px;font:13px/1.45 ' + FONT + ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;');
    pdBox.setAttribute('data-bssg', 'pd-box');
    pdBox.innerHTML = '<div style="font-weight:700;font-size:16px;margin-bottom:4px">Pickup <span style="float:right;cursor:pointer;font-size:18px" data-pd="close">&times;</span></div>' +
      '<div style="color:#555;font-size:12px">One Excel file with all orders the couriers picked up on one day. Warehouses: Bulacan and FBS-PH. This only reads orders.</div>' +
      '<label style="display:block;font-weight:700;margin-top:8px">Pickup date (transit time)<input type="date" data-pd="day" style="width:100%;box-sizing:border-box;font-family:inherit;font-size:16px;padding:6px 8px;margin-top:2px"></label><div data-pd="btns"></div>' +
      '<div data-pd="msg" style="margin-top:8px;white-space:pre-wrap;font-weight:600"></div><div style="color:#888;font-size:11px;margin-top:6px">v' + VERSION + '</div>';
    var b = mpButton('Download', true); b.style.cssText += ';display:block;width:100%;font-size:17px;padding:9px;margin:8px 0 0;background:#0369a1;border-color:#0369a1'; b.setAttribute('data-pd', 'go');
    pdQ('btns').appendChild(b); b.addEventListener('click', pdRun);
    function shut() { pdBox.style.display = 'none'; }
    pdQ('close').addEventListener('click', shut); [mpBtn, slBtn, psBtn, ltBtn].forEach(function (x) { if (x) x.addEventListener('click', shut); });
    pdBtn.addEventListener('click', function () {
      var open = pdBox.style.display === 'none'; pdBox.style.display = open ? 'block' : 'none'; if (!open) return;
      [mpBox, slBox, psBox, ltBox].forEach(function (x) { if (x) x.style.display = 'none'; });
      if (!pdBusy) { pdQ('day').max = pdYesterday(); if (!pdQ('day').value) pdQ('day').value = pdYesterday(); }
    });
    window.addEventListener('beforeunload', function (ev) { if (pdBusy) { ev.preventDefault(); ev.returnValue = ''; } });
    document.body.appendChild(pdBtn); document.body.appendChild(pdBox);
  }

  // ===== 5.11: QUÉT KIỆN ĐÃ ĐÓNG → GẮN MARK «PACKED SCAN» (bản thử, mặc định ẨN) =====
  //   Bật trên MỘT máy: mở …/web/order/index.htm#phpacked=on. Tắt: #phpacked=off.
  //   Chủ dự án chọn 29/12: dùng Mark, không dùng Scan to Ship (Scan to Ship không hoàn tác được). Đơn vẫn ở Shipping, cờ «đã in» giữ nguyên, quét nhầm thì gỡ mark.
  //   Mark tìm theo TÊN trong cài đặt BigSeller. Đã có sẵn mark cũ «PACKED» đang tắt, là mark khác, không dùng.
  //   Nhật ký BigSeller không ghi ai gắn mark → tự lưu tên + giờ. Mark còn nguyên khi void rồi hoàn đơn → so giờ quét với giờ in để biết mark cũ.
  var PK = {
    ON_KEY: 'bssg_packed', NAME_KEY: 'bssg_packed_name', LOG_KEY: 'bssg_packed_log', OPEN_KEY: 'bssg_packed_open',
    TITLE: 'PACKED SCAN', LABELS_URL: '/api/v1/lable/getLables.json?type=1', SET_URL: '/api/v1/order/batchAddOrDeleteLabel.json',
    WAREHOUSE: 22168, KEEP_DAYS: 7, SAME_MS: 2500, READ_MS: 400, SHOW: 12
  };
  window.__bssgPK = PK;
  var pkBox = null, pkBtn = null, pkMark = null, pkQueue = [], pkBusy = false, pkUndo = false, pkLast = { code: '', at: 0 }, pkMem = null;
  function pkOn() { return psGet(PK.ON_KEY) === 'on'; }
  function pkQ(k) { return pkBox.querySelector('[data-pk="' + k + '"]'); }
  function pkLog() { if (pkMem) return pkMem; try { return JSON.parse(psGet(PK.LOG_KEY) || '[]') || []; } catch (e) { return []; } }
  function pkLogAdd(rec) {      // → false khi máy không lưu được (bộ nhớ của BigSeller đầy): vẫn giữ trong tab để copy ra
    var from = Date.now() - PK.KEEP_DAYS * 86400000, a = pkLog().filter(function (x) { return x.at > from; });
    a.push(rec);
    try { localStorage.setItem(PK.LOG_KEY, JSON.stringify(a)); pkMem = null; return true; } catch (e) { pkMem = a; return false; }
  }
  function pkWho(order) { var a = pkLog(); for (var i = a.length - 1; i >= 0; i--) if (a[i].order === order) return a[i].act === 'add' ? a[i] : null; return null; }
  function pkTime(at) { var n = new Date(at); function two(x) { return (x < 10 ? '0' : '') + x; } return two(n.getMonth() + 1) + '-' + two(n.getDate()) + ' ' + two(n.getHours()) + ':' + two(n.getMinutes()); }
  function pkHas(row) { return (row.labelList || []).some(function (l) { return String(l.id) === String(pkMark); }); }
  // 5.13: tên + giờ quét ghi vào «ghi chú xuất hàng» của đơn (remarkType 2) → máy nào cũng đọc được. Giữ nguyên phần chữ khác (tên list của «Lists»).
  //   Đọc 1.601 đơn có mark ngày 29/12: chưa đơn nào dùng ghi chú này. Giờ Manila.
  var PK_NOTE = /(?:^|\|)\s*Packed:\s*([^|]+?)\s+(\d{4}-\d\d-\d\d \d\d:\d\d)\s*(?=\||$)/i;
  function pkStamp(row) { var m = PK_NOTE.exec(ltNote(row)); return m ? { name: m[1], at: m[2] } : null; }
  function pkNote(row, name) {      // name = '' thì chỉ bỏ phần Packed
    var keep = ltNote(row).replace(PK_NOTE, '').replace(/^[\s|]+|[\s|]+$/g, '');
    return [keep, name ? 'Packed: ' + name.replace(/[|\s]+/g, ' ').trim() + ' ' + mnl(Date.now()) : ''].filter(Boolean).join(' | ');
  }
  function pkNoteSet(row, text) {
    if (ltNote(row) === text) return Promise.resolve();
    return mpPost(LT.NOTE_URL, [{ orderId: row.id, itemTotalNum: row.itemTotalNum, packageNo: row.packageNo, orderItemList: row.orderItemList, remarkType: 2, content: text, orderNotApproved: false }]).catch(function () {});      // có ghi được không thì đọc lại mới biết
  }
  function pkFindMark() {
    if (pkMark) return Promise.resolve(pkMark);
    return fetch(PK.LABELS_URL, { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = ((j && j.data) || []).filter(function (x) { return x.title === PK.TITLE && x.status; });
      if (m.length !== 1) throw new Error('The mark "' + PK.TITLE + '" is missing in BigSeller. Tell the admin.');
      return (pkMark = m[0].id);
    });
  }
  // Mã trên tem là mã vận đơn. Không thấy thì thử số kiện, rồi mã đơn. Chỉ nhận dòng khớp ĐÚNG mã đã quét.
  function pkLookup(code) {
    var ways = [[MP.SEARCH_TYPE, 'trackingNo'], ['packageNo', 'packageNo'], ['orderNo', 'platformOrderId']], i = 0;
    function next() {
      if (i >= ways.length) return Promise.resolve([]);
      var w = ways[i++], body = mpListBody([code], 1, 'all'); body.searchType = w[0];
      return mpPostRetry(MP.LIST_URL, body).then(function (j) {
        var rows = ((((j && j.data) || {}).page || {}).rows || []).filter(function (r) { return String(r[w[1]] || '').toUpperCase() === code; });
        return rows.length ? rows : next();
      });
    }
    return next();
  }
  function pkSet(id, type) {
    return mpPostRetry(PK.SET_URL, { orderIdsStr: String(id), lableIdStr: String(pkMark), type: type }).then(function (j) {
      var d = (j && j.data) || {};
      if (Number(d.successNum) !== 1) throw new Error('BigSeller did not save it. Scan again.');      // code 0 không có nghĩa là đã lưu
    });
  }
  // Đọc lại đúng đơn đó: mark phải có (add) hoặc phải mất (delete). Trả về ghi chú đã lưu đúng chưa.
  function pkVerify(code, id, want, text, tries) {
    return mpSleep(PK.READ_MS).then(function () { return pkLookup(code); }).then(function (rows) {
      var r = rows.filter(function (x) { return x.id === id; })[0], mark = !!r && pkHas(r) === want, note = !!r && ltNote(r) === text;
      if (mark && note) return true;
      if (tries > 0) return pkVerify(code, id, want, text, tries - 1);
      if (mark) return false;
      throw new Error('Not confirmed by BigSeller. Scan again.');
    });
  }
  function pkWrite(job, r, on) {
    var text = pkNote(r, on ? job.name : '');
    return (pkHas(r) === on ? Promise.resolve() : pkSet(r.id, on ? 'add' : 'delete')).then(function () { return pkNoteSet(r, text); }).then(function () { return pkVerify(job.code, r.id, on, text, 2); }).then(function (note) {
      return { st: note ? 'ok' : 'warn', t: (on ? 'PACKED' : 'PACKED mark removed.') + (note ? '' : (on ? '. ' : ' ') + 'The name and time were not saved in BigSeller.'), act: on ? 'add' : 'remove' };
    });
  }
  function pkBad(t) { return { st: 'bad', t: t }; }
  // Luật cho một lần quét. st: ok = vừa gắn/gỡ · warn = không cần làm gì · bad = dừng, để kiện sang một bên
  function pkOne(job) {
    return pkFindMark().then(function () { return pkLookup(job.code); }).then(function (rows) {
      if (!rows.length) return pkBad('Not found in BigSeller. Scan the barcode of the sticker again.');
      if (rows.length > 1) return pkBad(rows.length + ' orders have this number. Give the parcel to the admin.');
      var r = rows[0], st = slState(r), o = r.platformOrderId, w;
      job.order = o;
      if (job.undo) {
        if (!pkHas(r)) return { st: 'warn', t: 'This parcel has no PACKED mark. Nothing to remove.' };
        return pkWrite(job, r, false);
      }
      if (/^(canceled|cancelled|voided)$/.test(st)) return pkBad('CANCELED ORDER. Do not ship. Give the parcel to the admin.');
      if (r.inCancel) return pkBad('The buyer asked to cancel. Do not ship. Give the parcel to the admin.');
      if (Number(r.warehouseId) !== PK.WAREHOUSE) return pkBad('This order is from another warehouse. Give the parcel to the admin.');
      if (st !== 'processing') return st === 'new' ? pkBad('This order is not ready to ship. Give the parcel to the admin.')
        : { st: 'warn', t: 'This order is already "' + (r.viewStatus || r.state) + '" in BigSeller. No mark needed.' };
      if (String(r.printLabelMark) !== '1') return pkBad('This order is NOT marked as printed. Give the parcel to the admin.');
      if (pkHas(r)) {
        w = pkStamp(r); if (!w) { w = pkWho(o); if (w) w = { name: w.name, at: mnl(w.at) }; }
        // Đơn đã đi lại vòng mới (in lại sau lần đóng trước): mark cũ không tính, ghi tên và giờ mới
        if (!(w && lsAt(r.printLabelTimeStr) && w.at < lsAt(r.printLabelTimeStr))) return { st: 'warn', t: 'Already PACKED' + (w ? ' by ' + w.name + ', ' + w.at.slice(5) : '') + '.' };
      }
      return pkWrite(job, r, true);
    });
  }
  var PK_COL = { ok: ['#dcfce7', '#15803d'], warn: ['#fef3c7', '#b45309'], bad: ['#fee2e2', '#b91c1c'], run: ['#e0f2fe', '#0369a1'] };
  function pkShow(st, head, text) {
    var e = pkQ('big'); e.style.background = PK_COL[st][0]; e.style.color = PK_COL[st][1]; e.setAttribute('data-st', st);
    e.innerHTML = '<div style="font-size:30px;font-weight:800;line-height:1.2">' + escapeHtml(text) + '</div><div style="font-size:16px;margin-top:4px">' + escapeHtml(head) + '</div>';
  }
  function pkBeep(st) { if (st === 'ok') tone(1320, 0, .09); else if (st === 'warn') { tone(660, 0, .12); tone(660, .2, .12); } else alarm(); }
  function pkRow(job, r) {
    var d = mpEl('div', 'padding:3px 6px;border-bottom:1px solid #e5e7eb;color:' + PK_COL[r.st][1]);
    d.textContent = pkTime(Date.now()).slice(6) + '  ' + job.code + '  ' + r.t; var l = pkQ('list'); l.insertBefore(d, l.firstChild);
    while (l.children.length > PK.SHOW) l.removeChild(l.lastChild);
  }
  function pkCount() {      // số kiện của người đang đứng máy, hôm nay, trên máy này (đã trừ kiện gỡ)
    var day = new Date().toDateString(), who = pkQ('name').value.trim(), have = {}, n = 0;
    pkLog().forEach(function (x) { if (new Date(x.at).toDateString() !== day) return; if (x.act === 'add') have[x.order] = x.name; else delete have[x.order]; });
    for (var k in have) if (have[k] === who) n++;
    pkQ('count').textContent = (who || 'No name') + ' today on this computer: ' + n + ' parcels' + (pkQueue.length ? '  |  waiting: ' + pkQueue.length : '');
  }
  function pkMode(on) {
    pkUndo = on; pkQ('mode').textContent = on ? 'Cancel remove' : 'Remove a mark';
    pkQ('hint').textContent = on ? 'REMOVE: scan the parcel you scanned by mistake.' : 'Scan the sticker of each packed parcel.';
    pkQ('hint').style.color = on ? '#b91c1c' : '#111'; pkBox.style.borderColor = on ? '#b91c1c' : '#15803d';
  }
  function pkScan(raw) {
    var code = String(raw || '').trim().toUpperCase(), name = pkQ('name').value.trim(), now = Date.now();
    pkQ('scan').value = ''; if (!code) return;
    if (!name) { pkShow('bad', '', 'Type your name first.'); pkBeep('bad'); pkQ('name').focus(); return; }
    if (!/^[A-Z0-9_-]{6,40}$/.test(code)) { pkShow('bad', code.slice(0, 60), 'Wrong barcode. Scan the tracking number.'); pkBeep('bad'); return; }
    if (code === pkLast.code && now - pkLast.at < PK.SAME_MS && !pkUndo) return;      // súng bắn đúp một mã
    pkLast = { code: code, at: now };
    pkQueue.push({ code: code, name: name, undo: pkUndo });
    if (pkUndo) pkMode(false);      // mỗi lần bấm chỉ gỡ một kiện, khỏi quên tắt
    pkCount(); pkNext();
  }
  function pkNext() {
    if (pkBusy || !pkQueue.length) return;
    var job = pkQueue.shift(); pkBusy = true; pkShow('run', job.code, 'Checking…');
    pkOne(job).catch(function (e) { return pkBad('NOT SAVED. ' + (e && e.message || e)); }).then(function (r) {
      if (r.act && !pkLogAdd({ at: Date.now(), code: job.code, order: job.order, name: job.name, act: r.act })) pkQ('note').textContent = 'This computer cannot save the list. Click "Copy list" before you close the page.';
      pkBusy = false; pkShow(r.st, job.code + '  ' + job.name, r.t); pkBeep(r.st); pkRow(job, r); pkCount(); pkNext();
    });
  }
  function pkFlag() {
    var m = /#phpacked=(on|off)$/.exec(location.hash); if (!m) return;
    if (m[1] === 'on') psPut(PK.ON_KEY, 'on'); else try { localStorage.removeItem(PK.ON_KEY); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  }
  function pkOpen(open) {
    pkBox.style.display = open ? 'block' : 'none'; try { sessionStorage.setItem(PK.OPEN_KEY, open ? '1' : ''); } catch (e) {}
    if (!open) return;
    [mpBox, slBox, psBox, ltBox, pdBox, lsBox].forEach(function (x) { if (x) x.style.display = 'none'; });
    pkCount(); pkQ(pkQ('name').value.trim() ? 'scan' : 'name').focus();
    pkFindMark().catch(function (e) { pkShow('bad', '', e.message); });
  }
  function pkBuild() {
    if (!pkOn() && !ttOn()) { if (pkBox) { pkBox.remove(); pkBtn.remove(); pkBox = pkBtn = null; } return; }
    if (pkBox) { pkBtn.style.display = ttOn() ? 'none' : 'block'; return; }
    pkBtn = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483600;background:#15803d;color:#fff;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', '&#10004; Packed scan (test)');
    pkBtn.setAttribute('data-bssg', 'pk-btn');
    pkBox = mpEl('div', 'position:fixed;left:50%;top:5vh;transform:translateX(-50%);z-index:2147483602;width:680px;max-width:94vw;max-height:88vh;overflow:auto;box-sizing:border-box;background:#fff;color:#111;border:4px solid #15803d;border-radius:10px;padding:14px 18px;font:14px/1.45 ' + FONT + ';box-shadow:0 8px 40px rgba(15,23,42,.35);display:none;');
    pkBox.setAttribute('data-bssg', 'pk-box');
    pkBox.innerHTML = '<div style="font-weight:800;font-size:22px">Packed scan <span style="float:right;cursor:pointer;font-size:24px" data-pk="close">&times;</span></div>' +
      '<label style="display:block;margin-top:6px;font-weight:700">Your name <input data-pk="name" autocomplete="off" maxlength="40" style="font-family:inherit;font-size:18px;padding:6px 8px;width:60%"></label>' +
      '<div data-pk="hint" style="font-size:18px;font-weight:700;margin-top:10px"></div>' +
      '<input data-pk="scan" autocomplete="off" placeholder="Scan here" style="width:100%;box-sizing:border-box;font-family:inherit;font-size:24px;padding:10px;margin-top:4px;border:2px solid #15803d;border-radius:6px">' +
      '<div data-pk="big" style="margin-top:10px;padding:16px;border-radius:8px;min-height:70px;text-align:center;overflow-wrap:anywhere"></div>' +
      '<div data-pk="count" style="font-size:16px;font-weight:700;margin-top:8px"></div><div data-pk="note" style="color:#b91c1c;font-weight:700"></div>' +
      '<div data-pk="btns"></div><div data-pk="list" style="margin-top:8px;font:13px/1.5 monospace;overflow-wrap:anywhere"></div><div style="color:#888;font-size:11px;margin-top:6px">v' + VERSION + '</div>';
    var bMode = mpButton('', false), bCopy = mpButton('Copy list', false);
    bMode.setAttribute('data-pk', 'mode'); bCopy.setAttribute('data-pk', 'copy'); pkQ('btns').appendChild(bMode); pkQ('btns').appendChild(bCopy);
    if (ttOn()) pkBtn.style.display = 'none';      // có «Test tools» thì vào từ đó
    document.body.appendChild(pkBtn); document.body.appendChild(pkBox);
    pkQ('name').value = psGet(PK.NAME_KEY); pkMode(false);
    pkBtn.addEventListener('click', function () { pkOpen(pkBox.style.display === 'none'); });
    pkQ('close').addEventListener('click', function () { pkOpen(false); });
    [mpBtn, slBtn, psBtn, ltBtn, pdBtn].forEach(function (x) { if (x) x.addEventListener('click', function () { if (pkBox) pkOpen(false); }); });
    pkQ('name').addEventListener('input', function () { psPut(PK.NAME_KEY, this.value.trim()); pkCount(); });
    pkQ('name').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); pkQ('scan').focus(); } });
    pkQ('scan').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); pkScan(this.value); } });
    bMode.addEventListener('click', function () { pkMode(!pkUndo); pkQ('scan').focus(); });
    bCopy.addEventListener('click', function () {
      var a = pkLog(), t = ['time\ttracking_no\torder_no\tname\taction'].concat(a.map(function (x) { return [pkTime(x.at), x.code, x.order, x.name, x.act].join('\t'); })).join('\n');
      navigator.clipboard.writeText(t).then(function () { pkQ('note').textContent = 'Copied ' + a.length + ' lines. Paste into a sheet.'; }, function () { pkQ('note').textContent = 'Copy failed. Click the page and try again.'; });
      pkQ('scan').focus();
    });
    pkBox.addEventListener('click', function (ev) { if (!/^(INPUT|BUTTON)$/.test(ev.target.tagName) && !String(getSelection())) pkQ('scan').focus(); });
    window.addEventListener('beforeunload', function (ev) { if (pkBusy || pkQueue.length || pkMem) { ev.preventDefault(); ev.returnValue = ''; } });
    var was = ''; try { was = sessionStorage.getItem(PK.OPEN_KEY); } catch (e) {}
    if (was) pkOpen(true);      // trang tự F5 lên bản mới thì mở lại đúng chỗ
  }

  // ===== 5.13: CHỖ CHUNG CHO CÁC TÍNH NĂNG ĐANG THỬ (mặc định ẨN) =====
  //   Bật trên MỘT máy: mở …/web/order/index.htm#phtest=on. Tắt: #phtest=off. Hiện một nút «Test tools», bấm ra danh sách.
  //   Tính năng mới tự ghi tên: ttAdd('Tên nút', hàm mở). Không hiện nút riêng, không chạy gì khi chưa bấm.
  var TT = { ON_KEY: 'bssg_test' }, ttItems = [], ttBtn = null, ttBox = null;
  function ttOn() { return psGet(TT.ON_KEY) === 'on'; }
  function ttAdd(label, open) { ttItems.push([label, open]); }
  function ttBuild() {
    var m = /#phtest=(on|off)$/.exec(location.hash);
    if (m) { if (m[1] === 'on') psPut(TT.ON_KEY, 'on'); else try { localStorage.removeItem(TT.ON_KEY); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); }
    if (!ttOn()) { if (ttBox) { ttBox.remove(); ttBtn.remove(); ttBox = ttBtn = null; } if (lsBox) lsBox.style.display = 'none'; return; }
    if (ttBox) return;
    ttBtn = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483600;background:#374151;color:#fff;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);', 'Test tools');
    ttBtn.setAttribute('data-bssg', 'tt-btn');
    ttBox = mpEl('div', 'position:fixed;left:14px;bottom:96px;z-index:2147483600;background:#fff;color:#111;border:2px solid #374151;border-radius:8px;padding:10px 12px;font:13px/1.45 ' + FONT + ';box-shadow:0 8px 24px rgba(15,23,42,.18);display:none;', '<b>Test tools</b><div style="color:#b91c1c;font-size:12px">Not for daily work yet.</div>');
    ttBox.setAttribute('data-bssg', 'tt-box');
    ttItems.forEach(function (x) { var b = mpButton(x[0], false); b.style.display = 'block'; b.addEventListener('click', function () { ttBox.style.display = 'none'; x[1](); }); ttBox.appendChild(b); });
    ttBtn.addEventListener('click', function () { ttBox.style.display = ttBox.style.display === 'none' ? 'block' : 'none'; });
    document.body.appendChild(ttBtn); document.body.appendChild(ttBox);
  }

  // ===== 5.13: LATE LIST: đơn đã in từ hôm qua về trước mà vẫn ở Shipping, tách theo mark PACKED SCAN =====
  //   Chủ dự án duyệt hướng 29/12, làm ẩn. Cuối ngày kho quét kiện đã đóng còn nằm lại; sáng hôm sau máy tách:
  //     late = chưa đóng, làm lại vòng mới · oos = chưa đóng, còn mã hết hàng (Skip it chỉ vào khi hàng đã về) · wait = đã đóng hôm qua, chờ hãng
  //     find = đã đóng quá 1 ngày mà hãng chưa lấy · noscan = chưa ai xác nhận hãng này đã quét hết kiện đã đóng (quét vài kiện rồi bỏ dở thì phần còn lại KHÔNG phải late) · ask = để admin xem
  //   Tuổi đơn = giờ đánh dấu in (timeType 3), KHÔNG dùng Pack time: đơn void rồi hoàn vẫn giữ Pack time cũ (soi 29/12).
  //   Đưa về vòng mới = bỏ dấu đã in (chủ dự án chọn 29/12). LS.REAL = false: chỉ chạy với đơn tự tạo có mã vận TESTPACK… (đội cũng có đơn manual thật, như đơn KOC) cho tới khi chủ dự án cho dùng đơn thật.
  var LS = { REAL: false, TEST_RE: /^TESTPACK/i, OOS_KEY: 'bssg_late_oos', DAYS: 90, PAUSE_MS: 1000, MAX_PAGES: 100, READ_MS: 1500 };
  window.__bssgLS = LS;
  var lsBox = null, lsBusy = false, lsRows = null, lsOut = null, lsDay = '', lsOkCar = {}, lsArm = 0;
  var LS_NAME = { late: ['LATE: not packed, make them again', '#b91c1c'], oos: ['Not packed, product still out of stock', '#b45309'], noscan: ['Packed or not is unknown. Tick a courier when ALL its packed parcels were scanned:', '#7c3aed'],
    wait: ['Packed, waiting for the courier', '#15803d'], find: ['Packed more than 1 day ago: find the parcel, ask the courier', '#0369a1'], ask: ['Ask the admin', '#374151'] };
  function mnl(ms) { return new Date(ms + 8 * 3600000).toISOString().slice(0, 16).replace('T', ' '); }      // giờ Manila, máy đặt múi giờ nào cũng vậy
  function lsAt(s) {      // giờ của BigSeller (tuỳ tài khoản) → «2026-12-28 09:31», so được như chữ. Không đọc được thì trả ''
    var m = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}) (\d\d:\d\d)/.exec(s || ''), i = m ? 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2]) / 3 + 1 : 0;
    if (m && i >= 1) return m[3] + '-' + ('0' + i).slice(-2) + '-' + ('0' + m[1]).slice(-2) + ' ' + m[4];
    m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d)/.exec(s || ''); return m ? m[1] + ' ' + m[2] : '';
  }
  function lsCar(r) { return String(r.shippingCarrierName || 'No courier').trim(); }
  function lsCodes(r) {      // mọi mã của đơn: mã combo lẫn mã từng món
    var m = {}; ltSkus(r).forEach(function (x) { m[x] = 1; });
    (r.orderItemList || []).forEach(function (x) { [x.inventorySku, x.varSku].forEach(function (y) { if (y) m[String(y).trim().toUpperCase()] = 1; }); });
    return Object.keys(m);
  }
  function lsSplit(rows, oos, okCar, today) {
    var yest = mnl(Date.parse(today + 'T00:00:00+08:00') - 86400000).slice(0, 10), out = { late: [], oos: [], noscan: [], wait: [], find: [], ask: [] };
    rows.forEach(function (r) {
      var p = pkStamp(r), at = lsAt(r.printLabelTimeStr), c = lsCar(r);
      function put(k, why) { out[k].push([r, why || '']); }
      if (at && at.slice(0, 10) >= today) return;      // in lại hôm nay = đã ở vòng mới
      if (r.inCancel) return put('ask', 'The buyer asked to cancel');
      if (!r.trackingNo) return put('ask', 'No tracking number');
      if (!at) return put('ask', 'No print time');
      if (pkHas(r)) {
        if (!p) return put('find', 'PACKED, no scan time');
        if (p.at < at) return put('ask', 'PACKED ' + p.at + ', printed again ' + at);      // mark của vòng trước, hoặc in lại tem sau khi đóng
        return put(p.at.slice(0, 10) >= yest ? 'wait' : 'find', p.name + ' ' + p.at);
      }
      if (!okCar[c]) return put('noscan');
      var miss = lsCodes(r).filter(function (x) { return oos[x]; });
      if (miss.length) return put('oos', miss.join(' '));
      put('late');
    });
    return out;
  }
  function lsRead(today, onProg) {
    var by = {}, pass = 0, need, done;
    function call(page) {
      return mpPostRetry(MP.LIST_URL, { status: 'processing', searchType: 'orderNo', searchContent: '', inquireType: 2, timeType: 3, days: '', beginDate: mnl(Date.now() - LS.DAYS * 86400000).slice(0, 10), endDate: mnl(Date.parse(today + 'T00:00:00+08:00') - 86400000).slice(0, 10),
        historyOrder: 0, packState: '3', hasLable: '', printLabelMark: 1, desc: 0, orderBy: 'orderCreateTime', waveSearchType: 2, allOrder: false, warehouseIdList: [PK.WAREHOUSE], pageNo: page, pageSize: MP.PAGE_SIZE }).then(function (j) {
        var pg = j && j.data && j.data.page; if (!pg || !pg.rows) throw new Error('BigSeller did not send the order list.');
        pg.rows.forEach(function (r) { if (Number(r.warehouseId) === PK.WAREHOUSE && slState(r) === 'processing' && String(r.printLabelMark) === '1') by[r.id] = r; });
        need = Number(pg.totalSize || 0);
        if (need > LS.MAX_PAGES * MP.PAGE_SIZE) throw new Error('Too many orders (' + need + ').');
      });
    }
    // Đọc từ trang CUỐI về trang đầu: hãng lấy hàng trong lúc đang đọc thì đơn phía sau dồn lên trang trước, là trang chưa đọc → không nhảy qua đơn nào.
    // Đọc xuôi thì mỗi đơn được lấy đi làm sót một đơn, mà tổng vẫn khớp nên không biết.
    function go() {
      done = 0;
      return call(1).then(function () {
        var page = Math.ceil(need / MP.PAGE_SIZE), all = page;
        function next() { onProg(Math.min(need, done++ * MP.PAGE_SIZE), need, pass); if (page < 1 || all < 2) return; return mpSleep(LS.PAUSE_MS).then(function () { return call(page--); }).then(next); }
        return next();
      }).then(function () { var a = Object.keys(by); if (a.length >= need) return a.map(function (k) { return by[k]; }); if (++pass > 2) throw new Error('Read only ' + a.length + ' of ' + need + ' orders. Read again.'); return go(); });
    }
    return go();
  }
  function lsQ(k) { return lsBox.querySelector('[data-ls="' + k + '"]'); }
  function lsMsg(t, c) { lsQ('msg').textContent = t; lsQ('msg').style.color = c || '#111'; }
  function lsOos() { var m = {}; lsQ('oos').value.split(/[\s,;]+/).forEach(function (x) { if (x) m[x.toUpperCase()] = 1; }); return m; }
  function lsLock(v) { lsBusy = mpBusy = v; ['read', 'back'].forEach(function (k) { var b = lsQ(k); if (b) { b.disabled = v; b.style.opacity = v ? .5 : 1; } }); mpRefresh(); }
  function lsTsv(a) {
    return ['order_no\ttracking_no\tcourier\tproducts\tprinted\tnote'].concat(a.map(function (x) { var r = x[0]; return [r.platformOrderId, r.trackingNo || '', lsCar(r), ltSkus(r).join(' '), lsAt(r.printLabelTimeStr), x[1]].join('\t'); })).join('\n');
  }
  function lsDraw() {
    var box = lsQ('out'); box.innerHTML = ''; lsArm = 0; if (!lsRows) return;
    lsOut = lsSplit(lsRows, lsOos(), lsOkCar, lsDay);
    var cars = {}; ['noscan', 'late', 'oos', 'wait'].forEach(function (g) { lsOut[g].forEach(function (x) { var c = lsCar(x[0]); (cars[c] || (cars[c] = [0, 0]))[g === 'wait' ? 1 : 0]++; }); });
    Object.keys(LS_NAME).forEach(function (g) {
      var a = lsOut[g], d = mpEl('div', 'border-top:1px solid #e5e7eb;padding:8px 0');
      d.setAttribute('data-ls', 'g-' + g);
      d.innerHTML = '<span style="font-size:22px;font-weight:800;color:' + LS_NAME[g][1] + '">' + a.length + '</span> <b>' + LS_NAME[g][0] + '</b><div></div>';
      if (a.length) { var b = mpButton('Copy list', false); b.setAttribute('data-ls', 'copy-' + g); b.addEventListener('click', function () { navigator.clipboard.writeText(lsTsv(a)).then(function () { lsMsg('Copied ' + a.length + ' orders. Paste into a sheet.', '#15803d'); }, function () { lsMsg('Copy failed. Click the page and try again.', '#b91c1c'); }); }); d.appendChild(b); }
      if (g === 'late' && a.length) { var s = mpButton('Send back to a new round', true); s.setAttribute('data-ls', 'back'); s.addEventListener('click', lsBack); d.appendChild(s); }
      if (g === 'noscan') Object.keys(cars).sort().forEach(function (c) {
        var l = mpEl('label', 'display:block;margin-top:4px'), i = mpEl('input'); i.type = 'checkbox'; i.checked = !!lsOkCar[c]; i.setAttribute('data-car', c);
        i.addEventListener('change', function () { if (i.checked) lsOkCar[c] = 1; else delete lsOkCar[c]; lsDraw(); });
        l.appendChild(i); l.appendChild(document.createTextNode(' ' + c + ': ' + cars[c][1] + ' scanned as packed, ' + cars[c][0] + ' without a scan')); d.appendChild(l);
      });
      box.appendChild(d);
    });
  }
  function lsStart() {
    if (lsBusy) return; if (mpBusy || slBusy || ltBusy || pdBusy) { lsMsg('Another job is still running. Please wait.', '#b45309'); return; }
    var day = mnl(Date.now()).slice(0, 10); lsRows = null; lsOkCar = {}; lsDraw(); lsLock(true); lsMsg('Reading orders…');
    pkFindMark().then(function () { return lsRead(day, function (n, all, pass) { lsMsg('Reading orders… ' + n + ' of ' + all + (pass ? ' (check ' + pass + ')' : '')); }); }).then(function (rows) {
      lsRows = rows; lsDay = day; lsLock(false); lsDraw(); lsMsg(rows.length + ' orders printed before ' + day + ' are still in Shipping. Read at ' + mnl(Date.now()).slice(11) + ' (Manila).', '#15803d');
    }).catch(function (e) { lsLock(false); lsMsg('Nothing was changed. ' + (e && e.message || e), '#b91c1c'); });
  }
  // Tra lại theo MÃ ĐƠN (đơn Instant đổi mã vận đơn sau khi upload)
  function lsLook(list) {
    var out = {}, i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(out);
      var b = mpListBody(list.slice(i, i + 200).map(function (r) { return r.platformOrderId; }), 1, 'all'); b.searchType = 'orderNo'; i += 200;
      return mpPostRetry(MP.LIST_URL, b).then(function (j) { ((((j && j.data) || {}).page || {}).rows || []).forEach(function (r) { out[r.id] = r; }); return mpSleep(LS.PAUSE_MS).then(next); });
    }
    return next();
  }
  function lsBack() {
    if (lsBusy || !lsOut) return; if (mpBusy) { lsMsg('Another job is still running. Please wait.', '#b45309'); return; }
    if (mnl(Date.now()).slice(0, 10) !== lsDay) { lsMsg('This list is from another day. Read again.', '#b91c1c'); return; }
    var all = lsOut.late.map(function (x) { return x[0]; }), use = LS.REAL ? all : all.filter(function (r) { return r.platform === 'manual' && LS.TEST_RE.test(r.trackingNo); }), skip = [];
    if (!use.length) { lsMsg('Locked: this step works only with test orders for now. Nothing was changed.', '#b45309'); return; }
    if (Date.now() - lsArm > 8000) { lsArm = Date.now(); lsQ('back').textContent = 'Click again: ' + use.length + ' orders become Not printed'; return; }
    lsArm = 0; lsLock(true); lsMsg('Checking ' + use.length + ' orders again…'); mpStop = false;
    lsLook(use).then(function (now) {
      var go = use.filter(function (r) {
        var x = now[r.id], why = !x ? 'not found' : slState(x) !== 'processing' ? 'now ' + (x.viewStatus || x.state) : x.inCancel ? 'cancel requested' : String(x.printLabelMark) !== '1' ? 'already Not printed' : pkHas(x) ? 'PACKED just now' : x.printLabelTimeStr !== r.printLabelTimeStr ? 'printed again' : '';
        if (why) skip.push(r.platformOrderId + ' ' + why); return !why;
      });
      if (!go.length) return [];
      return mpCallIds(MP.UNDO_URL, go.map(function (r) { return r.id; }), function (d, n) { lsMsg('Sending back… ' + d + ' of ' + n); }).then(function () { return mpSleep(LS.READ_MS); }).then(function () { return lsLook(go); }).then(function (z) {
        return go.filter(function (r) { if (z[r.id] && String(z[r.id].printLabelMark) === '0') return true; skip.push(r.platformOrderId + ' NOT CONFIRMED'); return false; });
      });
    }).then(function (ok) {
      var gone = {}; ok.forEach(function (r) { gone[r.id] = 1; }); lsRows = lsRows.filter(function (r) { return !gone[r.id]; });
      lsLock(false); lsDraw(); lsMsg('Done. ' + ok.length + ' orders are Not printed again.' + (ok.length ? ' Remove their old rows from the Pickup file before the next upload.' : '') + (skip.length ? '\nNot changed: ' + skip.length + '\n' + skip.join('\n') : ''), skip.length ? '#b45309' : '#15803d');
    }).catch(function (e) { lsRows = null; lsLock(false); lsDraw(); lsMsg('Stopped. ' + (e && e.message || e) + '\nSome orders may be changed. Read again.', '#b91c1c'); });
  }
  function lsOpen() {
    if (!lsBox) {
      lsBox = mpEl('div', 'position:fixed;left:50%;top:5vh;transform:translateX(-50%);z-index:2147483602;width:680px;max-width:94vw;max-height:88vh;overflow:auto;box-sizing:border-box;background:#fff;color:#111;border:4px solid #b91c1c;border-radius:10px;padding:14px 18px;font:14px/1.45 ' + FONT + ';box-shadow:0 8px 40px rgba(15,23,42,.35)');
      lsBox.setAttribute('data-bssg', 'ls-box');
      lsBox.innerHTML = '<div style="font-weight:800;font-size:22px">Late list <span style="float:right;cursor:pointer;font-size:24px" data-ls="close">&times;</span></div><div>Orders printed yesterday or earlier that are still in Shipping. Reading takes 2 to 5 minutes. It changes nothing.</div>' +
        '<label style="display:block;margin-top:8px;font-weight:700">Product codes still out of stock (one per line)<textarea data-ls="oos" style="width:100%;height:60px;box-sizing:border-box;font:13px monospace"></textarea></label><div data-ls="btns"></div>' +
        '<div data-ls="msg" style="margin:8px 0;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere"></div><div data-ls="out"></div><div style="color:#888;font-size:11px">v' + VERSION + ' · test</div>';
      var b = mpButton('Read orders', true); b.setAttribute('data-ls', 'read'); b.addEventListener('click', lsStart); lsQ('btns').appendChild(b);
      lsQ('oos').value = psGet(LS.OOS_KEY); lsQ('oos').addEventListener('input', function () { psPut(LS.OOS_KEY, this.value); if (!lsBusy) lsDraw(); });
      lsQ('close').addEventListener('click', function () { lsBox.style.display = 'none'; });
      window.addEventListener('beforeunload', function (ev) { if (lsBusy) { ev.preventDefault(); ev.returnValue = ''; } });
      document.body.appendChild(lsBox);
    }
    [mpBox, slBox, psBox, ltBox, pdBox, pkBox].forEach(function (x) { if (x) x.style.display = 'none'; }); lsBox.style.display = 'block';
  }

  // ===== 5.14: OUT OF STOCK: cột «OSS» ở tab Dispatch → ký hiệu «Hết hàng» + ngày hết hàng trong ghi chú đơn, 15 phút một lần (mặc định TẮT) =====
  //   Chủ dự án 02/01/2027. Bật trên từng máy bằng link riêng …/web/order/index.htm#phoos=<mã file Google Sheet>. Tắt: #phoos=off.
  //   KHÔNG ghi mã file vào đây: repo này công khai, mà file đó ai có link cũng sửa được.
  //   Đọc cả cột, bỏ qua ô trống và khoảng cách dòng; so với số đếm của chính sheet (ô ngay trên chữ OSS) để biết có sót không.
  //   Ngày (5.15) = ô AL3 của chính tab Dispatch lúc quét thấy mã lần đầu. Ngày đã ghi thì không đổi, mã còn nằm đó hay nhập lại hôm sau cũng giữ ngày đầu.
  //   Trước lấy ở tab Data: bỏ, vì chỗ đó chỉ chép từ dòng AL121 trở xuống và chép trễ vài ngày.
  //   AL3 là ô gõ tay (theo C2): khác hôm nay (hoặc hôm qua khi chưa tới trưa) thì dùng ngày Manila của máy và báo, không dừng việc đánh dấu.
  //   Cho nhẹ: lượt 15 phút chỉ tra mã chưa xong (mới nhập, chưa thấy trong BigSeller), không có mã mới thì không gọi BigSeller. 2 giờ quét lại cả cột một lần.
  //   Chỉ THÊM ký hiệu, không gỡ. Nhiều máy cùng bật không sao: đơn có ký hiệu rồi thì bỏ qua.
  var OS = {
    ID_KEY: 'bssg_oos_sheet', LAST_KEY: 'bssg_oos_last', TITLE: 'Hết hàng', GID: '1815286230', COL: 'AL', DATE_ROW: 3, HEAD_ROW: 7, HEAD_RE: /^(OSS|OOS)$/i,
    EVERY_MS: 900000, FULL_MS: 7200000, RETRY_MS: 300000, FIRST_MS: 20000, FIND: 500, BATCH: 50, PAUSE_MS: 1200, READ_MS: 2000, WAREHOUSE: 22168, OPEN: /^(new|processing|voided)$/,
    CODE_RE: /^(?=.*\d)[A-Z0-9-]{8,40}$/, NOTE_RE: /(?:^|\|)\s*Out of stock:\s*(\d{4}-\d\d-\d\d)\s*(?=\||$)/i, ONLY: null      // ONLY = mảng mã đơn: chỉ ghi đúng các đơn đó (lúc thử)
  };
  window.__bssgOS = OS;
  var osBox = null, osBtn = null, osBusy = false, osMark = null, osDone = {}, osFullAt = 0;      // osDone: mã đã xử lý xong, chỉ nhớ trong tab này
  function osId() { return psGet(OS.ID_KEY); }
  function osLast() { return ltJson(OS.LAST_KEY, {}); }
  function osQ(k) { return osBox.querySelector('[data-os="' + k + '"]'); }
  function osSay(t, c) { if (!osBox) return; osQ('msg').textContent = t; osQ('msg').style.color = c || '#111'; }
  // Cột mã đọc bằng bản xuất CSV: đủ mọi ô, kể cả ô dạng số (gviz bỏ trống ô khác kiểu). Không bỏ dòng trống ở đây để ô ngày, số đếm và chữ OSS luôn đúng chỗ.
  function osCsv(range) {
    return fetch('https://docs.google.com/spreadsheets/d/' + encodeURIComponent(osId()) + '/export?format=csv&gid=' + OS.GID + '&range=' + range, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('x'); return r.text(); }).then(function (t) {
      if (/^\s*</.test(t)) throw new Error('x');
      return t.split(/\r?\n/).map(function (x) { return x.replace(/"/g, '').trim(); });
    }).catch(function () { throw new Error('Cannot read the Google Sheet. Check that the link still opens.'); });
  }
  function osCode(v) { return String(v).replace(/[\s\u200b\ufeff]+/g, '').toUpperCase(); }
  function osDay(v) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim()); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
  }
  function osSheet() {      // → { codes: [mã], bad: [ô không phải mã], count: số sheet tự đếm, day: ngày ở ô AL3 }
    var c = OS.COL, out = { codes: [], bad: [], count: 0, day: '' }, seen = {}, top = OS.HEAD_ROW - OS.DATE_ROW;
    return osCsv(c + OS.DATE_ROW + ':' + c).then(function (cells) {
      if (!OS.HEAD_RE.test(cells[top] || '')) throw new Error('Column ' + c + ' of the Dispatch tab is not "OSS" any more. Tell the admin.');
      out.day = osDay(cells[0] || ''); out.count = Number(cells[top - 1]) || 0;
      // COUNTUNIQUE của sheet tính chữ hoa và chữ thường là hai mã (ph26… và PH26…) → so bằng đúng cách đếm đó, kẻo báo thiếu nhầm
      var raw = {}; cells.slice(top + 1).forEach(function (x) { if (x) raw[x] = 1; }); out.raw = Object.keys(raw).length;
      cells.slice(top + 1).join(' ').split(/[\s,;]+/).forEach(function (x) {
        var k = osCode(x); if (!k || seen[k]) return; seen[k] = 1;
        if (OS.CODE_RE.test(k)) out.codes.push(k); else out.bad.push(k.slice(0, 40));
      });
      return out;
    });
  }
  function osToday(day) {      // ngày của sheet nếu hợp lý, không thì ngày Manila
    var now = mnl(Date.now()), today = now.slice(0, 10);
    return day === today || (day === mnl(Date.now() - 864e5).slice(0, 10) && now.slice(11) < '12:00') ? day : today;
  }
  function osFindMark() {
    if (osMark) return Promise.resolve(osMark);
    return fetch(PK.LABELS_URL, { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = ((j && j.data) || []).filter(function (x) { return x.title === OS.TITLE && x.status; });
      if (m.length !== 1) throw new Error('The mark "' + OS.TITLE + '" is missing in BigSeller, or you are not signed in.');
      return (osMark = m[0].id);
    });
  }
  function osHas(r) { return (r.labelList || []).some(function (l) { return String(l.id) === String(osMark); }); }
  function osFind(codes, tell) {      // → các dòng đơn có mã vận đơn đúng bằng mã trong sheet
    var want = {}, by = {}, i = 0; codes.forEach(function (c) { want[c] = 1; });
    function page(part, no, got) {
      var b = mpListBody(part, no, 'all');
      return mpPostRetry(MP.LIST_URL, b).then(function (j) {
        var pg = j && j.data && j.data.page; if (!pg || !pg.rows) throw new Error('BigSeller did not send the order list.');
        pg.rows.forEach(function (r) { if (want[osCode(r.trackingNo || '')]) by[r.id] = r; });
        got += pg.rows.length;
        return mpSleep(OS.PAUSE_MS).then(function () { return pg.rows.length && got < Number(pg.totalSize || 0) ? page(part, no + 1, got) : null; });
      });
    }
    function next() {
      if (i >= codes.length) return Promise.resolve(Object.keys(by).map(function (k) { return by[k]; }));
      if (tell) tell(i, codes.length);
      var part = codes.slice(i, i + OS.FIND); i += OS.FIND; return page(part, 1, 0).then(next);
    }
    return next();
  }
  function osWhy(r) {      // '' = được đánh dấu
    var s = slState(r);
    if (Number(r.warehouseId) !== OS.WAREHOUSE) return 'other warehouse';
    if (/cancel/.test(s) || /^cancell?ed$/i.test(String(r.inCancel || ''))) return 'canceled';      // khách mới xin huỷ mà đơn còn mở thì vẫn đánh dấu
    return OS.OPEN.test(s) ? '' : 'already shipped';
  }
  function osText(r, day) { var n = ltNote(r); return OS.NOTE_RE.test(n) ? n : (n ? n + ' | ' : '') + 'Out of stock: ' + day; }
  function osEach(list, fn) {
    var i = 0;
    function next() { if (i >= list.length) return Promise.resolve(); var part = list.slice(i, i + OS.BATCH); i += OS.BATCH; return fn(part, i).then(function () { return mpSleep(OS.PAUSE_MS); }).then(next); }
    return next();
  }
  function osWork(write, full) {
    var sh, today, res = { skip: {}, mark: 0, note: 0, had: 0 }, todo = [], noted = [], want = {};
    osSay('Reading the Dispatch tab…');
    return osFindMark().then(osSheet).then(function (s) {
      sh = s; today = osToday(s.day); res.day = today; res.sheetDay = s.day; res.codes = s.codes.length; res.bad = s.bad; res.short = Math.max(0, s.count - s.raw);
      s.look = full ? s.codes : s.codes.filter(function (c) { return !osDone[c]; }); res.looked = s.look.length; res.full = full;
      if (!s.look.length) return [];
      return osFind(s.look, function (n, all) { osSay('Looking for orders… ' + n + ' of ' + all); });
    }).then(function (rows) {
      var got = {}; rows.forEach(function (r) { got[osCode(r.trackingNo)] = 1; });
      res.missing = sh.look.filter(function (c) { return !got[c]; });
      if (OS.ONLY) rows = rows.filter(function (r) { return OS.ONLY.indexOf(r.platformOrderId) >= 0; });
      rows.forEach(function (r) {
        var w = osWhy(r), t; if (w) { res.skip[w] = (res.skip[w] || 0) + 1; osDone[osCode(r.trackingNo)] = 1; return; }
        if (osHas(r)) res.had++; else todo.push(r);
        t = osText(r, today); want[r.id] = t; if (t !== ltNote(r)) noted.push(r); else if (osHas(r)) osDone[osCode(r.trackingNo)] = 1;
      });
      res.todo = todo.length;
      if (!write || (!todo.length && !noted.length)) return;
      return osEach(todo, function (part, n) {
        osSay('Adding the mark… ' + Math.min(n, todo.length) + ' of ' + todo.length);
        return mpPostRetry(PK.SET_URL, { orderIdsStr: part.map(function (r) { return r.id; }).join(','), lableIdStr: String(osMark), type: 'add' });
      }).then(function () {
        return osEach(noted, function (part, n) {
          osSay('Writing the date… ' + Math.min(n, noted.length) + ' of ' + noted.length);
          return mpPost(LT.NOTE_URL, part.map(function (r) { return { orderId: r.id, itemTotalNum: r.itemTotalNum, packageNo: r.packageNo, orderItemList: r.orderItemList, remarkType: 2, content: want[r.id], orderNotApproved: false }; })).catch(function () {});      // đọc lại mới biết
        });
      }).then(function () { osSay('Checking…'); return mpSleep(OS.READ_MS); }).then(function () {
        var ids = {}; todo.concat(noted).forEach(function (r) { ids[r.id] = osCode(r.trackingNo); });
        return osFind(Object.keys(ids).map(function (k) { return ids[k]; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
      }).then(function (now) {
        var by = {}; now.forEach(function (r) { by[r.id] = r; });
        res.mark = todo.filter(function (r) { return by[r.id] && osHas(by[r.id]); }).length;
        res.note = noted.filter(function (r) { return by[r.id] && ltNote(by[r.id]) === want[r.id]; }).length;
        todo.concat(noted).forEach(function (r) { var x = by[r.id]; if (x && osHas(x) && ltNote(x) === want[r.id]) osDone[osCode(r.trackingNo)] = 1; });
        res.markFail = todo.length - res.mark; res.noteFail = noted.length - res.note;
      });
    }).then(function () { return res; });
  }
  function osReport(r, write) {
    var s = Object.keys(r.skip).map(function (k) { return r.skip[k] + ' ' + k; });
    return [r.codes + ' tracking numbers in the OSS column' + (r.full ? '.' : ', ' + r.looked + ' of them new since the last check.'),
      write ? r.mark + ' orders marked now, ' + r.had + ' had the mark before.' : r.todo + ' orders will get the mark, ' + r.had + ' have it already.',
      write && r.note ? r.note + ' orders got the date ' + r.day + '.' : '', s.length ? 'Not marked: ' + s.join(', ') + '.' : '',
      r.missing.length ? 'Not found in BigSeller (' + r.missing.length + '): ' + r.missing.slice(0, 20).join(' ') : '', r.bad.length ? 'Not a tracking number (' + r.bad.length + '): ' + r.bad.slice(0, 20).join(' ') : '',
      r.sheetDay !== r.day ? 'WARNING: the date in cell C2 of the Dispatch tab is ' + (r.sheetDay || 'empty') + '. The script used ' + r.day + '.' : '',
      r.short ? 'WARNING: the sheet counts ' + r.short + ' more than the script could read.' : '',
      r.markFail ? 'WARNING: ' + r.markFail + ' orders did not keep the mark. The next round tries again.' : '', r.noteFail ? 'WARNING: ' + r.noteFail + ' orders did not keep the date.' : ''].filter(Boolean).join('\n');
  }
  function osOther() { return mpBusy || slBusy || ltBusy || pdBusy || pkBusy || lsBusy || psJobs.some(function (j) { return j.state === 'run' || j.state === 'look'; }); }
  function osRun(write, auto) {
    if (osBusy || !osId()) return Promise.resolve();
    if (osOther()) { if (!auto) osSay('Another job is still running. Please wait.', '#b45309'); return Promise.resolve(); }
    function go(lock) {
      if (!lock) { if (!auto) osSay('Another BigSeller tab is doing this now.', '#b45309'); return; }
      if (auto && !osDue()) return;      // tab khác vừa chạy xong
      osBusy = true; osLook();
      var rec = osLast(); if (write) { rec.tried = Date.now(); ltKeep(OS.LAST_KEY, rec); }
      var full = !auto || Date.now() - osFullAt >= OS.FULL_MS;
      return osWork(write, full).then(function (r) {
        if (write && full) osFullAt = Date.now();
        var t = osReport(r, write); if (write) ltKeep(OS.LAST_KEY, { at: Date.now(), tried: Date.now(), text: t, warn: /WARNING/.test(t) });
        osSay((write ? 'Done at ' : 'Check only, nothing was changed. ') + (write ? mnl(Date.now()) + ' (Manila).' : '') + '\n' + t, /WARNING/.test(t) ? '#b45309' : '#15803d');
      }).catch(function (e) {
        var m = 'Stopped. ' + (e && e.message || e); if (write) { rec.err = m; ltKeep(OS.LAST_KEY, rec); } osSay(m, '#b91c1c');
      }).then(function () { osBusy = false; osLook(); });
    }
    if (!auto) osSay('Starting…');
    return navigator.locks ? navigator.locks.request('bssg_oos', { ifAvailable: true }, go) : Promise.resolve(go(true));
  }
  function osDue() { var l = osLast(), now = Date.now(); return now - (l.at || 0) >= OS.EVERY_MS && now - (l.tried || 0) >= OS.RETRY_MS; }
  function osLook() {
    if (!osBtn) return; var l = osLast(), bad = l.err || l.warn;
    osBtn.textContent = osBusy ? 'Out of stock: working…' : 'Out of stock' + (l.at ? ' ' + mnl(l.at).slice(11) : '') + (bad ? ' !' : ''); osBtn.style.background = bad ? '#b45309' : '#be123c';
    ['run', 'look'].forEach(function (k) { osQ(k).disabled = osBusy; osQ(k).style.opacity = osBusy ? .5 : 1; });
    osQ('next').textContent = 'Runs by itself every 15 minutes while a BigSeller Orders tab is open on this computer.' + (l.at ? ' Last: ' + mnl(l.at) + ' (Manila).' : '');
  }
  function osFlag() {
    var m = /#phoos=(off|[\w-]{20,})$/.exec(location.hash); if (!m) return;
    if (m[1] === 'off') try { localStorage.removeItem(OS.ID_KEY); localStorage.removeItem(OS.LAST_KEY); } catch (e) {} else psPut(OS.ID_KEY, m[1]);
    history.replaceState(null, '', location.pathname + location.search);
  }
  function osBuild() {
    osFlag();
    if (!osId()) { if (osBox) { osBox.remove(); osBtn.remove(); osBox = osBtn = null; } return; }
    if (osBox) return;
    osBtn = mpEl('div', 'position:fixed;left:' + (pdBtn ? pdBtn.offsetLeft + pdBtn.offsetWidth + 12 : 548) + 'px;bottom:14px;z-index:2147483600;color:#fff;white-space:nowrap;font:700 13px ' + FONT + ';padding:8px 12px;border-radius:8px;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);');
    osBtn.setAttribute('data-bssg', 'os-btn');
    osBox = mpEl('div', 'position:fixed;left:14px;bottom:56px;z-index:2147483602;width:440px;max-width:92vw;max-height:80vh;overflow:auto;box-sizing:border-box;background:#fff;color:#111;border:2px solid #be123c;border-radius:10px;padding:12px 14px;font:13px/1.5 ' + FONT + ';box-shadow:0 8px 40px rgba(15,23,42,.35);display:none');
    osBox.setAttribute('data-bssg', 'os-box');
    osBox.innerHTML = '<div style="font-weight:700;font-size:16px">Out of stock <span style="float:right;cursor:pointer;font-size:20px" data-os="close">&times;</span></div>' +
      '<div>Orders in the OSS column of the Dispatch tab get the mark "' + OS.TITLE + '" and the date.</div><div data-os="next" style="color:#555"></div><div data-os="btns" style="margin-top:6px"></div>' +
      '<div data-os="msg" style="margin-top:8px;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere"></div><div style="color:#888;font-size:11px">v' + VERSION + '</div>';
    var a = mpButton('Run now', true), b = mpButton('Check only', false); a.setAttribute('data-os', 'run'); b.setAttribute('data-os', 'look'); osQ('btns').appendChild(a); osQ('btns').appendChild(b);
    document.body.appendChild(osBtn); document.body.appendChild(osBox);
    a.addEventListener('click', function () { osRun(true); }); b.addEventListener('click', function () { osRun(false); });
    var shut = function () { if (osBox) osBox.style.display = 'none'; };
    [mpBtn, slBtn, psBtn, ltBtn, pdBtn].forEach(function (x) { if (x) x.addEventListener('click', shut); });
    osBtn.addEventListener('click', function () {
      var o = osBox.style.display === 'none'; osBox.style.display = o ? 'block' : 'none';
      if (o) [mpBox, slBox, psBox, ltBox, pdBox].forEach(function (x) { if (x) x.style.display = 'none'; });
    });
    osQ('close').addEventListener('click', shut); upLink(osBox);
    var l = osLast(); if (l.err || l.text) osSay(l.err || l.text, l.err ? '#b91c1c' : '#111');
    osLook();
  }
  OS.tick = osTick;
  function osTick() { if (osId() && !osBusy && osDue()) osRun(true, true); }

  function mpInit() {
    if (!/\/web\/order\//.test(location.pathname)) return;
    if (!document.body) { setTimeout(mpInit, 300); return; }
    mpBuild();
    mpRefresh();
    upLink(mpBox);
    try { slBuild(); upLink(slBox); slFromLink(); window.addEventListener('hashchange', slFromLink); } catch (e) { console.error('[Sort Guard] Summary list', e); }
    try { stFlag(); slStickBtn(); window.addEventListener('hashchange', function () { stFlag(); slStickBtn(); }); } catch (e) { console.error('[Sort Guard] Stickers', e); }
    try { psBuild(); upLink(psBox); } catch (e) { console.error('[Sort Guard] Print sticker', e); }
    try { ltBuild(); window.addEventListener('hashchange', function () { if (/#phlists=/.test(location.hash)) ltBuild(); }); } catch (e) { console.error('[Sort Guard] Lists', e); }
    try { pdBuild(); upLink(pdBox); } catch (e) { console.error('[Sort Guard] Pickup download', e); }
    try {
      ttAdd('Packed scan', function () { pkOpen(true); }); ttAdd('Late list', lsOpen);
      var hidden = function () { pkFlag(); ttBuild(); pkBuild(); }; hidden(); window.addEventListener('hashchange', hidden);
    } catch (e) { console.error('[Sort Guard] Test tools', e); }
    try { osBuild(); window.addEventListener('hashchange', osBuild); setTimeout(osTick, OS.FIRST_MS); setInterval(osTick, 60000); } catch (e) { console.error('[Sort Guard] Out of stock', e); }
  }

  setInterval(tick, 400);
  tick();
  mpInit();
})();

  }

  start();
  setTimeout(function () { check(false).catch(function () {}); }, 3000);
  setInterval(function () { check(false).catch(function () {}); }, B.EVERY_MS);
  setInterval(function () { if (pending && idle()) location.reload(); }, 15000);
})();

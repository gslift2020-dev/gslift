/* 거산리프트 관리자 화면 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var CASE_W = 1200, CASE_H = 1600;   // 설치사례 사진 (세로 3:4)
  var HERO_W = 1200, HERO_H = 1500;   // 메인 슬라이드 (세로 4:5)
  var WM_RATIO = 0.30, WM_ALPHA = 0.38;
  // 문의 상태 4가지 (2026-11-13 — 업무앱 상태와 같은 뜻, 옛 처리중은 처리완료로 옮김)
  var STATUS = { 'new': '신규', done: '처리완료', hold: '보류', trash: '휴지통' };
  var CATS = { fl: '화물용 리프트(F/L)', tl: '테이블 리프트(T/L)', st: '수동·자동 스태커' };
  function inferCat(t) { t = String(t || ''); if (/테이블|T\/L/i.test(t)) return 'tl'; if (/스태커/.test(t)) return 'st'; return 'fl'; }

  /* ================= 업무앱 안에 끼워 보일 때 (?embed=erp, 2026-12-11 과장 「옛 관리자 그대로」) =================
     업무앱(부모 화면) 「홈페이지」 메뉴가 이 화면을 그대로 품는다. 달라지는 것 = ① 왼쪽 메뉴를 숨김(업무앱 메뉴가 대신) ② 로그인 = 업무앱 로그인 표
     (부모에게 postMessage 로 그때그때 받아 Authorization: Bearer 로 보냄 — 비밀번호 입력 없음, 서버가 사장·과장·이사만 통과시킴)
     ③ 문의 카드에 「견적으로 옮기기」. 품을 수 있는 곳은 서버가 정함(frame-ancestors = 업무앱 주소뿐), 받는 쪽도 부모가 맞는지 확인. */
  var EMBED = false;
  try { EMBED = window.parent !== window && /(^|[?&])embed=erp(&|$)/.test(location.search); } catch (e) { EMBED = false; }
  if (EMBED) document.body.classList.add('embed');
  var tokCache = { v: '', at: 0 }, tokWait = [], tokTimer = 0, links = {};
  function tokFlush(v) {
    clearTimeout(tokTimer); var w = tokWait; tokWait = [];
    if (v) tokCache = { v: v, at: Date.now() };
    w.forEach(function (f) { f(v); });
  }
  function embedToken() {
    if (tokCache.v && Date.now() - tokCache.at < 15000) return Promise.resolve(tokCache.v);
    return new Promise(function (ok) {
      tokWait.push(ok);
      if (tokWait.length > 1) return;
      tokTimer = setTimeout(function () { tokFlush(''); }, 6000);
      window.parent.postMessage({ type: 'gs-need-token' }, '*');
    });
  }
  function embedBlock(text) {
    $('#appView').hidden = true; $('#loginView').hidden = true; $('#embedMsg').hidden = false;
    $('#embedMsgText').textContent = text || '로그인을 확인하지 못했습니다. 업무앱을 새로 고쳐 주세요.';
  }

  /* ================= 공통 ================= */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'x-gs-admin': '1' };
    if (opts.json) { headers['content-type'] = 'application/json'; opts.body = JSON.stringify(opts.json); }
    var pre = EMBED ? embedToken() : Promise.resolve('');
    return pre.then(function (tok) {
      if (EMBED) {
        if (!tok) return { ok: false, error: '업무앱 로그인 표를 받지 못했습니다. 업무앱을 새로 고쳐 다시 열어 주세요.', login: true };
        headers.Authorization = 'Bearer ' + tok;
      }
      return fetch(path, { method: opts.method || 'GET', headers: headers, body: opts.body, credentials: EMBED ? 'omit' : 'same-origin' })
        .then(function (r) { return r.json().then(function (d) { if (d && typeof d === 'object') d.__status = r.status; return d; }, function () { return { ok: false, error: '서버 응답 오류 (' + r.status + ')', __status: r.status }; }); });
    }).then(function (d) {
      if (d && d.login) { if (EMBED) embedBlock(d.error); else showLogin(); }
      else if (EMBED && d && d.__status === 403) embedBlock(d.error);   // 사장·과장·이사가 아님
      return d;
    });
  }
  function say(el, text, kind) { el.textContent = text || ''; el.className = 'msg ' + (kind || ''); }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // ⋯ 메뉴 (되돌릴 수 없는 일·가끔 쓰는 일은 여기 안에)
  var MORE_IC = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>';
  var PHONE_IC = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  function moreMenu(items) { return '<details class="more"><summary class="btn ghost icon" aria-label="더 보기" title="더 보기">' + MORE_IC + '</summary><div class="pop">' + items + '</div></details>'; }
  function move(arr, from, to) { var x = arr.splice(from, 1)[0]; arr.splice(to, 0, x); }

  /* ================= 로그인·탭 ================= */
  var loaded = {};
  function showLogin() {
    if (EMBED) { embedBlock(); return; }
    $('#appView').hidden = true; $('#logoutBtn').hidden = true; $('#loginView').hidden = false;
    $('#loginForm').password.focus();
  }
  function showApp() {
    // 관리자에 로그인한 기기는 홈페이지 방문 통계에서 '직원'으로 표시 (이 브라우저에 표시값만 남김, 개인정보 없음)
    try { if (localStorage.getItem('gs_staff') == null) localStorage.setItem('gs_staff', '1'); } catch (e) {}
    $('#loginView').hidden = true; $('#appView').hidden = false; $('#logoutBtn').hidden = false;
    loadInquiries(); loadSettings(); loadDash();
    keepAlive();
  }
  // 창을 열어 두는 동안 로그인 유지: 20분마다 확인(서버가 기한을 늘려 줌, DB 안 읽음). 창을 닫으면 쿠키가 지워져 로그아웃
  var aliveT = 0;
  function keepAlive() {
    if (aliveT) return;
    aliveT = setInterval(function () { if (!$('#appView').hidden) api('/api/admin/me'); }, 20 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && !$('#appView').hidden) api('/api/admin/me'); });
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = $('button', f), msg = $('#loginMsg');
    btn.disabled = true; say(msg, '');
    api('/api/admin/login', { method: 'POST', json: { password: f.password.value } }).then(function (d) {
      btn.disabled = false;
      if (d.ok) { f.reset(); showApp(); } else say(msg, d.error || '로그인 실패', 'err');
    }).catch(function () { btn.disabled = false; say(msg, '연결 오류', 'err'); });
  });
  $('#logoutBtn').addEventListener('click', function () { api('/api/admin/logout', { method: 'POST' }).then(showLogin); });
  // 메뉴 5개 (2026-11-23 안 B): 한눈에 · 문의 · 설치사례(+여러 현장 올리기) · 방문 기록 · 홈페이지 내용(공지·첫 화면 사진·유튜브·자주 묻는 질문·회사 정보)
  $$('.menu button').forEach(function (b) {
    b.addEventListener('click', function () { openTab(b.dataset.tab); });
  });
  var SITE_SUBS = ['notice', 'hero', 'yt', 'faq', 'co'];
  function openTab(tab) {
    if (SITE_SUBS.indexOf(tab) >= 0) { openSite(tab); tab = 'site'; }
    var menu = tab === 'bulk' ? 'cases' : tab;   // 여러 현장 올리기는 설치사례 안의 화면
    $$('.menu button').forEach(function (x) { var on = x.dataset.tab === menu; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    ['dash', 'inq', 'cases', 'bulk', 'visits', 'site'].forEach(function (t) { $('#tab-' + t).hidden = tab !== t; });
    if (tab === 'cases' && !loaded.cases) { loaded.cases = 1; loadCases(true); impCheck(); }
    if (tab === 'site' && !loaded.site) { loaded.site = 1; openSite(siteSub); }
    if (tab === 'dash') loadDash();
    if (tab === 'visits') loadVisitTab();
    window.scrollTo(0, 0);
  }
  // 홈페이지 내용 안의 칸 고르기
  var siteSub = 'notice';
  function openSite(sub) {
    siteSub = sub;
    $$('#siteSeg button').forEach(function (x) { x.classList.toggle('on', x.dataset.sub === sub); });
    SITE_SUBS.forEach(function (t) { $('#tab-' + t).hidden = t !== sub; });
    if (sub === 'notice' && !loaded.notice) { loaded.notice = 1; loadNotices(); }
  }
  $$('#siteSeg button').forEach(function (b) { b.addEventListener('click', function () { openSite(b.dataset.sub); }); });
  // 다른 화면으로 가는 단추 (data-go="visits" 등)
  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-go]'); if (g) openTab(g.dataset.go);
    // ⋯ 메뉴: 바깥을 누르면 닫기
    $$('details.more[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  // 단추 모양이 아닌 칸(role=button, 예: 맨 위 「오늘 방문자」)도 키보드 Enter·Space로 (2026-11-25)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var g = e.target.closest && e.target.closest('[data-go][role=button]'); if (g && g.tagName !== 'BUTTON') { e.preventDefault(); openTab(g.dataset.go); }
  });

  /* ================= 문의 ================= */
  var inquiries = [], filter = 'all', erpOn = false, inqAt = 0;
  // 끼움 모드: 처리 안 한 신규 문의 수를 업무앱(부모)에 알림 → 옆 메뉴 숫자가 새로 고침 없이 맞음 (2026-12-11)
  function reportNew() {
    if (!EMBED) return;
    try { window.parent.postMessage({ type: 'gs-new-count', n: inquiries.filter(function (x) { return x.status === 'new'; }).length }, '*'); } catch (e) { /* 부모 없음 */ }
  }
  function loadInquiries() {
    $('#inqList').innerHTML = '<p class="empty">불러오는 중…</p>';
    api('/api/admin/inquiries').then(function (d) {
      if (!d.ok) { $('#inqList').innerHTML = '<p class="empty">' + esc(d.error) + '</p>'; return; }
      inquiries = d.items; erpOn = !!d.erp; inqAt = Date.now(); renderInquiries();
      $('#dNew').textContent = inquiries.filter(function (x) { return x.status === 'new'; }).length;
      reportNew();
      goHashInquiry();
      if (pendingNo) { var n = pendingNo; pendingNo = ''; focusInquiry(n, true); }
    });
  }
  // 알림 메일의 '관리자 화면에서 이 문의 보기' 링크(/admin/#inq-12) → 문의 탭에서 그 문의로 이동
  function goHashInquiry() {
    var m = /^#inq-(\d+)$/.exec(location.hash || ''); if (!m) return;
    focusInquiry(m[1], true); history.replaceState(null, '', location.pathname + location.search);
  }
  // 그 번호의 문의로 이동 (loaded=false 면 목록을 새로 받은 뒤 — 알림센터에서 「열기」를 누를 때 방금 온 문의도 보이게)
  var pendingNo = '';
  function focusInquiry(no, loaded) {
    var m = [0, String(no)];
    if (!loaded) { pendingNo = m[1]; openTab('inq'); loadInquiries(); return; }
    openTab('inq'); filter = 'all'; inqQuery = ''; $('#inqSearch').value = '';
    $$('#filters button').forEach(function (x) { x.classList.toggle('on', x.dataset.f === 'all'); });
    renderInquiries();
    var el = document.getElementById('inq-' + m[1]);
    if (!el) { alert('문의 #' + m[1] + '을(를) 찾지 못했습니다. 삭제되었거나 오래된 문의일 수 있습니다.'); }
    else { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 3000); }
  }
  window.addEventListener('hashchange', function () { if (inquiries.length) goHashInquiry(); else loadInquiries(); });
  var inqQuery = '';
  function renderInquiries() {
    var now = new Date(Date.now() + 9 * 3600 * 1000), month = now.toISOString().slice(0, 7);
    var d30 = new Date(Date.now() + 9 * 3600 * 1000 - 30 * 864e5).toISOString().replace('T', ' ').slice(0, 19);
    var n = inquiries.filter(function (x) { return x.status === 'new'; }).length;
    $('#newCount').hidden = !n; $('#newCount').textContent = n;
    $$('#filters button').forEach(function (b) {   // 칩 옆 개수 ('전체'는 휴지통 뺌)
      var f = b.dataset.f, c = inquiries.filter(function (x) { return f === 'all' ? x.status !== 'trash' : x.status === f; }).length;
      $('i', b).textContent = c;
    });
    var live = inquiries.filter(function (x) { return x.status !== 'trash'; }); // 숫자에서 휴지통(스팸·영업 전화 등) 뺌
    $('#kMonth').textContent = live.filter(function (x) { return (x.created_at || '').slice(0, 7) === month; }).length;
    $('#k30').textContent = live.filter(function (x) { return (x.created_at || '') > d30; }).length;
    $('#kAll').textContent = live.length;
    var q = inqQuery.trim().toLowerCase();
    var rows = inquiries.filter(function (x) {
      if (filter === 'all' ? x.status === 'trash' : x.status !== filter) return false; // '전체'에는 휴지통 빼고
      if (!q) return true;
      return [x.company, x.name, x.phone, x.message, x.memo, x.product, (x.spec || []).map(function (r) { return r[1]; }).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!rows.length) { $('#inqList').innerHTML = '<p class="empty">해당하는 문의가 없습니다.</p>'; return; }
    $('#inqList').innerHTML = rows.map(function (x) {
      var opts = Object.keys(STATUS).map(function (k) { return '<button type="button" data-st="' + k + '"' + (k === x.status ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + STATUS[k] + '</button>'; }).join('');
      var spec = (x.spec || []).map(function (r) { return '<div' + (r[0] === '방문 이력' ? ' class="wide"' : '') + '><small>' + esc(r[0]) + '</small><b>' + esc(r[1]) + '</b></div>'; }).join('');
      var photos = (x.photos || []).map(function (u, i) {
        if (EMBED) return '<a data-ph="' + esc(u) + '" href="#" target="_blank" rel="noopener" aria-label="현장 사진 ' + (i + 1) + ' 크게 보기"><img alt="" loading="lazy"></a>';   // 로그인 표로 받아 채움(hydratePhotos)
        return '<a href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="현장 사진 ' + (i + 1) + ' 크게 보기"><img src="' + esc(u) + '" alt="" loading="lazy"></a>';
      }).join('');
      return '<article class="inq ' + esc(x.status) + '" id="inq-' + x.id + '">' +
        '<div><div class="who">#' + x.id + ' ' + esc(x.company || '(회사명 없음)') + ' · ' + esc(x.name) + '</div>' +
        '<div class="meta">' + esc(x.created_at) + ' · ' + esc(x.product || '-') + (x.photos && x.photos.length ? ' · 사진 ' + x.photos.length + '장' : '') + '</div></div>' +
        '<span class="st st-' + esc(x.status) + '">' + (STATUS[x.status] || esc(x.status)) + (x.status_by === 'erp' ? '<small class="st-by">업무앱에서' + (x.erp_status_at ? ' · ' + erpWhen(x.erp_status_at) : '') + '</small>' : '') + '</span>' +
        '<div class="inq-main">' + (spec ? '<div class="ispec">' + spec + '</div>' : '') +
        (x.visitor ? '<div class="ivisit"><button type="button" class="link vwho" data-uid="' + esc(x.visitor.uid) + '" data-from="' + esc(x.visitor.from) + '" data-inqid="' + x.id + '">이 손님 방문 모두 보기</button></div>' : '') +
        '<div class="body">' + esc(x.message) + '</div>' +
        (photos ? '<div class="iphotos">' + photos + '</div>' : '') + '</div>' +
        '<div class="inq-side"><label class="memo">내부 메모 <small>(고객에게 보이지 않음 · 입력 후 다른 곳을 누르면 저장)</small><textarea rows="2" data-memo="' + x.id + '" placeholder="예) 10/15 현장 방문 예정, 견적 1,800만원 제출">' + esc(x.memo || '') + '</textarea></label>' +
        '<div class="acts">' + quoteBtn(x) + '<a class="tel btn' + (EMBED ? ' ghost' : '') + '" href="tel:' + esc(x.phone) + '">' + PHONE_IC + esc(x.phone) + ' 전화</a>' +
        '<div class="seg" data-id="' + x.id + '" role="group" aria-label="처리 상태">' + opts + '</div>' +
        (x.email_sent ? '' : '<span class="warn">알림 메일 미발송' + (x.email_error ? ': ' + esc(x.email_error) : '') + '</span>') +
        erpTag(x) +
        moreMenu('<button type="button" class="del" data-del="' + x.id + '">완전히 지우기…</button>') +
        '</div></div></article>';
    }).join('');
    if (EMBED) hydratePhotos();
  }
  // 끼움 모드의 사진: 사진 주소는 로그인이 있어야 열려서, 로그인 표를 붙여 받은 뒤 화면에 걸어 줌 (같은 사진은 한 번만 받음)
  var photoUrls = {};
  function photoUrl(u) {
    if (!photoUrls[u]) photoUrls[u] = embedToken().then(function (tok) {
      if (!tok) throw new Error('no token');
      return fetch(u, { headers: { Authorization: 'Bearer ' + tok }, credentials: 'omit' });
    }).then(function (r) { if (!r.ok) throw new Error('photo ' + r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); });
    return photoUrls[u];
  }
  function hydratePhotos() {
    $$('#inqList a[data-ph]').forEach(function (a) {
      var u = a.dataset.ph; a.removeAttribute('data-ph');
      photoUrl(u).then(function (o) { a.href = o; var im = $('img', a); if (im) im.src = o; }, function () { delete photoUrls[u]; a.classList.add('bad'); a.title = '사진을 불러오지 못했습니다'; });
    });
  }
  // 「견적으로 옮기기」 (끼움 모드만): 눌렀을 때 업무앱이 이 문의 1건을 가져가 견적 화면을 채움. 이미 견적이 된 문의는 「견적 열기」
  function quoteBtn(x) {
    if (!EMBED) return '';
    var l = links[x.id];
    if (l && l.quote_no) return '<span class="erp ok">견적 작성됨 · ' + esc(l.quote_no) + '</span><button type="button" class="btn ghost" data-quote="' + x.id + '" data-open="1">견적 열기</button>';
    return '<button type="button" class="btn" data-quote="' + x.id + '">견적으로 옮기기</button>';
  }
  $('#inqList').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-quote]'); if (!b || !EMBED) return;
    b.disabled = true; b.dataset.was = b.textContent; b.textContent = '옮기는 중…';
    window.parent.postMessage({ type: 'gs-to-quote', id: +b.dataset.quote, open: b.dataset.open ? 1 : 0 }, '*');
    setTimeout(function () { if (b.isConnected && b.disabled) { b.disabled = false; b.textContent = b.dataset.was; } }, 20000);
  });
  // 업무앱이 바꾼 시각 (UTC ISO → 한국 M/D HH:MM)
  function erpWhen(iso) { var d = new Date(Date.parse(iso) + 9 * 3600e3); if (isNaN(d)) return ''; var t = d.toISOString(); return (+t.slice(5, 7)) + '/' + (+t.slice(8, 10)) + ' ' + t.slice(11, 16); }
  // 업무앱(견적 대기) 보내기 상태 — 연결 비밀값이 없으면 표시하지 않음
  function erpTag(x) {
    if (!erpOn || EMBED) return '';   // 끼움 모드: 업무앱 안이라 알림 표시는 필요 없음(알림센터 줄은 업무앱 쪽에서 봄)
    if (x.erp_sent === 1) return '<span class="erp ok" title="' + esc(x.erp_at || '') + '">업무앱 알림 보냄</span>';
    var why = x.erp_sent === 0 ? '업무앱 알림 실패' + (x.erp_error ? ': ' + esc(x.erp_error) : '') : '업무앱에 알림 아직 안 보냄';
    return '<span class="warn">' + why + '</span><button type="button" class="link" data-erp="' + x.id + '">알림 다시 보내기</button>';
  }
  $('#inqList').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-erp]'); if (!b) return;
    var id = +b.dataset.erp; b.disabled = true; b.textContent = '보내는 중…';
    api('/api/admin/inquiries/' + id + '/erp', { method: 'POST' }).then(function (d) {
      var it = inquiries.filter(function (x) { return x.id === id; })[0];
      if (it && 'erp_sent' in d) { it.erp_sent = d.erp_sent; it.erp_error = d.erp_error; it.erp_id = d.erp_id; it.erp_at = d.erp_at; }
      renderInquiries();
    }, function () { b.disabled = false; b.textContent = '알림 다시 보내기'; });
  });
  $('#inqSearch').addEventListener('input', function () { inqQuery = this.value; renderInquiries(); });
  $('#inqList').addEventListener('focusout', function (e) {
    var t = e.target; if (!t.dataset || !t.dataset.memo) return;
    var id = +t.dataset.memo, it = inquiries.filter(function (x) { return x.id === id; })[0];
    if (!it || (it.memo || '') === t.value) return;
    api('/api/admin/inquiries/' + id, { method: 'POST', json: { memo: t.value } }).then(function (d) {
      if (!d.ok) return alert(d.error || '메모 저장 실패');
      it.memo = t.value; t.classList.add('saved'); setTimeout(function () { t.classList.remove('saved'); }, 1200);
    });
  });
  // 처리 상태 바꾸기 (신규 → 처리중 → 완료)
  $('#inqList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-st]'); if (!b || b.classList.contains('on')) return;
    var seg = b.parentNode, id = +seg.dataset.id, it = inquiries.filter(function (x) { return x.id === id; })[0], st = b.dataset.st;
    $$('button', seg).forEach(function (x) { x.disabled = true; });
    api('/api/admin/inquiries/' + id, { method: 'POST', json: { status: st } }).then(function (d) {
      if (!d.ok) { $$('button', seg).forEach(function (x) { x.disabled = false; }); return alert(d.error || '상태를 바꾸지 못했습니다.'); }
      if (it) it.status = st;
      renderInquiries();
      $('#dNew').textContent = inquiries.filter(function (x) { return x.status === 'new'; }).length;
      reportNew();
    }, function () { $$('button', seg).forEach(function (x) { x.disabled = false; }); alert('연결 오류로 상태를 바꾸지 못했습니다.'); });
  });
  $('#inqList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    if (!confirm('#' + b.dataset.del + ' 문의를 삭제할까요? 첨부 사진도 함께 지워지며 되돌릴 수 없습니다.')) return;
    api('/api/admin/inquiries/' + b.dataset.del, { method: 'DELETE' }).then(function (d) {
      if (!d.ok) return alert(d.error || '삭제 실패');
      inquiries = inquiries.filter(function (x) { return x.id !== +b.dataset.del; }); renderInquiries(); reportNew();
    });
  });
  // 엑셀에서 한글이 깨지지 않도록 BOM 붙인 CSV
  $('#csvBtn').addEventListener('click', function () {
    var cols = ['번호', '접수시각', '상태', '회사명', '담당자', '연락처', '관심제품', '사양', '문의내용', '사진수', '내부메모'];
    var cell = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [cols.join(',')].concat(inquiries.map(function (x) {
      return [x.id, x.created_at, STATUS[x.status], x.company, x.name, x.phone, x.product,
        (x.spec || []).map(function (r) { return r[0] + ': ' + r[1]; }).join(' / '), x.message, (x.photos || []).length, x.memo].map(cell).join(',');
    }));
    var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = '거산리프트_문의목록_' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  });
  $$('#filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.dataset.f;
      $$('#filters button').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderInquiries();
    });
  });
  $('#reloadInq').addEventListener('click', loadInquiries);

  /* ================= 사진 처리 (브라우저 안에서) ================= */
  var watermark = null;
  var wmReady = new Promise(function (ok) {
    var im = new Image(); im.onload = function () { watermark = im; ok(); }; im.onerror = function () { ok(); };
    im.src = '/assets/img/emblem-white.webp';
  });
  function decode(file) {
    var viaImg = function () {
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { ok(im); }; im.onerror = function () { URL.revokeObjectURL(url); no(new Error('decode')); };
        im.src = url;
      });
    };
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(viaImg);
    return viaImg();
  }
  // 새 사진 하나: 원본 + 자르기 위치 + 워터마크 위치
  function newItem(bitmap, wmOn) { return { kind: 'new', bitmap: bitmap, fx: 0.5, fy: 0.5, wm: { on: wmOn, x: 0.5, y: 0.5 } }; }

  function cropBox(item, W, H) {
    var sw = item.bitmap.width, sh = item.bitmap.height, t = W / H, cw, ch;
    if (sw / sh > t) { ch = sh; cw = sh * t; } else { cw = sw; ch = sw / t; }
    return { cw: cw, ch: ch, cx: (sw - cw) * item.fx, cy: (sh - ch) * item.fy, sw: sw, sh: sh };
  }
  function wmBox(item, W, H) {
    if (!watermark) return null;
    var ww = W * WM_RATIO, wh = ww * watermark.naturalHeight / watermark.naturalWidth;
    var x = Math.min(Math.max(item.wm.x * W - ww / 2, 0), W - ww), y = Math.min(Math.max(item.wm.y * H - wh / 2, 0), H - wh);
    return { x: x, y: y, w: ww, h: wh };
  }
  function render(canvas, item, W, H, guide) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d'), c = cropBox(item, W, H);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(item.bitmap, c.cx, c.cy, c.cw, c.ch, 0, 0, W, H);
    var b = item.wm.on && wmBox(item, W, H);
    if (b) {
      ctx.globalAlpha = WM_ALPHA; ctx.drawImage(watermark, b.x, b.y, b.w, b.h); ctx.globalAlpha = 1;
      if (guide) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8); ctx.setLineDash([]); }
    }
  }
  function toBlob(item, W, H) {
    var c = document.createElement('canvas');
    render(c, item, W, H, false);
    return new Promise(function (ok) {
      c.toBlob(function (b) {
        if (b && b.type === 'image/webp') return ok(b);
        c.toBlob(ok, 'image/jpeg', 0.85); // WebP를 못 만드는 브라우저(일부 아이폰)는 JPG로
      }, 'image/webp', 0.82);
    });
  }

  // 끌어다 놓기 칸
  function dropzone(zone, onFiles) {
    var input = $('input', zone);
    zone.addEventListener('click', function () { input.click(); });
    zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { if (input.files.length) onFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove('over'); }); });
    zone.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files); });
  }
  function loadFiles(files, wmOn, msg) {
    var list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name); });
    say(msg, list.length + '장 읽는 중…');
    return wmReady.then(function () {
      return Promise.all(list.map(function (f) { return decode(f).then(function (b) { return newItem(b, wmOn); }, function () { return null; }); }));
    }).then(function (items) {
      var bad = items.filter(function (x) { return !x; }).length;
      say(msg, bad ? bad + '장은 읽을 수 없는 형식이라 뺐습니다. (아이폰 사진은 JPG로 저장 후 다시 시도)' : '', bad ? 'err' : '');
      return items.filter(Boolean);
    });
  }

  // 미리보기 편집기: 사진 끌기 = 자르기 위치, 로고 끌기 = 워터마크 위치
  function adjuster(box, W, H, onChange) {
    var canvas = $('canvas', box), PW = canvas.width, PH = canvas.height, item = null, drag = null;
    function draw() { if (item) render(canvas, item, PW, PH, true); syncButtons(); }
    function syncButtons() {
      if (!item) return;
      $$('.seg', box).forEach(function (seg) {
        var v = item.wm[seg.dataset.wm];
        $$('button', seg).forEach(function (b) { b.classList.toggle('on', Math.abs(+b.dataset.v - v) < 0.01); });
      });
      var chk = $('input[data-wm=on]', box); if (chk) chk.checked = item.wm.on;
    }
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * PW, y: (e.clientY - r.top) / r.height * PH }; }
    canvas.addEventListener('pointerdown', function (e) {
      if (!item) return;
      var p = pos(e), b = item.wm.on && wmBox(item, PW, PH);
      drag = (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) ? { mode: 'wm', ox: p.x - (b.x + b.w / 2), oy: p.y - (b.y + b.h / 2) } : { mode: 'pan', x: p.x, y: p.y };
      canvas.setPointerCapture(e.pointerId); canvas.classList.add('grabbing');
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag || !item) return;
      var p = pos(e);
      if (drag.mode === 'wm') {
        item.wm.x = Math.min(Math.max((p.x - drag.ox) / PW, 0), 1);
        item.wm.y = Math.min(Math.max((p.y - drag.oy) / PH, 0), 1);
      } else {
        var c = cropBox(item, PW, PH), scale = c.cw / PW;
        var slackX = c.sw - c.cw, slackY = c.sh - c.ch;
        if (slackX > 1) item.fx = Math.min(Math.max(item.fx - (p.x - drag.x) * scale / slackX, 0), 1);
        if (slackY > 1) item.fy = Math.min(Math.max(item.fy - (p.y - drag.y) * scale / slackY, 0), 1);
        drag.x = p.x; drag.y = p.y;
      }
      draw();
    });
    function end() { if (drag) { drag = null; canvas.classList.remove('grabbing'); onChange(); } }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    $$('.seg button', box).forEach(function (b) {
      b.addEventListener('click', function () { if (!item) return; item.wm[b.parentNode.dataset.wm] = +b.dataset.v; if (!item.wm.on) item.wm.on = true; draw(); onChange(); });
    });
    var chk = $('input[data-wm=on]', box);
    if (chk) chk.addEventListener('change', function () { if (item) { item.wm.on = chk.checked; draw(); onChange(); } });
    return {
      show: function (it) { item = it && it.kind === 'new' ? it : null; box.hidden = !item; draw(); },
      current: function () { return item; },
      redraw: draw
    };
  }

  /* ================= 설정 (사양 버튼, 유튜브, 슬라이드) ================= */
  var chips = [], videos = [];
  function loadSettings() {
    return api('/api/admin/settings').then(function (d) {
      if (!d.ok) return;
      chips = d.chips; videos = d.videos; $('#hideSamples').checked = !!d.hideSamples;
      renderChips(); heroLoad(d.slides); ytRender();
      faqItems = d.faq || []; faqRender(); coFill(d.company || {});
    });
  }

  /* ================= 설치사례 편집 ================= */
  var cases = [], editing = null; // editing: { id, items: [...], sel: index, chipSel: {group: value} }
  var caseAdj = adjuster($('#caseAdjust'), CASE_W, CASE_H, function () { renderThumbs(true); });
  $$('#caseAdjust [data-act=applyAll]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cur = caseAdj.current(); if (!cur) return;
      editing.items.forEach(function (it) { if (it.kind === 'new') it.wm = { on: cur.wm.on, x: cur.wm.x, y: cur.wm.y }; });
      renderThumbs(true); say($('#caseMsg'), '모든 새 사진에 같은 워터마크 위치를 적용했습니다.', 'ok');
    });
  });

  function openEditor(post) {
    editing = { id: post ? post.id : null, items: [], sel: -1, chipSel: {}, cat: post ? post.cat : (CATS[caseFilter] ? caseFilter : ''), tags: post && post.tags ? post.tags.slice() : [], tagsTouched: false };
    var f = $('#caseForm');
    f.hidden = false; f.reset(); say($('#caseMsg'), '');
    $('#caseFormTitle').textContent = post ? '설치사례 수정' : '새 설치사례';
    $('#caseSave').textContent = post ? '수정 내용 저장' : '홈페이지에 올리기';
    if (post) {
      editing.items = post.photos.map(function (p) { return { kind: 'old', id: p.id, img: p.img }; });
      f.title.value = post.title; f.site.value = post.site || ''; f.body.value = post.body || ''; f.note.value = post.note || '';
      f.date.value = post.taken_at ? post.taken_at.slice(0, 7) : '';
      // 제목에 들어있는 사양을 버튼에 표시
      var parts = post.title.split('·').map(function (s) { return s.trim(); });
      chips.forEach(function (g) { g.items.forEach(function (v) { if (parts.indexOf(v) >= 0) editing.chipSel[g.name] = v; }); });
    }
    if (!post && editing.cat) setTitleCat(editing.cat);
    renderChips(); renderTagPick(); renderThumbs(); caseAdj.show(null); renderCat();
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeEditor() { $('#caseForm').hidden = true; editing = null; }
  $('#newCaseBtn').addEventListener('click', function () { openEditor(null); });
  $('#caseCancel').addEventListener('click', closeEditor);

  dropzone($('#caseDrop'), function (files) {
    loadFiles(files, true, $('#caseMsg')).then(function (items) {
      if (!items.length) return;
      var room = 20 - editing.items.length;
      if (items.length > room) say($('#caseMsg'), '한 글에는 사진을 20장까지 올릴 수 있습니다.', 'err');
      items = items.slice(0, Math.max(room, 0));
      var first = editing.items.length;
      editing.items = editing.items.concat(items);
      if (items.length) { editing.sel = first; caseAdj.show(editing.items[first]); }
      renderThumbs();
    });
  });

  var dragFrom = -1;
  function renderThumbs(onlyRedraw) {
    var box = $('#caseThumbs');
    if (onlyRedraw) {
      $$('.thumb', box).forEach(function (t, i) { var it = editing.items[i]; var c = $('canvas', t); if (c && it.kind === 'new') render(c, it, 150, 200, false); });
      return;
    }
    box.innerHTML = '';
    editing.items.forEach(function (it, i) {
      var t = el('div', 'thumb' + (i === editing.sel ? ' sel' : ''));
      t.draggable = true; t.tabIndex = 0; t.setAttribute('aria-label', (i + 1) + '번째 사진' + (i === 0 ? ' (대표)' : ''));
      if (it.kind === 'new') { var c = document.createElement('canvas'); render(c, it, 150, 200, false); t.appendChild(c); }
      else { var im = document.createElement('img'); im.src = it.img; im.alt = ''; t.appendChild(im); t.appendChild(el('span', 'old', '올린 사진')); }
      t.appendChild(el('span', 'no' + (i === 0 ? ' cover' : ''), i === 0 ? '대표' : String(i + 1)));
      var x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', (i + 1) + '번째 사진 빼기'); t.appendChild(x);
      var mv = el('div', 'mv', '<button type="button" data-d="-1" aria-label="앞으로">◀</button><button type="button" data-d="1" aria-label="뒤로">▶</button>');
      t.appendChild(mv);
      x.addEventListener('click', function (e) {
        e.stopPropagation(); editing.items.splice(i, 1);
        if (editing.sel === i) { editing.sel = -1; caseAdj.show(null); } else if (editing.sel > i) editing.sel--;
        renderThumbs();
      });
      $$('button', mv).forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation(); var to = i + +b.dataset.d; if (to < 0 || to >= editing.items.length) return;
          move(editing.items, i, to); if (editing.sel === i) editing.sel = to; else if (editing.sel === to) editing.sel = i; renderThumbs();
        });
      });
      t.addEventListener('click', function () {
        editing.sel = i; caseAdj.show(it); renderThumbs();
        if (it.kind === 'old') say($('#caseMsg'), '이미 올린 사진은 위치를 바꿀 수 없습니다. 빼고 새로 올려주세요.', '');
      });
      t.addEventListener('dragstart', function () { dragFrom = i; t.classList.add('dragging'); });
      t.addEventListener('dragend', function () { t.classList.remove('dragging'); $$('.drop-before', box).forEach(function (x) { x.classList.remove('drop-before'); }); });
      t.addEventListener('dragover', function (e) { e.preventDefault(); t.classList.add('drop-before'); });
      t.addEventListener('dragleave', function () { t.classList.remove('drop-before'); });
      t.addEventListener('drop', function (e) {
        e.preventDefault(); if (dragFrom < 0 || dragFrom === i) return;
        var selItem = editing.items[editing.sel];
        move(editing.items, dragFrom, i); editing.sel = editing.items.indexOf(selItem); dragFrom = -1; renderThumbs();
      });
      box.appendChild(t);
    });
  }

  /* ---- 사양 버튼 (카드집) ---- */
  var chipEditing = false;
  function renderChips() {
    var box = $('#chipBox'), sel = editing ? editing.chipSel : {};
    box.classList.toggle('editing', chipEditing);
    box.innerHTML = '';
    chips.forEach(function (g, gi) {
      var row = el('div', 'cgroup');
      row.appendChild(el('span', 'gname', esc(g.name)));
      g.items.forEach(function (v, vi) {
        var b = el('button', 'chip' + (sel[g.name] === v ? ' on' : ''), esc(v) + '<span class="del" aria-hidden="true">×</span>');
        b.type = 'button'; b.setAttribute('aria-pressed', sel[g.name] === v);
        b.addEventListener('click', function () {
          if (chipEditing) { g.items.splice(vi, 1); renderChips(); return; }
          if (!editing) return;
          if (sel[g.name] === v) delete sel[g.name]; else sel[g.name] = v;
          if (sel[g.name] === v && isProduct(v)) { delete sel[g.name]; editing.cat = inferCat(v); renderCat(); }
          buildTitle(); renderChips();
        });
        row.appendChild(b);
      });
      var add = el('input', 'add'); add.type = 'text'; add.placeholder = '+ 추가 (Enter)'; add.setAttribute('aria-label', g.name + ' 버튼 추가');
      add.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return; e.preventDefault();
        var v = add.value.trim(); if (v && g.items.indexOf(v) < 0) { g.items.push(v); renderChips(); $$('.cgroup .add', box)[gi].focus(); }
      });
      row.appendChild(add);
      var gd = el('button', 'link gdel', '묶음 삭제'); gd.type = 'button';
      gd.addEventListener('click', function () { if (confirm('"' + g.name + '" 묶음을 삭제할까요?')) { chips.splice(gi, 1); renderChips(); } });
      row.appendChild(gd);
      box.appendChild(row);
    });
    var ng = el('div', 'newgroup', '<input type="text" placeholder="새 묶음 이름 (예: 문 형태)" aria-label="새 묶음 이름"><button type="button" class="link">묶음 추가</button>');
    $('button', ng).addEventListener('click', function () {
      var v = $('input', ng).value.trim(); if (v) { chips.push({ name: v, items: [] }); renderChips(); }
    });
    box.appendChild(ng);
  }
  function renderCat() {
    $$('#catSeg button').forEach(function (b) { var on = editing && b.dataset.cat === editing.cat; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  }
  $$('#catSeg button').forEach(function (b) { b.addEventListener('click', function () { if (editing) { editing.cat = b.dataset.cat; renderCat(); setTitleCat(b.dataset.cat); } }); });
  // 제품 이름(분류)은 제목 맨 앞: "화물용 리프트(F/L) · 2톤 · 3STOP"
  function isProduct(v) { return /리프트|스태커|F\/L|T\/L/i.test(v); }
  function splitTitle(t) { return String(t || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean); }
  function setTitleCat(cat) {
    var f = $('#caseForm'), parts = splitTitle(f.title.value);
    if (parts.length && isProduct(parts[0])) parts.shift();
    f.title.value = [CATS[cat]].concat(parts).join(' · ');
  }
  function buildTitle() {
    var sel = editing.chipSel, parts = editing.cat ? [CATS[editing.cat]] : [];
    chips.forEach(function (g) { if (sel[g.name] && !isProduct(sel[g.name])) parts.push(sel[g.name]); });
    $('#caseForm').title.value = parts.join(' · ');
  }
  $('#chipEditBtn').addEventListener('click', function () {
    if (!chipEditing) { chipEditing = true; this.textContent = '편집 완료 (저장)'; renderChips(); return; }
    var btn = this;
    api('/api/admin/settings', { method: 'POST', json: { chips: chips } }).then(function (d) {
      if (!d.ok) return say($('#caseMsg'), d.error || '버튼 저장 실패', 'err');
      chips = d.chips; chipEditing = false; btn.textContent = '버튼 편집'; renderChips();
      say($('#caseMsg'), '사양 버튼을 저장했습니다.', 'ok');
    });
  });

  /* ---- 저장 ---- */
  $('#caseForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = $('#caseMsg'), btn = $('#caseSave');
    if (!editing.items.length) return say(msg, '사진을 1장 이상 올려주세요.', 'err');
    if (!f.title.value.trim()) { f.title.focus(); return say(msg, '제목을 입력하거나 사양 버튼을 골라주세요.', 'err'); }
    if (!editing.cat) { $('#catSeg').scrollIntoView({ block: 'center' }); return say(msg, '분류(화물용·테이블·스태커)를 골라주세요.', 'err'); }
    btn.disabled = true;
    var fd = new FormData(), order = [], news = editing.items.filter(function (x) { return x.kind === 'new'; }), done = 0;
    fd.append('title', f.title.value.trim()); fd.append('category', editing.cat); fd.append('site', f.site.value.trim()); fd.append('body', f.body.value.trim()); fd.append('note', f.note.value.trim());
    // 수정: 언제나 보냄 (모두 빼면 꼬리표 없음) / 새 글: 고른 게 있을 때만 (없으면 서버가 자동으로)
    if (editing.id || editing.tags.length) fd.append('tags', editing.tags.join(','));
    if (f.date.value && !/^\d{4}-\d{2}$/.test(f.date.value.trim())) { btn.disabled = false; f.date.focus(); return say(msg, '설치 날짜는 2024-05 처럼 적어주세요.', 'err'); }
    fd.append('date', f.date.value.trim());
    var chain = Promise.resolve();
    editing.items.forEach(function (it) {
      if (it.kind === 'old') { order.push('p:' + it.id); return; }
      var n = news.indexOf(it); order.push('n:' + n);
      chain = chain.then(function () {
        say(msg, '사진 변환 중… (' + (++done) + '/' + news.length + ')');
        return toBlob(it, CASE_W, CASE_H).then(function (b) { fd.append('photos', b, 'p' + n + (b.type === 'image/webp' ? '.webp' : '.jpg')); });
      });
    });
    chain.then(function () {
      fd.append('order', JSON.stringify(order));
      say(msg, '올리는 중…');
      return api('/api/admin/cases' + (editing.id ? '/' + editing.id : ''), { method: 'POST', body: fd });
    }).then(function (d) {
      btn.disabled = false;
      if (!d.ok) return say(msg, d.error || '저장 실패', 'err');
      closeEditor(); loadCases(true);
      say($('#caseMsg'), '');
      flash('저장했습니다. 홈페이지 설치사례에서 확인할 수 있습니다.');
    }).catch(function () { btn.disabled = false; say(msg, '연결 오류로 저장하지 못했습니다.', 'err'); });
  });
  function flash(text) {
    var m = el('p', 'msg ok', esc(text)); m.style.margin = '12px 0 0';
    $('#caseList').before(m); setTimeout(function () { m.remove(); }, 5000);
  }

  /* ---- 글 목록 ---- */
  var caseTotal = 0, caseQ = '', caseReq = 0;
  var tagGroups = [], tagLabel = {};
  // 상황 꼬리표 고르기 (여러 개)
  function renderTagPick() {
    var box = $('#caseTagPick'); box.innerHTML = '';
    if (!editing) return;
    tagGroups.forEach(function (g) {
      var row = el('div', 'cgroup');
      row.appendChild(el('span', 'gname', esc(g.name)));
      g.tags.forEach(function (t) {
        var on = editing.tags.indexOf(t.k) >= 0;
        var b = el('button', 'chip' + (on ? ' on' : ''), esc(t.n)); b.type = 'button'; b.setAttribute('aria-pressed', on);
        b.addEventListener('click', function () {
          var i = editing.tags.indexOf(t.k);
          if (i >= 0) editing.tags.splice(i, 1); else editing.tags.push(t.k);
          editing.tagsTouched = true; renderTagPick();
        });
        row.appendChild(b);
      });
      box.appendChild(row);
    });
  }
  function loadCases(reset) {
    var off = reset ? 0 : cases.length, my = ++caseReq;
    var url = '/api/admin/cases?limit=60&offset=' + off + (CATS[caseFilter] ? '&cat=' + caseFilter : '') + (caseQ ? '&q=' + encodeURIComponent(caseQ) : '');
    api(url).then(function (d) {
      if (my !== caseReq) return;
      if (!d.ok) { $('#caseList').innerHTML = '<p class="empty">' + esc(d.error) + '</p>'; return; }
      cases = reset ? d.items : cases.concat(d.items); caseTotal = d.total;
      if (d.tagGroups) { tagGroups = d.tagGroups; tagGroups.forEach(function (g) { g.tags.forEach(function (t) { tagLabel[t.k] = t.n; }); }); if (editing) renderTagPick(); }
      $$('#caseFilters button').forEach(function (b) { $('i', b).textContent = d.counts[b.dataset.f] || 0; });
      renderCaseList();
    });
  }
  var caseFilter = 'all';
  $$('#caseFilters button').forEach(function (b) {
    b.addEventListener('click', function () { caseFilter = b.dataset.f; $$('#caseFilters button').forEach(function (x) { x.classList.toggle('on', x === b); }); loadCases(true); });
  });
  var caseQt;
  $('#caseSearch').addEventListener('input', function () { var v = this.value.trim(); clearTimeout(caseQt); caseQt = setTimeout(function () { caseQ = v; loadCases(true); }, 300); });
  $('#caseMore').addEventListener('click', function () { loadCases(false); });
  // Claude가 준비한 설치사례 가져오기 (남은 게 없을 때까지 반복)
  function impText(d) { return '전체 ' + d.total + '건 중 ' + d.done + '건 올라감' + (d.waiting ? ' · 남은 ' + d.waiting + '건' : '') + (d.failed ? ' · 실패 ' + d.failed + '건' : '') + impAdds(d); }
  function impAdds(d) { var pub = (d.photoAdds || []).filter(function (a) { return a.visible && a.n; }); return pub.length ? ' · 공개 글에 사진 ' + pub.reduce(function (t, a) { return t + a.n; }, 0) + '장 더함' : ''; }
  function impCheck() { api('/api/admin/imports').then(function (d) { if (d.ok) say($('#impMsg'), d.waiting ? impText(d) : impText(d) + ' ✓', d.waiting ? '' : 'ok'); }); }
  $('#impGo').addEventListener('click', function () {
    var btn = this, msg = $('#impMsg'), last = -1, same = 0;
    btn.disabled = true; say(msg, '올리는 중…');
    (function step() {
      api('/api/admin/imports', { method: 'POST' }).then(function (d) {
        if (!d.ok) { btn.disabled = false; return say(msg, d.error || '실패했습니다.', 'err'); }
        say(msg, impText(d) + (d.waiting ? ' … 계속 올리는 중' : ''));
        if (!d.waiting) { btn.disabled = false; say(msg, impText(d) + ' ✓ 끝', 'ok'); return loadCases(true); }
        // 진척이 없으면(다른 처리가 맡은 중) 잠시 기다렸다 다시, 10번 연속 그대로면 멈춤
        same = d.done === last ? same + 1 : 0; last = d.done;
        if (same >= 10) { btn.disabled = false; return say(msg, impText(d) + ' · 진행이 멈췄습니다. 몇 분 뒤 다시 눌러 주세요.', 'err'); }
        setTimeout(step, same ? 15000 : 500);
      });
    })();
  });
  // 내부 메모 한꺼번에 넣기
  $('#notesGo').addEventListener('click', function () {
    var t = $('#notesText').value.trim(), msg = $('#notesMsg'), btn = this;
    if (!t) return say(msg, '목록을 붙여넣어 주세요.', 'err');
    btn.disabled = true; say(msg, '넣는 중…');
    api('/api/admin/case-notes', { method: 'POST', json: { text: t } }).then(function (d) {
      btn.disabled = false;
      if (!d.ok) return say(msg, d.error || '실패했습니다.', 'err');
      say(msg, d.done + '건 넣었습니다.' + (d.miss.length ? ' 못 찾은 줄 ' + d.miss.length + '개: ' + d.miss.slice(0, 3).join(' / ') : ''), d.miss.length ? 'err' : 'ok');
      if (!d.miss.length) $('#notesText').value = '';
      loadCases(true);
    });
  });
  $('#hideSamples').addEventListener('change', function () {
    var cb = this;
    api('/api/admin/settings', { method: 'POST', json: { hideSamples: cb.checked } }).then(function (d) {
      if (!d.ok) { cb.checked = !cb.checked; return alert(d.error || '저장 실패'); }
      flash(cb.checked ? '기본 예시 사례를 홈페이지에서 숨겼습니다.' : '기본 예시 사례를 다시 보이게 했습니다.');
    });
  });
  function renderCaseList() {
    {
      var list = cases;
      $('#caseMore').hidden = cases.length >= caseTotal;
      if (!list.length) { $('#caseList').innerHTML = '<p class="empty">' + (caseQ ? '찾는 글이 없습니다.' : caseFilter === 'all' ? '아직 올린 글이 없습니다. "새 글 쓰기"를 눌러 시작하세요.' : '이 분류에 올린 글이 없습니다.') + '</p>'; return; }
      $('#caseList').innerHTML = list.map(function (c) {
        var n = c.photos.length;
        var strip = c.photos.map(function (p, i) { return '<img src="' + esc(p.img) + '" alt="' + (i + 1) + '번 사진" loading="lazy" draggable="false">'; }).join('');
        return '<article class="post' + (c.visible ? '' : ' hidden') + (c.pinned ? ' pinned' : '') + '"><div class="ph"><div class="strip">' + strip + '</div>' +
          (n > 1 ? '<button type="button" class="nav prev" data-nav="-1" aria-label="이전 사진" disabled>‹</button><button type="button" class="nav next" data-nav="1" aria-label="다음 사진">›</button>' : '') +
          '<span class="cnt">' + (n > 1 ? '1 / ' + n : '사진 ' + n + '장') + '</span>' + (c.pinned ? '<span class="pin">📌 맨 앞 고정</span>' : c.sunk ? '<span class="pin sunk">⬇ 맨 뒤</span>' : '') + '</div>' +
          '<span class="pcat">' + esc(CATS[c.cat] || '') + '</span><div class="t">' + esc(c.title) + (c.visible ? '' : ' (숨김)') + '</div><div class="s">' + esc([c.site, c.taken_at ? '설치 ' + c.taken_at.slice(0, 7) : '등록 ' + (c.created_at || '').slice(0, 10)].filter(Boolean).join(' · ')) + '</div>' + (c.note ? '<div class="s note">🔒 ' + esc(c.note) + '</div>' : '') +
          '<div class="s tags">' + ((c.tags || []).length ? c.tags.map(function (k) { return '#' + esc(tagLabel[k] || k); }).join(' ') : '꼬리표 없음') + '</div>' +
          '<div class="a"><button type="button" class="link" data-act="edit" data-id="' + c.id + '">고치기</button>' +
          moreMenu('<a href="/case.html?id=' + c.id + '" target="_blank" rel="noopener">홈페이지에서 보기</a>' +
          '<button type="button" data-act="pin" data-id="' + c.id + '" data-v="' + c.pinned + '">' + (c.pinned ? '고정 풀기' : '맨 앞 고정') + '</button>' +
          '<button type="button" data-act="sink" data-id="' + c.id + '" data-v="' + c.sunk + '">' + (c.sunk ? '순서 원래대로' : '맨 뒤로') + '</button>' +
          '<button type="button" data-act="toggle" data-id="' + c.id + '" data-v="' + c.visible + '">' + (c.visible ? '숨기기' : '보이기') + '</button>' +
          '<button type="button" class="del" data-act="del" data-id="' + c.id + '">완전히 지우기…</button>') + '</div></article>';
      }).join('');
    }
  }
  // 사진 넘겨 보기: 화살표 누르기 · 손가락으로 밀기 · PC 마우스로 끌기 (사진은 처음 보일 때만 받음 — 서버 DB 읽기 없음)
  function stripGo(strip, i) {
    var n = strip.children.length; i = Math.max(0, Math.min(n - 1, i));
    var to = i * strip.clientWidth; strip.scrollTo({ left: to, behavior: 'smooth' });
    // 화면이 느리게 그려지는 때(창이 가려짐 등) 부드럽게 넘기기가 안 움직이면 바로 그 사진으로
    setTimeout(function () { if (Math.abs(strip.scrollLeft - to) > 2) { strip.scrollLeft = to; stripMark(strip); } }, 600);
  }
  function stripIdx(strip) { return Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)); }
  function stripMark(strip) {
    var ph = strip.parentNode, n = strip.children.length, i = stripIdx(strip); if (n < 2) return;
    $('.cnt', ph).textContent = (i + 1) + ' / ' + n;
    $('.prev', ph).disabled = i <= 0; $('.next', ph).disabled = i >= n - 1;
  }
  $('#caseList').addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('strip')) stripMark(e.target); }, true);
  $('#caseList').addEventListener('click', function (e) {
    var nv = e.target.closest('[data-nav]'); if (!nv) return;
    var strip = $('.strip', nv.parentNode); stripGo(strip, stripIdx(strip) + +nv.dataset.nav);
  });
  (function () {   // PC: 사진을 마우스로 잡아 끌어 넘기기
    var drag = null;
    $('#caseList').addEventListener('pointerdown', function (e) {
      var st = e.target.closest('.strip'); if (!st || e.pointerType !== 'mouse' || e.button !== 0 || st.children.length < 2) return;
      drag = { st: st, x: e.clientX, left: st.scrollLeft, moved: false }; st.classList.add('dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = true;
      drag.st.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function (e) {
      if (!drag) return; var d = drag, dx = e.clientX - d.x; drag = null; d.st.classList.remove('dragging');
      var i = Math.round(d.left / Math.max(1, d.st.clientWidth));
      if (dx < -40) i++; else if (dx > 40) i--;
      stripGo(d.st, i);
    });
  })();
  $('#caseList').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    var m = b.closest('details.more'); if (m) m.open = false;
    var id = +b.dataset.id, post = cases.filter(function (c) { return c.id === id; })[0];
    if (b.dataset.act === 'edit') openEditor(post);
    else if (b.dataset.act === 'toggle') api('/api/admin/cases/' + id + '/visible', { method: 'POST', json: { visible: b.dataset.v !== '1' } }).then(function () { loadCases(true); });
    else if (b.dataset.act === 'pin') api('/api/admin/cases/' + id + '/pin', { method: 'POST', json: { pinned: b.dataset.v !== '1' } }).then(function () { loadCases(true); });
    else if (b.dataset.act === 'sink') api('/api/admin/cases/' + id + '/pin', { method: 'POST', json: { sink: b.dataset.v !== '1' } }).then(function () { loadCases(true); });
    else if (b.dataset.act === 'del' && confirm('이 글과 사진을 완전히 삭제할까요? 되돌릴 수 없습니다.')) api('/api/admin/cases/' + id, { method: 'DELETE' }).then(function () { loadCases(true); });
  });

  /* ================= 메인 화면 사진 ================= */
  var hero = { items: [], sel: -1 };
  var heroAdj = adjuster($('#heroAdjust'), HERO_W, HERO_H, function () { heroThumbs(); });
  function heroLoad(slides) {
    hero.items = slides.map(function (s) { return { kind: 'old', id: s.id, img: s.img, tag: s.tag, title: s.title }; });
    hero.sel = -1; heroAdj.show(null); heroRender();
  }
  function heroThumbs() {
    $$('#heroList .srow').forEach(function (r, i) { var it = hero.items[i], c = $('canvas', r); if (c && it.kind === 'new') render(c, it, 120, 150, false); });
  }
  function heroRender() {
    var box = $('#heroList'); box.innerHTML = '';
    if (!hero.items.length) { box.innerHTML = '<p class="hint">지금은 기본 사진 5장이 나오고 있습니다. 사진을 추가하면 이 목록으로 바뀝니다.</p>'; return; }
    hero.items.forEach(function (it, i) {
      var r = el('div', 'srow' + (i === hero.sel ? ' sel' : ''));
      var th = el('div', 'sthumb');
      if (it.kind === 'new') { var c = document.createElement('canvas'); render(c, it, 120, 150, false); th.appendChild(c); }
      else th.innerHTML = '<img src="' + esc(it.img) + '" alt="">';
      th.addEventListener('click', function () { hero.sel = i; heroAdj.show(it); heroRender(); });
      var f = el('div', 'sf', '<input type="text" maxlength="30" placeholder="꼬리표 (예: 화물용 리프트)" aria-label="' + (i + 1) + '번 꼬리표"><input type="text" maxlength="60" placeholder="설명 (예: 물류창고 · 메자닌 연결)" aria-label="' + (i + 1) + '번 설명">');
      var ins = $$('input', f); ins[0].value = it.tag || ''; ins[1].value = it.title || '';
      ins[0].addEventListener('input', function () { it.tag = ins[0].value; });
      ins[1].addEventListener('input', function () { it.title = ins[1].value; });
      var a = el('div', 'sa', '<button type="button" data-d="-1" aria-label="위로">▲</button><button type="button" data-d="1" aria-label="아래로">▼</button><button type="button" class="x" aria-label="빼기">×</button>');
      $$('button[data-d]', a).forEach(function (b) {
        b.addEventListener('click', function () { var to = i + +b.dataset.d; if (to < 0 || to >= hero.items.length) return; move(hero.items, i, to); hero.sel = -1; heroAdj.show(null); heroRender(); });
      });
      $('.x', a).addEventListener('click', function () { hero.items.splice(i, 1); hero.sel = -1; heroAdj.show(null); heroRender(); });
      r.appendChild(th); r.appendChild(f); r.appendChild(a); box.appendChild(r);
    });
  }
  dropzone($('#heroDrop'), function (files) {
    loadFiles(files, false, $('#heroMsg')).then(function (items) {
      items = items.slice(0, Math.max(10 - hero.items.length, 0));
      if (!items.length) return say($('#heroMsg'), '메인 사진은 10장까지 넣을 수 있습니다.', 'err');
      var first = hero.items.length;
      hero.items = hero.items.concat(items); hero.sel = first; heroAdj.show(hero.items[first]); heroRender();
    });
  });
  $('#heroSave').addEventListener('click', function () {
    var btn = this, msg = $('#heroMsg'), fd = new FormData(), order = [], news = hero.items.filter(function (x) { return x.kind === 'new'; });
    if (!hero.items.length && !confirm('메인 사진을 모두 빼면 기본 사진 5장이 다시 나옵니다. 저장할까요?')) return;
    btn.disabled = true;
    var chain = Promise.resolve();
    hero.items.forEach(function (it) {
      fd.append('tag', (it.tag || '').trim()); fd.append('title', (it.title || '').trim());
      if (it.kind === 'old') { order.push('p:' + it.id); return; }
      var n = news.indexOf(it); order.push('n:' + n);
      chain = chain.then(function () {
        say(msg, '사진 변환 중… (' + (n + 1) + '/' + news.length + ')');
        return toBlob(it, HERO_W, HERO_H).then(function (b) { fd.append('photos', b, 's' + n); });
      });
    });
    chain.then(function () {
      fd.append('order', JSON.stringify(order)); say(msg, '저장 중…');
      return api('/api/admin/slides', { method: 'POST', body: fd });
    }).then(function (d) {
      btn.disabled = false;
      if (!d.ok) return say(msg, d.error || '저장 실패', 'err');
      heroLoad(d.slides); say(msg, '저장했습니다. 홈페이지 첫 화면에 바로 반영됩니다.', 'ok');
    }).catch(function () { btn.disabled = false; say(msg, '연결 오류로 저장하지 못했습니다.', 'err'); });
  });

  /* ================= 유튜브 ================= */
  function ytId(s) {
    s = String(s || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    var m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  function ytRender() {
    var box = $('#ytList'); box.innerHTML = '';
    if (!videos.length) box.innerHTML = '<p class="hint">등록된 영상이 없어서 지금은 채널의 최신 영상 목록이 나옵니다.</p>';
    videos.forEach(function (v, i) {
      var r = el('div', 'yrow');
      var im = el('img'); im.alt = ''; im.src = v.id ? 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg' : '';
      var f = el('div', 'yf', '<input type="url" placeholder="유튜브 주소 붙여넣기" aria-label="' + (i + 1) + '번 영상 주소"><input type="text" maxlength="60" placeholder="제목 (선택)" aria-label="' + (i + 1) + '번 영상 제목">');
      var ins = $$('input', f);
      ins[0].value = v.url || (v.id ? 'https://youtu.be/' + v.id : ''); ins[1].value = v.title || '';
      ins[0].addEventListener('input', function () { v.url = ins[0].value; var id = ytId(v.url); v.id = id || ''; im.src = id ? 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg' : ''; });
      ins[1].addEventListener('input', function () { v.title = ins[1].value; });
      var a = el('div', 'sa', '<button type="button" data-d="-1" aria-label="위로">▲</button><button type="button" data-d="1" aria-label="아래로">▼</button><button type="button" class="x" aria-label="빼기">×</button>');
      $$('button[data-d]', a).forEach(function (b) { b.addEventListener('click', function () { var to = i + +b.dataset.d; if (to < 0 || to >= videos.length) return; move(videos, i, to); ytRender(); }); });
      $('.x', a).addEventListener('click', function () { videos.splice(i, 1); ytRender(); });
      r.appendChild(im); r.appendChild(f); r.appendChild(a); box.appendChild(r);
    });
  }
  $('#ytAdd').addEventListener('click', function () {
    if (videos.length >= 12) return say($('#ytMsg'), '영상은 12개까지 넣을 수 있습니다.', 'err');
    videos.push({ id: '', url: '', title: '' }); ytRender(); $$('#ytList input[type=url]').pop().focus();
  });
  $('#ytSave').addEventListener('click', function () {
    var list = videos.filter(function (v) { return (v.url || v.id); }).map(function (v) { return { url: v.url || v.id, title: v.title || '' }; });
    api('/api/admin/settings', { method: 'POST', json: { videos: list } }).then(function (d) {
      if (!d.ok) return say($('#ytMsg'), d.error || '저장 실패', 'err');
      videos = d.videos; ytRender(); say($('#ytMsg'), '저장했습니다. 홈페이지 동영상 칸에 반영됩니다.', 'ok');
    });
  });

  /* ================= 한눈에 보기 (방문 통계) ================= */
  var dashAt = 0;
  function loadDash() {
    if (Date.now() - dashAt < 20000) return; dashAt = Date.now();
    api('/api/admin/stats').then(function (d) {
      if (!d.ok) { $('#vChart').innerHTML = '<p class="empty">' + esc(d.error || '통계를 불러오지 못했습니다.') + '</p>'; return; }
      $('#dToday').textContent = d.today; $('#dTodayPv').textContent = '페이지 ' + d.todayPv + '회 열람';
      $('#dYest').textContent = d.yesterday; $('#dWeek').textContent = d.week; $('#dMonth').textContent = d.month;
      $('#dMobile').textContent = d.mobileShare == null ? '' : '휴대폰 ' + d.mobileShare + '% · PC ' + (100 - d.mobileShare) + '%';
      drawChart(d.days); drawSources(d.sources); drawPages(d.pages);
    });
    loadGsc(); load3d();
  }
  // 방문 기록 (2026-11-23 — 한눈에 보기에서 옮김: 관리자를 열 때마다 방문 목록을 읽지 않음)
  var visitAt = 0;
  function loadVisitTab() {
    if (Date.now() - visitAt < 20000) return; visitAt = Date.now();
    loadVisits(); loadStaff();
  }

  /* ---------- 같은 손님의 방문 모두 보기 (재방문 구분) ---------- */
  // 누를 때만 서버가 '첫 방문 날짜 ~ 오늘'의 방문 기록에서 같은 손님 번호를 찾음 (손님 방문 때 DB 사용 추가 없음)
  function showVisitor(uid, from, inqId) {
    var box = $('#whoBox');
    if (!box) { box = document.createElement('div'); box.id = 'whoBox'; box.className = 'whobox'; box.hidden = true; document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-close]')) box.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.hidden = true; }); }
    box.innerHTML = '<div class="whoin" role="dialog" aria-modal="true" aria-label="이 손님의 방문"><div class="ph-head"><h2>이 손님의 방문</h2><button type="button" class="link" data-close>닫기 ✕</button></div><p class="empty">불러오는 중…</p></div>';
    box.hidden = false;
    api('/api/admin/visitor?uid=' + encodeURIComponent(uid) + '&from=' + encodeURIComponent(from)).then(function (d) {
      var inner = box.querySelector('.whoin');
      if (!d.ok) { inner.querySelector('.empty').textContent = d.error || '불러오지 못했습니다.'; return; }
      var rows = d.items.map(function (v) {
        var w = v.kw || (v.adkw ? '키워드: ' + v.adkw : '');
        var acts = ACT.filter(function (x) { return v.acts & x[0]; }).map(function (x) { return '<i class="vact' + (x[0] === 2 || x[0] === 8 ? ' hot' : '') + '">' + x[1] + '</i>'; }).join('');
        var pages = v.plist.map(function (p) { return esc(p.label); }).join(' → ');
        return '<li' + (v.inquiry ? ' class="has-inq"' : '') + '><div class="wh"><b>' + (v.vn ? v.vn + '번째' : '방문') + '</b> ' + mdOf(v.at) + ' ' + v.at.slice(11, 16) + ' · ' + (v.mobile ? '휴대폰' : 'PC') +
          ' · <span class="vsrc' + (isAd(v.src) ? ' ad' : '') + '">' + esc(v.src) + '</span>' + (w ? ' <span class="vkw">' + esc(w) + '</span>' : '') +
          (v.inquiry ? ' <b class="winq">문의 #' + v.inquiry + '</b>' : '') + '</div>' +
          '<div class="wp">' + v.pages + '쪽: ' + pages + (v.pages > v.plist.length ? ' …' : '') + '</div>' +
          '<div class="wa">' + (fmtDwell(v.dwell) || '0초') + ' · 첫 페이지 스크롤 ' + v.scroll + '%' + (acts ? ' <span class="vacts">' + acts + '</span>' : '') + '</div></li>';
      }).join('');
      inner.innerHTML = '<div class="ph-head"><h2>이 손님의 방문 <small>(' + mdOf(d.from) + '~' + mdOf(d.to) + ' · 같은 기기·같은 브라우저만)</small></h2><button type="button" class="link" data-close>닫기 ✕</button></div>' +
        (rows ? '<ol class="wlist">' + rows + '</ol>' : '<p class="empty">남아 있는 방문 기록이 없습니다. (방문별 기록은 400일 보관)</p>') +
        '<p class="hint">방문별 기록은 400일 보관이라 그보다 오래된 방문은 안 보입니다. 회사 PC로 보고 휴대폰으로 문의한 경우처럼 기기·브라우저가 다르면 다른 손님으로 잡힙니다.</p>';
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.vwho'); if (!b) return;
    showVisitor(b.dataset.uid, b.dataset.from, b.dataset.inqid);
  });

  /* ---------- 구글 검색어 (서치 콘솔) ---------- */
  var gsc = { data: null, sort: 'i', all: false, busy: false };
  function loadGsc(refresh) {
    if (gsc.busy) return; gsc.busy = true;
    var btn = $('#gscRefresh'); if (refresh) { btn.disabled = true; btn.textContent = '받는 중…'; }
    api('/api/admin/gsc', refresh ? { method: 'POST' } : null).then(function (d) {
      gsc.busy = false; btn.disabled = false; btn.textContent = '새로 고침';
      gsc.data = d; drawGsc();
    }, function () { gsc.busy = false; btn.disabled = false; btn.textContent = '새로 고침'; $('#gscBody').innerHTML = '<p class="empty">불러오지 못했습니다.</p>'; });
  }
  function gNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function gPct(c, i) { return i ? (Math.round(c / i * 1000) / 10) + '%' : '-'; }
  function gDay(s) { return s ? (+s.slice(5, 7)) + '/' + (+s.slice(8, 10)) : ''; }
  function drawGsc() {
    var d = gsc.data || {}, box = $('#gscBody'), btn = $('#gscRefresh');
    if (!d.ok) { box.innerHTML = '<p class="empty">' + esc(d.error || '불러오지 못했습니다.') + '</p>'; return; }
    if (!d.configured) {
      btn.hidden = true;
      box.innerHTML = '<div class="gsc-setup">' + (d.error ? '<p class="gsc-err">' + esc(d.error) + '</p>' : '') +
        '<p>아직 구글 서치 콘솔과 연결되지 않았습니다. 연결하면 구글에서 <b>어떤 검색어로 몇 번 보였고 몇 번 눌렸는지</b>가 여기에 나옵니다.</p><ol>' +
        '<li>구글 클라우드에서 "Google Search Console API" 켜기</li>' +
        '<li>서비스 계정(연결용 계정) 만들고 열쇠(JSON) 내려받기</li>' +
        '<li>Cloudflare → Workers → shiny-snowflake-f1df → 설정 → 변수 및 비밀 → 비밀 <code>GSC_SA_KEY</code>에 열쇠 파일 내용 전체 붙여 넣기</li>' +
        '<li>서치 콘솔 → 설정 → 사용자 및 권한 → 서비스 계정 이메일을 "제한됨" 권한으로 추가</li></ol></div>';
      return;
    }
    btn.hidden = false;
    var h = '';
    if (d.err) h += '<p class="gsc-err">' + esc(d.err) + (d.rows ? '<br><small>아래는 예전에 받아 둔 자료입니다.</small>' : '') + '</p>';
    if (d.note) h += '<p class="hint">' + esc(d.note) + '</p>';
    if (!d.rows) { box.innerHTML = h || '<p class="empty">아직 받은 자료가 없습니다. "새로 고침"을 눌러 주세요.</p>'; return; }
    $('#gscRange').textContent = '(구글 서치 콘솔 · ' + gDay(d.start) + '~' + gDay(d.end) + ' · ' + gDay(new Date(d.at + 9 * 3600e3).toISOString()) + ' ' + new Date(d.at + 9 * 3600e3).toISOString().slice(11, 16) + ' 받음)';
    var t = d.totals || {};
    h += '<div class="gsc-kpis"><span>노출<b>' + gNum(t.impressions) + '</b></span><span>클릭<b>' + gNum(t.clicks) + '</b></span><span>클릭률<b>' + gPct(t.clicks, t.impressions) + '</b></span><span>평균 순위<b>' + (t.position == null ? '-' : t.position) + '</b></span></div>';
    var rows = d.rows.slice(), k = gsc.sort;
    rows.sort(function (a, b) { return k === 'p' ? a.p - b.p : k === 'r' ? (b.i ? b.c / b.i : 0) - (a.i ? a.c / a.i : 0) || b.i - a.i : b[k] - a[k] || b.i - a.i; });
    if (!rows.length) { box.innerHTML = h + '<p class="empty">이 기간에 구글 검색으로 보인 기록이 없습니다. 새 홈페이지는 구글에 쌓이는 데 몇 주 걸릴 수 있습니다.</p>'; return; }
    var show = gsc.all ? rows : rows.slice(0, 20);
    function th(key, label) { return '<th><button type="button" data-k="' + key + '"' + (k === key ? ' class="on"' : '') + '>' + label + '</button></th>'; }
    h += '<div class="gsc-wrap"><table class="tbl gsc-tbl"><thead><tr><th>검색어</th>' + th('i', '노출') + th('c', '클릭') + th('r', '클릭률') + th('p', '순위') + '</tr></thead><tbody>' +
      show.map(function (r) { return '<tr' + (r.c ? '' : ' class="zero"') + '><td>' + esc(r.q) + '</td><td>' + gNum(r.i) + '</td><td>' + gNum(r.c) + '</td><td>' + gPct(r.c, r.i) + '</td><td>' + r.p + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    if (rows.length > 20) h += '<button type="button" class="link gsc-more" id="gscMore">' + (gsc.all ? '20개만 보기' : '전체 ' + rows.length + '개 보기') + '</button>';
    box.innerHTML = h;
  }
  $('#gscBody').addEventListener('click', function (e) {
    var b = e.target.closest('th button'); if (b) { gsc.sort = b.dataset.k; drawGsc(); return; }
    if (e.target.id === 'gscMore') { gsc.all = !gsc.all; drawGsc(); }
  });
  $('#gscRefresh').addEventListener('click', function () { loadGsc(true); });
  function md(day) { return (+day.slice(5, 7)) + '/' + (+day.slice(8, 10)); }
  function niceMax(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
  function drawChart(days) {
    var box = $('#vChart'), tip = $('#vTip'), max = niceMax(Math.max.apply(null, days.map(function (d) { return d.uv; })));
    var grid = [max, max / 2, 0].map(function (v) { return '<div class="gl" style="bottom:' + (v / max * 100) + '%"><span>' + v + '</span></div>'; }).join('');
    var bars = days.map(function (d, i) {
      var h = d.uv / max * 100, last = i === days.length - 1;
      return '<div class="vb" data-i="' + i + '" tabindex="0" aria-label="' + md(d.day) + ' 방문자 ' + d.uv + '명">' +
        (last && d.uv ? '<em>' + d.uv + '</em>' : '') +
        '<i style="height:' + h + '%"></i>' + (d.inq ? '<b class="inq" title="문의 ' + d.inq + '건"></b>' : '') +
        '<span class="x">' + (i % 5 === 4 || last ? md(d.day) : '') + '</span></div>';
    }).join('');
    box.innerHTML = '<div class="plot">' + grid + '<div class="bars">' + bars + '</div></div><p class="legend"><span class="sw"></span>방문자 <span class="dot"></span>문의가 들어온 날</p>';
    function show(e) {
      var b = e.target.closest('.vb'); if (!b) { tip.hidden = true; return; }
      var d = days[+b.dataset.i], r = b.getBoundingClientRect(), pr = box.parentNode.getBoundingClientRect();
      tip.innerHTML = '<b>' + d.day.replace(/-/g, '.') + '</b><span>방문자 ' + d.uv + '명</span><span>페이지 열람 ' + d.pv + '회</span>' + (d.inq ? '<span>문의 ' + d.inq + '건</span>' : '');
      tip.hidden = false;
      var x = r.left - pr.left + r.width / 2;
      tip.style.left = Math.min(Math.max(x, 70), pr.width - 70) + 'px';
      tip.style.top = (r.top - pr.top - 8) + 'px';
    }
    box.onmousemove = show; box.onfocusin = show;
    box.onmouseleave = function () { tip.hidden = true; }; box.onfocusout = function () { tip.hidden = true; };
    $('#vTable').innerHTML = '<table class="tbl"><thead><tr><th>날짜</th><th>방문자</th><th>페이지 열람</th><th>문의</th></tr></thead><tbody>' +
      days.slice().reverse().map(function (d) { return '<tr><td>' + d.day + '</td><td>' + d.uv + '</td><td>' + d.pv + '</td><td>' + d.inq + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  $('#dashTableBtn').addEventListener('click', function () {
    var t = $('#vTable'); t.hidden = !t.hidden; this.textContent = t.hidden ? '표로 보기' : '표 닫기'; this.setAttribute('aria-expanded', !t.hidden);
  });
  function drawSources(list) {
    if (!list.length) { $('#dSources').innerHTML = '<p class="empty">아직 기록이 없습니다.</p>'; return; }
    var tot = list.reduce(function (a, x) { return a + x.n; }, 0) || 1, max = Math.max.apply(null, list.map(function (x) { return x.n; })) || 1;
    $('#dSources').innerHTML = list.map(function (x) {
      var inq = x.inq ? '<b class="inq">문의 ' + x.inq + (x.n ? ' (' + Math.round(x.inq / x.n * 100) + '%)' : '') + '</b>' : '';
      // 처음 들어온 경로 기준 문의 수가 다를 때만 (재방문 뒤 문의가 있으면 첫 경로 쪽으로 옮겨 셈)
      if ((x.finq || 0) !== (x.inq || 0)) inq += '<b class="inq first" title="처음 들어온 경로 기준 문의 수">첫 경로 ' + (x.finq || 0) + '</b>';
      return '<div class="hb"><span class="l">' + esc(x.src) + '</span><span class="tr"><i style="width:' + (x.n / max * 100) + '%"></i></span><span class="v">' + x.n + '<small> · ' + Math.round(x.n / tot * 100) + '%</small>' + inq + '</span></div>';
    }).join('');
  }
  function drawPages(list) {
    if (!list.length) { $('#dPages').innerHTML = '<li class="empty">아직 기록이 없습니다.</li>'; return; }
    $('#dPages').innerHTML = list.map(function (x) {
      return '<li><a href="' + esc(x.path) + '" target="_blank" rel="noopener">' + esc(x.label) + '</a><span>' + x.n + '회</span></li>';
    }).join('');
  }
  /* ---- 3D로 보기: 몇 번 봤고 무엇을 써 봤나 (2026-12-23) ---- */
  var d3 = { days: 30, data: null, all: false };
  function load3d() {
    api('/api/admin/stats3d?days=' + d3.days).then(function (d) { d3.data = d; if (d3.days === 30) { $('#d3Seen').textContent = d.seen; $('#d3Sub').textContent = '문의까지 ' + d.inq + '건 · 자세히 ↓'; } draw3d(); });
  }
  function draw3d() {
    var d = d3.data || {}, box = $('#d3Body');
    if (!d.ok) { box.innerHTML = '<p class="empty">' + esc(d.error || '불러오지 못했습니다.') + '</p>'; return; }
    function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; }
    var kp = function (l, n, t) { return '<div class="kpi"><small>' + l + '</small><b>' + n + '</b><span class="sub">' + t + '</span></div>'; };
    var h = '<div class="kpis d3-kpis">' + kp('3D 본 방문', d.seen, '전체 ' + d.visits + '건 중 ' + pct(d.seen, d.visits)) + kp('직접 돌려 봄', d.ex, '본 방문의 ' + pct(d.ex, d.seen)) + kp('견적 양식으로 감', d.form, '본 방문의 ' + pct(d.form, d.seen)) + kp('문의까지', d.inq, '본 방문의 ' + pct(d.inq, d.seen)) + '</div>';
    if (!d.seen) { box.innerHTML = h + '<p class="empty">이 기간에 3D 화면을 본 방문이 없습니다.</p>'; return; }
    var max = d.uses.length ? d.uses[0].n : 1, show = d3.all ? d.uses : d.uses.slice(0, 10);
    h += '<h3>써 본 기능 <small class="d3-s">방문 수 · 괄호 = 본 방문 중 비율</small></h3>' + (show.length ? '<div class="hbars d3-bars">' + show.map(function (x) {
      return '<div class="hb"><span class="l">' + esc(x.label) + '</span><span class="tr"><i style="width:' + (x.n / max * 100) + '%"></i></span><span class="v">' + x.n + '<small> (' + pct(x.n, d.seen) + ')</small></span></div>';
    }).join('') + '</div>' : '<p class="empty">보기만 하고 기능을 쓴 방문은 아직 없습니다.</p>');
    if (d.uses.length > 10) h += '<button type="button" class="link gsc-more" id="d3More">' + (d3.all ? '10개만 보기' : '전체 ' + d.uses.length + '개 보기') + '</button>';
    h += '<p class="hint d3-foot">휴대폰 ' + d.mobile + '건 · PC ' + (d.seen - d.mobile) + '건' + (d.spots.length ? ' · 누른 자리: ' + d.spots.map(function (x) { return esc(x.label) + ' ' + x.n; }).join(' · ') : '') + '</p>';
    box.innerHTML = h;
  }
  $('#d3Range').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    d3.days = +b.dataset.d; $$('#d3Range button').forEach(function (x) { x.classList.toggle('on', x === b); }); load3d();
  });
  $('#d3Body').addEventListener('click', function (e) { if (e.target.id === 'd3More') { d3.all = !d3.all; draw3d(); } });
  /* ---- 최근 방문 (방문 1건씩) ---- */
  var vRange = 'today', vItems = [], vReq = 0, vOnly = '', vData = null;
  var SUM = [['', '사람 방문', 'all'], ['tel', '전화번호 누름', 'tel'], ['inq', '문의한 방문', 'inq'], ['btn', '견적 버튼 누름', 'btn'], ['form', '양식 입력 시작', 'form']];
  function loadVisits(more) {
    var my = ++vReq, q = '?range=' + vRange;
    if (vRange === 'custom') { if (!$('#vFrom').value && !$('#vTo').value) return; q += '&from=' + $('#vFrom').value + '&to=' + $('#vTo').value; }
    if (vOnly) q += '&only=' + vOnly;
    if ($('#vSrc').value) q += '&src=' + encodeURIComponent($('#vSrc').value);
    if ($('#vHideBot').checked) q += '&bot=1';
    if ($('#vHideStaff').checked) q += '&staff=1';
    if (more) q += '&offset=' + vItems.length; else $('#vList').innerHTML = '<p class="empty">불러오는 중…</p>';
    api('/api/admin/visits' + q).then(function (d) {
      if (my !== vReq) return;
      if (!d.ok) { $('#vList').innerHTML = '<p class="empty">' + esc(d.error || '불러오지 못했습니다.') + '</p>'; return; }
      vItems = more ? vItems.concat(d.items) : d.items; vData = d;
      // 경로 고르기 칸: 이 기간에 있는 경로만, 많은 순 (고른 경로가 이 기간에 없어도 남겨 둠 — 그래야 왜 비었는지 보임)
      var sel = $('#vSrc'), cur = sel.value, all = d.srcs.reduce(function (n, x) { return n + x.n; }, 0);
      if (cur && !d.srcs.some(function (x) { return x.src === cur; })) d.srcs.push({ src: cur, n: 0 });
      sel.innerHTML = '<option value="">전체 (' + all + ')</option>' + d.srcs.map(function (x) { return '<option value="' + esc(x.src) + '"' + (x.src === cur ? ' selected' : '') + '>' + esc(x.src) + ' (' + x.n + ')</option>'; }).join('');
      drawSums(d); drawVisits();
    });
  }
  function drawSums(d) {
    $('#vSpan').textContent = d.from === d.to ? md(d.from) : md(d.from) + ' ~ ' + md(d.to) + (d.from.slice(0, 4) !== d.to.slice(0, 4) ? ' (' + d.from.slice(0, 4) + '~' + d.to.slice(0, 4) + ')' : '');
    $('#vSums').innerHTML = SUM.map(function (x) { return '<button type="button" data-only="' + x[0] + '" aria-pressed="' + (vOnly === x[0]) + '"' + (vOnly === x[0] ? ' class="on"' : '') + '><small>' + x[1] + '</small><b>' + d.sums[x[2]] + '</b></button>'; }).join('');
    var t = '숫자를 누르면 그 손님들만 아래에 모아 보입니다.', nm = SUM.filter(function (x) { return x[0] === vOnly; })[0][1];
    if (vOnly) t = '<b>「' + nm + '」 ' + d.sums[vOnly] + '건</b>만 보는 중 · <button type="button" class="link" data-only="">전체 보기</button>';
    if (vOnly === 'tel') t += '<br>휴대폰에서 번호를 누른 것만 잡힙니다(실제로 통화했는지는 모름). PC로 보고 직접 건 전화와 지도에서 건 전화는 안 잡힙니다. 2026년 11월 3일부터 기록했습니다.';
    if (vOnly === 'inq' && d.sums.inqAll !== d.sums.inq) t += '<br>이 기간에 접수된 문의는 모두 ' + d.sums.inqAll + '건입니다. 방문 기록이 남지 않는 브라우저이거나 직원이 넣은 문의는 여기에 안 나옵니다.';
    $('#vOnly').innerHTML = t;
  }
  function pickOnly(e) { var b = e.target.closest('[data-only]'); if (!b) return; vOnly = b.dataset.only; $('#vSrc').value = ''; loadVisits(); }
  $('#vSums').addEventListener('click', pickOnly); $('#vOnly').addEventListener('click', pickOnly);
  function isAd(src) { return /광고$/.test(src); }
  function fmtDwell(sec) { if (!sec) return ''; if (sec < 60) return sec + '초'; var m = Math.floor(sec / 60), r = sec % 60; return m + '분' + (r ? ' ' + r + '초' : ''); }
  var ACT = [[16, '사례 구역 봄'], [1, '사례'], [2, '전화'], [32, '견적 구역 봄'], [4, '견적 버튼'], [8, '견적 양식']];
  var CLS = { human: '', bot: '로봇 의심', check: '확인 필요', staff: '직원' };
  // 재방문 구분 (2026-11-12~): "3번째 방문 · 첫 11/4 네이버 광고 '화물리프트'" + [이 손님 방문 모두 보기]
  function mdOf(at) { return (+at.slice(5, 7)) + '/' + (+at.slice(8, 10)); }
  function revisit(v) {
    if (!v.vn) return '';
    var t = v.vn === 1 ? '첫 방문' : v.vn + '번째 방문';
    if (v.first) { var w = v.first.kw || (v.first.adkw ? '키워드: ' + v.first.adkw : ''); t += ' · 첫 ' + mdOf(v.first.at) + ' ' + v.first.src + (w ? " '" + w + "'" : ''); }
    var h = '<span class="vrev' + (v.vn > 1 ? ' re' : '') + '">' + esc(t) + (v.pre ? '<small> (기록 시작 전에도 옴)</small>' : '') + '</span>';
    if (v.vn > 1 && v.uid) h += '<button type="button" class="link vwho" data-uid="' + esc(v.uid) + '" data-from="' + esc((v.first ? v.first.at : v.at).slice(0, 10)) + '">이 손님 방문 모두 보기</button>';
    return h;
  }
  function drawVisits() {
    var d = vData, c = d.sums, list = vItems;
    $('#vSum').innerHTML = c.all || c.bot || c.staff ? '<b>사람 ' + c.all + '건</b>' + (c.check ? ' (확인 필요 ' + c.check + ')' : '') + ' · 휴대폰 ' + c.mobile + ' · PC ' + (c.all - c.mobile) + ' <span class="vx">· 로봇 의심 ' + c.bot + ' · 직원 ' + c.staff + '</span>' : '';
    if (!list.length) { $('#vList').innerHTML = '<p class="empty">' + (c.all || c.bot || c.staff ? '보여 줄 방문이 없습니다. (위 거르기·숨기기 설정 확인)' : '이 기간의 방문 기록이 없습니다.') + '</p>'; return; }
    var many = d.from !== d.to;
    $('#vList').innerHTML = '<table class="vtbl"><thead><tr><th>시각</th><th>경로</th><th>검색어 · 광고 이름표</th><th>처음 들어온 페이지</th><th>본 페이지</th><th>행동</th><th>기기 · 접속망</th><th>지역</th><th>판정 · 문의</th></tr></thead><tbody>' +
      list.map(function (v) {
        var t = v.at.slice(11, 16), dd = (+v.at.slice(5, 7)) + '/' + (+v.at.slice(8, 10));
        var src = '<span class="vsrc' + (isAd(v.src) ? ' ad' : '') + '">' + esc(v.src) + '</span>' + (v.ref && v.src.indexOf(v.ref) < 0 ? '<span class="vref">' + esc(v.ref) + '</span>' : '');
        src += revisit(v);
        // 굵게 = 손님이 실제로 친 검색어(광고 n_query·k_query·utm_term 또는 검색 사이트 주소) / 「키워드」 = 광고에 등록한 키워드(n_keyword·k_keyword) / 회색 = 그 밖의 이름표
        var kw = (v.kw ? '<span class="vkw">' + esc(v.kw) + '</span>' : '') + (v.adkw && v.adkw !== v.kw ? '<span class="vadkw">키워드: ' + esc(v.adkw) + '</span>' : '') + (v.ad ? '<span class="vad">' + esc(v.ad) + '</span>' : '');
        var pg = v.pages > 1
          ? '<details class="vpages"><summary>' + v.pages + '쪽</summary><ol>' + v.plist.map(function (p) { return '<li><a href="' + esc(p.path) + '" target="_blank" rel="noopener">' + esc(p.label) + '</a></li>'; }).join('') + (v.pages > v.plist.length ? '<li>… 외 ' + (v.pages - v.plist.length) + '쪽</li>' : '') + '</ol></details>'
          : '1쪽';
        var acts = ACT.filter(function (x) { return v.acts & x[0]; }).map(function (x) { return '<i class="vact' + (x[0] === 2 || x[0] === 8 ? ' hot' : '') + '">' + x[1] + '</i>'; }).join('');
        var beh = v.net === null ? '<span class="vno">기록 전</span>' : (fmtDwell(v.dwell) ? '<span class="vdw">' + fmtDwell(v.dwell) + '</span>' : '<span class="vno">0초</span>') + (acts ? '<span class="vacts">' + acts + '</span>' : '') + (v.d3 && v.d3.length ? '<span class="vref">3D: ' + esc(v.d3.join(' · ')) + '</span>' : '');
        var dev = (v.mobile ? '휴대폰' : 'PC') + (v.ua ? '<span class="vref">' + esc(v.ua) + '</span>' : '') + (v.net ? '<span class="vref">' + esc(v.net) + '</span>' : v.net === null ? '<span class="vref">(11/3 전 기록)</span>' : '');
        var judge = (CLS[v.cls] ? '<span class="vbadge ' + v.cls + '">' + CLS[v.cls] + '</span>' : '') + (v.why ? '<span class="vref">' + esc(v.why) + '</span>' : '');
        var btns = '';
        if (v.cls === 'bot' || v.cls === 'check') {
          if (v.mark !== 1 && v.cls === 'bot') btns += '<button type="button" class="link" data-mark="1" data-id="' + v.id + '">사람으로 표시</button>';
          if (v.cls === 'check') btns += '<button type="button" class="link" data-mark="2" data-id="' + v.id + '">로봇으로 표시</button>';
          if (v.net && !v.netListed) btns += '<button type="button" class="link" data-addnet="' + esc(v.net) + '">이 접속망은 로봇으로 처리</button>';
        } else if (v.mark) btns += '<button type="button" class="link" data-mark="0" data-id="' + v.id + '">표시 취소</button>';
        var inqB = v.inquiry ? '<button type="button" class="vinq" data-inq="' + v.inquiry + '">문의 #' + v.inquiry + '</button>' : '';
        return '<tr class="c-' + v.cls + (v.inquiry ? ' has-inq' : '') + '">' +
          '<td class="vt" data-l="시각">' + t + (many ? '<small>' + dd + '</small>' : '') + '</td>' +
          '<td data-l="경로">' + src + '</td>' +
          '<td data-l="검색어">' + (kw || '<span class="vno">-</span>') + '</td>' +
          '<td class="vpg" data-l="처음 페이지"><a href="' + esc(v.landing.path || '/') + '" target="_blank" rel="noopener">' + esc(v.landing.label) + '</a>' + (v.net !== null ? '<span class="vref">스크롤 ' + v.scroll + '%</span>' : '') + '</td>' +
          '<td data-l="본 페이지">' + pg + '</td>' +
          '<td data-l="행동">' + beh + '</td>' +
          '<td data-l="기기">' + dev + '</td>' +
          '<td class="vnw" data-l="지역">' + (esc(v.region) || '<span class="vno">-</span>') + '</td>' +
          '<td data-l="판정">' + (judge || inqB || btns ? judge + inqB + (btns ? '<span class="vbtns">' + btns + '</span>' : '') : '<span class="vno">-</span>') + '</td></tr>';
      }).join('') + '</tbody></table>' + (d.more ? '<button type="button" class="btn ghost" id="vMore">더 보기 (' + list.length + ' / ' + d.total + '건)</button>' : '');
  }
  $$('#vRange button').forEach(function (b) {
    b.addEventListener('click', function () {
      vRange = b.dataset.r; $$('#vRange button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#vDates').hidden = vRange !== 'custom';
      if (vRange === 'custom' && vData && !$('#vFrom').value) { $('#vFrom').value = vData.from; $('#vTo').value = vData.to; }
      $('#vSrc').value = ''; loadVisits();
    });
  });
  $('#vDates').addEventListener('submit', function (e) { e.preventDefault(); loadVisits(); });
  ['#vSrc', '#vHideBot', '#vHideStaff'].forEach(function (id) { $(id).addEventListener('change', function () { loadVisits(); }); });
  $('#vList').addEventListener('click', function (e) { if (e.target.id === 'vMore') { e.target.disabled = true; loadVisits(true); } });
  // 판정 고치기 · 접속망을 로봇으로 처리
  $('#vList').addEventListener('click', function (e) {
    var m = e.target.closest('[data-mark]'), n = e.target.closest('[data-addnet]');
    if (m) api('/api/admin/visits/' + m.dataset.id + '/mark', { method: 'POST', json: { mark: +m.dataset.mark } }).then(function (d) { if (d.ok) loadVisits(); });
    if (n && confirm('"' + n.dataset.addnet + '" 접속망에서 오는 방문을 앞으로 로봇으로 처리할까요?\n(지금 목록에서도 로봇 의심으로 바뀌고, 앞으로 이 접속망 방문은 합계에서 빠집니다. 전화·견적 문의를 하면 사람으로 봅니다)'))
      api('/api/admin/stats-exclude', { method: 'POST', json: { addNet: n.dataset.addnet } }).then(function (d) { if (d.ok) { drawNets(d.nets); loadVisits(); } });
  });
  function drawNets(nets) {
    $('#netCount').textContent = nets.length;
    $('#netList').innerHTML = nets.map(function (x) { return '<li><b>' + esc(x.net) + '</b><small>' + esc(x.at) + ' 등록</small><button type="button" class="link del" data-rmnet="' + esc(x.net) + '">삭제</button></li>'; }).join('') || '<li><small>아직 없습니다. 최근 방문의 "이 접속망은 로봇으로 처리" 버튼으로 추가합니다.</small></li>';
  }
  $('#netList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rmnet]'); if (!b || !confirm('"' + b.dataset.rmnet + '"을(를) 목록에서 뺄까요?')) return;
    api('/api/admin/stats-exclude', { method: 'POST', json: { removeNet: b.dataset.rmnet } }).then(function (d) { if (d.ok) { drawNets(d.nets); loadVisits(); } });
  });
  // '문의 #12' → 문의 탭에서 그 문의로
  $('#vList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-inq]'); if (!b) return;
    openTab('inq'); filter = 'all'; inqQuery = '';
    $$('#filters button').forEach(function (x) { x.classList.toggle('on', x.dataset.f === 'all'); });
    var go = function () {
      renderInquiries();
      var el = document.getElementById('inq-' + b.dataset.inq);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash');
      setTimeout(function () { el.classList.remove('flash'); }, 2500);
    };
    if (inquiries.length) go(); else api('/api/admin/inquiries').then(function (d) { if (d.ok) { inquiries = d.items; erpOn = !!d.erp; go(); } });
  });

  /* ---- 회사 사람 빼기 ---- */
  function staffOn() { try { return localStorage.getItem('gs_staff') === '1'; } catch (e) { return null; } }
  function drawStaff() {
    var on = staffOn();
    $('#staffState').textContent = on == null ? '이 브라우저는 설정을 저장할 수 없습니다 (비공개 창 등).' : on ? '✔ 이 기기는 직원으로 표시되어 통계에서 빠집니다.' : '이 기기는 직원 표시가 없습니다.';
    $('#staffState').classList.toggle('on', !!on);
    $('#staffBtn').textContent = on ? '직원 표시 지우기 (다시 통계에 넣기)' : '이 기기는 통계에서 빼기';
    $('#staffBtn').disabled = on == null;
  }
  $('#staffBtn').addEventListener('click', function () {
    // 직접 지운 경우는 '0'으로 남겨 다음 로그인 때 다시 표시되지 않게 함
    try { localStorage.setItem('gs_staff', staffOn() ? '0' : '1'); } catch (e) {}
    drawStaff();
  });
  function drawIps(d) {
    $('#ipState').textContent = d.meListed ? '✔ 지금 이 화면을 연 인터넷은 등록되어 있습니다.' : '지금 이 화면을 연 인터넷 주소: ' + (d.me || '알 수 없음') + ' (등록 안 됨)';
    $('#ipState').classList.toggle('on', !!d.meListed);
    $('#ipAdd').disabled = !!d.meListed || !d.me;
    $('#ipList').innerHTML = d.list.map(function (x) {
      return '<li><b>' + esc(x.name) + '</b><code>' + esc(x.ip) + '</code><small>' + esc(x.at) + ' 등록</small><button type="button" class="link del" data-ip="' + esc(x.ip) + '">삭제</button></li>';
    }).join('') || '<li><small>등록한 회사 인터넷이 없습니다.</small></li>';
  }
  function loadStaff() {
    drawStaff();
    api('/api/admin/stats-exclude').then(function (d) { if (d.ok) { drawIps(d); drawNets(d.nets || []); } });
  }
  $('#ipAdd').addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    api('/api/admin/stats-exclude', { method: 'POST', json: { add: 'me', name: $('#ipName').value.trim() } }).then(function (d) { if (d.ok) { $('#ipName').value = ''; drawIps(d); } else btn.disabled = false; });
  });
  $('#ipList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ip]'); if (!b || !confirm('이 인터넷 주소를 목록에서 뺄까요? 이후 이 주소의 방문은 다시 통계에 들어갑니다.')) return;
    api('/api/admin/stats-exclude', { method: 'POST', json: { remove: b.dataset.ip } }).then(function (d) { if (d.ok) drawIps(d); });
  });

  function dNewGo() { openTab('inq'); filter = 'new'; $$('#filters button').forEach(function (x) { x.classList.toggle('on', x.dataset.f === 'new'); }); renderInquiries(); }
  function d3Go() { $('#d3Panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  $('#d3Box').addEventListener('click', d3Go);
  $('#d3Box').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d3Go(); } });
  $('#dNewBox').addEventListener('click', dNewGo);
  $('#dNewBox').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dNewGo(); } });

  /* ================= 공지사항 ================= */
  var notices = [], ntEdit = null;
  function loadNotices() {
    api('/api/admin/notices').then(function (d) { if (d.ok) { notices = d.items; ntRender(); } else $('#ntList').innerHTML = '<p class="empty">' + esc(d.error) + '</p>'; });
  }
  function ntRender() {
    if (!notices.length) { $('#ntList').innerHTML = '<p class="empty">아직 공지가 없습니다. 공지가 없으면 홈페이지에 공지사항 칸이 보이지 않습니다.</p>'; return; }
    $('#ntList').innerHTML = notices.map(function (n) {
      return '<article class="nt' + (n.visible ? '' : ' off') + '"><div class="nt-h">' + (n.pinned ? '<span class="pin">중요</span>' : '') + '<b>' + esc(n.title) + '</b>' + (n.visible ? '' : ' <small>(숨김)</small>') +
        '<time>' + esc(String(n.created_at).slice(0, 10)) + '</time></div>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') +
        '<div class="a"><button type="button" class="link" data-nt="edit" data-id="' + n.id + '">수정</button><button type="button" class="link del" data-nt="del" data-id="' + n.id + '">삭제</button></div></article>';
    }).join('');
  }
  function ntReset() { ntEdit = null; var f = $('#ntForm'); f.reset(); f.visible.checked = true; $('#ntFormTitle').textContent = '새 공지 쓰기'; $('#ntSave').textContent = '공지 올리기'; $('#ntCancel').hidden = true; }
  $('#ntList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-nt]'); if (!b) return;
    var n = notices.filter(function (x) { return x.id === +b.dataset.id; })[0]; if (!n) return;
    if (b.dataset.nt === 'edit') {
      ntEdit = n.id; var f = $('#ntForm');
      f.title.value = n.title; f.body.value = n.body || ''; f.pinned.checked = !!n.pinned; f.visible.checked = !!n.visible;
      $('#ntFormTitle').textContent = '공지 수정'; $('#ntSave').textContent = '수정 내용 저장'; $('#ntCancel').hidden = false;
      f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (confirm('"' + n.title + '" 공지를 삭제할까요?')) {
      api('/api/admin/notices/' + n.id, { method: 'DELETE' }).then(function (d) { if (d.ok) { notices = d.items; ntRender(); if (ntEdit === n.id) ntReset(); } });
    }
  });
  $('#ntCancel').addEventListener('click', ntReset);
  $('#ntForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = $('#ntMsg');
    if (!f.title.value.trim()) { f.title.focus(); return say(msg, '제목을 입력해 주세요.', 'err'); }
    api('/api/admin/notices' + (ntEdit ? '/' + ntEdit : ''), { method: 'POST', json: { title: f.title.value, body: f.body.value, pinned: f.pinned.checked, visible: f.visible.checked } }).then(function (d) {
      if (!d.ok) return say(msg, d.error || '저장 실패', 'err');
      notices = d.items; ntRender(); ntReset(); say(msg, '저장했습니다. 홈페이지에는 30초 안에 반영됩니다.', 'ok');
    });
  });

  /* ================= 자주 묻는 질문 ================= */
  var faqItems = [];
  function faqRender() {
    var box = $('#faqList'); box.innerHTML = '';
    faqItems.forEach(function (x, i) {
      var r = el('div', 'frow', '<span class="no">' + (i + 1) + '</span><div class="ff"><input type="text" maxlength="200" placeholder="질문" aria-label="' + (i + 1) + '번 질문"><textarea rows="3" maxlength="2000" placeholder="답변" aria-label="' + (i + 1) + '번 답변"></textarea></div>' +
        '<div class="sa"><button type="button" data-d="-1" aria-label="위로">▲</button><button type="button" data-d="1" aria-label="아래로">▼</button><button type="button" class="x" aria-label="삭제">×</button></div>');
      var q = $('input', r), a = $('textarea', r); q.value = x.q; a.value = x.a;
      q.addEventListener('input', function () { x.q = q.value; }); a.addEventListener('input', function () { x.a = a.value; });
      $$('button[data-d]', r).forEach(function (b) { b.addEventListener('click', function () { var to = i + +b.dataset.d; if (to < 0 || to >= faqItems.length) return; move(faqItems, i, to); faqRender(); }); });
      $('.x', r).addEventListener('click', function () { if (!x.q && !x.a || confirm('이 질문을 지울까요?')) { faqItems.splice(i, 1); faqRender(); } });
      box.appendChild(r);
    });
  }
  $('#faqAdd').addEventListener('click', function () { faqItems.push({ q: '', a: '' }); faqRender(); $$('#faqList input').pop().focus(); });
  $('#faqSave').addEventListener('click', function () {
    var bad = faqItems.filter(function (x) { return !!x.q.trim() !== !!x.a.trim(); }).length;
    if (bad) return say($('#faqMsg'), '질문과 답변을 둘 다 적거나, 빈 줄은 ×로 지워주세요.', 'err');
    api('/api/admin/settings', { method: 'POST', json: { faq: faqItems } }).then(function (d) {
      if (!d.ok) return say($('#faqMsg'), d.error || '저장 실패', 'err');
      faqItems = d.faq; faqRender(); say($('#faqMsg'), '저장했습니다. 홈페이지에는 30초 안에 반영됩니다.', 'ok');
    });
  });

  /* ================= 회사 정보 ================= */
  function coFill(co) { var f = $('#coForm'); Object.keys(co).forEach(function (k) { if (f.elements[k]) f.elements[k].value = co[k] || ''; }); }
  $('#coForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, co = {};
    $$('input, textarea', f).forEach(function (i) { if (i.name) co[i.name] = i.value; });
    api('/api/admin/settings', { method: 'POST', json: { company: co } }).then(function (d) {
      if (!d.ok) return say($('#coMsg'), d.error || '저장 실패', 'err');
      coFill(d.company); say($('#coMsg'), '저장했습니다. 홈페이지에는 30초 안에 반영됩니다.', 'ok');
    });
  });

  /* ================= 사진 대량 올리기 ================= */
  // 사진 속 촬영 날짜(EXIF) 읽기 → 없으면 파일 이름(20230517_143012) → 폴더(2023/05) → 파일 수정 날짜
  function exifTime(file) {
    if (!/jpe?g$/i.test(file.name) && file.type !== 'image/jpeg') return Promise.resolve(null);
    return file.slice(0, 256 * 1024).arrayBuffer().then(function (buf) {
      var v = new DataView(buf), len = v.byteLength;
      if (len < 4 || v.getUint16(0) !== 0xFFD8) return null;
      var p = 2;
      while (p + 4 < len) {
        var mk = v.getUint16(p), sz = v.getUint16(p + 2);
        if (mk === 0xFFE1 && v.getUint32(p + 4) === 0x45786966) { // "Exif"
          var t = p + 10, le = v.getUint16(t) === 0x4949;
          var u16 = function (o) { return v.getUint16(t + o, le); }, u32 = function (o) { return v.getUint32(t + o, le); };
          var str = function (o, n) { var s = ''; for (var k = 0; k < n && t + o + k < len; k++) { var c = v.getUint8(t + o + k); if (!c) break; s += String.fromCharCode(c); } return s; };
          var readIfd = function (off) {
            var out = {}; if (t + off + 2 > len) return out;
            var n = u16(off);
            for (var k = 0; k < n; k++) {
              var e = off + 2 + k * 12; if (t + e + 12 > len) break;
              var tag = u16(e);
              if (tag === 0x8769) out.exif = u32(e + 8);
              if (tag === 0x9003 || tag === 0x0132) out[tag] = str(u32(e + 8), 19);
            }
            return out;
          };
          var i0 = readIfd(u32(4)), d = i0[0x0132];
          if (i0.exif) { var ie = readIfd(i0.exif); if (ie[0x9003]) d = ie[0x9003]; }
          var m = d && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(d);
          return m && +m[1] > 1990 ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
        }
        if ((mk & 0xFF00) !== 0xFF00 || mk === 0xFFDA) break;
        p += 2 + sz;
      }
      return null;
    }).catch(function () { return null; });
  }
  function guessTime(f) {
    var m = /(20\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?([0-3]\d)[ _-]?([0-2]\d)[-_.:]?([0-5]\d)[-_.:]?([0-5]\d)/.exec(f.name);
    if (m) return { t: new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(), how: 'name' };
    var path = f.webkitRelativePath || '';
    var y = /(?:^|\/)(20\d\d)(?:년)?[\/_ .-]?(0?[1-9]|1[0-2])(?:월)?(?:\/|$)/.exec(path) || /(?:^|\/)(20\d\d)(?:년)?\/(?:[^\/]*?)(0?[1-9]|1[0-2])월?(?:\/|$)/.exec(path);
    var lm = f.lastModified || Date.now();
    if (y) {
      var d = new Date(lm);
      if (d.getFullYear() === +y[1] && d.getMonth() + 1 === +y[2]) return { t: lm, how: 'file' };
      return { t: new Date(+y[1], +y[2] - 1, 15, 12).getTime(), how: 'folder' };
    }
    return { t: lm, how: 'file' };
  }
  function sig(f) { return f.name + '|' + f.size + '|' + f.lastModified; }
  function doneSet() { try { return JSON.parse(localStorage.getItem('gs_bulk_done') || '[]'); } catch (e) { return []; } }
  function markDone(key) { try { var a = doneSet(); a.push(key); localStorage.setItem('gs_bulk_done', JSON.stringify(a.slice(-5000))); } catch (e) {} }
  var bulk = { groups: [], busy: false };
  // 대표 사진을 바꿔도 같은 현장으로 알아보도록 순서와 무관하게 만듦
  function gKey(g) { var ph = g.photos.filter(function (p) { return !p.off; }).map(function (p) { return sig(p.file); }).sort(); return ph.length ? ph[0] + '#' + ph.length : ''; }
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function bulkRead(files, auto) {
    if (bulk.busy) return;
    var list = Array.prototype.filter.call(files, function (f) { return /\.(jpe?g|png|webp)$/i.test(f.name) || /^image\/(jpeg|png|webp)$/.test(f.type); });
    var heic = Array.prototype.filter.call(files, function (f) { return /\.hei[cf]$/i.test(f.name); }).length;
    var msg = $('#bulkMsg');
    if (!list.length) return say(msg, heic ? '아이폰 HEIC 사진은 읽을 수 없습니다. JPG로 바꿔서 올려주세요.' : '사진 파일(JPG·PNG·WEBP)을 찾지 못했습니다.', 'err');
    say(msg, list.length + '장의 촬영 날짜를 읽는 중…');
    var out = [], i = 0;
    (function next() {
      var chunk = list.slice(i, i + 40); i += 40;
      if (!chunk.length) return grouped();
      Promise.all(chunk.map(function (f) {
        return exifTime(f).then(function (t) { var g = t ? { t: t, how: 'exif' } : guessTime(f); out.push({ file: f, t: g.t, how: g.how, off: false }); });
      })).then(function () { say(msg, Math.min(i, list.length) + ' / ' + list.length + '장 읽음…'); setTimeout(next, 0); });
    })();
    function grouped() {
      out.sort(function (a, b) { return a.t - b.t || a.file.name.localeCompare(b.file.name); });
      // 폴더 구조: "9월/풀무원 나또공장/사진.jpg" → 폴더 "9월/풀무원 나또공장"
      var dirOf = function (p) { var r = p.file.webkitRelativePath || ''; var i = r.lastIndexOf('/'); return i > 0 ? r.slice(0, i) : ''; };
      var dirs = {}; out.forEach(function (p) { dirs[dirOf(p)] = 1; });
      var dirList = Object.keys(dirs);
      // 처음 폴더를 골랐을 때 안에 하위 폴더가 있으면 자동으로 "폴더별" 묶기
      if (auto && dirList.length > 1) $('#bulkGap').value = 'folder';
      var mode = $('#bulkGap').value, groups = [];
      var byTime = function (list) {
        var gap = +mode || 4, cur = null, res = [];
        list.forEach(function (p) {
          var newG = !cur || cur.photos.length >= 20 || (gap === 12 ? ymd(p.t) !== ymd(cur.last) : p.t - cur.last > gap * 3600e3);
          if (newG) { cur = { photos: [], cat: '', site: '', spec: '', last: p.t }; res.push(cur); }
          cur.photos.push(p); cur.last = p.t;
        });
        return res;
      };
      if (mode === 'folder' && dirList.length > 1) {
        var depth = function (d) { return d ? d.split('/').length : 0; };
        var minDepth = Math.min.apply(null, dirList.map(depth));
        var buckets = {};
        out.forEach(function (p) { var d = dirOf(p); (buckets[d] = buckets[d] || []).push(p); });
        // 먼저 찍은 폴더부터
        Object.keys(buckets).sort(function (a, b) { return buckets[a][0].t - buckets[b][0].t; }).forEach(function (d) {
          var list = buckets[d];
          if (depth(d) === minDepth) { groups = groups.concat(byTime(list)); return; } // 하위 폴더 없이 바로 들어있는 사진
          var name = d.split('/').pop().replace(/[_]+/g, ' ').trim();
          for (var i = 0; i < list.length; i += 20) {
            var chunk = list.slice(i, i + 20);
            groups.push({ photos: chunk, cat: '', site: '', note: d + (list.length > 20 ? ' (' + (i / 20 + 1) + ')' : ''), spec: '', folder: d, last: chunk[chunk.length - 1].t });
          }
        });
      } else {
        groups = byTime(out);
      }
      var done = doneSet();
      groups.forEach(function (g) { g.done = done.indexOf(gKey(g)) >= 0; });
      bulk.groups = groups;
      var undated = out.filter(function (p) { return p.how === 'file'; }).length;
      var byFolder = groups.filter(function (g) { return g.folder; }).length;
      say(msg, out.length + '장을 ' + groups.length + '개 현장으로 묶었습니다.' + (byFolder ? ' 하위 폴더 ' + byFolder + '개는 폴더 이름을 현장명으로 넣었습니다.' : '') + (undated ? ' (' + undated + '장은 사진 속 촬영 날짜가 없어 파일 날짜로 정렬했습니다)' : '') + (heic ? ' HEIC ' + heic + '장은 제외했습니다.' : ''), 'ok');
      bulkRender();
    }
  }
  function bulkSummary() {
    var live = bulk.groups.filter(function (g) { return !g.done && g.photos.some(function (p) { return !p.off; }); });
    var n = live.reduce(function (a, g) { return a + g.photos.filter(function (p) { return !p.off; }).length; }, 0);
    var miss = live.filter(function (g) { return !g.cat; }).length;
    $('#bulkSum').textContent = '올릴 현장 ' + live.length + '개 · 사진 ' + n + '장' + (miss ? ' · 분류 안 고른 현장 ' + miss + '개' : '');
    $('#bulkTools').hidden = !bulk.groups.length;
  }
  var thumbIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { var im = e.target; if (!im.src) im.src = URL.createObjectURL(im._file); thumbIO.unobserve(im); } });
  }, { rootMargin: '300px' }) : null;
  function bulkRender() {
    var box = $('#bulkGroups'); box.innerHTML = '';
    bulk.groups.forEach(function (g, gi) {
      var live = g.photos.filter(function (p) { return !p.off; });
      var d0 = g.photos[0] ? new Date(g.photos[0].t) : null;
      var c = el('div', 'bg' + (g.done ? ' done' : '') + (!g.cat && !g.done ? ' need' : ''));
      c.innerHTML = '<div class="bg-h"><b>현장 ' + (gi + 1) + '</b>' + (g.folder ? '<span class="fd" title="' + esc(g.folder) + '">📁 ' + esc(g.folder.split('/').pop()) + '</span>' : '') + '<span class="d">' + (d0 ? d0.getFullYear() + '.' + (d0.getMonth() + 1) + '.' + d0.getDate() : '') + ' · 사진 ' + live.length + '장</span>' +
        (g.done ? '<span class="ok">✓ 올림</span>' : '') +
        '<span class="seg cat">' + Object.keys(CATS).map(function (k) { return '<button type="button" data-cat="' + k + '"' + (g.cat === k ? ' class="on"' : '') + '>' + CATS[k].replace(/\(.*\)/, '') + '</button>'; }).join('') + '</span>' +
        '<span class="acts">' + (gi ? '<button type="button" class="link" data-g="merge">위 현장과 합치기</button>' : '') + '<button type="button" class="link del" data-g="drop">이 현장 빼기</button></span></div>' +
        '<div class="bg-f"><input type="text" maxlength="80" placeholder="현장 표기 (홈페이지에 보임 · 예: 경기 김포 · 물류센터)" data-f="site"><input type="text" maxlength="300" placeholder="🔒 내부 메모 (업체명·폴더명)" data-f="note"><input type="text" maxlength="80" placeholder="사양 (예: 2톤 · 3STOP · 양방향)" data-f="spec"><input type="month" data-f="date" aria-label="설치 날짜"></div>' +
        '<div class="bg-p"></div>';
      $('[data-f=site]', c).value = g.site; $('[data-f=note]', c).value = g.note || ''; $('[data-f=spec]', c).value = g.spec;
      g.date = g.date || (d0 ? ymd(g.photos[0].t).slice(0, 7) : '');
      $('[data-f=date]', c).value = g.date;
      $$('.bg-f input', c).forEach(function (i) { i.addEventListener('input', function () { g[i.dataset.f] = i.value; }); });
      $$('.seg.cat button', c).forEach(function (b) { b.addEventListener('click', function () { g.cat = b.dataset.cat; $$('.seg.cat button', c).forEach(function (x) { x.classList.toggle('on', x === b); }); c.classList.remove('need'); bulkSummary(); }); });
      var pBox = $('.bg-p', c);
      g.photos.forEach(function (p, pi) {
        var t = el('div', 'bp' + (p.off ? ' off' : ''));
        var im = document.createElement('img'); im.alt = p.file.name; im._file = p.file; im.title = p.file.name + ' · ' + new Date(p.t).toLocaleString('ko-KR');
        if (thumbIO) thumbIO.observe(im); else im.src = URL.createObjectURL(p.file);
        t.appendChild(im);
        var tg = el('button', 'tg', p.off ? '되살리기' : '빼기'); tg.type = 'button';
        tg.addEventListener('click', function () { p.off = !p.off; bulkRender(); });
        t.appendChild(tg);
        if (pi === 0) t.appendChild(el('span', 'cv', '대표 사진'));
        else { var cv = el('button', 'mkcv', '★ 대표로'); cv.type = 'button'; cv.title = '이 사진을 대표 사진(첫 번째)으로'; cv.addEventListener('click', function () { g.photos.splice(pi, 1); g.photos.unshift(p); p.off = false; bulkRender(); }); t.appendChild(cv); }
        if (pi) { var sp = el('button', 'sp', '✂ 여기서 나누기'); sp.type = 'button'; sp.addEventListener('click', function () { var rest = g.photos.splice(pi); bulk.groups.splice(gi + 1, 0, { photos: rest, cat: g.cat, site: '', spec: '', open: false }); bulkRender(); }); t.appendChild(sp); }
        pBox.appendChild(t);
      });
      $$('[data-g]', c).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.g === 'drop') { if (confirm('현장 ' + (gi + 1) + '(사진 ' + g.photos.length + '장)을 이번에 올리지 않을까요?')) { bulk.groups.splice(gi, 1); bulkRender(); } return; }
          var up = bulk.groups[gi - 1];
          if (up.photos.length + g.photos.length > 20) return alert('한 글에는 사진을 20장까지 넣을 수 있습니다. 필요 없는 사진을 먼저 빼주세요.');
          up.photos = up.photos.concat(g.photos); up.cat = up.cat || g.cat; bulk.groups.splice(gi, 1); bulkRender();
        });
      });
      box.appendChild(c);
    });
    bulkSummary();
  }
  $('#bulkDir').addEventListener('change', function () { bulkRead(this.files, true); this.value = ''; });
  $('#bulkFiles').addEventListener('change', function () { bulkRead(this.files, false); this.value = ''; });
  $('#bulkGap').addEventListener('change', function () {
    if (!bulk.groups.length || bulk.busy) return;
    var all = []; bulk.groups.forEach(function (g) { all = all.concat(g.photos); });
    var files = all.map(function (p) { return p.file; }); bulkRead(files);
  });
  $$('#bulkAllCat button').forEach(function (b) {
    b.addEventListener('click', function () { bulk.groups.forEach(function (g) { if (!g.done) g.cat = b.dataset.cat; }); bulkRender(); });
  });
  $('#bulkGo').addEventListener('click', function () {
    if (bulk.busy) return;
    var todo = bulk.groups.filter(function (g) { return !g.done && g.photos.some(function (p) { return !p.off; }); });
    if (!todo.length) return say($('#bulkMsg'), '올릴 현장이 없습니다.', 'err');
    var miss = todo.filter(function (g) { return !g.cat; });
    if (miss.length) { var i = bulk.groups.indexOf(miss[0]); $$('#bulkGroups .bg')[i].scrollIntoView({ behavior: 'smooth', block: 'center' }); return say($('#bulkMsg'), '분류를 고르지 않은 현장이 ' + miss.length + '개 있습니다. (위의 "모든 묶음 분류 한 번에"로 한꺼번에 고를 수도 있습니다)', 'err'); }
    var bad = todo.filter(function (g) { return g.date && !/^\d{4}-\d{2}$/.test(g.date); });
    if (bad.length) return say($('#bulkMsg'), '설치 날짜는 2023-05 처럼 적어주세요.', 'err');
    if (!confirm(todo.length + '개 현장을 올립니다. 끝날 때까지 이 창을 닫지 마세요.')) return;
    bulk.busy = true; $('#bulkGo').disabled = true;
    var hidden = $('#bulkHidden').checked, k = 0, msg = $('#bulkMsg');
    window.onbeforeunload = function () { return '올리는 중입니다.'; };
    function finish(text, kind) {
      bulk.busy = false; $('#bulkGo').disabled = false; window.onbeforeunload = null;
      say(msg, text, kind); bulkRender(); loaded.cases = 0;
    }
    var nextGroup = function () {
      if (k >= todo.length) return finish(todo.length + '개 현장을 모두 올렸습니다. "설치사례" 탭에서 확인하세요.' + (hidden ? ' 숨김 상태이므로 확인 후 "보이기"를 눌러주세요.' : ''), 'ok');
      var g = todo[k], ph = g.photos.filter(function (p) { return !p.off; }), fd = new FormData(), order = [], j = 0;
      var key = gKey(g);
      (function nextPhoto() {
        if (j >= ph.length) {
          fd.append('title', [CATS[g.cat]].concat(splitTitle(g.spec)).join(' · '));
          fd.append('category', g.cat); fd.append('site', (g.site || '').trim()); fd.append('note', (g.note || '').trim()); fd.append('body', '');
          fd.append('date', g.date || ''); fd.append('order', JSON.stringify(order));
          if (hidden) fd.append('visible', '0');
          say(msg, '현장 ' + (k + 1) + ' / ' + todo.length + ' 올리는 중…');
          return api('/api/admin/cases', { method: 'POST', body: fd }).then(function (d) {
            if (!d.ok) return finish('현장 ' + (bulk.groups.indexOf(g) + 1) + '에서 멈췄습니다: ' + (d.error || '저장 실패') + ' (다시 "모두 올리기"를 누르면 이어서 올립니다)', 'err');
            g.done = true; markDone(key); k++;
            var card = $$('#bulkGroups .bg')[bulk.groups.indexOf(g)]; if (card) { card.classList.add('done'); }
            nextGroup();
          }, function () { finish('연결이 끊겼습니다. 다시 "모두 올리기"를 누르면 이어서 올립니다.', 'err'); });
        }
        say(msg, '현장 ' + (k + 1) + ' / ' + todo.length + ' · 사진 변환 ' + (j + 1) + ' / ' + ph.length);
        var p = ph[j];
        decode(p.file).then(function (bm) {
          var it = newItem(bm, true);
          return toBlob(it, CASE_W, CASE_H).then(function (b) {
            if (bm.close) bm.close();
            fd.append('photos', b, 'p' + j + (b.type === 'image/webp' ? '.webp' : '.jpg')); order.push('n:' + order.length);
          });
        }, function () { /* 읽을 수 없는 사진은 건너뜀 */ }).then(function () { j++; setTimeout(nextPhoto, 0); });
      })();
    };
    wmReady.then(nextGroup);
  });

  /* ================= 시작 ================= */
  if (EMBED) {
    // 업무앱이 보내는 말: 로그인 표(gs-token) · 탭 열기(gs-open) · 그 문의로(gs-focus) · 견적이 된 문의 목록(gs-links) · 옮기기 결과(gs-quote-result)
    //  보낸 곳이 이 화면을 품은 부모일 때만 받음(서버가 부모를 업무앱으로 제한하므로 부모 = 업무앱)
    window.addEventListener('message', function (e) {
      if (e.source !== window.parent) return;
      var m = e.data; if (!m || typeof m !== 'object') return;
      if (m.type === 'gs-token') tokFlush(typeof m.token === 'string' ? m.token : '');
      else if (m.type === 'gs-open' && typeof m.tab === 'string') {
        openTab(m.tab);
        // 업무앱 메뉴를 누를 때마다: 목록이 20초 넘게 묵었으면 새로 받음 (이미 열려 있던 화면에 새 문의가 안 보이던 것 — 2026-12-11 과장)
        if (m.tab === 'inq' && inqAt && Date.now() - inqAt > 20000) loadInquiries();
      }
      else if (m.type === 'gs-focus' && /^\d{1,15}$/.test(String(m.no))) focusInquiry(m.no);
      else if (m.type === 'gs-links' && m.map && typeof m.map === 'object') { links = m.map; if (inquiries.length) renderInquiries(); }
      else if (m.type === 'gs-quote-result') {
        var b = $('#inqList [data-quote="' + (+m.id) + '"]');
        if (b) { b.disabled = false; b.textContent = b.dataset.was || '견적으로 옮기기'; }
        if (m.ok === false && m.error) alert(m.error);
      }
    });
    api('/api/admin/me').then(function (d) { if (d.ok) { showApp(); window.parent.postMessage({ type: 'gs-ready' }, '*'); } else embedBlock(d.error); }).catch(function () { embedBlock(); });
  } else {
    api('/api/admin/me').then(function (d) { if (d.ok) showApp(); else showLogin(); }).catch(showLogin);
  }
})();

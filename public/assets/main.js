/* 거산리프트 홈페이지 동작 */
(function () {
  var GS = window.GS || {};
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* 첫 화면은 항상 맨 위에서 시작.
     (예전에 #contact 같은 주소로 즐겨찾기해 두면 문의하기로 바로 넘어가던 문제)
     다른 페이지에서 특정 위치로 보낼 때는 ?to=cases&cat=fl 처럼 보냄 */
  var params = new URLSearchParams(location.search);
  var TEL = window.GS_TEL || '031-986-5345';
  // 방문 통계 신호는 track.js 가 보냄
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);
  window.scrollTo(0, 0);
  function goTo(id) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    if (a.dataset.cat) setCaseFilter(a.dataset.cat);
    goTo(id);
  });

  /* 맨 위로 버튼 */
  var toTop = $('#toTop');
  if (toTop) {
    var onScroll = function () { toTop.classList.toggle('show', window.scrollY > 700); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }

  /* 관리자 설정(메인 사진·유튜브·예시 숨김)은 한 번만 불러와서 같이 씀 */
  var siteP = window.fetch ? fetch('/api/site').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);

  /* 모바일 메뉴 */
  var nav = $('#nav'), menuBtn = $('#menuBtn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', nav).forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* 메인 슬라이드 (관리자가 올린 사진이 있으면 그걸로 교체) */
  var slider = $('#slider'), slideImgs = [], slideBars = [], slideIdx = 0, slideTimer;
  function slideShow(n) {
    if (!slideImgs.length) return;
    slideIdx = (n + slideImgs.length) % slideImgs.length;
    slideImgs.forEach(function (im, k) { im.classList.toggle('on', k === slideIdx); });
    slideBars.forEach(function (b, k) { b.classList.toggle('on', k === slideIdx); });
    var s = GS.slides && GS.slides[slideIdx];
    if (s) { $('#slTag').textContent = s.tag; $('#slTag').hidden = !s.tag; $('#slTitle').textContent = s.title; }
  }
  function slideStart() { clearInterval(slideTimer); if (!reduce && slideImgs.length > 1) slideTimer = setInterval(function () { slideShow(slideIdx + 1); }, 5000); }
  function slideBind() {
    slideImgs = $$('.slides img', slider); slideBars = $$('.bars button', slider);
    slideBars.forEach(function (b, k) { b.addEventListener('click', function () { slideShow(k); slideStart(); }); });
    slideShow(0); slideStart();
  }
  function slideReplace(list) {
    var box = $('.slides', slider), bars = $('.bars', slider);
    $$('img', box).forEach(function (im) { im.remove(); });
    bars.innerHTML = '';
    list.forEach(function (sl, k) {
      var im = document.createElement('img');
      im.src = sl.img; im.alt = (sl.tag ? sl.tag + ' · ' : '') + sl.title; im.width = 1200; im.height = 1500;
      if (k) im.loading = 'lazy';
      box.insertBefore(im, $('.shade', box));
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (k + 1) + '번째 사진 보기');
      b.appendChild(document.createElement('span')); bars.appendChild(b);
    });
    bars.hidden = list.length < 2; $('.ctrl', slider).hidden = list.length < 2;
    GS.slides = list.map(function (x) { return { tag: x.tag, title: x.title }; });
    slideBind();
  }
  if (slider) {
    $('.prev', slider).addEventListener('click', function () { slideShow(slideIdx - 1); slideStart(); });
    $('.next', slider).addEventListener('click', function () { slideShow(slideIdx + 1); slideStart(); });
    slideBind();
  }

  /* 스크롤 등장 효과 + 숫자 카운터 */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }
  var counters = $$('[data-count]');
  function runCount() {
    if (reduce) return;
    var t0 = performance.now();
    counters.forEach(function (c) { c.textContent = '0'; });
    (function step(t) {
      var k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
      counters.forEach(function (c) { c.textContent = Math.round(+c.dataset.count * e); });
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  var stats = $('#stats');
  if (stats && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { runCount(); so.disconnect(); }
    }, { threshold: 0.4 });
    so.observe(stats);
  }

  /* 안전검사 12개 항목 */
  var items = GS.items || [], dots = $$('.dot'), rows = $$('#stdList button'), k = 0, tour;
  function pick(n) {
    k = n;
    var it = items[n];
    $('#stdNo').textContent = it.no;
    $('#stdT').textContent = it.t;
    $('#stdS').textContent = it.spec;
    $('#stdD').textContent = it.d;
    var ph = $('#stdPh');
    if (ph) {
      ph.hidden = !it.img;
      if (it.img) { $('#stdImg').src = it.img; $('#stdImg').alt = it.cap || it.t; $('#stdCap').textContent = '실제 설치 사진 · ' + (it.cap || it.t); }
    }
    dots.forEach(function (d, j) { d.classList.toggle('on', j === n); });
    $$('.diagram .ld, .diagram .tg').forEach(function (e) { e.classList.toggle('on', +e.getAttribute('data-i') === n); });
    rows.forEach(function (r, j) { r.classList.toggle('on', j === n); r.setAttribute('aria-pressed', j === n ? 'true' : 'false'); });
  }
  if (items.length) {
    dots.concat(rows).forEach(function (b) {
      b.addEventListener('click', function () { clearInterval(tour); pick(+b.dataset.i); });
    });
    var safety = $('#safety');
    if (!reduce && safety && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        clearInterval(tour);
        if (es[0].isIntersecting && !safety.dataset.touched) {
          tour = setInterval(function () { pick((k + 1) % items.length); }, 3500);
        }
      }, { threshold: 0.3 }).observe(safety);
      dots.concat(rows).forEach(function (b) { b.addEventListener('click', function () { safety.dataset.touched = '1'; }); });
    }
  }

  /* 공정 카드: 사진 여러 장을 천천히 넘김 (마우스를 올리면 멈춤) */
  $$('.mslide').forEach(function (box) {
    var ims = $$('img', box), dots = $$('.ms-dots button', box), cap = $('.ms-cap', box), i = 0, timer, hover = false;
    if (ims.length < 2) return;
    function show(n) {
      i = (n + ims.length) % ims.length;
      ims.forEach(function (im, k) { im.classList.toggle('on', k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      if (cap) cap.textContent = ims[i].getAttribute('data-cap');
    }
    dots.forEach(function (d, k) { d.addEventListener('click', function (e) { e.stopPropagation(); show(k); }); });
    box.addEventListener('mouseenter', function () { hover = true; });
    box.addEventListener('mouseleave', function () { hover = false; });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        clearInterval(timer);
        if (es[0].isIntersecting) timer = setInterval(function () { if (!hover) show(i + 1); }, 3200 + Math.random() * 800);
      }, { threshold: 0.3 }).observe(box);
    }
  });

  /* ================= 설치사례: 분류 탭 + 가로 목록 (카드를 누르면 사례 상세로) ================= */
  var CATS = window.GS_CATS || {};
  var EMPTY_MSG = { all: '아직 등록된 설치사례가 없습니다.', fl: '화물용 리프트 설치사례를 준비 중입니다.', tl: '테이블 리프트 설치사례를 준비 중입니다.', st: '스태커 설치사례를 준비 중입니다. 문의 주시면 사례 사진을 보내드립니다.' };
  var GO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var track = $('#track'), allCases = [], caseFilter = 'all', posts = [], casesReady = false, caseCounts = {};

  function caseCard(c) {
    // 카드를 누르면 간이 창 없이 바로 그 사례 상세 화면으로 (2026-12-01 과장 요청)
    var b = document.createElement('a');
    b.className = 'case'; b.href = c.href;
    b.setAttribute('aria-label', c.title + ' 자세히 보기');
    var z = document.createElement('div'); z.className = 'zoom';
    var im = document.createElement('img'); im.src = c.photos[0]; im.alt = c.alt || c.title; im.loading = 'lazy'; im.width = 900; im.height = 1200; im.draggable = false;
    z.appendChild(im);
    z.insertAdjacentHTML('beforeend', '<span class="exp">' + GO + '</span>');
    if (c.date) { var dt = document.createElement('span'); dt.className = 'when'; dt.textContent = c.date + ' 설치'; z.appendChild(dt); }
    var t = document.createElement('b'); t.textContent = c.title;
    var sm = document.createElement('small'); sm.textContent = [CATS[c.cat], c.site].filter(Boolean).join(' · ');
    b.appendChild(z); b.appendChild(t); b.appendChild(sm);
    return b;
  }
  function renderCases() {
    if (!track) return;
    posts = allCases.filter(function (c) { return caseFilter === 'all' || c.cat === caseFilter; });
    track.innerHTML = '';
    if (!posts.length) {
      var p = document.createElement('p'); p.className = 'case-empty'; p.textContent = EMPTY_MSG[caseFilter] || EMPTY_MSG.all;
      track.appendChild(p);
    }
    posts.forEach(function (c) { track.appendChild(caseCard(c)); });
    track.scrollLeft = 0;
    $$('#caseTabs button').forEach(function (t) {
      var cat = t.dataset.cat, on = cat === caseFilter;
      t.classList.toggle('on', on); t.setAttribute('aria-selected', on);
      $('i', t).textContent = caseCounts[cat] || 0;
    });
    // 이 분류에 첫 화면에 못 보여준 사례가 더 있으면 끝에 "전체 보기" 칸
    var more = (caseCounts[caseFilter] || 0) - posts.length;
    if (posts.length && more > 0) {
      var a = document.createElement('a'); a.className = 'case case-more'; a.href = '/cases.html' + (caseFilter === 'all' ? '' : '?cat=' + caseFilter);
      a.innerHTML = '<span class="cm-in"><b>+' + more + '</b>개 사례 더 보기<span class="arr">→</span></span>';
      track.appendChild(a);
    }
    window.requestAnimationFrame(function () { track.dispatchEvent(new Event('scroll')); });   // 휴대폰 아래 막대(1 / n) 다시 맞춤
    var all = $('#caseAll'); if (all) all.href = '/cases.html' + (caseFilter === 'all' ? '' : '?cat=' + caseFilter);
  }
  function setCaseFilter(cat) {
    caseFilter = CATS[cat] ? cat : 'all';
    if (casesReady) renderCases();
  }
  $$('#caseTabs button').forEach(function (t) { t.addEventListener('click', function () { setCaseFilter(t.dataset.cat); }); });
  function scrollCases(dir) { if (track) track.scrollBy({ left: dir * 276, behavior: reduce ? 'auto' : 'smooth' }); }
  if ($('#casePrev')) $('#casePrev').addEventListener('click', function () { scrollCases(-1); });
  if ($('#caseNext')) $('#caseNext').addEventListener('click', function () { scrollCases(1); });

  // 관리자가 올린 사례(맨 앞) + 기본 예시
  if (track) {
    var casesP = window.fetch ? fetch('/api/cases?home=1&per=6').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
    Promise.all([casesP, siteP]).then(function (r) {
      var mine = (r[0] && r[0].ok ? r[0].items : []).map(function (c) {
        return { cat: c.cat, title: c.title, site: c.site, body: c.body, date: c.date || '', photos: c.photos, href: '/case.html?id=' + c.id };
      });
      var hide = r[1] && r[1].hideSamples;
      var samples = hide ? [] : (window.GS_SAMPLE || []).map(function (c) {
        return { cat: c.cat, title: c.title, site: c.site || '', body: c.body || '', alt: c.alt, photos: c.photos || [c.img], href: '/case.html?s=' + c.id };
      });
      allCases = mine.concat(samples);
      // 가장 최근 설치 연·월 (올린 사례 중 설치 날짜가 있는 것만)
      var latest = mine.map(function (c) { return c.date; }).filter(Boolean).sort().pop();
      var le = $('#caseLatest');
      if (le && latest) { le.innerHTML = '<i></i>가장 최근 설치 <b>' + latest.replace(/^(\d{4})\.0?(\d{1,2})$/, '$1년 $2월') + '</b>'; le.hidden = false; }
      var sc = (r[0] && r[0].counts) || {};
      // 첫 화면(히어로) '설치사례 N건 · 가장 최근 설치' 줄 — 같은 자료를 같이 씀 (DB 읽기 추가 없음)
      // 실제 설치 현장 수만 (맨 뒤로 보낸 공장 제품 사진은 뺌 — 서버 counts.sites)
      var total = typeof sc.sites === 'number' ? sc.sites : Object.keys(CATS).reduce(function (n, c) { return n + (sc[c] || 0); }, 0);
      var hc = $('#heroCnt'), hl = $('#heroLatest'), ht = $('#heroThumbs');
      if (hc && total) hc.textContent = '설치 현장 ' + total.toLocaleString('ko-KR') + '곳 사진';
      if (hl && latest) hl.textContent = '최근 설치 ' + latest.replace(/^(\d{4})\.0?(\d{1,2})$/, '$1년 $2월');
      if (ht) mine.slice(0, 3).forEach(function (c) { if (!c.photos || !c.photos[0]) return; var im = document.createElement('img'); im.src = c.photos[0]; im.alt = ''; im.width = 46; im.height = 46; im.decoding = 'async'; ht.appendChild(im); });
      caseCounts = { all: 0 };
      Object.keys(CATS).forEach(function (c) {
        caseCounts[c] = (sc[c] || 0) + samples.filter(function (x) { return x.cat === c; }).length;
        caseCounts.all += caseCounts[c];
      });
      casesReady = true;
      if (params.get('cat')) caseFilter = CATS[params.get('cat')] ? params.get('cat') : 'all';
      renderCases();
      if (params.get('to') === 'cases') goTo('cases');
    });
  }

  /* ================= 설치 옵션: 사진 크게 보기 (자연스럽게 커지고, 옆으로 넘기기) =================
     카드마다 사진 여러 장을 넣으려면 <article class="opt" data-more='[{"src":"assets/img/xx.webp","cap":"설명"}]'> */
  var gv = $('#gview'), opts = $$('.bento .opt'), gvState = null, gvLast = null, optCache = [];
  // 사진 미리 받아 두기 (넘길 때 멈칫하지 않게): 주소 → 디코딩 끝난 약속
  var pre = {};
  function preload(src) {
    if (!pre[src]) {
      var im = new Image(); im.decoding = 'async'; im.src = src;
      pre[src] = (im.decode ? im.decode() : new Promise(function (ok) { im.onload = ok; })).then(function () { return true; }, function () { return false; });
    }
    return pre[src];
  }
  function optOf(ci) { ci = (ci + opts.length) % opts.length; return optCache[ci] || (optCache[ci] = optData(opts[ci])); }
  function preloadAround(ci, pi) {
    var d = optOf(ci);
    [pi + 1, pi - 1, pi + 2].forEach(function (k) { if (k >= 0 && k < d.photos.length) preload(d.photos[k].src); });
    preload(optOf(ci + 1).photos[0].src); preload(optOf(ci - 1).photos[optOf(ci - 1).photos.length - 1].src);
  }
  function optData(card) {
    var im = $('img', card), list = [{ src: im.getAttribute('src'), alt: im.alt, cap: '' }];
    try { (JSON.parse(card.getAttribute('data-more') || '[]') || []).forEach(function (x) { list.push({ src: x.src, alt: x.cap || im.alt, cap: x.cap || '' }); }); } catch (e) {}
    return { photos: list, title: $('h3', card).textContent, text: $('.cap p', card).textContent, tags: $$('.tags span', card).map(function (t) { return t.textContent; }) };
  }
  function flip(img, from, back, done) {
    if (reduce || !from || !img.complete || !img.naturalWidth) { if (done) done(); return; }
    var to = img.getBoundingClientRect();
    if (!to.width) { if (done) done(); return; }
    var t = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + (from.width / to.width) + ',' + (from.height / to.height) + ')';
    img.style.transformOrigin = '0 0';
    if (back) {
      img.style.transition = 'transform .32s cubic-bezier(.4,0,.2,1)'; img.style.transform = t;
    } else {
      img.style.transition = 'none'; img.style.transform = t;
      img.getBoundingClientRect();
      img.style.transition = 'transform .42s cubic-bezier(.2,.8,.2,1)'; img.style.transform = 'none';
    }
    setTimeout(function () { img.style.transition = ''; if (!back) img.style.transform = ''; if (done) done(); }, back ? 330 : 440);
  }
  function gvShow(ci, pi, dir) {
    ci = (ci + opts.length) % opts.length;
    var d = optOf(ci); pi = (pi + d.photos.length) % d.photos.length;
    gvState = { ci: ci, pi: pi, d: d };
    var ph = d.photos[pi], img = $('#gvImg'), token = gvState;
    // 다음 사진이 준비되면 바꿔 끼움 (그 사이 더 넘겼으면 무시)
    var swap = function () {
      if (gvState !== token) return;
      img.classList.remove('in-l', 'in-r', 'wait');
      img.src = ph.src; img.alt = ph.alt;
      if (dir && !reduce) { void img.offsetWidth; img.classList.add(dir > 0 ? 'in-r' : 'in-l'); }
    };
    if (!dir) swap();
    else { img.classList.add('wait'); preload(ph.src).then(swap); }
    preloadAround(ci, pi);
    $('#gvTitle').textContent = d.title;
    $('#gvText').textContent = ph.cap ? ph.cap : d.text;
    $('#gvTags').innerHTML = ''; d.tags.forEach(function (t) { var sp = document.createElement('span'); sp.textContent = t; $('#gvTags').appendChild(sp); });
    $('#gvCount').textContent = d.photos.length > 1 ? (pi + 1) + ' / ' + d.photos.length : '';
    $('#gvCount').hidden = d.photos.length < 2;
    var dots = $('#gvDots');
    if (!dots.children.length) opts.forEach(function (c, k) {
      var b = document.createElement('button'); b.type = 'button';
      b.setAttribute('aria-label', (k + 1) + '번째 옵션: ' + $('h3', c).textContent);
      b.addEventListener('click', function () { gvShow(k, 0, k > gvState.ci ? 1 : -1); });
      dots.appendChild(b);
    });
    Array.prototype.forEach.call(dots.children, function (b, k) { b.classList.toggle('on', k === ci); });
  }
  function gvStep(dir) {
    var st = gvState, np = st.pi + dir;
    if (np >= 0 && np < st.d.photos.length) return gvShow(st.ci, np, dir);
    var nc = st.ci + dir;
    gvShow(nc, dir > 0 ? 0 : optOf(nc).photos.length - 1, dir);
  }
  function gvOpen(ci) {
    gvLast = document.activeElement;
    var from = $('img', opts[ci]).getBoundingClientRect();
    gvShow(ci, 0, 0);
    gv.hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('gv-on');
    requestAnimationFrame(function () { gv.classList.add('open'); flip($('#gvImg'), from, false); });
    $('.gv-close', gv).focus();
  }
  function gvClose() {
    var card = gvState && opts[gvState.ci], img = $('#gvImg');
    var r = card && $('img', card).getBoundingClientRect();
    var visible = r && r.bottom > 0 && r.top < window.innerHeight && gvState.pi === 0;
    gv.classList.remove('open');
    flip(img, visible ? r : null, true, function () { gv.hidden = true; img.style.transform = ''; document.body.style.overflow = ''; document.body.classList.remove('gv-on'); if (gvLast) gvLast.focus({ preventScroll: true }); });
  }
  if (gv && opts.length) {
    opts.forEach(function (card, k) {
      // 마우스를 올리거나 손가락을 대면 그 카드의 사진을 미리 받아 둠
      var warm = function () { optOf(k).photos.slice(0, 3).forEach(function (x) { preload(x.src); }); };
      card.addEventListener('pointerenter', warm, { once: true });
      card.addEventListener('touchstart', warm, { once: true, passive: true });
      card.addEventListener('click', function () { gvOpen(k); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gvOpen(k); } });
    });
    $$('[data-gclose]', gv).forEach(function (b) { b.addEventListener('click', gvClose); });
    $('#gvPrev').addEventListener('click', function () { gvStep(-1); });
    $('#gvNext').addEventListener('click', function () { gvStep(1); });
    gv.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') gvClose();
      if (e.key === 'ArrowLeft') gvStep(-1);
      if (e.key === 'ArrowRight') gvStep(1);
    });
    var gsx = null, gsy = null;
    gv.addEventListener('touchstart', function (e) { gsx = e.touches[0].clientX; gsy = e.touches[0].clientY; }, { passive: true });
    gv.addEventListener('touchend', function (e) {
      if (gsx == null) return;
      var dx = e.changedTouches[0].clientX - gsx, dy = e.changedTouches[0].clientY - gsy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) gvStep(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) gvClose(); // 아래로 쓸어내리면 닫기
      gsx = null;
    });
  }

  /* 설치 옵션 더 보기 */
  var optMore = $('#optMore');
  if (optMore) {
    optMore.addEventListener('click', function () {
      var open = !document.querySelector('.bento').classList.contains('show-all');
      document.querySelector('.bento').classList.toggle('show-all', open);
      optMore.setAttribute('aria-expanded', open);
      optMore.innerHTML = open ? '접기 <span aria-hidden="true">↑</span>' : '설치 옵션 8가지 더 보기 <span aria-hidden="true">↓</span>';
      if (open) $$('.opt-x').forEach(function (c) { c.classList.add('in'); });
      else document.getElementById('options').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ===== 2026-11-11 휴대폰 첫 화면 줄이기 ===== */
  // 옆으로 넘기기 줄 아래에 '옆으로 넘겨 보기 · 1 / N' (휴대폰에서만 보임 — CSS)
  // 2026-12-01: 첫 화면 설치사례 줄(#track)도 같은 막대를 씀 → 함수로 뺌. 카드 한 칸 폭은 카드 사이 간격(12·16px)까지 실제 위치로 잼
  var swipeBar = function (row) {
    var items = function () { return Array.prototype.filter.call(row.children, function (c) { return c.offsetWidth > 0; }); };
    var stepOf = function (list) { return list.length > 1 && list[1].offsetLeft > list[0].offsetLeft ? list[1].offsetLeft - list[0].offsetLeft : list[0].offsetWidth + 12; };
    var hint = document.createElement('div'); hint.className = 'swipe-hint'; hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<span>← 옆으로 넘겨 보기</span><span class="sh-bar"><i></i></span><span class="sh-n"></span>';
    row.parentNode.insertBefore(hint, row.nextSibling);
    var bar = $('.sh-bar i', hint), track = $('.sh-bar', hint), num = $('.sh-n', hint);
    var dragging = false;
    // 막대 위치: 진한 부분 폭 = 1/n, 위치는 transform으로(다시 배치 계산 없이 부드럽게)
    var place = function (f, n) { bar.style.width = (100 / n) + '%'; bar.style.transform = 'translateX(' + (f * (n - 1) * 100) + '%)'; };
    var upd = function () {
      var list = items(), n = list.length; if (!n) return;
      var w = stepOf(list), i = Math.min(n, Math.round(row.scrollLeft / w) + 1);
      var max = row.scrollWidth - row.clientWidth, f = max > 0 ? Math.min(1, Math.max(0, row.scrollLeft / max)) : 0;
      num.textContent = i + ' / ' + n;
      if (!dragging) place(f, n);   // 끄는 동안에는 손가락이 막대를 정함
    };
    var updQ = false;
    row.addEventListener('scroll', function () { if (updQ) return; updQ = true; window.requestAnimationFrame(function () { updQ = false; upd(); }); }, { passive: true });
    window.addEventListener('resize', upd); setTimeout(upd, 300);
    // 막대를 눌러 끌기 (2026-11-13 고침): 진한 부분이 손가락을 그대로 따라감(휴대폰 스크롤 막대처럼).
    // 예전 '손가락 속도에 따라 2~24배'는 조금만 빨라도 크게 뛰어 뚝뚝 끊겨 보였음.
    // 빈 곳을 누르면 그 자리로 옮긴 뒤 이어서 끌 수 있음. 화면 그리기는 한 프레임에 한 번. 놓으면 가까운 카드에 맞춤
    var grab = 0, wantF = -1, frameQ = false, lastX = 0, lastT = 0, vel = 0;
    var geo = function () {
      var tr = track.getBoundingClientRect(), n = Math.max(1, items().length), tw = tr.width / n;
      return { left: tr.left, room: Math.max(1, tr.width - tw), tw: tw, n: n };
    };
    var apply = function () {
      frameQ = false; if (wantF < 0) return;
      var n = Math.max(1, items().length);
      place(wantF, n);
      row.scrollLeft = wantF * (row.scrollWidth - row.clientWidth);
    };
    var follow = function (x) {
      var g = geo();
      wantF = Math.min(1, Math.max(0, (x - grab - g.left) / g.room));
      if (!frameQ) { frameQ = true; window.requestAnimationFrame(apply); }
    };
    hint.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      dragging = true; hint.classList.add('drag');
      row.style.scrollSnapType = 'none'; row.style.scrollBehavior = 'auto';
      var br = bar.getBoundingClientRect(), g = geo();
      // 진한 부분을 잡으면 잡은 자리 그대로, 빈 곳이면 그 자리가 가운데 오도록
      grab = (e.clientX >= br.left - 6 && e.clientX <= br.right + 6) ? e.clientX - br.left : g.tw / 2;
      lastX = e.clientX; lastT = e.timeStamp || Date.now(); vel = 0;
      follow(e.clientX);
      try { hint.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    });
    hint.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var t = e.timeStamp || Date.now();
      vel = vel * 0.5 + ((e.clientX - lastX) / Math.max(1, t - lastT)) * 0.5;   // 놓을 때 튕긴 방향을 보려고만 씀
      lastX = e.clientX; lastT = t;
      follow(e.clientX); e.preventDefault();
    });
    var stop = function () {
      if (!dragging) return;
      if (frameQ) apply();   // 톡 누르고 바로 뗀 경우 등: 아직 안 그린 움직임을 먼저 반영
      dragging = false; hint.classList.remove('drag'); wantF = -1;
      var list = items(); if (!list.length) return;
      var w = stepOf(list), x = row.scrollLeft / w, i = Math.round(x);
      // 빠르게 밀고 놓으면 민 방향의 다음 카드로
      if (Math.abs(vel) > 0.6) i = vel > 0 ? Math.ceil(x) : Math.floor(x);
      i = Math.max(0, Math.min(list.length - 1, i));
      row.style.scrollBehavior = ''; row.scrollTo({ left: i * w, behavior: 'smooth' });
      setTimeout(function () { row.style.scrollSnapType = ''; }, 450);
    };
    hint.addEventListener('pointerup', stop); hint.addEventListener('pointercancel', stop); hint.addEventListener('lostpointercapture', stop);
  };
  $$('.mswipe').forEach(swipeBar);
  if (track) swipeBar(track);
  // 접기: 휴대폰에서만 접혀 보임 (글은 HTML에 그대로 — 검색 노출 유지)
  $$('.mfold, .mclamp').forEach(function (box) {
    var label = box.dataset.more || '더 보기';
    box.classList.add('folded');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mfold-btn'; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = label + ' <span aria-hidden="true">▾</span>';
    b.addEventListener('click', function () {
      var open = box.classList.toggle('folded') === false;
      b.setAttribute('aria-expanded', open);
      b.innerHTML = open ? '접기 <span aria-hidden="true">▴</span>' : label + ' <span aria-hidden="true">▾</span>';
      if (open) { box.classList.add('in'); $$('.rv', box).forEach(function (r) { r.classList.add('in'); }); }
    });
    box.parentNode.insertBefore(b, box.nextSibling);
  });
  // 견적 양식: 사양은 '정지 층수'만 밖에, 나머지는 '리프트 사양 자세히 적기'로 펼침 (휴대폰만 접힘 — CSS)
  var specT = $('#specToggle'), specM = $('#specMore');
  if (specT && specM) specT.addEventListener('click', function () {
    var open = specM.classList.toggle('open');
    specT.setAttribute('aria-expanded', open);
  });
  // 아래 고정 바로가기 줄: 지금 보고 있는 구역 표시
  var mlinks = $$('.mbar a[data-sec]');
  if (mlinks.length && 'IntersectionObserver' in window) {
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        mlinks.forEach(function (a) { a.classList.toggle('cur', a.dataset.sec === e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    mlinks.forEach(function (a) { var el = document.getElementById(a.dataset.sec); if (el) mio.observe(el); });
  }

  /* 교체 전후 비교 막대 */
  var cmp = $('#compare');
  if (cmp) {
    var rng = $('input', cmp), dragging = false;
    var setP = function (v) { v = Math.max(0, Math.min(100, v)); cmp.style.setProperty('--p', v + '%'); rng.value = v; };
    var at = function (e) { var r = cmp.getBoundingClientRect(); setP(Math.round((e.clientX - r.left) / r.width * 100)); };
    rng.addEventListener('input', function () { setP(+rng.value); }); // 키보드 ← →
    cmp.addEventListener('pointerdown', function (e) { dragging = true; cmp.setPointerCapture(e.pointerId); at(e); });
    cmp.addEventListener('pointermove', function (e) { if (dragging) at(e); });
    cmp.addEventListener('pointerup', function () { dragging = false; });
    cmp.addEventListener('pointercancel', function () { dragging = false; });
  }

  /* 다른 페이지에서 ?to=contact&product=fl 로 오면 문의하기로 이동 + 제품 미리 선택 */
  if (params.get('to') && params.get('to') !== 'cases') {
    var want = params.get('to'), prod = CATS[params.get('product')];
    window.addEventListener('load', function () {
      if (want === 'contact' && prod) {
        var sel = $('#form select[name=product]');
        if (sel) $$('option', sel).forEach(function (o) { if (o.textContent.replace(/\s/g, '').indexOf(prod.replace(/\s/g, '').slice(0, 5)) === 0) sel.value = o.value || o.textContent; });
      }
      goTo(want);
      // 위쪽 설치사례 사진이 늦게 들어오며 화면이 밀리면 목표가 아래로 내려감 → 손님이 직접 움직이지 않았을 때만 두 번 다시 맞춤
      var moved = false, stop = function () { moved = true; };
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
      [900, 2000].forEach(function (ms) {
        setTimeout(function () {
          var el = document.getElementById(want);
          if (!el || moved) return;
          var top = el.getBoundingClientRect().top;
          if (top > 120 || top < -20) el.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, ms);
      });
    });
  }

  /* 유튜브: 누를 때만 불러오기. 관리자가 정한 영상이 있으면 그 영상들, 없으면 채널 최신 영상 */
  var yt = $('#yt');
  function ytPlay(src) {
    var f = document.createElement('iframe');
    f.src = src; f.title = '거산리프트 유튜브 영상';
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    yt.innerHTML = ''; yt.appendChild(f);
  }
  function ytPoster(v) {
    yt.innerHTML = '';
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (v.title || '유튜브 영상') + ' 재생');
    var im = document.createElement('img'); im.className = 'poster'; im.alt = ''; im.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    b.appendChild(im);
    b.insertAdjacentHTML('beforeend', '<svg width="72" height="72" viewBox="0 0 64 64" aria-hidden="true" style="position:relative"><circle cx="32" cy="32" r="31" fill="rgba(6,38,86,.6)" stroke="#fff" stroke-width="2"/><path d="M26 21 L45 32 L26 43 Z" fill="#fff"/></svg>');
    var l = document.createElement('span'); l.className = 'lbl'; l.textContent = v.title || '영상 재생'; b.appendChild(l);
    b.addEventListener('click', function () { ytPlay('https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0'); });
    yt.appendChild(b);
  }
  function ytList(videos) {
    ytPoster(videos[0]);
    var more = $('#ytMore'); more.innerHTML = ''; more.hidden = videos.length < 2;
    if (videos.length < 2) return;
    videos.forEach(function (v, k) {
      var b = document.createElement('button'); b.type = 'button'; if (!k) b.className = 'on';
      var im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg'; im.alt = ''; im.loading = 'lazy';
      var t = document.createElement('span'); t.textContent = v.title || (k + 1) + '번째 영상';
      b.appendChild(im); b.appendChild(t);
      b.addEventListener('click', function () {
        $$('button', more).forEach(function (x) { x.classList.toggle('on', x === b); });
        ytPlay('https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0');
      });
      more.appendChild(b);
    });
  }
  if (yt && GS.uploads) {
    $('button', yt).addEventListener('click', function () {
      ytPlay('https://www.youtube-nocookie.com/embed/videoseries?list=' + GS.uploads + '&autoplay=1');
    });
  }

  /* 관리자 설정 불러오기: 메인 사진, 유튜브 영상 */
  if (window.fetch) {
    siteP.then(function (d) {
      if (!d || !d.ok) return;
      if (slider && d.slides && d.slides.length) slideReplace(d.slides);
      if (yt && d.videos && d.videos.length) ytList(d.videos);
    }).catch(function () {});
  }

  /* 문의 폼: 사양 + 현장 사진(브라우저에서 줄여서) → 서버 저장 + 메일 알림 */
  var form = $('#form');
  if (form) {
    var btn = $('#formBtn'), msg = $('#formMsg'), shots = [], MAX_SHOTS = 5;
    function say(text, kind) { msg.textContent = text; msg.className = 'form-msg full ' + (kind || ''); }
    function mark(name) {
      $$('.invalid', form).forEach(function (el) { el.classList.remove('invalid'); });
      var el = name && form.elements[name];
      if (el && el.classList) { el.classList.add('invalid'); el.focus(); }
    }
    // 사진을 긴 변 1600px JPEG로 줄임 (휴대폰 원본 4~8MB → 300KB 안팎)
    function shrink(file) {
      return new Promise(function (ok, no) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () {
          var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob(function (b) { b ? ok({ blob: b, url: URL.createObjectURL(b) }) : no(); }, 'image/jpeg', 0.82);
        };
        im.onerror = function () { URL.revokeObjectURL(url); no(); };
        im.src = url;
      });
    }
    var upList = $('#upList'), upDrop = $('#upDrop');
    function drawShots() {
      upList.innerHTML = '';
      shots.forEach(function (sh, i) {
        var d = document.createElement('div'); d.className = 'up-item';
        var im = document.createElement('img'); im.src = sh.url; im.alt = '첨부 사진 ' + (i + 1);
        var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', (i + 1) + '번째 사진 빼기');
        x.addEventListener('click', function () { URL.revokeObjectURL(sh.url); shots.splice(i, 1); drawShots(); });
        d.appendChild(im); d.appendChild(x); upList.appendChild(d);
      });
    }
    function addShots(files) {
      var list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name); });
      if (shots.length + list.length > MAX_SHOTS) say('사진은 ' + MAX_SHOTS + '장까지 보낼 수 있어 앞의 ' + (MAX_SHOTS - shots.length) + '장만 넣었습니다.', 'err');
      list = list.slice(0, Math.max(0, MAX_SHOTS - shots.length));
      Promise.all(list.map(function (f) { return shrink(f).catch(function () { return null; }); })).then(function (r) {
        var bad = r.filter(function (x) { return !x; }).length;
        shots = shots.concat(r.filter(Boolean)); drawShots();
        if (bad) say(bad + '장은 읽을 수 없는 형식입니다. (아이폰은 설정 > 카메라 > 포맷 > "높은 호환성"으로 찍거나 JPG로 저장 후 올려주세요)', 'err');
      });
    }
    if (upDrop) {
      var upPick = $('input', upDrop);
      upPick.addEventListener('change', function () { addShots(upPick.files); upPick.value = ''; });
      ['dragenter', 'dragover'].forEach(function (t) { upDrop.addEventListener(t, function (e) { e.preventDefault(); upDrop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (t) { upDrop.addEventListener(t, function (e) { e.preventDefault(); upDrop.classList.remove('over'); }); });
      upDrop.addEventListener('drop', function (e) { addShots(e.dataTransfer.files); });
    }
    // 연락처: 숫자만 받아서 010-1234-5678 모양으로 자동 하이픈
    function fmtPhone(v) {
      var d = v.replace(/[^0-9]/g, '');
      if (/^02/.test(d)) { d = d.slice(0, 10); return d.length < 3 ? d : d.length < 6 ? d.slice(0, 2) + '-' + d.slice(2) : d.length < 10 ? d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5) : d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6); }
      if (/^1[5-9]/.test(d)) { d = d.slice(0, 8); return d.length < 5 ? d : d.slice(0, 4) + '-' + d.slice(4); }
      if (/^050/.test(d)) { d = d.slice(0, 12); return d.length < 5 ? d : d.length < 8 ? d.slice(0, 4) + '-' + d.slice(4) : d.length < 12 ? d.slice(0, 4) + '-' + d.slice(4, 7) + '-' + d.slice(7) : d.slice(0, 4) + '-' + d.slice(4, 8) + '-' + d.slice(8); }
      d = d.slice(0, 11);
      return d.length < 4 ? d : d.length < 7 ? d.slice(0, 3) + '-' + d.slice(3) : d.length < 11 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    }
    var PHONE_OK = /^(0\d{1,3}-\d{3,4}-\d{4}|1[5-9]\d{2}-\d{4})$/;
    var phoneIn = form.elements.phone;
    phoneIn.addEventListener('input', function () { var v = fmtPhone(phoneIn.value); if (v !== phoneIn.value) phoneIn.value = v; });
    // 설치 준비 상태: 실내·외부를 고르면 '피트' 질문, 실내일 때는 '윗층 바닥 구멍(천공)'도 보여 줌 (숨긴 질문은 값도 비움)
    var placeSel = form.elements.place, indoorSet = $('#indoorSet'), holeQ = $('#holeQ');
    function syncIndoor() {
      var v = placeSel ? placeSel.value : '', inside = v === '건물 실내', any = inside || v === '건물 외부';
      if (indoorSet) indoorSet.hidden = !any;
      if (holeQ) holeQ.hidden = !inside;
      if (!inside && form.elements.hole) form.elements.hole.value = '';
      if (!any && form.elements.pit) form.elements.pit.value = '';
    }
    if (placeSel) { placeSel.addEventListener('change', syncIndoor); syncIndoor(); }
    // 출입방향 그림: 고른 칸 표시 (오래된 브라우저용 — 새 브라우저는 CSS :has로도 표시)
    function syncDir() { $$('.dir-opt', form).forEach(function (o) { o.classList.toggle('on', $('input', o).checked); }); }
    $$('.dir-opt input', form).forEach(function (i) { i.addEventListener('change', syncDir); }); syncDir();
    if (form.elements.travel) form.elements.travel.addEventListener('input', function () { var t = this; var v = t.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); if (v !== t.value) t.value = v; });
    $$('input[name=w], input[name=d], input[name=h]', form).forEach(function (i) {
      i.addEventListener('input', function () { i.value = i.value.replace(/[^0-9]/g, ''); });
    });
    // 양식 옆 「3D로 보면서 고르세요」: 3D에 다녀와도 적어 둔 글이 남게 이 탭 안에만 잠깐 적어 둠(돌아와 채우면 바로 지움, 사진은 담지 못함)
    var KEEP = ['company', 'name', 'phone', 'email', 'product', 'loc', 'message', 'load', 'stops', 'travel', 'place', 'hole', 'pit', 'outDoor', 'inDoor', 'cargo', 'w', 'd', 'h'];
    // 적은 사양을 3D로 확인해 보기(과장 12-24): 고른 칸만 이 탭 안에 적어 두고 3D가 읽어 그대로 그림. 이름·연락처는 넘기지 않음, 서버·DB 와 무관
    var SPEC3 = [['stops', '층수'], ['load', '하중'], ['dir', '출입방향'], ['travel', '높이'], ['place', '실내/외부'], ['hole', '바닥 구멍'], ['pit', '피트'], ['outDoor', '외부 도어'], ['inDoor', '카 문'], ['cargo', '싣는 물건'], ['w', '카 크기'], ['d', '카 크기'], ['h', '카 크기']];
    var f3c = $('#f3c');
    function spec3() {
      var o = {}; SPEC3.forEach(function (x) { var e = form.elements[x[0]], v = x[0] === 'dir' ? (($('.dir-opt input:checked', form) || {}).value || '') : e ? e.value.trim() : ''; if (v) o[x[0]] = v; });
      return o;
    }
    function sync3c() {
      if (!f3c) return; var o = spec3(), L = [];
      SPEC3.forEach(function (x) { if (o[x[0]] && L.indexOf(x[1]) < 0) L.push(x[1]); });
      f3c.hidden = !L.length || form.elements.product.value.indexOf('화물용') !== 0;
      $('#f3cT').textContent = '고르신 ' + L.length + '가지대로 그려 드립니다. 적으신 내용은 그대로 남습니다.';
    }
    form.addEventListener('input', sync3c); form.addEventListener('change', sync3c);
    function go3d() {
      var s = spec3(); try { if (Object.keys(s).length) sessionStorage.setItem('gs_to3d', JSON.stringify(s)); else sessionStorage.removeItem('gs_to3d'); } catch (e) {}
      if (this.id === 'f3d') this.setAttribute('href', Object.keys(s).length ? '/3d/?from=form' : '/3d/');
      var o = {}; KEEP.forEach(function (k) { if (form.elements[k] && form.elements[k].value) o[k] = form.elements[k].value; });
      var dr = $('.dir-opt input:checked', form); if (dr) o.dir = dr.value;
      if (form.elements.agree.checked) o.agree = 1; if (shots.length) o.shots = shots.length;
      try { sessionStorage.setItem('gs_form', JSON.stringify(o)); } catch (e) {}
    }
    [$('#f3d'), f3c].forEach(function (a) { if (a) a.addEventListener('click', go3d); });
    (function () {
      var o = null; try { o = JSON.parse(sessionStorage.getItem('gs_form') || 'null'); sessionStorage.removeItem('gs_form'); } catch (e) {}
      if (!o || typeof o !== 'object') return;
      var f = form.elements;
      function back(k) { if (f[k] && o[k] != null) f[k].value = String(o[k]); }
      KEEP.forEach(back);
      if (o.dir) $$('.dir-opt input', form).forEach(function (i) { i.checked = i.value === o.dir; });
      if (o.agree) f.agree.checked = true;
      syncDir(); syncIndoor(); back('hole'); back('pit'); syncIndoor();
      if (o.shots) say('고르셨던 사진 ' + o.shots + '장은 다시 골라 주세요. 나머지 적으신 내용은 그대로 있습니다.');
    })();
    // 3D 화면(/3d/)에서 고른 사양을 양식에 채움 — 손님이 직접 고른 것만 넘어옴(같은 탭 안에서만, 주소에는 안 남음). 서버·DB 와 무관
    if (params.get('from') === '3d') (function () {
      var v = null; try { v = JSON.parse(sessionStorage.getItem('gs_3d') || 'null'); sessionStorage.removeItem('gs_3d'); } catch (e) {}
      if (!v) return;
      var f = form.elements, n = 0;
      function put(k) {
        var el = f[k]; if (!el || v[k] == null || v[k] === '') return;
        el.value = String(v[k]).slice(0, 100); if (el.value) n++; // 목록에 없는 값이면 빈 칸으로 남음
      }
      ['stops', 'load', 'travel', 'place', 'outDoor', 'inDoor', 'cargo', 'w', 'd', 'h'].forEach(put);
      if (v.message && f.message && !f.message.value) f.message.value = String(v.message).slice(0, 300); // 3개 층부터: 층별 높이
      if (v.dir) $$('.dir-opt input', form).forEach(function (i) { if (i.value === v.dir) { i.checked = true; n++; } });
      syncDir(); syncIndoor();
      if (v.hole && placeSel && placeSel.value === '건물 실내') put('hole');
      if (v.pit) { if (indoorSet) indoorSet.hidden = false; put('pit'); }
      if (!n) return;
      var sm = $('#specMore'), st = $('#specToggle');
      if (st && sm && st.getAttribute('aria-expanded') !== 'true') st.click(); // 접혀 있던 「자세히 적기」를 펼침(휴대폰)
      var note3d = $('#from3d'); if (note3d) note3d.hidden = false;
    })();
    sync3c();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      if (!f.name.value.trim()) { mark('name'); return say('담당자명을 입력해 주세요.', 'err'); }
      if (!PHONE_OK.test(f.phone.value.trim())) { mark('phone'); return say('연락처를 정확히 입력해 주세요. 예) 010-1234-5678', 'err'); }
      if (f.email && f.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { mark('email'); return say('이메일 주소를 확인해 주세요. 예) name@company.com', 'err'); }
      if (!f.agree.checked) { mark('agree'); return say('개인정보 수집·이용에 동의해 주세요.', 'err'); }
      mark(null);
      var fd = new FormData();
      ['company', 'name', 'phone', 'email', 'product', 'loc', 'message', 'gs_hp', 'dir', 'load', 'stops', 'travel', 'place', 'hole', 'pit', 'outDoor', 'inDoor', 'cargo', 'w', 'd', 'h'].forEach(function (k) { if (f[k]) fd.append(k, f[k].value); });
      fd.append('agree', f.agree.checked ? 'true' : 'false');
      if (window.GSTrack) { fd.append('src', window.GSTrack.src()); fd.append('vid', window.GSTrack.vid()); if (window.GSTrack.kw) fd.append('kw', window.GSTrack.kw()); if (window.GSTrack.u) fd.append('u', window.GSTrack.u()); if (window.GSTrack.staff && window.GSTrack.staff()) fd.append('staff', '1'); }
      shots.forEach(function (sh, i) { fd.append('photos', sh.blob, 'photo' + (i + 1) + '.jpg'); });
      btn.disabled = true; btn.textContent = shots.length ? '사진과 함께 보내는 중…' : '보내는 중…'; say('');
      fetch('/api/contact', { method: 'POST', body: fd })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (d) {
          if (d.ok) {
            // 광고 전환: 실제로 저장된 문의(번호 있음)만, 서버가 직원(관리자 로그인 중·회사 인터넷·직원 기기)이라고 하면 안 보냄
            if (window.GSTrack && d.id && !d.staff) window.GSTrack.lead();
            form.reset(); syncIndoor(); syncDir(); shots.forEach(function (sh) { URL.revokeObjectURL(sh.url); }); shots = []; drawShots();
            say('문의가 접수되었습니다. 담당자가 확인 후 연락드리겠습니다. 급하신 경우 ' + TEL + '로 전화 주세요.', 'ok');
          } else {
            if (d.field) mark(d.field);
            say(d.error || '전송에 실패했습니다. 전화(' + TEL + ')로 연락 부탁드립니다.', 'err');
          }
        })
        .catch(function () { say('인터넷 연결을 확인해 주세요. 계속 안 되면 전화(' + TEL + ')로 연락 부탁드립니다.', 'err'); })
        .then(function () { btn.disabled = false; btn.textContent = '문의 보내기'; });
    });
  }
})();

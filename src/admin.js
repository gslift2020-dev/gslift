// 관리자 기능: 로그인, 문의, 설치사례(여러 사진·글), 메인 슬라이드, 설정
import { json, clean, kst, ensureSchema, CATS, inferCat } from './util.js';
import { specRows, visitLine } from './contact.js';
import { erpPayload, erpSignal, sendToErp, erpResultCols, erpConfigured } from './erp.js';
import { cleanCompany, cleanFaq, dropSiteCache, DEFAULT_COMPANY, DEFAULT_FAQ } from './site.js';
import { statsAdmin, stats3dAdmin, visitsAdmin, visitorAdmin, statsExcludeAdmin, visitMarkAdmin } from './stats.js';
import { runImportsNow, importStatus } from './imports.js';
import { gscAdmin } from './gsc.js';
import { TAG_GROUPS, TAGS, normTags, packTags, unpackTags, inferTags } from './tags.js';
import { erpAuthOn, bearerOf, erpUser, preflight, withCors } from './erpauth.js';

export { CATS, inferCat };

const COOKIE = 'gs_admin';
// 로그인 유지 (2026-11-11 과장님 요청: "창을 닫기 전까지 유지")
// · 쿠키에 만료 시간을 두지 않음 → 브라우저를 닫으면 지워짐
// · 서버 기한은 마지막 사용부터 SESSION_SECONDS. 관리자 화면을 쓰거나 열어 두기만 해도(20분마다 확인) 기한이 계속 늘어남
// · 그래도 로그인한 지 SESSION_MAX_SECONDS가 지나면 다시 로그인 (도난 쿠키가 영원히 쓰이지 않게)
const SESSION_SECONDS = 12 * 3600;
const SESSION_MAX_SECONDS = 30 * 24 * 3600;
const RENEW_AFTER = 15 * 60; // 마지막 갱신 뒤 15분이 지나면 새 기한으로 갈아 줌
const MAX_FAILS = 5; // 15분 안에 5번 틀리면 잠금
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_PHOTOS_PER_CASE = 20;
const MAX_SLIDES = 10;

const STATUSES = ['new', 'done', 'hold', 'trash']; // 신규 · 처리완료 · 보류 · 휴지통 (2026-11-13, 옛 처리중은 처리완료로)
// 홈페이지에 보이는 분류 (src/util.js CATS) — 없앤 분류의 글은 홈페이지에서 숨김
const PUB_CAT = "category IN (" + Object.keys(CATS).map((c) => "'" + c + "'").join(', ') + ")";

export const DEFAULT_CHIPS = [
  { name: '적재하중', items: ['1톤', '2톤', '3톤', '4톤', '5톤', '6톤', '7톤'] },
  { name: '정지층', items: ['1STOP', '2STOP', '3STOP', '4STOP', '5STOP', '6STOP', '7STOP', '8STOP'] },
  { name: '출입방향', items: ['일방향', '양방향'] },
  { name: '설치위치', items: ['실내', '외부'] },
];

const enc = new TextEncoder();

/* ---------- 로그인 ---------- */

async function hmacKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('gslift-admin-v1|' + env.ADMIN_PASSWORD));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
// 표: 만료.로그인시각.서명  (예전 표 '만료.서명'도 기한까지는 받아 줌 → 올리는 순간 로그인이 풀리지 않게)
async function makeToken(env, iat) {
  const now = Math.floor(Date.now() / 1000);
  iat = iat || now;
  const exp = Math.min(now + SESSION_SECONDS, iat + SESSION_MAX_SECONDS);
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode('admin|' + exp + '|' + iat));
  return exp + '.' + iat + '.' + b64url(sig);
}
// 맞으면 { exp, iat }, 아니면 null
async function readToken(env, token) {
  const now = Date.now() / 1000;
  try {
    let m = /^(\d+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(token || '');
    if (m) {
      const exp = Number(m[1]), iat = Number(m[2]);
      if (exp < now || iat + SESSION_MAX_SECONDS < now) return null;
      const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), b64urlDecode(m[3]), enc.encode('admin|' + m[1] + '|' + m[2]));
      return ok ? { exp, iat } : null;
    }
    m = /^(\d+)\.([A-Za-z0-9_-]+)$/.exec(token || '');
    if (m) {
      const exp = Number(m[1]);
      if (exp < now) return null;
      const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), b64urlDecode(m[2]), enc.encode('admin|' + m[1]));
      return ok ? { exp, iat: exp - SESSION_SECONDS } : null;
    }
  } catch {}
  return null;
}
function sessionCookie(token) {
  // Max-Age 없음 = 브라우저를 닫으면 지워지는 쿠키
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict`;
}
function readCookie(request, name) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
// 비밀번호 비교 (내용에 따라 걸리는 시간이 달라지지 않게 해시끼리 비교)
async function samePassword(a, b) {
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function adminSession(request, env) {
  if (!env.ADMIN_PASSWORD) return null;
  return readToken(env, readCookie(request, COOKIE));
}

async function login(request, env) {
  if (!env.ADMIN_PASSWORD) return json({ ok: false, error: '관리자 비밀번호(ADMIN_PASSWORD)가 아직 설정되지 않았습니다.' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || '';
  const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND at > ?').bind(ip, kst(-FAIL_WINDOW_MS)).first();
  if (fails && fails.n >= MAX_FAILS) return json({ ok: false, error: '로그인 실패가 많아 15분간 잠겼습니다. 잠시 후 다시 시도해 주세요.' }, 429);

  let body = {};
  try { body = await request.json(); } catch {}
  if (!(await samePassword(String(body.password || ''), env.ADMIN_PASSWORD))) {
    await env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, kst()).run();
    const left = MAX_FAILS - 1 - (fails ? fails.n : 0);
    return json({ ok: false, error: left > 0 ? `비밀번호가 틀렸습니다. (남은 시도 ${left}회)` : '로그인 실패가 많아 15분간 잠겼습니다.' }, 401);
  }
  await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ? OR at < ?').bind(ip, kst(-24 * 3600 * 1000)).run();
  return json({ ok: true }, 200, {
    'set-cookie': sessionCookie(await makeToken(env)),
  });
}
function logout() {
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
}

/* ---------- 사진 저장 ---------- */

// 사진 파일 종류를 내용으로 확인 (WebP 우선, WebP를 못 만드는 브라우저는 JPG)
function photoType(bytes) {
  if (bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP')
    return { ext: 'webp', mime: 'image/webp' };
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  return null;
}

// 업로드된 사진 하나를 검사해서 R2에 저장하고 키를 돌려줌
async function storePhoto(env, file, folder) {
  if (!file || typeof file === 'string') throw new UserError('사진 파일이 비어 있습니다.');
  if (file.size > MAX_PHOTO_BYTES) throw new UserError('사진 용량이 너무 큽니다.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = photoType(bytes);
  if (!type) throw new UserError('변환된 사진 형식이 올바르지 않습니다.');
  const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${type.ext}`;
  await env.PHOTOS.put(key, bytes, {
    httpMetadata: { contentType: type.mime, cacheControl: 'public, max-age=31536000, immutable' },
  });
  return key;
}

class UserError extends Error {}

function photoUrl(key) {
  return '/photos/' + key;
}

// order: ["p:12", "n:0", ...]  p=이미 있는 사진 id, n=이번에 새로 올린 사진 순번
function parseOrder(raw, max) {
  let order;
  try { order = JSON.parse(raw || '[]'); } catch { throw new UserError('사진 순서 정보가 잘못되었습니다.'); }
  if (!Array.isArray(order) || order.length > max || !order.every((t) => /^[pn]:\d+$/.test(t)))
    throw new UserError('사진 순서 정보가 잘못되었습니다.');
  return order;
}

/* ---------- 문의 ---------- */

// 개인정보 보유 기간(3년)이 지난 문의는 첨부 사진과 함께 자동 삭제
const KEEP_INQUIRY_MS = 3 * 365 * 24 * 3600 * 1000;
async function purgeOldInquiries(env) {
  const cutoff = kst(-KEEP_INQUIRY_MS);
  const { results } = await env.DB.prepare('SELECT id, photos FROM inquiries WHERE created_at < ? LIMIT 200').bind(cutoff).all();
  if (!results.length) return;
  for (const r of results) {
    let keys = [];
    try { keys = JSON.parse(r.photos || '[]') || []; } catch {}
    if (env.PHOTOS) for (const k of keys) await env.PHOTOS.delete(k);
  }
  await env.DB.batch(results.map((r) => env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(r.id)));
}

async function listInquiries(env) {
  await ensureSchema(env);
  await purgeOldInquiries(env);
  const { results } = await env.DB.prepare(
    'SELECT id, created_at, company, name, phone, product, message, spec, photos, memo, status, email_sent, email_error, erp_sent, erp_error, erp_id, erp_at, erp_status_at, status_by FROM inquiries ORDER BY id DESC LIMIT 1000'
  ).all();
  const parse = (s, d) => { try { return JSON.parse(s || '') || d; } catch { return d; } };
  return json({
    ok: true,
    items: results.map((r) => ({
      ...r,
      spec: ((s) => (s.email ? [['이메일', s.email]] : []).concat(specRows(s), s.src ? [['유입 경로', s.src + (s.kw ? ' · 검색어: ' + s.kw : '')]] : [], visitLine(s) ? [['방문 이력', visitLine(s)]] : []))(parse(r.spec, {})),
      visitor: ((s) => (s.uid ? { uid: s.uid, from: s.first ? s.first.at.slice(0, 10) : r.created_at.slice(0, 10) } : null))(parse(r.spec, {})),
      photos: parse(r.photos, []).map((k) => '/api/admin/inq-photo/' + encodeURIComponent(k)),
    })),
    erp: erpConfigured(env),
  });
}
// 업무앱 알림센터로 「문의가 왔다」 신호 다시 보내기 — 같은 문의 번호는 업무앱이 한 번만 받음
async function resendInquiryToErp(env, id) {
  if (!erpConfigured(env)) return json({ ok: false, error: '업무앱 연결 열쇠(ERP_INQ_SECRET)가 아직 없습니다.' }, 400);
  await ensureSchema(env);
  const r = await env.DB.prepare('SELECT id, created_at, company, name, phone, product, message, spec, photos FROM inquiries WHERE id = ?').bind(id).first();
  if (!r) return json({ ok: false, error: '없는 문의입니다.' }, 404);
  let spec = {}, keys = [];
  try { spec = JSON.parse(r.spec || '{}') || {}; } catch {}
  try { keys = JSON.parse(r.photos || '[]') || []; } catch {}
  const res = await sendToErp(env, erpSignal(r, spec));
  const [sent, err, eid] = erpResultCols(res);
  const at = kst();
  await env.DB.prepare('UPDATE inquiries SET erp_sent = ?, erp_error = ?, erp_id = ?, erp_at = ? WHERE id = ?').bind(sent, err, eid, at, id).run();
  return json({ ok: res.ok, erp_sent: sent, erp_error: err, erp_id: eid, erp_at: at, dup: !!res.dup, error: res.ok ? undefined : err });
}
// 업무앱 한눈에·알림센터용 숫자 — 처리 안 한 신규 문의 수 (DB 읽기 1번, 문의 줄 수만큼)
async function newInquiryCount(env) {
  await ensureSchema(env);
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE status = 'new'").first();
  return json({ ok: true, new: Number((r && r.n) || 0) });
}
// 업무앱 [견적으로 옮기기]: 그 1건의 전체 내용(업무앱 견적 화면을 채울 것). 업무앱 로그인(사장·과장·이사)으로만 열림
async function inquiryErpPayload(env, id) {
  await ensureSchema(env);
  const r = await env.DB.prepare('SELECT id, created_at, company, name, phone, product, message, spec, photos FROM inquiries WHERE id = ?').bind(id).first();
  if (!r) return json({ ok: false, error: '없는 문의입니다.' }, 404);
  let spec = {}, keys = [];
  try { spec = JSON.parse(r.spec || '{}') || {}; } catch {}
  try { keys = JSON.parse(r.photos || '[]') || []; } catch {}
  return json({ ok: true, payload: erpPayload(r, spec, keys.length) });
}
async function setInquiryStatus(request, env, id) {
  await ensureSchema(env);
  let body = {};
  try { body = await request.json(); } catch {}
  if ('status' in body) {
    if (!STATUSES.includes(body.status)) return json({ ok: false, error: '잘못된 상태값입니다.' }, 400);
    await env.DB.prepare('UPDATE inquiries SET status = ?, status_by = NULL WHERE id = ?').bind(body.status, id).run();
  }
  if ('memo' in body) await env.DB.prepare('UPDATE inquiries SET memo = ? WHERE id = ?').bind(clean(body.memo, 3000), id).run();
  return json({ ok: true });
}

async function deleteInquiry(env, id) {
  const r = await env.DB.prepare('SELECT photos FROM inquiries WHERE id = ?').bind(id).first();
  if (!r) return json({ ok: false, error: '없는 문의입니다.' }, 404);
  let keys = [];
  try { keys = JSON.parse(r.photos || '[]') || []; } catch {}
  if (env.PHOTOS) for (const k of keys) await env.PHOTOS.delete(k);
  await env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

// 문의 사진은 로그인한 관리자만 볼 수 있음
async function inquiryPhoto(env, key) {
  if (!env.PHOTOS || !/^inquiries\/[\w-]+\.(jpg|webp|png)$/.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.PHOTOS.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('cache-control', 'private, max-age=3600');
  return new Response(obj.body, { headers });
}

/* ---------- 설치사례 ---------- */

async function casePhotos(env, ids) {
  if (!ids.length) return {};
  const { results } = await env.DB.prepare(
    `SELECT id, case_id, photo_key FROM case_photos WHERE case_id IN (${ids.map(() => '?').join(',')}) ORDER BY case_id, sort, id`
  ).bind(...ids).all();
  const map = {};
  for (const r of results) (map[r.case_id] = map[r.case_id] || []).push({ id: r.id, img: photoUrl(r.photo_key) });
  return map;
}

// 정렬: 고정한 글(pinned > 0) → 보통 글 → 맨 뒤로 보낸 글(pinned = -1, 예: 날짜 없는 제품 사진) / 같은 묶음 안에서는 설치(촬영) 날짜 최신순 → 올린 순서
const CASE_ORDER = "ORDER BY pinned DESC, COALESCE(taken_at, substr(created_at, 1, 10)) DESC, id DESC";

// 분류·검색 조건 (관리자/홈페이지 공용)
function caseWhere(url, onlyVisible) {
  const where = [], args = [];
  // 홈페이지에는 지금 분류(CATS)에 있는 글만 (운반기계 등 없앤 분류의 예전 글은 숨김)
  if (onlyVisible) where.push('visible = 1', PUB_CAT);
  const cat = url.searchParams.get('cat');
  if (CATS[cat]) { where.push('category = ?'); args.push(cat); }
  // 꼬리표: tag=ext,shutter → 모두 가진 글만
  for (const t of normTags(url.searchParams.get('tag')).slice(0, 6)) { where.push('tags LIKE ?'); args.push('%,' + t + ',%'); }
  const q = clean(url.searchParams.get('q'), 40);
  if (q) {
    const like = '%' + q.replace(/[%_]/g, '') + '%';
    // 내부 메모는 관리자 검색에서만 찾음 (홈페이지에는 절대 노출 안 함)
    if (onlyVisible) { where.push('(title LIKE ? OR site LIKE ? OR body LIKE ?)'); args.push(like, like, like); }
    else { where.push("(title LIKE ? OR site LIKE ? OR body LIKE ? OR IFNULL(note, '') LIKE ?)"); args.push(like, like, like, like); }
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', args };
}
function pageArgs(url, def, max) {
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || def, 1), max);
  const offset = Math.max(parseInt(url.searchParams.get('offset'), 10) || 0, 0);
  return { limit, offset };
}
// 홈페이지 목록용 개수: 분류별 개수 + 지금 분류·꼬리표 조건에서 꼬리표별 개수
// (글 표를 한 번만 읽어 둘 다 계산 → 예전 catCounts와 읽는 양이 같음)
async function facetCounts(env, url) {
  const { results } = await env.DB.prepare(`SELECT category, tags FROM cases WHERE visible = 1 AND ${PUB_CAT}`).all();
  const counts = { all: 0, fl: 0, tl: 0, st: 0 }, tagCounts = {};
  const cat = CATS[url.searchParams.get('cat')] ? url.searchParams.get('cat') : '';
  const sel = normTags(url.searchParams.get('tag'));
  for (const r of results) {
    const c = CATS[r.category] ? r.category : 'fl';
    counts[c]++; counts.all++;
    if (cat && c !== cat) continue;
    const mine = unpackTags(r.tags);
    if (!sel.every((t) => mine.includes(t))) continue;
    for (const t of mine) tagCounts[t] = (tagCounts[t] || 0) + 1;
  }
  return { counts, tagCounts };
}
async function catCounts(env, onlyVisible) {
  // sunk = 맨 뒤로 보낸 글(날짜 없는 공장 제품 사진 등). 같은 조회에서 함께 셈 — 읽는 줄 수는 그대로 (2026-11-11)
  const { results } = await env.DB.prepare(`SELECT category, COUNT(*) AS n, SUM(CASE WHEN pinned < 0 THEN 1 ELSE 0 END) AS sunk FROM cases ${onlyVisible ? 'WHERE visible = 1' : ''} GROUP BY category`).all();
  const counts = { all: 0, fl: 0, tl: 0, st: 0, sites: 0 };
  for (const r of results) { if (!CATS[r.category]) continue; counts[r.category] += r.n; counts.all += r.n; counts.sites += r.n - (r.sunk || 0); }
  return counts;
}

async function listCasesAdmin(request, env) {
  const url = new URL(request.url);
  const w = caseWhere(url, false), { limit, offset } = pageArgs(url, 60, 200);
  const [{ results }, total, counts] = await Promise.all([
    env.DB.prepare(`SELECT id, created_at, updated_at, taken_at, title, sub, site, body, note, category, visible, pinned, tags FROM cases ${w.sql} ${CASE_ORDER} LIMIT ? OFFSET ?`).bind(...w.args, limit, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM cases ${w.sql}`).bind(...w.args).first(),
    catCounts(env, false),
  ]);
  const photos = await casePhotos(env, results.map((r) => r.id));
  return json({
    ok: true, total: total.n, counts, tagGroups: TAG_GROUPS,
    items: results.map((r) => ({ ...r, tags: unpackTags(r.tags), pinned: r.pinned > 0 ? 1 : 0, sunk: r.pinned < 0 ? 1 : 0, cat: CATS[r.category] ? r.category : inferCat(r.title), site: r.site ?? r.sub ?? '', photos: photos[r.id] || [] })),
  });
}

function caseFields(form) {
  const title = clean(form.get('title'), 120);
  if (!title) throw new UserError('제목을 입력하거나 사양 버튼을 골라주세요.');
  const c = String(form.get('category') || '');
  // 설치 날짜: 2023-05 또는 2023-05-17 (비우면 null → 홈페이지에 날짜 표시 없음, 정렬만 올린 날짜로)
  const d = clean(form.get('date'), 10);
  let date = null;
  if (d) {
    const m = /^(20\d\d|19\d\d)-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.exec(d);
    if (!m) throw new UserError('날짜는 2023-05 또는 2023-05-17 처럼 적어주세요.');
    date = `${m[1]}-${m[2]}-${m[3] || '01'}`;
  }
  // 꼬리표: 관리자 화면이 보낸 값만 (안 보내면 null → 기존 꼬리표 유지)
  const tags = form.has('tags') ? packTags(String(form.get('tags'))) : null;
  return { tags, title, cat: CATS[c] ? c : inferCat(title), site: clean(form.get('site'), 80), body: clean(form.get('body'), 5000), note: clean(form.get('note'), 300), date, hidden: form.get('visible') === '0' };
}

// 새 글 또는 수정: 사진 순서(order)대로 저장
async function saveCase(request, env, id) {
  if (!env.PHOTOS) return json({ ok: false, error: '사진 저장소(R2)가 아직 연결되지 않았습니다.' }, 503);
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: '잘못된 요청입니다.' }, 400); }
  try {
    const f = caseFields(form);
    const order = parseOrder(form.get('order'), MAX_PHOTOS_PER_CASE);
    if (!order.length) throw new UserError('사진을 1장 이상 올려주세요.');
    const files = form.getAll('photos');

    let existing = [];
    if (id) {
      const row = await env.DB.prepare('SELECT id FROM cases WHERE id = ?').bind(id).first();
      if (!row) return json({ ok: false, error: '없는 글입니다.' }, 404);
      existing = (await env.DB.prepare('SELECT id, photo_key FROM case_photos WHERE case_id = ?').bind(id).all()).results;
    }
    const existingById = Object.fromEntries(existing.map((p) => [p.id, p]));

    // 새 사진 먼저 저장
    const newKeys = {};
    for (const t of order) {
      if (t[0] === 'n') {
        const i = Number(t.slice(2));
        if (!files[i]) throw new UserError('사진 파일이 빠졌습니다. 다시 시도해 주세요.');
        newKeys[i] = await storePhoto(env, files[i], 'cases');
      } else if (!existingById[Number(t.slice(2))]) {
        throw new UserError('이미 삭제된 사진이 포함되어 있습니다. 새로고침 후 다시 시도해 주세요.');
      }
    }
    const keys = order.map((t) => (t[0] === 'n' ? newKeys[Number(t.slice(2))] : existingById[Number(t.slice(2))].photo_key));

    if (!id) {
      // 새 글인데 꼬리표를 하나도 안 골랐으면 제목·현장·내용으로 자동으로 붙임 (나중에 수정 화면에서 고칠 수 있음)
      if (f.tags == null || f.tags === ',') f.tags = packTags(inferTags([f.title, f.site, f.body].join(' '), f.cat));
      const r = await env.DB.prepare('INSERT INTO cases (created_at, title, sub, site, body, note, category, photo_key, taken_at, visible, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(kst(), f.title, '', f.site, f.body, f.note, f.cat, keys[0], f.date, f.hidden ? 0 : 1, f.tags).run();
      id = r.meta.last_row_id;
    } else {
      await env.DB.prepare('UPDATE cases SET title = ?, site = ?, body = ?, note = ?, category = ?, photo_key = ?, taken_at = ?, updated_at = ?, tags = COALESCE(?, tags) WHERE id = ?')
        .bind(f.title, f.site, f.body, f.note, f.cat, keys[0], f.date, kst(), f.tags, id).run();
    }
    const stmts = [env.DB.prepare('DELETE FROM case_photos WHERE case_id = ?').bind(id)];
    keys.forEach((k, i) => stmts.push(env.DB.prepare('INSERT INTO case_photos (case_id, photo_key, sort) VALUES (?, ?, ?)').bind(id, k, i)));
    await env.DB.batch(stmts);

    // 빠진 예전 사진은 저장소에서도 삭제
    const keep = new Set(keys);
    for (const p of existing) if (!keep.has(p.photo_key)) await env.PHOTOS.delete(p.photo_key);
    return json({ ok: true, id });
  } catch (e) {
    if (e instanceof UserError) return json({ ok: false, error: e.message }, 400);
    throw e;
  }
}

// 내부 메모 한꺼번에 넣기: 한 줄에 "글번호 = 메모" 또는 "가져오기묶음#순서 = 메모"
async function saveCaseNotes(request, env) {
  let body = {};
  try { body = await request.json(); } catch {}
  const lines = String(body.text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 500);
  let done = 0;
  const miss = [];
  for (const line of lines) {
    const m = /^([\w-]{3,60}#\d{1,3}|\d{1,7})\s*=\s*(.+)$/.exec(line);
    if (!m) { miss.push(line.slice(0, 40)); continue; }
    let id = null;
    if (m[1].includes('#')) {
      const [b, i] = m[1].split('#');
      const got = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(`import:${b}:${Number(i)}`).first();
      try { const v = JSON.parse(got ? got.value : '{}'); if (v.state === 'done') id = v.id; } catch {}
    } else id = Number(m[1]);
    const r = id ? await env.DB.prepare('UPDATE cases SET note = ? WHERE id = ?').bind(clean(m[2], 300), id).run() : null;
    if (r && r.meta && r.meta.changes) done++; else miss.push(line.slice(0, 40));
  }
  return json({ ok: true, done, miss });
}

async function setCaseVisible(request, env, id) {
  let body = {};
  try { body = await request.json(); } catch {}
  await env.DB.prepare('UPDATE cases SET visible = ? WHERE id = ?').bind(body.visible ? 1 : 0, id).run();
  return json({ ok: true });
}

// 맨 앞에 고정 (나중에 고정한 글이 더 앞)
async function setCasePinned(request, env, id) {
  let body = {};
  try { body = await request.json(); } catch {}
  // sink: 맨 뒤로 보내기(-1) / pinned: 맨 앞 고정(시각) / 둘 다 아니면 보통(0)
  const v = body.sink ? -1 : body.pinned ? Math.floor(Date.now() / 1000) : 0;
  await env.DB.prepare('UPDATE cases SET pinned = ? WHERE id = ?').bind(v, id).run();
  return json({ ok: true });
}

async function deleteCase(env, id) {
  const { results } = await env.DB.prepare('SELECT photo_key FROM case_photos WHERE case_id = ?').bind(id).all();
  if (env.PHOTOS) for (const p of results) await env.PHOTOS.delete(p.photo_key);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM case_photos WHERE case_id = ?').bind(id),
    env.DB.prepare('DELETE FROM cases WHERE id = ?').bind(id),
  ]);
  return json({ ok: true });
}

/* ---------- 메인 슬라이드 ---------- */

async function getSlides(env) {
  const { results } = await env.DB.prepare('SELECT id, photo_key, tag, title FROM slides ORDER BY sort, id').all();
  return results.map((r) => ({ id: r.id, img: photoUrl(r.photo_key), tag: r.tag || '', title: r.title || '' }));
}

// 슬라이드 전체를 한 번에 저장: order + 각 장의 tag/title
async function saveSlides(request, env) {
  if (!env.PHOTOS) return json({ ok: false, error: '사진 저장소(R2)가 아직 연결되지 않았습니다.' }, 503);
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: '잘못된 요청입니다.' }, 400); }
  try {
    const order = parseOrder(form.get('order'), MAX_SLIDES);
    const tags = form.getAll('tag'), titles = form.getAll('title'), files = form.getAll('photos');
    const existing = (await env.DB.prepare('SELECT id, photo_key FROM slides').all()).results;
    const byId = Object.fromEntries(existing.map((s) => [s.id, s]));
    const rows = [];
    for (let i = 0; i < order.length; i++) {
      const t = order[i];
      let key;
      if (t[0] === 'n') key = await storePhoto(env, files[Number(t.slice(2))], 'slides');
      else if (byId[Number(t.slice(2))]) key = byId[Number(t.slice(2))].photo_key;
      else throw new UserError('이미 삭제된 사진이 포함되어 있습니다. 새로고침 후 다시 시도해 주세요.');
      rows.push({ key, tag: clean(tags[i], 30), title: clean(titles[i], 60) });
    }
    const stmts = [env.DB.prepare('DELETE FROM slides')];
    rows.forEach((r, i) => stmts.push(env.DB.prepare('INSERT INTO slides (photo_key, tag, title, sort) VALUES (?, ?, ?, ?)').bind(r.key, r.tag, r.title, i)));
    await env.DB.batch(stmts);
    const keep = new Set(rows.map((r) => r.key));
    for (const s of existing) if (!keep.has(s.photo_key)) await env.PHOTOS.delete(s.photo_key);
    return json({ ok: true, slides: await getSlides(env) });
  } catch (e) {
    if (e instanceof UserError) return json({ ok: false, error: e.message }, 400);
    throw e;
  }
}

/* ---------- 설정 (사양 버튼 묶음, 유튜브 영상) ---------- */

async function getSetting(env, key, fallback) {
  const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  if (!r) return fallback;
  try { return JSON.parse(r.value); } catch { return fallback; }
}
async function putSetting(env, key, value) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, JSON.stringify(value)).run();
}

function cleanChips(v) {
  if (!Array.isArray(v)) throw new UserError('버튼 정보가 잘못되었습니다.');
  return v.slice(0, 12).map((g) => ({
    name: clean(g && g.name, 20) || '묶음',
    items: (Array.isArray(g && g.items) ? g.items : []).map((x) => clean(x, 30)).filter(Boolean).slice(0, 30),
  }));
}

// 유튜브 주소/아이디에서 영상 아이디(11자) 추출
export function youtubeId(s) {
  s = String(s || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : null;
}

function cleanVideos(v) {
  if (!Array.isArray(v)) throw new UserError('영상 정보가 잘못되었습니다.');
  const out = [];
  for (const x of v.slice(0, 12)) {
    const id = youtubeId(x && x.url != null ? x.url : x && x.id);
    if (!id) throw new UserError('유튜브 주소를 확인해 주세요: ' + clean(x && (x.url || x.id), 60));
    out.push({ id, title: clean(x.title, 60) });
  }
  return out;
}

async function getSettingsAdmin(env) {
  return json({
    ok: true,
    chips: await getSetting(env, 'chips', DEFAULT_CHIPS),
    videos: await getSetting(env, 'videos', []),
    hideSamples: !!(await getSetting(env, 'hideSamples', false)),
    slides: await getSlides(env),
    company: { ...DEFAULT_COMPANY, ...(await getSetting(env, 'company', {})) },
    faq: await getSetting(env, 'faq', DEFAULT_FAQ),
  });
}

async function saveSettings(request, env) {
  let body = {};
  try { body = await request.json(); } catch {}
  try {
    if ('chips' in body) await putSetting(env, 'chips', cleanChips(body.chips));
    if ('videos' in body) await putSetting(env, 'videos', cleanVideos(body.videos));
    if ('hideSamples' in body) await putSetting(env, 'hideSamples', !!body.hideSamples);
    if ('company' in body) await putSetting(env, 'company', cleanCompany(body.company));
    if ('faq' in body) {
      const faq = cleanFaq(body.faq);
      if (!faq) throw new UserError('자주 묻는 질문 정보가 잘못되었습니다.');
      await putSetting(env, 'faq', faq);
    }
    dropSiteCache();
    return getSettingsAdmin(env);
  } catch (e) {
    if (e instanceof UserError) return json({ ok: false, error: e.message }, 400);
    throw e;
  }
}

/* ---------- 공지사항 ---------- */

async function listNotices(env) {
  const { results } = await env.DB.prepare('SELECT id, created_at, updated_at, title, body, pinned, visible FROM notices ORDER BY pinned DESC, id DESC LIMIT 200').all();
  return json({ ok: true, items: results });
}
async function saveNotice(request, env, id) {
  let b = {};
  try { b = await request.json(); } catch {}
  const title = clean(b.title, 100), body = clean(b.body, 5000);
  if (!title) return json({ ok: false, error: '제목을 입력해 주세요.' }, 400);
  const pinned = b.pinned ? 1 : 0, visible = b.visible === false ? 0 : 1;
  if (id) {
    const r = await env.DB.prepare('UPDATE notices SET title = ?, body = ?, pinned = ?, visible = ?, updated_at = ? WHERE id = ?').bind(title, body, pinned, visible, kst(), id).run();
    if (r.meta && r.meta.changes === 0) return json({ ok: false, error: '없는 공지입니다.' }, 404);
  } else {
    await env.DB.prepare('INSERT INTO notices (created_at, title, body, pinned, visible) VALUES (?, ?, ?, ?, ?)').bind(kst(), title, body, pinned, visible).run();
  }
  dropSiteCache();
  return listNotices(env);
}
async function deleteNotice(env, id) {
  await env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(id).run();
  dropSiteCache();
  return listNotices(env);
}

/* ---------- 홈페이지용 공개 정보 ---------- */

const PUB_COLS = 'id, created_at, taken_at, title, sub, site, body, category, tags';

// 홈페이지 설치사례
//  - /api/cases?home=1            : 분류마다 최신 12개(사진 전부) + 분류별 개수 → 첫 화면 가로 목록
//  - /api/cases?cat=fl&offset=0   : 목록 페이지용 (대표 사진 1장 + 사진 수), 24개씩
export async function publicCases(request, env) {
  if (!env.DB) return json({ ok: true, items: [], total: 0, counts: { all: 0, fl: 0, tl: 0, st: 0 } });
  await ensureSchema(env);
  const url = new URL(request.url);
  const hdr = { 'cache-control': 'no-cache' };
  if (url.searchParams.get('home')) {
    const per = Math.min(Math.max(parseInt(url.searchParams.get('per'), 10) || 12, 1), 30);
    const { results } = await env.DB.prepare(
      `SELECT ${PUB_COLS} FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY category ${CASE_ORDER}) AS rn FROM cases WHERE visible = 1 AND ${PUB_CAT}) WHERE rn <= ? ${CASE_ORDER}`
    ).bind(per).all();
    const photos = await casePhotos(env, results.map((r) => r.id));
    const items = results.map((r) => publicRow(r, photos[r.id])).filter((r) => r.photos.length);
    return json({ ok: true, items, counts: await catCounts(env, true) }, 200, hdr);
  }
  if (url.searchParams.has('near')) return similarCases(env, url, hdr);
  // facet=1: 목록 페이지가 꼬리표 버튼 개수도 함께 받음 (첫 화면 '같은 분류 다른 사례'는 안 받음)
  if (url.searchParams.get('facet') === '1') return json(await publicList(env, url), 200, hdr);
  const w = caseWhere(url, true), { limit, offset } = pageArgs(url, 24, 60);
  const [{ results }, total] = await Promise.all([
    env.DB.prepare(`SELECT ${PUB_COLS} FROM cases ${w.sql} ${CASE_ORDER} LIMIT ? OFFSET ?`).bind(...w.args, limit, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM cases ${w.sql}`).bind(...w.args).first(),
  ]);
  const photos = await casePhotos(env, results.map((r) => r.id));
  return json({ ok: true, items: results.map((r) => listItem(r, photos[r.id])).filter((r) => r.cover), total: total.n, counts: await catCounts(env, true) }, 200, hdr);
}

function listItem(r, photos) {
  const row = publicRow(r, photos);
  return { id: row.id, title: row.title, site: row.site, cat: row.cat, date: row.date, cover: row.photos[0] || '', count: row.photos.length, tags: row.tags };
}

// 설치사례 목록 한 쪽 + 분류·꼬리표 개수 (GET /api/cases?facet=1 과 cases.html 서버 그리기가 같이 씀, 2026-11-16)
// DB: 목록 1번(그 쪽 글) + 개수 1번 + 글 표 1번 훑기(분류·꼬리표 개수) + 사진(그 쪽 글만)
export async function publicList(env, url) {
  const w = caseWhere(url, true), { limit, offset } = pageArgs(url, 24, 60);
  const [{ results }, total, facet] = await Promise.all([
    env.DB.prepare(`SELECT ${PUB_COLS} FROM cases ${w.sql} ${CASE_ORDER} LIMIT ? OFFSET ?`).bind(...w.args, limit, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM cases ${w.sql}`).bind(...w.args).first(),
    facetCounts(env, url),
  ]);
  const photos = await casePhotos(env, results.map((r) => r.id));
  const items = results.map((r) => listItem(r, photos[r.id])).filter((r) => r.cover);
  return { ok: true, items, total: total.n, counts: facet.counts, tagCounts: facet.tagCounts, tagGroups: TAG_GROUPS };
}

// 상세 페이지 아래 '비슷한 설치사례' (2026-11-13)
// GET /api/cases?near=in,mesh,factory&cat=fl&not=49&limit=4
// 같은 분류 안에서 지금 사례와 겹치는 꼬리표 점수가 높은 순 → 같으면 지금 목록 순서(고정 → 최신)
// 점수: 설치 위치 3 · 승강로·출입문·층·현장 종류 2 · 추가 사항 1 · 보수끼리 3 (새 설치를 보는데 보수 사례면 -3)
// 맨 뒤로 보낸 글(pinned < 0, 날짜 없는 제품 사진 등)은 점수와 상관없이 뒤로
// DB: 그 분류 글을 한 번 훑음(지금 목록 조회와 같은 양) + 사진은 고른 글(최대 6)만. 개수 세기 조회는 하지 않음
const NEAR_W = { loc: 3, shaft: 2, door: 2, floor: 2, place: 2, extra: 1, work: 3 };
const TAG_W = {};
for (const g of TAG_GROUPS) for (const t of g.tags) TAG_W[t.k] = NEAR_W[g.id] || 1;
async function similarCases(env, url, hdr) {
  const near = normTags(url.searchParams.get('near')).slice(0, 12);
  const not = parseInt(url.searchParams.get('not'), 10) || 0;
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 4, 1), 6);
  const cat = url.searchParams.get('cat');
  const where = ['visible = 1', PUB_CAT, 'id <> ?'], args = [not];
  if (CATS[cat]) { where.push('category = ?'); args.push(cat); }
  const parts = [], sargs = [];
  for (const k of near) { parts.push('(CASE WHEN tags LIKE ? THEN ' + TAG_W[k] + ' ELSE 0 END)'); sargs.push('%,' + k + ',%'); }
  if (!near.includes('repair')) { parts.push('(CASE WHEN tags LIKE ? THEN -3 ELSE 0 END)'); sargs.push('%,repair,%'); }
  const score = parts.join(' + ');
  const { results } = await env.DB.prepare(
    `SELECT ${PUB_COLS}, (${score}) AS sc FROM cases WHERE ${where.join(' AND ')} ORDER BY (pinned < 0), sc DESC, pinned DESC, COALESCE(taken_at, substr(created_at, 1, 10)) DESC, id DESC LIMIT ?`
  ).bind(...sargs, ...args, limit + 2).all();
  const photos = await casePhotos(env, results.map((r) => r.id));
  const items = results.map((r) => {
    const row = publicRow(r, photos[r.id]);
    return { id: row.id, title: row.title, site: row.site, cat: row.cat, cover: row.photos[0] || '', tags: row.tags, sc: Math.max(r.sc || 0, 0) };
  }).filter((r) => r.cover).slice(0, limit);
  return json({ ok: true, items }, 200, hdr);
}

function publicRow(r, photos) {
  return {
    id: r.id, title: r.title, site: r.site ?? r.sub ?? '', body: r.body || '',
    cat: CATS[r.category] ? r.category : inferCat(r.title),
    // 설치 날짜: 실제 설치 연·월(taken_at)만 보여 줌. 없으면 비움 — 올린 날짜(created_at)를 설치 날짜처럼 보이지 않게 (2026-11-07)
    date: /^\d{4}-\d{2}/.test(r.taken_at || '') ? r.taken_at.slice(0, 7).replace('-', '.') : '',
    photos: (photos || []).map((p) => p.img),
    tags: unpackTags(r.tags),
  };
}

// 상세 페이지 미리보기(카카오톡·검색)용: 제목, 대표 사진
export async function caseMeta(env, id) {
  const r = await env.DB.prepare(`SELECT ${PUB_COLS} FROM cases WHERE id = ? AND visible = 1 AND ${PUB_CAT}`).bind(id).first();
  if (!r) return null;
  const photos = await casePhotos(env, [r.id]);
  return publicRow(r, photos[r.id]);
}

// 사이트맵용: 보이는 글 번호와 날짜
export async function caseIdsForSitemap(env) {
  const { results } = await env.DB.prepare(`SELECT id, COALESCE(updated_at, created_at) AS d FROM cases WHERE visible = 1 AND ${PUB_CAT} ORDER BY id DESC LIMIT 5000`).all();
  return results;
}

// 상세 페이지용 한 건
export async function publicCase(env, id) {
  if (!env.DB) return json({ ok: false, error: '없는 사례입니다.' }, 404);
  await ensureSchema(env);
  const r = await env.DB.prepare(`SELECT ${PUB_COLS} FROM cases WHERE id = ? AND visible = 1 AND ${PUB_CAT}`).bind(id).first();
  if (!r) return json({ ok: false, error: '없는 사례입니다.' }, 404);
  const photos = await casePhotos(env, [r.id]);
  const item = publicRow(r, photos[r.id]);
  item.tagList = item.tags.map((k) => ({ k, n: TAGS[k] }));
  return json({ ok: true, item }, 200, { 'cache-control': 'no-cache' });
}

export async function publicSite(env) {
  if (!env.DB) return json({ ok: true, slides: [], videos: [] });
  await ensureSchema(env);
  const slides = (await getSlides(env)).map(({ img, tag, title }) => ({ img, tag, title }));
  return json({ ok: true, slides, videos: await getSetting(env, 'videos', []), hideSamples: !!(await getSetting(env, 'hideSamples', false)) }, 200, { 'cache-control': 'no-cache' });
}

// /photos/... 사진 제공
export async function servePhoto(request, env, path) {
  const key = decodeURIComponent(path.slice('/photos/'.length));
  if (!env.PHOTOS || !/^(cases|slides)\/[\w-]+\.(webp|jpg)$/.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.PHOTOS.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  return new Response(obj.body, { headers });
}

/* ---------- 관리자 주소 연결 ---------- */

export async function handleAdmin(request, env, path) {
  // 업무앱 화면(다른 주소)이 먼저 보내는 확인(OPTIONS)에 답함 — src/erpauth.js
  if (request.method === 'OPTIONS') return preflight(request, env);
  return withCors(request, env, await handleAdminInner(request, env, path));
}

async function handleAdminInner(request, env, path) {
  if (!env.DB) return json({ ok: false, error: '서버 설정이 아직 완료되지 않았습니다.' }, 503);
  await ensureSchema(env);
  const method = request.method;

  // 다른 사이트에서 몰래 보내는 요청 차단: 관리자 화면만 붙이는 표시가 있어야 함
  if (method !== 'GET' && request.headers.get('x-gs-admin') !== '1') return json({ ok: false, error: '허용되지 않은 요청입니다.' }, 403);

  if (path === '/api/admin/login' && method === 'POST') return login(request, env);
  if (path === '/api/admin/logout' && method === 'POST') return logout();

  // 업무앱 로그인(Authorization: Bearer)으로 들어오기 — 사장·과장·이사만. 머리가 있으면 쿠키로 넘어가지 않음(2026-12-07)
  const bearer = bearerOf(request);
  let sess = null;
  if (bearer !== null) {
    if (!erpAuthOn(env)) return json({ ok: false, error: '업무앱 로그인 연결이 아직 설정되지 않았습니다.' }, 503);
    if (!bearer) return json({ ok: false, error: '로그인 표 모양이 맞지 않습니다.', login: true }, 401);
    let who;
    try { who = await erpUser(env, bearer); } catch (e) {
      console.error('erp auth', String((e && e.message) || e));
      return json({ ok: false, error: '업무앱 로그인을 확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.' }, 502);
    }
    if (!who.ok) return json({ ok: false, error: who.error, login: who.status === 401 }, who.status);
    return adminRoutes(request, env, path, method);
  }
  sess = await adminSession(request, env);
  if (!sess) return json({ ok: false, error: '로그인이 필요합니다.', login: true }, 401);

  const res = await adminRoutes(request, env, path, method);
  // 쓰는 동안 기한 늘리기: 마지막 갱신 뒤 15분이 지났으면 새 표를 줌 (DB 안 읽음)
  if (Date.now() / 1000 > sess.exp - SESSION_SECONDS + RENEW_AFTER) {
    const out = new Response(res.body, res);
    out.headers.append('set-cookie', sessionCookie(await makeToken(env, sess.iat)));
    return out;
  }
  return res;
}

async function adminRoutes(request, env, path, method) {
  let m;
  if (path === '/api/admin/me') return json({ ok: true });
  if (path === '/api/admin/inquiries' && method === 'GET') return listInquiries(env);
  if (path === '/api/admin/inquiries/count' && method === 'GET') return newInquiryCount(env);
  m = /^\/api\/admin\/inquiries\/(\d+)$/.exec(path);
  if (m && method === 'POST') return setInquiryStatus(request, env, Number(m[1]));
  if (m && method === 'DELETE') return deleteInquiry(env, Number(m[1]));
  m = /^\/api\/admin\/inquiries\/(\d+)\/erp$/.exec(path);
  if (m && method === 'POST') return resendInquiryToErp(env, Number(m[1]));
  m = /^\/api\/admin\/inquiries\/(\d+)\/erp-payload$/.exec(path);
  if (m && method === 'GET') return inquiryErpPayload(env, Number(m[1]));
  if (path.startsWith('/api/admin/inq-photo/') && method === 'GET') return inquiryPhoto(env, decodeURIComponent(path.slice('/api/admin/inq-photo/'.length)));

  if (path === '/api/admin/cases' && method === 'GET') return listCasesAdmin(request, env);
  if (path === '/api/admin/cases' && method === 'POST') return saveCase(request, env, null);
  if (path === '/api/admin/case-notes' && method === 'POST') return saveCaseNotes(request, env);
  if (path === '/api/admin/imports' && method === 'GET') return json({ ok: true, ...(await importStatus(request, env)) });
  if (path === '/api/admin/imports' && method === 'POST') return json({ ok: true, ...(await runImportsNow(request, env)) });
  m = /^\/api\/admin\/cases\/(\d+)(\/visible|\/pin)?$/.exec(path);
  if (m && m[2] === '/visible' && method === 'POST') return setCaseVisible(request, env, Number(m[1]));
  if (m && m[2] === '/pin' && method === 'POST') return setCasePinned(request, env, Number(m[1]));
  if (m && !m[2] && method === 'POST') return saveCase(request, env, Number(m[1]));
  if (m && !m[2] && method === 'DELETE') return deleteCase(env, Number(m[1]));

  if (path === '/api/admin/settings' && method === 'GET') return getSettingsAdmin(env);
  if (path === '/api/admin/settings' && method === 'POST') return saveSettings(request, env);
  if (path === '/api/admin/slides' && method === 'POST') return saveSlides(request, env);

  if (path === '/api/admin/notices' && method === 'GET') return listNotices(env);
  if (path === '/api/admin/notices' && method === 'POST') return saveNotice(request, env, null);
  m = /^\/api\/admin\/notices\/(\d+)$/.exec(path);
  if (m && method === 'POST') return saveNotice(request, env, Number(m[1]));
  if (m && method === 'DELETE') return deleteNotice(env, Number(m[1]));

  if (path === '/api/admin/stats' && method === 'GET') return statsAdmin(env);
  if (path === '/api/admin/stats3d' && method === 'GET') return stats3dAdmin(request, env);
  if (path === '/api/admin/gsc' && (method === 'GET' || method === 'POST')) return gscAdmin(request, env);
  if (path === '/api/admin/visits' && method === 'GET') return visitsAdmin(request, env);
  if (path === '/api/admin/visitor' && method === 'GET') return visitorAdmin(request, env);
  if (path === '/api/admin/stats-exclude') return statsExcludeAdmin(request, env);
  m = /^\/api\/admin\/visits\/(\d+)\/mark$/.exec(path);
  if (m && method === 'POST') return visitMarkAdmin(request, env, Number(m[1]));
  return json({ ok: false, error: 'Not found' }, 404);
}

// 업무앱(geosan-erp) 로그인으로 관리자 API 쓰기 — 2026-12-07 과장 승인
//  관리자 화면을 업무앱 「홈페이지」 메뉴로 합치는 1단계(다리). 업무앱이 쓰는 로그인(Supabase)을 그대로 믿는다.
//  - 업무앱 화면이 요청 머리에 `Authorization: Bearer <로그인 표>`를 붙여 보냄
//  - 여기서 Supabase에 그 표를 보여 주고(① 누구인지 ② app_users 표에서 직급·사용 여부) 사장·과장·이사만 통과
//  - 비밀 값은 없음: 업무앱 주소·공개 키(publishable)·업무앱 화면 주소만 Cloudflare 비밀 값으로 둠(공개 저장소에 안 넣음)
//      ERP_AUTH_URL  = 업무앱 Supabase 주소   ERP_AUTH_KEY = 그 공개 키   ERP_ORIGIN = 업무앱 화면 주소(CORS 허용)
//    셋 중 하나라도 없으면 이 길은 꺼져 있고 예전 비밀번호 로그인만 됨
//  - 옛 비밀번호 로그인(쿠키)은 그대로 둠 = 업무앱이 멈췄을 때 쓰는 비상용

const ROLES = ['사장', '과장', '이사'];
const TTL_MS = 60 * 1000;        // 같은 표는 1분 동안 다시 묻지 않음 (직급·사용 안 함으로 바꾼 것은 1분 안에 반영)
const cache = new Map();         // 표 지문 → { exp, v }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const trimEnd = (s) => String(s || '').replace(/\/+$/, '');

export function erpAuthOn(env) {
  return !!(env.ERP_AUTH_URL && env.ERP_AUTH_KEY && env.ERP_ORIGIN);
}

// Authorization 머리: 없으면 null(옛 방식), 있는데 모양이 틀리면 '' (거절)
export function bearerOf(request) {
  const h = request.headers.get('authorization');
  if (h == null) return null;
  const m = /^Bearer\s+([\w.~+/=-]+)$/i.exec(h.trim());
  return m ? m[1] : '';
}

const ALLOW_HEADERS = 'authorization, content-type, x-gs-admin';

function corsFor(request, env) {
  const o = request.headers.get('origin');
  if (!o || !env.ERP_ORIGIN || o !== trimEnd(env.ERP_ORIGIN)) return null;
  return {
    'access-control-allow-origin': o,
    'access-control-allow-headers': ALLOW_HEADERS,
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-max-age': '600',
    vary: 'Origin',
  };
}

// 브라우저가 먼저 보내는 확인(OPTIONS): 업무앱 주소에서 온 것만 허용
export function preflight(request, env) {
  const c = corsFor(request, env);
  if (!c) return new Response(null, { status: 204, headers: { vary: 'Origin' } });
  return new Response(null, { status: 204, headers: c });
}

// 업무앱 주소에서 온 요청이면 답에 허용 머리를 붙임(오류 답도 업무앱 화면이 읽을 수 있게)
export function withCors(request, env, res) {
  const c = corsFor(request, env);
  if (!c) return res;
  const out = new Response(res.body, res);
  out.headers.set('access-control-allow-origin', c['access-control-allow-origin']);
  out.headers.append('vary', 'Origin');
  return out;
}

async function fingerprint(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(d)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// 로그인 표 확인. 반환: { ok:true, id, role } | { ok:false, status:401|403, error }. 업무앱 쪽 장애는 throw
export async function erpUser(env, token) {
  const key = await fingerprint(token);
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.v;

  const base = trimEnd(env.ERP_AUTH_URL);
  const h = { apikey: env.ERP_AUTH_KEY, authorization: 'Bearer ' + token };
  const u = await fetch(base + '/auth/v1/user', { headers: h, signal: AbortSignal.timeout(6000) });
  if (u.status === 401 || u.status === 403) return { ok: false, status: 401, error: '업무앱 로그인이 만료되었습니다. 다시 로그인해 주세요.' };
  if (!u.ok) throw new Error('auth user ' + u.status);
  const user = await u.json();
  const id = String((user && user.id) || '');
  if (!UUID.test(id)) return { ok: false, status: 401, error: '업무앱 로그인을 확인하지 못했습니다.' };

  const r = await fetch(base + '/rest/v1/app_users?select=role,active&user_id=eq.' + encodeURIComponent(id), { headers: h, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('app_users ' + r.status);
  const rows = await r.json();
  const row = Array.isArray(rows) ? rows[0] : null;

  let v;
  if (!row || !row.active || !ROLES.includes(row.role)) v = { ok: false, status: 403, error: '홈페이지 관리는 사장·과장·이사만 쓸 수 있습니다.' };
  else v = { ok: true, id, role: row.role };

  if (cache.size > 200) cache.clear();
  cache.set(key, { exp: Date.now() + TTL_MS, v });
  return v;
}

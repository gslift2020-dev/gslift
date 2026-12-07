// 가짜 업무앱 Supabase: /auth/v1/user, /rest/v1/app_users — 시험 전용 (진짜 열쇠·자료 없음)
import http from 'node:http';
const U = {
  'tok-boss': { id: '11111111-1111-4111-8111-111111111111', row: { role: '사장', active: true } },
  'tok-gwa':  { id: '22222222-2222-4222-8222-222222222222', row: { role: '과장', active: true } },
  'tok-staff':{ id: '33333333-3333-4333-8333-333333333333', row: { role: '사원', active: true } },
  'tok-off':  { id: '44444444-4444-4444-8444-444444444444', row: { role: '이사', active: false } },
  'tok-none': { id: '55555555-5555-4555-8555-555555555555', row: null },
};
const calls = { user: 0, rest: 0 };
let mode = 'ok';
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const tok = (req.headers.authorization || '').replace(/^Bearer /, '');
  const send = (c, b) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(b)); };
  if (u.pathname === '/__calls') return send(200, calls);
  if (u.pathname === '/__mode') { mode = u.searchParams.get('m'); return send(200, { mode }); }
  if (req.headers.apikey !== 'test-key') return send(401, { message: 'No API key' });
  if (mode === 'down') return send(503, { message: 'down' });
  if (u.pathname === '/auth/v1/user') { calls.user++; const x = U[tok]; return x ? send(200, { id: x.id, email: 'x@x' }) : send(401, { msg: 'bad jwt' }); }
  if (u.pathname === '/rest/v1/app_users') {
    calls.rest++;
    const id = (u.searchParams.get('user_id') || '').replace('eq.', '');
    const x = Object.values(U).find((v) => v.id === id);
    return send(200, x && x.row ? [x.row] : []);
  }
  send(404, {});
}).listen(8798, () => console.log('mock up'));

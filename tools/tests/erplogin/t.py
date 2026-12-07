import json, urllib.request, urllib.error, sys
B='http://127.0.0.1:8787'; M='http://127.0.0.1:8798'; ORI='https://geosan-erp.gslift2020.workers.dev'
ok=0; bad=0
def call(path, method='GET', headers=None, data=None):
    h=dict(headers or {}); 
    req=urllib.request.Request(B+path, method=method, headers=h, data=(json.dumps(data).encode() if data is not None else None))
    try:
        r=urllib.request.urlopen(req); return r.status, dict(r.headers), r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode()
def chk(name, cond, extra=''):
    global ok,bad
    if cond: ok+=1; print('  ✓',name)
    else: bad+=1; print('  ✗',name,extra)
def bear(t, extra=None): 
    h={'Authorization':'Bearer '+t,'x-gs-admin':'1','Origin':ORI}; h.update(extra or {}); return h
def calls(): return json.loads(urllib.request.urlopen(M+'/__calls').read())
def mode(m): urllib.request.urlopen(M+'/__mode?m='+m).read()

print('사장·과장·이사 통과')
for t in ['tok-boss','tok-gwa']:
    s,h,b=call('/api/admin/me',headers=bear(t)); chk(t+' me 200', s==200 and json.loads(b).get('ok'), (s,b))
s,h,b=call('/api/admin/stats',headers=bear('tok-boss')); chk('사장 stats 200(진짜 관리자 API)', s==200, (s,b[:100]))
chk('허용 머리: 업무앱 주소', {k.lower():v for k,v in h.items()}.get('access-control-allow-origin')==ORI, h)
print('막혀야 하는 것')
s,h,b=call('/api/admin/me',headers=bear('tok-staff')); chk('직원(사원) 403', s==403, (s,b))
s,h,b=call('/api/admin/me',headers=bear('tok-off')); chk('사용 안 함 이사 403', s==403, (s,b))
s,h,b=call('/api/admin/me',headers=bear('tok-none')); chk('app_users 줄 없음 403', s==403, (s,b))
s,h,b=call('/api/admin/me',headers=bear('tok-bad')); chk('모르는 표 401 + login', s==401 and json.loads(b).get('login') is True, (s,b))
s,h,b=call('/api/admin/me',headers={'Authorization':'Basic abc','x-gs-admin':'1'}); chk('Bearer 아닌 머리 401(쿠키로 안 넘어감)', s==401, (s,b))
s,h,b=call('/api/admin/me'); chk('머리·쿠키 없음 401', s==401, (s,b))
s,h,b=call('/api/admin/notices',method='POST',headers={'Authorization':'Bearer tok-boss','Content-Type':'application/json'},data={}); chk('쓰기에 x-gs-admin 없으면 403', s==403, (s,b))
print('다른 주소에서 온 허용 머리')
s,h,b=call('/api/admin/me',headers=bear('tok-boss',{'Origin':'https://evil.example'})); chk('남의 주소엔 허용 머리 없음', 'access-control-allow-origin' not in {k.lower():v for k,v in h.items()}, h)
s,h,b=call('/api/admin/me',method='OPTIONS',headers={'Origin':ORI,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,x-gs-admin,content-type'})
hl={k.lower():v for k,v in h.items()}
chk('OPTIONS 업무앱 주소 204+허용', s==204 and hl.get('access-control-allow-origin')==ORI and 'authorization' in hl.get('access-control-allow-headers',''), (s,h))
s,h,b=call('/api/admin/me',method='OPTIONS',headers={'Origin':'https://evil.example','Access-Control-Request-Method':'POST'})
chk('OPTIONS 남의 주소 허용 없음', 'access-control-allow-origin' not in {k.lower():v for k,v in h.items()}, h)
s,h,b=call('/api/admin/me',headers=bear('tok-bad')); chk('오류 답에도 허용 머리(화면이 읽음)', {k.lower():v for k,v in h.items()}.get('access-control-allow-origin')==ORI, h)
print('1분 저장')
c0=calls(); call('/api/admin/me',headers=bear('tok-gwa')); call('/api/admin/me',headers=bear('tok-gwa')); c1=calls()
chk('같은 표 두 번 → 업무앱에 안 물음', c1==c0, (c0,c1))
print('업무앱 장애')
mode('down'); s,h,b=call('/api/admin/me',headers=bear('tok-new-never-cached')); chk('업무앱 503 → 502(통과 안 됨)', s==502, (s,b)); mode('ok')
print('옛 비밀번호 로그인(비상용)')
s,h,b=call('/api/admin/login',method='POST',headers={'x-gs-admin':'1','Content-Type':'application/json'},data={'password':'testpass123'})
ck=[v for k,v in h.items() if k.lower()=='set-cookie']; chk('비밀번호 로그인 200 + 쿠키', s==200 and ck, (s,b))
cookie=ck[0].split(';')[0] if ck else ''
s,h,b=call('/api/admin/me',headers={'Cookie':cookie}); chk('쿠키로 me 200', s==200, (s,b))
s,h,b=call('/api/admin/login',method='POST',headers={'x-gs-admin':'1','Content-Type':'application/json'},data={'password':'틀린것'}); chk('틀린 비밀번호 401', s==401, (s,b))
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)

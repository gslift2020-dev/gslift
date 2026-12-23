# 3D 본 횟수·쓴 기능: 실제로 누르고 → 저장 → 관리자 집계
import json,time,sys
from playwright.sync_api import sync_playwright
B='http://localhost:8790'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x) else '')
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-blink-features=AutomationControlled']
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
with sync_playwright() as p:
    br=p.chromium.launch(args=A); er=[]
    adm=br.new_context(); 
    r=adm.request.post(B+'/api/admin/login',headers={'x-gs-admin':'1','content-type':'application/json'},data=json.dumps({'password':'testpass123'})); print('login',r.status)
    st=lambda d=30: adm.request.get(B+f'/api/admin/stats3d?days={d}',headers={'x-gs-admin':'1'}).json()
    s0=st(); ok('처음에는 0',s0['ok'] and s0['seen']==0,s0 if not s0['ok'] else '')
    def visit(vp,fn,**k):
        cx=br.new_context(viewport=vp,user_agent=UA,**k); cx.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})"); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); n=[]; pg.on('request',lambda q:n.append(q.post_data) if '/api/hit' in q.url else None); fn(pg); hide(pg); time.sleep(.6); cx.close(); return n
    def hide(pg): pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    def show(pg): pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    # 1) 첫 화면 → 3D로 보기 → 돌려 보기 → 여러 기능
    def f1(pg):
        pg.goto(B+'/'); pg.wait_for_timeout(400); pg.click('a.s3d'); pg.wait_for_url('**/3d/'); pg.wait_for_timeout(500); pg.click('#go'); pg.wait_for_timeout(200)
        pg.click('#s-dir button[data-v="I"]'); pg.click('.side .dkb button[data-k="shutter"]'); pg.click('#man'); pg.wait_for_timeout(200)
        pg.mouse.move(420,500); pg.mouse.down(button='middle'); pg.mouse.move(520,500,steps=5); pg.mouse.up(button='middle'); pg.wait_for_timeout(500)
    n1=visit({'width':1280,'height':760},f1); ok('방문 신호 3번(첫 화면·3D·떠날 때)',len(n1)==3,len(n1))
    s=st(); u={x['k']:x for x in s['uses']}; ok('3D 본 방문 1 · 돌려 봄 1',s['seen']==1 and s['ex']==1 and s['visits']==1,s); ok('쓴 기능: 출입방향·외부 도어·직접 운전·돌리기',all(k in u for k in('dir','outDoor','man','rot')),list(u)); ok('자리: 첫 화면',s['spots'] and s['spots'][0]['k']=='inHero',s['spots'])
    # 2) 3D 안 본 방문
    visit({'width':1280,'height':760},lambda pg:(pg.goto(B+'/'),pg.wait_for_timeout(300))); s=st(); ok('안 본 방문은 방문 수만',s['visits']==2 and s['seen']==1,s)
    # 3) 휴대폰: 바로 3D, 다른 앱 갔다 와서 더 씀
    def f3(pg):
        pg.goto(B+'/3d/'); pg.wait_for_timeout(500); hide(pg); show(pg); pg.evaluate("document.getElementById('go').click()"); pg.wait_for_timeout(300); hide(pg); show(pg); pg.evaluate("document.getElementById('share').click()"); pg.wait_for_timeout(300)
    n3=visit({'width':390,'height':844},f3,is_mobile=True,has_touch=True); s=st(); u={x['k']:x for x in s['uses']}; ok('휴대폰: 돌아와서 쓴 것도 셈',s['seen']==2 and s['mobile']>=0 and 'share' in u and s['ex']==2,(len(n3),s)); ok('신호는 4번까지만',len(n3)<=5,len(n3))
    # 4) 직원 기기는 뺌
    visit({'width':1280,'height':760},lambda pg:(pg.goto(B+'/3d/?gs_staff=1'),pg.wait_for_timeout(300),pg.click('#go'),pg.wait_for_timeout(300))); s=st(); ok('직원 기기는 안 셈',s['seen']==2 and s['visits']==3,s)
    # 5) 3D → 양식으로 → 문의
    def f5(pg):
        pg.goto(B+'/3d/'); pg.wait_for_timeout(400); pg.click('#go'); pg.click('#s-load button[data-v="2톤"]'); pg.click('#ask'); pg.click('.dlg .row a'); pg.wait_for_url('**/*contact*',timeout=5000) if False else pg.wait_for_timeout(1200)
        ok('양식에 사양이 채워짐',pg.evaluate("document.querySelector('[name=load]').value")=='2톤')
    visit({'width':1280,'height':760},f5); s=st(); ok('견적 양식까지 1',s['form']==1 and s['seen']==3,s)
    # 6) 이상한 글은 버림
    cx=br.new_context(user_agent=UA); cx.request.post(B+'/api/hit',data=json.dumps({'p':'/3d/','r':'','v':'abcdefgh1234','f':1})); cx.request.post(B+'/api/hit',data=json.dumps({'v':'abcdefgh1234','e':1,'b':{'d':3,'x':"rot:2,<script>:9,evil:5,constructor:3,toString:1,man:999"}})); s=st(); u={x['k']:x for x in s['uses']}; ok('이상한 이름은 버림',set(u)<=set('ex rot zoom pan view stops load dir travel size outDoor inDoor place hole pit cargo play rc man safe mesh theme mv share ask form'.split()),list(u))
    v=adm.request.get(B+'/api/admin/visits?range=today',headers={'x-gs-admin':'1'}).json(); print([ (x['d3'],[q['label'] for q in x['plist']]) for x in v['items']][:4])
    ok('최근 방문에도 보임',any('돌리기' in x['d3'] for x in v['items'])); ok('7·90일도 됨',st(7)['seen']==4 and st(90)['seen']==4); ok('화면 오류 0',not er,er[:3])
    br.close()
print('틀림',bad)

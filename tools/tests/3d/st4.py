# 방문 기록 길게 보기·모아보기 + 「3D로 보기」 자리 세 곳 + 3D 다녀와도 양식 남음 (2026-12-23). 새 상태 폴더 필요: python3 st4.py <상태폴더>
import json,sys,subprocess,datetime,random
from playwright.sync_api import sync_playwright
B='http://localhost:8790'; STATE=sys.argv[1]; bad=0; W='/home/claude/wr/node_modules/.bin/wrangler'; OUT='/home/claude/w/m/'
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x!='') else '',flush=True)
def sql(q): open('/tmp/q.sql','w').write(q); r=subprocess.run([W,'d1','execute','gslift-db','--local','--persist-to',STATE,'--file','/tmp/q.sql','--json'],capture_output=True,text=True,cwd='/home/claude/gslift'); assert r.returncode==0,r.stdout[-400:]+r.stderr[-400:]
T=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).date(); D=lambda n:(T-datetime.timedelta(n)).isoformat(); random.seed(2)
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']); ad=br.new_context(viewport={'width':1360,'height':900}); H={'x-gs-admin':'1'}
    ad.request.post(B+'/api/admin/login',headers={**H,'content-type':'application/json'},data=json.dumps({'password':'testpass123'})); ad.request.get(B+'/api/admin/stats',headers=H)
    # 자료: 420일 동안 하루 2건(사람) + 로봇·직원 · 정해진 날에 전화 누름
    rows=[]; exp=[]
    SRC=['네이버 광고','네이버 검색','구글 검색','직접 입력·즐겨찾기']
    for n in range(0,398):
        for k in range(2):
            acts=(2 if n%9==0 and k==0 else 0)|(4 if n%4==0 else 0)|(8 if n%10==0 and k else 0); s=SRC[(n+k)%4]; exp.append((n,acts,s))
            rows.append(f"('v{n:04d}x{k}aaaa','{D(n)}','{D(n)} 10:{k}0:00','{D(n)} 10:{k}5:00','{s}','화물리프트','/',1,'/',{k},'경기','Korea Telecom','Chrome 143 · Android','',0,{acts},{30+n%50})")
    rows.append(f"('botaaaaaaa1','{D(1)}','{D(1)} 03:00:00','','직접 입력·즐겨찾기','','/',1,'/',0,'','Amazon','Chrome 143 · Linux','',1,0,0)"); rows.append(f"('staffaaaaa1','{D(1)}','{D(1)} 04:00:00','','직접 입력·즐겨찾기','','/',1,'/',0,'','KT','Chrome 143 · Windows','staff',0,2,0)")
    for i in range(0,len(rows),100): sql("INSERT INTO visits (vid,day,at,last_at,src,kw,landing,pages,plist,mobile,region,net,ua,who,bot,acts,dwell) VALUES "+','.join(rows[i:i+100])+';')
    g=lambda q: ad.request.get(B+'/api/admin/visits?'+q,headers=H).json()
    def want(a,b,f=lambda e:True): return sum(1 for e in exp if a<=e[0]<=b and f(e))
    dm=T.day-1; lm=(T.replace(day=1)-datetime.timedelta(1)); lA=(T-lm).days; lB=(T-lm.replace(day=1)).days
    for q,a,b in(('today',0,0),('yesterday',1,1),('7d',0,6),('month',0,dm),('lastmonth',lA,lB),('90d',0,89)):
        r=g('range='+q); ok(f'{q}: 날짜·합계가 원본과 같음',r['from']==D(b) and r['to']==D(a) and r['sums']['all']==want(a,b) and r['sums']['tel']==want(a,b,lambda e:e[1]&2) and r['sums']['btn']==want(a,b,lambda e:e[1]&4) and r['sums']['form']==want(a,b,lambda e:e[1]&8),(r['from'],r['to'],r['sums']))
    r=g(f'range=custom&from={D(397)}&to={D(0)}&bot=1&staff=1'); ok('398일 전체 · 200건씩',r['sums']['all']==796 and len(r['items'])==200 and r['more'] and r['total']==796,(r['sums']['all'],len(r['items']),r['total']))
    ids=[]; o=0
    while True:
        x=g(f'range=custom&from={D(397)}&to={D(0)}&bot=1&staff=1&offset={o}'); ids+=[i['id'] for i in x['items']]; o+=len(x['items'])
        if not x['more']: break
    ok('더 보기로 끝까지: 빠짐·겹침 없음',len(ids)==796 and len(set(ids))==796,len(ids))
    r=g(f'range=custom&from={D(397)}&to={D(0)}&only=tel'); ok('전화 누름만 = 합계와 같음 · 직원 뺌',r['total']==r['sums']['tel']==want(0,397,lambda e:e[1]&2) and all(i['acts']&2 and i['cls']!='staff' for i in r['items']),r['total'])
    r=g('range=90d&only=tel&src='+'네이버 광고'); ok('전화 누름 + 경로',r['total']==want(0,89,lambda e:e[1]&2 and e[2]=='네이버 광고'),r['total'])
    r=g(f'range=custom&from={D(3)}&to={D(9)}'); ok('날짜를 거꾸로 골라도 됨',r['from']==D(9) and r['to']==D(3)); r=g('range=custom&from=2020-01-01&to=2099-01-01'); ok('너무 넓으면 400일까지',r['from']==D(400) and r['to']==D(0)); r=g("range=custom&from=2026-02-31&to='x"); ok('이상한 날짜는 오늘',r['from']==D(0),(r['from'],r['to'])); r=g('range=90d&only=constructor'); ok('이상한 모아보기 이름은 무시',r['only']=='')
    # 화면
    er=[]
    for tag,vp in(('pc',{'width':1360,'height':900}),('m',{'width':390,'height':844})):
        pg=ad.new_page(); pg.set_viewport_size(vp); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.goto(B+'/admin/'); pg.wait_for_timeout(900); pg.locator('[data-tab=visits]:visible').first.click(); pg.wait_for_timeout(700)
        ok(tag+' 처음은 오늘',pg.inner_text('#vSums .on b')=='2'); pg.click('#vRange [data-r="90d"]'); pg.wait_for_timeout(700); n=int(pg.inner_text('#vSums [data-only=tel] b')); pg.click('#vSums [data-only=tel]'); pg.wait_for_timeout(700)
        ok(tag+' 「전화번호 누름」 누르면 그 줄만',pg.locator('#vList tbody tr').count()==n==want(0,89,lambda e:e[1]&2) and '전화번호 누름' in pg.inner_text('#vOnly'),n); pg.locator('#visitPanel').screenshot(path=OUT+f'real_tel_{tag}.png') if tag=='pc' else pg.screenshot(path=OUT+f'real_tel_{tag}.png')
        pg.click('#vOnly [data-only=""]'); pg.wait_for_timeout(600); ok(tag+' 전체 보기로 · 기본 200줄이면 모두/더 보기',pg.locator('#vList tbody tr').count()==180)
        pg.click('#vRange [data-r=custom]'); pg.fill('#vFrom',D(397)); pg.fill('#vTo',D(0)); pg.click('#vDates button'); pg.wait_for_timeout(900); a=pg.locator('#vList tbody tr').count(); pg.click('#vMore'); pg.wait_for_timeout(900); ok(tag+' 날짜 고르기 · 더 보기',(a,pg.locator('#vList tbody tr').count())==(200,400),a)
        pg.select_option('#vSrc','구글 검색'); pg.wait_for_timeout(700); ok(tag+' 경로로 거르기',set(pg.eval_on_selector_all('#vList .vsrc','e=>e.map(x=>x.textContent)'))=={'구글 검색'}); ok(tag+' 옆 넘침 0',pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0); pg.close()
    ok('관리자 화면 오류 0',not er,er[:3]); er.clear()
    # 「3D로 보기」 자리
    for w in(961,1024,1100,1180,1280,1440):
        pg=br.new_page(viewport={'width':w,'height':800}); L=[]
        for u in('/','/cases.html'):
            pg.goto(B+u); pg.wait_for_timeout(250); L.append(pg.evaluate("[document.documentElement.scrollWidth-innerWidth,new Set([...document.querySelectorAll('#nav a')].map(a=>Math.round(a.getBoundingClientRect().height/20))).size,(a=>{const r=a.getBoundingClientRect();return r.height<50&&r.width>60})(document.querySelector('.n3d')),document.querySelector('.header .cta').getBoundingClientRect().left-document.querySelector('#nav').getBoundingClientRect().right]"))
        ok(f'{w} 위 메뉴 한 줄 · 안 넘침',all(x[0]<=0 and x[1]==1 and x[2] and x[3]>=8 for x in L),L); pg.close()
    UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
    for tag,vp in(('pc',{'width':1280,'height':800}),('m',{'width':390,'height':844}),('s',{'width':360,'height':740})):
        cx=br.new_context(viewport=vp,user_agent=UA,**({'is_mobile':True,'has_touch':True} if tag!='pc' else {})); cx.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})"); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.goto(B+'/'); pg.wait_for_timeout(500)
        ok(tag+' 옆 넘침 0',pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0)
        c=pg.locator('.card3d'); c.scroll_into_view_if_needed(); pg.wait_for_timeout(700); pg.screenshot(path=OUT+f'real_prod_{tag}.png'); (lambda b:pg.mouse.click(b['x']+20,b['y']+8))(c.locator('h3').bounding_box()); pg.wait_for_timeout(700); ok(tag+' 카드를 누르면 설치사례로(전과 같음)','/3d' not in pg.url and pg.evaluate("document.querySelector('#cases').getBoundingClientRect().top")<vp['height'] and pg.evaluate("document.querySelector('#caseTabs .on').dataset.cat")=='fl')
        pg.locator('.p3d').scroll_into_view_if_needed(); pg.click('.p3d'); pg.wait_for_url('**/3d/'); ok(tag+' 카드 단추 → 3D',True); pg.go_back(); pg.wait_for_timeout(500)
        if tag!='pc': pg.click('#menuBtn'); pg.wait_for_timeout(300)
        pg.click('.n3d'); pg.wait_for_url('**/3d/'); ok(tag+' 위 메뉴 → 3D',True); pg.goto(B+'/'); pg.wait_for_timeout(400)
        f=pg.locator('#form'); f.scroll_into_view_if_needed(); f.locator('[name=name]').fill('홍길동'); f.locator('[name=phone]').fill('01012345678'); f.locator('[name=message]').fill('내용 그대로'); f.locator('[name=agree]').check(); pg.locator('#f3d').scroll_into_view_if_needed(); pg.wait_for_timeout(500); pg.screenshot(path=OUT+f'real_form_{tag}.png')
        pg.click('#f3d'); pg.wait_for_url('**/3d/'); pg.wait_for_timeout(500); pg.click('#go'); pg.locator('#s-load button[data-v="2톤"]').click(); pg.locator('#ask').click(); pg.click('.dlg .row a'); pg.wait_for_timeout(1500)
        v=pg.evaluate("(f=>[f.name.value,f.phone.value,f.message.value,f.agree.checked,f.load.value,sessionStorage.getItem('gs_form')])(document.getElementById('form').elements)"); ok(tag+' 3D 다녀와도 적은 글 남고 사양 채워짐',v==['홍길동','010-1234-5678','내용 그대로',True,'2톤',None],v)
        pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(500); cx.close()
    s=ad.request.get(B+'/api/admin/stats3d?days=7',headers=H).json(); sp={x['k']:x['n'] for x in s['spots']}; ok('자리별로 셈',sp.get('inMenu')==3 and sp.get('inProd')==3 and sp.get('inForm')==3,sp)
    pr=br.new_page(); pr.goto(B+'/privacy.html'); t=pr.inner_text('body'); ok('처리방침: 400일 · 3D 이용 기록 · 90일 문구 없음','방문별 기록과 날짜별 집계 자료는 400일 후 삭제' in t and '3D 화면에서 어떤 기능을 썼는지' in t and '기록은 90일' not in t)
    ok('손님 화면 오류 0',not er,er[:3]); br.close()
print('틀림',bad)

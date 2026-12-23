import json,sys
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x) else '')
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
ST=['2개 층','3개 층','4개 층','5개 층','6개 층','7개 층','8개 층 이상']
with sync_playwright() as p:
    br=p.chromium.launch(args=A); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(e.stack[:600])); S=lambda:pg.evaluate('window.__state()'); tk=lambda n,d=.05:pg.evaluate(f'window.__tick({d},{n})')
    def op(q): pg.goto(B+'/3d/?ex=1'+q); pg.evaluate('window.__stop=true;window.__nr=true'); tk(3,1)
    n=0; miss=[]
    for d in 'IZTL':
        for i,st in enumerate(ST):
            N=i+2; c,o=(('semi2','semi2') if i%3==2 else ('shutter','mesh') if i%2 else ('swing','hard'))
            op(f'&dir={d}&stops={st}&cdoor={c}&door={o}&pit={i%2}&h={N*3.6-3.6}'); s=S(); n+=1
            want=sorted(([0,0] if d=='T' else [0])+list(range(1,N)))
            if not(s['N']==N and sorted(s['sdoor'])==want and len(s['FY'])==N): miss.append((d,st,s['N'],s['sdoor']))
            if d=='Z' and s['FS']!=[1 if f%2==0 else -1 for f in range(N)]: miss.append(('Z쪽',s['FS']))
            T=s['TOT']; pg.evaluate(f'for(var i=0;i<{T};i+=4)window.__shot(i,{{mode:"auto"}})')
            fl=set()
            for k in range(0,int(T),2):
                s=pg.evaluate(f'(window.__shot({k},{{}}),window.__state())'); y=round(s['carY']+s['sill'] if s['carY']>.01 else 0,2); fl.add(y)
            for f in s['tf']:
                if not any(abs(y-s['FY'][f])<.02 for y in fl): miss.append(('카가 안 섬',d,N,f))
    ok(f'방향 4 × 층수 7 = {n}가지 한 바퀴: 층마다 문, 카가 그 층에 섬',not miss and not er,(miss[:4],er[:2]))
    # 층 리미트가 층마다
    op('&stops=5개 층&h=14'); s=S(); r=[]
    for f in range(5):
        pg.evaluate(f"window.__play('limit',{f},3.4)"); s=S(); on=[l for l,q in zip(s['lims'],s['lims']) if l[1]>.5]; r.append((f,round(s['carY'],2),len(on)))
    ok('5개 층: 층마다 리미트가 눌림',all(x[2]>=1 for x in r),r)
    # 직접 운전: 한 층씩 끝까지
    op('&stops=4개 층&g=4000.3500.3300&h=10.8'); s=S(); ok('층별 높이 그대로',s['FY']==[0,4,7.5,10.8],s['FY']); pg.click('#man'); r=[]
    for k in range(3): pg.evaluate("document.getElementById('m-up').click()"); tk(300,.05); s=S(); r.append((s['mfl'],round(s['my']+s['sill'],3)))
    ok('▲ 한 번에 한 층씩',r==[(1,4.0),(2,7.5),(3,10.8)],r); pg.evaluate("document.getElementById('m-up').click()"); ok('맨 위에서 ▲ → 안내','이미 4층' in pg.inner_text('#msg'))
    pg.evaluate("document.getElementById('m-door').click()"); tk(200,.05); s=S(); ok('맨 위층 문 열림',s['md'][3]==1 and s['md'][7]==1 and s['md'][0]==0,s['md']); pg.evaluate("document.getElementById('m-dn').click()"); ok('문 열린 채 출발 안 함(인터록)',S()['mfl']==3); pg.evaluate("document.getElementById('m-door').click()"); tk(200,.05)
    pg.evaluate("document.getElementById('m-dn').click()"); tk(10,.05); pg.evaluate("document.getElementById('m-up').click()"); tk(300,.05); ok('내려가다 ▲ → 되돌아감',S()['mfl']==3,S()['my'])
    # 화면 단추를 모두 눌러 봄
    for q in('','&stops=3개 층&dir=I','&stops=8개 층 이상&dir=L','&stops=4개 층&place=건물 외부'):
        op(q); b=pg.locator('.vwb button:visible, #sc button:visible, #tr button:visible, .grp button:visible'); c=b.count()
        for i in range(c):
            if b.nth(i).is_visible(): b.nth(i).click(); tk(3,.3)
        ok(f'단추 {c}개 모두 눌러도 오류 0 {q}',c>15 and not er,er[:1]); er.clear()
    op('&stops=4개 층&dir=Z'); r=[]
    for i in range(4): pg.click('.vwb button[data-v="f2"]'); r.append(round(S()['ty'],1))
    ok('「위층 문」 누를 때마다 다음 층',r[0]<r[1]<r[2] and r[3]==r[0] and pg.inner_text('.vwb button[data-v="f2"]')=='위층 문',r)
    # 칸에 실제로 쳐서
    op(''); pg.evaluate('window.__nr=true')
    def typ(sel,t): pg.click(sel); pg.keyboard.type(t); pg.keyboard.press('Enter'); pg.wait_for_timeout(50)
    typ('#s-travel','4273'); s=S(); ok('2개 층: 4273 → 4,273mm 그대로',s['ST']==4.273 and s['FY'][1]==4.273 and pg.input_value('#s-travel')=='4,273',(s['ST'],s['FY']))
    typ('#s-travel','5.125'); ok('5.125 → 5,125mm(m 로 읽음)',S()['ST']==5.125); typ('#s-travel','12'); ok('12 → 12,000mm',S()['ST']==12)
    typ('#s-travel','70000'); ok('범위 밖은 되돌림',S()['ST']==12 and '확인' in pg.inner_text('#msg')); typ('#s-travel','2100'); s=S(); ok('낮은 값: 적은 값 유지 · 3D 만 최소로',s['ST']==2.1 and s['FY'][1]>2.9 and '그립니다' in pg.inner_text('#n-travel'),(s['ST'],s['FY']))
    pg.click('#s-travel'); pg.keyboard.type('4,5'); pg.keyboard.type('00'); pg.wait_for_timeout(900); ok('치기만 해도 잠시 뒤 3D 바뀜',S()['FY'][1]==4.5,S()['FY']); pg.keyboard.press('Enter')
    pg.select_option('#s-stops','3개 층'); s=S(); ok('층수 3 → 3개 층 · 층별 칸 2개',s['N']==3 and pg.locator('#gaps input').count()==2 and s['ST']==9,(s['N'],s['ST'])); typ('#gaps label:nth-child(2) input','3875'); s=S(); ok('2→3층 3,875 → 합계 8,375',s['ST']==8.375 and pg.input_value('#s-travel')=='8,375' and s['FY']==[0,4.5,8.375],s['FY'])
    typ('#s-travel','8001'); s=S(); ok('전체를 고치면 고르게(합이 정확)',round(sum(s['gaps']),3)==8.001 and s['ST']==8.001,s['gaps']); pg.evaluate("(()=>{var e=document.getElementById('hr');e.value=9;e.dispatchEvent(new Event('input'))})()"); ok('막대로도',S()['ST']==9)
    typ('#gaps label:nth-child(1) input','4750'); pg.select_option('#s-stops','2개 층'); ok('다시 2개 층 → 층별 칸 없음',pg.locator('#gaps').is_hidden() and S()['ST']==4.75,S()['ST']); pg.select_option('#s-stops','3개 층'); typ('#gaps label:nth-child(2) input','3425')
    # 실내/외부 · 구멍 · 물건
    pg.click('#s-place button[data-v="건물 외부"]'); s=S(); ok('외부: 벽·지붕·캐노피',s['plc']==['wall','roof','canopy'],s['plc']); pg.click('#s-place button[data-v="건물 실내"]'); s=S(); ok('실내: 층마다 바닥 구멍',s['plc']==['hole1','hole2'],s['plc']); pg.select_option('#s-hole','공사 중'); ok('구멍 상태',S()['hole']=='공사 중')
    pg.click('#s-cargo'); pg.keyboard.type('롤테이너'); pg.wait_for_timeout(800); ok('롤테이너 → 화물 모양',S()['kind']==['roll']*3,S()['kind']); r=[]
    for w,k in(('드럼통','drum'),('쌀 포대','bag'),('철판·파이프','steel'),('기계 장비','crate'),('박스','box'),('기타',None)): pg.click('#s-cargo'); pg.keyboard.press('Control+A'); pg.keyboard.type(w); pg.wait_for_timeout(700); g=S()['kind']; r.append(g==([k]*3 if k else ['box','drum','crate']))
    ok('물건 낱말 6가지',all(r),r); pg.click('#s-w'); pg.keyboard.press('Control+A'); pg.keyboard.type('1480'); pg.keyboard.press('Enter'); ok('카 가로 1,480 그대로',S()['W']==1.48,S()['W']); tk(200,.2)
    # 공유 주소 왕복 · 문의
    pg.click('#share'); u=pg.input_value('#shurl'); a=S(); pg.goto(u.replace('?','?ex=1&')); pg.evaluate('window.__stop=true;window.__nr=true'); b=S(); ok('공유 주소 왕복',all(a[k]==b[k] for k in('N','gaps','ST','place','hole','W','kind','dir')),(u[-220:],))
    pg.click('#ask'); tx=pg.inner_text('#dbox'); ok('문의 창에 층별','8,175 mm (1→2층 4,750mm · 2→3층 3,425mm)' in tx,tx[:300]); pg.click('#dbox a.p'); pg.wait_for_timeout(2500)
    v=pg.evaluate("(()=>{var f=document.getElementById('form').elements;return [f.stops.value,f.travel.value,f.message.value,f.place.value,f.hole.value,f.cargo.value,f.w.value]})()"); ok('양식에 정확히',v==['3개 층','8.175','층별 높이: 1→2층 4,750mm, 2→3층 3,425mm','건물 실내','공사 중','기타','1480'],v)
    ok('화면 오류 0',not er,er[:2])
    for w in(390,360):
        cx=br.new_context(viewport={'width':w,'height':844},is_mobile=True,has_touch=True); m=cx.new_page(); e2=[]; m.on('pageerror',lambda e:e2.append(str(e))); m.goto(B+'/3d/?ex=1&stops=8개 층 이상'); m.wait_for_timeout(600); m.evaluate('window.__nr=true'); r=m.evaluate("[document.documentElement.scrollWidth-innerWidth,document.querySelectorAll('#gaps input').length,[...document.querySelectorAll('#gaps input')].every(e=>e.scrollWidth<=e.clientWidth+1)]"); ok(f'휴대폰 {w}: 넘침 0 · 층별 7칸',r==[0,7,True] and not e2,(r,e2[:1])); cx.close()
    br.close()
print('틀림',bad)

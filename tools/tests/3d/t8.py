import json,sys,math
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x) else '')
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
with sync_playwright() as p:
    br=p.chromium.launch(args=A); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(e.stack[:600])); S=lambda:pg.evaluate('window.__state()'); tk=lambda n,d=.05:pg.evaluate(f'window.__tick({d},{n})')
    def op(q): pg.goto(B+'/3d/?ex=1'+q); pg.evaluate('window.__stop=true;window.__nr=true'); tk(3,1)
    # 자리·치수
    op('&dir=Z&w=1.5'); s=S()
    ok('상부보강: 마스터 꼭대기 위에 두 줄, 양쪽 마스터를 이음',len(s['tops'])==2 and all(abs(t[1]-s['MH'])<1e-6 and t[0]==0 for t in s['tops']) and s['HH']>=s['MH']+.15,s['tops'])
    ok('마스터 = 카 바깥에서 85(도면 빔 면 35)',abs(s['ms'][1][0]-(1.6/2+.085))<1e-6,s['ms'])
    ok('완충장치 = 한가운데 하나',s['buf'][0]==0 and s['buf'][2]==0,s['buf']); ok('슬로프 1500',s['slp']==1.5)
    lim=lambda: {k:[v for kk,v,y in S()['lims'] if kk==k] for k in('over','limit','limit0')}
    pg.evaluate("window.__play('limit',1,0)"); a=lim(); pg.evaluate("window.__play('limit',1,3.4)"); b=lim(); ok('2층에 서면 층 리미트만 눌림(권과방지는 안 눌림)',b['over']==[0] and b['limit'][0]>.9 and a['limit'][0]==0,(a,b))
    pg.evaluate("window.__play('over',null,4.6)"); c=lim(); ok('더 올라가면 권과방지가 눌림',c['over'][0]>.9,c)
    pg.evaluate("window.__play('limit',0,3.4)"); d=lim(); ok('1층에 서면 1층 리미트가 눌림',d['limit0'][0]>.5,d)
    for q in('Z','I','T','L'):
        for pit in(0,1):
            op(f'&dir={q}&pit={pit}'); pg.evaluate("window.__play('block',1,5.2)"); s=S(); top=.854-s['PIT']; bot=s['sill']+s['carY']-.106; ok(f'{q}{pit} 안전블록 위에 카가 닿음(틈 0~15)',0<=bot-top<.015 and all(abs(abs(v)-1.57)<.01 for v in s['blkth']),(round(bot-top,3),s['blkth']))
    # 모든 움직임 × 방향 × 도어 : 오류 없이 끝까지, 끝나면 원래대로
    n=0
    for q in('&dir=Z','&dir=I&pit=1&door=shutter','&dir=T&cdoor=swing','&dir=L&cdoor=semi2&door=semi2','&dir=Z&door=hard&cdoor=rod&w=1&d=1','&dir=L&w=3&d=3.4&h=9&pit=1'):
        op(q)
        for k in('door','lock','dsw','cdoor','lift','drive','unit','roller','limit','over','slack','buf','block','fall','heavy','horn'):
            m0=S()['mode']; T0=S()['T']; pg.evaluate(f"window.__play('{k}',{'0' if k in('door','lock','dsw','cdoor','horn') else 'null'})"); s=S(); g=s['demo']==k; i=0
            while S()['demo'] and i<80: tk(10,.05); i+=1
            s=S(); n+=1
            if not(g and s['demo'] is None and s['mode']==m0 and i<80): ok(f'{q} {k} 끝까지',False,(g,s['demo'],s['mode'],m0,i))
    ok(f'움직임 {n}가지 끝까지 재생 · 원래 시점으로',not er,er[:2])
    # 오른쪽 클릭: 실제 마우스로 부품을 눌러 바로 재생
    op('&dir=Z&pit=0')
    def rc(name,setup,xyz,want):
        pg.evaluate("window.__shot(.3,{mode:'auto'})"); pg.evaluate(f'window.__shot(.3,{{{setup}}})'); a=pg.evaluate('window.__proj(%s)'%json.dumps(xyz)); pk=pg.evaluate('([x,y])=>window.__pick(x,y)',[a['x'],a['y']]); pg.mouse.click(a['x'],a['y'],button='right'); s=S(); ok(f'우클릭 {name} → 바로 재생',(s['demo']==want if want else True) and not pg.is_visible('#menu'),(pk,s['demo'],s['name'])); pg.evaluate("window.__shot(.3,{mode:'auto'})"); return pk
    pk={ (q['n'],i):q for i,q in enumerate(pg.evaluate('window.__pk()'))}; find=lambda t,i=0:[q for q in pk.values() if t in q['n']][i]
    q=find('인터록'); rc('인터록',f"th:.3,ph:1.4,r:1.6,tx:{q['x']},ty:{q['y']},tz:{q['z']}",[q['x']-.05,q['y']-.012,q['z']+.02],'lock')
    q=find('도어 리미트'); rc('도어 리미트',f"th:.2,ph:1.4,r:1.6,tx:{q['x']},ty:{q['y']},tz:{q['z']}",[q['x']-.06,q['y']+.015,q['z']+.015],'dsw')
    q=find('상부보강'); rc('상부보강',f"th:.4,ph:.8,r:4,tx:0,ty:{q['y']},tz:{q['z']},mesh:true",[.3,q['y'],q['z']+.05],'drive')
    q=find('권과방지'); rc('권과방지 리미트',f"th:2.2,ph:1.3,r:1.6,tx:{q['x']},ty:{q['y']},tz:{q['z']},mesh:true",[q['x']-.01,q['y']+.04,q['z']],'over')
    q=find('체인 이완',1); rc('체인 이완',f"th:1.7,ph:1.4,r:1.6,tx:{q['x']},ty:{q['y']},tz:{q['z']},mesh:true",[q['x']+.03,q['y'],q['z']+.1],'slack')
    q=find('안전블록',1); rc('안전블록',f"th:1.4,ph:1.3,r:2.4,tx:{q['x']},ty:{q['y']},tz:{q['z']},mesh:true",[q['x']+.05,q['y'],q['z']],'block')
    rc('외부 도어',"th:0,ph:1.3,r:6,tx:0,ty:1.2,tz:1",[.4,.75,.84],'door')
    s=S(); rc('모터',f"th:-2.2,ph:1.2,r:3,tx:{s['unit']['x']},ty:.4,tz:{s['unit']['z']}",[s['unit']['x'],.3,s['unit']['z']],'unit')
    k=rc('화물',"th:-.4,ph:1.2,r:6,tx:0,ty:.6,tz:3.4",[0,.9,3.55],None); pg.mouse.click(1,1); q0=pg.evaluate("window.__shot(.3,{th:-.4,ph:1.2,r:6,tx:0,ty:.6,tz:3.4}),window.__proj([0,.9,3.55])"); pg.mouse.click(q0['x'],q0['y'],button='right'); tk(2,.02); s=S(); ok('화물 우클릭 → 싣는 장면',s['name']=='화물 싣기',s['name'])
    pg.evaluate("window.__shot(.3,{th:-.4,ph:1.2,r:6,tx:0,ty:.6,tz:3.4})"); a=pg.evaluate("window.__proj('wk0')"); pg.mouse.click(a['x'],a['y'],button='right'); s=S(); ok('작업자 우클릭 → 장면 재생',not pg.is_visible('#menu'),s['name'])
    # 유니트는 슬로프 위에 못 놓음
    op('&dir=Z&pit=0'); s=S(); a=pg.evaluate("window.__shot(.3,{th:-1,ph:.8,r:13,tx:0,ty:0,tz:0}),window.__proj('unit')"); b=pg.evaluate('window.__proj([0,0,1.9])'); pg.mouse.move(a['x'],a['y']); pg.mouse.down(); pg.mouse.move(b['x'],b['y'],steps=10); pg.mouse.up(); u=S()['unit']; h=s['hz']; ok('모터를 슬로프에 놓으면 끝 바깥으로',u['z']-.24>=h+1.5 or abs(u['x'])>1.1,(u,h)); tk(200,.05); ok('그래도 문 앞 막힘(어리둥절)',S()['blk'],S()['name'])
    # 휴대폰: 길게 누르기
    cx=br.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); m=cx.new_page(); e2=[]; m.on('pageerror',lambda e:e2.append(str(e))); m.goto(B+'/3d/?ex=1'); m.wait_for_timeout(500); m.evaluate('window.__nr=true')
    m.evaluate("window.__shot(.3,{th:0,ph:1.3,r:7,tx:0,ty:1.2,tz:1})"); a=m.evaluate('window.__proj([.4,.75,.84])'); c=cx.new_cdp_session(m); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':a['x'],'y':a['y']}]}); m.wait_for_timeout(1500); d=m.evaluate('window.__state().demo'); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); ok('휴대폰 길게 누르기 → 재생',d=='door',d); ok('휴대폰 조작법 글','길게 누르기' in m.inner_text('#help') and '오른쪽 클릭' not in m.inner_text('#help')); ok('휴대폰 옆 넘침 0',m.evaluate('document.documentElement.scrollWidth-innerWidth')<=0); ok('휴대폰 오류 0',not e2,e2[:2]); cx.close()
    ok('화면 오류 0',not er,er[:2]); br.close()
print('틀림',bad)

# 견적 양식 → 3D 로 확인 → 다시 양식 (과장 12-24): 적은 것만 넘어가고, 고치지 않은 칸은 적은 글 그대로 돌아옴
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x!='') else '',flush=True)
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
GET="()=>{const f=document.querySelector('#quoteForm,form.form')||document.querySelector('[name=stops]').form,o={};['name','phone','stops','load','travel','place','hole','pit','outDoor','inDoor','cargo','w','d','h','message'].forEach(k=>o[k]=f.elements[k].value);const d=f.querySelector('.dir-opt input:checked');o.dir=d?d.value:'';return o;}"
with sync_playwright() as p:
    br=p.chromium.launch(args=A)
    for w,h in((1280,800),(390,844)):
        cx=br.new_context(viewport={'width':w,'height':h},**({'is_mobile':True,'has_touch':True} if w<900 else {})); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.add_init_script("window.__stop=location.pathname.indexOf('/3d')===0;window.__nr=window.__stop")
        def fill(d):
            pg.goto(B+'/'); pg.evaluate('sessionStorage.clear()'); pg.goto(B+'/'); pg.wait_for_timeout(300)
            t=pg.locator('#specToggle')
            if t.is_visible() and t.get_attribute('aria-expanded')!='true': t.click()
            for k,v in d.items():
                if k=='dir': pg.evaluate("v=>{const i=[...document.querySelectorAll('.dir-opt input')].find(i=>i.value===v);i.checked=true;i.dispatchEvent(new Event('change',{bubbles:true}))}",v); continue
                e=pg.locator(f'[name={k}]').first
                e.select_option(v) if e.evaluate('e=>e.tagName')=='SELECT' else e.fill(v)
        def back(): pg.evaluate("document.getElementById('ask').click()"); rows=pg.evaluate("[...document.querySelectorAll('#dbox tr')].map(t=>[t.children[0].textContent,t.children[1].textContent,t.className])"); pg.click('#dbox a.p'); pg.wait_for_url('**/?*'); pg.wait_for_timeout(400); return rows
        S=lambda:(pg.evaluate('window.__tick(.001,1)'),pg.evaluate('window.__state()'))[1]; n=f'{w} '
        fill({}); ok(n+'아무것도 안 적으면 카드 없음',not pg.is_visible('#f3c'))
        full=dict(name='시험',phone='010-1234-5678',stops='3개 층',load='2톤',dir='직관통형 (ㄱ자)',travel='7.25',place='건물 실내',hole='공사 중',pit='이미 파 놓음',outDoor='셔터',inDoor='봉셔터',cargo='롤테이너',w='1700',d='1500',h='2100')
        fill(full); ok(n+'다 적으면 카드 · 11가지',pg.is_visible('#f3c') and '11가지' in pg.inner_text('#f3cT'),pg.inner_text('#f3cT')); g0=pg.evaluate(GET)
        pg.select_option('[name=product]',index=1); ok(n+'테이블 리프트면 카드 없음',not pg.is_visible('#f3c')); pg.select_option('[name=product]',index=0)
        pg.click('#f3c'); pg.wait_for_url('**/3d/?from=form'); s=S()
        ok(n+'3D가 적은 대로',(s['N'],s['cap'],s['dir'],s['ST'],s['door'],s['cdoor'],s['W'],s['D'],s['CH'],s['pit'],s['kind'][0],s['hole'])==(3,'2톤','L',7.25,'shutter','rod',1.7,1.5,2.1,1,'roll','공사 중'),{k:s[k] for k in('N','cap','dir','ST','door','cdoor','W','D','CH','pit','kind','hole','place')})
        ok(n+'바로 돌려 보기 화면 · 안내',pg.evaluate("document.getElementById('stage').classList.contains('ex')") and '11가지' in pg.inner_text('#msg'),pg.inner_text('#msg')); ok(n+'이름·연락처는 안 넘김',not pg.evaluate("/시험|010-/.test(sessionStorage.getItem('gs_to3d'))") and '010' not in pg.url)
        pg.evaluate("location.reload()"); pg.wait_for_timeout(800); ok(n+'새로고침해도 그대로',S()['ST']==7.25)
        rows=back(); g1=pg.evaluate(GET); ok(n+'돌아오면 적은 글 그대로',g1==g0,{k:(g0[k],g1[k]) for k in g0 if g0[k]!=g1[k]}); ok(n+'확인 창 11줄 모두 고른 것',len(rows)==11 and not any(r[2] for r in rows),[r for r in rows if r[2]])
        # 일부만 · 3D가 못 그리는 크기 · 안 맞는 조합 · 3D에서 한 가지 고침
        part=dict(name='시험',travel='4.5',w='3600',outDoor='자동도어',inDoor='셔터',message='원래 글'); fill(part); g0=pg.evaluate(GET); pg.click('#f3c'); pg.wait_for_url('**/3d/?from=form'); m=pg.inner_text('#msg'); s=S(); ok(n+'큰 카는 3D 한도로 그리고 알림',s['W']==3 and '3,600' in m,m); 
        pg.evaluate("document.querySelector('#s-load button[data-v=\"3톤\"]').click()"); rows=back(); g1=pg.evaluate(GET); g0['load']='3톤'; ok(n+'고친 것만 바뀌고 나머지는 적은 글',g1==g0,{k:(g0[k],g1[k]) for k in g0 if g0[k]!=g1[k]}); ok(n+'창에 적은 크기가 그대로',any('3600' in r[1] for r in rows),rows[8])
        fill(dict(outDoor='양개도어',inDoor='자동도어')); pg.click('#f3c'); pg.wait_for_url('**/3d/?from=form'); m=pg.inner_text('#msg'); s=S(); ok(n+'안 맞는 문 조합 처리','조합' in m,(s['door'],s['cdoor'],m))
        # 위 카드도 적은 것이 있으면 이어 감, 없으면 기본 · 메뉴로 온 3D는 옛 값을 안 씀
        fill(dict(stops='4개 층')); pg.click('#f3d'); pg.wait_for_url('**/3d/?from=form'); ok(n+'위 카드도 적은 층수로',S()['N']==4); pg.goto(B+'/3d/'); ok(n+'메뉴로 온 3D는 기본',S()['N']==2 and not pg.evaluate("document.getElementById('stage').classList.contains('ex')"))
        fill({}); pg.click('#f3d'); pg.wait_for_url('**/3d/'); ok(n+'아무것도 안 적었으면 기본 3D',S()['N']==2); ok(n+'오류 0',not er,er[:2]); cx.close()
    br.close()
print('틀림',bad)

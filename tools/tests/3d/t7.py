import sys,json,io,base64,urllib.request
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x) else '')
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
with sync_playwright() as p:
    br=p.chromium.launch(args=A); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(e.stack)); S=lambda:pg.evaluate('window.__state()'); tk=lambda n,d=.05:pg.evaluate(f'window.__tick({d},{n})')
    def op(q): pg.goto(B+'/3d/?ex=1'+q); pg.evaluate('window.__stop=true;window.__nr=true'); tk(3,1)
    # 모든 조합이 오류 없이 한 바퀴
    n=0
    for d in 'IZTL':
        for c in ('shutter','rod','swing','semi2'):
            for o in ('mesh','shutter','semi2','hard'):
                for pit in (0,1):
                    if (c=='semi2')!=(o=='semi2') and c in('semi2','swing') : continue
                    op(f'&dir={d}&cdoor={c}&door={o}&pit={pit}'); pg.evaluate('for(var i=0;i<290;i+=5)window.__shot(i,{})'); n+=1
    ok(f'방향 4 × 도어 조합 × 피트 {n}가지 한 바퀴 오류 0',not er,er[:2])
    op('&dir=T'); ok('1 양방향: 1층 앞·뒤 두 문 + 2층 뒤',sorted(S()['df'])==['0:0','0:180','1:180'],S()['df'])
    op('&dir=L'); s=S(); ok('2 직관통형: 1층 앞 · 2층 왼쪽',s['df']==['0:0','1:-90'],s['df']); m=s['ms']; ok('2 마스터가 뒤·오른쪽에 ㄱ 자',m[0][1]<-.8 and abs(m[0][2]-1.57)<.01 and m[1][0]>.8 and m[1][2]==0,m)
    op('&dir=Z'); s=S(); ok('Z방향은 마주 보는 그대로',s['df']==['0:0','1:180'] and s['ms'][0][0]==-s['ms'][1][0],s['ms'])
    # 3 왼쪽 끌기 = 돌리기(12-24), 우클릭 끌기는 안 돌아감, 우클릭 = 메뉴
    s0=S(); pg.mouse.move(500,330); pg.mouse.down(button='left'); pg.mouse.move(600,360,steps=5); pg.mouse.up(button='left'); s1=S(); ok('3 왼쪽 끌기 → 돌아감',abs(s1['th']-s0['th'])>.2,(s0['th'],s1['th']))
    pg.mouse.down(button='right'); pg.mouse.move(700,330,steps=5); pg.mouse.up(button='right'); s2=S(); ok('3 우클릭 끌기 → 안 움직임',s2['th']==s1['th'] and s2['tx']==s1['tx'])
    u=pg.evaluate("window.__proj('panel')"); pg.mouse.click(u['x'],u['y'],button='right'); ok('3 부품에 우클릭 → 메뉴 대신 움직임',not pg.is_visible('#menu')); pg.evaluate("window.__shot(3,{mode:'auto'})"); pg.evaluate("window.__shot(3,{th:-.5,ph:1.1,r:9,tx:0,ty:1,tz:4})"); a=[q for q in (pg.evaluate('window.__proj([%f,0,%f])'%(X,Z)) for X in (-3,-2,2.2,3) for Z in (2,3,4,5)) if 100<q['x']<900 and 250<q['y']<640 and pg.evaluate('([x,y])=>window.__pick(x,y)',[q['x'],q['y']]) is None][0]; pg.mouse.click(a['x'],a['y'],button='right'); ok('3 빈 바닥 우클릭 → 메뉴',pg.is_visible('#menu'),a); pg.keyboard.press('Escape'); s2=S()
    pg.mouse.move(520,300); pg.mouse.down(button='middle'); pg.mouse.move(560,300,steps=4); pg.mouse.up(button='middle'); s3=S(); ok('3 휠 누른 채 끌기 → 이동',s3['th']==s2['th'] and (s3['tx']!=s2['tx'] or s3['tz']!=s2['tz']))
    ok('3 조작법 글','휠 누른 채 끌기' in pg.inner_text('#help') and '우클릭 끌기' not in pg.inner_text('body'))
    # 4 실턱 · 반짝임
    op('&dir=Z&pit=1&w=1.5'); s=S()['sills']; ok('4 피트 있음: 1·2층 실턱 폭 카박스 바깥+100 · 300 · 15 띄움',[(q['f'],round(q['w'],3),q['d'],q['gap']) for q in s]==[(0,1.7,.3,.015),(1,1.7,.3,.015)],s)
    op('&dir=Z&pit=0'); s=S()['sills']; ok('4 피트 없음: 2층 실턱 (1층 슬로프)',[q['f'] for q in s]==[1])
    f=[]
    for pit in(0,1):
        pg.goto(B+f'/3d/?ex=1&shot=1&pit={pit}'); pg.evaluate('window.__stop=true'); pg.wait_for_timeout(200); fr=[]
        for k in range(5):
            pg.evaluate(f'window.__shot(3,{{th:{-.6+k*.0004},ph:1.2,r:5,tx:0,ty:.3,tz:.9}})'); fr.append(np.asarray(Image.open(io.BytesIO(base64.b64decode(pg.evaluate("document.getElementById('cv').toDataURL('image/png')").split(',')[1]))).convert('L'),dtype=float))
        f.append(int((np.abs(np.diff(np.stack(fr),2,axis=0)).mean(0)>25).sum()))
    ok('4 바닥 반짝임 없음(피트 있음 ≤ 피트 없음 × 1.5)',f[1]<=f[0]*1.5,f)
    # 5 제어반
    op('&dir=Z'); s=S(); ok('5 제어반이 안전망에 붙음',abs(abs(s['panel']['x'])-s['hx']-.12)<.002,s['panel'])
    a=pg.evaluate("window.__proj('panel')"); pg.mouse.move(a['x'],a['y']); a=pg.evaluate("window.__proj([%f,1.25,%f])"%(s['panel']['x'],s['panel']['z'])); pg.mouse.move(a['x'],a['y']); pg.mouse.down(); pg.mouse.move(a['x']+500,a['y']-30,steps=8); pg.mouse.up(); s2=S(); ok('5 끌어도 안전망 면에만',any(abs(abs(v)-h-.12)<.003 for v,h in((s2['panel']['x'],s['hx']),(s2['panel']['z'],s['hz']))),s2['panel'])
    ok('화면 오류 0',not er,er[:2])
    # 문의 양식 채우기
    for w,h,mob in((1280,900,0),(390,844,1)):
        cx=br.new_context(viewport={'width':w,'height':h},is_mobile=bool(mob),has_touch=bool(mob)); q=cx.new_page(); e2=[]; q.on('pageerror',lambda e:e2.append(str(e)))
        q.goto(B+'/'); q.wait_for_timeout(800); r=q.locator('.s3d').bounding_box(); ok(f'{w} 첫 화면 단추 보임(첫 화면 안)',r and r['y']+r['height']<h-60,r)
        ok(f'{w} 옆 넘침 0',q.evaluate('document.documentElement.scrollWidth-innerWidth')<=0); q.locator('.s3d').click(); q.wait_for_url('**/3d/'); q.evaluate('window.__nr=true'); q.click('#go')
        q.click('#s-dir button[data-v="L"]'); q.click('#s-pit button[data-v="1"]'); q.select_option('#s-pitst','공사 중'); q.click('#s-place button[data-v="건물 실내"]'); q.select_option('#s-hole','이미 뚫려 있음'); q.fill('#s-cargo','롤테이너'); q.click('#side .dkb button[data-k="shutter"]')
        q.evaluate("(()=>{var e=document.getElementById('hr');e.value=4.5;e.dispatchEvent(new Event('input'))})()")
        q.click('#ask'); ok(f'{w} 안 고른 줄은 안 고름',q.locator('#dbox tr.off').count()==4,q.locator('#dbox tr.off').all_inner_texts()); q.click('#dbox a.p'); q.wait_for_timeout(2500)
        v=q.evaluate("(()=>{var f=document.getElementById('form').elements,o={};['stops','load','travel','place','hole','pit','outDoor','inDoor','cargo','w','d','h'].forEach(k=>o[k]=f[k].value);o.dir=f.dir.value;return o})()")
        ok(f'{w} 양식에 고른 것만 채워짐',v=={'stops':'','load':'','travel':'4.5','place':'건물 실내','hole':'이미 뚫려 있음','pit':'공사 중','outDoor':'셔터','inDoor':'','cargo':'롤테이너','w':'','d':'','h':'','dir':'직관통형 (ㄱ자)'},v)
        ok(f'{w} 안내 글·펼침',q.is_visible('#from3d') and q.is_visible('select[name=outDoor]')); y=q.evaluate("document.getElementById('contact').getBoundingClientRect().top"); ok(f'{w} 문의 자리로 이동',abs(y)<200,y); q.locator('#from3d').scroll_into_view_if_needed(); q.wait_for_timeout(300); q.screenshot(path=f's_form{w}.png')
        q.goto(B+'/?to=contact&product=fl&from=3d'); q.wait_for_timeout(600); ok(f'{w} 두 번째에는 안 채워짐',not q.is_visible('#from3d')); ok(f'{w} 오류 0',not e2,e2[:2]); cx.close()
    br.close()
print('틀림',bad)

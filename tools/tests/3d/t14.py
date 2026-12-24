# 과장 12-24 12:51: 자동도어 바닥 틈 · 왼쪽 끌기 = 돌리기, 휠 누름 = 이동 · 처음 안내(튜토리얼)
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
B='http://localhost:8787'; bad=0; SH=sys.argv[1] if len(sys.argv)>1 else None
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x!='') else '',flush=True)
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
with sync_playwright() as p:
    br=p.chromium.launch(args=A); er=[]
    def new(w,h,m=0):
        cx=br.new_context(viewport={'width':w,'height':h},**({'is_mobile':True,'has_touch':True} if m else {})); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.add_init_script("window.__stop=true;window.__nr=true"); return cx,pg
    cx,pg=new(1280,800); S=lambda:(pg.evaluate('window.__tick(.001,1)'),pg.evaluate('window.__state()'))[1]
    def shot(n):
        if SH: pg.evaluate("window.__nr=true;window.__tick(.05,30);window.__nr=false;window.__shot(6);window.__nr=true"); pg.wait_for_timeout(300); pg.screenshot(path=f'{SH}/tu_{n}.png')
    for q in('','&dir=I','&dir=L','&dir=T','&pit=1','&stops=3개 층'):
        for d in('&door=semi2&cdoor=semi2','&door=semi2&cdoor=shutter'):
            pg.goto(B+'/3d/?ex=1'+q+d); s=S(); ok('자동도어'+q+d+' 카와 바닥 사이 20',(s['pit'] or s['stepGap']==.02) and all(x['gap']==.02 and x['d']==.5 for x in s['sills']),(s.get('stepGap'),[(x['gap'],x['d']) for x in s['sills']]))
    pg.goto(B+'/3d/?ex=1'); s=S(); ok('양개도어 실턱은 그대로 300 · 15',all(x['gap']==.015 and x['d']==.3 for x in s['sills']))
    # 마우스 조작
    def drag(btn,dx,dy,mod=None,x=480,y=300):
        if mod: pg.keyboard.down(mod)
        pg.mouse.move(x,y); pg.mouse.down(button=btn)
        for i in range(1,9): pg.mouse.move(x+dx*i/8,y+dy*i/8)
        pg.mouse.up(button=btn)
        if mod: pg.keyboard.up(mod)
    def d(a,b): return round(abs(b['th']-a['th']),3),round(abs(b['tx']-a['tx'])+abs(b['ty']-a['ty'])+abs(b['tz']-a['tz']),3)
    pg.evaluate('window.__tick(.05,60)'); drag('left',5,5); a=S(); drag('left',160,0); b=S(); r=d(a,b); ok('왼쪽 끌기 = 돌리기',r[0]>.5 and r[1]<.01,r); a=S(); drag('middle',160,40); b=S(); r=d(a,b); ok('휠 누른 채 끌기 = 이동',r[0]<.01 and r[1]>.3,r); a=S(); drag('left',160,0,'Shift'); b=S(); r=d(a,b); ok('Shift+왼쪽 = 이동',r[0]<.01 and r[1]>.3,r)
    ok('끌기 단추는 돌리기가 켜짐',pg.locator('#tool .on').inner_text()=='돌리기'); pg.click('#tool [data-t="pan"]'); a=S(); drag('left',160,0); b=S(); r=d(a,b); ok('「이동」을 고르면 왼쪽도 이동',r[0]<.01 and r[1]>.3,r)
    # 처음 안내
    vis=lambda:pg.evaluate("document.getElementById('tut').classList.contains('on')"); T=lambda:pg.inner_text('#tut b')
    pg.goto(B+'/3d/'); ok('첫 화면에는 안 뜸',not vis()); shot('x'); pg.click('#go'); ok('직접 돌려 보기를 처음 열면 뜸',vis() and '왼쪽 버튼' in T(),T()); shot(1)
    c=pg.evaluate("(()=>{const r=document.getElementById('tut').getBoundingClientRect(),s=document.getElementById('side').getBoundingClientRect(),v=document.getElementById('cv').getBoundingClientRect();return [(r.left+r.right)/2-(v.left+s.left)/2,(r.top+r.bottom)/2-(v.top+v.bottom)/2]})()"); ok('가운데에 있음',abs(c[0])<14 and abs(c[1])<4,c)
    drag('middle',150,0,x=480,y=390); pg.wait_for_timeout(1100); ok('다른 동작으로는 안 넘어감','왼쪽 버튼' in T()); drag('left',90,0,y=390); ok('조금만 끌면 아직',T()!='좋습니다!'); drag('left',160,0,y=390); ok('안내 위에서 끌어도 돌아가고 「좋습니다」',T()=='좋습니다!',T()); pg.wait_for_timeout(1100); ok('저절로 다음(휠)','휠을 굴려' in T(),T()); shot(2)
    pg.mouse.move(480,300); [pg.mouse.wheel(0,-120) for _ in range(4)]; pg.wait_for_timeout(1200); ok('휠을 굴리면 다음(이동)','휠을 누른 채' in T(),T()); shot(3); drag('middle',170,0); pg.wait_for_timeout(1100); ok('이동하면 다음(부품)','오른쪽 클릭' in T(),T()); shot(4)
    pg.click('#tutx') if 0 else None; pg.click('#tuN'); ok('「다음」으로도 넘어감 · 마지막은 내 사양','마음껏' in T() and pg.evaluate("document.getElementById('stage').classList.contains('tuP')"),T()); shot(5); pg.click('#tuN'); ok('시작하기 → 닫힘',not vis())
    pg.click('#bk'); pg.click('#go'); ok('다시 열면 안 뜸',not vis()); pg.goto(B+'/3d/'); pg.click('#go'); ok('새로 들어와도 안 뜸',not vis()); pg.click('#hp'); ok('「조작법 다시 보기」',vis()); pg.keyboard.press('Escape'); ok('Esc 로 닫힘(화면은 그대로)',not vis() and pg.evaluate("document.getElementById('stage').classList.contains('ex')")); pg.click('#hp'); pg.click('#tuX'); ok('「그만 보기」',not vis()); cx.close()
    cx,pg=new(1024,700); S=lambda:pg.evaluate('window.__state()'); pg.goto(B+'/3d/'); pg.click('#go'); ok('1024 안내가 판과 안 겹침',pg.evaluate("document.getElementById('tut').getBoundingClientRect().right<document.getElementById('side').getBoundingClientRect().left")); cx.close()
    # 휴대폰
    cx,pg=new(390,844,1); pg.goto(B+'/3d/'); pg.click('#go'); pg.wait_for_timeout(300); ok('휴대폰 안내(한 손가락)',vis() and '한 손가락' in T() and pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,T()); shot('m')
    cdp=cx.new_cdp_session(pg); r=pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.75]})()")
    def touch(P0,P1,n=10):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P0)]})
        for k in range(1,n+1): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':a[0]+(b[0]-a[0])*k/n,'y':a[1]+(b[1]-a[1])*k/n,'id':i} for i,(a,b) in enumerate(zip(P0,P1))]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    S=lambda:pg.evaluate('window.__state()'); x,y=r; a=S(); touch([(x-90,y)],[(x+70,y)]); b=S(); q=d(a,b); ok('한 손가락 160px = 돌리기(1/4바퀴 넘게 · 이동 없음)',q[0]>1.57 and q[1]<.01,q); a=S(); touch([(x,y-30)],[(x,y+50)]); b=S(); ok('한 손가락 아래로 = 위에서 내려다봄',a['ph']-b['ph']>.4,round(a['ph']-b['ph'],2)); ok('끌기 단추는 휴대폰도 돌리기',S()['tool']=='rot')
    pg.wait_for_timeout(1100); ok('한 손가락 돌리기 → 다음(두 손가락)','나란히' in T(),T()); shot('m2'); a=S(); touch([(x-120,y),(x-60,y)],[(x+40,y),(x+100,y)],14); b=S(); q=d(a,b); ok('두 손가락 160px 밀기 = 이동(안 돎 · 크기 그대로)',q[0]<.001 and q[1]>.3 and abs(b['r']/a['r']-1)<.02,q); pg.wait_for_timeout(1100); ok('두 손가락 밀기 → 다음(벌리기)','벌려' in T(),T()); shot('m3'); a=S(); touch([(x-30,y),(x+30,y)],[(x-110,y),(x+110,y)],14); b=S(); ok('벌리기 = 확대(안 돎)',b['r']/a['r']<.6 and abs(b['th']-a['th'])<.001,round(b['r']/a['r'],2)); pg.wait_for_timeout(1100); ok('벌리기 → 다음(길게 누르기)','길게' in T(),T()); shot('m4')
    # 첫 화면에서는 3D 위를 밀어도 쪽이 내려감(돌아가지 않음)
    pg.goto(B+'/3d/'); pg.wait_for_timeout(300); a=S(); g=pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();return [r.left+r.width/2,Math.min(innerHeight-60,r.bottom-60)]})()"); touch([(g[0],g[1])],[(g[0],g[1]-260)],16); pg.wait_for_timeout(500); b=S(); ok('첫 화면은 3D 위를 밀면 쪽 스크롤',pg.evaluate('scrollY')>150 and b['mode']==a['mode'] and b['th']==a['th'],(pg.evaluate('scrollY'),b['mode']))
    # 오른쪽 판 스크롤 막대 색(어두운 화면 = 밝은 회색 손잡이 · 바탕 없음 / 밝게 = 어두운 손잡이)
    cx.close(); cx,pg=new(1280,760); pg.goto(B+'/3d/?ex=1'); bar=lambda:pg.evaluate("(()=>{const e=document.querySelector('.pane.on'),c=getComputedStyle(e);return [c.scrollbarColor,c.scrollbarWidth,e.scrollHeight>e.clientHeight,e.scrollWidth<=e.clientWidth]})()"); v=bar(); ok('판 스크롤 막대 어두운 화면',v[0].startswith('rgba(255, 255, 255') and v[0].endswith('rgba(0, 0, 0, 0)') and v[1]=='thin' and v[2] and v[3],v); pg.goto(B+'/3d/?ex=1&light=1'); v=bar(); ok('판 스크롤 막대 밝은 화면',v[0].startswith('rgba(20, 32, 51') and v[0].endswith('rgba(0, 0, 0, 0)'),v)
    # 저장소를 막은 브라우저에서도 멈추지 않음
    cx.close(); cx,pg=new(1280,800); pg.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); pg.goto(B+'/3d/'); pg.click('#go'); pg.click('#tuX'); ok('저장이 막혀도 동작',not vis())
    ok('오류 0',not er,er[:3]); br.close()
print('틀림',bad)

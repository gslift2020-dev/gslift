# 첫 화면(직접 돌려 보기를 누르기 전)에서도 단계 넘기기·빠르기·일시정지·막대가 됨 (과장 12-23 16:11)
from playwright.sync_api import sync_playwright
from PIL import Image; import io
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x!='') else '')
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
with sync_playwright() as p:
    br=p.chromium.launch(args=A)
    for w,h in((1400,820),(1100,700),(1920,950),(1024,700),(390,844),(360,740)):
        cx=br.new_context(viewport={'width':w,'height':h},**({'is_mobile':True,'has_touch':True} if w<900 else {})); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.goto(B+'/3d/'); pg.evaluate('window.__stop=true;window.__nr=true'); S=lambda:pg.evaluate('window.__state()'); tk=lambda n:pg.evaluate(f'window.__tick(.05,{n})'); ex=lambda:pg.evaluate("document.getElementById('stage').classList.contains('ex')")
        tk(2); n0=S()['name']; pg.click('#tnext'); tk(2); n1=S()['name']; pg.click('#tnext'); tk(2); n2=S()['name']; pg.click('#tprev'); tk(1); n3=S()['name']; ok(f'{w} 다음·다음·이전',(n0,n1,n2,n3)==('1층 대기','1층 문 열림','카 셔터 올림','1층 문 열림'),(n0,n1,n2,n3))
        r=[]
        for k in(1,2,4): pg.click(f'#spd [data-r="{k}"]'); t=S()['T']; tk(20); r.append(round((S()['T']-t),2))
        ok(f'{w} 빠르기 1·2·4배',r==[1,2,4],r); pg.click('#pp'); t=S()['T']; tk(20); a=S()['T']==t; pg.click('#pp'); tk(5); ok(f'{w} 일시정지·재생',a and S()['T']>t)
        if not pg.is_visible('#seek'): pg.evaluate("(e=>{e.value=500;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))})(document.getElementById('seek'))")   # 좁은 PC 창(901~1080)에서는 막대만 숨김
        else: b=pg.locator('#seek').bounding_box(); pg.mouse.click(b['x']+b['width']*.5,b['y']+b['height']/2)
        tk(1); s=S(); ok(f'{w} 막대로 가운데로',.45<s['T']/s['TOT']<.55,round(s['T']/s['TOT'],2)); ok(f'{w} 첫 화면 그대로 · 옆 넘침 0 · 오류 0',not ex() and pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0 and not er,er[:2])
        o=pg.evaluate("(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),a=R('#tr'),L=['.copy .cta','.copy .more','#side','#now','#vw','#sc','#man','.foot'];return L.filter(s=>{if(innerWidth<901&&s==='#now')return false;const b=R(s);return a.left<b.right&&b.left<a.right&&a.top<b.bottom-1&&b.top<a.bottom-1})})()"); ok(f'{w} 다른 단추·글과 안 겹침',not o,o)
        if w>900: ok(f'{w} 쪽 스크롤 없음',pg.evaluate('document.documentElement.scrollHeight-innerHeight')<=0)
        pg.evaluate("document.getElementById('go').click()"); tk(2); ok(f'{w} 돌려 보기에서도 그대로 보임',ex() and pg.is_visible('#tr') and pg.locator('#spd .on').inner_text()=='4배'); cx.close()
    br.close()
print('틀림',bad)

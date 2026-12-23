import sys,json
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if not c or x else '')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
    for w,h,mob in [(1280,800,0),(390,844,1),(360,740,1)]:
        cx=br.new_context(viewport={'width':w,'height':h},is_mobile=bool(mob),has_touch=bool(mob),permissions=['clipboard-read','clipboard-write'])
        cx.route('**/static.cloudflareinsights.com/**',lambda r:r.abort()); 
        pg=cx.new_page(); er=[]; bads=[]
        pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
        pg.on('response',lambda r:bads.append((r.status,r.url)) if r.status>=400 and 'localhost' in r.url else None)
        ext=[]; pg.on('request',lambda r:ext.append(r.url) if 'localhost' not in r.url and not r.url.startswith(('data:','blob:')) else None)
        pg.goto(B+'/3d',wait_until='load'); pg.evaluate('window.__nr=true'); pg.wait_for_timeout(300)
        S=lambda:pg.evaluate('window.__state()')
        t0=S()['T']; pg.wait_for_timeout(700); ok(f'{w} 자동 재생',S()['T']>t0)
        ov=lambda:pg.evaluate('document.documentElement.scrollWidth-innerWidth')
        ok(f'{w} 옆 넘침 0 (처음)',ov()<=0,ov())
        pg.click('#go'); pg.wait_for_timeout(200); ok(f'{w} 조작 화면',pg.is_visible('#side')); ok(f'{w} 옆 넘침 0 (조작)',ov()<=0,ov())
        pg.click('#s-dir button[data-v="I"]'); ok(f'{w} 일방향',S()['one']==True)
        pg.click('#s-pit button[data-v="1"]'); pg.click('#s-load button[data-v="2톤"]'); pg.select_option('#s-stops','3개 층')
        pg.fill('#s-w','2000'); pg.press('#s-w','Tab'); pg.fill('#s-d','2500'); pg.press('#s-d','Tab'); pg.fill('#s-h','2200'); pg.press('#s-h','Tab')
        pg.click('#side .ckb button[data-k="swing"]'); pg.click('#side .dkb button[data-k="semi2"]'); 
        pg.evaluate("(()=>{var e=document.getElementById('hr');e.value=6;e.dispatchEvent(new Event('input'))})()")
        a=S(); ok(f'{w} 안 파는 조합은 카 문도 같이 바뀜',a['cdoor']=='semi2' and a['door']=='semi2')
        pg.click('#share'); url=pg.input_value('#shurl'); ok(f'{w} 공유 주소',url.startswith(B+'/3d/?'),url if w==1280 else '')
        pg.click('#dbox button.p'); pg.wait_for_timeout(100); ok(f'{w} 주소 복사',pg.evaluate('navigator.clipboard.readText()')==url)
        ok(f'{w} 공유 창 시안 글 없음','시안' not in pg.inner_text('body'))
        pg.locator('#dbox .row button',has_text='닫기').click()
        pg.click('#ask'); ok(f'{w} 문의 표 11줄',pg.locator('#dbox tr').count()==11); 
        ok(f'{w} 문의 창 시안 글 없음','시안' not in pg.inner_text('#dbox')); href=pg.get_attribute('#dbox a.p','href'); ok(f'{w} 양식으로',href=='/?to=contact&product=fl&from=3d',href)
        p2=cx.new_page(); e2=[]; p2.on('pageerror',lambda e:e2.append(str(e))); p2.goto(url); p2.evaluate('window.__nr=true'); p2.wait_for_timeout(200); c=p2.evaluate('window.__state()')
        ks=['door','cdoor','W','D','CH','ST','pit','dir','cap','stops']; ok(f'{w} 공유 주소를 열면 같은 사양',all(a[k]==c[k] for k in ks) and not e2,{k:(a[k],c[k]) for k in ks if a[k]!=c[k]} or ''); p2.close()
        pg.locator('#dbox .row button',has_text='닫기').click()
        pg.click('#man'); pg.click('#m-door'); pg.evaluate('window.__tick(.1,40)'); pg.click('#m-up'); ok(f'{w} 문 열린 채 안 움직임',S()['mcar']==0 and '문이 열려' in pg.inner_text('#msg'))
        pg.click('#m-door'); pg.evaluate('window.__tick(.1,40)'); pg.click('#m-up'); pg.evaluate('window.__tick(.1,120)'); ok(f'{w} 한 층 올라감',S()['mfl']==1)
        pg.click('#bk'); pg.wait_for_timeout(100); ok(f'{w} 처음 화면으로',pg.is_visible('#go'))
        for s in ['.nav .call']: ok(f'{w} 위 줄 문의 단추',pg.get_attribute(s,'href')=='/?to=contact&product=fl')
        ok(f'{w} 화면 오류 0',not er,er[:3]); ok(f'{w} 못 받은 파일 0',not bads,bads[:3]); print('   바깥 주소:',sorted({u.split("/")[2] for u in ext}))
        cx.close()
    # 3D 못 여는 기기
    b2=p.chromium.launch(args=['--disable-gpu','--disable-3d-apis','--disable-software-rasterizer'])
    pg=b2.new_page(viewport={'width':390,'height':844}); er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.goto(B+'/3d/'); pg.wait_for_timeout(400)
    ok('3D 안 되는 기기: 안내 보임',pg.is_visible('#no3d') and not er,er[:2]); pg.screenshot(path='no3d.png'); b2.close(); br.close()
print('틀림',bad); sys.exit(bad>0)

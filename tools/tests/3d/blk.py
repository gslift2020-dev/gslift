from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(e.stack))
    pg.goto('http://localhost:8787/3d/?ex=1'); pg.evaluate('window.__stop=true;window.__nr=true;window.__tick(1,3)')
    S=lambda:pg.evaluate('window.__state()')
    pg.evaluate('window.__tick(.05,30)'); a=pg.evaluate("window.__proj('unit')"); st=pg.evaluate("window.__proj('car')")
    print('유니트',a,S()['T'])
    pg.mouse.move(a['x'],a['y']); pg.mouse.down(); 
    best=None
    for x in range(300,900,20):
        for y in range(380,680,20):
            pg.mouse.move(x,y); u=S()['unit']; d=abs(u['x'])+abs(u['z']-1.95)
            if best is None or d<best[0]: best=(d,x,y)
    pg.mouse.move(best[1],best[2])
    print(S()['unit'],S()['lim']); pg.mouse.up()
    print('놓은 뒤',S()['name'],S()['T'],S()['blk']); pg.evaluate('window.__tick(.05,90)'); print(S()['name'],S()['T'],S()['blk'],S()['cf'],pg.inner_text('#msg'))
    T0=S()['T']; pg.evaluate('window.__tick(.05,60)'); assert S()['T']==T0
    pg.evaluate('window.__nr=false;window.__shot(window.__state().T,{});window.__tick(.05,1)'); pg.screenshot(path='s_bk1.png',timeout=90000)
    pg.evaluate('window.__nr=true;window.__tick(.05,50);window.__nr=false;window.__shot(window.__state().T,{th:.1,ph:1.35,r:4.5,tx:0,ty:1.2,tz:2.6});window.__tick(.05,1)'); pg.screenshot(path='s_bk2.png',timeout=90000)
    pg.evaluate("window.__nr=true"); pg.click('#zi'); pg.click('.top .vwb button[data-v=auto]'); pg.evaluate('window.__tick(.05,80);window.__nr=false;window.__tick(.05,1)'); pg.screenshot(path='s_bk3.png',timeout=90000); pg.evaluate('window.__nr=true'); a=pg.evaluate("window.__proj('unit')"); pg.mouse.move(a['x'],a['y']); pg.mouse.down(); 
    for k in range(1,11): pg.mouse.move(a['x']-30*k,a['y']+14*k)
    pg.mouse.up(); pg.evaluate('window.__tick(.05,4)'); print('치움',S()['unit'],S()['blk'],pg.inner_text('#msg')); pg.evaluate('window.__tick(.05,60)'); print(S()['T'],S()['name'],er)
    br.close()

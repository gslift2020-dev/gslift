# 과장 12-24 11:42: 팔이 안 꺾임 · 문 앞에서 등을 안 돌림 · 셔터·봉셔터를 선 채로(첫 화면에서도) · 버튼을 누르고 출발 · 첫 화면에서 모든 사양과 안전 항목
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x!='') else '',flush=True)
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
MOVE='''()=>{window.__chk=1;const S=window.__state(),TOT=+S.TOT,dt=.04,P={},o={turn:0,w:0,el:0,low:9,ln:0,miss:0,go:0,press:0,bad:[]},pl=window.__plan().split('\\n').slice(1).map(l=>{const m=l.trim().split(/\\s+/);return [parseFloat(m[1]),m.slice(3).join(' ')]});
for(let i=1;i<pl.length;i++)if(/(올라가는|내려가는) 중/.test(pl[i][1])){o.go++;if(/버튼 누름/.test(pl[i-1][1])){window.__at(pl[i][0]+.02);const s=window.__state();if(s.bon&&s.bon[1]===(/올라/.test(pl[i][1])?'up':'dn'))o.press++;else o.bad.push([pl[i],s.bon])}else o.bad.push(pl[i])}
let ph=0;for(let t=0;t<TOT;t+=dt){while(ph<pl.length-1&&pl[ph+1][0]<=t)ph++;window.__at(t);window.__crew().forEach((c,i)=>{c.w=[...c.w];if(!c.vis){delete P[i];return}const p=P[i];o.low=Math.min(o.low,c.by);o.ln=Math.max(o.ln,Math.abs(c.ln));o.miss=Math.max(o.miss,...c.miss);if(p){let d=c.th-p.th;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)/dt>o.w){o.w=Math.abs(d)/dt;o.wat=[t.toFixed(2),pl[ph][1],i]}
c.el.forEach((e,k)=>{const q=p.el[k];if(c.w[k]>0&&Math.abs(c.w[k]-p.w[k])<.5){const v=Math.hypot(e[0]-q[0]-(c.x-p.x),e[1]-q[1],e[2]-q[2]-(c.z-p.z))/dt;if(v>o.el){o.el=v;o.at=[t.toFixed(2),pl[ph][1]]}}})}P[i]=c})}
for(const k in o)if(typeof o[k]==='number')o[k]=+o[k].toFixed(3);return o}'''
# 문 앞에서 물러서거나 다가설 때 문에서 고개를 60도 넘게 돌리는가: 문 여닫는 단계에서 그 층 작업자의 몸 방향
BACK='''()=>{const pl=window.__plan().split('\\n').slice(1).map(l=>{const m=l.trim().split(/\\s+/);return [parseFloat(m[1]),parseFloat(m[2]),m.slice(3).join(' ')]}),S=window.__state();let mx=0,at='';
for(const [t0,d,n] of pl){if(!/(문 열림|올림|내림|닫힘|올라감|내려옴)/.test(n)||/중/.test(n))continue;const mid=[];for(let t=t0+.02;t<t0+d-.02;t+=.05){window.__at(t);const C=window.__crew(),c=C.filter(c=>c.vis&&Math.max(...c.w)>=0).sort((a,b)=>Math.abs(a.y-window.__state().carY)-Math.abs(b.y-window.__state().carY))[0];const base=S.dir==='L'&&c.f?-Math.PI/2:(S.FS[c.f]>0?Math.PI:0),bb=S.dir==='L'&&c.f?Math.PI/2:base;const a=Math.abs(Math.atan2(Math.sin(c.th-bb),Math.cos(c.th-bb)));if(a>mx){mx=a;at=n+' '+t.toFixed(1)+' f'+c.f}}}return [Math.round(mx*57.3),at]}'''
with sync_playwright() as p:
    br=p.chromium.launch(args=A); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.add_init_script("window.__stop=true;window.__nr=true")
    for first in(1,0):
        for q in('&door=shutter&dir=I','&door=shutter&cdoor=rod','&door=mesh&cdoor=rod&dir=I','','&door=hard&cdoor=swing','&door=semi2&cdoor=semi2','&w=3&d=3&door=shutter','&stops=3개 층&dir=L','&dir=T&pit=1&door=shutter'):
            pg.goto(B+'/3d/?'+('' if first else 'ex=1')+q)
            if first and q not in('&door=shutter&dir=I','&door=shutter&cdoor=rod'): continue
            r=pg.evaluate(MOVE); n=('첫 화면 ' if first else '')+(q or '기본')
            ok(n+' 선 채로(무릎 5cm·12° 안)',r['low']>.87 and r['ln']<.21,(r['low'],r['ln'])); ok(n+' 팔꿈치가 안 뒤집힘 · 손이 닿음',r['el']<6.5 and r['miss']<.03,(r['el'],r.get('at'),r['miss'])); ok(n+' 몸 돌리는 빠르기',r['w']<5,(r['w'],r['wat'])); ok(n+' 카가 떠날 때마다 버튼을 누름',r['go']==r['press'] and r['go']>5,(r['go'],r['press'],r['bad'][:2]))
            if 'swing' not in q and 'semi' not in q: b=pg.evaluate(BACK); ok(n+' 문을 여닫는 동안 등을 안 돌림',b[0]<=75,b)
    # 직접 운전: 버튼을 누른 뒤 출발
    S=lambda:pg.evaluate('window.__state()'); tk=lambda n:pg.evaluate(f'window.__tick(.05,{n})')
    pg.goto(B+'/3d/'); tk(2); pg.click('#man'); tk(3); ok('첫 화면에서 직접 운전 · 글은 감춤',S()['man'] and S()['nc'] and not pg.evaluate("document.getElementById('stage').classList.contains('ex')"))
    pg.click('#m-up'); seen=0; mv=None
    for i in range(60):
        tk(1); s=S(); seen=seen or (s['bon'] and s['bon'][1]=='up'); 
        if s['mv']: mv=i; break
    ok('▲ 버튼을 누른 뒤 1.5초 안에 출발',seen and mv is not None and mv<30,(seen,mv)); tk(10); pg.click('#m-es'); y=S()['my']; tk(5); ok('비상정지는 바로 멈춤',S()['my']==y and S()['mes']); pg.click('#m-es'); tk(30); pg.click('#m-up'); tk(260); ok('다시 올라가 2층',S()['mfl']==1,S()['mfl']); pg.click('#m-door'); tk(260); ok('도착한 층 문을 엶',S()['md'][1]>.99,S()['md']); pg.click('#m-exit'); tk(3); ok('자동 재생으로 돌아오면 글이 다시',not S()['nc'])
    # 첫 화면에서 전부 바꾸기
    for w,h in((1280,800),(1024,700),(390,844)):
        cx=br.new_context(viewport={'width':w,'height':h},**({'is_mobile':True,'has_touch':True} if w<900 else {})); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.add_init_script("window.__stop=true;window.__nr=true"); pg.goto(B+'/3d/'); tk(3)
        for q in('.side .dkb [data-k="shutter"]','.side .ckb [data-k="rod"]','#s-place [data-v="건물 외부"]','#s-place [data-v="건물 실내"]','#s-pit [data-v="1"]','#s-dir [data-v="I"]','#s-load [data-v="2톤"]'): pg.click(q)
        pg.select_option('#s-pitst','공사 중'); pg.select_option('#s-stops','3개 층'); pg.select_option('#s-hole','공사 중'); pg.fill('#s-cargo','롤테이너')
        for k,v in(('w','1800'),('d','1600'),('h','2200')): pg.fill('#s-'+k,v); pg.locator('#s-'+k).blur()
        pg.fill('#s-travel','7300'); pg.locator('#s-travel').blur(); pg.wait_for_timeout(700); tk(2); s=S()
        ok(f'{w} 돌려 보기를 안 눌러도 11가지가 모두 바뀜',(s['door'],s['cdoor'],s['pit'],s['dir'],s['cap'],s['N'],s['ST'],s['W'],s['D'],s['CH'],s['kind'][0],s['hole'])==('shutter','rod',1,'I','2톤',3,7.3,1.8,1.6,2.2,'roll','공사 중') and not pg.evaluate("document.getElementById('stage').classList.contains('ex')"),(s['door'],s['cdoor'],s['pit'],s['dir'],s['cap'],s['N'],s['ST'],s['W'],s['D'],s['CH'],s['kind'],s['hole'],s['place']))
        pg.click('#ask'); r=pg.evaluate("[...document.querySelectorAll('#dbox tr')].filter(t=>!t.className).length"); ok(f'{w} 견적 창에 11가지 모두',r==11,r); pg.keyboard.press('Escape')
        pg.click('#cta2'); tk(2); n=0
        for i in range(12): pg.locator('#safe>li>button').nth(i).click(); tk(3); n+=S()['mode']=='focus' and pg.locator('#safe>li>button').nth(i).get_attribute('class')=='on'
        ok(f'{w} 안전 12항목을 첫 화면에서 모두 봄',n==12,n)
        if w>900: pg.click('#bk')
        else: pg.click('#side .tabs [data-tab="spec"]')
        tk(3); pg.wait_for_timeout(500); ok(f'{w} 처음 화면으로 돌아옴',pg.is_visible('#go') and pg.is_visible('#pn-spec') and pg.evaluate("getComputedStyle(document.querySelector('.copy')).opacity")!='0',S()['mode'])
        ok(f'{w} 옆 넘침 0',pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0)
        if w<900: pg.evaluate("document.querySelector('#s-pit').scrollIntoView({block:'end',behavior:'instant'})"); t=pg.evaluate("[document.getElementById('cv').getBoundingClientRect().top,document.getElementById('cv').clientHeight/innerHeight]"); ok('휴대폰: 사양을 고를 때 3D가 위에 보임',abs(t[0])<2 and t[1]<.5,t)
        cx.close()
    ok('오류 0',not er,er[:3]); br.close()
print('틀림',bad)

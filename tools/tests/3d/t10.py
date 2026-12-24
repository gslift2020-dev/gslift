# 과장 12-23 13:52 요청 7가지: 검색 · 두 손가락 돌리기 · 쪽 스크롤 없음 · 사람이 여는 문 · 직접 운전 단추 층 이름 · 유압호스 길
import json,math,urllib.request
from playwright.sync_api import sync_playwright
B='http://localhost:8787'; bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print(('  ok ' if c else 'FAIL ')+n,x if (not c or x) else '',flush=True)
A=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
WALK='''()=>{window.__stop=true;window.__nr=true;window.__chk=1;const S=window.__state();const o={hand:S.hand,TOT:S.TOT,miss:0,jump:0,near:9,alone:0};let P=null;const dt=.05;
 for(let t=0;t<S.TOT+3;t+=dt){window.__at(t);const C=window.__crew();C.forEach((c,i)=>{o.miss=Math.max(o.miss,...c.miss);o.near=Math.min(o.near,Math.hypot(c.x-c.kx,c.z-c.kz));if(P)o.jump=Math.max(o.jump,Math.hypot(c.x-P[i].x,c.z-P[i].z)/dt);});P=C;
  // 문이 움직이는 동안에는 그 층 작업자의 손이 닿아 있거나(당김·들어 올림) 문 앞에 있어야 함
  const d=window.__leaf();if(o.pd)d.forEach((v,i)=>{if(Math.abs(v.v-o.pd[i].v)>1e-4&&!v.auto){const c=C.find(q=>q.f===v.f);if(!c||Math.max(...c.w)<.5)o.alone++;}});o.pd=d;}
 delete o.pd;return o;}'''
with sync_playwright() as p:
    h=urllib.request.urlopen(B+'/3d/').read().decode(); ok('검색: noindex 없음 · canonical','noindex' not in h and 'rel="canonical" href="https://gslift.kr/3d/"' in h)
    br=p.chromium.launch(args=A); pg=br.new_page(viewport={'width':1280,'height':800}); er=[]; pg.on('pageerror',lambda e:er.append(e.stack[:500])); S=lambda:pg.evaluate('window.__state()'); tk=lambda n,d=.05:pg.evaluate(f'window.__tick({d},{n})')
    def op(q): pg.goto(B+'/3d/?ex=1'+q); pg.evaluate('window.__stop=true;window.__nr=true')
    # 쪽 스크롤 없음
    for w,hh in((1280,800),(1920,950),(1366,625),(1024,700)):
        pg.set_viewport_size({'width':w,'height':hh}); op(''); r=pg.evaluate("[document.documentElement.scrollHeight-innerHeight,document.body.scrollHeight-innerHeight,document.querySelector('.foot').getBoundingClientRect().bottom-innerHeight,document.querySelector('.pane.on').scrollHeight>document.querySelector('.pane.on').clientHeight,document.getElementById('cv').clientHeight]"); ok(f'{w}×{hh} 맨 오른쪽 스크롤 없음 · 안내 글 보임 · 내 사양만 스크롤',r[0]<=0 and r[1]<=0 and abs(r[2])<1 and r[3] and r[4]>400,r)
    pg.set_viewport_size({'width':1280,'height':800})
    # 직접 운전 단추
    for n in(2,3,6):
        op(f'&stops={n}개 층&dir=Z'); pg.click('#man'); tk(2); L=[]
        s=S(); ok(f'{n}층 처음: ▲ 2층으로 · ▼ 맨 아래층',(s['up'],s['dn'])==('▲ 2층으로','▼ 맨 아래층'),(s['up'],s['dn']))
        for f in range(1,n):
            pg.click('#m-up'); tk(40); s=S(); m=(s['up'],s['dn'])==(f'▲ {f+1}층으로',f'▼ {f}층으로'); tk(400); s=S(); e=('▲ 맨 위층' if f==n-1 else f'▲ {f+2}층으로',f'▼ {f}층으로'); L.append(m and (s['up'],s['dn'])==e and s['mfl']==f)
        ok(f'{n}층 한 층씩 올리며 단추 글이 층에 맞음(움직이는 중에도)',all(L),L)
        pg.click('#m-dn'); tk(400); s=S(); ok(f'{n}층 내려오면',s['mfl']==n-2 and s['up']==f'▲ {n}층으로',(s['up'],s['dn']))
        pg.click('#m-door'); tk(300); s=S(); ok(f'{n}층 문 열기 끝까지',s['md'][n-2]==1 and s['md'][n+n-2]==1); pg.click('#m-door'); tk(300); ok(f'{n}층 문 닫기',max(S()['md'])==0)
    # 사람이 여는 문: 손이 닿음 · 튀지 않음 · 화물과 안 겹침 · 혼자 움직이는 문 0
    for q in('','&dir=I&pit=1','&dir=T&cdoor=swing','&dir=L','&dir=L&cdoor=swing&pit=1','&door=hard&cdoor=rod&w=1&d=1','&door=shutter','&w=3&d=3.4&dir=I','&w=3&d=3&dir=L&cdoor=swing','&door=semi2&cdoor=shutter','&w=2&d=2','&stops=3개 층&dir=Z&w=2.4','&stops=5개 층&dir=L&door=hard&cdoor=swing'):
        op(q); r=pg.evaluate(WALK); ok(f'{q or "기본"} 사람이 여닫음',r['hand'] and r['miss']<.05 and r['jump']<3.2 and r['near']>.85 and r['alone']==0,{k:(round(v,3) if isinstance(v,float) else v) for k,v in r.items()})
    op('&door=semi2&cdoor=semi2'); r=pg.evaluate(WALK); ok('자동도어끼리는 저절로(전과 같음)',not r['hand'] and r['TOT']<340,r['TOT'])
    # 유압호스: 문이 난 앞쪽(문턱 앞)을 지나지 않음 · 뒤쪽 길에 밴드
    for q in('&dir=I','&dir=Z','&dir=T','&dir=L','&dir=T&pit=1','&dir=Z&pit=1','&dir=L&pit=1','&dir=I&w=3&d=3.4','&dir=Z&w=1&d=1','&dir=Z&door=semi2&cdoor=semi2'):
        op(q); s=S(); H=pg.evaluate('window.__hose()'); fr=[l for l in H if any(abs(x-s['cX'])<s['W']/2+.1 and z>s['hz']-.3 for x,y,z in l['p'])]; bk=[l for l in H if sum(1 for x,y,z in l['p'] if z<-(s['hz']-.2))>=2]; ok(f'{q} 호스가 앞문 쪽을 안 지남 · 뒤쪽에 모음 · 밴드',not fr and bk and s['band']>=3,(len(H),len(fr),len(bk),s['band']))
    # 유니트를 옮겨도 앞문을 가로지르지 않음(문 앞에 일부러 놓은 때는 빼고)
    for q in('&dir=Z','&dir=T','&dir=L'):
        op(q); r=pg.evaluate("[[3,0],[2.5,-2],[0,-3],[-3,2.5],[3,3],[-1.8,3.2]].map(u=>{window.__unit(u[0],u[1]);const s=window.__state();return window.__hose().some(l=>l.p.some(a=>Math.abs(a[0]-s.cX)<s.W/2&&a[2]>s.hz-.3&&a[2]<s.hz+.2))})"); ok(f'{q} 유니트를 옮겨도 문 앞을 안 지남',not any(r),r)
    ok('PC 화면 오류 0',not er,er[:2])
    # 휴대폰 두 손가락
    cx=br.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); m=cx.new_page(); e2=[]; m.on('pageerror',lambda e:e2.append(str(e))); m.goto(B+'/3d/?ex=1'); m.wait_for_timeout(500); m.evaluate("window.__nr=true;document.getElementById('cv').scrollIntoView({block:'center'})"); c=cx.new_cdp_session(m); bx=m.evaluate("(r=>[r.left,r.top,r.width,r.height])(document.getElementById('cv').getBoundingClientRect())"); mx,my=bx[0]+bx[2]/2,bx[1]+bx[3]/2; st=lambda:m.evaluate('window.__state()')
    def two(a,b,n=12):   # a·b = 시작·끝 [(x,y),(x,y)] (가운데에서)
        T=lambda t,P:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':mx+x,'y':my+y,'id':i} for i,(x,y) in enumerate(P)]})
        s0=st(); T('touchStart',[a[0]]); T('touchStart',a)
        for i in range(1,n+1): k=i/n; T('touchMove',[(a[j][0]+(b[j][0]-a[j][0])*k,a[j][1]+(b[j][1]-a[j][1])*k) for j in(0,1)])
        T('touchEnd',[]); s1=st(); return s1['th']-s0['th'],s1['ph']-s0['ph'],s1['r']/(s0['r']*(s0['zoomK'] if s0['mode']!='free' else 1)),s1['demo'],abs(s1['tx']-s0['tx'])+abs(s1['ty']-s0['ty'])+abs(s1['tz']-s0['tz'])
    y0=m.evaluate('scrollY'); r=two([(-60,0),(20,0)],[(40,0),(120,0)]); ok('두 손가락 나란히 옆으로 100px → 화면 이동(안 돎, 크기 그대로 · 12-24)',abs(r[0])<.001 and r[4]>.3 and abs(r[2]-1)<.02,[round(v,3) if v else v for v in r])
    r=two([(-40,-60),(40,-60)],[(-40,40),(40,40)]); ok('두 손가락 아래로 100px → 이동(안 돎)',abs(r[1])<.001 and r[4]>.3 and abs(r[2]-1)<.02,[round(v,3) if v else v for v in r])
    r=two([(-40,0),(40,0)],[(-100,0),(100,0)]); ok('벌리면 확대(거의 안 돎)',r[2]<.55 and abs(r[0])<.1,[round(v,3) if v else v for v in r])
    a=math.radians(40); r=two([(-60,0),(60,0)],[(-60*math.cos(a),-60*math.sin(a)),(60*math.cos(a),60*math.sin(a))]); ok('비틀어도 안 돎(돌리기는 한 손가락)',abs(r[0])<.001,round(math.degrees(r[0]),2))
    ok('돌리는 동안 쪽이 안 움직임',m.evaluate('scrollY')==y0); ok('휴대폰 조작법 글','한 손가락 돌리기' in m.inner_text('#help') and '두 손가락 밀기 이동' in m.inner_text('#help')); ok('휴대폰은 쪽 스크롤 그대로',m.evaluate('document.documentElement.scrollHeight>innerHeight')); ok('휴대폰 오류 0',not e2,e2[:2]); br.close()
print('틀림',bad)

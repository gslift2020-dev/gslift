(function(){
'use strict';
// 사양(문의 양식과 같은 항목): W·D·CH 카 안 크기(m) · ST 운행 높이 · door 외부 도어 · cdoor 카 문 · pit 피트(0 없음·1 있음) · dir 출입방향(I 일방향 · Z · T 양방향 · L 직관통형)
var P={W:1.5,D:1.5,gaps:[4.0],CH:2.0,door:'mesh',cdoor:'shutter',unit:null,panel:null,pit:0,pitst:'아직 없음 (파야 함)',dir:'Z',cap:'1톤',stops:'2개 층',place:'',hole:'',cargo:''}, SILL=0.13, PIT=0;
function FN(f){return (f+1)+'층';}
// 쓴 기능 세기(관리자 통계, 과장 12-23): track.js 의 gs3d 로 넘김 — 직원 기기·로봇은 세지 않음. 같은 기능을 잇달아 누르면 1.5초에 한 번만
var U3T={};function U3(k){var n=Date.now();if(n-(U3T[k]||0)<1500){U3T[k]=n;return;}U3T[k]=n;try{if(window.gs3d)window.gs3d(k);}catch(e){}}
function nStops(){var m=/^(\d)/.exec(P.stops||'');return m?clamp(+m[1],2,8):2;}   // 모름 = 2개 층, 「8개 층 이상」 = 8개 층으로 그림
function total(){var t=0,i,n=nStops();for(i=0;i<n-1;i++)t+=P.gaps[i];return Math.round(t*1000)/1000;}   // 적은 그대로의 행정거리(m) — 맨 아래층 바닥 ~ 맨 위층 바닥
function setStops(v){P.stops=v;var n=nStops();while(P.gaps.length<n-1)P.gaps.push(P.gaps[P.gaps.length-1]);P.gaps.length=n-1;}
function setTotal(t){var n=nStops(),mmT=Math.round(t*1000),e=Math.floor(mmT/(n-1)),i;P.gaps=[];for(i=0;i<n-1;i++)P.gaps.push(e/1000);P.gaps[n-2]=Math.round(mmT-e*(n-2))/1000;}   // 층마다 고르게 나눔(나머지는 맨 위)
// 3D 로 그리는 층 사이: 문·경광등이 위층 바닥과 겹치지 않는 가장 낮은 높이 ~ 전체 36m 까지. 적은 값은 문의에 그대로 넘어감
function minGap(){return /^semi/.test(P.door)||/^semi/.test(P.cdoor)?Math.max(P.CH*1.5+.35,P.CH+.95):P.CH+.95;}
function drawGaps(){var g=P.gaps.map(function(x){return Math.max(x,minGap());}),t=g.reduce(function(a,b){return a+b;},0),k=t>36?36/t:1;return g.map(function(x){return Math.max(minGap(),x*k);});}
function UP(d){d=Math.abs(d);return 2.2+(d<6?d*1.05:6.3+(d-6)*.5);}   // 오르내리는 시간(높은 리프트는 조금 빠르게 보여 줌)
// 도어 종류(6차, 과장 12-11 16:38·17:04): 외부 = 양개도어 · 셔터 · 자동도어 · 강화도어 / 카 문 = 양개도어 · 셔터 · 자동도어 · 봉셔터. 자동도어 = 반자동 2UP 모양(안쪽 이름 semi2)
var DN={mesh:'양개도어',shutter:'셔터',semi2:'자동도어',hard:'강화도어'}, CN={swing:'양개도어',shutter:'셔터',semi2:'자동도어',rod:'봉셔터'};
var BUFR=.0775+.0125;   // 완충 고무 반지름 — 도면 지름 155 보다 한 치수 크게(180)
var CDA={shutter:.08,rod:.08,swing:.04,semi2:.15};   // 카 바깥 깊이 = D + 문 쪽 한쪽 더함 × 문 있는 쪽 수 (도면 규칙: 셔터 80 · 양개 40 · 2UP 150) · 일방향은 + 후판 50
var OKD={shutter:['mesh','shutter','semi2','hard'],rod:['mesh','shutter','semi2','hard'],swing:['mesh','shutter','hard'],semi2:['semi2']};   // 카 문 → 함께 쓰는 외부 도어 (임시 — 새 견적에 나온 조합 기준)
var CAPKG={'500kg':'500kg','1톤':'1,000kg','2톤':'2,000kg','3톤':'3,000kg','4톤':'4,000kg','5톤 이상':'5,000kg'};
var LOGO=document.getElementById('lg');
// 로고 그림을 한 가지 색으로 칠해 무늬(표지·상자·조끼·간판)에 찍음. 아직 못 읽었으면 false
function drawLogo(x,col,cx,cy,w){if(!(LOGO&&LOGO.complete&&LOGO.naturalWidth))return false;var h=w*LOGO.naturalHeight/LOGO.naturalWidth,c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);var q=c.getContext('2d');q.drawImage(LOGO,0,0,c.width,c.height);
 if(col){q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,c.width,c.height);}x.drawImage(c,cx-w/2,cy-h/2,w,h);return true;}
function V(x,y,z){return new THREE.Vector3(x,y,z);}
function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
// 도면 규칙(rules.MAST_BY_D · CHAIN_GAP): 카 깊이 → 마스터 폭, 마스터 폭 → 체인걸이 사이
function mastW(Dm){var t=[[1.4,.7],[1.8,.8],[2.4,1.0],[2.7,1.2],[3.4,1.5]];for(var i=0;i<t.length;i++)if(Dm<=t[i][0]+1e-6)return t[i][1];return 2.0;}
var CHGAP={'0.6':.25,'0.7':.35,'0.8':.4,'1':.5,'1.2':.6,'1.5':.8,'2':1.0};
var stage=document.getElementById('stage'), cv=document.getElementById('cv');
var renderer;try{if(!window.THREE)throw new Error('three');renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:/shot=1/.test(location.search)});}catch(e){stage.classList.add('no3d');document.getElementById('no3d').hidden=false;return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.6;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
var BG=new THREE.Color(0xe7edf4);
var scene=new THREE.Scene(); scene.background=BG; scene.fog=new THREE.Fog(BG,30,80);
var camera=new THREE.PerspectiveCamera(34,1,0.1,300);

// ── 주변 빛(반사용): 어두운 스튜디오 + 밝은 조명판 — 깎은 모서리·금속면에 빛이 맺히게 ──
(function(){var es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.BoxGeometry(24,14,24),new THREE.MeshBasicMaterial({color:0x444b54,side:THREE.BackSide})));
 function pan(w,h,x,y,z,rx,ry,i,c){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c||0xffffff).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);es.add(m);}
 pan(9,8,-1.5,6.9,1.5,Math.PI/2,0,2.6,0xfff3e2);      // 위 큰 조명판(따뜻한 빛)
 pan(2.6,9,-11.9,1.5,3.5,0,Math.PI/2,2.2);            // 왼쪽 세로 띠
 pan(1.4,11,11.9,2,-4.5,0,Math.PI/2,3.0,0xdbe7ff);    // 오른쪽 뒤 가는 띠(차가운 테두리 빛)
 pan(12,2.4,0,4.2,11.9,0,0,1.0);pan(10,3,0,1.5,-11.9,0,0,.7,0xdbe7ff);
 var f=new THREE.Mesh(new THREE.PlaneGeometry(24,24),new THREE.MeshBasicMaterial({color:0x33383f}));f.rotation.x=-Math.PI/2;f.position.y=-6.9;es.add(f);
 var pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(es,0.025).texture; pm.dispose();})();
var hemi=new THREE.HemisphereLight(0xffffff,0x8f99a8,0.14);scene.add(hemi);
var spot=new THREE.SpotLight(0xfff1dd,2.0,0,.52,.8,0);spot.castShadow=true;spot.shadow.mapSize.set(2048,2048);spot.shadow.bias=-0.0003;spot.shadow.normalBias=.03;spot.shadow.radius=3;scene.add(spot);scene.add(spot.target);
var spot2=new THREE.SpotLight(0xdfe9ff,.75,0,.6,.85,0);scene.add(spot2);scene.add(spot2.target);
var sun=new THREE.DirectionalLight(0xfff4e6,2.7); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.03; sun.shadow.radius=3; scene.add(sun); scene.add(sun.target);
// 경광등 빛(문마다 하나) — 켜질 때만 주변을 붉게 물들임
var BL=[0,1].map(function(){var l=new THREE.PointLight(0xff3a22,0,4.5,2);scene.add(l);return l;});

// ── 바닥 비침(전시장 바닥처럼 은은하게): 바닥 아래에서 본 모습을 한 번 더 그려 바닥 위에 겹침. 계산은 three.js Reflector 와 같은 방식 ──
var MR=(function(){var rt=new THREE.WebGLRenderTarget(512,512,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBFormat});
 var vc=new THREE.PerspectiveCamera(),tm=new THREE.Matrix4(),pl=new THREE.Plane(),cp=new THREE.Vector4(),qv=new THREE.Vector4(),n=new THREE.Vector3(0,1,0),o0=new THREE.Vector3(),cw=new THREE.Vector3(),rm=new THREE.Matrix4(),lk=new THREE.Vector3(),tg=new THREE.Vector3(),vw=new THREE.Vector3();
 var mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{t:{value:rt.texture},m:{value:tm},k:{value:.3},px:{value:new THREE.Vector2(1/512,1/512)}},
  vertexShader:'uniform mat4 m;varying vec4 vU;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=m*w;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D t;uniform float k;uniform vec2 px;varying vec4 vU;varying vec3 vW;void main(){vec2 u=vU.xy/vU.w;vec3 c=texture2D(t,u).rgb*.2;c+=(texture2D(t,u+px*vec2(2.,.8)).rgb+texture2D(t,u+px*vec2(-2.,-.8)).rgb+texture2D(t,u+px*vec2(.8,-2.)).rgb+texture2D(t,u+px*vec2(-.8,2.)).rgb)*.2;gl_FragColor=vec4(c,k*smoothstep(14.,5.,length(vW.xz)));\n#include <encodings_fragment>\n}'});
 var mesh=new THREE.Mesh(new THREE.PlaneGeometry(30,30),mat);mesh.rotation.x=-Math.PI/2;mesh.position.y=.0012;mesh.renderOrder=1;scene.add(mesh);
 var me={on:true,mesh:mesh,mat:mat,
  size:function(w,h){w=Math.max(64,Math.round(w));h=Math.max(64,Math.round(h));rt.setSize(w,h);mat.uniforms.px.value.set(1/w,1/h);},
  update:function(){camera.updateMatrixWorld();cw.setFromMatrixPosition(camera.matrixWorld);vw.subVectors(o0,cw);if(vw.dot(n)>0)return;vw.reflect(n).negate().add(o0);
   rm.extractRotation(camera.matrixWorld);lk.set(0,0,-1).applyMatrix4(rm).add(cw);tg.subVectors(o0,lk).reflect(n).negate().add(o0);
   vc.position.copy(vw);vc.up.set(0,1,0).applyMatrix4(rm).reflect(n);vc.lookAt(tg);vc.far=camera.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(camera.projectionMatrix);
   tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);tm.multiply(vc.projectionMatrix);tm.multiply(vc.matrixWorldInverse);
   pl.setFromNormalAndCoplanarPoint(n,o0);pl.applyMatrix4(vc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);
   var e=vc.projectionMatrix.elements;qv.x=(Math.sign(cp.x)+e[8])/e[0];qv.y=(Math.sign(cp.y)+e[9])/e[5];qv.z=-1;qv.w=(1+e[10])/e[14];cp.multiplyScalar(2/cp.dot(qv));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1-.003;e[14]=cp.w;
   mesh.visible=false;var old=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,vc);renderer.setRenderTarget(old);mesh.visible=true;}};
 return me;})();
// ── 무늬 ──
function tex(w,h,draw,rep){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.repeat.set(rep[0],rep[1]);return t;}
function exTex(col){return tex(128,64,function(x,w,h){x.strokeStyle=col;x.lineWidth=9;x.lineCap='round';x.beginPath();
 for(var i=-1;i<=1;i++){x.moveTo(i*w,h/2);x.lineTo(i*w+w/2,0);x.lineTo(i*w+w,h/2);x.lineTo(i*w+w/2,h);x.lineTo(i*w,h/2);} x.stroke();});}
var T={exY:exTex('#f0bd00'),exG:exTex('#a3aab3'),
 chk:tex(64,64,function(x){x.fillStyle='#b6bcc5';x.fillRect(0,0,64,64);x.lineCap='round';x.lineWidth=5;
   [[16,16,1],[48,48,1],[48,16,-1],[16,48,-1]].forEach(function(p){x.strokeStyle='#d7dbe1';x.beginPath();x.moveTo(p[0]-9,p[1]-9*p[2]);x.lineTo(p[0]+9,p[1]+9*p[2]);x.stroke();x.strokeStyle='#8f96a0';x.lineWidth=2;x.beginPath();x.moveTo(p[0]-9,p[1]-9*p[2]+3);x.lineTo(p[0]+9,p[1]+9*p[2]+3);x.stroke();x.lineWidth=5;});}),
 deck:tex(64,64,function(x){x.fillStyle='#c9ced6';x.fillRect(0,0,64,64);x.fillStyle='#aeb5bf';x.fillRect(0,0,64,2);x.fillRect(0,0,2,64);})};
function rodTex(){return tex(64,64,function(x){var g=x.createLinearGradient(0,22,0,42);g.addColorStop(0,'#f4f6f8');g.addColorStop(.5,'#c3c9d0');g.addColorStop(1,'#7d858f');x.fillStyle=g;x.fillRect(0,22,64,20);x.fillStyle='#8b939d';x.fillRect(27,0,10,64);x.fillStyle='#5f6771';x.fillRect(27,0,2,64);});}
function slatTex(){return tex(8,64,function(x){var g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#f2f4f7');g.addColorStop(.45,'#d5d9df');g.addColorStop(.8,'#b9bfc7');g.addColorStop(.86,'#7f8791');g.addColorStop(1,'#eef0f3');x.fillStyle=g;x.fillRect(0,0,8,64);});}
function chainTex(){return tex(16,32,function(x){x.fillStyle='#2a2f36';x.fillRect(0,0,16,32);x.fillStyle='#9aa3ae';x.fillRect(2,2,12,12);x.fillStyle='#646d78';x.fillRect(4,18,8,12);x.fillStyle='#1b1e23';x.fillRect(6,6,4,4);});}
// ── 표면 무늬(요철·결) ──
function exTex2(col,hi,lo){return tex(256,128,function(x,w,h){function st(c,lw,dy){x.strokeStyle=c;x.lineWidth=lw;x.lineCap='round';x.lineJoin='round';x.beginPath();for(var i=-1;i<=1;i++){x.moveTo(i*w,h/2+dy);x.lineTo(i*w+w/2,dy);x.lineTo(i*w+w,h/2+dy);x.lineTo(i*w+w/2,h+dy);x.lineTo(i*w,h/2+dy);}x.stroke();}
 [-h,0,h].forEach(function(o){st(lo,17,o+3);st(col,15,o);st(hi,5,o-3.5);});});}
T.exY=exTex2('#eab200','#ffe27a','#a87900');T.exG=exTex2('#9aa1aa','#d9dde2','#5f666f');
function rnd(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function lin(t){t.encoding=THREE.LinearEncoding;return t;}
T.chkB=lin(tex(64,64,function(x){x.fillStyle='#000';x.fillRect(0,0,64,64);x.lineCap='round';x.lineWidth=6;x.strokeStyle='#fff';
   [[16,16,1],[48,48,1],[48,16,-1],[16,48,-1]].forEach(function(p){x.beginPath();x.moveTo(p[0]-9,p[1]-9*p[2]);x.lineTo(p[0]+9,p[1]+9*p[2]);x.stroke();});}));
T.coat=lin(tex(128,128,function(x,w,h){var r=rnd(7),im=x.createImageData(w,h),p=im.data,i;for(i=0;i<p.length;i+=4){p[i]=p[i+1]=p[i+2]=118+r()*36;p[i+3]=255;}x.putImageData(im,0,0);},[9,9]));
T.conc=tex(512,512,function(x,w,h){var r=rnd(11),i;x.fillStyle='#bdc0c4';x.fillRect(0,0,w,h);
   for(i=0;i<70;i++){var rr=30+r()*130,gx=r()*w,gy=r()*h,g=x.createRadialGradient(gx,gy,0,gx,gy,rr),d=r()<.5?'255,255,255':'52,56,62';g.addColorStop(0,'rgba('+d+',.11)');g.addColorStop(1,'rgba('+d+',0)');x.fillStyle=g;x.fillRect(gx-rr,gy-rr,2*rr,2*rr);}
   var im=x.getImageData(0,0,w,h),p=im.data;for(i=0;i<p.length;i+=4){var n=(r()-.5)*20;p[i]+=n;p[i+1]+=n;p[i+2]+=n;}x.putImageData(im,0,0);
   x.strokeStyle='rgba(40,44,50,.5)';x.lineWidth=2.5;x.strokeRect(0,0,w,h);},[40,40]);
T.kraft=tex(128,128,function(x,w,h){var r=rnd(3),i;x.fillStyle='#c8a06a';x.fillRect(0,0,w,h);for(i=0;i<900;i++){x.fillStyle='rgba('+(r()<.5?'255,236,200':'96,66,30')+','+(.04+r()*.07)+')';x.fillRect(r()*w,r()*h,1+r()*7,1);}
   for(i=0;i<h;i+=4){x.fillStyle='rgba(90,60,26,.045)';x.fillRect(0,i,w,1);}},[2.2,2.2]);
T.wood=tex(256,64,function(x,w,h){var r=rnd(5),i;x.fillStyle='#c49a63';x.fillRect(0,0,w,h);for(i=0;i<70;i++){var y=r()*h;x.strokeStyle='rgba('+(r()<.6?'120,82,40':'236,205,160')+','+(.08+r()*.16)+')';x.lineWidth=.6+r()*1.4;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+r()*5-2.5,w*.7,y+r()*5-2.5,w,y);x.stroke();}},[1.1,4]);
T.glow=tex(64,64,function(x){var g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
function crateTex(){return tex(256,256,function(x){x.clearRect(0,0,256,256);x.fillStyle='rgba(34,30,24,.82)';x.textAlign='center';x.font='bold 40px sans-serif';if(!drawLogo(x,'rgba(34,30,24,.82)',128,44,132))x.fillText('GSLIFT',128,62);x.font='bold 30px sans-serif';x.fillText('취급주의 · FRAGILE',128,236);
   x.lineWidth=9;x.strokeStyle='rgba(34,30,24,.82)';x.lineJoin='miter';[84,172].forEach(function(cx){x.beginPath();x.moveTo(cx,186);x.lineTo(cx,104);x.moveTo(cx-24,128);x.lineTo(cx,100);x.lineTo(cx+24,128);x.stroke();});x.strokeRect(46,84,164,112);});}
var TX=T;   // (아래에서 T 는 시간 값으로 다시 쓰이므로 무늬 묶음은 TX 로 붙잡아 둠)

// ── 재질 ──
function M(c,r,m,o){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o||{}));}
var CT={bumpMap:T.coat,bumpScale:.0006};
var C={gray:M(0x939aa2,.5,.14,CT),grayD:M(0x6c737b,.52,.22,CT),mast:M(0x7a8189,.46,.34,CT),yel:M(0xf2b900,.42,.1,CT),
 car:M(0xb2b8bf,.46,.3,CT),carIn:M(0xc4c9cf,.38,.45),alu:M(0xe3e6ea,.28,.9),dark:M(0x2e333a,.55,.45),chrome:M(0xf4f6f8,.08,1),cyl:M(0x525962,.3,.7),
 floor:M(0xa9b1bb,.82,0,{map:T.conc}),line:M(0xf2c200,.6,0),deck:M(0x727981,.48,.5,{map:T.deck}),chk:M(0xffffff,.36,.7,{map:T.chk,bumpMap:T.chkB,bumpScale:.006}),
 tank:M(0x2f7d5b,.42,.25,CT),motor:M(0x1f5fae,.38,.35,CT),panel:M(0xb9bec5,.45,.3,CT),rubber:M(0x1c1e21,.9,0),hose:M(0x15171a,.55,.1),
 wood:M(0xffffff,.82,0,{map:T.wood}),carton:M(0xffffff,.86,0,{map:T.kraft}),tape:M(0xe8d3a8,.55,0),wrap:M(0xdfeaf5,.18,0,{transparent:true,opacity:.09,depthWrite:false}),
 ply:M(0xf1dcb4,.8,0,{map:T.wood}),drum:M(0x1b5cab,.34,.45,CT),drumD:M(0x123f78,.4,.5),
 pit:M(0x767c84,.92,0),steel:M(0x4a5058,.42,.75),red:M(0xd92b25,.38,.12),white:M(0xeef0ee,.4,.12,CT),sus:M(0xd3d8dc,.3,.88),green:M(0x29a35a,.4,.1),black:M(0x0d0f12,.4,.2),sticker:M(0xfafafa,.6,0),
 skin:M(0xc48d68,.6,0),jacket:M(0x31486e,.8,0),pants:M(0x141b28,.85,0),vest:M(0xff6a14,.7,0,{emissive:0xff5500,emissiveIntensity:.06}),refl:M(0xe9edf0,.3,.55),helmet:M(0xf6f5f0,.28,.05),glove:M(0x35383d,.8,0),boot:M(0x1b1c1f,.6,.1),
 trk:M(0xd5271d,.36,.25,CT),chain:M(0x2f2b26,.46,.72),zinc:M(0xb79f56,.32,.8),rolS:M(0xc6ccd2,.2,.92),lim:M(0x8d9196,.42,.6),wheel:M(0xd9a31e,.5,0),
 beacon:M(0xff2a22,.25,0,{emissive:0xff1a10,emissiveIntensity:.15,transparent:true,opacity:.92}),
 led:M(0xffffff,.3,0,{emissive:0xffffff,emissiveIntensity:1}),
 exY:new THREE.MeshStandardMaterial({map:T.exY,transparent:true,side:THREE.DoubleSide,roughness:.5,metalness:.1,depthWrite:false}),
 exG:new THREE.MeshStandardMaterial({map:T.exG,transparent:true,side:THREE.DoubleSide,roughness:.5,metalness:.3,depthWrite:false})};

var UB=new THREE.BoxGeometry(1,1,1), UC=new THREE.CylinderGeometry(1,1,1,28), UB8=new THREE.CylinderGeometry(1,1,1,8), US=new THREE.SphereGeometry(1,20,14), UH=new THREE.SphereGeometry(1,20,8,0,Math.PI*2,0,Math.PI/2);
var trash=[], GEO={};
// 모서리를 깎은 상자: 면마다 꼭짓점 4개(모두 24개)를 두고 모서리 띠·귀퉁이를 이어, 법선이 면에서 면으로 부드럽게 넘어가게 함 → 모서리에 빛이 맺힘. UV = 미터
function cgeo(w,h,d,r){var key=w.toFixed(4)+'|'+h.toFixed(4)+'|'+d.toFixed(4)+'|'+r.toFixed(4),ge=GEO[key];if(ge)return ge;
 var H=[w/2,h/2,d/2],P=[],N=[],U=[],I=[],id={},S=[-1,1],a;
 for(a=0;a<3;a++)S.forEach(function(s){S.forEach(function(sb){S.forEach(function(sc){var b=(a+1)%3,c=(a+2)%3,p=[0,0,0],sg=[0,0,0];p[a]=s*H[a];p[b]=sb*(H[b]-r);p[c]=sc*(H[c]-r);sg[a]=s;sg[b]=sb;sg[c]=sc;
   id[a+':'+sg.join(',')]=P.length/3;P.push(p[0],p[1],p[2]);N.push(a===0?s:0,a===1?s:0,a===2?s:0);U.push(p[b],p[c]);});});});
 function tri(i,j,k,o){var ax=P[j*3]-P[i*3],ay=P[j*3+1]-P[i*3+1],az=P[j*3+2]-P[i*3+2],bx=P[k*3]-P[i*3],by=P[k*3+1]-P[i*3+1],bz=P[k*3+2]-P[i*3+2];
  if((ay*bz-az*by)*o[0]+(az*bx-ax*bz)*o[1]+(ax*by-ay*bx)*o[2]>=0)I.push(i,j,k);else I.push(i,k,j);}
 function V4(ax,sg){return id[ax+':'+sg.join(',')];}
 for(a=0;a<3;a++)S.forEach(function(s){var o=[0,0,0],b=(a+1)%3,c=(a+2)%3;o[a]=s;function v(sb,sc){var sg=[0,0,0];sg[a]=s;sg[b]=sb;sg[c]=sc;return V4(a,sg);}
   tri(v(-1,-1),v(1,-1),v(1,1),o);tri(v(-1,-1),v(1,1),v(-1,1),o);});
 [[0,1,2],[0,2,1],[1,2,0]].forEach(function(e){var A=e[0],B=e[1],Cc=e[2];S.forEach(function(sa){S.forEach(function(sb){var o=[0,0,0];o[A]=sa;o[B]=sb;
   function v(ax,sc){var sg=[0,0,0];sg[A]=sa;sg[B]=sb;sg[Cc]=sc;return V4(ax,sg);}
   tri(v(A,-1),v(A,1),v(B,1),o);tri(v(A,-1),v(B,1),v(B,-1),o);});});});
 S.forEach(function(sx){S.forEach(function(sy){S.forEach(function(sz){var sg=[sx,sy,sz];tri(V4(0,sg),V4(1,sg),V4(2,sg),sg);});});});
 ge=new THREE.BufferGeometry();ge.setIndex(I);ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 return GEO[key]=ge;}
// 상자: 얇은 판(15mm 미만)과 길이를 늘였다 줄이는 것(h=1)은 예전처럼, 나머지는 모서리를 깎음(r 을 주면 그만큼 둥글게)
function box(g,w,h,d,m,x,y,z,ns,r){var mn=Math.min(w,h,d),o;
 if(mn<.015||h===1){o=new THREE.Mesh(UB,m);o.scale.set(w,h,d);}else o=new THREE.Mesh(cgeo(w,h,d,Math.min(mn*.45,r||Math.min(.008,Math.max(.0025,mn*.16)))),m);
 o.position.set(x,y,z);if(!ns){o.castShadow=true;o.receiveShadow=true;}g.add(o);return o;}
function cyl(g,r,h,m,x,y,z,ax){var o=new THREE.Mesh(UC,m);o.scale.set(r,h,r);o.position.set(x,y,z);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function sph(g,r,m,x,y,z,sy,ge){var o=new THREE.Mesh(ge||US,m);o.scale.set(r,r*(sy||1),r);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;}
// 캡슐(팔다리): 위 끝이 원점, 아래로 len 만큼
function cap(g,r,len,m){var key='cap'+r+'|'+len,ge=GEO[key],i,n=6;if(!ge){var pts=[];for(i=0;i<=n;i++){var a=-Math.PI/2+i/n*Math.PI/2;pts.push(new THREE.Vector2(Math.cos(a)*r,-len+Math.sin(a)*r));}for(i=0;i<=n;i++){var b=i/n*Math.PI/2;pts.push(new THREE.Vector2(Math.cos(b)*r,Math.sin(b)*r));}ge=GEO[key]=new THREE.LatheGeometry(pts,14);}
 var o=new THREE.Mesh(ge,m);o.castShadow=true;g.add(o);return o;}
// ── 실제 부품(7-1차, 과장 12-23): 회사 도면 블록·현장 사진의 치수 ──
var UN6=new THREE.CylinderGeometry(1,1,1,6);
function hex(g,r,h,m,x,y,z,ax){var o=new THREE.Mesh(UN6,m);o.scale.set(r,h,r);o.position.set(x,y,z);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function ring(g,a,b,m,n){var key='ring'+a+'|'+b+(n||28),ge=GEO[key]||(GEO[key]=new THREE.LatheGeometry([new THREE.Vector2(a[0],a[1]),new THREE.Vector2(b[0],b[1])],n||28));var o=new THREE.Mesh(ge,m);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
// 깎아 만든 쇠 로라(반지름 R · 폭 w): 둥근 어깨 · 안쪽 베어링 자리 · 축 끝 (사진 「카박스로라센터로라 가공품」)
function steelRoller(par,R,w,x,y,z,ax){var g=new THREE.Group();g.position.set(x,y,z);if(ax==='x')g.rotation.z=Math.PI/2;if(ax==='z')g.rotation.x=Math.PI/2;par.add(g);var h=w/2,c=Math.min(.006,w*.16),ri=R*.6,e=.006;
 var p=[[.004,-h+e],[ri,-h+e],[ri,-h],[R-c,-h],[R-c*.3,-h+c*.3],[R,-h+c],[R,h-c],[R-c*.3,h-c*.3],[R-c,h],[ri,h],[ri,h-e],[.004,h-e]];
 for(var i=0;i<p.length-1;i++)ring(g,p[i],p[i+1],i===0||i===p.length-2?C.dark:C.rolS);cyl(g,R*.44,w-2*e+.004,C.rolS,0,0,0);cyl(g,R*.24,w+.002,C.steel,0,0,0);return g;}
// 삼각 받침판(가로 a · 세로 b · 두께 t) — 직각 모서리가 원점, XZ 면
function gusset(par,a,b,t,m,x,y,z,sa,sb){var key='gus'+a+'|'+b+'|'+t+'|'+sa+'|'+sb,ge=GEO[key];if(!ge){var sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(sa*a,0);sh.lineTo(0,sb*b);sh.closePath();ge=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});ge.translate(0,0,-t/2);ge.rotateX(Math.PI/2);GEO[key]=ge;}
 var o=new THREE.Mesh(ge,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o;}
// 롤러체인 #80 두 마디(피치 25.4): 안쪽 판 · 바깥 판 · 롤러 · 핀 — 핀은 z 방향, 길이는 y 방향
var LK=.0508,LINKG=(function(){var pt=.0254,L=[],P=[],N=[];
 function plate(r,y,z){var sh=new THREE.Shape(),i,n=3;for(i=0;i<=n;i++){var a=i/n*Math.PI;sh[i?'lineTo':'moveTo'](Math.cos(a)*r,pt+Math.sin(a)*r);}for(i=0;i<=n;i++){var b=Math.PI+i/n*Math.PI;sh.lineTo(Math.cos(b)*r,Math.sin(b)*r);}sh.closePath();var g=new THREE.ExtrudeGeometry(sh,{depth:.0032,bevelEnabled:false});g.translate(0,y,z-.0016);L.push(g);}
 [-1,1].forEach(function(q){plate(.0112,0,q*.0098);plate(.0102,pt,q*.0136);});
 [0,pt].forEach(function(y){var r=new THREE.CylinderGeometry(.0079,.0079,.0165,8,1,true),p=new THREE.CylinderGeometry(.0042,.0042,.035,6);r.rotateX(Math.PI/2);r.translate(0,y,0);p.rotateX(Math.PI/2);p.translate(0,y,0);L.push(r,p);});
 L.forEach(function(g){var q=g.index?g.toNonIndexed():g,a=q.attributes.position.array,b=q.attributes.normal.array,i;for(i=0;i<a.length;i++){P.push(a[i]);N.push(b[i]);}});
 var o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));o.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));o.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.length/3*2),2));return o;})();
var _cm=new THREE.Matrix4();
function chainMesh(par,x,z,len){var n=Math.ceil(len/LK)+2,im=new THREE.InstancedMesh(LINKG,C.chain,n);for(var i=0;i<n;i++){_cm.makeTranslation(0,i*LK,0);im.setMatrixAt(i,_cm);}im.position.set(x,0,z);im.userData.keep=1;im.frustumCulled=false;im.receiveShadow=true;par.add(im);trash.push(im);return im;}
// 늘어진 체인: 아래쪽 마디가 옆으로 물결치게 (v 0 = 팽팽)
function slackChain(im,v,sx){var n=Math.min(im.count,30),x=0,z=0,y=0,P=[],i;for(i=0;i<n;i++){var e=Math.sin(Math.min(1,i/14)*Math.PI)*v,a=sx*e*.5*Math.cos(i*.75+.4);P.push([x,y,a]);x-=Math.sin(a)*LK;y+=Math.cos(a)*LK;}
 for(i=0;i<n;i++){_cm.makeRotationZ(P[i][2]);_cm.setPosition(P[i][0]-x*i/n,P[i][1]+(n*LK-y)*Math.max(0,i-14)/Math.max(1,n-14),0);im.setMatrixAt(i,_cm);}im.instanceMatrix.needsUpdate=true;}
// 승강기용 리미트(사진: 검은 몸통 · 큰 고무 로라 · 빨간 단자): 원점 = 로라 가운데, −z = 카에서 먼 쪽, u = 몸통이 로라 위(+1)·아래(−1)
function liftLimit(par,x,y,z,u){var g=new THREE.Group();g.position.set(x,y,z);par.add(g);var b=u*.098;
 box(g,.036,.09,.05,C.black,-(.03),b,-.05);box(g,.04,.014,.05,C.zinc,-(.03),b+u*.05,-.05);box(g,.002,.036,.03,C.alu,-(.0112),b-u*.012,-.05,1);cyl(g,.006,.003,C.white,-(.0112),b+u*.02,-.05,'x');
 box(g,.03,.03,.024,C.red,-(.03),b+u*.004,-.085);box(g,.004,.08,.045,C.zinc,-(.05),b,-.09);[-.026,.026].forEach(function(d){hex(g,.0055,.006,C.chrome,-(.046),b+d,-.098,'x');});
 cyl(g,.007,.026,C.chrome,-(.016),b+u*.034,-.032,'x');cyl(g,.0095,.012,C.zinc,-(.008),u*.055,-.018,'x');
 var l=keep(g,0,u*.055,-.018);box(l,.004,.062,.014,C.zinc,-(.004),-u*.026,.009).rotation.x=u*.31;cyl(l,.026,.013,C.rubber,-(-.006),-u*.055,.018,'x');cyl(l,.011,.0145,C.white,-(-.006),-u*.055,.018,'x');cyl(l,.0055,.018,C.chrome,-(-.006),-u*.055,.018,'x');
 return l;}
// 보통 리미트(도어용 — 회사 블록 「70-도어리미트」 161 × 72): 원점 = 레버 축 위 끝, dir = 레버가 뻗는 쪽. 레버는 축 아래에서 수평으로 돎
function doorLimit(par,x,y,z,dir,back){var g=new THREE.Group();g.position.set(x,y,z);par.add(g);
 box(g,.069,.036,.031,C.lim,-dir*.0438,-.018,0);box(g,.056,.004,.026,C.alu,-dir*.0438,-.038,0);[-.028,.028].forEach(function(d){cyl(g,.0028,.003,C.chrome,-dir*.0438+d,-.0405,.008);cyl(g,.0035,.034,C.dark,-dir*.0438+d,-.018,.0005,'z');});
 box(g,.026,.026,.03,C.lim,dir*.0033,-.013,0);cyl(g,.0085,.014,C.lim,0,-.033,0);cyl(g,.009,.03,C.rubber,-dir*.09,-.018,0,'x');
 if(back)box(g,.1,.075,.003,C.gray,-dir*.03,-.03,-back);
 var l=keep(g,0,-.041,0);box(l,.03,.014,.018,C.alu,-dir*.002,-.007,0);hex(l,.0055,.006,C.chrome,-dir*.006,-.006,.011,'z');box(l,.0955,.003,.012,C.alu,dir*.025,-.0145,0);cyl(l,.00875,.007,C.rolS,dir*.068,-.0195,0);cyl(l,.004,.011,C.chrome,dir*.068,-.0185,0);bake(l);
 return {l:l,dir:dir};}
// 출입문 인터록(사진: 은색 데드볼트 전기 잠금 — 문틀에 붙고 쇠막대가 문짝 받이로 내려옴): 원점 = 몸통 가운데, 막대는 bx
function deadBolt(par,x,y,z,bx){var g=new THREE.Group();g.position.set(x,y,z);par.add(g);
 box(g,.2,.042,.036,C.alu,0,0,0,0,.002);box(g,.2,.002,.034,C.white,0,-.0215,0,1);[-.09,.09].forEach(function(d){[-.009,.009].forEach(function(e){cyl(g,.0036,.002,C.chrome,d,-.0228,e);cyl(g,.0036,.002,C.chrome,d,e,.0185,'z');});});
 box(g,.055,.024,.001,C.white,-.02,0,.0184,1);box(g,.012,.014,.0012,C.motor,-.04,0,.0186,1);
 cyl(g,.0135,.032,C.white,-.03,.036,0,'x');cyl(g,.015,.008,C.white,-.044,.036,0,'x');cyl(g,.0105,.12,C.chrome,.045,.036,0,'x');cyl(g,.0105,.06,C.chrome,.105,.062,0);
 if(bx==null)return null;cyl(g,.0095,.003,C.chrome,bx,-.0225,0);var b=keep(g,bx,-.018,0);cyl(b,.0065,.034,C.chrome,0,-.004,0);return b;}
function keep(par,x,y,z){var k=new THREE.Group();k.userData.keep=1;k.position.set(x||0,y||0,z||0);par.add(k);return k;}
function exPlane(g,w,h,m,x,y,z,ry){var ge=new THREE.PlaneGeometry(w,h),uv=ge.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/0.075,uv.getY(i)*h/0.0375);trash.push(ge);
 var o=new THREE.Mesh(ge,m);o.position.set(x,y,z);o.rotation.y=ry||0;o.renderOrder=2;g.add(o);return o;}
// 테 두른 망 판 (가로 a, 높이 h) — 판의 가운데가 원점, 판은 XY 면
function panel(g,a,h,fm,mm,x,y,z,ry){var p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=ry||0;g.add(p);var t=.04,d=.03;
 box(p,a,t,d,fm,0,h/2-t/2,0);box(p,a,t,d,fm,0,-h/2+t/2,0);box(p,t,h-2*t,d,fm,-a/2+t/2,0,0);box(p,t,h-2*t,d,fm,a/2-t/2,0,0);
 exPlane(p,a-2*t,h-2*t,mm,0,0,0,0);return p;}
function grid(g,a0,a1,y0,y1,place){var a=a1-a0,h=y1-y0;if(a<.08||h<.12)return;var nc=Math.max(1,Math.ceil(a/1.3)),nr=Math.max(1,Math.ceil(h/1.35)),pw=a/nc,ph=h/nr;
 for(var i=0;i<nc;i++)for(var j=0;j<nr;j++)place(a0+pw*(i+.5),y0+ph*(j+.5),pw-.012,ph-.012);}

var NI={};function nonIdx(ge){if(!ge.index)return ge;return NI[ge.uuid]||(NI[ge.uuid]=ge.toNonIndexed());}
var _m=new THREE.Matrix4(),_inv=new THREE.Matrix4(),_n=new THREE.Matrix3(),_v=new THREE.Vector3();
// 움직이지 않는 조각들을 재질별로 한 덩어리로 합침(그리는 횟수 줄이기). userData.keep 인 것과 그 안쪽은 건드리지 않음
function bake(grp){grp.updateMatrixWorld(true);_inv.copy(grp.matrixWorld).invert();var bk={},rm=[];
 grp.traverse(function(o){if(!o.isMesh||o===grp||o.userData.keep)return;for(var q=o.parent;q&&q!==grp;q=q.parent)if(q.userData.keep)return;
  var key=o.material.uuid+(o.castShadow?'c':'')+(o.receiveShadow?'r':'')+o.renderOrder;(bk[key]=bk[key]||{o:o,list:[]}).list.push(o);rm.push(o);});
 Object.keys(bk).forEach(function(k){var b=bk[k],n=0;b.list.forEach(function(o){n+=nonIdx(o.geometry).attributes.position.count;});
  var P3=new Float32Array(n*3),N3=new Float32Array(n*3),U2=new Float32Array(n*2),at=0;
  b.list.forEach(function(o){var ge=nonIdx(o.geometry),gp=ge.attributes.position,gn=ge.attributes.normal,gu=ge.attributes.uv;_m.multiplyMatrices(_inv,o.matrixWorld);_n.getNormalMatrix(_m);
   for(var i=0;i<gp.count;i++,at++){_v.fromBufferAttribute(gp,i).applyMatrix4(_m);P3[at*3]=_v.x;P3[at*3+1]=_v.y;P3[at*3+2]=_v.z;_v.fromBufferAttribute(gn,i).applyMatrix3(_n).normalize();N3[at*3]=_v.x;N3[at*3+1]=_v.y;N3[at*3+2]=_v.z;if(gu){U2[at*2]=gu.getX(i);U2[at*2+1]=gu.getY(i);}}});
  var g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(P3,3));g2.setAttribute('normal',new THREE.BufferAttribute(N3,3));g2.setAttribute('uv',new THREE.BufferAttribute(U2,2));trash.push(g2);
  var me=new THREE.Mesh(g2,b.o.material);me.castShadow=b.o.castShadow;me.receiveShadow=b.o.receiveShadow;me.renderOrder=b.o.renderOrder;grp.add(me);});
 rm.forEach(function(o){o.parent.remove(o);});}
function stickerTex(cap){return tex(256,400,function(x){x.fillStyle='#fff';x.fillRect(0,0,256,400);x.strokeStyle='#c8201c';x.lineWidth=6;x.strokeRect(5,5,246,390);
 x.fillStyle='#c8201c';x.fillRect(5,5,246,92);x.fillStyle='#fff';x.font='bold 40px sans-serif';x.textAlign='center';x.fillText('경 고',128,48);x.font='bold 20px sans-serif';x.fillText('WARNING',128,80);
 x.fillStyle='#c8201c';x.font='bold 34px sans-serif';x.fillText('사람탑승금지',128,146);x.fillStyle='#b88a00';x.fillText('화물전용',128,190);
 x.strokeStyle='#c8201c';x.lineWidth=3;x.strokeRect(18,212,220,104);x.fillStyle='#c8201c';x.font='bold 26px sans-serif';x.fillText('적 재 용 량',128,250);x.font='bold 38px sans-serif';x.fillText(cap,128,298);
 if(!drawLogo(x,null,128,356,150)){x.fillStyle='#1b54b0';x.font='bold 24px sans-serif';x.fillText('GSLIFT',128,362);}});}
// 가로로 긴 표지(셔터 박스처럼 낮은 자리에 붙임 — 6차: 세로 표지가 셔터 박스 밖으로 삐져나오던 것)
function stickerTexW(cap){return tex(512,170,function(x){x.fillStyle='#fff';x.fillRect(0,0,512,170);x.strokeStyle='#c8201c';x.lineWidth=6;x.strokeRect(4,4,504,162);
 x.fillStyle='#c8201c';x.fillRect(4,4,122,162);x.fillStyle='#fff';x.textAlign='center';x.font='bold 40px sans-serif';x.fillText('경 고',65,84);x.font='bold 17px sans-serif';x.fillText('WARNING',65,116);
 x.fillStyle='#c8201c';x.font='bold 32px sans-serif';x.fillText('사람탑승금지',238,74);x.fillStyle='#b88a00';x.fillText('화물전용',238,124);
 x.strokeStyle='#c8201c';x.lineWidth=3;x.strokeRect(354,16,142,92);x.fillStyle='#c8201c';x.font='bold 20px sans-serif';x.fillText('적 재 용 량',425,46);x.font='bold 30px sans-serif';x.fillText(cap,425,90);
 if(!drawLogo(x,null,425,137,92)){x.fillStyle='#1b54b0';x.font='bold 20px sans-serif';x.fillText('GSLIFT',425,144);}});}
function brandTex(){return tex(512,96,function(x){x.fillStyle='#1b54b0';x.fillRect(0,0,512,96);if(!drawLogo(x,'#ffffff',256,48,196)){x.fillStyle='#fff';x.font='bold 54px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GSLIFT',256,50);}});}
var VLM=null;function vestLogo(){if(VLM)return VLM;if(!(LOGO&&LOGO.complete&&LOGO.naturalWidth))return null;var t=tex(256,100,function(x){x.clearRect(0,0,256,100);drawLogo(x,'#ffffff',128,50,244);});t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
 return VLM=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.7,depthWrite:false});}
// 바닥(피트가 있으면 승강로 자리만큼 뚫음)
function floorGeo(sz,hole){var sh=new THREE.Shape();sh.moveTo(-sz/2,-sz/2);sh.lineTo(sz/2,-sz/2);sh.lineTo(sz/2,sz/2);sh.lineTo(-sz/2,sz/2);sh.closePath();
 if(hole){var h=new THREE.Path();h.moveTo(-hole[0],-hole[1]);h.lineTo(-hole[0],hole[1]);h.lineTo(hole[0],hole[1]);h.lineTo(hole[0],-hole[1]);h.closePath();sh.holes.push(h);}
 var ge=new THREE.ShapeGeometry(sh),uv=ge.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/sz+.5,uv.getY(i)/sz+.5);return ge;}
var root=null, D={}, G={};
function clear(){if(D.hoseG)D.hoseG.children.forEach(function(c){c.geometry.dispose();});if(root){scene.remove(root);}trash.forEach(function(x){x.dispose();var n=x.uuid&&NI[x.uuid];if(n){n.dispose();delete NI[x.uuid];}});trash=[];root=new THREE.Group();scene.add(root);D={};}

function hbeamGeo(len){var s=new THREE.Shape(),p=[[-.05,-.05],[-.042,-.05],[-.042,-.003],[.042,-.003],[.042,-.05],[.05,-.05],[.05,.05],[.042,.05],[.042,.003],[-.042,.003],[-.042,.05],[-.05,.05]];
 s.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)s.lineTo(p[i][0],p[i][1]);s.closePath();
 var ge=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});ge.rotateX(-Math.PI/2);trash.push(ge);return ge;}

// 「주로 싣는 물건」에 적은 낱말로 3D 화물을 고름(모르는 낱말이면 상자·드럼·나무 상자 그대로)
var KN={box:'상자',drum:'드럼',crate:'나무 상자',roll:'롤테이너',bag:'포대',steel:'철재'};
function cargoKind(t){t=String(t||'');return /롤테이너|롤 ?테이너|대차|카트|롤컨/.test(t)?'roll':/드럼|말통|오일통|유류/.test(t)?'drum':/포대|마대|톤백|자루|사료|비료|곡물|쌀|밀가루|시멘트/.test(t)?'bag':/철재|철판|파이프|환봉|강관|코일|금속|철근|앵글|봉재/.test(t)?'steel':/나무 ?상자|목상자|기계|금형|장비|설비/.test(t)?'crate':/박스|상자|택배|의류|식품|팔레트|파레트|빠레트/.test(t)?'box':'';}
// ── 핸드 파레트 트럭 (포크 방향 +z · 원점 = 팔레트 한가운데 바닥) ──
function mkTruck(g){var t=keep(g),fk=keep(t),tl=keep(t,0,.4,-.74);
 [-1,1].forEach(function(s){box(fk,.16,.045,1.12,C.trk,s*.225,.0625,-.04);box(fk,.13,.03,.1,C.trk,s*.225,.058,.56);cyl(t,.036,.09,C.wheel,s*.225,.036,.25,'x');});
 box(fk,.56,.34,.05,C.trk,0,.21,-.625);box(fk,.24,.12,.1,C.trk,0,.33,-.67);
 cyl(t,.085,.045,C.wheel,-.04,.085,-.76,'x');cyl(t,.085,.045,C.wheel,.04,.085,-.76,'x');cyl(t,.02,.14,C.dark,0,.085,-.76,'x');
 cyl(t,.042,.26,C.dark,0,.27,-.74);cyl(t,.022,.12,C.chrome,0,.42,-.74);box(t,.14,.07,.14,C.dark,0,.16,-.74);
 cyl(tl,.017,.6,C.dark,0,.3,0);cyl(tl,.015,.36,C.black,0,.74,0,'x');cyl(tl,.015,.36,C.black,0,.6,0,'x');
 [-1,1].forEach(function(s){cyl(tl,.015,.14,C.black,s*.172,.67,0);});box(tl,.05,.022,.05,C.red,0,.665,0);
 var gp=[-1,1].map(function(s){var o=new THREE.Object3D();o.position.set(s*.12,.74,-.012);tl.add(o);return o;});
 return {root:t,fk:fk,tl:tl,grip:gp,ly:0};}
// ── 작업자 (키 약 1.73m · 안전모 · 조끼) : 몸통·머리·팔(어깨·팔꿈치)·다리(엉덩이·무릎)가 따로 움직임 ──
function mkWorker(g){var w=keep(g),body=keep(w,0,.92,0),head=keep(body,0,.665,0),R={root:w,body:body,head:head,arm:[],leg:[]};
 box(body,.3,.17,.19,C.pants,0,.03,0,0,.06);box(body,.34,.1,.195,C.jacket,0,.135,0,0,.04);box(body,.35,.1,.2,C.jacket,0,.475,0,0,.045);
 box(body,.358,.3,.208,C.vest,0,.31,0,0,.05);box(body,.362,.034,.212,C.refl,0,.215,0,0,.01);
 [-1,1].forEach(function(s){box(body,.03,.262,.212,C.refl,s*.085,.363,0,0,.01);});
 cyl(body,.048,.08,C.skin,0,.55,0);
 var vl=vestLogo();if(vl){var vp=new THREE.Mesh(VLG||(VLG=new THREE.PlaneGeometry(.13,.051)),vl);vp.position.set(0,.385,-.1055);vp.rotation.y=Math.PI;body.add(vp);}
 sph(head,.098,C.skin,0,0,0,1.14);sph(head,.118,C.helmet,0,.03,-.004,.95,UH);cyl(head,.126,.014,C.helmet,0,.032,.012);box(head,.15,.016,.07,C.helmet,0,.032,.125,0,.005);box(head,.03,.03,.2,C.helmet,0,.132,-.004,0,.012);
 [-1,1].forEach(function(s){var sh=keep(body,s*.215,.47,0),el=keep(sh,0,-.27,0);cap(sh,.047,.27,C.jacket);cap(el,.04,.2,C.jacket);sph(el,.047,C.glove,0,-.27,0,1.1);R.arm.push({sh:sh,el:el});
   var hip=keep(w,s*.095,.92,0),kn=keep(hip,0,-.42,0);cap(hip,.07,.42,C.pants);cap(kn,.056,.36,C.pants);var ft=keep(kn,0,-.42,0);box(ft,.105,.1,.27,C.boot,0,-.02,.045,0,.03);R.leg.push({hip:hip,kn:kn,ft:ft});});
 return R;}
var VLG=null;
var _d3=new THREE.Vector3(),_ax=new THREE.Vector3(),_up3=new THREE.Vector3(),_z3=new THREE.Vector3(),_mb=new THREE.Matrix4(),_tg=new THREE.Vector3(),_hv=new THREE.Vector3();
// 팔: 어깨에서 손잡이까지 두 마디로 닿게. 팔꿈치는 손이 낮으면 아래·뒤로, 손을 머리 위로 올리면 옆·앞으로(과장 12-24 「팔이 꺾여 보여서 무섭습니다」 — 한 방향으로만 두면 위로 뻗을 때 손 방향과 정반대가 되어 팔이 뒤집힘)
function armIK(arm,tg){var L1=.27,L2=.27;_d3.copy(tg).sub(arm.sh.position);var dist=clamp(_d3.length(),.12,L1+L2-.003);_d3.normalize();
 var a=Math.acos(clamp((L1*L1+dist*dist-L2*L2)/(2*L1*dist),-1,1)),b=Math.acos(clamp((L1*L1+L2*L2-dist*dist)/(2*L1*L2),-1,1));
 var hk=ease((_d3.y+.45)/1.1),hs=arm.sh.position.x<0?-1:1;_hv.set(hs*(.12+.75*hk),-1+.75*hk,-.5+.75*hk);_ax.crossVectors(_d3,_hv).normalize();_up3.copy(_d3).applyAxisAngle(_ax,a).negate();_z3.crossVectors(_ax,_up3);
 _mb.makeBasis(_ax,_up3,_z3);arm.sh.quaternion.setFromRotationMatrix(_mb);arm.el.rotation.x=-(Math.PI-b);}
// cr = 무릎 굽히는 깊이(m, 셔터 아래를 잡을 때) · grips = [팔 0, 팔 1] 잡는 자리(없으면 null) · wg = 뻗는 정도 0~1
function poseWorker(R,x,y,z,th,ph,amp,lean,grips,look,cr,wg){var sw=.4*amp,hc=cr||0,kb=hc?Math.acos(clamp((.84-hc)/.84,0,1)):0;
 R.root.position.set(x,y-.92*(1-Math.cos(sw*Math.sin(ph))),z);R.root.rotation.y=th;R.body.position.y=.92-hc;R.body.rotation.x=lean;R.head.rotation.x=look||0;R.root.updateMatrixWorld(true);
 for(var i=0;i<2;i++){var p=ph+i*Math.PI,L=R.leg[i],A=R.arm[i],w=grips&&grips[i]?(wg?wg[i]:1):0;L.hip.position.y=.92-hc;L.hip.rotation.x=-sw*Math.sin(p)-kb;L.kn.rotation.x=amp*.95*Math.max(0,Math.cos(p))+2*kb;L.ft.rotation.x=-kb;
  if(window.__chk){(R.gp=R.gp||[])[i]=grips&&grips[i]?grips[i].clone():null;(R.gw=R.gw||[])[i]=w;}
  if(w>.001){_tg.copy(grips[i]);R.body.worldToLocal(_tg);if(w<1){_tg.lerp(_nh.set(A.sh.position.x,-.06,.07),1-w);_tg.z+=.2*Math.sin(Math.PI*w);}armIK(A,_tg);}else{A.sh.rotation.set(.45*amp*Math.sin(p),0,0);A.el.rotation.x=-.2;}}}
var _nh=new THREE.Vector3();
// 층마다의 「틀」: 카 한가운데가 원점, 문으로 나가는 쪽이 ±z. 직관통형 2층만 90° 돌려 왼쪽(−x)으로 나감. toW = 틀 → 실제 자리, toL = 반대
function toW(f,x,z){var F=G.fr[f];return {x:F.x+x*F.c+z*F.s,z:F.z-x*F.s+z*F.c};}
function toL(f,X,Z){var F=G.fr[f],x=X-F.x,z=Z-F.z;return {x:x*F.c-z*F.s,z:x*F.s+z*F.c};}
function ramp(z){var a=G.h0+.03,b=a+(G.slp||.62);return z>=b?0:(z<=a?SILL:SILL*(b-z)/(b-a));}
var _q={},_gv=[new THREE.Vector3(),new THREE.Vector3()];
// 재미 요소(6차): 사람을 끌어 옮기면(WK[f].drag) 허공에서 발을 구르고, 카에 태우려 하면 고개를 젓고 제자리로 · 누르면 손을 흔듦 · 다 싣고 엄지척 · 받는 층에서 손 인사
var WK=[0,1,2,3,4,5,6,7].map(function(){return {on:0,wave:0};}), RT=0;
function wkOn(){return WK.some(function(w){return w.on;});}function wkOff(){WK.forEach(function(w){w.on=0;});}
function gest(R,kind,t){R.gw=[0,0];var A=R.arm[1];if(kind==='thumb'){A.sh.rotation.set(-2.5,0,-.28);A.el.rotation.x=-.5;}else{A.sh.rotation.set(-2.75,0,-.2+.32*Math.sin(t*11));A.el.rotation.x=-.35;}}
// ── 사람이 여닫는 문(과장 12-23 「자동도어 빼고는 실제로 사람이 열듯이」) ──
//  문 여는 값(d 외부 · c 카 문, 0~1)을 사람의 순서로 나눔: 양개·강화 = 손 뻗기 → 걸고리 → 오른쪽 문짝 → 건너감 → 왼쪽 문짝 → 다음 자리 / 셔터 = 쪼그려 아래를 잡고 → 들어 올림 → 다음 자리. 닫을 때는 거꾸로
//  손은 언제나 문짝·셔터에 닿아 있고, 자리는 모두 값(d·c)으로만 정해져 재생 막대를 끌거나 중간에 되돌려도 어긋나지 않음
C.lit={up:new THREE.MeshStandardMaterial({color:0x5dff9a,emissive:0x2bff7a,emissiveIntensity:1.5}),dn:new THREE.MeshStandardMaterial({color:0xfff2b0,emissive:0xffd54a,emissiveIntensity:1.3}),es:new THREE.MeshStandardMaterial({color:0xff6a60,emissive:0xff2a1e,emissiveIntensity:1.4})};   // 눌린 버튼
function fr(v,a,b){return clamp((v-a)/(b-a),0,1);}
var SW={o:{l:.05,a:.12,b:.35,c:.56,d:.79},c:{l:.05,a:.05,b:.3,c:.53,d:.78}},SHU={o:[.14,.4,.6,.86],c:[.12,.34,.52,.72]};   // 걸고리 · 오른쪽 문짝(a~b) · 왼쪽 문짝(c~d) / 셔터: 홈 손잡이로 올림(0~1) · 손을 아래 끝으로 옮김(1~2) · 밀어 올림(2~3)
var GRIP=.84;   // 셔터 홈 손잡이 높이(m, 셔터 아래 끝에서). 설치 사진은 셔터 높이의 30~41%(살 개수로 약 0.78) — 3D 작업자가 선 채로 잡게 살 한 칸쯤 위
function lfA(q,v){return [ease(fr(v,q.c,q.d)),ease(fr(v,q.a,q.b))];}   // [왼쪽 문짝(sg 1), 오른쪽 문짝(sg −1)] 열린 정도
function shU(q,v,m){return v<=q[1]?m*ease(fr(v,q[0],q[1])):m+(1-m)*ease(fr(v,q[2],q[3]));}   // m = 손잡이로 올리는 데까지(손이 머리 위에 올 때)
function shMid(top,full){return Math.min(.94,top-.1-GRIP)/full;}
function actDoor(s,f){return s.act&&s.act.f===f?s.act:D.doors[f];}   // 그 층에서 지금 쓰는 문(양방향 1층은 앞문)
function carDoor(r){return D.cdr.filter(function(h){return Math.abs(Math.sin((h.ry-r.face.ry)/2))<.01;})[0];}
function dW3(F,x,y,z,o){var c=Math.cos(F.ry),n=Math.sin(F.ry);return (o||new THREE.Vector3()).set(F.x+x*c+z*n,y,F.z-x*n+z*c);}
function dGnd(r,x,z){if(r.f)return G.FY[r.f];var w=r.face.w/2+.1,e=1-fr(Math.abs(x),w-.04,w+.12);return ramp(z+G.h0-.02)*e;}   // 문 앞 바닥 높이(1층 슬로프)
var _d3w=new THREE.Vector3(),_d0=new THREE.Vector3(),_d1=new THREE.Vector3(),_d2=new THREE.Vector3();
// 문짝 q(경첩이 있는 쪽 +1·−1)를 각 a 만큼 연 때의 손·몸 자리(문 틀 기준). 손 = 맞닿는 쪽 세로대, 몸 = 문짝 끝 바깥
function leafAt(hw,lw,q,a,zp){var R=lw-.03,p=Math.max(Math.PI/2,a),X=q*hw-q*R*Math.cos(a),Z=zp+R*Math.sin(a);return {X:X,Z:Z,x:X-q*.37*Math.cos(p)-.2*q*Math.sin(p),z:Z+.37*Math.sin(p)-.2*Math.cos(p),th:Math.atan2(q*Math.cos(p),-Math.sin(p)),n:(R+.37)*a};}
// CLO = 지금 닫는 중(값이 1 → 0 으로 거꾸로 감): 몸은 실제로 가는 쪽을 봐야 하므로 방향을 뒤집음. 문 앞에서 옮겨 다닐 때는 등을 돌리지 않음(옆걸음은 60°까지만 틀고, 물러설 때는 문을 본 채 뒷걸음)
var CLO=false;
function goTo(o,A,B,k){var e=ease(k),dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),b=Math.min(1,k*(1-k)*7);o.x=A.x+dx*e;o.z=A.z+dz*e;var cs=CLO?-1:1,dir=L>.45?Math.atan2(dx*cs,dz*cs):null,t0=A.th,t1=nearTh(B.th,A.th);if(dir!=null){var rl=nearTh(dir,Math.PI)-Math.PI;if(Math.abs(rl)>1.75)rl-=Math.sign(rl)*Math.PI;dir=Math.PI+clamp(rl,-1.05,1.05);}
 if(dir==null)o.th=t0+(t1-t0)*e;else{var d1=nearTh(dir,t0),k1=ease(fr(k,0,.42)),k2=ease(fr(k,.5,1));o.th=t0+(d1-t0)*k1;o.th+=(nearTh(B.th,d1)-d1)*k2*k1;}o.n=(A.n||0)+L*e;o.amp=b*Math.min(1,L/.8);return o;}
function swingPose(o,r,L,q,v,hw,lw,zp,y,next,lat){var aA=Math.abs(L[1].L.rotation.y),aB=Math.abs(L[0].L.rotation.y),A=leafAt(hw,lw,1,v<q.b?aA:Math.abs(L[1].L.rotation.y),zp),B=leafAt(hw,lw,-1,aB,zp),B0=leafAt(hw,lw,-1,0,zp),e;
 if(v<=q.b){o.x=A.x;o.z=A.z;o.th=A.th;o.n=A.n;o.amp=Math.min(.7,fr(v,q.a,q.b)*(1-fr(v,q.a,q.b))*5)*(v>q.a?1:0);dW3(r.face,A.X,y,A.Z+.02,_d0);
  if(lat){e=ease(fr(v,q.l+(q.a-q.l)*.75,q.a+.03));lat(_d1);_d0.lerp(_d1,1-e);}o.g[0]=_d0;o.w[0]=ease(fr(v,0,q.l));}
 else if(v<q.c){A.n=(lw+.34)*aA;goTo(o,A,B0,fr(v,q.b,q.c));e=1-fr(v,q.b,q.b+.03);if(e>0){o.g[0]=dW3(r.face,A.X,y,A.Z+.02,_d0);o.w[0]=e;}e=fr(v,q.c-.03,q.c);if(e>0){o.g[1]=dW3(r.face,B0.X,y,B0.Z+.02,_d2);o.w[1]=e;}}
 else if(v<=q.d){o.x=B.x;o.z=B.z;o.th=B.th;o.n=B.n;o.amp=Math.min(.7,fr(v,q.c,q.d)*(1-fr(v,q.c,q.d))*5);o.g[1]=dW3(r.face,B.X,y,B.Z+.02,_d0);o.w[1]=1;}
 else{goTo(o,B,next,fr(v,q.d,1));e=1-fr(v,q.d,q.d+.03);if(e>0){o.g[1]=dW3(r.face,B.X,y,B.Z+.02,_d0);o.w[1]=e;}}return o;}
// 셔터: 선 채로 가운데 조금 아래의 홈 손잡이를 잡아 머리 높이까지 올리고, 손을 셔터 아래 끝으로 옮겨 마저 밀어 올림. 내릴 때는 거꾸로 (과장 12-24 「저렇게 숙여서 열지 않습니다」)
function shutPose(o,r,q,v,h,zb,next){h.bar.getWorldPosition(_d0);var gy=dGnd(r,0,zb+.4),rc=ease(fr(v,0,q[0])),m=ease(fr(v,q[1],q[2])),y=clamp(_d0.y-gy+GRIP+(.03-GRIP)*m,.05,1.88),e=(1.39-clamp(y+.53,.9,1.39))*(v<q[0]?rc:1),ln=2.2*e,rr=.14+.13*Math.min(ease(fr(y,.88,1.2)),1-ease(fr(y,1.6,1.88)))+.13*Math.sin(Math.PI*m);
 if(v<q[0])rr=.36+(rr-.36)*rc;o.x=0;o.z=zb+clamp(rr,.14,.42)+.47*Math.sin(ln);o.th=Math.PI;o.cr=e-.47*(1-Math.cos(ln));o.lean=ln;o.look=-.6*ln;var wg=v<q[0]?rc:1-ease(fr(v,q[3]+.01,q[3]+.14));
 if(v>q[3]){var S={x:o.x,z:o.z,th:o.th,n:0};goTo(o,S,next,fr(v,q[3]+.05,1));}
 if(wg>0){[-1,1].forEach(function(s,i){o.g[i]=dW3(r.face,-s*.2,gy+y,zb+.03+.03*Math.sin(Math.PI*m),i?_d1:_d0);o.w[i]=wg;});}return o;}
var DP={g:[null,null],w:[0,0]};
// 조작반 버튼 누르기(과장 12-24): 문을 잠근 자리 → 옆걸음으로 조작반 앞 → 오른손 뻗어 누름 → 눌린 순간 카가 출발. u = 조작반 앞에 온 정도 · pt = 손을 뻗기 시작한 뒤의 시간(초)
var BY={up:.04,dn:-.02,es:-.1},BTG=.45,BTE=.95;
function bT(r){return Math.max(.65,r.bx/1.7);}   // 문 앞에서 조작반까지 옮겨 가는 시간(넓은 문은 더 걸림)
function btnAt(r){return {x:r.bx-.2,z:.5};}
function btnPose(r,u,pt,wh){var a=doorPose(r,0,0),A={x:a.x,z:a.z},E=btnAt(r),e=ease(u),o=DP,b=Math.min(1,u*(1-u)*5),w=ease(fr(pt,0,.3))*(1-ease(fr(pt,.62,BTE))),p=ease(fr(pt,.28,.42))*(1-ease(fr(pt,.52,.64)));
 o.g[0]=o.g[1]=null;o.w[0]=o.w[1]=0;o.lean=.05*w;o.cr=0;o.look=.06*w;o.x=A.x+(E.x-A.x)*e;o.z=A.z+(E.z-A.z)*e;o.th=Math.PI-.55*b*(E.x>A.x?1:-1);o.n=Math.abs(E.x-A.x)*e;o.amp=b*.55;o.hy=-.3*Math.max(w,b*.6);
 if(w>0){o.g[0]=dW3(r.face,r.bx,r.by+1.15+BY[wh],.128+.045*(1-p),_d0);o.w[0]=w;}o.bp=p;return o;}
function readyCar(r,h){return {x:0,z:h.zp+(h.leaves?.4:.37),th:Math.PI,n:0};}
function doorPose(r,d,c){var o=DP,h=carDoor(r),F=r.face,hwO=F.w/2+.1;o.g[0]=o.g[1]=null;o.w[0]=o.w[1]=0;o.amp=o.lean=o.cr=o.n=o.look=0;o.hy=0;o.th=Math.PI;var home={x:Math.min(.62,F.w/2-.1),z:1.08,th:Math.PI,n:0},ry=(r.f?G.FY[r.f]:SILL);
 if(c<=0){var nx=h.pan?home:readyCar(r,h);
  if(r.leaves){var hy=r.kind==='hard';if(h.leaves){var B=leafAt(h.w/2,h.w/2-.004,1,0,h.zp);nx={x:B.x,z:B.z,th:Math.PI,n:0};}
   swingPose(o,r,r.leaves,SW.o,d,hwO,hwO-.004,0,ry+(hy?1.05:1.2),nx,function(v){if(r.leaves[1].lat){r.leaves[1].lat.updateWorldMatrix(true,false);v.set(-.25,.005,.03).applyMatrix4(r.leaves[1].lat.matrixWorld);}else dW3(F,.13,ry+.02+(G.dH+.01)*.47,.075,v);});}
  else if(r.cu)shutPose(o,r,SHU.o,d,r,.06,nx);
  else goTo(o,{x:0,z:.82,th:Math.PI,n:0},nx,fr(d,.7,1));}
 else if(h.leaves)swingPose(o,r,h.leaves,SW.c,c,h.w/2,h.w/2-.004,h.zp,ry+1.15,home,null);
 else if(h.cu)shutPose(o,r,SHU.c,c,h,h.zp,home);
 else{o.x=home.x;o.z=home.z;}
 return o;}
// 핸드 파레트 트럭 ↔ 문: 화물 옆을 돌아 걸어감
function mkPath(P){var L=[0],i;for(i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));function at(s){for(var i=1;i<P.length-1&&s>L[i];i++);var k=clamp((s-L[i-1])/(L[i]-L[i-1]),0,1);return {x:P[i-1].x+(P[i].x-P[i-1].x)*k,z:P[i-1].z+(P[i].z-P[i-1].z)*k};}
 var LL=L[L.length-1];return {L:LL,T:LL/1.6+.8,at:function(s){var w=Math.min(.22,s,LL-s),a=at(s-w),b=at(s),c=at(s+w);return {x:(a.x+b.x+c.x)/3,z:(a.z+b.z+c.z)/3};}};}
function doorPaths(f){var r=D.doors[f],w=Math.hypot(toW(f,G.S[f].x,G.S[f].z).x-r.face.x,toW(f,G.S[f].x,G.S[f].z).z-r.face.z),a=doorPose(r,0,0),A={x:a.x,z:a.z},b=doorPose(r,1,1),B={x:b.x,z:b.z},sX=.96,H=[{x:0,z:w+1.38},{x:.5,z:w+1.3},{x:sX,z:w+.8},{x:sX,z:Math.max(w-.62,1.45)}];
 var E=btnAt(r);return {a:mkPath(H.concat([{x:.45,z:Math.min(w-.95,1.55)},A])),b:mkPath(H.concat([B])),c:mkPath(H.concat([{x:Math.max(E.x,.7),z:1.05},E]))};}
function walkPose(e,t){var P=G.wp[e.f][e.p],k=clamp((t-e.t0)/(e.t1-e.t0),0,1),kk=.45*k+.55*ease(k),s=P.L*(e.r?kk:1-kk),q=P.at(s),d=.42,a=P.at(Math.max(0,s-d)),b=P.at(Math.min(P.L,s+d)),g=e.r?1:-1,dir=Math.atan2((b.x-a.x)*g,(b.z-a.z)*g),w=ease(fr(k,0,.34))*(1-ease(fr(k,.7,1))),o=DP;
 o.g[0]=o.g[1]=null;o.w[0]=o.w[1]=0;o.lean=.03;o.cr=0;o.look=0;o.hy=0;o.x=q.x;o.z=q.z;o.th=Math.PI+(nearTh(dir,Math.PI)-Math.PI)*w;o.n=P.L*kk;o.amp=Math.min(1,k*(1-k)*9);return o;}   // r = 문 쪽으로 감
function ovAt(f,t){var L=PL.ov[f],i;if(L)for(i=0;i<L.length;i++)if(t>=L[i].t0&&t<L[i].t1)return L[i];return null;}
function applyCrew(s){var t=s.t,bon=null;D.wkS.root.visible=false;
 function pose(r,d,c){CLO=!!(s.cl&&s.cl[r.f]);var b=s.bt,o=b&&b.u[r.f]>0&&d<=0&&c<=0?btnPose(r,b.u[r.f],b.f===r.f?b.pt:-1,b.wh):doorPose(r,d,c);if(o===DP&&b&&b.f===r.f&&o.bp>.4&&b.u[r.f]>0)bon={r:r,wh:b.wh,p:o.bp};CLO=false;return o;}
 function man(R,r,o,lk){dW3(r.face,o.x,dGnd(r,o.x,o.z),o.z,_d3w);return {x:_d3w.x,y:_d3w.y,z:_d3w.z,th:o.th+r.face.ry,o:o,look:o.look||lk||0};}
 function put(R,b){var o=b.o;poseWorker(R,b.x,b.y,b.z,b.th,o.n/1.3*2*Math.PI,o.amp,o.lean,o.g[0]||o.g[1]?o.g:null,b.look,o.cr,o.w);}
 for(var fi=0;fi<G.sv.length;fi++){var f=G.sv[fi],q=PL.TR[f].at(t,_q),K=D.trk[f],R=D.wk[f],e=WK[f],sn=Math.sin(q.th),cs=Math.cos(q.th),wx=q.x-sn*1.38,wz=q.z-cs*1.38,yF,yR,yW;
  if(f){yF=yR=yW=G.FY[f];}else{yF=ramp(q.z+cs*.25);yR=ramp(q.z-cs*.76);yW=ramp(wz);}
  var th=q.th+G.fr[f].ry,kp=toW(f,q.x,q.z),wp=toW(f,wx,wz),ov=(s.ov&&s.ov[f])||ovAt(f,t),B=null,bo=null;
  K.root.rotation.set(-Math.atan2(yF-yR,1.01),th,0,'YXZ');K.root.position.set(kp.x,yR+(yF-yR)*.76/1.01,kp.z);K.fk.position.y=q.up*.08;K.tl.rotation.x=q.tilt;K.ly=Math.max(0,q.up*.08-.037);K.root.updateMatrixWorld(true);
  K.grip[0].getWorldPosition(_gv[0]);K.grip[1].getWorldPosition(_gv[1]);
  var look=0,calm=q.k==='g'||q.k==='w';if(q.k==='w'&&Math.abs(q.x)<.01){var hy=SILL+s.carY+1.2-(yW+1.6);look=-clamp(Math.atan2(hy,Math.abs(wz)),-.25,.6)*.75;}
  if(ov){var rd=D.doors[f],on=actDoor(s,f)===rd,dv=on?s.d[f]:0,cv2=on?s.s[f]:0;calm=ov.k==='d'?dv<=0&&cv2<=0&&!(s.bt&&s.bt.u[f]>0):ov.k==='b'&&t>ov.t0+ov.tb+BTE;
   if(ov.k==='b'){bo=btnPose(rd,fr(t,ov.t0,ov.t0+ov.tb+.1),t-ov.t0-ov.tb,ov.wh);if(bo.bp>.4)bon={r:rd,wh:ov.wh,p:bo.bp};}
   B=bo?man(R,rd,bo,0):ov.k==='d'?man(R,rd,pose(rd,dv,cv2),calm?-clamp((SILL+s.carY-G.FY[f])*.3,-.35,.55):0):man(R,rd,walkPose(ov,t));wp={x:B.x,z:B.z};yW=B.y;th=B.th;}
  R.head.rotation.y=B?B.o.hy||0:0;
  if(!f&&D.qm)D.qm.visible=CF>.05&&!e.on;
  if(e.on){var k=e.drag?1:ease(e.ret),x=wp.x+(e.x-wp.x)*k,z=wp.z+(e.z-wp.z)*k;
   poseWorker(R,x,(f?G.FY[f]:ramp(z-G.fr[0].z))+.1*k,z,th,RT*8,.75*k,0,null,0);
   if(e.shake>0)R.head.rotation.y=Math.sin(e.shake*13)*.6;}
  else if(!f&&CF>.05){puzzle(R,wp.x,yW,wp.z,th);}
  else{if(B)put(R,B);else poseWorker(R,wp.x,yW,wp.z,th,q.d/1.3*2*Math.PI,q.amp,q.lean,_gv,look);
   var gk=null;if(e.wave>0&&(calm||!B))gk='wave';else if(calm)for(var gi=0;gi<PL.ges.length;gi++){var ge=PL.ges[gi];if(ge.f===f&&t>=ge.t0&&t<ge.t1){gk=ge.k;break;}}
   if(gk)gest(R,gk,RT);}}
 if(s.sp){D.wkS.root.visible=true;D.wkS.head.rotation.y=0;put(D.wkS,man(D.wkS,s.sp,pose(s.sp,s.d[s.sp.f],s.s[s.sp.f])));D.wkS.head.rotation.y=DP.hy||0;}   // 작업자가 없는 층(높은 리프트의 가운데 층)·양방향 1층 뒷문을 보여 줄 때
 if(D.bon&&(!bon||D.bon.r!==bon.r||D.bon.wh!==bon.wh)){var q0=D.bon.r.bts[D.bon.wh];q0.m.position.z=q0.z;q0.m.material=q0.c;D.bon=null;}
 if(bon){var q1=bon.r.bts[bon.wh];q1.m.position.z=q1.z-.007*bon.p;q1.m.material=C.lit[bon.wh];D.bon=bon;}
 D.pal.forEach(function(P,i){var ev=PL.pal[i],e=ev[0],j;for(j=1;j<ev.length&&ev[j].t<=t;j++)e=ev[j];
  if(e.at==='t'){var K=D.trk[e.f];P.position.copy(K.root.position);P.position.y+=K.ly;P.rotation.copy(K.root.rotation);}
  else if(e.at==='c'){P.position.set(G.fr[0].x,SILL+s.carY,G.fr[0].z);P.rotation.set(0,e.th,0,'YXZ');}
  else{var sp=toW(e.f,e.x,e.z);P.position.set(sp.x,e.f?G.FY[e.f]:0,sp.z);P.rotation.set(0,e.th+G.fr[e.f].ry,0,'YXZ');}});}
// 재미 요소(7차, 과장 12-23): 유압 유니트를 1층 문 앞에 끌어다 놓으면 작업자가 짐을 못 싣고 어리둥절 — 머리를 긁고 두리번거리다 어깨를 으쓱
var CF=0,BLK=false;
function puzzle(R,x,y,z,th){var sh=(RT%6)>3.4,t=RT;poseWorker(R,x,y,z,th,0,0,sh?-.04:.05,null,0);
 R.head.rotation.y=sh?.12*Math.sin(t*3):.62*Math.sin(t*1.9);R.head.rotation.x=sh?-.08:.12;
 if(sh)[0,1].forEach(function(i){var A=R.arm[i],q=i?1:-1;A.sh.rotation.set(-.35,0,q*.55);A.el.rotation.x=-1.75-.12*Math.sin(t*5);});
 else{var A=R.arm[1];A.sh.rotation.set(-2.35,0,-.42);A.el.rotation.x=-1.95+.16*Math.sin(t*13);R.arm[0].sh.rotation.set(-.2,0,-.18);R.arm[0].el.rotation.x=-1.1;}}
// 유니트가 1층 문 앞(싣는 길)에 있는가
function unitInWay(){if(!D.unit)return false;var u=toL(0,D.unit.position.x,D.unit.position.z);return Math.abs(u.x)<.86&&u.z>G.h0-.2&&u.z<G.S[0].z+.1;}
// 막힌 채로 작업자가 문을 지나가려는 때인가(그동안 시간을 멈춤)
function blockedNow(){if(MN.on||!unitInWay())return false;var W=PL.TR[0],t=((T%TOT)+TOT)%TOT;W.at(t,_qb);var e=W.s[W.c];if(e.k!=='l'||Math.abs(e.x)>.05)return false;var z1=e.z+Math.cos(e.th)*e.L;return Math.min(e.z,z1)<G.S[0].z-.3;}
var _qb={};
function doorLim(){D.doors.forEach(function(r){if(r.f!==0||!r.leaves)return;var F=r.face,u=D.unit.position,dx=u.x-F.x,dz=u.z-F.z,c=Math.cos(F.ry),s=Math.sin(F.ry),ux=dx*c-dz*s,uz=dx*s+dz*c,lw=F.w/2+.1;
  r.lim=[1,-1].map(function(sg){for(var a=.1;a<1.92;a+=.04)for(var k=.2;k<=1;k+=.1){var x=-sg*lw+sg*lw*k*Math.cos(a),z=lw*k*Math.sin(a);if(Math.abs(x-ux)<.33&&Math.abs(z-uz)<.27)return Math.max(0,a-.05);}return 1.92;});});}   // 문짝이 유니트에 닿으면 거기까지만 열림
function qTex(){return tex(128,128,function(x){x.clearRect(0,0,128,128);x.fillStyle='#f2b705';x.beginPath();x.arc(64,58,50,0,7);x.fill();x.beginPath();x.moveTo(50,100);x.lineTo(64,126);x.lineTo(78,100);x.fill();x.fillStyle='#2b2100';x.font='bold 82px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('?',64,62);});}
function build(){
 clear();
 // 피트(6차): 없음 = 1층 문턱이 슬로프 높이 130 · 있음 = 바닥을 200(예시) 파고 카 바닥이 1층 바닥과 평평, 마스터·승강로는 피트 바닥에서 올라옴(도면 규칙 hoistway.shaft pit·in_pit)
 SILL=P.pit?0:.13;PIT=P.pit?.2:0;
 var W=P.W,Dp=P.D,CH=P.CH,g=root,one=P.dir==='I',FL=P.dir==='L',FT=P.dir==='T';   // one = 일방향(모든 층 문이 같은 쪽)
 // 층(9차): N = 정지 층수 · FY[f] = 그 층 바닥 높이(1층 바닥 = 0) · CY[f] = 그 층에 설 때 카가 올라간 높이 · FS[f] = 그 층 문이 있는 쪽(앞 +1 · 뒤 −1, Z방향은 「층마다 반대쪽」이라 번갈아)
 var N=nStops(),dg=drawGaps(),FY=[0],CY=[0],FS=[1],fy;for(fy=1;fy<N;fy++){FY.push(FY[fy-1]+dg[fy-1]);CY.push(FY[fy]-SILL);FS.push(one?1:(P.dir==='Z'?(fy%2?-1:1):-1));}
 var ST=CY[N-1],s2=FS[1];function by(f){return f?FY[f]:SILL;}   // ST = 카가 움직이는 전체 높이 · by = 문을 세우는 바닥
 // 화물이 오가는 층(작업자가 서는 층): 3층까지는 모두, 더 높으면 아래·가운데·맨 위
 var TF=N===2?[1,1,1]:(N===3?[1,2,1]:[1,Math.round(N/2),N-1]),SV=[0];TF.forEach(function(f){if(SV.indexOf(f)<0)SV.push(f);});SV.sort(function(a,b){return a-b;});
 var CK=P.cdoor,DK=P.door,semiC=/^semi/.test(CK)?+CK.slice(4):0,semiO=/^semi/.test(DK)?+DK.slice(4):0;   // 자동도어면 문짝 수(2)
 // 카 바깥 깊이 = D + 카 문 쪽 더함 × 문 있는 쪽 수(일방향은 한쪽 + 후판 50) · 승강로: 카 바깥 ~ 기둥 안쪽 면 50(자동도어 외부 문 250) + 100각
 var cw=W+.1,cd=Dp+((one&&!semiC)?CDA[CK]+.05:2*CDA[CK]),wd=semiC?Dp:cd,mx=cw/2+.085,clr=semiO?.25:.05,hx=(cw+.67)/2,hz=cd/2+clr+.1,cX=0,cZ=0,cwi=cw;
 // 직관통형(ㄱ자) — 실제 도면(마스터 2조 ㄱ방향 1500각 2톤 · 1조 ㄱ방향 1200각): 1층 앞 · 2층 왼쪽 문, 마스터는 뒤·오른쪽. 문 있는 쪽 카 바깥 = 안쪽 + 모서리 기둥 50 + 문 값, 문 없는 쪽 = + 벽 50.
 //  승강로 안쪽 면 = 문 쪽 카 바깥 + 50 · 마스터 쪽 + 235. 카 안쪽 한가운데를 (cX, cZ) 에 두고 승강로는 원점에 그대로
 var ed=CDA[CK];
 if(FL){cw=W+.1+ed;cd=Dp+.1+ed;cwi=W+.1;wd=Dp+.1;var xLo=W/2+.05+ed+clr+.1,xHi=W/2+.385,zFr=Dp/2+.05+ed+clr+.1,zBk=Dp/2+.385;hx=(xLo+xHi)/2;cX=(xLo-xHi)/2;hz=(zFr+zBk)/2;cZ=(zBk-zFr)/2;mx=W/2+.135;}
 var cx=hx-.05,cz=hz-.05,h0=hz-cZ,h1=FL?hx+cX:hz,w2=FL?Dp:W;   // h0·h1 = 카 한가운데 ~ 1층·2층 문 쪽 승강로 바깥 면 · w2 = 2층 출입구 폭
 var sph=Math.max(semiC?CH/semiC+.02:0,semiO?CH/semiO+.02:0);   // 자동도어 문짝이 출입구 위로 올라가 쌓이는 높이
 var MH=ST+CH+.5,ML=MH+PIT,HH=Math.max(MH+.15,SILL+ST+CH+sph+(sph?.22:0)),mw=mastW(Dp),bz=mw/2-.05,cgp=(CHGAP[String(mw)]||mw/2)/2;   // MH = 마스터 꼭대기(1층 바닥에서) · ML = 마스터 길이(피트 바닥에서)
 var cylLen=Math.ceil((ST/2+.2)*10-1e-6)/10+.2,cylTop=.35+cylLen,ch1=cylTop-.4;
 var F2=FY[1],dW=W+.2,dH=CH+.1;
 G={N:N,FY:FY,CY:CY,FS:FS,sv:SV,tf:TF,W:W,D:Dp,ST:ST,CH:CH,cw:cw,cd:cd,mx:mx,hx:hx,hz:hz,MH:MH,HH:HH,bz:bz,mw:mw,cg:cgp,cylTop:cylTop,ch1:ch1,F2:F2,dW:dW,dH:dH,PIT:PIT,one:one,L:FL,TT:FT,s2:s2,h0:h0,h1:h1,cX:cX,cZ:cZ,fit:[]};
 G.hand=!(semiO&&semiC);var kO=(dW/2+.3)/1.15,kC=(W/2+.3)/1.05;G.To=semiO?1.6:(DK==='shutter'?3.4:5.3*(.35+.65*kO));G.Tc=semiC?1.1:(CK==='swing'?5.0*(.35+.65*kC):4.0);   // 문 여닫는 시간(초): 자동도어는 저절로, 그 밖에는 사람이 여는 빠르기
 G.fr=FY.map(function(y,f){var q=FL&&f;return {x:cX,z:cZ,ry:q?Math.PI/2:0,c:q?0:1,s:q?1:0};});
 var g1=new THREE.Group();g1.position.set(cX,0,cZ);g.add(g1);function frG(f){var q=new THREE.Group();q.position.set(cX,0,cZ);q.rotation.y=G.fr[f].ry;g.add(q);return q;}
 // 문이 있는 면: 앞 F · 뒤 B · 왼쪽 L (x·z = 문 가운데, ry = 바깥을 보는 방향, off = 승강로 한가운데에서 문 가운데까지, sp = 기둥 가운데까지, h = 승강로 바깥 면까지)
 var FC={F:{x:cX,z:hz-.02,ry:0,w:W,off:cX,sp:cx,h:hz},B:{x:0,z:-(hz-.02),ry:Math.PI,w:W,off:0,sp:cx,h:hz},L:{x:-(hx-.02),z:cZ,ry:-Math.PI/2,w:Dp,off:cZ,sp:cz,h:hx}};
 D.fc=FC;var DF=FY.map(function(y,f){return !f?['F'].concat(FT?['B']:[]):[FL?'L':(FS[f]>0?'F':'B')];});G.df=DF;   // 층마다 문이 있는 면

 // ── 바닥 ──
 var fl=new THREE.Mesh(floorGeo(160,PIT?[hx+.06,hz+.06]:null),C.floor);trash.push(fl.geometry);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;g.add(fl);
 if(MR.geo)MR.geo.dispose();MR.mesh.geometry=MR.geo=floorGeo(30,PIT?[hx+.06,hz+.06]:null);
 if(PIT){box(g,2*hx+.12,.02,2*hz+.12,C.pit,0,-PIT-.01,0);
   [-1,1].forEach(function(q){box(g,.06,PIT,2*hz+.12,C.pit,q*(hx+.03),-PIT/2,0);box(g,2*hx,PIT,.06,C.pit,0,-PIT/2,q*(hz+.03));});}
 var lx=dW/2+.55,lz0=h0+.05,lz1=h0+(P.pit?3.0:3.6);
 box(g1,2*lx,.004,.08,C.line,0,.003,lz1,1);box(g1,.08,.004,lz1-lz0,C.line,-lx,.003,(lz0+lz1)/2,1);box(g1,.08,.004,lz1-lz0,C.line,lx,.003,(lz0+lz1)/2,1);
 // 화물 자리(1층 적치 구역 · 2층 보관 구역): 작업자가 핸드 파레트 트럭으로 오가는 길의 기준
 var SLP=P.pit?0:1.5;G.slp=SLP;var hlw=(DK==='mesh'||DK==='hard')?dW/2:(CK==='swing'?W/2:0),zo=h0+Math.max(SLP?2.75:2.15,hlw+1.12),zo2=h1+Math.max(1.95,hlw+1.12),xs1=dW/2+1.55,xs2=w2/2+1.65,sd0=FL?-1:1,sd1=FL?1:-1;   // sd = 보관 자리가 있는 쪽(카메라 반대쪽)
 G.S=FY.map(function(y,f){return !f?{x:0,z:zo,th:Math.PI}:{x:0,z:FS[f]*zo2,th:FS[f]>0?Math.PI:0};});
 G.SL=FY.map(function(y,f){return [0,1,2].map(function(i){if(!f)return {x:sd0*xs1,z:zo+1.35*i,th:sd0*Math.PI/2};var k=TF.slice(0,i).filter(function(q){return q===f;}).length,sd=FL?1:FS[f]>0&&!one?1:-1;return {x:sd*xs2,z:FS[f]*(zo2+1.35*k),th:sd*Math.PI/2};});});
 function bay(g,x,y,z){var a=.63,t=.05;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){box(g,.3,.004,t,C.line,x+p[0]*(a-.125),y,z+p[1]*a,1);box(g,t,.004,.3,C.line,x+p[0]*a,y,z+p[1]*(a-.125),1);});}
 G.SL[0].forEach(function(s){bay(g1,s.x,.003,s.z);});SV.slice(1).forEach(function(f){var q=frG(f);TF.forEach(function(k,i){if(k===f)bay(q,G.SL[f][i].x,FY[f]+.004,G.SL[f][i].z);});});

 // ── 승강로 철골 (100각) ──
 var hw=new THREE.Group();g.add(hw);var hm=new THREE.Group();hm.userData.keep=1;g.add(hm);D.hmesh=hm;
 // 피트가 있으면 기둥이 피트 바닥까지 내려가고, 맨 아래 가로재 윗면 = 1층 바닥(문턱 구실) — 도면 규칙 「승강로도 피트 바닥까지」
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){box(hw,.1,HH+PIT,.1,C.gray,p[0]*cx,(HH-PIT)/2,p[1]*cz);box(hw,.2,.012,.2,C.grayD,p[0]*cx,.006-PIT,p[1]*cz);});
 var y1=SILL+dH+.14,y2=F2-.05,yT=HH-.05,lv=[PIT?-.05:.05],y3;FY.forEach(function(y,f){if(f)lv.push(y-.05);y3=by(f)+dH+.14;if(f<N-1||yT-y3>.35)lv.push(y3);});lv.push(yT);   // 층마다 가로재 두 줄(바닥 · 문 위)
 lv.forEach(function(y,i){box(hw,.1,.1,2*cz-.1,C.gray,-cx,y,0);box(hw,.1,.1,2*cz-.1,C.gray,cx,y,0);if(!(FT&&i===0&&!PIT))box(hw,2*cx-.1,.1,.1,C.gray,0,y,-cz);if(i>0||PIT)box(hw,2*cx-.1,.1,.1,C.gray,0,y,cz);});
 var po=.02; // 망 판은 철골 바깥 면 쪽
 for(var i=0;i<lv.length-1;i++){(function(ya,yb,i){var df=i%2?[]:DF[i/2]||[],fOpen=df.indexOf('F')>=0,bOpen=df.indexOf('B')>=0,lOpen=df.indexOf('L')>=0;   // 문이 있는 칸은 비움(Z방향: 1층 앞·2층 뒤 / 일방향: 1·2층 모두 앞)
   [-1,1].forEach(function(s){if(lOpen&&s<0)return;grid(hm,-(cz-.05),cz-.05,ya,yb,function(a,y,pw,ph){panel(hm,pw,ph,C.yel,C.exY,s*(hx-po),y,a,Math.PI/2);});});
   if(!fOpen)grid(hm,-(cx-.05),cx-.05,ya,yb,function(a,y,pw,ph){panel(hm,pw,ph,C.yel,C.exY,a,y,hz-po,0);});
   if(!bOpen)grid(hm,-(cx-.05),cx-.05,ya,yb,function(a,y,pw,ph){panel(hm,pw,ph,C.yel,C.exY,a,y,-(hz-po),0);});
 })(Math.max(0,lv[i]+.05),lv[i+1]-.05,i);}
 // 맨 위 덮개 틀
 box(hw,.05,.05,2*cz-.1,C.gray,0,yT,0);
 var btx=brandTex(),bm=new THREE.MeshStandardMaterial({map:btx,roughness:.5});trash.push(btx,bm);var bp=new THREE.Mesh(new THREE.PlaneGeometry(.86,.16),bm);trash.push(bp.geometry);bp.position.set(0,yT,hz+.004);g.add(bp);box(g,.9,.2,.006,C.grayD,0,yT,hz+.0);

 var capT=CAPKG[P.cap]||'1,000kg',stx=stickerTex(capT),stk=new THREE.MeshStandardMaterial({map:stx,roughness:.6}),stxW=stickerTexW(capT),stkW=new THREE.MeshStandardMaterial({map:stxW,roughness:.6});trash.push(stx,stk,stxW,stkW);
 // ── 외부 도어 한 벌 (양개도어 · 셔터 · 자동도어 · 강화도어) ──
 var swing=(DK==='mesh'||DK==='hard');D.doors=[];D.pk=[];D.lims=[];
 // 가리키기(오른쪽 클릭)용 이름표: 부품 둘레 상자(반 크기)와 재생할 움직임
 function PK(par,x,y,z,a,b,c,n,m,arg){var o=new THREE.Object3D();o.position.set(x,y,z);o.userData.h=[a,b,c];par.add(o);D.pk.push({n:n,m:m,a:arg,o:o});return o;}
 function doorSet(fc,fl,baseY,lowY,topY){var F=FC[fc],W=F.w,dW=W+.2,s=new THREE.Group();s.position.set(F.x,baseY,F.z);s.rotation.y=F.ry;g.add(s);
   var px=dW/2+.02,fm=DK==='mesh'?C.yel:(DK==='hard'?C.white:C.gray),rec={kind:DK,f:fl,face:F};D.doors.push(rec);rec.top=0;rec.g=s;rec.dH=dH;
   box(s,.04,dH+.04,.05,fm,-px,(dH+.04)/2,0);box(s,.04,dH+.04,.05,fm,px,(dH+.04)/2,0);box(s,dW+.08,.04,.05,fm,0,dH+.06,0);
   var sa=dW/2+.045,sb=F.sp-.055-F.off;
   [-1,1].forEach(function(q){var sb=F.sp-.055-q*F.off;if(sb-sa>.07)grid(s,sa,sb,lowY-baseY+.01,topY-baseY,function(a,y,pw,ph){panel(s,pw,ph,C.yel,C.exY,q*a,y,0,0);});});
   if(topY-baseY-(dH+.09)>.14)grid(s,-px,px,dH+.09,topY-baseY,function(a,y,pw,ph){panel(s,pw,ph,C.yel,C.exY,a,y,0,0);});
   // 표지: 붙는 판(bw × bh) 안에 들어가게 — 세로(270×420)·가로(600×200), 판이 작으면 줄임. G.fit 에 「표지 크기 ≤ 판 크기」를 남겨 시험이 봄
   function sticker(par,x,y,z,bw,bh,wide){var w0=wide?.6:.27,h0=wide?.2:.42,k=Math.min(1,(bw-.02)/w0,(bh-.02)/h0),sk=new THREE.Mesh(new THREE.PlaneGeometry(w0*k,h0*k),wide?stkW:stk);trash.push(sk.geometry);sk.position.set(x,y,z);par.add(sk);G.fit.push({k:DK,w:w0*k,h:h0*k,bw:bw,bh:bh});}
   function leaf(sg){var lw=dW/2-.004,lh=dH+.01,L=new THREE.Group();L.userData.keep=1;L.position.set(-sg*dW/2,.02,0);s.add(L);var t=.04,d=.032,X=function(v){return sg*v;},lat=null;
     [.12,.5,.88].forEach(function(k){box(L,.03,.09,.05,C.grayD,X(-.004),lh*k,0);});
     box(L,.038,.13,.005,C.gray,X(lw-.15),lh+.035,.044);box(L,.038,.03,.03,C.gray,X(lw-.15),lh-.015,.027);   // 리미트 터치 평철 38 × 130 (문짝 위로 100)
     if(sg<0){var kx=.06-dW/2;box(L,.05,.03,.004,C.alu,kx,lh-.01,.026);box(L,.05,.004,.036,C.alu,kx,lh+.003,.042);cyl(L,.0085,.0045,C.black,kx,lh+.0034,.043);}   // 인터록 쇠막대가 들어가는 받이
     if(DK==='hard'){ // 강화도어: 흰 민판 여닫이 — 오른쪽 문짝에 레버 손잡이(안팎), 왼쪽 문짝에 표지 (홈페이지 「강화도어 + 셔터 이중 마감」 사진)
       box(L,lw-.004,lh,.045,C.white,X(lw/2),lh/2,0);
       if(sg<0){[1,-1].forEach(function(f){cyl(L,.03,.012,C.chrome,X(lw-.085),lh*.47,f*.028,'z');cyl(L,.011,.05,C.chrome,X(lw-.085),lh*.47,f*.05,'z');box(L,.13,.02,.02,C.chrome,X(lw-.085-.055),lh*.47,f*.07);});
         box(L,.03,lh,.008,C.white,X(lw),lh/2,.026);}
       else sticker(L,lw*.5,lh*.72,.0235,lw-.004,lh);
       return {L:L,sg:sg,lat:null};}
     // 양개도어 문짝(6차): 도면 규칙 B형 걸고리 — 아래 가로대 40 + 빈칸 1000 + 손잡이 칸 300(맞닿는 쪽에서 260 에 짧은 세로) + 위 칸, 가운데 세로는 아래·위 칸에만.
     //  설치 사진: 손잡이 칸의 막음판 · 걸고리(각관 레버 + 고리, 아래 볼트가 축) · 왼쪽 문짝 표지 판 · 문짝 위 리미트 평철. ㄷ 손잡이는 없음(과장 17:04 「손잡이 삭제」)
     var yb=t+Math.min(1.0,lh-4*t-.5)+t/2,yc=yb+.3+t,iw=lw-2*t,nm=iw>=1.41?2:(iw<=.65?0:1),sx=lw-t-.26-t/2;
     box(L,t,lh,d,C.yel,X(t/2),lh/2,0);box(L,t,lh,d,C.yel,X(lw-t/2),lh/2,0);
     [t/2,yb,yc,lh-t/2].forEach(function(y){box(L,iw,t,d,C.yel,X(lw/2),y,0);});
     for(var mi=1;mi<=nm;mi++){var mc=t+(iw-nm*t)/(nm+1)*mi+t*(mi-1)+t/2;box(L,t,yb-t*1.5,d,C.yel,X(mc),(yb+t/2)/2,0);box(L,t,lh-yc-t*1.5,d,C.yel,X(mc),(yc+lh-t/2)/2,0);}
     box(L,t,.3,d,C.yel,X(sx),(yb+yc)/2,0);
     exPlane(L,iw,lh-2*t,C.exY,X(lw/2),lh/2,0,0);
     box(L,.26,.3,.006,C.yel,X(lw-t-.13),(yb+yc)/2,.006);   // 손잡이 칸 막음판(맞닿는 쪽)
   
     if(sg>0){var pw2=Math.min(.36,iw-.04),ph2=Math.min(.5,lh-yc-t*1.5-.02),pyc=yc+t/2+.01+ph2/2;box(L,pw2,ph2,.006,C.yel,X(t+.02+pw2/2),pyc,.012);sticker(L,t+.02+pw2/2,pyc,.017,pw2,ph2);
       hook(X(lw-.085));}
     else{ // 걸고리: 각관 레버(300)가 맞닿는 선 한가운데에 놓여 손잡이 칸 아래 파이프에 얹히고 양쪽 받이에 끼임 — 오른쪽 끝 볼트가 축, 들어 올리면 문이 열림
       hook(X(lw-.085));
       lat=new THREE.Group();lat.userData.keep=1;lat.position.set(X(lw+.004-.135),yb+t/2+.014,.014);L.add(lat);
       box(lat,.3,.034,.034,C.grayD,sg*.135,0,0);cyl(lat,.012,.014,C.chrome,0,0,.022,'z');
       cyl(lat,.006,.03,C.chrome,sg*.09,0,.03,'z');cyl(lat,.006,.03,C.chrome,sg*.18,0,.03,'z');cyl(lat,.006,.1,C.chrome,sg*.135,0,.046,'x');}
     function hook(x){box(L,.05,.012,.024,C.grayD,x,yb+t/2-.009,.026);box(L,.05,.052,.006,C.grayD,x,yb+t/2+.011,.037);}   // 받이: 파이프에 붙은 ㄷ 자(앞뒤 턱 사이에 레버가 낌, 위는 열림)
     return {L:L,sg:sg,lat:lat};}
   var bup=0,bzz=.08,sign;
   if(swing){rec.leaves=[leaf(1),leaf(-1)];sign=[DK==='hard'?-dW/4:-dW/2+.24,DK==='hard'?(dH-.03)*.72+.02:1.72,.05];
     rec.bolt=deadBolt(s,0,dH+.066,.044,.06);rec.sw=[1,-1].map(function(sg){return doorLimit(s,-sg*.222,dH+.1755,.0325,sg,.0165);});
     PK(s,0,dH+.075,.05,.11,.045,.04,FN(fl)+' 출입문 인터록 (데드볼트)','lock',rec);[1,-1].forEach(function(sg){PK(s,-sg*.21,dH+.14,.035,.075,.045,.035,FN(fl)+' 도어 리미트','dsw',rec);});}
   else if(semiO){ // 반자동 2UP·3UP: 스텐 문짝이 위로 올라가 출입구 위에 겹쳐 쌓임(맨 위 문짝이 승강장 쪽) · 스텐 삼방틀 · 양옆 레일 — 홈페이지 「자동도어」 사진, 도면 규칙(문짝 위아래 20 겹침)
     var n=semiO,ow=W,oh=CH,ph=oh/n+.02,tw=px+.02-ow/2,rd=.04*n+.03,rz=-.1-rd/2;
     [-1,1].forEach(function(q){box(s,tw,oh+.18,.012,C.sus,q*(ow/2+tw/2),(oh+.18)/2,.031);box(s,.012,oh,.125,C.sus,q*(ow/2+.006),oh/2,-.0375);
       box(s,.06,oh+ph+.06,rd,C.grayD,q*(ow/2+.05),(oh+ph+.06)/2,rz);});
     box(s,ow,.18,.012,C.sus,0,oh+.09,.031);box(s,ow+.024,.012,.125,C.sus,0,oh+.006,-.0375);
     box(s,ow+.16,.05,rd,C.grayD,0,oh+ph+.085,rz);
     rec.pan=[];rec.oh=oh;rec.n=n;
     for(var pi=0;pi<n;pi++){var pg=keep(s,0,pi*oh/n,-.12-(n-1-pi)*.04);box(pg,ow+.07,ph,.028,C.sus,0,ph/2,0);box(pg,ow+.07,.03,.04,C.sus,0,.015,0);if(pi===n-1)sticker(pg,-ow/4,ph*.52,.0145,ow+.07,ph);rec.pan.push(pg);}
     sign=[-ow/4,oh-ph*.48,-.09];deadBolt(s,0,oh+.09,.056,null);PK(s,0,oh+.1,.056,.11,.05,.03,FN(fl)+' 출입문 인터록','lock',rec);}
   else{bup=.2;bzz=.13; // 셔터: 위 박스 · 가이드레일 · 커튼
     box(s,dW+.14,.26,.24,C.alu,0,dH+.21,.13);box(s,dW+.16,.012,.26,C.grayD,0,dH+.345,.13);
     [-1,1].forEach(function(q){box(s,.07,dH+.08,.08,C.alu,q*dW/2,(dH+.08)/2,.06);});
     var st=slatTex(),mat=new THREE.MeshStandardMaterial({map:st,roughness:.34,metalness:.8,side:THREE.DoubleSide});trash.push(st,mat);
     var cu=new THREE.Mesh(new THREE.PlaneGeometry(dW-.06,1),mat);trash.push(cu.geometry);cu.position.z=.06;cu.castShadow=true;cu.userData.keep=1;s.add(cu);
     var bb=box(s,dW-.05,.06,.035,C.alu,0,0,.06);bb.userData.keep=1;rec.cu=cu;rec.bar=bb;rec.tex=st;rec.top=dH+.08;rec.pitch=.075;
     rec.gr=slatGrip(s,dW-.06,.06);sticker(s,-dW/4,dH+.21,.2505,dW+.14,.26,1);sign=[-dW/4,dH+.21,.28];rec.sw=[doorLimit(s,dW/2-.01,.2,.117,-1,.0165)];PK(s,dW/2+.02,.17,.115,.09,.05,.035,FN(fl)+' 도어 리미트','dsw',rec);}
   var by=dH+.2+bup;box(s,.1,.1,.1,C.panel,0,by,bzz);cyl(s,.05,.02,C.dark,0,by+.06,bzz);cyl(s,.043,.08,C.beacon,0,by+.11,bzz);var bs=new THREE.Mesh(US,C.beacon);bs.scale.set(.043,.03,.043);bs.position.set(0,by+.15,bzz);s.add(bs);PK(s,0,by+.08,bzz,.07,.13,.07,FN(fl)+' 경광등','horn',rec);
   var bxp=sb-sa>.115?(sa+sb)/2:F.sp-F.off;var stn=new THREE.Group();stn.position.set(bxp,1.15,.045);s.add(stn);
   box(stn,.11,.36,.06,C.alu,0,0,0);box(stn,.07,.055,.004,C.black,0,.12,.032);
   rec.bx=bxp;rec.by=baseY;rec.bts={};[['up',.017,.012,C.green,.04,.036],['dn',.017,.012,C.alu,-.02,.036],['es',.024,.024,C.red,-.1,.042]].forEach(function(q){var m=cyl(stn,q[1],q[2],q[3],0,q[4],q[5],'z');m.userData.keep=1;rec.bts[q[0]]={m:m,z:q[5],c:m.material};});cyl(stn,.03,.006,C.line,0,-.1,.031,'z');
   var A=function(x,y,z){var o=new THREE.Object3D();o.position.set(x,y,z);s.add(o);return o;};
   return {beacon:A(0,by+.11,bzz+.03),lock:swing?A(0,dH+.066,.07):(semiO?A(0,CH+.09,.08):A(dW/2,.18,.15)),btn:A(bxp,1.15,.08),sign:A(sign[0],sign[1],sign[2])};}
 var DS=FY.map(function(y,f){return doorSet(DF[f][0],f,by(f),f?y:0,lv[2*f+1]-.05);}),d1=DS[0];D.stn=DS.map(function(d){return d.btn;});if(FT)doorSet('B',0,SILL,0,y1-.05);   // 양방향: 1층은 앞뒤 두 문(실제 도면 「1층 양방향 · 2층 한방향」)
 // 1층 슬로프(체크판) · 2층 바닥 이음판
 function chkTop(par,w,d,x,y,z,rx){var ge=new THREE.PlaneGeometry(w,d),uv=ge.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.12,uv.getY(i)*d/.12);trash.push(ge);
   var r=new THREE.Mesh(ge,C.chk);r.rotation.x=-Math.PI/2+(rx||0);r.position.set(x,y,z);r.receiveShadow=true;r.castShadow=!!rx;par.add(r);return r;}
 function faceGrp(k){var F=FC[k],q=new THREE.Group();q.position.set(k==='L'?0:F.x,0,k==='L'?F.z:0);q.rotation.y=F.ry;g.add(q);return q;}
 // 1층 슬로프(피트 없을 때): 문턱 100각 + 체크판
 if(!PIT)DF[0].forEach(function(k){var L=SLP,q=faceGrp(k),w=FC[k].w+.2;chkTop(q,w,Math.sqrt(L*L+SILL*SILL),0,SILL/2+.002,hz+L/2+.03,Math.atan2(SILL,L));box(q,w,SILL,.13,C.grayD,0,SILL/2,hz-.035);
  // 자동도어 외부 문은 카 ~ 승강로 안쪽 면이 250(도면 규칙)이라 그대로 두면 바닥이 빔 → 슬로프 높이 그대로 체크판 발판을 카 끝에서 20 까지 이어 붙임(과장 12-24 「거리가 너무 멀어집니다」)
  D.stepGap=semiO?.02:clr;if(semiO){var a0=FC[k].h-.1-clr+.02,a1=FC[k].h+.03,dp=a1-a0;chkTop(q,w,dp,0,SILL+.002,(a0+a1)/2);box(q,w,.05,dp-.004,C.steel,0,SILL-.026,(a0+a1)/2);[-1,0,1].forEach(function(i){box(q,.05,SILL-.05,.05,C.grayD,i*(w/2-.05),(SILL-.05)/2,a0+.03);});}});
 // 실턱(과장 12-23 · 도면 규칙 sill): 바닥에 평평하게 붙는 체크판 3.2T — 카박스 바깥 폭 + 100(양옆 50씩 — 안 폭 + 200, 도면 8벌과 같음) × 내미는 길이 300, 카 바닥 끝에서 15 띄움(자동도어 20), 카 쪽은 아래로 접음, 핀앙카 두 줄
 //  피트 있음 = 1·2층 모두 · 피트 없음 = 1층은 슬로프, 2층이 실턱
 D.sills=[];
 FY.forEach(function(fyy,f){if(!f&&!PIT)return;DF[f].forEach(function(k){var F=FC[k],q=faceGrp(k),w=F.w+.2,gp=(semiC||semiO)?.02:.015,z0=F.h-.1-clr+gp,y=FY[f],sd=semiO?.5:.3;   // 외부 자동도어는 카와 승강로 사이가 넓어 실턱도 500(디에이치 2UP 도면 2250 × 500)
   box(q,w,.004,sd,C.steel,0,y+.003,z0+sd/2,1);chkTop(q,w,sd,0,y+.0065,z0+sd/2);box(q,w,.05,.004,C.steel,0,y-.02,z0+.002,1);
   var n=Math.max(1,Math.round((w-.04)/.15)),st=(w-.04)/n,i;for(i=0;i<=n;i++)bolt(q,-w/2+.02+st*i,y,z0+sd-.02);for(i=0;i<n;i++)bolt(q,-w/2+.02+st*(i+.5),y,z0+.05);
   D.sills.push({f:f,k:k,w:w,d:sd,gap:gp,y:y});});});
 function bolt(q,x,y,z){var o=new THREE.Mesh(UB8,C.chrome);o.scale.set(.009,.006,.009);o.position.set(x,y+.0095,z);q.add(o);}

 // ── 2층 바닥(메자닌) · 난간 ──
 G.dk=[];FY.forEach(function(F2,f){if(!f)return;var s2=FS[f],one=s2>0,pv=0,q;for(q=1;q<f;q++)if(FS[q]===s2)pv=FY[q];   // pv = 기둥이 서는 아래 바닥(같은 쪽 아래층)
   var dk=frG(f);var A0=FL?-(hz-cZ):-hx,A1=FL?hz+cZ:hx,x0=Math.max(A1+2.1,-A0+2.1,xs2+1.0),zb=s2*(zo2+2.7+1.38+.62),zf=s2*h1,zm=(zb+zf)/2,dl=Math.abs(zf-zb);G.dk[f]={x0:x0,zb:zb,zf:zf};   // zf = 승강로 쪽 끝 · zb = 먼 끝
   var ge=new THREE.PlaneGeometry(2*x0,dl),uv=ge.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*x0/.9,uv.getY(i)*dl/.9);trash.push(ge);
   var top=new THREE.Mesh(ge,C.deck);top.rotation.x=-Math.PI/2;top.position.set(0,F2+.001,zm);top.receiveShadow=true;dk.add(top);
   box(dk,2*x0,.18,dl,C.gray,0,F2-.09,zm);
   box(dk,2*x0+.04,.3,.12,C.grayD,0,F2-.15,zb);box(dk,.12,.3,dl,C.grayD,-x0,F2-.15,zm);box(dk,.12,.3,dl,C.grayD,x0,F2-.15,zm);
   [[-x0+.1,zb-s2*.1],[x0-.1,zb-s2*.1]].concat(one?[]:[[0,zb-s2*.1]]).concat([[-x0+.1,zm],[x0-.1,zm],[-x0+.1,zf+s2*.35],[x0-.1,zf+s2*.35]]).forEach(function(p){box(dk,.2,F2-.3-pv,.2,C.grayD,p[0],(F2-.3+pv)/2,p[1]);box(dk,.36,.016,.36,C.dark,p[0],pv+.008,p[1]);});
   function rail(xa,za,xb,zb2){var dx=xb-xa,dz=zb2-za,len=Math.sqrt(dx*dx+dz*dz),n=Math.max(1,Math.round(len/1.1)),alongX=Math.abs(dx)>Math.abs(dz);
     for(var i=0;i<=n;i++)box(dk,.045,1.1,.045,C.gray,xa+dx*i/n,F2+.55,za+dz*i/n);
     [1.08,.58,.1].forEach(function(h){box(dk,alongX?len:.04,.04,alongX?.04:len,C.gray,(xa+xb)/2,F2+h,(za+zb2)/2);});}
   var zbi=zb-s2*.03,zfi=zf+s2*.03;
   rail(-x0+.03,zbi,x0-.03,zbi);rail(-x0+.03,zbi,-x0+.03,zfi);rail(x0-.03,zbi,x0-.03,zfi);
   rail(-x0+.03,zfi,A0-.03,zfi);rail(A1+.03,zfi,x0-.03,zfi);
   [[0,1.6],[2.3,3.7],[-2.1,4.4]].forEach(function(p){box(dk,.5,.03,.12,C.led,p[0],F2-.2,s2*(h1+p[1]),1);});
 });
 // 위층 바닥이 덮어 어두운 자리(일방향 1층 등): 바닥 밑 등 3개를 지금 보는 층으로 옮겨 씀
 function above(f){for(var q=f+1;q<N;q++)if(FS[q]===FS[f]&&(FL?f>0:true))return FY[q];return 0;}
 G.lp=FY.map(function(y,f){return above(f);});D.lpL=G.lp.some(function(y){return y>0;})?[0,1,2].map(function(){var l=new THREE.PointLight(0xfff0d8,0,8.5,1.5);g.add(l);return l;}):[];
 if(FT){var tl=new THREE.PointLight(0xfff0d8,1.1,9,1.5);tl.position.set(0,F2-.5,-(hz+1.5));g.add(tl);}
 // ── 실내 / 외부 · 윗층 바닥 구멍(문의 양식과 같은 칸) ──
 var CC=new THREE.MeshStandardMaterial({map:T.conc,color:0xc3c9d0,roughness:.85}),HT=tex(64,64,function(x){x.fillStyle='#8d939b';x.fillRect(0,0,64,64);x.strokeStyle='#3d434b';x.lineWidth=5;for(var i=-64;i<128;i+=16){x.beginPath();x.moveTo(i,64);x.lineTo(i+64,0);x.stroke();}}),HM=new THREE.MeshStandardMaterial({map:HT,roughness:.9});trash.push(CC,HT,HM);
 function uvBox(par,w,h,d,m,x,y,z,k){var ge=new THREE.BoxGeometry(w,h,d),uv=ge.attributes.uv,i;for(i=0;i<24;i++){var fc=i>>2;uv.setXY(i,uv.getX(i)*(fc<2?d:w)/k,uv.getY(i)*(fc===2||fc===3?d:h)/k);}trash.push(ge);var o=new THREE.Mesh(ge,m);o.position.set(x,y,z);o.receiveShadow=true;par.add(o);return o;}
 G.place=P.place;G.hole=P.hole;D.plc=[];
 if(P.place!=='건물 외부'&&(P.place==='건물 실내'||P.hole))FY.forEach(function(y,f){if(!f)return;   // 실내: 리프트가 지나갈 구멍이 난 윗층 바닥 — 잘라 낸 단면으로 둘레만 보여 줌(전부 그리면 1층이 가려짐)
   var o=.06,rw=.75,ix=hx+o,iz=hz+o,k=DF[f][0],rim=[],hc={'이미 뚫려 있음':C.green,'아직 안 뚫음 (뚫어야 함)':C.red,'공사 중':C.line}[P.hole]||C.line,dash=P.hole==='아직 안 뚫음 (뚫어야 함)';
   [['F',2*(ix+rw),rw,0,iz+rw/2,0],['B',2*(ix+rw),rw,0,-(iz+rw/2),Math.PI],['L',rw,2*iz,-(ix+rw/2),0,-Math.PI/2],['R',rw,2*iz,ix+rw/2,0,Math.PI/2]].forEach(function(e){if(e[0]===k)return;   // 문 쪽은 승강장 바닥이 있음
     uvBox(g,e[1],.2,e[2],CC,e[3],y-.1,e[4],1.6);var lx=e[0]==='F'||e[0]==='B',L=lx?e[1]:e[2],c=new THREE.Mesh(new THREE.PlaneGeometry(L,.2),HM),uv=c.geometry.attributes.uv;for(var i=0;i<4;i++)uv.setXY(i,uv.getX(i)*L/.2,uv.getY(i));trash.push(c.geometry);
     c.position.set(e[3]+(lx?0:(e[3]>0?1:-1)*(rw/2+.002)),y-.1,e[4]+(lx?(e[4]>0?1:-1)*(rw/2+.002):0));c.rotation.y=e[5];g.add(c);
     var RL=lx?2*ix:2*iz,n=dash?Math.floor(RL/.26):1,st=RL/n,j;for(j=0;j<n;j++){var u=-RL/2+st*(j+.5),w=dash?.16:RL;if(lx)box(g,w,.012,.05,hc,u,y+.006,(e[4]>0?1:-1)*(iz+.03),1);else box(g,.05,.012,w,hc,(e[3]>0?1:-1)*(ix+.03),y+.006,u,1);}});
   D.plc.push('hole'+f);if(P.hole&&f===1){var t=tex(512,96,function(x){x.fillStyle='rgba(20,26,36,.86)';x.fillRect(0,0,512,96);x.fillStyle={'이미 뚫려 있음':'#4fd07f','아직 안 뚫음 (뚫어야 함)':'#ff6a60','공사 중':'#ffc933'}[P.hole];x.fillRect(0,0,12,96);x.fillStyle='#fff';x.font='bold 42px sans-serif';x.textBaseline='middle';x.fillText('바닥 구멍 · '+{'이미 뚫려 있음':'뚫려 있음','아직 안 뚫음 (뚫어야 함)':'뚫어야 함','공사 중':'공사 중'}[P.hole],34,50);}),m=new THREE.SpriteMaterial({map:t,depthWrite:false}),p=new THREE.Sprite(m);trash.push(t,m);p.scale.set(1.9,.356,1);p.position.set(k==='F'?hx+.4:-(hx+.25),y+.35,k==='F'?-(hz+.3):hz+.45);g.add(p);}});
 if(P.place==='건물 외부'){(function(){   // 외부: 건물 바깥벽에 붙여 세움 — 2층 문이 난 벽 · 비 막이 판넬(속이 보이게 비침)과 지붕 · 1층 문 위 캐노피(실제 외부 설치 사진)
   var s2=FS[1],k=DF[1][0],q=frG(1),A0=FL?-(hz-cZ):-hx,A1=FL?hz+cZ:hx,Xw=FL?.9:Math.max(2.2,G.dk[1].x0-hx+.3),H=HH+.55,z=s2*(h1+.1),wt=tex(256,256,function(x){x.fillStyle='#8d7568';x.fillRect(0,0,256,256);for(var r=0;r<8;r++)for(var c=-1;c<4;c++){var v=(r*7+c*5)%4*5;x.fillStyle='rgb('+(128+v)+','+(86+v)+','+(72+v)+')';x.fillRect(c*64+(r%2?32:0)+2,r*32+2,60,28);}}),wm=new THREE.MeshStandardMaterial({map:wt,roughness:.9});trash.push(wt,wm);
   function pc(xa,xb,ya,yb){if(xb-xa>.02&&yb-ya>.02)uvBox(q,xb-xa,yb-ya,.16,wm,(xa+xb)/2,(ya+yb)/2,z,.72);}
   pc(A0-Xw,A0-.06,0,H);pc(A1+.06,A1+Xw,0,H);var y0=0;FY.forEach(function(y,f){if(DF[f].indexOf(k)<0&&!(f===0&&DF[0].indexOf(k)>=0))return;var a=f?y-.02:0,b=Math.min((f<N-1?FY[f+1]-.32:H),by(f)+dH+.68);pc(A0-.06,A1+.06,y0,a);y0=b;});pc(A0-.06,A1+.06,y0,H);
   uvBox(q,A1-A0+2*Xw+.1,.08,.3,C.grayD,(A0+A1)/2,H+.04,z,1);D.plc.push('wall');
   FY.forEach(function(y,f){if(!f)return;[[A0-Xw/2-.05,1],[A1+Xw/2+.05,1]].forEach(function(e){if(Xw<1.6)return;box(q,1.1,1.1,.2,C.alu,e[0],y+1.5,z);box(q,.98,.98,.22,C.dark,e[0],y+1.5,z);box(q,.04,.98,.23,C.alu,e[0],y+1.5,z);});});
   // 비 막이 판넬(안전망 숨기기로 같이 숨김) · 지붕 · 물받이
   var pm=new THREE.MeshStandardMaterial({color:0xcfd8e2,roughness:.35,metalness:.3,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false});trash.push(pm);
   [['F',0,hz+.012,2*hx,0],['B',0,-(hz+.012),2*hx,0],['L',-(hx+.012),0,2*hz,Math.PI/2],['R',hx+.012,0,2*hz,Math.PI/2]].forEach(function(e){if(e[0]===k)return;var a=e[0]==='F'||(e[0]==='B'&&FT)?SILL+dH+.2:0,b=HH;
     var o=new THREE.Mesh(new THREE.PlaneGeometry(e[3],b-a),pm);trash.push(o.geometry);o.position.set(e[1],(a+b)/2,e[2]);o.rotation.y=e[4];o.renderOrder=3;hm.add(o);
     for(var y=a;y<b;y+=.9)box(hm,e[4]?.012:e[3],.02,e[4]?e[3]:.012,C.alu,e[1],y,e[2],1);});
   var rf=new THREE.Group();rf.position.set(0,HH+.1,0);rf.rotation.x=.05;g.add(rf);box(rf,2*hx+.36,.05,2*hz+.36,C.gray,0,0,0);box(rf,2*hx+.4,.09,.05,C.grayD,0,-.01,hz+.2);box(rf,2*hx+.4,.09,.05,C.grayD,0,-.01,-(hz+.2));D.plc.push('roof');
   if(k!=='F'&&(N<3||FS[2]<0||FY[2]>0)){var cy0=SILL+dH+.78,cw2=dW+.7,cd2=1.25,cp=new THREE.Group();cp.position.set(cX,cy0,hz);cp.rotation.x=.13;g.add(cp);var bl=new THREE.MeshStandardMaterial({color:0x3f86cc,roughness:.35,metalness:0,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false});trash.push(bl);
     box(cp,cw2,.05,.05,C.gray,0,0,.03);box(cp,cw2,.05,.05,C.gray,0,0,cd2);[-1,0,1].forEach(function(e){box(cp,.05,.05,cd2,C.gray,e*(cw2/2-.025),0,cd2/2);});var pl=new THREE.Mesh(new THREE.PlaneGeometry(cw2,cd2),bl);trash.push(pl.geometry);pl.rotation.x=-Math.PI/2;pl.position.set(0,.03,cd2/2);cp.add(pl);
     [-1,1].forEach(function(e){var br=box(g,.04,.04,1.05,C.gray,cX+e*(cw2/2-.025),cy0-.42,hz+.42);br.rotation.x=-.85;});D.plc.push('canopy');}
 })();}

 // ── 마스터 2조 (H-100 두 개 + 잔넬 + 실린더 + 실린더 헤드 · 스프라켓 #80-15T) ──
 var hb=hbeamGeo(ML);D.heads=[];D.rods=[];D.ch=[];D.spr=[];D.slk=[];D.blk=[];var CMY=CH-.6;G.CMY=CMY;   // CMY = 카 접촉판(캠) 위 끝 높이(카 바닥에서)
 // 마스터는 피트 바닥에서 올라옴(묶음을 PIT 만큼 내림 — 묶음 안 높이는 피트 바닥 기준)
 // 마스터가 서는 자리: 보통은 양옆에 마주 봄, 직관통형은 뒤·오른쪽에 ㄱ 자(도면처럼 카 바깥의 가운데에). 뒤 마스터 폭은 카 폭을 따름
 function mwOf(w){var m=mastW(w);return {mw:m,bz:m/2-.05,cgp:(CHGAP[String(m)]||m/2)/2};}
 var MS=G.ms=FL?[Object.assign({s:1,x:cX-ed/2,z:cZ-(Dp/2+.135),ry:Math.PI/2,h:Dp/2+.05,cx:-ed/2,cz:0},mwOf(W)),Object.assign({s:1,x:cX+mx,z:cZ+ed/2,ry:0,h:W/2+.05,cx:0,cz:ed/2},mwOf(Dp))]
   :[-1,1].map(function(s){return Object.assign({s:s,x:s*mx,z:0,ry:0,h:cw/2,cx:0,cz:0},mwOf(Dp));});
 MS.forEach(function(Q,mi){var s=Q.s,mw=Q.mw,bz=Q.bz,cgp=Q.cgp,m=new THREE.Group(),q0=FL&&mi===0?-1:(FL?1:s);   // q0 = 안전블록이 있는 끝(두 조가 대각선)
   m.position.set(Q.x,-PIT,Q.z);m.rotation.y=Q.ry;g.add(m);
   [-1,1].forEach(function(q){var b=new THREE.Mesh(hb,C.mast);b.position.set(0,0,q*bz);b.castShadow=true;b.receiveShadow=true;m.add(b);});
   box(m,.1,.016,mw+.2,C.grayD,0,.008,0);
   box(m,.1,.1,mw-.2,C.mast,0,.3,0);[-1,1].forEach(function(q){box(m,.1,.25,.008,C.mast,0,.14,q*(bz-.12));});
   var ys=[ch1-.05],n=Math.max(1,Math.ceil((ML-.05-ch1)/2.8)),sp=(ML-.05-ch1)/n;for(var i=1;i<=n;i++)ys.push(ch1+sp*i-.05);
   ys.forEach(function(y,i){var off=(i>0&&i<ys.length-1)?.1:.075;box(m,.05,.1,mw,C.mast,s*off,y,0);if(off>.08)[-1,1].forEach(function(q){box(m,.03,.1,.08,C.mast,s*.06,y,q*bz);});});
   cyl(m,.04,cylLen,C.cyl,0,.35+cylLen/2,0);cyl(m,.052,.07,C.dark,0,.385,0);cyl(m,.05,.08,C.dark,0,cylTop-.04,0);
   var ub=new THREE.TorusGeometry(.046,.006,8,16,Math.PI);trash.push(ub);var um=new THREE.Mesh(ub,C.gray);um.rotation.set(Math.PI/2,0,s*Math.PI/2);um.position.set(0,ch1-.03,0);m.add(um);[-1,1].forEach(function(q){cyl(m,.006,.075,C.gray,s*.037,ch1-.03,q*.046,'x');hex(m,.011,.01,C.zinc,s*.068,ch1-.03,q*.046,'x');});   // 실린더를 잔넬에 묶는 U볼트
   var rod=cyl(m,.025,1,C.chrome,0,0,0);rod.userData.keep=1;D.rods.push(rod);
   var hd=new THREE.Group();hd.userData.keep=1;m.add(hd);D.heads.push(hd);
   box(hd,.1,.1,mw-.23,C.mast,0,0,0);box(hd,.07,.08,.08,C.dark,0,-.09,0);
   [-1,1].forEach(function(q){var zc=q*cgp;
     [-1,1].forEach(function(k){box(hd,.075,.135,.016,C.mast,0,-.1175,zc+k*.038);cyl(hd,.0375,.016,C.mast,0,-.185,zc+k*.038,'z');});
     cyl(hd,.015,.12,C.chrome,0,-.15,zc,'z');
     var sg=new THREE.Group();sg.userData.keep=1;sg.position.set(0,-.15,zc);sg.userData.dir=s<0?1:-1;hd.add(sg);D.spr.push(sg);
     cyl(sg,.056,.016,C.dark,0,0,0,'z');cyl(sg,.034,.058,C.cyl,0,0,0,'z');
     for(var k2=0;k2<15;k2++){var a=k2/15*Math.PI*2;var tt=box(sg,.02,.012,.013,C.dark,Math.cos(a)*.061,Math.sin(a)*.061,0);tt.rotation.z=a;}
     for(var ka=0;ka<4;ka++){var aa=(ka+.5)/4*Math.PI,ln=new THREE.Mesh(LINKG,C.chain);ln.rotation.z=aa;ln.position.set(Math.cos(aa)*.061+Math.sin(aa)*.0127,-.15+Math.sin(aa)*.061-Math.cos(aa)*.0127,zc);hd.add(ln);}   // 스프라켓을 감아 도는 체인
     [-1,1].forEach(function(k){var l3=new THREE.Mesh(LINKG,C.chain);l3.position.set(k*.061,-.15-.046,zc);hd.add(l3);});
     // 헤드 로라대(사진 「실린더헤드 로라대」): 헤드 위에 볼트로 붙는 ㄱ 판 + 삼각 받침 + 핀 + 쇠 로라 — H빔 홈 안을 구름
     var hx0=mw/2-.115;box(hd,.1,.012,.1,C.gray,0,.056,q*(hx0-.05));box(hd,.1,.1,.012,C.gray,0,.1,q*(hx0+.0));gussetY(hd,q,hx0);
     [-1,1].forEach(function(k){[-.022,-.072].forEach(function(dz){hex(hd,.0105,.008,C.zinc,k*.032,.066,q*(hx0+dz));});});
     cyl(hd,.0145,.05,C.rolS,0,.1,q*(hx0+.02),'z');steelRoller(hd,.042,.036,0,.1,q*(bz-.03),'z');
     var c1=chainMesh(m,s*.061,zc,Math.min(3.2,ST/2+1.4)),c2=chainMesh(m,-s*.061,zc,Math.min(4.2,ST+1.6)),cr=[s,-s].map(function(k){var tx=chainTex(),mt=M(0xffffff,.5,.6,{map:tx}),b=box(m,.02,1,.032,mt,k*.061,0,zc);b.userData.keep=1;b.visible=false;trash.push(tx,mt);return b;});D.ch.push({fix:c1,car:c2,m:mi,q:q,s:s,r1:cr[0],r2:cr[1]});
     // 체인 볼트(M24 전산 볼트 + 이중 너트): 첫 잔넬을 뚫고 올라와 체인 끝을 묾
     cyl(m,.012,.33,C.steel,s*.061,ch1-.075,zc);box(m,.02,.04,.0155,C.steel,s*.061,ch1+.1,zc);[-.112,-.134].forEach(function(dy){hex(m,.0205,.019,C.zinc,s*.061,ch1+dy,zc);});cyl(m,.024,.003,C.zinc,s*.061,ch1-.1015,zc);});
   function gussetY(h,q,x0){var sh=GEO['gy'+q];if(!sh){var z1=new THREE.Shape();z1.moveTo(0,0);z1.lineTo(-q*.085,0);z1.lineTo(0,.08);z1.closePath();sh=new THREE.ExtrudeGeometry(z1,{depth:.01,bevelEnabled:false});sh.translate(0,0,-.005);sh.rotateY(-Math.PI/2);GEO['gy'+q]=sh;}var o=new THREE.Mesh(sh,C.gray);o.position.set(0,.062,q*(x0-.006));o.castShadow=true;h.add(o);}
   PK(m,0,ch1+.35,0,.16,.35,.12,'유압 실린더','drive',mi);

   // 체인 이완 감지(사진): 두 체인 중간을 볼트로 꿰어 걸린 평철 + 잔넬에 세운 지지대의 리미트 — 체인이 늘어지면 평철이 내려앉아 리미트가 떨어짐
   var yb=ch1+.11+.254+.0127,zs=q0*(cgp-.055),BG=keep(m,0,yb,0);box(BG,.009,.05,2*cgp+.15,C.gray,s*.085,0,0);
   [-1,1].forEach(function(q){box(BG,.0012,.014,.06,C.black,s*.0798,0,q*cgp,1);cyl(BG,.006,.07,C.zinc,s*.066,0,q*cgp,'x');cyl(BG,.019,.003,C.zinc,s*.0445,0,q*cgp,'x');hex(BG,.0105,.009,C.zinc,s*.039,0,q*cgp,'x');hex(BG,.0105,.009,C.zinc,s*.095,0,q*cgp,'x');});
   [-1,1].forEach(function(k){box(m,.022,.54,.003,C.alu,s*.037,ch1+.185,zs+k*.0135);});box(m,.003,.54,.03,C.alu,s*.0485,ch1+.185,zs);[-.035,-.07].forEach(function(dy){hex(m,.0075,.006,C.chrome,s*.045,ch1+dy,zs,'x');});
   box(m,.034,.07,.04,C.lim,s*.034,yb+.005,zs-q0*.042);box(m,.026,.02,.03,C.lim,s*.034,yb+.05,zs-q0*.045);cyl(m,.0075,.02,C.alu,s*.056,yb+.05,zs-q0*.045,'x');cyl(m,.01,.022,C.rubber,s*.034,yb-.04,zs-q0*.042);
   var LV=keep(m,s*.066,yb+.05,zs-q0*.045);box(LV,.004,.012,.05,C.alu,0,-.008,-q0*.021).rotation.x=-q0*.33;cyl(LV,.009,.016,C.rolS,s*.014,-.0155,-q0*.043,'x');cyl(LV,.004,.024,C.chrome,s*.01,-.0155,-q0*.043,'x');
   var cb=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s*.034,yb-.05,zs-q0*.042),V(s*.034,yb-.14,zs-q0*.03),V(s*.03,ch1+.09,zs-q0*.016),V(s*.026,ch1+.02,zs-q0*.03),V(s*.03,ch1-.12,zs-q0*.075)]),20,.0045,6,false);trash.push(cb);m.add(new THREE.Mesh(cb,C.rubber));
   D.slk.push({bar:BG,y:yb,lev:LV,q:q0,cgp:cgp});PK(m,s*.06,yb,0,.07,.09,cgp+.09,'체인 이완 감지 장치 (평철 + 리미트)','slack',mi);
   // 안전블록(회사 블록 「안전블럭평면」 · 가이드 160 × 40 × 6T): H빔 옆에 용접한 평철과 블록(H-100)의 평철을 볼트로 이어 경첩처럼 돎 — 평소에는 바깥으로 펴 두고, 보수할 때 90도 돌려 카 밑에 세움. 마스터마다 하나, 대각선
   var hB=.85,La=Math.max(.12,Math.min(.19,(q0>0?hz-.1-Q.z:hz-.1+Q.z)-bz-.07-.055)),BK=keep(m,s*.069,0,q0*(bz+.07));if(FL)La=.19;
   [.2,.7].forEach(function(y){box(m,.04,.006,.14,C.gray,s*.069,y,q0*bz);cyl(m,.02,.006,C.gray,s*.069,y,q0*(bz+.07));box(BK,.04,.006,La-.05,C.gray,0,y+.0065,q0*(La-.05)/2);cyl(BK,.02,.006,C.gray,0,y+.0065,0);hex(BK,.0155,.012,C.chrome,0,y+.016,0);cyl(BK,.0095,.075,C.zinc,0,y-.032,0);hex(BK,.0155,.014,C.zinc,0,y-.06,0);});
   var bh=new THREE.Mesh(hbeamGeo(hB),C.gray);bh.rotation.y=Math.PI/2;bh.position.set(0,.004,q0*La);bh.castShadow=bh.receiveShadow=true;BK.add(bh);D.blk.push({g:BK,th:-s*q0*Math.PI/2});PK(BK,0,hB/2,q0*La,.075,hB/2+.02,.075,'안전블록 (보수할 때 카 받침)','block',mi);
   // 층 리미트 · 권과방지 리미트(사진): H빔에서 내민 평철에 승강기용 리미트 — 카 옆의 접촉판(캠)이 로라를 밀어 층에 멈추고, 더 올라가면 맨 위 것이 끊음
   if(mi===1){var Rz=Math.min(mw/2+.2,hz-.1+Q.z-.14),yk=PIT+SILL+CMY;G.Rz=Rz;
     var LS=[[yk+ST+.078,1,'over',N-1],[yk+ST-.01,-1,'limit',N-1],[yk+ST-.325,1,'limit',N-1],[yk-.24,1,'limit0',0]];for(var lf=1;lf<N-1;lf++)LS.push([yk+CY[lf]-.01,-1,'limit',lf]);
     LS.forEach(function(e){var l=liftLimit(m,.008,e[0],-Rz,e[1]);D.lims.push({l:l,u:e[1],y:e[0]-PIT,k:e[2],f:e[3]});
       PK(m,-.01,e[0]+e[1]*.05,-Rz-.045,.05,.1,.08,e[2]==='over'?'권과방지 리미트 (승강기용)':FN(e[3])+' 층 리미트 (승강기용)',e[2]==='over'?'over':'limit',e[3]);});
     [[yk+ST-.36,yk+ST+.27],[yk-.33,yk-.02]].concat(CY.slice(1,-1).map(function(c){return [yk+c-.2,yk+c+.09];})).forEach(function(e){box(m,.006,e[1]-e[0],.05,C.gray,-.047,(e[0]+e[1])/2,-(Rz+.1));[e[0]+.02,e[1]-.025].forEach(function(y){box(m,.006,.05,Rz+.12-mw/2,C.gray,-.047,y,-(mw/2+(Rz+.12-mw/2)/2));});});
     var lc=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.03,yk+ST+.17,-(Rz+.1)),V(-.036,yk+ST+.05,-(Rz+.125)),V(-.038,yk+ST-.2,-(Rz+.118)),V(-.02,yk+ST-.6,-(Rz-.02)),V(.055,yk+ST-1.2,-(mw/2+.02)),V(.055,.4,-(mw/2+.012))]),50,.007,6,false);trash.push(lc);m.add(new THREE.Mesh(lc,C.rubber));}
 });
 // 마스터 상부보강(회사 도면 「플랜지 받침 = 두 마스터 잇는 잔넬」): ㄷ100×50 을 눕혀 H빔 꼭대기에 얹음 — ㄱ 방향은 도면 입체도처럼 비스듬히 두 줄
 (function(){var T2=[];if(FL){var a=MS[0],b=MS[1];T2=[[a.x+a.bz,a.z,b.x,b.z-b.bz],[a.x-a.bz,a.z,b.x,b.z+b.bz]];}else T2=[-1,1].map(function(q){return [-mx,q*bz,mx,q*bz];});
   D.tops=[];T2.forEach(function(e){var dx=e[2]-e[0],dz=e[3]-e[1],L=Math.sqrt(dx*dx+dz*dz)+(FL?.06:.1),t=new THREE.Group();t.position.set((e[0]+e[2])/2,MH,(e[1]+e[3])/2);t.rotation.y=-Math.atan2(dz,dx);g.add(t);
     box(t,L,.005,.1,C.mast,0,.0025,0);[-1,1].forEach(function(k){box(t,L,.045,.0075,C.mast,0,.0275,k*.04625);});D.tops.push(t);PK(t,0,.025,0,L/2,.04,.06,'마스터 상부보강 (ㄷ100×50 잔넬)','drive',1);});})();
 var fcx=FL?-ed/2:0,fcz=FL?ed/2:0;   // 카 바닥판(바깥) 가운데 — 카 안쪽 한가운데에서
 // 충격완화장치(도면: 카 바닥 한가운데 하나, 지름 155 · 사진: 회색 기둥 위 빨간 고무 캡) — 과장 12-23 「가운데에 하나, 더 크게」
 (function(){var bx=cX+fcx,bq=cZ+fcz,top=SILL-.107,ch=PIT?.05:.02,b=keep(g,bx,top-ch,bq),r=BUFR;D.buf=b;
   if(PIT){box(g,.26,.012,.26,C.gray,bx,-PIT+.006,bq);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){hex(g,.012,.012,C.zinc,bx+p[0]*.1,-PIT+.018,bq+p[1]*.1);});box(g,.125,PIT+top-ch-.012,.125,C.gray,bx,(-PIT+.012+top-ch)/2,bq);
     cyl(b,r*.86,.014,C.red,0,.007,0);cyl(b,r,.02,C.red,0,.024,0);ring(b,[r,.034],[r-.012,.05],C.red);ring(b,[r-.012,.05],[.02,.05],C.red);}
   else{box(g,.24,.004,.24,C.gray,bx,.002,bq);cyl(b,r,.016,C.red,0,.008,0);ring(b,[r,.016],[r-.008,.02],C.red);ring(b,[r-.008,.02],[.02,.02],C.red);}
   cyl(b,.02,.004,C.dark,0,ch-.006,0);PK(g,bx,top-ch/2-(PIT?.03:0),bq,r+.04,ch+.05,r+.04,'충격완화장치 (완충 고무)','buf',0);})();

 // ── 유압 유니트 · 제어반 (끌어서 옮길 수 있음) ──
 function clampOut(p){var ex=hx+.45,ez=hz+.42;if(Math.abs(p.x)<ex&&Math.abs(p.z)<ez){if(ex-Math.abs(p.x)<ez-Math.abs(p.z))p.x=(p.x<0?-1:1)*ex;else p.z=(p.z<0?-1:1)*ez;}var r=Math.sqrt(p.x*p.x+p.z*p.z);if(r>9){p.x*=9/r;p.z*=9/r;}
  var u=toL(0,p.x,p.z);var fz=zo-(SLP?.9:1.0);if(Math.abs(u.x)<.86&&u.z>fz&&u.z<zo+1.9){var w=toW(0,u.x,fz);p.x=w.x;p.z=w.z;}
  if(SLP)DF[0].forEach(function(k){var F=FC[k],c=Math.cos(F.ry),dx=(p.x-F.x)*c,dz=(p.z-F.z)*c,hw2=F.w/2+.1+.32;if(Math.abs(dx)<hw2&&dz>0&&dz<SLP+.3){if(k==='F'&&Math.abs(dx)<.86)dz=fz+cZ-F.z;else dx=(dx<0?-1:1)*hw2;p.x=F.x+dx*c;p.z=F.z+dz*c;}});return p;}   // 슬로프 위에는 못 놓음   // 화물·작업자가 선 자리에 놓으면 문 앞으로 밀어 넣음
 // 제어반은 안전망에 붙여 설치(과장 12-23 · 도면: 컨트롤 판넬이 승강로 옆면에 붙음) — 끌면 가까운 면을 따라 움직임. 문이 있는 면은 뺌
 function snapPanel(p){var L=[{x:-(hx+.12),z:clamp(p.z,-hz+.35,hz-.35),ry:-Math.PI/2},{x:hx+.12,z:clamp(p.z,-hz+.35,hz-.35),ry:Math.PI/2}];if(P.place==='건물 외부'&&FL)L.shift();if(!FT&&!(P.place==='건물 외부'&&!one&&!FL))L.push({x:clamp(p.x,-hx+.35,hx-.35),z:-(hz+.12),ry:Math.PI});
  L.forEach(function(q){q.d=(q.x-p.x)*(q.x-p.x)+(q.z-p.z)*(q.z-p.z);});L.sort(function(a,b){return a.d-b.d;});return L[0];}
 D.snapPanel=snapPanel;
 D.clampOut=clampOut;
 var ud=clampOut(P.unit?{x:P.unit.x,z:P.unit.z}:{x:(FL?1:-1)*(hx+.62),z:-(hz-.4)}),pd=snapPanel(P.panel||{x:(FL?1:-1)*(hx+.2),z:hz-.5});   // 도면처럼 마스터 쪽 옆면에 제어반, 그 옆에 유니트
 (function(){var u=new THREE.Group();u.userData.keep=1;u.position.set(ud.x,0,ud.z);g.add(u);D.unit=u;
   box(u,.56,.34,.44,C.tank,0,.27,0);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){box(u,.04,.1,.04,C.tank,p[0]*.25,.05,p[1]*.19);});
   box(u,.6,.03,.48,C.panel,0,.78,0);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){box(u,.025,.33,.025,C.panel,p[0]*.27,.6,p[1]*.21);});
   cyl(u,.1,.3,C.motor,.06,.56,0,'x');cyl(u,.105,.03,C.dark,.22,.56,0,'x');box(u,.12,.14,.12,C.dark,-.17,.52,0);var fan=keep(u,.238,.56,0);for(var fi=0;fi<4;fi++){var fb=box(fan,.004,.17,.022,C.alu,0,0,0);fb.rotation.x=fi*Math.PI/4;}D.fan=fan;
   cyl(u,.055,.035,C.yel,-.17,.62,.09,'z');box(u,.055,.026,.004,C.red,-.17,.625,.109,1); // 과부하방지장치 계기(노란 몸통 · 빨간 숫자창)
   box(u,.14,.09,.004,C.red,.12,.3,.222);cyl(u,.012,.2,C.chrome,-.22,.27,.222);
   var ag=new THREE.Object3D();ag.position.set(-.17,.62,.13);u.add(ag);D.aGauge=ag;
   var cp=new THREE.Group();cp.userData.keep=1;cp.position.set(pd.x,0,pd.z);cp.rotation.y=pd.ry;g.add(cp);D.panel=cp;
   box(cp,.5,.7,.2,C.panel,0,1.25,0);box(cp,.46,.66,.004,C.gray,0,1.25,.102);box(cp,.02,.08,.02,C.dark,.19,1.25,.11);
   [.98,1.52].forEach(function(y){box(cp,.62,.04,.03,C.alu,0,y,-.112);[-1,1].forEach(function(q){cyl(cp,.009,.012,C.chrome,q*.28,y,-.092,'z');});});box(cp,.05,.06,.05,C.dark,0,.88,0);   // 안전망에 가로로 댄 받침 두 줄 + 볼트
   D.hoseG=new THREE.Group();D.hoseG.userData.keep=1;g.add(D.hoseG);
 })();

 // ── 카박스 ──
 var car=new THREE.Group();car.userData.keep=1;car.position.set(cX,0,cZ);g.add(car);D.car=car;
 (function(){var c=car;
   // 바닥판: 100각 긴 틀 + 가로부재 + 체크판
   var cf=new THREE.Group();cf.position.set(fcx,0,fcz);c.add(cf);
   [-1,1].forEach(function(s){box(cf,.1,.1,cd,C.car,s*(cw/2-.05),-.056,0);});
   for(var i=0;i<5;i++)box(cf,cw-.2,.1,.05,C.car,0,-.056,-cd/2+.025+(cd-.05)*i/4);
   var ge=new THREE.PlaneGeometry(cw,cd),uv=ge.attributes.uv;for(var k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*cw/.12,uv.getY(k)*cd/.12);trash.push(ge);
   var fp=new THREE.Mesh(ge,C.chk);fp.rotation.x=-Math.PI/2;fp.position.y=-.004;fp.receiveShadow=true;cf.add(fp);box(cf,cw,.006,cd,C.car,0,-.008,0);
   // 측판(마스트 쪽 벽): 50각 틀 + 철판
   (FL?[1]:[-1,1]).forEach(function(s){var x=s*(cwi/2-.025),nz=Math.max(3,Math.round(wd/.45));   // 반자동이면 측판은 카 D 끝까지(문 레일 자리는 바닥판만 더 나옴)
     for(var i=0;i<=nz;i++)box(c,.05,CH,.05,C.car,x,CH/2,-wd/2+.025+(wd-.05)*i/nz);
     [.025,CH/3,CH*2/3,CH-.025].forEach(function(y){box(c,.05,.05,wd-.1,C.car,x,y,0);});
     box(c,.004,CH-.02,wd-.06,C.carIn,s*(cwi/2-.052),CH/2,0);});
   if(FL)box(c,.05,CH,.05,C.car,-(W/2+.025),CH/2,Dp/2+.025);   // 두 출입구가 만나는 모서리 기둥
   if(one||FL){var zz=-(wd/2-.025),nb=Math.max(3,Math.round(cwi/.45));   // 일방향: 문 없는 쪽(직관통형은 뒤)은 후판(50각 틀 + 철판)
     for(var bi=0;bi<=nb;bi++)box(c,.05,CH,.05,C.car,-cwi/2+.025+(cwi-.05)*bi/nb,CH/2,zz);
     [.025,CH/3,CH*2/3,CH-.025].forEach(function(y){box(c,cwi-.1,.05,.05,C.car,0,y,zz);});box(c,cwi-.06,CH-.02,.004,C.carIn,0,CH/2,-(wd/2-.052));}
   // 상판
   [-1,1].forEach(function(q){box(c,cwi,.05,.1,C.car,0,CH+.025,q*(wd/2-.05));});
   var nx=Math.max(3,Math.round(cwi/.5));for(var j=0;j<=nx;j++)box(c,.05,.05,wd-.2,C.car,-cwi/2+.025+(cwi-.05)*j/nx,CH+.025,0);
   box(c,cwi-.04,.004,wd-.04,C.carIn,0,CH-.002,0);cyl(c,.09,.012,C.led,0,CH-.012,0);var pl=new THREE.PointLight(0xfff1dc,.9,5,1.6);pl.position.set(0,CH-.25,0);c.add(pl);cyl(c,.11,.01,C.alu,0,CH-.006,0);
   // 카 문(앞·뒤): 셔터 · 봉셔터(가이드레일 · 박스 · 슬랫/봉) · 양개 망문(40각 + 매쉬망, 리미트 평철) · 반자동 2UP·3UP(문짝이 위로)
   function cleaf(dg,sg,W){var lw=W/2-.004,lh=CH-.08,L=keep(dg,-sg*W/2,.04,0),t=.04,d=.032,X=function(v){return sg*v;},yb=t+1.0+t/2,yc=Math.min(lh-.3,yb+.34);
     [.12,.5,.88].forEach(function(k){box(L,.028,.085,.046,C.grayD,X(-.004),lh*k,0);});
     box(L,t,lh,d,C.gray,X(t/2),lh/2,0);box(L,t,lh,d,C.gray,X(lw-t/2),lh/2,0);
     [t/2,yb,yc,lh-t/2].forEach(function(y){box(L,lw-2*t,t,d,C.gray,X(lw/2),y,0);});
     box(L,t,yc-yb-t,d,C.gray,X(lw-t-.26-t/2),(yb+yc)/2,0);box(L,t,yb-t*1.5,d,C.gray,X(lw/2),(yb+t/2)/2,0);
     exPlane(L,lw-2*t,lh-2*t,C.exG,X(lw/2),lh/2,0,0);
     box(L,.26,yc-yb-t,.006,C.gray,X(lw-t-.13),(yb+yc)/2,.012);   // 손잡이 칸 막음판
     box(L,.038,.18,.005,C.gray,X(lw-t-.11-.019),lh+.05,.03);box(L,.038,.03,.014,C.gray,X(lw-t-.11-.019),lh-.02,.021);   // 리미트 평철 38 × 180 (문짝 위로 140 — 도면 「내부 도어」)
     return {L:L,sg:sg};}
   function FO(k){var r=[];DF.forEach(function(d,f){if(d.indexOf(k)>=0)r.push(f);});return r;}
   D.cdr=[];// 카 문이 있는 쪽: ry = 바깥 방향, w = 출입구 폭, out = 카 한가운데 ~ 바닥판 끝, si = ~ 벽 끝, fl = 여는 층
   (FL?[{ry:0,w:W,out:Dp/2+.05+ed,si:Dp/2+.05,fl:FO('F')},{ry:-Math.PI/2,w:Dp,out:W/2+.05+ed,si:W/2+.05,fl:FO('L')}]
     :[{ry:0,w:W,out:cd/2,si:Dp/2,fl:FO('F')}].concat(one?[]:[{ry:Math.PI,w:W,out:cd/2,si:Dp/2,fl:FO('B')}])).forEach(function(E){var W=E.w,rec={k:CK,fl:E.fl,ry:E.ry,w:E.w,out:E.out},dg=new THREE.Group();dg.rotation.y=E.ry;c.add(dg);D.cdr.push(rec);
     if(semiC){var n=semiC,ph=CH/n+.02,rd=.04*n+.03;dg.position.set(Math.sin(E.ry)*E.si,0,Math.cos(E.ry)*E.si);
       [-1,1].forEach(function(s){box(dg,.06,CH+ph+.06,rd,C.grayD,s*(W/2+.02),(CH+ph+.06)/2,.01+rd/2);});
       box(dg,W+.1,.05,rd,C.grayD,0,CH+ph+.085,.01+rd/2);
       rec.pan=[];rec.oh=CH;rec.n=n;
       for(var pi=0;pi<n;pi++){var pg=keep(dg,0,pi*CH/n,.03+.04*pi);box(pg,W+.04,ph,.028,C.sus,0,ph/2,0);box(pg,W+.04,.03,.04,C.sus,0,.015,0);rec.pan.push(pg);}
       return;}
     if(CK==='swing'){dg.position.set(Math.sin(E.ry)*(E.out-.02),0,Math.cos(E.ry)*(E.out-.02));rec.leaves=[cleaf(dg,1,W),cleaf(dg,-1,W)];rec.sw=[1,-1].map(function(sg){return doorLimit(dg,-sg*(.173+.068),CH+.1455,.0185,sg,.016);});box(dg,.62,.05,.004,C.car,0,CH+.075,-.001);return;}
     var z=E.out-.045,top=CH-.24,rodK=CK==='rod';
     [-1,1].forEach(function(s){box(dg,.05,top,.06,C.alu,s*(W/2+.0),top/2,z);});
     box(dg,W+.094,.24,.2,C.alu,0,CH-.12,E.out-.1);box(dg,W+.09,.012,.2,C.grayD,0,CH-.24,E.out-.1);
     var st=rodK?rodTex():slatTex(),mat=new THREE.MeshStandardMaterial({map:st,roughness:.32,metalness:.8,side:THREE.DoubleSide,alphaTest:rodK?.4:0});trash.push(st,mat);
     if(rodK)st.repeat.x=(W-.05)/.3;
     var cu=new THREE.Mesh(new THREE.PlaneGeometry(W-.05,1),mat);trash.push(cu.geometry);cu.position.z=z;cu.castShadow=!rodK;cu.userData.keep=1;dg.add(cu);
     var bb=box(dg,W-.04,.05,.03,C.alu,0,0,z);bb.userData.keep=1;rec.cu=cu;rec.bar=bb;rec.tex=st;rec.top=top;rec.pitch=rodK?.11:.075;if(!rodK)rec.gr=slatGrip(dg,W-.05,z);});
   // 카박스 로라(브라켓판 130각: 바닥 위 · 맨 위 가로대 밑) · 체인걸이 40×100 · 가바나(낙하방지, 상판 위 · 폭 = 마스터 폭 + 200)
   D.gov=[];MS.forEach(function(Q,mi){var s=Q.s,mw=Q.mw,bz=Q.bz,cgp=Q.cgp,hh=Q.h,mx=Q.h+.085,c=new THREE.Group();c.position.set(Q.cx,0,Q.cz);c.rotation.y=Q.ry;car.add(c);
     [-1,1].forEach(function(q){
       // 카박스 로라대(회사 도면 H-100 카박스로라대): 130각 판 두 장(12T)을 ㄱ 으로 + 삼각 받침, 긴 구멍 볼트 4개. 큰 로라 지름 84(H빔 홈 안) · 옆에서 받는 사이드 로라 지름 48
       [0,CH-.18].forEach(function(y0){var y=y0+.065,zo=mw/2;box(c,.016,.125,.125,C.car,s*(hh-.008),y,q*(zo+.0875));box(c,.012,.13,.13,C.gray,s*(hh+.006),y,q*(zo+.09));box(c,.118,.13,.012,C.gray,s*(hh+.071),y,q*(zo+.031));
         gusset(c,.1,.105,.012,C.gray,s*(hh+.012),y,q*(zo+.037),s,q);
         [.04,-.04].forEach(function(dy){[.06,.125].forEach(function(dz){box(c,.0012,.017,.034,C.black,s*(hh+.0125),y+dy,q*(zo+dz),1);cyl(c,.0125,.002,C.zinc,s*(hh+.0135),y+dy,q*(zo+dz),'x');hex(c,.0095,.008,C.zinc,s*(hh+.018),y+dy,q*(zo+dz),'x');});});
         cyl(c,.0135,.05,C.rolS,s*mx,y0+.1,q*(zo+.015),'z');steelRoller(c,.042,.03,s*mx,y0+.1,q*(zo-.016),'z');
         [-.022,.022].forEach(function(dx){box(c,.008,.036,.03,C.gray,s*mx+dx,y0+.02,q*(zo+.012));cyl(c,.018,.008,C.gray,s*mx+dx,y0+.02,q*(zo-.004),'x');});steelRoller(c,.024,.03,s*mx,y0+.02,q*(zo-.0085),'x');cyl(c,.0075,.06,C.steel,s*mx,y0+.02,q*(zo-.0085),'x');
         PK(c,s*(hh+.07),y,q*(zo+.05),.09,.085,.12,'카박스 로라 · 사이드 로라','roller',{mi:mi,q:q,y:y});});
       box(c,.04,.1,.1,C.dark,s*(mx-.061),-.056,q*cgp);cyl(c,.012,.16,C.steel,s*(mx-.061),-.07,q*cgp);[-.116,-.138].forEach(function(dy){hex(c,.0205,.019,C.zinc,s*(mx-.061),dy,q*cgp);});});
     if(mi===1){var zc=-(G.Rz-.0115),px=s*(hh+.096);box(c,.04,.25,.005,C.gray,px,CMY-.125,zc);[[CMY+.02,-1],[CMY-.27,1]].forEach(function(e){box(c,.04,.048,.005,C.gray,px,e[0],zc+.0075).rotation.x=e[1]*-.36;});[CMY-.06,CMY-.19].forEach(function(y){box(c,.115,.04,.005,C.gray,s*(hh+.058),y,zc+.005);});box(c,.005,.2,.05,C.gray,s*(hh+.0025),CMY-.125,zc+.02);
       PK(c,px-.03,CMY-.125,zc,.07,.17,.03,'층 리미트 접촉판 (캠)','limit',1);}
     var gx=s*(hh-.0625),gy=CH+.05,gl=mw+.2;
     box(c,.125,.065,gl,C.grayD,gx,gy+.0325,0);var GV=keep(c,s*(hh-.02),gy+.12,0);D.gov.push({g:GV,s:s});cyl(GV,.011,gl-.06,C.gray,0,0,0,'z');PK(c,s*(hh-.03),gy+.1,0,.1,.12,gl/2,'낙하방지장치','fall',mi);
     [-1,1].forEach(function(q){box(c,.125,.13,.065,C.grayD,gx,gy+.13,q*(gl/2-.0325));cyl(GV,.02,.12,C.gray,0,0,q*(gl/2-.17),'z');box(GV,.012,.13,.03,C.gray,-s*.012,-.05,q*(cgp*.6));box(c,.05,.1,.08,C.grayD,s*(hh+.004),gy+.12,q*bz);});
   });
   var fa=new THREE.Object3D();fa.position.set(cwi/2+.03,CH+.2,FL?ed/2:0);c.add(fa);D.aFall=fa;
   // 표지판
   box(c,.004,.2,.5,C.sticker,cwi/2-.056,1.45,0,1);box(c,.005,.07,.5,C.red,cwi/2-.057,1.515,0,1);
   // 「직접 운전」의 과적 시험용 화물(평소에는 안 보임): 팔레트 + 철판 더미
   var ov=keep(c);ov.visible=false;D.over=ov;for(var oi=0;oi<5;oi++)box(ov,1.0,.022,.13,C.wood,0,.133,-.44+oi*.22);[-.42,0,.42].forEach(function(x){box(ov,.1,.1,1.0,C.wood,x,.07,0);});
   for(var ok=0;ok<6;ok++)box(ov,.96-ok*.01,.085,.9,C.steel,(ok%2?.012:-.012),.19+ok*.09,0);box(ov,.5,.2,.004,C.red,0,.44,.452,1);
 })();

 // ── 화물 3종(팔레트 + 상자 / 드럼 / 나무 상자) ──
 function palletBase(c){for(var i=0;i<5;i++)box(c,1.1,.022,.14,C.wood,0,.133,-.48+i*.24);
   [-.45,0,.45].forEach(function(x){box(c,.1,.1,1.1,C.wood,x,.07,0);});[-.48,0,.48].forEach(function(z){box(c,1.1,.02,.14,C.wood,0,.01,z);});}
 var KD=cargoKind(P.cargo);G.kind=[0,1,2].map(function(i){return KD||['box','drum','crate'][i];});
 D.pal=G.kind.map(function(kd,i){var c=keep(g),y0=.145,n={box:0,drum:1,crate:2}[kd];if(kd!=='roll')palletBase(c);
   if(kd==='roll'){   // 롤테이너·대차: 바퀴 달린 철망 상자
     [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){cyl(c,.05,.035,C.rubber,p[0]*.36,.05,p[1]*.46,'x');box(c,.05,.06,.05,C.grayD,p[0]*.36,.115,p[1]*.46);box(c,.03,1.42,.03,C.alu,p[0]*.4,.87,p[1]*.52);});box(c,.84,.035,1.08,C.steel,0,.16,0);
     [.45,.8,1.15,1.56].forEach(function(y){[-1,1].forEach(function(q){box(c,.02,.02,1.04,C.alu,q*.4,y,0);box(c,.8,.02,.02,C.alu,0,y,q*.52);});});for(var ri=1;ri<6;ri++)[-1,1].forEach(function(q){box(c,.012,1.4,.012,C.alu,q*.4,.87,-.52+ri*.173);});for(ri=1;ri<5;ri++)box(c,.012,1.4,.012,C.alu,-.4+ri*.16,.87,-.52);
     [0,1,2].forEach(function(k){[-.24,.24].forEach(function(z){box(c,.68,.34,.44,C.carton,0,.36+k*.355,z,0,.006);box(c,.69,.01,.06,C.tape,0,.532+k*.355,z);});});}
   else if(kd==='bag'){for(var bi=0;bi<4;bi++)[[-.27,-.36],[.27,-.36],[-.27,0],[.27,0],[-.27,.36],[.27,.36]].forEach(function(p,k){var o=new THREE.Mesh(US,bi%2?C.sticker:C.white);o.position.set(p[0]+(bi%2?.012:-.008),y0+.09+bi*.165,p[1]);o.castShadow=true;c.add(o);o.scale.set(.265,.1,.18);});}
   else if(kd==='steel'){for(var sr=0;sr<4;sr++)for(var sk2=0;sk2<9;sk2++)cyl(c,.052,1.5,sk2%2?C.alu:C.steel,-.42+sk2*.105,y0+.055+sr*.106,0,'z');[-.4,.4].forEach(function(z){box(c,1.0,.44,.02,C.tape,0,y0+.21,z).visible=false;box(c,1.0,.012,.05,C.black,0,y0+.43,z);[-1,1].forEach(function(q){box(c,.012,.43,.05,C.black,q*.48,y0+.215,z);});});}
   else if(n===0){[[-.275,-.27],[.275,-.27],[-.275,.27],[.275,.27]].forEach(function(p){[0,.405].forEach(function(dy){box(c,.53,.4,.52,C.carton,p[0],y0+.2+dy,p[1],0,.006);box(c,.535,.012,.07,C.tape,p[0],y0+.4+dy,p[1]);box(c,.07,.09,.524,C.tape,p[0],y0+.357+dy,p[1],0,.003);});});
     box(c,1.1,.82,1.08,C.wrap,0,y0+.41,0,1);}
   else if(n===1){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){var x=p[0]*.272,z=p[1]*.272;cyl(c,.26,.84,C.drum,x,y0+.42,z);[.27,.57].forEach(function(h){cyl(c,.268,.024,C.drum,x,y0+h,z);});
       cyl(c,.266,.022,C.drumD,x,y0+.011,z);cyl(c,.266,.03,C.drumD,x,y0+.84,z);cyl(c,.245,.006,C.drum,x,y0+.846,z);cyl(c,.028,.02,C.alu,x+.13,y0+.852,z);cyl(c,.016,.016,C.alu,x-.15,y0+.852,z);});}
   else{box(c,1.0,.84,1.0,C.ply,0,y0+.42,0,0,.004);
     [-1,1].forEach(function(q){[-1,1].forEach(function(s){box(c,.08,.84,.022,C.wood,s*.46,y0+.42,q*.511);box(c,.022,.84,.08,C.wood,q*.511,y0+.42,s*.46);});
       [.04,.8].forEach(function(h){box(c,.84,.08,.022,C.wood,0,y0+h,q*.511);box(c,.022,.08,.84,C.wood,q*.511,y0+h,0);});});
     box(c,1.04,.022,1.04,C.wood,0,y0+.851,0);
     var ct=crateTex(),cm=new THREE.MeshStandardMaterial({map:ct,transparent:true,roughness:.8,depthWrite:false});trash.push(ct,cm);
     [-1,1].forEach(function(q){var pg=new THREE.PlaneGeometry(.6,.6),dm=new THREE.Mesh(pg,cm);trash.push(pg);dm.position.set(0,y0+.42,q*.5012);dm.rotation.y=q>0?0:Math.PI;dm.renderOrder=1;c.add(dm);});}
   return c;});
 // ── 핸드 파레트 트럭 2대 · 작업자 2명(층마다 한 명 — 화물 전용이라 사람은 타지 않고 싣고 내리기만 함) ──
 D.trk=[];D.wk=[];SV.forEach(function(f){D.trk[f]=mkTruck(g);D.wk[f]=mkWorker(g);});D.wkS=mkWorker(g);D.wkS.root.visible=false;
 D.bc=DS.map(function(d){return d.beacon;});D.glow=D.bc.map(function(a){var sm=new THREE.SpriteMaterial({map:TX.glow,color:0xff3a22,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}),sp=new THREE.Sprite(sm);trash.push(sm);a.add(sp);return sp;});

 var qt=qTex(),qm=new THREE.SpriteMaterial({map:qt,transparent:true,depthWrite:false});trash.push(qt,qm);D.qm=new THREE.Sprite(qm);D.qm.position.set(0,2.08,0);D.qm.scale.set(.4,.4,1);D.qm.visible=false;D.wk[0].root.add(D.qm);

 // ── 안전검사 12개 항목 자리 ──
 function AN(x,y,z){var o=new THREE.Object3D();o.position.set(x,y,z);g.add(o);return o;}
 var M1=MS[1];D.anch=[AN(hx,(y1+y2)/2,0),AN(cX,SILL,hz-.1),d1.sign,d1.beacon,d1.btn,d1.lock,AN(M1.x,SILL+ST+CMY+.12,M1.z-G.Rz-.04),D.aGauge,D.aFall,AN(M1.x+.068,ch1+.377-PIT,M1.z),AN(cX+fcx,SILL-.115,cZ+fcz),AN(M1.x+.069,.7-PIT,M1.z+M1.bz+.26)];
 // 빛
 sun.position.set(-7,HH+9,8);sun.target.position.set(0,HH*.35,-1);var sc=sun.shadow.camera,e=Math.max(8,HH*.9);sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=1;sc.far=HH+40;sc.updateProjectionMatrix();
 D.spr.forEach(bake);D.heads.forEach(bake);D.lims.forEach(function(l){bake(l.l);});D.slk.forEach(function(k){bake(k.bar);bake(k.lev);});D.blk.forEach(function(k){bake(k.g);});D.gov.forEach(function(k){bake(k.g);});bake(D.buf);bake(D.fan);D.doors.forEach(function(r){if(r.bolt)bake(r.bolt);});D.doors.concat(D.cdr).forEach(function(r){if(r.leaves)r.leaves.forEach(function(l){if(l.lat)bake(l.lat);bake(l.L);});if(r.pan)r.pan.forEach(bake);});bake(car);D.pal.forEach(bake);D.trk.forEach(function(k){bake(k.fk);bake(k.tl);bake(k.root);});D.wk.forEach(function(R){R.arm.forEach(function(a){bake(a.el);bake(a.sh);});R.leg.forEach(function(l){bake(l.ft);bake(l.kn);bake(l.hip);});bake(R.head);bake(R.body);bake(R.root);});(function(R){R.arm.forEach(function(a){bake(a.el);bake(a.sh);});R.leg.forEach(function(l){bake(l.ft);bake(l.kn);bake(l.hip);});bake(R.head);bake(R.body);bake(R.root);})(D.wkS);
 D.cdr.forEach(function(h){D.doors.forEach(function(r){if(carDoor(r)!==h)return;var n={x:Math.sin(h.ry),z:Math.cos(h.ry)};h.zp=(cX*n.x+cZ*n.z+h.out-(h.leaves?.02:.045))-(r.face.x*n.x+r.face.z*n.z);});});bake(hm);bake(D.unit);bake(D.panel);bake(g);hoses();doorLim();
 spot.position.set(7.5,HH+8,9.5);spot.target.position.set(0,HH*.36,-.6);spot.shadow.camera.near=2;spot.shadow.camera.far=HH+40;scene.fog.near=Math.max(30,HH*2.8);scene.fog.far=scene.fog.near+55;spot2.position.set(-6,F2+9,-11);spot2.target.position.set(0,F2*.7,-1.5);
 root.updateMatrixWorld(true);G.wp=[];SV.forEach(function(f){G.wp[f]=doorPaths(f);});d1.beacon.getWorldPosition(BL[0].position);D.bp=D.bc.map(function(b){return b.getWorldPosition(new THREE.Vector3());});
 plan();
}

// ── 움직임 계획 ──
// 화물 3개를 하나씩 올리고(리프트는 빈 채로 내려옴), 다 올린 뒤에는 하나씩 내려서 처음 상태로 돌아와 되풀이 → 화물이 사라지거나 갑자기 생기지 않음
function ease(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);}
function Track(S,up,load){this.s=[];this.x=S.x;this.z=S.z;this.th=S.th;this.t=0;this.d=0;this.up=up;this.load=load;this.c=0;}
Track.prototype={
 add:function(o,dur){o.t0=this.t;o.t1=this.t+dur;o.d0=this.d;o.x=this.x;o.z=this.z;o.th=this.th;o.up=this.up;o.ld=this.load;this.s.push(o);this.t+=dur;return o;},
 wait:function(t){if(t>this.t+1e-4)this.add({k:'w'},t-this.t);},
 line:function(L){if(Math.abs(L)<.02)return;this.add({k:'l',L:L},Math.abs(L)/(this.load>=0?.95:1.2)+.5);this.x+=Math.sin(this.th)*L;this.z+=Math.cos(this.th)*L;this.d+=L;},
 turn:function(th){var a=th-this.th;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;if(Math.abs(a)<.01)return;this.add({k:'t',a:a},Math.abs(a)/(Math.PI/2)*1.5+.4);this.th+=a;this.d+=Math.abs(a)*1.1;},
 fork:function(u){this.add({k:'f',u:u},u?1.3:.7);this.up=u;},
 at:function(t,o){var s=this.s,i=this.c;if(i>=s.length||s[i].t0>t)i=0;while(i<s.length-1&&t>=s[i].t1)i++;this.c=i;var e=s[i],k=clamp((t-e.t0)/(e.t1-e.t0),0,1),q=ease(k),bell=Math.min(1,k*(1-k)*6.5);
  o.x=e.x;o.z=e.z;o.th=e.th;o.up=e.up;o.d=e.d0;o.amp=0;o.lean=0;o.tilt=-.32;o.ld=e.ld;o.k=e.k;
  if(e.k==='l'){o.x+=Math.sin(e.th)*e.L*q;o.z+=Math.cos(e.th)*e.L*q;o.d+=e.L*q;o.amp=bell;o.lean=(e.L>0?.1:-.06)*bell*(e.ld>=0?1:.5);o.tilt=-.32-.13*bell;}
  else if(e.k==='t'){o.th+=e.a*q;o.d+=Math.abs(e.a)*1.1*q;o.amp=bell*.55;o.tilt=-.32-.1*bell;}
  else if(e.k==='f'){o.up=e.up+(e.u-e.up)*q;if(e.u>e.up)o.tilt=-.3-.42*Math.abs(Math.sin(k*Math.PI*3));}
  return o;}};
var PL=null,PH=[],TOT=1,phi=0;
function plan(){var g=G,t=0,S=g.S,SL=g.SL,N=g.N,TR=[],din=S.map(function(q){return Math.abs(q.z);}),nm=S.map(function(q,f){return FN(f);}),ges=[],AL=function(){return S.map(function(){return [];});};
 g.sv.forEach(function(f){TR[f]=f?new Track(S[f],0,-1):new Track(S[0],1,0);});
 var pal=[0,1,2].map(function(i){return [i?{t:0,at:'s',f:0,x:SL[0][i].x,z:SL[0][i].z,th:SL[0][i].th}:{t:0,at:'t',f:0}];});
 var DR=AL(),SH=AL(),CT=[],OV=AL(),cur=0,HD=g.hand,TO=g.To,TC=g.Tc;PH=[];phi=0;
 var cdn={shutter:['카 셔터 올림','카 셔터 내림'],rod:['카 봉셔터 올림','카 봉셔터 내림'],swing:['카 문 열림','카 문 닫힘']}[P.cdoor]||['카 문 올라감','카 문 내려옴'];
 function ph(n,d,cam,f){if(d<=.001)return;PH.push({n:n,t0:t,d:d,cam:cam,f:f,fa:cur});t+=d;}
 function sg(L,a,b,d,ln){L.push({t0:t,t1:t+d,a:a,b:b,ln:ln});}   // ln = 고르게(사람이 여닫는 문 — 빠르고 느린 것은 동작마다 따로)
 function dr(L,a,b,d){sg(L,a,b,d,L===DR?P.door!=='semi2':true);}
 function walk(f,p,r,a){var T=g.wp[f][p].T;OV[f].push({k:'p',p:p,r:r,f:f,t0:a,t1:a+T});return a+T;}
 function stay(f,a,b){OV[f].push({k:'d',f:f,t0:a,t1:b});}
 // 잠근 뒤 조작반 버튼을 눌러 카를 보냄 → 카가 떠나는 때까지가 한 단계. 돌려주는 값 = 작업자가 조작반을 떠나는 때(gs = 엄지척)
 function press(f,to,cam,gs){var o={k:'b',f:f,wh:g.CY[to]>g.CY[f]?'up':'dn',t0:t,tb:bT(D.doors[f])};o.t1=t+o.tb+BTG+(gs?1.6:.75);OV[f].push(o);ph('버튼 누름 · '+nm[to]+'으로',o.tb+BTG,cam,f);if(gs)ges.push({f:f,t0:t+.42,t1:t+1.55,k:'thumb'});return o.t1;}
 // 그 층 작업자를 리프트가 서기 전에 문 앞으로 보냄 → 문 앞에 닿은 때
 function goDoor(f){var W=TR[f],T=g.wp[f].a.T,a=Math.max(W.t,t-T-1.6);return walk(f,'a',1,a);}
 // [떠나는 층, 가는 층, 싣는 화물(-1 = 빈 채로)] — 다 올린 뒤 이미 준비된 층의 화물부터 내림(방금 놓은 것을 다시 집느라 기다리지 않게)
 var F=g.tf,legs=[[0,F[0],0],[F[0],0,-1],[0,F[1],1],[F[1],0,-1],[0,F[2],2]].concat(F[0]===F[2]?[[F[2],0,0],[0,F[1],-1],[F[1],0,1],[0,F[2],-1],[F[2],0,2]]:[[F[2],F[1],-1],[F[1],0,1],[0,F[0],-1],[F[0],0,0],[0,F[2],-1],[F[2],0,2]]),ops=AL();
 legs.forEach(function(L,k){if(L[2]<0)return;ops[L[0]].push({k:k,ld:1,p:L[2]});ops[L[1]].push({k:k,ld:0,p:L[2]});});
 function toSlot(W,sl){W.line((sl.z-W.z)*Math.cos(W.th));W.turn(sl.th);W.line((sl.x-W.x)*Math.sin(sl.th));}
 function fromSlot(W,f){W.line(-W.x*Math.sin(W.th));W.turn(S[f].th);W.line((S[f].z-W.z)*Math.cos(W.th));}
 // 다음에 실어 보낼 화물이 있으면 미리 가져와 문 앞에 대기
 function prep(f,k){var L=ops[f],i=0;while(i<L.length&&L[i].k<=k)i++;var o=L[i%L.length];if(!o.ld)return;var W=TR[f];
   toSlot(W,SL[f][o.p]);pal[o.p].push({t:W.t,at:'t',f:f});W.load=o.p;W.fork(1);fromSlot(W,f);}
 legs.forEach(function(L,k){var a=L[0],b=L[1],p=L[2],up=UP(g.CY[b]-g.CY[a]),W,t1,tO,tS,cA=a?'C':'A',cB=b?'C':'A',td,tw;cur=a;
  if(HD){   // 사람이 문을 여닫는 순서: 문 앞에서 기다림 → 외부 문 → 카 문 → 트럭으로 돌아와 옮김 → 다시 문으로 → 카 문 → 외부 문 → 잠그고 나서 출발
   if(p>=0){W=TR[a];
    if(k===0){td=0;ph('1층 대기',.7,'F',0);}else{td=goDoor(a);if(td>t+.05)ph('보낼 화물 준비',td-t,cA+'2',a);}
    dr(DR[a],0,1,TO);ph(nm[a]+' 문 열림',TO,cA,a);dr(SH[a],0,1,TC);ph(cdn[0],TC,cA,a);stay(a,td,t);tw=walk(a,'b',0,t);ph('화물 가지러 감',tw-t,cA,a);
    W.wait(t);W.line(din[a]);W.fork(0);W.load=-1;pal[p].push({t:W.t,at:'c',th:W.th+g.fr[a].ry});ph('화물 싣기',W.t-t,cA,a);
    W.line(-din[a]);tO=W.t;td=walk(a,'b',1,tO);ph('작업자 나옴 · 화물 전용',td-t,cA,a);
    dr(SH[a],1,0,TC);ph(cdn[1],TC,cA,a);dr(DR[a],1,0,TO);ph('문 닫힘 · 잠금',TO,cA,a);stay(a,td,t);W.wait(walk(a,'c',0,press(a,b,cA,1)));prep(a,k);}   // 잠그고 → 버튼 → 엄지척
   if(p>=0&&TR[b].t+g.wp[b].a.T<t+up+.5)td=(function(q){var x=t;t+=up+.5;q=goDoor(b);t=x;return q;})();else td=-1;
   sg(CT,g.CY[a],g.CY[b],up);ph(nm[b]+'으로 '+(b>a?'올라가는':'내려가는')+' 중',up,b>a?'up':'dn',b);cur=b;ph(nm[b]+' 도착',.5,cB,b);
   if(p>=0){W=TR[b];if(td<0){td=goDoor(b);if(td>t+.05)ph('받을 준비',td-t,cB+'2',b);}else if(td<t-1.5)ges.push({f:b,t0:t-1.5,t1:t-.1,k:'wave'});   // 기다리던 작업자가 도착한 카에 손 인사
    dr(DR[b],0,1,TO);ph(nm[b]+' 문 열림',TO,cB,b);dr(SH[b],0,1,TC);ph(cdn[0],TC,cB,b);stay(b,td,t);tw=walk(b,'b',0,t);ph('트럭 가지러 감',tw-t,cB,b);
    W.wait(t);W.line(din[b]);pal[p].push({t:W.t,at:'t',f:b});W.load=p;W.fork(1);W.line(-din[b]);tO=W.t;ph('화물 내리기',tO-t,cB,b);td=walk(b,'b',1,tO);ph('문 닫으러 감',td-t,cB,b);
    dr(SH[b],1,0,TC);ph(cdn[1],TC,cB,b);dr(DR[b],1,0,TO);ph('문 닫힘 · 잠금',TO,cB,b);stay(b,td,t);var nx=legs[(k+1)%legs.length],go=nx[2]<0;W.wait(go?walk(b,'c',0,press(b,nx[1],cB,0)):walk(b,'a',0,t));   // 다음에 카를 빈 채로 보낼 차례면 버튼을 누르고 나서 화물을 정리
    toSlot(W,SL[b][p]);W.fork(0);W.load=-1;pal[p].push({t:W.t,at:'s',f:b,x:W.x,z:W.z,th:W.th});if(!go)ph('내린 화물 정리',W.t-t,cB+'2',b);fromSlot(W,b);prep(b,k);}
   return;}
  if(p>=0){W=TR[a];   // 싣기
   if(W.t-2.7>t+.05)ph('보낼 화물 준비',W.t-2.7-t,cA+'2',a);else if(k===0)ph('1층 대기',.7,'F',0);
   sg(DR[a],0,1,1.6);ph(nm[a]+' 문 열림',1.6,cA,a);sg(SH[a],0,1,1.1);ph(cdn[0],1.1,cA,a);
   W.wait(t);W.line(din[a]);W.fork(0);W.load=-1;pal[p].push({t:W.t,at:'c',th:W.th+g.fr[a].ry});ph('화물 싣기',W.t-t,cA,a);
   t1=W.t;W.line(-din[a]);tO=W.t;tS=t1+(tO-t1)*.5;tw=walk(a,'a',1,tO);ph('작업자 나옴 · 화물 전용',tS-t,cA,a);   // 다 싣고 나와 엄지척
   sg(SH[a],1,0,1.1);ph(cdn[1],Math.max(1.1,tO-t),cA,a);sg(DR[a],1,0,1.6);ph('문 닫힘 · 잠금',1.6,cA,a);stay(a,tw,Math.max(t,tw));ph('버튼 누르러 감',tw-t,cA,a);W.wait(walk(a,'c',0,press(a,b,cA,1)));prep(a,k);}
  sg(CT,g.CY[a],g.CY[b],up);ph(nm[b]+'으로 '+(b>a?'올라가는':'내려가는')+' 중',up,b>a?'up':'dn',b);cur=b;ph(nm[b]+' 도착',.5,cB,b);
  if(p>=0){W=TR[b];if(W.t<=t-.4)ges.push({f:b,t0:t-.5,t1:t+1.5,k:'wave'});   // 내리기 → 정리 (기다리던 작업자가 도착한 카에 손 인사)
   if(W.t-2.7>t+.05)ph('받을 준비',W.t-2.7-t,cB+'2',b);
   sg(DR[b],0,1,1.6);ph(nm[b]+' 문 열림',1.6,cB,b);sg(SH[b],0,1,1.1);ph(cdn[0],1.1,cB,b);
   W.wait(t);W.line(din[b]);pal[p].push({t:W.t,at:'t',f:b});W.load=p;W.fork(1);t1=W.t;W.line(-din[b]);tO=W.t;tS=t1+(tO-t1)*.5;ph('화물 내리기',tS-t,cB,b);
   sg(SH[b],1,0,1.1);ph(cdn[1],Math.max(1.1,tO-t),cB,b);sg(DR[b],1,0,1.6);ph('문 닫힘 · 잠금',1.6,cB+'2',b);var nx=legs[(k+1)%legs.length],go=nx[2]<0;if(go){tw=walk(b,'a',1,tO);stay(b,tw,Math.max(t,tw));ph('버튼 누르러 감',tw-t,cB,b);W.wait(walk(b,'c',0,press(b,nx[1],cB,0)));}
   toSlot(W,SL[b][p]);W.fork(0);W.load=-1;pal[p].push({t:W.t,at:'s',f:b,x:W.x,z:W.z,th:W.th});
   if(!go&&W.t>t)ph('내린 화물 정리',W.t-t,cB+'2',b);fromSlot(W,b);prep(b,k);}
 });
 var tE=0;TR.forEach(function(W){tE=Math.max(tE,W.t);});if(HD)tE=Math.max(tE,TR[0].t+g.wp[0].a.T);cur=0;if(tE>t)ph('다음 화물 준비',tE-t,'A2',0);
 if(HD){walk(0,'a',1,t-g.wp[0].a.T);}
 TOT=t;TR.forEach(function(W){W.wait(TOT+1);});pal.forEach(function(e){e.sort(function(a,b){return a.t-b.t;});});PL={TR:TR,pal:pal,DR:DR,SH:SH,CT:CT,ges:ges,ov:OV};}
function tlv(L,t,def){var v=def,i,e;for(i=0;i<L.length;i++){e=L[i];if(t>=e.t1)v=e.b;else{if(t>=e.t0)v=e.ln?e.a+(e.b-e.a)*(t-e.t0)/(e.t1-e.t0):e.a+(e.b-e.a)*ease((t-e.t0)/(e.t1-e.t0));break;}}return v;}
function stateAt(T){var t=((T%TOT)+TOT)%TOT,i=phi;if(i>=PH.length||PH[i].t0>t)i=0;while(i<PH.length-1&&t>=PH[i].t0+PH[i].d)i++;phi=i;
 var p=PH[i],k=clamp((t-p.t0)/p.d,0,1),mv=false;PL.CT.forEach(function(e){if(t>=e.t0&&t<e.t1)mv=true;});
 return {t:t,i:i,k:k,name:p.n,cam:p.cam,fl:p.f||0,fa:p.fa,carY:tlv(PL.CT,t,0),d:PL.DR.map(function(L){return tlv(L,t,0);}),cl:PL.DR.map(function(L,f){var v=false,a=-1;[L,PL.SH[f]].forEach(function(q){for(var i=0;i<q.length&&q[i].t0<=t;i++)if(q[i].t0>=a){a=q[i].t0;v=q[i].b<q[i].a;}});return v;}),s:PL.SH.map(function(L){return tlv(L,t,0);}),beacon:mv,prog:k};}
// 유압호스 · 배선관(과장 12-23 「문이 없는 쪽으로 가지런히 모으고, 양문이면 뒤쪽에」): 승강로 안쪽을 ㄷ자(왼쪽 옆 · 뒤 · 오른쪽 옆)로 도는 길 하나에 모아, 문이 난 앞쪽으로는 절대 지나지 않음.
//  피트 없음 = 아래 가로재 윗면에 얹음 · 1층이 앞뒤 문(양방향)이면 뒤 문턱 안쪽 바닥 · 피트 있음 = 피트 바닥. 검은 밴드로 묶음(실제 사진: 유니트 위 묶음 · 피트 바닥 호스)
var CDM=null;
function hoses(){var h=D.hoseG;while(h.children.length){var c=h.children.pop();if(c.userData.own)c.geometry.dispose();h.remove(c);}
 var hx=G.hx,hz=G.hz,PT0=G.PIT,u=D.unit.position,p=D.panel.position,md=PT0?2:(G.TT?1:0),LA=[.08,.122,.17][md],LB=[.045,.122,.135][md],ya=[.118,.03,.02-PT0][md],yb=[.118,.064,.02-PT0][md],yi=[.165,.118,.02][md],lines=[];
 if(!CDM){var ct=tex(32,8,function(x){var g=x.createLinearGradient(0,0,32,0);g.addColorStop(0,'#2b2e33');g.addColorStop(.45,'#5a6069');g.addColorStop(.6,'#5a6069');g.addColorStop(1,'#24272b');x.fillStyle=g;x.fillRect(0,0,32,8);});CDM=M(0xffffff,.6,.1,{map:ct});}
 // 꺾이는 곳을 둥글린 관. w = 'c' 면 주름 배선관
 function tube(pts,r,w,rd){var o=[],i;pts=pts.filter(function(q,i){return !i||q.distanceTo(pts[i-1])>.004;});for(i=0;i<pts.length;i++){var a=pts[i-1],b=pts[i],d=pts[i+1];if(!a||!d){o.push(b);continue;}var l1=b.distanceTo(a),l2=b.distanceTo(d),k=Math.min(rd||.07,l1*.48,l2*.48),e=b.clone().lerp(a,k/l1),f=b.clone().lerp(d,k/l2);for(var j=0;j<=4;j++){var t=j/4;o.push(new THREE.Vector3((1-t)*(1-t)*e.x+2*t*(1-t)*b.x+t*t*f.x,(1-t)*(1-t)*e.y+2*t*(1-t)*b.y+t*t*f.y,(1-t)*(1-t)*e.z+2*t*(1-t)*b.z+t*t*f.z));}}
  var cp=new THREE.CurvePath();for(i=1;i<o.length;i++)if(o[i].distanceTo(o[i-1])>1e-4)cp.add(new THREE.LineCurve3(o[i-1],o[i]));var L=cp.getLength(),ge=new THREE.TubeGeometry(cp,Math.max(24,Math.min(220,Math.round(L/.035))),r,8,false);
  if(w){var uv=ge.attributes.uv;for(i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*L/.012);}var me=new THREE.Mesh(ge,w?CDM:C.hose);me.castShadow=true;me.userData.own=1;h.add(me);lines.push({w:w||'h',p:pts});}
 // 길: 옆 0 = 왼쪽(값 z) · 1 = 뒤(값 x) · 2 = 오른쪽(값 z). o = 승강로 바깥 면에서 안으로 들어온 거리
 function pt(sd,v,o,y){return sd===1?V(v,y,-(hz-o)):V((sd?1:-1)*(hx-o),y,v);}
 function run(a,b,o,y){var r=a.s>b.s||(a.s===b.s&&a.s===0&&a.v<b.v)||(a.s===b.s&&a.s>0&&a.v>b.v),A=r?b:a,B=r?a:b,L=[pt(A.s,A.v,o,y)],c=md===0?.2+o:o;
  if(A.s===0&&B.s>0){L.push(pt(0,-(hz-c),o,y),pt(1,-(hx-c),o,y));}if(A.s<2&&B.s===2){L.push(pt(1,hx-c,o,y),pt(2,-(hz-c),o,y));}L.push(pt(B.s,B.v,o,y));return r?L.reverse():L;}
 // 바깥의 것(유니트·제어반)이 들어오는 자리: 옆면, 뒤에 문이 없으면 뒷면도
 function door(q){var L=[{s:0,v:clamp(q.z,-hz+.34,hz-.34)},{s:2,v:clamp(q.z,-hz+.34,hz-.34)}];if(!G.TT)L.push({s:1,v:clamp(q.x,-hx+.34,hx-.34)});
  L.forEach(function(e){var w=pt(e.s,e.v,0,0),dx=q.x-w.x,dz=q.z-w.z,out=e.s===1?-dz:(e.s?dx:-dx);e.d=Math.abs(dx)+Math.abs(dz)+(out<.05?6:0);});L.sort(function(a,b){return a.d-b.d;});return L[0];}
 function outp(e,o,y,k){var q=pt(e.s,e.v+(k||0),-o,y);return q;}
 // 유니트 → 들어오는 자리: 가까우면 곧장, 떨어져 있으면 바닥을 따라 벽 옆까지 와서 꺾어 들어옴(문 앞을 가로지르지 않게)
 function lead(e,k){var w=outp(e,.06,yi,k),sd=e.s!==1,ox=sd?(e.s?1:-1):0,oz=sd?0:-1,al=sd?u.z-e.v:u.x-e.v,gap=sd?Math.abs(u.x)-hx:-u.z-hz;
  if(gap>.3&&Math.abs(al)<.2){var hf=sd?.28:.22,s0=V(sd?u.x-ox*hf:u.x+k,.3,sd?u.z+k:u.z-oz*hf),md2=sd?V(ox*(hx+Math.max(.1,(gap-hf)*.5)),.3,u.z+k):V(u.x+k,.3,-(hz+Math.max(.1,(gap-hf)*.5)));
    var dn=md2.clone();dn.y=yi;return [s0,md2,dn,w];}
  // 멀리 있을 때: 유니트 → 벽 옆 줄(벽에서 220) → 벽을 따라 → 들어옴
  var ln=.22-k,f1=sd?V(ox*(hx+ln),.02,u.z+k):V(u.x+k,.02,-(hz+ln)),f2=sd?V(ox*(hx+ln),.02,e.v+k):V(e.v+k,.02,-(hz+ln)),dr=sd?Math.sign(f1.x-u.x)||1:Math.sign(f1.z-u.z)||1,far=Math.abs(sd?f1.x-u.x:f1.z-u.z)>.42;
  if(!far){var dq=sd?(e.v>u.z?1:-1):(e.v>u.x?1:-1);return [sd?V(u.x+k,.3,u.z+dq*.22):V(u.x+dq*.28,.3,u.z+k),sd?V(u.x+k,.3,u.z+dq*.31):V(u.x+dq*.37,.3,u.z+k),sd?V(u.x+k,.02,u.z+dq*.31):V(u.x+dq*.37,.02,u.z+k),sd?V(u.x+k,.02,e.v+k):V(e.v+k,.02,u.z+k),outp(e,.06,.02,k),w];}
  return [sd?V(u.x+dr*.28,.3,u.z+k):V(u.x+k,.3,u.z+dr*.22),sd?V(u.x+dr*.37,.3,u.z+k):V(u.x+k,.3,u.z+dr*.31),sd?V(u.x+dr*.37,.02,u.z+k):V(u.x+k,.02,u.z+dr*.31),f1,f2,outp(e,.06,.02,k),w];}
 var ue=door(u),pe=door(p);
 // 실린더마다 호스 하나: 유니트 → 길 → 마스터 옆에서 꺾어 올라가 실린더 아래 구멍으로
 G.ms.map(function(Q){var bk=Math.abs(Math.sin(Q.ry))>.5;return {Q:Q,t:bk?{s:1,v:Q.x}:{s:Q.x<0?0:2,v:Q.z},ox:bk?0:(Q.x<0?-1:1),oz:bk?-1:0};}).forEach(function(e,i){var k=(i?-1:1)*.02,en={s:ue.s,v:ue.v+k},y1=.385-PT0,Q=e.Q;
  var L=lead(ue,k).concat([pt(en.s,en.v,LA,yi)],run(en,e.t,LA,ya),[V(Q.x+e.ox*.115,ya,Q.z+e.oz*.115),V(Q.x+e.ox*.115,y1,Q.z+e.oz*.115),V(Q.x+e.ox*.06,y1,Q.z+e.oz*.06)]);tube(L,.0155,0,.055);
  var ft=cyl(h,.02,.045,C.zinc,Q.x+e.ox*.062,y1,Q.z+e.oz*.062,e.ox?'x':'z');hex(h,.025,.018,C.rolS,Q.x+e.ox*.088,y1,Q.z+e.oz*.088,e.ox?'x':'z');});
 // 유니트 쪽 이음쇠
 lines.forEach(function(l){var a=l.p[0],b=l.p[1],ax=Math.abs(a.x-b.x)>.001?'x':'z';hex(h,.022,.03,C.zinc,a.x+Math.sign(b.x-a.x)*.012,a.y,a.z+Math.sign(b.z-a.z)*.012,ax);});
 // 리미트 배선관: 제어반 → 같은 길 → 오른쪽 마스터의 리미트 선. 제어반 아래로 곧게 내려와 벽 안으로
 var M1=G.ms[1],z1=M1.z-(M1.mw/2+.012),pw=outp(pe,.05,.88),pin=outp(pe,.05,yi),x1=M1.x+.055;
 tube([V(pw.x,.9,pw.z),pin,pt(pe.s,pe.v,LB,yi)].concat(run(pe,{s:2,v:z1},LB,yb),[pt(2,z1,LB,yb+.045),V(x1,yb+.045,z1),V(x1,.42-PT0,z1)]),.013,'c',.045);
 // 모터 전원 배선관: 같은 옆이면 벽 바깥 아래를 따라, 다른 옆이면 안쪽 길로
 if(pe.s===ue.s){var sg=(pe.v>ue.v?1:-1),k2=.036,q0=outp(pe,.05,.88,-sg*k2),sd=pe.s!==1,ue2=sd?V(u.x,.02,u.z):V(u.x,.02,u.z);
   var hv=sd?.22:.28,near=Math.abs(sd?u.z-pe.v:u.x-pe.v)>hv+.12;
   if(near){var al2=sd?u.z+sg*(hv+.07):u.x+sg*(hv+.07);tube(sd?[V(q0.x,.9,q0.z),V(q0.x,.02,q0.z),V(q0.x,.02,al2),V(u.x+.1,.02,al2),V(u.x+.1,.42,al2),V(u.x+.1,.42,u.z+sg*(hv-.02))]:[V(q0.x,.9,q0.z),V(q0.x,.02,q0.z),V(al2,.02,q0.z),V(al2,.02,u.z+.1),V(al2,.42,u.z+.1),V(u.x+sg*(hv-.02),.42,u.z+.1)],.011,'c',.05);}
   else tube([V(q0.x,.9,q0.z),V(q0.x,.5,q0.z),V(u.x,.5,sd?q0.z:u.z)],.011,'c',.05);}
 else tube([outp(pe,.05,.9,.036),outp(pe,.05,yi,.036),pt(pe.s,pe.v+.036,LB,yi)].concat(run({s:pe.s,v:pe.v+.036},{s:ue.s,v:ue.v+.07},LB,yb),[pt(ue.s,ue.v+.07,LB,yi)],lead(ue,.07).reverse()),.011,'c',.045);
 // 검은 밴드: 곧은 길에 400 마다
 var oc=(LA+LB)/2,bw=Math.abs(LA-LB)+.046,yc=(ya+yb)/2,bh=Math.abs(ya-yb)+.044,done={};D.band=0;
 lines.forEach(function(l){for(var i=1;i<l.p.length;i++){var a=l.p[i-1],b=l.p[i],on=function(q){return Math.abs(q.y-ya)<.04&&(Math.abs(-q.z-(hz-LA))<.002||Math.abs(-q.z-(hz-LB))<.002);},os=function(q){return Math.abs(q.y-ya)<.04&&(Math.abs(Math.abs(q.x)-(hx-LA))<.002||Math.abs(Math.abs(q.x)-(hx-LB))<.002);};
   var bk=on(a)&&on(b)&&Math.abs(a.x-b.x)>.2,sd=os(a)&&os(b)&&Math.abs(a.z-b.z)>.2;if(!bk&&!sd)continue;var v0=Math.min(bk?a.x:a.z,bk?b.x:b.z),v1=Math.max(bk?a.x:a.z,bk?b.x:b.z),n;
   for(n=Math.ceil((v0+.06)/.4);n*.4<=v1-.06;n++){var key=(bk?'b':(a.x<0?'l':'r'))+n;if(done[key])continue;done[key]=1;D.band++;if(bk)box(h,.016,bh,bw,C.black,n*.4,yc,-(hz-oc),1);else box(h,bw,bh,.016,C.black,(a.x<0?-1:1)*(hx-oc),yc,n*.4,1);}}});
 D.hl=lines;}
// 셔터 홈 손잡이: 살 한 줄이 홈이 파인 모양(위 턱 아래로 손가락을 넣음). 커튼과 같이 오르내리고 박스 안으로 감기면 안 보임
function slatGrip(par,w,z){var g=keep(par,0,0,z);box(g,w,.075,.004,C.alu,0,0,.003);box(g,w,.034,.002,C.grayD,0,.006,.0062);box(g,w,.014,.02,C.alu,0,.03,.011);box(g,w,.012,.024,C.alu,0,-.017,.013);return g;}
function gripAt(h){if(h.gr){h.gr.position.y=h.bar.position.y+GRIP;h.gr.visible=h.gr.position.y<h.top-.03;}}
function apply(s,T){
 D.car.position.y=SILL+s.carY;
 D.doors.forEach(function(r){var o=!G.hand||actDoor(s,r.f)===r?s.d[r.f]:0;if(r.bolt)r.bolt.position.y=-.018+.024*Math.min(1,o/.04);
   if(r.leaves){var la=fr(o,SW.o.l,SW.o.a),A=lfA(SW.o,o),lm=r.lim||[1.92,1.92];r.leaves[0].L.rotation.y=-Math.min(A[0]*1.92,lm[0]);r.leaves[1].L.rotation.y=Math.min(A[1]*1.92,lm[1]);r.leaves.forEach(function(l){if(l.lat)l.lat.rotation.z=l.sg*ease(la)*2.0;});r.sw.forEach(function(w,i){w.l.rotation.y=-w.dir*.5*clamp(Math.abs(r.leaves[i].L.rotation.y)/.3,0,1);});}   // 걸고리를 들어 올림(설치 사진처럼 뒤로 넘겨 세움)
   else if(r.pan){r.pan.forEach(function(pg,i){pg.position.y=(i+o*(r.n-i))*r.oh/r.n;});}
   else{var full=r.top-.03,os=shU(SHU.o,o,shMid(r.top,full)),vis=Math.max(.03,full*(1-os));r.cu.scale.y=vis;r.cu.position.y=r.top-vis/2;r.tex.repeat.y=vis/r.pitch;r.bar.position.y=r.top-vis-.02;gripAt(r);r.sw.forEach(function(w){w.l.rotation.y=-w.dir*.5*clamp(os/.08,0,1);});}});
 D.cdr.forEach(function(h){var o=0;h.fl.forEach(function(f){if(!G.hand||carDoor(actDoor(s,f))===h)o=Math.max(o,s.s[f]);});   // 카 문마다 여는 층(일방향 앞 문 = 1·2층, 양방향 뒤 문 = 1·2층)
   if(h.leaves){var A=lfA(SW.c,o);h.leaves[0].L.rotation.y=-A[0]*1.571;h.leaves[1].L.rotation.y=A[1]*1.571;h.sw.forEach(function(w,i){w.l.rotation.y=-w.dir*.5*clamp(A[i]/.1,0,1);});}
   else if(h.pan){h.pan.forEach(function(pg,i){pg.position.y=(i+o*(h.n-i))*h.oh/h.n;});}
   else{var full=h.top-.05,vis=Math.max(.02,full*(1-shU(SHU.c,o,shMid(h.top,full))));h.cu.scale.y=vis;h.cu.position.y=h.top-vis/2;h.tex.repeat.y=vis/h.pitch;h.bar.position.y=h.top-vis-.02;gripAt(h);}});
 var hy=G.cylTop+.22+s.carY/2,sy=hy-.15;
 D.heads.forEach(function(h){h.position.y=hy;});
 D.rods.forEach(function(r){var a=G.cylTop,b=hy-.12;r.scale.y=Math.max(.01,b-a);r.position.y=(a+b)/2;});
 D.spr.forEach(function(sg,n){sg.rotation.z=sg.userData.dir*(s.carY/2)/.061;});
 var X=s.x||{};
 var ya=G.ch1+.11,yc=G.PIT+SILL+s.carY-.05;
 D.ch.forEach(function(c){c.fix.position.y=ya;cset(c.fix,c.r1,ya);c.car.position.y=yc;cset(c.car,c.r2,yc);});
 function cset(im,r,y0){var L=sy-y0,n=Math.max(1,Math.floor(L/LK)),mx=im.instanceMatrix.count;im.count=Math.min(n,mx);var y1=y0+mx*LK,R=sy-y1;r.visible=n>mx;if(r.visible){r.scale.y=R;r.position.y=y1+R/2;r.material.map.repeat.set(1,R/.0508);}}
 // 부품 움직임: 체인 이완(평철이 내려앉고 리미트 레버가 떨어짐) · 안전블록 · 완충 고무 · 낙하방지 축 · 층 리미트 로라 · 모터 팬
 var sk=X.slack||0;if(sk!==D.skv){D.skv=sk;D.ch.forEach(function(c){if(c.m===1)slackChain(c.fix,c.q===D.slk[1].q?sk:sk*.55,-c.s);});var B=D.slk[1];B.bar.position.y=B.y-.034*sk;B.bar.rotation.x=B.q*.05*sk;B.lev.rotation.x=-B.q*.62*sk;}
 D.blk.forEach(function(b){b.g.rotation.y=b.th*(X.blk||0);});D.buf.scale.y=1-.24*(X.buf||0);D.gov.forEach(function(v){v.g.rotation.z=v.s*.5*(X.gov||0);});
 var c0=SILL+s.carY+G.CMY-.25,c1=c0+.25;D.lims.forEach(function(l){l.v=clamp(Math.min(l.y-c0+.04,c1+.04-l.y)/.04,0,1);l.l.rotation.x=l.u*.29*l.v;});if(s.beacon)D.fan.rotation.x=RT*22;
 applyCrew(s);
 var bi=s.beacon?(.5+.5*Math.sin(T*9)):0;C.beacon.emissiveIntensity=s.beacon?(.6+2.4*bi):.12;
 var nf=1;D.bp.forEach(function(p,f){if(f&&Math.abs(G.CY[f]-s.carY)<Math.abs(G.CY[nf]-s.carY))nf=f;});BL[1].position.copy(D.bp[nf]);   // 붉은 빛은 1층과 카에 가장 가까운 층
 var lf=s.fl||0,la=G.lp[lf],lF=G.fr[lf];D.lpL.forEach(function(l,i){var e=[[0,1.6],[2.3,3.7],[-2.1,4.4]][i],w;l.intensity=la?1:0;if(la){w=toW(lf,e[0],G.FS[lf]*(G.h1+e[1]));l.position.set(w.x,la-.5,w.z);}});
 for(var n=0;n<D.glow.length;n++){if(n<2)BL[n].intensity=s.beacon?(.25+1.5*bi)*(dark?1:.35):0;D.glow[n].material.opacity=s.beacon?(.2+.6*bi)*(dark?1:.5):0;var gs=.42+.4*bi;D.glow[n].scale.set(gs,gs,1);}
}

// ── 카메라 ──
var cam={th:.6,ph:1.38,r:12,tx:0,ty:2,tz:0}, des=Object.assign({},cam), mode='auto', focus=-1, pinsOn=false, meshOff=false, T=0, paused=false, zoomK=1, ex=false, dark=true;
function fitR(hE,wE){var t=Math.tan(camera.fov*Math.PI/360);return Math.max(hE/(2*t),wE/(2*t*effA))*1.1;}
function vA(th){return{th:th,ph:G.one?1.45:(G.TT?1.3:1.36),r:fitR(4.7,G.cw+(wide?(G.TT?6:5.0):3.0)),tx:G.cX+.15,ty:1.4,tz:G.TT?G.hz+.35:G.hz+1.5};}   // 일방향은 2층 바닥이 위를 덮어 더 낮게 봄
function vA2(th){return{th:th,ph:G.one?1.4:1.22,r:fitR(5.2,G.cw+(wide?6.6:4.6)),tx:G.cX+(G.L?-.9:.9),ty:1.1,tz:G.hz+2.7};}
function vC(th,f){var q=toW(f,G.L?.3:-.3,G.FS[f]*(G.h1+1.5));return{th:th,ph:1.3,r:fitR(4.6,G.cw+(wide?4.6:3.0)),tx:q.x,ty:G.FY[f]+1.15,tz:q.z};}   // 위층 문 앞
function vC2(th,f){var q=toW(f,G.L?1:-1,G.FS[f]*(G.h1+2.9));return{th:th,ph:1.16,r:fitR(5.0,G.cw+(wide?6.2:4.6)),tx:q.x,ty:G.FY[f]+.9,tz:q.z};}
function vF(th){return{th:th,ph:1.34,r:fitR(G.HH+(wide?2.4:1.2),G.cw+(wide?6.4:3.4)),tx:0,ty:G.HH*.47,tz:-.3};}
function vDrive(){return{th:.95,ph:1.42,r:fitR(4.8,3.6),tx:G.ms[1].x,ty:G.cylTop-.5,tz:G.ms[1].z};}
function mix(a,b,k){var o={};for(var n in a)o[n]=a[n]+(b[n]-a[n])*k;return o;}
function nearTh(th,c){while(th-c>Math.PI)th-=2*Math.PI;while(th-c<-Math.PI)th+=2*Math.PI;return th;}
// 층마다 보는 자리: 1층은 왼쪽 앞, 위층은 문이 난 쪽의 비스듬한 앞 — 화물 자리가 문을 가리지 않게. 위에 또 바닥이 있으면 그 밑으로 내려다봄
function camAt(f,two){var lo=G.lp[f]>0,a=G.L?.62:(G.TT?-1.08:(lo?-.34:-.62)),c=G.L?-.95:(G.FS[f]>0?(lo?.36:.62):-Math.PI-(lo?.36:.62)),v=f?(two?vC2(c+(G.L?-.1:.1),f):vC(c,f)):(two?vA2(a+(G.L?-.1:.1)):vA(a));
 if(G.lp[f]&&!(f===0&&(G.L||G.TT))){var m=G.lp[f]-.75-v.ty;if(v.r*Math.cos(v.ph)>m)v.ph=Math.acos(clamp(m/v.r,-.2,1));}return v;}
function vRun(th,s){if(G.HH<=12)return vF(th);var v=vF(th);v.r=fitR(9,G.cw+(wide?6.4:3.4));v.ty=s.carY+1.6;return v;}   // 높은 리프트는 카를 따라감
function autoCam(s){var k=s.cam,f=s.fl||0,v;
 if(k==='up'||k==='dn'){var v0=camAt(s.fa||0),v1=camAt(f),m,th1=v1.th;while(th1>v0.th+.01)th1-=2*Math.PI;if(v0.th-th1>2*Math.PI-1.5)th1+=2*Math.PI;v1.th=th1;m=-Math.PI/2;while(m>v0.th-.05)m-=Math.PI;
  if(Math.abs(v0.th-th1)<1.7||m<=th1)v=mix(v0,v1,ease(s.k));else v=s.k<.5?mix(v0,vRun(m,s),ease(s.k*2)):mix(vRun(m,s),v1,ease(s.k*2-1));}
 else v=k==='F'?vF(-.78):camAt(f,k==='A2'||k==='C2');
 v.th=nearTh(v.th,cam.th);return v;}
var FOC=[{th:1.0,ph:1.33,r:8,c:1},{th:.3,ph:.9,r:2.9},{th:.1,ph:1.45,r:2.7},{th:.5,ph:1.25,r:3.2},{th:.3,ph:1.42,r:3.2},{th:.35,ph:1.3,r:2.5},{th:2.2,ph:1.3,r:1.9,in:1},{th:-.5,ph:1.3,r:2.7},{th:1.0,ph:.95,r:3.9,in:1},{th:1.95,ph:1.36,r:1.9,in:1},{th:-.62,ph:1.34,r:2.6,in:1},{th:.6,ph:1.3,r:2.9,in:1}];
var v3=new THREE.Vector3();
function place(){var sp=Math.sin(cam.ph),r=cam.r;camera.position.set(cam.tx+r*sp*Math.sin(cam.th),Math.max(.12,cam.ty+r*Math.cos(cam.ph)),cam.tz+r*sp*Math.cos(cam.th));camera.lookAt(cam.tx,cam.ty,cam.tz);camera.updateMatrixWorld();}   // 바닥 아래로는 내려가지 않음
var upF=1;
function setMode(m){stopDM(false);if(m==='f2'){upF=mode==='f2'&&upF<G.N-1?upF+1:1;if(G.N>2)say(FN(upF)+' 문','한 번 더 누르면 다음 층으로 갑니다.');}mode=m;focus=-1;zoomK=1;var c=cam.th;
 function near(th){while(th-c>Math.PI)th-=2*Math.PI;while(th-c<-Math.PI)th+=2*Math.PI;return th;}
 if(m==='full')des=vF(near(-.78)); if(m==='f1')des=vA(near(G.L?.5:-.5)); if(m==='f2'){des=camAt(upF);des.th=near(des.th);} if(m==='drive')des=vDrive(),des.th=near(des.th);
 if(m==='drive')setMesh(true);
 syncUI();}
function setFocus(i){stopDM(false);mode='focus';focus=i;zoomK=1;var f=FOC[i];if(i===7)f={th:Math.atan2(D.unit.position.x,D.unit.position.z)+.35,ph:1.3,r:2.7};des.th=f.th+Math.round((cam.th-f.th)/(2*Math.PI))*2*Math.PI;des.ph=f.ph;des.r=f.r;if(f.in)setMesh(true);if(!pinsOn){pinsOn=true;}syncUI();}
function setMesh(off){meshOff=off;if(D.hmesh)D.hmesh.visible=!off;document.getElementById('tm').classList.toggle('on',off);document.getElementById('tm').textContent=off?'안전망 보이기':'안전망 숨기기';}
function syncUI(){[].forEach.call(document.querySelectorAll('.vwb button'),function(b){b.classList.toggle('on',b.dataset.v===mode);});
 [].forEach.call(document.querySelectorAll('#safe>li>button'),function(b,i){b.classList.toggle('on',i===focus);});
 stage.classList.toggle('sv',pinsOn);document.getElementById('tp').classList.toggle('on',pinsOn);
 [].forEach.call(document.querySelectorAll('#side .tabs button'),function(b){b.classList.toggle('on',(b.dataset.tab==='safe')===pinsOn);});
 document.getElementById('pn-spec').classList.toggle('on',!pinsOn);document.getElementById('pn-safe').classList.toggle('on',pinsOn);
 [].forEach.call(document.querySelectorAll('.pin'),function(p,i){p.classList.toggle('on',i===focus);});syncNC();}
var wide=true,effA=1,ncL=false;
// 처음 화면에서도 사양·안전 항목·직접 운전을 다 씀(과장 12-24). 안전 항목이나 가까이 보기 중에는 왼쪽 글을 감춰 그림을 넓게
function noCopy(){return !ex&&(pinsOn||MN.on||mode==='free'||mode==='focus'||mode==='demo');}
function syncNC(){var n=noCopy();stage.classList.toggle('nc',n);if(n!==ncL){ncL=n;resize();}}
function resize(){var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);wide=window.innerWidth>900;camera.aspect=w/h;camera.fov=w/h<.85?44:32;
 if(wide&&!ex&&!noCopy()){var cr=56+Math.min(430,window.innerWidth*.34),fw=w-cr-336;camera.setViewOffset(w,h,-(cr-336)/2-w*.012,h*.075,w,h);effA=camera.aspect*Math.max(.4,fw/w*1.12);}   // 처음 화면: 왼쪽 글과 오른쪽 판 사이
 else if(wide){var pw=Math.min(336,w*.32);camera.setViewOffset(w,h,pw/2,h*.03,w,h);effA=camera.aspect*(w-pw)/w*.84;}   // 조작 화면: 오른쪽 판만큼 왼쪽으로
 else{camera.clearViewOffset();effA=camera.aspect;}camera.updateProjectionMatrix();
 var pr=renderer.getPixelRatio();MR.on=wide;MR.mesh.visible=wide;MR.size(w*pr*.5,h*pr*.5);}
window.addEventListener('resize',resize);
var drag=null,px=0,py=0,moved=0,ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),gpl=new THREE.Plane(new THREE.Vector3(0,1,0),0),hp=new THREE.Vector3();
var hov=null,hovT=0,tipEl=document.getElementById('tip'),menuEl=document.getElementById('menu');
function setRay(e){var r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(ndc,camera);}
function B3(x0,y0,z0,x1,y1,z1){return new THREE.Box3(V(x0,y0,z0),V(x1,y1,z1));}
// 가리킨 곳이 무엇인지(이름표 · 우클릭 메뉴 · 끌어 옮기기용)
function picks(){var g=G,u=D.unit.position,p=D.panel.position,cy=D.car.position.y,L=[],cb=function(F,w,d0,d1,y0,y1){var c=Math.cos(F.ry),s=Math.sin(F.ry),X=[],Z=[];[-w,w].forEach(function(x){[d0,d1].forEach(function(z){X.push(x*c+z*s);Z.push(-x*s+z*c);});});
  return B3(F.x+Math.min.apply(0,X),y0,F.z+Math.min.apply(0,Z),F.x+Math.max.apply(0,X),y1,F.z+Math.max.apply(0,Z));};
 L.push({n:'유압 유니트(모터)',t:'끌어서 자리 옮기기 — 문 앞에도 놓아 보세요',mv:'unit',m:'unit',s:1,b:B3(u.x-.32,0,u.z-.26,u.x+.32,.82,u.z+.26)});
 L.push({n:'제어반',t:'안전망을 따라 끌어서 옮기기',mv:'panel',m:'lift',s:1,b:B3(p.x-.27,.85,p.z-.27,p.x+.27,1.62,p.z+.27)});
 L.push({n:'카박스',m:'lift',b:B3(g.cX-g.W/2-.1,cy-.11,g.cZ-g.D/2-.1,g.cX+g.W/2+.1,cy+g.CH+.25,g.cZ+g.D/2+.1)});
 D.cdr.forEach(function(r){L.push({n:'카 문 · '+CN[P.cdoor],m:'cdoor',a:r,b:cb({x:g.cX,z:g.cZ,ry:r.ry},r.w/2,r.out-.1,r.out+.02,cy,cy+g.CH)});});
 g.ms.forEach(function(M){L.push({n:'마스터 (H빔 · 유압 실린더 · 체인)',m:'drive',a:M,b:cb({x:M.x,z:M.z,ry:M.ry+Math.PI/2},M.mw/2,-.11,.11,-g.PIT,g.MH)});});
 D.doors.forEach(function(r){var y=r.f?g.FY[r.f]:SILL;L.push({n:FN(r.f)+' 외부 도어 · '+DN[P.door],m:'door',a:r,b:cb(r.face,r.face.w/2+.15,-.08,.08,y,y+g.dH+.08)});});
 D.sills.forEach(function(q){var F=D.fc[q.k];L.push({n:'실턱 (체크판 '+Math.round(q.w*1000).toLocaleString('en-US')+' × '+Math.round(q.d*1000)+')',m:'load',a:{f:q.f},b:cb(F,q.w/2,F.h*0-.1,.24,q.y-.02,q.y+.03)});});
 D.stn.forEach(function(a,f){a.getWorldPosition(v3);L.push({n:FN(f)+' 조작반',t:'누르면 직접 운전',s:1,act:'man',m:'lift',b:B3(v3.x-.09,v3.y-.22,v3.z-.1,v3.x+.09,v3.y+.22,v3.z+.1)});});
 D.pal.forEach(function(P,i){var c=P.position;L.push({n:'화물 ('+KN[g.kind[i]]+(g.kind[i]==='roll'?')':' · 팔레트)'),s:1,m:'load',a:{p:i},b:B3(c.x-.56,c.y,c.z-.56,c.x+.56,c.y+1.02,c.z+.56)});});
 g.sv.forEach(function(f){var k=D.trk[f].root.position,w=D.wk[f].root.position;L.push({n:'핸드 파레트 트럭',s:1,m:'load',a:{f:f},b:B3(k.x-.3,k.y,k.z-.3,k.x+.3,k.y+.5,k.z+.3)});
   L.push({n:FN(f)+' 작업자 · 싣고 내리기만 하고 타지 않습니다',t:'누르면 인사 · 끌어 옮길 수 있음',s:1,wk:f,m:'crew',a:{f:f},b:B3(w.x-.28,w.y,w.z-.28,w.x+.28,w.y+1.76,w.z+.28)});});
 if(!g.PIT)L.push({n:'1층 슬로프 (길이 1,500 × 높이 130)',m:'load',a:{f:0},b:cb({x:g.cX,z:g.cZ,ry:0},g.W/2+.1,g.h0,g.h0+1.53,-.01,SILL+.02)});
 g.dk.forEach(function(d,f){if(f)L.push({n:FN(f)+' 바닥 · 난간',m:'full',b:cb({x:g.cX,z:g.cZ,ry:g.fr[f].ry},d.x0,d.zb,d.zf,g.FY[f]-.3,g.FY[f]+1.1)});});
 L.push({n:'승강로 (철골 · 안전망)',m:'full',b:B3(-g.hx,-g.PIT,-g.hz,g.hx,g.HH,g.hz)});return L;}
function pickAt(e){setRay(e);var best=null,bv=1e9,near=null,nd=1e9,sz=new THREE.Vector3();   // 작은 것(유니트·제어반·화물·트럭·작업자)은 가장 앞에 있는 것, 그 밖에는 가장 작은 덩어리
 picks().forEach(function(k){var h=ray.ray.intersectBox(k.b,hp);if(!h)return;if(k.s){var d=h.distanceTo(ray.ray.origin);if(d<nd){nd=d;near={k:k,p:h.clone()};}return;}k.b.getSize(sz);var v=sz.x*sz.y*sz.z;if(v<bv){bv=v;best={k:k,p:h.clone()};}});
 if(near)return near;
 if(best)return best;if(ray.ray.intersectPlane(gpl,hp)&&hp.length()<30)return {k:null,p:hp.clone()};return null;}
// 오른쪽 클릭·길게 누르기용: 화면에 실제로 보이는 면을 찾아(망·투명한 것은 지나침) 그 자리의 가장 작은 부품을 고름
function pkBox(q){var h=q.o.userData.h,b=new THREE.Box3(),i;q.o.updateWorldMatrix(true,false);for(i=0;i<8;i++)b.expandByPoint(_pv.set(i&1?h[0]:-h[0],i&2?h[1]:-h[1],i&4?h[2]:-h[2]).applyMatrix4(q.o.matrixWorld));return b;}
var _pv=new THREE.Vector3();
function pickX(e){setRay(e);var H=ray.intersectObject(root,true),hit=null,i,o,v,m,net=[];
 for(i=0;i<H.length&&!hit;i++){o=H[i].object;m=o.material;if(m===C.exY||m===C.exG)net.push(H[i].point);if(o.isSprite||!m||m.depthWrite===false||m===C.exY||m===C.exG||(m.transparent&&m.opacity<.5))continue;for(v=o;v&&v.visible;)v=v.parent;if(v)continue;hit=H[i];}
 if(!hit&&!net.length)return pickAt(e);var p=hit?hit.point:net[0],best=null,bv=1e9,sz=new THREE.Vector3();
 D.pk.map(function(q){return {n:q.n,m:q.m,a:q.a,b:pkBox(q),pt:1};}).concat(picks()).forEach(function(k){var b=k.b;if(p.x<b.min.x-.012||p.x>b.max.x+.012||p.y<b.min.y-.012||p.y>b.max.y+.012||p.z<b.min.z-.012||p.z>b.max.z+.012)return;b.getSize(sz);v=sz.x*sz.y*sz.z;if(v<bv){bv=v;best=k;}});
 if(!(best&&best.pt))net.some(function(n){return picks().some(function(k){if((k.m==='door'||k.m==='cdoor')&&k.b.distanceToPoint(n)<.02){best=k;p=n;return true;}});});   // 문짝의 망을 누르면 뒤가 비쳐도 그 문(뒤의 작은 부품을 바로 가리킨 때는 그 부품)
 if(!best){var a=pickAt(e);if(a&&a.k&&a.k.s)return a;return {k:null,p:p.clone()};}return {k:best,p:p.clone()};}
function goFree(){mode='free';focus=-1;des=Object.assign({},des);des.r=des.r*zoomK;zoomK=1;syncUI();}   // 손으로 움직이기 시작하면 지금 거리 그대로 이어감
function lookAtPoint(pt,r){goFree();des.tx=pt.x;des.ty=Math.max(.2,pt.y);des.tz=pt.z;des.r=r;zoomK=1;}
function hideMenu(){menuEl.style.display='none';}
function openMenu(e){var h=pickAt(e),items=[];menuEl.innerHTML='';var t=document.createElement('b');t.textContent=h&&h.k?h.k.n:'바닥';menuEl.appendChild(t);
 if(h)items.push(['여기를 가까이 보기',function(){lookAtPoint(h.p,3.2);}]);
 if(P.unit||P.panel)items.push(['모터·제어반 제자리로',function(){P.unit=P.panel=null;rebuild();}]);
 items.push(['처음 시점으로 (자동)',function(){mode='auto';focus=-1;zoomK=1;setMesh(false);syncUI();}]);
 items.push([meshOff?'안전망 보이기':'안전망 숨기기',function(){setMesh(!meshOff);}]);
 items.push([pinsOn?'안전 12항목 숨기기':'안전 12항목 표시',function(){pinsOn=!pinsOn;if(!pinsOn&&mode==='focus')goFree();syncUI();}]);
 items.push([paused?'재생':'일시정지',function(){pp.click();}]);
 items.push([dark?'밝은 배경':'어두운 배경',function(){setTheme(!dark);}]);
 items.forEach(function(it){var b=document.createElement('button');b.textContent=it[0];b.addEventListener('click',function(){hideMenu();it[1]();});menuEl.appendChild(b);});
 var r=stage.getBoundingClientRect();menuEl.style.display='block';menuEl.style.left=clamp(e.clientX-r.left,8,r.width-menuEl.offsetWidth-8)+'px';menuEl.style.top=clamp(e.clientY-r.top,8,r.height-menuEl.offsetHeight-8)+'px';}
cv.addEventListener('contextmenu',function(e){e.preventDefault();});
// ── 둘러보기(6차, 과장 「끌어서 위치를 이동해서 자연스럽게」) ──
//  마우스: 왼쪽 끌기 = 돌려 보기 · 휠을 누른 채 끌기 = 화면 이동(과장 12-24 — 12-23에는 반대) · Shift+왼쪽 = 다른 쪽 · 우클릭 = 부품 움직임/메뉴 · 휠 = 가리킨 곳으로 확대 · 손가락 하나 = 고른 동작, 둘 = 나란히 밀어 돌리기 + 벌려 확대(비틀어도 돌아감, 과장 12-23 「잘 안 되고 느리다」)
var TOUCH=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches),tool=TOUCH?'pan':'rot',PT={},pinch=null,hold=false,TURN=4.9;   // TURN = 두 손가락을 화면 폭만큼 밀 때 도는 양(라디안, 약 280도)
function limT(){des.tx=clamp(des.tx,-14,14);des.tz=clamp(des.tz,-14,14);des.ty=clamp(des.ty,-.3,G.HH+2);}
function panBy(dx,dy){tuDo('pan',Math.hypot(dx,dy));if(mode!=='free')goFree();camera.updateMatrixWorld();var k=cam.r*Math.tan(camera.fov*Math.PI/360)*2/cv.clientHeight,rt=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),uv=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
 des.tx+=(-dx*rt.x+dy*uv.x)*k;des.ty+=(-dx*rt.y+dy*uv.y)*k;des.tz+=(-dx*rt.z+dy*uv.z)*k;limT();cam.tx=des.tx;cam.ty=des.ty;cam.tz=des.tz;}
function rotBy(dx,dy,t){tuDo('rot',Math.hypot(dx,dy));if(mode!=='free'&&mode!=='focus')goFree();var k=t?TURN/Math.max(280,cv.clientWidth):.006;des.th-=dx*k;des.ph=clamp(des.ph-dy*(t?k*.62:.004),.08,2.2);cam.th=des.th;cam.ph=des.ph;}
function zoomBy(f,h){tuDo('zoom',Math.abs(Math.log(f))*400);if(mode!=='free'){zoomK=clamp(zoomK*f,.2,2.2);return;}var r0=des.r,r1=clamp(r0*f,.9,90);
 if(h&&r1<r0){var k=1-r1/r0;des.tx+=(h.x-des.tx)*k;des.ty+=(h.y-des.ty)*k;des.tz+=(h.z-des.tz)*k;limT();}des.r=r1;}
function setTool(t){tool=t;[].forEach.call(document.querySelectorAll('#tool button'),function(b){b.classList.toggle('on',b.dataset.t===t);});}
[].forEach.call(document.querySelectorAll('#tool button'),function(b){b.addEventListener('click',function(){setTool(b.dataset.t);});});
var lpT=0;function longPress(e){clearTimeout(lpT);var o={clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId};lpT=setTimeout(function(){if(!drag||moved>=8||Object.keys(PT).length!==1)return;drag=null;rclick(o);},550);}
function wkPlane(f){gpl2.constant=-(f?G.FY[f]:0)-.9;return gpl2;}
var gpl2=new THREE.Plane(new THREE.Vector3(0,1,0),0);
cv.addEventListener('pointerdown',function(e){hideMenu();tipEl.style.display='none';
 if(e.pointerType==='touch'){PT[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(PT);
  if(ids.length===2){drag=null;var a=PT[ids[0]],b=PT[ids[1]];pinch={d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(b.y-a.y,b.x-a.x),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};pinch.d0=pinch.d;pinch.zm=0;goFree();return;}}
 moved=0;px=e.clientX;py=e.clientY;
 if(e.button===2)drag={type:'none',rc:1};
 else if(e.button===1){e.preventDefault();drag={type:'pan'};}
 else if(e.button===0){var h=pickAt(e),alt=e.shiftKey||e.ctrlKey;
  if(h&&h.k&&h.k.mv&&!TU){var o=h.k.mv==='unit'?D.unit:D.panel;setRay(e);ray.ray.intersectPlane(gpl,hp);drag={type:'move',o:o,key:h.k.mv,ox:o.position.x-hp.x,oz:o.position.z-hp.z};}
  else if(h&&h.k&&h.k.wk!=null&&!MN.on&&!TU)drag={type:'wk',f:h.k.wk,hit:h};
  else drag={type:alt?(tool==='pan'?'rot':'pan'):tool,hit:h};}
 else return;
 if(e.pointerType==='touch')longPress(e);
 try{cv.setPointerCapture(e.pointerId);}catch(x){}});
cv.addEventListener('pointermove',function(e){
 if(e.pointerType==='touch'&&PT[e.pointerId]){PT[e.pointerId].x=e.clientX;PT[e.pointerId].y=e.clientY;
  if(pinch){var ids=Object.keys(PT);if(ids.length>=2){var a=PT[ids[0]],b=PT[ids[1]],d=Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),an=Math.atan2(b.y-a.y,b.x-a.x),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,da=an-pinch.a;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;
    if(!pinch.zm&&Math.abs(d-pinch.d0)>Math.max(16,pinch.d0*.09)){pinch.zm=1;pinch.d=d;}   // 손가락 사이가 뚜렷이 벌어질 때만 확대(밀어서 돌리는 동안 크기가 흔들리지 않게)
    if(pinch.zm){U3('zoom');tuDo('zoom',Math.abs(d-pinch.d)*1.6);des.r=clamp(des.r*pinch.d/d,.9,90);cam.r=des.r;pinch.d=d;}
    var ks=TURN/Math.max(280,cv.clientWidth);if(Math.abs(cx-pinch.cx)+Math.abs(cy-pinch.cy)>3||Math.abs(da)>.03)U3('rot');tuDo('rot',Math.hypot(cx-pinch.cx,cy-pinch.cy)+Math.abs(da)*120);des.th-=(cx-pinch.cx)*ks+da*1.7;cam.th=des.th;des.ph=clamp(des.ph-(cy-pinch.cy)*ks*.62,.08,2.2);cam.ph=des.ph;pinch.a=an;pinch.cx=cx;pinch.cy=cy;}return;}}
 if(!drag){if(e.pointerType==='mouse'){var tn=performance.now();if(tn-hovT>90){hovT=tn;hov=pickX(e);}var h=pickAt(e);if(!(h&&h.k&&(h.k.mv||h.k.act||h.k.wk!=null))&&hov)h=hov;if(h&&h.k){tipEl.textContent=h.k.n+(h.k.t?' · '+h.k.t:'')+(h.k.m?' · 오른쪽 클릭 = 움직임 보기':'');tipEl.style.display='block';var r=stage.getBoundingClientRect();tipEl.style.left=(e.clientX-r.left+14)+'px';tipEl.style.top=(e.clientY-r.top+18)+'px';cv.style.cursor=h.k.mv?'move':(h.k.act||h.k.wk!=null?'pointer':'');}else{tipEl.style.display='none';cv.style.cursor='';}}return;}
 var dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved<4)return;if(!drag.u){drag.u=1;if(drag.type!=='none')U3({rot:'rot',pan:'pan'}[drag.type]||'mv');}
 if(drag.type==='move'){setRay(e);if(ray.ray.intersectPlane(gpl,hp)){var p={x:hp.x+drag.ox,z:hp.z+drag.oz};p=drag.key==='panel'?D.snapPanel(p):D.clampOut(p);drag.o.position.set(p.x,0,p.z);if(drag.key==='panel')drag.o.rotation.y=p.ry;P[drag.key]={x:p.x,z:p.z};hoses();doorLim();}return;}
 if(drag.type==='wk'){setRay(e);if(ray.ray.intersectPlane(wkPlane(drag.f),hp)){var w=WK[drag.f],dk=G.dk[drag.f],lim=drag.f?dk.x0-.3:9,lo=toL(drag.f,hp.x,hp.z),wo;w.on=1;w.drag=1;w.ret=1;w.shake=0;wo=toW(drag.f,clamp(lo.x,-lim,lim),drag.f?clamp(lo.z,Math.min(dk.zb,-G.D/2)+.3,Math.max(dk.zb,G.D/2)-.3):clamp(lo.z,-9,9));w.x=wo.x;w.z=wo.z;hold=true;}return;}
 if(drag.type==='rot')rotBy(dx,dy,e.pointerType==='touch');else if(drag.type!=='none')panBy(dx,dy);});
cv.addEventListener('mousedown',function(e){if(e.button===1)e.preventDefault();});cv.addEventListener('auxclick',function(e){if(e.button===1)e.preventDefault();});   // 휠을 눌러도 쪽이 저절로 굴러가지 않게
function rclick(e){hideMenu();tuDo('part',999);var h=pickX(e);if(h&&h.k&&h.k.m)playM(h.k.m,h.k.a,h.k.n);else openMenu(e);}   // 부품 = 그 움직임을 바로 재생(과장 12-23 5번) · 빈 바닥 = 메뉴
function endDrag(e){clearTimeout(lpT);if(e.pointerType==='touch'){delete PT[e.pointerId];if(Object.keys(PT).length<2)pinch=null;}
 var d=drag;drag=null;if(!d)return;
 if(d.type==='wk'){var w=WK[d.f];if(!w.drag){w.wave=1.7;return;}   // 끌지 않고 누르기만 → 손 인사
  w.drag=0;if(Math.abs(w.x-G.cX)<G.cw/2+(G.L&&d.f?.7:.25)&&Math.abs(w.z-G.cZ)<G.cd/2+(G.L&&d.f?.25:.7)){w.shake=1.9;say('화물 전용입니다','사람은 타지 않습니다 — 싣고 내리기만 합니다 (사람탑승금지)',1);}return;}
 if(d.type==='move'&&d.key==='unit'&&moved>=4&&blockedNow()){var sg=PL.TR[0].s[PL.TR[0].c];T=Math.floor(T/TOT)*TOT+sg.t0+.001;return;}   // 지나가던 중이면 그 걸음의 처음으로 물러남(화물과 유니트가 겹치지 않게)
 if(d.type==='move'&&d.key==='unit'&&moved>=4&&!MN.on&&unitInWay()){   // 문 앞에 놓았으면 작업자가 막히는 장면으로(오래 기다리지 않게)
  var t=((T%TOT)+TOT)%TOT,best=-1,w0=1e9;PH.forEach(function(p,i){if(p.f!==0||(p.n!=='화물 싣기'&&p.n!=='화물 내리기'))return;var w=((p.t0-t)%TOT+TOT)%TOT;if(w<w0){w0=w;best=i;}});if(best>=0&&w0>5)seekTo(PH[best].t0-2.9);return;}
 if(d.rc&&moved<5&&e.button===2){rclick(e);return;}
 if(e.button===0&&moved<5&&d.hit&&d.hit.k&&d.hit.k.act==='man')setMan(true);}
cv.addEventListener('pointerup',endDrag);
cv.addEventListener('pointercancel',function(e){if(e.pointerType==='touch'){delete PT[e.pointerId];pinch=null;}if(drag&&drag.type==='wk')WK[drag.f].drag=0;drag=null;});
cv.addEventListener('pointerleave',function(){tipEl.style.display='none';});
cv.addEventListener('dblclick',function(e){var h=pickAt(e);if(h&&!(h.k&&(h.k.wk!=null||h.k.act)))lookAtPoint(h.p,Math.max(2.6,cam.r*.5));});
// 휠: 가리킨 곳으로 확대·축소. 가장 멀리 본 상태에서 아래로 굴리면 쪽이 내려가도록 그대로 둠
cv.addEventListener('wheel',function(e){var out=e.deltaY>0;if(out&&(mode==='free'?des.r>=44.9:zoomK>=2.19))return;e.preventDefault();U3('zoom');var h=(mode==='free'&&!out)?pickAt(e):null;zoomBy(Math.exp(e.deltaY*.0012),h&&h.p);},{passive:false});
window.addEventListener('keydown',function(e){var tg=(e.target&&e.target.tagName)||'';
 if(e.key==='Escape'){if(TU){tuEnd();return;}if(dlgEl.classList.contains('on'))closeDlg();else if(menuEl.style.display==='block')hideMenu();else if(MN.on)setMan(false);else if(ex)setEx(false);return;}
 if(!ex||/INPUT|SELECT|TEXTAREA/.test(tg))return;
 var k={ArrowLeft:[34,0],ArrowRight:[-34,0],ArrowUp:[0,26],ArrowDown:[0,-26]}[e.key];if(k){e.preventDefault();rotBy(k[0],k[1]);}});

// ── 안전장치 목록 · 핀 ──
var SAFE=[['화물반입구 및 방호울','높이 1.8m 이상','승강로 둘레를 1.8m 이상의 방호울로 막아 사람이 승강로에 접근하거나 화물이 떨어지는 것을 막습니다.'],
['운반구와 승강로의 간격','35mm 이하','운반구와 승강로 사이 틈을 35mm 이하로 맞춰 손발이나 화물이 끼이지 않게 합니다.'],
['표시내용 부착','적재하중·제조연월 등','적재하중, 제조연월, 사람탑승금지 등 사용자가 알아야 할 내용을 잘 보이는 곳에 부착합니다.'],
['경보장치','','운행 중 경광등과 경보음으로 주변 작업자에게 리프트가 움직이고 있음을 알립니다.'],
['전기장치 및 비상정지장치','','비상 시 버튼 하나로 즉시 멈출 수 있는 비상정지장치와 안전한 전기 배선을 갖춥니다.'],
['출입문 인터록','','출입문이 열려 있으면 리프트가 움직이지 않고, 운반구가 없는 층의 문은 열리지 않도록 연동합니다.'],
['권과방지장치','','운반구가 최상층 정지 위치를 넘어 올라가지 않도록 자동으로 정지시킵니다.'],
['과부하방지장치','','정격하중을 넘는 화물을 실으면 경보를 울리고 운행을 막습니다.'],
['낙하방지장치','','로프나 체인이 끊어져도 운반구가 떨어지지 않도록 가이드 레일에 붙잡아 멈춥니다.'],
['로프(체인) 이완 감지 장치','','로프나 체인이 느슨해지면 이를 감지해 운행을 멈추고 이상을 알립니다.'],
['충격완화장치','','최하층 바닥에 완충장치를 두어 운반구가 내려올 때의 충격을 흡수합니다.'],
['안전블록','','점검·정비할 때 운반구를 받쳐 고정해 작업자의 안전을 지킵니다.']];
var PINM=[['full'],['lift'],null,['horn'],['lift'],['lock'],['over'],['heavy'],['fall'],['slack'],['buf'],['block']];
var pinsEl=document.getElementById('pins'),safeEl=document.getElementById('safe'),pinEls=[];
var TRY={4:['비상정지를 시험해 보세요','▲ 를 눌러 올라가는 동안 「비상정지」를 누르면 즉시 멈춥니다.'],5:['출입문 인터록을 시험해 보세요','「문 열기」로 문을 연 채 ▲ 를 눌러 보세요. 움직이지 않습니다.'],7:['과부하방지장치를 시험해 보세요','「과적 화물 올려 보기」를 켜고 ▲ 를 눌러 보세요. 경보만 울리고 움직이지 않습니다.']};
SAFE.forEach(function(s,i){var li=document.createElement('li'),b=document.createElement('button');b.innerHTML='<i>'+(i+1)+'</i><div><b></b><span></span></div>';b.querySelector('b').textContent=s[0];b.querySelector('span').textContent=(s[1]?'['+s[1]+'] ':'')+s[2];
 if(TRY[i]){var tr=document.createElement('span');tr.className='try';tr.setAttribute('role','button');tr.textContent='직접 시험해 보기';tr.addEventListener('click',function(ev){ev.stopPropagation();setMan(true);say(TRY[i][0],TRY[i][1]);});b.querySelector('div').appendChild(tr);}
 b.addEventListener('click',function(){setFocus(i);if(window.innerWidth<=900&&ex)cv.scrollIntoView({behavior:'smooth',block:'center'});});li.appendChild(b);safeEl.appendChild(li);
 var p=document.createElement('button');p.className='pin';p.innerHTML=(i+1)+'<em></em>';p.querySelector('em').textContent=s[0];p.addEventListener('click',function(){setFocus(i);});p.addEventListener('contextmenu',function(e){e.preventDefault();var m=PINM[i];if(m)playM(m[0],m[1],s[0]);});pinsEl.appendChild(p);pinEls.push(p);});
function pins(){var w=cv.clientWidth,h=cv.clientHeight,ox=cv.offsetLeft,oy=cv.offsetTop;pinEls.forEach(function(p,i){var a=D.anch&&D.anch[i];if(!pinsOn||!a){p.style.display='none';return;}
 a.getWorldPosition(v3);v3.project(camera);if(v3.z>1||Math.abs(v3.x)>1.02||Math.abs(v3.y)>1.02){p.style.display='none';return;}
 p.style.display='grid';p.style.transform='translate('+(ox+(v3.x+1)/2*w).toFixed(1)+'px,'+(oy+(1-v3.y)/2*h).toFixed(1)+'px)';});}

// ── 도어 고르기: 외부 도어 · 카 문 따로, 함께 쓰지 않는 조합은 흐리게 보이고 누르면 맞는 짝으로 같이 바뀜 ──
var ntEl=document.getElementById('nt'),ntT=0;
function note(m){ntEl.firstChild.textContent=m;ntEl.classList.add('on');clearTimeout(ntT);ntT=setTimeout(function(){ntEl.classList.remove('on');},5200);}
function okPair(c,d){return OKD[c].indexOf(d)>=0;}
function syncDoors(){[].forEach.call(document.querySelectorAll('.dkb button'),function(x){var k=x.dataset.k,ok=okPair(P.cdoor,k);x.classList.toggle('on',k===P.door);x.classList.toggle('no',!ok);x.title=ok?'':'지금 카 문('+CN[P.cdoor]+')과 함께 쓰지 않는 조합 — 누르면 카 문도 같이 바뀝니다';});
 [].forEach.call(document.querySelectorAll('.ckb button'),function(x){var k=x.dataset.k,ok=okPair(k,P.door);x.classList.toggle('on',k===P.cdoor);x.classList.toggle('no',!ok);x.title=ok?'':'지금 외부 도어('+DN[P.door]+')와 함께 쓰지 않는 조합 — 누르면 외부 도어도 같이 바뀝니다';});}
function pickDoor(which,k){var c0=P.cdoor,d0=P.door;tch(which==='d'?'outDoor':'inDoor');
 if(which==='d'){P.door=k;if(!okPair(P.cdoor,k)){P.cdoor=/^semi/.test(k)?k:'shutter';note('「'+CN[c0]+'」 카 문과 「'+DN[k]+'」 외부 도어는 함께 쓰지 않는 조합이라, 카 문도 바꿨습니다 → 「'+CN[P.cdoor]+'」');}}
 else{P.cdoor=k;if(!okPair(k,P.door)){P.door=/^semi/.test(k)?k:'mesh';note('「'+CN[k]+'」 카 문과 「'+DN[d0]+'」 외부 도어는 함께 쓰지 않는 조합이라, 외부 도어도 바꿨습니다 → 「'+DN[P.door]+'」');}}
 if(P.cdoor!==c0)tch('inDoor');if(P.door!==d0)tch('outDoor');syncDoors();rebuild();}
[].forEach.call(document.querySelectorAll('.dkb button'),function(b){b.addEventListener('click',function(){pickDoor('d',b.dataset.k);});});
[].forEach.call(document.querySelectorAll('.ckb button'),function(b){b.addEventListener('click',function(){pickDoor('c',b.dataset.k);});});
// ── 배경(어둡게·밝게) ──
function setTheme(d){dark=d;var bg=d?0x13161b:0xe7edf4;BG.setHex(bg);scene.fog.color.setHex(bg);C.floor.color.setHex(d?0x30353c:0xb4bcc6);C.floor.envMapIntensity=d?.1:1;C.floor.needsUpdate=true;MR.mat.uniforms.k.value=d?.3:.12;spot.intensity=LQ.spot;spot2.intensity=LQ.rim;for(var mk in C){if(mk!=='floor'&&C[mk].metalness<.6)C[mk].envMapIntensity=d?LQ.env:1;}
 sun.visible=!d;sun.castShadow=!d;spot.visible=d;spot.castShadow=d;spot2.visible=d;hemi.intensity=d?.06:.14;renderer.toneMappingExposure=d?LQ.exp:.6;document.body.classList.toggle('light',!d);document.getElementById('th').textContent=d?'밝게':'어둡게';}
document.getElementById('th').addEventListener('click',function(){U3('theme');setTheme(!dark);});
// ── 단추 ──
var hr=document.getElementById('hr'),ho=document.getElementById('ho'),$=function(id){return document.getElementById(id);};
function rebuild(){stopDM();var k=T/TOT;build();T=k*TOT;setMesh(meshOff);if(D.over)D.over.visible=MN.on&&MN.over;var s=MN.on?manState(0):stateAt(T);apply(s,T);if(mode==='auto'){des=autoCam(s);}else if(mode!=='free'&&mode!=='focus'){var m=mode;setMode(m);}}
[].forEach.call(document.querySelectorAll('.vwb button'),function(b){b.addEventListener('click',function(){U3('view');if(b.dataset.v==='auto'){mode='auto';focus=-1;zoomK=1;setMesh(false);syncUI();}else setMode(b.dataset.v);});});
function setPins(on){pinsOn=on;if(!pinsOn&&mode==='focus'){mode='free';focus=-1;}syncUI();}
$('tp').addEventListener('click',function(){U3('safe');setPins(!pinsOn);});
[].forEach.call(document.querySelectorAll('#side .tabs button'),function(b){b.addEventListener('click',function(){if(b.dataset.tab==='safe')U3('safe');setPins(b.dataset.tab==='safe');});});
$('tm').addEventListener('click',function(){U3('mesh');setMesh(!meshOff);});
$('zi').addEventListener('click',function(){U3('zoom');zoomBy(.85);});
$('zo').addEventListener('click',function(){U3('zoom');zoomBy(1.18);});
var pp=$('pp');pp.addEventListener('click',function(){paused=!paused;pp.textContent=paused?'재생':'일시정지';});

// ── 안내 글(가운데 위) ──
var msgEl=$('msg'),msgT=0;
function say(t,d,warn){msgEl.firstChild.textContent=t;msgEl.lastChild.textContent=d||'';msgEl.classList.toggle('warn',!!warn);msgEl.classList.add('on');clearTimeout(msgT);msgT=setTimeout(function(){msgEl.classList.remove('on');},warn?5600:4000);}

// ── 「내 사양」 판: 홈페이지 견적 문의 양식과 같은 항목(전체 정지 층수 · 적재하중 · 출입방향 · 운행 높이 · 실내/외부 · 윗층 바닥 구멍 · 바닥 피트 · 주로 싣는 물건 · 카 내부 크기) + 도어 ──
//  3D 모양이 바뀌는 것: 운행 높이 · 카 크기(W·D·H) · 적재하중(표지) · 피트 · 출입방향(일방향·Z) · 도어. 나머지는 값만 받아 문의로 넘김
var TCH={};function tch(){[].forEach.call(arguments,function(k){TCH[k]=1;U3(k);});}   // 손님이 직접 고른 항목 — 문의에는 이것만 넘김
function chipSet(id,val){[].forEach.call(document.querySelectorAll('#'+id+' button'),function(b){b.classList.toggle('on',b.dataset.v===String(val));});}
function syncSpec(){[].forEach.call(document.querySelectorAll('.vwb button[data-v="f2"]'),function(b){b.textContent=nStops()>2?'위층 문':'2층 문';});chipSet('s-load',P.cap);chipSet('s-dir',P.dir);chipSet('s-place',P.place);chipSet('s-pit',P.pit);
 $('s-stops').value=P.stops;$('s-hole').value=P.hole;$('s-pitst').value=P.pitst;$('s-pitst').hidden=!P.pit;$('s-cargo').value=P.cargo;
 $('s-w').value=Math.round(P.W*1000);$('s-d').value=Math.round(P.D*1000);$('s-h').value=Math.round(P.CH*1000);syncTravel();
 $('n-stops').textContent=!P.stops?'층수를 고르기 전에는 2개 층으로 보여 드립니다.':/이상/.test(P.stops)?'3D는 8개 층까지 보여 드립니다. 층마다 높이는 아래에서 고칠 수 있습니다.':nStops()>2?'층마다 높이는 아래 「층별 높이」에서 고칠 수 있습니다.':'';
 $('n-place').textContent={'건물 실내':'윗층 바닥을 지나는 구멍이 보이게, 바닥을 잘라 낸 단면으로 보여 드립니다.','건물 외부':'건물 바깥벽에 붙여 세우고 판넬·지붕으로 비를 막습니다. 판넬은 속이 보이게 비치는 그림입니다.'}[P.place]||'';$('n-hole').textContent=P.hole&&P.place==='건물 외부'?'건물 외부에 세우면 윗층 바닥을 뚫지 않습니다. 이 칸은 실내일 때만 문의에 채워집니다.':'';
 $('n-cargo').textContent=cargoKind(P.cargo)?'3D 화물을 「'+KN[cargoKind(P.cargo)]+'」 모양으로 바꿨습니다.':'';
 $('n-load').textContent=/^[345]/.test(P.cap)?'3톤 이상은 마스트·카 구조가 달라집니다. 3D는 2톤 이하 모양이며 표지의 적재용량만 바뀝니다.':'';
 var N3=nStops()>2;$('n-dir').textContent={I:'모든 층에서 같은 쪽 문으로 싣고 내립니다.',Z:N3?'1층은 앞쪽, 2층은 뒤쪽, 3층은 다시 앞쪽 — 층마다 문이 반대쪽입니다.':'1층은 앞쪽, 2층은 뒤쪽 문으로 싣고 내립니다.',T:'1층은 앞뒤 두 곳에 문이 있어 어느 쪽에서든 싣고, '+(N3?'위층은':'2층은')+' 뒤쪽 문으로 내립니다.',L:'1층은 정면으로 들어가고 '+(N3?'위층은':'2층은')+' 왼쪽으로 나갑니다(ㄱ자). 마스터 두 조가 뒤와 오른쪽에 ㄱ 자로 섭니다.'}[P.dir];
 var np=$('n-pit');np.textContent=P.pit?'바닥을 파서(예시 200mm) 카 바닥이 1층 바닥과 평평합니다. 모든 층에 실턱(체크판)을 깝니다.':'바닥 공사 없이 설치합니다. 1층은 슬로프(높이 130mm), 위층은 실턱(체크판)으로 이어집니다.';
 if(P.pit){var b=document.createElement('button');b.type='button';b.id='peek';b.textContent='피트 들여다보기';b.addEventListener('click',peekPit);np.appendChild(b);}}
function onChips(id,fn){[].forEach.call(document.querySelectorAll('#'+id+' button'),function(b){b.addEventListener('click',function(){fn(b.dataset.v);syncSpec();});});}
onChips('s-load',function(v){tch('load');P.cap=v;rebuild();});
onChips('s-dir',function(v){tch('dir');if(P.dir===v)return;P.dir=v;P.unit=P.panel=null;rebuild();if(mode==='auto'||mode==='free')seekTo(0);mode='auto';focus=-1;zoomK=1;syncUI();});
onChips('s-place',function(v){tch('place');P.place=P.place===v?'':v;P.panel=null;rebuild();});
onChips('s-pit',function(v){tch('pit');if(P.pit!==+v){P.pit=+v;rebuild();}});
$('s-stops').addEventListener('change',function(){tch('stops');setStops(this.value);P.unit=P.panel=null;rebuild();syncSpec();if(mode!=='demo'){seekTo(0);setMode('full');}say(nStops()+'개 층',P.stops?'정지하는 층마다 문이 생깁니다.':'');});
$('s-hole').addEventListener('change',function(){tch('hole');P.hole=this.value;rebuild();syncSpec();});
$('s-pitst').addEventListener('change',function(){tch('pit');P.pitst=this.value;});
$('s-cargo').addEventListener('input',function(){tch('cargo');P.cargo=this.value.slice(0,60);clearTimeout(cgT);cgT=setTimeout(function(){if(cargoKind(P.cargo)!==cgK){cgK=cargoKind(P.cargo);rebuild();syncSpec();}},500);});var cgT=0,cgK='';
['w','d','h'].forEach(function(k){var e=$('s-'+k);e.addEventListener('change',function(){tch('size');var v=clamp(Math.round(parseFloat(e.value)||0),+e.min,+e.max)/1000;if(k==='w')P.W=v;else if(k==='d')P.D=v;else P.CH=v;rebuild();syncSpec();});});
// 행정거리: 전체(mm)를 그대로 적거나 막대로, 3개 층부터는 층별로 — 층별을 고치면 전체가, 전체를 고치면 층별이 고르게 바뀜. 1mm 까지 그대로 문의에 넘김
var tvEl=$('s-travel'),gpEl=$('gaps'),tvT=0;
function readMM(v){var t=String(v).replace(/[,\s]/g,'').replace(/(mm|m)$/i,''),x=parseFloat(t);if(!isFinite(x)||x<=0)return null;return Math.round(x<100?x*1000:x);}   // 「4.25」 = m, 「4250」 = mm
function syncTravel(keep){var n=nStops(),t=total();hr.min=(n-1)*2.5;hr.max=n===2?9:(n-1)*6;hr.value=t;ho.textContent=t.toLocaleString('en-US',{maximumFractionDigits:3})+' m';if(keep!==tvEl)tvEl.value=mm(t);
 gpEl.hidden=n<3;$('gapL').hidden=n<3;if(gpEl.children.length!==(n<3?0:n-1)){gpEl.textContent='';if(n>2)P.gaps.forEach(function(x,i){var l=el('label',FN(i)+' → '+FN(i+1)),b=el('input');b.type='text';b.inputMode='numeric';b.maxLength=7;b.setAttribute('aria-label',FN(i)+'에서 '+FN(i+1)+'까지 높이(mm)');wire(b,function(v){P.gaps[i]=v/1000;},300,20000);l.appendChild(b);gpEl.appendChild(l);});}
 [].forEach.call(gpEl.querySelectorAll('input'),function(b,i){if(b!==keep)b.value=mm(P.gaps[i]);});
 var g=drawGaps(),lo=P.gaps.some(function(x){return x<minGap()-1e-6;}),hi=P.gaps.reduce(function(a,b){return a+b;},0)>36.001;$('n-travel').textContent=lo?'층 사이가 낮아 3D는 '+mm(minGap())+'mm로 그립니다. 적으신 값은 문의에 그대로 전달됩니다.':hi?'3D는 36m까지 그립니다. 적으신 값은 문의에 그대로 전달됩니다.':'';}
function wire(b,set,lo,hi){function go(end){var v=readMM(b.value);if(v==null||v<lo||v>hi){if(end){syncTravel();if(b.value!==''&&v!=null)say('높이를 확인해 주세요',mm(lo/1000)+'~'+mm(hi/1000)+'mm 사이로 적어 주세요.',1);}return;}
   if(Math.round((b===tvEl?total():P.gaps[[].indexOf.call(gpEl.querySelectorAll('input'),b)])*1000)!==v){tch('travel');set(v);rebuild();}syncTravel(end?null:b);}
 b.addEventListener('input',function(){clearTimeout(tvT);tvT=setTimeout(function(){go(false);},700);});b.addEventListener('change',function(){clearTimeout(tvT);go(true);});b.addEventListener('keydown',function(e){if(e.key==='Enter')b.blur();});b.addEventListener('focus',function(){b.select();});}
wire(tvEl,function(v){setTotal(v/1000);},500,60000);
hr.addEventListener('input',function(){tch('travel');setTotal(parseFloat(hr.value));rebuild();syncTravel();});
function phaseIdx(fn){for(var i=0;i<PH.length;i++)if(fn(PH[i]))return i;return -1;}
// 피트 들여다보기: 카가 2층에 있을 때로 넘기고, 안전망을 숨긴 채 옆에서 내려다봄
function peekPit(){var i=phaseIdx(function(p){return p.f>0&&/층 도착$/.test(p.n);});if(i>=0)seekTo(PH[i].t0+.1);mode='free';focus=-1;zoomK=1;des={th:1.35,ph:1.02,r:5,tx:0,ty:.1,tz:0};setMesh(true);syncUI();if(window.innerWidth<=900&&ex)cv.scrollIntoView({behavior:'smooth',block:'center'});}

// ── 창: 견적 문의로 넘길 값 · 링크 공유 ──
var dlgEl=$('dlg'),dbox=$('dbox'),UNK='모름 / 상담 후 결정',DIRN={I:'일방향 (모든 층 같은 쪽)',T:'양방향 (앞뒤 관통)',Z:'Z방향 (층마다 반대쪽)',L:'직관통형 (ㄱ자)'};
function closeDlg(){dlgEl.classList.remove('on');}
dlgEl.addEventListener('click',function(e){if(e.target===dlgEl)closeDlg();});
function mm(v){return Math.round(v*1000).toLocaleString('en-US');}
function el(tag,txt,cls){var e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;}
// [양식 항목 이름, 보이는 값, 양식에 넘길 {칸: 값}, 고른 표시(TCH 이름)]
function gapTx(j){return P.gaps.map(function(x,i){return (i+1)+'→'+FN(i+1)+' '+mm(x)+'mm';}).join(j);}
function specRows(){return [['전체 정지 층수',P.stops||UNK,{stops:P.stops},'stops'],['적재하중',P.cap||UNK,{load:P.cap},'load'],['출입방향',DIRN[P.dir],{dir:DIRN[P.dir]},'dir'],['운행 높이 (행정거리)',mm(total())+' mm'+(nStops()>2?' ('+gapTx(' · ')+')':''),{travel:String(total()),message:nStops()>2?'층별 높이: '+gapTx(', '):''},'travel'],['실내 / 외부',P.place||UNK,{place:P.place},'place'],['윗층 바닥 구멍(천공)',P.hole||UNK,{hole:P.hole},'hole'],
 ['바닥 피트(구덩이)',P.pit?P.pitst:'피트 없이 설치하고 싶음',{pit:P.pit?P.pitst:'피트 없이 설치하고 싶음'},'pit'],['주로 싣는 물건',P.cargo||'(안 적음)',{cargo:P.cargo},'cargo'],['카 내부 크기',mm(P.W)+' × '+mm(P.D)+' × '+mm(P.CH)+' mm',{w:Math.round(P.W*1000),d:Math.round(P.D*1000),h:Math.round(P.CH*1000)},'size'],['외부 도어',DN[P.door],{outDoor:DN[P.door]},'outDoor'],['카 문',CN[P.cdoor],{inDoor:CN[P.cdoor]},'inDoor']];}
// 양식에서 넘어온 사양(「적으신 사양을 3D로 확인해 보기」): FRM = 양식에 적은 글 그대로, FB0 = 그것으로 그린 처음 값. 3D에서 고치지 않은 칸은 적은 글 그대로 돌려보냄(3D가 그릴 수 있는 크기로 바꿔 그린 값이 문의에 들어가지 않게)
var FRM=null,FB0={};
function same0(r){if(!FRM)return false;for(var k in r[2])if(String(r[2][k])!==FB0[k])return false;return true;}
function rowTx(r){if(!same0(r))return r[1];if(r[3]==='size')return ['w','d','h'].map(function(k){return FRM[k]||'안 적음';}).join(' × ')+' mm';if(r[3]==='travel')return FRM.travel+' m';for(var k in r[2])if(FRM[k])return FRM[k];return r[1];}
function readForm(){var v=null,no=[];try{v=JSON.parse(sessionStorage.getItem('gs_to3d')||'null');}catch(e){}if(!v||typeof v!=='object')return;
 function key(M,x){for(var k in M)if(M[k]===x)return k;return null;}function num(x){var n=parseFloat(String(x||'').replace(/,/g,''));return isFinite(n)&&n>0?n:null;}var T={},x;
 if(/^([2-7]개 층|8개 층 이상)$/.test(v.stops||'')){setStops(v.stops);T.stops=1;}if(CAPKG[v.load]){P.cap=v.load;T.load=1;}if((x=key(DIRN,v.dir))){P.dir=x;T.dir=1;}
 if((x=num(v.travel))){if(x>=100)x/=1000;setTotal(clamp(x,.5,60));T.travel=1;if(x<.5||x>60)no.push('운행 높이');}
 if(/^건물 (실내|외부)$/.test(v.place||'')){P.place=v.place;T.place=1;}if(v.hole&&P.place==='건물 실내'){P.hole=v.hole;T.hole=1;}
 if(v.pit){P.pit=/없이/.test(v.pit)?0:1;if(P.pit)P.pitst=v.pit;T.pit=1;}if(v.cargo){P.cargo=String(v.cargo).slice(0,100);cgK=cargoKind(P.cargo);T.cargo=1;}
 [['w','W',1,3],['d','D',1,3.4],['h','CH',1.8,2.8]].forEach(function(a){var n=num(v[a[0]]);if(!n)return;if(n<100)n*=1000;P[a[1]]=clamp(Math.round(n)/1000,a[2],a[3]);T.size=1;if(n/1000<a[2]||n/1000>a[3])no.push('카 '+{w:'가로',d:'깊이',h:'높이'}[a[0]]+' '+mm(n/1000));});
 var o=key(DN,v.outDoor),c=key(CN,v.inDoor);if(o){P.door=o;T.outDoor=1;}if(c){P.cdoor=c;T.inDoor=1;}
 if(!okPair(P.cdoor,P.door)){if(o&&c)no.push('「'+v.outDoor+'」와 「'+v.inDoor+'」 조합');if(c&&!o)P.door=/^semi/.test(P.cdoor)?P.cdoor:'mesh';else P.cdoor=/^semi/.test(P.door)?P.door:'shutter';}syncDoors();
 var n=Object.keys(T).length;if(!n)return;FRM=v;for(x in T)TCH[x]=1;specRows().forEach(function(r){for(var k in r[2])FB0[k]=String(r[2][k]);});return {n:n,no:no};}
function goForm(){U3('form');var o={};specRows().forEach(function(r){if(TCH[r[3]])for(var k in r[2]){var y=FRM&&String(r[2][k])===FB0[k]?FRM[k]:r[2][k];if(y!=null&&y!=='')o[k]=y;}});try{sessionStorage.setItem('gs_3d',JSON.stringify(o));}catch(e){}}
function openAsk(){U3('ask');dbox.innerHTML='';dbox.appendChild(el('h3','이 사양으로 견적 문의'));dbox.appendChild(el('p','고르신 사양이 견적 문의 양식에 미리 채워집니다. 흐린 줄은 직접 고르지 않으신 것이라 넘어가지 않습니다.'));
 var tb=el('table');specRows().forEach(function(r){var tr=el('tr');tr.appendChild(el('th',r[0]));var on=!!TCH[r[3]],td=el('td',on?rowTx(r):'안 고름');if(!on)tr.className='off';tr.appendChild(td);tb.appendChild(tr);});dbox.appendChild(tb);
 var row=el('div',null,'row'),b1=el('button','링크 공유'),b2=el('button','닫기'),b3=el('a','견적 문의 양식으로','p');b3.href='/?to=contact&product=fl&from=3d';b3.addEventListener('click',goForm);b1.addEventListener('click',openShare);b2.addEventListener('click',closeDlg);row.appendChild(b1);row.appendChild(b2);row.appendChild(b3);dbox.appendChild(row);dlgEl.classList.add('on');}
var SHK=['stops','load','dir','travel','place','hole','cargo','pit','size','outDoor','inDoor'];   // 주소에 담기는 항목
function shareURL(){var q=['h='+total(),'w='+P.W,'d='+P.D,'ch='+P.CH,'door='+P.door,'cdoor='+P.cdoor,'dir='+P.dir,'pit='+P.pit,'load='+encodeURIComponent(P.cap)];if(P.stops)q.push('stops='+encodeURIComponent(P.stops));if(nStops()>2)q.push('g='+P.gaps.map(function(x){return Math.round(x*1000);}).join('.'));if(P.place)q.push('place='+encodeURIComponent(P.place));if(P.hole)q.push('hole='+encodeURIComponent(P.hole));if(P.cargo)q.push('cargo='+encodeURIComponent(P.cargo));var tk=Object.keys(TCH).filter(function(k){return SHK.indexOf(k)>=0;});if(tk.length)q.push('t='+tk.join('.'));return location.href.split('#')[0].split('?')[0]+'?'+q.join('&');}
function openShare(){U3('share');var u=shareURL();dbox.innerHTML='';dbox.appendChild(el('h3','링크 공유'));dbox.appendChild(el('p','이 주소를 열면 지금 고른 사양의 리프트가 그대로 보입니다.'));
 var inp=el('input');inp.type='text';inp.readOnly=true;inp.value=u;inp.id='shurl';inp.setAttribute('aria-label','공유 주소');dbox.appendChild(inp);var st=el('p','');st.id='shst';dbox.appendChild(st);
 var row=el('div',null,'row'),b1=el('button','주소 복사','p'),b2=el('button','닫기');
 function done(ok){st.textContent=ok?'주소를 복사했습니다. 카카오톡·문자에 붙여 넣으세요.':'자동 복사가 막혀 있습니다. 위 주소를 길게 눌러(PC는 Ctrl+C) 복사해 주세요.';}
 b1.addEventListener('click',function(){inp.focus();inp.select();try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(function(){done(true);},function(){done(false);});else done(!!(document.execCommand&&document.execCommand('copy')));}catch(x){done(false);}});
 b2.addEventListener('click',closeDlg);row.appendChild(b1);row.appendChild(b2);dbox.appendChild(row);dlgEl.classList.add('on');}
$('ask').addEventListener('click',openAsk);$('ask0').addEventListener('click',openAsk);$('share').addEventListener('click',openShare);

// ── 빨리 넘기기: 이전·다음 단계 · 재생 막대 끌기 · 빠르기 · 장면 바로 가기 ──
var rate=1,seekEl=$('seek'),seeking=false;
function seekTo(t){stopDM();if(MN.on)setMan(false);T=Math.max(0,t)+.02;}
function stepPhase(d){U3('play');var s=stateAt(T),i=s.i;if(d<0){if(s.t-PH[i].t0<1.2)i=(i+PH.length-1)%PH.length;}else i=(i+1)%PH.length;seekTo(PH[i].t0);}
$('tprev').addEventListener('click',function(){stepPhase(-1);});$('tnext').addEventListener('click',function(){stepPhase(1);});
seekEl.addEventListener('input',function(){U3('play');seeking=true;seekTo(seekEl.value/1000*TOT-.02);});
['change','pointerup','keyup'].forEach(function(ev){seekEl.addEventListener(ev,function(){seeking=false;});});
[].forEach.call(document.querySelectorAll('#spd button'),function(b){b.addEventListener('click',function(){U3('play');rate=+b.dataset.r;[].forEach.call(document.querySelectorAll('#spd button'),function(x){x.classList.toggle('on',x===b);});});});
var SCN={open:function(p){return p.n==='1층 문 열림';},load:function(p){return p.n==='화물 싣기';},up:function(p){return /올라가는 중$/.test(p.n);},unload:function(p){return p.n==='화물 내리기';},tidy:function(p){return p.n==='내린 화물 정리';},down:function(p){return p.n==='화물 싣기'&&p.f>0;}};
[].forEach.call(document.querySelectorAll('#sc button'),function(b){b.addEventListener('click',function(){U3('play');var i=phaseIdx(SCN[b.dataset.s]);if(i>=0)seekTo(PH[i].t0);});});

// ── 직접 운전(재미 요소 1·2): 조작반 단추로 올리고 내림. 문이 열려 있거나(인터록) 과적이거나(과부하방지) 비상정지가 눌려 있으면 움직이지 않음 ──
//  작업자·화물은 처음 장면(MN.t0)에 멈춰 있고, 카·문만 단추를 따라 움직임
var MN={on:false,y:0,fr:0,tg:0,mv:false,d:[0,0],s:[0,0],dt:[0,0],es:false,over:false,alarm:0,t0:.3,bw:[0,0],bf:-1,q:null,pt:0,wh:'up'};   // bw = 층마다 조작반 앞에 온 정도 · q = 누르는 중인 버튼{f,tg,up}
function zN(){return G.CY.map(function(){return 0;});}
function flAt(){for(var f=0;f<G.N;f++)if(Math.abs(G.CY[f]-MN.y)<1e-6)return f;return -1;}   // 카가 선 층(층 사이면 -1)
function flNear(){var b=0;G.CY.forEach(function(c,f){if(Math.abs(c-MN.y)<Math.abs(G.CY[b]-MN.y))b=f;});return b;}
function atFloor(){return !MN.mv&&flAt()>=0;}
// 지금 자리에서 ▲·▼ 를 누르면 갈 층(없으면 -1) — manGo 와 단추 글이 같이 씀
function manTg(up){var tg=-1,f;for(f=0;f<G.N;f++){if(up&&G.CY[f]>MN.y+1e-6&&tg<0)tg=f;if(!up&&G.CY[f]<MN.y-1e-6)tg=f;}return tg;}
function manLbl(){[['m-up',1,'▲ ','맨 위층'],['m-dn',0,'▼ ','맨 아래층']].forEach(function(e){var b=$(e[0]),f=manTg(e[1]),t=e[2]+(f<0?e[3]:FN(f)+'으로');if(b.textContent!==t){b.textContent=t;b.classList.toggle('no',f<0);}});}
function syncMan(){manLbl();$('m-es').classList.toggle('on',MN.es);$('m-es').textContent=MN.es?'비상정지 풀기':'비상정지';$('m-over').classList.toggle('on',MN.over);$('m-over').textContent=MN.over?'과적 화물 내리기':'과적 화물 올려 보기';$('m-door').textContent=MN.dt[flNear()]?'문 닫기':'문 열기';}
function setMan(on){if(on===MN.on)return;if(on)U3('man');stopDM(false);MN.on=on;$('pad').classList.toggle('on',on);$('man').classList.toggle('on',on);
 if(on){MN.y=0;MN.fr=0;MN.tg=0;MN.mv=false;MN.d=zN();MN.s=zN();MN.dt=zN();MN.bw=zN();MN.bf=-1;MN.q=null;MN.es=false;MN.over=false;MN.alarm=0;wkOff();say('직접 운전','▲·▼ 단추로 '+(G.N>2?'한 층씩 ':'')+'올리고 내립니다. 문을 연 채로, 또는 과적 상태로도 눌러 보세요.');}
 else{T=MN.t0;say('자동 재생','처음 장면부터 다시 보여 드립니다.');}
 if(D.over)D.over.visible=false;syncMan();syncNC();}
function manState(dt){var s=stateAt(MN.t0),f;
 for(f=0;f<G.N;f++){var bt=MN.bf===f&&MN.d[f]<=0?1:0;MN.bw[f]=bt?Math.min(1,MN.bw[f]+dt/bT(D.doors[f])):Math.max(0,MN.bw[f]-dt/bT(D.doors[f]));if(MN.dt[f]&&MN.bw[f]>0)continue;   // 조작반 앞에 있으면 문 앞으로 온 뒤에 엶
  if(MN.dt[f]){if(MN.d[f]<1)MN.d[f]=Math.min(1,MN.d[f]+dt/G.To);else MN.s[f]=Math.min(1,MN.s[f]+dt/G.Tc);}else{if(MN.s[f]>0)MN.s[f]=Math.max(0,MN.s[f]-dt/G.Tc);else MN.d[f]=Math.max(0,MN.d[f]-dt/G.To);}}   // 여는 순서 외부 문 → 카 문, 닫는 순서는 반대
 if(MN.q&&MN.bw[MN.q.f]>=1){var p0=MN.pt,Q=MN.q;MN.pt+=dt;if(p0<BTG&&MN.pt>=BTG&&Q.tg!=null){if(flAt()>=0)MN.fr=flAt();else if(MN.tg!==Q.tg)MN.fr=MN.tg;MN.up=!!Q.up;MN.tg=Q.tg;MN.mv=true;}if(MN.pt>=BTE)MN.q=null;}
 if(MN.mv){var gy=G.CY[MN.tg],v=dt*Math.max(.6,Math.abs(gy-G.CY[MN.fr])/UP(gy-G.CY[MN.fr]));MN.y=gy>MN.y?Math.min(gy,MN.y+v):Math.max(gy,MN.y-v);if(MN.y===gy){MN.mv=false;MN.fr=MN.tg;say(FN(MN.tg)+' 도착',G.hand?'「문 열기」를 누르면 작업자가 외부 도어와 카 문을 차례로 엽니다.':'「문 열기」를 누르면 외부 도어와 카 문이 차례로 열립니다.');syncMan();}}
 if(MN.alarm>0)MN.alarm-=dt;
 var ds=G.CY[MN.tg]-G.CY[MN.fr],up=MN.up,nf=flAt();s.carY=MN.y;s.d=MN.d.slice();s.s=MN.s.slice();s.cl=MN.dt.map(function(v){return !v;});s.bt={u:MN.bw,f:MN.q?MN.q.f:-1,pt:MN.q?MN.pt:-1,wh:MN.wh};{s.ov={};G.sv.forEach(function(q){s.ov[q]={k:'d'};});var sf=MN.q?MN.q.f:MN.mv?MN.tg:flNear();if(G.sv.indexOf(sf)<0)s.sp=D.doors[sf];}s.beacon=MN.mv||MN.alarm>0;s.prog=MN.y/G.ST;s.k=ds?clamp((MN.y-G.CY[MN.fr])/ds,0,1):1;s.cam=MN.mv?(up?'up':'dn'):(flNear()?'C':'A');s.fl=MN.mv?MN.tg:flNear();s.fa=MN.fr;
 s.name=MN.mv?FN(MN.tg)+'으로 '+(up?'올라가는':'내려가는')+' 중':(MN.es?'비상정지':((nf>=0?FN(nf):'층 사이')+' · 직접 운전'));return s;}
// 작업자가 조작반 버튼을 누름(과장 12-24): 누른 순간(BTG) 카가 움직임. 비상정지는 바로 멈추고, 누르는 모습만 뒤따름
function pushB(wh,q){MN.wh=wh;MN.q=q;MN.pt=0;MN.bf=q.f;}
function manGo(up){if(MN.es){say('비상정지 상태입니다','빨간 단추를 한 번 더 눌러 풀어야 움직입니다. (비상정지장치)',1);return;}
 if(MN.d.concat(MN.s).some(function(v){return v>.001;})){say('문이 열려 있어 출발하지 않습니다','출입문 인터록 — 문이 닫히고 잠겨야 움직입니다.',1);return;}
 if(MN.over){MN.alarm=3;say('과부하 — 움직이지 않습니다','과부하방지장치: 정격하중을 넘으면 경보가 울리고 운행을 막습니다. 덜어 내면 다시 움직입니다.',1);return;}
 var tg=manTg(up);
 if(tg<0){if(MN.q&&MN.q.tg!=null)MN.q=null;say('이미 '+FN(up?G.N-1:0)+'에 있습니다','');return;}
 pushB(up?'up':'dn',{f:MN.q?MN.q.f:flNear(),tg:tg,up:up});say(FN(tg)+(up?'으로 올라갑니다':'으로 내려갑니다'),'움직이는 동안 경광등이 켜집니다. 「비상정지」를 눌러 보세요.');}
$('m-up').addEventListener('click',function(){manGo(1);});$('m-dn').addEventListener('click',function(){manGo(0);});
$('m-door').addEventListener('click',function(){if(!atFloor()){say('지금은 문이 열리지 않습니다','출입문 인터록 — 운반구가 층에 멈춰 있을 때만 그 층의 문이 열립니다.',1);return;}var f=flNear();MN.dt[f]=MN.dt[f]?0:1;MN.bf=-1;MN.q=null;syncMan();});
$('m-es').addEventListener('click',function(){MN.es=!MN.es;pushB('es',{f:flNear()});if(MN.es){var was=MN.mv;MN.mv=false;say('비상정지',was?'단추 하나로 즉시 멈췄습니다. 한 번 더 누르면 풀립니다.':'눌려 있는 동안에는 ▲·▼ 를 눌러도 움직이지 않습니다.',1);}else say('비상정지를 풀었습니다','▲·▼ 단추로 다시 운전합니다.');syncMan();});
$('m-over').addEventListener('click',function(){if(!atFloor()){say('층에 멈춰 있을 때 실어 주세요','');return;}MN.over=!MN.over;D.over.visible=MN.over;say(MN.over?'정격하중보다 무거운 화물을 실었습니다':'과적 화물을 내렸습니다',MN.over?'이 상태로 ▲ 를 눌러 보세요.':'');syncMan();});
$('m-exit').addEventListener('click',function(){setMan(false);});
$('man').addEventListener('click',function(){setMan(!MN.on);});

// ── 그리기 ──
var phEl=document.getElementById('ph'),rdEl=document.getElementById('rd'),pgEl=document.getElementById('pg'),lampEl=document.getElementById('lamp');
// ── 움직임 보기(과장 12-23 「오브젝트에 오른쪽 클릭하면 해당 모션을 바로 재생」): 자동 재생을 멈추고 그 부품을 가까이에서 한 번 보여 준 뒤 원래 보던 곳으로 ──
var DM=null;
function K(t,a,b){return ease(clamp((t-a)/(b-a),0,1));}
function stopDM(back){if(!DM)return;var v=DM;DM=null;D.doors.forEach(function(r){r.g.visible=true;});D.blk.forEach(function(b){b.g.visible=true;});if(D.over)D.over.visible=MN.on&&MN.over;if(meshOff!==v.sv.mesh)setMesh(v.sv.mesh);if(back!==false&&mode==='demo'){mode=v.sv.mode;focus=v.sv.focus;zoomK=v.sv.zoomK;des=Object.assign({},v.sv.des);}else if(mode==='demo')mode='free';syncUI();}
function wp(o){o.updateWorldMatrix(true,false);return o.getWorldPosition(new THREE.Vector3());}
function pkOf(m,a){return D.pk.filter(function(q){return q.m===m&&(a==null||q.a===a);})[0];}
function at(p,th,ph,r){return {th:th,ph:ph,r:r*(camera.aspect<.85?1.25:1),tx:p.x,ty:p.y,tz:p.z};}
var UPT=function(){return UP(G.ST);},FB=function(f){return f?G.FY[f]:SILL;};
var MO={
 door:{ini:function(r){var F=r.face,p=V(F.x,FB(r.f)+1.15,F.z),T=G.To;if(!r.pan){return {r:r,dur:2*T+1.8,cam:at(p,F.ry+.62,1.28,6.4),st:function(t,s){s.carY=G.CY[r.f];s.d[r.f]=fr(t,.4,.4+T)-fr(t,1.2+T,1.2+2*T);}};}return {r:r,dur:5.6,cam:at(p,F.ry+.42,1.34,5.6),st:function(t,s){s.carY=G.CY[r.f];s.d[r.f]=K(t,.5,2.3)-K(t,3.5,5.2);}};},say:function(r){return [FN(r.f)+' 외부 도어',r.pan?'문이 저절로 위로 올라가 열리고, 닫히면 잠깁니다.':r.leaves?'인터록이 풀리면 작업자가 걸쇠를 풀고 문짝을 하나씩 엽니다. 닫으면 다시 잠깁니다.':'인터록이 풀리면 작업자가 셔터를 들어 올려 엽니다. 닫으면 다시 잠깁니다.'];}},
 lock:{ini:function(r){r=r&&r.face?r:D.doors[0];var F=r.face,p=V(F.x,FB(r.f)+(r.leaves?G.dH+.05:G.CH+.1),F.z),m=r.pan?1.2:.38*G.To;return {r:r,dur:4.4+2*m,cam:at(p,F.ry+.3,1.42,1.35),st:function(t,s){s.carY=G.CY[r.f];s.d[r.f]=.04*(K(t,.8,1.4)-K(t,3.4+2*m,4+2*m))+.34*(fr(t,1.9,1.9+m)-fr(t,2.6+m,2.6+2*m));}};},say:function(){return ['출입문 인터록','운반구가 층에 멈춰야 쇠막대가 올라가 문이 열립니다. 문이 열려 있으면 출발하지 않습니다.'];}},
 dsw:{ini:function(r){r=r&&r.face?r:D.doors[0];var F=r.face,y=FB(r.f)+(r.leaves?G.dH+.11:.2),x=r.leaves?.2:G.dW/2,p=V(F.x+x*Math.cos(F.ry),y,F.z-x*Math.sin(F.ry)),m=r.leaves?.38*G.To:.6*G.To;return {r:r,dur:2.4+2*m,cam:at(p,F.ry+.35,1.3,1.1),st:function(t,s){s.carY=G.CY[r.f];s.d[r.f]=(r.leaves?.38:.6)*(fr(t,.6,.6+m)-fr(t,1.6+m,1.6+2*m));}};},say:function(){return ['도어 리미트','문짝의 평철이 레버를 눌러야 「닫힘」으로 봅니다. 문이 벌어지면 레버가 풀려 운행이 멈춥니다.'];}},
 cdoor:{ini:function(r){var f=r.fl[r.fl.length-1],R=null;D.doors.forEach(function(d){if(d.f===f&&Math.abs(d.face.ry-r.ry)<.01)R=d;});var p=V(G.cX+Math.sin(r.ry)*r.out,FB(f)+1.15,G.cZ+Math.cos(r.ry)*r.out),T=G.Tc;
   if(!r.pan)return {r:R,dur:2*T+1.8,cam:at(p,r.ry+.55,1.28,6),st:function(t,s){s.carY=G.CY[f];s.d[f]=1;s.s[f]=fr(t,.4,.4+T)-fr(t,1.2+T,1.2+2*T);}};
   return {r:R,dur:7.4,cam:at(p,r.ry+.4,1.32,5.4),st:function(t,s){s.carY=G.CY[f];s.d[f]=K(t,.2,1.8)-K(t,5.4,7);s.s[f]=K(t,1.9,3)-K(t,4.2,5.3);}};},say:function(r){return ['카 문',r.pan?'외부 도어가 열린 뒤 카 문이 열리고, 닫을 때는 카 문이 먼저 닫힙니다.':'외부 도어를 연 뒤 작업자가 카 문을 '+(r.leaves?'하나씩 열고':'들어 올려 열고')+', 닫을 때는 카 문을 먼저 닫습니다.'];}},
 lift:{ini:function(){var u=UPT(),c=vF(-.78);return {dur:2*u+2.2,cam:c,mv:1,st:function(t,s){s.carY=G.ST*(K(t,.4,.4+u)-K(t,1.6+u,1.6+2*u));}};},say:function(){return ['카박스 운행','유압 실린더가 헤드를 밀어 올리면 체인에 걸린 카박스가 두 배로 올라갑니다.'];}},
 full:{seek:function(){setMode('full');return 0;}},
 drive:{mesh:1,ini:function(M){M=M&&M.mw?M:G.ms[1];var u=UPT();return {dur:2*u+2,mv:1,cam:null,camf:function(s){var y=G.cylTop+.1+s.carY/2-G.PIT;return at(V(M.x,y,M.z),M.ry+(M.s>0?1:-1)*Math.PI/2-(M.s>0?1:-1)*.55,1.36,3.1);},st:function(t,s){s.carY=G.ST*(K(t,.4,.4+u)-K(t,1.4+u,1.4+2*u));}};},say:function(){return ['마스터 구동','실린더가 헤드를 밀고, 헤드의 스프라켓이 체인을 감아 카박스를 끌어 올립니다.'];}},
 unit:{ini:function(){var p=D.unit.position,u=UPT();return {dur:2*u+2,mv:1,cam:at(V(p.x,.5,p.z),Math.atan2(p.x,p.z)+.5,1.2,2.5),st:function(t,s){s.carY=G.ST*(K(t,.4,.4+u)-K(t,1.4+u,1.4+2*u));}};},say:function(){return ['유압 유니트','모터가 돌아 기름을 실린더로 보내면 카박스가 올라갑니다. 노란 계기는 과부하방지장치입니다.'];}},
 roller:{mesh:1,hd:1,ini:function(a){var q=D.pk.filter(function(k){return k.m==='roller'&&(a==null||k.a===a);})[0]||pkOf('roller'),M=G.ms[q.a.mi],u=3.2;return {dur:2*u+1.6,mv:1,camf:function(){return at(wp(q.o),M.ry+(q.a.q>0?.16:Math.PI-.16)*(M.s>0?1:-1),.98,.6);},st:function(t,s){s.carY=1.5*(K(t,.4,.4+u)-K(t,1+u,1+2*u));}};},say:function(){return ['카박스 로라','큰 로라는 H빔 홈 안을 구르고, 사이드 로라는 옆으로 흔들리지 않게 잡아 줍니다.'];}},
 limit:{mesh:1,ini:function(f){f=f===0?0:(f>0&&f<G.N?f:G.N-1);var M=G.ms[1],u=2.8,p=wp(D.pk.filter(function(k){return k.m==='limit'&&k.a===f;})[0].o);p.y=f?SILL+G.CY[f]+G.CMY-.02:SILL+G.CMY-.2;return {dur:2*u+3,mv:1,cam:at(p,M.ry+Math.PI/2+.62,1.3,1.5),st:function(t,s){var y=1.0*(1-K(t,.2,.2+u)+K(t,2.2+u,2.2+2*u));s.carY=f?G.CY[f]-y:y;}};},say:function(f){return [FN(f===0?0:(f>0?f:G.N-1))+' 층 리미트','카 옆의 접촉판이 고무 로라를 밀면 그 층에 멈춥니다.'];}},
 over:{mesh:1,ini:function(){var M=G.ms[1],p=wp(pkOf('over').o);p.y-=.05;return {dur:7.4,cam:at(p,M.ry+Math.PI/2+.62,1.3,1.5),st:function(t,s){s.carY=G.ST-.6*(1-K(t,.2,2.2))+.085*(K(t,2.7,3.4)-K(t,5.6,6.6));s.beacon=t>3.3&&t<5.6||t<3.3;}};},say:function(){return ['권과방지장치','층 리미트를 지나 더 올라가면 맨 위 리미트가 끊어 바로 멈춥니다.'];}},
 slack:{mesh:1,ini:function(){var M=G.ms[1],p=V(M.x+Math.cos(M.ry)*.06,G.ch1+.36-G.PIT,M.z);return {dur:7,cam:at(p,M.ry-Math.PI/2-.35,1.36,1.75),st:function(t,s){s.carY=G.ST;s.x.slack=K(t,1.4,2.4)-K(t,5,6);s.beacon=t>2.2&&t<5;}};},say:function(){return ['체인 이완 감지','체인이 느슨해지면 걸려 있던 평철이 내려앉아 리미트가 떨어지고, 운행이 멈춥니다.'];}},
 buf:{mesh:1,hd:1,ini:function(){var p=wp(pkOf('buf').o);return {dur:6,cam:at(V(p.x,p.y+.12,p.z),-.62,1.34,2.5),st:function(t,s){var y=.75*(K(t,0,1.2)-K(t,2,4));s.x.buf=K(t,3.9,4.1)-K(t,4.1,4.9);s.carY=y-.012*s.x.buf;}};},say:function(){return ['충격완화장치','카가 맨 아래로 내려올 때 가운데 완충 고무가 받아 충격을 줄입니다.'];}},
 block:{mesh:1,hd:1,ini:function(){var q=pkOf('block',1),M=G.ms[1],p=V(M.x,.55-G.PIT,M.z+M.bz+.05),h=.86-G.PIT+.106-SILL;return {dur:11,cam:at(p,M.ry-.95,1.26,3.2),st:function(t,s){s.carY=(h+.22)*K(t,.1,2)-.22*K(t,3.6,4.5)+.22*K(t,6.4,7.2)-(h+.22)*K(t,8.6,10.6);s.x.blk=K(t,2.2,3.5)-K(t,7.3,8.5);}};},say:function(){return ['안전블록','보수할 때 H빔 블록을 90도 돌려 카 밑에 세우고, 카를 그 위에 내려 받칩니다.'];}},
 fall:{mesh:1,ini:function(){var M=G.ms[1],q=pkOf('fall',1);return {dur:8,camf:function(){var p=wp(q.o);return at(p,M.ry+Math.PI/2-.75,1.12,2.6);},cam:null,st:function(t,s){var d=K(t,2.6,2.75);s.carY=1.6*K(t,.1,2)-.12*d+.12*K(t,5.8,6.4)-1.6*K(t,6.5,7.9);s.x.gov=d-K(t,5.8,6.3);s.x.slack=(d-K(t,5.8,6.3))*.8;s.beacon=t>2.7&&t<5.8;}};},say:function(){return ['낙하방지장치','체인이 끊어지거나 느슨해지면 축이 돌아 H빔을 물고, 카가 떨어지지 않게 붙잡습니다.'];}},
 heavy:{ini:function(){var p=D.unit.position;return {dur:5,over:1,cam:at(V(p.x,.55,p.z),Math.atan2(p.x,p.z)+.35,1.2,3.2),st:function(t,s){s.beacon=t>1;}};},say:function(){return ['과부하방지장치','정격하중보다 무거우면 경보가 울리고 움직이지 않습니다.'];}},
 horn:{ini:function(r){r=r&&r.face?r:D.doors[0];var F=r.face;return {dur:4,cam:at(V(F.x,FB(r.f)+G.dH+.3,F.z),F.ry+.4,1.4,2.2),st:function(t,s){s.carY=G.CY[r.f];s.beacon=true;}};},say:function(){return ['경보장치','움직이는 동안 경광등이 깜빡이고 경보음이 울립니다.'];}},
 load:{seek:function(a){a=a||{};var n=((T%TOT)+TOT)%TOT,best=-1,w0=1e9;PH.forEach(function(p,i){if(p.n!=='화물 싣기'&&p.n!=='화물 내리기')return;if(a.f!=null&&p.f!==a.f)return;if(a.p!=null&&!PL.pal[a.p].some(function(e){return e.t>=p.t0-.1&&e.t<=p.t0+p.d+.1;}))return;var w=((p.t0-n)%TOT+TOT)%TOT;if(w<w0){w0=w;best=i;}});mode='auto';return best>=0?PH[best].t0:null;}},
 crew:{seek:function(a){WK[a.f].wave=1.7;return MO.load.seek({f:a.f});}}};
function playM(k,a,n){var m=MO[k];if(!m)return;U3('rc');if(MN.on)setMan(false);stopDM();wkOff();hideMenu();
 if(m.seek){var t=m.seek(a);focus=-1;zoomK=1;if(t!=null)seekTo(t);if(paused)pp.click();syncUI();say(n||'움직임 보기','이 장면부터 재생합니다.');return;}
 var d=m.ini(a),w=m.say(a);DM={k:k,d:d,t:0,n:w[0],sv:{mode:mode,focus:focus,zoomK:zoomK,des:Object.assign({},des),mesh:meshOff}};mode='demo';zoomK=1;if(m.mesh&&!meshOff)setMesh(true);if(d.over)D.over.visible=true;if(m.hd)D.doors.forEach(function(r){r.g.visible=false;});if(k==='roller')D.blk.forEach(function(b){b.g.visible=false;});
 if(d.cam){des=Object.assign({},d.cam);des.th=nearTh(des.th,cam.th);}syncUI();say(w[0],w[1]);}
function demoState(dt){var s=stateAt(MN.t0),d=DM.d;s.d=zN();s.s=zN();s.beacon=false;s.x={};s.carY=0;if(G.hand&&d.r){s.act=d.r;if(D.doors[d.r.f]!==d.r||G.sv.indexOf(d.r.f)<0)s.sp=d.r;else{s.ov={};s.ov[d.r.f]={k:'d'};}}DM.t+=dt;var y0=0;d.st(Math.max(0,DM.t-dt),s);y0=s.carY;var dc=s.d.concat(s.s);d.st(DM.t,s);s.cl=s.d.map(function(v,f){return v+s.s[f]<dc[f]+dc[f+s.d.length]-1e-9;});if(d.mv)s.beacon=Math.abs(s.carY-y0)>1e-5;s.name=DM.n;s.prog=clamp(DM.t/d.dur,0,1);
 if(d.camf&&mode==='demo'){DM.s=s;}return s;}
function step(dt){if(DM&&DM.t>=DM.d.dur)stopDM();var s=DM?demoState(dt):(MN.on?manState(dt):stateAt(T));apply(s,MN.on||DM?RT:T);
 if(DM&&mode==='demo'&&DM.d.camf){des=DM.d.camf(s);des.th=nearTh(des.th,cam.th);}
 if(mode==='auto')des=BLK?{th:nearTh(G.L?1.72:-1.72,cam.th),ph:1.2,r:fitR(3.2,5.2),tx:G.cX,ty:.95,tz:G.hz+1.7}:autoCam(s);   // 모터가 문을 막으면 문과 화물 사이가 보이게 옆에서
 if(mode==='focus'&&focus>=0){D.anch[focus].getWorldPosition(v3);des.tx=v3.x;des.ty=v3.y;des.tz=v3.z;if(FOC[focus].c){des.tx=0;des.tz=0;}}
 var k=dt>=1?1:1-Math.exp(-dt*(mode==='auto'?1.9:3.2));['th','ph','tx','ty','tz'].forEach(function(n){cam[n]+=(des[n]-cam[n])*k;});cam.r+=(des.r*zoomK-cam.r)*k;
 place();
 if(window.__nr){}else if(MR.on){MR.update();renderer.shadowMap.autoUpdate=false;renderer.render(scene,camera);renderer.shadowMap.autoUpdate=true;}else renderer.render(scene,camera);   // __nr = 시험에서 그리기를 건너뜀
 pins();if(MN.on)manLbl();
 phEl.textContent=BLK?'모터가 문 앞을 막음':s.name;rdEl.textContent=(s.carY<.01?0:s.carY+SILL).toFixed(1)+' m';pgEl.style.width=(s.prog*100).toFixed(1)+'%';lampEl.className='lamp'+(s.beacon?' r':'');
 if(!MN.on&&!DM&&!seeking)seekEl.value=Math.round(s.t/TOT*1000);}
// ── 두 단계: 처음 화면(보기) ↔ 직접 돌려 보기 ──
// ── 처음 안내(과장 12-24 「여타 프로그램처럼 맨 처음에 튜토리얼」): 「직접 돌려 보기」를 처음 열 때 가운데에서 한 가지씩, 실제로 해 보면 다음으로. 한 번 본 기기에서는 다시 안 뜸(「조작법 다시 보기」로 다시 봄)
//  k = 해야 할 동작 · n = 했다고 볼 만큼(px)
var TU=null,tuEl=$('tut'),MS0='<rect x="24" y="10" width="52" height="80" rx="26"/>',TUS={
 m:[['rot',150,'왼쪽 버튼을 누른 채 끌어 보세요','리프트가 돌아갑니다','<path class="h" d="M50 10v34H24V36a26 26 0 0 1 26-26z"/>'+MS0+'<path d="M50 10v34M24 44h52"/><g class="mv"><path d="M14 50H2m5-6-6 6 6 6M86 50h12m-5-6 6 6-6 6"/></g>'],
  ['zoom',90,'휠을 굴려 보세요','마우스로 가리킨 곳이 가까워지고 멀어집니다',MS0+'<rect class="h" x="44" y="24" width="12" height="24" rx="6"/><g class="mv v"><path d="M88 34V16m-6 7 6-7 6 7M88 58v18m-6-7 6 7 6-7"/></g>'],
  ['pan',120,'휠을 누른 채 끌어 보세요','화면이 옆과 위아래로 움직입니다 (휠이 없으면 Shift + 왼쪽 버튼)',MS0+'<rect class="h" x="44" y="24" width="12" height="24" rx="6"/><g class="mv"><path d="M14 50H2m5-6-6 6 6 6M86 50h12m-5-6 6 6-6 6"/></g>'],
  ['part',1,'부품에 오른쪽 클릭을 해 보세요','문·마스터·유압 유니트가 어떻게 움직이는지 보여 줍니다','<path class="h" d="M50 10v34h26V36a26 26 0 0 0-26-26z"/>'+MS0+'<path d="M50 10v34M24 44h52"/>']],
 t:[['pan',110,'한 손가락으로 끌어 보세요','화면이 움직입니다','<circle class="h" cx="50" cy="42" r="13"/><path d="M42 54v38M58 54v38"/><g class="mv"><path d="M26 42H8m6-6-6 6 6 6M74 42h18m-6-6 6 6-6 6"/></g>'],
  ['rot',130,'두 손가락을 나란히 밀어 보세요','리프트가 돌아갑니다','<circle class="h" cx="36" cy="42" r="12"/><circle class="h" cx="64" cy="42" r="12"/><path d="M30 54v38M42 54v38M58 54v38M70 54v38"/><g class="mv"><path d="M18 42H4m5-5-5 5 5 5M82 42h14m-5-5 5 5-5 5"/></g>'],
  ['zoom',70,'두 손가락을 벌려 보세요','가까워지고, 오므리면 멀어집니다','<circle class="h" cx="30" cy="64" r="12"/><circle class="h" cx="70" cy="30" r="12"/><g class="mv"><path d="M20 76 8 88m0-9v9h9M80 20 92 8m-9 0h9v9"/></g>'],
  ['part',1,'부품을 길게 눌러 보세요','문·마스터·유압 유니트가 어떻게 움직이는지 보여 줍니다','<circle class="h" cx="50" cy="42" r="13"/><circle class="mv z" cx="50" cy="42" r="24"/><path d="M42 54v38M58 54v38"/>']]};
function tuFirst(){var s=null;try{s=localStorage.getItem('gs3d_tut');}catch(e){}if(!s)tuStart();}
function tuStart(){TU={i:0,s:0,L:TUS[TOUCH?'t':'m'],ok:0};tuDraw();if(window.innerWidth<=900)cv.scrollIntoView({block:'center'});}
function tuEnd(quiet){if(!TU)return;clearTimeout(TU.ok);TU=null;tuEl.classList.remove('on');stage.classList.remove('tuP');if(!quiet)try{localStorage.setItem('gs3d_tut','1');}catch(e){}}
function tuNext(){if(!TU)return;clearTimeout(TU.ok);TU.ok=0;TU.i++;TU.s=0;if(TU.i>TU.L.length)tuEnd();else tuDraw();}
function tuDraw(){var n=TU.L.length,i=TU.i,e=TU.L[i],end=i>=n,dt='';if(!end&&e[0]==='part')setMode('full');for(var j=0;j<=n;j++)dt+='<i'+(j===i?' class="on"':'')+'></i>';stage.classList.toggle('tuP',end);
 tuEl.innerHTML=(end?'<svg viewBox="0 0 100 100"><path class="ck" d="M22 52l20 20 38-44"/></svg><b>이제 마음껏 둘러보세요</b><span>'+(window.innerWidth<=900?'아래':'오른쪽')+' 「내 사양」에서 층수·크기·문을 바꾸면 리프트가 바로 바뀝니다.</span>':'<em>'+(i+1)+' / '+n+'</em><svg viewBox="0 0 100 100">'+e[4]+'</svg><b>'+e[2]+'</b><span>'+e[3]+'</span>')
  +'<div class="ds">'+dt+'</div><div class="bt">'+(end?'<button class="p" id="tuN">시작하기</button>':'<button id="tuX">그만 보기</button><button id="tuN">다음</button>')+'</div>';
 tuEl.className='tut on';$('tuN').addEventListener('click',tuNext);if(!end)$('tuX').addEventListener('click',function(){tuEnd();});}
// 한 만큼 쌓여 충분하면 「좋습니다」를 잠깐 보이고 다음으로
function tuDo(k,a){if(!TU||TU.ok||TU.i>=TU.L.length||TU.L[TU.i][0]!==k)return;TU.s+=a;tuEl.classList.add('dim');if(TU.s<TU.L[TU.i][1])return;tuEl.classList.add('done');tuEl.querySelector('b').textContent='좋습니다!';TU.ok=setTimeout(function(){if(TU)tuNext();},k==='part'?2600:900);}
$('hp').addEventListener('click',tuStart);
function setEx(on,withPins){if(on)U3('ex');if(on&&withPins)U3('safe');stopDM(false);ex=on;stage.classList.toggle('ex',on);hideMenu();tipEl.style.display='none';if(!on){if(MN.on)setMan(false);mode='auto';focus=-1;zoomK=1;pinsOn=false;setMesh(false);}else if(withPins)pinsOn=true;resize();syncUI();if(on)tuFirst();else tuEnd(true);}
document.getElementById('go').addEventListener('click',function(){setEx(true);});
document.getElementById('cta2').addEventListener('click',function(){U3('safe');setPins(true);if(window.innerWidth<=900)$('side').scrollIntoView({behavior:'smooth',block:'start'});});
document.getElementById('bk').addEventListener('click',function(){setEx(false);});
var q=new URLSearchParams(location.search),LQ={spot:parseFloat(q.get('sp')||1.9),rim:parseFloat(q.get('rim')||1.1),exp:parseFloat(q.get('exp')||.85),env:parseFloat(q.get('env')||.55)};
// 주소 값(링크 공유): h 운행 높이(m, 1mm 까지) · g 층별 높이(mm, 점으로 이음) · place 실내/외부 · hole 바닥 구멍 · cargo 싣는 물건 · w·d·ch 카 크기(m) · door·cdoor 도어 · dir 출입방향 · pit 피트 · load 적재하중 · stops 정지 층수. 옛 값(fire·rod·semi3)도 읽음
(function(){var d=q.get('door'),c=q.get('cdoor');d={fire:'hard',rod:'shutter',semi3:'semi2',auto:'semi2'}[d]||d;c={semi3:'semi2',auto:'semi2'}[c]||c;if(c&&CN[c])P.cdoor=c;if(d&&DN[d])P.door=d;if(!okPair(P.cdoor,P.door)){if(c&&CN[c]&&!(d&&DN[d]))P.door=/^semi/.test(P.cdoor)?P.cdoor:'mesh';else P.cdoor=/^semi/.test(P.door)?P.door:'shutter';}syncDoors();})();
if(q.get('w')){P.W=clamp(parseFloat(q.get('w'))||1.5,1,3);P.D=clamp(parseFloat(q.get('d')||q.get('w'))||1.5,1,3.4);}
if(q.get('ch'))P.CH=clamp(parseFloat(q.get('ch'))||2,1.8,2.8);
if(q.get('pit')==='1')P.pit=1;
if(/^[IZTL]$/.test(q.get('dir')||''))P.dir=q.get('dir');
if(CAPKG[q.get('load')])P.cap=q.get('load');
if(/^([2-7]개 층|8개 층 이상)$/.test(q.get('stops')||''))setStops(q.get('stops'));
if(parseFloat(q.get('h'))>0)setTotal(clamp(parseFloat(q.get('h')),.5,60));
(function(){var g=String(q.get('g')||'').split('.').map(Number);if(g.length===nStops()-1&&g.length>1&&g.every(function(x){return x>=300&&x<=20000;}))P.gaps=g.map(function(x){return x/1000;});})();
if(/^건물 (실내|외부)$/.test(q.get('place')||''))P.place=q.get('place');
if(/^(이미 뚫려 있음|아직 안 뚫음 \(뚫어야 함\)|공사 중)$/.test(q.get('hole')||''))P.hole=q.get('hole');
if(q.get('cargo')){P.cargo=q.get('cargo').slice(0,60);cgK=cargoKind(P.cargo);}
String(q.get('t')||'').split('.').forEach(function(k){if(SHK.indexOf(k)>=0)TCH[k]=1;});
var FROM=q.get('from')==='form'?readForm():null;
if(q.get('ex')||FROM)ex=true,stage.classList.add('ex');
$('wm').src=LOGO.src;
setTool(tool);
resize();build();setTheme(!/light=1/.test(location.search));syncSpec();syncUI();
if(FROM){U3('ex');say(FROM.no.length?'3D로 똑같이 그릴 수 없는 것이 있습니다':'적으신 사양 '+FROM.n+'가지로 그렸습니다',FROM.no.length?FROM.no.join(', ')+' — 가장 가까운 모양으로 보여 드립니다. 양식에 적으신 값은 그대로 남습니다.':'안 적으신 것은 기본 모양입니다. 다 보신 뒤 「이 사양으로 견적 문의」를 누르면 양식으로 돌아갑니다.',FROM.no.length>0);
 if(window.innerWidth<=900)setTimeout(function(){cv.scrollIntoView({block:'center'});},60);}
if(FROM)tuFirst();
if(!(LOGO.complete&&LOGO.naturalWidth))LOGO.addEventListener('load',function(){rebuild();});   // 로고를 다 읽으면 표지·상자·조끼·간판에 찍음
window.__state=function(){return {stepGap:D.stepGap,tut:TU?TU.i:-1,bon:D.bon?[D.bon.r.f,D.bon.wh,+D.bon.p.toFixed(2)]:null,mv:MN.mv,nc:stage.classList.contains('nc'),hand:G.hand,To:+G.To.toFixed(2),Tc:+G.Tc.toFixed(2),band:D.band,sp:D.wkS.root.visible,up:$('m-up').textContent,dn:$('m-dn').textContent,blk:BLK,demo:DM?DM.k:null,demoT:DM?+DM.t.toFixed(2):0,carY:+(D.car.position.y-SILL).toFixed(3),lims:D.lims.map(function(l){return [l.k,+l.v.toFixed(2),+l.y.toFixed(3)];}),slp:G.slp,tops:D.tops.map(function(t){return [+t.position.x.toFixed(3),+t.position.y.toFixed(3),+t.position.z.toFixed(3),+t.rotation.y.toFixed(3)];}),MH:G.MH,buf:[+D.buf.position.x.toFixed(3),+D.buf.position.y.toFixed(3),+D.buf.position.z.toFixed(3)],blkth:D.blk.map(function(b){return +b.g.rotation.y.toFixed(2);}),cf:+CF.toFixed(2),sills:D.sills,panel:{x:+D.panel.position.x.toFixed(3),z:+D.panel.position.z.toFixed(3),ry:+D.panel.rotation.y.toFixed(3)},ms:G.ms.map(function(M){return [+M.x.toFixed(3),+M.z.toFixed(3),+M.ry.toFixed(2)];}),hx:+G.hx.toFixed(3),cX:+G.cX.toFixed(3),cZ:+G.cZ.toFixed(3),df:D.doors.map(function(r){return r.f+':'+Math.round(r.face.ry*57.3);}),lim:D.doors[0].lim,door:P.door,cdoor:P.cdoor,cd:G.cd,hz:G.hz,HH:G.HH,zoomK:zoomK,mode:mode,th:des.th,ph:des.ph,r:des.r,tx:des.tx,ty:des.ty,tz:des.tz,unit:{x:+D.unit.position.x.toFixed(2),z:+D.unit.position.z.toFixed(2)},mw:G.mw,cg:G.cg,
 W:P.W,D:P.D,CH:P.CH,ST:total(),N:G.N,FY:G.FY.map(function(y){return +y.toFixed(3);}),FS:G.FS,sv:G.sv,tf:G.tf,gaps:P.gaps.slice(),place:G.place,hole:G.hole,plc:D.plc,kind:G.kind,sdoor:D.doors.map(function(r){return r.f;}),pit:P.pit,PIT:G.PIT,sill:SILL,dir:P.dir,one:G.one,cap:P.cap,stops:P.stops,fit:G.fit,tool:tool,rate:rate,paused:paused,T:+T.toFixed(2),TOT:+TOT.toFixed(1),name:phEl.textContent,
 man:MN.on,mcar:+(MN.y/G.ST).toFixed(3),my:+MN.y.toFixed(3),mfl:flAt(),md:MN.d.concat(MN.s),mes:MN.es,mover:MN.over,wk:WK.map(function(w){return {on:w.on?1:0,shake:w.shake>0?1:0,wave:w.wave>0?1:0};}),doors:D.doors.length,cdr:D.cdr.length,logo:!!(LOGO.complete&&LOGO.naturalWidth),
 lat:D.doors[0].leaves&&D.doors[0].leaves[1].lat?+D.doors[0].leaves[1].lat.rotation.z.toFixed(2):null};};
// 시험용: 작업자마다 자리·손과 잡는 자리 사이 거리·트럭 화물 자리
window.__leaf=function(){var L=[];D.doors.forEach(function(r){if(r.leaves)r.leaves.forEach(function(l){L.push({f:r.f,v:l.L.rotation.y});});else L.push({f:r.f,v:r.cu?r.cu.scale.y:r.pan[0].position.y,auto:!!r.pan});});var near=0;G.CY.forEach(function(c,f){if(Math.abs(c+SILL-D.car.position.y)<Math.abs(G.CY[near]+SILL-D.car.position.y))near=f;});D.cdr.forEach(function(h){if(h.leaves)h.leaves.forEach(function(l){L.push({f:near,v:l.L.rotation.y});});else L.push({f:near,v:h.cu?h.cu.scale.y:h.pan[0].position.y,auto:!!h.pan});});return L;};
window.__hose=function(){return D.hl.map(function(l){return {w:l.w,p:l.p.map(function(q){return [q.x,q.y,q.z];})};});};window.__unit=function(x,z){D.unit.position.set(x,0,z);hoses();};
window.__at=function(t){T=t;apply(stateAt(t),t);};
window.__crew=function(){return G.sv.map(function(f){var R=D.wk[f],p=R.root.position,o=DP,gl=R.arm.map(function(A){A.el.updateWorldMatrix(true,false);return new THREE.Vector3(0,-.27,0).applyMatrix4(A.el.matrixWorld);}),k=D.trk[f].root.position;return {f:f,x:+p.x.toFixed(4),y:+p.y.toFixed(4),z:+p.z.toFixed(4),th:+R.root.rotation.y.toFixed(3),miss:R.gp?R.gp.map(function(g,i){return g&&R.gw[i]>.99?+gl[i].distanceTo(g).toFixed(3):0;}):[0,0],w:R.gw||[0,0],kx:+k.x.toFixed(3),kz:+k.z.toFixed(3),vis:R.root.visible,by:+R.body.position.y.toFixed(3),ln:+R.body.rotation.x.toFixed(3),el:R.arm.map(function(A){return A.el.getWorldPosition(new THREE.Vector3()).toArray();})};});};
window.__proj=function(k){var p=new THREE.Vector3(),m;if(k==='unit'||k==='panel'){var o=k==='unit'?D.unit:D.panel;p.set(o.position.x,.5,o.position.z);}else if((m=/^stn([0-7])$/.exec(k)))D.stn[+m[1]].getWorldPosition(p);else if((m=/^wk([0-7])$/.exec(k))){p.copy(D.wk[+m[1]].root.position);p.y+=1.1;}else if(k==='car')p.set(0,D.car.position.y+1,0);
 if(Array.isArray(k))p.set(k[0],k[1],k[2]);p.project(camera);var r=cv.getBoundingClientRect();return {x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height};};
window.__play=function(k,a,t){playM(k,k==='door'||k==='lock'||k==='dsw'||k==='horn'?D.doors[a||0]:k==='cdoor'?D.cdr[a||0]:a);if(DM&&t!=null){DM.t=t-1;step(1);if(DM){DM.t=t-1;step(1);}}};
window.__pick=function(x,y){var h=pickX({clientX:x,clientY:y});return h&&h.k?[h.k.n,h.k.m||'']:null;};
window.__pk=function(){return D.pk.map(function(q){var p=wp(q.o);return {n:q.n,m:q.m,x:p.x,y:p.y,z:p.z};});};
window.__plan=function(){return 'TOT '+TOT.toFixed(1)+'\n'+PH.map(function(p,i){return i+' '+p.t0.toFixed(1)+' +'+p.d.toFixed(1)+' '+p.n+' ['+p.cam+']';}).join('\n');};
window.__info=function(){var n=0;root.traverse(function(o){if(o.isMesh)n++;});return {meshes:n,calls:renderer.info.render.calls,tris:renderer.info.render.triangles};};
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){paused=true;pp.textContent='재생';}
if(q.get('man'))setMan(true);
var last=performance.now();
function adv(dt){var stop=!DM&&blockedNow();BLK=stop&&!(drag&&drag.key==='unit');   // 끄는 동안에는 시간만 멈추고, 놓은 뒤에 어리둥절
 CF=clamp(CF+(BLK?3:-4)*dt,0,1);
 if(BLK){blkT-=dt;if(blkT<=0){blkT=9;say('짐을 실을 수가 없어요…','유압 유니트(모터)가 문 앞을 막고 있습니다. 옆으로 끌어서 옮겨 주세요.',1);}}
 else{if(blkT<9&&CF>.5&&!unitInWay()){WK[0].wave=1.7;say('고맙습니다!','길이 열려 다시 짐을 옮깁니다.');}blkT=0;}
 if(!MN.on&&!DM&&!paused&&!wkOn()&&!stop)T+=dt*rate;step(dt);}
var blkT=0;
function frame(now){var dt=clamp((now-last)/1000,0,.05);last=now;RT+=dt;
 WK.forEach(function(w){if(w.wave>0)w.wave-=dt;if(!w.on)return;if(w.drag)return;if(w.shake>0)w.shake-=dt;else{w.ret-=dt*1.5;if(w.ret<=0)w.on=0;}});   // 사람을 옮기는 동안·제자리로 돌아가는 동안에는 시간이 멈춤
 adv(dt);if(!window.__stop)requestAnimationFrame(frame);}
window.__shot=function(t,o){o=o||{};T=t;if(o.mode){if(o.mode==='auto'){mode='auto';focus=-1;}else setMode(o.mode);}if(o.focus!=null)setFocus(o.focus);if(o.pins!=null){pinsOn=o.pins;syncUI();}if(o.mesh!=null)setMesh(o.mesh);if(o.tool)tool=o.tool;if(o.th!=null){mode='free';zoomK=1;des.th=o.th;if(o.ph)des.ph=o.ph;if(o.r)des.r=o.r;if(o.tx!=null){des.tx=o.tx;des.ty=o.ty;des.tz=o.tz;}}
 var s=MN.on?manState(0):stateAt(T);apply(s,T);if(mode==='auto')des=autoCam(s);step(1);step(1);};
window.__tick=function(dt,n){for(var i=0;i<(n||1);i++){RT+=dt;WK.forEach(function(w){if(w.wave>0)w.wave-=dt;if(!w.on||w.drag)return;if(w.shake>0)w.shake-=dt;else{w.ret-=dt*1.5;if(w.ret<=0)w.on=0;}});adv(dt);}};   // 시험용: 그리기 고리를 세운 채(__stop) 시간을 손으로 넘김
requestAnimationFrame(frame);
})();

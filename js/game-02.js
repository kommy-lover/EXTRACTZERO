'use strict';
/* ============ AUDIO ============ */
var AC=null,noiseBuf=null;
/* ===== 설정(소리 3종 분리 · 사거리 표시 5종) — SAVE.set 에 저장 ===== */
var SET=(function(){
  var o={snd:{all:1,gun:1,fx:1,gv:100,fv:100},rng:{me:0,foe:0,knife:0,foeM:0,noise:0,snd:0},scr:{dark:0}},sv=SAVE.set;
  if(sv&&typeof sv==='object')['snd','rng','scr'].forEach(function(g){if(sv[g]&&typeof sv[g]==='object')Object.keys(o[g]).forEach(function(k){if(typeof sv[g][k]==='number')o[g][k]=sv[g][k]})});
  return o;
})();
function saveSet(){SAVE.set=SET;persist()}
function actx(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();var n=AC.sampleRate*0.4,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;noiseBuf=b}catch(e){AC=null}}return AC}
function sfxShot(freq,len,vol){
  vol*=SET.snd.gv/100;var a=(SET.snd.all&&SET.snd.gun&&vol>0.02)?actx():null;if(!a)return;
  try{var s=a.createBufferSource();s.buffer=noiseBuf;var f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;var g=a.createGain();var t=a.currentTime;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+len);s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);s.stop(t+len+0.02)}catch(e){}
}
function sfxTick(freq,len,vol,type){
  vol*=SET.snd.fv/100;var a=(SET.snd.all&&SET.snd.fx&&vol>0.002)?actx():null;if(!a)return;
  try{var o=a.createOscillator();o.type=type||'square';o.frequency.value=freq;var g=a.createGain();var t=a.currentTime;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+len);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len+0.02)}catch(e){}
}
function sfxWeapon(id,vol){var d=WEAP[id];if(d.snd)sfxShot(d.snd[0],d.snd[1],vol);else if(id==='shot')sfxShot(900,.22,vol);else if(id==='ar')sfxShot(2200,.09,vol);else if(id==='deagle')sfxShot(1500,.17,vol);else sfxShot(1300,.14,vol)}

/* ============ WORLD / STATE ============ */
var cv=$('cv'),ctx=cv.getContext('2d'),mmc=$('mm'),mctx=mmc.getContext('2d');
(function(){var ft=ctx.fillText;ctx.fillText=function(t,x,y,mw){
  if(!TI.on||state!=='raid'){return ft.call(this,t,x,y,mw)}
  var f=this.font,m=/(\d+(?:\.\d+)?)px/.exec(f);
  if(m){var sz=parseFloat(m[1]),on=sz*SC;
    if(on<13){var k=Math.min(2,13/on);this.font=f.replace(m[0],(sz*k).toFixed(1)+'px');ft.call(this,t,x,y,mw);this.font=f;return}}
  return ft.call(this,t,x,y,mw)}})();
var CW=800,CH=600,DPR=1,SC=1,BASE=1,ZM=1;ZM=clamp(+SAVE.zoom||1,.25,1.8);
var state='menu',paused=false,sneakOn=false;
var R=null,P=null,solids=[],floors=[],blds=[],conts=[],scavs=[],bullets=[],parts=[],floaters=[],ghosts=[],decals=[],patches=[],tufts=[],wps=[],spawns=[],extracts=[],reserved=[],prints=[],alarms=[];
var cam={x:0,y:0},shake=0,mmStatic=null,lootC=null;
var keys={},mouse={x:400,y:300,wx:0,wy:0,down:false,press:false};
var TI={on:!!SAVE.touch,moveId:null,aimId:null,mx:0,my:0,sprint:false,aim:0,aimDist:300,fireQ:false,fire:false,cmd:false,pd:0,pr:false,vis:null,sk:''};

/* ===== v233 GFX: 60fps 고정 + 60fps가 유지되는 한 최대 화질(자동) ===== */
var GFX={q:4,max:4,hud:true,ema:16.7,work:6,okT:0,badT:0,lastChange:0,lastUp:0,cap:4,capUntil:0,nextT:0,lastTs:0};
var FRAME_MS=1000/60;
/* 자동 화질(60fps 유지): 끄면 화질이 고정돼 쉐이더가 중간에 빠지지 않는다 (대신 프레임은 떨어질 수 있음) */
GFX.auto=true;
try{if(LS.getItem('xz.gfxauto')==='0'){GFX.auto=false;var _mq=parseInt(LS.getItem('xz.gfxq'),10);GFX.q=_mq>=1&&_mq<=GFX.max?_mq:2}}catch(e){}
function gfxAutoToggle(){GFX.auto=!GFX.auto;try{LS.setItem('xz.gfxauto',GFX.auto?'1':'0');LS.setItem('xz.gfxq',String(Math.max(1,GFX.q)))}catch(e){}if(!GFX.auto&&GFX.q<1)gfxSet(1)}
function gfxManual(){var q=GFX.q+1;if(q>GFX.max)q=1;gfxSet(q);try{LS.setItem('xz.gfxq',String(q))}catch(e){}}
/* 입체 효과(음영·볼록한 테두리·드롭 섀도) 켜고 끄기. 끄면 그리는 품질만 평면으로, 해상도는 그대로 */
try{if(LS.getItem('xz.flat')==='1')GFX.flat=true}catch(e){}
function vq(){return GFX.flat?0:GFX.q}
function flatToggle(){GFX.flat=!GFX.flat;try{LS.setItem('xz.flat',GFX.flat?'1':'0')}catch(e){}if(state==='raid')toast(GFX.flat?'입체 효과 꺼짐 (F7)':'입체 효과 켜짐 (F7)')}
window.addEventListener('keydown',function(e){if(e.code==='F7'){e.preventDefault();if(!e.repeat)flatToggle()}});
try{if(LS.getItem('xz.gfxhud')==='0')GFX.hud=false}catch(e){}
function gfxDPR(){var d=window.devicePixelRatio||1,q=GFX.q;
  return q<=0?Math.max(.75,Math.min(1,d)*.75):q===1?Math.min(1.25,d):q===2?Math.min(2,d):q===3?Math.min(2,Math.max(d,1.5)):Math.min(2.5,Math.max(d*1.25,1.75))}
function gfxSet(q){q=Math.max(0,Math.min(GFX.max,q));if(q===GFX.q)return;GFX.q=q;GFX.lastChange=performance.now();GFX.okT=0;GFX.badT=0;try{resize()}catch(e){}}
function gfxTick(delta,work){
  if(!GFX.auto||!(delta>0)||delta>120)return;
  GFX.ema+=(delta-GFX.ema)*.08;GFX.work+=(work-GFX.work)*.08;
  var now=performance.now();
  if(now-GFX.lastChange<900)return;
  if(GFX.ema>19.5){GFX.badT+=delta;GFX.okT=0}
  else if(GFX.ema<17.6&&GFX.work<12){GFX.okT+=delta;GFX.badT=Math.max(0,GFX.badT-delta)}
  else GFX.okT*=.98;
  if(GFX.badT>600&&GFX.q>0){
    if(now-GFX.lastUp<8000){GFX.cap=GFX.q-1;GFX.capUntil=now+60000}
    gfxSet(GFX.q-1);return}
  var cap=now<GFX.capUntil?GFX.cap:GFX.max;
  if(GFX.okT>4000&&GFX.q<cap){GFX.lastUp=now;gfxSet(GFX.q+1)}
}
window.addEventListener('keydown',function(e){if(e.code==='F9'){GFX.hud=!GFX.hud;try{LS.setItem('xz.gfxhud',GFX.hud?'1':'0')}catch(_){}e.preventDefault()}});
function gfxHudDraw(){
  if(!GFX.hud||state!=='raid')return;
  ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.setLineDash([]);
  ctx.font='700 10px "JetBrains Mono",monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  var fp=Math.min(60,Math.round(1000/Math.max(1,GFX.ema))),tx='GFX '+(GFX.q+1)+'/'+(GFX.max+1)+' · '+fp+'fps';
  ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(6,CH-20,ctx.measureText(tx).width+10,15);
  ctx.fillStyle=GFX.q>=GFX.max?'rgba(143,214,143,.9)':'rgba(232,163,58,.9)';ctx.fillText(tx,11,CH-9);
  ctx.restore();
}
var _shc={};
function shade(c,k){
  var key=c+'|'+k,r=_shc[key];if(r)return r;
  var rr,gg,bb,m;
  if(c.charAt(0)==='#'){var h=c.slice(1);if(h.length===3)h=h.charAt(0)+h.charAt(0)+h.charAt(1)+h.charAt(1)+h.charAt(2)+h.charAt(2);var p=parseInt(h.slice(0,6),16);rr=(p>>16)&255;gg=(p>>8)&255;bb=p&255}
  else{m=c.match(/\d+(\.\d+)?/g);if(!m||m.length<3)return c;rr=+m[0];gg=+m[1];bb=+m[2]}
  var t=k<0?0:255,a=Math.abs(k);
  rr=Math.round(rr+(t-rr)*a);gg=Math.round(gg+(t-gg)*a);bb=Math.round(bb+(t-bb)*a);
  r='rgb('+rr+','+gg+','+bb+')';_shc[key]=r;return r;
}
/* 쓰러진(누운) 사람 몸 — 현재 변환(위치·회전)이 이미 적용된 상태에서 원점에 그린다 */
function lyingBody(body,head,blood){
  if(vq()<2){ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,0,15,9,0,0,TAU);ctx.fill();ctx.fillStyle=head;ctx.beginPath();ctx.arc(10,0,6,0,TAU);ctx.fill();return}
  if(blood){ctx.fillStyle='rgba(95,12,10,.38)';ctx.beginPath();ctx.ellipse(-2,2,20,13,0,0,TAU);ctx.fill()}
  ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();ctx.ellipse(2.5,3.5,16.5,10.5,0,0,TAU);ctx.fill();
  ctx.lineCap='round';
  ctx.strokeStyle=shade(body,-.38);ctx.lineWidth=4.6;ctx.beginPath();ctx.moveTo(-9,-3);ctx.lineTo(-19,-5.5);ctx.moveTo(-9,3);ctx.lineTo(-18,6.5);ctx.stroke();
  ctx.strokeStyle=shade(body,-.22);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(4,-8);ctx.lineTo(13,-12.5);ctx.moveTo(4,8);ctx.lineTo(12,12.5);ctx.stroke();
  var g=ctx.createRadialGradient(-3,-3,1,0,0,16);g.addColorStop(0,shade(body,.22));g.addColorStop(.62,body);g.addColorStop(1,shade(body,-.32));
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,15,9,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.3;ctx.stroke();
  var hg=ctx.createRadialGradient(8.4,-1.8,.8,10,0,7);hg.addColorStop(0,shade(head,.32));hg.addColorStop(1,shade(head,-.28));
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(10,0,6,0,TAU);ctx.fill();ctx.stroke();
}
function gloss(x,y,r){if(vq()<2)return;var g=ctx.createRadialGradient(x-r*.3,y-r*.35,0,x-r*.3,y-r*.35,r*.75);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
function solidBevel(r){
  var w=r.w,h=r.h,b=Math.min(4,w/3,h/3);if(b<1.2)return;
  ctx.fillStyle='rgba(255,255,255,.13)';ctx.fillRect(r.x+2,r.y+2,w-4,b);ctx.fillRect(r.x+2,r.y+2+b,b*.8,h-4-2*b);
  ctx.fillStyle='rgba(0,0,0,.24)';ctx.fillRect(r.x+2,r.y+h-2-b,w-4,b);ctx.fillRect(r.x+w-2-b*.8,r.y+2+b,b*.8,h-4-2*b);
}
function gfxShadowRects(vx,vy,vw,vh,off,infl,alpha){
  ctx.fillStyle='rgba(0,0,0,'+alpha+')';ctx.beginPath();
  for(var i=0;i<solids.length;i++){var r=solids[i],k=r.kind;
    if(k==='river'||k==='water'||k==='silo2'||k==='silo'||k==='stack'||k==='furn'||r.rock)continue;
    if(r.x>vx+vw||r.x+r.w<vx||r.y>vy+vh||r.y+r.h<vy)continue;
    ctx.rect(r.x+off-infl,r.y+off*1.15-infl,r.w+infl*2,r.h+infl*2)}
  ctx.fill();
}
function gfxVignette(){
  var q=GFX.q;if(q<2)return;
  var g=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.36,CW/2,CH/2,Math.max(CW,CH)*.78);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(q>=3?.42:.3)+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,CW,CH);
}

function resize(){
  var ih=window.innerHeight||document.documentElement.clientHeight||0;
  if(ih>0){$('stage').style.height=ih+'px';document.body.style.height=ih+'px'}
  var r=$('stage').getBoundingClientRect();
  DPR=Math.min(gfxDPR(),1.5);
  CW=Math.max(300,r.width);CH=Math.max(300,r.height);
  cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);
  BASE=clamp(Math.min(CW,CH)/(TI.on?640:820),TI.on?.75:.62,1.25);SC=BASE*ZM;
}

/* ---- geometry ---- */
function rayRect(ox,oy,dx,dy,r,maxT){
  if(r.svc&&ox>r.x&&ox<r.x+r.w&&oy>r.y&&oy<r.y+r.h)return Infinity;
  var tmin=0,tmax=maxT,t1,t2,t,inv;
  if(dx!==0){inv=1/dx;t1=(r.x-ox)*inv;t2=(r.x+r.w-ox)*inv;if(t1>t2){t=t1;t1=t2;t2=t}if(t1>tmin)tmin=t1;if(t2<tmax)tmax=t2;if(tmin>tmax)return Infinity}
  else if(ox<r.x||ox>r.x+r.w)return Infinity;
  if(dy!==0){inv=1/dy;t1=(r.y-oy)*inv;t2=(r.y+r.h-oy)*inv;if(t1>t2){t=t1;t1=t2;t2=t}if(t1>tmin)tmin=t1;if(t2<tmax)tmax=t2;if(tmin>tmax)return Infinity}
  else if(oy<r.y||oy>r.y+r.h)return Infinity;
  return tmin;
}
function rayCircle(ox,oy,dx,dy,cx,cy,rad,maxT){
  var fx=ox-cx,fy=oy-cy,b=fx*dx+fy*dy,c=fx*fx+fy*fy-rad*rad;
  if(c>0&&b>0)return Infinity;
  var disc=b*b-c;if(disc<0)return Infinity;
  var t=-b-Math.sqrt(disc);if(t<0)t=0;return t<=maxT?t:Infinity;
}
function los(x1,y1,x2,y2,list){
  var dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);if(len<1)return true;
  var ux=dx/len,uy=dy/len,minx=Math.min(x1,x2),maxx=Math.max(x1,x2),miny=Math.min(y1,y2),maxy=Math.max(y1,y2);
  list=list||solids;
  for(var i=0;i<list.length;i++){var r=list[i];
    if(r.riv||r.x>maxx||r.x+r.w<minx||r.y>maxy||r.y+r.h<miny)continue;
    if(rayRect(x1,y1,ux,uy,r,len)<len)return false}
  return true;
}
function inHatch(){for(var i=0;i<R.hatches.length;i++){var h=R.hatches[i];if(P.x>h.x&&P.x<h.x+h.w&&P.y>h.y&&P.y<h.y+h.h)return true}return false}
function resolveEnt(e){
  for(var i=0;i<solids.length;i++){var r=solids[i];
    if(r.svc&&e===P)continue;
    if(e.x+e.r<r.x||e.x-e.r>r.x+r.w||e.y+e.r<r.y||e.y-e.r>r.y+r.h)continue;
    var cx=clamp(e.x,r.x,r.x+r.w),cy=clamp(e.y,r.y,r.y+r.h),dx=e.x-cx,dy=e.y-cy,d2=dx*dx+dy*dy;
    if(d2<e.r*e.r){
      if(d2>0.0001){var d=Math.sqrt(d2),p=(e.r-d)/d;e.x+=dx*p;e.y+=dy*p}
      else{var l=e.x-r.x,rr=r.x+r.w-e.x,t=e.y-r.y,b=r.y+r.h-e.y,m=Math.min(l,rr,t,b);
        if(m===l)e.x=r.x-e.r;else if(m===rr)e.x=r.x+r.w+e.r;else if(m===t)e.y=r.y-e.r;else e.y=r.y+r.h+e.r}
    }
  }
  e.x=clamp(e.x,e.r+4,W-e.r-4);e.y=clamp(e.y,e.r+4,H-e.r-4);
}
function moveEnt(e,dx,dy){e.x+=dx;resolveEnt(e);e.y+=dy;resolveEnt(e)}
function rectsOverlap(a,b,m){m=m||0;return a.x<b.x+b.w+m&&a.x+a.w>b.x-m&&a.y<b.y+b.h+m&&a.y+a.h>b.y-m}
function nearReserved(rc,extra){
  for(var i=0;i<reserved.length;i++){var z=reserved[i],cx=clamp(z.x,rc.x,rc.x+rc.w),cy=clamp(z.y,rc.y,rc.y+rc.h);
    if(dist(cx,cy,z.x,z.y)<z.r+(extra||0))return true}
  return false;
}
function pointFree(x,y,m){var pr0=R&&R.pickRoom;if(pr0&&x>pr0.x-m&&x<pr0.x+pr0.w+m&&y>pr0.y-m&&y<pr0.y+pr0.h+m)return false;
  var rc={x:x-m,y:y-m,w:m*2,h:m*2};
  for(var i=0;i<solids.length;i++)if(rectsOverlap(rc,solids[i],0))return false;
  return true;
}

/* ---- map generation ---- */
/* ===== 지형 맵(구조 작전지): 위성 지도(1000×533) 기준 이미지 좌표 × TK = 월드 좌표 ===== */
var TK=12.5,T_CS=80; /* 지도 이미지 1176×828 기준 */
var T_POLY=[[0,455],[0,125],[205,2],[245,2],[860,6],[1010,60],[1130,150],[1176,200],[1176,828],[340,828],[330,740],[305,665],[230,585],[110,515]];
var T_LAKE=[412,228,30,38]; /* 중심x,중심y,반경x,반경y */
var T_RIVER=[[405,260],[392,300],[378,340],[368,390],[368,430],[372,470],[362,530],[372,590],[380,660],[386,740],[388,828]];
var T_BRIDGE=[[372,428],[372,462],[372,592]];
var T_ROCKS=[[[470,335],[540,305],[630,315],[640,380],[625,450],[560,490],[490,470],[455,405]],[[935,215],[985,185],[1020,210],[1015,330],[1000,420],[955,430],[930,320]]];
var T_COMP=[[170,245,165,175,'시멘트 공장','b'],[575,100,165,135,'행정 구역','b'],[755,185,140,115,'행정 동관','b'],[445,60,90,110,'북부 창고','b'],[680,345,125,185,'메인 변전소','b'],[585,545,65,50,'소형 변전소','b'],[980,570,125,170,'방문자 센터','b'],[85,85,110,50,'파이프 구역',''],[200,75,170,95,'캠프','']]; /* 'b' = 큰 건물 한 채, '' = 이름표만 있는 열린 구역 */
var T_SPAWN=[[560,770],[1110,420],[60,320],[820,640]];
var T_EXT=[[1000,100,'댐 정상'],[425,730,'강변'],[40,400,'서쪽 터널'],[1130,480,'동쪽 터널'],[515,255,'헬기장'],[735,570,'산업용 엘리베이터']];
function tPip(x,y){return tPipP(x,y,T_POLY)}
function tPipP(x,y,p){var ins=false;for(var i=0,j=p.length-1;i<p.length;j=i++){if(((p[i][1]>y)!==(p[j][1]>y))&&(x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]))ins=!ins}return ins}
function tSegDist(x,y,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?clamp(((x-a[0])*dx+(y-a[1])*dy)/l,0,1):0;return Math.hypot(x-(a[0]+dx*t),y-(a[1]+dy*t))}
/* 0=통행 가능 · 1=절벽/바깥 · 2=강 */
function tCell(wx,wy){
  var x=wx/TK,y=wy/TK;
  if(!tPip(x,y))return 1;
  for(var ri2=0;ri2<T_ROCKS.length;ri2++)if(tPipP(x,y,T_ROCKS[ri2]))return 1;
  var LK=T_LAKE;if(Math.pow((x-LK[0])/LK[2],2)+Math.pow((y-LK[1])/LK[3],2)<1)return 2;
  var d=1e9;for(var i=0;i<T_RIVER.length-1;i++)d=Math.min(d,tSegDist(x,y,T_RIVER[i],T_RIVER[i+1]));
  if(d<14){for(var b=0;b<T_BRIDGE.length;b++)if(Math.abs(y-T_BRIDGE[b][1])<9)return 0;return 2}
  return 0;
}
function setupTerrain(){
  var sp=T_SPAWN.map(function(p){return {x:p[0]*TK,y:p[1]*TK}});
  spawns=sp;R.spIdx=ri(0,sp.length-1);
  var s0=sp[R.spIdx],cand=T_EXT.map(function(p){return {x:p[0]*TK,y:p[1]*TK,nm:p[2]}}).filter(function(e){return dist(e.x,e.y,s0.x,s0.y)>3800}).xzShuf(),ex=[];
  cand.forEach(function(e){if(ex.length<3&&ex.every(function(o){return dist(o.x,o.y,e.x,e.y)>3000}))ex.push(e)});
  var k=0;while(ex.length<3&&k<cand.length){if(ex.indexOf(cand[k])<0)ex.push(cand[k]);k++}
  extracts=ex.map(function(e,i){return {x:e.x,y:e.y,r:80,id:e.nm,sid:'ABC'[i]}});
  reserved=[];
  spawns.forEach(function(s){reserved.push({x:s.x,y:s.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
}
function buildTerrain(t){
  var cs=T_CS,nx=Math.ceil(W/cs),ny=Math.ceil(H/cs),type=new Uint8Array(nx*ny),x,y;
  for(y=0;y<ny;y++)for(x=0;x<nx;x++)type[y*nx+x]=tCell((x+.5)*cs,(y+.5)*cs);
  [1,2].forEach(function(tp){
    var act={};
    for(y=0;y<=ny;y++){
      var cur={};
      if(y<ny){x=0;while(x<nx){
        if(type[y*nx+x]!==tp){x++;continue}
        var x0=x;while(x<nx&&type[y*nx+x]===tp)x++;
        var key=x0+':'+x;
        if(act[key]){act[key].h+=cs;cur[key]=act[key]}
        else{var rc=tp===1?{x:x0*cs,y:y*cs,w:(x-x0)*cs,h:cs,rock:true}:{x:x0*cs,y:y*cs,w:(x-x0)*cs,h:cs,kind:'river',riv:true};solids.push(rc);cur[key]=rc}
      }}
      act=cur;
    }
  });
  T_BRIDGE.forEach(function(b){floors.push({x:b[0]*TK-300,y:(b[1]-9)*TK,w:600,h:18*TK,col:'#5b4f3a'})});
  var rocks=solids.filter(function(s){return s.rock||s.riv});
  /* 시설 단지: 포장 부지 위에 건물을 흩뿌린다 */
  R.comps=T_COMP.map(function(c){return {x:(c[0]+c[2]/2)*TK,y:c[1]*TK-20,n:c[4]}});
  T_COMP.forEach(function(c){
    if(c[5]!=='b')return;
    var cx=c[0]*TK,cy=c[1]*TK,cw=c[2]*TK,ch=c[3]*TK;
    floors.push({x:cx-60,y:cy-60,w:cw+120,h:ch+120,col:'#2f332b'}); /* 건물 둘레 포장 */
    makeBuilding(cx,cy,cw,ch,t);
  });
}
/* ============ 교도소 폭동 ============ */
/* 맵 전체가 교도소 건물: 구획 4동(A~D) + 십자형 중앙 홀 + 소장실. 경비(g)와 죄수(p)는 서로 적대 */
var PR_HATCH_SLOW=.22,PR_GRACE=12,PR_FAR=1350,PR_BW=1150,PR_BH=620,PR_N=6,PR_WT=28,CTL_HOLD=6,PR_SS=.35;
var PR_BOSS={n:150000,c:400000,t:900000},PR_SAFE={n:200000,c:550000,t:1300000};
function inBlock(x,y,m){if(!R.prison)return false;var o=R.prison.office;if(o&&x>o.x-m&&x<o.x+o.w+m&&y>o.y-m&&y<o.y+o.h+m)return true;return R.prison.blocks.some(function(b){return x>b.x-m&&x<b.x+b.w+m&&y>b.y-m&&y<b.y+b.h+m})}
function setupPrison(){
  R.prison={blocks:[],cells:[],n:0,t:0,riots:0,nextRiot:rnd(40,55),pings:[],office:null};R.svc=[];R.hatches=[];R.comps=[];
  var o=PR_WT,rx=W-o-PR_BW,by2=H-o-PR_BH;
  floors.push({x:0,y:0,w:W,h:H,col:'#2e2f2b'});
  solids.push({x:0,y:0,w:W,h:o},{x:0,y:H-o,w:W,h:o},{x:0,y:o,w:o,h:H-2*o},{x:W-o,y:o,w:o,h:H-2*o});
  buildBlock(o,o,'A','r',true);buildBlock(rx,o,'B','l',true);buildBlock(o,by2,'C','r',false);buildBlock(rx,by2,'D','l',false);
  buildOffice();
  [[W/2,300],[W/2,H-300],[560,H/2],[W-560,H/2],[W/2-300,H/2],[W/2+300,H/2],[W/2-180,H/2-340],[W/2+180,H/2+340],[W/2-180,H/2+340],[W/2+180,H/2-340]].forEach(function(q){wps.push({x:q[0],y:q[1]})});
  placePrisonCover();placePrisonLoot();
}
/* 구획 한 동: 위·아래 감방 줄 사이에 복도, 출입구는 중앙 홀 쪽 한 곳.
   전기 제어실은 홀을 향한 바깥줄 끝 칸 — 복도 쪽 문 외에 바깥벽에 '정비 출입구'가 있어 복도를 지나지 않고도 들어갈 수 있다 */
function buildBlock(bx,by,nm,side,top){
  var t=16,ct=12,bw=PR_BW,bh=PR_BH,N=PR_N,cw=(bw-2*t)/N,ctlI=side==='r'?0:N-1,ctlR2=top;
  var blk={x:bx,y:by,w:bw,h:bh,name:nm,top:top,cells:[],doors:[],ctl:null};
  R.prison.blocks.push(blk);
  floors.push({x:bx,y:by,w:bw,h:bh,col:'#3a3b38'});
  function wall(x,y,w,h){if(w>0&&h>0)solids.push({x:bx+x,y:by+y,w:w,h:h})}
  var gcx=t+cw*ctlI+cw/2,gg=84;
  function hwall(y,gap){if(gap){wall(0,y,gcx-gg/2,t);wall(gcx+gg/2,y,bw-gcx-gg/2,t)}else wall(0,y,bw,t)}
  hwall(0,!top);hwall(bh-t,top);
  floors.push({x:bx+gcx-gg/2,y:by+(top?bh-t:0),w:gg,h:t,col:'#8a7a30'});
  var hy=by+(top?bh-t:0);solids.push({x:bx+gcx-gg/2,y:hy,w:gg,h:t,svc:true});R.hatches.push({x:bx+gcx-gg/2,y:hy-36,w:gg,h:t+72});
  if(side==='r'){wall(0,t,t,bh-2*t);wall(bw-t,t,t,220);wall(bw-t,372,t,bh-t-372)}
  else{wall(bw-t,t,t,bh-2*t);wall(0,t,t,220);wall(0,372,t,bh-t-372)}
  function row(wy,cy,ch,r2){
    var cur=t,i;
    for(i=0;i<N;i++){
      var x0=t+cw*i,cx=x0+cw/2,isCtl=(r2===ctlR2)&&i===ctlI,gw=isCtl?90:56;
      wall(cur,wy,cx-gw/2-cur,ct);cur=cx+gw/2;
      if(i>0)wall(x0-6,cy,12,ch);
      if(isCtl){
        var ctl={gen:true,ctl:true,blk:blk,name:'전기 제어실 '+nm,x:bx+cx,y:by+(r2?470:130),w:30,h:30,items:[],tier:0,on:false};
        conts.push(ctl);blk.ctl=ctl;
        addContainer(bx+cx-50,r2?by+bh-t-24:by+t+24,3);conts[conts.length-1].name='제어실 보관함';
      }else{
        var dr={x:bx+cx-28,y:by+wy,w:56,h:ct,kind:'lock',vid:'감방'};
        var ce={x:bx+x0+6,y:by+cy,w:cw-12,h:ch,blk:blk,locked:true,pris:false,door:dr};
        dr.cell=ce;solids.push(dr);blk.doors.push(dr);blk.cells.push(ce);R.prison.cells.push(ce);
        addContainer(bx+cx,r2?by+bh-t-24:by+t+24,wpick([[2,70],[3,30]]));
        conts[conts.length-1].name=pick(['수감자 사물함','수감자 소지품 상자','감방 은닉처']);
      }
    }
    wall(cur,wy,bw-t-cur,ct);
  }
  row(196,t,180,false);row(400,412,192,true);
  [210,580,950].forEach(function(x){solids.push({x:bx+x,y:by+291,w:110,h:26,kind:'barrier'})});
  [150,400,650,900,1000].forEach(function(x){wps.push({x:bx+x,y:by+304})});
  wps.push({x:side==='r'?bx+bw+70:bx-70,y:by+304});
  wps.push({x:bx+gcx,y:top?by+bh+90:by-90});
  [190,480,770,960].forEach(function(x){reserved.push({x:bx+x,y:by+bh/2,r:400})});
  R.comps.push({x:bx+bw/2,y:top?by+bh+50:by-18,n:nm+' 구획'});
}
/* 소장실: 중앙 홀 한가운데의 잠긴 방. 소장이 가진 카드키로 열고, 안에 금고와 보관함이 있다 */
function buildOffice(){
  var t=16,ow=260,oh=220,ox=W/2-ow/2,oy=H/2-oh/2,gx=W/2,gw=92;
  R.prison.office={x:ox,y:oy,w:ow,h:oh};
  reserved.push({x:W/2,y:H/2,r:180});
  floors.push({x:ox,y:oy,w:ow,h:oh,col:'#4a4638'});
  solids.push({x:ox,y:oy,w:ow,h:t},{x:ox,y:oy+t,w:t,h:oh-t},{x:ox+ow-t,y:oy+t,w:t,h:oh-t},{x:ox,y:oy+oh-t,w:ow/2-gw/2,h:t},{x:gx+gw/2,y:oy+oh-t,w:ow/2-gw/2,h:t});
  var rc={x:gx-gw/2,y:oy+oh-t,w:gw,h:t,kind:'lock',vid:'소장실'};solids.push(rc);
  conts.push({lock:true,vid:'소장실',name:'소장실 도어락',x:gx,y:oy+oh+22,w:20,h:20,items:[],tier:0,rect:rc,b:{locked:true,lock:rc}});
  addContainer(ox+ow/2-52,oy+64,3);var sf=conts[conts.length-1];sf.name='소장 금고';
  sf.items.push({k:'val',name:'소장실 금고 비상 자금',r:5,v:Math.round(PR_SAFE[R.mode.id]*rnd(.9,1.1)),n:1});
  addContainer(ox+ow/2+52,oy+64,3);conts[conts.length-1].name='압수품 보관함';
  addContainer(ox+50,oy+138,3);conts[conts.length-1].name='소장 서류함';
  R.comps.push({x:W/2,y:oy-16,n:'소장실'});
}
function placePrisonCover(){
  var n=0,tr=0;
  while(n<Math.round(34*(R.map.mk||1))&&tr++<4000){
    var kind=wpick([['crate',30],['barrier',50],['car',20]]),w,h;
    if(kind==='crate'){w=h=ri(36,64)}
    else if(kind==='barrier'){if(Math.random()<.5){w=ri(100,140);h=26}else{w=26;h=ri(100,140)}}
    else{if(Math.random()<.5){w=96;h=46}else{w=46;h=96}}
    var cx=ri(60,W-60-w),cy=ri(60,H-60-h),cr={x:cx,y:cy,w:w,h:h,kind:kind};
    if(inBlock(cx+w/2,cy+h/2,Math.max(w,h)/2+40))continue;
    if(nearReserved(cr,30))continue;
    if(solids.some(function(q){return rectsOverlap(cr,q,30)}))continue;
    solids.push(cr);n++;
  }
}
function placePrisonLoot(){
  var n=0,tr=0;
  while(n<Math.round(16*(R.map.mk||1))&&tr++<3000){
    var ox=rnd(120,W-120),oy=rnd(120,H-120);
    if(inBlock(ox,oy,30)||nearReserved({x:ox-10,y:oy-10,w:20,h:20},10)||!pointFree(ox,oy,30))continue;
    addContainer(ox,oy,wpick(R.mode.out));conts[conts.length-1].name=pick(['경비 보급함','압수품 상자','비상 장비함']);n++;
  }
}
function hallPoint(){
  for(var i=0;i<40;i++){var x=W/2+rnd(-320,320),y=H/2+rnd(-380,380);if(pointFree(x,y,20)&&!nearReserved({x:x-10,y:y-10,w:20,h:20},0))return {x:x,y:y}}
  return {x:W/2-300,y:H/2};
}
/* 경비: 방어구·체력을 높인 정규 경비. role: patrol / riot(진압대) / warden(소장) */
function mkGuard(x,y,tier,role){
  var wt=clamp(role==='riot'?tier+1:tier,2,5),s=spawnScav(x,y,wt);
  var at=role==='riot'?wt+1:role==='warden'?5:wt;
  s.faction='g';s.cop=true;s.role=role;
  s.armor=mkGear('armor',clamp(at,2,6));s.helmet=mkGear('helmet',clamp(at-1,1,5));
  s.hp=s.maxhp=Math.round(s.maxhp*(role==='riot'?1.6:role==='warden'?2.2:1.3));
  if(role==='warden')s.warden=true;
  s.vis+=40;
  return s;
}
/* 시작 배치: 구획마다 복도 경비, 중앙 홀 경비, 소장, 감방 죄수(총/근접 혼합), 구획마다 수감자 두목 1명 */
function spawnPrisonCast(m){
  var PRs=R.prison,i,tr,per=m.id==='n'?4:m.id==='c'?5:6,hall=m.id==='n'?8:m.id==='c'?10:12;
  PRs.blocks.forEach(function(blk){
    for(var g=0;g<per;g++)for(tr=0;tr<80;tr++){
      var x=blk.x+rnd(110,blk.w-110),y=blk.y+rnd(222,386);
      if(!pointFree(x,y,18)||nearStart(x,y,900))continue;
      scavs.push(mkGuard(x,y,wpick(m.tm[1]),'patrol'));break;
    }
  });
  for(i=0;i<hall;i++){var p=freePoint(PR_FAR);scavs.push(mkGuard(p.x,p.y,wpick(m.tm[1]),'patrol'))}
  for(tr=0;tr<120;tr++){
    var wx=W/2+rnd(-330,330),wy=H/2+rnd(190,340);
    if(!pointFree(wx,wy,20)||nearReserved({x:wx-10,y:wy-10,w:20,h:20},0)||nearStart(wx,wy,PR_FAR))continue;
    scavs.push(mkGuard(wx,wy,m.id==='n'?4:5,'warden'));break;
  }
  function prisoner(ce,pt){
    var ps=spawnScav(ce.x+ce.w/2,ce.y+ce.h/2,pt),ac=clamp(pt+1,2,4);
    ps.helmet=null;ps.armor=null;ps.pris=true;ps.faction='p';ps.cage=ce;ce.pris=true;
    ps.ac=ac;ps.w.mag.cls=ac;ps.hp=ps.maxhp=Math.round(ps.maxhp*1.3);
    if(Math.random()<.45){ps.melee=true;ps.noGun=true;ps.ammo=0;ps.w.mag.n=0;ps.mdmg=18+pt*5;ps.msp=235;ps.vis=380+pt*30}
    return ps;
  }
  PRs.cells.forEach(function(ce){
    if(Math.random()>=.6)return;
    scavs.push(prisoner(ce,clamp(wpick(m.tm[2]),1,4)));
  });
  PRs.blocks.forEach(function(blk){
    var ce=pick(blk.cells);
    scavs=scavs.filter(function(q){return q.cage!==ce});
    var bs=prisoner(ce,m.id==='n'?3:4);
    bs.noGun=false;bs.melee=false;bs.boss=true;ce.boss=true;
    bs.hp=bs.maxhp=Math.round(bs.maxhp*1.7);
    bs.armor=mkGear('armor',m.id==='t'?5:4);bs.helmet=mkGear('helmet',m.id==='t'?4:3);
    bs.vis+=40;
    scavs.push(bs);
  });
}
/* ===== v198: 멀티 감옥·레이드 중 등장 적 공유 =====
   레이드 중에 나올 적(진압대·은행 증원·제단 수호자)은 출격할 때 모든 기기가 같은 순서로 미리 만들어 R.pool(맵 밖)에 두고,
   등장 순간 대표 기기가 정한 위치로 옮긴다(텔레포트). 그래서 번호(sk)가 같아 위치·피해·시체가 공유된다.
   감방 문·제어실·폭동·금고·제단은 일어난 일을 'w' 메시지로 알려 모든 화면에 똑같이 적용한다. 싱글은 예전과 동일 */
function mpOn(){return !!(R&&R.mpAll&&window.MPG)}
function evAuth(){return !mpOn()||MPG.isAuth()}
function mpEv(o){if(mpOn())MPG.world(o)}
/* v257: 투척물 공유. 피해·방해는 적(과 던진 본인), 회복은 본인과 같은 팀만. 보이는 것은 모두에게.
   스캐브 피해는 효과를 처음 만든 기기만 계산한다(rem 이 붙은 받은 효과는 스캐브를 건드리지 않음 → 중복 피해 방지) */
function mpRel(by){return !mpOn()||!by||by===MPG.myId()?'self':MPG.mateId(by)?'mate':'foe'}
function mpBy(by){return by||(mpOn()?MPG.myId():undefined)}
/* 적의 효과로 내가 다침 (방어구 무시, 처치 기록은 던진 사람) */
function foeHurt(by,pd,x,y,label){
  if(state!=='raid'||R.spec||P.downed||!(pd>0))return;
  R.mpHitBy=by;R.mpHitT=R.clock;MPG.hit(by,Math.min(pd,P.hp),false);
  P.hp-=pd;P.hurt=.6;P.hitT=.7;P.hitDir=Math.atan2(P.y-y,P.x-x)+Math.PI;addFloater(P.x,P.y-20,label+' -'+pd,'#ff8a3a');
  if(P.hp<=0){P.hp=0;endRaid('dead')}
}
function flashMe(t,x,y,by){
  if(state!=='raid'||R.spec||mpRel(by)==='mate')return;
  var dp=dist(x,y,P.x,P.y);if(dp>=t.r+40||!los(x,y,P.x,P.y))return;
  if(mpRel(by)==='foe'){ /* v258: 적의 섬광은 완전히 안 보이다가 서서히 돌아온다. 완전 암전 시간은 스캐브 기절 시간과 같은 거리 비례 */
    P.blindT=Math.max(P.blindT||0,t.stun*(1-.5*Math.min(1,dp/t.r))+BLIND_FADE);blindDraw()}
  else P.flashT=Math.max(P.flashT||0,clamp(2.4-dp/t.r*1.4,.8,2.4));
  toast('섬광탄에 눈이 멀었습니다','#e8a33a');
}
var BLIND_FADE=1.6;
function flashRGB(){return SET.scr.dark?'0,0,0':'255,255,255'}
function blindA(){return P&&P.blindT>0?Math.min(1,P.blindT/BLIND_FADE):0}
/* HUD·미니맵까지 덮는 흰 막. 터치 조작은 그대로 통과하고, 일시정지·관전·결과 화면에서는 걷는다 */
function blindDraw(){
  var el=document.getElementById('xzBlind'),a=state==='raid'&&R&&!R.spec&&!paused?blindA():0;
  if(!el){if(!a)return;el=document.createElement('div');el.id='xzBlind';el.style.cssText='position:absolute;inset:0;z-index:9;pointer-events:none';document.getElementById('stage').appendChild(el)}
  el.style.background='rgb('+flashRGB()+')';el.style.opacity=a;el.style.display=a?'':'none';
}
setInterval(blindDraw,33);
function zoneAdd(z){
  if(thrZ.some(function(q){return q.id===z.id&&q.t<1&&dist(q.x,q.y,z.x,z.y)<12}))return;
  thrZ.push(z);
}
/* 적이 던진 분열탄: 스캐브에게 주는 것과 같은 거리별 피해. 본인은 기존처럼 고정, 팀원은 없음 */
function clusRemote(o){
  var T=THR[o.id];if(!T||!T.cr)return;
  var x=+o.x,y=+o.y,gen=o.gen|0,R0=T.cr[gen]||60,D0=T.cd[gen]||25,rel=mpRel(o.by);
  demolish(x,y,R0*.7,2);
  blasts.push({x:x,y:y,t:0,r:R0});spark(x,y,'#ffb347',gen?7:18);if(!gen)spark(x,y,'#6b6258',8);
  var dp=dist(x,y,P.x,P.y);sfxTick(gen?170:70,.2,clamp(.2-dp/6000,.02,.18),'square');
  if(!R.spec)barrBlast(x,y,R0,D0);
  (o.q||[]).forEach(function(q){clusQ.push({sx:x,sy:y,x:q[0],y:q[1],t:0,dur:q[2],gen:gen+1,T:T,vis:true})});
  if(rel==='mate'||dp>=R0||!(dp<26||los(x,y,P.x,P.y)))return;
  if(rel==='foe')foeHurt(o.by,Math.round(D0*(1-clamp((dp-14)/(R0-14),0,1)*.7)),x,y,'파편');
  else if(state==='raid'&&!R.spec){P.hp-=BLAST_SELF;P.hurt=.5;addFloater(P.x,P.y-20,'파편 -'+BLAST_SELF,'#ff8a3a');if(P.hp<=0){P.hp=0;endRaid('dead')}}
}
function coverRemote(o){
  var t=THR.tCover,pcs=[];
  (o.p||[]).forEach(function(q){
    var rc={x:q[0],y:q[1],w:q[2],h:q[3],kind:'cover',tmp:1};
    if(state==='raid'&&!R.spec&&dist(clamp(P.x,rc.x,rc.x+rc.w),clamp(P.y,rc.y,rc.y+rc.h),P.x,P.y)<P.r+3)return;
    pcs.push(rc)});
  if(pcs.length){solids.push.apply(solids,pcs);covW.push({rects:pcs,t:0,life:t.life})}
  zoneAdd({kind:'smoke',id:'tCover',x:+o.x,y:+o.y,r:t.r,t:0,dur:t.dur,tick:0,col:t.col,ph:rnd(0,6),by:o.by,rem:true});
  spark(+o.x,+o.y,'#ff6a48',26);
}
/* 다른 기기에서 터진 '플레이어가 설치한' 지뢰 */
function mineRemote(m){
  if(!(m.own||m.rem)||(m.own&&m.rem)||state!=='raid'||R.spec)return; /* 맵 지뢰는 예전처럼, 팀원 지뢰는 피해 없음 */
  var pw=mkey(m),BR=mineBlast(pw),dp=dist(m.x,m.y,P.x,P.y);
  if(dp>=BR||!(dp<30||los(m.x,m.y,P.x,P.y)))return;
  if(m.rem)foeHurt(m.oid,Math.min(Math.round(mineSelf(pw)*(1-clamp((dp-20)/(BR-20),0,1)*.8)),Math.floor(P.maxhp*.75)),m.x,m.y,'폭발');
  else{P.hp-=BLAST_SELF;P.hurt=.6;addFloater(P.x,P.y-20,'폭발 -'+BLAST_SELF,'#ff8a3a');if(P.hp<=0){P.hp=0;endRaid('mine')}}
}
function poolBuild(){
  R.pool=[];if(!R.mpAll)return;
  var m=R.mode,i,k;
  function park(s,tag){s.pool=tag;s.res=true;s.x=-5000;s.y=-5000;R.pool.push(s)}
  if(R.map.prison&&R.prison){var sq=(m.id==='n'?3:m.id==='c'?4:5)*2+2;
    for(i=0;i<sq;i++)park(mkGuard(W/2,H/2,m.id==='n'?4:5,'riot'),'riot')}
  if(R.map.bank&&R.bank)for(i=0;i<R.bank.maxW*3;i++)park(spawnScav(W/2,H/2,m.id==='n'?3:m.id==='c'?4:5),'bank');
  if(R.alt)R.alt.forEach(function(c,ai){var n=m.id==='n'?2:m.id==='c'?3:4;
    for(k=0;k<n;k++)park(mkGuardian(c,W/2,H/2),'g'+ai)});
}
/* 싱글은 새로 만들고, 멀티는 대기 중인 것을 꺼낸다 */
function reinforce(tag,x,y,make){
  if(!R.mpAll)return make();
  for(var i=0;i<R.pool.length;i++){var s=R.pool[i];if(s.res&&s.pool===tag){s.res=false;s.x=x;s.y=y;return s}}
  return null;
}
function sendDeploy(list){
  if(!list.length)return;
  mpEv({k:'dp',l:list.map(function(s){var t=s.target||s;return [s.sk,Math.round(s.x),Math.round(s.y),Math.round(t.x),Math.round(t.y)]})});
}
function poolArrive(a){
  var s=null;for(var i=0;i<R.pool.length;i++)if(R.pool[i].sk===a[0]){s=R.pool[i];break}
  if(!s||!s.res)return;
  s.res=false;s.x=a[1];s.y=a[2];
  if(s.guardian){s.state='combat';s.react=9;s.lostT=0;s.lastKnown={x:a[3],y:a[4]};s.altRef.deployed=true;spark(s.x,s.y,'#c27cf0',18)}
  else{s.state='search';s.target={x:a[3],y:a[4]};s.searchT=0;s.alertT=0}
  scavs.push(s);
}
function mpWorld(o){
  var PRs=R.prison,B=R.bank;
  if(o.k==='tf'){if(THR[o.id2]&&o.pts&&o.pts.length>=4)thrown.push({id:o.id2,x:o.pts[0],y:o.pts[1],sx:o.pts[0],sy:o.pts[1],tx:o.pts[o.pts.length-2],ty:o.pts[o.pts.length-1],t:0,pts:o.pts,len:+o.len,seg:0,dur:+o.dur,vis:true});return}
  if(o.k==='tl'){if(THR[o.id2])landThr({id:o.id2,tx:+o.x,ty:+o.y,ang:0,by:o.by,rem:true});return}
  if(o.k==='cb'){clusRemote({id:o.id2,x:o.x,y:o.y,gen:o.gen,q:o.q,by:o.by});return}
  if(o.k==='cv'){coverRemote(o);return}
  if(o.k==='db'){var q=o.b;bullets.push({x:q[0],y:q[1],vx:q[2],vy:q[3],dmg:q[4],cls:3,dist:0,maxD:360,rng:360,fall:.18,src:'r',owner:o.id});return}
  if(o.k==='dem'){
    var dx=+o.x,dy=+o.y,dr=+o.r;if(!(dr>0&&dr<400))return;
    demolish(dx,dy,dr,2);
    var br=dr/.7;blasts.push({x:dx,y:dy,t:0,r:br});spark(dx,dy,'#ffb347',12);spark(dx,dy,'#6b6258',6);
    var dd=dist(dx,dy,P.x,P.y);sfxTick(70,.4,clamp(.2-dd/6000,.03,.2),'square');shake=Math.min(10,shake+clamp(8-dd/60,0,6));
    return}
  if(o.k==='mp'){
    var mt=MPG.mateId(o.id),nm={x:+o.x,y:+o.y,r:o.drop?20:22,dead:false,fuse:-1,arm:o.drop?DROP_ARM:MINE_ARM_T,pw:+o.pw,ty:+o.ty||0,ph:rnd(0,6),rem:true,oid:o.id};
    if(o.drop)nm.drop=true;
    if(mt){nm.own=true;nm.rev=true}else{nm.rev=false}
    R.mines.push(nm);return}
  if(o.k==='chip'){shaftChip(+o.x,+o.y,+o.d,+o.r);return}
  if(o.k==='mx'){for(var mi=0;mi<R.mines.length;mi++){var mm=R.mines[mi];if(!mm.dead&&Math.abs(mm.x-o.x)<4&&Math.abs(mm.y-o.y)<4){mm.dead=true;if(o.boom)mineRemote(mm);break}}return}
  if(o.k==='dp'){(o.l||[]).forEach(poolArrive);return}
  if(o.k==='ice'){if(R.lake&&/^\d+,\d+$/.test(o.c))iceBreak(o.c,true);return}
  if(o.k==='fire'){lightDrum(o.i,true);return}
  if(o.k==='icefix'){if(R.lake&&/^\d+,\d+$/.test(o.c))iceFix(o.c,true);return}
  if(o.k==='sf'){addSmallFire(o.x,o.y,true);return}
  if(o.k==='aval'){avalStart(o.i|0,true);return}
  if(o.k==='cell'){var ce=PRs&&PRs.cells[o.i];if(ce&&ce.locked){openCell(ce);pickRefund(function(t){return t.cell===ce});R.near=null;buildMiniStatic();toast('다른 플레이어가 감방 문을 열었습니다','#4fd1c5')}return}
  if(o.k==='door'){
    var d=null;for(var q=0;q<solids.length;q++){var r=solids[q];if(r.kind==='lock'&&!r.cell&&r.vid!=='셔터'&&dkey(r)===o.d){d=r;break}}
    if(d){var vid=d.vid;unlockDoor(d);pickRefund(function(t){return t.rect===d});toast('다른 플레이어가 '+(vid?LN(vid):'잠긴 문')+'을(를) 열었습니다','#4fd1c5')}
    return}
  if(o.k==='ctl'){var blk=PRs&&PRs.blocks[o.i];if(blk&&!blk.ctl.on){useCtl(blk.ctl,true);buildMiniStatic()}return}
  if(o.k==='riot'){var rb=PRs&&PRs.blocks[o.b];if(!rb)return;
    PRs.riots=o.n;PRs.nextRiot=PRs.t+o.w;
    var freed=0;o.l.forEach(function(i){var c=PRs.cells[i];if(c)freed+=openCell(c)});
    riotNews(rb,o.l.length,freed);buildMiniStatic();return}
  if(o.k==='vlt'){if(B&&B.vault&&B.vault.vlt){useVault(B.vault,true);buildMiniStatic()}return}
  if(o.k==='wave'){if(B&&o.n>B.wave){B.wave=o.n;B.wt=18;toast('경찰 증원 '+B.wave+'/'+B.maxW+' · 외곽에서 정예 스캐브 접근','#e0533f')}return}
  if(o.k==='tank'){releaseTanks(o.i);return}
  if(o.k==='drm'){var drd=R.drm&&R.drm[o.i|0];if(drd)drumPop(drd,false);return}
  if(o.k==='rv'){var rvv=R.rx&&R.rx.valves[o.i|0];if(rvv)useValve(rvv,true,+o.np);return}
  if(o.k==='tur'){var tc=R.tur&&R.tur.ctl[o.i];if(tc)useTurretCtl(tc,true,o.id);return}
  if(o.k==='alm'){triggerAlarm(+o.x||0,+o.y||0,String(o.why||'경보').slice(0,40),true);return}
    if(o.k==='alt'){var a=R.alt&&R.alt[o.i];if(a&&!a.on)useAlt(a,true);return}
  if(o.k==='gd'){for(var j=0;j<scavs.length;j++){var g=scavs[j];if(g.sk===o.sk&&g.guardian&&!g.dead){g.dead=true;if(decals.length<90)decals.push({x:g.x,y:g.y,r:18});spark(g.x,g.y,'#a566e0',14);altCheck(g.altRef)}}}
}
/* 감방 문 개방 + 갇힌 죄수 석방(가까운 경비를 향해 돌진) */
function openCell(ce){
  if(!ce.locked)return 0;
  ce.locked=false;ce.pris=false;
  var i=solids.indexOf(ce.door);if(i>=0)solids.splice(i,1);
  var n=0;
  for(var j=0;j<scavs.length;j++){var s=scavs[j];if(s.cage!==ce||s.dead)continue;
    s.cage=null;n++;s.foe=null;
    var bg=null,bd=1600;
    for(var q=0;q<scavs.length;q++){var g=scavs[q];if(g.dead||g.faction!=='g')continue;var gd=dist(s.x,s.y,g.x,g.y);if(gd<bd){bd=gd;bg=g}}
    s.state='search';s.target=bg?{x:bg.x+rnd(-40,40),y:bg.y+rnd(-40,40)}:{x:ce.blk.x+ce.blk.w/2,y:ce.blk.y+250};
    s.searchT=0;s.alertT=0;s.react=0;
  }
  return n;
}
/* 경비를 구획 복도 쪽으로 불러모은다(제어실 쪽이 아니라 폭동 현장으로) */
function riotAlert(blk,rad){
  var cx=blk.x+blk.w/2;
  for(var i=0;i<scavs.length;i++){var s=scavs[i];
    if(s.dead||s.faction!=='g'||s.state==='combat'||dist(s.x,s.y,cx,blk.y+304)>rad)continue;
    s.state='search';s.target={x:cx+rnd(-260,260),y:blk.y+(Math.random()<.5?250:360)};s.searchT=0;s.alertT=0;s.react=0;
  }
}
/* 제어실 해킹: 이 구획 감방 문이 전부 열리고, 갇혀 있던 죄수가 풀려나 경비와 맞붙는다 */
function useCtl(c,remote){
  if(c.on)return;
  if(!remote)mpEv({k:'ctl',i:R.prison.blocks.indexOf(c.blk)});
  var blk=c.blk,PRs=R.prison,freed=0;
  c.on=true;PRs.n++;
  blk.cells.forEach(function(ce){freed+=openCell(ce)});
  toast(blk.name+' 구획 제어실 해킹 완료 ('+PRs.n+'/'+PRs.blocks.length+') · 감방 문 '+blk.doors.length+'개 개방'+(freed?' · 죄수 '+freed+'명 석방!':''),freed?'#e0533f':'#4fd1c5');
  sfxTick(180,.4,.12,'sawtooth');sfxTick(520,.25,.1,'square');
  riotAlert(blk,1200);
  if(!evAuth())return;
  if(PRs.n===2)callSquad(1);else if(PRs.n===4)callSquad(2);
}
/* 진압대: 제어실 2곳째 / 4곳째 해킹 시 홀 끝에서 중무장 경비가 투입된다 */
function callSquad(wave){
  var m=R.mode,cnt=(m.id==='n'?3:m.id==='c'?4:5)+(wave>1?2:0),k=0,tr=0;
  var who=mpOn()?MPG.alive().concat(state==='raid'&&!R.spec?[P]:[]):[P],sent=[];
  var spots=[[W/2,230],[W/2,H-230],[230,H/2],[W-230,H/2]].filter(function(q){return who.every(function(p){return dist(q[0],q[1],p.x,p.y)>1200})});
  if(!spots.length)spots=[[W/2,230],[W/2,H-230]];
  while(k<cnt&&tr++<200){
    var q=pick(spots),x=q[0]+rnd(-120,120),y=q[1]+rnd(-120,120);
    if(!pointFree(x,y,18))continue;
    var s=reinforce('riot',x,y,function(){return mkGuard(x,y,m.id==='n'?4:5,'riot')});if(!s)break;
    s.state='search';s.target=hallPoint();s.searchT=0;s.alertT=0;
    scavs.push(s);sent.push(s);k++;
  }
  sendDeploy(sent);
  toast('진압대 출동! 중무장 경비 '+k+'명이 중앙 홀로 진입합니다','#e0533f');sfxTick(240,.35,.12,'sawtooth');
}
/* 폭동 확산: 일정 간격으로 무작위 구획의 감방 몇 칸이 스스로 열린다 — 플레이어와 상관없이 경비와 죄수가 싸운다 */
function riotOutbreak(){
  var PRs=R.prison;
  var cand=PRs.blocks.filter(function(b){return !b.ctl.on&&b.cells.some(function(ce){return ce.locked&&ce.pris})});
  if(!cand.length)return;
  var far=cand.filter(function(b){return dist(P.x,P.y,b.x+b.w/2,b.y+b.h/2)>800}),blk=pick(far.length?far:cand);
  var pool=blk.cells.filter(function(ce){return ce.locked&&ce.pris}).xzShuf();
  var k=Math.min(pool.length,ri(3,4)),freed=0,i;
  for(i=0;i<k;i++)freed+=openCell(pool[i]);
  mpEv({k:'riot',b:PRs.blocks.indexOf(blk),l:pool.slice(0,k).map(function(ce){return PRs.cells.indexOf(ce)}),n:PRs.riots,w:Math.round(PRs.nextRiot-PRs.t)});
  riotNews(blk,k,freed);
}
function riotNews(blk,k,freed){
  var PRs=R.prison;
  PRs.pings.push({x:blk.x+blk.w/2,y:blk.y+blk.h/2,t:7});
  toast('폭동 발생! '+blk.name+' 구획 감방 '+k+'칸이 열려 죄수 '+freed+'명이 탈옥했습니다 · 경비가 몰려갑니다','#e0533f');
  sfxTick(300,.3,.1,'sawtooth');
  riotAlert(blk,1400);
}
function updPrison(dt){
  var PRs=R.prison;if(!PRs)return;
  PRs.t+=dt;
  for(var i=PRs.pings.length-1;i>=0;i--){PRs.pings[i].t-=dt;if(PRs.pings[i].t<=0)PRs.pings.splice(i,1)}
  if(PRs.t>=PRs.nextRiot&&PRs.riots<8&&evAuth()){PRs.riots++;PRs.nextRiot=PRs.t+rnd(70,100);riotOutbreak()}
}
function drawCtl(c,now){
  var on=c.on,pl=.5+.5*Math.sin(now*(on?2:6)+c.x);
  ctx.fillStyle='#454c52';ctx.fillRect(c.x-18,c.y-14,36,28);
  ctx.strokeStyle='#1c2024';ctx.lineWidth=2;ctx.strokeRect(c.x-18,c.y-14,36,28);
  ctx.fillStyle='#22282d';ctx.fillRect(c.x-13,c.y-9,26,12);
  ctx.fillStyle=on?'rgba(121,182,101,'+(.6+.4*pl)+')':'rgba(240,160,60,'+(.4+.6*pl)+')';
  ctx.beginPath();ctx.arc(c.x,c.y+8,3.5,0,TAU);ctx.fill();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=on?'#b9e0a6':'#f0a050';ctx.fillText(c.name,c.x,c.y-20);
}
/* 진영 적대: 경비('g')와 죄수('p')는 서로를 표적으로 삼는다. 플레이어와는 둘 다 적대 */
function prisonFoe(s,dt,T){
  if(!R.prison||s.cage)return T;
  s.foeT=(s.foeT||0)-dt;
  if(s.foe&&(s.foe.dead||(s.foe.cage&&s.foe.cage.locked)))s.foe=null;
  if(s.foeT<=0){
    s.foeT=.2+Math.random()*.15;
    var best=null,bd=s.vis+60,i;
    for(i=0;i<scavs.length;i++){var e=scavs[i];
      if(e.dead||e.faction===s.faction||(e.cage&&e.cage.locked))continue;
      var ed=dist(s.x,s.y,e.x,e.y);if(ed>=bd)continue;
      if(ed>160&&angDiff(Math.atan2(e.y-s.y,e.x-s.x),s.ang)>s.fov/2)continue;
      if(!los(s.x,s.y,e.x,e.y))continue;
      bd=ed;best=e;
    }
    if(best)s.foe=best;
    else if(s.foe&&(dist(s.x,s.y,s.foe.x,s.foe.y)>s.vis+120||!los(s.x,s.y,s.foe.x,s.foe.y)))s.foe=null;
  }
  var f=s.foe;if(!f)return T;
  var fd=dist(s.x,s.y,f.x,f.y),pd=dist(s.x,s.y,T.x,T.y);
  if(fd<pd||pd>s.vis||!los(s.x,s.y,T.x,T.y))return f;
  return T;
}
function hitScavFromScav(e,dmg,cls,zone,fx,by){
  if(e.dead||(R.mpAll&&window.MPG&&MPG.zFollow(e)))return;
  dmg*=PR_SS;
  var r=resolveHit(dmg,cls,zone,e.helmet,e.armor,fx);
  e.hp-=r.d;e.hpShow=2.5;
  if(canSee(e.x,e.y)){addFloater(e.x,e.y-18,(r.had?(r.pen?'관통 ':'방어 '):'')+'-'+Math.round(r.d),r.had&&!r.pen?'#8fb4d9':'#d9d6c3');spark(e.x,e.y,'#b8362a',4)}
  if(by&&!by.dead){e.foe=by;if(e.state!=='combat'){e.state='combat';e.react=9;e.lostT=0}e.lastKnown={x:by.x,y:by.y}}
  if(e.hp<=0)killScav(e,true);
}
/* ============ 은행 강도 ============ */
var VAULT_HOLD=12,SHUT_T=25;
function placeBank(t){
  var bw=720,bh=480,bx=W/2-bw/2,by=H/2-bh/2;
  makeBuilding(bx,by,bw,bh,t);
  var bb=blds[blds.length-1];bb.bank=true;
  R.bank={bld:bb,vault:null,open:false,sh:0,shS:[],wave:0,maxW:6,wt:0};
  reserved.push({x:W/2,y:H/2,r:430});
}
function placeBankVault(t){
  var B=R.bank,bb=B.bld,x=0,y=0,ok=false,a;
  for(a=0;a<300&&!ok;a++){
    x=rnd(bb.x+t+50,bb.x+bb.w-t-50);y=rnd(bb.y+t+50,bb.y+bb.h-t-50);
    if(!pointFree(x,y,28))continue;
    if(bb.doors.some(function(d){return dist(d.cx,d.cy,x,y)<110}))continue;
    if(conts.some(function(c){return dist(c.x,c.y,x,y)<60}))continue;
    ok=true;
  }
  if(!ok){x=bb.x+bb.w*.8;y=bb.y+bb.h*.5}
  var vo={gen:true,vlt:true,name:'은행 금고',x:x,y:y,w:34,h:34,items:[],tier:3,on:false};
  conts.push(vo);B.vault=vo;
}
function bankShut(){
  var B=R.bank,t=B.bld.t;B.shS=[];
  B.bld.doors.forEach(function(d){
    var horiz=Math.abs(d.ox-d.cx)<1;
    var rc=horiz?{x:d.cx-48,y:d.cy-t/2,w:96,h:t,kind:'lock',vid:'셔터'}:{x:d.cx-t/2,y:d.cy-48,w:t,h:96,kind:'lock',vid:'셔터'};
    solids.push(rc);B.shS.push(rc);
  });
  B.sh=SHUT_T;
}
function useVault(c,remote){
  if(!remote)mpEv({k:'vlt'});
  var B=R.bank;B.open=true;B.wt=6;
  c.gen=false;c.vlt=false;c.on=true;c.name='개방된 은행 금고';c.opened=false;
  /* 금고에는 이 맵 전용 초고가 물품이 딱 하나만 들어 있고, 작전 모드(난이도)마다 가치가 크게 뛴다 */
  var VT={n:{name:'은행 금고 금괴 팔레트',v:1500000},c:{name:'은행 금고 다이아몬드 세트',v:4500000},t:{name:'은행 금고 국가 비밀 준비금 상자',v:14000000}}[R.mode.id]||{name:'은행 금고 금괴 팔레트',v:1500000};
  c.items=[{k:'val',name:VT.name,r:7,v:Math.round(VT.v*rnd(.95,1.05)),n:1,bankPrize:true},matItem('gold',ri(10,14))];
  if(window.MPG)MPG.boxLate('late:vault',c);
  toast('금고 개방! 경보 발령 · 은행 셔터 봉쇄 '+SHUT_T+'초 · 외곽에서 정예 증원이 옵니다','#e0533f');
  sfxTick(120,.5,.14,'sawtooth');sfxTick(880,.3,.1,'sawtooth');
  triggerAlarm(c.x,c.y,'금고가 열렸습니다',remote);
  bankShut();
}
function updBank(dt){
  var B=R.bank;if(!B)return;
  if(B.sh>0){B.sh-=dt;if(B.sh<=0){B.sh=0;solids=solids.filter(function(q){return B.shS.indexOf(q)<0});B.shS=[];toast('은행 셔터 개방 · 증원이 몰려옵니다','#e8a33a')}}
  if(B.open&&B.wave<B.maxW&&evAuth()){
    B.wt-=dt;
    if(B.wt<=0){
      B.wt=18;B.wave++;
      var tr=0,n=0,tier=R.mode.id==='n'?3:R.mode.id==='c'?4:5,sent=[];
      mpEv({k:'wave',n:B.wave});
      while(n<3&&tr++<150){
        var side=ri(0,3),x=side<2?rnd(180,W-180):(side===2?180:W-180),y=side<2?(side===0?180:H-180):rnd(180,H-180);
        if(!pointFree(x,y,16))continue;
        var s2=reinforce('bank',x,y,function(){return spawnScav(x,y,tier)});if(!s2)break;s2.state='search';s2.target={x:B.bld.x+B.bld.w/2+rnd(-200,200),y:B.bld.y+B.bld.h+rnd(60,200)};s2.searchT=0;s2.alertT=0;scavs.push(s2);sent.push(s2);n++;
      }
      sendDeploy(sent);
      toast('경찰 증원 '+B.wave+'/'+B.maxW+' · 외곽에서 정예 스캐브 접근','#e0533f');
    }
  }
}
function drawVaultObj(c,now){
  var pl=.5+.5*Math.sin(now*4);
  ctx.fillStyle='#4a4f55';ctx.fillRect(c.x-22,c.y-22,44,44);
  ctx.strokeStyle='rgba(232,163,58,'+(.6+.4*pl)+')';ctx.lineWidth=3;ctx.strokeRect(c.x-22,c.y-22,44,44);
  ctx.fillStyle='#2b2f34';ctx.beginPath();ctx.arc(c.x,c.y,13,0,TAU);ctx.fill();
  ctx.strokeStyle='#e8a33a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(c.x-9,c.y);ctx.lineTo(c.x+9,c.y);ctx.moveTo(c.x,c.y-9);ctx.lineTo(c.x,c.y+9);ctx.stroke();
  ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#e8a33a';ctx.fillText(c.name,c.x,c.y-28);
}
/* ============ 락픽 전용 방: 모든 맵에 1곳. 카드키·해킹 등 다른 방법으로는 열 수 없고 락픽(E 설치 후 10초)으로만 열린다 ============ */
var PKR_W=210,PKR_H=170,PKR_T=16,PKR_GATE=72;
function pkrReserved(rc,extra,soft){
  for(var i=0;i<reserved.length;i++){var z=reserved[i];if(soft&&z.soft)continue;
    var px=clamp(z.x,rc.x,rc.x+rc.w),py=clamp(z.y,rc.y,rc.y+rc.h);if(dist(px,py,z.x,z.y)<z.r+extra)return true}
  return false;
}
function pkrSeg(list,x,y,w,h){if(w>0&&h>0)list.push({x:x,y:y,w:w,h:h})}
function placePickRoom(){return pkrTry(PKR_W,PKR_H,[70,40,18])||pkrTry(170,140,[40,18,8])||pkrTry(150,124,[14,6,2])}
function pkrTry(w,h,margins){
  var t=PKR_T,gw=PKR_GATE,pass,tr;
  for(pass=0;pass<3;pass++){
    var mg=margins[pass];
    for(tr=0;tr<2500;tr++){
      var x=Math.round(rnd(170,W-170-w)),y=Math.round(rnd(170,H-170-h)),rc={x:x,y:y,w:w,h:h},cx=x+w/2,cy=y+h/2;
      if(pkrReserved(rc,mg,pass===2))continue;
      if(solids.some(function(q){return rectsOverlap(rc,q,mg)}))continue;
      if(blds.some(function(b){return rectsOverlap(rc,b,mg)}))continue;
      if(conts.some(function(c){return rectsOverlap(rc,{x:c.x-20,y:c.y-16,w:40,h:32},30)}))continue;
      if(R.mines&&R.mines.some(function(m){return !m.dead&&rectsOverlap(rc,{x:m.x-22,y:m.y-22,w:44,h:44},40)}))continue;
      if(alarms.some(function(a){return rectsOverlap(rc,{x:a.x-12,y:a.y-12,w:24,h:24},30)}))continue;
      if(R.port&&R.port.lights.some(function(l){return rectsOverlap(rc,{x:l.x-30,y:l.y-30,w:60,h:60},20)}))continue;
      if(R.tur&&R.tur.guns.some(function(g){return rectsOverlap(rc,{x:g.x-22,y:g.y-22,w:44,h:44},30)}))continue;
      if(inGas(cx,cy,130)||inMine(cx,cy,130)||inVault(cx,cy,140)||inBlock(cx,cy,130))continue;
      if(pass<2&&inRad(cx,cy,140))continue;
      if(R.fac&&(beltHit(rc,30)||R.fac.vents.some(function(v){return rectsOverlap(rc,{x:v.x-v.r,y:v.y-v.r,w:v.r*2,h:v.r*2},20)})||R.fac.cranes.some(function(c){return rectsOverlap(rc,{x:c.pad.x-c.pad.r,y:c.pad.y-c.pad.r,w:c.pad.r*2,h:c.pad.r*2},40)})))continue;
      if(![[x,y],[x+w,y],[x,y+h],[x+w,y+h],[cx,cy]].every(function(p){return rchOK(p[0],p[1])}))continue;
      var sides=['t','b','l','r'].xzShuf(),side=null,dc=0,s0;
      for(s0=0;s0<4&&!side;s0++){
        var sd=sides[s0],hz=sd==='t'||sd==='b',off=Math.round(rnd(hz?-40:-25,hz?40:25)),d0=hz?cx+off:cy+off,
            ax=sd==='l'?x-56:sd==='r'?x+w+56:d0,ay=sd==='t'?y-56:sd==='b'?y+h+56:d0;
        if(ax<80||ax>W-80||ay<80||ay>H-80)continue;
        if(!pointFree(ax,ay,18)||!rchOK(ax,ay)||inGas(ax,ay,0)||inMine(ax,ay,60))continue;
        side=sd;dc=d0;
      }
      if(!side)continue;
      var walls=[],door=null;
      if(side==='t'){pkrSeg(walls,x,y,dc-gw/2-x,t);pkrSeg(walls,dc+gw/2,y,x+w-dc-gw/2,t);door={x:dc-gw/2,y:y,w:gw,h:t}}else pkrSeg(walls,x,y,w,t);
      if(side==='b'){pkrSeg(walls,x,y+h-t,dc-gw/2-x,t);pkrSeg(walls,dc+gw/2,y+h-t,x+w-dc-gw/2,t);door={x:dc-gw/2,y:y+h-t,w:gw,h:t}}else pkrSeg(walls,x,y+h-t,w,t);
      if(side==='l'){pkrSeg(walls,x,y+t,t,dc-gw/2-y-t);pkrSeg(walls,x,dc+gw/2,t,y+h-t-dc-gw/2);door={x:x,y:dc-gw/2,w:t,h:gw}}else pkrSeg(walls,x,y+t,t,h-2*t);
      if(side==='r'){pkrSeg(walls,x+w-t,y+t,t,dc-gw/2-y-t);pkrSeg(walls,x+w-t,dc+gw/2,t,y+h-t-dc-gw/2);door={x:x+w-t,y:dc-gw/2,w:t,h:gw}}else pkrSeg(walls,x+w-t,y+t,t,h-2*t);
      door.kind='lock';door.vid='락픽실';door.pickOnly=true;
      Array.prototype.push.apply(solids,walls);solids.push(door);
      floors.push({x:x,y:y,w:w,h:h,col:'#4a4636'});
      var lp=side==='t'?[dc,y-34]:side==='b'?[dc,y+h+34]:side==='l'?[x-34,dc]:[x+w+34,dc];
      conts.push({lock:true,vid:'락픽실',pickOnly:true,name:'락픽 전용 방',x:lp[0],y:lp[1],w:20,h:20,items:[],tier:0,rect:door,b:{locked:true,lock:door}});
      var ix=x+t,iy=y+t,iw=w-2*t,ih=h-2*t,pts=[];
      if(side==='t'||side==='b'){var fy=side==='t'?iy+ih-24:iy+24;[-60,0,60].forEach(function(o){pts.push([cx+o,fy])})}
      else{var fx=side==='l'?ix+iw-24:ix+24;[-50,0,50].forEach(function(o){pts.push([fx,cy+o])})}
      pts.forEach(function(p,k){addContainer(p[0],p[1],3);var c=conts[conts.length-1];rebuildBoost(c);c.items.push(k===1?(Math.random()<.6?pkrLoot(6):pkrLoot(5)):(Math.random()<.6?pkrLoot(5):genItem(5,true)));if(k===1)c.items.push(genItem(6,true));c.name=pick(['락픽 보관 금고','은닉 금고','잠금 보관함'])});
      R.pickRoom={x:x,y:y,w:w,h:h,open:false};
      reserved.push({x:cx,y:cy,r:Math.hypot(w,h)/2+30});
      wps=wps.filter(function(q){return !(q.x>x-40&&q.x<x+w+40&&q.y>y-40&&q.y<y+h+40)});
      if(R.rch){var rr=R.rch,i0=Math.floor(x/rr.cs),i1=Math.floor((x+w)/rr.cs),j0=Math.floor(y/rr.cs),j1=Math.floor((y+h)/rr.cs),ii,jj;
        for(jj=j0;jj<=j1;jj++)for(ii=i0;ii<=i1;ii++)if(ii>=0&&jj>=0&&ii<rr.nx&&jj<rr.ny)rr.seen[jj*rr.nx+ii]=0}
      return true;
    }
  }
  return false;
}
function genMap(){
  solids=[];floors=[];blds=[];conts=[];wps=[];patches=[];tufts=[];decals=[];reserved=[];alarms=[];gasZ=[];
  var MP=R.map;var corners=MP.rescueMap?[[300,H-300],[W-260,260],[W-260,H-260],[W-260,H/2]]:MP.prison?[[170,H/2],[W-170,H/2],[W/2,170],[W/2,H-170]]:[[260,260],[W-260,260],[260,H-260],[W-260,H-260]];
  spawns=corners.map(function(c){return {x:c[0],y:c[1]}});
  var si=MP.rescueMap?0:ri(0,3);R.spIdx=si;
  var spot=spawns[si];
  var cand=MP.rescueMap?[[W-150,350],[W-150,H/2],[W-150,H-350]]:[[W/2,170],[W/2,H-170],[170,H/2],[W-170,H/2]];
  corners.forEach(function(c,i){if(i!==si)cand.push(c)});
  cand=cand.filter(function(c){return dist(c[0],c[1],spot.x,spot.y)>1700*MF}).xzShuf();
  extracts=[];
  cand.forEach(function(c){if(extracts.length<3&&extracts.every(function(e){return dist(e.x,e.y,c[0],c[1])>1200*MF}))extracts.push({x:c[0],y:c[1],r:80,id:'ABC'[extracts.length]})});
  var k=0;while(extracts.length<3&&k<cand.length){var c2=cand[k++];if(!extracts.some(function(e){return e.x===c2[0]&&e.y===c2[1]}))extracts.push({x:c2[0],y:c2[1],r:80,id:'ABC'[extracts.length]})}
  spawns.forEach(function(s){reserved.push({x:s.x,y:s.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
  if(R.map.indoor)setupIndoor();
  if(R.map.terrain)setupTerrain();
  if(R.map.mines)setupMines();
  if(R.map.rad)setupRad();
  if(R.map.prison)setupPrison();
  if(R.map.snow){setupLake();setupAval()}

  var t=16,tries=0;
  var AR=W*H/(3600*2800);
  if(MP.alt)buildAltars();
  if(MP.indoor)buildIndoor();
  if(MP.terrain)buildTerrain(t);
  if(MP.fixed){[[700,400,430,300],[1430,400,460,320],[2320,420,500,320],[600,1900,500,350],[1500,1900,500,350],[2450,1900,550,360],[1550,1100,650,450]].forEach(function(c){makeBuilding(c[0],c[1],c[2],c[3],t)});[[500,1050,150,28,"barrier"],[1080,1450,40,130,"crate"],[1300,900,140,28,"barrier"],[2200,1520,150,28,"barrier"],[2940,1240,40,130,"crate"],[1050,1740,110,42,"car"],[2230,2210,110,42,"car"],[3150,850,140,28,"barrier"],[1880,570,32,110,"crate"],[300,1200,150,28,"barrier"],[850,1250,28,130,"barrier"],[1300,1500,120,42,"car"],[2400,1250,140,28,"barrier"],[2700,1550,40,110,"crate"],[1100,1050,28,120,"barrier"],[3050,1500,130,28,"barrier"],[2250,2450,140,28,"barrier"],[1250,2500,110,42,"car"],[800,1600,110,42,"car"],[3200,2100,28,130,"barrier"],[1300,1250,32,100,"crate"]].forEach(function(c){solids.push({x:c[0],y:c[1],w:c[2],h:c[3],kind:c[4]})})}
  if(MP.vault){
    var vi=0,vtr=0;
    while(vi<MP.vault&&vtr++<1000){
      var vw=ri(200,250),vh=ri(180,230),vx=ri(190,W-190-vw),vy=ri(190,H-190-vh),vrc={x:vx,y:vy,w:vw,h:vh};
      if(nearReserved(vrc,20))continue;
      if(blds.some(function(b){return rectsOverlap(vrc,b,MP.gap)}))continue;
      if(blds.some(function(b){return b.vault&&dist(b.x,b.y,vx,vy)<900*MF}))continue;
      makeBuilding(vx,vy,vw,vh,t,'ABCD'[vi]);vi++;
    }
  }
  if(MP.bank)placeBank(t);
  if(MP.fac)buildFacLayout(t);
  while(!MP.indoor&&!MP.fac&&blds.length<MP.bn&&tries++<8000){
    var bw=ri(MP.bw[0],MP.bw[1]),bh=ri(MP.bh[0],MP.bh[1]),bx=ri(190,W-190-bw),by=ri(190,H-190-bh),rc={x:bx,y:by,w:bw,h:bh};
    if(nearReserved(rc,20))continue;
    if(blds.some(function(b){return rectsOverlap(rc,b,MP.gap)}))continue;
    makeBuilding(bx,by,bw,bh,t);
  }
  var cover=0;tries=0;
  while(!MP.indoor&&cover<MP.cv&&tries++<9000){
    var kind=wpick(MP.ck),w,h;
    if(kind==='crate'){w=h=ri(36,64)}
    else if(kind==='barrier'){if(Math.random()<.5){w=ri(100,140);h=26}else{w=26;h=ri(100,140)}}
    else{if(Math.random()<.5){w=96;h=46}else{w=46;h=96}}
    var cx=ri(120,W-120-w),cy=ri(120,H-120-h),cr={x:cx,y:cy,w:w,h:h,kind:kind};
    if(nearReserved(cr,30))continue;
    if(blds.some(function(b){return rectsOverlap(cr,b,30)}))continue;
    if(solids.some(function(s){return (s.kind||s.rock)&&rectsOverlap(cr,s,30)}))continue;
    if(MP.fac&&beltHit(cr,14))continue;
    solids.push(cr);cover++;
  }
  if(MP.port)buildPortCont();var np=Math.round(420*AR),nt=Math.round(900*AR);for(var i=0;i<np;i++)patches.push({x:rnd(0,W),y:rnd(0,H),rx:rnd(60,220),ry:rnd(40,160),c:pick(MP.pc)});
  for(i=0;i<nt;i++)tufts.push([rnd(0,W),rnd(0,H),rnd(0,1)]);

  /* containers: loot points with rarity 1-6 items */
  blds.forEach(function(b){
    var vt=!!b.vault,n=vt?ri(3,4):ri(2,4)+(b.hall?Math.round(b.w*b.h/150000):0)+(R.map.terrain?Math.round(b.w*b.h/2500000):0)+(b.bank?3:0);rollVault=vt;
    for(var j=0;j<n;j++){
      for(var a=0;a<14;a++){
        var x=rnd(b.x+t+34,b.x+b.w-t-34),y=rnd(b.y+t+30,b.y+b.h-t-30);
        if(b.doors.some(function(d){return dist(d.cx,d.cy,x,y)<80}))continue;
        if(!pointFree(x,y,20))continue;
        addContainer(x,y,vt?3:b.bank?wpick([[2,50],[3,50]]):wpick(R.mode.bld));break;
      }
    }
  });
  rollVault=false;if(MP.bank)placeBankVault(t);var outside=0;tries=0;
  while(!MP.indoor&&outside<MP.out&&tries++<4000){
    var ox=rnd(150,W-150),oy=rnd(150,H-150);
    if(nearReserved({x:ox-10,y:oy-10,w:20,h:20},10))continue;
    if(!pointFree(ox,oy,30))continue;
    if(inVault(ox,oy,10))continue;
    if(MP.fac&&onBelt(ox,oy,30))continue;
    addContainer(ox,oy,wpick(R.mode.out));outside++;
  }
  /* 군 보안 시설: 카드키 배치(A=정예 경비대장, B=경비실 금고) + 경보기 */
  R.capKeys=[];R.safeKeys=[];
  if(MP.vault){
    blds.filter(function(b){return b.vault&&!MP.pv}).forEach(function(b,ix){
      if(ix===0||!placeSafe(b.vault))R.capKeys.push(b.vault);else R.safeKeys.push(b.vault);
    });
  }
  if(MP.alm){
    var an=0,atr=0,bl=blds.filter(function(b){return !b.vault});
    while(an<MP.alm&&atr++<400&&bl.length){
      var ab=pick(bl),ad=pick(ab.doors),ax,ay,sg=Math.random()<.5?-1:1;
      if(Math.abs(ad.ox-ad.cx)<1){ax=ad.cx+sg*84;ay=ad.oy>ad.cy?ad.cy+30:ad.cy-30}
      else{ax=ad.ox>ad.cx?ad.cx+30:ad.cx-30;ay=ad.cy+sg*84}
      if(ax<150||ax>W-150||ay<150||ay>H-150)continue;
      if(!pointFree(ax,ay,14)||inVault(ax,ay,10))continue;
      if(nearReserved({x:ax-8,y:ay-8,w:16,h:16},10))continue;
      if(alarms.some(function(q){return dist(q.x,q.y,ax,ay)<350}))continue;
      alarms.push({x:ax,y:ay,r:26,used:false,ph:rnd(0,6)});an++;
    }
  }
  /* 화학 공단: 독가스 구역 + 구역 안 전리품 상향 */
  if(MP.gas){
    var gcount=ri(MP.gas[0],MP.gas[1]),gn=0,gtr=0;
    if(MP.indoor){
      var gel=indoorRooms.filter(function(rm){return !(rm.x<W/2&&rm.x+rm.w>W/2)}).xzShuf(),gk=ri(4,5);
      gel.slice(0,gk).forEach(function(rm){gasZ.push({rect:true,x:rm.x,y:rm.y,w:rm.w,h:rm.h,ph:rnd(0,6)})});
    }
    while(!MP.indoor&&gn<gcount&&gtr++<800){
      var gr=ri(150,230),gx=MP.indoor?ri(gr+170,W-gr-170):ri(gr+120,W-gr-120),gy=MP.indoor?ri(922+gr+20,H-922-gr-20):ri(gr+120,H-gr-120);
      if(nearReserved({x:gx-gr,y:gy-gr,w:gr*2,h:gr*2},40))continue;
      if(gasZ.some(function(z){return dist(z.x,z.y,gx,gy)<z.r+gr+(MP.indoor?60:120)}))continue;
      gasZ.push({x:gx,y:gy,r:gr,ph:rnd(0,6)});gn++;
    }
    gasZ.forEach(function(z){
      for(var q=0;q<2;q++)for(var a2=0;a2<25;a2++){
        var ga=rnd(0,TAU),gd=z.rect?0:rnd(30,z.r*.7),gx2=z.rect?rnd(z.x+40,z.x+z.w-40):z.x+Math.cos(ga)*gd,gy2=z.rect?rnd(z.y+40,z.y+z.h-40):z.y+Math.sin(ga)*gd;
        if(!pointFree(gx2,gy2,26))continue;if(z.rect&&conts.some(function(c){return dist(c.x,c.y,gx2,gy2)<40}))continue;
        addContainer(gx2,gy2,wpick(R.mode.out));break;
      }
    });
    conts.forEach(function(c){if(c.lock||c.corpse||c.ground||c.safe)return;if(inGas(c.x,c.y,0))rebuildBoost(c)});
  }
  if(MP.fac)buildFactory(AR);
  if(MP.mines)buildMines();
  if(MP.rad)buildRad();if(MP.port)buildPortLights();if(MP.turret)buildTurrets();
  /* patrol waypoints */
  if(MP.indoor)indoorWps.forEach(function(p){if(p.x>150&&p.x<W-150&&p.y>150&&p.y<H-150&&pointFree(p.x,p.y,18)&&!inGas(p.x,p.y,50)&&!inRad(p.x,p.y,60))wps.push({x:p.x,y:p.y})});
  blds.forEach(function(b){b.doors.forEach(function(d){if(!inGas(d.ox,d.oy,50)&&!inMine(d.ox,d.oy,60)&&!inRad(d.ox,d.oy,60))wps.push({x:d.ox,y:d.oy});if(!b.vault&&!inGas(d.ix,d.iy,50))wps.push({x:d.ix,y:d.iy})})});
  tries=0;var wpn=Math.round(110*Math.max(.7,AR));while(wps.length<wpn&&tries++<5000){var wx=rnd(160,W-160),wy=rnd(160,H-160);if(pointFree(wx,wy,24)&&!inVault(wx,wy,60)&&!inGas(wx,wy,50)&&!inMine(wx,wy,60)&&!inRad(wx,wy,60)&&!inBlock(wx,wy,40)&&!onIce(wx,wy,20))wps.push({x:wx,y:wy})}
  if(MP.fac)wps=wps.filter(function(w){return !inVent(w.x,w.y,30)&&!R.fac.cranes.some(function(c){return dist(w.x,w.y,c.pad.x,c.pad.y)<c.pad.r+20})});
  if(MP.indoor||MP.terrain)finishIndoor();
  if(MP.lab)finishLab();
  placePickRoom();
  if(R.map.snow){buildLakeLoot();buildDrums();buildAvalLoot()}
}
/* ===== v135 공단 기믹: 컨베이어 벨트 · 증기 배관 분출 · 크레인 화물 투하 ===== */
var BELT_W=96,BELT_SPD=120,VENT_R=82,VENT_P=11,VENT_WARN=1.6,VENT_BURST=2.4,VENT_DMG=12,VENT_SCAV=12,VENT_PUSH=240,CRANE_HOLD=7,CRANE_T=18;
function onBelt(x,y,m){if(!R.fac)return null;var L=R.fac.belts;m=m||0;for(var i=0;i<L.length;i++){var b=L[i];if(x>b.x-m&&x<b.x+b.w+m&&y>b.y-m&&y<b.y+b.h+m)return b}return null}
function beltHit(rc,m){if(!R.fac)return false;var L=R.fac.belts;for(var i=0;i<L.length;i++)if(rectsOverlap(rc,L[i],m||0))return true;return false}
/* 벨트: 건물 배치 직후, 엄폐물 배치 전에 깐다 (엄폐물·상자는 벨트 위를 피함) */
/* ===== v139 공단 고정 레이아웃: 공장동 3채 · 철로와 화물 열차 · 중앙 용광로 · 저장 탱크 단지 · 굴뚝 · 고철 야적장 · 고정 벨트 =====
   기준 좌표 4200×3200, 멀티 확장 맵은 비율대로 늘린다 */
function buildFacLayout(t){
  var fx=W/4200,fy=H/3200,i;
  function X(v){return Math.round(v*fx)}function Y(v){return Math.round(v*fy)}
  R.comps=[];R.fac={belts:[],vents:[],cranes:[],sws:[],halls:[]};var F=R.fac;
  /* 공장동 */
  [[620,380,1100,700,'제1 압연동'],[2480,380,1100,700,'제2 조립동'],[1250,2120,1700,680,'제3 제련동']].forEach(function(h){
    var bx=X(h[0]),by=Y(h[1]),bw=X(h[2]),bh=Y(h[3]);
    makeBuilding(bx,by,bw,bh,t);var b=blds[blds.length-1];b.hall=true;b.col='#34332d';F.halls.push(b);
    R.comps.push({x:bx+bw/2,y:by+t+64,n:h[4]});
    /* 내부 기계 설비 열 */
    var mw=150,mh=54,gx=270,gy=170;
    for(var yy=by+t+110;yy+mh<by+bh-t-90;yy+=gy)for(var xx=bx+t+100;xx+mw<bx+bw-t-90;xx+=gx){
      var m={x:xx+ri(-20,20),y:yy+ri(-14,14),w:Math.random()<.25?mw+70:mw,h:mh,kind:'mach'};
      if(b.doors.some(function(d){return dist(d.ix,d.iy,m.x+m.w/2,m.y+m.h/2)<150||dist(d.cx,d.cy,m.x+m.w/2,m.y+m.h/2)<170}))continue;
      if(Math.abs(m.x+m.w/2-(bx+bw/2))<220&&m.y<by+t+110)continue; /* 이름표 자리 */
      if(Math.random()<.15)continue;
      solids.push(m)}
  });
  /* 철로 + 화물 열차 */
  var ry=Y(1240);F.rail={y:ry,x0:0,x1:W};
  var belts=[[1800,660,600,0,'h'],[2052,1080,0,330,'v'],[950,1960,800,0,'h'],[2450,1960,800,0,'h'],[640,2150,0,600,'v'],[3460,2150,0,600,'v'],[3700,600,0,500,'v']];
  belts.forEach(function(q){var hz=q[4]==='h',rc={x:X(q[0]),y:Y(q[1]),w:hz?X(q[2]):BELT_W,h:hz?BELT_W:Y(q[3])};
    rc.dx=hz?(Math.random()<.5?1:-1):0;rc.dy=hz?0:(Math.random()<.5?1:-1);F.belts.push(rc)});
  F.gaps=[];
  var wx=X(560),wl=240,wg=130,wh=60;
  while(wx+wl<W-X(560)){
    var wr={x:wx,y:ry-wh/2,w:wl,h:wh,kind:'wagon'};
    if(beltHit(wr,50)){wx+=60;continue}
    solids.push(wr);F.gaps.push({x:wx+wl+wg/2,y:ry});wx+=wl+wg;
  }
  /* 중앙 용광로 + 굴뚝 */
  var fs=Math.round(300*Math.min(fx,fy));
  F.furn={x:X(2100)-fs/2,y:Y(1600)-fs/2,w:fs,h:fs,kind:'furn'};solids.push(F.furn);
  R.comps.push({x:X(2100),y:Y(1600)+fs/2+56,n:'용광로'});
  [[1720,1470],[2480,1730],[2480,1470]].forEach(function(p){solids.push({x:X(p[0])-40,y:Y(p[1])-40,w:80,h:80,kind:'stack'})});
  /* 저장 탱크 단지 (탱크 사이 좁은 골목) */
  [[1000,1500],[1250,1500],[1000,1760],[1250,1760],[750,1630]].forEach(function(p){var s=170,c0=X(p[0]),c1=Y(p[1]),a=Math.round(s*.36),q=Math.round(s*.5);solids.push({x:c0-q,y:c1-a,w:s,h:a*2,kind:'silo',sr:q,cx:c0,cy:c1},{x:c0-a,y:c1-q,w:a*2,h:s,kind:'silo2'})});
  R.comps.push({x:X(1120),y:Y(1380),n:'저장 탱크'});
  /* 고철 야적장 */
  var sn=0,st=0;while(sn<12&&st++<400){var w0=ri(40,70),cr={x:ri(X(2800),X(3550)),y:ri(Y(1400),Y(1820)),w:w0,h:ri(40,70),kind:Math.random()<.3?'car':'crate'};
    if(solids.some(function(s){return rectsOverlap(cr,s,46)})||beltHit(cr,40))continue;solids.push(cr);sn++}
  R.comps.push({x:X(3180),y:Y(1380),n:'고철 야적장'});
}
function buildBelts(AR){
  R.fac={belts:[],vents:[],cranes:[]};
  var n=Math.round(8*AR),tr=0;
  while(R.fac.belts.length<n&&tr++<3000){
    var hz=Math.random()<.5,len=ri(420,820),w=hz?len:BELT_W,h=hz?BELT_W:len,x=ri(170,W-170-w),y=ri(170,H-170-h),rc={x:x,y:y,w:w,h:h};
    if(nearReserved(rc,30))continue;
    if(blds.some(function(b){return rectsOverlap(rc,b,40)}))continue;
    if(solids.some(function(s){return rectsOverlap(rc,s,30)}))continue;
    if(beltHit(rc,110))continue;
    rc.dx=hz?(Math.random()<.5?1:-1):0;rc.dy=hz?0:(Math.random()<.5?1:-1);
    R.fac.belts.push(rc);
  }
}
/* 증기 배관(건물 외벽에 붙은 배출구) + 크레인 제어실·하역 지점 */
function buildFactory(AR){
  /* v136: 증기 배관은 주요 이동 구간에 — ① 건물 사이 좁은 통로 ② 건물 출입구 앞길 ③ 스폰→탈출 직선 경로 순으로 후보를 모은다 */
  var F=R.fac,n=Math.round(18*AR),bl=blds.filter(function(b){return !b.vault&&!b.bank}),cA=[],cB=[],cC=[],a,b2;
  for(a=0;a<blds.length;a++)for(b2=a+1;b2<blds.length;b2++){var A=blds[a],B=blds[b2],ox0=Math.max(A.x,B.x),ox1=Math.min(A.x+A.w,B.x+B.w),oy0=Math.max(A.y,B.y),oy1=Math.min(A.y+A.h,B.y+B.h),g;
    if(ox1-ox0>80){g=B.y>A.y?B.y-(A.y+A.h):A.y-(B.y+B.h);if(g>=50&&g<=340)cA.push({x:(ox0+ox1)/2+rnd(-(ox1-ox0)*.3,(ox1-ox0)*.3),y:B.y>A.y?A.y+A.h+g/2:B.y+B.h+g/2})}
    if(oy1-oy0>80){g=B.x>A.x?B.x-(A.x+A.w):A.x-(B.x+B.w);if(g>=50&&g<=340)cA.push({x:B.x>A.x?A.x+A.w+g/2:B.x+B.w+g/2,y:(oy0+oy1)/2+rnd(-(oy1-oy0)*.3,(oy1-oy0)*.3)})}}
  bl.forEach(function(b){b.doors.forEach(function(d){var ux=d.ox-d.cx,uy=d.oy-d.cy,l=Math.hypot(ux,uy)||1;cB.push({x:d.ox+ux/l*130,y:d.oy+uy/l*130})})});
  spawns.forEach(function(sp){extracts.forEach(function(e){var L=dist(sp.x,sp.y,e.x,e.y);for(var t=360;t<L-360;t+=170)cC.push({x:sp.x+(e.x-sp.x)*t/L+rnd(-60,60),y:sp.y+(e.y-sp.y)*t/L+rnd(-60,60)})})});
  var cG=(F.gaps||[]).map(function(g){return {x:g.x,y:g.y}});
  [cG,cA,cB,cC].forEach(function(L){L.xzShuf()});
  function okV(x,y){
    if(x<150||y<150||x>W-150||y>H-150)return false;
    if(!pointFree(x,y,22))return false;
    if(blds.some(function(b){return x>b.x-20&&x<b.x+b.w+20&&y>b.y-20&&y<b.y+b.h+20}))return false;
    if(blds.some(function(b){return b.doors.some(function(d){return dist(d.cx,d.cy,x,y)<95})}))return false;
    if(nearReserved({x:x-VENT_R,y:y-VENT_R,w:VENT_R*2,h:VENT_R*2},20))return false;
    if(F.vents.some(function(v){return dist(v.x,v.y,x,y)<VENT_R*2.7}))return false;
    if(extracts.some(function(e){return dist(e.x,e.y,x,y)<300}))return false;
    return true}
  var caps=[Math.ceil(n*.35),Math.ceil(n*.55),Math.ceil(n*.85),n];
  [cG,cA,cB,cC].forEach(function(L,li){for(var q=0;q<L.length&&F.vents.length<caps[li];q++){var c=L[q];if(okV(c.x,c.y))F.vents.push({x:c.x,y:c.y,r:VENT_R,ph:rnd(0,VENT_P),st:0,tk:0,kind:li})}});
  [cG,cA,cB,cC].forEach(function(L){for(var q=0;q<L.length&&F.vents.length<n;q++){var c=L[q];if(okV(c.x,c.y))F.vents.push({x:c.x,y:c.y,r:VENT_R,ph:rnd(0,VENT_P),st:0,tk:0})}});
  /* 벨트 방향 스위치 (E 로 즉시 토글 · 모든 벨트가 반대로 돈다) */
  var ns=R.map.mk?2:1,stt=0;F.sws=[];
  while(F.sws.length<ns&&stt++<2000&&F.belts.length){
    var bb=pick(F.belts),sx,sy,end=Math.random()<.5;
    if(bb.dx){sx=end?bb.x-60:bb.x+bb.w+60;sy=bb.y+bb.h/2+(Math.random()<.5?-1:1)*rnd(0,20)}else{sx=bb.x+bb.w/2+(Math.random()<.5?-1:1)*rnd(0,20);sy=end?bb.y-60:bb.y+bb.h+60}
    if(sx<150||sy<150||sx>W-150||sy>H-150)continue;
    if(!pointFree(sx,sy,26)||onBelt(sx,sy,24)||inVent(sx,sy,40))continue;
    if(blds.some(function(b){return sx>b.x-20&&sx<b.x+b.w+20&&sy>b.y-20&&sy<b.y+b.h+20}))continue;
    if(F.sws.some(function(q){return dist(q.x,q.y,sx,sy)<1200*MF}))continue;
    var so={gen:true,sw:true,name:'벨트 방향 스위치',x:sx,y:sy,w:26,h:30,items:[],tier:0,on:false};
    conts.push(so);F.sws.push(so);
  }
  var nc=R.map.mk?2:1,ct=0;
  while(F.cranes.length<nc&&ct++<3000){
    var cx=rnd(W*.25,W*.75),cy=rnd(H*.25,H*.75);
    if(F.cranes.length&&dist(cx,cy,F.cranes[0].x,F.cranes[0].y)<1400*MF)continue;
    if(!pointFree(cx,cy,34)||onBelt(cx,cy,40)||inVent(cx,cy,60))continue;
    if(blds.some(function(b){return cx>b.x-30&&cx<b.x+b.w+30&&cy>b.y-30&&cy<b.y+b.h+30}))continue;
    if(nearReserved({x:cx-20,y:cy-20,w:40,h:40},40))continue;
    var pad=null;
    for(var pt=0;pt<300&&!pad;pt++){
      var a=rnd(0,TAU),d=rnd(650,1300)*MF,px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d,pr={x:px-75,y:py-75,w:150,h:150};
      if(px<200||py<200||px>W-200||py>H-200)continue;
      if(!pointFree(px,py,70)||beltHit(pr,20)||inVent(px,py,90))continue;
      if(blds.some(function(b){return rectsOverlap(pr,b,20)}))continue;
      if(nearReserved(pr,40))continue;
      if(conts.some(function(q){return dist(q.x,q.y,px,py)<100}))continue;
      if(F.cranes.some(function(q){return dist(q.pad.x,q.pad.y,px,py)<500}))continue;
      pad={x:px,y:py,r:70};
    }
    if(!pad)continue;
    var ix=F.cranes.length,o={gen:true,crn:true,name:'크레인 제어실'+(nc>1?' '+'AB'[ix]:''),x:cx,y:cy,w:34,h:30,items:[],tier:0,on:false,pad:pad,id:ix};
    conts.push(o);F.cranes.push(o);reserved.push({x:pad.x,y:pad.y,r:110});
  }
}
function toggleBelts(c){
  if(!R.fac||R.clock<(R.fac.swCd||0))return;R.fac.swCd=R.clock+.35;
  R.fac.belts.forEach(function(b){b.dx=-b.dx;b.dy=-b.dy});R.fac.rev=!R.fac.rev;
  sfxTick(180,.18,.1,'square');sfxTick(90,.3,.08,'sawtooth');alertScavs(c.x,c.y,300);
  toast('컨베이어 벨트 방향 전환 · 모든 벨트가 '+(R.fac.rev?'반대 방향':'원래 방향')+'으로 돕니다','#c9b458');
}
function drawSwitch(c,now){
  var rv=R.fac&&R.fac.rev,pl=.5+.5*Math.sin(now*3+c.x);
  ctx.fillStyle='#3e3d33';ctx.fillRect(c.x-13,c.y-15,26,30);ctx.strokeStyle='rgba(201,180,88,'+(.5+.4*pl)+')';ctx.lineWidth=2;ctx.strokeRect(c.x-13,c.y-15,26,30);
  ctx.fillStyle='#1d1e19';ctx.fillRect(c.x-3,c.y-10,6,20);
  ctx.strokeStyle=rv?'#e0833a':'#c9b458';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+(rv?-8:8),c.y-11);ctx.stroke();
  ctx.fillStyle=rv?'#e0833a':'#c9b458';ctx.beginPath();ctx.arc(c.x+(rv?-8:8),c.y-11,3.5,0,TAU);ctx.fill();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#e0d68a';ctx.fillText(c.name+(rv?' · 역방향':' · 정방향'),c.x,c.y-21);
}
function inVent(x,y,m){if(!R.fac)return false;var L=R.fac.vents;for(var i=0;i<L.length;i++){var v=L[i];if(dist(x,y,v.x,v.y)<v.r+(m||0))return true}return false}
/* 분출 일정은 레이드 시계(R.clock)로만 정해지므로 멀티에서도 모두 같은 순간에 터진다 */
function ventState(v){var u=((R.clock+v.ph)%VENT_P+VENT_P)%VENT_P,b0=VENT_P-VENT_BURST,w0=b0-VENT_WARN;return u>=b0?2:u>=w0?1:0}
function ventK(v){var u=((R.clock+v.ph)%VENT_P+VENT_P)%VENT_P;return u-(VENT_P-VENT_BURST-VENT_WARN)}
function useCrane(c){
  if(c.on){toast(c.name+' 가동 중','#e8a33a');return}
  c.on=true;c.dropT=CRANE_T;
  toast(c.name+' 가동 · '+CRANE_T+'초 후 하역 지점(노란 원 · 미니맵 표시)에 보급 화물이 떨어집니다. 낙하 지점 안에 있으면 깔립니다','#e8c23a');
  toast('크레인 굉음이 멀리까지 울립니다 · 스캐브가 하역 지점으로 모여듭니다','#e0533f');
  sfxTick(90,.8,.14,'sawtooth');sfxTick(60,1,.12,'square');
  alertScavs(c.x,c.y,1400);alertScavs(c.pad.x,c.pad.y,1500);
}
function craneDrop(c){
  var p=c.pad;c.dropped=true;
  shake=Math.min(shake+8,12);sfxShot(260,.9,.5);
  for(var k=0;k<26;k++){var a=rnd(0,TAU),s=rnd(80,320);parts.push({x:p.x,y:p.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,life:rnd(.3,.7),col:'#a59a7a'})}
  if(state==='raid'&&!R.spec&&dist(P.x,P.y,p.x,p.y)<p.r){P.hp-=60;P.hurt=.8;P.hitT=.9;addFloater(P.x,P.y-20,'깔림 -60','#e0533f');if(P.hp<=0){P.hp=0;endRaid('crane');return}}
  for(var i=0;i<scavs.length;i++){var s2=scavs[i];if(s2.dead||(R.mpAll&&window.MPG&&MPG.zFollow(s2))||dist(s2.x,s2.y,p.x,p.y)>=p.r)continue;s2.hp-=120;s2.hpShow=2;addFloater(s2.x,s2.y-18,'-120','#e8c23a');if(s2.hp<=0)killScav(s2,'env')}
  addContainer(p.x,p.y,3);var box=conts[conts.length-1];
  box.name='크레인 보급 화물';box.w=44;box.h=30;box.crate=true;
  box.items.push(genItem(6,true),genItem(Math.random()<.5?6:5,true),genItem(5,true),genItem(5,true),matItem('steel',20),matItem('steel',ri(12,20)),{k:'val',name:'공단 마스터 제어 코어',r:7,v:Math.round(VAL_PRICE[7]*rnd(.9,1.1)),n:1,mapUnique:'i'});
  if(window.MPG)MPG.boxLate('late:crane:'+c.id,box);
  alertScavs(p.x,p.y,1600);
  toast('보급 화물 하역 완료 · 스캐브가 몰려옵니다','#e8c23a');
}
function updFactory(dt){
  var F=R.fac,i,j;if(!F)return;
  var alive=state==='raid'&&!R.spec&&!P.downed;
  /* 벨트: 위에 있는 사람(나·스캐브)을 진행 방향으로 민다 */
  if(alive){var pb=onBelt(P.x,P.y,0);if(pb)moveEnt(P,pb.dx*BELT_SPD*dt,pb.dy*BELT_SPD*dt);
    if(!!pb!==!!P.onBelt){P.onBelt=!!pb;if(pb&&!F.beltTip){F.beltTip=1;toast('컨베이어 벨트 · 진행 방향으로 밀려납니다 (스캐브도) · 기계 소음에 발소리가 절반으로 묻힙니다','#c9b458')}}}
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||(s.cage&&s.cage.locked))continue;var sb=onBelt(s.x,s.y,0);if(sb)moveEnt(s,sb.dx*BELT_SPD*dt,sb.dy*BELT_SPD*dt)}
  /* 증기 분출 */
  for(i=0;i<F.vents.length;i++){var v=F.vents[i],st=ventState(v);
    if(st===2&&v.st!==2){v.tk=0;if(dist(v.x,v.y,P.x,P.y)<800)sfxShot(1800,.9,.10*clamp(1-dist(v.x,v.y,P.x,P.y)/800,0,1))}
    if(st===1&&v.st===0&&dist(v.x,v.y,P.x,P.y)<500)sfxTick(2400,.25,.03,'triangle');
    v.st=st;if(st!==2)continue;
    v.tk-=dt;var tick=v.tk<=0;if(tick)v.tk=.5;
    if(alive){var dp=dist(P.x,P.y,v.x,v.y);
      if(dp<v.r){var ua=Math.atan2(P.y-v.y,P.x-v.x);moveEnt(P,Math.cos(ua)*VENT_PUSH*dt,Math.sin(ua)*VENT_PUSH*dt);
        if(tick){P.hp-=VENT_DMG;P.hurt=Math.max(P.hurt,.4);addFloater(P.x,P.y-20,'증기 -'+VENT_DMG,'#e6eef2');if(!F.ventTip){F.ventTip=1;toast('증기 분출! 방어구 무시 피해 · 배출구가 하얗게 깜빡이면 1.6초 뒤 터집니다','#e6eef2')}
          if(P.hp<=0){P.hp=0;endRaid('steam');return}}}}
    for(j=0;j<scavs.length;j++){var s3=scavs[j];if(s3.dead||s3.dummy)continue;var ds=dist(s3.x,s3.y,v.x,v.y);if(ds>=v.r)continue;
      var sa=Math.atan2(s3.y-v.y,s3.x-v.x);moveEnt(s3,Math.cos(sa)*VENT_PUSH*dt,Math.sin(sa)*VENT_PUSH*dt);
      if(tick&&!(R.mpAll&&window.MPG&&MPG.zFollow(s3))){s3.hp-=VENT_SCAV;s3.hpShow=2;addFloater(s3.x,s3.y-18,'-'+VENT_SCAV,'#e6eef2');if(s3.hp<=0)killScav(s3,'env')}}
  }
  /* 크레인 */
  for(i=0;i<F.cranes.length;i++){var c=F.cranes[i];if(!c.on||c.dropped)continue;
    c.dropT-=dt;c.nt=(c.nt||0)-dt;if(c.nt<=0){c.nt=3;alertScavs(c.pad.x,c.pad.y,1200)}
    if(c.dropT<=0){craneDrop(c);if(state!=='raid')return}}
}
function drawCrane(c,now){
  var on=c.on,pl=.5+.5*Math.sin(now*(on?8:2.5)+c.x);
  ctx.fillStyle='#4a4a3a';ctx.fillRect(c.x-17,c.y-15,34,30);
  ctx.strokeStyle=on?'rgba(232,194,58,'+(.6+.4*pl)+')':'rgba(232,163,58,'+(.35+.5*pl)+')';ctx.lineWidth=2;ctx.strokeRect(c.x-17,c.y-15,34,30);
  ctx.fillStyle='#1f2119';ctx.fillRect(c.x-11,c.y-9,22,11);
  ctx.strokeStyle='#e8c23a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(c.x-6,c.y+9);ctx.lineTo(c.x+6,c.y+9);ctx.moveTo(c.x,c.y+4);ctx.lineTo(c.x,c.y+12);ctx.stroke();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=on?'#f0d870':'#e8a33a';ctx.fillText(c.name+(on&&!c.dropped?' · '+Math.ceil(c.dropT)+'초':''),c.x,c.y-21);
}
function drawFactory(now,vx,vy,vw,vh){
  var F=R.fac,i,k;
  if(F.rail&&F.rail.y>vy-40&&F.rail.y<vy+vh+40){var ry=F.rail.y,ra=Math.max(0,vx-20),rb=Math.min(W,vx+vw+20);ctx.fillStyle='#3a332b';for(k=Math.floor(ra/26)*26;k<rb;k+=26)ctx.fillRect(k,ry-26,10,52);ctx.strokeStyle='#7b7a72';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(ra,ry-16);ctx.lineTo(rb,ry-16);ctx.moveTo(ra,ry+16);ctx.lineTo(rb,ry+16);ctx.stroke()}
  /* 벨트 */
  for(i=0;i<F.belts.length;i++){var b=F.belts[i];if(b.x>vx+vw||b.x+b.w<vx||b.y>vy+vh||b.y+b.h<vy)continue;
    ctx.fillStyle='#1c1d1a';ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.fillStyle='#55534a';if(b.dx){ctx.fillRect(b.x,b.y,b.w,5);ctx.fillRect(b.x,b.y+b.h-5,b.w,5)}else{ctx.fillRect(b.x,b.y,5,b.h);ctx.fillRect(b.x+b.w-5,b.y,5,b.h)}
    ctx.save();ctx.beginPath();ctx.rect(b.x+5,b.y+5,b.w-10,b.h-10);ctx.clip();
    ctx.strokeStyle=R.fac.rev?'rgba(224,131,58,.6)':'rgba(201,180,88,.55)';ctx.lineWidth=4;ctx.beginPath();
    var off=(now*BELT_SPD)%36,len=b.dx?b.w:b.h;
    for(k=-36;k<len+36;k+=36){var t=b.dx>0||b.dy>0?k+off:k-off+36;
      if(b.dx){var cx=b.x+t,cy=b.y+b.h/2,s=b.dx*16;ctx.moveTo(cx-s,cy-b.h*.28);ctx.lineTo(cx,cy);ctx.lineTo(cx-s,cy+b.h*.28)}
      else{var cx2=b.x+b.w/2,cy2=b.y+t,s2=b.dy*16;ctx.moveTo(cx2-b.w*.28,cy2-s2);ctx.lineTo(cx2,cy2);ctx.lineTo(cx2+b.w*.28,cy2-s2)}}
    ctx.stroke();ctx.restore();
    ctx.fillStyle='#34362f';var rl=b.dx?[b.x-10,b.y-4,12,b.h+8,b.x+b.w-2,b.y-4,12,b.h+8]:[b.x-4,b.y-10,b.w+8,12,b.x-4,b.y+b.h-2,b.w+8,12];ctx.fillRect(rl[0],rl[1],rl[2],rl[3]);ctx.fillRect(rl[4],rl[5],rl[6],rl[7]);
  }
  /* 하역 지점 */
  for(i=0;i<F.cranes.length;i++){var c=F.cranes[i],p=c.pad;if(p.x<vx-120||p.x>vx+vw+120||p.y<vy-120||p.y>vy+vh+120)continue;
    if(c.dropped){ctx.fillStyle='rgba(60,55,40,.5)';ctx.beginPath();ctx.arc(p.x,p.y,p.r*.9,0,TAU);ctx.fill();continue}
    ctx.strokeStyle=c.on?'rgba(232,194,58,'+(.6+.4*Math.sin(now*8))+')':'rgba(232,194,58,.35)';ctx.lineWidth=3;ctx.setLineDash([12,9]);ctx.lineDashOffset=-now*16;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='rgba(232,194,58,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-22,p.y-22);ctx.lineTo(p.x+22,p.y+22);ctx.moveTo(p.x+22,p.y-22);ctx.lineTo(p.x-22,p.y+22);ctx.stroke();
    if(c.on){var f=clamp(1-c.dropT/CRANE_T,0,1);ctx.fillStyle='rgba(0,0,0,'+(.15+.35*f)+')';ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.3+.65*f),0,TAU);ctx.fill();
      ctx.fillStyle='#f0d870';ctx.font='900 18px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('낙하 '+Math.ceil(c.dropT)+'초',p.x,p.y-p.r-8)}
    else{ctx.fillStyle='rgba(232,194,58,.6)';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('하역 지점',p.x,p.y-p.r-6)}
  }
  /* 증기 배관 */
  for(i=0;i<F.vents.length;i++){var v=F.vents[i];if(v.x<vx-v.r||v.x>vx+vw+v.r||v.y<vy-v.r||v.y>vy+vh+v.r)continue;
    var st=ventState(v),u=ventK(v);
    ctx.fillStyle='#2a2c28';ctx.fillRect(v.x-14,v.y-14,28,28);ctx.strokeStyle=st?'#d8dfe2':'#5c5f57';ctx.lineWidth=2;ctx.strokeRect(v.x-14,v.y-14,28,28);
    ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.beginPath();for(k=-8;k<=8;k+=8){ctx.moveTo(v.x-10,v.y+k);ctx.lineTo(v.x+10,v.y+k)}ctx.stroke();
    if(st===0){ctx.strokeStyle='rgba(200,210,214,.14)';ctx.lineWidth=1.5;ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(v.x,v.y,v.r,0,TAU);ctx.stroke();ctx.setLineDash([])}
    else if(st===1){var wf=clamp(u/VENT_WARN,0,1),bl=.5+.5*Math.sin(now*22);ctx.fillStyle='rgba(230,238,242,'+(.06+.12*wf*bl)+')';ctx.beginPath();ctx.arc(v.x,v.y,v.r,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(240,246,250,'+(.4+.5*bl)+')';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(v.x,v.y,v.r,0,TAU);ctx.stroke();
      ctx.fillStyle='#f0f6fa';ctx.font='900 13px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('증기 주의',v.x,v.y-v.r-6)}
    else{ /* 분출 중: 중심에서 뿜어져 나와 퍼지며 옅어지는 증기 덩어리 */
      var qv=vq(),nv=qv>=3?14:qv>=2?9:5,cg=ctx.createRadialGradient(v.x,v.y,4,v.x,v.y,v.r*.9);
      cg.addColorStop(0,'rgba(240,246,250,.5)');cg.addColorStop(1,'rgba(225,232,236,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(v.x,v.y,v.r*.9,0,TAU);ctx.fill();
      for(k=0;k<nv;k++){
        var tt=(now*.55+hsh(k*3.3+v.ph))%1,an=hsh(k*7.1+v.ph)*TAU+Math.sin(now*.7+k)*.35,rr=v.r*.85*easeOut(tt);
        puffAt('238,244,248',v.x+Math.cos(an)*rr,v.y+Math.sin(an)*rr,v.r*(.16+.34*tt),.5*(1-tt)*(1-tt)+.04);
      }
      ctx.globalAlpha=1;
      if(qv>=2){var sc=ctx.createRadialGradient(v.x,v.y,0,v.x,v.y,26);sc.addColorStop(0,'rgba(255,255,255,.9)');sc.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sc;ctx.beginPath();ctx.arc(v.x,v.y,26,0,TAU);ctx.fill()}}
  }
}

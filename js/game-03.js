'use strict';
/* ===== 실내 맵(화학 공단): 외벽 + 북/남 방 열 + 가운데 공장 홀. 탈출구는 정문(남)·후문(북) ===== */
var indoorWps=[],indoorDoors=[],indoorRooms=[];
/* 스폰에서 걸어갈 수 없는 밀폐 구역(엄폐물로 막힌 틈)을 찾아 전리품·웨이포인트·스캐브 스폰에서 제외 */
function finishIndoor(){
  var cs=20,nx=Math.ceil(W/cs),ny=Math.ceil(H/cs),blk=new Uint8Array(nx*ny),i,j;
  for(i=0;i<solids.length;i++){var s=solids[i],x0=Math.max(0,Math.floor((s.x-16)/cs)),x1=Math.min(nx-1,Math.floor((s.x+s.w+16)/cs)),y0=Math.max(0,Math.floor((s.y-16)/cs)),y1=Math.min(ny-1,Math.floor((s.y+s.h+16)/cs));
    for(var yy=y0;yy<=y1;yy++)for(var xx=x0;xx<=x1;xx++)blk[yy*nx+xx]=1}
  var sp=spawns[R.spIdx],q=[Math.floor(sp.y/cs)*nx+Math.floor(sp.x/cs)],seen=new Uint8Array(nx*ny);seen[q[0]]=1;blk[q[0]]=0;
  if(R.hosp)R.hosp.seeds.forEach(function(p0){var k0=Math.floor(p0.y/cs)*nx+Math.floor(p0.x/cs);if(!seen[k0]){seen[k0]=1;blk[k0]=0;q.push(k0)}});
  for(i=0;i<q.length;i++){var c=q[i],cx=c%nx,cy=(c/nx)|0,d=[[1,0],[-1,0],[0,1],[0,-1]];
    for(j=0;j<4;j++){var ax=cx+d[j][0],ay=cy+d[j][1];if(ax<0||ay<0||ax>=nx||ay>=ny)continue;var k=ay*nx+ax;if(seen[k]||blk[k])continue;seen[k]=1;q.push(k)}}
  R.rch={seen:seen,nx:nx,ny:ny,cs:cs};
  conts=conts.filter(function(c){return c.lock||c.gen||c.buried||c.sealed||rchNear(c.x,c.y,34)}); /* v150: 바위 속 매몰 상자는 걸어서 못 가도 남긴다 (파내서 여는 상자) */
  wps=wps.filter(function(w){return rchOK(w.x,w.y)});
}
function rchOK(x,y){var r=R.rch;if(!r)return true;var cx=Math.floor(x/r.cs),cy=Math.floor(y/r.cs);return cx>=0&&cy>=0&&cx<r.nx&&cy<r.ny&&!!r.seen[cy*r.nx+cx]}
function rchNear(x,y,m){return rchOK(x,y)||rchOK(x+m,y)||rchOK(x-m,y)||rchOK(x,y+m)||rchOK(x,y-m)}
function setupIndoor(){
  if(R.map.lab){setupLab();return}
  if(R.map.hosp){setupHosp();return}
  if(R.map.shaft){setupShaft();return}
  spawns=[[300,H/2-500],[300,H/2+500],[W-300,H/2-500],[W-300,H/2+500]].map(function(c){return {x:c[0],y:c[1]}});
  R.spIdx=ri(0,3);
  extracts=[{x:W/2,y:H-114,r:80,id:'정문'},{x:W/2,y:114,r:80,id:'후문'}];
  reserved=[];
  spawns.forEach(function(s){reserved.push({x:s.x,y:s.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
  reserved.push({x:W/2,y:911,r:240},{x:W/2,y:H-911,r:240});
}
function ibWallH(x1,x2,y,th,gaps){
  var cur=x1;
  gaps.slice().sort(function(a,b){return a[0]-b[0]}).forEach(function(g){
    var a=g[0]-g[1]/2,b=g[0]+g[1]/2;
    if(a>cur)solids.push({x:cur,y:y,w:a-cur,h:th});
    cur=b;indoorDoors.push({x:g[0],y:y+th/2});indoorWps.push({x:g[0],y:y-70},{x:g[0],y:y+th+70});
  });
  if(cur<x2)solids.push({x:cur,y:y,w:x2-cur,h:th});
}
function ibWallV(x,y1,y2,th,gaps){
  var cur=y1;
  gaps.slice().sort(function(a,b){return a[0]-b[0]}).forEach(function(g){
    var a=g[0]-g[1]/2,b=g[0]+g[1]/2;
    if(a>cur)solids.push({x:x,y:cur,w:th,h:a-cur});
    cur=b;indoorDoors.push({x:x+th/2,y:g[0]});indoorWps.push({x:x-70,y:g[0]},{x:x+th+70,y:g[0]});
  });
  if(cur<y2)solids.push({x:x,y:cur,w:th,h:y2-cur});
}
function ibScatter(n,x1,y1,x2,y2,kinds,tank){
  var made=0,tr=0;
  while(made<n&&tr++<500){
    var kind=tank?'tank':wpick(kinds),w,h;
    if(kind==='tank'){w=ri(110,180);h=ri(110,180)}
    else if(kind==='crate'){w=h=ri(36,64)}
    else if(kind==='barrier'){if(Math.random()<.5){w=ri(100,140);h=26}else{w=26;h=ri(100,140)}}
    else{if(Math.random()<.5){w=96;h=46}else{w=46;h=96}}
    if(x2-w<x1||y2-h<y1)continue;
    var cx=ri(x1,x2-w),cy=ri(y1,y2-h),cr={x:cx,y:cy,w:w,h:h,kind:kind};
    if(nearReserved(cr,30))continue;
    if(indoorDoors.some(function(d){return dist(cx+w/2,cy+h/2,d.x,d.y)<120+Math.max(w,h)/2}))continue;
    if(solids.some(function(s){return rectsOverlap(cr,s,s.kind?30:26)}))continue;
    solids.push(cr);made++;
  }
}
function buildIndoor(){
  if(R.map.lab){buildLab();return}
  if(R.map.hosp){buildHosp();return}
  if(R.map.shaft){buildShaft();return}
  var MP=R.map,t=22,ot=28,yN=900,yS=H-922,bx=100,by=100,bx2=W-100,by2=H-100,i;
  indoorWps=[];indoorDoors=[];
  floors.push({x:bx,y:by,w:bx2-bx,h:by2-by,col:'#3b3f33'});
  /* 외벽: 북쪽 = 후문, 남쪽 = 정문 */
  ibWallH(bx,bx2,by,ot,[[W/2,200]]);
  ibWallH(bx,bx2,by2-ot,ot,[[W/2,200]]);
  ibWallV(bx,by+ot,by2-ot,ot,[]);
  ibWallV(bx2-ot,by+ot,by2-ot,ot,[]);
  /* 홀 경계벽(방 문 + 가운데 로비 개구부) */
  var door=[[400,140],[1050,140],[W/2,360],[W-1250,140],[W-600,140]];
  ibWallH(bx+ot,bx2-ot,yN,t,door);
  ibWallH(bx+ot,bx2-ot,yS,t,door);
  /* 방 칸막이 */
  var X=[bx+ot,700,1400,W-1400,W-700,bx2-ot],rooms=[];
  for(i=1;i<5;i++){ibWallV(X[i],by+ot,yN,t,[[500,130]]);ibWallV(X[i],yS+t,by2-ot,t,[[(yS+t+by2-ot)/2,130]])}
  for(i=0;i<5;i++){rooms.push({x:X[i],y:by+ot,w:X[i+1]-X[i],h:yN-by-ot});rooms.push({x:X[i],y:yS+t,w:X[i+1]-X[i],h:by2-ot-yS-t})}
  indoorRooms=rooms;
  /* 홀 안 컨베이어 라인(자유 벽) */
  solids.push({x:520,y:1180,w:560,h:18},{x:W-1080,y:1180,w:560,h:18},{x:520,y:1810,w:560,h:18},{x:W-1080,y:1810,w:560,h:18});
  if(MP.gas)setupReactor({x:bx+ot,y:yN+t,w:bx2-bx-2*ot,h:yS-yN-t}); /* v285: 반응로 과압 */
  /* 엄폐물: 탱크·지게차·상자 */
  var hx1=160,hy1=yN+t+30,hx2=W-160,hy2=yS-30;
  ibScatter(8,hx1,hy1,hx2,hy2,null,true);
  ibScatter(34,hx1,hy1,hx2,hy2,MP.ck);
  rooms.forEach(function(rm){ibScatter(2,rm.x+10,rm.y+10,rm.x+rm.w-10,rm.y+rm.h-10,MP.ck)});
  /* 전리품: 방 안(건물 등급), 홀(야외 등급) */
  rooms.forEach(function(rm){
    var n=ri(2,4);
    for(var q=0;q<n;q++)for(var a=0;a<20;a++){
      var x=rnd(rm.x+34,rm.x+rm.w-34),y=rnd(rm.y+34,rm.y+rm.h-34);
      if(indoorDoors.some(function(d){return dist(d.x,d.y,x,y)<90}))continue;
      if(!pointFree(x,y,22)||nearReserved({x:x-10,y:y-10,w:20,h:20},0))continue;
      if(conts.some(function(c){return dist(c.x,c.y,x,y)<40}))continue;
      addContainer(x,y,wpick(R.mode.bld));break;
    }
  });
  var hn=0,htr=0;
  while(hn<MP.out&&htr++<800){
    var ox=rnd(170,W-170),oy=rnd(yN+t+40,yS-40);
    if(!pointFree(ox,oy,26)||nearReserved({x:ox-10,y:oy-10,w:20,h:20},0))continue;
    if(conts.some(function(c){return dist(c.x,c.y,ox,oy)<40}))continue;
    addContainer(ox,oy,wpick(R.mode.out));hn++;
  }
  if(MP.gas){ /* v286: 사격으로 터지는 드럼통 — 홀 12개 + 방 4개, 3개 중 1개는 독성(노랑) */
    R.drm=[];var dn=0,dtr=0;
    while(dn<16&&dtr++<1500){
      var dx,dy;
      if(dn<12){dx=rnd(170,W-170);dy=rnd(yN+t+40,yS-40)}else{var drm0=pick(rooms);dx=rnd(drm0.x+30,drm0.x+drm0.w-30);dy=rnd(drm0.y+30,drm0.y+drm0.h-30)}
      var dr={x:dx-13,y:dy-13,w:26,h:26,kind:'drum'};
      if(!pointFree(dx,dy,24)||nearReserved(dr,20))continue;
      if(indoorDoors.some(function(q){return dist(q.x,q.y,dx,dy)<110}))continue;
      if(conts.some(function(c){return dist(c.x,c.y,dx,dy)<44}))continue;
      if(R.drm.some(function(q){return dist(q.x,q.y,dx,dy)<70}))continue;
      dr.di=R.drm.length;solids.push(dr);
      R.drm.push({i:dr.di,x:dx,y:dy,rect:dr,t:dn%3===2?'g':'x',hp:DRUM_HP,dead:false,hitT:0,fuse:0});dn++;
    }
  }
}
/* ===== 지하 연구소: 3×3 구역(중앙 = 격리실) · 발전기 3대 · 엘리베이터 2 + 비상 계단 1 ===== */
var GEN_HOLD=8;
var LX=[128,1300,2500,3672],LY=[128,1000,1990,2872],LAB_R=380,labC=null,labCtx=null;
function setupLab(){
  spawns=[[300,300],[W-300,300],[300,H-300],[W-300,H-300]].map(function(c){return {x:c[0],y:c[1]}});
  R.spIdx=ri(0,3);
  extracts=[{x:1900,y:262,r:80,id:'엘리베이터 1',sid:'E1',power:0},{x:1900,y:H-262,r:80,id:'엘리베이터 2',sid:'E2',power:1},{x:3360,y:1500,r:80,id:'비상 계단',sid:'S',t:14,noisy:true}];
  reserved=[];
  spawns.forEach(function(s){reserved.push({x:s.x,y:s.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
  var cells=[],r,c;
  for(r=0;r<3;r++)for(c=0;c<3;c++)cells.push({x:LX[c],y:LY[r],w:LX[c+1]-LX[c],h:LY[r+1]-LY[r],on:false});
  R.lab={cells:cells,gens:[],n:0,open:false,lock:null};
  /* 발전기: [x,y,점등 구역들] — 1번=엘리베이터 1(북), 2번=엘리베이터 2(남), 3번=격리실 전력만 */
  [[3260,600,[2,1]],[500,2400,[6,7]],[500,1500,[3,0]]].forEach(function(g,i){
    var o={gen:true,id:i,name:'발전기 '+(i+1),x:g[0],y:g[1],w:36,h:28,items:[],tier:0,on:false,lights:g[2],nt:0,noiseT:0};
    R.lab.gens.push(o);conts.push(o);reserved.push({x:g[0],y:g[1],r:80});
  });
}
function buildLab(){
  var MP=R.map,t=22,ot=28,bx=100,by=100,bx2=W-100,by2=H-100,L=R.lab,cells=L.cells;
  indoorWps=[];indoorDoors=[];
  floors.push({x:bx,y:by,w:bx2-bx,h:by2-by,col:'#2d3137'});
  ibWallH(bx,bx2,by,ot,[]);ibWallH(bx,bx2,by2-ot,ot,[]);ibWallV(bx,by+ot,by2-ot,ot,[]);ibWallV(bx2-ot,by+ot,by2-ot,ot,[]);
  /* 구역 칸막이: 중앙 격리실은 남쪽 문 하나뿐이고 그 문은 전력이 올 때까지 잠김 */
  ibWallH(LX[0],LX[3],LY[1],t,[[420,160],[1000,160],[2850,160],[3400,160]]);
  ibWallH(LX[0],LX[3],LY[2],t,[[420,160],[1000,160],[1900,160],[2850,160],[3400,160]]);
  ibWallV(LX[1],LY[0],LY[3],t,[[560,160],[2430,160]]);
  ibWallV(LX[2],LY[0],LY[3],t,[[560,160],[2430,160]]);
  var lk={x:1820,y:LY[2],w:160,h:t,kind:'lock',vid:'격리'};solids.push(lk);L.lock=lk;
  cells.forEach(function(c,ix){
    if(ix===4)ibScatter(3,c.x+t+80,c.y+t+80,c.x+c.w-t-80,c.y+c.h-t-80,MP.ck);
    else ibScatter(ri(5,7),c.x+40,c.y+40,c.x+c.w-40,c.y+c.h-40,MP.ck);
  });
  cells.forEach(function(c,ix){
    if(ix===4)return;
    var n=ri(3,5);
    for(var q=0;q<n;q++)for(var a=0;a<25;a++){
      var x=rnd(c.x+60,c.x+c.w-60),y=rnd(c.y+60,c.y+c.h-60);
      if(indoorDoors.some(function(d){return dist(d.x,d.y,x,y)<90}))continue;
      if(!pointFree(x,y,22)||nearReserved({x:x-10,y:y-10,w:20,h:20},0))continue;
      if(conts.some(function(c2){return dist(c2.x,c2.y,x,y)<40}))continue;
      addContainer(x,y,wpick(R.mode.bld));break;
    }
  });
  indoorRooms=cells;
}
/* ===== v271: 실험체 격리 수조 — 발전기 옆 수조에 잠들어 있다가 그 발전기를 켜면 깨진다.
   v272: 실험체는 근접 전용. 부끄부끄처럼 쳐다보면 멈추고, 안 볼 때만 빠르게 다가온다 ===== */
var SUBJ_FAST=250,SUBJ_VIEW=.87,SUBJ_CREEP=30; /* v283: 쳐다보는 동안에도 초당 SUBJ_CREEP px 로 조금씩 기어 온다 */ /* 조준 방향 좌우 약 50도 안이면 '보는 중' */
function subjSeenBy(s,q){return dist(s.x,s.y,q.x,q.y)<VIS_R&&angDiff(Math.atan2(s.y-q.y,s.x-q.x),q.ang)<SUBJ_VIEW&&los(q.x,q.y,s.x,s.y)}
/* 누구든(멀티는 살아 있는 모든 플레이어) 쳐다보고 있으면 true. 내 화면은 어둠·연막까지 따진다 */
function subjWatched(s){
  if(state==='raid'&&!R.spec&&!P.downed&&subjSeenBy(s,P)&&canSee(s.x,s.y))return true;
  if(R.mpAll&&window.MPG){var l=MPG.alive();for(var i=0;i<l.length;i++)if(subjSeenBy(s,l[i]))return true}
  return false;
}
function buildTanks(){
  var L=R.lab,per=R.mode.id==='n'?2:R.mode.id==='c'?3:4,tier=R.mode.id==='n'?2:R.mode.id==='c'?3:4;
  L.tanks=[];
  L.gens.forEach(function(g,gi){
    var made=0;
    for(var tr=0;tr<600&&made<per;tr++){
      var an=rnd(0,TAU),r=rnd(110,tr<400?330:520),x=g.x+Math.cos(an)*r,y=g.y+Math.sin(an)*r;
      if(x<170||y<170||x>W-170||y>H-170||!pointFree(x,y,30))continue;
      if(tr<400&&!los(x,y,g.x,g.y))continue;
      if(conts.some(function(c){return dist(c.x,c.y,x,y)<60})||L.tanks.some(function(t){return dist(t.x,t.y,x,y)<80}))continue;
      var t={x:x,y:y,g:gi,locked:true};L.tanks.push(t);made++;
      var z=spawnScav(x,y,tier);
      z.subj=true;z.cage=t;z.helmet=null;z.armor=null;z.melee=true;z.noGun=true;z.ammo=0;z.w.mag.n=0;
      z.mdmg=16+tier*4;z.msp=SUBJ_FAST;z.vis=380+tier*30;z.ang=rnd(0,TAU);
      scavs.push(z);
    }
  });
}
function releaseTanks(gi){
  var L=R.lab;if(!L||!L.tanks)return 0;
  var g=L.gens[gi],n=0;
  L.tanks.forEach(function(t){
    if(t.g!==gi||!t.locked)return;
    t.locked=false;spark(t.x,t.y,'#7fe0c0',18);
    scavs.forEach(function(z){if(z.cage!==t||z.dead)return;z.cage=null;n++;
      z.state='search';z.target={x:g.x+rnd(-40,40),y:g.y+rnd(-40,40)};z.searchT=0;z.alertT=-6;z.react=0});
  });
  if(n){toast('격리 수조 파손 · 실험체 '+n+'체가 풀려났습니다 (쳐다보면 멈춥니다)','#e0533f');sfxTick(900,.18,.1,'square');sfxTick(90,.6,.14,'sawtooth')}
  return n;
}
/* 수조: under=바닥 받침(스캐브 아래), 아니면 유리(스캐브 위). 깨진 뒤에는 파편만 남는다 */
function drawTanks(under,vx,vy,vw,vh,now){
  var L=R.lab;if(!L||!L.tanks)return;
  L.tanks.forEach(function(t){
    if(t.x<vx-40||t.x>vx+vw+40||t.y<vy-40||t.y>vy+vh+40||!canSee(t.x,t.y))return;
    ctx.save();ctx.translate(t.x,t.y);
    if(under){
      ctx.fillStyle='#1d2427';ctx.beginPath();ctx.arc(0,0,25,0,TAU);ctx.fill();
      ctx.fillStyle=t.locked?'rgba(80,200,160,.35)':'rgba(80,200,160,.14)';ctx.beginPath();ctx.arc(0,0,21,0,TAU);ctx.fill();
      if(!t.locked){ctx.fillStyle='rgba(190,235,230,.55)';for(var i=0;i<9;i++){var a=i*2.4+t.x,d=14+(i*7)%22;ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d,4,2)}}
    }else{
      ctx.strokeStyle=t.locked?'rgba(160,240,220,.85)':'rgba(120,160,160,.6)';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,23,0,t.locked?TAU:TAU*.55);ctx.stroke();
      if(t.locked){ctx.fillStyle='rgba(90,220,180,.18)';ctx.beginPath();ctx.arc(0,0,22,0,TAU);ctx.fill();
        ctx.fillStyle='rgba(220,255,245,.7)';for(var k=0;k<3;k++){var by=16-((now*14+k*13+t.y)%32);ctx.beginPath();ctx.arc(-9+k*9,by,1.6,0,TAU);ctx.fill()}}
    }
    ctx.restore();
  });
}
/* 격리실 금고는 도달성 필터 뒤에 배치 (닫힌 방이라 필터에 걸리기 때문). 상자마다 신화(Ⅵ)급 물건 2개 보장 */
function finishLab(){
  var c=R.lab.cells[4],n=0,tr=0;
  while(n<3&&tr++<400){
    var x=rnd(c.x+120,c.x+c.w-120),y=rnd(c.y+120,c.y+c.h-120);
    if(!pointFree(x,y,24))continue;
    if(conts.some(function(k){return dist(k.x,k.y,x,y)<60}))continue;
    conts.push({x:x,y:y,w:32,h:22,tier:3,name:'격리실 보관 금고',items:[genItem(6),genItem(6),genItem(5),genItem(rollRarity(3)),matItem('sample',ri(6,9))],opened:false,ph:Math.random()*6,safe:true});
    n++;
  }
}
function labLit(x,y){var L=R.lab;if(!L)return false;for(var i=0;i<L.cells.length;i++){var c=L.cells[i];if(c.on&&x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h)return true}return false}
function labGenOn(i){return !!(R.lab&&R.lab.gens[i]&&R.lab.gens[i].on)}

/* ============ 황무지 유물 제단: 석실 + 봉쇄 + 근접 수호자 ============ */
var ALT_HOLD=8,ALT_W=600,ALT_T=16,ALT_GATE=150;
function altLeft(c){var n=0;for(var i=0;i<scavs.length;i++)if(scavs[i].altRef===c&&!scavs[i].dead)n++;return n+(c.spawnT>0?1:0)}
function buildAltars(){
  R.alt=[];
  var w=ALT_W,t=ALT_T,g=ALT_GATE;
  /* 고정 4곳: 지도 4사분면, 입구는 맵 중앙을 향함 */
  var pts=[[.27,.29,3],[.73,.29,2],[.27,.71,3],[.73,.71,2]];
  for(var pi=0;pi<pts.length;pi++){
    var cx=Math.round(W*pts[pi][0]),cy=Math.round(H*pts[pi][1]),side=pts[pi][2],x=cx-w/2,y=cy-w/2,rc={x:x,y:y,w:w,h:w},walls=[],gate;
    function seg(a,b,c2,d){if(c2>0&&d>0)walls.push({x:a,y:b,w:c2,h:d,keep:true})}
    if(side===0){seg(x,y,w/2-g/2,t);seg(cx+g/2,y,w/2-g/2,t);gate={x:cx-g/2,y:y,w:g,h:t}}else seg(x,y,w,t);
    if(side===1){seg(x,y+w-t,w/2-g/2,t);seg(cx+g/2,y+w-t,w/2-g/2,t);gate={x:cx-g/2,y:y+w-t,w:g,h:t}}else seg(x,y+w-t,w,t);
    if(side===2){seg(x,y+t,t,w/2-g/2-t);seg(x,cy+g/2,t,w/2-g/2-t);gate={x:x,y:cy-g/2,w:t,h:g}}else seg(x,y+t,t,w-2*t);
    if(side===3){seg(x+w-t,y+t,t,w/2-g/2-t);seg(x+w-t,cy+g/2,t,w/2-g/2-t);gate={x:x+w-t,y:cy-g/2,w:t,h:g}}else seg(x+w-t,y+t,t,w-2*t);
    walls.forEach(function(q){solids.push(q)});
    floors.push({x:x,y:y,w:w,h:w,col:'#3a352c'});
    gate.kind='altgate';gate.keep=true;
    var c={gen:true,alt:true,name:'유물 제단',x:cx,y:cy,w:40,h:40,items:[],tier:0,on:false,cleared:false,spawnT:0,gate:gate,arena:rc};
    conts.push(c);R.alt.push(c);reserved.push({x:cx,y:cy,r:w*.8});
  }
}
function useAlt(c,remote){
  if(c.on)return;
  if(!remote)mpEv({k:'alt',i:R.alt.indexOf(c)});
  c.on=true;c.spawnT=3;
  solids.push(c.gate);buildMiniStatic();
  toast('제단 활성화! 석실 입구가 봉쇄되었습니다 · 수호자를 모두 처치해야 나갈 수 있습니다','#c27cf0');
  sfxTick(90,.9,.14,'sawtooth');sfxTick(60,1.1,.12,'square');shake=Math.min(shake+8,12);
  for(var k=0;k<24;k++){var a=rnd(0,TAU),sp=rnd(80,300);parts.push({x:c.x,y:c.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0,life:rnd(.3,.7),col:'#c27cf0'})}
}
function mkGuardian(c,x,y){
  var m=R.mode,s=spawnScav(x,y,m.id==='n'?3:m.id==='c'?4:5);
  s.guardian=true;s.altRef=c;s.melee=true;s.noGun=true;s.ammo=0;s.w.mag.n=0;s.helmet=null;s.armor=null;
  s.hp=s.maxhp=Math.round(s.maxhp*3);s.r=17;s.mdmg=m.id==='n'?28:m.id==='c'?34:40;s.msp=165;s.vis=900;
  s.reactT=.1;s.stunImm=99999;
  return s;
}
function spawnGuardians(c){
  var m=R.mode,n=m.id==='n'?2:m.id==='c'?3:4,k=0,tr=0,sent=[],tag='g'+R.alt.indexOf(c);
  c.deployed=true;
  while(k<n&&tr++<300){
    var a=rnd(0,TAU),d=rnd(130,240),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;
    if(!pointFree(x,y,18)||dist(x,y,P.x,P.y)<60)continue;
    var s=reinforce(tag,x,y,function(){return mkGuardian(c,x,y)});if(!s)break;
    s.state='combat';s.react=9;s.lostT=0;s.lastKnown={x:P.x,y:P.y};s.target={x:P.x,y:P.y};
    scavs.push(s);sent.push(s);k++;spark(x,y,'#c27cf0',18);
  }
  sendDeploy(sent);
  toast('수호자 '+k+'기가 깨어났습니다','#c27cf0');sfxTick(140,.5,.14,'sawtooth');
}
function updAlt(dt){
  for(var i=0;i<R.alt.length;i++){var c=R.alt[i];
    if(!c.on||c.cleared)continue;
    if(c.spawnT>0){c.spawnT-=dt;if(c.spawnT>0)continue;c.spawnT=0}else if(!R.mpAll||c.deployed)continue;
    if(evAuth()){spawnGuardians(c);if(!altLeft(c))altCheck(c)}}
}
function altCheck(c){
  if(c.cleared||c.spawnT>0||(R.mpAll&&!c.deployed))return;
  for(var i=0;i<scavs.length;i++)if(scavs[i].altRef===c&&!scavs[i].dead)return;
  c.cleared=true;
  solids=solids.filter(function(q){return q!==c.gate});wallDirty=true;
  var items=[matItem('relic',ri(3,5)),genItem(Math.random()<.5?6:5,true),genItem(5,true)];
  if(Math.random()<.5)items.push(genItem(rollRarity(3),true));
  if(Math.random()<.05)items.push({k:'val',name:pick(VALS[7]),r:7,v:Math.round(VAL_PRICE[7]*rnd(.85,1.2)),n:1});
  conts.push({x:c.x+54,y:c.y,w:40,h:26,tier:3,name:'유물 상자',items:items,opened:false,ph:Math.random()*6});
  if(window.MPG)MPG.boxLate('late:alt:'+R.alt.indexOf(c),conts[conts.length-1]);
  toast('수호자 전멸 · 석실 입구가 열렸습니다 · 제단 옆에 유물 상자가 나타났습니다','#e8a33a');
  sfxTick(660,.15,.1,'triangle');sfxTick(990,.18,.1,'triangle');
}
function drawAlt(c,now){
  var x=c.x,y=c.y,on=c.on&&!c.cleared,dead=c.cleared,pl=.5+.5*Math.sin(now*(on?7:2.2)+c.x);
  var gl=dead?'106,100,80':on?'210,90,240':'240,190,100',SC=1;
  ctx.save();ctx.translate(x,y);ctx.scale(SC,SC);ctx.translate(-x,-y);
  /* 바닥 의식 원 + 룬 */
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle='rgba('+gl+','+(dead?.25:.3+.25*pl)+')';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,78,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(0,0,60,0,TAU);ctx.stroke();
  ctx.rotate(dead?0:now*(on?.9:.18));
  for(var i=0;i<12;i++){ctx.rotate(TAU/12);ctx.fillStyle='rgba('+gl+','+(dead?.25:.35+.3*pl)+')';ctx.fillRect(64,-2,10,4)}
  ctx.restore();
  /* 네 모서리 기둥 */
  [[-34,-34],[34,-34],[-34,34],[34,34]].forEach(function(p){
    ctx.fillStyle='#2f2b24';ctx.fillRect(x+p[0]-6,y+p[1]-6,12,12);
    ctx.fillStyle='#4d473a';ctx.fillRect(x+p[0]-4,y+p[1]-4,8,8);
    if(!dead){ctx.fillStyle='rgba('+gl+','+(.5+.4*pl)+')';ctx.beginPath();ctx.arc(x+p[0],y+p[1],2.6,0,TAU);ctx.fill()}
  });
  /* 계단식 석단 */
  ctx.fillStyle='#3a362c';ctx.fillRect(x-26,y-26,52,52);
  ctx.fillStyle='#4d483b';ctx.fillRect(x-20,y-20,40,40);
  ctx.fillStyle='#615b4b';ctx.fillRect(x-14,y-14,28,28);
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=1.5;ctx.strokeRect(x-26,y-26,52,52);ctx.strokeRect(x-20,y-20,40,40);ctx.strokeRect(x-14,y-14,28,28);
  /* 중앙 유물 결정 */
  ctx.fillStyle='rgba('+gl+','+(.18+.14*pl)+')';ctx.beginPath();ctx.arc(x,y,16+3*pl,0,TAU);ctx.fill();
  var hv=dead?0:Math.sin(now*2.5)*1.5;
  ctx.fillStyle=dead?'#6a6450':on?'rgba(215,110,245,'+(.75+.25*pl)+')':'rgba(245,205,120,'+(.8+.2*pl)+')';
  ctx.beginPath();ctx.moveTo(x,y-11+hv);ctx.lineTo(x+7,y+hv);ctx.lineTo(x,y+11+hv);ctx.lineTo(x-7,y+hv);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=1;ctx.stroke();
  ctx.restore();
  ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=dead?'#9a9580':on?'#d9a0f5':'#e8a33a';
  ctx.fillText(c.name+(c.on?(c.cleared?' · 정리됨':' · 수호자 '+altLeft(c)):''),x,y-44);
}
function drawGuardian(s,now){
  var x=s.x,y=s.y,wk=Math.sin(now*9+s.x)*(s.spd>20?1:.25),pl=.5+.5*Math.sin(now*4+s.y);
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(160,80,220,'+(.10+.08*pl)+')';ctx.beginPath();ctx.arc(0,0,24,0,TAU);ctx.fill();
  ctx.rotate(s.ang);
  var fl=s.meleeT>.55?7:0; /* 공격 직후 주먹 내밀기 */
  /* 주먹 (돌덩이) */
  ctx.fillStyle='#5b5a55';ctx.strokeStyle='#0c0e0b';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(11+fl+wk*2,-12,6.5,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(11+fl-wk*2,12,6.5,0,TAU);ctx.fill();ctx.stroke();
  /* 어깨 바위 */
  ctx.fillStyle='#6e6d66';
  ctx.beginPath();ctx.arc(-1,-14,8,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(-1,14,8,0,TAU);ctx.fill();ctx.stroke();
  /* 몸통 (각진 돌) */
  ctx.fillStyle='#7c7b73';ctx.beginPath();
  ctx.moveTo(10,-8);ctx.lineTo(4,-15);ctx.lineTo(-9,-11);ctx.lineTo(-11,0);ctx.lineTo(-9,11);ctx.lineTo(4,15);ctx.lineTo(10,8);ctx.closePath();
  ctx.fill();ctx.stroke();
  /* 룬 균열 */
  ctx.strokeStyle='rgba(200,110,250,'+(.65+.35*pl)+')';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(-2,-1);ctx.lineTo(-6,3);ctx.lineTo(0,8);ctx.stroke();
  /* 머리 + 빛나는 눈 */
  ctx.fillStyle='#8a8980';ctx.beginPath();ctx.arc(5,0,6,0,TAU);ctx.fill();ctx.strokeStyle='#0c0e0b';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='rgba(230,140,255,'+(.8+.2*pl)+')';ctx.fillRect(8,-3.5,2.4,2.4);ctx.fillRect(8,1.2,2.4,2.4);
  ctx.restore();
}
/* v273 실험체: 등뼈가 드러난 변이체. 안 볼 때는 긴 팔을 벌리고 달려들고, 쳐다보면(또는 수조 안) 손으로 얼굴을 가린다 */
function drawSubject(s,now){
  var hide=!!s.cage||subjWatched(s),run=!hide&&s.spd>20,wk=run?Math.sin(now*18+s.x*.05):0,pl=.5+.5*Math.sin(now*3+s.y),hit=s.meleeT>.55?6:0,k,d;
  ctx.save();ctx.translate(s.x,s.y);
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(3,4,15,17,0,0,TAU);ctx.fill();
  ctx.rotate(s.ang);ctx.lineCap='round';ctx.lineJoin='round';
  /* 끌리는 튜브 */
  ctx.strokeStyle='#2f6f66';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-8,-4);ctx.quadraticCurveTo(-19,-10+wk*4,-24,-2-wk*3);ctx.moveTo(-8,5);ctx.quadraticCurveTo(-17,11-wk*3,-20,9+wk*4);ctx.stroke();
  /* 몸통: 굽은 등 + 종양 + 등뼈 */
  ctx.fillStyle='#9db8a2';ctx.strokeStyle='#0c100d';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(-1,0,10,12,0,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#b77f9c';ctx.beginPath();ctx.arc(-5,-8,4.5+pl,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e9e4d2';for(k=0;k<4;k++){ctx.beginPath();ctx.arc(-9+k*3.6,.5,2.1-k*.2,0,TAU);ctx.fill()}
  /* 팔: 벌린 채 뻗거나(안 볼 때), 얼굴 앞으로 모음(가림) */
  for(d=-1;d<=1;d+=2){
    var sw=wk*d*5,ex=hide?9:8+sw*.5,ey=d*(hide?15:17),hx=hide?13:19+sw+hit,hy=d*(hide?3.5:11-hit*.6);
    ctx.strokeStyle='#0c100d';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,d*9);ctx.lineTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke();
    ctx.strokeStyle='#86a58d';ctx.lineWidth=4.2;ctx.stroke();
    /* 손과 손톱 */
    ctx.fillStyle='#cfe3d3';ctx.strokeStyle='#0c100d';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(hx,hy,hide?4.6:3.8,0,TAU);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#f2eedc';ctx.lineWidth=1.5;ctx.beginPath();
    for(k=-1;k<=1;k++){var ca=hide?-d*1.35+k*.4:k*.5;ctx.moveTo(hx+Math.cos(ca)*3,hy+Math.sin(ca)*3);ctx.lineTo(hx+Math.cos(ca)*8,hy+Math.sin(ca)*8)}
    ctx.stroke();
  }
  /* 머리 */
  ctx.fillStyle='#d8e6d6';ctx.strokeStyle='#0c100d';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(7,0,6.5,0,TAU);ctx.fill();ctx.stroke();
  if(!hide){ /* 붉은 눈 + 벌린 입 */
    ctx.fillStyle='rgba(255,70,60,'+(.8+.2*pl)+')';ctx.beginPath();ctx.arc(10.5,-2.8,1.7,0,TAU);ctx.arc(10.5,2.8,1.7,0,TAU);ctx.fill();
    ctx.fillStyle='#4a1016';ctx.beginPath();ctx.ellipse(12.3,0,1.6,2.6,0,0,TAU);ctx.fill();
  }else{ /* 손 사이로 보이는 감은 눈 */
    ctx.strokeStyle='#4c5c50';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(8,-4);ctx.lineTo(9.5,-1.8);ctx.moveTo(8,4);ctx.lineTo(9.5,1.8);ctx.stroke();
  }
  if(s.flash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill()}
  ctx.restore();
}
function useGen(c){if(c.rv){useValve(c);return}if(c.alt){useAlt(c);return}if(c.crn){useCrane(c);return}if(c.vlt){useVault(c);return}if(c.ctl){useCtl(c);return}if(c.brk){useBreaker(c);return}if(c.trt){useTurretCtl(c);return}
  if(c.on){toast(c.name+' 가동 중','#e8a33a');return}
  var L=R.lab;c.on=true;c.nt=0;c.noiseT=60;L.n++;
  c.lights.forEach(function(ix){L.cells[ix].on=true});
  toast(c.name+' 가동 ('+L.n+'/3) · 구역 조명 점등 · 가동음이 멀리까지 울립니다','#e8a33a');
  sfxTick(110,.5,.14,'sawtooth');sfxTick(70,.7,.12,'square');
  alertScavs(c.x,c.y,1800);
  if(releaseTanks(c.id))mpEv({k:'tank',i:c.id});
  if(L.n>=3&&!L.open){
    L.open=true;solids=solids.filter(function(s){return s!==L.lock});
    toast('전력 복구 완료 · 중앙 격리실 개방! 신화급 전리품 금고가 있습니다','#4fd1c5');
    alertScavs(c.x,c.y,2600);
  }
}
function drawGen(c,now){if(c.rxc){drawReactor(c,now);return}if(c.rv){drawValve(c,now);return}if(c.alt){drawAlt(c,now);return}if(c.sw){drawSwitch(c,now);return}if(c.crn){drawCrane(c,now);return}if(c.vlt){drawVaultObj(c,now);return}if(c.ctl){drawCtl(c,now);return}if(c.brk){drawBrk(c,now);return}if(c.trt){drawTurretCtl(c,now);return}
  var on=c.on,pl=.5+.5*Math.sin(now*(on?9:2)+c.x);
  ctx.fillStyle='#3a3f3a';ctx.fillRect(c.x-19,c.y-14,38,28);
  ctx.strokeStyle=on?'rgba(121,182,101,'+(.6+.4*pl)+')':'rgba(224,83,63,'+(.4+.5*pl)+')';ctx.lineWidth=2;ctx.strokeRect(c.x-19,c.y-14,38,28);
  ctx.fillStyle='#202420';ctx.fillRect(c.x-12,c.y-8,24,10);
  ctx.fillStyle=on?'#79b665':'#e0533f';ctx.beginPath();ctx.arc(c.x+10,c.y+7,3,0,TAU);ctx.fill();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=on?'#b9e0a6':'#e8a33a';ctx.fillText(c.name,c.x,c.y-20);
}
/* 어둠: 플레이어 반경 LAB_R 와 조명이 켜진 구역만 밝게 (오프스크린에 어둠을 깔고 구멍을 뚫는다) */
function drawLabDark(z,vx,vy,now){
  if(!labC){labC=document.createElement('canvas');labCtx=labC.getContext('2d')}
  if(labC.width!==cv.width||labC.height!==cv.height){labC.width=cv.width;labC.height=cv.height}
  var c=labCtx,L=R.lab,i;
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,labC.width,labC.height);
  c.fillStyle='rgba(2,4,6,.86)';c.fillRect(0,0,labC.width,labC.height);
  c.setTransform(z,0,0,z,-vx*z,-vy*z);c.globalCompositeOperation='destination-out';
  var LRs=LAB_R*(P.scopeM||1),g=c.createRadialGradient(P.x,P.y,LRs*.3,P.x,P.y,LRs);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,LRs,0,TAU);c.fill();darkCone(c,LAB_R);rvHoles(c);
  for(i=0;i<L.cells.length;i++){var ce=L.cells[i];if(!ce.on)continue;
    c.fillStyle='rgba(0,0,0,'+(.9+.04*Math.sin(now*13+i*2))+')';c.fillRect(ce.x,ce.y,ce.w,ce.h)}
  c.globalCompositeOperation='source-over';
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(labC,0,0);ctx.restore();
}
/* ============ 병원 (복층) ============ */
/* 1층(x 0~2000)과 2층(x 2200~4200)을 한 맵 안에 나란히 놓고, 계단 패드(바닥 원 위에서 0.8초)로 이동한다.
   층 사이는 두꺼운 벽이라 시선·총알·소리가 층을 넘지 않는다(소리는 sameFl 로 차단) */
var HX2=2200,HOSP_CONT=['약품 선반','의료 카트','구급 보관함','약제 냉장고','수술 도구함','처치 트레이'];
function sameFl(a,b){return !(R&&R.hosp)||((a>=HX2)===(b>=HX2))}
function setupHosp(){
  spawns=[[300,300],[1700,300],[300,H-300],[1700,H-300]].map(function(c){return {x:c[0],y:c[1]}});
  R.spIdx=ri(0,3);
  extracts=[{x:1000,y:H-114,r:80,id:'정문',sid:'정'},{x:1000,y:114,r:80,id:'응급 후문',sid:'후'},{x:HX2+1000,y:114,r:80,id:'옥상 헬기장',sid:'옥',t:10,noisy:true}];
  reserved=[];
  spawns.forEach(function(s){reserved.push({x:s.x,y:s.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
  var st=[{n:'A',p1:{x:260,y:1300},p2:{x:HX2+260,y:1300}},{n:'B',p1:{x:1740,y:1300},p2:{x:HX2+1740,y:1300}}];
  R.hosp={stairs:st,seeds:[],hold:0,ph:null};
  st.forEach(function(s){R.hosp.seeds.push(s.p1,s.p2);reserved.push({x:s.p1.x,y:s.p1.y,r:120},{x:s.p2.x,y:s.p2.y,r:120})});
  [0,HX2].forEach(function(ox){reserved.push({x:ox+1000,y:860,r:240},{x:ox+1000,y:1760,r:240})});
}
function hospPlace(rm,tier){
  for(var a=0;a<30;a++){
    var x=rnd(rm.x+40,rm.x+rm.w-40),y=rnd(rm.y+40,rm.y+rm.h-40);
    if(indoorDoors.some(function(d){return dist(d.x,d.y,x,y)<90}))continue;
    if(!pointFree(x,y,22)||nearReserved({x:x-10,y:y-10,w:20,h:20},0))continue;
    if(conts.some(function(c){return dist(c.x,c.y,x,y)<44}))continue;
    addContainer(x,y,tier);var c=conts[conts.length-1];c.name=pick(HOSP_CONT);return c;
  }
  return null;
}
function buildHosp(){
  indoorWps=[];indoorDoors=[];indoorRooms=[];R.comps=[];
  solids.push({x:2000,y:0,w:200,h:H});
  buildHospFloor(0,false);buildHospFloor(HX2,true);
}
function buildHospFloor(ox,f2){
  var MP=R.map,t=22,ot=28,by=100,by2=H-100,bx=ox+100,bx2=ox+1900,yN=860,yS=1740,i,q;
  floors.push({x:bx,y:by,w:bx2-bx,h:by2-by,col:f2?'#3a4250':'#37484a'});
  ibWallH(bx,bx2,by,ot,[[ox+1000,200]]);
  ibWallH(bx,bx2,by2-ot,ot,f2?[]:[[ox+1000,200]]);
  ibWallV(bx,by+ot,by2-ot,ot,[]);ibWallV(bx2-ot,by+ot,by2-ot,ot,[]);
  var door=[[ox+304,140],[ox+666,140],[ox+1011,160],[ox+1356,140],[ox+1707,140]];
  ibWallH(bx+ot,bx2-ot,yN,t,door);ibWallH(bx+ot,bx2-ot,yS,t,door);
  var X=[ox+128,ox+480,ox+830,ox+1170,ox+1520,ox+1872],rooms=[];
  for(i=1;i<5;i++){
    ibWallV(X[i],by+ot,yN,t,(f2&&(i===3||i===4))?[]:[[500,130]]);
    ibWallV(X[i],yS+t,by2-ot,t,[[(yS+t+by2-ot)/2,130]]);
  }
  var NN=f2?['병실 A','수술실 1','옥상 통로','약제 저장고','수술실 2']:['진료실','응급실','후문 홀','영상의학','처치실'];
  var SN=f2?['병실 B','중환자실','병실 C','회복실','병실 D']:['약국','대기실','정문 홀','검사실','물리치료'];
  for(i=0;i<5;i++){
    var rx=X[i]+(i?t:0),rw=X[i+1]-rx,rn={x:rx,y:by+ot,w:rw,h:yN-by-ot,name:NN[i]};
    if(f2&&i===3){rn.ph=true;R.hosp.ph=rn}
    rooms.push(rn);R.comps.push({x:rx+rw/2,y:yN-34,n:rn.name});
  }
  for(i=0;i<5;i++){
    var sx=X[i]+(i?t:0),sw=X[i+1]-sx,rs={x:sx,y:yS+t,w:sw,h:by2-ot-yS-t,name:SN[i]};
    rooms.push(rs);R.comps.push({x:sx+sw/2,y:yS+t+72,n:rs.name});
  }
  R.comps.push({x:ox+1000,y:1150,n:f2?'2층 병동 복도':'1층 로비'});
  if(f2){
    var lcx=ox+1356,lrc={x:lcx-70,y:yN,w:140,h:t};
    addLock({},lrc,lcx,yN+t+34,'약제실');
    R.hosp.seeds.push({x:R.hosp.ph.x+R.hosp.ph.w/2,y:R.hosp.ph.y+R.hosp.ph.h/2});
  }
  solids.push({x:ox+760,y:1240,w:480,h:34,kind:'desk'});
  ibScatter(f2?12:9,ox+160,yN+t+30,ox+1840,yS-30,MP.ck);
  rooms.forEach(function(rm){if(!rm.ph)ibScatter(ri(2,3),rm.x+14,rm.y+14,rm.x+rm.w-14,rm.y+rm.h-14,MP.ck)});
  rooms.forEach(function(rm){
    if(rm.ph){
      for(var k=0;k<4;k++){var c=hospPlace(rm,3);if(c){c.name='약제 금고';c.items.push(matItem('dcore',ri(2,3)))}}
      return;
    }
    var n=ri(3,5);
    for(var k2=0;k2<n;k2++)hospPlace(rm,f2?wpick([[2,55],[3,45]]):wpick(R.mode.bld));
  });
  var hall={x:ox+160,y:yN+t+40,w:1680,h:yS-yN-t-80};
  for(q=0;q<(f2?6:5);q++)hospPlace(hall,f2?wpick([[2,60],[3,40]]):wpick(R.mode.bld));
  if(!f2){
    var kc=hospPlace(rooms[8],3)||hospPlace(hall,3);
    if(kc){kc.name='원무과 금고';kc.safe=true;kc.items.push(keyItem('약제실'))}
  }
  rooms.forEach(function(rm){indoorWps.push({x:rm.x+rm.w/2,y:rm.y+rm.h/2});indoorRooms.push(rm)});
  [[400,1300],[1000,1500],[1000,1100],[1600,1300]].forEach(function(p){indoorWps.push({x:ox+p[0],y:p[1]})});
}
/* 병원 상자: 탄약·물품 상당수를 치료템으로 바꾸고, 치료템·재료(의료 약품 앰풀, 2층·금고는 의료 드론 모듈)를 추가 */
function hospLoot(items,tier){
  var i,r,mid;
  for(i=0;i<items.length;i++){
    var it=items[i];
    if((it.k==='ammo'&&Math.random()<.75)||(it.k==='val'&&Math.random()<.35)){
      r=clamp(itemRar(it),1,6);mid=pick(MED_POOL[r]);
      items[i]={k:'med',id:mid,n:(mid==='bandage'||mid==='gauze')?ri(2,4):ri(1,2)};
    }
  }
  var extra=tier===3?ri(2,3):tier===2?ri(1,2):ri(0,1);
  for(i=0;i<extra;i++){r=rollRarity(tier);mid=pick(MED_POOL[r]);items.push({k:'med',id:mid,n:(mid==='bandage'||mid==='gauze')?ri(2,4):1})}
  if(Math.random()<(tier===3?.85:tier===2?.55:.4))items.push(matItem('serum',tier===3?ri(2,4):ri(1,2)));
  if(Math.random()<(tier===3?.7:tier===2?.3:.08))items.push(matItem('dcore',tier===3?ri(2,3):ri(1,2)));
}
function updHosp(dt){
  var HS=R.hosp,on=null,i;
  for(i=0;i<HS.stairs.length&&!on;i++){
    var s=HS.stairs[i];
    if(dist(P.x,P.y,s.p1.x,s.p1.y)<52)on={to:s.p2,up:true};
    else if(dist(P.x,P.y,s.p2.x,s.p2.y)<52)on={to:s.p1,up:false};
  }
  if(!on){P.stLock=false;HS.hold=0;return}
  if(P.downed||P.stLock){HS.hold=0;return}
  HS.hold+=dt;
  if(HS.hold>=.8){
    HS.hold=0;closeLoot();$('inv').hidden=true;
    P.x=on.to.x;P.y=on.to.y;P.stLock=true;cam.x=P.x;cam.y=P.y;
    toast(on.up?'2층으로 올라왔습니다':'1층으로 내려왔습니다','#5fd0a8');sfxTick(520,.1,.07,'triangle');sfxTick(700,.1,.07,'triangle');
  }
}
function drawStairs(now,vx,vy,vw,vh){
  R.hosp.stairs.forEach(function(s){
    [[s.p1,'2층 ▲'],[s.p2,'1층 ▼']].forEach(function(e){
      var p=e[0];
      if(p.x<vx-80||p.x>vx+vw+80||p.y<vy-80||p.y>vy+vh+80)return;
      var pl=.5+.5*Math.sin(now*3+p.x);
      ctx.fillStyle='rgba(95,208,168,'+(.12+.1*pl)+')';ctx.beginPath();ctx.arc(p.x,p.y,50,0,TAU);ctx.fill();
      ctx.strokeStyle='#5fd0a8';ctx.lineWidth=2.5;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(p.x,p.y,50,0,TAU);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle='rgba(180,240,220,.6)';ctx.lineWidth=2;ctx.beginPath();
      for(var k=0;k<5;k++){ctx.moveTo(p.x-26,p.y-20+k*10);ctx.lineTo(p.x+26,p.y-20+k*10)}
      ctx.stroke();
      ctx.fillStyle='#b9f0dc';ctx.font='900 16px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('계단 '+s.n+' · '+e[1],p.x,p.y-60);
    });
  });
}
function updDrones(dt){
  for(var i=drones.length-1;i>=0;i--){
    var d=drones[i];d.t+=dt;
    if(d.act>0)d.act-=dt;
    if(d.t>=d.dur){drones.splice(i,1);toast(d.name+' 가동 종료','#e8a33a');continue}
    var an=d.ph+d.t*1.3,tx=P.x+Math.cos(an)*46,ty=P.y+Math.sin(an)*46;
    if(dist(d.x,d.y,tx,ty)>500){d.x=tx;d.y=ty}
    else{var k=Math.min(1,dt*5);d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k}
    if(P.downed)continue;
    var healed=false;
    if(P.hp<P.maxhp){P.hp=Math.min(P.maxhp,P.hp+d.hps*dt);healed=true}
    if(P.burn>0){P.burn=Math.max(0,P.burn-dt*3);healed=true}
    if(d.cure){
      if((P.tox||0)>0){P.tox=Math.max(0,P.tox-dt*3);healed=true}
      if((P.rad||0)>0){P.rad=Math.max(0,P.rad-dt*4);healed=true}
    }
    if(healed){
      d.act=.3;d.fl-=dt;
      if(d.fl<=0){d.fl=1;if(P.hp<P.maxhp)addFloater(P.x,P.y-30,'+'+Math.round(d.hps),'#79e08a')}
    }
  }
}
var SCOUT_DET=160;
var CDRONE_VIS=420;
function hitCombat(d,dmg,hx,hy){
  if(d.hp<=0)return;
  d.hp-=dmg;d.hit=.15;addFloater(d.x,d.y-18,'-'+Math.round(dmg),'#ff8a3a');spark(hx==null?d.x:hx,hy==null?d.y:hy,'#ffd27a',5);sfxTick(900,.05,.07,'square');
  if(d.hp<=0){blasts.push({x:d.x,y:d.y,t:0,r:60});spark(d.x,d.y,'#ffb347',12);toast('전투 드론 파괴됨','#e0533f')}
}
function updCombat(dt){
  for(var i=cdrones.length-1;i>=0;i--){
    var d=cdrones[i];d.t+=dt;if(d.hit>0)d.hit-=dt;if(d.flash>0)d.flash-=dt;if(d.fireT>0)d.fireT-=dt;
    if(d.hp<=0){cdrones.splice(i,1);continue}
    if(d.t>=d.dur){cdrones.splice(i,1);toast('전투 드론 가동 종료','#e8a33a');continue}
    var bx=mouse.wx,by=mouse.wy,dd=dist(d.x,d.y,bx,by);
    if(dd>6){var st=Math.min(dd,Math.max(d.spd*.25,Math.min(d.spd,dd*5))*dt);d.x+=(bx-d.x)/dd*st;d.y+=(by-d.y)/dd*st}
    var tg=null,bd=290;
    for(var j=0;j<scavs.length;j++){var sc=scavs[j];if(sc.dead||(sc.cage&&sc.cage.locked))continue;
      var q=dist(d.x,d.y,sc.x,sc.y);if(q<bd&&los(d.x,d.y,sc.x,sc.y)&&!(thrZ.length&&smokeBlock(d.x,d.y,sc.x,sc.y))){bd=q;tg=sc}}
    if(tg){
      var want=Math.atan2(tg.y-d.y,tg.x-d.x),df=want-d.ang;while(df>Math.PI)df-=TAU;while(df<-Math.PI)df+=TAU;
      d.ang+=clamp(df,-dt*9,dt*9);
      if(d.fireT<=0&&Math.abs(df)<.25){
        d.fireT=.22;d.flash=.05;
        var an=d.ang+(Math.random()+Math.random()-1)*.06;
        bullets.push({x:d.x+Math.cos(d.ang)*16,y:d.y+Math.sin(d.ang)*16,vx:Math.cos(an)*1000,vy:Math.sin(an)*1000,dmg:7,cls:3,dist:0,maxD:360,rng:360,src:'a',fall:.18,dr:true});
        mpEv({k:'db',b:[Math.round(d.x+Math.cos(d.ang)*16),Math.round(d.y+Math.sin(d.ang)*16),Math.round(Math.cos(an)*1000),Math.round(Math.sin(an)*1000),7]});
        sfxTick(1900,.04,.05,'square');alertScavs(d.x,d.y,450);
      }
    }
  }
}
function drawCombat(now){
  for(var i=0;i<cdrones.length;i++){
    var d=cdrones[i],ra=now*40+d.ph;
    drawDroneBody(d.x,d.y,d.ang,d.ph,now,{body:d.hit>0?'#ffffff':'#c9632f',lens:'#ff5a3a',led:'#ff8a3a',gun:19,s:1.15,rpm:44});
    ctx.save();ctx.strokeStyle='rgba(255,120,80,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,TAU);ctx.stroke();ctx.restore();
    if(d.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';puffAt('255,220,130',d.x+Math.cos(d.ang)*23,d.y+Math.sin(d.ang)*23,11,1);ctx.restore();ctx.globalAlpha=1}
    var k=clamp(d.hp/d.mhp,0,1);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(d.x-14,d.y-22,28,4);ctx.fillStyle=k>.5?'#79b665':k>.25?'#e8a33a':'#e0533f';ctx.fillRect(d.x-14,d.y-22,28*k,4);
  }
}
function updScouts(dt){
  for(var i=scouts.length-1;i>=0;i--){
    var d=scouts[i];d.t+=dt;if(d.nc>0)d.nc-=dt;
    if(d.t>=d.dur){scouts.splice(i,1);toast((d.bomb?'지뢰 살포 드론':'감시 드론')+' 가동 종료','#e8a33a');continue}
    var bx=mouse.wx,by=mouse.wy;
    d.bx=bx;d.by=by;
    for(var mi=0;mi<R.mines.length;mi++){var hm=R.mines[mi];
      if(hm.dead||hm.rev||hm.own||dist(d.x,d.y,hm.x,hm.y)>SCOUT_DET)continue;
      hm.rev=true;spark(hm.x,hm.y,'#ff5a3a',8);sfxTick(1500,.12,.09,'sine');
      toast('드론이 지뢰를 발견했습니다 · 피하거나 E 로 해체하세요','#ff8a5a')}
    var dd=dist(d.x,d.y,bx,by);
    if(dd>4){var st=Math.min(dd,Math.max(d.spd*.25,Math.min(d.spd,dd*5))*dt);d.x+=(bx-d.x)/dd*st;d.y+=(by-d.y)/dd*st}
  }
}
function scoutNoise(){
  var any=false;
  for(var i=0;i<scouts.length;i++){var d=scouts[i];if(d.nc>0)continue;
    any=true;d.nc=3;alertScavs(d.x,d.y,1000);
    blasts.push({x:d.x,y:d.y,t:0,r:160,ping:1});sfxTick(1800,.25,.12,'square');sfxTick(1300,.3,.1,'square')}
  if(!scouts.length)toast('전개한 감시 드론이 없습니다','#e8a33a');
  else if(!any)toast('드론 소음 재사용 대기 중','#e8a33a');
  else toast('드론이 소리를 냅니다 · 스캐브 유인','#7fe6ff');
}
/* v68: 한 번 발견한 상자는 안개·어둠 속에서도 계속 보인다 */
function drawSeenConts(now,vx,vy,vw,vh){
  for(var i=0;i<conts.length;i++){var c=conts[i];
    if(!c.seen||c.gen||c.lock||c.corpse||c.ground||c.tier==null||!CONT_COL[c.tier])continue;
    if(c.x<vx-40||c.x>vx+vw+40||c.y<vy-40||c.y>vy+vh+40||canSee(c.x,c.y))continue;
    ctx.globalAlpha=.8;
    ctx.fillStyle=CONT_COL[c.tier];ctx.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
    ctx.strokeStyle=c.opened?'#2b2b25':(c.tier===3?'rgba(232,163,58,.8)':'#a8a48e');ctx.lineWidth=c.tier===3&&!c.opened?2.5:1.5;ctx.strokeRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
    ctx.fillStyle=c.opened?'#1c1e18':'rgba(255,255,255,.18)';ctx.fillRect(c.x-c.w/2+3,c.y-3,c.w-6,3);
    ctx.globalAlpha=1;
  }
}
/* v66: 정찰 드론 지뢰 탐지 반경 — 벽·안개·어둠 위에도 항상 보인다 */
function drawScoutDet(now,vx,vy,vw,vh){
  if(!scouts.length||!R||!R.mines)return;
  var i,j,d,m;
  for(i=0;i<scouts.length;i++){d=scouts[i];
    ctx.save();ctx.setLineDash([6,8]);ctx.lineDashOffset=-now*20;ctx.strokeStyle='rgba(255,140,90,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,SCOUT_DET,0,TAU);ctx.stroke();ctx.restore();
    for(j=0;j<R.mines.length;j++){m=R.mines[j];
      if(m.dead||m.own||!m.rev||dist(d.x,d.y,m.x,m.y)>SCOUT_DET)continue;
      if(m.x<vx-30||m.x>vx+vw+30||m.y<vy-30||m.y>vy+vh+30)continue;
      var bl=.5+.5*Math.sin(now*6+(m.ph||0)),cl=m.ty?THR[MTY[m.ty]].col:'224,83,63';
      ctx.fillStyle='#2b2723';ctx.beginPath();ctx.arc(m.x,m.y,10,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba('+cl+','+(.6+.4*bl)+')';ctx.lineWidth=2.5;ctx.stroke();
      ctx.fillStyle='rgba('+cl+','+(.5+.5*bl)+')';ctx.beginPath();ctx.arc(m.x,m.y,3.4,0,TAU);ctx.fill();
    }
  }
}
/* ---- 드론 그리기: 4로터 쿼드콥터. 팔 4개 · 회전하는 날개 잔상 · 카메라 렌즈 · 깜빡이는 등 · 떠 있는 그림자 ---- */
function drawDroneBody(x,y,ang,ph,now,K){
  var hq=vq()>=2,bob=Math.sin(now*3+ph)*1.6,q=K.s||1;
  /* 그림자: 떠 있는 높이만큼 아래로 떨어져 작고 흐리게 */
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x+3,y+17+bob*.3,10*q,5*q,0,0,TAU);ctx.fill();
  ctx.save();ctx.translate(x,y+bob);ctx.rotate(ang);ctx.scale(q,q);ctx.lineCap='round';
  var arm=K.arm||'#2c3236',i,ax,ay,sp=now*(K.rpm||38)+ph;
  /* 팔 */
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=4.6;ctx.beginPath();
  for(i=0;i<4;i++){ax=Math.cos(i*1.5708+.7854)*11.5;ay=Math.sin(i*1.5708+.7854)*11.5;ctx.moveTo(0,0);ctx.lineTo(ax,ay)}ctx.stroke();
  ctx.strokeStyle=arm;ctx.lineWidth=3.2;ctx.beginPath();
  for(i=0;i<4;i++){ax=Math.cos(i*1.5708+.7854)*11.5;ay=Math.sin(i*1.5708+.7854)*11.5;ctx.moveTo(0,0);ctx.lineTo(ax,ay)}ctx.stroke();
  /* 로터: 모터 + 흐릿한 회전 원반 + 날개 두 장 */
  for(i=0;i<4;i++){ax=Math.cos(i*1.5708+.7854)*11.5;ay=Math.sin(i*1.5708+.7854)*11.5;
    ctx.fillStyle='rgba(215,235,240,.16)';ctx.beginPath();ctx.arc(ax,ay,7.2,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(230,245,250,.5)';ctx.lineWidth=.8;ctx.stroke();
    var a=sp*(i%2?-1:1)+i*1.3;ctx.strokeStyle='rgba(235,245,248,.85)';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(ax-Math.cos(a)*7,ay-Math.sin(a)*7);ctx.lineTo(ax+Math.cos(a)*7,ay+Math.sin(a)*7);ctx.stroke();
    ctx.fillStyle='#14181a';ctx.beginPath();ctx.arc(ax,ay,2,0,TAU);ctx.fill()}
  if(K.gun){ctx.strokeStyle='#15171a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(K.gun,0);ctx.stroke();ctx.strokeStyle='#4a4f55';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(K.gun,0);ctx.stroke()}
  if(K.load){ctx.fillStyle='#3a2a1a';ctx.fillRect(-6,6,12,4);ctx.fillStyle='#ffb27a';for(i=0;i<Math.min(3,K.load);i++){ctx.beginPath();ctx.arc(-4+i*4,8,1.5,0,TAU);ctx.fill()}}
  /* 몸통 */
  var g=ctx.createRadialGradient(-2,-2.5,.5,0,0,8.5);g.addColorStop(0,shade(K.body,.35));g.addColorStop(.6,K.body);g.addColorStop(1,shade(K.body,-.4));
  ctx.fillStyle=hq?g:K.body;ctx.beginPath();ctx.ellipse(0,0,8.4,6.4,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(-3.2,0,2.6,4.2,0,0,TAU);ctx.fill();
  /* 표식 / 렌즈 */
  if(K.cross){ctx.fillStyle=K.cross;ctx.fillRect(-1.3,-3.8,2.6,7.6);ctx.fillRect(-3.8,-1.3,7.6,2.6)}
  else{ctx.fillStyle='#0b1013';ctx.beginPath();ctx.arc(3.2,0,3,0,TAU);ctx.fill();
    ctx.fillStyle=K.lens||'#59c8e8';ctx.beginPath();ctx.arc(3.2,0,1.9,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(2.5,-.8,.7,0,TAU);ctx.fill()}
  /* 항법등: 앞 두 개는 색, 뒤 두 개는 깜빡임 */
  var bl=Math.sin(now*9+ph)>.3;
  ctx.fillStyle=K.led||'#6cf08c';ctx.beginPath();ctx.arc(-5.8,-4,1.3,0,TAU);ctx.fill();
  ctx.fillStyle=bl?'#ff4a3a':'#5a1a14';ctx.beginPath();ctx.arc(-5.8,4,1.3,0,TAU);ctx.fill();
  ctx.restore();
  if(hq&&bl){ctx.globalCompositeOperation='lighter';puffAt(K.led==='#ff8a3a'?'255,120,60':'255,70,50',x+Math.cos(ang)*-5.8*q-Math.sin(ang)*4*q,y+bob+Math.sin(ang)*-5.8*q+Math.cos(ang)*4*q,7,.55);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
}
function droneAng(d,now){
  var a=d._a==null?0:d._a;
  if(d._px!=null){var dx=d.x-d._px,dy=d.y-d._py;if(dx*dx+dy*dy>.04){var t=Math.atan2(dy,dx),df=Math.atan2(Math.sin(t-a),Math.cos(t-a));a+=df*.18}}
  d._px=d.x;d._py=d.y;d._a=a;return a;
}
function drawScouts(now){
  for(var i=0;i<scouts.length;i++){
    var d=scouts[i],ra=now*34+d.ph;
    ctx.save();ctx.setLineDash([4,6]);ctx.strokeStyle='rgba(255,120,80,.22)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(d.x,d.y,SCOUT_DET,0,TAU);ctx.stroke();ctx.restore();
    drawDroneBody(d.x,d.y,droneAng(d,now),d.ph,now,d.bomb?{body:'#c97a3c',lens:'#ffd08a',led:'#ff8a3a',load:d.load,s:1.05}:{body:'#9fb4bc',lens:'#59c8e8',led:'#6cf08c'});
    if(d.bomb)rngLabel(d.x,d.y-20,'B 투하 ×'+d.load,'rgba(255,200,120,1)');
  }
}
function drawDrones(now){
  for(var i=0;i<drones.length;i++){
    var dr=drones[i],dp=.5+.5*Math.sin(now*8+dr.ph);
    if(dr.act>0){ctx.strokeStyle='rgba(121,224,138,'+(.25+.3*dp)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(P.x,P.y,22,0,TAU);ctx.stroke()}
    drawDroneBody(dr.x,dr.y,droneAng(dr,now),dr.ph,now,{body:dr.cure?'#e9f3ee':'#dfeae6',cross:'#e0533f',led:'#6cf08c',arm:'#3a4a44',s:dr.cure?1.15:1});
  }
}
function makeBuilding(bx,by,bw,bh,t,vid){
  var gw=96,b={x:bx,y:by,w:bw,h:bh,t:t,doors:[],vault:vid||0,col:pick(R.map.fc)};
  floors.push(b);blds.push(b);
  var sides=['t','b','l','r'].xzShuf(),nd=vid?1:(Math.random()<.4?3:2),doorSide={};
  for(var i=0;i<nd;i++)doorSide[sides[i]]=true;
  function hside(y,isTop){
    if(doorSide[isTop?'t':'b']){
      var g=ri(30,bw-30-gw);
      solids.push({x:bx,y:y,w:g,h:t},{x:bx+g+gw,y:y,w:bw-g-gw,h:t});
      var cx=bx+g+gw/2;
      b.doors.push({cx:cx,cy:y+t/2,ox:cx,oy:isTop?by-60:by+bh+60,ix:cx,iy:isTop?by+t+70:by+bh-t-70});
      if(vid)addLock(b,{x:bx+g,y:y,w:gw,h:t},cx,isTop?by-34:by+bh+34,vid);
    }else solids.push({x:bx,y:y,w:bw,h:t});
  }
  function vside(x,isLeft){
    if(doorSide[isLeft?'l':'r']){
      var g=ri(30,bh-30-gw);
      solids.push({x:x,y:by,w:t,h:g},{x:x,y:by+g+gw,w:t,h:bh-g-gw});
      var cy=by+g+gw/2;
      b.doors.push({cx:x+t/2,cy:cy,ox:isLeft?bx-60:bx+bw+60,oy:cy,ix:isLeft?bx+t+70:bx+bw-t-70,iy:cy});
      if(vid)addLock(b,{x:x,y:by+g,w:t,h:gw},isLeft?bx-34:bx+bw+34,cy,vid);
    }else solids.push({x:x,y:by,w:t,h:bh});
  }
  hside(by,true);hside(by+bh-t,false);vside(bx,true);vside(bx+bw-t,false);
  if(bw>320&&!vid){
    var px=bx+bw*rnd(.4,.6),g2=ri(30,bh-2*t-30-gw);
    solids.push({x:px,y:by+t,w:12,h:g2},{x:px,y:by+t+g2+gw,w:12,h:bh-2*t-g2-gw});
  }
}
/* ============ 지뢰밭 폐기지 ============ */
var MINE_PARTS=['지뢰 뇌관','신관 모듈','폭약 뭉치','압력 센서 기판'],DEFUSE_T=.5,MINE_BLAST=120,blasts=[];
/* 지대 4곳: 가장 가까운 탈출구 2곳으로 가는 직선 경로 위에 2곳 + 임의 2곳. 스폰·탈출구와는 떨어뜨리고 reserved 로 건물·엄폐물·스캐브 스폰도 비킨다 */
function setupMines(){
  R.mineZ=[];R.barr=[];R.gb=false;R.mines=[];R.mdef=0;R.dc=0;R.dcM=null;R.dm=null;R.mw=0;blasts=[];
  var sp=spawns[R.spIdx],ex=extracts.slice().sort(function(a,b){return dist(a.x,a.y,sp.x,sp.y)-dist(b.x,b.y,sp.x,sp.y)}),i,tr;
  function okZone(x,y,r){
    if(dist(x,y,sp.x,sp.y)<r+290)return false;
    for(var k=0;k<extracts.length;k++)if(dist(x,y,extracts[k].x,extracts[k].y)<r+240)return false;
    for(k=0;k<R.mineZ.length;k++){var z=R.mineZ[k];if(dist(x,y,z.x,z.y)<z.r+r+90)return false}
    return true;
  }
  function addZ(x,y,r){
    var z={x:x,y:y,r:r,ph:rnd(0,6),signs:[]},ns=Math.round(r/26);
    for(var q=0;q<ns;q++){var a=q/ns*TAU,sx=x+Math.cos(a)*(r+10),sy=y+Math.sin(a)*(r+10);if(sx>70&&sx<W-70&&sy>70&&sy<H-70)z.signs.push({x:sx,y:sy})}
    R.mineZ.push(z);reserved.push({x:x,y:y,r:r+30});
  }
  for(i=0;i<2&&i<ex.length;i++)for(tr=0;tr<80;tr++){
    /* 경로가 맵 가장자리를 따라가도 구역이 덮도록 중심을 안쪽으로 당긴다(원이 일부 맵 밖으로 나가도 지뢰는 맵 안에만 깐다) */
    var t=rnd(.38,.62),r=ri(250,330),e=ex[i],x=clamp(sp.x+(e.x-sp.x)*t+rnd(-90,90),230+r*.45,W-230-r*.45),y=clamp(sp.y+(e.y-sp.y)*t+rnd(-90,90),230+r*.45,H-230-r*.45);
    if(okZone(x,y,r)){addZ(x,y,r);break}
  }
  for(tr=0;R.mineZ.length<4&&tr<600;tr++){var r2=ri(240,320),x2=rnd(r2+150,W-r2-150),y2=rnd(r2+150,H-r2-150);if(okZone(x2,y2,r2))addZ(x2,y2,r2)}
}
function inMine(x,y,m){if(!R.mineZ)return false;for(var i=0;i<R.mineZ.length;i++){var z=R.mineZ[i];if(dist(x,y,z.x,z.y)<z.r+m)return true}return false}
/* 지대마다 상급 상자 3개(한 단계 상향)를 먼저 놓고, 상자 주변 50px 은 비운 채 지뢰 18~22개를 최소 68px 간격으로 깐다 */
function buildMines(){
  R.mineZ.forEach(function(z){
    var chests=[],q,a;
    for(q=0;q<3;q++)for(a=0;a<40;a++){
      var an=rnd(0,TAU),dd=rnd(z.r*.12,z.r*.62),x=z.x+Math.cos(an)*dd,y=z.y+Math.sin(an)*dd;
      if(x<150||x>W-150||y<150||y>H-150||!pointFree(x,y,26)||chests.some(function(c){return dist(c.x,c.y,x,y)<110}))continue;
      addContainer(x,y,wpick(R.mode.out));var cc=conts[conts.length-1];rebuildBoost(cc);chests.push(cc);break;
    }
    var want=ri(18,22),made=0,tr2=0;
    while(made<want&&tr2++<900){
      var an2=rnd(0,TAU),d2=Math.sqrt(Math.random())*z.r*.96,mx=z.x+Math.cos(an2)*d2,my=z.y+Math.sin(an2)*d2;
      if(mx<130||mx>W-130||my<130||my>H-130||!pointFree(mx,my,22))continue;
      if(chests.some(function(c){return dist(c.x,c.y,mx,my)<50}))continue;
      if(R.mines.some(function(m){return dist(m.x,m.y,mx,my)<68}))continue;
      R.mines.push({x:mx,y:my,r:22,rev:false,dead:false,fuse:-1,ph:rnd(0,6)});made++;
    }
  });
}
function nearMine(rad){var b=null,bd=rad;for(var i=0;i<R.mines.length;i++){var m=R.mines[i];if(m.dead||!m.rev)continue;var d=dist(P.x,P.y,m.x,m.y);if(d<bd){bd=d;b=m}}return b}
function bulletMine(sx,sy,ux,uy,th){for(var i=0;i<R.mines.length;i++){var m=R.mines[i];if(m.dead||!m.rev)continue;if(rayCircle(sx,sy,ux,uy,m.x,m.y,12,th)<th)return m}return null}
/* 폭발: 반경 120, 중심 85 피해(플레이어, 방어구 무시) / 150(스캐브) → 가장자리로 갈수록 감소. 근처 지뢰는 연쇄 폭발, 소리는 1700 까지 */
/* v78: 40mm 유탄 폭발 — 반경 GL_R · 중심 피해 dmg(탄 등급 반영) · 거리에 따라 감소 · 벽 철거 · 근처 지뢰 유폭 · 나도 피해(60%) */
var GL_R=60; /* v142: 42 → 60 (약 1.4배) */
function glBlast(x,y,dmg,rem){
  demolish(x,y,GL_R*.6,1);
  blasts.push({x:x,y:y,t:0,r:GL_R});spark(x,y,'#ffb347',16);spark(x,y,'#6b6258',8);
  sfxTick(70,.5,.22,'square');sfxTick(260,.16,.12,'sawtooth');
  var dp=dist(x,y,P.x,P.y),i;shake=Math.min(14,shake+clamp(12-dp/45,2,10));
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;
    var ds=dist(x,y,s.x,s.y);if((rem&&R.mpAll&&window.MPG&&MPG.zFollow(s))||ds>=GL_R+s.r||(ds>30&&!los(x,y,s.x,s.y)))continue;
    var sd=Math.round(dmg*(1-clamp((ds-18)/(GL_R-18),0,1)*.7));
    s.hp-=sd;s.hpShow=2.5;if(s.rng)rgHit(s,'body',sd);addFloater(s.x,s.y-18,'유탄 -'+sd,'#ffb347');
    if(s.state!=='combat'){s.lastKnown=(rem&&window.MPG&&MPG.zPos(rem))||{x:P.x,y:P.y}}
    if(s.hp<=0)killScav(s,rem?'r':undefined)}
  barrBlast(x,y,GL_R+12,dmg);
  for(i=0;i<R.mines.length;i++){var o=R.mines[i];if(o.dead||o.fuse>=0)continue;if(dist(o.x,o.y,x,y)<GL_R*.7)o.fuse=.2+Math.random()*.2}
  alertScavs(x,y,1500);
  if(dp<GL_R&&(dp<30||los(x,y,P.x,P.y))&&state==='raid'&&!R.spec&&!(rem&&mpRel(rem)==='mate')){
    var pd=rem?Math.round(dmg*(1-clamp((dp-18)/(GL_R-18),0,1)*.7)):BLAST_SELF;
    if(rem){R.mpHitBy=rem;R.mpHitT=R.clock;if(window.MPG)MPG.hit(rem,Math.min(pd,P.hp),false)}
    P.hp-=pd;P.hurt=.7;P.hitT=.9;P.hitDir=Math.atan2(P.y-y,P.x-x)+Math.PI;
    addFloater(P.x,P.y-20,'폭발 -'+pd,'#ff8a3a');toast('유탄 폭발에 휘말렸습니다 -'+pd,'#e0533f');
    if(P.hp<=0){P.hp=0;endRaid(rem?'dead':'mine')}
  }
}
function explodeMine(m,by){
  if(m.dead)return;m.dead=true;
  if(mpOn())mpEv({k:'mx',x:Math.round(m.x),y:Math.round(m.y),boom:1});
  var pw=mkey(m),BR=mineBlast(pw);
  demolish(m.x,m.y,BR*.7);
  blasts.push({x:m.x,y:m.y,t:0,r:BR});spark(m.x,m.y,'#ffb347',18);spark(m.x,m.y,'#6b6258',10);
  var dp=dist(m.x,m.y,P.x,P.y),i;
  sfxTick(60,.6,.25,'square');sfxTick(240,.18,.14,'sawtooth');
  shake=Math.min(14,shake+clamp(14-dp/40,3,12));
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;
    var ds=dist(m.x,m.y,s.x,s.y);if(ds>=BR||(ds>30&&!los(m.x,m.y,s.x,s.y)))continue;
    var sd=Math.round(mineDmg(pw)*(1-clamp((ds-20)/(BR-20),0,1)*.75));
    s.hp-=sd;s.hpShow=2.5;addFloater(s.x,s.y-18,'폭발 -'+sd,'#ffb347');
    if(s.hp<=0)killScav(s)}
  barrBlast(m.x,m.y,BR,mineDmg(pw));
  for(i=0;i<R.mines.length;i++){var o=R.mines[i];if(o.dead||o.fuse>=0)continue;if(dist(o.x,o.y,m.x,m.y)<Math.max(75,BR*.62))o.fuse=.2+Math.random()*.2}
  if(m.ty&&m.ty!==C4_TY)landThr({id:MTY[m.ty],tx:m.x,ty:m.y,ang:0,by:m.rem?m.oid:undefined});
  alertScavs(m.x,m.y,1700);
  if(!(m.rem&&m.own)&&dp<BR&&(dp<30||los(m.x,m.y,P.x,P.y))){
    if(m.rem){R.mpHitBy=m.oid;R.mpHitT=R.clock}
    var pd=m.own?BLAST_SELF:Math.min(Math.round(mineSelf(pw)*(1-clamp((dp-20)/(BR-20),0,1)*.8)),Math.floor(P.maxhp*.75));
    P.hp-=pd;P.hurt=.7;P.hitT=.9;P.hitDir=Math.atan2(P.y-m.y,P.x-m.x)+Math.PI;
    addFloater(P.x,P.y-20,'폭발 -'+pd,'#ff8a3a');
    toast(by==='p'?'지뢰를 밟았습니다! -'+pd:'지뢰 폭발에 휘말렸습니다 -'+pd,'#e0533f');
    if(P.hp<=0){P.hp=0;endRaid('mine')}
  }
}
function defT(m){return DEFUSE_T}
/* 해체하면 지뢰를 통째로 인벤토리에 받는다(가득 차면 바닥에). 설치한 내 지뢰를 회수할 때도 같음 */
function defuseMine(m){
  if(m.barr){
    m.dead=true;R.dc=0;R.dcM=null;solids=solids.filter(function(q){return q!==m.rect});
    var key=(m.wreck?1:clamp(Math.ceil(m.hp/BARR_HP),1,10))+100*BARR_TY,bi=mineItem(1,key);
    if(!addToInv(bi))dropItem(bi);
    toast('바리케이드 회수 ('+mineLabel(key)+')'+(mkPw(key)<=1?' · 귀환 후 수리 필요':''),'#79b665');sfxTick(900,.1,.08,'triangle');
    if(!$('inv').hidden)renderInv();return}
  m.dead=true;R.dc=0;R.dcM=null;
  if(m.rem||m.own)mpEv({k:'mx',x:Math.round(m.x),y:Math.round(m.y)});
  if(m.drop){toast('살포한 소형 지뢰 제거 (회수 불가)','#79b665');sfxTick(700,.08,.08,'triangle');return}
  var own=!!m.own,it=own?mineItem(1,mkey(m)):partItem(ri(DEFUSE_PARTS[0],DEFUSE_PARTS[1])),cn=it.n;
  if(!own)R.mdef++;
  if(!addToInv(it))dropItem(it);
  toast(own?'설치한 지뢰 회수 ('+mineLabel(mkey(m))+')':'지뢰 해체 · 지뢰 부품 ×'+cn+' 획득 (귀환 후 제작소에서 지뢰 제작)','#79b665');sfxTick(900,.1,.08,'triangle');
  if(!$('inv').hidden)renderInv();
}
/* ---- 폭발 연출: 섬광 → 불덩이 → 파편·불티 → 연기 (판정·피해 범위는 그대로, 보이는 것만) ---- */
var BOOM_T=1.3,_puff={};
function puff(rgb){
  var c=_puff[rgb];if(c)return c;
  c=document.createElement('canvas');c.width=c.height=64;
  var x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.55,'rgba('+rgb+',.7)');g.addColorStop(1,'rgba('+rgb+',0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return _puff[rgb]=c;
}
function puffAt(rgb,x,y,r,a){if(a<=.01||r<=0)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(puff(rgb),x-r,y-r,r*2,r*2)}
function hsh(n){var s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
function easeOut(k){k=1-clamp(k,0,1);return 1-k*k*k}
function drawBlasts(vx,vy,vw,vh){
  for(var bi=0;bi<blasts.length;bi++){
    var b=blasts[bi],R0=b.r||120,t=b.t,x=b.x,y=b.y;
    if(x+R0*2<vx||x-R0*2>vx+vw||y+R0*2<vy||y-R0*2>vy+vh)continue;
    if(b.ping){var pk=t/.55;if(pk<1){ctx.strokeStyle='rgba(127,230,255,'+(.8*(1-pk))+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,20+(R0-20)*pk,0,TAU);ctx.stroke()}continue}
    if(b.sd==null)b.sd=Math.random()*1000;
    var sd=b.sd,lo=GFX.q<2,i,a,d,h,k;
    ctx.save();
    if(b.col){ /* 가스·빙결 등: 탄이 터지며 색 구름이 뿜어져 나온다 */
      k=t/.8;if(k<1){var n=lo?8:16;for(i=0;i<n;i++){h=hsh(sd+i);a=i/n*TAU+h;d=R0*(.25+.75*hsh(sd+i+40))*easeOut(k*1.3);
          puffAt(b.col,x+Math.cos(a)*d,y+Math.sin(a)*d,R0*(.12+.2*h)*(.5+k),.75*(1-k))}
        ctx.globalCompositeOperation='lighter';puffAt('255,240,200',x,y,R0*.35,1-t/.12);
        ctx.lineCap='round';ctx.strokeStyle='rgb('+b.col+')';ctx.lineWidth=2.5;ctx.globalAlpha=Math.max(0,1-t/.3);ctx.beginPath();
        for(i=0;i<14;i++){a=hsh(sd+i+7)*TAU;d=R0*(.4+.6*hsh(sd+i+9))*easeOut(t/.3);ctx.moveTo(x+Math.cos(a)*d*.6,y+Math.sin(a)*d*.6);ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}ctx.stroke()}
      ctx.restore();continue}
    if(b.fl){ /* 섬광탄: 하얀 별 모양 섬광 */
      k=t/.45;if(k<1){ctx.globalCompositeOperation='lighter';puffAt('255,255,255',x,y,R0*(.35+.65*easeOut(k)),1-k);
        ctx.globalAlpha=1-k;ctx.fillStyle='#fff';ctx.beginPath();for(i=0;i<24;i++){a=i/24*TAU+sd;d=(i%2?R0*.12:R0*(.5+.6*hsh(sd+i)))*easeOut(k*2.5);ctx[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d)}ctx.closePath();ctx.fill()}
      ctx.restore();continue}
    /* 1) 바닥 그을림 */
    puffAt('8,6,4',x,y,R0*.55,.55*clamp((BOOM_T-t)/.5,0,1)*clamp(t/.1,0,1));
    /* 2) 연기 */
    var ns=lo?6:12,ks=clamp((t-.08)/(BOOM_T-.08),0,1);
    if(t>.08)for(i=0;i<ns;i++){h=hsh(sd+i+100);a=i/ns*TAU+h*1.5;d=R0*(.15+.55*hsh(sd+i+120))*easeOut(ks*1.6);
      puffAt(h>.5?'62,56,50':'38,34,31',x+Math.cos(a)*d+ks*14,y+Math.sin(a)*d-ks*22,R0*(.2+.18*h)*(.6+.9*easeOut(ks)),.72*(1-ks)*clamp(ks*7,0,1))}
    /* 3) 불덩이: 여러 덩어리가 흰색 → 노랑 → 주황 → 검붉게 식는다 */
    k=t/.5;if(k<1){var nf=lo?7:15,grow=easeOut(k*1.8);
      for(i=0;i<nf;i++){h=hsh(sd+i);a=hsh(sd+i+20)*TAU;d=R0*.62*Math.sqrt(hsh(sd+i+60))*grow;var kk=clamp(k*(.8+.6*h)+d/R0*.25,0,1);
        puffAt(kk<.25?'255,236,160':kk<.5?'255,168,48':kk<.75?'232,88,24':'110,32,16',x+Math.cos(a)*d,y+Math.sin(a)*d,R0*(.17+.2*h)*(.45+.75*grow),(1-kk)*1.25)}}
    ctx.globalCompositeOperation='lighter';
    /* 4) 첫 섬광 */
    puffAt('255,250,225',x,y,R0*(.5+t*4),1-t/.11);
    /* 5) 불티: 꼬리를 끌며 튀어 나간다 */
    k=t/.65;if(k<1){var ne=lo?10:24;ctx.lineCap='round';ctx.globalAlpha=1-k*k;
      for(var pass=0;pass<2;pass++){ctx.strokeStyle=pass?'#fff1b8':'#ff8a2a';ctx.lineWidth=pass?1.4:2.6;ctx.beginPath();
        for(i=pass;i<ne;i+=2){a=hsh(sd+i+200)*TAU;var far=R0*(.7+.9*hsh(sd+i+230)),p1=far*easeOut(k),p0=far*easeOut(Math.max(0,k-.13));
          ctx.moveTo(x+Math.cos(a)*p0,y+Math.sin(a)*p0);ctx.lineTo(x+Math.cos(a)*p1,y+Math.sin(a)*p1)}
        ctx.stroke()}}
    /* 6) 파편 조각 */
    ctx.globalCompositeOperation='source-over';
    k=t/.8;if(k<1&&!lo){ctx.globalAlpha=1-k*k;ctx.fillStyle='#241c14';
      for(i=0;i<12;i++){h=hsh(sd+i+300);a=h*TAU;d=R0*(.5+.8*hsh(sd+i+330))*easeOut(k);var hop=Math.sin(Math.PI*k)*18*hsh(sd+i+350),sz=2+3*hsh(sd+i+370);
        ctx.save();ctx.translate(x+Math.cos(a)*d,y+Math.sin(a)*d-hop);ctx.rotate(k*9*(h-.5));ctx.fillRect(-sz/2,-sz/2,sz,sz*.7);ctx.restore()}}
    ctx.restore();
  }
}
/* 독가스·방사·빙결·연막·치료 구역: 반듯한 원 대신 뭉게뭉게 움직이는 구름 (범위는 같음) */
function drawCloud(z,now,fade){
  var open=.35+.65*easeOut(z.t/.45),R0=z.r*open,smoke=z.kind==='smoke',n=GFX.q<2?14:30,i,h,a,d,rgb=String(z.col);
  ctx.save();
  puffAt(rgb,z.x,z.y,R0*(smoke?1.08:1),(smoke?.8:z.kind==='frost'?.3:.34)*fade);
  for(i=0;i<n;i++){h=hsh(z.ph*31+i);a=i*2.39996+z.ph+Math.sin(now*.4+i)*.18+now*(i%2?.05:-.04);
    d=R0*.82*Math.sqrt((i+.5)/n)*(1+.07*Math.sin(now*1.3+i*2));
    puffAt(rgb,z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,R0*(.2+.13*h)*(1+.12*Math.sin(now*1.7+i)),(smoke?.55:.3)*fade)}
  if(z.kind==='frost'){ctx.globalAlpha=.8*fade;ctx.fillStyle='#eaf8ff';for(i=0;i<22;i++){h=hsh(z.ph+i*3);a=h*TAU;d=R0*.9*Math.sqrt(hsh(z.ph+i*5));
      var s=2+2*Math.abs(Math.sin(now*3+i));ctx.fillRect(z.x+Math.cos(a)*d-s/2,z.y+Math.sin(a)*d-.6,s,1.2);ctx.fillRect(z.x+Math.cos(a)*d-.6,z.y+Math.sin(a)*d-s/2,1.2,s)}}
  else if(z.kind==='gas'||z.kind==='rad'){ctx.fillStyle='rgb('+rgb+')';for(i=0;i<16;i++){h=hsh(z.ph+i*7);k_=(now*(.25+.3*h)+h*9)%1;a=hsh(z.ph+i*11)*TAU;d=R0*.85*Math.sqrt(h);
      ctx.globalAlpha=Math.sin(Math.PI*k_)*.85*fade;ctx.beginPath();ctx.arc(z.x+Math.cos(a)*d,z.y+Math.sin(a)*d-k_*18,1.6+1.6*h,0,TAU);ctx.fill()}}
  ctx.restore();
}
var k_=0;

/* ---- 사실적인 바닥: 맵 종류별로 이음매 없는 512px 질감 타일을 한 번 만들어 깐다 (게임 난수는 건드리지 않음) ---- */
var GT_N=512;
function gtStyle(id){return id==='s'?'sand':id==='w'?'snow':id==='r'?'rock':'u,i,p,c,l,h,j'.indexOf(id)>=0?'conc':id==='e'?'dirt':'grass'}
function gtHex(c){var h=String(c||'#232b1f').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h,16);return [(n>>16)&255,(n>>8)&255,n&255]}
function makeGround(mp){
  var N=GT_N,st=gtStyle(mp.id),base=gtHex(mp.g),sd=0;for(var ci=0;ci<mp.id.length;ci++)sd=sd*31+mp.id.charCodeAt(ci);sd=(sd+7919)>>>0;
  function rn(){sd|=0;sd=sd+0x6D2B79F5|0;var t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  var cv2=document.createElement('canvas');cv2.width=cv2.height=N;var c=cv2.getContext('2d');
  /* 이음매 없는 값 잡음 */
  function grid(n){var g=new Float32Array(n*n);for(var i=0;i<g.length;i++)g[i]=rn();return g}
  function vn(g,n,x,y){var fx=x*n/N,fy=y*n/N,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
    var xa=x0%n,xb=(x0+1)%n,ya=y0%n,yb=(y0+1)%n;
    return (g[ya*n+xa]*(1-tx)+g[ya*n+xb]*tx)*(1-ty)+(g[yb*n+xa]*(1-tx)+g[yb*n+xb]*tx)*ty}
  var g1=grid(3),g2=grid(6),g3=grid(12),g4=grid(32),g5=grid(96),gc=grid(5),gd=grid(8);
  var img=c.createImageData(N,N),d=img.data,x,y,i=0;
  var P={grass:{lo:.16,hi:.14,g:.16,dirt:.64,dc:[11,1,-7]},dirt:{lo:.2,hi:.18,g:.2,dirt:.46,dc:[14,4,-7]},sand:{lo:.1,hi:.1,g:.1,dirt:2,dc:[0,0,0]},
    snow:{lo:.05,hi:.06,g:.05,dirt:2,dc:[0,0,0]},conc:{lo:.1,hi:.1,g:.1,dirt:2,dc:[0,0,0]},rock:{lo:.2,hi:.2,g:.18,dirt:2,dc:[0,0,0]}}[st];
  for(y=0;y<N;y++)for(x=0;x<N;x++,i+=4){
    var lowv=vn(g1,3,x,y)*.5+vn(g2,6,x,y)*.35+vn(g3,12,x,y)*.15,mid=vn(g4,32,x,y),fine=vn(g5,96,x,y),w=rn();
    var k=1+(lowv-.5)*P.lo*2.6+(mid-.5)*P.hi*1.4+(fine-.5)*P.g+(w-.5)*.07;
    var r=base[0]*k,gg=base[1]*k,b=base[2]*k;
    var tint=vn(gc,5,x,y)-.5;r+=tint*10;b-=tint*8;                    /* 부분적 색조 변화 */
    var dm=vn(gd,8,x+37,y+91);
    if(dm>P.dirt){var a=Math.min(1,(dm-P.dirt)*3.5);r+=P.dc[0]*a;gg+=P.dc[1]*a;b+=P.dc[2]*a}   /* 흙이 드러난 곳 */
    if(st==='sand'){var rp=Math.sin((x*.045+y*.02)+lowv*14)*.5+.5;k=.93+.14*rp*(.4+mid);r*=k;gg*=k;b*=k*.99}
    if(st==='snow'){var sh=Math.max(0,.5-lowv)*1.0;r-=sh*12;gg-=sh*6;b+=sh*4}
    d[i]=r<0?0:r>255?255:r;d[i+1]=gg<0?0:gg>255?255:gg;d[i+2]=b<0?0:b>255?255:b;d[i+3]=255}
  c.putImageData(img,0,0);
  function wrap(fn){for(var ox=-N;ox<=N;ox+=N)for(var oy=-N;oy<=N;oy+=N){c.save();c.translate(ox,oy);fn();c.restore()}}
  function lit(k){return 'rgb('+Math.max(0,Math.min(255,base[0]*k|0))+','+Math.max(0,Math.min(255,base[1]*k|0))+','+Math.max(0,Math.min(255,base[2]*k|0))+')'}
  function pebbles(n,s0,s1,tone){for(var j=0;j<n;j++){var px=rn()*N,py=rn()*N,rr=s0+rn()*(s1-s0),ang=rn()*TAU,tn=tone*(.85+rn()*.5);
    wrap(function(){if(px<-20||px>N+20||py<-20||py>N+20)return;
      c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(px+rr*.5,py+rr*.55,rr*1.1,rr*.8,ang,0,TAU);c.fill();
      c.fillStyle=lit(tn);c.beginPath();c.ellipse(px,py,rr,rr*.78,ang,0,TAU);c.fill();
      c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.ellipse(px-rr*.25,py-rr*.3,rr*.5,rr*.3,ang,0,TAU);c.fill()})}}
  function crack(x0,y0,len,w0){var px=x0,py=y0,a=rn()*TAU,pts=[[px,py]];for(var s=0;s<len;s++){a+=(rn()-.5)*.9;px+=Math.cos(a)*(3+rn()*5);py+=Math.sin(a)*(3+rn()*5);pts.push([px,py]);
      if(rn()<.06&&len>14)crack(px,py,len*.5|0,w0*.6)}
    wrap(function(){c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=w0;c.beginPath();pts.forEach(function(q,j){j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.stroke();
      c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=.8;c.beginPath();pts.forEach(function(q,j){j?c.lineTo(q[0]+1.2,q[1]+1.2):c.moveTo(q[0]+1.2,q[1]+1.2)});c.stroke()})}
  function stain(n,dark){for(var j=0;j<n;j++){var px=rn()*N,py=rn()*N,rr=20+rn()*60;wrap(function(){var gr=c.createRadialGradient(px,py,0,px,py,rr);gr.addColorStop(0,'rgba('+dark+',.22)');gr.addColorStop(1,'rgba('+dark+',0)');c.fillStyle=gr;c.fillRect(px-rr,py-rr,rr*2,rr*2)})}}
  if(st==='grass'||st==='dirt'){
    var nb=st==='grass'?3600:1100;c.lineCap='round';
    for(var j=0;j<nb;j++){var bx=rn()*N,by=rn()*N,ba=-Math.PI/2+(rn()-.5)*1.5,bl=3+rn()*7,tone=.75+rn()*.75;
      (function(bx,by,ba,bl,tone){wrap(function(){if(bx<-12||bx>N+12||by<-12||by>N+12)return;c.strokeStyle=lit(tone*(st==='grass'?1:.9))+'';c.globalAlpha=.55;c.lineWidth=.9+rn()*.6;
        c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+Math.cos(ba)*bl*.5+2,by+Math.sin(ba)*bl*.5,bx+Math.cos(ba)*bl,by+Math.sin(ba)*bl);c.stroke();c.globalAlpha=1})})(bx,by,ba,bl,tone)}
    pebbles(st==='grass'?70:150,1.2,3.4,1.5);
    for(j=0;j<40;j++){var fx2=rn()*N,fy2=rn()*N,fc=['rgba(220,215,150,.6)','rgba(210,210,220,.5)','rgba(200,120,110,.45)'][j%3];c.fillStyle=fc;wrap(function(){c.beginPath();c.arc(fx2,fy2,1.1,0,TAU);c.fill()})}
    stain(12,'0,0,0');
  }else if(st==='sand'){
    pebbles(60,1,2.6,1.35);c.strokeStyle='rgba(255,240,200,.1)';c.lineWidth=1;
    for(j=0;j<60;j++){var sx=rn()*N,sy=rn()*N,sl=30+rn()*70;wrap(function(){c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx+sl*.5,sy+(rn()-.5)*6,sx+sl,sy+(rn()-.5)*4);c.stroke()})}
    stain(8,'60,40,10');
  }else if(st==='snow'){
    for(j=0;j<420;j++){var kx=rn()*N,ky=rn()*N,sz=.7+rn()*1.1;c.fillStyle='rgba(255,255,255,'+(.2+rn()*.5)+')';wrap(function(){c.fillRect(kx,ky,sz,sz)})}
    for(j=0;j<26;j++){var dx0=rn()*N,dy0=rn()*N,dl=60+rn()*120,dr=(rn()-.5)*.6;wrap(function(){c.strokeStyle='rgba(255,255,255,.09)';c.lineWidth=5;c.beginPath();c.moveTo(dx0,dy0);c.quadraticCurveTo(dx0+dl/2,dy0+dr*dl,dx0+dl,dy0+dr*dl*.4);c.stroke();
      c.strokeStyle='rgba(60,90,140,.07)';c.lineWidth=3;c.beginPath();c.moveTo(dx0,dy0+5);c.quadraticCurveTo(dx0+dl/2,dy0+5+dr*dl,dx0+dl,dy0+5+dr*dl*.4);c.stroke()})}
    pebbles(14,1.2,2.6,.55);
  }else if(st==='conc'){
    /* 콘크리트 슬래브 이음선 + 균열 + 얼룩 + 부스러기 */
    c.lineWidth=2.5;[0,N/2].forEach(function(p){c.strokeStyle='rgba(0,0,0,.5)';c.beginPath();c.moveTo(p,0);c.lineTo(p,N);c.moveTo(0,p);c.lineTo(N,p);c.stroke();
      c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=1;c.beginPath();c.moveTo(p+2,0);c.lineTo(p+2,N);c.moveTo(0,p+2);c.lineTo(N,p+2);c.stroke();c.lineWidth=2.5});
    for(j=0;j<9;j++)crack(rn()*N,rn()*N,10+rn()*26|0,1.2+rn()*.8);
    stain(26,'0,0,0');stain(8,'60,40,20');pebbles(90,.8,2,1.25);
  }else{ /* rock */
    pebbles(260,1.5,6,1.3);for(j=0;j<14;j++)crack(rn()*N,rn()*N,12+rn()*30|0,1.4+rn());stain(22,'0,0,0');
  }
  return {tile:cv2,pat:null,st:st};
}
var _soft={};
function softBlob(col){
  var s=_soft[col];if(s)return s;
  var rgb=gtHex(col),cc=document.createElement('canvas');cc.width=cc.height=96;var x=cc.getContext('2d'),g=x.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'rgba('+rgb+',.85)');g.addColorStop(.55,'rgba('+rgb+',.5)');g.addColorStop(1,'rgba('+rgb+',0)');x.fillStyle=g;x.fillRect(0,0,96,96);return _soft[col]=cc;
}
var GTEX=true;try{if(LS.getItem('xz.gtex')==='0')GTEX=false}catch(e){}
function gtexToggle(){GTEX=!GTEX;try{LS.setItem('xz.gtex',GTEX?'1':'0')}catch(e){}if(state==='raid')toast(GTEX?'바닥 질감 켜짐 (F6)':'바닥 질감 꺼짐 (F6)')}
window.addEventListener('keydown',function(e){if(e.code==='F6'){e.preventDefault();if(!e.repeat)gtexToggle()}});
function drawGround(vx,vy,vw,vh){
  if(!GTEX||GFX.flat){ /* 원래 평면 바닥 */
    ctx.fillStyle=R.map.g;ctx.fillRect(0,0,W,H);
    for(var j=0;j<patches.length;j++){var q=patches[j];if(q.x+q.rx<vx||q.x-q.rx>vx+vw||q.y+q.ry<vy||q.y-q.ry>vy+vh)continue;ctx.fillStyle=q.c;ctx.beginPath();ctx.ellipse(q.x,q.y,q.rx,q.ry,0,0,TAU);ctx.fill()}
    return 'grass'}
  var G=R._gt;if(!G){G=R._gt=makeGround(R.map);G.pat=ctx.createPattern(G.tile,'repeat')}
  ctx.fillStyle=G.pat;ctx.fillRect(0,0,W,H);
  var i,pt;
  for(i=0;i<patches.length;i++){pt=patches[i];if(pt.x+pt.rx<vx||pt.x-pt.rx>vx+vw||pt.y+pt.ry<vy||pt.y-pt.ry>vy+vh)continue;
    ctx.globalAlpha=.5;ctx.drawImage(softBlob(pt.c),pt.x-pt.rx,pt.y-pt.ry,pt.rx*2,pt.ry*2)}
  ctx.globalAlpha=1;
  return G.st;
}
function updMines(dt){
  var L=R.mines,i,j,near=1e9;
  for(i=blasts.length-1;i>=0;i--){blasts[i].t+=dt;if(blasts[i].t>BOOM_T)blasts.splice(i,1)}
  if(R.mw>0)R.mw-=dt;
  for(i=0;i<L.length;i++){var m=L[i];if(m.dead)continue;
    if(m.fuse>=0){m.fuse-=dt;if(m.fuse<=0){explodeMine(m,'c');if(state!=='raid')return;continue}}
    var d=dist(P.x,P.y,m.x,m.y);
    if(m.arm>0)m.arm-=dt;
    if(!m.own&&!(m.arm>0)&&d<m.r){explodeMine(m,'p');if(state!=='raid')return;continue}
    if(!m.own&&d<near)near=d;
    if(!m.own&&P.sneak&&d<70&&!m.rev){m.rev=true;if(!R.mineSeen){R.mineSeen=true;toast('지뢰 발견! 피하거나 E 를 0.5초 눌러 해체하세요 · 쏘면 터집니다','#e0533f')}}
    if(m.arm>0||m.ty===C4_TY)continue;
    for(j=0;j<scavs.length;j++){var sc=scavs[j];if(sc.dead||Math.abs(sc.x-m.x)>m.r||Math.abs(sc.y-m.y)>m.r)continue;
      if(dist(sc.x,sc.y,m.x,m.y)<m.r){explodeMine(m,'s');break}}
  }
  if(P.sneak&&near<150){R.mwT=(R.mwT||0)-dt;if(R.mwT<=0){R.mwT=.12+.75*(near/150);R.mw=.2;sfxTick(near<70?1500:1100,.05,.07,'square')}}else R.mwT=0;
}
function drawMines(now,vx,vy,vw,vh){
  var i,z,m;
  for(i=0;i<R.mineZ.length;i++){z=R.mineZ[i];
    if(z.x+z.r<vx||z.x-z.r>vx+vw||z.y+z.r<vy||z.y-z.r>vy+vh)continue;
    var g=ctx.createRadialGradient(z.x,z.y,z.r*.2,z.x,z.y,z.r);g.addColorStop(0,'rgba(224,120,60,.08)');g.addColorStop(1,'rgba(224,83,63,.20)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(232,163,58,.75)';ctx.lineWidth=3;ctx.setLineDash([16,12]);ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.stroke();ctx.setLineDash([]);
    z.signs.forEach(function(sg){if(!canSee(sg.x,sg.y))return;
      ctx.fillStyle='#e8c23a';ctx.beginPath();ctx.moveTo(sg.x,sg.y-10);ctx.lineTo(sg.x+9,sg.y+7);ctx.lineTo(sg.x-9,sg.y+7);ctx.closePath();ctx.fill();
      ctx.fillStyle='#2a1d10';ctx.font='900 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('!',sg.x,sg.y+5)});
    ctx.fillStyle='rgba(240,190,90,.85)';ctx.font='700 13px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('지뢰 지대',z.x,z.y-z.r-18);
  }
  for(i=0;i<R.mines.length;i++){m=R.mines[i];if(m.dead||!m.rev)continue;
    if(m.x<vx-30||m.x>vx+vw+30||m.y<vy-30||m.y>vy+vh+30||!canSee(m.x,m.y))continue;
    if(m.ty===C4_TY){
      var hv=dist(mouse.wx,mouse.wy,m.x,m.y)<C4_HOVER,lb=.5+.5*Math.sin(now*5+m.ph);
      ctx.fillStyle='#2b312d';ctx.fillRect(m.x-10,m.y-7,20,14);ctx.strokeStyle=hv?'#ffd24a':'rgba(120,220,240,.85)';ctx.lineWidth=2;ctx.strokeRect(m.x-10,m.y-7,20,14);
      ctx.fillStyle='rgba(120,230,250,'+(.55+.4*lb)+')';ctx.beginPath();ctx.arc(m.x-3,m.y,3.4,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,70,50,'+(.3+.7*lb)+')';ctx.beginPath();ctx.arc(m.x+6,m.y,2.2,0,TAU);ctx.fill();
      if(hv){ctx.strokeStyle='rgba(255,210,74,.9)';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(m.x,m.y,C4_HOVER-6,0,TAU);ctx.stroke();ctx.setLineDash([]);rngLabel(m.x,m.y-22,'B 기폭','rgba(255,225,120,1)')}
      continue}
    var unarmed=m.own&&m.arm>0,bl=.5+.5*Math.sin(now*(unarmed?14:6)+m.ph),cl=m.own?'79,209,197':'224,83,63',cd=m.own?'110,230,215':'255,90,70';if(m.ty){cl=cd=THR[MTY[m.ty]].col}
    ctx.fillStyle=m.own?'#1f2b2a':'#2b2723';ctx.beginPath();ctx.arc(m.x,m.y,10,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba('+cl+','+(.5+.5*bl)+')';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='rgba('+cd+','+(unarmed?.2+.3*bl:.4+.6*bl)+')';ctx.beginPath();ctx.arc(m.x,m.y,3.2,0,TAU);ctx.fill();
    if(R.dcM===m&&R.dc>0){ctx.strokeStyle='#79b665';ctx.lineWidth=3;ctx.beginPath();ctx.arc(m.x,m.y,17,-Math.PI/2,-Math.PI/2+TAU*R.dc/defT(m));ctx.stroke()}
  }
  if(R.mw>0){ctx.strokeStyle='rgba(224,83,63,'+(R.mw/.2*.7)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(P.x,P.y,26+(1-R.mw/.2)*22,0,TAU);ctx.stroke()}
}
/* v100: 지뢰 살포 드론 — 원하는 곳에 박아 터뜨리는 대신, 소형 지뢰 DROP_N 개를 싣고 날다가 B 로 하나씩 떨어뜨린다.
   소형 지뢰 위력 = 드론 위력의 절반(최소 1) · DROP_ARM 초 뒤 작동 · 스캐브가 밟아야 터짐 · 회수 불가 */
var DROP_N=3,DROP_ARM=1.5;
function dropPw(k){return Math.max(1,Math.round(mkPw(k)*.5))}
function detonateC4(){
  var bi=-1,bd=1e9;
  for(var i=0;i<scouts.length;i++){var d=scouts[i];if(!d.bomb)continue;var q=dist(mouse.wx,mouse.wy,d.x,d.y);if(q<bd){bd=q;bi=i}}
  if(bi<0){toast('전개한 지뢰 살포 드론이 없습니다','#e8a33a');return}
  var dr=scouts[bi];
  if(!pointFree(dr.x,dr.y,10)){toast('벽 위에는 투하할 수 없습니다','#e0533f');return}
  var sp=dropPw(dr.bomb);
  R.mines.push({x:dr.x,y:dr.y,r:20,rev:true,own:true,drop:true,dead:false,fuse:-1,arm:DROP_ARM,pw:sp,ty:0,ph:rnd(0,6)});
  mpEv({k:'mp',x:Math.round(dr.x),y:Math.round(dr.y),pw:sp,ty:0,drop:1});
  dr.load--;spark(dr.x,dr.y,'#ffb27a',8);sfxTick(520,.08,.08,'square');
  if(dr.load<=0){scouts.splice(bi,1);toast('소형 지뢰 투하 (위력 '+sp+') · 적재 지뢰 소진 · 드론 귀환','#ff9a3c')}
  else toast('소형 지뢰 투하 (위력 '+sp+') · '+DROP_ARM+'초 뒤 작동 · 남은 적재 '+dr.load+'개','#ff9a3c');
}
function mineCount(){var n=0;if(!P)return 0;for(var i=0;i<P.inv.length;i++)if(P.inv[i].k==='mine')n+=P.inv[i].n;return n}
function minePws(){
  var g={},out=[];
  P.inv.forEach(function(x){if(x.k==='mine')g[mkey(x)]=(g[mkey(x)]||0)+x.n});
  Object.keys(g).forEach(function(k){out.push({pw:+k,n:g[k]})});
  out.sort(function(a,b){return a.pw-b.pw});
  return out;
}
function selMine(){
  var l=minePws();if(!l.length)return 0;
  if(!l.some(function(e){return e.pw===P.mSel}))P.mSel=l[l.length-1].pw;
  return P.mSel;
}
function mineSelN(){var pw=selMine(),n=0;minePws().forEach(function(e){if(e.pw===pw)n=e.n});return n}
function cycleMine(){
  var l=minePws();if(!l.length){toast('지뢰가 없습니다');return}
  var cur=selMine(),i=0;l.forEach(function(e,k){if(e.pw===cur)i=k});
  P.mSel=l[(i+1)%l.length].pw;
  toast('설치 지뢰: '+mineLabel(P.mSel)+' (×'+mineSelN()+')'+(l.length>1?' · X 로 변경':''),'#4fd1c5');
  if(!$('inv').hidden)renderInv();
}
function takeMine(){
  var pw=selMine();if(!pw)return 0;
  for(var i=0;i<P.inv.length;i++){var x=P.inv[i];if(x.k==='mine'&&mkey(x)===pw){x.n--;if(x.n<=0)P.inv.splice(i,1);return pw}}
  return 0;
}
/* G 를 누르면 즉시 설치(설치 시간 없음, 이동 중에도 가능). 설치한 지뢰는 MINE_ARM_T 초 뒤 작동하고 스캐브만 밟으며(나는 안 터짐), 폭발 범위에는 나도 휘말린다. 선택한 위력(X 로 변경)의 지뢰를 설치 */
function barrRect(x,y,ang){
  var vert=Math.abs(Math.cos(ang))>=Math.abs(Math.sin(ang)),rc=vert?{x:x-BARR_TH/2,y:y-BARR_LEN/2,w:BARR_TH,h:BARR_LEN}:{x:x-BARR_LEN/2,y:y-BARR_TH/2,w:BARR_LEN,h:BARR_TH};
  rc.x=clamp(rc.x,8,W-8-rc.w);rc.y=clamp(rc.y,8,H-8-rc.h);rc.kind='barr';rc.tmp=1;return rc;
}
function plantBarr(){
  R.barr=R.barr||[];
  var k=selMine(),pw=mkPw(k);
  if(pw<=1){toast('파손된 바리케이드입니다 · 귀환 후 제작소에서 수리하세요','#e0533f');return}
  var ang=P.ang||0,x=P.x+Math.cos(ang)*56,y=P.y+Math.sin(ang)*56,rc=barrRect(x,y,ang);
  if(solids.some(function(q){return rectsOverlap(rc,q,0)})){toast('설치할 공간이 없습니다 (벽·장애물과 겹침)','#e0533f');return}
  takeMine();
  R.barr.push({x:x,y:y,ang:ang,rect:rc,hp:pw*BARR_HP,max:10*BARR_HP,arm:BARR_ARM,up:false,wreck:false,own:true,barr:true,dead:false});
  toast('바리케이드 설치 · '+BARR_ARM+'초 뒤 펴짐 · 남은 '+mineCount()+'개 · E 로 회수','#e8a33a');sfxTick(500,.1,.08,'square');
  if(!$('inv').hidden)renderInv();
}
function barrHit(rc,dmg){
  for(var i=0;i<R.barr.length;i++){var b=R.barr[i];if(b.rect!==rc||!b.up||b.wreck)continue;
    b.hp-=dmg;b.hit=.25;spark(rc.x+rc.w/2,rc.y+rc.h/2,'#d9a64a',3);
    if(b.hp<=0)barrBreak(b);return}
}
function barrBreak(b){
  b.wreck=true;b.hp=0;solids=solids.filter(function(q){return q!==b.rect});
  spark(b.x,b.y,'#b98a3a',14);sfxTick(160,.25,.12,'square');toast('바리케이드 파손 · E 로 잔해를 회수하면 귀환 후 수리할 수 있습니다','#e8a33a');
}
function barrBlast(x,y,r,dmg){
  if(R&&R.drm)drumBlast(x,y,r);
  if(!R||!R.barr)return;
  for(var i=0;i<R.barr.length;i++){var b=R.barr[i];if(!b.up||b.wreck)continue;var rc=b.rect,d=dist(x,y,clamp(x,rc.x,rc.x+rc.w),clamp(y,rc.y,rc.y+rc.h));
    if(d<r){b.hp-=Math.round(dmg*2*(1-clamp(d/r,0,1)*.6));b.hit=.3;if(b.hp<=0)barrBreak(b)}}
}
function updBarr(dt){
  if(!R||!R.barr)return;
  for(var i=R.barr.length-1;i>=0;i--){var b=R.barr[i];
    if(b.dead){R.barr.splice(i,1);continue}
    if(b.hit>0)b.hit-=dt;
    if(b.lossT>0)b.lossT-=dt;
    if(!b.up&&!b.wreck){b.arm-=dt;
      if(b.arm<=0){var rc=b.rect;
        if(dist(clamp(P.x,rc.x,rc.x+rc.w),clamp(P.y,rc.y,rc.y+rc.h),P.x,P.y)<P.r+3||scavs.some(function(s){return !s.dead&&dist(clamp(s.x,rc.x,rc.x+rc.w),clamp(s.y,rc.y,rc.y+rc.h),s.x,s.y)<s.r+2})){b.arm=0;continue}
        solids.push(rc);b.up=true;spark(b.x,b.y,'#d9a64a',10);sfxTick(300,.15,.1,'square');alertScavs(b.x,b.y,260)}}
  }
}
function nearBarr(rad){var b=null,bd=rad;for(var i=0;i<R.barr.length;i++){var o=R.barr[i];if(o.dead)continue;var rc=o.rect,d=dist(P.x,P.y,clamp(P.x,rc.x,rc.x+rc.w),clamp(P.y,rc.y,rc.y+rc.h));if(d<bd){bd=d;b=o}}return b}
function drawBarr(now){
  if(R.gb){var pa=P.ang||0,pr=barrRect(P.x+Math.cos(pa)*56,P.y+Math.sin(pa)*56,pa),bad=solids.some(function(q){return rectsOverlap(pr,q,0)});
    ctx.fillStyle=bad?'rgba(224,83,63,.25)':'rgba(232,170,70,.25)';ctx.fillRect(pr.x,pr.y,pr.w,pr.h);ctx.strokeStyle=bad?'#e0533f':'#e8aa46';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(pr.x,pr.y,pr.w,pr.h);ctx.setLineDash([]);
    var pu=mkPw(selMine());barrPips(pr.x+pr.w/2,pr.y-12,pu,pu,1,now,null)}
  if(!R.barr)return;
  for(var i=0;i<R.barr.length;i++){var b=R.barr[i],rc=b.rect;if(b.dead||!canSee(b.x,b.y))continue;
    if(!b.up&&!b.wreck){var k=1-clamp(b.arm/BARR_ARM,0,1);ctx.strokeStyle='rgba(232,170,70,'+(.5+.4*Math.sin(now*12))+')';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(rc.x,rc.y,rc.w,rc.h);ctx.setLineDash([]);ctx.fillStyle='rgba(232,170,70,.28)';
      if(rc.h>rc.w)ctx.fillRect(rc.x,rc.y+rc.h*(1-k),rc.w,rc.h*k);else ctx.fillRect(rc.x,rc.y,rc.w*k,rc.h);continue}
    if(b.wreck){ctx.strokeStyle='rgba(185,138,58,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x-14,b.y-6);ctx.lineTo(b.x+4,b.y+8);ctx.moveTo(b.x-4,b.y+10);ctx.lineTo(b.x+14,b.y-4);ctx.stroke();
      if(R.dcM===b&&R.dc>0){ctx.strokeStyle='#79b665';ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,19,-Math.PI/2,-Math.PI/2+TAU*R.dc/DEFUSE_T);ctx.stroke()}continue}
    if(R.dcM===b&&R.dc>0){ctx.strokeStyle='#79b665';ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,19,-Math.PI/2,-Math.PI/2+TAU*R.dc/DEFUSE_T);ctx.stroke()}
  }
}
/* v110: 바리케이드 내구 가시화 — 10칸 눈금(1칸 = 내구 1 = BARR_HP) + 숫자, 본체 색·균열이 내구에 따라 변함, 칸이 깨질 때 깜빡임, 위험 구간(3 이하) 붉은 맥동 */
function barrCol(u){return u>6?'#8fd36a':u>3?'#e8c23a':'#e0533f'}
function barrPips(cx,cy,u,cur,al,now,b){
  var n=10,pw=6,gap=2,w=n*pw+(n-1)*gap,x0=cx-w/2-13,y0=cy-4,col=barrCol(Math.ceil(cur));
  ctx.save();ctx.globalAlpha=al;
  ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(x0-3,y0-3,w+34,14);
  for(var i=0;i<n;i++){var px=x0+i*(pw+gap),fill=clamp(cur-i,0,1);
    ctx.fillStyle=i<u?'rgba(255,255,255,.14)':'rgba(255,255,255,.05)';ctx.fillRect(px,y0,pw,8);
    if(fill>0){ctx.fillStyle=col;ctx.fillRect(px,y0+8*(1-fill),pw,8*fill)}
    if(b&&b.lossT>0&&i>=Math.ceil(cur)&&i<b.lossFrom){ctx.fillStyle='rgba(255,255,255,'+clamp(b.lossT/.6,0,1)+')';ctx.fillRect(px-1,y0-1,pw+2,10)}}
  ctx.fillStyle=col;ctx.font='800 11px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(Math.ceil(cur)+'/10',x0+w+5,y0+4.5);ctx.textBaseline='alphabetic';
  ctx.restore();
}
/* v111: 바리케이드는 그 자체가 시야를 막아서 중심점 기준 canSee 가 항상 실패하고 안개에 덮였다 → 플레이어 쪽 면의 점들로 판정하고, 안개 위에 다시 그린다 */
function barrSeen(b){
  var rc=b.rect,vert=rc.h>rc.w,pts=[];
  for(var t=0;t<=4;t++){var a=t/4;pts.push(vert?[rc.x+rc.w/2,rc.y+rc.h*a]:[rc.x+rc.w*a,rc.y+rc.h/2])}
  for(var i=0;i<pts.length;i++){var px=pts[i][0],py=pts[i][1];
    if(vert)px=P.x<px?rc.x-2:rc.x+rc.w+2;else py=P.y<py?rc.y-2:rc.y+rc.h+2;
    if(canSee(px,py))return true}
  return false;
}
function drawBarrUp(now){
  if(!R.barr)return;
  for(var i=0;i<R.barr.length;i++){var b=R.barr[i],rc=b.rect;if(b.dead||!b.up||b.wreck||!barrSeen(b))continue;
    /* 안개 위에 본체를 또렷하게 다시 그림: 밝은 황동색 + 경고 줄무늬 */
    ctx.fillStyle='#d79a38';ctx.fillRect(rc.x,rc.y,rc.w,rc.h);
    ctx.save();ctx.beginPath();ctx.rect(rc.x,rc.y,rc.w,rc.h);ctx.clip();ctx.strokeStyle='rgba(30,22,10,.55)';ctx.lineWidth=4;ctx.beginPath();
    for(var sx=rc.x-rc.h;sx<rc.x+rc.w+rc.h;sx+=14){ctx.moveTo(sx,rc.y+rc.h);ctx.lineTo(sx+rc.h,rc.y)}
    ctx.stroke();ctx.restore();
    ctx.strokeStyle='#1a1408';ctx.lineWidth=1.5;ctx.strokeRect(rc.x+.75,rc.y+.75,rc.w-1.5,rc.h-1.5);
    var f=clamp(b.hp/b.max,0,1),cu=b.hp/BARR_HP,u=Math.ceil(cu),vert=rc.h>rc.w;
    if(b.lastU==null)b.lastU=u;
    if(u<b.lastU){b.lossFrom=b.lastU;b.lossT=.6;b.lastU=u}
    /* 본체: 내구가 깎일수록 어둡고 붉게 */
    ctx.fillStyle='rgba(60,14,6,'+(.55*(1-f))+')';ctx.fillRect(rc.x,rc.y,rc.w,rc.h);
    /* 균열: 잃은 칸 수만큼 (고정 시드라 흔들리지 않음) */
    var lost=10-u;if(lost>0){ctx.strokeStyle='rgba(20,10,4,.85)';ctx.lineWidth=1.6;ctx.beginPath();
      for(var c=0;c<lost;c++){var sd=Math.sin(b.x*12.9898+b.y*78.233+c*37.7)*43758.5453,r1=sd-Math.floor(sd),r2=(r1*7.31)%1,L=vert?rc.h:rc.w,T=vert?rc.w:rc.h,a=(c+.5)/10*L+(r1-.5)*8;
        var p=[[a,0],[a+(r2-.5)*10,T*.45],[a+(r1-.5)*12,T]];
        for(var q=0;q<3;q++){var X=vert?rc.x+p[q][1]:rc.x+p[q][0],Y=vert?rc.y+p[q][0]:rc.y+p[q][1];if(q)ctx.lineTo(X,Y);else ctx.moveTo(X,Y)}}
      ctx.stroke()}
    /* 피격 섬광 */
    if(b.hit>0){ctx.fillStyle='rgba(255,220,140,'+Math.min(.8,b.hit*1.6)+')';ctx.fillRect(rc.x,rc.y,rc.w,rc.h)}
    /* 위험 구간: 붉은 테두리 맥동 */
    if(u<=3){ctx.strokeStyle='rgba(224,83,63,'+(.45+.45*Math.sin(now*9))+')';ctx.lineWidth=2.5;ctx.strokeRect(rc.x-1,rc.y-1,rc.w+2,rc.h+2)}
    /* 눈금 막대: 가까이 있거나, 맞았거나, 위험할 때 또렷하게 */
    var near=dist(P.x,P.y,b.x,b.y)<240,al=(near||b.hit>0||b.lossT>0||u<=3)?1:.45;
    barrPips(rc.x+rc.w/2,rc.y-12,10,cu,al,now,b);
  }
}
function updPlant(dt){
  if(R.gb){
    if(lootC||paused||P.heal||P.downed||mineCount()<=0||!isBarr(selMine())){R.gb=false;R.pl=!!keys.KeyG;return}
    if(!keys.KeyG){R.gb=false;R.pl=false;plantBarr();return}
    return;
  }
  if(!keys.KeyG)R.pl=false;
  if(!keys.KeyG||R.pl||lootC||paused||P.heal||P.downed||mineCount()<=0){R.pt=0;return}
  R.pl=true;
  if(isBarr(selMine())){R.gb=true;return}
  if(R.mines.some(function(m){return !m.dead&&dist(P.x,P.y,m.x,m.y)<46})){toast('다른 지뢰와 너무 가깝습니다','#e0533f');return}
  var pw=takeMine();
  if(mkTy(pw)===C4_TY){
    scouts.push({x:P.x,y:P.y,bx:P.x,by:P.y,t:0,dur:60,spd:230,r:C4_VIS,ph:rnd(0,TAU),bomb:pw,load:DROP_N,nc:0});
    toast('지뢰 살포 드론 전개 · 마우스를 따라다님 · B 로 소형 지뢰 투하 ('+DROP_N+'개) · 남은 '+mineCount()+'개','#ff9a3c');sfxTick(900,.1,.08,'sine');
    if(!$('inv').hidden)renderInv();return;
  }
  R.mines.push({x:P.x,y:P.y,r:22,rev:true,own:true,dead:false,fuse:-1,arm:MINE_ARM_T,pw:mkPw(pw),ty:mkTy(pw),ph:rnd(0,6)});
  mpEv({k:'mp',x:Math.round(P.x),y:Math.round(P.y),pw:mkPw(pw),ty:mkTy(pw)});
  toast('지뢰 설치 ('+mineLabel(pw)+') · '+MINE_ARM_T+'초 뒤 작동 · 남은 '+mineCount()+'개 · E 로 회수','#4fd1c5');sfxTick(420,.08,.08,'square');
  if(!$('inv').hidden)renderInv();
}
function addContainer(x,y,tier){
  var items=[],n=tier===1?ri(1,3):tier===2?ri(2,4):ri(3,5);
  for(var i=0;i<n;i++)items.push(genItem(rollRarity(tier),true));
  if(tier>=2&&Math.random()<(tier===3?.6:.3)){var rx=rollRarity(3);if(rx>=4)items.push({k:'val',name:pick(VALS[rx]),r:rx,v:Math.round(VAL_PRICE[rx]*rnd(.85,1.2)),n:1})}
  if(R&&R.map){
    if(R.map.id==='c'&&Math.random()<(inGas(x,y,0)?.85:tier===3?.55:tier===2?.45:.4))items.push(matItem('cata',inGas(x,y,0)?ri(2,4):ri(1,2)));
    if(R.map.id==='r'&&Math.random()<(tier>=2?.6:.5))items.push(matItem('ura',tier>=2?ri(2,3):ri(1,2)));
    if(R.map.snow&&Math.random()<(tier===3?.6:tier===2?.45:.4))items.push(matItem('frost',tier===3?ri(2,4):ri(1,2)));
    if(R.map.prison&&Math.random()<(tier===3?.8:tier===2?.62:.52))items.push(matItem('cuff',tier===3?ri(3,5):ri(1,3)));
    
    if(R.map.port&&Math.random()<(tier===3?.6:tier===2?.45:.4))items.push(matItem('seal',tier===3?ri(2,3):ri(1,2)));
    if(R.map.lab&&Math.random()<(tier===3?.75:tier===2?.45:.4))items.push(matItem('sample',tier===3?ri(2,4):ri(1,2)));
    if(R.map.bank&&Math.random()<(tier===3?.6:tier===2?.45:.4))items.push(matItem('gold',tier===3?ri(2,4):ri(1,2)));
    if(R.map.id==='v'&&Math.random()<(tier===3?.65:tier===2?.45:.4))items.push(matItem('key',tier===3?ri(2,4):ri(1,2)));
    var sm0=STD_MAT[R.map.id];
    if(sm0&&tier>=1&&tier<=3){var em0=R.map.id==='e'||R.map.id==='m';if(Math.random()<(em0?[.7,.85,.95]:[.4,.5,.7])[tier-1])items.push(matItem(sm0,(tier===3?ri(2,3):ri(1,2))+(em0?1:0)))}
  }
  if(R&&R.map&&R.map.hosp)hospLoot(items,tier);
  if(tier===3)rollR7(items);
  conts.push({x:x,y:y,w:32,h:22,tier:tier,name:pick(CONT_NAMES[tier]),items:items,opened:false,ph:Math.random()*6});
}

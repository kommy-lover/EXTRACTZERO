'use strict';
/* ============ v285 화학 공단: 반응로 과압 ============
   중앙 홀 반응로의 압력은 레이드 시계(R.clock)로만 오르므로 멀티에서도 모두 같은 순간에 터진다.
   압력 70% 부터 경보(소음으로 스캐브 유인) · 100% 에 폭발: 반응로 근처 피해 + 홀 전체 독가스 범람.
   냉각 밸브(E 길게)로 압력을 35% 낮춘다. 경보 중에 성공하면 촉매 앰풀을 회수한다 */
var RX_RISE=150,RX_WARN=.7,RX_GAS=40,RX_CD=35,RV_HOLD=2.5,RX_BACK=.2,RX_COOL=.35,RX_BLAST=210;
function rxP(){var X=R.rx;if(!X)return 0;return Math.max(0,Math.min(1,(R.clock-X.t0)/RX_RISE))}
function setupReactor(hall){
  var cx=W/2,cy=H/2,X=R.rx={x:cx,y:cy,t0:0,hall:hall,gz:null,gasEnd:0,warned:false,sirenT:0,valves:[]};
  solids.push({x:cx-60,y:cy-60,w:120,h:120});
  conts.push({gen:true,rxc:true,on:true,name:'반응로',x:cx,y:cy,w:120,h:120,items:[],tier:0});
  reserved.push({x:cx,y:cy,r:250});
  [[-360,140,'A'],[360,-140,'B']].forEach(function(d,i){
    var v={gen:true,rv:true,name:'냉각 밸브 '+d[2],x:cx+d[0],y:cy+d[1],w:30,h:30,items:[],tier:0,on:false,cdT:0,id:i};
    conts.push(v);X.valves.push(v);reserved.push({x:v.x,y:v.y,r:70});
  });
}
function useValve(c,remote,np){
  var X=R.rx;if(!X||c.on)return;
  var p=rxP(),hot=p>=RX_WARN;
  if(np==null||isNaN(np))np=Math.max(0,p-RX_COOL);
  X.t0=R.clock-np*RX_RISE;c.on=true;c.cdT=RX_CD;
  if(np<RX_WARN)X.warned=false;
  if(!remote)mpEv({k:'rv',i:c.id,np:Math.round(np*1000)/1000});
  sfxTick(220,.3,.1,'square');sfxTick(120,.5,.08,'sawtooth');
  toast(c.name+' 개방 · 반응로 압력 '+Math.round(p*100)+'% → '+Math.round(np*100)+'%'+(remote?' (다른 플레이어)':''),'#7fd0e0');
  if(!remote&&hot){var n=ri(2,4),it=matItem('cata',n);if(!addToInv(it))dropItem(it);toast('긴급 냉각 성공 · 촉매 앰풀 ×'+n+' 회수','#b9d94a')}
}
function rxBurst(){
  var X=R.rx,live=state==='raid'&&!R.spec&&!P.downed,k,i,s2;
  X.t0=R.clock-RX_BACK*RX_RISE;X.warned=false;
  shake=Math.min(shake+12,16);sfxShot(200,1,.5);sfxTick(60,1.2,.16,'sawtooth');
  for(k=0;k<34;k++){var a=rnd(0,TAU),sp=rnd(120,420);parts.push({x:X.x,y:X.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0,life:rnd(.4,.9),col:k%2?'#b9d94a':'#e8a33a'})}
  if(live&&dist(P.x,P.y,X.x,X.y)<RX_BLAST){P.hp-=35;P.hurt=.8;P.hitT=.9;addFloater(P.x,P.y-20,'반응로 폭발 -35','#e0533f');if(P.hp<=0){P.hp=0;endRaid('reactor');return}}
  for(i=0;i<scavs.length;i++){s2=scavs[i];if(s2.dead||s2.res||(R.mpAll&&window.MPG&&MPG.zFollow(s2))||dist(s2.x,s2.y,X.x,X.y)>=RX_BLAST)continue;s2.hp-=90;s2.hpShow=2;addFloater(s2.x,s2.y-18,'-90','#e8a33a');if(s2.hp<=0)killScav(s2,'env')}
  if(X.gz)gasZ=gasZ.filter(function(z){return z!==X.gz});
  X.gz={rect:true,x:X.hall.x,y:X.hall.y,w:X.hall.w,h:X.hall.h,ph:rnd(0,6)};gasZ.push(X.gz);X.gasEnd=R.clock+RX_GAS;
  buildMiniStatic();
  toast('반응로 폭발! 중앙 홀에 독가스가 퍼집니다 · '+RX_GAS+'초간 홀을 피하세요','#e0533f');
  alertScavs(X.x,X.y,1600);
}
function updReactor(dt){
  var X=R.rx;if(!X)return;
  var i,s2;
  X.valves.forEach(function(v){if(v.on){v.cdT-=dt;if(v.cdT<=0){v.on=false;v.cdT=0}}});
  if(X.gz){
    if(R.clock>=X.gasEnd){var gz=X.gz;X.gz=null;gasZ=gasZ.filter(function(z){return z!==gz});buildMiniStatic();toast('홀의 독가스가 환기구로 빠졌습니다','#7fd0e0')}
    else{var H0=X.hall;for(i=0;i<scavs.length;i++){s2=scavs[i];if(s2.dead||s2.res||(R.mpAll&&window.MPG&&MPG.zFollow(s2)))continue;
      if(s2.x>H0.x&&s2.x<H0.x+H0.w&&s2.y>H0.y&&s2.y<H0.y+H0.h){s2.hp-=4*dt;s2.hpShow=Math.max(s2.hpShow||0,.5);if(s2.hp<=0)killScav(s2,'env')}}}
  }
  var p=rxP();
  if(p>=1){rxBurst();return}
  if(p>=RX_WARN){
    if(!X.warned){X.warned=true;X.sirenT=0;toast('경고 · 반응로 과압 '+Math.round(p*100)+'%! 냉각 밸브를 열지 않으면 곧 폭발합니다','#e0533f');alertScavs(X.x,X.y,1300)}
    X.sirenT-=dt;if(X.sirenT<=0){X.sirenT=2.2;sfxTick(780,.22,.07,'square');sfxTick(520,.22,.07,'square')}
  }
}
function drawReactor(c,now){
  var p=rxP(),hot=p>=RX_WARN,pl=.5+.5*Math.sin(now*(hot?9:2)),col=p<.5?'#7fd05a':hot?'#e0533f':'#e0c040';
  ctx.fillStyle='#2a2e2a';ctx.fillRect(c.x-60,c.y-60,120,120);
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.strokeRect(c.x-60,c.y-60,120,120);
  ctx.fillStyle='#161a16';ctx.beginPath();ctx.arc(c.x,c.y,42,0,TAU);ctx.fill();
  ctx.globalAlpha=.25+.5*p*(hot?pl:1);ctx.fillStyle=col;ctx.beginPath();ctx.arc(c.x,c.y,34,0,TAU);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=col;ctx.lineWidth=6;ctx.lineCap='butt';ctx.beginPath();ctx.arc(c.x,c.y,50,-Math.PI/2,-Math.PI/2+TAU*p);ctx.stroke();
  if(hot){ctx.globalAlpha=.15+.35*pl;ctx.strokeStyle='#e0533f';ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(c.x,c.y,RX_BLAST,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
  ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=col;ctx.fillText('반응로 압력 '+Math.round(p*100)+'%',c.x,c.y-72);
}
function drawValve(c,now){
  var p=rxP(),urg=p>=RX_WARN&&!c.on,pl=.5+.5*Math.sin(now*(urg?8:3)+c.x),on=c.on,col=on?'#52707a':urg?'#e0533f':'#7fd0e0';
  ctx.fillStyle='#2f3a40';ctx.fillRect(c.x-15,c.y-15,30,30);
  ctx.strokeStyle=col;ctx.lineWidth=2;ctx.globalAlpha=on?1:.55+.45*pl;ctx.strokeRect(c.x-15,c.y-15,30,30);ctx.globalAlpha=1;
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x,c.y,9,0,TAU);ctx.moveTo(c.x-9,c.y);ctx.lineTo(c.x+9,c.y);ctx.moveTo(c.x,c.y-9);ctx.lineTo(c.x,c.y+9);ctx.stroke();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=col;ctx.fillText(c.name+(on?' · 재사용 '+Math.ceil(c.cdT)+'초':''),c.x,c.y-21);
}
/* ============ v286 화학 공단: 사격으로 터지는 드럼통 ============
   파란 드럼통 = 폭발(총알·폭발물 모두 유폭, 근처 드럼통 연쇄) · 노란 드럼통 = 맞는 순간 독가스 누출(구름 25초) */
var DRUM_HP=40,DRUM_R=100,DRUM_DMG=130,DRUM_SELF=45,DRUM_LEAK=25,DRUM_GR=344; /* v287: 누출 면적 7배 (반경 130 × √7 ≈ 344) */
function drumHit(rc,b){
  var d=R.drm&&R.drm[rc.di];if(!d||d.dead)return;
  d.hitT=.18;
  if(d.t==='g'){drumPop(d,b.src==='p');return}
  d.hp-=b.dmg;if(d.hp<=0)drumPop(d,b.src==='p');
}
function drumBlast(x,y,r){
  if(!R||!R.drm)return;
  for(var i=0;i<R.drm.length;i++){var d=R.drm[i];if(d.dead||d.fuse>0)continue;
    if(dist(x,y,d.x,d.y)<r+14)d.fuse=.12+Math.random()*.2}
}
function drumPop(d,own){
  if(!d||d.dead)return;d.dead=true;d.fuse=0;
  solids=solids.filter(function(q){return q!==d.rect});wallDirty=true;
  if(own&&mpOn())mpEv({k:'drm',i:d.i});
  if(d.t==='g'){
    var z={x:d.x,y:d.y,r:DRUM_GR,ph:rnd(0,6),tmp:true,end:R.clock+DRUM_LEAK};gasZ.push(z);d.z=z;buildMiniStatic();
    spark(d.x,d.y,'#b9d94a',12);sfxTick(300,.3,.1,'sawtooth');
    toast('독성 드럼통 파손 · 독가스가 새어 나옵니다','#b9d94a');alertScavs(d.x,d.y,600);return;
  }
  var x=d.x,y=d.y,i,s2;
  blasts.push({x:x,y:y,t:0,r:DRUM_R});spark(x,y,'#ffb347',18);spark(x,y,'#6b6258',8);
  sfxTick(70,.5,.22,'square');sfxTick(260,.16,.12,'sawtooth');
  var dp=dist(x,y,P.x,P.y);shake=Math.min(14,shake+clamp(12-dp/45,2,10));
  for(i=0;i<scavs.length;i++){s2=scavs[i];if(s2.dead||s2.res||(R.mpAll&&window.MPG&&MPG.zFollow(s2)))continue;
    var ds=dist(x,y,s2.x,s2.y);if(ds>=DRUM_R+s2.r||(ds>30&&!los(x,y,s2.x,s2.y)))continue;
    var sd=Math.round(DRUM_DMG*(1-clamp((ds-18)/(DRUM_R-18),0,1)*.7));
    s2.hp-=sd;s2.hpShow=2.5;addFloater(s2.x,s2.y-18,'폭발 -'+sd,'#ffb347');
    if(s2.state!=='combat')s2.lastKnown={x:P.x,y:P.y};
    if(s2.hp<=0)killScav(s2,'env')}
  barrBlast(x,y,DRUM_R+12,DRUM_DMG);
  for(i=0;i<R.mines.length;i++){var o=R.mines[i];if(o.dead||o.fuse>=0)continue;if(dist(o.x,o.y,x,y)<DRUM_R*.7)o.fuse=.2+Math.random()*.2}
  alertScavs(x,y,1500);
  if(dp<DRUM_R&&(dp<30||los(x,y,P.x,P.y))&&state==='raid'&&!R.spec&&!P.downed){
    var pd=Math.round(DRUM_SELF*(1-clamp((dp-18)/(DRUM_R-18),0,1)*.7));
    P.hp-=pd;P.hurt=.7;P.hitT=.9;P.hitDir=Math.atan2(P.y-y,P.x-x)+Math.PI;
    addFloater(P.x,P.y-20,'폭발 -'+pd,'#ff8a3a');toast('폭발 드럼통에 휘말렸습니다 -'+pd,'#e0533f');
    if(P.hp<=0){P.hp=0;endRaid('drum')}
  }
}
function updDrums(dt){
  if(!R.drm)return;
  for(var i=0;i<R.drm.length;i++){var d=R.drm[i];
    if(d.hitT>0)d.hitT-=dt;
    if(!d.dead&&d.fuse>0){d.fuse-=dt;if(d.fuse<=0)drumPop(d,false)}
    if(d.z){
      if(R.clock>=d.z.end){var z=d.z;d.z=null;gasZ=gasZ.filter(function(q){return q!==z});buildMiniStatic()}
      else for(var j=0;j<scavs.length;j++){var s2=scavs[j];if(s2.dead||s2.res||(R.mpAll&&window.MPG&&MPG.zFollow(s2)))continue;
        if(dist(s2.x,s2.y,d.z.x,d.z.y)<d.z.r*.92){s2.hp-=4*dt;s2.hpShow=Math.max(s2.hpShow||0,.5);if(s2.hp<=0)killScav(s2,'env')}}
    }
  }
}
function drawDrum(r,now){
  var d=R.drm&&R.drm[r.di],cx=r.x+r.w/2,cy=r.y+r.h/2,g=d&&d.t==='g',col=g?'#d9b52a':'#2f6fb0',rr=r.w/2;
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.arc(cx+3,cy+4,rr,0,TAU);ctx.fill();
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,rr-5,0,TAU);ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.font='900 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(g?'☣':'!',cx,cy+4);
  if(d&&d.fuse>0){ctx.globalAlpha=.4+.4*Math.sin(now*40);ctx.fillStyle='#ff4a2a';ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();ctx.globalAlpha=1}
  else if(d&&d.hitT>0){ctx.globalAlpha=.6;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();ctx.globalAlpha=1}
}
/* ============ 방사능 폐광: 갱도 지형 ============ */
/* 50px 격자에 바위를 깔고 채굴실 12곳(4열×3행, 직사각형 또는 십자형)과 갱도를 파낸다.
   갱도는 모든 채굴실이 이어지는 최소 연결망 + 우회로 4개. 네 모퉁이 방은 스폰, 나머지 중 3곳은 탈출 방 */
var SH_CS=50,SH_FS=10;
function setupShaft(){
  var cs=SH_CS,nx=Math.round(W/cs),ny=Math.round(H/cs),open=new Uint8Array(nx*ny),G=R.map.shG||[4,3],GC=G[0],GR=G[1],CXs=[],CYs=[],ch=[],r,c,i;
  /* v130: 멀티 확장 맵은 채굴실 격자를 5×4 로 늘린다 (기본 4×3 은 위치가 예전과 같다) */
  for(i=0;i<GC;i++)CXs.push(.14+.72*i/(GC-1));for(i=0;i<GR;i++)CYs.push(.17+.66*i/(GR-1));
  function carve(x0,y0,x1,y1){
    for(var y=Math.max(2,y0);y<Math.min(ny-2,y1);y++)for(var x=Math.max(2,x0);x<Math.min(nx-2,x1);x++)open[y*nx+x]=1;
  }
  for(r=0;r<GR;r++)for(c=0;c<GC;c++){
    var cw=ri(9,12),chh=ri(7,10), /* v155: 채굴실 축소(11~15×9~12 → 9~12×7~10)로 바위 비중↑ */cxc=Math.round(nx*CXs[c]),cyc=Math.round(ny*CYs[r]),x0=cxc-(cw>>1),y0=cyc-(chh>>1),cross=Math.random()<.5;
    if(cross){
      var ah=Math.round(chh*.6),aw=Math.round(cw*.6);
      carve(x0,y0+((chh-ah)>>1),x0+cw,y0+((chh-ah)>>1)+ah);
      carve(x0+((cw-aw)>>1),y0,x0+((cw-aw)>>1)+aw,y0+chh);
    }else carve(x0,y0,x0+cw,y0+chh);
    ch.push({r:r,c:c,cx:cxc,cy:cyc,x0:x0,y0:y0,cw:cw,chh:chh,cross:cross,wx:(x0+cw/2)*cs,wy:(y0+chh/2)*cs,corner:(r===0||r===GR-1)&&(c===0||c===GC-1),ext:false});
  }
  /* 연결망: 무작위 최소 신장 트리 + 우회로 4개 */
  /* v158: 고립 채굴실 — 모퉁이(스폰)가 아닌 방 2곳(멀티 3곳)은 갱도가 전혀 닿지 않는다. 파서 들어가야 하며 안쪽 상자는 한 단계 좋다.
     나머지 방들은 반드시 하나로 이어지도록, 연결이 끊기면 고립 방을 다시 고른다 */
  var E,par=[],used,extra,isoN=GC*GR>12?3:2,tries=0;
  function fd(a){while(par[a]!==a){par[a]=par[par[a]];a=par[a]}return a}
  do{
    ch.forEach(function(q){q.iso=false});
    var pool=ch.filter(function(q){return !q.corner}).xzShuf();
    for(i=0;i<isoN&&i<pool.length;i++)pool[i].iso=true;
    if(++tries>80)ch.forEach(function(q){q.iso=false});
    E=[];used=[];extra=[];
    for(r=0;r<GR;r++)for(c=0;c<GC;c++){var a0=r*GC+c;if(ch[a0].iso)continue;if(c<GC-1&&!ch[a0+1].iso)E.push([a0,a0+1]);if(r<GR-1&&!ch[a0+GC].iso)E.push([a0,a0+GC])}
    E.xzShuf();
    for(i=0;i<GC*GR;i++)par[i]=i;
    E.forEach(function(e){var a=fd(e[0]),b=fd(e[1]);if(a!==b){par[a]=b;used.push(e)}else extra.push(e)});
  }while(used.length<ch.filter(function(q){return !q.iso}).length-1);
  used=used.concat(extra.slice(0,GC*GR>12?2:0)); /* v155: 우회로 4 → 2개 (멀티 7 → 5) · v156: 우회로 없음(최소 연결망만, 멀티 2개) */
  used.forEach(function(e){
    var A=ch[e[0]],B=ch[e[1]],w=Math.random()<.75?3:4,h1=w>>1; /* v155: 갱도 폭 3칸 위주 */
    if(A.r===B.r)carve(Math.min(A.cx,B.cx),A.cy-h1,Math.max(A.cx,B.cx)+1,A.cy-h1+w);
    else carve(A.cx-h1,Math.min(A.cy,B.cy),A.cx-h1+w,Math.max(A.cy,B.cy)+1);
  });
  spawns=[ch[0],ch[GC-1],ch[GC*(GR-1)],ch[GC*GR-1]].map(function(q){return {x:q.wx,y:q.wy}});
  R.spIdx=ri(0,3);
  var sp=spawns[R.spIdx],cand=ch.filter(function(q){return !q.corner&&!q.iso}).xzShuf(),ex=[];
  cand.forEach(function(q){if(ex.length<3&&dist(q.wx,q.wy,sp.x,sp.y)>1500&&ex.every(function(e2){return dist(e2.wx,e2.wy,q.wx,q.wy)>1100}))ex.push(q)});
  var kk=0;while(ex.length<3&&kk<cand.length){var q2=cand[kk++];if(ex.indexOf(q2)<0)ex.push(q2)}
  var ids=['승강갱 A','환기구 B','배수로 C'];
  extracts=ex.map(function(q,ix){q.ext=true;return {x:q.wx,y:q.wy,r:80,id:ids[ix],sid:'ABC'[ix]}});
  reserved=[];
  spawns.forEach(function(s2){reserved.push({x:s2.x,y:s2.y,r:230})});
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:200})});
  R.sh={nx:nx,ny:ny,open:open,ch:ch,links:used,ed:null};
  /* v143: 바위는 10px 미세 격자로 관리 — 생성은 50px 칸 그대로, 폭발로 파낼 때만 미세하게 깎인다 */
  var k=SH_CS/SH_FS,fx=nx*k,fy=ny*k,fo=new Uint8Array(fx*fy),yy,xx;
  for(yy=0;yy<fy;yy++)for(xx=0;xx<fx;xx++)fo[yy*fx+xx]=open[((yy/k)|0)*nx+((xx/k)|0)];
  R.sh.f={nx:fx,ny:fy,open:fo};
}
/* v141/v143: 바위 사각형·가장자리선을 미세 격자(R.sh.f)에서 다시 만든다 — 폭발로 파낸 뒤에도 호출 */
function shRocks(){
  var F=R.sh.f,cs=SH_FS,nx=F.nx,ny=F.ny,open=F.open,x,y,x0;
  solids=solids.filter(function(q){return !q.rock});
  /* 바위: 닫힌 칸을 행마다 이어 붙이고, 같은 구간이 아래 행에도 이어지면 세로로 합쳐 사각형 수를 줄인다 */
  var act={};
  for(y=0;y<=ny;y++){
    var cur={};
    if(y<ny){
      x=0;
      while(x<nx){
        if(open[y*nx+x]){x++;continue}
        x0=x;while(x<nx&&!open[y*nx+x])x++;
        var key=x0+':'+x;
        if(act[key]){act[key].h+=cs;cur[key]=act[key]}
        else{var rc={x:x0*cs,y:y*cs,w:(x-x0)*cs,h:cs,rock:true};solids.push(rc);cur[key]=rc}
      }
    }
    act=cur;
  }
  /* 벽 가장자리선(열린 칸과 닿는 바위 변) — 같은 줄에서 이어지는 변은 한 선으로 합친다 */
  var ed=[],st;
  function isE(a,b){return !open[a]&&open[b]}
  for(y=1;y<ny;y++){/* 가로 경계: y행 위쪽 변 */
    st=-1;for(x=0;x<=nx;x++){var on=x<nx&&(isE(y*nx+x,(y-1)*nx+x)||isE((y-1)*nx+x,y*nx+x));
      if(on&&st<0)st=x;else if(!on&&st>=0){ed.push(st*cs,y*cs,x*cs,y*cs);st=-1}}
  }
  for(x=1;x<nx;x++){/* 세로 경계: x열 왼쪽 변 */
    st=-1;for(y=0;y<=ny;y++){var on2=y<ny&&(isE(y*nx+x,y*nx+x-1)||isE(y*nx+x-1,y*nx+x));
      if(on2&&st<0)st=y;else if(!on2&&st>=0){ed.push(x*cs,st*cs,x*cs,y*cs);st=-1}}
  }
  R.sh.ed=ed;
}
/* v250: 채굴로 상자 중심의 바위가 열리면 매몰 상태를 해제해 즉시 수색 가능하게 한다.
   총알·칼 채굴과 폭발물 채굴 양쪽에서 호출한다. */
function revealBuriedChests(){
  if(!R||!R.sh||!R.sh.f||!conts)return 0;
  var found=0;
  for(var i=0;i<conts.length;i++){
    var c=conts[i];
    if(!c.buried||shRockAt(c.x,c.y))continue;
    c.buried=false;
    if(c.name&&c.name.indexOf('매몰된 ')===0)c.name=c.name.slice(4);
    found++;
  }
  if(found)toast('매몰 상자 '+found+'개 발견!','#e8c46a');
  return found;
}
/* v141/v143: 방사능 폐광 — 폭발물(파편 수류탄·지뢰·유탄·살포 지뢰)이 반경 안의 바위를 10px 단위로 둥글게 파낸다. 맵 가장자리 100px 은 보호 */
var SH_DIG=1.1;
function shaftDig(x,y,rad){
  var S=R&&R.sh,F=S&&S.f;if(!F||!(rad>0))return false;
  var cs=SH_FS,nx=F.nx,ny=F.ny,open=F.open,rr=rad*SH_DIG,dug=0,sx=0,sy=0,bd=Math.round(2*SH_CS/cs),
      x0=Math.max(bd,Math.floor((x-rr)/cs)),x1=Math.min(nx-1-bd,Math.floor((x+rr)/cs)),
      y0=Math.max(bd,Math.floor((y-rr)/cs)),y1=Math.min(ny-1-bd,Math.floor((y+rr)/cs)),gx,gy;
  for(gy=y0;gy<=y1;gy++)for(gx=x0;gx<=x1;gx++){
    var i=gy*nx+gx;if(open[i])continue;
    var cx=(gx+.5)*cs,cy=(gy+.5)*cs;if(dist(x,y,cx,cy)>=rr)continue;
    open[i]=1;dug++;sx+=cx;sy+=cy;
    if(dug%6===0)spark(cx,cy,'#7a7466',2);
  }
  if(!dug)return false;
  shRocks();revealBuriedChests();spark(sx/dug,sy/dug,'#5a5448',Math.min(14,4+dug/8|0));shake=Math.min(12,shake+1.5);
  return true;
}
/* v144: 총알·칼로 바위를 조금씩 깎는다 — 미세 칸마다 내구 SH_CELL_HP, 맞은 지점 주변 칸에 피해가 쌓여 다 닳은 칸만 열린다.
   길찾기·미니맵은 0.6초마다 한 번만 갱신(연사 시 부하 방지) */
var SH_CELL_HP=55,SH_NAV_T=.6; /* v154: 100 → 55 (총·칼로 더 잘 파짐) */
function shaftChip(x,y,dmg,r){
  var S=R&&R.sh,F=S&&S.f;if(!F||!(dmg>0))return false;
  if(!F.hp)F.hp=new Float32Array(F.nx*F.ny);
  var cs=SH_FS,nx=F.nx,ny=F.ny,open=F.open,hp=F.hp,bd=Math.round(2*SH_CS/cs),dug=0,
      x0=Math.max(bd,Math.floor((x-r)/cs)),x1=Math.min(nx-1-bd,Math.floor((x+r)/cs)),
      y0=Math.max(bd,Math.floor((y-r)/cs)),y1=Math.min(ny-1-bd,Math.floor((y+r)/cs)),gx,gy;
  for(gy=y0;gy<=y1;gy++)for(gx=x0;gx<=x1;gx++){
    var i=gy*nx+gx;if(open[i])continue;
    var d=dist(x,y,(gx+.5)*cs,(gy+.5)*cs);if(d>=r)continue;
    hp[i]+=dmg*(1-d/r*.6);
    if(hp[i]>=SH_CELL_HP){open[i]=1;dug++}
  }
  spark(x,y,'#7a7466',dug?5:2);
  if(!dug)return false;
  shRocks();revealBuriedChests();S.navT=SH_NAV_T;
  return true;
}
function buildShaft(){
  var MP=R.map,S=R.sh,cs=SH_CS,nx=S.nx,ny=S.ny,open=S.open,x,y;
  indoorWps=[];indoorDoors=[];indoorRooms=[];
  floors.push({x:0,y:0,w:W,h:H,col:'#33372f'});
  shRocks();
  /* 순찰 지점·문 */
  S.ch.forEach(function(q){
    indoorDoors.push({x:q.wx,y:q.wy});
    var hw=q.cw*cs/2,hh=q.chh*cs/2;
    [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,0]].forEach(function(o){indoorWps.push({x:q.wx+o[0]*hw,y:q.wy+o[1]*hh})});
  });
  S.links.forEach(function(e){
    var A=S.ch[e[0]],B=S.ch[e[1]],lo,hi,p;
    if(A.r===B.r){
      lo=A.wx<B.wx?A:B;hi=A.wx<B.wx?B:A;
      indoorDoors.push({x:lo.wx+lo.cw*cs/2,y:lo.wy},{x:hi.wx-hi.cw*cs/2,y:hi.wy});
      for(p=lo.wx+lo.cw*cs/2+100;p<hi.wx-hi.cw*cs/2;p+=320)indoorWps.push({x:p,y:lo.wy});
    }else{
      lo=A.wy<B.wy?A:B;hi=A.wy<B.wy?B:A;
      indoorDoors.push({x:lo.wx,y:lo.wy+lo.chh*cs/2},{x:hi.wx,y:hi.wy-hi.chh*cs/2});
      for(p=lo.wy+lo.chh*cs/2+100;p<hi.wy-hi.chh*cs/2;p+=320)indoorWps.push({x:lo.wx,y:p});
    }
  });
  /* 채굴실 엄폐물 + 전리품 */
  S.ch.forEach(function(q){ibScatter(ri(3,5),q.x0*cs+40,q.y0*cs+40,(q.x0+q.cw)*cs-40,(q.y0+q.chh)*cs-40,MP.ck)});
  S.ch.forEach(function(q){
    var n=ri(2,4);
    for(var k=0;k<n;k++)for(var a=0;a<25;a++){
      var lx=rnd(q.x0*cs+50,(q.x0+q.cw)*cs-50),ly=rnd(q.y0*cs+50,(q.y0+q.chh)*cs-50);
      if(indoorDoors.some(function(d){return dist(d.x,d.y,lx,ly)<90}))continue;
      if(!pointFree(lx,ly,22)||nearReserved({x:lx-10,y:ly-10,w:20,h:20},0))continue;
      if(conts.some(function(c2){return dist(c2.x,c2.y,lx,ly)<40}))continue;
      if(q.iso){addContainer(lx,ly,Math.min(3,wpick(R.mode.bld)+1));conts[conts.length-1].sealed=true}
      else addContainer(lx,ly,wpick(R.mode.bld));break;
    }
  });
  /* 갱도 곳곳의 상자 */
  var hn=0,htr=0;
  while(hn<MP.out&&htr++<900){
    var ox=rnd(170,W-170),oy=rnd(170,H-170);
    if(!pointFree(ox,oy,26)||nearReserved({x:ox-10,y:oy-10,w:20,h:20},0))continue;
    if(conts.some(function(c3){return dist(c3.x,c3.y,ox,oy)<40}))continue;
    addContainer(ox,oy,wpick(R.mode.out));hn++;
  }
  /* v147: 바위 속 매몰 상자 — 폭발물·총·칼로 파내야 열 수 있다 (바위가 시야를 막아 파내기 전엔 E 가 닿지 않음). 갱도보다 한 단계 좋은 상자 */
  /* v148: 매몰 상자 16 → 34개(간격 220 → 140), 등급은 건물 상자보다 한 단계 위 + 희귀 판정 강화(rebuildBoost) + 전설 35%·신화 8% 추가 보너스 */
  var bn=Math.round(45*W*H/(3800*3000)),btr=0,bc=0; /* v157: 62 → 45개 */ /* v149: 34 → 75개, 간격 140 → 95 · v155: 75 → 62개 */
  while(bc<bn&&btr++<12000){
    var bx=rnd(160,W-160),by=rnd(160,H-160);
    if(!shRockAt(bx,by)||!shRockAt(bx-20,by)||!shRockAt(bx+20,by)||!freeExRock(bx,by,24))continue;
    if(conts.some(function(c4){return dist(c4.x,c4.y,bx,by)<95}))continue;
    addContainer(bx,by,Math.min(3,wpick(R.mode.bld)+1));var bcc=conts[conts.length-1];rebuildBoost(bcc);
    if(Math.random()<.18)bcc.items.push(genItem(5,true)); /* v151: 전설 35% → 18% */
    if(Math.random()<.03)bcc.items.push(genItem(6,true)); /* v151: 신화 8% → 3% */
    if(Math.random()<.6)bcc.items.push(matItem('ura',ri(1,3)));
    /* v152: 흰템(7등급)은 매몰 상자마다 정확히 1% — 3등급 상자 기본 판정(1.7%)은 빼고 다시 굴린다 */
    bcc.items=bcc.items.filter(function(it){return it.r!==7});if(Math.random()<(bcc.tier===3?.02:.01)) /* v153: 금상자(3등급)는 2% */bcc.items.push({k:'val',name:pick(VALS[7]),r:7,v:Math.round(VAL_PRICE[7]*rnd(.85,1.2)),n:1});
    bcc.buried=true;bcc.name='매몰된 '+bcc.name;bc++;
  }
}
/* v147/v150: 아직 바위에 묻힌 상자는 가까이(100, v156 · 더 흐리게) 가면 바위 위로 반짝인다 — 시야 어둠보다 위에 그려야 보인다 */
function drawBuried(now){
  for(var bq=0;bq<conts.length;bq++){var bc2=conts[bq];if(!bc2.buried||bc2.opened||dist(P.x,P.y,bc2.x,bc2.y)>100||!shRockAt(bc2.x,bc2.y))continue;
    var gp=.5+.5*Math.sin(now*3+bc2.ph);ctx.strokeStyle='rgba(232,196,106,'+(.18+.3*gp)+')';ctx.lineWidth=1.5;ctx.setLineDash([4,4]);ctx.strokeRect(bc2.x-bc2.w/2,bc2.y-bc2.h/2,bc2.w,bc2.h);ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,230,150,'+(.3+.4*gp)+')';ctx.beginPath();ctx.arc(bc2.x+6*Math.cos(now*1.3+bc2.ph),bc2.y-3,1.4+gp*.6,0,TAU);ctx.fill()}
}
function shRockAt(x,y){var F=R.sh&&R.sh.f;if(!F)return false;var gx=Math.floor(x/SH_FS),gy=Math.floor(y/SH_FS);if(gx<0||gy<0||gx>=F.nx||gy>=F.ny)return true;return !F.open[gy*F.nx+gx]}
/* 바위를 뺀 다른 장애물(엄폐물 등)과만 겹치지 않으면 OK */
function freeExRock(x,y,m){var rc={x:x-m,y:y-m,w:m*2,h:m*2};for(var i=0;i<solids.length;i++){if(solids[i].rock)continue;if(rectsOverlap(rc,solids[i],0))return false}return true}
/* ============ 방사능 폐광 ============ */
var RAD_RATE=2.2,RAD_DECAY=.6,RAD_DPS=.045;
/* 구역 6~7곳(등급 1~3, 첫 구역은 3등급). 스폰·탈출구와 떨어뜨리고 reserved 로 건물·엄폐물·스캐브 스폰도 비킨다. 구역은 화면에 그리지 않고 표지판만 둘러 세운다 */
function setupRad(){
  R.radZ=[];R.rl=0;R.gk=0;
  /* v147: 구역은 채굴실·갱도·바위를 가리지 않고 맵 아무 곳에나 깐다 (스폰·탈출구 근처와 구역끼리 크게 겹치는 곳만 피함) */
  var N=R.map.radN||6,list=[],tr=0;
  while(list.length<N&&tr++<3000){
    var r0=Math.round(rnd(130,250)),x0=rnd(150+r0*.5,W-150-r0*.5),y0=rnd(150+r0*.5,H-150-r0*.5);
    if(spawns.some(function(p){return dist(p.x,p.y,x0,y0)<r0+380}))continue;
    if(extracts.some(function(e){return dist(e.x,e.y,x0,y0)<r0+260}))continue;
    if(list.some(function(q){return dist(q.x,q.y,x0,y0)<(q.r+r0)*.8}))continue;
    list.push({x:x0,y:y0,r:r0});
  }
  list.forEach(function(q,i){
    var lv=i===0?3:wpick([[1,50],[2,35],[3,15]]),r=q.r,x=q.x,y=q.y;
    var z={x:x,y:y,r:r,lv:lv,ph:rnd(0,6),signs:[]},ns=Math.max(5,Math.round(r/30));
    for(var k=0;k<ns;k++){var a=k/ns*TAU+rnd(-.1,.1);z.signs.push({x:x+Math.cos(a)*(r+12),y:y+Math.sin(a)*(r+12)})}
    R.radZ.push(z);reserved.push({x:x,y:y,r:r+30,soft:1});
  });
}
function inRad(x,y,m){if(!R.radZ)return false;for(var i=0;i<R.radZ.length;i++){var z=R.radZ[i];if(dist(x,y,z.x,z.y)<z.r+m)return true}return false}
/* 방사선 세기(0~3): 구역 안은 등급 × (가장자리 .7 → 중심 1.0), 바깥 170px 까지는 약하게 새어 나와 계수기가 미리 울린다 */
function radLevel(x,y){
  if(!R.radZ)return 0;
  var m=0;
  for(var i=0;i<R.radZ.length;i++){
    var z=R.radZ[i],d=dist(x,y,z.x,z.y),v;
    if(d<z.r)v=z.lv*(.7+.3*(1-d/z.r));
    else if(d<z.r+170)v=z.lv*.45*(1-(d-z.r)/170);
    else continue;
    if(v>m)m=v;
  }
  return m;
}
/* 구역마다 한 단계 높은 상자 2~3개(3등급 구역은 첫 상자에 신화급 보장, 2등급은 50% 전설급) */
function buildRad(){
  R.radZ.forEach(function(z){
    var want=z.lv===1?2:3,chests=[],q,a;
    for(q=0;q<want;q++)for(a=0;a<40;a++){
      var an=rnd(0,TAU),dd=rnd(z.r*.1,z.r*.65),x=z.x+Math.cos(an)*dd,y=z.y+Math.sin(an)*dd;
      if(x<150||x>W-150||y<150||y>H-150||!(R.sh?freeExRock(x,y,26):pointFree(x,y,26))||chests.some(function(c){return dist(c.x,c.y,x,y)<90}))continue;
      addContainer(x,y,wpick(R.mode.out));var cc=conts[conts.length-1];rebuildBoost(cc);
      cc.name=pick(['납 봉인 상자','방사선 차폐 보관함','오염 장비함']);cc.rad=true;if(R.sh&&shRockAt(x,y)){cc.buried=true;cc.name='매몰된 '+cc.name}
      if(q===0&&z.lv===3)cc.items.push(genItem(6,true));
      else if(q===0&&z.lv===2&&Math.random()<.5)cc.items.push(genItem(5,true));
      chests.push(cc);break;
    }
  });
}
/* 피폭: 구역 안에서 초당 2.2×세기 누적(최대 100), 밖에서는 초당 0.6 감소. 피폭량 × 0.045 가 초당 지속 피해(방어구 무시). 정화 필터는 누적을 막고, 제독제는 피폭을 0으로 */
function updRad(dt){
  var zr=!!P.zRad;P.zRad=false;
  if((!R.radZ||!R.radZ.length)&&!zr&&!((P.rad||0)>0))return;
  R.rl=R.rl||0;R.gk=R.gk||0;
  if(!R.gasRan&&P.filtT>0){P.filtT-=dt;if(P.filtT<=0){P.filtT=0;toast('정화 필터 효과 종료','#e8a33a')}}
  var prot=P.filtT>0,lv=Math.max(radLevel(P.x,P.y),zr?GR_LV:0),ing=inRad(P.x,P.y,0)||zr;
  R.rl+=(lv-R.rl)*Math.min(1,dt*6);
  if(ing&&!prot)P.rad=Math.min(100,(P.rad||0)+dt*RAD_RATE*lv);
  else if(!ing&&(P.rad||0)>0)P.rad=Math.max(0,P.rad-dt*RAD_DECAY);
  if(ing!==!!P.inRad){P.inRad=ing;if(ing)toast(prot?'오염 구역 · 정화 필터 작동 중':'방사능 오염 구역 진입! 피폭이 누적됩니다 · 정화 필터/제독제 필요','#5fe0c0')}
  R.gk-=dt;
  if(R.rl>.03&&R.gk<=0){R.gk=clamp(1/(R.rl*6+.5)*(.4+Math.random()*1.2),.05,1.6);sfxTick(3000+Math.random()*1000,.012,.05,'square')}
  if((P.rad||0)>0){
    P.radT=(P.radT||0)+dt;
    if(P.radT>=.5){
      P.radT=0;var d=P.downed?0:P.rad*RAD_DPS*.5;P.hp-=d;P.hurt=Math.max(P.hurt,.2);
      if(d>=.4)addFloater(P.x,P.y-20,'-'+(Math.round(d*10)/10),'#5fe0c0');
      if(P.hp<=0){P.hp=0;endRaid('rad')}
    }
  }
}
function drawRadSigns(now,vx,vy,vw,vh){
  for(var i=0;i<R.radZ.length;i++){
    var z=R.radZ[i];
    if(z.x+z.r+40<vx||z.x-z.r-40>vx+vw||z.y+z.r+40<vy||z.y-z.r-40>vy+vh)continue;
    for(var j=0;j<z.signs.length;j++){
      var sg=z.signs[j];
      if(sg.x<vx-20||sg.x>vx+vw+20||sg.y<vy-20||sg.y>vy+vh+20||!canSee(sg.x,sg.y))continue;
      puffAt('150,230,120',sg.x,sg.y,26+3*Math.sin(now*2.1+sg.x),.14);ctx.globalAlpha=1;
      ctx.fillStyle='#e8c23a';ctx.beginPath();ctx.arc(sg.x,sg.y,10,0,TAU);ctx.fill();
      ctx.fillStyle='#1b1a10';
      for(var k=0;k<3;k++){var a0=-Math.PI/2+k*TAU/3;ctx.beginPath();ctx.moveTo(sg.x,sg.y);ctx.arc(sg.x,sg.y,7.5,a0-.52,a0+.52);ctx.closePath();ctx.fill()}
      ctx.fillStyle='#e8c23a';ctx.beginPath();ctx.arc(sg.x,sg.y,2.2,0,TAU);ctx.fill();
    }
  }
}
/* ===== v130 멀티: 맵 생성이 끝난 뒤 모든 기기에서 똑같이(난수 없이) 출발 지점 N곳 + 사람마다 탈출 지점 2곳을 고르고, 내 것만 쓴다 ===== */
function mpAssign(cfg){
  var n=Math.max(1,cfg.n|0),me=clamp(cfg.idx|0,0,n-1),cs=20,nx=Math.ceil(W/cs),ny=Math.ceil(H/cs),ok;
  if(R.rch)ok=rchOK;
  else{ /* 야외 맵: 잠긴 문·막힌 틈 안쪽을 빼기 위해 원래 스폰들에서 갈 수 있는 칸을 칠한다 */
    var blk=new Uint8Array(nx*ny),seen=new Uint8Array(nx*ny),q=[],i,j;
    for(i=0;i<solids.length;i++){var s=solids[i],x0=Math.max(0,Math.floor((s.x-16)/cs)),x1=Math.min(nx-1,Math.floor((s.x+s.w+16)/cs)),y0=Math.max(0,Math.floor((s.y-16)/cs)),y1=Math.min(ny-1,Math.floor((s.y+s.h+16)/cs));
      for(var yy=y0;yy<=y1;yy++)for(var xx=x0;xx<=x1;xx++)blk[yy*nx+xx]=1}
    spawns.forEach(function(p){var k=Math.floor(p.y/cs)*nx+Math.floor(p.x/cs);if(k>=0&&k<nx*ny&&!seen[k]){seen[k]=1;blk[k]=0;q.push(k)}});
    for(i=0;i<q.length;i++){var c=q[i],cx=c%nx,cy=(c/nx)|0,d=[[1,0],[-1,0],[0,1],[0,-1]];
      for(j=0;j<4;j++){var ax=cx+d[j][0],ay=cy+d[j][1];if(ax<0||ay<0||ax>=nx||ay>=ny)continue;var k2=ay*nx+ax;if(seen[k2]||blk[k2])continue;seen[k2]=1;q.push(k2)}}
    ok=function(x,y){var a=Math.floor(x/cs),b=Math.floor(y/cs);return a>=0&&b>=0&&a<nx&&b<ny&&!!seen[b*nx+a]};
  }
  var cand=[],x,y,st=100;
  for(y=140;y<=H-140;y+=st)for(x=140;x<=W-140;x+=st){
    if(!ok(x,y)||!ok(x+40,y)||!ok(x-40,y)||!ok(x,y+40)||!ok(x,y-40))continue;
    if(onIce(x,y,60))continue;
    if(!pointFree(x,y,34)||inVault(x,y,60)||inGas(x,y,90)||inMine(x,y,110)||inRad(x,y,90)||inBlock(x,y,40))continue;
    if(R.bank&&R.bank.bld){var bb=R.bank.bld;if(x>bb.x-40&&x<bb.x+bb.w+40&&y>bb.y-40&&y<bb.y+bb.h+40)continue}
    cand.push({x:x,y:y});
  }
  if(!cand.length)cand=spawns.map(function(p){return {x:p.x,y:p.y}});
  function minD(p,arr){var m=1e9;for(var i=0;i<arr.length;i++){var d=dist(p.x,p.y,arr[i].x,arr[i].y);if(d<m)m=d}return m}
  /* v190 팀: teams[i] = i번 플레이어의 팀. gid[i] = 0부터 매긴 팀 순번 */
  var teams=[],keys9=[],gid=[];
  for(k=0;k<n;k++){teams[k]=cfg.teams&&cfg.teams[k]!=null?cfg.teams[k]:(cfg.co?1:k+1);if(keys9.indexOf(teams[k])<0)keys9.push(teams[k]);gid[k]=keys9.indexOf(teams[k])}
  var ng=keys9.length;
  /* 출발: 맵 중앙에서 가장 먼 곳부터, 이미 고른 곳과 가장 먼 곳을 차례로(가장자리·구석으로 고르게 퍼진다) */
  var sp=[],best,bv,k;
  while(sp.length<ng){
    best=null;bv=-1;
    for(k=0;k<cand.length;k++){var v=sp.length?minD(cand[k],sp):dist(cand[k].x,cand[k].y,W/2,H/2);if(v>bv){bv=v;best=cand[k]}}
    sp.push({x:best.x,y:best.y});
  }
  /* 탈출: 사람마다 2곳 — 내 출발에서 멀고, 남의 출발과 겹치지 않고, 다른 탈출 지점과 최대한 떨어진 곳 */
  var diag=Math.hypot(W,H),exs=[],all=[];
  for(var r=0;r<2;r++)for(var pi=0;pi<ng;pi++){
    var me2=sp[pi],need=diag*.5,pick0=null;
    for(var tries=0;tries<9&&!pick0;tries++){
      bv=-1;var sepE=300*Math.pow(.8,tries);
      for(k=0;k<cand.length;k++){
        var c2=cand[k];
        if(dist(c2.x,c2.y,me2.x,me2.y)<need)continue;
        if(minD(c2,sp)<Math.min(650,need*.6))continue;
        if(all.length&&minD(c2,all)<sepE)continue;
        var sc=Math.min(all.length?minD(c2,all):1e9,minD(c2,sp)*1.3);
        if(sc>bv){bv=sc;pick0=c2}
      }
      need*=.78;
    }
    if(!pick0){bv=-1;for(k=0;k<cand.length;k++){var sc2=Math.min(all.length?minD(cand[k],all):1e9,minD(cand[k],sp));if(sc2>bv){bv=sc2;pick0=cand[k]}}}
    var e={x:pick0.x,y:pick0.y,r:80,id:'ABCDEFGHIJ'[pi]+(r+1),owner:pi};
    exs.push(e);all.push(e);
  }
  /* 같은 팀은 팀 출발 지점 주변에 모인다 */
  var ps=[];
  for(k=0;k<n;k++){var base=sp[gid[k]],got=null;
    if(gid.indexOf(gid[k])===k){ps[k]=base;continue}
    for(var rr=55;rr<=400&&!got;rr+=35)for(var q8=0;q8<12&&!got;q8++){var an8=(q8+k)*Math.PI/6,qx=base.x+Math.cos(an8)*rr,qy=base.y+Math.sin(an8)*rr;
      if(ok(qx,qy)&&pointFree(qx,qy,20)&&los(base.x,base.y,qx,qy)&&ps.every(function(p){return dist(p.x,p.y,qx,qy)>38}))got={x:qx,y:qy}}
    ps[k]=got||{x:base.x,y:base.y}}
  sp=ps;
  var mates=teams.filter(function(t){return t===teams[me]}).length;
  R.mpAll={spawns:sp,ex:exs,n:n,idx:me,teams:teams,co:mates>1};
  spawns=sp;R.spIdx=me;
  extracts=exs.filter(function(e){return e.owner===gid[me]}).map(function(e,i){return {x:e.x,y:e.y,r:e.r,id:'AB'[i],owner:me}});
}
/* v196: 스캐브 배치가 기기마다 같아야 사망을 공유할 수 있다 */
/* v196: 무작위 정렬(sort)은 브라우저가 최적화하면 같은 시드라도 결과가 달라질 수 있어, 직접 섞는다 */
Object.defineProperty(Array.prototype,'xzShuf',{configurable:true,writable:true,value:function(){for(var i=this.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=this[i];this[i]=this[j];this[j]=t}return this}});
function nearStart(x,y,d){return R.mpAll?spawns.some(function(q){return dist(x,y,q.x,q.y)<d*.6}):dist(x,y,spawns[R.spIdx].x,spawns[R.spIdx].y)<d}
function freePoint(minFar){
  for(var i=0;i<300;i++){
    var x=rnd(180,W-180),y=rnd(180,H-180);
    if(R.mpAll?spawns.some(function(q){return dist(x,y,q.x,q.y)<minFar*.6}):dist(x,y,spawns[R.spIdx].x,spawns[R.spIdx].y)<minFar)continue;
    if(nearReserved({x:x-10,y:y-10,w:20,h:20},0))continue;
    if(inVault(x,y,30)||inGas(x,y,40))continue;
    if(R.rch&&!rchOK(x,y))continue;
    if(pointFree(x,y,22))return {x:x,y:y};
  }
  return {x:W/2,y:H/2};
}

/* ============ PLAYER ============ */
function invCap(){return 4+(P.eq.pack?GEAR.pack.slots[P.eq.pack.c]:0)+(P.eq.rig?GEAR.rig.slots[P.eq.rig.c]:0)}
function curW(){return P.cur<3?P.w[P.cur]:null}
function gunAmmo(cal){return P.ga&&P.ga[cal]}
function ammoCount(cal,c){var n=0;for(var i=0;i<P.inv.length;i++){var s=P.inv[i];if(s.k==='ammo'&&s.cal===cal&&s.c===c)n+=s.n}var g=gunAmmo(cal);if(g&&g.c===c)n+=g.n;return n}
function removeAmmo(cal,c,n){
  var got=0;
  for(var i=0;i<P.inv.length&&got<n;i++){var s=P.inv[i];if(s.k==='ammo'&&s.cal===cal&&s.c===c){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  P.inv=P.inv.filter(function(s){return s.n>0});
  /* 가방에 같은 등급 탄이 없거나 모자랄 때만 총 탄약에서 소모 */
  var g=gunAmmo(cal);
  if(g&&g.c===c&&got<n){var m2=Math.min(g.n,n-got);g.n-=m2;got+=m2}
  return got;
}
/* 상자에서 가져온 탄약: 장착한 총과 같은 탄종이고 총 탄약이 비었거나 같은 등급이면 총 탄약으로 */
function usesCal(w,cal){return !!w&&!WEAP[w.id].free&&WEAP[w.id].cal===cal}
function canGunAmmo(it){
  if(it.k!=='ammo'||!P.ga)return false;
  if(!P.w.some(function(w){return usesCal(w,it.cal)}))return false;
  var g=P.ga[it.cal];return !g||g.n<=0||g.c===it.c;
}
function pouchRoom(it){return it.k==='med'&&P.pouch?MED_CAP[it.id]-(P.pouch[it.id]||0):0}
function lootAdd(it){
  if(pouchRoom(it)>0){var pm=Math.min(pouchRoom(it),it.n);P.pouch[it.id]+=pm;it.n-=pm;if(it.n<=0)return true}
  if(canGunAmmo(it)){
    var g=P.ga[it.cal];
    if(!g||g.n<=0)P.ga[it.cal]={c:it.c,n:it.n};else g.n+=it.n;
    it.n=0;return true;
  }
  return addToInv(it);
}
function addToInv(it){
  normAmmo(it);
  var ms=maxStack(it),i;
  if(ms>1){for(i=0;i<P.inv.length;i++){var s=P.inv[i];if(sameStack(s,it)&&s.n<ms){var m=Math.min(ms-s.n,it.n);s.n+=m;it.n-=m;if(it.n<=0)return true}}}
  while(it.n>0){
    if(P.inv.length>=invCap())return false;
    var q=Math.min(ms,it.n),c=Object.assign({},it);c.n=q;P.inv.push(c);it.n-=q;
  }
  return true;
}
function dropItem(it){
  var g=null;
  for(var i=0;i<conts.length;i++){var c=conts[i];if(c.ground&&dist(c.x,c.y,P.x,P.y)<46){g=c;break}}
  if(R&&R.mpAll&&window.MPG&&MPG.out){MPG.drop(g,it,P.x,P.y);return}
  if(!g){g={ground:true,name:'떨어진 물건',x:P.x,y:P.y,w:22,h:22,items:[],tier:0};conts.push(g)}
  g.items.push(it);
}
function carriedValue(){
  var v=0,i;
  for(i=0;i<P.inv.length;i++)v+=itemValue(P.inv[i]);
  Object.keys(P.ga||{}).forEach(function(c){v+=itemValue({k:'ammo',cal:c,c:P.ga[c].c,n:P.ga[c].n})});
  MEDNAMES.forEach(function(m){if(P.pouch&&P.pouch[m]>0)v+=MEDS[m].val*P.pouch[m]});
  ['helmet','armor','pack','rig'].forEach(function(t){if(P.eq[t])v+=itemValue(gearItem(t,P.eq[t]))});
  for(i=0;i<3;i++)if(P.w[i])v+=itemValue({k:'weapon',w:P.w[i],n:1});
  if(P.mel)v+=MELEE[P.mel.id].val;
  return v;
}
/* v229: 출격 때 들고 간 것과 끝날 때 가진 것 — {이름: [수량, 내구]}. 총에 장전된 탄도 탄약으로 센다 */
function kitSnap(){
  var m={};
  function add(it){
    if(!it||!((it.n||1)>0))return;
    var inf=itemInfo(it),k=inf.name,e=m[k]||(m[k]=[0,'']);e[0]+=it.n||1;
    if(it.k==='gear'&&it.max)e[1]=Math.ceil(it.dur)+'/'+it.max;
  }
  ['helmet','armor','pack','rig'].forEach(function(t){if(P.eq[t])add(gearItem(t,P.eq[t]))});
  for(var i=0;i<3;i++){var w=P.w[i];if(!w)continue;add({k:'weapon',w:w,n:1});var d=WEAP[w.id];if(!d.free&&w.mag.n>0)add({k:'ammo',cal:d.cal,c:w.mag.cls,n:w.mag.n})}
  if(P.mel)add(meleeItem(P.mel.id));
  P.inv.forEach(add);
  Object.keys(P.ga||{}).forEach(function(c){add({k:'ammo',cal:c,c:P.ga[c].c,n:P.ga[c].n})});
  MEDNAMES.forEach(function(x){if(P.pouch&&P.pouch[x]>0)add({k:'med',id:x,n:P.pouch[x]})});
  return m;
}
/* [이름, 출격 수량, 종료 수량, 출격 내구, 종료 내구] */
function kitRows(a,b){
  a=a||{};var seen={},rows=[];
  Object.keys(a).concat(Object.keys(b)).forEach(function(k){if(seen[k])return;seen[k]=1;var x=a[k]||[0,''],y=b[k]||[0,''];rows.push([k,x[0],y[0],x[1],y[1]])});
  return rows.slice(0,80);
}
function kitHtml(rows,res){
  if(!rows||!rows.length)return '';
  var ok=res==='extract';
  function cell(n,d){return n?fmt(n)+(d?' <small style="color:#8d9685">내구 '+d+'</small>':''):'<span style="color:#6f776a">–</span>'}
  var th='padding:3px 6px;border-bottom:1px solid #4a5246;color:#9aa293;font-weight:700',td='padding:3px 6px;border-bottom:1px solid #2c332a';
  return '<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:12px;line-height:1.5;color:#e4e1d3"><tr><th style="'+th+';text-align:left">물품</th><th style="'+th+';text-align:right">들고 간 것</th><th style="'+th+';text-align:right">'+(ok?'들고 나온 것':'잃은 것')+'</th></tr>'+
    rows.map(function(r){var c=!ok?'#e0533f':r[2]>r[1]?'#79b665':r[2]<r[1]?'#e8a33a':'#e4e1d3';
      return '<tr><td style="'+td+';text-align:left">'+String(r[0]).replace(/[<>&]/g,'')+'</td><td style="'+td+';text-align:right">'+cell(r[1],r[3])+'</td><td style="'+td+';text-align:right;color:'+c+'">'+cell(r[2],r[4])+'</td></tr>'}).join('')+'</table>';
}
function kitFold(rows,res,open){var t=kitHtml(rows,res);return t?'<details'+(open?' open':'')+' style="margin:8px 0;text-align:left"><summary style="cursor:pointer;font-weight:700">출격 전 · 후 물품</summary>'+t+'</details>':''}
window.xzKit=kitFold;
function newPlayer(sp){
  var p={x:sp.x,y:sp.y,r:13,ang:0,hp:100,maxhp:100,guard:0,guardRed:0,upA:0,upAT:0,upH:0,upHT:0,eq:{helmet:null,armor:null,pack:null,rig:null},
    inv:[],w:[null,null,null],cur:3,fireT:0,recoil:0,sta:100,exhaust:false,rel:null,heal:null,exT:0,noise:40,spd:0,hurt:0,hitT:0,hitDir:0,kills:0,sneak:false,sprint:false,knifeAnim:0,flash:0,hpShow:0};
  ['helmet','armor','pack','rig'].forEach(function(t){
    var it=stashDel(LD[t]);if(it)p.eq[t]={c:it.c,dur:it.dur,max:it.max,uid:it.uid};
  });
  ['w0','w1','w2'].forEach(function(k,i){var it=stashDel(LD[k]);if(it)p.w[i]=it.w});
  p.mel=null;{var mit=LD.mel?stashDel(LD.mel):null;if(mit&&mit.k==='melee'&&MELEE[mit.id])p.mel={id:mit.id}}
  P=p;
  var pkN=Math.max(0,Math.floor(+LD.pick)||0);
  for(var pi=0;pi<SAVE.stash.length&&pkN>0;){var ps=SAVE.stash[pi];if(ps.k!=='pick'){pi++;continue}var pc=Math.min(ps.n||1,pkN);for(var pq=0;pq<pc;pq++)p.inv.push({k:'pick',n:1,r:ps.r,v:ps.v,uid:nid()});pkN-=pc;if((ps.n||1)<=pc)SAVE.stash.splice(pi,1);else{ps.n-=pc;pi++}}
  var need={};p.w.forEach(function(w){if(w&&!WEAP[w.id].free)need[WEAP[w.id].cal]=true});
  p.ga={};
  Object.keys(need).forEach(function(cal){
    var a=LD.ammo[cal],n=stashTakeAmmo(cal,a.c,a.n);
    if(n>0)p.ga[cal]={c:a.c,n:n};
  });
  p.pouch={};p.kitRem={};MEDNAMES.forEach(function(m){p.pouch[m]=0});
  MEDNAMES.forEach(function(m){var n=stashTakeMed(m,LD.med[m]);if(n>0&&SAVE.kitRem&&SAVE.kitRem[m]>0){p.kitRem[m]=SAVE.kitRem[m];delete SAVE.kitRem[m]}if(n>0){var k=Math.min(n,MED_CAP[m]);p.pouch[m]=k;if(n-k>0)addToInv({k:'med',id:m,n:n-k})}});
  stashTakeMine(LD.mp).forEach(function(l){addToInv(mineItem(l.n,l.pw))});
  Object.keys(THR).forEach(function(id){var n=stashTakeThr(id,LD.tp[id]||0);if(n>0)addToInv(thrItem(id,n))});
  p.w.forEach(function(w){
    if(!w)return;
    var d=WEAP[w.id];if(d.free){w.mag.n=1;w.mag.cls=clamp(w.sel||1,1,6);w.sel=w.mag.cls;return}var c=LD.ammo[d.cal].c;
    w.sel=c;if(w.mag.n===0)w.mag.cls=c;
    var need2=d.mag-w.mag.n;
    if(need2>0){var got=removeAmmo(d.cal,w.mag.cls,need2);w.mag.n+=got}
  });
  p.inv.forEach(function(x){x.start=true});
  p.cur=p.w[0]?0:p.w[1]?1:p.w[2]?2:3;
  return p;
}

/* ============ COMBAT ============ */
/* 립탄: 몸통에 맞으면 방탄복을 무시하고 맨몸으로 판정(피해 ×RIP_BODY, 방탄복 내구도도 안 깎임). 헤드는 피해 배율이 ×RIP_HEAD 로 낮음(일반탄은 ×2) */
var RIP_HEAD=.6,RIP_BODY=1.4;
function resolveHit(dmg,cls,zone,helmet,armor,fx,bonus){
  var g=zone==='head'?helmet:armor,mult=zone==='head'?(fx==='rip'?RIP_HEAD:2):1,out=dmg*mult,pen=true,had=false;
  if(g&&g.dur>0&&fx!=='ignore'&&!(fx==='rip'&&zone!=='head')){
    had=true;
    var gc=g.c+(bonus||0); /* 강화제로 올라간 유효 클래스 */
    var eff=gc*(0.55+0.45*g.dur/g.max);
    var pc=clamp(0.5+0.22*(cls-eff),0.03,0.97);
    if(fx==='ap')pc=clamp(pc+.22,.03,.99);
    pen=Math.random()<pc;
    g.dur=Math.max(0,g.dur-(pen?dmg*0.12:dmg*0.4)*(fx==='shred'?3:1));
    out=pen?dmg*mult*(1-0.04*gc):dmg*mult*0.18;
  }else if(fx==='rip'&&zone!=='head')out*=RIP_BODY;
  if(fx==='shred')out*=.85;
  return {d:out,pen:pen,had:had,zone:zone};
}
function addFloater(x,y,txt,col){floaters.push({x:x,y:y,t:0,txt:txt,col:col})}
function spark(x,y,col,n){for(var i=0;i<n;i++){var a=rnd(0,TAU),s=rnd(60,240);parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,life:rnd(.12,.3),col:col})}}
var SND_FX_T=.3;function sndFx(x,y,rad,ang,kind){if(!SET.rng.snd||!R||!P||!(rad>0))return;var own=dist(x,y,P.x,P.y)<1;if(!own&&(!sameFl(x,P.x)||dist(x,y,P.x,P.y)>=rad))return;if(ang==null)ang=own?P.ang:Math.atan2(P.y-y,P.x-x);var L=R.snd||(R.snd=[]);for(var j=0;j<L.length;j++){var e=L[j];if(e.k===kind&&e.p===own&&(own||(Math.abs(e.x-x)<2&&Math.abs(e.y-y)<2))){e.x=x;e.y=y;e.rad=rad;e.ang=ang;e.t=0;return}}L.push({x:x,y:y,rad:rad,ang:ang,t:0,k:kind,p:own});if(L.length>120)L.shift()}
function alertScavs(x,y,rad,ang){
  sndFx(x,y,rad,ang,'a');
  if(R.mpAll&&window.MPG)MPG.zAlert(x,y,rad);
  for(var i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||s.dummy||s.state==='combat')continue;
    if(sameFl(s.x,x)&&dist(s.x,s.y,x,y)<rad){s.state='search';s.target={x:x+rnd(-80,80),y:y+rnd(-80,80)};s.searchT=0;s.alertT=0}}
}
function startReload(){
  var w=curW();if(!w||P.rel||P.heal||P.downed)return;
  var d=WEAP[w.id];if(d.free||w.mag.n>=d.mag)return;
  var c=w.sel;
  if(ammoCount(d.cal,c)<=0){c=0;for(var k=6;k>=1;k--)if(ammoCount(d.cal,k)>0){c=k;break}
    if(!c){toast('탄약이 없습니다','#e0533f');return}}
  if(w.mag.n>0&&w.mag.cls!==c){
    var back={k:'ammo',cal:d.cal,c:w.mag.cls,n:w.mag.n};w.mag.n=0;
    if(!addToInv(back))dropItem(back);
  }
  P.rel={t:0,dur:d.reload,c:c,w:w,shell:!!d.shell};
  sfxTick(300,.06,.08);
}
var P_SPEED=1.4,P_SPREAD=.7; /* 플레이어 탄속 배율, 탄퍼짐 배율 */
var SNEAK_SPREAD=.5,SNEAK_RECOIL=.6; /* v122: 살금걸음(앉기) 시 기본 퍼짐 ×.5 · 연사 반동 누적 ×.6 (예전 .7 은 소총에서 체감이 거의 없었음) */
/* v76: 교도소 정비 통로(개구멍) 안에서는 총·칼 사용 불가 */
function hatchBlock(){
  if(P&&(P.wet||P.bury>0))return true;
  if(!P||!P.inHatch)return false;
  var t=performance.now();if(!P.hatchMsg||t-P.hatchMsg>1500){P.hatchMsg=t;toast('정비 통로 안에서는 총과 칼을 쓸 수 없습니다','#e0533f')}
  return true;
}
function fire(w){var n0=bullets.length;fire0(w);if(R&&R.range&&bullets.length>n0)RG.st.shots++;if(R&&R.mpAll&&window.MPG&&bullets.length>n0)MPG.shot(bullets.slice(n0),w.id)}
function fire0(w){
  if(hatchBlock())return;
  var d=WEAP[w.id],cal=CAL[d.cal];
  if(!d.free)w.mag.n--;P.fireT=d.delay;
  var dmg=calDmg(d.cal,w.mag.cls)*d.mul;
  var moving=P.spd>20;
  var sp=(d.spread*(P.sneak?SNEAK_SPREAD:1)*(moving?(P.sprint?2.2:1.5):1)+P.recoil)*P_SPREAD*coldSpread();
  if(cal.gl){
    var ga=P.ang+(Math.random()+Math.random()-1)*sp,gsx=P.x+Math.cos(P.ang)*(14+d.len*.5),gsy=P.y+Math.sin(P.ang)*(14+d.len*.5);
    var aimD=clamp(dist(P.x,P.y,mouse.wx,mouse.wy)-(14+d.len*.5),40,d.range);
    bullets.push({x:gsx,y:gsy,vx:Math.cos(ga)*d.speed,vy:Math.sin(ga)*d.speed,dmg:dmg,cls:w.mag.cls,dist:0,maxD:aimD,rng:d.range,src:'p',gl:true,fall:0});
    P.recoil=Math.min(P.recoil+d.rec*(P.sneak?SNEAK_RECOIL:1),.1);P.flash=.05;shake=Math.min(shake+3,6);
    alertScavs(P.x,P.y,d.noise*.5);sfxWeapon(w.id,.3);if(R.aval)avalNoise(P.x,P.y,8);return;
  }
  for(var i=0;i<cal.pel;i++){
    var a=P.ang+(Math.random()+Math.random()-1)*sp*(cal.pel>1?1.2:1);
    var sx=P.x+Math.cos(P.ang)*(14+d.len*.5),sy=P.y+Math.sin(P.ang)*(14+d.len*.5);
    bullets.push({x:sx,y:sy,vx:Math.cos(a)*d.speed*P_SPEED,vy:Math.sin(a)*d.speed*P_SPEED,dmg:dmg,cls:w.mag.cls,dist:0,maxD:cal.pel>1?d.range:Math.max(d.range,VIS_R+250),rng:d.range,src:'p',fx:d.ignoreArmor?'ignore':cal.fx,suppressed:!!d.suppressed,fall:cal.pel>1?.55:.18});
  }
  P.recoil=Math.min(P.recoil+d.rec*(P.sneak?SNEAK_RECOIL:1),.1);P.flash=.05;shake=Math.min(shake+d.rec*60+1,6);
  alertScavs(P.x,P.y,d.noise*(cal.q||1));sfxWeapon(w.id,.28*(cal.q||1));
  if(R.aval)avalNoise(P.x,P.y,d.noise*(cal.q||1)/180*(d.suppressed?.35:1));
  if(w.mag.n<=0&&!d.shell){}
}
var KNIFE_T=.42;
/* 칼 휘두르기 곡선: 0..1 -> 팔 각도(라디안, 로컬). 뒤로 젖힘 -> 가로 베기 -> 회수 */
var KREACH=62;
function swAng(t){var e;if(t<.2){e=t/.2;e=e*e*(3-2*e);return -.95-e*.3}
  if(t<.68){e=(t-.2)/.48;e=1-Math.pow(1-e,2.2);return -1.25+e*2.2}
  e=(t-.68)/.32;e=e*e*(3-2*e);return .95-e*.95}
function swTwist(t){return t<.26?-.45*(t/.26):(t<.68?-.45+.95*Math.min(1,(t-.26)/.3):.5*(1-(t-.68)/.32))}
function swLunge(t){return t<.26?-1.5*(t/.26):(t<.68?-1.5+6.5*Math.sin(Math.PI/2*(t-.26)/.42):5*(1-(t-.68)/.32))}
function knifeFx2D(x,y,ang,sw,rc,ar,col,lw){
  if(!(sw>=0))return;var KREACH=rc||62;ar=ar||.95;
  var lg=swLunge(sw)*.4,f=swAng(sw),c=Math.cos(f),sn=Math.sin(f);
  ctx.save();ctx.translate(x+Math.cos(ang)*lg,y+Math.sin(ang)*lg);ctx.rotate(ang);ctx.lineCap='round';
  /* 타격 범위(히트박스) 부채꼴 */
  ctx.fillStyle='rgba(220,235,255,'+(.10*Math.sin(Math.PI*Math.min(1,sw*1.1)))+')';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,KREACH+2,-ar,ar);ctx.closePath();ctx.fill();
  /* 베기 잔상 */
  if(sw>.15&&sw<.95){ctx.globalCompositeOperation='lighter';
    for(var i=1;i<=9;i++){var f2=swAng(Math.max(0,sw-i*.03)),c2=Math.cos(f2),s2=Math.sin(f2);ctx.strokeStyle='rgba(235,245,255,'+(.55-i*.055)+')';ctx.lineWidth=5-i*.4;
      ctx.beginPath();ctx.moveTo(20*c2,20*s2);ctx.lineTo(KREACH*c2,KREACH*s2);ctx.stroke()}
    ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,KREACH,swAng(Math.max(0,sw-.27)),f);ctx.stroke();
    ctx.globalCompositeOperation='source-over'}
  /* 팔 -> 손잡이 -> 칼날(타격 거리까지) */
  var hx=16*c,hy=16*sn;
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=6.4;ctx.beginPath();ctx.moveTo(0,-9.5);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.strokeStyle='#5d6650';ctx.lineWidth=4.6;ctx.beginPath();ctx.moveTo(0,-9.5);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.strokeStyle='#15170f';ctx.lineWidth=4.6;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+7*c,hy+7*sn);ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=4.4;ctx.beginPath();ctx.moveTo(hx+7*c,hy+7*sn);ctx.lineTo(KREACH*c,KREACH*sn);ctx.stroke();
  ctx.strokeStyle=col||'#dfe5e9';ctx.lineWidth=lw||3.2;ctx.beginPath();ctx.moveTo(hx+7*c,hy+7*sn);ctx.lineTo(KREACH*c,KREACH*sn);ctx.stroke();
  ctx.strokeStyle='#ffffff';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(hx+9*c,hy+9*sn);ctx.lineTo(KREACH*c,KREACH*sn);ctx.stroke();
  ctx.fillStyle='#2a2d25';ctx.beginPath();ctx.arc(hx,hy,3,0,TAU);ctx.fill();
  ctx.restore()}
/* v291: 특수 근접무기 — 감전(기절) · 출혈(지속 피해) · 충격(밀어내기) · (암살=뒤통수 배율, 관통=방어구 무시, 연타=콤보) */
function meleeFx(s,ms,hp0){
  if(s.dead||s.hp<=0)return;
  if(ms.stun&&s.stunT<=0&&!(s.stunImm>0)){s.stunT=ms.stun;s.burst=0;addFloater(s.x,s.y-34,'감전 '+ms.stun+'초','#7fd6ff');sfxTick(1800,.12,.1,'square');spark(s.x,s.y,'#7fd6ff',8)}
  if(ms.bleed){s.toxT=ms.bleed[0];s.toxD=ms.bleed[1];s.toxC='#d83a3a';addFloater(s.x,s.y-34,'출혈','#d83a3a');spark(s.x,s.y,'#d83a3a',5)}
  if(ms.knock&&!(s.subj&&s.cage)){var ka=Math.atan2(s.y-P.y,s.x-P.x),kk;for(kk=0;kk<5;kk++)moveEnt(s,Math.cos(ka)*ms.knock/5,Math.sin(ka)*ms.knock/5);
    spark(s.x,s.y,'#c8ccd0',8);if(ms.knockStun&&s.stunT<=0&&!(s.stunImm>0)){s.stunT=ms.knockStun;s.burst=0}}
}
function knifeAttack(){
  if(hatchBlock())return;
  var ms=meleeStats();
  P.fireT=ms.delay;P.knifeAnim=KNIFE_T;sfxTick(ms.snd||900,.05,.05,'sawtooth');
  for(var i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;
    var d=dist(s.x,s.y,P.x,P.y);
    if(d<ms.range&&angDiff(Math.atan2(s.y-P.y,s.x-P.x),P.ang)<ms.arc&&los(P.x,P.y,s.x,s.y)){ /* v77: 벽 너머로는 칼이 닿지 않음 */
      var back=angDiff(P.ang,s.ang)<1.0,hp0=s.hp,dm=ms.dmg*(back?(ms.backMul||2.4):1);
      if(ms.combo){var cm=P.cmb;if(cm&&cm.s===s&&R.clock-cm.t<1.2)cm.n=Math.min(3,cm.n+1);else cm=P.cmb={s:s,n:0};cm.t=R.clock;if(cm.n>0){dm*=1+.2*cm.n;addFloater(s.x+14,s.y-30,'연타 x'+(cm.n+1),'#e3e8eb')}}
      hitScav(s,dm,2,'body','knife',null,null,back,ms.pierce?'ignore':undefined);
      meleeFx(s,ms,hp0);
    }}
  /* v144: 폐광에서는 칼로 바로 앞 바위를 긁어 조금씩 판다 */
  if(R.sh&&R.sh.f){var ku=Math.cos(P.ang),kv=Math.sin(P.ang),kt=ms.range,kd=Math.round(90*ms.dmg/38);
    for(var kj=0;kj<solids.length;kj++){var kr=solids[kj];if(!kr.rock)continue;var tk=rayRect(P.x,P.y,ku,kv,kr,kt);if(tk<kt)kt=tk}
    if(kt<ms.range){var kcx=P.x+ku*(kt+5),kcy=P.y+kv*(kt+5);shaftChip(kcx,kcy,kd,24);mpEv({k:'chip',x:Math.round(kcx),y:Math.round(kcy),d:kd,r:24});sfxTick(260,.07,.08,'square')}}
  if(R.mpAll&&window.MPG)MPG.knife();
  alertScavs(P.x,P.y,ms.noise||160);
}
var HEAD_R=4.5,HEAD_OFF=1; /* 머리 판정 반경(몸통 반경 14). 그려지는 머리는 반경 7 그대로라 판정이 그림보다 작음 */
/* 탄 궤적이 머리 원(그려진 머리와 같은 크기)을 지나가면 헤드. 몸통 원의 가장자리 충돌점으로는 머리에 닿을 수 없어서 궤적 기준으로 판정 */
function hitZoneRay(e,sx,sy,ux,uy,tBody){
  var hx=e.x+Math.cos(e.ang)*HEAD_OFF,hy=e.y+Math.sin(e.ang)*HEAD_OFF;
  return rayCircle(sx,sy,ux,uy,hx,hy,e.dummy?7:HEAD_R,tBody+e.r*2)<Infinity?'head':'body';
}
function hitZone(e,hx,hy){
  if(hx==null)return 'body';
  return Math.hypot(hx-(e.x+Math.cos(e.ang)*HEAD_OFF),hy-(e.y+Math.sin(e.ang)*HEAD_OFF))<=HEAD_R?'head':'body';
}
var STUN_T=5,STUN_IMM=2;
var BURN_T=5,BURN_TICK=7; /* 스캐브 화상: 0.5초마다 BURN_TICK 피해 × BURN_T 초 (기존 3 × 3.5초 → 초당 14 / 총 70) */
function hitScav(s,dmg,cls,zoneForce,src,hx,hy,rear,fx,suppressed,by){
  if(s.subj&&s.cage)return;
  var zf9=!!(R.mpAll&&window.MPG&&MPG.zFollow(s));
  if(zf9&&src==='remote'){spark(s.x,s.y,'#b8362a',4);return} /* 다른 사람의 탄은 대표 기기가 계산한다 */
  var ap=(by&&window.MPG&&MPG.zPos(by))||P;
  var zone=zoneForce||hitZone(s,hx,hy);
  if(s.dummy&&TP){if(src==='knife')TP.c.kh++;else{TP.c.hits++;if(zone==='head')TP.c.head++}}
  var r=resolveHit(dmg,cls,zone,s.helmet,s.armor,fx);
  s.hp-=r.d;s.hpShow=2.5;if(s.rng)rgHit(s,zone,r.d);
  var lbl=(zone==='head'?'머리 ':'')+(r.had?(r.pen?'관통 ':'방어 '):'')+'-'+Math.round(r.d);
  addFloater(s.x,s.y-18,lbl,r.had&&!r.pen?'#8fb4d9':zone==='head'?'#e8a33a':'#f0efe6');
  spark(s.x,s.y,r.had&&!r.pen?'#bcd3ea':'#b8362a',5);
  if(r.had&&!r.pen)sfxTick(1400,.05,.06,'triangle');else sfxTick(220,.07,.08,'sawtooth');
  if(suppressed){if(s.state!=='combat'){s.state='search';s.target={x:ap.x+rnd(-35,35),y:ap.y+rnd(-35,35)};s.searchT=0;s.alertT=0}}else if(s.state!=='combat'){s.state='combat';s.react=9;s.lastKnown={x:ap.x,y:ap.y};s.lostT=0}
  if(rear&&s.hp>0&&s.stunT<=0&&!(s.stunImm>0)){s.stunT=STUN_T;s.burst=0;addFloater(s.x,s.y-34,'기절 '+STUN_T+'초','#e8a33a');sfxTick(520,.1,.1,'square')}
  if(fx==='inc'&&s.hp>0){if(!(s.burn>0))addFloater(s.x,s.y-34,'화상','#ff8a3a');s.burn=BURN_T;if(!(s.burnT>0))s.burnT=0}
  if(src==='bullet')mouse.hitm=.15;
  if(s.hp<=0)killScav(s,src==='remote'?'r':undefined);else if(zf9)MPG.zFlush(s);
}
var MEL_STAND=33,MEL_R=36; /* v146: 타격 사거리는 예전 그대로 36, 근접 스캐브는 그 사거리 끝(33)에서 멈춰 때린다 — 몸을 밀어붙이지 않음 */
function hurtPlayer(dmg,cls,fromAng,melee,hx,hy,fx,zf){
  if(P.downed&&R&&R.mpAll)return; /* v205: 멀티에서 쓰러진 사람은 피해를 받지 않고 시간만 흐른다 */
  var zone=zf||hitZone(P,hx,hy);
  var r=resolveHit(dmg,cls,zone,P.eq.helmet,P.eq.armor,fx,zone==='head'?(P.upHT>0?P.upH:0):(P.upAT>0?P.upA:0));
  var finalD=Math.max(0,r.d-(P.guard>0?P.guardRed:0));P.hp-=finalD;P.hurt=.7;P.hitT=.9;P.hitDir=fromAng;shake=Math.min(shake+3,7);
  var lbl=(zone==='head'?'머리 ':'')+(r.had?(r.pen?'관통 ':'방어 '):'')+'-'+Math.round(finalD);
  addFloater(P.x,P.y-20,lbl,r.had&&!r.pen?'#8fb4d9':'#e0533f');
  sfxTick(150,.12,.12,'sawtooth');
  var g=zone==='head'?P.eq.helmet:P.eq.armor;
  if(g&&g.dur<=0&&!g.warned){g.warned=true;toast((zone==='head'?'헬멧':'방탄복')+' 파손','#e0533f')}
  if(fx==='inc'&&P.hp>0){if(!(P.burn>0))toast('화상! 치료로 진화','#e8a33a');P.burn=3.5;P.burnT=0}
  if(R.tut&&!R.range&&P.hp<20){P.hp=20}
  if(P.hp<=0){P.hp=0;endRaid('dead')}
}
function medCount(id){var n=P.pouch?(P.pouch[id]||0):0;P.inv.forEach(function(s){if(s.k==='med'&&s.id===id)n+=s.n});return n}
function takeMed(id){
  for(var i=0;i<P.inv.length;i++)if(P.inv[i].k==='med'&&P.inv[i].id===id){P.inv[i].n--;if(P.inv[i].n<=0)P.inv.splice(i,1);return true}
  if(P.pouch&&P.pouch[id]>0){P.pouch[id]--;return true}
  return false;
}
function startHeal(id){
  if(P.heal||P.rel||P.downed)return;
  var mdx=MEDS[id];
  if(mdx.rep){
    var ra=P.eq[mdx.repT],rn=mdx.repT==='helmet'?'헬멧':'방탄복';
    if(!ra){toast('착용한 '+rn+'이(가) 없습니다','#e0533f');return}
    if(ra.dur>=ra.max){toast(rn+' 내구도가 가득 찼습니다');return}
    if(medCount(id)<=0)return;
    if(!(P.kitRem[id]>0))P.kitRem[id]=mdx.rep;
    P.heal={id:id,t:0,dur:mdx.t};
    if(!$('inv').hidden)renderInv();
    return;
  }
  if(mdx.upT){
    if(mdx.upA&&!mdx.upH&&!P.eq.armor){toast('착용한 방탄복이 없습니다','#e0533f');return}
    if(mdx.upH&&!mdx.upA&&!P.eq.helmet){toast('착용한 헬멧이 없습니다','#e0533f');return}
    if(mdx.upA&&mdx.upH&&!P.eq.armor&&!P.eq.helmet){toast('착용한 방어구가 없습니다','#e0533f');return}
  }
  if(P.hp>=P.maxhp&&!mdx.boost&&!mdx.flatRed&&!mdx.upT&&!mdx.rep&&!mdx.spdT&&!mdx.visT&&!(mdx.cure&&P.burn>0)&&!mdx.filt&&!(mdx.anti&&(P.tox>0||P.rad>0))){toast('체력이 가득 찼습니다');return}
  if(!takeMed(id))return;
  P.heal={id:id,t:0,dur:MEDS[id].t};if(MEDS[id].cure)P.burn=0;
  if(!$('inv').hidden)renderInv();
}
/* v191: 멀티 팀원 치료 — Y: 가까운 팀원에게 선택한 치료템 사용, U: 줄 치료템 선택 */
function healGiveable(m){var d=MEDS[m];return !d.rep&&(d.hp>0||d.cure||d.anti||d.flatRed||d.boost||d.filt||d.spdT||d.visT||d.upT)}
function healList(){return MEDNAMES.filter(function(m){return medCount(m)>0&&healGiveable(m)})}
function selHeal(){var l=healList();if(!l.length)return null;if(l.indexOf(P.hSel)<0)P.hSel=l[0];return P.hSel}
function cycleHealItem(){
  var l=healList();if(!l.length){toast('팀원에게 줄 치료 아이템이 없습니다');return}
  var i=l.indexOf(selHeal());P.hSel=l[(i+1)%l.length];
  toast('팀원 치료템: '+MEDS[P.hSel].name+' ×'+medCount(P.hSel)+(l.length>1?' · U 로 변경':''),'#79b665');
  if(!$('inv').hidden)renderInv();
}
/* v202: 구조 작전지 AI 동료도 같은 키(Y)·치료템(U)으로 치료 */
function allyNear(rad){
  if(!R||!R.allies||R.mpAll)return null;
  var b=null,bd=rad;R.allies.forEach(function(a){if(a.dead)return;var d=dist(P.x,P.y,a.x,a.y);if(d<bd&&los(P.x,P.y,a.x,a.y)){bd=d;b=a}});
  return b?{ai:b,name:'동료',dn:b.down,hp:b.hp,x:b.x,y:b.y}:null;
}
function healMate(){
  if(R&&R.allies&&!R.mpAll&&state==='raid'&&!paused&&P&&!P.downed){
    if(P.heal||P.rel){toast('지금은 다른 동작 중입니다');return}
    var ta=allyNear(100);
    if(!ta){toast('가까운 동료가 없습니다 (약 8m 이내 · 시야가 닿아야 함)','#e8a33a');return}
    var ida=selHeal();if(!ida){toast('동료에게 쓸 치료 아이템이 없습니다','#e0533f');return}
    var mda=MEDS[ida];
    if(!ta.dn&&ta.ai.hp>=ta.ai.maxhp){toast('동료의 체력이 가득 찼습니다');return}
    if(!(mda.hp>0)){toast('동료에게는 체력 회복 아이템만 쓸 수 있습니다','#e8a33a');return}
    if(!takeMed(ida))return;
    P.heal={id:ida,t:0,dur:Math.max(1,mda.t),ally:ta.ai};
    toast('동료에게 '+mda.name+' 사용 중…','#79b665');
    if(!$('inv').hidden)renderInv();
    return}
  if(!R||!R.mpAll||!window.MPG||state!=='raid'||R.spec||paused||!P||P.downed)return;
  if(P.heal||P.rel){toast('지금은 다른 동작 중입니다');return}
  var t=MPG.mateNear(100);
  if(!t){toast('가까운 팀원이 없습니다 (약 8m 이내 · 시야가 닿아야 함)','#e8a33a');return}
  var id=selHeal();
  if(!id){toast('팀원에게 쓸 치료 아이템이 없습니다','#e0533f');return}
  var md=MEDS[id];
  if(!t.dn&&md.hp>0&&!md.cure&&!md.anti&&!md.flatRed&&!md.boost&&!md.filt&&!md.spdT&&!md.visT&&!md.upT&&(t.hp||0)>=100){toast(t.name+'의 체력이 가득 찼습니다');return}
  if(!takeMed(id))return;
  P.heal={id:id,t:0,dur:Math.max(1,md.t),ally:t};
  toast(t.name+'에게 '+md.name+' 사용 중…','#79b665');
  if(!$('inv').hidden)renderInv();
}
/* 팀원이 보낸 치료템 효과를 내가 받을 때 (자가 치료 완료 처리와 같은 규칙) */
function applyMedFx(md,skipHp){
  if(!skipHp){if(md.hot)P.hot={rate:md.hp/md.hot,t:md.hot};else P.hp=Math.min(P.maxhp,P.hp+md.hp)}
  if(md.boost){P.boost=md.boost;P.sta=100;P.exhaust=false}
  if(md.filt)P.filtT=Math.max(P.filtT||0,md.filt);
  if(md.spdT){P.spdM=Math.max(P.spdT>0?P.spdM:1,md.spdM);P.spdT=Math.max(P.spdT||0,md.spdT)}
  if(md.visT){P.visM=Math.max(P.visT>0?P.visM:1,md.visM);P.visT=Math.max(P.visT||0,md.visT)}
  if(md.anti){P.tox=0;P.rad=0}
  if(md.flatRed){P.guardRed=Math.max(P.guard>0?P.guardRed:0,md.flatRed);P.guard=Math.max(P.guard,md.guardTime)}
  if(md.upT){if(md.upA){P.upA=Math.max(P.upAT>0?P.upA:0,md.upA);P.upAT=Math.max(P.upAT,md.upT)}if(md.upH){P.upH=Math.max(P.upHT>0?P.upH:0,md.upH);P.upHT=Math.max(P.upHT,md.upT)}}
  if(md.cure)P.burn=0;
}
function quickHeal(){if(R.da&&healAlly(R.da))return;if(P.downed)return;
  if(P.burn>0&&medCount('burnk')>0){startHeal('burnk');return}
  if((P.tox>0||P.rad>0)&&medCount('antiD')>0){startHeal('antiD');return}
  /* v189: 방사능 폐광에서 체력이 가득 차 있으면 H 는 정화 필터 */
  if(R.map.rad&&Math.ceil(P.hp)>=P.maxhp&&medCount('gasF')>0){
    if(P.filtT>0)toast('정화 필터 작동 중 · '+Math.ceil(P.filtT)+'초 남음','#5fe0c0');else startHeal('gasF');
    return}
  /* v186: 최근 5초 안에 스캐브에게 맞았으면 가장 빨리 쓰는 치료템 */
  if(P.scavHitT!=null&&R.clock-P.scavHitT<=UNDER_FIRE_T){var fm=fastMed();if(fm){startHeal(fm);return}}
  /* v187: 안 맞고 있을 때는 체력 95 이상이 되는 것 중 회복량이 가장 작은 것(같으면 싼 것). 95까지 못 채우면 가장 많이 차는 것 */
  var need=HEAL_TARGET-P.hp,best=null;
  /* v188: 낭비(가득 찬 뒤 버려지는 회복량)가 20 이상인 것은 제외. 모두 그렇다면 그중 가장 작은 것 */
  var have=MEDNAMES.filter(function(m){return medCount(m)>0&&plainMed(m)});
  var fit=have.filter(function(m){return MEDS[m].hp-(P.maxhp-P.hp)<HEAL_WASTE});
  if(!fit.length&&have.length)fit=[have.reduce(function(x,y){return MEDS[y].hp<MEDS[x].hp||(MEDS[y].hp===MEDS[x].hp&&MEDS[y].val<MEDS[x].val)?y:x})];
  fit.forEach(function(m){
    if(!best){best=m;return}
    var x=MEDS[m],y=MEDS[best],xo=x.hp>=need,yo=y.hp>=need;
    if(xo!==yo){if(xo)best=m}
    else if(x.hp===y.hp){if(x.val<y.val)best=m}
    else if(xo?x.hp<y.hp:x.hp>y.hp)best=m});
  if(!best){toast('치료 아이템이 없습니다','#e0533f');return}
  startHeal(best);
}

/* ============ SCAV AI ============ */
var SCAV_W={
  1:[['shot',30],['ar',28],['smg',28],['deagle',10],['sks',4],['mosin',10],['makarov',10],['ruger22',8],['dbl',8],['aks74u',4]],
  2:[['ar',35],['shot',15],['m14',20],['smg',15],['ak74',20],['sks',10],['mosin',10],['uzi',10],['mini14',8],['garand',6],['python',4],['aks74u',8],['mp5',6],['kar98',4],['remslug',4],['famas',4]],
  3:[['ar',20],['m14',30],['deagle',8],['dmr',15],['ak74',20],['vector',10],['spas',10],['mp5',10],['famas',10],['hk416',5],['scarh',4],['rpk74',6],['mp7',6],['ripcarb',5],['saiga',4],['benelli',4],['p90',4],['svd',3],['m60',3]],
  4:[['m14',30],['dmr',25],['ar',10],['vector',15],['lmg',10],['aa12',10],['hk416',12],['scarh',12],['svd',8],['p90',8],['asval',6],['honey',6],['m60',6],['pkm',6],['negev',5],['saiga',5],['dragon',4],['ripsmg',5],['sr25',6],['benelli',6],['brkar',5],['brkdmr',4]],
  5:[['dmr',40],['m14',25],['lmg',10],['awm',15],['aa12',10],['xm7',10],['hk416a',8],['mg3',6],['mk48',6],['vss',6],['m110',5],['usas',5],['pkmi',4],['ripmg',4],['brkmg',3]]
};
/* 특수탄 총은 스캐브가 들지 않음 (특수탄은 상점 전용) */
Object.keys(SCAV_W).forEach(function(t){SCAV_W[t]=SCAV_W[t].filter(function(e){return !CAL[WEAP[e[0]].cal].sp})});
function spawnScav(x,y,tier){
  var m=R.mode;
  var gc=function(base,chance){return Math.random()<chance?clamp(base+ri(-1,1),1,6):0};
  var wid=wpick(SCAV_W[tier]);
  var ac=clamp(tier+ri(-1,1),1,6);
  var helm=gc(tier,m.helmet),arm=gc(tier,m.armor);
  var mhp=Math.round((80+tier*12)*m.hp);
  var s={x:x,y:y,r:14,ang:rnd(0,TAU),tier:tier,hp:mhp,maxhp:mhp,
    helmet:helm?mkGear('helmet',helm):null,armor:arm?mkGear('armor',arm):null,
    w:newW(wid,ac),ac:ac,ammo:ri(60,140),state:'patrol',target:null,wpT:0,react:0,reactT:(rnd(.55,.9)-tier*.05)*m.react,
    aimNeed:Math.max(.25,.7-tier*.08)*m.react,aimT:0,exposed:false,stepT:rnd(0,.4),sndT:0,sndX:0,sndY:0,sndV:0,
    vis:420+tier*40,fov:1.85,fireT:0,burst:0,pauseT:0,relT:0,lostT:0,searchT:0,stuck:0,detour:null,detourT:0,strafe:Math.random()<.5?1:-1,strafeT:0,
    melee:false,meleeT:0,dead:false,hpShow:0,lastKnown:null,spd:0,stunT:0,stunImm:0,faction:'g'};
  s.w.mag.n=WEAP[wid].mag;
  if(R.map.melee){s.melee=true;s.ammo=0;s.w.mag.n=0;s.mdmg=18+tier*5;s.msp=235;s.vis=380+tier*30}
  pickWaypoint(s);
  return s;
}
function nearWp(s){
  var v=wps.filter(function(w){return dist(w.x,w.y,s.x,s.y)>60&&los(s.x,s.y,w.x,w.y)});
  if(v.length)return pick(v);
  var b=null,bd=1e9;wps.forEach(function(w){var d=dist(w.x,w.y,s.x,s.y);if(d<bd){bd=d;b=w}});
  return b||freePoint(0);
}
function pickWaypoint(s){
  if(s.guard&&R.bank){var gb=R.bank.bld;for(var q=0;q<30;q++){var gx=rnd(gb.x+gb.t+30,gb.x+gb.w-gb.t-30),gy=rnd(gb.y+gb.t+30,gb.y+gb.h-gb.t-30);if(pointFree(gx,gy,16)){s.target={x:gx,y:gy};s.wpT=0;s.state='patrol';s.waiting=0;return}}}
  var list=wps.filter(function(w){var d=dist(w.x,w.y,s.x,s.y);return d>200&&d<950});
  if(R.map.indoor||R.map.prison)list=list.filter(function(w){return los(s.x,s.y,w.x,w.y)});
  if(R.prison&&R.clock<90){var l2=list.filter(function(w){return !nearStart(w.x,w.y,600)});if(l2.length)list=l2}
  s.target=list.length?pick(list):((R.map.indoor||R.map.prison)?nearWp(s):freePoint(0));s.wpT=0;s.state='patrol';s.waiting=0;
}
/* v122: 지뢰밭 지뢰 회피 — 맵 지뢰(own 아님)가 진행 방향 앞쪽에 있으면 옆으로 돌아간다. 플레이어가 설치한 지뢰(own)는 그대로 적을 노린다 */
var MINE_AVOID_LA=90,MINE_AVOID_PAD=34;
function mineAvoid(s,ang,step){
  if(!R||!R.map||!R.map.mines||!R.mines||!R.mines.length)return ang;
  var ax=Math.cos(ang),ay=Math.sin(ang),sx=0,sy=0,hit=false,i;
  for(i=0;i<R.mines.length;i++){var m=R.mines[i];if(m.dead||m.own||m.ty===C4_TY)continue;
    var rx=m.x-s.x,ry=m.y-s.y;if(Math.abs(rx)>MINE_AVOID_LA+m.r+MINE_AVOID_PAD||Math.abs(ry)>MINE_AVOID_LA+m.r+MINE_AVOID_PAD)continue;
    var d=Math.hypot(rx,ry),t=rx*ax+ry*ay;if(t<-m.r)continue;
    var lat=-rx*ay+ry*ax; /* 진행선에서 지뢰까지의 옆 거리 */
    if(Math.abs(lat)<m.r+MINE_AVOID_PAD&&t<MINE_AVOID_LA+m.r){hit=true;var w=1.2-d/(MINE_AVOID_LA+m.r+MINE_AVOID_PAD);
      /* 지뢰가 오른쪽(lat>0)이면 왼쪽으로, 왼쪽이면 오른쪽으로. 정면이면 (id 로) 한쪽을 고정 */
      var side=lat>0?-1:lat<0?1:((s.mineSide||(s.mineSide=Math.random()<.5?1:-1)));
      sx+=-ay*side*(.8+w);sy+=ax*side*(.8+w);
      if(d<m.r+MINE_AVOID_PAD){sx+=-rx/d*1.5;sy+=-ry/d*1.5}}}
  if(!hit)return ang;
  return Math.atan2(ay+sy,ax+sx);
}
function scavMove(s,tx,ty,speed,dt){
  var dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);if(d<4){s.spd=0;return d}
  var ang=Math.atan2(dy,dx);
  if(s.detourT>0){s.detourT-=dt;ang=s.detour}
  ang=mineAvoid(s,ang,speed*dt);
  var vx=Math.cos(ang)*speed*dt,vy=Math.sin(ang)*speed*dt,px=s.x,py=s.y;
  moveEnt(s,vx,vy);
  var moved=dist(s.x,s.y,px,py);
  if(moved<speed*dt*.3){s.stuck+=dt;if(s.stuck>.35){s.stuck=0;s.detour=ang+(Math.random()<.5?1:-1)*rnd(1.1,2.2);s.detourT=rnd(.5,1)}}else s.stuck=Math.max(0,s.stuck-dt);
  s.spd=moved/dt;
  return d;
}
/* 플레이어 화면 안(가장자리 여유 포함)에 있는가 */
function onScreen(x,y,m){return Math.abs(x-cam.x)<CW/BASE/2-m&&Math.abs(y-cam.y)<CH/BASE/2-m}
function scavSound(s,x,y,rad,vol){sndFx(x,y,rad,s.ang,'s');if(sameFl(x,P.x)&&dist(x,y,P.x,P.y)<rad){s.sndT=1.6;s.sndX=x;s.sndY=y;s.sndV=vol;if(vol>=1)shotPrint(s,x,y)}}
function scavShoot(s,d,dist2){
  if(s.relT>0)return;
  if(s.w.mag.n<=0){if(s.ammo>0)s.relT=d.reload*(d.shell?7:1)+.5;else s.melee=true;return}
  if(s.fireT>0)return;
  if(!s.exposed||s.aimT<s.aimNeed)return;
  if(s.burst<=0){if(s.pauseT>0)return;s.burst=d.auto?ri(3,6):1}
  s.w.mag.n--;s.fireT=d.delay*(d.auto?1.15:1.4+Math.random()*.8);s.burst--;
  if(s.burst<=0)s.pauseT=d.auto?rnd(.55,1.2):rnd(.15,.5);
  var tv=(s.tgv&&s.tgv.rid)?s.tgv:P,mv=tv.spd>20?(tv.sprint?1.5:1.2):1;
  var err=(d.spread*2.2+dist2*.0003)*(1.6-.15*s.tier)*R.mode.err*mv;
  var dmg=calDmg(d.cal,s.w.mag.cls)*d.mul,cal=CAL[d.cal];
  var aim=s.ang,n0=bullets.length;
  for(var i=0;i<cal.pel;i++){
    var a=aim+(Math.random()+Math.random()-1)*err*(cal.pel>1?1.3:1);
    bullets.push({x:s.x+Math.cos(aim)*22,y:s.y+Math.sin(aim)*22,vx:Math.cos(a)*d.speed*.9,vy:Math.sin(a)*d.speed*.9,dmg:dmg,cls:s.w.mag.cls,dist:0,maxD:cal.pel>1?d.range:Math.max(d.range,VIS_R+250),rng:d.range,src:'s',fx:cal.fx,fall:cal.pel>1?.55:.18,fac:R.prison?s.faction:null,owner:s});
  }
  s.flash=.05;
  if(R.mpAll&&s.sk!=null&&window.MPG)MPG.zShot(s,bullets.slice(n0));
  var dp=dist(s.x,s.y,P.x,P.y);var q=cal.q||1;sfxWeapon(s.w.id,clamp(.26*(1-dp/1300),0,.26)*q);
  alertScavs(s.x,s.y,420*q,s.ang);scavSound(s,s.x,s.y,1500*q,1);
  if(R.aval)avalNoise(s.x,s.y,4*q);
}
/* v109: 바리케이드가 플레이어와의 사이를 막고 있으면 경계 중인 스캐브가 바리케이드를 총으로 부순다 */
function barrTarget(s,pt,wd){
  if(!R.barr||!R.barr.length)return null;
  var dx=pt.x-s.x,dy=pt.y-s.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,best=null,bt=1e9;
  for(var i=0;i<R.barr.length;i++){var b=R.barr[i];if(!b.up||b.wreck)continue;
    var t=rayRect(s.x,s.y,ux,uy,b.rect,L);if(t<L&&t<bt&&t<wd.range*.8){bt=t;best=b}}
  if(!best)return null;
  if(!los(s.x,s.y,s.x+ux*Math.max(0,bt-6),s.y+uy*Math.max(0,bt-6)))return null;
  return {b:best,ang:Math.atan2(dy,dx),d:bt}
}
/* ===== v182: 멀티 순찰 동기화 — 평소 순찰 위치를 (시드, 경과 시간)만으로 정한다. 통신 없이 모든 기기에서 같은 곳.
   발견·피격·경보 이후는 아직 각 기기가 따로 계산하고, 순찰로 돌아오면 예정 경로에 다시 합류한다 */
var DET_SPD=70;
function detRng(a){return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function detBuild(seed){
  R.detT0=performance.now();
  scavs.forEach(function(s,i){
    if(s.state!=='patrol'||s.dummy||s.guardian||s.tutHold||s.cage)return;
    var rg=detRng((seed^Math.imul(i+1,0x2545F491))>>>0),pts=[{x:s.x,y:s.y}],k,j;
    for(k=0;k<4;k++){var a=pts[pts.length-1];
      for(j=0;j<30;j++){var an=rg()*TAU,r=90+rg()*230,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;
        if(x<30||y<30||x>W-30||y>H-30||!pointFree(x,y,17)||!losW(a.x,a.y,x,y)||detMined(a.x,a.y,x,y))continue;
        pts.push({x:x,y:y});break}}
    var path=pts.concat(pts.slice(1,-1).reverse()),segs=[],T=0;
    for(k=0;k<path.length;k++){var p=path[k],q=path[(k+1)%path.length],d=Math.hypot(q.x-p.x,q.y-p.y),w=1+rg()*2,ang=d>1?Math.atan2(q.y-p.y,q.x-p.x):rg()*TAU;
      segs.push({t:T,w:w,m:d/DET_SPD,p:p,q:q,a:ang});T+=w+d/DET_SPD}
    s.route={segs:segs,T:T};s.syn=true;
  });
}
function detMined(x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
  return (R.mines||[]).some(function(m){var u=clamp(((m.x-x1)*dx+(m.y-y1)*dy)/l2,0,1);return Math.hypot(m.x-x1-dx*u,m.y-y1-dy*u)<50});
}
function detPose(rt,t){
  t%=rt.T;var i=rt.segs.length-1;while(i>0&&rt.segs[i].t>t)i--;
  var g=rt.segs[i],u=t-g.t;
  if(u<g.w||g.m<=0)return {x:g.p.x,y:g.p.y,a:g.a+Math.sin(u*2.1)*.6,mv:false};
  var f=Math.min(1,(u-g.w)/g.m);return {x:g.p.x+(g.q.x-g.p.x)*f,y:g.p.y+(g.q.y-g.p.y)*f,a:g.a,mv:true};
}
/* 순찰 중이면 예정 위치를 적용한다. 경로에서 벗어난 상태면 걸어서 합류, 길이 막혀 있으면 false(기존 순찰) */
function detStep(s,dt){
  var p=detPose(s.route,Math.max(0,(performance.now()-R.detT0)/1000));
  if(!s.syn){
    if(dist(s.x,s.y,p.x,p.y)<24)s.syn=true;
    else{if(!losW(s.x,s.y,p.x,p.y))return false;s.ang=angToward(s.ang,Math.atan2(p.y-s.y,p.x-s.x),dt*3);scavMove(s,p.x,p.y,110,dt);return true}
  }
  s.x=p.x;s.y=p.y;s.ang=angToward(s.ang,p.a,dt*4);s.spd=p.mv?DET_SPD:0;s.target={x:p.x,y:p.y};s.wpT=0;s.waiting=0;
  return true;
}
function updScav(s,dt){
  if(s.dead)return;
  if(s.route&&(s.state!=='patrol'||s.stunT>0||s.burn>0||s.frostT>0))s.syn=false;
  if(s.frostT>0){s.frostT-=dt;dt*=.28}
  if(s.cage&&s.cage.locked){s.spd=0;s.aimT=0;s.exposed=false;s.state='patrol';if(s.hpShow>0)s.hpShow-=dt;return}
  if(s.dummy){s.spd=0;s.aimT=0;s.exposed=false;if(s.hpShow>0)s.hpShow-=dt;if(s.flash>0)s.flash-=dt;return}
  if(s.noAI){ /* 관리자 소환: AI 없음 — 감지·이동·공격 없이 서 있기만 한다. 피격·화상·기절·사망은 그대로 */
    s.state='patrol';s.spd=0;s.aimT=0;s.exposed=false;s.react=0;s.lastKnown=null;s.burst=0;
    if(s.hpShow>0)s.hpShow-=dt;if(s.flash>0)s.flash-=dt;if(s.stunT>0)s.stunT=Math.max(0,s.stunT-dt);
    if(s.burn>0){s.burn-=dt;s.burnT=(s.burnT||0)+dt;if(s.burnT>=.5){s.burnT=0;s.hp-=BURN_TICK;if(s.rng)rgDmg(s,BURN_TICK);s.hpShow=2;addFloater(s.x,s.y-18,'-'+BURN_TICK,'#ff8a3a');if(s.hp<=0)killScav(s)}}
    return}
  s.noise=s.spd>110?300:s.spd>40?150:40;
  if(s.burn>0){s.burn-=dt;s.burnT=(s.burnT||0)+dt;if(s.burnT>=.5){s.burnT=0;s.hp-=BURN_TICK;if(s.rng)rgDmg(s,BURN_TICK);s.hpShow=2;addFloater(s.x,s.y-18,'-'+BURN_TICK,'#ff8a3a');if(s.hp<=0){killScav(s);return}}}
  if(s.subj&&!(s.stunT>0)){
    var W0=(R.mpAll&&s.sk!=null&&window.MPG)?MPG.zTarget(s):P,wd0=dist(s.x,s.y,W0.x,W0.y);
    if(subjWatched(s)){ /* 굳은 채로 있되, 손 닿는 거리까지 다가오면 때린다 */
      s.spd=0;s.aimT=0;s.exposed=false;if(s.hpShow>0)s.hpShow-=dt;if(s.flash>0)s.flash-=dt;if(s.sndT>0)s.sndT-=dt;if(s.meleeT>0)s.meleeT-=dt;
      if(wd0>MEL_STAND&&wd0<700){s.ang=angToward(s.ang,Math.atan2(W0.y-s.y,W0.x-s.x),dt*4);scavGo(s,W0.x,W0.y,SUBJ_CREEP,dt)} /* 천천히 기어 오기 */
      if(wd0<MEL_R&&!(s.meleeT>0)&&los(s.x,s.y,W0.x,W0.y)){s.meleeT=.8;var an0=Math.atan2(s.y-W0.y,s.x-W0.x);if(W0===P){P.scavHitT=R.clock;hurtPlayer(s.mdmg,2,an0,true)}else if(W0.rid)MPG.zMelee(W0.rid,s.mdmg,an0)}
      return;
    }
    /* 안 보는 사이에는 가까운 상대 쪽으로 계속 다가간다 */
    if(s.state!=='combat'&&wd0<700){s.state='search';s.target={x:W0.x,y:W0.y};s.lastKnown=null;s.searchT=0;s.alertT=0}
  }
  var T=(R.mpAll&&s.sk!=null&&window.MPG)?MPG.zTarget(s):P;if(R.allies){var at=null,bd=1e9;for(var ai=0;ai<R.allies.length;ai++){var al=R.allies[ai];if(al.dead||al.down)continue;var ad=dist(s.x,s.y,al.x,al.y);if(ad<s.vis&&ad<bd&&los(s.x,s.y,al.x,al.y)&&angDiff(Math.atan2(al.y-s.y,al.x-s.x),s.ang)<s.fov/2+.4){at=al;bd=ad}}if(at&&(P.downed||!los(s.x,s.y,P.x,P.y)||bd<dist(s.x,s.y,P.x,P.y)*.85))T=at}if(cdrones.length){var cb=null,cbd=1e9,dpl=dist(s.x,s.y,P.x,P.y),plSee=los(s.x,s.y,P.x,P.y);for(var ci=0;ci<cdrones.length;ci++){var cdr=cdrones[ci];if(cdr.hp<=0)continue;var cdd=dist(s.x,s.y,cdr.x,cdr.y);if(cdd<s.vis*.9&&cdd<cbd&&los(s.x,s.y,cdr.x,cdr.y)&&angDiff(Math.atan2(cdr.y-s.y,cdr.x-s.x),s.ang)<s.fov/2+.4){cb=cdr;cbd=cdd}}if(cb&&(!plSee||cbd<dpl*.85||T!==P))T=cb}T=prisonFoe(s,dt,T);var dx=T.x-s.x,dy=T.y-s.y,d=Math.hypot(dx,dy),wd=WEAP[s.w.id];
  if(s.fireT>0)s.fireT-=dt;if(s.hpShow>0)s.hpShow-=dt;if(s.flash>0)s.flash-=dt;
  if(s.sndT>0)s.sndT-=dt;
  s.stepT-=dt;if(s.spd>40&&s.stepT<=0){s.stepT=.4;scavSound(s,s.x,s.y,s.spd>110?420:s.spd>60?260:150,.5)}
  if(s.relT>0){s.relT-=dt;if(s.relT<=0){var n=Math.min(wd.mag,s.ammo);s.w.mag.n=n;s.ammo-=n}}
  if(s.stunImm>0)s.stunImm-=dt;
  if(s.stunT>0){s.stunT-=dt;s.spd=0;s.aimT=0;s.exposed=false;if(s.stunT<=0){s.stunT=0;s.stunImm=STUN_IMM;s.react=s.reactT}return}
  var toP=Math.atan2(dy,dx),clear=los(s.x,s.y,T.x,T.y)&&!(thrZ.length&&smokeBlock(s.x,s.y,T.x,T.y));
  /* 시야: 정면 부채꼴만. 뒤쪽은 볼 수 없고 소리로만 감지(살금걸음 C 로 회피) */
  var vr=s.vis*(T.sneak?.65:T.sprint?1.15:1)*R.bk*(R.map.lab&&!labLit(T.x,T.y)?.75:1)*(R.map.port&&!portLit(T.x,T.y)?.8:1);
  var grace=R.prison&&R.clock<PR_GRACE&&(T===P||!!T.rid),seen=!grace&&d<vr&&clear&&angDiff(toP,s.ang)<s.fov/2;
  var behind=angDiff(toP,s.ang)>Math.PI/2;
  var heard=!grace&&!behind&&d<T.noise&&(d<T.noise*.55||clear);
  if(s.guardian&&s.altRef&&s.altRef.on){seen=true;s.lastKnown={x:T.x,y:T.y};s.lostT=0}
  /* 플레이어 화면에 보이는 상태에서만 사격 허용 */
  s.tgv=T;s.exposed=R.range?clear&&d<wd.range*.9:T.rid?(clear&&d<Math.min(VIS_BASE,560)):T.faction?(clear&&d<wd.range*.9):(clear&&d<VIS_R&&onScreen(s.x,s.y,40)&&((!R.map.lab&&!R.map.port)||canSee(s.x,s.y)));
  if(seen){s.react+=dt;s.lastKnown={x:T.x,y:T.y};if(s.react>=s.reactT&&s.state!=='combat'){s.state='combat';s.lostT=0}}
  else if(heard){s.react+=dt*.8;s.lastKnown={x:T.x+rnd(-60,60),y:T.y+rnd(-60,60)};if(s.state==='patrol'&&s.react>=s.reactT*.7){s.state='search';s.target=s.lastKnown;s.searchT=0}}
  else s.react=Math.max(0,s.react-dt*.5);

  /* v250: 바리케이드가 플레이어를 가리면, 아직 전투 상태가 아니거나 마지막 위치가 없어도
     현재 플레이어 위치와 바리케이드의 직선 교차를 확인해 사격한다. */
  if(T===P&&R.barr&&R.barr.length&&!s.melee&&!s.noGun&&!seen&&
     d<Math.min(s.vis,wd.range*.9)&&angDiff(toP,s.ang)<s.fov/2){
    var barrPt=s.lastKnown||P;
    var bt2=barrTarget(s,barrPt,wd);
    if(bt2){
      s.state='combat';s.lastKnown={x:P.x,y:P.y};s.lostT=0;
      s.ang=angToward(s.ang,bt2.ang,dt*(3.2+s.tier*.4));
      s.spd=0;s.exposed=onScreen(s.x,s.y,40);if(s.exposed)s.aimT+=dt;else s.aimT=0;
      if(s.pauseT>0)s.pauseT-=dt;
      if(angDiff(s.ang,bt2.ang)<.14)scavShoot(s,wd,bt2.d);
      return;
    }
  }
  if(s.state==='combat'){
    if(!seen){s.lostT+=dt;if(s.lostT>1.4){s.state='search';s.target=s.lastKnown||{x:s.x,y:s.y};s.searchT=0}}else s.lostT=0;
    var tgt=seen?{x:T.x,y:T.y}:(s.lastKnown||{x:T.x,y:T.y});
    var tang=Math.atan2(tgt.y-s.y,tgt.x-s.x);
    s.ang=angToward(s.ang,tang,dt*(3.2+s.tier*.4));
    if(s.melee){
      /* v145/v146: 딱 붙지 않고 공격 사거리 끝(MEL_STAND)에서 멈춰 때린다 — 너무 가까우면 살짝 물러남 */
      if(!seen||d>MEL_STAND)scavGo(s,tgt.x,tgt.y,s.msp||170,dt);
      else if(d<MEL_STAND-6)scavMove(s,s.x-(T.x-s.x),s.y-(T.y-s.y),(s.msp||170)*.45,dt);
      else s.spd=0;
      if(s.meleeT>0)s.meleeT-=dt;
      if(d<MEL_R&&s.meleeT<=0&&los(s.x,s.y,T.x,T.y)){s.meleeT=.8; /* v77: 적 근접도 벽 너머 불가 */var md2=s.mdmg||24;if(T===P)P.scavHitT=R.clock;if(T===P)hurtPlayer(md2,2,toP+Math.PI,true);else if(T.rid)MPG.zMelee(T.rid,md2,toP+Math.PI);else if(T.drone)hitCombat(T,md2,s.x,s.y);else if(T.faction)hitScavFromScav(T,md2,2,'body',null,s);else hitAlly(T,md2,2,'body',null,null,Math.atan2(s.y-T.y,s.x-T.x))}
    }else{
      var pref=PREF[s.w.id]||380;
      var mv=0,sp=125;
      if(seen){
        if(s.exposed)s.aimT+=dt;else s.aimT=0;
        if(!s.exposed){if(d>130)mv=1}
        else if(d>pref+70)mv=1;else if(d<pref-90)mv=-1;
        s.strafeT-=dt;if(s.strafeT<=0){s.strafeT=rnd(.8,2);s.strafe=Math.random()<.5?1:-1}
        if(mv!==0)scavMove(s,s.x+Math.cos(tang)*mv*100,s.y+Math.sin(tang)*mv*100,sp,dt);
        else{var sa=tang+Math.PI/2*s.strafe;moveEnt(s,Math.cos(sa)*sp*.55*dt,Math.sin(sa)*sp*.55*dt);s.spd=sp*.55}
        if(angDiff(s.ang,toP)<.14&&d<wd.range*.8)scavShoot(s,wd,d);
        if(s.pauseT>0)s.pauseT-=dt;
      }else{s.aimT=0;scavGo(s,tgt.x,tgt.y,sp,dt)}
    }
  }else if(s.state==='search'){
    s.aimT=0;
    if(R.map.snow)followTrail(s);
    var t=s.target||{x:s.x,y:s.y},dd=Math.hypot(t.x-s.x,t.y-s.y);
    if(dd>46){var a2=Math.atan2(t.y-s.y,t.x-s.x);s.ang=angToward(s.ang,a2,dt*4);scavGo(s,t.x,t.y,s.subj?s.msp:105,dt)}
    else{s.searchT+=dt;s.ang+=dt*1.6;s.spd=0}
    s.alertT=(s.alertT||0)+dt;
    if(s.searchT>5||s.alertT>14){
      if(R.alarm.t>0){var ax2=R.alarm.x+rnd(-140,140),ay2=R.alarm.y+rnd(-140,140);s.target=pointFree(ax2,ay2,14)?{x:ax2,y:ay2}:{x:R.alarm.x,y:R.alarm.y};s.searchT=0;s.alertT=0}
      else{pickWaypoint(s);s.react=0}
    }
  }else if(s.tutHold){s.aimT=0;s.spd=0;s.ang+=Math.sin(performance.now()/900+s.x)*dt*.5}else{
    s.aimT=0;
    if(s.route&&detStep(s,dt))return;
    var tp=s.target,dp=Math.hypot(tp.x-s.x,tp.y-s.y);
    if(s.waiting>0){s.waiting-=dt;s.ang+=Math.sin(performance.now()/700+s.x)*dt*.8;s.spd=0}
    else if(dp<40){s.waiting=rnd(1,3);s.wpT=0;if(s.waiting>0&&Math.random()<.6){pickWaypoint(s);s.waiting=rnd(.8,2.4)}}
    else{
      s.wpT+=dt;
      var a3=Math.atan2(tp.y-s.y,tp.x-s.x);s.ang=angToward(s.ang,s.detourT>0?s.detour:a3,dt*3);
      scavGo(s,tp.x,tp.y,70,dt);
      if(s.wpT>14)pickWaypoint(s);
    }
  }
}
function killScav(s,by){
  if(s.dummy){s.dead=true;s.rsT=3;s.hpShow=0;return}
  if(s.rng){rgKill(s);return}
  if(s.guardian){s.dead=true;if(!by)P.kills++;if(decals.length<90)decals.push({x:s.x,y:s.y,r:rnd(16,24)});spark(s.x,s.y,'#a566e0',14);if(s.sk!=null)mpEv({k:'gd',sk:s.sk});if(s.altRef)altCheck(s.altRef);return}
  s.dead=true;if(!by)P.kills++;if(s.tutFoe&&TP)TP.c.foeKill++;
  if(s.subj){
    var bio=[matItem('sample',ri(2,3)),genItem(rollRarity(clamp(s.tier,1,3)))];
    if(Math.random()<.4)bio.push({k:'med',id:pick(MED_POOL[clamp(s.tier,1,5)]),n:1});
    conts.push({corpse:true,name:'실험체 시체',x:s.x,y:s.y,w:30,h:22,tier:0,items:bio,ang:s.ang,spc:'#7fe0c0'});
    if(decals.length<90)decals.push({x:s.x,y:s.y,r:rnd(14,22)});
    if(R.mpAll&&window.MPG)MPG.scavDied(s,conts[conts.length-1]);
    if(!by)toast('실험체 처치','#79b665');return}
  var items=[];
  if(s.helmet)items.push(gearItem('helmet',s.helmet));
  if(s.armor)items.push(gearItem('armor',s.armor));
  if(!s.pris&&Math.random()<.35)items.push(gearItem('rig',mkGear('rig',clamp(s.tier+ri(-1,0),1,6))));
  if(!s.pris&&Math.random()<.4)items.push(gearItem('pack',mkGear('pack',clamp(s.tier+ri(-1,0),1,6))));
  if(!R.map.melee&&!s.noGun)items.push({k:'weapon',w:s.w,r:WEAP[s.w.id].rar,n:1});
  if(s.boss){items.push({k:'val',name:'수감자 두목의 은닉 금품',r:5,v:Math.round(PR_BOSS[R.mode.id]*rnd(.9,1.1)),n:1});toast('수감자 두목 사망 · 시체에 은닉 금품이 있습니다','#ff6a3a')}
  if(s.warden){items.push(keyItem('소장실'));items.push(genItem(rollRarity(3)));toast('소장 사망 · 시체에서 소장실 카드키를 찾으세요','#4fd1c5')}
  if(s.captain){R.capKeys.forEach(function(id){items.push(keyItem(id))});items.push(genItem(rollRarity(3)));items.push(genItem(rollRarity(3)));toast('경비대장 처치 · 시체에서 카드키를 찾으세요','#4fd1c5');triggerAlarm(s.x,s.y,'경비대장이 쓰러졌습니다')}
  var am=(R.map.melee||s.noGun)?0:s.ammo;while(am>0){var q=Math.min(60,am);items.push({k:'ammo',cal:WEAP[s.w.id].cal,c:s.ac,n:q});am-=q}
  var nl=ri(1,3);for(var i=0;i<nl;i++)items.push(genItem(rollRarity(clamp(s.tier,1,3))));
  if(Math.random()<.45)items.push({k:'med',id:pick(MED_POOL[clamp(s.tier,1,5)]),n:1});
  /* v171: 맵 고유 재료는 상자에서만 나온다 — 일반 스캐브 시체에서는 더 이상 나오지 않음. 특수 대상(경비대장·수감자 두목·소장) 보상만 유지 */
  if(R.map.hosp&&Math.random()<.5)items.push({k:'med',id:pick(MED_POOL[clamp(s.tier,1,5)]),n:1});
  if(R.map.id==='v'&&s.captain)items.push(matItem('key',ri(5,8)));
  if(R.map.prison&&s.boss)items.push(matItem('cuff',ri(6,10))); /* v172: 소장은 수갑 열쇠 제외(소장실 카드키는 유지) */
  var spn=s.boss?'수감자 두목':s.warden?'소장':s.captain?'경비대장':null;
  conts.push({corpse:true,name:spn?spn+' 시체':'스캐브 시체',x:s.x,y:s.y,w:30,h:22,tier:0,items:items,ang:s.ang,sp:spn,spc:s.boss?'#ff6a3a':'#4fd1c5'});
  if(decals.length<90)decals.push({x:s.x,y:s.y,r:rnd(14,22)});
  if(R.mpAll&&window.MPG)MPG.scavDied(s,conts[conts.length-1]);
  if(!by)toast('스캐브 처치','#79b665');
}

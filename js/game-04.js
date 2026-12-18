'use strict';
/* ============ 우호 스캐브(동료): 항구 야간 전용 (맵 플래그 ally:1) ============ */
/* v176: 아군 너프 — 정면 시야(좌우 70도씩), 피격 시 돌아보는 시간 */
var ALLY_FOV=70*Math.PI/180,ALLY_ALERT_T=1.5;
/* v177: 쓰러진 상태의 기어가기 속도 (나 / 아군) */
var CRAWL_SPD=35,ALLY_CRAWL_SPD=30;
/* v179: 쓰러진 상태 전용 체력. 데미지를 받아 0이 되면 사망 */
var DOWN_HP=400;
var ALLY_RUSH=10,ALLY_REV_T=5,ALLY_BLEED=60,ALLY_DOWN_T=60,ALLY_FOLLOW=48;
function initAlly(){
  var src=P.cur<3&&P.w[P.cur]?P.w[P.cur]:P.w.find(function(w){return !!w});
  var wid=src?src.id:pick(['ar','ak74','mp5','famas','m14','smg']);
  var pos=null,i;for(i=0;i<40&&!pos;i++){var ax=P.x+rnd(-90,90),ay=P.y+rnd(-90,90);if(pointFree(ax,ay,16)&&los(P.x,P.y,ax,ay))pos={x:ax,y:ay}}
  if(!pos)pos={x:P.x+30,y:P.y};
  var aw=src?JSON.parse(JSON.stringify(src)):newW(wid,3);
  var res=P.ga&&P.ga[WEAP[wid].cal];
  var a={ally:true,x:pos.x,y:pos.y,r:14,ang:P.ang,hp:100,maxhp:100,
    helmet:P.eq.helmet?JSON.parse(JSON.stringify(P.eq.helmet)):null,
    armor:P.eq.armor?JSON.parse(JSON.stringify(P.eq.armor)):null,
    w:aw,ac:aw.mag.cls,ammo:res?res.n:240,
    state:'follow',order:'follow',fireT:0,burst:0,pauseT:0,relT:0,aimT:0,stuck:0,detour:0,detourT:0,strafe:1,strafeT:0,spd:0,flash:0,hpShow:0,
    down:false,downT:0,dead:false,rt:0,rid:null,noise:140,sneak:false,sprint:false,path:null,pathT:0,pg:null,pi:0,fp:null,fpT:0,stuckT:0,dryT:0,hitT:0,alertT:0,alertAng:0,moving:false};
  a.w.mag.n=clamp(a.w.mag.n,0,WEAP[wid].mag);R.allies=[a];
}
/* v186: 시전 시간이 가장 짧은 치료 아이템 (같으면 싼 것). 특수 효과 없는 일반 치료템이 먼저, 하나도 없으면 체력이 차는 아무 치료템 */
var UNDER_FIRE_T=5,HEAL_TARGET=95,HEAL_WASTE=20;
function plainMed(m){var d=MEDS[m];return d.hp>0&&!d.craft&&!d.boost&&!d.cure&&!d.flatRed&&!d.upT&&!d.rep&&!d.filt&&!d.anti}
function fastMed(){
  function pickFast(ok){var best=null;MEDNAMES.forEach(function(m){if(medCount(m)<=0||!ok(m))return;var d=MEDS[m],b=best&&MEDS[best];if(!b||d.t<b.t||(d.t===b.t&&d.val<b.val))best=m});return best}
  return pickFast(plainMed)||pickFast(function(m){return MEDS[m].hp>0&&!MEDS[m].craft});
}
function allyMed(){return fastMed()}
function hitAlly(a,dmg,cls,zone,fx,fromAng){
  if(a.dead||a.down)return;
  var r=resolveHit(dmg,cls,zone||'body',a.helmet,a.armor,fx);
  a.hp-=r.d;a.hpShow=2.5;a.hitT=6;
  if(fromAng!=null&&angDiff(a.ang,fromAng)>ALLY_FOV){a.alertAng=fromAng;a.alertT=ALLY_ALERT_T}
  addFloater(a.x,a.y-18,(zone==='head'?'머리 ':'')+(r.had?(r.pen?'관통 ':'방어 '):'')+'-'+Math.round(r.d),r.had&&!r.pen?'#8fb4d9':'#8fd0a0');
  spark(a.x,a.y,'#b8362a',4);
  if(a.hp<=0)downAlly(a);
}
function downAlly(a){
  a.down=true;a.hp=0;a.downT=ALLY_DOWN_T;a.state='down';a.aimT=0;a.burst=0;
  toast('동료가 쓰러졌습니다 · E 5초 유지(소생) 또는 H(치료 아이템) · '+ALLY_DOWN_T+'초 안에','#e8a33a');
}
function reviveAlly(a,hp){
  if(!a||a.dead||!a.down)return;
  a.down=false;a.hp=Math.min(a.maxhp,Math.max(hp||0,a.maxhp*.3));a.state='follow';a.aimT=0;a.hpShow=2;
  toast('동료가 일어났습니다','#79b665');sfxTick(700,.12,.07,'triangle');
}
function killAllyFinal(a){
  a.dead=true;
  conts.push({corpse:true,name:'동료의 시신',x:a.x,y:a.y,w:30,h:22,tier:0,items:[{k:'weapon',w:a.w,r:WEAP[a.w.id].rar,n:1}],ang:a.ang});
  toast('동료가 사망했습니다','#e0533f');
}
function healAlly(a){
  var id=allyMed();
  if(!id){toast('동료에게 쓸 치료 아이템이 없습니다','#e0533f');return true}
  if(P.heal||P.rel)return true;
  if(!takeMed(id))return true;
  P.heal={id:id,t:0,dur:Math.max(1,MEDS[id].t),ally:a};
  if(!$('inv').hidden)renderInv();
  return true;
}
/* 내가 죽을 때: 살아 있는 동료가 가까이 있고 쓸 치료 아이템이 있으면 쓰러짐 상태로 전환(20초) */
function tryAllyRescue(kind){
  var co=!!(R&&R.mpAll&&R.mpAll.co&&window.MPG);
  if(!R||(!R.allies&&!co)||P.noRescue)return false;
  if(P.downed){
    if(P.downT>ALLY_BLEED-2){P.hp=DOWN_HP;return true} /* 쓰러진 직후 2초는 보호 */
    return P.hp>0;
  }
  if(co){
    if(!MPG.standing())return false;
    P.downed=true;P.downT=ALLY_BLEED;P.hp=DOWN_HP;P.hot=null;P.heal=null;P.rel=null;P.burn=0;P.tox=0;P.rad=0;
    closeLoot();$('inv').hidden=true;
    toast('쓰러졌습니다! 팀원이 '+ALLY_BLEED+'초 안에 E로 살려야 합니다 · 기어서 이동 가능','#e0533f');
    return true;
  }
  var a=null;
  R.allies.forEach(function(x){if(!a&&!x.dead&&!x.down&&dist(x.x,x.y,P.x,P.y)<1100)a=x});
  if(!a)return false;
  P.downed=true;P.downT=ALLY_BLEED;P.hp=DOWN_HP;P.hot=null;P.heal=null;P.rel=null;P.burn=0;P.tox=0;P.rad=0;a.rt=0;a.rid=null;
  closeLoot();$('inv').hidden=true;
  toast('쓰러졌습니다! 천천히 기어갈 수 있습니다 · 동료가 달려옵니다 · '+ALLY_BLEED+'초 안에 구조되지 않으면 사망','#e0533f');
  return true;
}
function updAllyIx(dt,best,bd){
  R.da=null;
  if(R.allies&&!lootC&&!paused&&!P.downed&&!R.dm){
    for(var i=0;i<R.allies.length;i++){var a=R.allies[i];if(a.dead||!a.down)continue;
      var d=dist(P.x,P.y,a.x,a.y);if(d<64){R.da=a;R.near=null}}
  }
  if(R.mpAll&&R.mpAll.co&&window.MPG&&!lootC&&!paused&&!P.downed&&!R.dm){var dm8=MPG.downedNear();if(dm8){R.da=dm8;R.near=null}}
  if(keys.KeyE&&R.da&&!P.heal&&!paused){R.revT=(R.revT||0)+dt;if(R.revT>=ALLY_REV_T){if(R.da.coop)MPG.revive(R.da);else reviveAlly(R.da,R.da.maxhp*.35);R.revT=0}}else R.revT=0;
}
/* ===== 아군 길찾기: 25px 격자 A* (직선이 뚫려 있으면 곧장, 벽이 막으면 돌아간다) ===== */
var NAV=null;
function navBuild(){
  var cs=W>8000?50:25,nx=Math.ceil(W/cs),ny=Math.ceil(H/cs),blk=new Uint8Array(nx*ny),i,x,y;
  for(i=0;i<solids.length;i++){
    var s=solids[i],x0=Math.max(0,Math.floor((s.x-15)/cs)),x1=Math.min(nx-1,Math.floor((s.x+s.w+15)/cs)),y0=Math.max(0,Math.floor((s.y-15)/cs)),y1=Math.min(ny-1,Math.floor((s.y+s.h+15)/cs));
    for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)blk[y*nx+x]=1;
  }
  NAV={cs:cs,nx:nx,ny:ny,blk:blk,n:solids.length,at:R?R.clock:0};
}
function navFree(c){
  var N=NAV;if(!N.blk[c])return c;
  var nx=N.nx,cx=c%nx,cy=(c/nx)|0;
  for(var r=1;r<=10;r++)for(var dy=-r;dy<=r;dy++)for(var dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    var x=cx+dx,y=cy+dy;if(x<0||y<0||x>=nx||y>=N.ny)continue;
    if(!N.blk[y*nx+x])return y*nx+x;
  }
  return -1;
}
/* 몸 폭을 감안해 중심선 + 양옆 두 줄을 함께 검사 */
function losW(x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);if(l<1)return true;
  var px=-dy/l*13,py=dx/l*13;
  return los(x1,y1,x2,y2)&&los(x1+px,y1+py,x2+px,y2+py)&&los(x1-px,y1-py,x2-px,y2-py);
}
function navPath(sx,sy,tx,ty){
  var N=NAV,nx=N.nx,ny=N.ny,cs=N.cs,blk=N.blk;
  var s=navFree(clamp(Math.floor(sy/cs),0,ny-1)*nx+clamp(Math.floor(sx/cs),0,nx-1)),g=navFree(clamp(Math.floor(ty/cs),0,ny-1)*nx+clamp(Math.floor(tx/cs),0,nx-1));
  if(s<0||g<0)return null;
  var gs=new Float32Array(nx*ny).fill(1e9),par=new Int32Array(nx*ny).fill(-1),cl=new Uint8Array(nx*ny),hk=[],hv=[];
  function push(k,v){var i=hk.length;hk.push(k);hv.push(v);while(i>0){var p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v}
  function pop(){var rv=hv[0],lk=hk.pop(),lv=hv.pop(),n=hk.length;if(n){var i=0;for(;;){var c=i*2+1;if(c>=n)break;if(c+1<n&&hk[c+1]<hk[c])c++;if(hk[c]>=lk)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=lk;hv[i]=lv}return rv}
  var gx=g%nx,gy=(g/nx)|0,n=0,found=false;
  gs[s]=0;push(0,s);
  while(hk.length&&n++<200000){
    var c=pop();if(cl[c])continue;cl[c]=1;if(c===g){found=true;break}
    var cx=c%nx,cy=(c/nx)|0;
    for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;
      var x=cx+dx,y=cy+dy;if(x<0||y<0||x>=nx||y>=ny)continue;
      var k=y*nx+x;if(blk[k]||cl[k])continue;
      if(dx&&dy&&(blk[cy*nx+x]||blk[y*nx+cx]))continue;
      var ng=gs[c]+((dx&&dy)?1.414:1);
      if(ng<gs[k]){gs[k]=ng;par[k]=c;var hx=Math.abs(x-gx),hy=Math.abs(y-gy);push(ng+hx+hy-.586*Math.min(hx,hy),k)}
    }
  }
  if(!found)return null;
  var pts=[],c2=g;
  while(c2!==-1){pts.push({x:(c2%nx+.5)*cs,y:(((c2/nx)|0)+.5)*cs});c2=par[c2]}
  pts.reverse();pts[0]={x:sx,y:sy};
  /* 경로 다듬기: 시야가 뚫린 가장 먼 지점으로 바로 건너뜀 */
  var out=[],i=0;
  while(i<pts.length-1){var j=pts.length-1;while(j>i+1&&!losW(pts[i].x,pts[i].y,pts[j].x,pts[j].y))j--;out.push(pts[j]);i=j}
  return out;
}
/* v122: 연구소 적 길찾기 — 발전기 소리를 따라갈 때 벽 너머 목표로 직선 이동하다 방 모서리에 끼던 문제.
   목표가 가깝고 시선이 뚫려 있으면 직선, 아니면 NAV 경로(A*)를 따라간다. 경로는 적마다 1.2초 이상 간격으로만 다시 계산 */
var navAt=-1,navUsed=0;
/* v274: 모든 맵에서 벽을 돌아간다. 길 계산은 한 프레임에 2번까지만 */
function scavGo(s,tx,ty,speed,dt){
  if(!NAV)return scavMove(s,tx,ty,speed,dt);
  var d=Math.hypot(tx-s.x,ty-s.y);
  if(d<6){s.spd=0;return d}
  if(d<600&&losW(s.x,s.y,tx,ty)){s.path=null;s.detourT=0;return scavMove(s,tx,ty,speed,dt)}
  s.pathT=(s.pathT||0)-dt;
  if(s.pathT<=0||!s.pg||dist(s.pg.x,s.pg.y,tx,ty)>90){
    if(R.clock!==navAt){navAt=R.clock;navUsed=0}
    if(navUsed<2){navUsed++;s.path=navPath(s.x,s.y,tx,ty);s.pi=0;s.pg={x:tx,y:ty};s.pathT=s.path?1.2+Math.random()*.5:2.5+Math.random();if(s.path)s.detourT=0}
  }
  if(s.path&&s.pi<s.path.length){
    var w=s.path[s.pi];
    if(dist(s.x,s.y,w.x,w.y)<22){s.pi++;w=s.path[s.pi]}
    if(w){var r=scavMove(s,w.x,w.y,speed,dt);if(s.stuck>.3&&s.pathT>.2)s.pathT=.2;return r} /* 걸리면 곧바로 다시 계산 */
  }
  return scavMove(s,tx,ty,speed,dt);
}
function allyGo(a,tx,ty,speed,dt){
  var d=dist(a.x,a.y,tx,ty);
  if(d<6){a.spd=0;return d}
  if(d<260&&losW(a.x,a.y,tx,ty)){a.path=null;return scavMove(a,tx,ty,speed,dt)}
  a.pathT-=dt;
  if(NAV&&(a.pathT<=0||!a.pg||dist(a.pg.x,a.pg.y,tx,ty)>90)){a.path=navPath(a.x,a.y,tx,ty);a.pi=0;a.pg={x:tx,y:ty};a.pathT=.8}
  if(a.path&&a.pi<a.path.length){
    var w=a.path[a.pi];
    if(dist(a.x,a.y,w.x,w.y)<22){a.pi++;w=a.path[a.pi]}
    if(w)return scavMove(a,w.x,w.y,speed,dt);
  }
  return scavMove(a,tx,ty,speed,dt);
}
function faceMove(a,ox,oy,dt){if(dist(a.x,a.y,ox,oy)>.5)a.ang=angToward(a.ang,Math.atan2(a.y-oy,a.x-ox),dt*7)}
/* 플레이어 곁(뒤·옆)에서 시야가 통하는 대기 지점 */
function allyFollowPt(a,dt){
  a.fpT-=dt;
  if(!a.fp||(a.fpT<=0&&(dist(a.fp.x,a.fp.y,P.x,P.y)>140||!los(P.x,P.y,a.fp.x,a.fp.y)||!pointFree(a.fp.x,a.fp.y,17)))){
    a.fpT=.9;a.fp={x:P.x,y:P.y};
    var offs=[2.5,-2.5,1.7,-1.7,Math.PI,1,-1];
    for(var k=0;k<offs.length;k++){
      var an=P.ang+offs[k],x=P.x+Math.cos(an)*85,y=P.y+Math.sin(an)*85;
      if(pointFree(x,y,17)&&los(P.x,P.y,x,y)){a.fp={x:x,y:y};break}
    }
  }else if(a.fpT<=0)a.fpT=.9;
  return a.fp;
}
/* 끼였거나 너무 멀어지면 플레이어 근처로 순간이동 */
function allyWarp(a){
  for(var i=0;i<40;i++){
    var an=rnd(0,TAU),r=rnd(70,170),x=P.x+Math.cos(an)*r,y=P.y+Math.sin(an)*r;
    if(pointFree(x,y,16)&&los(P.x,P.y,x,y)){a.x=x;a.y=y;a.path=null;a.stuckT=0;a.spd=0;return}
  }
}
function allyShoot(a,dist2){
  var d=WEAP[a.w.id],cal=CAL[d.cal];
  if(a.relT>0)return;
  if(a.w.mag.n<=0){if(a.ammo>0)a.relT=d.reload*(d.shell?4:1)+.3;return}
  if(a.fireT>0||a.aimT<.7)return;
  if(a.burst<=0){if(a.pauseT>0)return;a.burst=d.auto?ri(3,6):1}
  a.w.mag.n--;a.fireT=d.delay*(d.auto?1.1:1.3+Math.random()*.5);a.burst--;
  if(a.burst<=0)a.pauseT=d.auto?rnd(.45,.9):rnd(.1,.35);
  var err=d.spread*2.2+dist2*.0002,dmg=calDmg(d.cal,a.w.mag.cls)*d.mul;
  for(var i=0;i<cal.pel;i++){
    var an=a.ang+(Math.random()+Math.random()-1)*err*(cal.pel>1?1.3:1);
    bullets.push({x:a.x+Math.cos(a.ang)*22,y:a.y+Math.sin(a.ang)*22,vx:Math.cos(an)*d.speed*.95,vy:Math.sin(an)*d.speed*.95,dmg:dmg,cls:a.w.mag.cls,dist:0,maxD:cal.pel>1?d.range:Math.max(d.range,VIS_R+250),rng:d.range,src:'a',fx:cal.fx,fall:cal.pel>1?.55:.18});
  }
  a.flash=.05;
  sfxWeapon(a.w.id,clamp(.2*(1-dist(a.x,a.y,P.x,P.y)/1300),0,.2)*(cal.q||1));
  alertScavs(a.x,a.y,600*(cal.q||1));
}
/* 벽과 연막을 모두 감안한 시선 (스캐브와 같은 기준) */
function allySees(x,y,e){return los(x,y,e.x,e.y)&&!(thrZ.length&&smokeBlock(x,y,e.x,e.y))}
function updAllies(dt){
  var now=R.clock;
  for(var i=0;i<R.allies.length;i++){
    var a=R.allies[i];if(a.dead)continue;
    if(a.hpShow>0)a.hpShow-=dt;if(a.flash>0)a.flash-=dt;if(a.fireT>0)a.fireT-=dt;if(a.hitT>0)a.hitT-=dt;if(a.alertT>0)a.alertT-=dt;
    if(a.down){a.downT-=dt;a.spd=0;if(a.downT<=0){killAllyFinal(a);continue}
      /* v177: 수색 명령 지점이 있으면 그쪽으로 천천히 기어간다 */
      if(a.order==='scout'&&a.phase!=='return'&&dist(a.x,a.y,a.goal.x,a.goal.y)>20){var cx0=a.x,cy0=a.y;allyGo(a,a.goal.x,a.goal.y,ALLY_CRAWL_SPD,dt);faceMove(a,cx0,cy0,dt)}else a.spd=0;
      continue}
    if(a.hitT<=0&&a.hp<a.maxhp)a.hp=Math.min(a.maxhp,a.hp+2*dt);
    var wd=WEAP[a.w.id],d2p=dist(a.x,a.y,P.x,P.y),ox=a.x,oy=a.y;
    a.noise=a.spd>150?300:a.spd>40?150:40;
    if(a.pauseT>0)a.pauseT-=dt;
    /* 장전 · 탄약 */
    if(a.relT>0){a.relT-=dt;if(a.relT<=0){var tk=Math.min(wd.mag-a.w.mag.n,a.ammo);a.w.mag.n+=tk;a.ammo-=tk}}
    if(a.ammo<=0&&a.w.mag.n<=0){a.dryT+=dt;if(a.dryT>15){a.dryT=0;a.ammo=wd.mag*2;toast('동료가 탄약을 보충했습니다','#79b665')}}else a.dryT=0;
    /* 끼임 · 이탈 복구 */
    if(d2p>450&&a.spd<25&&a.order!=='scout')a.stuckT+=dt;else a.stuckT=Math.max(0,a.stuckT-dt);
    if(a.stuckT>5||d2p>1500){allyWarp(a);d2p=dist(a.x,a.y,P.x,P.y)}
    /* 쓰러진 플레이어 구조 (치료 아이템이 없으면 평소처럼 행동) */
    var threat=false;
    if(P.downed&&P.downT>ALLY_RUSH){
      for(var q=0;q<scavs.length;q++){var e=scavs[q];if(e.dead)continue;
        var ea=dist(e.x,e.y,a.x,a.y),ep=dist(e.x,e.y,P.x,P.y);
        if((ea<560&&allySees(a.x,a.y,e))||(ep<460&&allySees(P.x,P.y,e))||(e.state==='combat'&&ep<700)){threat=true;break}}
    }
    if(P.downed&&!threat){
      var med=(a.rid&&medCount(a.rid)>0)?a.rid:allyMed();a.rid=med;
      var rdur=med?Math.max(1.5,MEDS[med].t):4;
      if(d2p>40){allyGo(a,P.x,P.y,260,dt);a.ang=angToward(a.ang,Math.atan2(P.y-a.y,P.x-a.x),dt*8);a.rt=0}
      else{a.spd=0;a.rt+=dt;if(a.rt>=rdur){
        if(med&&takeMed(med)){P.hp=Math.min(P.maxhp,Math.max(25,MEDS[med].hp));toast('동료가 '+MEDS[med].name+'(으)로 구해줬습니다 · 체력 '+Math.round(P.hp),'#79b665')}
        else{P.hp=40;toast('동료가 응급 처치로 구해줬습니다 · 체력 40','#79b665')}
        P.downed=false;P.burn=0;P.noRescue=false;sfxTick(700,.12,.07,'triangle');a.rt=0;a.rid=null}}
      continue;
    }
    /* 수색 명령 타이머 */
    if(a.order==='scout'&&a.phase==='search'){
      a.searchLeft-=dt;a.scanT-=dt;
      if(a.scanT<=0){a.scanT=rnd(1.5,2.4);var ra=rnd(65,130),an=rnd(0,TAU),qx=clamp(a.goal.x+Math.cos(an)*ra,40,W-40),qy=clamp(a.goal.y+Math.sin(an)*ra,40,H-40);if(pointFree(qx,qy,16))a.searchPoint={x:qx,y:qy}}
      if(a.searchLeft<=0){a.phase='return';a.searchPoint=null;toast('아군 스캐브가 수색을 마치고 복귀합니다','#79b665')}
    }
    /* 표적 선택: 교전 중인 적을 우선, 가까운 적 다음. 살금걸음 중이면 아직 모르는 적은 건드리지 않음 */
    var tg=null,td=650,best=1e9;
    for(var j=0;j<scavs.length;j++){
      var sc=scavs[j];if(sc.dead)continue;
      var dd=dist(a.x,a.y,sc.x,sc.y);if(dd>620)continue;
      var eng=sc.state==='combat';
      if(!eng&&a.order!=='scout'&&(dist(sc.x,sc.y,P.x,P.y)>520||(P.sneak&&!P.downed)))continue;
      if(angDiff(a.alertT>0?a.alertAng:a.ang,Math.atan2(sc.y-a.y,sc.x-a.x))>ALLY_FOV)continue;
      if(!allySees(a.x,a.y,sc))continue;
      var score=dd-(eng?250:0);
      if(score<best){best=score;tg=sc;td=dd}
    }
    if(d2p>650&&a.order!=='scout')tg=null;
    if(tg){
      var tang=Math.atan2(tg.y-a.y,tg.x-a.x),pref=Math.min(PREF[a.w.id]||380,420),low=a.hp<a.maxhp*.3;
      a.ang=angToward(a.ang,tang,dt*6);a.aimT+=dt;
      if(low&&d2p>110){
        /* 체력이 낮으면 사격보다 플레이어 곁으로 후퇴 */
        var rp=allyFollowPt(a,dt);allyGo(a,rp.x,rp.y,235,dt);
      }else{
        if(d2p>430&&a.order!=='scout')allyGo(a,P.x,P.y,200,dt);
        else{
          var mv=0;
          if(td>pref+80)mv=1;else if(td<pref-100)mv=-1;
          a.strafeT-=dt;if(a.strafeT<=0){a.strafeT=rnd(.8,2);a.strafe=Math.random()<.5?1:-1}
          if(mv)scavMove(a,a.x+Math.cos(tang)*mv*100,a.y+Math.sin(tang)*mv*100,130,dt);
          else{var sa=tang+Math.PI/2*a.strafe;moveEnt(a,Math.cos(sa)*70*dt,Math.sin(sa)*70*dt);a.spd=70}
        }
        if(angDiff(a.ang,tang)<.14&&td<wd.range*.85)allyShoot(a,td);
      }
      continue;
    }
    a.aimT=0;a.burst=0;
    var face0=a.ang;
    /* 적이 없을 때 미리 장전 */
    if(a.w.mag.n<wd.mag*.5&&a.relT<=0&&a.ammo>0)a.relT=wd.reload*(wd.shell?4:1)+.3;
    if(a.order==='scout'){
      if(a.phase==='travel'){
        if(dist(a.x,a.y,a.goal.x,a.goal.y)<42){a.phase='search';a.searchLeft=10;a.scanT=0;a.searchPoint={x:a.goal.x,y:a.goal.y};toast('아군 스캐브가 주변을 수색합니다','#79b665')}
        else{allyGo(a,a.goal.x,a.goal.y,185,dt);faceMove(a,ox,oy,dt)}
      }else if(a.phase==='search'){
        var sp=a.searchPoint||a.goal;
        if(dist(a.x,a.y,sp.x,sp.y)>28){allyGo(a,sp.x,sp.y,95,dt);faceMove(a,ox,oy,dt)}
        else{a.spd=0;a.ang+=dt*1.5}
      }else{
        var fp0=allyFollowPt(a,dt);
        if(d2p>150){allyGo(a,fp0.x,fp0.y,d2p>500?240:180,dt);faceMove(a,ox,oy,dt)}
        else{a.order='follow';a.phase='';a.spd=0;a.moving=false;toast('아군 스캐브가 복귀해 다시 따라옵니다','#79b665')}
      }
      if(a.alertT>0)a.ang=angToward(face0,a.alertAng,dt*6);
      continue;
    }
    /* 기본: 플레이어를 따라다니되, 멈추면 바깥쪽을 경계 */
    var fp=allyFollowPt(a,dt);
    if(d2p>150)a.moving=true;else if(dist(a.x,a.y,fp.x,fp.y)<30)a.moving=false;
    if(a.moving){allyGo(a,fp.x,fp.y,d2p>350?260:d2p>220?200:150,dt);faceMove(a,ox,oy,dt)}
    else{a.spd=0;a.ang=angToward(a.ang,Math.atan2(a.y-P.y,a.x-P.x)+Math.sin(now*.8+i)*.9,dt*2.5)}
    if(a.alertT>0)a.ang=angToward(face0,a.alertAng,dt*6);
  }
}
function commandAllyScout(x,y){if(!R||!R.allies||!R.allies.length)return;var a=R.allies[0];if(a.dead){toast('수색 명령을 받을 수 있는 아군이 없습니다','#e0533f');return}x=clamp(x,48,W-48);y=clamp(y,48,H-48);if(!pointFree(x,y,18)){var ok=false;for(var r=36;r<=180&&!ok;r+=24)for(var k=0;k<16;k++){var an=k*Math.PI/8,qx=clamp(x+Math.cos(an)*r,48,W-48),qy=clamp(y+Math.sin(an)*r,48,H-48);if(pointFree(qx,qy,18)){x=qx;y=qy;ok=true;break}}if(!ok){toast('그 지점은 막혀 있어 수색 지점을 잡지 못했습니다','#e8a33a');return}}a.goal={x:x,y:y};a.searchPoint=null;a.order='scout';a.phase='travel';a.aimT=0;toast(a.down?'쓰러진 아군이 지정한 지점으로 기어갑니다':'아군 스캐브에게 수색 지점을 지정했습니다','#79b665');allyRadioCue()}
function allyRadioCue(){/* 아군 전용 명령 이벤트: 적 AI에는 소음/경보를 전달하지 않음 */sfxTick(880,.06,.035,'sine');setTimeout(function(){sfxTick(1180,.07,.025,'sine')},85)}
function drawAllies(now){
  if(!R.allies)return;
  R.allies.forEach(function(a){
    if(a.dead||!canSee(a.x,a.y))return;
    if(a.down){
      ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.ang);
      lyingBody('#2f4a37','#8fd0a0',false);ctx.restore();
      var pl=.5+.5*Math.sin(now*6);
      ctx.strokeStyle='rgba(232,163,58,'+(.5+.5*pl)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,a.y,22,0,TAU);ctx.stroke();
      ctx.fillStyle='#e8a33a';ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('동료 쓰러짐 '+Math.ceil(a.downT)+'초 · E',a.x,a.y-26);
      return;
    }
    drawHuman(a.x,a.y,a.ang,'#4f8f63','#8fd0a0',WEAP[a.w.id].len,a.flash,false,'ally');
    ctx.strokeStyle='#79b665';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,a.y,19,0,TAU);ctx.stroke();
    ctx.fillStyle='#79b665';ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('동료',a.x,a.y-30);
    if(a.hpShow>0||a.hp<a.maxhp*.6){var bw=34;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(a.x-bw/2,a.y-26,bw,5);ctx.fillStyle='#79b665';ctx.fillRect(a.x-bw/2+1,a.y-25,(bw-2)*clamp(a.hp/a.maxhp,0,1),3)}
  });
  if(P.downed){
    var pl2=.5+.5*Math.sin(now*8);
    ctx.strokeStyle='rgba(224,83,63,'+(.5+.5*pl2)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(P.x,P.y,24,0,TAU);ctx.stroke();
    ctx.fillStyle='#e0533f';ctx.font='900 13px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('쓰러짐 '+Math.ceil(P.downT)+'초',P.x,P.y-30);
  }
}
/* ============ 항구 야간: 서치라이트 + 배전함 ============ */
var PORT_R=420,BRK_HOLD=6,LIGHT_RANGE=640,LIGHT_HALF=.2,SPOT_T=.5,PORT_ZN=['북서','북동','남서','남동'];
function genHold(c){return c&&c.rv?RV_HOLD:c&&c.alt?ALT_HOLD:c&&c.crn?CRANE_HOLD:c&&c.vlt?VAULT_HOLD:c&&c.brk?BRK_HOLD:c&&c.trt?TUR_HOLD:c&&c.ctl?CTL_HOLD:GEN_HOLD}
/* 컨테이너 줄(2~4개 이어 붙임, 가로/세로)을 간격 64 이상으로 흩뿌려 미로 같은 골목을 만든다. 북쪽 가장자리는 바다(통과 불가) */
function buildPortCont(){
  solids.push({x:0,y:0,w:W,h:110,kind:'water'});
  var cols=['#3d6a8a','#8a4a3a','#4a7a58','#8a7a3a','#5a4a7a','#6a6e74'],rows=0,tries=0,want=Math.round(46*W*H/(4000*3000));
  while(rows<want&&tries++<1800){
    var hor=Math.random()<.5,n=ri(2,4),cl=ri(120,140),th=50,len=n*(cl+4)-4;
    var x0=ri(180,W-180-(hor?len:th)),y0=ri(200,H-180-(hor?th:len)),row=[],ok=true,q;
    for(q=0;q<n;q++)row.push({x:hor?x0+q*(cl+4):x0,y:hor?y0:y0+q*(cl+4),w:hor?cl:th,h:hor?th:cl,kind:'cont',col:pick(cols)});
    for(q=0;q<n&&ok;q++){
      var rc=row[q];
      if(nearReserved(rc,40)||blds.some(function(b){return rectsOverlap(rc,b,70)})||solids.some(function(s){return rectsOverlap(rc,s,64)}))ok=false;
    }
    if(!ok)continue;
    row.forEach(function(rc){solids.push(rc)});rows++;
  }
}
/* 구역은 맵을 4등분(북서·북동·남서·남동). 구역마다 서치라이트 2대 + 배전함 1대 */
function buildPortLights(){
  var PT={lights:[],brk:[],n:0};R.port=PT;R.spot=0;R.pcd=0;
  var sp=spawns[R.spIdx],z,tr,vaults=blds.filter(function(b){return b.vault}),taken={};
  function inAnyBld(x,y){return blds.some(function(b){return x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h})}
  for(z=0;z<4;z++){
    var zx0=(z&1)?W/2:0,zy0=(z&2)?H/2:0,zw=W/2,zh=H/2,made=0;
    for(tr=0;tr<500&&made<2;tr++){
      var lx=rnd(zx0+260,zx0+zw-260),ly=rnd(zy0+260,zy0+zh-260);
      if(!pointFree(lx,ly,34)||nearReserved({x:lx-10,y:ly-10,w:20,h:20},0)||inAnyBld(lx,ly))continue;
      if(PT.lights.some(function(l){return dist(l.x,l.y,lx,ly)<900}))continue;
      if(dist(lx,ly,sp.x,sp.y)<LIGHT_RANGE+200)continue; /* 시작 지점은 빛이 닿지 않는 안전지대 */
      PT.lights.push({x:lx,y:ly,a:rnd(0,TAU),w:(Math.random()<.5?-1:1)*rnd(.45,.7),z:z,on:true,poly:null});made++;
    }
    /* 배전함: 구역 안 후보 중 아직 연결 안 된 보안실과 가장 가까운 곳 */
    var best=null,bd=1e9;
    for(tr=0;tr<800;tr++){
      var bx=rnd(zx0+200,zx0+zw-200),by=rnd(zy0+200,zy0+zh-200);
      if(!pointFree(bx,by,26)||nearReserved({x:bx-12,y:by-12,w:24,h:24},0)||inVault(bx,by,30))continue;
      if(dist(bx,by,sp.x,sp.y)<650*MF)continue;
      if(conts.some(function(c){return dist(c.x,c.y,bx,by)<50}))continue;
      var vv=null,vd=1e9;
      vaults.forEach(function(v){if(taken[v.vault])return;var d=dist(bx,by,v.x+v.w/2,v.y+v.h/2);if(d<vd){vd=d;vv=v}});
      var sc=vv?vd:5000;
      if(sc<bd){bd=sc;best={x:bx,y:by,v:vv}}
    }
    if(best){
      if(best.v)taken[best.v.vault]=true;
      var o={brk:true,gen:true,z:z,vid:best.v?best.v.vault:null,name:'배전함 '+PORT_ZN[z],x:best.x,y:best.y,w:28,h:34,items:[],tier:0,on:false};
      conts.push(o);PT.brk.push(o);reserved.push({x:best.x,y:best.y,r:70});
    }
  }
}
/* 시야 원뿔 판정: 사거리 안 + 조준 각도 안 + 서치라이트에서 점까지 가려지지 않음 */
function litBy(l,x,y){
  if(!l.on)return false;
  var dx=x-l.x,dy=y-l.y,d=Math.hypot(dx,dy);
  if(d>LIGHT_RANGE||d<1)return false;
  if(angDiff(Math.atan2(dy,dx),l.a)>LIGHT_HALF)return false;
  return los(l.x,l.y,x,y);
}
/* 빛이 닿는 곳(또는 켜진 배전함 표시등 근처)은 어둠 속에서도 보인다 */
function portLit(x,y){
  if(!R.port)return false;
  var L=R.port.lights,B=R.port.brk,i;
  for(i=0;i<L.length;i++)if(litBy(L[i],x,y))return true;
  for(i=0;i<B.length;i++)if(dist(B[i].x,B[i].y,x,y)<75)return true;
  return false;
}
function updPort(dt){
  var PT=R.port,L=PT.lights,i,j,k,spotted=false;
  for(i=0;i<L.length;i++){
    var l=L[i];
    l.a=(l.a+l.w*dt)%TAU;
    if(!l.on){l.poly=null;continue}
    var cand=[];
    for(j=0;j<solids.length;j++){var s=solids[j];if(s.x>l.x+LIGHT_RANGE||s.x+s.w<l.x-LIGHT_RANGE||s.y>l.y+LIGHT_RANGE||s.y+s.h<l.y-LIGHT_RANGE)continue;cand.push(s)}
    var poly=[l.x,l.y],N=14;
    for(k=0;k<=N;k++){
      var a=l.a-LIGHT_HALF+k/N*LIGHT_HALF*2,dx=Math.cos(a),dy=Math.sin(a),t=LIGHT_RANGE;
      for(j=0;j<cand.length;j++){var h=rayRect(l.x,l.y,dx,dy,cand[j],t);if(h<t)t=h}
      poly.push(l.x+dx*t,l.y+dy*t);
    }
    l.poly=poly;
    if(litBy(l,P.x,P.y))spotted=true;
  }
  if(R.pcd>0)R.pcd-=dt;
  if(spotted&&R.clock>6){
    R.spot+=dt*(P.sneak?.7:1);
    if(R.spot>=SPOT_T){R.spot=SPOT_T;if(R.pcd<=0){R.pcd=6;triggerAlarm(P.x,P.y,'서치라이트에 발각되었습니다')}}
  }else R.spot=Math.max(0,R.spot-dt*1.5);
}
function useBreaker(c){
  if(c.on)return;
  var PT=R.port,off=0;c.on=true;PT.n++;
  PT.lights.forEach(function(l){if(l.z===c.z&&l.on){l.on=false;l.poly=null;off++}});
  toast(c.name+' 해킹 완료 ('+PT.n+'/'+PT.brk.length+') · '+PORT_ZN[c.z]+' 구역 서치라이트 '+off+'대 정지','#4fd1c5');
  alertScavs(c.x,c.y,500);
  if(c.vid){
    var kit=keyItem(c.vid),vb=blds.filter(function(b){return b.vault===c.vid})[0];
    if(!addToInv(kit))dropItem(kit);
    if(vb){
      var kdx=vb.x+vb.w/2-c.x,kdy=vb.y+vb.h/2-c.y,dirs=['동','남동','남','남서','서','북서','북','북동'];
      toast('보안실 '+c.vid+' 카드키 획득 · '+dirs[Math.round(Math.atan2(kdy,kdx)/(Math.PI/4)+8)%8]+'쪽 약 '+Math.round(Math.hypot(kdx,kdy)/12)+'m · 도어락에서 E','#4fd1c5');
    }
    if(!$('inv').hidden)renderInv();
  }
  if(PT.n>=PT.brk.length&&PT.brk.length)toast('모든 구역 소등 · 항구가 완전히 어두워졌습니다','#4fd1c5');
}
function drawBrk(c,now){
  var on=c.on,pl=.5+.5*Math.sin(now*(on?2:6)+c.x);
  ctx.fillStyle='#454c52';ctx.fillRect(c.x-13,c.y-17,26,34);
  ctx.strokeStyle='#1c2024';ctx.lineWidth=2;ctx.strokeRect(c.x-13,c.y-17,26,34);
  ctx.fillStyle='#22282d';ctx.fillRect(c.x-9,c.y-12,18,14);
  ctx.fillStyle=on?'rgba(79,209,197,'+(.6+.4*pl)+')':'rgba(224,83,63,'+(.4+.6*pl)+')';
  ctx.beginPath();ctx.arc(c.x,c.y+9,3.5,0,TAU);ctx.fill();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=on?'#8fe0d8':'#e8a33a';ctx.fillText(c.name,c.x,c.y-23);
}
function drawPortLights(now,vx,vy,vw,vh){
  var L=R.port.lights,al=R.alarm.t>0,i,k,q=vq();
  for(i=0;i<L.length;i++){
    var l=L[i];
    if(l.x+LIGHT_RANGE<vx||l.x-LIGHT_RANGE>vx+vw||l.y+LIGHT_RANGE<vy||l.y-LIGHT_RANGE>vy+vh)continue;
    var col=al?'255,110,90':'255,238,190',fl=1+.025*Math.sin(now*37+i*3);
    if(l.on&&l.poly){
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      var np=l.poly.length;
      /* 빔: 광원 가까이는 밝고 멀수록 옅어지는 부피광. 겹쳐 그려 가장자리를 부드럽게 */
      var layers=q>=2?3:1;
      for(var ly=0;ly<layers;ly++){
        var sc=1-ly*.14,g=ctx.createRadialGradient(l.x,l.y,6,l.x,l.y,LIGHT_RANGE*sc);
        g.addColorStop(0,'rgba('+col+','+(.30*fl)+')');g.addColorStop(.35,'rgba('+col+',.11)');g.addColorStop(1,'rgba('+col+',.025)');
        ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(l.x+(l.poly[0]-l.x)*sc,l.y+(l.poly[1]-l.y)*sc);
        for(k=2;k<np;k+=2)ctx.lineTo(l.x+(l.poly[k]-l.x)*sc,l.y+(l.poly[k+1]-l.y)*sc);
        ctx.closePath();ctx.fill();
      }
      /* 빔 끝에 맺히는 밝은 광점(벽·바닥에 닿는 곳) */
      var ex=0,ey=0,nn=0;for(k=np-4;k>=2&&nn<4;k-=2,nn++){ex+=l.poly[k];ey+=l.poly[k+1]}
      if(nn){ex/=nn;ey/=nn;var dd=dist(l.x,l.y,ex,ey);puffAt(col,ex,ey,60+dd*.05,.30*(1-dd/LIGHT_RANGE*.5))}
      /* 빔 속 먼지 입자 */
      if(q>=2){
        var ca=Math.cos(l.a),sa=Math.sin(l.a);
        for(var j=0;j<(q>=3?16:8);j++){
          var tt=.12+.85*hsh(j*3.1+i*11),dd2=tt*LIGHT_RANGE*.92,off=(hsh(j*5.7+i)-.5)*2*LIGHT_HALF*dd2*.85;
          var tw=.5+.5*Math.sin(now*1.6+j*2.3+i);
          var dx=l.x+ca*dd2-sa*off+Math.sin(now*.4+j)*6,dy=l.y+sa*dd2+ca*off+Math.cos(now*.33+j*1.3)*6;
          puffAt('255,250,225',dx,dy,2.2+tw*1.6,.32*tw*(1-tt*.6));
        }
      }
      ctx.restore();ctx.globalAlpha=1;
    }
    /* 등기구: 받침·몸통·렌즈 */
    ctx.save();ctx.translate(l.x,l.y);
    ctx.fillStyle='#20252b';ctx.beginPath();ctx.arc(0,0,13,0,TAU);ctx.fill();
    ctx.strokeStyle='#4a525b';ctx.lineWidth=2;ctx.stroke();
    ctx.rotate(l.a);
    ctx.fillStyle='#39414a';ctx.fillRect(-4,-8,16,16);
    ctx.fillStyle='#2a3038';ctx.fillRect(-8,-5,6,10);
    ctx.fillStyle=l.on?(al?'#ffb0a0':'#fff6cc'):'#3a3f44';ctx.fillRect(10,-7,4,14);
    ctx.restore();
    if(l.on){ctx.save();ctx.globalCompositeOperation='lighter';puffAt(col,l.x+Math.cos(l.a)*12,l.y+Math.sin(l.a)*12,34*fl,.75);puffAt('255,255,255',l.x+Math.cos(l.a)*12,l.y+Math.sin(l.a)*12,12,.9);ctx.restore();ctx.globalAlpha=1}
  }
}
/* 어둠: 플레이어 반경 PORT_R, 서치라이트 원뿔, 탑·배전함·탈출구 주변만 밝게 */
function drawPortDark(z,vx,vy,now){
  if(!labC){labC=document.createElement('canvas');labCtx=labC.getContext('2d')}
  if(labC.width!==cv.width||labC.height!==cv.height){labC.width=cv.width;labC.height=cv.height}
  var c=labCtx,PT=R.port,i,k,g;
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,labC.width,labC.height);
  c.fillStyle='rgba(2,5,10,.86)';c.fillRect(0,0,labC.width,labC.height);
  c.setTransform(z,0,0,z,-vx*z,-vy*z);c.globalCompositeOperation='destination-out';
  function hole(x,y,r,a){g=c.createRadialGradient(x,y,r*.25,x,y,r);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
  hole(P.x,P.y,PORT_R*(P.scopeM||1),1);darkCone(c,PORT_R);rvHoles(c);
  for(i=0;i<PT.lights.length;i++){
    var l=PT.lights[i];
    hole(l.x,l.y,l.on?90:55,.9);
    if(l.on&&l.poly){
      g=c.createRadialGradient(l.x,l.y,0,l.x,l.y,LIGHT_RANGE);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(1,'rgba(0,0,0,.5)');
      c.fillStyle=g;c.beginPath();c.moveTo(l.poly[0],l.poly[1]);for(k=2;k<l.poly.length;k+=2)c.lineTo(l.poly[k],l.poly[k+1]);c.closePath();c.fill();
    }
  }
  for(i=0;i<PT.brk.length;i++)hole(PT.brk[i].x,PT.brk[i].y,90,.9);
  for(i=0;i<extracts.length;i++)hole(extracts[i].x,extracts[i].y,extracts[i].r+70,.8);
  c.globalCompositeOperation='source-over';
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(labC,0,0);ctx.restore();
}
/* ============ v275 군 보안 시설: 자동 포탑 + 포탑 제어함 ============
   구역(4등분)마다 포탑 2대 + 제어함 1대. 해킹 전에는 플레이어를 쏘고, 해킹하면 그 구역 포탑은 스캐브만 쏜다. 경보는 울리지 않는다 */
var TUR_HOLD=6,TUR_RANGE=430,TUR_HALF=.45,TUR_WIND=.9,TUR_BURST=3,TUR_DELAY=.12,TUR_PAUSE=1.3,TUR_CLS=3;
function buildTurrets(){
  var T={guns:[],ctl:[],n:0};R.tur=T;
  var sp=spawns[R.spIdx],z,tr;
  function free(x,y,m){return pointFree(x,y,m)&&!nearReserved({x:x-12,y:y-12,w:24,h:24},0)&&!inBld(x,y,30)&&!conts.some(function(c){return dist(c.x,c.y,x,y)<55})}
  for(z=0;z<4;z++){
    var zx=(z&1)?W/2:0,zy=(z&2)?H/2:0,made=0;
    for(tr=0;tr<600&&made<2;tr++){
      var x=rnd(zx+220,zx+W/2-220),y=rnd(zy+220,zy+H/2-220);
      if(!free(x,y,34)||dist(x,y,sp.x,sp.y)<TUR_RANGE+260)continue; /* 시작 지점은 안전 */
      if(T.guns.some(function(g){return dist(g.x,g.y,x,y)<700}))continue;
      var gun={x:x,y:y,z:z,no:T.guns.length+1,hack:false,owner:null,a:rnd(0,TAU),base:rnd(0,TAU),w:(Math.random()<.5?-1:1)*rnd(.5,.8),aim:0,burst:0,fireT:0,pauseT:0,flash:0,tg:null};
      /* 제어기: 포탑마다 1개. 가능하면 모든 포탑 사거리 밖, 자리가 없으면 조건을 푼다 */
      var spot=null;
      for(var k=0;k<1500&&!spot;k++){
        var ang=rnd(0,TAU),rad=rnd(TUR_RANGE+40,k<700?800:1300),bx=x+Math.cos(ang)*rad,by=y+Math.sin(ang)*rad;
        if(bx<150||bx>W-150||by<150||by>H-150||!free(bx,by,26))continue;
        if(k<1100&&T.guns.some(function(g){return dist(g.x,g.y,bx,by)<TUR_RANGE+40}))continue;
        spot={x:bx,y:by};
      }
      if(!spot)continue;
      T.guns.push(gun);made++;reserved.push({x:x,y:y,r:50});
      var o={trt:true,gen:true,no:gun.no,name:'포탑 제어기 '+gun.no,x:spot.x,y:spot.y,w:28,h:34,items:[],tier:0,on:false};
      conts.push(o);T.ctl.push(o);reserved.push({x:spot.x,y:spot.y,r:70});
    }
  }
}
/* 아군(나·같은 팀·싱글)이 해킹한 포탑인가 */
function turFriendly(owner){return !owner||!R.mpAll||!window.MPG||owner===MPG.myId()||MPG.same(owner,null)}
/* v277: 적 팀이 해킹해 둔 제어기는 다시 해킹해 빼앗을 수 있다 */
function turRehack(c,who){
  if(!c||!c.trt||!c.on||!c.owner||!R.mpAll||!window.MPG)return false;
  if(who==null)who=MPG.myId();
  return c.owner!==who&&!MPG.same(c.owner,who);
}
function useTurretCtl(c,remote,by){
  var who0=by||(R.mpAll&&window.MPG?MPG.myId():null);
  if(c.on&&!turRehack(c,who0))return;
  var re=c.on;
  var T=R.tur,who=by||(R.mpAll&&window.MPG?MPG.myId():null);c.on=true;c.owner=who;if(!re)T.n++;
  T.guns.forEach(function(g){if(g.no===c.no){g.hack=true;g.owner=who;g.tg=null;g.aim=0;g.burst=0;g.pauseT=.6}});
  toast((remote?'다른 플레이어가 ':'')+c.name+(re?' 재해킹 · 소유권 이전':' 해킹 완료 ('+T.n+'/'+T.ctl.length+')')+' · '+c.no+'번 포탑이 '+(who?'적 플레이어와 ':'')+'스캐브를 공격합니다','#4fd1c5');
  sfxTick(660,.12,.08,'triangle');sfxTick(990,.14,.08,'triangle');
  if(!remote)mpEv({k:'tur',i:T.ctl.indexOf(c)});
}
function turSees(g,t){
  var d=dist(g.x,g.y,t.x,t.y);
  if(d>TUR_RANGE||!los(g.x,g.y,t.x,t.y))return false;
  if(thrZ.length&&d>0&&smokeCut(g.x,g.y,(t.x-g.x)/d,(t.y-g.y)/d,d)<d)return false;
  return true;
}
/* 해킹한 사람(owner)의 적 플레이어: 멀티에서만. 같은 팀·해킹한 본인은 쏘지 않는다 */
function enemiesOf(owner){
  var l=[];if(!owner||!R.mpAll||!window.MPG)return l;
  MPG.alive().forEach(function(r){if(r.id!==owner&&!MPG.same(owner,r.id))l.push(r)});
  if(state==='raid'&&!R.spec&&!P.downed&&owner!==MPG.myId()&&!MPG.same(owner,null))l.push(P);
  return l;
}
function updTurrets(dt){
  var T=R.tur,i,j;
  var foes=[];
  if(state==='raid'&&!R.spec&&!P.downed)foes.push(P);
  if(R.mpAll&&window.MPG)MPG.alive().forEach(function(r){if(r.id!==R.spec)foes.push(r)});
  for(i=0;i<T.guns.length;i++){
    var g=T.guns[i],list=g.hack?scavs.concat(enemiesOf(g.owner)):foes,best=null,bd=1e9;
    g.flash=Math.max(0,g.flash-dt);g.fireT-=dt;g.pauseT-=dt;
    for(j=0;j<list.length;j++){
      var t=list[j];
      if(g.hack&&(t.dead||t.dummy||t.cage))continue;
      var d=dist(g.x,g.y,t.x,t.y);
      if(d>=bd||d>TUR_RANGE)continue;
      /* 처음 발견은 감시 원뿔 안에서만, 한번 잡은 표적은 사거리·시선이 닿는 동안 추적 */
      var tracking=g.tg&&(g.tg===t||(t.id!=null&&g.tg.id===t.id));
      if(!tracking&&!g.hack&&angDiff(Math.atan2(t.y-g.y,t.x-g.x),g.a)>TUR_HALF)continue;
      if(!turSees(g,t))continue;
      bd=d;best=t;
    }
    if(!best){g.tg=null;g.burst=0;g.aim=Math.max(0,g.aim-dt*1.5);g.a=(g.a+g.w*dt)%TAU;continue}
    g.tg=best;
    var want=Math.atan2(best.y-g.y,best.x-g.x),diff=((want-g.a)%TAU+TAU+Math.PI)%TAU-Math.PI;
    g.a+=clamp(diff,-4*dt,4*dt);
    var need=g.hack?.35:TUR_WIND;
    g.aim=Math.min(need,g.aim+dt*(best===P&&P.sneak?.7:1));
    if(g.aim<need||Math.abs(diff)>.2||g.fireT>0)continue;
    if(g.burst<=0){if(g.pauseT>0)continue;g.burst=TUR_BURST}
    g.burst--;g.fireT=TUR_DELAY;if(g.burst<=0)g.pauseT=TUR_PAUSE;
    var an=g.a+(Math.random()+Math.random()-1)*.06,sv=1100;
    bullets.push({x:g.x+Math.cos(g.a)*22,y:g.y+Math.sin(g.a)*22,vx:Math.cos(an)*sv,vy:Math.sin(an)*sv,dmg:calDmg(WEAP.ar.cal,TUR_CLS)*(g.hack?1.3:.5),cls:TUR_CLS,dist:0,maxD:TUR_RANGE+80,rng:TUR_RANGE+80,src:g.hack?'t':'s',owner:g.hack?g.owner:undefined,fall:.18});
    g.flash=.05;
    if(dist(g.x,g.y,P.x,P.y)<800)sfxTick(g.hack?300:240,.05,.05,'square');
  }
}
/* 해킹된 포탑의 탄: 스캐브만 맞는다. 처치는 내 킬로 세지 않는다 */
function hitScavByTurret(e,dmg,cls,zone,fx){
  if(e.dead||(R.mpAll&&window.MPG&&MPG.zFollow(e)))return;
  var r=resolveHit(dmg,cls,zone,e.helmet,e.armor,fx);
  e.hp-=r.d;e.hpShow=2.5;
  if(canSee(e.x,e.y)){addFloater(e.x,e.y-18,(r.had?(r.pen?'관통 ':'방어 '):'')+'-'+Math.round(r.d),r.had&&!r.pen?'#8fb4d9':'#7fe6da');spark(e.x,e.y,'#b8362a',4)}
  if(e.hp<=0)killScav(e,true);
}
function drawTurrets(now,vx,vy,vw,vh){
  var G=R.tur.guns,i;
  for(i=0;i<G.length;i++){
    var g=G[i];
    if(g.x+TUR_RANGE<vx||g.x-TUR_RANGE>vx+vw||g.y+TUR_RANGE<vy||g.y-TUR_RANGE>vy+vh)continue;
    var col=g.hack?(turFriendly(g.owner)?'79,209,197':'224,83,63'):g.tg?'224,83,63':'232,163,58';
    /* 감시 원뿔 (벽에 막힘) */
    ctx.fillStyle='rgba('+col+','+(g.tg?.16:.08)+')';ctx.beginPath();ctx.moveTo(g.x,g.y);
    for(var k=0;k<=10;k++){
      var a=g.a-TUR_HALF+k/10*TUR_HALF*2,dx=Math.cos(a),dy=Math.sin(a),t=TUR_RANGE;
      for(var j=0;j<solids.length;j++){var so=solids[j];if(so.riv||so.x>g.x+TUR_RANGE||so.x+so.w<g.x-TUR_RANGE||so.y>g.y+TUR_RANGE||so.y+so.h<g.y-TUR_RANGE)continue;var h=rayRect(g.x,g.y,dx,dy,so,t);if(h<t)t=h}
      ctx.lineTo(g.x+dx*t,g.y+dy*t);
    }
    ctx.closePath();ctx.fill();
    ctx.save();ctx.translate(g.x,g.y);
    ctx.fillStyle='#20252b';ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();
    ctx.strokeStyle='rgb('+col+')';ctx.lineWidth=2;ctx.stroke();
    ctx.rotate(g.a);
    ctx.fillStyle='#59636d';ctx.fillRect(2,-6,20,4);ctx.fillRect(2,2,20,4);
    ctx.fillStyle='#39414a';ctx.fillRect(-9,-9,17,18);
    ctx.fillStyle='rgb('+col+')';ctx.beginPath();ctx.arc(-1,0,3,0,TAU);ctx.fill();
    if(g.flash>0){ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.arc(25,0,5,0,TAU);ctx.fill()}
    ctx.restore();
    ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='rgb('+col+')';ctx.fillText('포탑 '+g.no,g.x,g.y-22);
  }
}
function drawTurretCtl(c,now){
  var pl=.5+.5*Math.sin(now*(c.on?2:6)+c.x);
  ctx.fillStyle='#3f4a44';ctx.fillRect(c.x-13,c.y-17,26,34);
  ctx.strokeStyle='#1c2024';ctx.lineWidth=2;ctx.strokeRect(c.x-13,c.y-17,26,34);
  ctx.fillStyle='#152520';ctx.fillRect(c.x-9,c.y-12,18,14);
  ctx.fillStyle=c.on?'rgba(79,209,197,'+(.6+.4*pl)+')':'rgba(224,83,63,'+(.4+.6*pl)+')';
  ctx.beginPath();ctx.arc(c.x,c.y+9,3.5,0,TAU);ctx.fill();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=c.on?(turFriendly(c.owner)?'#8fe0d8':'#ff8a7a'):'#e8a33a';ctx.fillText(c.name,c.x,c.y-23);
}
/* ============ 맵 기믹: 설원(발자국·눈보라) / 보안시설(카드키·경보) ============ */
function inVault(x,y,m){for(var i=0;i<blds.length;i++){var b=blds[i];if(b.vault&&x>b.x-m&&x<b.x+b.w+m&&y>b.y-m&&y<b.y+b.h+m)return true}return false}
function LN(v){return v==='소장실'||v==='약제실'||v==='감방'||v==='문'||v==='락픽실'?v:'보안실 '+v}
function keyItem(vid){return {k:'val',name:LN(vid)+' 카드키',r:5,v:30000,n:1,keyId:vid}}
function hasKey(vid){for(var i=0;i<P.inv.length;i++){var x=P.inv[i];if(x.k==='val'&&x.keyId===vid)return true}return false}
function hasPick(){for(var i=0;i<P.inv.length;i++)if(P.inv[i].k==='pick')return true;return false}
function lockPrompt(c){return c.pickT>0?'락픽 작동 중 · '+Math.ceil(c.pickT)+'초 뒤 개방':c.pickOnly?(hasPick()?'E 락픽 설치 · 10초 후 개방 (락픽 전용 방)':'락픽 전용 방 · 락픽으로만 열 수 있습니다'):hasKey(c.vid)?'카드키로 '+LN(c.vid)+' 해제':hasPick()?'E 락픽 설치 · 10초 후 개방':LN(c.vid)+' 잠김 · 카드키 또는 락픽 필요'}
function addLock(b,rc,px,py,vid){
  rc.kind='lock';rc.vid=vid;solids.push(rc);b.lock=rc;b.locked=true;
  conts.push({lock:true,vid:vid,name:'보안실 '+vid+' 도어락',x:px,y:py,w:20,h:20,items:[],tier:0,rect:rc,b:b});
}
function placeSafe(vid){
  var cand=blds.filter(function(b){return !b.vault}).xzShuf();
  for(var k=0;k<cand.length;k++){
    var b=cand[k];
    for(var a=0;a<20;a++){
      var x=rnd(b.x+b.t+34,b.x+b.w-b.t-34),y=rnd(b.y+b.t+30,b.y+b.h-b.t-30);
      if(b.doors.some(function(d){return dist(d.cx,d.cy,x,y)<80}))continue;
      if(!pointFree(x,y,20))continue;
      if(conts.some(function(c){return !c.lock&&dist(c.x,c.y,x,y)<40}))continue;
      addContainer(x,y,3);var c=conts[conts.length-1];c.name='경비실 금고';c.safe=true;c.items.push(keyItem(vid));return true;
    }
  }
  return false;
}
function tryUnlock(c){if(c.pickOnly&&c.pickT>0){toast('락픽 작동 중 · '+Math.ceil(c.pickT)+'초 뒤 개방','#e8a33a');return}
  var idx=-1;
  for(var i=0;i<P.inv.length;i++){var x=P.inv[i];if(!c.pickOnly&&x.k==='val'&&x.keyId===c.vid){idx=i;break}}
  if(idx<0){var pi=-1;for(i=0;i<P.inv.length;i++)if(P.inv[i].k==='pick'){pi=i;break}
    if(pi<0){toast(c.pickOnly?'락픽 전용 방 · 락픽으로만 열 수 있습니다':LN(c.vid)+' 도어락 · 카드키 또는 락픽이 필요합니다','#e0533f');sfxTick(180,.12,.08,'square');return}
    var used=P.inv.splice(pi,1)[0];R.pickJobs=R.pickJobs||[];c.pickT=10;R.pickJobs.push({target:c,t:10,item:used});R.near=null;toast('락픽 설치 · 10초 뒤 '+LN(c.vid)+' 개방','#e8a33a');sfxTick(420,.08,.08,'square');if(!$('inv').hidden)renderInv();return;
  }
  P.inv.splice(idx,1);openLock(c,'카드키 소모');
}
/* v199: 카드키·락픽으로 여는 문(소장실·보안실·락픽 전용 방)도 멀티에서 같이 열린다. 문은 위치로 구분(셔터·격리실 제외) */
function dkey(r){return Math.round(r.x)+','+Math.round(r.y)}
/* 다른 사람이 먼저 연 문에 설치해 둔 내 락픽은 돌려받는다 */
function pickRefund(match){
  if(!R.pickJobs)return;
  for(var i=R.pickJobs.length-1;i>=0;i--){var j=R.pickJobs[i];if(!j.target||!match(j.target))continue;
    j.target.pickT=0;R.pickJobs.splice(i,1);
    if(j.item&&state==='raid'){P.inv.push(j.item);toast('설치해 둔 락픽을 회수했습니다','#4fd1c5')}}
}
function unlockDoor(rect,c){
  solids=solids.filter(function(s){return s!==rect});
  conts=conts.filter(function(x){if(!x.lock||x.rect!==rect)return true;if(x.b)x.b.locked=false;return false});
  if(c&&c.b)c.b.locked=false;
  if(((c&&c.pickOnly)||rect.pickOnly)&&R.pickRoom)R.pickRoom.open=true;
  R.near=null;buildMiniStatic();
}
function openLock(c,why){
  if(c.cell){if(c.cell.locked)mpEv({k:'cell',i:R.prison.cells.indexOf(c.cell)});var freed=openCell(c.cell);R.near=null;buildMiniStatic();toast('락픽 완료 · 감방 문 개방'+(freed?' · 죄수 '+freed+'명 석방':''),'#4fd1c5');sfxTick(660,.12,.08,'triangle');if(!$('inv').hidden)renderInv();return}
  if(solids.indexOf(c.rect)<0)return;
  mpEv({k:'door',d:dkey(c.rect)});
  unlockDoor(c.rect,c);conts=conts.filter(function(x){return x!==c});
  toast(LN(c.vid)+' 개방'+(why?' · '+why:''),'#4fd1c5');sfxTick(660,.12,.08,'triangle');sfxTick(990,.14,.08,'triangle');if(!$('inv').hidden)renderInv();
}
function triggerAlarm(x,y,why,remote){
  if(!remote&&mpOn())mpEv({k:'alm',x:Math.round(x),y:Math.round(y),why:String(why||'')});
  if(remote){for(var ai=0;ai<alarms.length;ai++){var pa=alarms[ai];if(pa&&Math.abs(pa.x-x)<40&&Math.abs(pa.y-y)<40)pa.used=true}}
  var al=R.alarm;al.t=90;al.x=x;al.y=y;
  toast('경보 발령! '+why+' · 90초간 스캐브가 이 지점으로 집결합니다','#e0533f');sfxTick(880,.3,.1,'sawtooth');
  for(var i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||s.state==='combat')continue;
    if(R.mpAll&&window.MPG&&MPG.zFollow&&MPG.zFollow(s))continue;
    var tx=x+rnd(-120,120),ty=y+rnd(-120,120);if(!pointFree(tx,ty,14)){tx=x;ty=y}
    s.state='search';s.target={x:tx,y:ty};s.searchT=0;s.alertT=0;s.react=0}
}
/* ===== v217 설원: 얼어붙은 호수 · 체온 · 드럼통 불 ===== */
var ICE_CS=80,FIRE_T=30,FIRE_R=110;
var SF_T=14,SF_R=70,SF_MAX=24,ICE_HEAT=.6,ICE_FIX_T=3,ICE_FIX_R=110;
var COLD_OUT=.55,COLD_BLIZ=2.2,WARM_IN=1.5,WARM_IN_MAX=60,WARM_FIRE=14,COLD_WATER=14;
function setupLake(){R.lake={x:W/2,y:H/2,rx:520,ry:380,cells:{}};reserved.push({x:W/2,y:H/2,r:545})}
function onIce(x,y,m){var L=R&&R.lake;if(!L)return false;var a=(x-L.x)/(L.rx+(m||0)),b=(y-L.y)/(L.ry+(m||0));return a*a+b*b<1}
function iceKey(x,y){return Math.floor(x/ICE_CS)+','+Math.floor(y/ICE_CS)}
function inWater(x,y){if(!onIce(x,y))return false;var c=R.lake.cells[iceKey(x,y)];return !!(c&&c.hole)}
function iceCell(k){
  var a=k.split(','),x=(+a[0]+.5)*ICE_CS,y=(+a[1]+.5)*ICE_CS;
  if(!onIce(x,y,-30))return null; /* 호숫가는 깨지지 않는다 */
  if(conts.some(function(c){return !c.corpse&&!c.ground&&Math.abs(c.x-x)<64&&Math.abs(c.y-y)<64}))return null; /* 상자 섬 */
  return R.lake.cells[k]||(R.lake.cells[k]={x:x,y:y,s:0,hole:false});
}
function iceBreak(k,remote){
  var c=iceCell(k);if(!c||c.hole)return;c.hole=true;c.s=1;
  spark(c.x,c.y,'#cfefff',14);if(dist(c.x,c.y,P.x,P.y)<900)sfxTick(190,.3,.12,'sawtooth');
  if(!remote)mpEv({k:'ice',c:k});
}
function iceFix(k,remote){
  var c=R.lake&&R.lake.cells[k];if(!c||!c.hole)return;c.hole=false;c.s=0;
  spark(c.x,c.y,'#e8f6ff',12);if(dist(c.x,c.y,P.x,P.y)<900)sfxTick(520,.2,.1,'triangle');
  if(!remote)mpEv({k:'icefix',c:k});
}
function nearHole(){
  var best=null,bd=ICE_FIX_R,cs=R.lake.cells,k;
  for(k in cs){var c=cs[k];if(!c.hole)continue;var d=dist(P.x,P.y,c.x,c.y);if(d<bd){bd=d;best=k}}
  return best;
}
function iceBlast(x,y,rad){
  var r=rad+40,i,j;
  for(i=Math.floor((x-r)/ICE_CS);i<=Math.floor((x+r)/ICE_CS);i++)for(j=Math.floor((y-r)/ICE_CS);j<=Math.floor((y+r)/ICE_CS);j++)
    if(dist(x,y,(i+.5)*ICE_CS,(j+.5)*ICE_CS)<r)iceBreak(i+','+j);
}
function buildLakeLoot(){
  [[-40,0],[40,0]].forEach(function(o){addContainer(R.lake.x+o[0],R.lake.y+o[1],3)});
}
function buildDrums(){
  R.drums=[];
  for(var n=0;n<3000&&R.drums.length<7;n++){
    var x=rnd(220,W-220),y=rnd(220,H-220);
    if(onIce(x,y,120)||!pointFree(x,y,40)||inBld(x,y,50))continue;
    if(R.drums.some(function(d){return dist(d.x,d.y,x,y)<(n<2000?750:400)}))continue;
    if(conts.some(function(c){return dist(c.x,c.y,x,y)<110}))continue;
    R.drums.push({x:x,y:y,t:0,hold:0,nt:0});
  }
}
function inBld(x,y,m){for(var i=0;i<blds.length;i++){var b=blds[i];if(x>b.x-m&&x<b.x+b.w+m&&y>b.y-m&&y<b.y+b.h+m)return true}return false}
function lightDrum(i,remote){var d=R.drums&&R.drums[i];if(!d||d.t>0)return;d.t=FIRE_T;d.nt=0;if(!remote)mpEv({k:'fire',i:i})}
function addSmallFire(x,y,remote){
  if(!R.lake)return;R.sf=R.sf||[];
  if(onIce(x,y)){if(remote)return;var k=iceKey(x,y),c=iceCell(k);if(c&&!c.hole){c.s+=.8;if(c.s>=1)iceBreak(k);else spark(x,y,'#cfefff',4)}return}
  for(var i=0;i<R.sf.length;i++){var f=R.sf[i];if(dist(f.x,f.y,x,y)<40){f.t=SF_T;return}}
  if(!pointFree(x,y,4))return;
  R.sf.push({x:x,y:y,t:SF_T,nt:2});if(R.sf.length>SF_MAX)R.sf.shift();
  spark(x,y,'#ffb347',6);
  if(!R.sfTip&&!remote){R.sfTip=1;toast('소이탄 불씨가 남았습니다 · 가까이 있으면 체온이 오릅니다 (드럼통보다 약함)','#ffb347')}
  if(!remote)mpEv({k:'sf',x:Math.round(x),y:Math.round(y)});
}
function incImpact(b,x,y){if(b.src!=='p'||b.fx!=='inc'||!R.lake)return;addSmallFire(x,y)}
function incTrail(b,sx,sy,ux,uy,L){
  var hm=b.hm||(b.hm={});
  for(var d=0;d<=L;d+=30){var x=sx+ux*d,y=sy+uy*d;if(!onIce(x,y))continue;var k=iceKey(x,y);if(hm[k])continue;hm[k]=1;var c=iceCell(k);if(!c||c.hole)continue;c.s+=ICE_HEAT;spark(x,y,'#cfefff',1);if(c.s>=1)iceBreak(k)}
}
function coldSpeed(){if(!R.lake||P.temp==null)return 1;return P.temp<25?.78:P.temp<50?.9:1}
function coldSpread(){if(!R||!R.lake||P.temp==null)return 1;return P.temp<25?1.6:P.temp<50?1.25:1}
function updSnow(dt){
  var i,L=R.lake,alive=state==='raid'&&!R.spec&&!P.downed;
  if(P.temp==null){P.temp=100;P.vx=0;P.vy=0}
  var nearFire=false,warmK=0,wetNow=alive&&inWater(P.x,P.y);
  for(i=0;i<R.drums.length;i++){var d=R.drums[i],dd=dist(P.x,P.y,d.x,d.y);
    if(d.t>0){d.t-=dt;d.nt-=dt;if(d.nt<=0){d.nt=5;alertScavs(d.x,d.y,650)}
      if(dd<FIRE_R&&los(P.x,P.y,d.x,d.y)){nearFire=true;warmK=1}}
    else if(alive&&dd<56&&!(P.spd>5)){d.hold+=dt;if(d.hold>=1.2){d.hold=0;lightDrum(i);toast('드럼통에 불을 붙였습니다 · 몸이 녹지만 주변 스캐브가 알아챕니다','#ffb347');sfxTick(320,.25,.1,'sawtooth')}}
    else d.hold=0;
  }
  R.fixK=null;
  if(L&&alive&&!wetNow&&!P.heal&&!paused&&!lootC&&!R.near&&!R.dm){R.fixK=nearHole()}
  if(R.fixK&&keys.KeyE){R.fixT=(R.fixT||0)+dt;
    if(R.fixT>=ICE_FIX_T){R.fixT=0;iceFix(R.fixK);toast('얼음을 복원했습니다','#9ad0e8');R.fixK=null}}
  else R.fixT=0;
  if(R.sf)for(i=R.sf.length-1;i>=0;i--){var f=R.sf[i];f.t-=dt;if(f.t<=0){R.sf.splice(i,1);continue}
    f.nt-=dt;if(f.nt<=0){f.nt=6;alertScavs(f.x,f.y,260)}
    if(dist(P.x,P.y,f.x,f.y)<SF_R&&los(P.x,P.y,f.x,f.y)){nearFire=true;if(!warmK)warmK=.7}}
  /* 얼음 하중: 뛰면 크게, 걸으면 조금, 살금걸음은 거의 안 간다 · 금은 사라지지 않는다 */
  var wet=alive&&inWater(P.x,P.y);
  if(alive&&!wet&&onIce(P.x,P.y)){
    var load=P.spd>180?2:P.spd>100?.35:P.spd>5?.04:.08;
    var arm=1+((P.eq.armor?P.eq.armor.c:0)*.05);
    var k=iceKey(P.x,P.y),c=iceCell(k);
    if(c){var b0=c.s;c.s+=load*arm*dt;
      if(b0<.5&&c.s>=.5){sfxTick(1200,.12,.08,'square');addFloater(P.x,P.y-30,'쩌적…','#cfefff')}
      if(c.s>=1){iceBreak(k);wet=true}}
  }
  if(wet&&!P.wet){var cut=30;P.temp=Math.max(0,P.temp-cut);P.vx=0;P.vy=0;toast('얼음물에 빠졌습니다! 체온 급감 · 물속에서는 총·칼을 쓸 수 없습니다','#e0533f');shake=Math.min(12,shake+6);sfxTick(90,.5,.18,'sawtooth')}
  P.wet=wet;
  for(i=0;i<scavs.length;i++){var e=scavs[i];if(e.dead||!inWater(e.x,e.y))continue;
    e.frostT=Math.max(e.frostT||0,.3);
    if(R.mpAll&&window.MPG&&MPG.zFollow(e))continue;
    e.wt=(e.wt||0)+dt;if(e.wt>=.5){e.wt=0;e.hp-=18;e.hpShow=2;addFloater(e.x,e.y-18,'익수 -18','#9ad0e8');if(e.hp<=0)killScav(e)}
  }
  if(!alive)return;
  var warm=nearFire&&!wet,indoor=inBld(P.x,P.y,0);
  if(wet)P.temp-=COLD_WATER*dt;
  else if(warm)P.temp+=WARM_FIRE*warmK*dt;
  else if(indoor){if(P.temp<WARM_IN_MAX)P.temp=Math.min(WARM_IN_MAX,P.temp+WARM_IN*dt)}
  else P.temp-=(COLD_OUT+(COLD_BLIZ-COLD_OUT)*R.bliz.k)*dt;
  P.temp=clamp(P.temp,0,100);
  var lv=P.temp<=0?3:P.temp<25?2:P.temp<50?1:0;
  if(lv>(P.coldLv||0))toast(lv===3?'동사 직전 · 체력이 계속 줄어듭니다! 불이나 건물을 찾으세요':lv===2?'몸이 얼어붙습니다 · 이동·조준 크게 저하':'추워집니다 · 이동·조준 저하 (드럼통 옆에 멈춰 서면 점화)',lv>1?'#e0533f':'#9ad0e8');
  P.coldLv=lv;
  if(P.temp<=0){P.hp-=3*dt;if(P.hp<=0){P.hp=0;endRaid('cold')}}
}
/* 얼음 위에서는 방향 전환·정지가 늦게 먹는다 */
function snowMove(mx,my,speed,moving,dt){
  var tx=moving?mx*speed:0,ty=moving?my*speed:0;
  if(onIce(P.x,P.y)&&!P.wet&&!P.downed){var k=Math.min(1,dt*2.4);P.vx=(P.vx||0)+(tx-(P.vx||0))*k;P.vy=(P.vy||0)+(ty-(P.vy||0))*k}
  else{P.vx=tx;P.vy=ty}
  if(Math.abs(P.vx)+Math.abs(P.vy)>3)moveEnt(P,P.vx*dt,P.vy*dt);
}
function drawSnowGround(now,vx,vy,vw,vh){
  var L=R.lake,i,k;
  if(R.aval)drawAvalGround(now,vx,vy,vw,vh);
  if(R.fixK&&R.lake.cells[R.fixK]){var fc=R.lake.cells[R.fixK];ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#0d2536';ctx.fillText(R.fixT>0?'복원 중 '+Math.round(R.fixT/ICE_FIX_T*100)+'%':'E 를 3초간 눌러 얼음 복원',fc.x,fc.y-ICE_CS*.5-6)}
  if(R.sf)for(var sfi=0;sfi<R.sf.length;sfi++){var sf=R.sf[sfi];if(sf.x<vx-SF_R||sf.x>vx+vw+SF_R||sf.y<vy-SF_R||sf.y>vy+vh+SF_R)continue;
    var sfl=Math.min(1,sf.t/3),sfk=sfl*(.85+.15*Math.sin(now/90+sf.x));
    var sg=ctx.createRadialGradient(sf.x,sf.y,2,sf.x,sf.y,SF_R);sg.addColorStop(0,'rgba(255,170,60,'+(.35*sfk)+')');sg.addColorStop(1,'rgba(255,140,40,0)');
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sf.x,sf.y,SF_R,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,120,30,'+(.9*sfl)+')';ctx.beginPath();ctx.arc(sf.x,sf.y,5+2*Math.sin(now/70+sf.y),0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,230,140,'+sfl+')';ctx.beginPath();ctx.arc(sf.x,sf.y,2.5,0,TAU);ctx.fill()}
  if(L&&!(L.x-L.rx>vx+vw||L.x+L.rx<vx||L.y-L.ry>vy+vh||L.y+L.ry<vy)){
    ctx.save();ctx.beginPath();ctx.ellipse(L.x,L.y,L.rx,L.ry,0,0,TAU);ctx.fillStyle='#a9cfe0';ctx.fill();ctx.lineWidth=10;ctx.strokeStyle='#dbe9f0';ctx.stroke();ctx.clip();
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;
    for(i=0;i<26;i++){var sx=L.x-L.rx+((i*397)%(L.rx*2)),sy=L.y-L.ry+((i*229)%(L.ry*2));ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+46,sy-18);ctx.stroke()}
    for(k in L.cells){var c=L.cells[k],x0=c.x-ICE_CS/2,y0=c.y-ICE_CS/2;
      if(c.hole){ctx.fillStyle='#16364a';ctx.beginPath();ctx.moveTo(x0+4,y0+10);ctx.lineTo(x0+30,y0);ctx.lineTo(x0+76,y0+6);ctx.lineTo(x0+80,y0+48);ctx.lineTo(x0+66,y0+78);ctx.lineTo(x0+22,y0+80);ctx.lineTo(x0,y0+52);ctx.closePath();ctx.fill();
        ctx.strokeStyle='#eaf6fb';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='rgba(200,230,245,.5)';ctx.fillRect(c.x-14+Math.sin(now*1.5+c.x)*6,c.y-4,16,8)}
      else if(c.s>.25){ctx.strokeStyle='rgba(36,84,112,'+clamp(c.s,0,1)+')';ctx.lineWidth=c.s>.6?2.5:1.5;ctx.beginPath();
        ctx.moveTo(c.x,c.y);ctx.lineTo(x0+8,y0+14);ctx.moveTo(c.x,c.y);ctx.lineTo(x0+72,y0+22);ctx.moveTo(c.x,c.y);ctx.lineTo(x0+34,y0+76);
        if(c.s>.6){ctx.moveTo(c.x,c.y);ctx.lineTo(x0+76,y0+66);ctx.moveTo(c.x,c.y);ctx.lineTo(x0+2,y0+56);ctx.moveTo(x0+8,y0+14);ctx.lineTo(x0+40,y0+4)}ctx.stroke()}
    }
    ctx.restore();
  }
  if(R.drums)for(i=0;i<R.drums.length;i++){var d=R.drums[i];if(d.x<vx-150||d.x>vx+vw+150||d.y<vy-150||d.y>vy+vh+150)continue;
    if(d.t>0){var fl=.85+.15*Math.sin(now*11+i),g=ctx.createRadialGradient(d.x,d.y,6,d.x,d.y,FIRE_R*fl);g.addColorStop(0,'rgba(255,170,60,.55)');g.addColorStop(1,'rgba(255,140,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(d.x,d.y,FIRE_R*fl,0,TAU);ctx.fill()}
    ctx.fillStyle='#4b3a2c';ctx.beginPath();ctx.arc(d.x,d.y,17,0,TAU);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#1f1813';ctx.stroke();
    ctx.fillStyle=d.t>0?'#ffb347':'#14100c';ctx.beginPath();ctx.arc(d.x,d.y,d.t>0?9+Math.sin(now*17+i)*2:9,0,TAU);ctx.fill();
    if(d.t<=0&&dist(P.x,P.y,d.x,d.y)<90){ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#0d2536';ctx.fillText(d.hold>0?'점화 중 '+Math.round(d.hold/1.2*100)+'%':'옆에 멈춰 서면 점화',d.x,d.y-28)}
  }
}
/* ===== v218 설원: 눈사태 — 산비탈 구역에서 총성·폭발이 쌓이면 눈이 쏟아진다 ===== */
var AV_WARN=4,AV_RUN=2,AV_AFTER=45,AV_DECAY=4,AV_DMG=65,AV_BURY=3;
function setupAval(){
  R.aval=[[.17,0,1],[.63,.66,-1]].map(function(q){return {x:Math.round(W*q[0]),y:Math.round(H*q[1]),w:Math.round(W*.2),h:Math.round(H*.34),dir:q[2],n:0,st:0,t:0,front:0,hit:null,hid:[]}});
}
/* 상자는 처음부터 만들어 두고 묻어 둔다 (멀티에서 상자 번호가 어긋나지 않게) */
function buildAvalLoot(){
  R.aval.forEach(function(a){
    for(var n=0;n<600&&a.hid.length<3;n++){
      var x=rnd(a.x+60,a.x+a.w-60),y=a.dir>0?rnd(a.y+a.h*.45,a.y+a.h-60):rnd(a.y+60,a.y+a.h*.55);
      if(!pointFree(x,y,30)||inBld(x,y,40)||nearReserved({x:x-10,y:y-10,w:20,h:20},10))continue;
      if(conts.some(function(c){return dist(c.x,c.y,x,y)<90})||R.drums.some(function(d){return dist(d.x,d.y,x,y)<90}))continue;
      addContainer(x,y,3);var c=conts[conts.length-1];c.buried=true;a.hid.push(c);
    }
  });
}
function avalAt(x,y){var L=R&&R.aval;if(!L)return null;for(var i=0;i<L.length;i++){var a=L[i];if(x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)return a}return null}
function avalNoise(x,y,v){var a=avalAt(x,y);if(!a||a.st!==0||!(v>0))return;a.n+=v;if(a.n>=100)avalStart(R.aval.indexOf(a))}
function avalStart(i,remote){
  var a=R.aval&&R.aval[i];if(!a||a.st===1||a.st===2)return;
  a.st=1;a.t=AV_WARN;a.n=100;a.hit=[];a.front=0;
  if(avalAt(P.x,P.y)===a)toast('눈사태! '+AV_WARN+'초 안에 건물로 들어가거나 구역을 벗어나세요','#ff6a4d');
  else toast('산비탈에서 눈이 무너지기 시작합니다','#cfefff');
  sfxTick(55,1.2,.14,'sawtooth');
  if(!remote)mpEv({k:'aval',i:i});
}
/* 눈이 내려오는 쪽 끝에서 잰 거리 */
function avalD(a,y){return a.dir>0?y-a.y:a.y+a.h-y}
function updAval(dt){
  if(P.bury>0)P.bury-=dt;
  for(var i=0;i<R.aval.length;i++){var a=R.aval[i],j;
    if(a.st===0){a.n=Math.max(0,a.n-AV_DECAY*dt);continue}
    a.t-=dt;
    if(a.st===1){shake=Math.max(shake,avalAt(P.x,P.y)===a?4:1.5);if(a.t<=0){a.st=2;a.t=AV_RUN;sfxTick(45,1.8,.25,'square');sfxTick(120,1.4,.18,'sawtooth')}continue}
    if(a.st===2){
      a.front=a.h*clamp(1-a.t/AV_RUN,0,1);
      if(state==='raid'&&!R.spec&&a.hit.indexOf(P)<0&&avalAt(P.x,P.y)===a&&avalD(a,P.y)<=a.front){
        a.hit.push(P);
        if(!inBld(P.x,P.y,0)){
          for(j=0;j<8;j++)moveEnt(P,0,a.dir*16);
          P.bury=AV_BURY;P.temp=Math.max(0,P.temp-20);P.vx=0;P.vy=0;shake=14;
          var d=P.downed?0:AV_DMG;P.hp-=d;P.hurt=.8;P.hitT=1;addFloater(P.x,P.y-20,'눈사태 -'+d,'#cfefff');
          toast('눈에 파묻혔습니다 · '+AV_BURY+'초간 거의 움직일 수 없습니다','#ff6a4d');
          if(P.hp<=0){P.hp=0;endRaid('aval');return}
        }
      }
      for(j=0;j<scavs.length;j++){var e=scavs[j];if(e.dead||a.hit.indexOf(e)>=0||avalAt(e.x,e.y)!==a||avalD(a,e.y)>a.front)continue;
        a.hit.push(e);if(inBld(e.x,e.y,0)||(R.mpAll&&window.MPG&&MPG.zFollow(e)))continue;
        e.hp-=220;e.hpShow=2;addFloater(e.x,e.y-18,'눈사태','#cfefff');if(e.hp<=0)killScav(e)}
      if(a.t<=0){
        a.st=3;a.t=AV_AFTER;a.front=a.h;
        prints=prints.filter(function(p){return avalAt(p.x,p.y)!==a});
        R.drums.forEach(function(q){if(avalAt(q.x,q.y)===a)q.t=0});
        var found=0;a.hid.forEach(function(c){if(c.buried){c.buried=false;found++}});
        alertScavs(a.x+a.w/2,a.y+a.h/2,1400);
        if(found)toast('눈이 쓸려 나가며 묻혀 있던 상자 '+found+'개가 드러났습니다','#ffd27a');
      }
      continue;
    }
    if(a.t<=0){a.st=0;a.n=0}
  }
}
function avalSlow(){var a=avalAt(P.x,P.y);return P.bury>0?.2:a&&a.st===3&&!inBld(P.x,P.y,0)?.7:1}
function drawAvalGround(now,vx,vy,vw,vh){
  for(var i=0;i<R.aval.length;i++){var a=R.aval[i];if(a.x>vx+vw||a.x+a.w<vx||a.y>vy+vh||a.y+a.h<vy)continue;
    ctx.save();ctx.beginPath();ctx.rect(a.x,a.y,a.w,a.h);ctx.clip();
    ctx.fillStyle='rgba(70,95,120,.12)';ctx.fillRect(a.x,a.y,a.w,a.h);
    ctx.strokeStyle='rgba(60,90,118,.28)';ctx.lineWidth=3;
    for(var y=a.y+60;y<a.y+a.h;y+=130)for(var x=a.x+70;x<a.x+a.w;x+=170){var ox=((y/130|0)&1)*60;ctx.beginPath();ctx.moveTo(x+ox-30,y-a.dir*14);ctx.lineTo(x+ox,y+a.dir*14);ctx.lineTo(x+ox+30,y-a.dir*14);ctx.stroke()}
    if(a.st===3){ctx.fillStyle='rgba(238,246,250,'+(.55*clamp(a.t/10,0,1))+')';ctx.fillRect(a.x,a.y,a.w,a.h)}
    ctx.restore();
    var warn=a.st===1&&Math.sin(now*14)>0;
    ctx.strokeStyle=warn||a.st===2?'#ff6a4d':a.n>60?'#e8a33a':'rgba(40,70,96,.6)';ctx.lineWidth=warn?7:4;ctx.setLineDash([22,16]);ctx.strokeRect(a.x,a.y,a.w,a.h);ctx.setLineDash([]);
    ctx.font='900 24px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(20,44,66,.75)';ctx.fillText('눈사태 위험 구역',a.x+a.w/2,a.dir>0?a.y+a.h-18:a.y+34);
  }
}
/* 화면 위에 덮는 눈 더미와 위험 게이지 */
function drawAvalFx(now){
  if(!R.aval)return;ctx.save();ctx.setLineDash([]);
  function X(x){return CW/2+(x-cam.x)*SC}function Y(y){return CH/2+(y-cam.y)*SC}
  for(var i=0;i<R.aval.length;i++){var a=R.aval[i];if(a.st!==2)continue;
    var edge=a.dir>0?a.y:a.y+a.h,head=edge+a.dir*a.front,tail=edge+a.dir*Math.max(0,a.front-320);
    ctx.fillStyle='rgba(235,244,250,.82)';ctx.fillRect(X(a.x),Math.min(Y(head),Y(tail)),a.w*SC,Math.abs(Y(head)-Y(tail)));
    for(var j=0;j<34;j++){var px=a.x+((j*173+37)%a.w),r=(22+(j*29)%34)*SC;ctx.fillStyle=j%3?'#f4fafd':'#cddde8';ctx.beginPath();ctx.arc(X(px),Y(head+Math.sin(now*12+j)*22),r,0,TAU);ctx.fill()}
  }
  var z=avalAt(P.x,P.y);
  if(z&&!R.spec){
    var bx=14,by=Math.round(CH*(CW<CH?.32:.22))+40,v=Math.min(100,z.n),hot=z.st===1||z.st===2||v>60;
    ctx.fillStyle='rgba(10,16,20,.78)';ctx.fillRect(bx,by,132,34);
    ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=hot?'#ff6a4d':'#cfefff';
    ctx.fillText(z.st===1?'눈사태 '+Math.ceil(z.t)+'초 전!':z.st===2?'눈사태!':z.st===3?'눈 쌓임 · 느려짐':'눈사태 위험 '+Math.round(v)+'%',bx+8,by+15);
    ctx.fillStyle='#22303a';ctx.fillRect(bx+8,by+22,116,6);ctx.fillStyle=hot?'#ff6a4d':'#cfefff';ctx.fillRect(bx+8,by+22,116*(z.st===3?0:v/100),6);
  }
  ctx.restore();
}
/* 발자국: 플레이어가 남긴 가장 최근 자국(반경 120)을 따라 search 중인 스캐브가 추적 */
function followTrail(s){
  var bp=null,tl=s.trailT||0;
  for(var i=0;i<prints.length;i++){var p=prints[i];
    if(p.own!=='p'||p.t<=tl||R.clock-p.t>p.life)continue;
    if(dist(p.x,p.y,s.x,s.y)>120)continue;
    if(!bp||p.t>bp.t)bp=p;
  }
  if(bp){s.trailT=bp.t;s.target={x:bp.x,y:bp.y};s.searchT=0;if((s.alertT||0)>6)s.alertT=6}
}
function stampPrints(dt){
  if(P.lpx===undefined){P.lpx=P.x;P.lpy=P.y}
  if(dist(P.x,P.y,P.lpx,P.lpy)>=40&&onIce(P.x,P.y)){P.lpx=P.x;P.lpy=P.y} /* 얼음 위에는 발자국이 남지 않는다 */
  if(dist(P.x,P.y,P.lpx,P.lpy)>=40){
    var k=P.sprint?2:P.sneak?0:1;
    prints.push({x:P.x,y:P.y,a:Math.atan2(P.y-P.lpy,P.x-P.lpx),t:R.clock,life:k===2?25:k===0?4:12,k:k,own:'p',s:(prints.length&1)?1:-1});
    P.lpx=P.x;P.lpy=P.y;
  }
}
/* 스캐브 발자국(모든 맵 공통): 40px마다 한 발씩 좌우 번갈아.
   h=들린 시각(시야 밖 표시용) · q=소리로만 잠깐 보이는 자국(눈밭이 아닌 곳, 얼음 위) */
var SND_PRINT_T=3.2;
function addScavPrint(s,x,y,a,side,heard){
  var ground=R.map.snow&&!onIce(x,y);
  if(!ground&&!heard)return;
  var fp={x:x,y:y,a:a,t:R.clock,life:ground?(s.spd>110?16:12):SND_PRINT_T,k:1,own:'s',s:side,q:!ground,h:heard?R.clock:null};
  prints.push(fp);s.lfp=fp;
}
/* 총성: 방금 찍힌 발자국이 바로 곁에 있으면 그걸 다시 보여주고, 없으면 한 발만 */
function shotPrint(s,x,y){
  var f=s.lfp;
  if(f&&R.clock-f.t<=f.life&&dist(x,y,f.x,f.y)<40){f.h=R.clock;if(f.q)f.t=R.clock;return}
  addScavPrint(s,x,y,s.ang,0,true);
}
function stampScavPrints(dt){
  for(var i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;
    if(s.lpx===undefined){s.lpx=s.x;s.lpy=s.y;continue}
    var d=dist(s.x,s.y,s.lpx,s.lpy);
    if(d>=40){
      if(d<160&&dist(s.x,s.y,P.x,P.y)<1400){
        var rad=s.spd>110?420:s.spd>60?260:150;s.ft=s.ft===1?-1:1;
        addScavPrint(s,s.x,s.y,Math.atan2(s.y-s.lpy,s.x-s.lpx),s.ft,sameFl(s.x,P.x)&&dist(s.x,s.y,P.x,P.y)<rad);
      }
      s.lpx=s.x;s.lpy=s.y;
    }
  }
  if(R.mpAll&&window.MPG)stampFoePrints();
  R.pc=(R.pc||0)-dt;
  if(R.pc<=0){R.pc=1;prints=prints.filter(function(p){return R.clock-p.t<=p.life});if(prints.length>700)prints=prints.slice(prints.length-700)}
}
/* 멀티 적 플레이어 발자국: 스캐브와 같은 모양. 살금걸음(C) 중이면 남기지 않는다. 팀원은 제외 */
function stampFoePrints(){
  var l=MPG.list();
  for(var i=0;i<l.length;i++){var r=l[i];
    if(!r||!r.seen||r.dead||r.gone||r.drop||MPG.mateId(r.id))continue;
    if(r.lpx===undefined||r.sn||r.dn){r.lpx=r.x;r.lpy=r.y;continue}
    var d=dist(r.x,r.y,r.lpx,r.lpy);
    if(d<40)continue;
    if(d<160&&dist(r.x,r.y,P.x,P.y)<1400){
      r.ft=r.ft===1?-1:1;
      addScavPrint({spd:r.v||0},r.x,r.y,Math.atan2(r.y-r.lpy,r.x-r.lpx),r.ft,sameFl(r.x,P.x)&&dist(r.x,r.y,P.x,P.y)<(r.nz||170));
    }
    r.lpx=r.x;r.lpy=r.y;
  }
}
/* 설원·소리 발자국이 함께 쓰는 모양 */
function drawPrint(fp,fa){
  ctx.save();ctx.translate(fp.x+Math.cos(fp.a+Math.PI/2)*5*fp.s,fp.y+Math.sin(fp.a+Math.PI/2)*5*fp.s);ctx.rotate(fp.a);
  ctx.beginPath();ctx.ellipse(0,0,fp.k===2?6.5:fp.own==='s'?6:5,fp.k===2?3.6:fp.own==='s'?3.8:3,0,0,TAU);
  if(fp.own==='s'){ctx.globalAlpha=fa;ctx.strokeStyle='rgba(20,14,0,.8)';ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle='#eeb424';ctx.fill()}
  else{ctx.fillStyle='rgba(32,58,82,'+fa+')';ctx.fill()}
  ctx.restore();
}
/* ============ 투척류 (Q 투척 / Z 종류 선택) ============ */
var thrown=[],thrZ=[],covW=[],drones=[],clusQ=[],scouts=[],cdrones=[];
function thrInv(){var g={};P.inv.forEach(function(x){if(x.k==='thr')g[x.id]=(g[x.id]||0)+x.n});return g}
function thrIds(){var g=thrInv();return Object.keys(THR).filter(function(id){return g[id]>0})}
function selThr(){var l=thrIds();if(!l.length)return null;if(l.indexOf(P.tSel)<0)P.tSel=l[0];return P.tSel}
function cycleThr(){
  var l=thrIds();if(!l.length){toast('투척류가 없습니다 · 맵 고유 재료로 제작소에서 만드세요');return}
  var i=l.indexOf(selThr());P.tSel=l[(i+1)%l.length];
  toast('투척: '+THR[P.tSel].name+' ×'+thrInv()[P.tSel]+(l.length>1?' · Z 로 변경':''),'#4fd1c5');
  if(!$('inv').hidden)renderInv();
}
/* v96: 연막 = 시야를 막는 벽. 바깥에서는 연막 가장자리 SMOKE_PEN 까지만 보이고 그 너머는 안 보임,
   연막 안에 들어가면 반경 SMOKE_IN 만 보임. 플레이어·스캐브 모두 같은 규칙 */
var SMOKE_IN=60,SMOKE_PEN=26;
var BLAST_SELF=20; /* v99: 폭발물(파편 수류탄·지뢰·C4·자폭 드론·유탄)에 내가 맞으면 거리·위력 상관없이 고정 20 */
function smokeR(z){return z.r*.92*clamp(Math.min(z.t/.6,(z.dur-z.t)/1.5),0,1)}
function smokeCut(x1,y1,dx,dy,len){
  var lim=len;
  for(var i=0;i<thrZ.length;i++){var z=thrZ[i];if(z.kind!=='smoke'&&z.kind!=='heal')continue;
    var rr=smokeR(z);if(rr<8)continue;
    var fx=x1-z.x,fy=y1-z.y,c=fx*fx+fy*fy-rr*rr;
    if(c<0){if(SMOKE_IN<lim)lim=SMOKE_IN;continue}
    var b=fx*dx+fy*dy;if(b>=0)continue;
    var disc=b*b-c;if(disc<=0)continue;
    var t0=-b-Math.sqrt(disc)+SMOKE_PEN;if(t0<lim)lim=t0}
  return lim;
}
function smokeBlock(x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);
  return l>0&&smokeCut(x1,y1,dx/l,dy/l,l)<l;
}
var throwCharging=false;
function beginThrow(){
  if(P.downed||P.heal||lootC||paused||thrCdT>0)return;
  var id=selThr();if(!id){toast('투척류가 없습니다 · 맵 고유 재료로 제작소에서 만드세요');return}
  if(!TI.on&&throwCharging){throwCharging=false;toast('투척 조준 취소');return}
  throwCharging=true;if(!TI.on)toast('투척 조준 · 좌클릭: 던지기 · Q 또는 우클릭: 취소','#70e6be');
}
/* v112: 투척물 벽 튕김 — 날아가다 벽·장애물에 닿으면 반사. 조준선도 튕기는 경로를 그대로 보여준다
   v113: 튕길 때마다 남은 거리 + THR_BOUNCE_ADD (사거리가 늘어남), 횟수 제한 없음, 맵 가장자리도 벽 판정. 무한 반사로 멈추지 않도록 총 경로만 THR_PATH_MAX 로 안전 제한 */
var THR_BOUNCE_ADD=70,THR_PATH_MAX=2400;
function throwAimPoint(){
  var ang=Math.atan2(mouse.wy-P.y,mouse.wx-P.x),want=Math.min(dist(P.x,P.y,mouse.wx,mouse.wy),560);
  var dx=Math.cos(ang),dy=Math.sin(ang),x=P.x,y=P.y,rem=want,st=6,nb=0,pts=[P.x,P.y],L=0;
  /* v121: 정비 통로(svc) 벽 안에서 조준하면 어느 방향으로도 못 나가 반사만 무한 반복 → 게임이 멈추던 버그.
     (1) 조준용 빈 공간 판정에서 svc 벽은 무시 (2) 진전 없는 반사 3연속 또는 반복 400회면 중단 */
  function aimFree(bx,by){var pr0=R&&R.pickRoom;if(pr0&&bx>pr0.x-6&&bx<pr0.x+pr0.w+6&&by>pr0.y-6&&by<pr0.y+pr0.h+6)return false;
    var rc={x:bx-6,y:by-6,w:12,h:12};for(var i=0;i<solids.length;i++){if(solids[i].svc)continue;if(rectsOverlap(rc,solids[i],0))return false}return true}
  function ok(ax,ay,bx,by){return bx>8&&by>8&&bx<W-8&&by<H-8&&aimFree(bx,by)&&los(ax,ay,bx,by)}
  var it=0,lastL=-1,stuck=0;
  while(rem>0&&L<THR_PATH_MAX&&it++<400){var sl=Math.min(st,rem),nx=x+dx*sl,ny=y+dy*sl;
    if(ok(x,y,nx,ny)){x=nx;y=ny;rem-=sl;L+=sl;continue}
    if(L===lastL){if(++stuck>=3)break}else{stuck=0;lastL=L}
    var fx=ok(x,y,x+dx*sl,y),fy=ok(x,y,x,y+dy*sl);
    if(!fx&&fy)dx=-dx;else if(fx&&!fy)dy=-dy;else{dx=-dx;dy=-dy}
    pts.push(x,y);nb++;rem+=THR_BOUNCE_ADD;
  }
  pts.push(x,y);
  return {ang:ang,x:x,y:y,pts:pts,len:L,nb:nb};
}
function thrPathAt(pts,len,d){
  for(var i=0;i+3<pts.length;i+=2){var sl=dist(pts[i],pts[i+1],pts[i+2],pts[i+3]);
    if(d<=sl||i+4>=pts.length){var k=sl>0?clamp(d/sl,0,1):1;return [pts[i]+(pts[i+2]-pts[i])*k,pts[i+1]+(pts[i+3]-pts[i+1])*k,i/2,k]}
    d-=sl}
  return [pts[pts.length-2],pts[pts.length-1],0,1];
}
function drawThrowAim(){
  if(!throwCharging||paused||!P||P.downed)return;
  var id=selThr();if(!id)return;var a=throwAimPoint();
  ctx.save();ctx.strokeStyle='rgba(110,230,190,.9)';ctx.lineWidth=2;ctx.setLineDash([9,7]);ctx.beginPath();ctx.moveTo(a.pts[0],a.pts[1]);for(var pi=2;pi<a.pts.length;pi+=2)ctx.lineTo(a.pts[pi],a.pts[pi+1]);ctx.stroke();ctx.setLineDash([]);
  for(pi=2;pi<a.pts.length-2;pi+=2){ctx.fillStyle='#70e6be';ctx.beginPath();ctx.arc(a.pts[pi],a.pts[pi+1],3.5,0,TAU);ctx.fill()}
  ctx.fillStyle='rgba(79,209,196,.22)';ctx.strokeStyle='#70e6be';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,a.y,THR[id].r?Math.min(THR[id].r,18):11,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#d9f5e8';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(TI.on?'놓으면 던짐':'좌클릭: 던지기',a.x,a.y-24);ctx.restore();
}
function throwThr(){
  if(P.downed||P.heal||lootC||paused||thrCdT>0)return;
  var id=selThr();if(!id){toast('투척류가 없습니다 · 맵 고유 재료로 제작소에서 만드세요');return}
  for(var i=0;i<P.inv.length;i++){var x=P.inv[i];if(x.k==='thr'&&x.id===id){x.n--;if(x.n<=0)P.inv.splice(i,1);break}}
  var aim=throwAimPoint(),tx=aim.x,ty=aim.y,ang=aim.ang;
  thrown.push({id:id,ang:ang,x:P.x,y:P.y,sx:P.x,sy:P.y,tx:tx,ty:ty,t:0,pts:aim.pts,len:aim.len,seg:0,dur:clamp(aim.len/700,.25,3.2)});
  var fl=thrown[thrown.length-1];mpEv({k:'tf',id2:id,pts:aim.pts.map(Math.round),len:Math.round(aim.len),dur:fl.dur});
  thrCdT=.7;sfxTick(300,.08,.06,'triangle');
  if(!thrIds().length)toast(THR[id].name+' 투척 · 남은 투척류 없음');
  else{selThr();toast(THR[id].name+' 투척 · 남은 '+(thrInv()[id]||0)+'개','#4fd1c5')}
  if(!$('inv').hidden)renderInv();
}
var thrCdT=0;
/* 긴급 엄폐 신호탄: 던진 방향에 수직인 엄폐벽(3조각)을 세우고 연막을 깐다. 벽은 총알·시선·이동을 막으며 life 초 뒤 사라진다 */
function deployCover(x,y,ang,t){
  if(dist(x,y,P.x,P.y)<58){x=P.x+Math.cos(ang)*58;y=P.y+Math.sin(ang)*58}
  var vert=Math.abs(Math.cos(ang))>=Math.abs(Math.sin(ang)),n=3,sl=t.len/n,pcs=[],i;
  for(i=0;i<n;i++){
    var off=(i-(n-1)/2)*sl,rc=vert?{x:x-t.th/2,y:y+off-sl/2,w:t.th,h:sl}:{x:x+off-sl/2,y:y-t.th/2,w:sl,h:t.th};
    rc.x=clamp(rc.x,8,W-8-rc.w);rc.y=clamp(rc.y,8,H-8-rc.h);
    if(solids.some(function(q){return rectsOverlap(rc,q,0)}))continue;
    if(dist(clamp(P.x,rc.x,rc.x+rc.w),clamp(P.y,rc.y,rc.y+rc.h),P.x,P.y)<P.r+3)continue;
    rc.kind='cover';rc.tmp=1;pcs.push(rc);
  }
  if(pcs.length){solids.push.apply(solids,pcs);covW.push({rects:pcs,t:0,life:t.life});toast('엄폐벽 전개 · '+t.life+'초 · 신호 섬광에 스캐브가 반응합니다','#e8583f')}
  else toast('엄폐벽을 세울 공간이 없습니다 · 연막만 전개','#e8a33a');
  thrZ.push({kind:'smoke',id:'tCover',x:x,y:y,r:t.r,t:0,dur:t.dur,tick:0,col:t.col,ph:rnd(0,6)});
  mpEv({k:'cv',x:Math.round(x),y:Math.round(y),by:mpBy(),p:pcs.map(function(q){return [q.x,q.y,q.w,q.h]})});
  spark(x,y,'#ff6a48',26);sfxTick(900,.3,.12,'sawtooth');shake=Math.min(12,shake+3);
  alertScavs(x,y,420);
}
/* ===== 폭발 철거: 파편 수류탄·지뢰 폭발이 반경 안의 벽을 허문다 (외곽 벽·잠금문·금고·락픽실은 보호) + v63: 상자·컨테이너·차량 등 엄폐물도 파괴 ===== */
var wallDirty=false,BRK_KIND={crate:1,barrier:1,car:1,tank:1,bed:1,cont:1};
function demolish(x,y,rad,rem){
  if(!R||!(rad>0))return;
  /* v248: rem 없음=내 폭발→다른 플레이어에게 전파, 1=이미 각자 계산(유탄), 2=네트워크로 받은 것(얼음·눈사태는 자체 동기화) */
  if(!rem&&mpOn())mpEv({k:'dem',x:Math.round(x),y:Math.round(y),r:Math.round(rad)});
  if(rem!==2){if(R.lake)iceBlast(x,y,rad);
  if(R.aval)avalNoise(x,y,rad*.7)}
  if(R.sh&&R.sh.f&&shaftDig(x,y,rad))wallDirty=true;
  var out=[],hit=false,i,j;
  for(i=0;i<solids.length;i++){
    var s=solids[i];
    /* v63: 컨테이너·나무 상자·차량·바리케이드 같은 엄폐물도 폭발 반경 안이면 부서진다 (잠금문·금고·락픽실·임시 엄폐벽은 보호) */
    if(BRK_KIND[s.kind]&&!s.keep&&!s.tmp&&!s.rock&&!s.svc&&!(R.pickRoom&&rectsOverlap(s,R.pickRoom,3))){
      var bx=clamp(x,s.x,s.x+s.w),by=clamp(y,s.y,s.y+s.h);
      if(dist(x,y,bx,by)<rad*1.2){hit=true;spark(s.x+s.w/2,s.y+s.h/2,s.kind==='crate'?'#8a7448':'#7d827a',8);continue}
    }
    if(s.kind||s.rock||s.riv||s.svc||s.keep||s.x<=1||s.y<=1||s.x+s.w>=W-1||s.y+s.h>=H-1){out.push(s);continue}
    var horiz=s.w>=s.h,lo=horiz?s.y:s.x,hi=horiz?s.y+s.h:s.x+s.w,c=horiz?y:x,d=c<lo?lo-c:c>hi?c-hi:0;
    if(d>=rad){out.push(s);continue}
    var half=Math.sqrt(rad*rad-d*d),m=horiz?x:y,a=m-half,b=m+half,s0=horiz?s.x:s.y,s1=horiz?s.x+s.w:s.y+s.h;
    if(b<=s0||a>=s1){out.push(s);continue}
    var prot=false;
    if(R.pickRoom&&rectsOverlap(s,R.pickRoom,3))prot=true;
    for(j=0;j<blds.length&&!prot;j++)if(blds[j].vault&&rectsOverlap(s,blds[j],2))prot=true;
    if(prot){out.push(s);continue}
    hit=true;
    if(a-s0>=6)out.push(horiz?{x:s.x,y:s.y,w:a-s.x,h:s.h}:{x:s.x,y:s.y,w:s.w,h:a-s.y});
    if(s1-b>=6)out.push(horiz?{x:b,y:s.y,w:s.x+s.w-b,h:s.h}:{x:s.x,y:b,w:s.w,h:s.y+s.h-b});
    spark(horiz?clamp(x,s.x,s.x+s.w):s.x+s.w/2,horiz?s.y+s.h/2:clamp(y,s.y,s.y+s.h),'#9a9f94',6);
  }
  if(hit){solids=out;wallDirty=true}
}
function clusBoom(x,y,gen,T){
  var R0=T.cr[gen]||60,D0=T.cd[gen]||25,i,k,kq=[],tid=Object.keys(THR).filter(function(q){return THR[q]===T})[0];
  demolish(x,y,R0*.7,1);
  blasts.push({x:x,y:y,t:0,r:R0});spark(x,y,'#ffb347',gen?7:18);if(!gen)spark(x,y,'#6b6258',8);
  sfxTick(gen?170:70,.2,gen?.1:.18,'square');shake=Math.min(12,shake+(gen?1:4));
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;
    var ds=dist(x,y,s.x,s.y);if(ds>=R0||(ds>26&&!los(x,y,s.x,s.y)))continue;
    var dm=Math.round(D0*(1-clamp((ds-14)/(R0-14),0,1)*.7));
    s.hp-=dm;s.hpShow=2.5;addFloater(s.x,s.y-18,'-'+dm,'#ffb347');
    if(s.state==='patrol'){s.state='search';s.target={x:x+rnd(-60,60),y:y+rnd(-60,60)};s.searchT=0}
    if(s.hp<=0)killScav(s)}
  barrBlast(x,y,R0,D0);
  var dp=dist(x,y,P.x,P.y);
  if(dp<R0&&(dp<26||los(x,y,P.x,P.y))){
    var pd=BLAST_SELF;
    P.hp-=pd;P.hurt=.5;P.hitT=.6;P.hitDir=Math.atan2(P.y-y,P.x-x)+Math.PI;addFloater(P.x,P.y-20,'파편 -'+pd,'#ff8a3a');
    if(P.hp<=0){P.hp=0;mpEv({k:'cb',id2:tid,x:Math.round(x),y:Math.round(y),gen:gen,q:[],by:mpBy()});endRaid('dead');return}}
  alertScavs(x,y,gen?450:900);
  if(gen<T.kids.length){
    var n=T.kids[gen];
    for(k=0;k<n;k++){
      var a=TAU*k/n+rnd(-.5,.5),d=rnd(55,115),nx=x,ny=y;
      for(;d>=20;d-=15){var cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d;if(pointFree(cx,cy,5)&&los(x,y,cx,cy)){nx=cx;ny=cy;break}}
      var kd=rnd(.45,.65);clusQ.push({sx:x,sy:y,x:nx,y:ny,t:0,dur:kd,gen:gen+1,T:T});kq.push([Math.round(nx),Math.round(ny),kd]);
    }
  }
  mpEv({k:'cb',id2:tid,x:Math.round(x),y:Math.round(y),gen:gen,q:kq,by:mpBy()});
}
function landThr(g){
  var t=THR[g.id],x=g.tx,y=g.ty,i;
  if(t.kind==='cover'){deployCover(x,y,g.ang||0,t);return}
  if(t.kind==='cluster'){clusBoom(x,y,0,t);return}
  if(!g.rem&&(t.kind==='flash'||t.kind==='smoke'||t.kind==='heal'||t.kind==='gas'||t.kind==='rad'||t.kind==='frost'))mpEv({k:'tl',id2:g.id,x:Math.round(x),y:Math.round(y),by:mpBy(g.by)});
  if(t.kind==='combat'){
    cdrones.push({x:x,y:y,r:13,hp:t.hp,mhp:t.hp,t:0,dur:t.dur,spd:t.spd,ang:0,fireT:0,flash:0,hit:0,ph:rnd(0,TAU),noise:130,sneak:false,sprint:false,drone:true});
    toast('전투 드론 전개 · 마우스를 따라다니며 스캐브를 자동 사격 · '+t.dur+'초','#ff9a3c');spark(x,y,'#ff9a3c',14);sfxTick(700,.12,.09,'sawtooth');
    return;
  }
  if(t.kind==='scout'){
    scouts.push({x:x,y:y,bx:x,by:y,t:0,dur:t.dur,spd:t.spd,r:t.vr,ph:rnd(0,TAU),bomb:0,nc:0});
    toast('감시 드론 전개 · 마우스를 따라다님 · N 으로 소리 유인 · '+t.dur+'초','#7fe6ff');spark(x,y,'#7fe6ff',14);sfxTick(1100,.1,.08,'sine');
    return;
  }
  if(t.kind==='drone'){
    drones.push({name:t.name,x:x,y:y,t:0,dur:t.dur,hps:t.hps,cure:!!t.cure,ph:rnd(0,TAU),fl:1,act:0});
    toast(t.name+' 전개 · '+t.dur+'초간 따라다니며 초당 '+t.hps+' 회복','#79e08a');spark(x,y,'#79e08a',14);sfxTick(900,.12,.08,'sine');
    return;
  }
  if(t.kind==='flash'){
    spark(x,y,'#ffffff',22);sfxTick(1800,.25,.2,'square');shake=Math.min(12,shake+5);
    blasts.push({x:x,y:y,t:0,r:t.r*.7,fl:1});
    for(i=0;i<scavs.length&&!g.rem;i++){var s=scavs[i];if(s.dead)continue;
      var ds=dist(x,y,s.x,s.y);if(ds>=t.r||!los(x,y,s.x,s.y)||s.stunImm>0)continue;
      var stn=t.stun*(1-.5*ds/t.r)*(s.boss||s.warden||s.captain?.5:1);s.stunT=Math.max(s.stunT||0,stn);s.burst=0;s.state=s.state==='patrol'?'search':s.state;addFloater(s.x,s.y-34,'섬광 '+stn.toFixed(1)+'초','#ffffff')}
    flashMe(t,x,y,g.by);
    if(!g.rem)alertScavs(x,y,900);
    return;
  }
  blasts.push({x:x,y:y,t:0,r:t.r,col:String(t.col)});shake=Math.min(12,shake+3);
  zoneAdd({kind:t.kind,id:g.id,x:x,y:y,r:t.r,t:0,dur:t.dur,tick:0,col:t.col,ph:rnd(0,6),by:g.by,rem:g.rem});
  sfxTick(t.kind==='smoke'?240:420,.25,.1,'sawtooth');
  if(!g.rem&&(t.kind==='gas'||t.kind==='rad'))alertScavs(x,y,500);
}
function updThrow(dt,spec){ /* spec=관전: 화면에 보이는 것만 진행 */
  var i,j;
  if(R.sh&&R.sh.navT>0){R.sh.navT-=dt;if(R.sh.navT<=0)wallDirty=true}
  if(wallDirty){wallDirty=false;if(NAV)navBuild();buildMiniStatic()}
  if(NAV&&NAV.n!==solids.length&&!(R.clock-NAV.at<.5))navBuild();
  if(!spec){
    if(thrCdT>0)thrCdT-=dt;
    updDrones(dt);updScouts(dt);updCombat(dt);
    if(P.flashT>0)P.flashT-=dt;
    if(P.blindT>0)P.blindT-=dt;
    if(P.frostT>0)P.frostT-=dt;
  }else P.flashT=P.frostT=P.blindT=0;
  for(i=thrown.length-1;i>=0;i--){var g=thrown[i];g.t+=dt;var k=clamp(g.t/g.dur,0,1);
    if(g.pts&&g.pts.length>4){var tp=thrPathAt(g.pts,g.len,g.len*k);g.x=tp[0];g.y=tp[1];g.h=Math.sin(tp[3]*Math.PI)*(tp[2]?10:26);if(tp[2]>g.seg){g.seg=tp[2];spark(g.x,g.y,'#c9c2a8',4);sfxTick(700,.05,.05,'square')}}
    else{g.x=g.sx+(g.tx-g.sx)*k;g.y=g.sy+(g.ty-g.sy)*k}
    if(g.t>=g.dur){thrown.splice(i,1);if(!g.vis&&!spec)landThr(g)}}
  for(i=clusQ.length-1;i>=0;i--){var cq=clusQ[i];cq.t+=dt;if(cq.t>=cq.dur){clusQ.splice(i,1);if(!cq.vis&&!spec){clusBoom(cq.x,cq.y,cq.gen,cq.T);if(state!=='raid')return}}}
  for(i=covW.length-1;i>=0;i--){var cw=covW[i];cw.t+=dt;
    if(cw.t>=cw.life){solids=solids.filter(function(q){return cw.rects.indexOf(q)<0});cw.rects.forEach(function(r){spark(r.x+r.w/2,r.y+r.h/2,'#b9a58f',8)});covW.splice(i,1)}}
  if(!spec)for(j=0;j<scavs.length;j++){var s0=scavs[j];if(s0.dead||!(s0.toxT>0))continue;
    s0.toxT-=dt;s0.toxA=(s0.toxA||0)+dt;
    if(s0.toxA>=.5){s0.toxA=0;var ld=s0.toxD||8;s0.hp-=ld;s0.hpShow=2;addFloater(s0.x,s0.y-18,'-'+ld,s0.toxC||'#b4e04a');if(s0.hp<=0)killScav(s0)}}
  for(i=thrZ.length-1;i>=0;i--){
    var z=thrZ[i];z.t+=dt;z.tick-=dt;
    if(z.t>=z.dur){thrZ.splice(i,1);continue}
    var T=THR[z.id],doTick=false;
    if(z.tick<=0){z.tick=.5;doTick=true}
    for(j=0;j<scavs.length&&!z.rem&&!spec;j++){var s=scavs[j];if(s.dead)continue;
      if(dist(z.x,z.y,s.x,s.y)>=z.r)continue;
      if(z.kind==='frost'){s.frostT=.7;if(doTick&&T.dps){var fd=Math.round(T.dps*.5);s.hp-=fd;s.hpShow=2;addFloater(s.x,s.y-18,'-'+fd,'#9ad0e8');if(s.hp<=0)killScav(s)}}
      else if((z.kind==='gas'||z.kind==='rad')&&doTick){
        s.toxT=3.5;s.toxD=Math.round(T.dps*.3);s.toxC=z.kind==='gas'?'#b4e04a':'#5fe0c0';
        var dm=Math.round(T.dps*.5);s.hp-=dm;s.hpShow=2;addFloater(s.x,s.y-18,'-'+dm,'#'+(z.kind==='gas'?'b4e04a':'5fe0c0'));
        if(s.state==='patrol'){s.state='search';s.target={x:z.x+rnd(-200,200),y:z.y+rnd(-200,200)};s.searchT=0}
        if(s.hp<=0){killScav(s)}}
    }
    var rel=mpRel(z.by);
    if(!spec&&dist(z.x,z.y,P.x,P.y)<z.r&&(z.kind==='heal'?rel!=='foe':rel!=='mate')&&!(mpOn()&&P.downed)){
      if(z.kind==='frost')P.frostT=.7;
      else if(z.kind==='heal'){
        if(!P.downed){
          if(P.hp<P.maxhp)P.hp=Math.min(P.maxhp,P.hp+T.hps*dt);
          if(P.burn>0)P.burn=Math.max(0,P.burn-dt*4);
          if((P.tox||0)>0)P.tox=Math.max(0,P.tox-dt*2);
          if(doTick&&P.hp<P.maxhp)addFloater(P.x,P.y-22,'+'+Math.round(T.hps*.5),'#79e08a');
        }
      }
      else if(z.kind==='gas'||z.kind==='rad'){ /* v288: 맵의 진짜 독가스(updGas)·방사능(updRad) 시스템으로 처리 */
        if(z.kind==='gas')P.zGas=true;else P.zRad=true;
        if(rel==='foe'){R.mpHitBy=z.by;R.mpHitT=R.clock}
      }
    }
  }
}
function drawThrow(now,vx,vy,vw,vh){
  var i,g;
  for(i=0;i<thrZ.length;i++){var z=thrZ[i];if(z.x+z.r<vx||z.x-z.r>vx+vw||z.y+z.r<vy||z.y-z.r>vy+vh)continue;
    var fade=clamp(Math.min((z.t+.25)/.6,(z.dur-z.t)/1.5),0,1);
    if(z.kind==='gas')drawGasCloud({x:z.x,y:z.y,r:z.r*(.55+.45*fade),ph:z.ph},now);else drawCloud(z,now,fade);
    if(z.kind==='rad'){var rp=.5+.5*Math.sin(now*4+z.ph);ctx.globalAlpha=.25*fade;ctx.strokeStyle='#5fe0c0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(z.x,z.y,z.r*(.7+.3*rp),0,TAU);ctx.stroke();ctx.globalAlpha=fade;ctx.fillStyle='#e8c23a';ctx.beginPath();ctx.arc(z.x,z.y,12,0,TAU);ctx.fill();ctx.fillStyle='#1b1a10';for(var rk=0;rk<3;rk++){var ra=-Math.PI/2+rk*TAU/3+now*.8;ctx.beginPath();ctx.moveTo(z.x,z.y);ctx.arc(z.x,z.y,9,ra-.52,ra+.52);ctx.closePath();ctx.fill()}ctx.globalAlpha=1}
    if(z.kind==='heal'){ctx.fillStyle='rgba(210,255,225,'+(.6*fade)+')';ctx.font='900 18px sans-serif';ctx.textAlign='center';for(var hq=0;hq<7;hq++){var ha=hq*.9+z.ph,hd=z.r*(.2+.55*((hq*37)%10)/10),hy2=z.y+Math.sin(ha)*hd-((now*18+hq*23)%30);ctx.fillText('+',z.x+Math.cos(ha)*hd,hy2)}}
  }
  for(i=0;i<covW.length;i++){var cw=covW[i],rem=cw.life-cw.t,cal=rem<4?(.45+.55*Math.abs(Math.sin(now*9))):1;
    for(var ci=0;ci<cw.rects.length;ci++){var cr=cw.rects[ci];
      if(cr.x>vx+vw||cr.x+cr.w<vx||cr.y>vy+vh||cr.y+cr.h<vy)continue;
      ctx.save();ctx.globalAlpha=cal;ctx.beginPath();ctx.rect(cr.x,cr.y,cr.w,cr.h);ctx.clip();
      ctx.strokeStyle='rgba(255,226,200,.6)';ctx.lineWidth=5;ctx.beginPath();
      for(var sx2=cr.x-cr.h;sx2<cr.x+cr.w;sx2+=14){ctx.moveTo(sx2,cr.y+cr.h);ctx.lineTo(sx2+cr.h,cr.y)}
      ctx.stroke();ctx.restore()}}
  for(i=0;i<thrown.length;i++){g=thrown[i];var kk=g.t/g.dur,h=g.h!=null?g.h:Math.sin(kk*Math.PI)*26;
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(g.x,g.y,6,3,0,0,TAU);ctx.fill();
    ctx.fillStyle='#'+({tGas:'9fd03a',tRad:'40d8b0',tFrost:'8fd0f0',tFlash:'f2f2f2',tSmoke:'9aa1a6',tCover:'ff5a3a',tHeal:'5fe08a',tHealX:'3fe0c0',tDrone:'ffffff',tDroneX:'ffe08a',tCluster:'ff9a3c',tClusterX:'ff6a28'})[g.id]||'ffc060';ctx.beginPath();ctx.arc(g.x,g.y-h,5,0,TAU);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.stroke();gloss(g.x,g.y-h,5)}
}
function drawClus(now){
  for(var i=0;i<clusQ.length;i++){var q=clusQ[i],k=clamp(q.t/q.dur,0,1),px=q.sx+(q.x-q.sx)*k,py=q.sy+(q.y-q.sy)*k,h=Math.sin(k*Math.PI)*16,bl=.5+.5*Math.sin(now*30+i);
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(px,py,4,2,0,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,'+(120+bl*100|0)+',60,1)';ctx.beginPath();ctx.arc(px,py-h,4,0,TAU);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.stroke()}
}
function updEnv(dt){
  var z=R.bliz,al=R.alarm,i;
  if(R.map.snow){
    if(!z.on&&R.clock>=z.next){z.on=true;z.end=R.clock+25;toast('눈보라 접근 · 시야 급감 / 소음·발각 거리도 감소','#9ad0e8')}
    else if(z.on&&R.clock>=z.end){z.on=false;z.next+=90;toast('눈보라가 잦아듭니다','#9ad0e8')}
    z.k=clamp(z.k+(z.on?1:-1)*dt/2.5,0,1);
    VIS_R=VIS_BASE-370*z.k;R.bz=1-.4*z.k;R.bk=1-.3*z.k;
    if(R.lake&&R.drums)updSnow(dt);
    if(R.aval&&P.temp!=null&&state==='raid')updAval(dt);
  }
  var cwS=curW(),wdS=cwS&&P.cur<3?WEAP[cwS.id]:null,smT=1;
  if(wdS&&!wdS.auto&&!wdS.sec&&wdS.range>=1200)smT=1.25+.65*clamp((wdS.range-1200)/1200,0,1);
  P.scopeM=(P.scopeM||1)+(smT-(P.scopeM||1))*Math.min(1,dt*4);
  VIS_R=(VIS_BASE-(R.map.snow?370*z.k:0))*(P.visT>0?P.visM:1)*P.scopeM;
  if(al.t>0){al.t-=dt;if(al.t<=0){al.t=0;al.cd=20;toast('경보가 해제되었습니다','#79b665')}}
  else if(al.cd>0)al.cd-=dt;
  for(i=0;i<alarms.length;i++){var a=alarms[i];if(a.used)continue;
    if(dist(P.x,P.y,a.x,a.y)<a.r){a.used=true;triggerAlarm(a.x,a.y,'경보기를 건드렸습니다')}}
  if(R.lab)for(i=0;i<R.lab.gens.length;i++){var lg=R.lab.gens[i];if(lg.on&&lg.noiseT>0){lg.noiseT-=dt;lg.nt-=dt;if(lg.nt<=0){lg.nt=3;alertScavs(lg.x,lg.y,1200)}}}
  updMines(dt);updBarr(dt);if(R.map.port)updPort(dt);if(R.tur)updTurrets(dt);
  updGas(dt);if(R.rx)updReactor(dt);if(R.drm)updDrums(dt);
  updRad(dt);
  updBank(dt);if(R.hosp)updHosp(dt);
  if(R.fac)updFactory(dt);
  if(R.alt)updAlt(dt);
}
function drawEnvFx(now){
  if(R.lake&&P.temp<50&&!R.spec){ /* 추위: 화면 가장자리에 서리 */
    var fa=(50-P.temp)/50,gr=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.3,CW/2,CH/2,Math.hypot(CW,CH)/2);
    ctx.save();gr.addColorStop(0,'rgba(190,225,255,0)');gr.addColorStop(1,'rgba(190,225,255,'+(.75*fa)+')');ctx.fillStyle=gr;ctx.fillRect(0,0,CW,CH);ctx.restore()}
  var k=R.bliz.k,i;
  if(k>.01){
    ctx.fillStyle='rgba(214,226,236,'+(.16*k)+')';ctx.fillRect(0,0,CW,CH);
    ctx.strokeStyle='rgba(240,246,250,'+(.55*k)+')';ctx.lineWidth=1.4;ctx.beginPath();
    var n=Math.round(140*k);
    for(i=0;i<n;i++){
      var sp=120+((i*37)%5)*40,x=((i*173.3+now*sp*1.2)%(CW+120))-60,y=((i*91.7+now*sp*.6)%(CH+60));
      ctx.moveTo(x,y);ctx.lineTo(x-18-(i%3)*6,y-6);
    }
    ctx.stroke();
  }
  if(P.inGas&&!(P.filtT>0)){ctx.fillStyle='rgba(120,170,40,'+(.1+.05*Math.sin(now*4))+')';ctx.fillRect(0,0,CW,CH)}
  if((P.rad||0)>3){ctx.fillStyle='rgba(95,224,192,'+(.03+.11*P.rad/100)+')';ctx.fillRect(0,0,CW,CH)}
  if(R.port&&R.spot>.05){ctx.fillStyle='rgba(255,230,160,'+(.14*Math.min(1,R.spot/.5))+')';ctx.fillRect(0,0,CW,CH)}if(R.alarm.t>0){var pl=.5+.5*Math.sin(now*6);ctx.fillStyle='rgba(224,83,63,'+(.05+.07*pl)+')';ctx.fillRect(0,0,CW,CH)}
}
function inGas(x,y,m){for(var i=0;i<gasZ.length;i++){var z=gasZ[i];if(z.rect){if(x>z.x-m&&x<z.x+z.w+m&&y>z.y-m&&y<z.y+z.h+m)return true;continue}if(dist(x,y,z.x,z.y)<z.r*.92+m)return true}return false}
function rebuildBoost(c){
  var tier=c.tier||1,n=tier===1?ri(1,3):tier===2?ri(2,4):ri(3,5),items=[],i;
  rollBoost=true;
  for(i=0;i<n;i++)items.push(genItem(rollRarity(tier),true));
  if(tier>=2&&Math.random()<(tier===3?.6:.3)){var rx=rollRarity(3);if(rx>=4)items.push({k:'val',name:pick(VALS[rx]),r:rx,v:Math.round(VAL_PRICE[rx]*rnd(.85,1.2)),n:1})}
  if(tier===3)rollR7(items);
  rollBoost=false;c.items=items;c.gas=true;
}
/* 독가스: 방어구를 무시하고 초당 4 피해. 벗어나도 누적된 중독이 잠시 초당 2 피해 (제독제로 해제, 정화 필터는 90초 면역) */
var GG_K=3,GR_LV=5; /* v288: 수류탄 독가스 3배 강도 · 방사 수류탄 피폭 5배 속도 */
function updGas(dt){
  var zg=!!P.zGas;P.zGas=false;
  if(!gasZ.length&&!zg&&!((P.tox||0)>0)){R.gasRan=false;return}
  R.gasRan=true;
  var ing=inGas(P.x,P.y,0)||zg,gk=zg?GG_K:1;
  if(P.filtT>0){P.filtT-=dt;if(P.filtT<=0){P.filtT=0;toast('정화 필터 효과 종료','#e8a33a')}}
  var prot=P.filtT>0;
  if(ing&&!prot)P.tox=Math.min(20,(P.tox||0)+dt*2*gk);
  else if((P.tox||0)>0)P.tox=Math.max(0,P.tox-dt);
  if(ing!==!!P.inGas){P.inGas=ing;if(ing)toast(prot?'독가스 지대 · 정화 필터 작동 중':'독가스 지대 진입! 방어구 무시 지속 피해','#b9d94a')}
  var dps=(ing&&!prot)?4*gk:((P.tox||0)>0?2:0);
  if(dps>0){
    P.gasT=(P.gasT||0)+dt;
    if(P.gasT>=.5&&!P.downed){P.gasT=0;var d=dps*.5;P.hp-=d;P.hurt=Math.max(P.hurt,.25);addFloater(P.x,P.y-20,'-'+d,'#b9d94a');if(P.hp<=0){P.hp=0;endRaid('gas')}}
  }
}

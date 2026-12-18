'use strict';
/* ===== v131: 멀티플레이 2단계 — 다른 플레이어 위치·조준·사격·피격·칼·사망·킬 로그·탈출 알림·관전 =====
   총알: 쏜 사람이 탄 정보를 보내면 모든 화면에 같은 탄을 그린다. 피해: 맞은 사람 기기가 기존 방어구 계산(hurtPlayer)으로 처리하고 쏜 사람에게 알린다.
   다른 플레이어는 스캐브와 같은 시야 규칙(벽·연막·어둠)을 따른다. */
(function(){
var RPL={},order=[],me='',sendT=0,specIx=-1,feed=[];
var COLS=['#5fa8e0','#e0b85f','#b07fe0','#5fe0a8','#e07f9f','#9fe05f','#e0905f','#5fd0e0','#d0e05f','#a0a0e0'];
function out(o){try{if(MPG.out)MPG.out(o)}catch(e){}}
function nm(id){return id===me?'나':(RPL[id]?RPL[id].name:'???')}
function addFeed(t,c){feed.push({t:t,c:c||'#e4e1d3',ts:performance.now()});if(feed.length>6)feed.shift();drawFeed()}
function drawFeed(){
  var el=document.getElementById('mpFeed');
  if(!el){el=document.createElement('div');el.id='mpFeed';el.style.cssText='position:fixed;right:10px;top:54px;z-index:8000;pointer-events:none;font:700 12px "Noto Sans KR",sans-serif;text-align:right';document.body.appendChild(el)}
  var now=performance.now();feed=feed.filter(function(f){return now-f.ts<12000});
  el.innerHTML=feed.map(function(f){return '<div style="background:rgba(10,12,10,.72);border:1px solid #2c332a;padding:3px 8px;margin-top:3px;display:inline-block;clear:both;float:right;color:'+f.c+'">'+f.t.replace(/[<>&]/g,'')+'</div>'}).join('');
  el.hidden=!feed.length;
}
setInterval(function(){if(feed.length)drawFeed()},1000);
function specBar(){
  var el=document.getElementById('mpSpec');
  if(!R||!R.spec){if(el)el.remove();return}
  var r=RPL[R.spec];
  if(!el){el=document.createElement('div');el.id='mpSpec';el.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9500;background:rgba(16,19,15,.9);border:1px solid #4a5246;padding:8px 10px;display:flex;gap:8px;align-items:center;font:700 13px "Noto Sans KR",sans-serif;color:#e4e1d3';document.body.appendChild(el)}
  el.innerHTML='<span>👁 관전 중: <b style="color:'+(r?r.col:'#fff')+'">'+(r?r.name.replace(/[<>&]/g,''):'')+'</b></span><button type="button" id="mpSpN" style="font:700 12px \'Noto Sans KR\',sans-serif;padding:6px 10px;background:#1d231c;color:#cfe3c4;border:1px solid #4a5246;cursor:pointer">다음 ▶</button><button type="button" id="mpSpR" style="font:700 12px \'Noto Sans KR\',sans-serif;padding:6px 10px;background:#79b665;color:#10130f;border:1px solid #79b665;cursor:pointer">결과 화면</button>';
  document.getElementById('mpSpN').onclick=function(){specNext(1)};
  document.getElementById('mpSpR').onclick=function(){specStop()};
}
function aliveList(){return order.map(function(id){return RPL[id]}).filter(function(r){return r&&r.seen&&!r.dead&&!r.gone&&!r.drop})}
function specNext(step){
  var l=aliveList();if(!l.length){specStop();return}
  var cur=l.map(function(r){return r.id}).indexOf(R.spec);specIx=(cur+(step||1)+l.length)%l.length;if(cur<0)specIx=0;
  R.spec=l[specIx].id;specBar();
}
function specStart(){
  if(!aliveList().length){addFeed('관전할 플레이어가 없습니다','#e8a33a');return}
  R.spec=null;specNext(1);document.getElementById('result').hidden=true;
}
function specStop(){if(R)R.spec=null;specBar();var rs=document.getElementById('result');if(rs&&state==='result')rs.hidden=false}
function sendState(){
  if(!R||!R.mpAll||!P||state!=='raid')return;lastSend=performance.now();
  var w=curW(),wl=P.cur===3||!w?10:WEAP[w.id].len;
  out({t:'s',id:me,x:Math.round(P.x),y:Math.round(P.y),a:Math.round(P.ang*100)/100,w:wl,h:P.eq.helmet?RC[P.eq.helmet.c]:'#d8b894',k:P.knifeAnim>0?1:0,sn:P.sneak?1:0,sp:P.sprint?1:0,nz:P.noise,v:Math.round(P.spd),hp:Math.round(P.hp),dn:P.downed?Math.ceil(P.downT):0,dr:droneList()});
}
var lastSend=0;
/* v257: 내 드론 [종류, x, y, 방향] — 0 치료 · 1 정화 치료 · 2 전투 · 3 감시 · 4 지뢰 살포 */
function droneList(){
  var l=[];
  drones.forEach(function(d){l.push([d.cure?1:0,Math.round(d.x),Math.round(d.y)])});
  cdrones.forEach(function(d){l.push([2,Math.round(d.x),Math.round(d.y),Math.round(d.ang*100)/100])});
  scouts.forEach(function(d){l.push([d.bomb?4:3,Math.round(d.x),Math.round(d.y),0,d.load||0])});
  return l;
}
function droneRecv(r,l){
  var old=r.drn||[];
  r.drn=(l||[]).map(function(a,i){var o=old[i]&&old[i].k===a[0]?old[i]:{k:a[0],x:a[1],y:a[2],ph:i*2};o.tx=a[1];o.ty=a[2];o.ang=a[3]||0;o.load=a[4]||0;return o});
}
function drawRemDrones(c,r,now){
  (r.drn||[]).forEach(function(d){
    if(R.spec!==r.id&&!mate(r)&&!canSee(d.x,d.y))return;
    var K=d.k===2?{body:'#c9632f',lens:'#ff5a3a',led:'#ff8a3a',gun:19,s:1.15,rpm:44}:d.k===4?{body:'#c97a3c',lens:'#ffd08a',led:'#ff8a3a',load:d.load,s:1.05}:d.k===3?{body:'#9fb4bc',lens:'#59c8e8',led:'#6cf08c'}:{body:d.k?'#e9f3ee':'#dfeae6',cross:'#e0533f',led:'#6cf08c',arm:'#3a4a44',s:d.k?1.15:1};
    drawDroneBody(d.x,d.y,d.k===2?d.ang:droneAng(d,now),d.ph,now,K);
    c.fillStyle=r.col;c.beginPath();c.arc(d.x,d.y-19,3,0,TAU);c.fill();
  });
}
/* 탭이 뒤로 가면 화면 갱신(requestAnimationFrame)이 멈춰 위치를 못 보낸다 → 타이머로도 보낸다 */
setInterval(function(){if(performance.now()-lastSend>250)sendState()},200);
/* 접속 현황판: 다른 플레이어마다 마지막 신호가 언제 왔는지(연결 문제인지 시야 문제인지 구분용) */
function roster(){
  var el=document.getElementById('mpRoster');
  if(!R||!R.mpAll||!order.length||(state!=='raid'&&!R.spec)||!paused){if(el)el.hidden=true;return} /* v206: ESC 일시정지 메뉴에서만 표시 */
  if(!el){el=document.createElement('div');el.id='mpRoster';el.style.cssText='position:fixed;left:10px;top:54px;z-index:8000;pointer-events:none;font:700 11px "Noto Sans KR",sans-serif;background:rgba(10,12,10,.72);border:1px solid #2c332a;padding:5px 8px;color:#cfd3c0;line-height:1.6';document.body.appendChild(el)}
  var now=performance.now();
  el.innerHTML='<div style="color:#9aa293">플레이어</div>'+order.map(function(id){var r=RPL[id],age=r.last?(now-r.last)/1000:null,st;
    if(r.dead)st='<span style="color:#e0533f">사망</span>';else if(r.drop)st='<span style="color:#e0533f">연결 끊김</span>';else if(r.gone)st='<span style="color:#79b665">'+(r.ext?'탈출':'나감')+'</span>';
    else if(age==null)st='<span style="color:#e0533f">신호 없음</span>';else if(age>3)st='<span style="color:#e8a33a">신호 '+Math.round(age)+'초 전</span>';
    else st='<span style="color:#79b665">연결됨</span>'+(canSee(r.x,r.y)?' · 보임':' · 시야 밖');
    return '<div><b style="color:'+r.col+'">'+r.name.replace(/[<>&]/g,'')+'</b> '+(mate(r)?'<span style="color:#9fe08a">[우리 팀]</span> ':'')+st+'</div>'}).join('');
  el.hidden=false;
}
setInterval(roster,500);
function lerpAll(dt){
  var k=1-Math.exp(-dt*14);
  order.forEach(function(id){var r=RPL[id];if(!r||!r.seen)return;
    r.x+=(r.tx-r.x)*k;r.y+=(r.ty-r.y)*k;(r.drn||[]).forEach(function(d){d.x+=(d.tx-d.x)*k;d.y+=(d.ty-d.y)*k});var da=Math.atan2(Math.sin(r.ta-r.ang),Math.cos(r.ta-r.ang));r.ang+=da*k;
    if(r.fl>0)r.fl-=dt;if(r.kt>0)r.kt-=dt});
}
/* ===== v181: 멀티 상자 동기화 — 방장 기기의 내용물이 기준.
   대상: 출격할 때부터 있던 일반 상자. 시체·바닥에 버린 물건·레이드 중 생긴 내용물(은행 금고 등)은 아직 각자 따로.
   메시지: cs(방장→전원 처음 내용) · cq(가져가기 요청) · cd(가져감 확정) · cn(이미 없음) · cp(되돌려 넣기 요청) · ca(넣기 확정) */
var BOX={},BHOST=false,BSEQ=0,PEND={};
function bkey(c){return Math.round(c.x)+','+Math.round(c.y)}
function bplain(c){return !c.gen&&!c.lock&&!c.sw&&!c.corpse&&!c.ground&&Array.isArray(c.items)}
function bcopy(it){var o=JSON.parse(JSON.stringify(it));delete o._u;return o}
/* 바닥에 버린 물건 공유. 방장이 내용물을 확정한다
   메시지: cg(참가자→방장 '여기에 버렸다') · ch(방장→전원 '바닥에 놓였다'). 줍기는 일반 상자와 같은 cq/cd */
var GSEQ=0;
function gpile(k,x,y){return BOX[k]||(BOX[k]={ground:true,name:'떨어진 물건',x:x,y:y,w:22,h:22,items:[],tier:0,bk:k})}
/* 빈 더미는 화면에서만 치운다. 가방이 차서 되돌려 놓는 경우가 있어 BOX에는 남긴다 */
function gsync(c){
  var i=conts.indexOf(c);
  if(c.items.length){if(i<0)conts.push(c);return}
  if(i>=0)conts.splice(i,1);
  if(lootC===c){closeLoot();if(!$('inv').hidden)renderInv()}
}
function gput(k,x,y,it){
  var c=gpile(k,x,y);it._u=++BSEQ;c.items.push(it);
  out({t:'ch',id:me,k:k,x:c.x,y:c.y,it:it});bshow(c);
}
function gdrop(g,item,x,y){
  var it=bcopy(item);if(it.start)it.so=me;
  var k=g&&g.bk?g.bk:'gd:'+me+':'+(++GSEQ);if(g&&g.bk){x=g.x;y=g.y}
  if(BHOST){gput(k,x,y,it);return}
  var c=gpile(k,x,y);if(conts.indexOf(c)<0)conts.push(c); /* 방장 답이 오기 전 연달아 버려도 한 더미에 모은다 */
  out({t:'cg',id:me,k:k,x:x,y:y,it:it});
}
function bshow(c){if(c.ground)gsync(c);if(state!=='raid')return;if(lootC===c)renderLoot();if(!$('inv').hidden)renderInv()}
function bfind(c,u){for(var i=0;i<c.items.length;i++)if(c.items[i]._u===u)return i;return -1}
function boxInit(isHost){
  BOX={};PEND={};BSEQ=0;BHOST=!!isHost;scavBind();if(!BHOST)return;
  var batch=[];
  conts.forEach(function(c){if(!bplain(c))return;var k=bkey(c);if(BOX[k])return;
    c.items.forEach(function(it){it._u=++BSEQ});c.bk=k;BOX[k]=c;batch.push([k,c.items]);
    if(batch.length>=12){out({t:'cs',id:me,l:batch});batch=[]}});
  if(batch.length)out({t:'cs',id:me,l:batch});
}
function boxPut(k,item){
  var c=BOX[k];if(!c)return;var it=bcopy(item);if(!(it.n>0))it.n=1;
  if(c.ground&&it.start&&!it.so)it.so=me;
  if(!BHOST){out({t:'cp',id:me,k:k,it:it});return}
  it._u=++BSEQ;c.items.push(it);out({t:'ca',id:me,k:k,it:it});bshow(c);
}
/* v193: 플레이어 시체 — 죽은 사람이 들고 있던 장비 전부. 방장이 확정해 전원에게 같은 상자로 만든다(복제 방지) */
var WHO={};
function plLoot(){
  var l=[];
  ['helmet','armor','pack','rig'].forEach(function(t){if(P.eq[t])l.push(gearItem(t,P.eq[t]))});
  for(var i=0;i<3;i++)if(P.w[i])l.push({k:'weapon',w:P.w[i],r:WEAP[P.w[i].id].rar,n:1});
  l=l.concat(P.inv);
  Object.keys(P.ga||{}).forEach(function(c){var g=P.ga[c],left=g.n;while(left>0){var q=Math.min(60,left);l.push({k:'ammo',cal:c,c:g.c,n:q});left-=q}});
  MEDNAMES.forEach(function(m){if(P.pouch&&P.pouch[m]>0)l.push({k:'med',id:m,n:P.pouch[m]})});
  return l.map(function(it){var o=bcopy(it);delete o.uid;delete o.start;if(o.w)delete o.w.uid;return o}).sort(function(a,b){return itemValue(b)-itemValue(a)});
}
function corpseAdd(m){
  if(BOX[m.k])return;
  var w=WHO[m.who]||{name:'플레이어',col:'#a0a0e0'};
  var c={corpse:true,pc:w.col,name:w.name+' 시체',x:m.x,y:m.y,w:30,h:22,tier:0,items:m.items,ang:m.ang||0,bk:m.k};
  BOX[m.k]=c;if(R&&R.mpAll)conts.push(c);
}
function corpseMake(who,x,y,ang,loot){
  if(!BHOST||BOX['pc:'+who]||!Array.isArray(loot))return;
  var items=loot.map(function(it){var o=bcopy(it);o._u=++BSEQ;return o}),m={t:'cc',id:me,k:'pc:'+who,who:who,x:x,y:y,ang:ang,items:items};
  out(m);corpseAdd(JSON.parse(JSON.stringify(m)));
}
/* v194: 레이드 중에 생기는 상자(은행 금고·크레인 화물·유물 상자)도 공유. 방장에게 처음 도착한 내용물이 모두의 기준
   메시지: co(참가자→방장 '이 상자가 생겼다') · cl(방장→전원 확정 내용). 아직 상자가 안 생긴 기기는 내용만 보관해 둔다 */
function boxLate(k,c){
  if(!R||!R.mpAll)return;
  var h=BOX[k];c.bk=k;BOX[k]=c;
  if(h){c.items=h.items;return}
  if(BHOST){c.items.forEach(function(it){it._u=++BSEQ});out({t:'cl',id:me,k:k,items:c.items});return}
  var mine=c.items;c.items=[];out({t:'co',id:me,k:k,items:mine});
}
function boxLateRecv(o){
  var h=BOX[o.k];
  if(o.t==='co'){if(!BHOST)return;
    if(!h){if(!Array.isArray(o.items))return;h=BOX[o.k]={bk:o.k,items:o.items.map(function(it){var x=bcopy(it);x._u=++BSEQ;return x})}}
    out({t:'cl',id:me,k:o.k,items:h.items});return}
  if(BHOST)return;
  if(!h)h=BOX[o.k]={bk:o.k,items:[]};
  h.items.length=0;o.items.forEach(function(it){h.items.push(it)});bshow(h);
}
/* v196: 스캐브 사망·시체 공유. 출격 때부터 있던 스캐브가 대상. 방장에게 처음 도착한 사망의 시체가 모두의 기준(복제 방지)
   메시지: cy(참가자→방장 '이 스캐브를 잡았다') · cz(방장→전원 확정 시체). 증원·수호자 등 레이드 중에 생긴 스캐브는 각자 따로 */
var SC={};
function scavBind(){SC={};scavs.concat((R&&R.pool)||[]).forEach(function(s,i){if(s.dummy)return;s.sk=i;SC[i]=s})}
function scavPack(c){return {x:c.x,y:c.y,ang:c.ang,name:c.name,sp:c.sp,spc:c.spc,items:c.items}}
function scavBox(k,m){return {corpse:true,name:m.name,x:m.x,y:m.y,w:30,h:22,tier:0,items:m.items,ang:m.ang,sp:m.sp,spc:m.spc,bk:k}}
/* 다른 기기에서 잡힌 스캐브를 내 화면에서도 쓰러뜨리고 같은 시체를 놓는다 */
function scavFall(sk,k,m){
  var s=SC[sk],c=BOX[k]=scavBox(k,m);if(!s||!R||!R.mpAll)return;
  if(!s.dead){s.dead=true;if(decals.length<90)decals.push({x:m.x,y:m.y,r:18});if(s.captain&&zOn()&&zAuth()===me&&state==='raid')triggerAlarm(m.x,m.y,'경비대장이 쓰러졌습니다')}
  s.x=m.x;s.y=m.y;
  conts.push(c);
}
function scavDied(s,c){
  if(s.sk==null||SC[s.sk]!==s)return;
  var k='sc:'+s.sk,h=BOX[k];c.bk=k;
  if(h){ /* 이미 확정된 시체가 있으면 방금 만든 것은 버린다 */
    var i=conts.indexOf(c);if(i>=0)conts.splice(i,1);return}
  BOX[k]=c;
  if(BHOST){c.items=c.items.map(function(it){var o=bcopy(it);o._u=++BSEQ;return o});out({t:'cz',id:me,k:k,sk:s.sk,c:scavPack(c)});return}
  var m=scavPack(c);m.items=m.items.map(bcopy);c.items=[];out({t:'cy',id:me,k:k,sk:s.sk,c:m});
}
function scavRecv(o){
  var h=BOX[o.k];
  if(o.t==='cy'){if(!BHOST||!SC[o.sk]||!o.c||!Array.isArray(o.c.items))return;
    if(!h){var m=o.c;m.items=m.items.map(function(it){var x=bcopy(it);x._u=++BSEQ;return x});scavFall(o.sk,o.k,m);h=BOX[o.k]}
    out({t:'cz',id:me,k:o.k,sk:o.sk,c:scavPack(h)});return}
  if(BHOST)return;
  if(!h){scavFall(o.sk,o.k,o.c);return}
  h.x=o.c.x;h.y=o.c.y;h.ang=o.c.ang;h.items.length=0;o.c.items.forEach(function(it){h.items.push(it)});bshow(h);
}
/* ===== v197: 스캐브 위치·행동 공유 =====
   '대표 기기' 한 대가 출격 때부터 있던 스캐브의 AI를 계산하고 나머지는 받아서 그린다. 대표 = 참가 순서(방장 먼저)에서 아직 레이드 중인 첫 사람.
   메시지: z(바뀐 결정·가끔 위치) · zf(스캐브 사격) · zm(근접 타격) · zd(내가 준 피해→대표) · za(내가 낸 소음→대표)
   대표의 소식이 2초 넘게 끊기면(창을 내림 등) 각자 계산하다가 소식이 오면 다시 따라간다. 교도소(감방 문 상태가 각자 다름)·증원·수호자는 대상 아님 */
var ZORD=[],ZLAST=0,ZSEND=0,ZN=0,ZAL=0,ZWAS=false;
var ZST=['patrol','search','combat'];
function zOn(){return !!(R&&R.mpAll&&R.map&&ZORD.length>1)}
function zAuth(){for(var i=0;i<ZORD.length;i++){var id=ZORD[i];if(id===me){if(state==='raid'&&R&&!R.spec)return id}else{var r=RPL[id];if(r&&!r.dead&&!r.gone&&!r.drop)return id}}return null}
function zFollow(s){return s.sk!=null&&SC[s.sk]===s&&zOn()&&zAuth()!==me&&performance.now()-ZLAST<2000}
function zPos(id){var r=RPL[id];return r&&r.seen?{x:r.tx,y:r.ty}:null}
function zRemote(r){return {rid:r.id,x:r.tx,y:r.ty,sneak:!!r.sn,sprint:!!r.sp,noise:r.nz||40,spd:r.v||0}}
/* 스캐브가 노릴 사람: 보이는 사람 > 들리는 사람 > 가까운 사람. 지금 표적은 약간 우선 */
function zTarget(s){
  if(!zOn())return P;
  var best=null,bv=1e12;
  function look(t,id){var d=dist(s.x,s.y,t.x,t.y),v=d+5000;
    if(d<s.vis*1.15&&angDiff(Math.atan2(t.y-s.y,t.x-s.x),s.ang)<s.fov/2&&los(s.x,s.y,t.x,t.y))v=d;else if(d<(t.noise||40))v=d+1000;
    if(s.tid===id)v-=60;if(v<bv){bv=v;best=t}}
  if(state==='raid'&&!R.spec&&!P.downed)look(P,me);
  order.forEach(function(id){var r=RPL[id];if(r&&r.seen&&!r.dead&&!r.gone&&!r.drop&&!r.dn)look(zRemote(r),id)});
  if(!best)return P;s.tid=best.rid||me;return best;
}
function zShot(s,list){if(!zOn()||zAuth()!==me)return;
  out({t:'zf',id:me,k:s.sk,b:list.map(function(b){return [Math.round(b.x),Math.round(b.y),Math.round(b.vx),Math.round(b.vy),Math.round(b.dmg*10)/10,b.cls,Math.round(b.maxD),Math.round(b.rng||0),b.fall||0,b.fx||0,b.fac||0]})})}
function zMelee(to,d,a){out({t:'zm',id:me,to:to,d:Math.round(d),a:Math.round(a*100)/100})}
function zAlert(x,y,rad){if(!zOn()||state!=='raid'||zAuth()===me)return;var n=performance.now();if(n-ZAL<150&&rad<900)return;ZAL=n;out({t:'za',id:me,x:Math.round(x),y:Math.round(y),r:Math.round(rad)})}
/* 따라가는 기기에서 내 공격(총·칼·폭발·장판)이 깎은 체력과 상태이상을 대표에게 보낸다 */
function zFlush(s){
  if(s.dead||!s.wasF)return;
  var d=s.lhp-s.hp,st=s.stunT>s.bs?s.stunT:0,bn=s.burn>s.bb?s.burn:0,fr=s.frostT>s.bf?s.frostT:0;
  if(d>0||st||bn||fr)out({t:'zd',id:me,k:s.sk,d:Math.max(0,Math.round(d*10)/10),st:st,bn:bn,fr:fr});
  zBase(s);
}
function zBase(s){s.lhp=s.hp;s.bs=s.stunT||0;s.bb=s.burn||0;s.bf=s.frostT||0}
function zWho(id){if(id===me)return state==='raid'&&R&&!R.spec?P:null;var r=RPL[id];return r&&r.seen&&!r.dead&&!r.gone&&!r.drop?{x:r.tx,y:r.ty}:null}
/* 따라가는 기기: 대표의 결정(상태·표적·수색 지점)대로 걷는 동작은 직접 계산하고, 가끔 오는 위치로 어긋남을 바로잡는다 */
function zStep(s,dt){
  if(s.dead)return;
  if(!s.wasF){s.wasF=true;s.ex=s.ey=0;zBase(s)}else zFlush(s);
  if(s.hpShow>0)s.hpShow-=dt;if(s.flash>0)s.flash-=dt;if(s.sndT>0)s.sndT-=dt;
  if(s.cage&&s.cage.locked){s.spd=0;return}
  if(s.stunT>0){s.stunT=Math.max(0,s.stunT-dt);s.bs=s.stunT}if(s.burn>0){s.burn=Math.max(0,s.burn-dt);s.bb=s.burn}if(s.frostT>0){s.frostT=Math.max(0,s.frostT-dt);s.bf=s.frostT}
  var slow=s.frostT>0?.28:1,md=dt*slow;
  if(s.subj&&s.stunT<=0&&subjWatched(s)){ /* v284: 쳐다보는 중에도 대표와 같게 천천히 기어 온다 */
    var wt=s.tid?zWho(s.tid):null;if(!wt&&state==='raid'&&R&&!R.spec&&!P.downed)wt=P;
    var wdd=wt?dist(s.x,s.y,wt.x,wt.y):1e9;
    if(wt&&wdd>MEL_STAND&&wdd<700){s.ang=angToward(s.ang,Math.atan2(wt.y-s.y,wt.x-s.x),md*4);scavGo(s,wt.x,wt.y,SUBJ_CREEP,md)}else s.spd=0;
  }else if(s.stunT>0)s.spd=0;
  else if(s.state==='combat'){
    var t=s.fk!=null?SC[s.fk]:s.tid?zWho(s.tid):null;if(t&&t.dead)t=null;var see=t&&los(s.x,s.y,t.x,t.y),g=see?t:s.lastKnown;
    if(g){
      var d=dist(s.x,s.y,g.x,g.y),an=Math.atan2(g.y-s.y,g.x-s.x);s.ang=angToward(s.ang,an,md*(3.2+s.tier*.4));
      if(s.melee){if(d>MEL_STAND)scavGo(s,g.x,g.y,s.msp||170,md);else s.spd=0}
      else if(!see){if(d>30)scavGo(s,g.x,g.y,125,md);else s.spd=0}
      else{var pf=PREF[s.w.id]||380;if(d>pf+70)scavMove(s,g.x,g.y,125,md);else if(d<pf-90)scavMove(s,s.x*2-g.x,s.y*2-g.y,125,md);else s.spd=0}
    }else s.spd=0;
  }else if(s.state==='search'){
    var q=s.lastKnown||s.target;
    if(q&&dist(s.x,s.y,q.x,q.y)>46){s.ang=angToward(s.ang,Math.atan2(q.y-s.y,q.x-s.x),md*4);scavGo(s,q.x,q.y,s.subj?s.msp:105,md)}else{s.ang+=md*1.6;s.spd=0}
  }else if(!(s.route&&detStep(s,md)))s.spd=0;
  /* 위치 보정: 받은 오차를 부드럽게 나눠 적용 */
  if(s.ex||s.ey){var k=1-Math.exp(-dt*5),mx=s.ex*k,my=s.ey*k;s.x+=mx;s.y+=my;s.ex-=mx;s.ey-=my;if(Math.abs(s.ex)+Math.abs(s.ey)<1)s.ex=s.ey=0}
  s.stepT-=dt;if(s.spd>40&&s.stepT<=0){s.stepT=.4;scavSound(s,s.x,s.y,s.spd>110?420:s.spd>60?260:150,.5)}
}
/* 대표: 결정이 바뀐 스캐브는 바로(초당 10번 확인), 전투·수색 중인 스캐브의 위치는 0.6초마다 보낸다. 평온한 순찰은 보내지 않는다 */
/* 지금 노리는 대상이 다른 스캐브(경비↔죄수)면 그 번호 */
function zFoe(s){var t=s.tgv;return s.state==='combat'&&t&&t.faction&&t.sk!=null?t.sk:null}
function zSig(s){var lk=s.state==='search'&&s.lastKnown;return [s.state,s.state==='patrol'?'':s.tid,s.melee?1:0,s.stunT>0?1:0,s.burn>0?1:0,Math.round(s.hp),lk?Math.round(lk.x/80)+':'+Math.round(lk.y/80):'',zFoe(s),!s.route&&s.state==='patrol'?Math.round(s.x/50)+':'+Math.round(s.y/50):''].join('|')}
function zTick(dt){
  if(!zOn()||state!=='raid')return;
  var mine=zAuth()===me;
  if(mine&&!ZWAS){for(var q in SC){var c=SC[q];c.syn=false;c.wasF=false;c.zs=null;if(!c.target)c.target={x:c.x,y:c.y}}}
  ZWAS=mine;if(!mine)return;
  ZSEND-=dt;if(ZSEND>0)return;ZSEND=.1;ZN++;
  var fix=ZN%6===0,l=[];
  for(var k in SC){var s=SC[k];if(s.dead||s.res)continue;
    if(s.zs==null){s.zs=zSig(s);if(s.state==='patrol'&&s.hp>=s.maxhp)continue}
    else{var g=zSig(s);if(g===s.zs&&!(fix&&s.state!=='patrol'))continue;s.zs=g}
    var lk=s.lastKnown;
    l.push([s.sk,Math.round(s.x),Math.round(s.y),Math.round(s.ang*100)/100,Math.max(0,ZST.indexOf(s.state)),Math.round(s.hp*10)/10,Math.round((s.stunT||0)*10)/10,Math.round((s.burn||0)*10)/10,s.ammo|0,s.melee?1:0,lk?Math.round(lk.x):null,lk?Math.round(lk.y):null,s.state==='patrol'?null:s.tid||null,zFoe(s)]);
  }
  for(var i=0;i<l.length;i+=60)out({t:'z',id:me,l:l.slice(i,i+60)});
  if(!l.length&&ZN%5===0)out({t:'z',id:me,l:[]});
}
function zRecv(o,r){
  if(!zOn())return;
  var au=zAuth();
  if(o.t==='z'){if(o.id!==au)return;ZLAST=performance.now();
    o.l.forEach(function(a){var s=SC[a[0]];if(!s||s.dead||s.res)return;
      if(s.wasF)zFlush(s);else{s.wasF=true;s.ex=s.ey=0}
      var st=ZST[a[4]]||'patrol';if(st==='patrol'&&s.state!=='patrol')s.syn=false;
      s.state=st;s.hp=a[5];s.stunT=a[6];s.burn=a[7];s.ammo=a[8];s.melee=!!a[9];s.lastKnown=a[10]==null?null:{x:a[10],y:a[11]};s.target=s.lastKnown||{x:a[1],y:a[2]};s.tid=a[12];s.fk=a[13];
      s.exposed=false;s.aimT=0;
      var dx=a[1]-s.x,dy=a[2]-s.y;if(dx*dx+dy*dy>160*160){s.x=a[1];s.y=a[2];s.ex=s.ey=0;s.ang=a[3]}else{s.ex=dx;s.ey=dy;if(st!=='combat')s.ang=a[3]}
      zBase(s)});
    return}
  if(o.t==='zf'){if(o.id!==au||au===me)return;var s=SC[o.k];if(!s||s.dead||s.res)return;ZLAST=performance.now();
    (o.b||[]).forEach(function(q){bullets.push({x:q[0],y:q[1],vx:q[2],vy:q[3],dmg:q[4],cls:q[5],dist:0,maxD:q[6],rng:q[7],src:'s',fall:q[8],fx:q[9]||undefined,fac:q[10]||null,owner:s})});
    s.flash=.05;var w=WEAP[s.w.id],cq=(CAL[w.cal]&&CAL[w.cal].q)||1;try{sfxWeapon(s.w.id,clamp(.26*(1-dist(s.x,s.y,P.x,P.y)/1300),0,.26)*cq);scavSound(s,s.x,s.y,1500*cq,1)}catch(e){}
    return}
  if(o.t==='zm'){if(o.to!==me||state!=='raid'||R.spec||P.downed)return;P.scavHitT=R.clock;hurtPlayer(o.d,2,o.a,true);return}
  if(au!==me||state!=='raid')return;
  if(o.t==='za'){alertScavs(o.x,o.y,o.r);return}
  if(o.t==='zd'){var e=SC[o.k];if(!e||e.dead||e.res)return;
    var d=Math.max(0,+o.d||0);e.hp-=d;
    if(d){e.hpShow=2.5;spark(e.x,e.y,'#b8362a',4)}
    if(o.st)e.stunT=+o.st;if(o.bn)e.burn=+o.bn;if(o.fr)e.frostT=+o.fr;
    if(e.state!=='combat'&&r){e.state='combat';e.react=9;e.lostT=0;e.lastKnown={x:r.tx,y:r.ty};e.tid=r.id}
    if(e.hp<=0)killScav(e,'r')}
}
/* 방장이 확정한 물건을 실제로 내 가방에 넣는다. 못 넣는 몫은 상자에 되돌린다 */
function boxGot(k,item,swap){
  if(state!=='raid'||!P){boxPut(k,item);return}
  var it=bcopy(item);
  if(it.so){if(it.so!==me)delete it.start;delete it.so} /* 남이 가져간 내 출격 장비는 그 사람에겐 획득품 */
  /* v193: 다른 기기에서 온 고유번호는 내 보관함 번호와 겹칠 수 있어 새로 매긴다 */
  if(it.uid)it.uid=nid();if(it.w&&it.w.uid)it.w.uid=nid();
  var before=it.n,nm=itemInfo(it).name+(it.n>1?' ×'+it.n:'');
  if(lootAdd(it)){toast(nm+' 획득','#79b665');sfxTick(600,.04,.05,'triangle')}
  else{
    var low=-1,lv=1e12;
    if(swap)P.inv.forEach(function(x,i){if(x.start)return;var v=itemValue(x);if(v<lv){lv=v;low=i}});
    if(low>=0&&lv<itemValue(it)){
      var o=P.inv.splice(low,1)[0],on=itemInfo(o).name+(o.n>1?' ×'+o.n:'');boxPut(k,o);
      if(!lootAdd(it))boxPut(k,it);
      toast(on+' 버리고 '+nm+' 획득','#e8a33a');
    }else{boxPut(k,it);if(it.n===before)toast(swap?'가방이 가득 찼고 교체할 더 싼 물건이 없습니다':'가방이 가득 찼습니다','#e0533f')}
  }
  if(BOX[k])bshow(BOX[k]);
}
function boxTake(c,it,swap){
  var k=c.bk,u=it._u;if(PEND[u])return;
  if(BHOST){var i=bfind(c,u);if(i<0)return;c.items.splice(i,1);out({t:'cd',id:me,k:k,u:u,to:me});boxGot(k,it,swap);bshow(c);return}
  PEND[u]={swap:!!swap};out({t:'cq',id:me,k:k,u:u});
}
function boxRecv(o){
  if(o.t==='cy'||o.t==='cz'){scavRecv(o);return}
  if(o.t==='co'||o.t==='cl'){boxLateRecv(o);return}
  if(o.t==='cg'){if(BHOST&&o.it)gput(o.k,o.x,o.y,o.it);return}
  if(o.t==='ch'){if(!BHOST){var g=gpile(o.k,o.x,o.y);g.items.push(o.it);bshow(g)}return}
  if(o.t==='cc'){if(!BHOST)corpseAdd(o);return}
  if(o.t==='cs'){if(BHOST)return;
    var by={};conts.forEach(function(c){if(bplain(c))by[bkey(c)]=c});
    o.l.forEach(function(e){var c=by[e[0]];if(!c)return;c.items.length=0;e[1].forEach(function(it){c.items.push(it)});c.bk=e[0];BOX[e[0]]=c;bshow(c)});return}
  var c=BOX[o.k];if(!c)return;
  if(o.t==='cq'){if(!BHOST)return;var i=bfind(c,o.u);
    if(i<0){out({t:'cn',id:me,k:o.k,u:o.u,to:o.id});return}
    var it=c.items.splice(i,1)[0];out({t:'cd',id:me,k:o.k,u:o.u,to:o.id,it:it});bshow(c)}
  else if(o.t==='cp'){if(BHOST&&o.it)boxPut(o.k,o.it)}
  else if(BHOST)return;
  else if(o.t==='cd'){var j=bfind(c,o.u);if(j>=0)c.items.splice(j,1);
    if(o.to===me){var p=PEND[o.u];delete PEND[o.u];boxGot(o.k,o.it,p&&p.swap)}bshow(c)}
  else if(o.t==='cn'){if(o.to===me){delete PEND[o.u];toast('다른 플레이어가 먼저 가져갔습니다','#e8a33a')}}
  else if(o.t==='ca'){c.items.push(o.it);bshow(c)}
}
setInterval(function(){if(window.MPG)MPG.clock()},3000);
/* v190: 팀 판정. 팀 번호는 begin 때 받아 둔다 */
var TEAM={};
function mate(r){return !!r&&TEAM[me]!=null&&TEAM[r.id]===TEAM[me]}
window.MPG={
  same:function(a,b){a=a||me;b=b||me;return TEAM[a]!=null&&TEAM[a]===TEAM[b]},
  /* 협동 탈출: 살아서 남아 있는 팀원(나 포함) 중 이 탈출 지점 안에 있는 수 */
  team:function(z){var all=1,here=1;order.forEach(function(id){var r=RPL[id];if(!r||r.dead||r.gone||r.drop||!mate(r))return;all++;if(r.seen&&!r.dn&&dist(r.tx,r.ty,z.x,z.y)<z.r)here++});return {all:all,here:here}},
  standing:function(){return order.some(function(id){var r=RPL[id];return r&&!r.dead&&!r.gone&&!r.drop&&!r.dn&&mate(r)})},
  downedNear:function(){for(var i=0;i<order.length;i++){var r=RPL[order[i]];if(r&&mate(r)&&r.seen&&!r.dead&&!r.gone&&!r.drop&&r.dn&&dist(P.x,P.y,r.tx,r.ty)<64&&los(P.x,P.y,r.tx,r.ty))return {coop:true,id:r.id,x:r.tx,y:r.ty}}return null},
  revive:function(t,hp){var r=RPL[t.id];if(!r||!r.dn)return;out({t:'rv',id:me,to:t.id,hp:hp||0});toast(r.name+' 소생','#79b665');sfxTick(700,.12,.07,'triangle')},
  mateNear:function(rad){var b=null,bd=rad;order.forEach(function(id){var r=RPL[id];if(!r||!r.seen||r.dead||r.gone||r.drop||!mate(r))return;var d=dist(P.x,P.y,r.tx,r.ty);if(d<bd&&los(P.x,P.y,r.tx,r.ty)){bd=d;b=r}});return b?{coop:true,id:b.id,name:b.name,x:b.tx,y:b.ty,dn:b.dn,hp:b.hp}:null},
  mateById:function(id){var r=RPL[id];if(!r||!r.seen||r.dead||r.gone||r.drop||!mate(r))return null;return {id:r.id,x:r.tx,y:r.ty,dn:r.dn}},
  hasMate:function(){return order.some(function(id){var r=RPL[id];return r&&!r.dead&&!r.gone&&!r.drop&&mate(r)})},
  heal:function(t,id){var r=RPL[t.id],d=MEDS[id];if(!r||!d)return;
    if(r.dn){out({t:'rv',id:me,to:t.id,hp:d.hp||0});toast(r.name+' 소생 · '+d.name,'#79b665')}
    else{out({t:'hl',id:me,to:t.id,m:id});toast(r.name+'에게 '+d.name+' 사용','#79b665')}
    sfxTick(700,.12,.07,'triangle')},
  zTarget:zTarget,zFollow:zFollow,zStep:zStep,zShot:zShot,zMelee:zMelee,zAlert:zAlert,zFlush:zFlush,zPos:zPos,zAuth:zAuth,
  world:function(o){o.t='w';o.id=me;out(o)},myId:function(){return me},mateId:function(id){var r=RPL[id];return !!(r&&mate(r))},isAuth:function(){return zAuth()===me},
  drop:gdrop,boxInit:boxInit,boxTake:boxTake,boxLate:boxLate,scavDied:scavDied,
  clock:function(){if(BHOST&&R&&R.mpAll&&R.detT0!=null)out({t:'ck',id:me,el:Math.round(performance.now()-R.detT0)})},
  /* 멀티에서 아직 방장의 내용물을 못 받은 일반 상자 */
  boxWait:function(c){return !BHOST&&!c.bk&&bplain(c)},
  boxDump:function(){return Object.keys(BOX).sort().map(function(k){return [k,BOX[k].items.map(function(i){return [i._u,i.k,i.n]})]})}, /* 테스트용 */
  boxAt:function(k){return BOX[k]},bagCount:function(){return P.inv.length}, /* 테스트용 */
  out:null,
  begin:function(myId,players){
    RPL={};order=[];me=myId;feed=[];sendT=0;TEAM={};WHO={};ZORD=(players||[]).map(function(p){return p.id});ZLAST=performance.now()+1500;ZSEND=0;ZWAS=false;
    (players||[]).forEach(function(p,i){WHO[p.id]={name:p.name,col:COLS[i%COLS.length]}});
    if(R&&R.mpAll&&R.mpAll.teams)(players||[]).forEach(function(p,i){TEAM[p.id]=R.mpAll.teams[i]});BOX={};PEND={};BHOST=false;
    (players||[]).forEach(function(p,i){if(p.id===myId)return;RPL[p.id]={id:p.id,name:p.name,col:COLS[i%COLS.length],x:0,y:0,tx:0,ty:0,ang:0,ta:0,seen:false,dead:false,gone:false,wl:16,fl:0,kt:0,hc:'#d8b894',hp:100};order.push(p.id)});
    if(R)R.mpMe=myId;drawFeed();
  },
  stop:function(){RPL={};order=[];feed=[];drawFeed();if(R)R.spec=null;specBar()},
  alive:aliveList,
  list:function(){return order.map(function(id){return RPL[id]})},
  tick:function(dt){
    lerpAll(dt);
    /* 협동: 살려 줄 사람이 아무도 안 남으면 바로 사망 */
    if(R.mpAll&&R.mpAll.co&&P.downed&&state==='raid'&&!MPG.standing()){sendState();P.downed=false;P.noRescue=true;P.hp=0;endRaid('dead');return}
    sendT-=dt;if(sendT<=0&&state==='raid'){sendT=1/15;sendState()}
    zTick(dt);
  },
  specTick:function(dt){
    lerpAll(dt);for(var zi=0;zi<scavs.length;zi++){var zq=scavs[zi];if(zFollow(zq)){zq.wasF=false;zStep(zq,dt)}}updThrow(dt,true);updBullets(dt);
    for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>p.life)parts.splice(i,1)}
    for(i=floaters.length-1;i>=0;i--){var f=floaters[i];f.t+=dt;f.y-=26*dt;if(f.t>1.1)floaters.splice(i,1)}
    for(i=blasts.length-1;i>=0;i--){blasts[i].t+=dt;if(blasts[i].t>BOOM_T)blasts.splice(i,1)}
    var r=RPL[R.spec];
    if(!r||r.dead||r.gone||r.drop){specNext(1);r=RPL[R.spec];if(!r)return}
    P.x=r.x;P.y=r.y;P.hurt=0;P.hitT=0;P.burn=0;cam.x=r.x;cam.y=r.y;shake=Math.max(0,shake-dt*14);
  },
  shot:function(list,wid){
    out({t:'b',id:me,wid:wid,b:list.map(function(b){return [Math.round(b.x),Math.round(b.y),Math.round(b.vx),Math.round(b.vy),Math.round(b.dmg*10)/10,b.cls,Math.round(b.maxD),Math.round(b.rng||0),b.fall||0,b.fx||0,b.gl?1:0]})});
  },
  hit:function(to,d,head){out({t:'hit',id:me,to:to,d:Math.round(d),hd:head?1:0})},
  knife:function(){
    aliveList().forEach(function(r){
      if(mate(r))return;
      var d=dist(r.x,r.y,P.x,P.y);
      var ms=meleeStats();
      if(d<ms.range&&angDiff(Math.atan2(r.y-P.y,r.x-P.x),P.ang)<ms.arc&&los(P.x,P.y,r.x,r.y)){
        var back=angDiff(P.ang,r.ang)<1.0;out({t:'mel',id:me,to:r.id,d:Math.round(ms.dmg*(back?(ms.backMul||2.4):1)),a:Math.round(Math.atan2(P.y-r.y,P.x-r.x)*100)/100});spark(r.x,r.y,'#b8362a',5)}
    });
  },
  ended:function(kind){
    var by=R.mpHitBy&&R.clock-(R.mpHitT||0)<10?R.mpHitBy:null;
    if(kind==='extract'){out({t:'ext',id:me});addFeed('탈출 성공','#79b665')}
    else if(kind==='mia'||kind==='quit'){out({t:'gone',id:me,why:kind})}
    else{R.mpDeadAt={x:P.x,y:P.y};R.mpKillBy=by&&RPL[by]?RPL[by].name:null;var loot=plLoot(),px=Math.round(P.x),py=Math.round(P.y),pa=Math.round(P.ang*100)/100;corpseMake(me,px,py,pa,loot);out({t:'die',id:me,by:by,x:px,y:py,a:pa,loot:loot});addFeed(by?nm(by)+' → 나':'나 사망','#e0533f')}
  },
  afterEnd:function(kind){
    var box=document.getElementById('resBox');if(!box)return;
    var alive=aliveList().length;
    var d=document.createElement('div');d.className='btns';d.style.marginTop='6px';
    d.innerHTML='<button class="btn" id="mpSpecBtn" type="button"'+(alive?'':' disabled')+'>👁 관전 ('+alive+'명 남음)</button>';
    box.appendChild(d);
    document.getElementById('mpSpecBtn').onclick=specStart;
  },
  peerBack:function(id){var r=RPL[id];if(!r||r.dead||r.gone||!r.drop)return;r.drop=false;addFeed(r.name+' 재접속','#79b665')},
  dropAll:function(){order.forEach(function(id){var r=RPL[id];if(r&&!r.dead&&!r.gone)r.drop=true})},
  backAll:function(){order.forEach(function(id){var r=RPL[id];if(r&&r.drop&&!r.dead&&!r.gone)r.drop=false})},
  peerGone:function(id){var r=RPL[id];if(!r||r.gone||r.dead||r.drop)return;r.drop=true;r.fl=0;r.kt=0;addFeed(r.name+' 연결 끊김 · 제자리에 멈춰 있습니다','#9aa293')},
  recv:function(o){
    if(!o||o.id===me)return;var r=RPL[o.id];if(!r)return;
    r.last=performance.now();
    if(o.t==='ck'){if(!BHOST&&R&&o.el>=0)R.detT0=performance.now()-o.el;return}
    if(o.t==='w'){if(R&&(state==='raid'||R.spec))mpWorld(o);return}
    if(o.t.charAt(0)==='c'){boxRecv(o);return}
    if(o.t.charAt(0)==='z'){zRecv(o,r);return}
    if(o.t==='s'){r.sn=o.sn;r.sp=o.sp;r.nz=o.nz;r.v=o.v;r.tx=o.x;r.ty=o.y;r.ta=o.a;r.wl=o.w;r.hc=o.h;r.hp=o.hp;r.dn=o.dn||0;droneRecv(r,o.dr);if(o.k)r.kt=KNIFE_T;if(!r.seen){r.x=o.x;r.y=o.y;r.ang=o.a;r.seen=true}}
    else if(o.t==='b'){
      if(!R||(state!=='raid'&&!R.spec))return;
      (o.b||[]).forEach(function(q){bullets.push({x:q[0],y:q[1],vx:q[2],vy:q[3],dmg:q[4],cls:q[5],dist:0,maxD:q[6],rng:q[7]||q[6],fall:q[8],fx:q[9]||undefined,gl:!!q[10],src:'r',owner:o.id})});
      r.fl=.06;r.seen=true;
      var dd=dist(P.x,P.y,r.x,r.y);if(dd<1600&&WEAP[o.wid])try{sfxWeapon(o.wid,.26*(1-dd/1600))}catch(e){}
    }
    else if(o.t==='hit'){if(o.to!==me)return;mouse.hitm=.15;addFloater(r.x,r.y-18,(o.hd?'머리 ':'')+'-'+o.d,o.hd?'#e8a33a':'#f0efe6')}
    else if(o.t==='mel'){
      if(o.to!==me||state!=='raid'||!R||R.spec)return;var hp0=P.hp;R.mpHitBy=o.id;R.mpHitT=R.clock;
      hurtPlayer(o.d,2,o.a,true,null,null,null,'body');MPG.hit(o.id,hp0-P.hp,false);
    }
    else if(o.t==='rv'){
      var tr=RPL[o.to];if(tr)tr.dn=0;
      if(o.to===me&&state==='raid'&&P&&P.downed&&!R.spec){P.downed=false;P.hp=Math.min(P.maxhp,Math.max(40,+o.hp||0));P.burn=0;toast(r.name+'이(가) 살려줬습니다 · 체력 '+Math.round(P.hp),'#79b665');sfxTick(700,.12,.07,'triangle');sendState()}
    }
    else if(o.t==='hl'){
      if(o.to!==me||state!=='raid'||!P||R.spec)return;
      var hmd=MEDS[o.m];if(!hmd||hmd.rep)return;
      if(P.downed){P.downed=false;P.noRescue=false;P.hp=Math.min(P.maxhp,Math.max(40,hmd.hp||0));applyMedFx(hmd,true)}else applyMedFx(hmd,false);
      P.burn=hmd.cure?0:P.burn;
      toast(r.name+'이(가) '+hmd.name+'을(를) 사용해 줬습니다'+(hmd.hp?' · 체력 '+Math.round(P.hp):''),'#79b665');sfxTick(700,.12,.07,'triangle');sendState()}
    else if(o.t==='die'){r.dead=true;if(o.x!=null){r.x=r.tx=o.x;r.y=r.ty=o.y;corpseMake(o.id,o.x,o.y,o.a,o.loot)}
      addFeed((o.by?nm(o.by):'환경')+' → '+r.name,o.by===me?'#e8a33a':'#e4e1d3');if(o.by===me&&state==='raid'){toast(r.name+' 처치','#e8a33a')}}
    else if(o.t==='ext'){r.gone=true;r.ext=true;addFeed(r.name+' 탈출','#79b665')}
    else if(o.t==='gone'){if(r.gone||r.dead||r.drop)return;if(o.why==='drop'){r.drop=true;r.fl=0;r.kt=0;addFeed(r.name+' 연결 끊김 · 제자리에 멈춰 있습니다','#9aa293');return}r.gone=true;addFeed(r.name+(o.why==='mia'?' 실종':' 나감'),'#9aa293')}
  },
  draw:function(c,vx,vy,vw,vh){
    if(R.spec&&R.mpDeadAt){var q=R.mpDeadAt;if(canSee(q.x,q.y)){c.strokeStyle='rgba(224,83,63,.85)';c.lineWidth=3;c.beginPath();c.moveTo(q.x-9,q.y-9);c.lineTo(q.x+9,q.y+9);c.moveTo(q.x+9,q.y-9);c.lineTo(q.x-9,q.y+9);c.stroke();c.fillStyle='#e0533f';c.font='700 11px "Noto Sans KR",sans-serif';c.textAlign='center';c.fillText('나 (사망)',q.x,q.y-18)}}
    var one=function(id){var r=RPL[id];if(!r||!r.seen||r.gone)return;
      if(r.x<vx-60||r.x>vx+vw+60||r.y<vy-60||r.y>vy+vh+60)return;
      var spec=R.spec===id;
      if(!spec&&!mate(r)&&!canSee(r.x,r.y))return;
      if(r.dead){c.strokeStyle='rgba(224,83,63,.85)';c.lineWidth=3;c.beginPath();c.moveTo(r.x-9,r.y-9);c.lineTo(r.x+9,r.y+9);c.moveTo(r.x+9,r.y-9);c.lineTo(r.x-9,r.y+9);c.stroke();
        c.fillStyle='#e0533f';c.font='700 11px "Noto Sans KR",sans-serif';c.textAlign='center';c.fillText(r.name+' (사망)',r.x,r.y-18);return}
      if(r.dn){c.save();c.translate(r.x,r.y);c.rotate(r.ang);lyingBody(r.col,r.hc,false);c.restore();
        c.strokeStyle='#e8a33a';c.lineWidth=2;c.beginPath();c.arc(r.x,r.y,22,0,TAU);c.stroke();c.fillStyle='#e8a33a';c.font='700 11px "Noto Sans KR",sans-serif';c.textAlign='center';c.fillText(r.name+' 쓰러짐 '+r.dn+'초'+(mate(r)?' · E':''),r.x,r.y-26);return}
      {var rsw=r.kt>0?1-r.kt/KNIFE_T:-1;drawHuman(r.x,r.y,r.ang,r.col,r.hc,r.wl,r.fl>0?1:0,false,mate(r)?'remm':'rem',rsw);if(rsw>=0)knifeFx2D(r.x,r.y,r.ang,rsw)}
      c.fillStyle='rgba(0,0,0,.6)';c.font='700 11px "Noto Sans KR",sans-serif';c.textAlign='center';c.fillText(r.name,r.x+1,r.y-25);c.fillStyle=r.col;c.fillText(r.name,r.x,r.y-26);
      if(spec){var bw=34;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(r.x-bw/2,r.y-22,bw,5);c.fillStyle='#d9d6c3';c.fillRect(r.x-bw/2+1,r.y-21,(bw-2)*clamp(r.hp/100,0,1),3)}
    };
    order.forEach(function(id){var r=RPL[id];
      if(r&&r.drop&&r.seen&&!r.gone&&!r.dead){c.save();c.globalAlpha=.5;try{one(id)}finally{c.restore()}
        if(r.x>=vx-60&&r.x<=vx+vw+60&&r.y>=vy-60&&r.y<=vy+vh+60&&(mate(r)||canSee(r.x,r.y))){c.fillStyle='#e0533f';c.font='700 11px "Noto Sans KR",sans-serif';c.textAlign='center';c.fillText('⚠ 연결 끊김',r.x,r.y-40)}
        return}
      one(id)});
    order.forEach(function(id){var r=RPL[id];if(r&&r.seen&&!r.gone&&!r.dead&&!r.drop)drawRemDrones(c,r,performance.now()/1000)});
  }
};
})();
/* ===== 사격장: 총·탄·표적(거리·방어구·AI)을 골라서 쏴 보는 연습 공간. 저장·장비·돈에는 영향 없음 ===== */
var RMAP={id:'range',name:'사격장',col:'#e8a33a',W:2600,H:1100,time:36000,sm:0,
  g:'#25301f',pc:['#1d2618','#222c1c','#1a2215','#262f1f','#1f2819'],tf:'#33402b',mg:'#1a2118',fc:['#3a3d34','#35382f','#3d3f36'],desc:'사격장'};
var RG_X=260,RG_Y=550,RG_M=12; /* 사격선 x, 중심 y, 1m = 12 (화면의 m 표시와 같은 단위) */
var RGC={gun:'ar',cls:3,dist:30,cnt:3,tier:2,helm:2,armor:2,ai:'off',sgod:false,nrl:false,god:true,fit:true};
try{var rgs=JSON.parse(localStorage.getItem('xz.range')||'null');if(rgs)Object.keys(RGC).forEach(function(k){if(typeof rgs[k]===typeof RGC[k])RGC[k]=rgs[k]})}catch(e){}
if(!WEAP[RGC.gun])RGC.gun='ar';
var RG={open:true,st:null};
function rgSave(){try{localStorage.setItem('xz.range',JSON.stringify(RGC))}catch(e){}}
function rgStatsReset(){RG.safe=0;RG.burst=null;RG.st={shots:0,hits:0,head:0,dmg:0,kills:0,downs:0,last:null}}
function rgGear(t,c){return c>0?mkGear(t,c):null}
function rgPlayer(){
  P.w=[newW(RGC.gun,RGC.cls),null,null];P.cur=0;P.rel=null;P.fireT=0;P.recoil=0;P.ga={};
  rgAmmo();rgHeal();
}
function rgAmmo(){var d=WEAP[RGC.gun];if(!d.free)P.ga[d.cal]={c:RGC.cls,n:999}}
function rgHeal(){P.hp=P.maxhp;P.burn=0}
function rgRevive(s){
  s.dead=false;s.hp=s.maxhp;s.hpShow=0;s.burn=0;s.stunT=0;s.stunImm=0;s.frostT=0;s.x=s.hx;s.y=s.hy;s.sh0=null;
  s.helmet=rgGear('helmet',RGC.helm);s.armor=rgGear('armor',RGC.armor);s.ang=Math.atan2(P.y-s.y,P.x-s.x);
  s.w.mag.n=WEAP[s.w.id].mag;s.relT=0;s.burst=0;s.pauseT=0;s.aimT=0;
  var ai=RGC.ai==='hold'||RGC.ai==='full';
  s.noAI=!ai;s.state=ai?'combat':'patrol';s.react=ai?9:0;s.lostT=0;s.vis=3000;
  s.lastKnown=ai?{x:P.x,y:P.y}:null;s.target={x:P.x,y:P.y};
}
function rgTargets(){
  scavs=[];bullets=[];conts=[];
  for(var i=0;i<RGC.cnt;i++){
    var y=clamp(RG_Y+(i-(RGC.cnt-1)/2)*84,60,H-60),s=spawnScav(RG_X+RGC.dist*RG_M,y,RGC.tier);
    s.rng=true;s.hx=s.x;s.hy=s.y;s.ph=i*1.3;rgRevive(s);scavs.push(s);
  }
}
function rgHit(s,zone,d){
  var t=RG.st;t.hits++;if(zone==='head')t.head++;t.dmg=Math.round(d);
  if(s.sh0==null){s.sh0=Math.max(0,t.shots-1);s.t0=R.clock}
  rgDmg(s,d);
}
/* DPS: 첫 명중부터 마지막 명중까지의 피해 ÷ 시간. 재장전보다 오래 쉬면 새로 잰다 */
function rgDmg(s,d){
  var b=RG.burst,now=R.clock;
  if(!b||now-b.last>Math.max(2,WEAP[RGC.gun].reload+1))b=RG.burst={t0:now,last:now,sum:0,first:0};
  b.sum+=d;b.last=now;if(now===b.t0)b.first+=d;
  if(RGC.sgod){s.hp=s.maxhp;s.sh0=null} /* 표적 무적: 죽지 않고 체력이 바로 찬다 */
}
function rgKill(s){
  if(RGC.sgod){s.hp=s.maxhp;return}
  var t=RG.st;s.dead=true;s.hpShow=0;s.rsT=1.5;t.kills++;
  if(s.sh0!=null)t.last={n:Math.max(1,t.shots-s.sh0),t:R.clock-s.t0};
  if(decals.length<90)decals.push({x:s.x,y:s.y,r:rnd(12,18)});
}
function rangeTick(dt){
  rgAmmo();
  if(RGC.nrl&&P.w[0]){P.w[0].mag.n=WEAP[RGC.gun].mag;P.rel=null} /* 재장전 없음: 탄창이 줄지 않는다 */
  if(RG.safe>0){RG.safe-=dt;P.hp=P.maxhp;P.burn=0}
  if(RGC.god){P.hp=P.maxhp;P.burn=0;}
  P.sta=100;P.exhaust=false;
  for(var i=0;i<scavs.length;i++){var s=scavs[i];
    if(s.dead){s.rsT-=dt;if(s.rsT<=0)rgRevive(s);continue}
    if(RGC.sgod){s.hp=s.maxhp;[s.helmet,s.armor].forEach(function(g){if(g)g.dur=g.max})} /* 방어구도 닳지 않아 DPS 가 일정 */
    if(RGC.ai==='move'&&!(s.stunT>0)){s.ph+=dt*1.1;var ny=clamp(s.hy+Math.sin(s.ph)*110,40,H-40);s.y=ny;s.ang=Math.atan2(P.y-s.y,P.x-s.x)}
    else if(RGC.ai==='hold'){s.x=s.hx;s.y=s.hy}
    if(!s.noAI&&!s.melee){s.ammo=200;s.state='combat';s.lostT=0;s.lastKnown={x:P.x,y:P.y}}
  }
  rgDrawStats();
}
/* 표적이 화면 밖이면 배율을 줄여 사수와 표적이 함께 보이게 */
function rangeCam(){
  var want=BASE*ZM;
  if(!RGC.fit){SC=want;return}
  var far=P.x;scavs.forEach(function(s){if(Math.abs(s.x-P.x)>Math.abs(far-P.x))far=s.x});
  var side=RG.open&&CW>700?270:0,need=Math.abs(far-P.x)+200,sc=Math.min(want,(CW-side)/need);
  SC=sc;
  if(sc<want){cam.x=(P.x+far)/2-side/2/sc;cam.y=P.y}
}
function drawRangeWorld(){
  ctx.save();ctx.textAlign='center';ctx.font='700 13px "Noto Sans KR",sans-serif';
  for(var m=0;RG_X+m*RG_M<=W-20;m+=10){
    var x=RG_X+m*RG_M;ctx.strokeStyle=m?'rgba(217,214,195,.16)':'rgba(232,163,58,.6)';ctx.lineWidth=m?2:4;
    ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x,H-60);ctx.stroke();
    ctx.fillStyle='rgba(232,163,58,.8)';ctx.fillText(m?m+'m':'사격선',x,48);
  }
  ctx.fillStyle='#d9d6c3';
  scavs.forEach(function(s){if(!s.dead)ctx.fillText(Math.round(dist(P.x,P.y,s.x,s.y)/RG_M)+'m',s.x,s.y+34)});
  ctx.restore();
}
var rgBox=document.createElement('div');rgBox.id='rgBox';rgBox.hidden=true;
var rgCss=document.createElement('style');
rgCss.textContent='#rgBox{position:fixed;left:10px;top:10px;bottom:10px;width:min(250px,calc(100% - 20px));z-index:9600;display:flex;flex-direction:column;align-items:flex-start;gap:5px;pointer-events:none;font:700 12px "Noto Sans KR",sans-serif;color:#e4e1d3}#rgBox[hidden],#rgPan[hidden]{display:none}'+
'#rgBox>*{pointer-events:auto;box-sizing:border-box}#rgBtn{font:700 12px "Noto Sans KR",sans-serif;padding:5px 9px;background:#2a1d10;border:1px solid #e8a33a;color:#e4e1d3;cursor:pointer}'+
'#rgStat{padding:4px 8px;background:rgba(16,19,15,.88);border:1px solid #2c332a;font-weight:500;line-height:1.5}'+
'#rgPan{width:100%;min-height:0;overflow:auto;background:rgba(16,19,15,.95);border:1px solid #e8a33a;padding:8px}#rgPan h5{margin:8px 0 0;color:#e8a33a;font-size:12px}#rgPan h5:first-child{margin-top:0}'+
'#rgPan .r{display:flex;gap:5px;margin-top:4px}#rgPan label{flex:1;min-width:0;color:#9aa293;font-weight:500}#rgPan label.c{display:flex;gap:6px;align-items:center;margin-top:6px;color:#e4e1d3}'+
'#rgPan select,#rgPan input[type=number]{width:100%;box-sizing:border-box;margin-top:2px;font:500 16px "Noto Sans KR",sans-serif;padding:3px 4px;background:#10130f;color:#e4e1d3;border:1px solid #4a5246}#rgPan input[type=range]{width:100%}'+
'#rgPan button{width:100%;margin-top:6px;font:700 12px "Noto Sans KR",sans-serif;padding:7px 4px;background:#1d231c;color:#cfe3c4;border:1px solid #4a5246;cursor:pointer}'+
/* 터치 모드: 왼쪽 위 터치 버튼을 가리지 않게 가운데, 두 칸 */
'body.tm #rgBox{left:50%;transform:translateX(-50%);top:50px;width:min(470px,62%);align-items:center;text-align:center}body.tm #rgPan{text-align:left}body.tm #rgCols{column-count:2;column-gap:10px}body.tm #rgCols>*{break-inside:avoid}';
document.head.appendChild(rgCss);
(function(){
  function sel(id,label,list){return '<label>'+label+'<select data-rg="'+id+'">'+list.map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join('')+'</select></label>'}
  function row(a){return '<div class="r">'+a+'</div>'}
  var grade=[1,2,3,4,5,6].map(function(c){return [c,c+'등급']}),gear=[[0,'없음']].concat(grade);
  rgBox.innerHTML='<button type="button" id="rgBtn"></button><div id="rgStat"></div><div id="rgPan"><div id="rgCols">'+
    '<h5>내 총기</h5>'+row(sel('gun','총기',Object.keys(WEAP).map(function(k){return [k,WEAP[k].name]})))+row(sel('cls','탄 등급',grade))+'<div id="rgInfo" style="margin-top:3px;font-weight:500;color:#9aa293"></div>'+
    '<label class="c"><input type="checkbox" data-rg="nrl">재장전 없음</label>'+
    '<h5>표적 스캐브</h5>'+row('<label>거리 <b id="rgDv"></b><input type="range" data-rg="dist" min="5" max="150" step="1"></label>')+
    row(sel('helm','헬멧',gear)+sel('armor','방탄복',gear))+row(sel('cnt','마릿수',[1,2,3,4,5,6,8,10].map(function(n){return [n,n]}))+sel('tier','스캐브 등급',[1,2,3,4,5].map(function(n){return [n,n]})))+
    row(sel('ai','AI',[['off','가만히 서 있음'],['move','좌우 이동 (공격 안 함)'],['hold','제자리에서 사격'],['full','움직이며 교전']]))+
    '<label class="c"><input type="checkbox" data-rg="sgod">표적 무적 (DPS 측정)</label>'+
    '<label class="c"><input type="checkbox" data-rg="god">나 무적</label><label class="c"><input type="checkbox" data-rg="fit">멀면 화면 자동 축소</label>'+
    '<button type="button" data-rgb="reset">표적·기록 새로</button><button type="button" data-rgb="exit">사격장 나가기</button></div></div>';
})();
document.body.appendChild(rgBox);
function rgSync(){
  Array.prototype.forEach.call(rgBox.querySelectorAll('[data-rg]'),function(e){var k=e.getAttribute('data-rg');if(e.type==='checkbox')e.checked=RGC[k];else e.value=RGC[k]});
  rgOpen(RG.open);rgInfo();
}
function rgOpen(v){RG.open=v;$('rgPan').hidden=!v;$('rgBtn').textContent=v?'✕ 설정 닫고 쏘기':'🎯 사격장 설정'}
function rgInfo(){
  var d=WEAP[RGC.gun],c=CAL[d.cal];
  $('rgDv').textContent=RGC.dist+'m';
  $('rgInfo').textContent=c.name+' · 기본 피해 '+Math.round(calDmg(d.cal,RGC.cls)*d.mul)+(c.pel>1?' ×'+c.pel:'')+' · 사거리 '+Math.round(d.range/RG_M)+'m';
}
function rgDpsText(){
  var b=RG.burst;if(!b)return '<br>DPS -';
  var sec=b.last-b.t0;
  return '<br><b style="color:#e8a33a;font-size:15px">DPS '+(sec>=.3?Math.round((b.sum-b.first)/sec):'-')+'</b> · 누적 '+Math.round(b.sum)+' ('+sec.toFixed(1)+'초)';
}
function rgDrawStats(){
  var t=RG.st,d=WEAP[RGC.gun],pel=CAL[d.cal].pel,el=$('rgStat');
  var txt='발사 '+t.shots+' · 명중 '+t.hits+(t.shots?' ('+Math.min(100,Math.round(t.hits/(t.shots*pel)*100))+'%)':'')+' · 머리 '+t.head+
    '<br>마지막 피해 '+t.dmg+' · 처치 '+t.kills+(RGC.god?'':' · 쓰러짐 '+t.downs)+
    rgDpsText()+
    (t.last?'<br>최근 처치: '+t.last.n+'발 · '+t.last.t.toFixed(2)+'초':'');
  if(el.xz!==txt){el.xz=txt;el.innerHTML=txt}
}
rgBox.addEventListener('input',function(e){
  var k=e.target.getAttribute('data-rg');if(!k||!R||!R.range||state!=='raid')return;
  RGC[k]=e.target.type==='checkbox'?e.target.checked:typeof RGC[k]==='number'?+e.target.value:e.target.value;
  rgSave();rgInfo();
  if(k==='gun'||k==='cls'){rgPlayer();rgStatsReset()}
  else if(k==='nrl')rgStatsReset();
  else if(k!=='god'&&k!=='fit'){rgTargets();rgStatsReset()}
  rgDrawStats();
});
rgBox.addEventListener('change',function(e){e.target.blur()});
rgBox.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;b.blur();
  if(b.id==='rgBtn'){rgOpen(!RG.open);return}
  var a=b.getAttribute('data-rgb');
  if(a==='reset'){rgPlayer();rgTargets();rgStatsReset();rgDrawStats()}
  else if(a==='exit'){paused=false;$('pause').hidden=true;endRaid('quit')}
});
['keydown','keyup'].forEach(function(n){rgBox.addEventListener(n,function(e){e.stopPropagation()})});
function startRange(){
  if(state!=='menu')return;
  if(tutI>=0){tutI=-1;tutClear();$('tutCard').hidden=true}
  if($('tutAsk'))$('tutAsk').hidden=true;
  var mp=RMAP;W=mp.W;H=mp.H;MF=Math.hypot(W,H)/Math.hypot(3600,2800);
  mmc.width=240;mmc.style.width=mmc.width+'px';mmc.height=Math.round(mmc.width*H/W);
  R={time:mp.time,total:mp.time,start:performance.now(),spIdx:0,near:null,visPoly:[],cand:[],mode:MODES.n,map:mp,clock:0,alarm:{t:0,x:0,y:0,cd:0},bliz:{on:false,next:1e9,end:0,k:0},bz:1,bk:1,capKeys:[],safeKeys:[],mines:[],mineZ:[],radZ:[],rl:0,mdef:0,pt:0,myAmmo:[],tut:true,range:true,comps:[]};
  sneakOn=false;NAV=null;TP=null;
  bullets=[];parts=[];floaters=[];ghosts=[];blasts=[];scavs=[];thrown=[];thrZ=[];covW=[];drones=[];scouts=[];cdrones=[];clusQ=[];thrCdT=0;lootC=null;txtCache={};prints=[];VIS_R=VIS_BASE;
  solids=[];floors=[];blds=[];conts=[];wps=[];patches=[];tufts=[];decals=[];reserved=[];alarms=[];gasZ=[];extracts=[];
  spawns=[{x:RG_X-40,y:RG_Y}];
  for(var i=0;i<150;i++)patches.push({x:rnd(0,W),y:rnd(0,H),rx:rnd(60,200),ry:rnd(40,140),c:pick(mp.pc)});
  for(i=0;i<420;i++)tufts.push([rnd(0,W),rnd(0,H),rnd(0,1)]);
  wps.push({x:W/2,y:RG_Y});
  P=tutNewPlayer(spawns[0]);P.pouch.bandage=0;
  rgStatsReset();rgPlayer();rgTargets();RG.open=true;
  buildMiniStatic();
  cam.x=P.x;cam.y=P.y;
  state='raid';paused=false;if(TI.on)tuiEnter();
  ['menu','result','pause'].forEach(function(id){$(id).hidden=true});
  $('hud').hidden=false;$('loot').hidden=true;$('inv').hidden=true;$('tutHud').hidden=true;
  $('toasts').innerHTML='';
  resize();rgSync();rgDrawStats();rgBox.hidden=false;$('stage').focus();
  toast('사격장입니다 · 탄은 무한이고 장비와 돈은 소모되지 않습니다','#e8a33a');
}
function rangeDown(){rgHeal();if(RG.safe>0)return;RG.safe=1.5;RG.st.downs++;toast('쓰러졌습니다 · 바로 회복합니다 (1.5초 보호)','#e0533f')} /* 탄 처리 중에 불리므로 bullets 는 건드리지 않는다 */
function rangeFinish(){
  var t=RG.st;
  state='result';closeLoot();$('inv').hidden=true;$('hud').hidden=true;rgBox.hidden=true;SC=BASE*ZM;
  $('resBox').innerHTML='<h2>사격 종료</h2><p class="why">장비와 돈은 그대로입니다.</p><div class="sum"><span>발사</span><b>'+t.shots+'</b><span>명중</span><b>'+t.hits+'</b><span>머리 명중</span><b>'+t.head+'</b><span>처치</span><b>'+t.kills+'</b></div>'+
    '<div class="btns"><button class="btn" id="rgAgain" type="button">사격장 다시</button><button class="btn primary" id="again" type="button">보관함으로</button></div>';
  $('result').hidden=false;
}
$('rangeBtn').addEventListener('click',startRange);
$('resBox').addEventListener('click',function(e){if(e.target.id==='rgAgain'){state='menu';startRange()}});

/* ===== v231: 관리자 인게임 도구 — admin 계정, 혼자 하는 레이드에서만. ` 키 또는 🛠 버튼 ===== */
var ADM={god:false,ammo:false,see:false,tp:false,sp:false,noai:false,open:false,run:null};
function admOk(){return state==='raid'&&!!R&&!R.tut&&!R.mpAll&&!R.spec&&!!(window.xzIsAdm&&window.xzIsAdm())}
function admOn(k){return ADM[k]&&admOk()}
function admUsed(){if(R)R.admUsed=true}
function admTick(){
  if(!admOk())return;
  if(ADM.god){P.hp=P.maxhp;P.sta=100;P.exhaust=false;P.burn=0;P.tox=0;P.rad=0;P.downed=false;if(P.temp!=null)P.temp=100}
  if(ADM.ammo){var w=curW();if(w&&!WEAP[w.id].free){w.mag.n=WEAP[w.id].mag;P.rel=null}}
}
var admCss=document.createElement('style');
admCss.textContent='#admBtn,#admPan{position:fixed;z-index:9600;font:700 12px "Noto Sans KR",sans-serif;color:#e4e1d3}#admBtn{left:10px;top:10px;padding:5px 9px;background:#2a1d10;border:1px solid #e8a33a;cursor:pointer}'+
'#admPan{left:10px;top:46px;width:min(250px,calc(100% - 20px));max-height:calc(100% - 56px);overflow:auto;box-sizing:border-box;background:rgba(16,19,15,.95);border:1px solid #e8a33a;padding:8px}#admPan[hidden],#admBtn[hidden]{display:none}'+
'#admPan .g{display:grid;grid-template-columns:1fr 1fr;gap:5px}#admPan button{font:700 12px "Noto Sans KR",sans-serif;padding:7px 4px;background:#1d231c;color:#cfe3c4;border:1px solid #4a5246;cursor:pointer}#admPan button.on{background:#e8a33a;color:#10130f;border-color:#e8a33a}'+
'#admPan input,#admPan select{width:100%;box-sizing:border-box;margin-top:5px;font:500 16px "Noto Sans KR",sans-serif;padding:4px 6px;background:#10130f;color:#e4e1d3;border:1px solid #4a5246}#admPan .r{display:flex;gap:5px}#admPan .r label{flex:1;color:#9aa293;font-weight:500}';
document.head.appendChild(admCss);
var admBtn=document.createElement('button');admBtn.id='admBtn';admBtn.type='button';admBtn.textContent='🛠 관리자';admBtn.hidden=true;document.body.appendChild(admBtn);
var ADM_SK=[['gun','총기'],['melee','근접'],['bank','은행 경비'],['cap','경비대장'],['cop','교도 경비'],['riot','진압대'],['warden','소장'],['pris','죄수 (총기)'],['prism','죄수 (근접)'],['boss','수감자 두목'],['guardian','제단 수호자']];
var admPan=document.createElement('div');admPan.id='admPan';admPan.hidden=true;document.body.appendChild(admPan);
admPan.innerHTML='<div class="g">'+
  [['god','무적'],['ammo','탄약 무한'],['see','전체 시야'],['tp','지도 순간이동']].map(function(x){return '<button type="button" data-t="'+x[0]+'">'+x[1]+'</button>'}).join('')+
  [['kill','스캐브 전부 제거'],['time','시간 +5분'],['out','즉시 탈출']].map(function(x){return '<button type="button" data-a="'+x[0]+'">'+x[1]+'</button>'}).join('')+
  '</div><div style="margin-top:8px;color:#e8a33a">스캐브 소환</div>'+
  '<div class="r"><label style="flex:1.7">종류<select id="admSk">'+ADM_SK.map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>'}).join('')+'</select></label><label>등급 1~5<input id="admSt" type="number" min="1" max="5" value="2"></label><label>마릿수<input id="admSn" type="number" min="1" max="20" value="1"></label></div>'+
  '<div class="r">'+[['admHm','헬멧'],['admAm','방탄복']].map(function(x){return '<label>'+x[1]+'<select id="'+x[0]+'"><option value="">종류 기본값</option><option value="0">없음</option>'+[1,2,3,4,5,6].map(function(c){return '<option value="'+c+'">'+c+'등급</option>'}).join('')+'</select></label>'}).join('')+'</div>'+
  '<div class="g" style="margin-top:6px;grid-template-columns:1fr"><button type="button" data-t="noai">AI 없이 소환 (가만히 서 있음)</button></div>'+
  '<div class="g" style="margin-top:6px"><button type="button" data-a="spawn">주변에 소환</button><button type="button" data-t="sp">누른 곳에 소환</button></div>'+
  '<input id="admQ" placeholder="아이템 이름 검색" autocomplete="off"><select id="admSel" size="5" aria-label="소환할 아이템"></select>'+
  '<div class="r"><label>수량<input id="admN" type="number" min="1" value="1"></label><label>등급 1~6<input id="admC" type="number" min="1" max="6" value="6"></label></div>'+
  '<div class="g" style="margin-top:6px;grid-template-columns:1fr"><button type="button" data-a="give">발밑에 소환 (E 로 줍기)</button></div>';
var admCat=null;
function admList(){
  if(!admCat)admCat=window.XZG.catalog();
  var q=$('admQ').value.trim().toLowerCase();
  $('admSel').innerHTML=admCat.map(function(x,i){return !q||x.name.toLowerCase().indexOf(q)>=0?'<option value="'+i+'">'+String(x.name).replace(/[<>&]/g,'')+'</option>':''}).join('');
}
function admDraw(){
  Array.prototype.forEach.call(admPan.querySelectorAll('[data-t]'),function(e){e.className=ADM[e.getAttribute('data-t')]?'on':''});
  $('mm').style.pointerEvents=admOn('tp')?'auto':'';$('mm').style.cursor=admOn('tp')?'crosshair':'';
}
function admSync(){
  /* 새 레이드가 시작되면 모든 기능을 끈 상태에서 시작 */
  if(R!==ADM.run){ADM.run=R;ADM.god=ADM.ammo=ADM.see=ADM.tp=ADM.sp=ADM.noai=ADM.open=false}
  var ok=admOk();admBtn.hidden=!ok;admPan.hidden=!(ok&&ADM.open);admDraw();
}
function admToggle(){if(!admOk())return;ADM.open=!ADM.open;if(ADM.open)admList();admSync()}
/* 종류별 스캐브 한 마리 — 실제 맵에서 나오는 것과 같은 능력치 */
function admMelee(s,tier){if(!s.melee){s.melee=true;s.noGun=true;s.ammo=0;s.w.mag.n=0;s.mdmg=18+tier*5;s.msp=235;s.vis=380+tier*30}}
function admMake(kind,x,y,tier){
  if(kind==='cop'||kind==='riot'||kind==='warden')return mkGuard(x,y,tier,kind==='cop'?'patrol':kind);
  if(kind==='guardian')return mkGuardian(null,x,y);
  var s=spawnScav(x,y,tier);
  if(kind==='melee')admMelee(s,tier);
  else if(kind==='bank')s.guard=true;
  else if(kind==='cap'){s.captain=true;s.hp=s.maxhp=Math.round(s.maxhp*1.5);s.helmet=mkGear('helmet',tier);s.armor=mkGear('armor',tier)}
  else if(kind==='pris'||kind==='prism'||kind==='boss'){
    var ac=clamp(tier+1,2,4);s.helmet=null;s.armor=null;s.pris=true;s.faction='p';s.ac=ac;s.w.mag.cls=ac;s.hp=s.maxhp=Math.round(s.maxhp*1.3);
    if(kind==='prism')admMelee(s,tier);
    if(kind==='boss'){s.boss=true;s.hp=s.maxhp=Math.round(s.maxhp*1.7);s.armor=mkGear('armor',R.mode.id==='t'?5:4);s.helmet=mkGear('helmet',R.mode.id==='t'?4:3);s.vis+=40}
  }
  return s;
}
/* (x,y) 근처의 빈 자리에 n 마리 */
function admSpawn(x,y,near){
  var kind=$('admSk').value,tier=clamp(Math.round(+$('admSt').value)||1,1,5),n=clamp(Math.round(+$('admSn').value)||1,1,20),made=0;
  var hm=$('admHm').value,am=$('admAm').value;
  for(var i=0;i<n;i++)for(var tr=0;tr<80;tr++){
    var a=rnd(0,TAU),d=near?rnd(220,380)+tr*3:(i||tr?rnd(20,60)+tr*3:0),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
    if(px<20||py<20||px>W-20||py>H-20||!pointFree(px,py,18)||(near&&tr<60&&!los(x,y,px,py)))continue;
    var s=admMake(kind,px,py,tier);
    if(hm!=='')s.helmet=+hm?mkGear('helmet',+hm):null;
    if(am!=='')s.armor=+am?mkGear('armor',+am):null;
    if(ADM.noai){s.noAI=true;s.ang=Math.atan2(P.y-py,P.x-px)}else pickWaypoint(s);
    scavs.push(s);made++;break;
  }
  if(made)admUsed();
  var nm=ADM_SK.filter(function(q){return q[0]===kind})[0];
  toast(made?(nm?nm[1]:'스캐브')+' '+made+'명 소환'+(ADM.noai?' · AI 없음':''):'소환할 빈 자리가 없습니다','#e8a33a');
}
/* '누른 곳에 소환'이 켜져 있으면 화면 클릭·터치는 사격 대신 소환 */
function admPoint(e){
  if(e.target!==cv||!admOn('sp')||(e.type==='mousedown'&&e.button!==0))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.type==='pointerdown'){var rc=cv.getBoundingClientRect();admSpawn(cam.x+((e.clientX-rc.left)-CW/2)/SC,cam.y+((e.clientY-rc.top)-CH/2)/SC,false)}
}
window.addEventListener('pointerdown',admPoint,true);
function admDo(a){
  if(!admOk())return;
  if(a==='spawn'){admSpawn(P.x,P.y,true);return}
  admUsed();
  if(a==='kill'){var n=0;scavs.forEach(function(s){if(!s.dead){killScav(s);n++}});toast('스캐브 '+n+'명 제거','#e8a33a')}
  else if(a==='time'){R.time+=300;R.total+=300;toast('남은 시간 +5분','#e8a33a')}
  else if(a==='out'){R.exitId=R.exitId||(extracts[0]&&extracts[0].id);ADM.open=false;endRaid('extract');admSync()}
  else if(a==='give'){
    var x=admCat&&admCat[$('admSel').value];if(!x){toast('소환할 아이템을 고르세요','#e8a33a');return}
    var num=Math.max(1,Math.round(+$('admN').value)||1),stack=['ammo','med','mine','thr','mat','part'].indexOf(x.t)>=0,times=stack?1:Math.min(20,num);
    for(var i=0;i<times;i++){var it=window.XZG.make(x,stack?num:1,+$('admC').value||6,12);if(!it)break;it.uid=nid();if(it.w)it.w.uid=nid();dropItem(it)}
    toast(x.name+' 소환 · E 로 주우세요','#e8a33a');
  }
}
admBtn.addEventListener('click',function(){admBtn.blur();admToggle()});
admPan.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;b.blur();
  var t=b.getAttribute('data-t');
  if(t){if(!admOk())return;ADM[t]=!ADM[t];if(ADM[t])admUsed();admDraw()}else admDo(b.getAttribute('data-a'));
});
$('admQ').addEventListener('input',admList);
['keydown','keyup','keypress'].forEach(function(t){admPan.addEventListener(t,function(e){e.stopPropagation();if(t==='keydown'&&(e.key==='Escape'||e.code==='Backquote')){e.preventDefault();e.target.blur();admToggle()}})});
window.addEventListener('keydown',function(e){if(e.code==='Backquote'&&!e.repeat&&admOk()){e.preventDefault();window.dispatchEvent(new Event('blur'));admToggle()}});
function admWarp(e){
  if(!admOn('tp'))return;e.preventDefault();e.stopPropagation();
  var rc=$('mm').getBoundingClientRect(),x=clamp((e.clientX-rc.left)/rc.width*W,20,W-20),y=clamp((e.clientY-rc.top)/rc.height*H,20,H-20);
  for(var d=0;d<=400;d+=20)for(var a=0;a<12;a++){var px=x+Math.cos(a/12*TAU)*d,py=y+Math.sin(a/12*TAU)*d;
    if(px>15&&py>15&&px<W-15&&py<H-15&&pointFree(px,py,P.r+2)){P.x=px;P.y=py;cam.x=px;cam.y=py;return}}
  toast('그곳에는 이동할 수 없습니다','#e8a33a');
}
$('mm').addEventListener('pointerdown',admWarp);
setInterval(admSync,300);

window.__xz={fire:function(w){fire(w)},knife:function(){knifeAttack()},get SAVE(){return SAVE},renderHub:renderHub,stashAdd:stashAdd,mineItem:mineItem,matItem:matItem,barrHit:barrHit,barrBlast:barrBlast,get bullets(){return bullets},defuseMine:defuseMine,doRepairBarr:doRepairBarr,doCraftBarr:doCraftBarr,barrHubHtml:barrHubHtml,get cam(){return cam},get SC(){return SC},get CW(){return CW},get CH(){return CH},startTutorialRaid:startTutorialRaid,get TP(){return TP},TPS:TPS,startRaid:startRaid,update:update,render:render,updateHUD:updateHUD,drawMini:drawMini,get P(){return P},get scavs(){return scavs},get conts(){return conts},get R(){return R},get state(){return state},keys:keys,mouse:mouse,openLoot:openLoot,autoLoot:autoLoot,invClick:invClick,endRaid:endRaid,takeLoot:takeLoot,renderInv:renderInv,renderLoot:renderLoot,quickHeal:quickHeal,WEAP:WEAP,shopList:shopList,itemInfo:itemInfo,startReload:startReload,fire:fire,cycleAmmo:cycleAmmo,extracts:function(){return extracts},prints:function(){return prints},alarms:function(){return alarms},solids:function(){return solids},tryUnlock:tryUnlock,triggerAlarm:triggerAlarm,killScav:killScav,getVis:function(){return VIS_R},gasZ:function(){return gasZ},startHeal:startHeal,allies:function(){return R&&R.allies},reviveAlly:reviveAlly,tryAllyRescue:tryAllyRescue,hitAlly:hitAlly,allyMed:allyMed};


'use strict';
/* ============ UI helpers ============ */
var txtCache={};
function setTxt(id,v){if(txtCache[id]!==v){txtCache[id]=v;var e=$(id);if(e)e.textContent=v}}
function toast(msg,col){
  var box=$('toasts');if(!box)return;
  var d=document.createElement('div');d.className='toast';d.textContent=msg;if(col)d.style.borderLeftColor=col;
  box.appendChild(d);while(box.children.length>4)box.removeChild(box.firstChild);
  setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},2600);
}
function fmtK(v){v=Math.round(v);if(v>=1e6)return (v/1e6).toFixed(1).replace(/\.0$/,'')+'M';if(v>=1000)return (v/1000).toFixed(v<10000?1:0).replace(/\.0$/,'')+'K';return String(v)}
function rarTxt(it,rar){
  if(it&&it.k==='weapon'&&it.w&&WEAP[it.w.id]){var wc=it.w.sel||1;return '<b style="color:'+RC[rar]+'">'+RN[rar]+'</b>'+(WEAP[it.w.id].free?'':' · <b style="color:'+RC[wc]+'">'+ROMAN[wc]+'급</b>')}
  return RN[rar]}
function itemTile(it,i,attr){
  var inf=itemInfo(it),rar=itemRar(it);if(it.k==='mine'&&P&&P.mSel===mkey(it))inf=Object.assign({},inf,{sub:'선택됨 · G 설치'});
  var gold=!!(P&&attr==='data-t'&&((it.k==='ammo'&&P.w.some(function(w){return usesCal(w,it.cal)}))||pouchRoom(it)>0));
  var wpc='',wcc='';
  if(it.k==='weapon'&&it.w&&WEAP[it.w.id]){var wc=it.w.sel||1;wpc=' wp';wcc=';--cc:'+RC[wc]}
  return '<div class="cell f'+(gold?' gold':'')+wpc+'" '+attr+'="'+i+'" style="--rc:'+RC[rar]+wcc+'" title="'+inf.name+' · '+RN[rar]+'"><span class="t">'+inf.ico+'</span><span class="nm">'+inf.name+'</span><span class="v">'+fmtK(itemValue(it))+'</span>'+(it.n>1?'<span class="ct">×'+it.n+'</span>':'')+'<span class="sb">'+inf.sub+'</span></div>';
}
function renderInv(){
  var el=$('inv');if(!P)return;
  var h='<h3>인벤토리<small>'+(TI.on?'<button type="button" class="btn sm" data-x="1">✕ 닫기</button>':'Tab 닫기')+'</small></h3><div class="sub">장비</div><div class="eqgrid">';
  ['helmet','armor','pack','rig'].forEach(function(t){
    var g=P.eq[t],G=GEAR[t];
    if(g)h+='<div class="eq" data-eq="'+t+'" style="--rc:'+RC[g.c]+'" title="우클릭: 가방으로"><div class="l">'+G.name.toUpperCase()+'</div><div class="n">'+G.name+' '+ROMAN[g.c]+'급</div><div class="s">'+(g.max?'내구 '+Math.ceil(g.dur)+'/'+g.max:G.slots[g.c]+'칸')+'</div></div>';
    else h+='<div class="eq empty"><div class="l">'+G.name+'</div><div class="n">비어 있음</div><div class="s">&nbsp;</div></div>';
  });
  h+='</div><div class="sub">무기</div><div class="eqgrid">';
  var labels=['주무기 1','주무기 2','보조무기'];
  for(var i=0;i<3;i++){
    var w=P.w[i];
    if(w){var d=WEAP[w.id];h+='<div class="eq'+(P.cur===i?' cur':'')+'" data-ws="'+i+'" style="--rc:'+RC[d.rar]+'" title="좌클릭: 선택 · 우클릭: 가방으로"><div class="l">'+labels[i]+' · '+(i+1)+'</div><div class="n">'+d.name+'</div><div class="s">'+(d.free?'탄약 불필요':w.mag.n+'/'+d.mag+' · '+CAL[d.cal].name+' '+ROMAN[w.mag.cls]+'급')+'</div></div>'}
    else h+='<div class="eq empty"><div class="l">'+labels[i]+'</div><div class="n">비어 있음</div><div class="s">&nbsp;</div></div>';
  }
  h+='<div class="eq'+(P.cur===3?' cur':'')+'" data-ws="3" style="--rc:'+RC[1]+'"><div class="l">근접 · 4</div><div class="n">'+meleeStats().name+'</div><div class="s">'+(P.mel?'지참 · 죽으면 분실':'기본 지급')+'</div></div></div>';
  var gcs=Object.keys(P.ga||{}).filter(function(c){return P.w.some(function(w){return usesCal(w,c)})});
  if(gcs.length){
    h+='<div class="sub">총 탄약 · 자동 장전 (가방 탄약 우선 소모) · 클릭: 등급 교체</div><div class="eqgrid">';
    gcs.forEach(function(c){var g=P.ga[c];h+='<div class="eq gold" data-gc="'+c+'" style="--rc:'+RC[g.c]+';cursor:pointer" title="좌클릭: 가방의 다른 등급 탄으로 교체 · 우클릭: 가방으로 되돌리기"><div class="l">'+CAL[c].name+'</div><div class="n">'+ROMAN[g.c]+'급</div><div class="s">'+g.n+'발'+(g.n<=0?' · 소진':'')+'</div></div>'});
    h+='</div>';
  }
  if(P.pouch){
    var pg={};MCAT.forEach(function(c){pg[c[0]]=''});
    MEDNAMES.forEach(function(m){if(P.pouch[m]<=0)return;pg[medCat(MEDS[m])]+='<div class="eq gold" data-pm="'+m+'" style="--rc:'+RC[MEDS[m].rar]+';cursor:pointer" title="좌클릭: 사용 · 우클릭: 가방으로"><div class="l">'+MEDS[m].name+'</div><div class="n">'+P.pouch[m]+' / '+MED_CAP[m]+'</div><div class="s">'+medDesc(MEDS[m])+(MEDS[m].rep&&P.kitRem[m]>0?' · 열린 키트 '+Math.ceil(P.kitRem[m])+'/'+MEDS[m].rep:'')+'</div></div>'});
    h+='<div class="sub">치료 보관 · 가방 칸 안 차지 · 클릭: 사용 · 우클릭: 가방으로</div>';
    var anyP=false;
    MCAT.forEach(function(c){if(pg[c[0]]){anyP=true;h+='<div class="grp" style="--gc:'+c[2]+'">'+c[1]+'</div><div class="eqgrid">'+pg[c[0]]+'</div>'}});
    if(!anyP)h+='<div class="hint">보관 중인 치료템이 없습니다</div>';
  }
  var tiv=thrIds(),tin=thrInv(),mpv=minePws();
  if(tiv.length||mpv.length){
    h+='<div class="sub">투척(Q 조준 · 좌클릭 투척 · Z 변경) · 설치(G · X 변경) · 클릭: 선택</div><div class="eqgrid">';
    tiv.forEach(function(id){var tt=THR[id],on=selThr()===id;h+='<div class="eq'+(on?' cur':'')+'" data-ts="'+id+'" style="--rc:'+RC[tt.rar]+';cursor:pointer"><div class="l">투척'+(on?' · 선택됨':'')+'</div><div class="n">'+tt.name+' ×'+tin[id]+'</div><div class="s">&nbsp;</div></div>'});
    mpv.forEach(function(e){var on=selMine()===e.pw;h+='<div class="eq'+(on?' cur':'')+'" data-ms="'+e.pw+'" style="--rc:'+RC[clamp(Math.ceil(e.pw/2),1,6)]+';cursor:pointer"><div class="l">지뢰'+(on?' · 선택됨':'')+'</div><div class="n">'+mineLabel(e.pw)+' ×'+e.n+'</div><div class="s">반경 '+mineBlast(e.pw)+' · 피해 '+mineDmg(e.pw)+'</div></div>'});
    h+='</div>';
  }
  var cap=invCap();
  h+='<div class="sub">가방 '+P.inv.length+' / '+cap+' 칸</div><div class="grid">';
  for(i=0;i<cap;i++){if(P.inv[i])h+=itemTile(P.inv[i],i,'data-i');else h+='<div class="cell"></div>'}
  h+='</div><div class="hint">좌클릭: 사용·장착(탄약은 사용 탄종 선택) · Shift+클릭: 탄약·치료템을 보관칸으로 · 우클릭: 바닥에 버리기</div>';
  el.innerHTML=h;
}
function renderLoot(){
  var el=$('loot'),c=lootC;if(!c){el.hidden=true;return}
  var h='<h3>'+c.name+'<small>'+(TI.on?'<button type="button" class="btn sm" data-x="1">✕ 닫기</button>':'E 닫기')+'</small></h3>';
  if(!c.items.length)h+='<div class="hint">비어 있습니다.</div>';
  else{
    h+='<div class="grid">';c.items.forEach(function(it,i){h+=itemTile(it,i,'data-t')});
    h+='</div><div class="btns" style="margin-top:10px"><button class="btn" id="takeAll" type="button">모두 가져가기</button></div>';
  }
  if(c.items.length)h+='<div class="hint">F: 가장 비싼 물건 획득 (칸에 마우스를 올리면 그 물건). 가방이 가득 차면 가장 싼 물건과 자동 교환</div>';lootHover=-1;el.innerHTML=h;el.hidden=false;
}
var lootHover=-1;
function autoLoot(){
  if(!lootC){
    if(R.near){var nc=R.near;if(nc.sw){toggleBelts(nc);return}if(nc.gen){toast(nc.rxc?'반응로 · 압력이 오르면 냉각 밸브(E 길게)로 식혀야 합니다':nc.rv?(nc.on?nc.name+' 냉각 중 · '+Math.ceil(nc.cdT)+'초 후 재사용':nc.name+'는 E를 '+RV_HOLD+'초간 누르고 있어야 합니다'):nc.crn?(nc.on?nc.name+' 가동 중':'크레인 제어실은 E를 '+CRANE_HOLD+'초간 누르고 있어야 가동됩니다'):nc.vlt?'금고는 E를 12초간 누르고 있어야 열립니다':nc.ctl?'제어실은 E를 '+CTL_HOLD+'초간 누르고 있어야 해킹됩니다':nc.brk?'배전함은 E를 '+BRK_HOLD+'초간 누르고 있어야 해킹됩니다':'발전기는 E를 8초간 누르고 있어야 가동됩니다','#e8a33a');return}if(nc.lock){tryUnlock(nc);return}if(nc.items.length||!nc.opened)openLoot(nc);else{toast('비어 있습니다');nc.opened=true;return}}
    else return;
  }
  var c=lootC;
  if(!c.items.length){toast('가져올 물건이 없습니다');return}
  var idx=(lootHover>=0&&lootHover<c.items.length)?lootHover:-1,bv=-1;
  if(idx<0)c.items.forEach(function(x,i){var v=itemValue(x);if(v>bv){bv=v;idx=i}});
  var it=c.items[idx],nm=itemInfo(it).name+(it.n>1?' ×'+it.n:'');
  if(R.mpAll&&window.MPG){if(c.bk){MPG.boxTake(c,it,true);return}if(MPG.boxWait(c)){toast('상자 동기화 중입니다','#e8a33a');return}}
  var toGun=canGunAmmo(it),toPouch=pouchRoom(it)>=it.n;
  if(lootAdd(it)){
    c.items.splice(idx,1);toast(nm+(toGun?' → 총 탄약':toPouch?' → 치료 보관':' 획득'),'#79b665');sfxTick(600,.04,.05,'triangle');
  }else{
    var low=-1,lv=1e12;
    P.inv.forEach(function(x,i){if(x.start)return;var v=itemValue(x);if(v<lv){lv=v;low=i}});
    if(low>=0&&lv<itemValue(it)){
      var out=P.inv.splice(low,1)[0];
      c.items.push(out);
      var lowName=itemInfo(out).name+(out.n>1?' ×'+out.n:'');
      if(lootAdd(it)){var ix=c.items.indexOf(it);if(ix>=0)c.items.splice(ix,1)}
      toast(lowName+' 버리고 '+nm+' 획득','#e8a33a');sfxTick(500,.05,.06,'triangle');
    }else toast('가방이 가득 찼고 교체할 더 싼 물건이 없습니다','#e0533f');
  }
  afterLootChange();
}
function openLoot(c){lootC=c;c.opened=true;renderLoot();$('inv').hidden=false;renderInv()}
function closeLoot(){lootC=null;$('loot').hidden=true}
function takeLoot(i){
  var c=lootC;if(!c)return false;var it=c.items[i];if(!it)return false;
  if(R.mpAll&&window.MPG){if(c.bk){MPG.boxTake(c,it,false);return true}if(MPG.boxWait(c)){toast('상자 동기화 중입니다','#e8a33a');return false}}
  var before=it.n;
  if(lootAdd(it)){c.items.splice(i,1);sfxTick(600,.04,.05,'triangle')}
  else{if(it.n===before)toast('가방이 가득 찼습니다','#e0533f');else sfxTick(500,.04,.05,'triangle')}
  return true;
}
function afterLootChange(){
  if(lootC&&lootC.ground&&!lootC.items.length){conts=conts.filter(function(x){return x!==lootC});closeLoot()}
  else renderLoot();
  renderInv();
}

/* inventory interactions */
function placeOrDrop(it){if(!addToInv(it))dropItem(it)}
function equipGear(idx){
  var it=P.inv[idx],t=it.t,old=P.eq[t],ng=it.max?{c:it.c,dur:it.dur,max:it.max}:{c:it.c};
  var removed=P.inv.slice();removed.splice(idx,1);
  if(t==='pack'||t==='rig'){
    var other=t==='pack'?'rig':'pack';
    var newCap=4+GEAR[t].slots[ng.c]+(P.eq[other]?GEAR[other].slots[P.eq[other].c]:0);
    var need=removed.length+(old?1:0);
    if(need>newCap){toast('용량 초과: 먼저 아이템을 비우세요','#e0533f');return}
  }
  P.inv=removed;P.eq[t]=ng;
  if(old)P.inv.push(gearItem(t,old));
  toast(GEAR[t].name+' 장착');sfxTick(420,.05,.06,'triangle');
}
function unequipGear(t){
  var g=P.eq[t];if(!g)return;
  var rest=P.inv.length+1;
  var packCap=4+((t==='pack'||!P.eq.pack)?0:GEAR.pack.slots[P.eq.pack.c])+((t==='rig'||!P.eq.rig)?0:GEAR.rig.slots[P.eq.rig.c]);
  if(rest>packCap){toast('가방 공간이 부족합니다','#e0533f');return}
  P.eq[t]=null;P.inv.push(gearItem(t,g));
}
function equipWeapon(idx){
  var it=P.inv[idx],id=it.w.id,d=WEAP[id],slot;
  if(d.sec)slot=2;else slot=!P.w[0]?0:!P.w[1]?1:(P.cur===1?1:0);
  var old=P.w[slot];P.inv.splice(idx,1);P.w[slot]=it.w;
  if(old)placeOrDrop({k:'weapon',w:old,r:WEAP[old.id].rar,n:1});
  P.rel=null;P.cur=slot;toast(d.name+' 장착');
}
function canGunSlot(cal){return !!P.ga&&P.w.some(function(w){return usesCal(w,cal)})}
function setGunAmmo(cal,grade){
  var src=P.inv.filter(function(x){return x.k==='ammo'&&x.cal===cal&&x.c===grade});
  var total=src.reduce(function(a,x){return a+x.n},0);
  if(total<=0){toast('가방에 해당 등급 탄이 없습니다');return false}
  var old=P.ga[cal],backup=P.inv.slice(),oldN=old&&old.n>0?old.n:0,oldC=old?old.c:0;
  P.inv=P.inv.filter(function(x){return !(x.k==='ammo'&&x.cal===cal&&x.c===grade)});
  if(oldN>0&&oldC!==grade){
    var rest={k:'ammo',cal:cal,c:oldC,n:oldN};
    if(!addToInv(rest)){P.inv=backup;toast('가방 공간이 부족해 바꿀 수 없습니다','#e0533f');return false}
    P.ga[cal]={c:grade,n:total};
  }else P.ga[cal]={c:grade,n:oldN+total};
  P.w.forEach(function(w){if(usesCal(w,cal))w.sel=grade});
  toast(CAL[cal].name+' 총 탄약 → '+ROMAN[grade]+'급 ('+P.ga[cal].n+'발)','#79b665');sfxTick(520,.04,.06);
  return true;
}
function cycleGunAmmo(cal){
  var cur=P.ga[cal]?P.ga[cal].c:0,gs=[];
  for(var c=1;c<=6;c++)if(c!==cur&&P.inv.some(function(x){return x.k==='ammo'&&x.cal===cal&&x.c===c}))gs.push(c);
  if(!gs.length){toast('가방에 바꿀 다른 등급 탄이 없습니다');return}
  var nx=gs.filter(function(c){return c>cur})[0]||gs[0];
  setGunAmmo(cal,nx);
}
function returnPouch(id){
  var n=P.pouch[id];if(n<=0){toast('비어 있습니다');return}
  var it={k:'med',id:id,n:n};addToInv(it);P.pouch[id]=it.n;
  toast(it.n>0?'가방이 가득 차 '+it.n+'개가 남았습니다':MEDS[id].name+' → 가방',it.n>0?'#e0533f':'#79b665');
}
function returnGunAmmo(cal){
  var g=P.ga[cal];if(!g||g.n<=0){toast('비어 있습니다');return}
  var it={k:'ammo',cal:cal,c:g.c,n:g.n};addToInv(it);
  g.n=it.n;toast(it.n>0?'가방이 가득 차 '+it.n+'발이 남았습니다':'총 탄약을 가방으로 옮겼습니다',it.n>0?'#e0533f':'#79b665');
}
function invClick(idx,right,shift){
  var it=P.inv[idx];if(!it)return;
  if(right){P.inv.splice(idx,1);dropItem(it);toast(itemInfo(it).name+' 버림');afterLootChange();return}
  if(it.k==='med'){if(shift){if(pouchRoom(it)>0){var pm2=Math.min(pouchRoom(it),it.n);P.pouch[it.id]+=pm2;it.n-=pm2;if(it.n<=0)P.inv.splice(idx,1);toast(MEDS[it.id].name+' → 치료 보관','#79b665')}else toast('치료 보관이 가득 찼습니다')}else startHeal(it.id)}
  else if(it.k==='gear')equipGear(idx);
  else if(it.k==='weapon')equipWeapon(idx);
  else if(it.k==='ammo'&&shift&&canGunSlot(it.cal)){setGunAmmo(it.cal,it.c)}
  else if(it.k==='ammo'){
    var found=false;
    Object.keys(WEAP).forEach(function(id){
      var d=WEAP[id];
      if(d.cal===it.cal){for(var s=0;s<3;s++)if(P.w[s]&&P.w[s].id===id){P.w[s].sel=it.c;found=true}}
    });
    toast(found?(CAL[it.cal].name+' '+ROMAN[it.c]+'급 선택 · 재장전 시 적용'):'맞는 총이 없습니다');
  }else if(it.k==='mine'){P.mSel=mkey(it);toast('설치 지뢰: '+mineLabel(P.mSel)+' 선택 · G 로 즉시 설치 · X 로 변경','#4fd1c5')}
  else toast(itemInfo(it).name+' · ₩'+fmt(it.v));
  renderInv();
}
function selectSlot(i){
  if(i<3&&!P.w[i])return;
  P.rel=null;P.cur=i;P.fireT=Math.max(P.fireT,.2);sfxTick(260,.04,.05);
  if(!$('inv').hidden)renderInv();
}
function cycleWeapon(dir){
  var order=[0,1,2,3].filter(function(i){return i===3||P.w[i]}),k=order.indexOf(P.cur);
  selectSlot(order[(k+dir+order.length)%order.length]);
}
function cycleAmmo(){
  var w=curW();if(!w)return;
  var d=WEAP[w.id];if(d.free){toast('탄약이 필요 없는 무기입니다');return}var avail=[];
  for(var c=1;c<=6;c++)if(ammoCount(d.cal,c)>0)avail.push(c);
  if(!avail.length){toast('예비 탄약 없음');return}
  var k=avail.indexOf(w.sel);w.sel=avail[(k+1)%avail.length];
  toast(CAL[d.cal].name+' '+ROMAN[w.sel]+'급 선택'+(w.mag.n>0&&w.mag.cls!==w.sel?' · 재장전 시 교체':''));
  if(!$('inv').hidden)renderInv();
}

/* ============ RAID FLOW ============ */
function saveLD(){SAVE.ld=JSON.parse(JSON.stringify(LD));persist()}
function calcMyAmmo(){
  var out=[],seen={};
  ['w0','w1','w2'].forEach(function(k){
    var it=LD[k]?stashFind(LD[k]):null;if(!it)return;
    var wd=WEAP[it.w.id];if(wd.free)return;var cal=wd.cal,a=LD.ammo[cal],g=a.n>0?a.c:it.w.mag.cls,key=cal+':'+g;
    if(!seen[key]){seen[key]=1;out.push({cal:cal,c:g})}
  });
  return out;
}
function startRaid(){
  normSave();
  if(tutI>=0){tutI=-1;tutClear();$('tutCard').hidden=true}if($('tutAsk'))$('tutAsk').hidden=true;
  fixLD();
  var m=MODES[SAVE.mode]||MODES.n;
  if(ldValue()<m.minVal&&!window.__mpOn){hubMsg('['+m.name+'] 최소 장비 가치 ₩'+fmt(m.minVal)+' 이상이 필요합니다','#e0533f');return}
  if(ldUsed()>ldCap()){hubMsg('가방 슬롯을 초과했습니다','#e0533f');return}
  saveLD();
  var mp=MAPS[SAVE.map]||MAPS.o;W=mp.W;H=mp.H;MF=Math.hypot(W,H)/Math.hypot(3600,2800);
  mmc.width=mp.terrain?340:mp.hosp?320:200;mmc.style.width=mmc.width+'px';mmc.height=Math.round(mmc.width*H/W);
  R={time:mp.time,total:mp.time,start:performance.now(),spIdx:0,near:null,visPoly:[],cand:[],mode:m,map:mp,clock:0,alarm:{t:0,x:0,y:0,cd:0},bliz:{on:false,next:90,end:0,k:0},bz:1,bk:1,capKeys:[],safeKeys:[],mines:[],mineZ:[],radZ:[],rl:0,mdef:0,pt:0};
  R.myAmmo=calcMyAmmo();sneakOn=false;
  genMap();NAV=null;navBuild();
  if(window.__mpRs)window.__mpRs(1);
  if(window.__mpCfg)mpAssign(window.__mpCfg);
  P=newPlayer(spawns[R.spIdx]);
  if(mp.ally)initAlly();
  if(window.__mpRs)window.__mpRs(2);
  persist();
  bullets=[];parts=[];floaters=[];ghosts=[];blasts=[];scavs=[];thrown=[];thrZ=[];covW=[];drones=[];scouts=[];cdrones=[];clusQ=[];thrCdT=0;lootC=null;txtCache={};prints=[];VIS_R=VIS_BASE;
  var n=0;
  var scn=mp.prison?0:Math.round(m.scavs*mp.sm);
  while(n<scn){
    var p=freePoint(1000*MF),dc=dist(p.x,p.y,W/2,H/2);
    var tier=mp.hosp?wpick(p.x>HX2?m.tm[0]:m.tm[1]):wpick(dc<800*MF?m.tm[0]:dc<1500*MF?m.tm[1]:m.tm[2]);
    scavs.push(spawnScav(p.x,p.y,tier));n++;
  }
  if(mp.vault&&R.capKeys.length){
    var ctier=m.id==='n'?4:5,cp=freePoint(1100*MF),cs=spawnScav(cp.x,cp.y,ctier);
    cs.captain=true;cs.hp=cs.maxhp=Math.round(cs.maxhp*1.5);
    cs.helmet=mkGear('helmet',Math.min(6,ctier));cs.armor=mkGear('armor',Math.min(6,ctier));
    scavs.push(cs);
  }
  if(mp.bank&&R.bank){
    var gt=m.id==='n'?4:5,bb2=R.bank.bld;
    for(var gi=0;gi<6;gi++)for(var gtr=0;gtr<80;gtr++){
      var gx=rnd(bb2.x+bb2.t+30,bb2.x+bb2.w-bb2.t-30),gy=rnd(bb2.y+bb2.t+30,bb2.y+bb2.h-bb2.t-30);
      if(!pointFree(gx,gy,18))continue;
      var gs=spawnScav(gx,gy,gt);gs.guard=true;pickWaypoint(gs);scavs.push(gs);break;
    }
  }
  if(mp.prison&&R.prison)spawnPrisonCast(m);
  if(mp.lab){
    buildTanks();
    for(var si2=0;si2<3;si2++)for(var tr2=0;tr2<60;tr2++){
      var qx=3360+rnd(-380,380),qy=1500+rnd(-300,300);
      if(!pointFree(qx,qy,22)||!rchOK(qx,qy)||(R.mpAll?spawns.some(function(q){return dist(qx,qy,q.x,q.y)<900}):dist(qx,qy,P.x,P.y)<900))continue;
      scavs.push(spawnScav(qx,qy,wpick(m.tm[1])));break;
    }
  }
  if(mp.hosp&&R.hosp.ph){
    var phr=R.hosp.ph,gt2=m.id==='n'?4:5;
    for(var pg=0;pg<2;pg++)for(var ptr=0;ptr<60;ptr++){
      var qx2=rnd(phr.x+60,phr.x+phr.w-60),qy2=rnd(phr.y+60,phr.y+phr.h-60);
      if(!pointFree(qx2,qy2,22))continue;
      var gs2=spawnScav(qx2,qy2,gt2);gs2.hp=gs2.maxhp=Math.round(gs2.maxhp*1.2);scavs.push(gs2);break;
    }
  }
  poolBuild();
  R.startVal=carriedValue();R.kitIn=kitSnap();
  buildMiniStatic();
  cam.x=P.x;cam.y=P.y;
  state='raid';paused=false;if(TI.on)tuiEnter();try{if(window.XZC)XZC.flush()}catch(e){}
  ['menu','result','pause'].forEach(function(id){$(id).hidden=true});
  $('hud').hidden=false;$('loot').hidden=true;$('inv').hidden=true;
  $('toasts').innerHTML='';
  resize();$('stage').focus();
  toast('['+mp.name+' · '+m.name+'] 스폰 지점에 도착했습니다. 탈출 지점을 찾으세요','#e8a33a');
  if(R.mpAll&&R.mpAll.co)toast('팀 · 탈출 지점 '+extracts.map(function(e){return e.id}).join('·')+' · 살아 있는 팀원이 모두 모여야 탈출합니다','#79b665');
  else if(R.mpAll)toast('멀티 · 내 탈출 지점은 '+extracts.map(function(e){return e.id}).join('·')+' 두 곳뿐입니다 (다른 플레이어와 다른 위치) · 미니맵에서 확인하세요','#79b665');
  else if(mp.indoor&&!mp.shaft&&!mp.hosp)toast('실내 맵 · 정문(남쪽)과 후문(북쪽) 두 곳으로 탈출할 수 있습니다','#e8a33a');
  if(mp.bank){
    toast('은행 강도 · 맵 중앙의 은행 안에 정예 경비 6명과 금고가 있습니다. 금고는 E 12초 유지로 열립니다(큰 소음)','#f0c040');
    toast('금고를 열면 경보가 울리고 은행 셔터가 25초 봉쇄되며, 외곽에서 정예 증원 6웨이브가 몰려옵니다. 금고 안에는 이 맵에서만 나오는 초고가 물품이 하나 들어 있습니다 (정규 ₩150만 · 기밀 ₩450만 · 극비 ₩1,400만)','#e0533f');
  }
  if(mp.prison){
    toast('교도소 폭동 · 감방 문은 전부 잠겨 있습니다. 구획마다 전기 제어실(E '+CTL_HOLD+'초 유지)을 해킹하면 문이 열립니다 · 제어실은 복도뿐 아니라 구획 바깥벽의 노란 정비 통로로도 들어갈 수 있습니다 (나만 지날 수 있고 통과 중에는 매우 느려집니다)','#e07a3a');
    toast('경비(청색)와 죄수(주황)는 서로 적대합니다 · 일정 간격으로 무작위 구획에서 폭동이 터지고 경비가 몰려갑니다. 싸우는 사이에 움직이세요','#e0533f');
    toast('붉은 점 감방 = 수감자 두목(처치 시 고가 전리품) · 소장(청록 링)이 소장실 카드키를 가지고 있습니다 · 제어실 2곳째 해킹 시 진압대 출동','#4fd1c5');
  }
  if(mp.hosp){
    toast('병원 (복층) · 1층 로비와 2층 병동은 계단 A·B(바닥 원 위에 0.8초 서 있기)로 이어집니다. 탈출: 1층 정문·응급 후문 / 2층 옥상 헬기장(10초 · 큰 소음)','#5fd0a8');
    toast('상자 대부분이 치료 아이템입니다 · 의료 약품 앰풀·의료 드론 모듈을 모아 제작소에서 치료 연막탄·치료 드론을 만드세요','#79e08a');
    toast('2층 약제 저장고는 잠겨 있습니다 · 카드키는 1층 검사실의 원무과 금고 · 안에 최상급 치료템과 정예 경비 2명','#4fd1c5');
  }
  if(mp.melee)toast('백병전 구역 · 스캐브는 전부 칼만 듭니다. 총소리를 내면 사방에서 달려오니 거리를 벌리며 하나씩 처리하세요 · 뒤에서 칼(우클릭)로 기절','#d6453a');
  if(R.pickRoom)toast('락픽 전용 방이 이 맵 어딘가에 1곳 있습니다 · 카드키·해킹 등 다른 방법으로는 열리지 않고 락픽(문에서 E로 설치, 10초 후 개방)으로만 열립니다 · 미니맵에 주황색 락픽 표시','#e8a33a');
  if(mp.fac&&R.fac){
    toast('공단 · 제1 압연동·제2 조립동·제3 제련동, 중앙 용광로, 철로 위 화물 열차, 저장 탱크 단지, 고철 야적장으로 이뤄진 공장 단지입니다 · 공장동 안에는 상자가 많습니다','#a566e0');
    toast('공단 · 노란 화살표 컨베이어 벨트는 진행 방향으로 밀어냅니다 (스캐브도) · 벨트 위에서는 기계 소음에 발소리가 절반으로 묻힙니다 · 벨트 방향 스위치(E)로 모든 벨트를 반대로 돌릴 수 있습니다 (미니맵 삼각형)','#c9b458');
    toast('열차 사이 틈·건물 사이 통로·출입구 앞·주요 이동로의 증기 배관 '+R.fac.vents.length+'곳은 '+VENT_P+'초 주기로 분출합니다 · 하얗게 깜빡이면 '+VENT_WARN+'초 뒤 터짐 · 방어구 무시 피해와 밀쳐내기 (스캐브도 휘말림)','#e6eef2');
    toast('크레인 제어실(E '+CRANE_HOLD+'초 유지)을 가동하면 '+CRANE_T+'초 뒤 하역 지점에 최상급 보급 화물(정제 강철 다량)이 떨어집니다 · 굉음에 스캐브가 몰려들고, 낙하 지점에 있으면 깔립니다','#e8c23a');
  }
  if(mp.alt){toast('황무지 · 스캐브는 없습니다. 맵 곳곳의 유물 제단 '+R.alt.length+'기(미니맵 주황 마름모)가 전부입니다','#e8a33a');toast('제단에서 E '+ALT_HOLD+'초를 유지하면 석실 입구가 봉쇄되고 수호자(근접형)가 솟아납니다 · 모두 처치해야 문이 열리고 유물 상자가 나타납니다','#c27cf0')}
  if(mp.snow){toast('눈 위에는 발자국이 남습니다 · 90초마다 눈보라가 몰아칩니다','#9ad0e8');
    toast('밖에 있으면 체온이 떨어집니다 (눈보라 때 4배) · 드럼통(미니맵 주황 점) 옆에 멈춰 서면 점화, 건물 안은 60%까지 회복','#ffb347');
    toast('산비탈 2곳(미니맵 붉은 점선) · 총성·폭발이 쌓이면 눈사태 (소음기는 덜 쌓임) · 건물 안은 안전하고, 쓸려 나간 자리에서 묻힌 고급 상자가 드러납니다','#ff9a7a');
    toast('중앙의 얼어붙은 호수 · 발자국이 안 남는 지름길이고 한복판에 고급 상자가 있습니다 · 뛰거나 폭발이 나면 얼음이 깨집니다','#cfefff')}
  if(mineCount()>0)toast('대인지뢰 ×'+mineCount()+' 지참 · G 를 누르면 즉시 설치(X 로 위력 선택), E 로 회수. 스캐브만 밟고 폭발 범위에는 나도 휘말립니다','#4fd1c5');
  if(mp.mines){
    toast('지뢰밭 폐기지 · 붉은 점선 지대에 지뢰가 숨어 있습니다 (미니맵에도 표시). 밟으면 큰 피해와 폭발음','#d9843a');
    toast('C 살금걸음으로 가까이 가면 경고음이 빨라지고, 70px 안에서는 지뢰가 표시됩니다. E 0.5초 유지로 해체하면 지뢰 부품을 6~10개 얻고, 귀환 후 제작소에서 부품 n개로 위력 n 지뢰를 만들어 G 로 설치할 수 있습니다','#e8a33a');
    toast('지대 안 상자는 한 단계 높고, 스캐브도 지뢰를 밟습니다 · 표시된 지뢰는 총으로 터뜨릴 수 있습니다','#e0533f');
  }
  if(mp.lab){
    toast('지하 연구소 · 비상등뿐이라 시야 38m · 조명이 켜진 구역만 멀리 보입니다','#7aa2ff');
    toast('발전기 3대(E 8초 유지)로 구역 조명 · 엘리베이터 전원 복구 · 전부 켜면 중앙 격리실 개방 (가동음에 스캐브가 몰립니다)','#e8a33a');
    toast('비상 계단은 전력 없이 쓸 수 있지만 14초 걸리고 소음이 납니다','#e0533f');
  }
  if(mp.rad){
    toast('방사능 폐광 · 바위를 파낸 좁은 갱도와 채굴실 12곳. 탈출구는 3곳(A·B·C)이고 모퉁이 방에서 시작합니다','#5fe0c0');
    toast('방사선 구역은 채굴실 '+R.radZ.length+'곳에 숨어 있습니다. 경고 표지판과 가이거 계수기 소리(빨라질수록 가까움)로 판단하세요','#5fe0c0');
    toast('구역 안에서는 피폭이 쌓여 방어구 무시 지속 피해를 받습니다 · 정화 필터(10초 면역)·제독제(피폭 제거) · 구역 안 상자는 한 단계 높고 신화 보관함이 있습니다','#e8a33a');
  }
  if(mp.turret){
    toast('자동 포탑이 감시 중입니다 · 원뿔에 걸리면 잠시 뒤 사격 · 벽과 연막으로 피하세요','#e8a33a');
    toast('포탑마다 같은 번호의 제어기가 있습니다 · E '+TUR_HOLD+'초 유지로 해킹하면 그 포탑이 스캐브(멀티는 적 플레이어도)를 공격합니다','#4fd1c5');
  }
  if(mp.port){
    toast('항구 야간 · 맵 전체가 어둡고 시야는 약 '+Math.round(PORT_R/12)+'m 입니다. 회전하는 서치라이트(원뿔)에 걸리면 경보가 울립니다','#3aa0c8');
    toast('배전함 '+R.port.brk.length+'곳(E '+BRK_HOLD+'초 유지)을 해킹하면 그 구역 서치라이트가 꺼지고 근처 보안실(A~D) 카드키를 얻습니다 · 미니맵에 서치라이트 방향이 표시됩니다','#e8a33a');
    toast('컨테이너 사이 좁은 길로 빛을 피하세요 · 살금걸음(C)은 발각 속도를 늦춥니다','#e8a33a');
  }
  if(mp.ally)toast('동료 스캐브가 합류했습니다 · 쓰러지면 E 5초 유지(소생) 또는 H(치료 아이템 사용) · 당신이 쓰러지면 동료가 가방의 치료 아이템으로 구해줍니다','#79b665');
  if(mp.ally)toast('기본 상태에서는 가까이 따라옵니다 · 휠 클릭으로 보낼 위치를 지정하면 수색 후 복귀합니다','#79b665');
  if(mp.gas)toast(mp.indoor?'독가스 방 4~5곳: 방어구 무시 초당 4 피해 · 방 안 전리품은 한 단계 높습니다 · 정화 필터는 10초간 면역':'독가스 구역: 방어구 무시 초당 4 피해 · 구역 안 전리품은 한 단계 높습니다 · 정화 필터/제독제 권장','#b9d94a');
  if(mp.vault&&!mp.pv){
    toast('보안실 A·B 는 잠겨 있습니다 · 카드키: '+R.capKeys.map(function(id){return id+'=정예 경비대장'}).concat(R.safeKeys.map(function(id){return id+'=경비실 금고'})).join(' / '),'#4fd1c5');
    toast('경비대장을 처치하면 경보가 울려 90초간 스캐브가 그 지점으로 집결합니다','#e0533f');
  }
}
/* 탈출 성공 시 모든 장비·전리품을 보관함으로 반입 (가득 차면 가치 낮은 것부터 자동 판매) */
function bankRaid(){
  var list=[];
  ['helmet','armor','pack','rig'].forEach(function(t){if(P.eq[t])list.push(gearItem(t,P.eq[t]))});
  for(var i=0;i<3;i++)if(P.w[i])list.push({k:'weapon',w:P.w[i],r:WEAP[P.w[i].id].rar,n:1});
  if(P.mel)list.push(meleeItem(P.mel.id));
  list=list.concat(P.inv);
  Object.keys(P.ga||{}).forEach(function(c){var g=P.ga[c],left=g.n;while(left>0){var q=Math.min(60,left);list.push({k:'ammo',cal:c,c:g.c,n:q});left-=q}});
  MEDNAMES.forEach(function(m){if(P.pouch&&P.pouch[m]>0)list.push({k:'med',id:m,n:P.pouch[m]})});
  list.forEach(function(it){delete it.start});
  list.sort(function(a,b){return itemValue(b)-itemValue(a)});
  var sold=0,soldN=0;
  list.forEach(function(it){if(!stashAdd(it)){sold+=Math.round(itemValue(it)*SELL);soldN++}});
  SAVE.cash+=sold;
  list.sort(function(a,b){return itemRar(b)-itemRar(a)});
  return {list:list,sold:sold,soldN:soldN};
}
function endRaid(kind){if(R&&R.range&&state==='raid'){if(kind==='quit'||kind==='extract')rangeFinish();else rangeDown();return}
  if(R&&R.tut&&state==='raid'){tutFinish(kind);return}
  if(kind!=='extract'&&kind!=='quit'&&kind!=='mia'&&admOn('god')){P.hp=P.maxhp;return}
  if(state==='raid'&&(kind==='dead'||kind==='gas'||kind==='mine'||kind==='rad'||kind==='steam'||kind==='crane'||kind==='reactor'||kind==='drum')&&tryAllyRescue(kind))return;
  if(state!=='raid')return;
  if(R.mpAll&&window.MPG)MPG.ended(kind);
  state='result';closeLoot();$('inv').hidden=true;$('hud').hidden=true;
  var secs=Math.round(R.total-R.time),mm=Math.floor(secs/60),ss=secs%60;
  var tm=mm+'분 '+ss+'초';
  var val=carriedValue(),box=$('resBox'),h='',m=R.mode,kit=kitRows(R.kitIn,kitSnap());
  SAVE.raids++;
  var lootA=P.inv.filter(function(it){return !it.start}).sort(function(a,b){return itemValue(b)-itemValue(a)}),
      lootL=lootA.slice(0,25).map(function(it){var inf=itemInfo(it);return inf.name+(it.n>1?' ×'+it.n:'')});
  if(kind==='extract'){
    var gain=val-R.startVal;SAVE.ext++;SAVE.total+=Math.max(0,gain);SAVE.best=Math.max(SAVE.best,gain);
    if(!SAVE.kitRem)SAVE.kitRem={};Object.keys(P.kitRem||{}).forEach(function(m){if(P.kitRem[m]>0&&medCount(m)>0)SAVE.kitRem[m]=P.kitRem[m]});
    var bk=bankRaid(),list=bk.list;
    h='<h2 class="ok">탈출 성공</h2><p class="why">탈출 지점('+(R.exitId||'')+')으로 무사히 빠져나왔습니다. 모든 장비가 보관함에 반입되었습니다.</p>'+
      (bk.soldN?'<p class="why" style="color:#e8a33a">보관함이 가득 차 '+bk.soldN+'개를 자동 판매했습니다 (+₩'+fmt(bk.sold)+')</p>':'')+stashWarn().replace('class="rowbar"','class="why"')+
      '<div class="sum"><span>맵</span><b>'+R.map.name+'</b><span>작전 모드</span><b style="color:'+m.col+'">'+m.name+'</b><span>생존 시간</span><b>'+tm+'</b><span>스캐브 처치</span><b>'+P.kills+'</b><span>가져온 장비 총가치</span><b>₩'+fmt(val)+'</b><span>출격 대비 손익</span><b style="color:'+(gain>=0?'#79b665':'#e0533f')+'">'+(gain>=0?'+':'−')+'₩'+fmt(Math.abs(gain))+'</b></div>'+
      '<div class="sub" style="margin-top:0">가져온 물품</div><div class="carry">'+list.slice(0,40).map(function(it){var inf=itemInfo(it);return '<div><span style="color:'+RC[itemRar(it)]+'">'+inf.name+(it.n>1?' ×'+it.n:'')+'</span><span>'+inf.sub+'</span></div>'}).join('')+(list.length>40?'<div><span>… 외 '+(list.length-40)+'개</span><span></span></div>':'')+'</div>'+
      '<div class="btns"><button class="btn primary" id="again" type="button">보관함으로</button></div>';
  }else{
    SAVE.dead++;
    var why=kind==='mia'?'제한 시간 안에 탈출하지 못해 실종(MIA) 처리되었습니다.':kind==='quit'?'작전을 포기했습니다.':kind==='gas'?'독가스에 중독되어 쓰러졌습니다.':kind==='mine'?'지뢰가 터져 쓰러졌습니다.':kind==='rad'?'방사선에 피폭되어 쓰러졌습니다.':kind==='steam'?'증기 분출에 휘말려 쓰러졌습니다.':kind==='cold'?'체온이 바닥나 얼어붙었습니다.':kind==='aval'?'눈사태에 휩쓸렸습니다.':kind==='drum'?'폭발 드럼통에 휘말려 쓰러졌습니다.':kind==='reactor'?'반응로 폭발에 휘말려 쓰러졌습니다.':kind==='crane'?'떨어지는 크레인 화물에 깔렸습니다.':R.mpKillBy?R.mpKillBy+'에게 쓰러졌습니다.':'스캐브에게 쓰러졌습니다.';
    h='<h2 class="bad">'+(kind==='mia'?'실종':kind==='quit'?'작전 포기':'사망')+'</h2><p class="why">'+why+' 가지고 있던 모든 무장과 아이템을 잃었습니다.</p>'+
      '<div class="sum"><span>맵</span><b>'+R.map.name+'</b><span>작전 모드</span><b style="color:'+m.col+'">'+m.name+'</b><span>생존 시간</span><b>'+tm+'</b><span>스캐브 처치</span><b>'+P.kills+'</b><span>잃은 장비 총가치</span><b style="color:#e0533f">−₩'+fmt(val)+'</b></div>'+
      '<div class="btns"><button class="btn primary" id="again" type="button">보관함으로</button></div>';
  }
  if(!SAVE.runlog)SAVE.runlog=[];
  SAVE.runlog.push({ts:Date.now(),map:R.map.name,mode:m.name,res:kind,sec:secs,kills:P.kills|0,v0:Math.round(R.startVal),v1:Math.round(val),loot:lootL,lootN:lootA.length,kit:kit,adm:R.admUsed?1:undefined});
  if(SAVE.runlog.length>30)SAVE.runlog=SAVE.runlog.slice(-30);
  box.innerHTML=h;var kb=box.querySelector('.btns');if(kb)kb.insertAdjacentHTML('beforebegin',kitFold(kit,kind,true));persist();try{if(window.XZC)XZC.flush()}catch(e){}
  $('result').hidden=false;
  if(R.mpAll&&window.MPG)MPG.afterEnd(kind);
}

/* ============ UPDATE ============ */
function update(dt){
  if(paused)return;
  admTick();
  R.time-=dt;if(R.time<=0){R.time=0;endRaid('mia');return}
  R.clock+=dt;updEnv(dt);updThrow(dt);if(R.range)rangeTick(dt);else if(R.tut)tutTick(dt);
  if(R.pickJobs)for(var pj=R.pickJobs.length-1;pj>=0;pj--){var job=R.pickJobs[pj];job.t-=dt;if(job.target)job.target.pickT=Math.max(0,job.t);if(job.t<=0){openLock(job.target||{cell:job.cell},'락픽 완료');R.pickJobs.splice(pj,1)}}
  var i;
  /* aim & camera */
  if(TI.on){mouse.x=CW/2+(P.x-cam.x)*SC+Math.cos(TI.aim)*TI.aimDist*SC;mouse.y=CH/2+(P.y-cam.y)*SC+Math.sin(TI.aim)*TI.aimDist*SC}
  mouse.fx=mouse.x;mouse.fy=mouse.y;
  mouse.wx=cam.x+(mouse.fx-CW/2)/SC;mouse.wy=cam.y+(mouse.fy-CH/2)/SC;
  P.ang=Math.atan2(mouse.wy-P.y,mouse.wx-P.x);
  /* movement */
  var mx=(keys.KeyD?1:0)-(keys.KeyA?1:0),my=(keys.KeyS?1:0)-(keys.KeyW?1:0),moving=mx||my;if(TI.on){keys.ShiftLeft=!!(TI.sprint&&!sneakOn&&TI.moveId!=null);if(TI.moveId!=null){mx=TI.mx;my=TI.my;moving=mx||my}}
  if(moving){var l=Math.hypot(mx,my);mx/=l;my/=l}
  if(sneakOn&&(keys.ShiftLeft||keys.ShiftRight)){sneakOn=false;toast('살금걸음 해제','#79b665')}
  P.sneak=sneakOn;
  P.sprint=!!(moving&&!P.downed&&(keys.ShiftLeft||keys.ShiftRight)&&!P.sneak&&!P.exhaust&&P.sta>0);
  if(P.sprint){P.sta-=(P.boost>0||P.spdT>0?0:22)*dt;if(P.sta<=0){P.sta=0;P.exhaust=true}}else{P.sta=Math.min(100,P.sta+(moving?10:16)*dt);if(P.exhaust&&P.sta>30)P.exhaust=false}
  var speed=P.sprint?235:P.sneak?80:140;
  var slow=1-((P.eq.armor?P.eq.armor.c:0)*.015+(P.eq.helmet?P.eq.helmet.c:0)*.005);
  speed*=slow;if(R.hatches&&inHatch()){speed*=PR_HATCH_SLOW;if(!P.inHatch){P.inHatch=true;toast('정비 통로 · 나만 지날 수 있습니다. 좁아서 매우 느리게 기어가며 총·칼을 쓸 수 없습니다','#e8a33a')}}else P.inHatch=false;if(P.heal)speed*=.55;if(P.rel)speed*=.92;if(P.cur===3)speed*=1.08;
  if(P.cur===3&&P.mel)speed*=meleeStats().spd;
  var wsl=curW();if(wsl&&WEAP[wsl.id].slow)speed*=1-WEAP[wsl.id].slow;if(P.boost>0)speed*=1.18;if(P.spdT>0)speed*=P.spdM;if(P.frostT>0)speed*=.6;
  if(P.downed)speed=CRAWL_SPD;
  P.spd=moving?speed:0;
  if(R.lake){if(!P.downed)speed*=coldSpeed()*(P.wet?.45:1)*(R.aval?avalSlow():1);P.spd=moving?speed:0;snowMove(mx,my,speed,moving,dt)}
  else if(moving)moveEnt(P,mx*speed*dt,my*speed*dt);
  if(R.map.snow)stampPrints(dt);
  stampScavPrints(dt);
  P.noise=(!moving?40:P.sprint?380:P.sneak?70:170)*R.bz;if(R.fac&&P.onBelt)P.noise*=.5;
  if(SET.rng.snd&&moving&&!P.downed){sndFx(P.x,P.y,P.noise,P.ang,'a')}
  var camLd=.12+.23*clamp(((P.scopeM||1)-1)/.9,0,1);
  cam.x+=((P.x+(mouse.wx-P.x)*camLd)-cam.x)*Math.min(1,dt*9);
  cam.y+=((P.y+(mouse.wy-P.y)*camLd)-cam.y)*Math.min(1,dt*9);
  if(R.range)rangeCam();
  /* weapons */
  if(P.fireT>0)P.fireT-=dt;
  P.recoil=Math.max(0,P.recoil-dt*.12);
  if(P.flash>0)P.flash-=dt;if(P.knifeAnim>0)P.knifeAnim-=dt;
  var w=curW();
  if(TI.on){if(TI.aimId!=null&&TI.fire){mouse.down=true;mouse.press=true}}
  if(mouse.down&&!P.heal&&!P.downed){
    if(P.cur===3){if(P.fireT<=0)knifeAttack()}
    else if(w){
      var d=WEAP[w.id];
      if(P.fireT<=0&&(d.auto||mouse.press)){
        if(P.rel&&P.rel.shell&&w.mag.n>0)P.rel=null;
        if(!P.rel){if(w.mag.n>0)fire(w);else startReload()}
      }
    }
  }
  mouse.press=false;if(TI.on&&(TI.aimId==null||!TI.fire))mouse.down=false;
  if(P.rel){
    var rl=P.rel;rl.t+=dt;
    if(rl.t>=rl.dur){
      var wd=WEAP[rl.w.id];
      if(rl.shell){
        if(removeAmmo(wd.cal,rl.c,1)>0){rl.w.mag.n++;rl.w.mag.cls=rl.c;rl.w.sel=rl.c;sfxTick(520,.04,.06)}
        rl.t=0;
        if(rl.w.mag.n>=wd.mag||ammoCount(wd.cal,rl.c)<=0)P.rel=null;
      }else{
        var take=removeAmmo(wd.cal,rl.c,wd.mag-rl.w.mag.n);
        rl.w.mag.n+=take;rl.w.mag.cls=rl.c;rl.w.sel=rl.c;P.rel=null;sfxTick(420,.07,.08);
      }
      if(!$('inv').hidden)renderInv();
    }
  }
  if(P.heal){
    P.heal.t+=dt;
    var hm0=MEDS[P.heal.id];
    if(hm0.rep){
      var tg=P.eq[hm0.repT],kid=P.heal.id,kr=P.kitRem[kid]||0;
      if(!tg||tg.dur>=tg.max||kr<=0){P.heal.t=P.heal.dur+1}
      else{
        var amt=Math.min(hm0.rep/hm0.t*dt,kr,tg.max-tg.dur);
        tg.dur=Math.round((tg.dur+amt)*100)/100;kr=Math.round((kr-amt)*100)/100;P.kitRem[kid]=kr;
        if(tg.dur>0)tg.warned=false;
        if(kr<=0.01){P.kitRem[kid]=0;takeMed(kid);toast(hm0.name+' 소진','#e8a33a');P.heal.t=P.heal.dur+1}
        else if(tg.dur>=tg.max)P.heal.t=P.heal.dur+1;
      }
    }
    if(P.heal.t>=P.heal.dur&&P.heal.ally){var amd=MEDS[P.heal.id];if(P.heal.ally.coop)MPG.heal(P.heal.ally,P.heal.id);else if(P.heal.ally.down)reviveAlly(P.heal.ally,amd.hp||0);else{var ha=P.heal.ally;ha.hp=Math.min(ha.maxhp,ha.hp+(amd.hp||0));ha.hpShow=2.5;addFloater(ha.x,ha.y-18,'+'+Math.round(amd.hp||0),'#79b665');toast('동료 치료 · '+amd.name+' · 체력 '+Math.round(ha.hp),'#79b665');sfxTick(700,.12,.07,'triangle')}P.heal=null}
    else if(P.heal.t>=P.heal.dur){var md=MEDS[P.heal.id];if(md.hot)P.hot={rate:md.hp/md.hot,t:md.hot};else P.hp=Math.min(P.maxhp,P.hp+md.hp);if(md.boost){P.boost=md.boost;P.sta=100;P.exhaust=false}if(md.filt)P.filtT=Math.max(P.filtT||0,md.filt);if(md.spdT){P.spdM=Math.max(P.spdT>0?P.spdM:1,md.spdM);P.spdT=Math.max(P.spdT||0,md.spdT)}if(md.visT){P.visM=Math.max(P.visT>0?P.visM:1,md.visM);P.visT=Math.max(P.visT||0,md.visT)}if(md.anti){P.tox=0;P.rad=0}if(md.flatRed){P.guardRed=Math.max(P.guard>0?P.guardRed:0,md.flatRed);P.guard=Math.max(P.guard,md.guardTime)}
      if(md.upT){if(md.upA){P.upA=Math.max(P.upAT>0?P.upA:0,md.upA);P.upAT=Math.max(P.upAT,md.upT)}if(md.upH){P.upH=Math.max(P.upHT>0?P.upH:0,md.upH);P.upHT=Math.max(P.upHT,md.upT)}}
      if(md.rep){var eg=P.eq[md.repT],kl=P.kitRem[P.heal.id]||0;toast(md.name+' 사용 · '+(md.repT==='helmet'?'헬멧 ':'방탄복 ')+(eg?Math.ceil(eg.dur)+'/'+eg.max:'-')+(kl>0?' · 키트 잔량 '+Math.ceil(kl)+'/'+md.rep:''),'#79b665')}
      P.burn=0;if(!md.rep)toast((md.upT||md.filt||md.spdT||md.visT)?md.name+' 사용 · '+medDesc(md):md.flatRed?md.name+' 사용 · 피해 −'+md.flatRed+' / '+md.guardTime+'초':MEDS[P.heal.id].name+' 사용 · 체력 '+Math.round(P.hp),'#79b665');P.heal=null;sfxTick(700,.12,.07,'triangle')}
  }
  if(P.heal&&P.heal.ally&&!P.heal.ally.coop&&P.heal.ally.ally&&(P.heal.ally.dead||dist(P.x,P.y,P.heal.ally.x,P.heal.ally.y)>150)){var rf2={k:'med',id:P.heal.id,n:1};if(!lootAdd(rf2))dropItem(rf2);toast('동료가 멀어져 치료가 취소됐습니다 · 아이템 반환','#e8a33a');P.heal=null;if(!$('inv').hidden)renderInv()}
  if(P.heal&&P.heal.ally&&P.heal.ally.coop&&window.MPG){var mt0=MPG.mateById(P.heal.ally.id);if(!mt0||dist(P.x,P.y,mt0.x,mt0.y)>150){var rf={k:'med',id:P.heal.id,n:1};if(!lootAdd(rf))dropItem(rf);toast('팀원이 멀어져 치료가 취소됐습니다 · 아이템 반환','#e8a33a');P.heal=null;if(!$('inv').hidden)renderInv()}}
  if(P.downed){P.downT-=dt;if(P.downT<=0){P.downed=false;P.noRescue=true;P.hp=0;endRaid('dead');return}}
  if(P.hurt>0)P.hurt-=dt;if(P.hitT>0)P.hitT-=dt;
  /* v159: 체력 감소 시각 효과 */
  if(P.hpPrev==null||P.hpPrev<P.hp-30)P.hpPrev=P.hp;
  if(P.hp<P.hpPrev-.01){var lossV=P.hpPrev-P.hp;
    P.dmgFx=Math.min(1,(P.dmgFx||0)*.5+.3+lossV/P.maxhp*2.2);P.trailHold=.35;
    for(var bi=0,bn2=Math.min(22,3+Math.round(lossV/4));bi<bn2;bi++){var ba=(P.hitDir||0)+Math.PI+rnd(-.9,.9),bs=rnd(40,200);parts.push({x:P.x,y:P.y,vx:Math.cos(ba)*bs,vy:Math.sin(ba)*bs,t:0,life:rnd(.25,.6),col:Math.random()<.5?'#b8261b':'#e0533f'})}
    if(lossV>=12&&decals.length<90)decals.push({x:P.x+rnd(-10,10),y:P.y+rnd(-10,10),r:rnd(8,8+Math.min(14,lossV/3))});
    var hb=$('hpBar');if(hb){hb.classList.remove('hpHit');void hb.offsetWidth;hb.classList.add('hpHit')}}
  P.hpPrev=P.hp;
  if(P.dmgFx>0)P.dmgFx=Math.max(0,P.dmgFx-dt*1.4);
  if(P.trailHold>0)P.trailHold-=dt;
  if(P.hpTrail==null||P.hpTrail<P.hp)P.hpTrail=P.hp;else if(!(P.trailHold>0))P.hpTrail=Math.max(P.hp,P.hpTrail-P.maxhp*.35*dt);
  if(P.spdT>0){P.spdT-=dt;if(P.spdT<=0){P.spdT=0;toast('가속 효과 종료','#e8a33a')}}
  if(P.visT>0){P.visT-=dt;if(P.visT<=0){P.visT=0;toast('시야 확장 효과 종료','#e8a33a')}}
  if(P.boost>0)P.boost-=dt;if(P.guard>0)P.guard=Math.max(0,P.guard-dt);
  if(P.upAT>0){P.upAT-=dt;if(P.upAT<=0){P.upAT=0;P.upA=0;toast('방탄복 강화 효과 종료','#e8a33a')}}
  if(P.upHT>0){P.upHT-=dt;if(P.upHT<=0){P.upHT=0;P.upH=0;toast('헬멧 강화 효과 종료','#e8a33a')}}
  if(P.hot){P.hp=Math.min(P.maxhp,P.hp+P.hot.rate*dt);P.hot.t-=dt;if(P.hot.t<=0||P.hp>=P.maxhp)P.hot=null}
  if(P.burn>0){P.burn-=dt;P.burnT=(P.burnT||0)+dt;if(P.burnT>=.5){P.burnT=0;if(!(P.downed&&R.mpAll))P.hp-=3;P.hurt=Math.max(P.hurt,.25);addFloater(P.x,P.y-20,'-3','#ff8a3a');if(P.hp<=0){P.hp=0;endRaid('dead');return}}}
  /* extraction */
  var inZone=null;
  for(i=0;i<extracts.length;i++){var ez=extracts[i];if(dist(P.x,P.y,ez.x,ez.y)<ez.r){
    if(ez.power!=null&&!labGenOn(ez.power)){if(R.clock>(R.exMsg||0)){R.exMsg=R.clock+5;toast(ez.id+' 정전 · 발전기 '+(ez.power+1)+' 가동이 필요합니다','#e0533f')}continue}
    inZone=ez;break}}
  if(inZone&&R.mpAll&&R.mpAll.co&&window.MPG){var tm=MPG.team(inZone);
    if(tm.here<tm.all){if(R.clock>(R.exMsg||0)){R.exMsg=R.clock+3;toast('팀원을 기다리는 중 · '+tm.here+'/'+tm.all+'명 도착','#e8a33a')}inZone=null}}
  if(inZone&&!P.downed){
    R.exT=inZone.t||6;P.exT+=dt;R.exitId=inZone.id;
    if(inZone.noisy){R.exN=(R.exN||0)-dt;if(R.exN<=0){R.exN=2;alertScavs(P.x,P.y,900)}}
    if(P.exT>=R.exT){endRaid('extract');return}
  }else P.exT=Math.max(0,P.exT-dt*2);
  /* interaction target */
  var best=null,bd=72;
  for(i=0;i<conts.length;i++){var c=conts[i],dd=dist(P.x,P.y,c.x,c.y);if(!c.buried&&dd<bd&&los(P.x,P.y,c.x,c.y)){bd=dd;best=c}}
  if(hasPick())solids.forEach(function(door){if(door.kind!=='lock'||door.cell)return;var d0=dist(P.x,P.y,door.x+door.w/2,door.y+door.h/2);if(d0>=52||d0>=bd)return;var lk=conts.filter(function(x){return x.lock&&x.rect===door})[0];if(!lk)lk=door.pickCont||(door.pickCont={lock:true,vid:door.vid||'문',name:'잠긴 문',x:0,y:0,w:18,h:18,rect:door});lk.x=door.x+door.w/2;lk.y=door.y+door.h/2;bd=d0;best=lk});
  if(R.prison&&hasPick())R.prison.cells.forEach(function(ce){if(!ce.locked)return;var d0=dist(P.x,P.y,ce.door.x+ce.door.w/2,ce.door.y+ce.door.h/2);if(d0<52&&d0<bd){bd=d0;best=ce.door.pickCont||(ce.door.pickCont={lock:true,vid:'감방',name:'잠긴 감방 문',x:ce.door.x+ce.door.w/2,y:ce.door.y+ce.door.h/2,w:18,h:18,rect:ce.door,cell:ce})}});
  if(P.downed)best=null;R.near=best;
  if(keys.KeyE&&best&&best.gen&&!best.sw&&(!best.on||turRehack(best))&&!lootC&&!paused){
    R.gc=(R.gc||0)+dt;R.gcN=(R.gcN||0)-dt;
    if(R.gcN<=0){R.gcN=2;alertScavs(best.x,best.y,(best.brk||best.ctl||best.trt||best.rv)?340:best.vlt?900:650);if(!best.brk&&!best.trt)sfxTick(130,.25,.08,'sawtooth')}
    if(R.gc>=genHold(best)){R.gc=0;R.gcN=0;useGen(best)}
  }else{R.gc=0;R.gcN=0}
  R.dm=null;
  if(R.mines.length&&!lootC&&!paused&&!P.downed){var dmn=nearMine(52);if(dmn&&(!best||dist(P.x,P.y,dmn.x,dmn.y)<bd)){R.dm=dmn;R.near=null}}
  if(R.barr&&R.barr.length&&!lootC&&!paused&&!P.downed&&!R.dm){var dbn=nearBarr(46);if(dbn&&(!best||dist(P.x,P.y,dbn.x,dbn.y)<bd)){R.dm=dbn;R.near=null}}
  if(keys.KeyE&&R.dm){
    if(R.dcM!==R.dm){R.dcM=R.dm;R.dc=0;R.dcN=0}
    R.dc+=dt;R.dcN-=dt;
    if(R.dcN<=0){R.dcN=1.6;if(!R.dm.own)alertScavs(R.dm.x,R.dm.y,300)}
    if(R.dc>=defT(R.dm))defuseMine(R.dm);
  }else{R.dc=0;R.dcM=null}
  updAllyIx(dt,best,bd);updPlant(dt);
  R.mt=(R.mpAll&&window.MPG&&!lootC&&!paused&&!P.downed&&!P.heal)?MPG.mateNear(100):(!R.mpAll&&R.allies&&!lootC&&!paused&&!P.downed&&!P.heal&&!R.da)?allyNear(100):null;
  if(lootC&&(dist(P.x,P.y,lootC.x,lootC.y)>120)){closeLoot();$('inv').hidden=true}
  /* scavs */
  if(R.prison)updPrison(dt);
  for(i=0;i<scavs.length;i++){var zs=scavs[i];if(R.mpAll&&window.MPG&&MPG.zFollow(zs))MPG.zStep(zs,dt);else{zs.wasF=false;updScav(zs,dt)}}
  if(R.allies)updAllies(dt);
  /* bullets */
  updBullets(dt);
  for(i=parts.length-1;i>=0;i--){var p=parts[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>p.life)parts.splice(i,1)}
  for(i=floaters.length-1;i>=0;i--){var f=floaters[i];f.t+=dt;f.y-=26*dt;if(f.t>1.1)floaters.splice(i,1)}
  if(R.snd)for(i=R.snd.length-1;i>=0;i--){R.snd[i].t+=dt;if(R.snd[i].t>SND_FX_T)R.snd.splice(i,1)}
  shake=Math.max(0,shake-dt*14);
  if(mouse.hitm>0)mouse.hitm-=dt;
  if(R.mpAll&&window.MPG)MPG.tick(dt);
}
function updBullets(dt){
  for(var i=bullets.length-1;i>=0;i--){
    var b=bullets[i],sx=b.x,sy=b.y,nx=sx+b.vx*dt,ny=sy+b.vy*dt,dx=nx-sx,dy=ny-sy,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
    var tHit=len,hitRect=false,hr=null,minx=Math.min(sx,nx),maxx=Math.max(sx,nx),miny=Math.min(sy,ny),maxy=Math.max(sy,ny),j;
    for(j=0;j<solids.length;j++){var r=solids[j];
      if(r.riv||r.x>maxx||r.x+r.w<minx||r.y>maxy||r.y+r.h<miny)continue;
      var t=rayRect(sx,sy,ux,uy,r,tHit);if(t<tHit){tHit=t;hitRect=true;hr=r}}
    if(R.mines.length&&b.src==='p'&&!b.gl){var bm=bulletMine(sx,sy,ux,uy,tHit);if(bm){bullets.splice(i,1);explodeMine(bm,'b');continue}}
    var target=null,rtgt=null;
    if(b.src==='p'||b.src==='a'||b.src==='r'||b.src==='t'){
      for(j=0;j<scavs.length;j++){var s=scavs[j];if(s.dead||(s.subj&&s.cage))continue;
        var t2=rayCircle(sx,sy,ux,uy,s.x,s.y,s.r,tHit);if(t2<tHit){tHit=t2;target=s;hitRect=false}}
      if(R.mpAll&&window.MPG&&b.src!=='t'&&(b.src!=='a'||b.dr)){
        var rl=MPG.alive();for(j=0;j<rl.length;j++){var rp=rl[j];if(rp.id===b.owner||MPG.same(b.owner,rp.id))continue;var t7=rayCircle(sx,sy,ux,uy,rp.x,rp.y,14,tHit);if(t7<tHit){tHit=t7;target=null;rtgt=rp;hitRect=false}}
        if(b.src==='r'&&state==='raid'&&!R.spec&&!MPG.same(b.owner,null)){var t8=rayCircle(sx,sy,ux,uy,P.x,P.y,P.r,tHit);if(t8<tHit){tHit=t8;target=P;rtgt=null;hitRect=false}}
      }
      if(b.src==='t'&&R.mpAll&&window.MPG){
        var tl=MPG.alive();for(j=0;j<tl.length;j++){var tp=tl[j];if(tp.id===b.owner||MPG.same(b.owner,tp.id))continue;var t10=rayCircle(sx,sy,ux,uy,tp.x,tp.y,14,tHit);if(t10<tHit){tHit=t10;target=null;rtgt=tp;hitRect=false}}
        if(state==='raid'&&!R.spec&&b.owner!==MPG.myId()&&!MPG.same(b.owner,null)){var t11=rayCircle(sx,sy,ux,uy,P.x,P.y,P.r,tHit);if(t11<tHit){tHit=t11;target=P;rtgt=null;hitRect=false}}
      }
    }else{
      var t3=state==='raid'&&!R.spec?rayCircle(sx,sy,ux,uy,P.x,P.y,P.r,tHit):Infinity;if(t3<tHit){tHit=t3;target=P;hitRect=false}
      if(R.mpAll&&window.MPG){var zl=MPG.alive();for(j=0;j<zl.length;j++){if(zl[j].id===R.spec)continue;var t9=rayCircle(sx,sy,ux,uy,zl[j].x,zl[j].y,14,tHit);if(t9<tHit){tHit=t9;target=null;hitRect=false;rtgt=zl[j]}}}
      for(j=0;j<cdrones.length;j++){var cd2=cdrones[j];if(cd2.hp<=0)continue;var t6=rayCircle(sx,sy,ux,uy,cd2.x,cd2.y,cd2.r,tHit);if(t6<tHit){tHit=t6;target=cd2;hitRect=false}}
      if(R.allies)for(j=0;j<R.allies.length;j++){var al2=R.allies[j];if(al2.dead||al2.down)continue;var t4=rayCircle(sx,sy,ux,uy,al2.x,al2.y,al2.r,tHit);if(t4<tHit){tHit=t4;target=al2;hitRect=false}}
      if(b.fac)for(j=0;j<scavs.length;j++){var e5=scavs[j];if(e5.dead||e5.faction===b.fac||(e5.cage&&e5.cage.locked))continue;var t5=rayCircle(sx,sy,ux,uy,e5.x,e5.y,e5.r,tHit);if(t5<tHit){tHit=t5;target=e5;hitRect=false}}
    }
    if(b.src==='p'&&b.fx==='inc'&&R.lake)incTrail(b,sx,sy,ux,uy,Math.min(tHit,len));
    if(b.gl){
      var ex=null;
      if(target||rtgt||hitRect)ex=Math.max(0,tHit-4);else if(b.dist+len>=b.maxD)ex=Math.max(0,b.maxD-b.dist);
      if(ex!=null){bullets.splice(i,1);glBlast(sx+ux*ex,sy+uy*ex,b.dmg,b.src==='r'?b.owner:null);if(state!=='raid'&&!R.spec)return;continue}
      b.x=nx;b.y=ny;b.dist+=len;continue;
    }
    if(rtgt){spark(sx+ux*tHit,sy+uy*tHit,'#b8362a',5);bullets.splice(i,1);continue} /* 다른 플레이어: 피해는 맞은 사람 기기에서 계산 */
    if(target===P&&b.src==='r'){
      var dmgR=b.dmg*(1-b.fall*clamp((b.dist+tHit)/(b.rng||b.maxD),0,1)*.5),hzR=hitZoneRay(P,sx,sy,ux,uy,tHit),hp0=P.hp;
      R.mpHitBy=b.owner;R.mpHitT=R.clock;
      hurtPlayer(dmgR,b.cls,Math.atan2(-b.vy,-b.vx),false,sx+ux*tHit,sy+uy*tHit,b.fx,hzR);
      MPG.hit(b.owner,hp0-P.hp,hzR==='head');
      bullets.splice(i,1);if(state!=='raid')return;continue;
    }
    if(target){
      var dmg=b.dmg*(1-b.fall*clamp((b.dist+tHit)/(b.rng||b.maxD),0,1)*.5);
      var hx=sx+ux*tHit,hy=sy+uy*tHit,hz=target.drone?null:hitZoneRay(target,sx,sy,ux,uy,tHit);
      if(target===P&&b.src==='s')P.scavHitT=R.clock;
      if(target===P&&b.src==='t'&&b.owner){R.mpHitBy=b.owner;R.mpHitT=R.clock}
      if(b.src==='t'&&target!==P)hitScavByTurret(target,dmg,b.cls,hz,b.fx);else if(target.drone)hitCombat(target,dmg,hx,hy);else if(target===P)hurtPlayer(dmg,b.cls,Math.atan2(-b.vy,-b.vx),false,hx,hy,b.fx,hz);else if(target.ally)hitAlly(target,dmg,b.cls,hz,b.fx,Math.atan2(-b.vy,-b.vx));else if(b.src==='s')hitScavFromScav(target,dmg,b.cls,hz,b.fx,b.owner);
      else hitScav(target,dmg,b.cls,hz,b.src==='a'?'ally':b.src==='r'?'remote':'bullet',hx,hy,angDiff(Math.atan2(b.vy,b.vx),target.ang)<Math.PI/2,b.fx,b.suppressed,b.src==='r'?b.owner:null);
      incImpact(b,hx,hy);bullets.splice(i,1);continue;
    }
    if(hitRect){incImpact(b,sx+ux*(tHit-6),sy+uy*(tHit-6));spark(sx+ux*tHit,sy+uy*tHit,'#d9c27a',4);if(hr&&hr.kind==='barr')barrHit(hr,b.dmg);if(hr&&hr.kind==='drum')drumHit(hr,b);if(hr&&hr.rock&&R.sh&&R.sh.f&&(b.src==='p'||b.src==='r'||b.src==='a'))shaftChip(sx+ux*(tHit+4),sy+uy*(tHit+4),b.dmg,18);bullets.splice(i,1);continue}
    b.x=nx;b.y=ny;b.dist+=len;
    if(b.dist>b.maxD){incImpact(b,b.x,b.y);bullets.splice(i,1)}
  }
}

/* ============ RENDER ============ */
function computeVis(){
  var cand=[],i;
  for(i=0;i<solids.length;i++){var r=solids[i];if(r.x>P.x+VIS_R||r.x+r.w<P.x-VIS_R||r.y>P.y+VIS_R||r.y+r.h<P.y-VIS_R||r.riv||r.kind==='drum')continue;cand.push(r)}
  R.cand=cand;
  var N=180,poly=[];
  for(i=0;i<N;i++){
    var a=i/N*TAU,dx=Math.cos(a),dy=Math.sin(a),t=VIS_R;
    for(var j=0;j<cand.length;j++){var h=rayRect(P.x,P.y,dx,dy,cand[j],t);if(h<t)t=h}
    if(thrZ.length)t=smokeCut(P.x,P.y,dx,dy,t);
    poly.push(P.x+dx*(t+1),P.y+dy*(t+1));
  }
  R.visPoly=poly;
  /* 원격 시야원: 설치한 감시 C4 + 정찰 드론 (벽에 막힘) */
  var rv=[],mx=CW/SC/2+80,my=CH/SC/2+80;
  function addRv(x,y,rad){
    if(Math.abs(x-cam.x)>mx+rad||Math.abs(y-cam.y)>my+rad)return;
    var cd=[],k,j,pl=[];
    for(k=0;k<solids.length;k++){var q=solids[k];if(q.riv||q.x>x+rad||q.x+q.w<x-rad||q.y>y+rad||q.y+q.h<y-rad||q.kind==='drum')continue;cd.push(q)}
    for(k=0;k<72;k++){var a2=k/72*TAU,ux=Math.cos(a2),uy=Math.sin(a2),t2=rad;
      for(j=0;j<cd.length;j++){var h2=rayRect(x,y,ux,uy,cd[j],t2);if(h2<t2)t2=h2}
      pl.push(x+ux*(t2+1),y+uy*(t2+1))}
    rv.push({x:x,y:y,r:rad,cand:cd,poly:pl});
  }
  for(i=0;i<R.mines.length;i++){var cm=R.mines[i];if(!cm.dead&&cm.own&&cm.ty===C4_TY)addRv(cm.x,cm.y,C4_VIS)}
  for(i=0;i<scouts.length;i++){var sd0=scouts[i];addRv(sd0.x,sd0.y,sd0.r);
    /* v67: 감시 드론 탐지 원 안은 벽·어둠과 상관없이 항상 시야가 있다 */
    if(!sd0.bomb&&Math.abs(sd0.x-cam.x)<=mx+SCOUT_DET&&Math.abs(sd0.y-cam.y)<=my+SCOUT_DET){
      var fp=[],fk;for(fk=0;fk<48;fk++){var fa=fk/48*TAU;fp.push(sd0.x+Math.cos(fa)*SCOUT_DET,sd0.y+Math.sin(fa)*SCOUT_DET)}
      rv.push({x:sd0.x,y:sd0.y,r:SCOUT_DET,cand:[],poly:fp})}}
  for(i=0;i<cdrones.length;i++)addRv(cdrones[i].x,cdrones[i].y,CDRONE_VIS);
  R.rv=rv;
}
/* 저격류(단발·사거리 1200+)를 들면 시야 반경이 늘고, 어두운 맵(연구소·항구 야간)에서는 조준 방향 원뿔로 더 멀리 보인다 */
function darkReach(base,x,y){
  var sm=P.scopeM||1,k=clamp((sm-1)/.9,0,1),half=.26+.08*k,da=Math.abs(Math.atan2(y-P.y,x-P.x)-P.ang);
  da=Math.abs(((da+Math.PI)%TAU+TAU)%TAU-Math.PI);
  return base*sm*(da<=half?1.45+.9*k:1);
}
function darkCone(c,base){
  var sm=P.scopeM||1,k=clamp((sm-1)/.9,0,1),reach=base*sm*(1.45+.9*k),half=.26+.08*k;
  c.fillStyle='rgba(0,0,0,1)';c.beginPath();c.moveTo(P.x,P.y);c.arc(P.x,P.y,reach,P.ang-half,P.ang+half);c.closePath();c.fill();
}
function canSee(x,y){
  if(admOn('see')||(R&&R.range))return true;
  if(R.rv)for(var q=0;q<R.rv.length;q++){var rs=R.rv[q];if(Math.abs(rs.x-x)<=rs.r&&Math.abs(rs.y-y)<=rs.r&&dist(x,y,rs.x,rs.y)<=rs.r&&los(rs.x,rs.y,x,y,rs.cand))return true}
var d=dist(x,y,P.x,P.y);if(d>VIS_R)return false;if(R.map.lab&&d>darkReach(LAB_R,x,y)&&!labLit(x,y))return false;if(R.map.port&&d>darkReach(PORT_R,x,y)&&!portLit(x,y))return false;if(thrZ.length&&d>0&&smokeCut(P.x,P.y,(x-P.x)/d,(y-P.y)/d,d)<d)return false;return los(P.x,P.y,x,y,R.cand)}
/* ===== 리소스팩: 나·적·탄환을 PNG 로 바꾼다. 모양만 바뀌고 판정은 그대로. 이 기기에만 저장 ===== */
var PACK_SLOTS=[['me','나',34],['foe','적 (스캐브 · 적 플레이어)',34],['bm','내 탄환',18],['bf','적 탄환',18]];
var PACK={},PIMG={},packMsg='';
function packClean(o){
  if(!o||typeof o.d!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(o.d)||o.d.length>200000)return null;
  return {d:o.d,s:Math.max(50,Math.min(250,Math.round(+o.s)||100)),r:(Math.round(+o.r)||0)&3};
}
function packApply(all){
  PACK={};PIMG={};
  PACK_SLOTS.forEach(function(sl){var o=packClean(all&&all[sl[0]]);if(!o)return;PACK[sl[0]]=o;var im=new Image();im.src=o.d;PIMG[sl[0]]=im});
}
function packSave(){try{LS.setItem('xz.pack',JSON.stringify(PACK));return true}catch(e){packMsg='저장 공간이 부족해 이번 접속에서만 적용됩니다';return false}}
try{packApply(JSON.parse(LS.getItem('xz.pack')||'{}'))}catch(e){}
function packReady(k){var im=PIMG[k];return !!(im&&im.complete&&im.naturalWidth)}
/* 현재 좌표의 원점에 그림을 그린다. 그림의 오른쪽이 바라보는(날아가는) 방향 */
function packFail(k,e){delete PIMG[k];window.__xzErr('리소스팩 '+k+' · 기본 모양으로 되돌림',e)}
function packDraw(k,ang,face){
  try{packDrawRaw(k,ang,face)}catch(e){ctx.restore();packFail(k,e)}
}
function packDrawRaw(k,ang,face){
  var o=PACK[k],im=PIMG[k],base=k==='me'||k==='foe'?34:18,sc=base*o.s/100/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*sc,h=im.naturalHeight*sc;
  ctx.save();ctx.rotate(ang);if(Math.cos(face)<0)ctx.scale(1,-1);ctx.rotate(o.r*Math.PI/2);ctx.drawImage /* 왼쪽을 볼 때는 상하를 뒤집어 그림이 거꾸로 서지 않게 */(im,-w/2,-h/2,w,h);ctx.restore();
}
function packHuman(k,x,y,ang,wlen,flash){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  ctx.lineCap='round';ctx.strokeStyle='#0c0e0b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(4,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  ctx.strokeStyle='#3b3f38';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(4,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  if(flash>0){ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(8+wlen,5,6+Math.random()*4,0,TAU);ctx.fill()}
  packDraw(k,0,ang);ctx.restore();
}
function packKind(isP,kind){
  if(isP)return 'me';
  if(!kind||kind==='ally'||kind==='remm'||kind==='subj')return null;
  return 'foe';
}
function packRows(){
  var h='<div class="setsec">리소스팩 (PNG · 그림의 오른쪽이 앞 · 이 기기에만 저장)</div>';
  PACK_SLOTS.forEach(function(sl){var k=sl[0],o=PACK[k];
    h+='<div class="setrow"><span style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#161a14">'+(o?'<img alt="" src="'+o.d+'" style="max-width:40px;max-height:40px;transform:rotate('+o.r*90+'deg)">':'<small>기본</small>')+'</span><span class="sn">'+sl[1]+(o?'<small>크기 '+o.s+'%</small>':'')+'</span>'+
      '<button type="button" class="btn sm" data-pk="pick" data-k="'+k+'">PNG 선택</button>'+
      (o?'<button type="button" class="btn sm" data-pk="small" data-k="'+k+'" aria-label="작게">−</button><button type="button" class="btn sm" data-pk="big" data-k="'+k+'" aria-label="크게">＋</button><button type="button" class="btn sm" data-pk="rot" data-k="'+k+'">↻ 회전</button><button type="button" class="btn sm" data-pk="del" data-k="'+k+'">기본으로</button>':'')+
      '<input type="file" accept="image/png,image/*" data-pf="'+k+'" hidden></div>';
  });
  h+='<div class="btns"><button class="btn" type="button" data-pk="export">팩 파일로 저장</button><button class="btn" type="button" data-pk="import">팩 파일 불러오기</button><input type="file" accept=".json,application/json" data-pf="pack" hidden></div>';
  if(packMsg)h+='<p class="why">'+packMsg+'</p>';
  return h;
}
function packClick(t){
  var a=t.dataset.pk,k=t.dataset.k,o=PACK[k];packMsg='';
  if(a==='pick'){$('setBox').querySelector('[data-pf="'+k+'"]').click();return}
  if(a==='import'){$('setBox').querySelector('[data-pf="pack"]').click();return}
  if(a==='export'){
    if(!Object.keys(PACK).length){packMsg='먼저 PNG 를 하나 이상 넣어 주세요';renderSettings();return}
    var u=URL.createObjectURL(new Blob([JSON.stringify({xzpack:1,slots:PACK})],{type:'application/json'})),l=document.createElement('a');
    l.href=u;l.download='extractzero-pack.json';document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);return}
  if(!o)return;
  if(a==='del'){delete PACK[k];delete PIMG[k]}
  else if(a==='rot')o.r=(o.r+1)&3;
  else o.s=Math.max(50,Math.min(250,o.s+(a==='big'?10:-10)));
  packSave();renderSettings();
}
function packFile(inp){
  var f=inp.files&&inp.files[0],k=inp.dataset.pf;inp.value='';if(!f)return;packMsg='';
  var fail=function(m){packMsg=m;renderSettings()};
  if(f.size>8e6){fail('파일이 너무 큽니다 (8MB 이하)');return}
  var rd=new FileReader();rd.onerror=function(){fail('파일을 읽지 못했습니다')};
  if(k==='pack'){
    rd.onload=function(){var j=null;try{j=JSON.parse(rd.result)}catch(e){}
      if(!j||j.xzpack!==1||!j.slots){fail('리소스팩 파일이 아닙니다');return}
      packApply(j.slots);packSave();renderSettings()};
    rd.readAsText(f);return}
  rd.onload=function(){var im=new Image();
    im.onerror=function(){fail('그림 파일이 아닙니다')};
    im.onload=function(){try{
      var m=Math.min(1,128/Math.max(im.width,im.height)),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(im.width*m));c.height=Math.max(1,Math.round(im.height*m));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      PACK[k]={d:c.toDataURL('image/png'),s:100,r:0};var n=new Image();n.onload=renderSettings;n.src=PACK[k].d;PIMG[k]=n;packSave();renderSettings()}catch(e){window.__xzErr('PNG 처리',e)}};
    im.src=rd.result};
  rd.readAsDataURL(f);
}
function drawHuman(x,y,ang,body,head,wlen,flash,isP,kind,sw){
  var pk=packKind(isP,kind);if(pk&&packReady(pk)){packHuman(pk,x,y,ang,wlen,flash);return}
  if(vq()>=2){drawHumanHQ(x,y,ang,body,head,wlen,flash);return}
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  ctx.strokeStyle='#0c0e0b';ctx.lineWidth=4;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(4,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  ctx.strokeStyle='#3b3f38';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(4,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  if(flash>0){ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(8+wlen,5,6+Math.random()*4,0,TAU);ctx.fill()}
  ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,0,8,14,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=head;ctx.beginPath();ctx.arc(1,0,7,0,TAU);ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawHumanHQ(x,y,ang,body,head,wlen,flash){
  var q=GFX.q,bx=4+wlen*.5;
  ctx.save();ctx.translate(x,y);
  /* 그림자 */
  ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();ctx.ellipse(3.5,5,9.5,15,ang,0,TAU);ctx.fill();
  if(q>=3){ctx.fillStyle='rgba(0,0,0,.13)';ctx.beginPath();ctx.ellipse(4.2,6.2,12,18,ang,0,TAU);ctx.fill()}
  ctx.rotate(ang);ctx.lineCap='round';ctx.lineJoin='round';
  /* 총: 개머리판 · 몸통 · 총열 · 윗면 하이라이트 */
  ctx.strokeStyle='#0c0e0b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-1,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  ctx.strokeStyle='#2b2d26';ctx.lineWidth=3.6;ctx.beginPath();ctx.moveTo(-1,5);ctx.lineTo(5,5);ctx.stroke();
  ctx.strokeStyle='#23261f';ctx.lineWidth=3.8;ctx.beginPath();ctx.moveTo(5,5);ctx.lineTo(4+wlen*.58,5);ctx.stroke();
  ctx.strokeStyle='#4b5046';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(4+wlen*.58,5);ctx.lineTo(4+wlen,5);ctx.stroke();
  ctx.strokeStyle='rgba(190,198,180,.45)';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(5,3.9);ctx.lineTo(4+wlen*.9,3.9);ctx.stroke();
  /* 팔 + 장갑 */
  var arm=shade(body,-.28);
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=5.6;ctx.beginPath();ctx.moveTo(0,9.5);ctx.lineTo(6.5,5.6);ctx.moveTo(0,-9.5);ctx.lineTo(bx,4.2);ctx.stroke();
  ctx.strokeStyle=arm;ctx.lineWidth=4.2;ctx.beginPath();ctx.moveTo(0,9.5);ctx.lineTo(6.5,5.6);ctx.moveTo(0,-9.5);ctx.lineTo(bx,4.2);ctx.stroke();
  ctx.fillStyle='#262922';ctx.beginPath();ctx.arc(7,5.4,2.5,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(bx+.5,4.2,2.5,0,TAU);ctx.fill();
  /* 배낭 */
  ctx.fillStyle=shade(body,-.4);ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(-6.2,0,3.6,8.8,0,0,TAU);ctx.fill();ctx.stroke();
  /* 몸통 */
  var g=ctx.createRadialGradient(-2.5,-4.5,1,0,0,16);g.addColorStop(0,shade(body,.26));g.addColorStop(.58,body);g.addColorStop(1,shade(body,-.34));
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,8,14,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.5;ctx.stroke();
  /* 어깨 + 가슴 조끼 선 */
  ctx.fillStyle=shade(body,-.14);ctx.beginPath();ctx.arc(.5,-10.4,3.5,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(.5,10.4,3.5,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(3.6,-8);ctx.lineTo(3.6,8);ctx.stroke();
  /* 탑뷰 디테일: 방탄 플레이트 · 탄창 파우치 · 어깨끈 · 팔꿈치 패드 · 무전기 */
  ctx.fillStyle=shade(body,-.3);ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=.8;
  ctx.beginPath();ctx.roundRect?ctx.roundRect(1.8,-6,4.4,12,1.6):ctx.rect(1.8,-6,4.4,12);ctx.fill();ctx.stroke();
  for(var pi=0;pi<3;pi++){ctx.fillStyle='#1c1e19';ctx.fillRect(4.6,-6.2+pi*4.2,2.2,3.2);ctx.strokeRect(4.6,-6.2+pi*4.2,2.2,3.2)}
  ctx.strokeStyle='rgba(0,0,0,.38)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-1,-10.6);ctx.lineTo(3,-1.5);ctx.moveTo(-1,10.6);ctx.lineTo(3,1.5);ctx.stroke();
  ctx.fillStyle='#15170f';ctx.fillRect(-3.6,-11.6,2.4,3);ctx.fillStyle='#262922';ctx.beginPath();ctx.arc(3.6,-9.4,1.4,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(3.6,9.4,1.4,0,TAU);ctx.fill();
  /* 머리 / 헬멧 */
  var hg=ctx.createRadialGradient(-1.4,-2.2,.8,1,0,8);hg.addColorStop(0,shade(head,.34));hg.addColorStop(.6,head);hg.addColorStop(1,shade(head,-.32));
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(1,0,7,0,TAU);ctx.fill();ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(1,0,5.3,Math.PI*1.08,Math.PI*1.62);ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.34)';ctx.beginPath();ctx.ellipse(5.2,0,1.8,4.3,0,0,TAU);ctx.fill();
  /* 총구 화염 */
  if(flash>0){
    var fx=8+wlen,fr=q>=3?15+Math.random()*7:8+Math.random()*4;
    if(q>=3){
      ctx.globalCompositeOperation='lighter';
      var fg=ctx.createRadialGradient(fx,5,0,fx,5,fr);fg.addColorStop(0,'rgba(255,248,200,.95)');fg.addColorStop(.35,'rgba(255,190,80,.7)');fg.addColorStop(1,'rgba(255,120,30,0)');
      ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,5,fr,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(255,226,140,.85)';ctx.lineWidth=1.6;ctx.beginPath();
      for(var fi=0;fi<5;fi++){var fa=(Math.random()-.5)*1.1,fl=10+Math.random()*13;ctx.moveTo(fx,5);ctx.lineTo(fx+Math.cos(fa)*fl,5+Math.sin(fa)*fl)}
      ctx.stroke();ctx.globalCompositeOperation='source-over';
    }else{ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(fx,5,fr,0,TAU);ctx.fill()}
  }
  ctx.restore();
  /* 주변 바닥을 비추는 발사광 */
  if(flash>0&&q>=3){
    var mx=x+Math.cos(ang)*(8+wlen)-Math.sin(ang)*-5,my=y+Math.sin(ang)*(8+wlen)+Math.cos(ang)*-5;
    mx=x+Math.cos(ang)*(8+wlen)-Math.sin(ang)*5;my=y+Math.sin(ang)*(8+wlen)+Math.cos(ang)*5;
    ctx.save();ctx.globalCompositeOperation='lighter';
    var lg=ctx.createRadialGradient(mx,my,0,mx,my,120);lg.addColorStop(0,'rgba(255,200,110,.30)');lg.addColorStop(1,'rgba(255,160,60,0)');
    ctx.fillStyle=lg;ctx.beginPath();ctx.arc(mx,my,120,0,TAU);ctx.fill();ctx.restore();
  }
}
function render(){
  ctx.setTransform(1,0,0,1,0,0);
  ctx.shadowColor='rgba(0,0,0,0)';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;try{ctx.imageSmoothingQuality='high'}catch(_){}
  ctx.fillStyle='#0b0d0b';ctx.fillRect(0,0,cv.width,cv.height);
  if(!R||!P)return;
  var z=DPR*SC,vw=CW/SC,vh=CH/SC;
  var sxk=(Math.random()-.5)*shake,syk=(Math.random()-.5)*shake;
  var vx=cam.x-vw/2+sxk,vy=cam.y-vh/2+syk;if(typeof SFX==='object'){SFX.vx=vx;SFX.vy=vy}
  ctx.setTransform(z,0,0,z,-vx*z,-vy*z);
  var i,j,now=performance.now()/1000;
  computeVis();
  /* ground */
  var gst=drawGround(vx,vy,vw,vh);
  ctx.strokeStyle=R.map.tf;ctx.lineWidth=1.5;ctx.beginPath();
  if(gst==='grass'||gst==='dirt')for(i=0;i<tufts.length;i++){var tf=tufts[i];if(tf[0]<vx||tf[0]>vx+vw||tf[1]<vy||tf[1]>vy+vh)continue;ctx.moveTo(tf[0],tf[1]);ctx.lineTo(tf[0]+2,tf[1]-5-tf[2]*4);ctx.moveTo(tf[0]+4,tf[1]);ctx.lineTo(tf[0]+5,tf[1]-4)}
  ctx.stroke();
  if(GFX.q>=2&&(gst==='grass'||gst==='dirt')){ctx.strokeStyle='rgba(255,255,255,.07)';ctx.lineWidth=1;ctx.beginPath();
    for(i=0;i<tufts.length;i++){var tg=tufts[i];if(tg[0]<vx||tg[0]>vx+vw||tg[1]<vy||tg[1]>vy+vh)continue;ctx.moveTo(tg[0]+2,tg[1]);ctx.lineTo(tg[0]+4+tg[2]*2,tg[1]-7-tg[2]*5);ctx.moveTo(tg[0]-2,tg[1]);ctx.lineTo(tg[0]-3,tg[1]-4)}
    ctx.stroke()}
  ctx.strokeStyle='#05070a';ctx.lineWidth=6;ctx.strokeRect(0,0,W,H);
  for(i=0;i<decals.length;i++){var dc=decals[i];if(dc.x<vx-30||dc.x>vx+vw+30||dc.y<vy-30||dc.y>vy+vh+30)continue;ctx.fillStyle='rgba(70,18,14,.55)';ctx.beginPath();ctx.arc(dc.x,dc.y,dc.r,0,TAU);ctx.fill()}
  /* floors */
  for(i=0;i<floors.length;i++){var fl=floors[i];if(fl.x>vx+vw||fl.x+fl.w<vx||fl.y>vy+vh||fl.y+fl.h<vy)continue;ctx.fillStyle=fl.col;ctx.fillRect(fl.x,fl.y,fl.w,fl.h);
    ctx.strokeStyle='rgba(255,255,255,.04)';ctx.lineWidth=1;ctx.beginPath();for(var gx=fl.x+40;gx<fl.x+fl.w;gx+=40){ctx.moveTo(gx,fl.y);ctx.lineTo(gx,fl.y+fl.h)}
    if(GFX.q>=2)for(var gy=fl.y+40;gy<fl.y+fl.h;gy+=40){ctx.moveTo(fl.x,gy);ctx.lineTo(fl.x+fl.w,gy)}
    ctx.stroke();if(GFX.q>=2){ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=4;ctx.strokeRect(fl.x+2,fl.y+2,fl.w-4,fl.h-4)}}
  /* 시설 이름표 */
  if(R.comps){ctx.textAlign='center';ctx.font='700 44px "Noto Sans KR",sans-serif';for(i=0;i<R.comps.length;i++){var cm=R.comps[i];if(!cm.n)continue;if(cm.x<vx-300||cm.x>vx+vw+300||cm.y<vy-60||cm.y>vy+vh+60)continue;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(cm.n,cm.x+1.5,cm.y+1.5);ctx.fillStyle='rgba(215,222,200,.8)';ctx.fillText(cm.n,cm.x,cm.y)}}
  if(R.hatches){ctx.font='700 12px "Noto Sans KR",sans-serif';for(i=0;i<R.hatches.length;i++){var ht=R.hatches[i];if(ht.x>vx+vw||ht.x+ht.w<vx||ht.y>vy+vh||ht.y+ht.h<vy)continue;ctx.fillStyle='rgba(138,122,48,.22)';ctx.fillRect(ht.x,ht.y,ht.w,ht.h);ctx.strokeStyle='rgba(232,163,58,.6)';ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.strokeRect(ht.x+1,ht.y+1,ht.w-2,ht.h-2);ctx.setLineDash([]);ctx.fillStyle='#e8c23a';ctx.textAlign='center';ctx.fillText('정비 통로',ht.x+ht.w/2,ht.y+ht.h/2+4)}}
  /* zones */
  for(i=0;i<spawns.length;i++){var sp=spawns[i];if(R.mpAll&&(i!==R.spIdx||R.spec))continue;if(sp.x<vx-120||sp.x>vx+vw+120||sp.y<vy-120||sp.y>vy+vh+120)continue;
    ctx.strokeStyle=i===R.spIdx?'#4aa3e0':'#35454f';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(sp.x,sp.y,46,0,TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=i===R.spIdx?'#4aa3e0':'#5b6a72';ctx.font='700 12px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.fillText('SPAWN',sp.x,sp.y+4)}
  for(i=0;i<extracts.length;i++){var ex=extracts[i];if(ex.x<vx-150||ex.x>vx+vw+150||ex.y<vy-150||ex.y>vy+vh+150)continue;
    var pul=.5+.5*Math.sin(now*3),off=ex.power!=null&&!labGenOn(ex.power),rgb=off?'224,83,63':'121,182,101';
    ctx.fillStyle='rgba('+rgb+','+(.1+.08*pul)+')';ctx.beginPath();ctx.arc(ex.x,ex.y,ex.r,0,TAU);ctx.fill();
    ctx.strokeStyle=off?'#e0533f':'#79b665';ctx.lineWidth=3;ctx.setLineDash([14,10]);ctx.lineDashOffset=-now*20;ctx.beginPath();ctx.arc(ex.x,ex.y,ex.r,0,TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=off?'#f0a090':'#b9e0a6';ctx.font='900 20px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('탈출 '+ex.id+(off?' · 정전':''),ex.x,ex.y+7)}
  if(R.hosp)drawStairs(now,vx,vy,vw,vh);
  if(R.range)drawRangeWorld();else if(R.tut)drawTutWorld(now);
  if(R.map.snow)drawSnowGround(now,vx,vy,vw,vh);
  /* footprints (snow) */
  for(i=0;i<prints.length;i++){var fp=prints[i],fage=R.clock-fp.t;if(fage>fp.life)continue;
    if(fp.x<vx-20||fp.x>vx+vw+20||fp.y<vy-20||fp.y>vy+vh+20)continue;
    if(fp.own==='s'&&(fp.q||!canSee(fp.x,fp.y)))continue;
    drawPrint(fp,clamp(1-fage/fp.life,0,1)*(fp.own==='s'?.95:fp.k===2?.95:fp.k===0?.45:.7));
  }
  /* alarm panels */
  for(i=0;i<alarms.length;i++){var am=alarms[i];if(am.x<vx-40||am.x>vx+vw+40||am.y<vy-40||am.y>vy+vh+40)continue;if(!canSee(am.x,am.y))continue;
    var abl=am.used?0:(.5+.5*Math.sin(now*5+am.ph));
    ctx.fillStyle=am.used?'#3a3d38':'#5a1f18';ctx.fillRect(am.x-9,am.y-9,18,18);
    ctx.strokeStyle=am.used?'#55584f':'rgba(224,83,63,'+(.5+.5*abl)+')';ctx.lineWidth=2;ctx.strokeRect(am.x-9,am.y-9,18,18);
    ctx.fillStyle=am.used?'#55584f':'rgba(255,120,100,'+(.4+.6*abl)+')';ctx.beginPath();ctx.arc(am.x,am.y,4,0,TAU);ctx.fill();
    if(!am.used){ctx.fillStyle='#e0533f';ctx.font='700 10px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('경보기',am.x,am.y-14)}}
  /* toxic gas */
  for(i=0;i<gasZ.length;i++){var gz=gasZ[i];if(gz.rect){drawGasRoom(gz,now,vx,vy,vw,vh);continue}if(gz.x+gz.r<vx||gz.x-gz.r>vx+vw||gz.y+gz.r<vy||gz.y-gz.r>vy+vh)continue;
    drawGasCloud(gz,now);}
  if(R.fac)drawFactory(now,vx,vy,vw,vh);
  if(R.mines.length||blasts.length)drawMines(now,vx,vy,vw,vh);
  if((R.barr&&R.barr.length)||R.gb)drawBarr(now);
  if(R.radZ&&R.radZ.length)drawRadSigns(now,vx,vy,vw,vh);
  /* containers, corpses */
  for(i=0;i<conts.length;i++){var c=conts[i];if(c.buried||c.x<vx-40||c.x>vx+vw+40||c.y<vy-40||c.y>vy+vh+40)continue;if(!canSee(c.x,c.y))continue;c.seen=1;
    if(c.gen){if(vq()>=1&&c.w&&c.h&&!c.crn){ctx.fillStyle='rgba(0,0,0,.26)';ctx.fillRect(c.x-c.w/2+4,c.y-c.h/2+5,c.w,c.h)}drawGen(c,now);continue}
    if(c.lock){ctx.fillStyle='#e0533f';ctx.font='900 18px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(LN(c.vid),c.x,c.y+6);continue}
    if(c.corpse){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.ang||0);if(c.sp)ctx.scale(1.4,1.4);lyingBody(c.pc||'#4a2a24','#8a6a58',true);ctx.restore();
      if(c.pc){ctx.fillStyle=c.pc;ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(c.name+(c.items.length?'':' (빈 시체)'),c.x,c.y+24)}
      if(c.sp&&c.items.length){var cp=.5+.5*Math.sin(now*4+c.x),cg=ctx.createRadialGradient(c.x,c.y,6,c.x,c.y,46);cg.addColorStop(0,c.spc+'88');cg.addColorStop(1,c.spc+'00');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(c.x,c.y,46,0,TAU);ctx.fill();ctx.strokeStyle=c.spc;ctx.globalAlpha=.55+.45*cp;ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x,c.y,24+4*cp,0,TAU);ctx.stroke();ctx.globalAlpha=1;ctx.font='900 13px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(c.sp+' 시체',c.x+1,c.y-33);ctx.fillStyle=c.spc;ctx.fillText(c.sp+' 시체',c.x,c.y-34)}}
    else if(c.ground){ctx.fillStyle='#6a5a3a';ctx.beginPath();ctx.arc(c.x,c.y,10,0,TAU);ctx.fill();ctx.strokeStyle='#e8a33a';ctx.lineWidth=1.5;ctx.stroke()}
    else{if(vq()>=1){ctx.fillStyle='rgba(0,0,0,.30)';ctx.fillRect(c.x-c.w/2+3,c.y-c.h/2+4,c.w,c.h)}ctx.fillStyle=CONT_COL[c.tier];ctx.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
      if(vq()>=2){ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(c.x-c.w/2+1,c.y-c.h/2+1,c.w-2,3);ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(c.x-c.w/2+1,c.y+c.h/2-4,c.w-2,3)}ctx.strokeStyle=c.opened?'#2b2b25':(c.tier===3?'rgba(232,163,58,'+(.55+.4*Math.sin(now*3+c.ph))+')':'#a8a48e');ctx.lineWidth=c.tier===3&&!c.opened?2.5:1.5;ctx.strokeRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
      ctx.fillStyle=c.opened?'#1c1e18':'rgba(255,255,255,.18)';ctx.fillRect(c.x-c.w/2+3,c.y-3,c.w-6,3)}}
  /* solids: 그림자 먼저 */
  if(vq()>=1){var sho=GFX.q>=2?7:4;if(GFX.q>=3)gfxShadowRects(vx,vy,vw,vh,sho,3,.14);gfxShadowRects(vx,vy,vw,vh,sho,0,GFX.q>=3?.24:.26)}
  /* solids */
  for(i=0;i<solids.length;i++){var r=solids[i];if(r.x>vx+vw||r.x+r.w<vx||r.y>vy+vh||r.y+r.h<vy)continue;
    if(r.kind==='river'){ctx.fillStyle='#10303f';ctx.fillRect(r.x-.5,r.y-.5,r.w+1,r.h+1);continue}
    if(r.rock){ctx.fillStyle=R.map.terrain?'#2c302b':'#1b1f1a';ctx.fillRect(r.x-.5,r.y-.5,r.w+1,r.h+1);continue}
    if(r.kind==='water'){ctx.fillStyle='#0e2433';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle='rgba(120,180,220,.18)';ctx.lineWidth=2;ctx.beginPath();
      for(var wvx=Math.max(r.x,Math.floor((vx-60)/90)*90);wvx<Math.min(r.x+r.w,vx+vw+60);wvx+=90){var wvy=r.y+28+((wvx/90|0)%3)*26+Math.sin(now*1.2+wvx*.02)*4;ctx.moveTo(wvx,wvy);ctx.lineTo(wvx+46,wvy)}
      ctx.stroke();ctx.fillStyle='#3a4046';ctx.fillRect(r.x,r.y+r.h-8,r.w,8);continue}
    if(r.kind==='silo2')continue;
    if(r.kind==='silo'){var sr=r.sr,scx=r.cx,scy=r.cy;ctx.fillStyle='#4a5048';ctx.beginPath();ctx.arc(scx,scy,sr,0,TAU);ctx.fill();ctx.strokeStyle='#2a2e28';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.08)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(scx,scy,sr*.62,0,TAU);ctx.stroke();ctx.fillStyle='#3a3f38';ctx.beginPath();ctx.arc(scx,scy,sr*.22,0,TAU);ctx.fill();continue}
    if(r.kind==='drum'){drawDrum(r,now);continue}
    if(r.kind==='stack'){var kr=r.w/2;ctx.fillStyle='#2b2723';ctx.beginPath();ctx.arc(r.x+kr,r.y+kr,kr,0,TAU);ctx.fill();ctx.strokeStyle='#6a4a34';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#0c0b0a';ctx.beginPath();ctx.arc(r.x+kr,r.y+kr,kr*.55,0,TAU);ctx.fill();
      for(var sk=0;sk<3;sk++){var so=(now*.35+sk/3)%1;ctx.fillStyle='rgba(120,115,108,'+(.28*(1-so))+')';ctx.beginPath();ctx.arc(r.x+kr+so*60,r.y+kr-so*40,kr*(.5+so*1.2),0,TAU);ctx.fill()}continue}
    if(r.kind==='furn'){var fp=.5+.5*Math.sin(now*2.2),fcx=r.x+r.w/2,fcy=r.y+r.h/2,fg=ctx.createRadialGradient(fcx,fcy,r.w*.2,fcx,fcy,r.w*.95);fg.addColorStop(0,'rgba(255,140,50,'+(.28+.12*fp)+')');fg.addColorStop(1,'rgba(255,90,30,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fcx,fcy,r.w*.95,0,TAU);ctx.fill();
      ctx.fillStyle='#3b2a22';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle='#1a120e';ctx.lineWidth=4;ctx.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4);ctx.fillStyle='#24180f';ctx.beginPath();ctx.arc(fcx,fcy,r.w*.36,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,'+(110+40*fp|0)+',40,'+(.75+.25*fp)+')';ctx.beginPath();ctx.arc(fcx,fcy,r.w*.24,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,220,120,'+(.5+.3*fp)+')';ctx.beginPath();ctx.arc(fcx,fcy,r.w*.11,0,TAU);ctx.fill();continue}
    if(r.kind==='crate')ctx.fillStyle='#6c5a38';else if(r.kind==='mach')ctx.fillStyle='#545a5c';else if(r.kind==='wagon')ctx.fillStyle='#5a3f2c';else if(r.kind==='barrier')ctx.fillStyle='#6b6e68';else if(r.kind==='car')ctx.fillStyle='#4b5560';else if(r.kind==='tank')ctx.fillStyle='#4f5d55';else if(r.kind==='cover')ctx.fillStyle='#8a3a2a';else if(r.kind==='barr')ctx.fillStyle='#8a6a2e';else if(r.kind==='altgate')ctx.fillStyle='#6b2f86';else if(r.kind==='lock')ctx.fillStyle='#5a1f18';else if(r.kind==='cont')ctx.fillStyle=r.col||'#3d5a6e';else if(r.kind==='bed')ctx.fillStyle='#9fb0b3';else if(r.kind==='desk')ctx.fillStyle='#6a5d48';else ctx.fillStyle='#10130f';
    ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.strokeStyle=r.kind?'rgba(0,0,0,.6)':'#5b6358';ctx.lineWidth=r.kind?2:2;ctx.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);
    if(vq()>=2)solidBevel(r);
    if(r.kind==='mach'){ctx.fillStyle='#2a2e30';ctx.fillRect(r.x+8,r.y+8,r.w-16,r.h-16);ctx.fillStyle='#c9a83a';for(var mk=r.x+4;mk<r.x+r.w-8;mk+=16)ctx.fillRect(mk,r.y+r.h-6,8,3)}
    if(r.kind==='wagon'){ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1.5;ctx.beginPath();for(var wk=r.x+20;wk<r.x+r.w-10;wk+=20){ctx.moveTo(wk,r.y+5);ctx.lineTo(wk,r.y+r.h-5)}ctx.stroke()}
    if(r.kind==='crate'){ctx.beginPath();ctx.moveTo(r.x+3,r.y+3);ctx.lineTo(r.x+r.w-3,r.y+r.h-3);ctx.moveTo(r.x+r.w-3,r.y+3);ctx.lineTo(r.x+3,r.y+r.h-3);ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1.5;ctx.stroke()}
    if(r.kind==='cont'){ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1.5;ctx.beginPath();
      if(r.w>r.h){for(var kx=r.x+12;kx<r.x+r.w-4;kx+=12){ctx.moveTo(kx,r.y+4);ctx.lineTo(kx,r.y+r.h-4)}}else{for(var ky=r.y+12;ky<r.y+r.h-4;ky+=12){ctx.moveTo(r.x+4,ky);ctx.lineTo(r.x+r.w-4,ky)}}
      ctx.stroke()}
    if(r.kind==='lock'){var lp=.5+.5*Math.sin(now*3);ctx.strokeStyle='rgba(224,83,63,'+(.6+.4*lp)+')';ctx.lineWidth=2;ctx.beginPath();
      if(r.w>r.h){ctx.moveTo(r.x+4,r.y+r.h/2);ctx.lineTo(r.x+r.w-4,r.y+r.h/2)}else{ctx.moveTo(r.x+r.w/2,r.y+4);ctx.lineTo(r.x+r.w/2,r.y+r.h-4)}
      ctx.stroke();ctx.fillStyle='#e0533f';ctx.beginPath();ctx.arc(r.x+r.w/2,r.y+r.h/2,4,0,TAU);ctx.fill();if(r.cell&&r.cell.pris){ctx.fillStyle=r.cell.boss?'#ff3b2e':'#f0a050';ctx.beginPath();ctx.arc(r.x+r.w/2,r.y+r.h/2,r.cell.boss?10:7,0,TAU);ctx.fill();if(r.cell.boss){ctx.fillStyle='#fff';ctx.font='900 11px sans-serif';ctx.textAlign='center';ctx.fillText('두목',r.x+r.w/2,r.y+r.h/2-14)}}if(r.vid==='격리'){ctx.font='900 16px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('격리실 · 전력 '+R.lab.n+'/3',r.x+r.w/2,r.y+r.h+22)}}}
  if(R.sh&&R.sh.ed){
    var ed=R.sh.ed;ctx.strokeStyle='#6a7262';ctx.lineWidth=3;ctx.beginPath();
    for(var qq=0;qq<ed.length;qq+=4){
      var e1=ed[qq],f1=ed[qq+1],e2=ed[qq+2],f2=ed[qq+3];
      if(Math.max(e1,e2)<vx||Math.min(e1,e2)>vx+vw||Math.max(f1,f2)<vy||Math.min(f1,f2)>vy+vh)continue;
      ctx.moveTo(e1,f1);ctx.lineTo(e2,f2);
    }
    ctx.stroke();
  }
  if(R.port)drawPortLights(now,vx,vy,vw,vh);
  if(R.tur)drawTurrets(now,vx,vy,vw,vh);
  /* bullets */
  ctx.lineCap='round';
  for(i=0;i<bullets.length;i++){var b=bullets[i];if(b.src!=='p'&&!canSee(b.x,b.y))continue;var bl=Math.hypot(b.vx,b.vy),bk=(b.src==='p'||b.src==='a')?'bm':(b.src==='r'&&window.MPG&&MPG.same(b.owner,null))?null:'bf';if(!b.gl&&bk&&packReady(bk)){ctx.save();ctx.translate(b.x,b.y);var ba=Math.atan2(b.vy,b.vx);packDraw(bk,ba,ba);ctx.restore();continue}if(b.gl){ctx.fillStyle='#3d4a2e';ctx.strokeStyle='#e8c46a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(b.x,b.y,4.5,0,TAU);ctx.fill();ctx.stroke();ctx.strokeStyle='rgba(200,200,190,.35)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx/bl*16,b.y-b.vy/bl*16);ctx.stroke();continue}if(GFX.q>=2){var bux=b.vx/bl,buy=b.vy/bl,bp=b.src==='p',btl=GFX.q>=3?36:28;
      ctx.globalCompositeOperation='lighter';
      if(GFX.q>=3){var bg=ctx.createLinearGradient(b.x,b.y,b.x-bux*btl,b.y-buy*btl);bg.addColorStop(0,bp?'rgba(110,170,255,.65)':'rgba(255,150,110,.55)');bg.addColorStop(1,bp?'rgba(60,120,255,0)':'rgba(255,90,50,0)');ctx.strokeStyle=bg;ctx.lineWidth=6}
      else{ctx.strokeStyle=bp?'rgba(110,170,255,.32)':'rgba(255,130,100,.28)';ctx.lineWidth=5}
      ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-bux*btl,b.y-buy*btl);ctx.stroke();
      ctx.strokeStyle=bp?'#cfe4ff':'#ffd0bb';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-bux*20,b.y-buy*20);ctx.stroke();
      ctx.fillStyle=bp?'rgba(225,240,255,.95)':'rgba(255,225,205,.95)';ctx.beginPath();ctx.arc(b.x,b.y,2.2,0,TAU);ctx.fill();
      ctx.globalCompositeOperation='source-over'}
    else{ctx.strokeStyle=(b.src==='p'||b.src==='a')?'#8fc0ff':'#ff9c7a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx/bl*22,b.y-b.vy/bl*22);ctx.stroke()}}
  drawTanks(true,vx,vy,vw,vh,now);
  /* scavs */
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead)continue;if(s.x<vx-40||s.x>vx+vw+40||s.y<vy-40||s.y>vy+vh+40)continue;if(!canSee(s.x,s.y))continue;
    var bodyCol=s.dummy?'#a8873a':s.pris?'#c9772e':R.map.prison?(s.role==='riot'?'#26385f':(s.armor?'#4a6585':'#3f5873')):(s.armor?'#a5503f':'#8a4a3c');
    if(s.subj)drawSubject(s,now);else if(s.guardian)drawGuardian(s,now);else drawHuman(s.x,s.y,s.ang,s.armor?mixCol(bodyCol,RC[s.armor.c]):bodyCol,s.helmet?RC[s.helmet.c]:'#c79a7a',s.melee?11:WEAP[s.w.id].len,s.flash,false,(s.dummy?'dummy':s.pris?'pris':R.map.prison?(s.role==='riot'?'riot':'guard'):s.melee?'melee':'scav')+(s.armor?'+':''),s.melee&&s.meleeT>.5?(.8-s.meleeT)/.3:-1);
    if(s.hpShow>0){var bw=34;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(s.x-bw/2,s.y-26,bw,5);ctx.fillStyle=s.hp/s.maxhp>.4?'#d9d6c3':'#e0533f';ctx.fillRect(s.x-bw/2+1,s.y-25,(bw-2)*clamp(s.hp/s.maxhp,0,1),3)}
    if(s.warden||s.boss){var wc=s.warden?'#4fd1c5':'#ff6a3a';ctx.strokeStyle=wc;ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,19,0,TAU);ctx.stroke();ctx.fillStyle=wc;ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(s.warden?'소장':'두목',s.x,s.y-44)}
    if(s.dummy||s.tutFoe){var dcol=s.dummy?'#e8a33a':'#e0533f';ctx.strokeStyle=dcol;ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,19,0,TAU);ctx.stroke();ctx.fillStyle=dcol;ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(s.dummy?s.dlabel:'연습 적',s.x,s.y-44)}
    if(s.guardian){ctx.strokeStyle='#c27cf0';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(s.x,s.y,24,0,TAU);ctx.stroke();ctx.fillStyle='#c27cf0';ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('수호자',s.x,s.y-44)}
    if(s.captain){ctx.strokeStyle='#4fd1c5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,19,0,TAU);ctx.stroke();ctx.fillStyle='#4fd1c5';ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('경비대장',s.x,s.y-44)}
    if(s.stunT>0){ctx.fillStyle='#e8a33a';ctx.font='900 13px sans-serif';ctx.textAlign='center';ctx.fillText('기절 '+s.stunT.toFixed(1),s.x,s.y-30)}
    else if(s.dummy){}
    else if(s.state==='combat'){ctx.fillStyle='#e0533f';ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.fillText('!',s.x,s.y-30)}
    else if(s.state==='search'){ctx.fillStyle='#e8a33a';ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.fillText('?',s.x,s.y-30)}}
  drawTanks(false,vx,vy,vw,vh,now);
  if(R.mpAll&&window.MPG)MPG.draw(ctx,vx,vy,vw,vh);
  /* player */
  drawAllies(now);var wcur=curW(),wl=P.cur===3?10:WEAP[wcur.id].len;
  if(!R.spec){var phc=P.eq.helmet?RC[P.eq.helmet.c]:'#d8b894';
    if(P.downed){ctx.save();ctx.translate(P.x,P.y);ctx.rotate(P.ang+(P.spd>1?Math.sin(now*7)*.1:0));lyingBody('#cfd3c0',phc,false);ctx.restore()}
    else {var ksw=P.knifeAnim>0?1-P.knifeAnim/KNIFE_T:-1;drawHuman(P.x,P.y,P.ang,'#cfd3c0',phc,wl,P.flash>0?1:0,true,'me',ksw);if(ksw>=0){var mst=meleeStats();knifeFx2D(P.x,P.y,P.ang,ksw,mst.range-2,mst.arc,mst.col,mst.lw+.6)}}}
  if(P.cur===3&&!R.spec&&!P.downed&&!(P.knifeAnim>0)){ctx.save();ctx.translate(P.x,P.y);ctx.rotate(P.ang);var mh=meleeStats();ctx.strokeStyle=mh.col;ctx.lineWidth=mh.lw;ctx.beginPath();ctx.moveTo(10,6);ctx.lineTo(24+(mh.range-64)*.5,6);ctx.stroke();ctx.restore()}
  if(P.hitT>0&&!R.spec){ctx.strokeStyle='rgba(224,83,63,'+clamp(P.hitT,0,1)+')';ctx.lineWidth=5;ctx.beginPath();ctx.arc(P.x,P.y,34,P.hitDir-.5,P.hitDir+.5);ctx.stroke()}
  /* particles */
  for(i=0;i<parts.length;i++){var pp=parts[i];ctx.fillStyle=pp.col;ctx.globalAlpha=clamp(1-pp.t/pp.life,0,1);
    if(GFX.q>=2){ctx.beginPath();ctx.arc(pp.x,pp.y,1.1+1.4*clamp(1-pp.t/pp.life,0,1),0,TAU);ctx.fill()}else ctx.fillRect(pp.x-1.5,pp.y-1.5,3,3)}
  ctx.globalAlpha=1;
  drawThrow(now,vx,vy,vw,vh);drawClus(now);drawBlasts(vx,vy,vw,vh);drawThrowAim();drawCmdAim();drawDrones(now);drawScouts(now);drawCombat(now);
  /* fog of war */
  if(admOn('see')||R.range){}else if(R.rv&&R.rv.length){drawFogMulti(z,vx,vy)}else{
  var poly=R.visPoly;
  ctx.beginPath();ctx.rect(vx-60,vy-60,vw+120,vh+120);
  ctx.moveTo(poly[0],poly[1]);for(i=2;i<poly.length;i+=2)ctx.lineTo(poly[i],poly[i+1]);ctx.closePath();
  ctx.fillStyle='rgba(3,5,4,.74)';ctx.fill('evenodd');
  if(GFX.q>=3){ctx.save();ctx.lineJoin='round';var fw=[30,16,7],fa=[.07,.09,.11];for(var fi=0;fi<3;fi++){ctx.strokeStyle='rgba(3,5,4,'+fa[fi]+')';ctx.lineWidth=fw[fi];ctx.beginPath();ctx.moveTo(poly[0],poly[1]);for(var fk=2;fk<poly.length;fk+=2)ctx.lineTo(poly[fk],poly[fk+1]);ctx.closePath();ctx.stroke()}ctx.restore()}
  ctx.save();ctx.beginPath();ctx.moveTo(poly[0],poly[1]);for(i=2;i<poly.length;i+=2)ctx.lineTo(poly[i],poly[i+1]);ctx.closePath();ctx.clip();
  ctx.restore();
  }
  if(!admOn('see')){if(R.map.lab)drawLabDark(z,vx,vy,now);if(R.map.port)drawPortDark(z,vx,vy,now)}
  if(R.barr&&R.barr.length)drawBarrUp(now);
  drawSeenConts(now,vx,vy,vw,vh);drawScoutDet(now,vx,vy,vw,vh);if(R.sh)drawBuried(now);
  drawRanges(vx,vy,vw,vh);
  /* 소리 흔적: 시야 밖에서 들린 스캐브 발자국 */
  for(i=0;i<prints.length;i++){var sp=prints[i];if(sp.own!=='s'||sp.h==null)continue;
    var sa=R.clock-sp.h;if(sa>SND_PRINT_T||canSee(sp.x,sp.y))continue;
    drawPrint(sp,clamp((1-sa/SND_PRINT_T)*1.4,0,1));
  }
  ctx.globalAlpha=1;
  /* floaters */
  ctx.textAlign='center';ctx.font='700 13px "Noto Sans KR",sans-serif';
  for(i=0;i<floaters.length;i++){var fo=floaters[i];ctx.globalAlpha=clamp(1.1-fo.t,0,1);ctx.fillStyle='#000';ctx.fillText(fo.txt,fo.x+1,fo.y+1);ctx.fillStyle=fo.col;ctx.fillText(fo.txt,fo.x,fo.y)}
  ctx.globalAlpha=1;
  /* crosshair (screen space) */
  ctx.setTransform(DPR,0,0,DPR,0,0);
  gfxVignette();
  drawEnvFx(now);
  if(R.aval&&P.temp!=null)drawAvalFx(now);
  if(R.lake&&P.temp!=null&&!R.spec){ /* 체온 게이지 */
    var bx=14,by=Math.round(CH*(CW<CH?.32:.22)),tc=P.temp<25?'#ff6a4d':P.temp<50?'#ffd27a':'#8fd6ff';
    ctx.save();ctx.setLineDash([]);ctx.fillStyle='rgba(10,16,20,.78)';ctx.fillRect(bx,by,132,34);
    ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=tc;ctx.fillText('체온 '+Math.ceil(P.temp)+'%'+(P.wet?' · 물속':''),bx+8,by+15);
    ctx.fillStyle='#22303a';ctx.fillRect(bx+8,by+22,116,6);ctx.fillStyle=tc;ctx.fillRect(bx+8,by+22,116*P.temp/100,6);ctx.restore()}
  var wa=Math.max(P.flashT>0?Math.min(1,P.flashT*1.2)*.95:0,blindA());if(wa>0){ctx.fillStyle='rgba('+flashRGB()+','+wa+')';ctx.fillRect(0,0,CW,CH)}
  /* v159: 피격 붉은 화면 가장자리 + 체력 30% 이하 맥동 */
  if(!R.spec&&P.hp>0){var lowK=P.hp<P.maxhp*.3?(1-P.hp/(P.maxhp*.3)):0,pul=lowK>0?lowK*(.18+.14*Math.sin(now*(5+4*lowK))):0,vk=Math.max(P.dmgFx||0,0)*.55+pul;
    if(vk>.01){var vg=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.32,CW/2,CH/2,Math.max(CW,CH)*.75);vg.addColorStop(0,'rgba(150,10,10,0)');vg.addColorStop(1,'rgba(170,16,12,'+Math.min(.8,vk)+')');ctx.fillStyle=vg;ctx.fillRect(0,0,CW,CH)}}
  var w2=curW(),sprd=0;
  if(w2){var dd=WEAP[w2.id];sprd=(dd.spread*(P.sneak?SNEAK_SPREAD:1)*(P.spd>20?(P.sprint?2.2:1.5):1)+P.recoil)*P_SPREAD*coldSpread()*dist(P.x,P.y,mouse.wx,mouse.wy)*SC}
  var cr=clamp(sprd,3,90),col=mouse.hitm>0?'#e0533f':'#e4e1d3';
  ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(mouse.fx,mouse.fy,cr,0,TAU);ctx.stroke();
  ctx.beginPath();ctx.moveTo(mouse.fx-4,mouse.fy);ctx.lineTo(mouse.fx+4,mouse.fy);ctx.moveTo(mouse.fx,mouse.fy-4);ctx.lineTo(mouse.fx,mouse.fy+4);ctx.stroke();
  if(P.rel||P.heal){var pr=P.rel?P.rel.t/P.rel.dur:P.heal.t/P.heal.dur;ctx.strokeStyle=P.heal?'#79b665':'#e8a33a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mouse.fx,mouse.fy,cr+8,-Math.PI/2,-Math.PI/2+TAU*clamp(pr,0,1));ctx.stroke()}
  if(R.tut)drawTutGuide(now);
  gfxHudDraw();
}
/* ---- 현실적인 독가스: 바닥 오염 + 흐르는 연무 덩어리 + 피어오르는 증기 (판정은 그대로) ---- */
var GAS_A='128,168,44',GAS_B='168,196,70',GAS_C='96,128,34';
function gasPuffs(cx,cy,rx,ry,now,ph,n,sz,a){
  for(var j=0;j<n;j++){
    var h1=hsh(j*3.7+ph),h2=hsh(j*5.3+ph*2),h3=hsh(j*7.9+ph*3);
    var sp=.05+.07*h3,an=now*sp*(j%2?1:-1)+h1*TAU,rad=.25+.7*h2;
    var px=cx+Math.cos(an)*rx*rad*.85+Math.sin(now*.37+j)*rx*.06,py=cy+Math.sin(an)*ry*rad*.85+Math.cos(now*.31+j*1.7)*ry*.06;
    var br=1+.12*Math.sin(now*.8+j*2.1);
    puffAt(j%3===0?GAS_B:j%3===1?GAS_A:GAS_C,px,py,sz*(.7+.6*h3)*br,a*(.55+.45*h2)*(1-.35*rad));
  }
}
function drawGasCloud(gz,now){
  var q=vq(),n=q>=3?16:q>=2?10:q>=1?6:3,r=gz.r;
  ctx.save();
  /* 바닥에 스며든 오염 얼룩 */
  ctx.globalAlpha=1;
  var sg=ctx.createRadialGradient(gz.x,gz.y,r*.1,gz.x,gz.y,r*1.02);
  sg.addColorStop(0,'rgba(70,88,22,.34)');sg.addColorStop(.6,'rgba(78,98,26,.22)');sg.addColorStop(1,'rgba(70,90,24,0)');
  ctx.fillStyle=sg;ctx.beginPath();ctx.arc(gz.x,gz.y,r*1.02,0,TAU);ctx.fill();
  /* 연무 덩어리: 안쪽일수록 짙고 가장자리는 찢어지듯 흐려짐 */
  gasPuffs(gz.x,gz.y,r,r,now,gz.ph,n,r*.42,.30);
  if(q>=2)gasPuffs(gz.x,gz.y,r*.7,r*.7,now*1.4,gz.ph+9,Math.ceil(n*.6),r*.3,.22);
  /* 피어오르는 포자·증기 */
  if(q>=2){
    for(var j=0;j<(q>=3?9:5);j++){
      var t=((now*.12+hsh(j+gz.ph*7))%1),an=hsh(j*2.3+gz.ph)*TAU,rr=r*.7*hsh(j*4.1+gz.ph);
      var wx=gz.x+Math.cos(an)*rr+Math.sin(now*.9+j)*8,wy=gz.y+Math.sin(an)*rr-t*r*.35;
      puffAt('190,215,100',wx,wy,5+t*16,.16*Math.sin(t*Math.PI));
    }
  }
  ctx.globalAlpha=1;
  /* 경계: 옅은 점선 (위치 파악용) */
  ctx.strokeStyle='rgba(190,215,90,.22)';ctx.lineWidth=1.5;ctx.setLineDash([10,14]);ctx.lineDashOffset=-now*8;
  ctx.beginPath();ctx.arc(gz.x,gz.y,r*.94,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(215,235,130,.7)';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('독가스',gz.x,gz.y-r*.94-6);
  ctx.restore();
}
function drawGasRoom(z,now,vx,vy,vw,vh){
  if(z.x>vx+vw||z.x+z.w<vx||z.y>vy+vh||z.y+z.h<vy)return;
  var q=vq(),pl=.5+.5*Math.sin(now*1.2+z.ph),cx=z.x+z.w/2,cy=z.y+z.h/2,m=Math.min(z.w,z.h);
  ctx.save();
  ctx.beginPath();ctx.rect(z.x,z.y,z.w,z.h);ctx.clip();
  ctx.fillStyle='rgba(76,96,26,'+(.26+.05*pl)+')';ctx.fillRect(z.x,z.y,z.w,z.h);
  var n=q>=3?18:q>=2?12:q>=1?7:4;
  gasPuffs(cx,cy,z.w*.55,z.h*.55,now,z.ph,n,m*.34,.28);
  if(q>=2)gasPuffs(cx,cy,z.w*.5,z.h*.5,now*1.3,z.ph+5,Math.ceil(n*.6),m*.22,.2);
  /* 가장자리(벽)에 고인 짙은 가스 */
  var eg=ctx.createLinearGradient(z.x,0,z.x+z.w,0);ctx.globalAlpha=1;
  eg.addColorStop(0,'rgba(60,80,18,.30)');eg.addColorStop(.12,'rgba(60,80,18,0)');eg.addColorStop(.88,'rgba(60,80,18,0)');eg.addColorStop(1,'rgba(60,80,18,.30)');
  ctx.fillStyle=eg;ctx.fillRect(z.x,z.y,z.w,z.h);
  ctx.restore();
  ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(190,215,90,.3)';ctx.lineWidth=2;ctx.setLineDash([12,14]);ctx.lineDashOffset=-now*8;ctx.strokeRect(z.x+6,z.y+6,z.w-12,z.h-12);ctx.setLineDash([]);
  ctx.fillStyle='rgba(215,235,130,.7)';ctx.font='900 20px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('독가스 방',cx,cy+7);
}
function mixCol(a,b){
  var pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
  var r=((pa>>16)&255)*.55+((pb>>16)&255)*.45,g=((pa>>8)&255)*.55+((pb>>8)&255)*.45,bl=(pa&255)*.55+(pb&255)*.45;
  return 'rgb('+(r|0)+','+(g|0)+','+(bl|0)+')';
}

/* ---- minimap ---- */
function buildMiniStatic(){
  mmStatic=document.createElement('canvas');mmStatic.width=mmc.width;mmStatic.height=mmc.height;
  var c=mmStatic.getContext('2d'),k=mmc.width/W;
  c.fillStyle=R.map.mg;c.fillRect(0,0,mmc.width,mmc.height);
  floors.forEach(function(f){c.fillStyle='#434840';c.fillRect(f.x*k,f.y*k,f.w*k,f.h*k)});
  if(R.mineZ)R.mineZ.forEach(function(z){c.fillStyle='rgba(224,83,63,.22)';c.strokeStyle='rgba(232,163,58,.85)';c.lineWidth=1.2;c.beginPath();c.arc(z.x*k,z.y*k,z.r*k,0,TAU);c.fill();c.setLineDash([3,3]);c.stroke();c.setLineDash([])});
  if(R.lake){c.fillStyle='rgba(150,205,230,.75)';c.beginPath();c.ellipse(R.lake.x*k,R.lake.y*k,R.lake.rx*k,R.lake.ry*k,0,0,TAU);c.fill()}
  if(R.aval)R.aval.forEach(function(a){c.strokeStyle='rgba(255,140,100,.9)';c.lineWidth=1;c.setLineDash([3,2]);c.strokeRect(a.x*k,a.y*k,a.w*k,a.h*k);c.setLineDash([])});
  if(R.drums)R.drums.forEach(function(d){c.fillStyle='#e8833a';c.fillRect(d.x*k-2,d.y*k-2,4,4)});
  gasZ.forEach(function(z){c.fillStyle='rgba(150,200,60,.4)';if(z.rect){c.fillRect(z.x*k,z.y*k,z.w*k,z.h*k);return}c.beginPath();c.arc(z.x*k,z.y*k,z.r*.92*k,0,TAU);c.fill()});
  if(R.fac&&R.fac.rail){c.fillStyle='rgba(140,138,128,.6)';c.fillRect(0,R.fac.rail.y*k-1,mmc.width,2)}
  if(R.fac&&R.fac.furn){var ff=R.fac.furn;c.fillStyle='#c8642a';c.fillRect(ff.x*k,ff.y*k,ff.w*k,ff.h*k)}
  if(R.fac){c.fillStyle='rgba(201,180,88,.55)';R.fac.belts.forEach(function(b){c.fillRect(b.x*k,b.y*k,Math.max(1.5,b.w*k),Math.max(1.5,b.h*k))});c.fillStyle='rgba(230,238,242,.7)';R.fac.vents.forEach(function(v){c.fillRect(v.x*k-1.5,v.y*k-1.5,3,3)})}
  if(R.map.indoor||R.map.terrain||R.map.prison||R.tut){c.fillStyle=R.map.shaft?'#14170f':R.map.terrain?'#1c1f1b':'#8a9285';solids.forEach(function(s){if(!s.kind)c.fillRect(s.x*k,s.y*k,Math.max(1.3,s.w*k),Math.max(1.3,s.h*k))})}
  solids.forEach(function(s){if(s.kind&&s.vid!=='감방'){c.fillStyle=(s.kind==='water'||s.kind==='river')?'#1d3a52':'#5a5d52';c.fillRect(s.x*k,s.y*k,Math.max(1,s.w*k),Math.max(1,s.h*k))}});
  extracts.forEach(function(e){c.fillStyle='rgba(121,182,101,.4)';c.strokeStyle='#79b665';c.lineWidth=1.5;c.beginPath();c.arc(e.x*k,e.y*k,e.r*k+3,0,TAU);c.fill();c.stroke();c.fillStyle='#b9e0a6';c.font='700 9px monospace';c.textAlign='center';c.fillText(e.sid||e.id,e.x*k,e.y*k+3)});
  if(R.mpAll&&R.mpAll.co&&window.MPG)MPG.alive().forEach(function(r){if(!MPG.same(null,r.id))return;c.fillStyle=r.col;c.beginPath();c.arc(r.x*k,r.y*k,3.5,0,TAU);c.fill()});
  spawns.forEach(function(s,i){if(R.mpAll&&i!==R.spIdx)return;c.fillStyle=i===R.spIdx?'#4aa3e0':'#3a4a54';c.beginPath();c.arc(s.x*k,s.y*k,3,0,TAU);c.fill()});
  if(R.hosp){R.hosp.stairs.forEach(function(st){[st.p1,st.p2].forEach(function(p){c.fillStyle='#5fd0a8';c.fillRect(p.x*k-3,p.y*k-3,6,6)})});c.fillStyle='#9fd8c8';c.font='700 10px monospace';c.textAlign='left';c.fillText('1F',6,12);c.fillText('2F',HX2*k+6,12)}
  if(R.pickRoom){var pkr=R.pickRoom;c.strokeStyle=pkr.open?'#79b665':'#e8a33a';c.lineWidth=1.5;c.strokeRect(pkr.x*k-1,pkr.y*k-1,pkr.w*k+2,pkr.h*k+2);c.fillStyle=pkr.open?'#79b665':'#e8a33a';c.font='700 9px monospace';c.textAlign='center';c.fillText('락픽',(pkr.x+pkr.w/2)*k,(pkr.y+pkr.h/2)*k+3)}
  blds.forEach(function(b){if(b.bank){c.strokeStyle='#e8a33a';c.lineWidth=1.5;c.strokeRect(b.x*k-1,b.y*k-1,b.w*k+2,b.h*k+2);c.fillStyle='#e8a33a';c.font='700 9px monospace';c.textAlign='center';c.fillText('은행',(b.x+b.w/2)*k,(b.y+b.h/2)*k+3)}if(!b.vault)return;c.strokeStyle=b.locked?'#e0533f':'#79b665';c.lineWidth=1.5;c.strokeRect(b.x*k-1,b.y*k-1,b.w*k+2,b.h*k+2);c.fillStyle=b.locked?'#e0533f':'#79b665';c.font='700 9px monospace';c.textAlign='center';c.fillText(b.vault,(b.x+b.w/2)*k,(b.y+b.h/2)*k+3)});
}
function drawMini(){
  if(!mmStatic)return;
  var k=mmc.width/W;
  mctx.drawImage(mmStatic,0,0);
  if(R.lake)for(var ik in R.lake.cells){var ic=R.lake.cells[ik];if(ic.hole){mctx.fillStyle='#16364a';mctx.fillRect((ic.x-ICE_CS/2)*k,(ic.y-ICE_CS/2)*k,ICE_CS*k,ICE_CS*k)}}
  if(R.lab){
    R.lab.cells.forEach(function(c){if(c.on){mctx.fillStyle='rgba(232,200,90,.16)';mctx.fillRect(c.x*k,c.y*k,c.w*k,c.h*k)}});
    R.lab.gens.forEach(function(g){mctx.fillStyle=g.on?'#79b665':'#e0533f';mctx.fillRect(g.x*k-3,g.y*k-3,6,6)});
    if(!R.lab.open&&R.lab.lock){mctx.fillStyle='#e0533f';mctx.fillRect(R.lab.lock.x*k,R.lab.lock.y*k,Math.max(2,R.lab.lock.w*k),3)}
  }
  if(R.port){
    R.port.lights.forEach(function(l){mctx.fillStyle=l.on?'#fff3b0':'#555';mctx.beginPath();mctx.arc(l.x*k,l.y*k,2.5,0,TAU);mctx.fill();
      if(l.on){mctx.strokeStyle='rgba(255,243,176,.55)';mctx.lineWidth=1.5;mctx.beginPath();mctx.moveTo(l.x*k,l.y*k);mctx.lineTo((l.x+Math.cos(l.a)*LIGHT_RANGE)*k,(l.y+Math.sin(l.a)*LIGHT_RANGE)*k);mctx.stroke()}});
    R.port.brk.forEach(function(b){mctx.fillStyle=b.on?'#4fd1c5':'#e0533f';mctx.fillRect(b.x*k-3,b.y*k-3,6,6)});
  }
  if(R.tur){R.tur.guns.forEach(function(g){mctx.fillStyle=g.hack?(turFriendly(g.owner)?'#4fd1c5':'#e0533f'):'#e8a33a';mctx.beginPath();mctx.arc(g.x*k,g.y*k,2.5,0,TAU);mctx.fill()});R.tur.ctl.forEach(function(c){mctx.fillStyle=c.on&&turFriendly(c.owner)?'#4fd1c5':'#e0533f';mctx.fillRect(c.x*k-3,c.y*k-3,6,6)})}
  if(R.fac&&R.fac.sws)R.fac.sws.forEach(function(c){mctx.fillStyle=R.fac.rev?'#e0833a':'#c9b458';mctx.beginPath();mctx.moveTo(c.x*k,c.y*k-4);mctx.lineTo(c.x*k+4,c.y*k+3);mctx.lineTo(c.x*k-4,c.y*k+3);mctx.closePath();mctx.fill()});
  if(R.alt)R.alt.forEach(function(c){mctx.fillStyle=c.cleared?'#6a6450':c.on?'#e0533f':'#e8a33a';mctx.save();mctx.translate(c.x*k,c.y*k);mctx.rotate(Math.PI/4);mctx.fillRect(-3.5,-3.5,7,7);mctx.restore()});
  if(R.fac)R.fac.cranes.forEach(function(c){var p=c.pad,on=c.on&&!c.dropped,bl=.5+.5*Math.sin(performance.now()/160);mctx.strokeStyle=c.dropped?'#6a6450':on?'rgba(240,216,112,'+(.5+.5*bl)+')':'#c9a83a';mctx.lineWidth=1.5;mctx.beginPath();mctx.arc(p.x*k,p.y*k,Math.max(3,p.r*k),0,TAU);mctx.stroke();mctx.fillStyle=c.on?'#79b665':'#e8c23a';mctx.fillRect(c.x*k-3,c.y*k-3,6,6)});
  if(R.prison)R.prison.blocks.forEach(function(b){var c=b.ctl;if(!c)return;mctx.fillStyle=c.on?'#79b665':'#f0a050';mctx.fillRect(c.x*k-3,c.y*k-3,6,6)});
  if(R.prison)R.prison.pings.forEach(function(g){var pa=clamp(g.t/7,0,1);mctx.strokeStyle='rgba(224,83,63,'+pa+')';mctx.lineWidth=2;mctx.beginPath();mctx.arc(g.x*k,g.y*k,6+(1-pa)*20,0,TAU);mctx.stroke()});
  if(R.allies)R.allies.forEach(function(a){if(a.dead)return;mctx.fillStyle=a.down?'#e8a33a':'#79b665';mctx.beginPath();mctx.arc(a.x*k,a.y*k,3,0,TAU);mctx.fill()});
  conts.forEach(function(c){if(!c.sp||!c.items.length)return;var mp=.5+.5*Math.sin(performance.now()/200);mctx.fillStyle=c.spc;mctx.save();mctx.translate(c.x*k,c.y*k);mctx.rotate(Math.PI/4);mctx.fillRect(-3.5,-3.5,7,7);mctx.restore();mctx.strokeStyle=c.spc;mctx.globalAlpha=.4+.5*mp;mctx.lineWidth=1.5;mctx.beginPath();mctx.arc(c.x*k,c.y*k,6+3*mp,0,TAU);mctx.stroke();mctx.globalAlpha=1});
  if(admOn('see'))scavs.forEach(function(s){if(s.dead)return;mctx.fillStyle='#e0533f';mctx.fillRect(s.x*k-2,s.y*k-2,4,4)});
  mctx.save();mctx.translate(P.x*k,P.y*k);mctx.rotate(P.ang);
  mctx.fillStyle='#e8a33a';mctx.beginPath();mctx.moveTo(6,0);mctx.lineTo(-4,-4);mctx.lineTo(-4,4);mctx.closePath();mctx.fill();mctx.restore();
  mctx.strokeStyle='rgba(232,163,58,.35)';mctx.lineWidth=1;mctx.beginPath();mctx.arc(P.x*k,P.y*k,VIS_R*k,0,TAU);mctx.stroke();
  if(R.alarm.t>0){var apl=.5+.5*Math.sin(performance.now()/150);mctx.strokeStyle='rgba(224,83,63,'+(.5+.5*apl)+')';mctx.lineWidth=2;mctx.beginPath();mctx.arc(R.alarm.x*k,R.alarm.y*k,8+apl*6,0,TAU);mctx.stroke()}
}

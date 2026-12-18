'use strict';
/* ============ HUD ============ */
function updateHUD(){
  var t=Math.max(0,R.time),m=Math.floor(t/60),s=Math.floor(t%60);
  setTxt('timer',R.range?'사격장':R.tut?'연습':(m<10?'0':'')+m+':'+(s<10?'0':'')+s);
  var tm=$('timer');if(t<180&&!tm.classList.contains('low'))tm.classList.add('low');else if(t>=180&&tm.classList.contains('low'))tm.classList.remove('low');
  var nearest=null,nd=1e9;extracts.forEach(function(e){var d=dist(P.x,P.y,e.x,e.y);if(d<nd){nd=d;nearest=e}});
  var otx=!nearest?'':'가장 가까운 탈출 지점 '+nearest.id+' · '+Math.round(nd/12)+'m';
  if(R.map.snow){var bzz=R.bliz;otx+=bzz.on?' · [눈보라 '+Math.ceil(bzz.end-R.clock)+'초]':(bzz.next-R.clock<12?' · [눈보라 임박 '+Math.ceil(bzz.next-R.clock)+'초]':'');if(P.temp!=null)otx+=' · [체온 '+Math.ceil(P.temp)+'%'+(P.wet?' · 물에 빠짐':'')+']'}
  if(R.alarm.t>0)otx+=' · [경보 '+Math.ceil(R.alarm.t)+'초]';
  if(R.map.mines)otx+=' · [지뢰 지대 '+R.mineZ.length+'곳'+(R.mdef?' · 해체 '+R.mdef:'')+']';
  if(P.downed)otx+=' · [쓰러짐 '+Math.ceil(P.downT)+'초 · 동료 구조 대기]';if(R.allies&&R.allies[0]){var A0=R.allies[0];otx+=' · [동료 '+(A0.dead?'사망':A0.down?'쓰러짐 '+Math.ceil(A0.downT)+'초':Math.ceil(A0.hp)+'HP')+']'}if(R.port)otx+=' · [배전함 '+R.port.n+'/'+R.port.brk.length+(R.spot>.05?' · 발각 위험!':'')+']';if(R.bank)otx+=' · [금고 '+(R.bank.open?'개방 · 증원 '+R.bank.wave+'/'+R.bank.maxW+(R.bank.sh>0?' · 셔터 '+Math.ceil(R.bank.sh)+'초':''):'잠김')+']';if(R.lab)otx+=' · [발전기 '+R.lab.n+'/3'+(R.lab.open?' · 격리실 개방':'')+']';
  if(R.prison){var cg=0;scavs.forEach(function(s){if(!s.dead&&s.cage&&s.cage.locked)cg++});otx+=' · [제어실 '+R.prison.n+'/'+R.prison.blocks.length+(cg?' · 갇힌 죄수 '+cg:'')+']'}
  if(R.map.gas){if(P.filtT>0)otx+=' · [정화 '+Math.ceil(P.filtT)+'초]';else if(P.inGas)otx+=' · [독가스 중!]';else if(P.tox>0)otx+=' · [중독 '+Math.ceil(P.tox)+'초]'}
  if(R.map.rad){otx+=' · [방사선 '+(R.rl*10).toFixed(1)+']';if(P.filtT>0)otx+=' · [정화 '+Math.ceil(P.filtT)+'초]';else if((P.rad||0)>.5)otx+=' · [피폭 '+Math.round(P.rad)+'%]'}
  if(R.hosp)otx+=' · ['+(P.x>HX2?'2층':'1층')+']';if(R.pickRoom)otx+=' · [락픽실 '+(R.pickRoom.open?'개방':'잠김')+']';
  if(drones.length)otx+=' · [치료 드론 '+drones.length+'기]';
  setTxt('obj',R.range?'':R.tut?'연습 맵 · 탈출 지점 '+Math.round(nd/12)+'m':otx);
  var hpf=$('hpFill');hpf.style.width=clamp(P.hp/(P.downed?DOWN_HP:P.maxhp)*100,0,100)+'%';hpf.style.background=P.hp>60?'#79b665':P.hp>30?'#e8a33a':'#e0533f';
  setTxt('hpTxt',String(Math.ceil(P.hp)));
  var hpt=$('hpTrail');if(hpt)hpt.style.width=clamp((P.hpTrail==null?P.hp:P.hpTrail)/(P.downed?DOWN_HP:P.maxhp)*100,0,100)+'%';
  /* v122: 피폭 수치 + 예정 피해. 구역을 벗어난 뒤 피폭이 감쇠(RAD_DECAY/초)하며 입을 총 피해 = RAD_DPS×rad²/(2×RAD_DECAY) (방어구 무시 지속 피해) */
  var rr=P.rad||0,kr=rr>0?RAD_DPS*rr*rr/(2*RAD_DECAY):0,showRad=!!(R.map.rad||rr>.5),rrow=$('radRow');
  if(rrow.hidden===showRad)rrow.hidden=!showRad;
  if(showRad){
    setTxt('radTxt',Math.round(rr)+'%');
    $('radFill').style.width=rr+'%';
    var lethal=kr>=P.hp&&kr>0.5;
    var kt=$('radPendTxt');
    setTxt('radPendTxt',kr>=.5?(P.inRad&&P.filtT<=0?'계속 누적 중 · ':'')+'예정 피해 −'+Math.round(kr)+(lethal?' 치명':''):(P.inRad&&P.filtT<=0?'오염 구역':''));
    if(kt.classList.contains('lethal')!==lethal)kt.classList.toggle('lethal',lethal);
  }
  /* 독가스: 구역을 벗어나도 중독(tox)이 초당 1씩 줄 때까지 초당 2 피해 → 남은 피해 = 2×tox */
  var tx=P.tox||0,kg=tx>0&&!P.downed?tx*2:0,grow=$('gasRow'),showGas=tx>.05||!!P.inGas;
  if(grow.hidden===showGas)grow.hidden=!showGas;
  if(showGas){
    setTxt('gasTxt',Math.ceil(tx*5)+'%');$('gasFill').style.width=tx/20*100+'%';
    var gl=kg+kr>=P.hp&&kg>.5,gtEl=$('gasPendTxt'),gin=P.inGas&&P.filtT<=0;
    setTxt('gasPendTxt',kg>=.5?(gin?'계속 누적 중 · ':'')+'예정 피해 −'+Math.round(kg)+(gl?' 치명':''):(gin?'독가스 지대':''));
    if(gtEl.classList.contains('lethal')!==gl)gtEl.classList.toggle('lethal',gl);
  }
  kr+=kg;
  var krEl=$('hpPend'),krLoss=P.downed?0:Math.min(P.hp,kr),krL=(P.hp-krLoss)/P.maxhp*100,krW=krLoss/P.maxhp*100;
  krEl.style.left=krL+'%';krEl.style.width=krW+'%';
  $('staFill').style.width=P.sta+'%';
  var he=P.eq.helmet,ar=P.eq.armor;
  setTxt('gHelm',he?'헬멧 '+ROMAN[he.c]+(P.upHT>0?'→'+ROMAN[he.c+P.upH]+' '+Math.ceil(P.upHT)+'초':'')+' · '+Math.ceil(he.dur):'헬멧 -');
  setTxt('gArmor',ar?'방탄복 '+ROMAN[ar.c]+(P.upAT>0?'→'+ROMAN[ar.c+P.upA]+' '+Math.ceil(P.upAT)+'초':'')+' · '+Math.ceil(ar.dur):'방탄복 -');
  setTxt('gCap',P.inv.length+'/'+invCap());
  var ss='',names=['1','2','3','4'];
  for(var i=0;i<4;i++){var lab=i===3?meleeShort():P.w[i]?WEAP[P.w[i].id].short:'-';ss+='<span class="'+(P.cur===i?'on':'')+'">'+names[i]+' '+lab+'</span>'}
  var tsn=selThr();if(tsn)ss+='<span class="thr">Q '+THR[tsn].name+' ×'+thrInv()[tsn]+(thrIds().length>1?' · Z 변경':'')+'</span>';
  var mc=mineCount();if(mc>0)ss+='<span class="mine">G '+mineLabel(selMine())+' ×'+mineSelN()+(minePws().length>1?' · X 변경':'')+'</span>';
  if(R.mpAll&&window.MPG&&MPG.hasMate()){var hs=selHeal();ss+='<span class="thr">Y 팀원치료 '+(hs?MEDS[hs].name+' ×'+medCount(hs)+(healList().length>1?' · U 변경':''):'없음')+'</span>'}
  if(txtCache.slots!==ss){txtCache.slots=ss;$('slots').innerHTML=ss}
  var w=curW();
  if(w){var d=WEAP[w.id];setTxt('wName',d.name);
    var tot=d.free?'∞':ammoCount(d.cal,w.sel);
    var ammoHtml=d.free?'<small>탄약 불필요</small>':(P.rel?'…':w.mag.n)+' <small>/ '+tot+'</small>';
    if(txtCache.ammo!==ammoHtml){txtCache.ammo=ammoHtml;$('wAmmo').innerHTML=ammoHtml}
    var cl=$('wCls');setTxt('wCls',d.free?'':CAL[d.cal].name+' '+ROMAN[w.sel]+'급');cl.style.color=RC[w.sel];
  }else{setTxt('wName',meleeStats().name);if(txtCache.ammo!=='k'){txtCache.ammo='k';$('wAmmo').innerHTML='<small>근접</small>'}setTxt('wCls','');}
  var pr=$('prompt');
  if(R.near&&!lootC){var c=R.near;var ph='<kbd>E</kbd>'+(c.gen?(c.rxc?'반응로 · 압력 '+Math.round(rxP()*100)+'% · 70%부터 경보, 100%에 폭발':c.rv?(c.on?c.name+' 냉각 중 · '+Math.ceil(c.cdT)+'초 후 재사용':c.name+' 개방 · E '+RV_HOLD+'초 유지 (압력 −35% · 경보 중 성공하면 촉매 앰풀 회수)'):c.sw?c.name+' · 눌러서 모든 벨트 방향 전환 (현재 '+(R.fac&&R.fac.rev?'역방향':'정방향')+')':c.crn?(c.on?c.name+(c.dropped?' · 하역 완료':' · 화물 낙하 '+Math.ceil(c.dropT)+'초 전'):c.name+' 가동 · E '+CRANE_HOLD+'초 유지 (보급 화물 투하 · 큰 소음)'):c.alt?(c.on?c.name+(c.cleared?' · 수호자 처치 완료':' · 수호자 '+altLeft(c)+'기 남음'):c.name+' 활성화 · E '+ALT_HOLD+'초 유지 (입구 봉쇄 · 수호자 소환 · 다 잡기 전엔 못 나감)'):c.vlt?'은행 금고 개방 · E 12초 유지 (큰 소음 · 개방 시 경보·셔터·증원)':c.ctl?(c.on?c.name+' 해킹 완료 · 감방 문 개방됨':c.name+' 해킹 · E '+CTL_HOLD+'초 유지 (감방 문 개방 · 죄수 석방 · 소음)'):c.trt?(c.on&&!turRehack(c)?c.name+' 해킹 완료 · '+c.no+'번 포탑이 적을 공격 중':turRehack(c)?c.name+' 적 팀이 해킹함 · E '+TUR_HOLD+'초 유지로 재해킹 (포탑을 되찾음)':c.name+' 해킹 · E '+TUR_HOLD+'초 유지 ('+c.no+'번 포탑이 스캐브·적 플레이어를 공격)'):c.brk?(c.on?c.name+' 해킹 완료':c.name+' 해킹 · E '+BRK_HOLD+'초 유지 (소음 발생)'):(c.on?c.name+' 가동 중':c.name+' 가동 · E 8초 유지 (소음 발생)')):c.lock?lockPrompt(c):c.corpse?'시체 수색':c.ground?'바닥 물건 줍기':c.name+' 수색');if(txtCache.pr!==ph){txtCache.pr=ph;pr.innerHTML=ph}pr.hidden=false}
  else if(R.dm&&!lootC){var ph2='<kbd>E</kbd>'+(R.dm.barr?(R.dm.wreck?'바리케이드 잔해 회수':'바리케이드 회수')+' · '+defT(R.dm)+'초 유지':R.dm.own?'설치한 지뢰 회수 · '+defT(R.dm)+'초 유지':'지뢰 해체 · '+defT(R.dm)+'초 유지 (소음 발생)');if(txtCache.pr!==ph2){txtCache.pr=ph2;pr.innerHTML=ph2}pr.hidden=false}
  else if(R.da&&!lootC){var ph3='<kbd>E</kbd>동료 소생 · 5초 유지'+' · <kbd>H</kbd> 치료 아이템 사용';if(txtCache.pr!==ph3){txtCache.pr=ph3;pr.innerHTML=ph3}pr.hidden=false}
  else if(R.mt&&!lootC){var hs0=selHeal(),ph4='<kbd>Y</kbd>'+R.mt.name+(R.mt.dn?' 소생 · ':' 치료 · ')+(hs0?MEDS[hs0].name+' ×'+medCount(hs0)+(healList().length>1?' · U 변경':''):'치료 아이템 없음');if(txtCache.pr!==ph4){txtCache.pr=ph4;pr.innerHTML=ph4}pr.hidden=false}
  else pr.hidden=true;
  var ew=$('exWrap');
  if(!(P.exT>0)&&R.revT>0){ew.hidden=false;$('exFill').style.width=(R.revT/ALLY_REV_T*100)+'%';setTxt('exTxt','동료 소생 중 '+Math.max(0,ALLY_REV_T-R.revT).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.pt>0){ew.hidden=false;$('exFill').style.width=(R.pt/MINE_PLANT_T*100)+'%';setTxt('exTxt','지뢰 설치 중 '+Math.max(0,MINE_PLANT_T-R.pt).toFixed(1)+'초 · G 유지 · 제자리')}
  else if(!(P.exT>0)&&R.dc>0){ew.hidden=false;$('exFill').style.width=(R.dc/defT(R.dcM)*100)+'%';setTxt('exTxt',(R.dcM&&R.dcM.own?'지뢰 회수 중 ':'지뢰 해체 중 ')+Math.max(0,defT(R.dcM)-R.dc).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.gc>0){var gh0=genHold(R.near);ew.hidden=false;$('exFill').style.width=(R.gc/gh0*100)+'%';setTxt('exTxt',(R.near&&R.near.alt?'제단 활성화 중 ':R.near&&R.near.vlt?'금고 드릴 작업 중 ':R.near&&R.near.brk?'배전함 해킹 중 ':R.near&&R.near.trt?'포탑 제어기 해킹 중 ':R.near&&R.near.ctl?'제어실 해킹 중 ':'발전기 가동 중 ')+Math.max(0,gh0-R.gc).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.hosp&&R.hosp.hold>0){ew.hidden=false;$('exFill').style.width=(R.hosp.hold/.8*100)+'%';setTxt('exTxt','계단 이동 중 · 제자리')}
  else if(P.exT>0){ew.hidden=false;$('exFill').style.width=(P.exT/(R.exT||6)*100)+'%';setTxt('exTxt','탈출 중 '+Math.max(0,((R.exT||6)-P.exT)).toFixed(1)+'초')}else ew.hidden=true;
  $('dmg').style.opacity=clamp(P.hurt/0.7,0,1)*.9+(P.hp<30?.25:0);
}

/* ============ HUB (MENU) ============ */
var HUB={tab:'stash',filt:'all',shop:'gear',confirm:'',cpw:5,ammoGrade:1,sfilt:'all',sel:{}};
var SLOTS=[['helmet','방탄 헬멧'],['armor','방탄복'],['pack','배낭'],['rig','체스트 리그'],['w0','주무기 1'],['w1','주무기 2'],['w2','보조무기'],['mel','근접 무기']];
var msgT=0;
function hubMsg(t,col){var e=$('hubMsg');if(!e)return;e.textContent=t;e.style.color=col||'';clearTimeout(msgT);msgT=setTimeout(function(){e.textContent=''},3500)}
function cands(slot){
  var out=[];
  SAVE.stash.forEach(function(it){
    if(slot==='helmet'||slot==='armor'||slot==='pack'||slot==='rig'){if(it.k==='gear'&&it.t===slot)out.push(it)}
    else if(slot==='mel'){if(it.k==='melee'&&MELEE[it.id])out.push(it)}
    else if(it.k==='weapon'){var sec=!!WEAP[it.w.id].sec;if(slot==='w2'?sec:!sec)out.push(it)}
  });
  out.sort(function(a,b){return itemRar(b)-itemRar(a)});
  return out;
}
function neededCals(){var n={};['w0','w1','w2'].forEach(function(k){var it=LD[k]?stashFind(LD[k]):null;if(it&&!WEAP[it.w.id].free)n[WEAP[it.w.id].cal]=true});return n}
function ldCap(){var p=LD.pack?stashFind(LD.pack):null,r=LD.rig?stashFind(LD.rig):null;return 4+(p?GEAR.pack.slots[p.c]:0)+(r?GEAR.rig.slots[r.c]:0)}
function ldUsed(){
  var need=neededCals(),u=0;
  u+=Math.max(0,Math.floor(+LD.pick)||0);
  MEDNAMES.forEach(function(m){u+=Math.ceil(Math.max(0,LD.med[m]-MED_CAP[m])/MEDS[m].stack)});
  ldMineList().forEach(function(l){u+=Math.ceil(l.n/MINE_STACK)});
  Object.keys(THR).forEach(function(id){u+=Math.ceil((LD.tp[id]||0)/THR_STACK)});
  return u;
}
function ldValue(){
  var v=0;
  SLOTS.forEach(function(s){var it=LD[s[0]]?stashFind(LD[s[0]]):null;if(it)v+=itemValue(it)});
  var need=neededCals();
  Object.keys(need).forEach(function(c){v+=roundVal(c,LD.ammo[c].c)*LD.ammo[c].n});
  MEDNAMES.forEach(function(m){v+=MEDS[m].val*LD.med[m]});
  ldMineList().forEach(function(l){v+=mineVal(l.pw)*l.n});
  Object.keys(THR).forEach(function(id){v+=THR[id].val*(LD.tp[id]||0)});
  v+=PICK_RECIPE.val*Math.max(0,Math.floor(+LD.pick)||0);
  return v;
}
function fixLD(){
  var used={};
  SLOTS.forEach(function(s){
    var k=s[0],it=LD[k]?stashFind(LD[k]):null;
    if(!it||used[it.uid]||!cands(k).some(function(c){return c.uid===it.uid}))LD[k]=0;else used[it.uid]=1;
  });
  Object.keys(CAL).forEach(function(c){
    var a=LD.ammo[c];a.c=clamp(+a.c||1,1,6);if(isGL(c))a.c=glC(a.c);
    if(stashCount(c,a.c)<=0){var bc=0,bn=0;for(var k=1;k<=6;k++){var q=stashCount(c,k);if(q>bn){bn=q;bc=k}}if(bc)a.c=bc}
    var av=stashCount(c,a.c);
    a.n=clamp(Math.floor(+a.n)||0,0,av);
  });
  MEDNAMES.forEach(function(m){LD.med[m]=Math.max(0,Math.min(LD.med[m]||0,stashMedCount(m)))});
  LD.pick=Math.max(0,Math.min(Math.floor(+LD.pick)||0,stashPickCount()));
  var tot=0,np={};
  Object.keys(LD.mp||{}).map(Number).sort(function(a,b){return b-a}).forEach(function(pw){
    var n=Math.max(0,Math.min(Math.floor(+LD.mp[pw])||0,stashMineBy(pw),MINE_LD_MAX-tot));
    if(n>0){np[pw]=n;tot+=n}
  });
  LD.mp=np;LD.mine=tot;
  var ntp={};Object.keys(THR).forEach(function(id){var n=Math.max(0,Math.min(Math.floor(+(LD.tp&&LD.tp[id]))||0,stashThrCount(id),THR_LD_MAX));if(n>0)ntp[id]=n});LD.tp=ntp;
}
function defaultLD(){
  var used={};
  SLOTS.forEach(function(s){if(s[0]==='mel')return;var c=cands(s[0]).filter(function(it){return !used[it.uid]})[0];if(c){LD[s[0]]=c.uid;used[c.uid]=1}});
  var want={c556:120,c762:60,g12:16,a50:28,c9:90,c45:75,c545:120},need=neededCals();
  Object.keys(need).forEach(function(c){
    var bc=0,bn=0;for(var k=1;k<=6;k++){var q=stashCount(c,k);if(q>bn){bn=q;bc=k}}
    if(bc){LD.ammo[c].c=bc;var best=0;QTY[c].forEach(function(q){if(q<=Math.min(bn,want[c]||60))best=q});LD.ammo[c].n=best}
  });
  LD.med.bandage=Math.min(2,stashMedCount('bandage'));LD.med.ifak=Math.min(1,stashMedCount('ifak'));
  fixLD();saveLD();
}
function chipHtml(act,k,v,label,pressed,col){
  return '<button type="button" class="chip" data-act="'+act+'" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+pressed+'"'+(col?' style="--c:'+col+'"':'')+'>'+label+'</button>';
}
function lrw(label,inner){return '<div class="lrw"><span class="lb">'+label+'</span><div class="chips">'+inner+'</div></div>'}
function chipLabel(it){
  if(it.k==='gear')return ROMAN[it.c]+'급'+(it.max?' · '+Math.ceil(it.dur)+'/'+it.max:'');
  var d=WEAP[it.w.id];return d.short+(it.w.mag.n?' · '+it.w.mag.n+'발':'');
}
function relief(){
  var w=SAVE.cash;SAVE.stash.forEach(function(it){w+=itemValue(it)*SELL});
  if(w<3000){SAVE.cash+=3000;persist();hubMsg('긴급 보급금 ₩3,000이 지급되었습니다','#e8a33a')}
}
function unitSell(it){return Math.round(itemValue(Object.assign({},it,{n:1}))*SELL)}
function shopPrice(it){return Math.max(10,Math.round(itemValue(it)*BUY/10)*10)}
function equippedCal(){var ids=['w0','w1','w2'],it=null;for(var i=0;i<ids.length;i++){var u=LD[ids[i]],q=u?stashFind(u):null;if(q&&q.k==='weapon'&&!WEAP[q.w.id].free){it=q;break}}return it?WEAP[it.w.id].cal:null}
function shopWeaponGroup(w){if(w.gl)return 'gl';if(w.sec)return 'pistol';if(w.shell||w.cal==='g12'||w.cal==='g12s')return 'shotgun';if(w.mag>=80)return 'lmg';if(!w.auto&&w.mag<=8&&w.range>=850)return 'sniper';if(w.auto&&w.mag<=40&&w.range<=750)return 'smg';return 'rifle'}
function shopList(cat){
  var out=[],c;
  if(cat==='gear'){['helmet','armor','pack','rig'].forEach(function(t){for(c=1;c<=6;c++)out.push(gearItem(t,mkGear(t,c)))})}
  else if(cat.indexOf('gun:')===0){Object.keys(WEAP).filter(function(id){return shopWeaponGroup(WEAP[id])===cat.slice(4)}).sort(function(a,b){return WEAP[a].val-WEAP[b].val}).forEach(function(id){out.push({k:'weapon',w:{id:id,mag:{n:0,cls:1},sel:1},r:WEAP[id].rar,n:1})})}
  else if(cat==='melee'){Object.keys(MELEE).sort(function(a,b){return MELEE[a].val-MELEE[b].val}).forEach(function(id){out.push(meleeItem(id))})}
  else if(cat==='ammo'){var first=equippedCal(),last=first?null:/^c22/;Object.keys(CAL).sort(function(a,b){return (a===first?-1:b===first?1:(last&&last.test(a)!==last.test(b))?(last.test(a)?1:-1):CAL[a].name.localeCompare(CAL[b].name,'ko'))}).forEach(function(cal){out.push({k:'ammo',cal:cal,c:CAL[cal].gl?glC(HUB.ammoGrade):HUB.ammoGrade,n:CAL[cal].gl?2:CAL[cal].sh?16:CAL[cal].hv?10:30})})}
  else if(cat==='thr')Object.keys(THR).filter(function(id){return THR[id].shop}).forEach(function(id){out.push(thrItem(id,1))});
  else MEDNAMES.forEach(function(m){if(!MEDS[m].craft)out.push({k:'med',id:m,n:1})});
  return out;
}
function doSell(uid,mode){
  var it=stashFind(uid);if(!it)return;
  var p=mode==='all'?Math.round(itemValue(it)*SELL):unitSell(it),key=uid+':'+mode;
  if(p>=8000&&HUB.confirm!==key){HUB.confirm=key;return}
  HUB.confirm='';
  var nm=itemInfo(it).name;
  if(mode==='all'||it.n<=1)stashDel(uid);else it.n--;
  SAVE.cash+=p;persist();hubMsg(nm+' 판매 +₩'+fmt(p),'#79b665');
}
function sellAllVal(){
  var tot=0,cnt=0;
  SAVE.stash=SAVE.stash.filter(function(it){if(it.k==='val'){tot+=Math.round(itemValue(it)*SELL);cnt++;return false}return true});
  if(cnt){SAVE.cash+=tot;persist();hubMsg('물품 '+cnt+'개 판매 +₩'+fmt(tot),'#79b665')}
}
function doBuy(i){
  var it=shopList(HUB.shop)[i];if(!it)return;
  var p=shopPrice(it);
  if(SAVE.cash<p){hubMsg('잔액이 부족합니다','#e0533f');return}
  var c=JSON.parse(JSON.stringify(it));
  if(!stashAdd(c)){hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  SAVE.cash-=p;persist();hubMsg(itemInfo(it).name+' 구매 −₩'+fmt(p),'#79b665');
}
function ammoBundle(cal){return CAL[cal].gl?2:CAL[cal].sh?16:CAL[cal].hv?10:30}
function ammoBuyItem(cal,mult){return {k:'ammo',cal:cal,c:CAL[cal].gl?glC(HUB.ammoGrade):HUB.ammoGrade,n:ammoBundle(cal)*mult}}
function buyAmmo(cal,mult){
  if(!CAL[cal]||!(mult>0))return;
  var it=ammoBuyItem(cal,mult),p=shopPrice(it);
  if(SAVE.cash<p){hubMsg('잔액이 부족합니다','#e0533f');return}
  if(!stashAdd(JSON.parse(JSON.stringify(it)))){hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  SAVE.cash-=p;
  var a=LD.ammo[cal],av=stashCount(cal,it.c);
  if(a.c!==it.c){a.c=it.c;a.n=0}
  var tgt=a.n+it.n,best=a.n;QTY[cal].forEach(function(q){if(q<=tgt&&q<=av&&q>best)best=q});a.n=best;
  persist();hubMsg(itemInfo(it).name+' 구매 −₩'+fmt(p)+' · 출격 탄약 '+a.n+'발','#79b665');
}
function equipItem(uid){
  var it=stashFind(uid);if(!it)return;
  if(it.k==='gear'){LD[it.t]=uid;return}
  if(it.k==='melee'){LD.mel=uid;return}
  if(it.k==='weapon'){
    var sec=!!WEAP[it.w.id].sec;
    ['w0','w1','w2'].forEach(function(k){if(LD[k]===uid)LD[k]=0});
    var slot=sec?'w2':!LD.w0?'w0':!LD.w1?'w1':'w0';
    LD[slot]=uid;
  }
}
function isEquipped(uid){return SLOTS.some(function(s){return LD[s[0]]===uid})}
function packItem(uid){
  var it=stashFind(uid);if(!it)return;
  if(it.k==='ammo'){
    if(!neededCals()[it.cal]){hubMsg('이 탄약을 쓰는 무기를 먼저 장착하세요','#e0533f');return}
    var a=LD.ammo[it.cal],av=stashCount(it.cal,it.c);
    if(a.c!==it.c){a.c=it.c;a.n=0}
    var nxt=0;QTY[it.cal].forEach(function(q){if(!nxt&&q>a.n&&q<=av)nxt=q});
    if(nxt)a.n=nxt;else hubMsg('가져갈 수 있는 최대 수량입니다');
  }else if(it.k==='med'){
    var mx=MED_CAP[it.id];
    if(LD.med[it.id]>=Math.min(mx,stashMedCount(it.id)))hubMsg('가져갈 수 있는 최대 수량입니다');
    LD.med[it.id]=Math.min(mx,stashMedCount(it.id),LD.med[it.id]+1);
  }else if(it.k==='mine'){
    var pwm=mkey(it),curm=LD.mp[pwm]||0;
    if(ldMineTotal()>=MINE_LD_MAX||curm>=stashMineBy(pwm))hubMsg('보유한 지뢰를 모두 담았습니다');
    else LD.mp[pwm]=curm+1;
  }else if(it.k==='thr'){
    var curt=LD.tp[it.id]||0;
    if(curt>=Math.min(THR_LD_MAX,stashThrCount(it.id)))hubMsg('보유한 수량을 모두 담았습니다');
    else LD.tp[it.id]=curt+1;
  }else if(it.k==='pick'){if((LD.pick|0)>=stashPickCount())hubMsg('보유한 락픽을 모두 담았습니다');else LD.pick=(LD.pick|0)+1}
}
function clearLD(){
  SLOTS.forEach(function(s){LD[s[0]]=0});
  Object.keys(CAL).forEach(function(c){LD.ammo[c].n=0});
  MEDNAMES.forEach(function(m){LD.med[m]=0});
  LD.mine=0;LD.mp={};LD.tp={};
  LD.pick=0;
}
function autoBest(){
  clearLD();
  var used={};
  SLOTS.forEach(function(s){if(s[0]==='mel')return;var c=cands(s[0]).filter(function(it){return !used[it.uid]})[0];if(c){LD[s[0]]=c.uid;used[c.uid]=1}});
  var need=neededCals();
  Object.keys(need).forEach(function(c){
    var bc=0;for(var k=6;k>=1;k--)if(stashCount(c,k)>0){bc=k;break}
    if(!bc)return;
    var a=LD.ammo[c],av=stashCount(c,bc),best=0;a.c=bc;
    QTY[c].forEach(function(q){if(q<=Math.min(av,120))best=q});
    a.n=best;
  });
  var guard=0;
  while(ldUsed()>ldCap()&&guard++<30){
    var trimmed=false;
    Object.keys(need).forEach(function(c){if(trimmed)return;var a=LD.ammo[c],ix=QTY[c].indexOf(a.n);if(ix>0){a.n=QTY[c][ix-1];trimmed=true}});
    if(!trimmed)break;
  }
  MEDNAMES.forEach(function(m){
    var mx=MED_CAP[m];
    for(var q=Math.min(mx,stashMedCount(m));q>=0;q--){LD.med[m]=q;if(ldUsed()<=ldCap())break}
  });
  hubMsg('보관함의 최고 등급 장비로 자동 선택했습니다','#79b665');
}
function sellBtn(it,mode){
  var p=mode==='all'?Math.round(itemValue(it)*SELL):unitSell(it),key=it.uid+':'+mode,conf=HUB.confirm===key;
  var lab=conf?'정말 판매?':(mode==='one'?'1개 판매 ':(it.n>1?'전체 판매 ':'판매 '))+'₩'+fmt(p);
  return '<button type="button" class="btn sm'+(conf?' primary':'')+'" data-act="sell" data-k="'+it.uid+'" data-v="'+mode+'">'+lab+'</button>';
}
function renderStash(){
  fixLD();
  var lv=ldValue(),m0=MODES[SAVE.mode],h='<div class="sub" style="margin:0 0 6px">맵 선택</div><div class="maps">';
  Object.keys(MAPS).forEach(function(id){
    var mp=MAPS[id];
    h+='<button type="button" class="mode" data-act="map" data-v="'+id+'" aria-pressed="'+(SAVE.map===id)+'" style="--mc:'+mp.col+'"><b>'+mp.name+'</b><small>'+mp.desc+'</small><small style="color:#8e978a">'+Math.round(mp.W/12)+'m × '+Math.round(mp.H/12)+'m</small></button>';
  });
  h+='</div><div class="sub" style="margin:0 0 6px">작전 모드</div><div class="modes">';
  Object.keys(MODES).forEach(function(id){
    var m=MODES[id],lock=lv<m.minVal;
    h+='<button type="button" class="mode'+(lock?' lock':'')+'" data-act="mode" data-v="'+id+'" aria-pressed="'+(SAVE.mode===id)+'" style="--mc:'+m.col+'"><b>'+m.name+'</b><small>'+m.desc+'</small><small style="color:'+(lock?'#e0533f':'#8e978a')+'">최소 장비 가치 ₩'+fmt(m.minVal)+'</small></button>';
  });
  h+='</div><div class="split">';
  var cap=ldCap(),used=ldUsed(),over=used>cap,lock0=lv<m0.minVal;
  /* 왼쪽: 다음 탐사 장비 */
  h+='<div class="pane"><h4>다음 탐사 장비<small>출격하면 보관함에서 반출</small></h4><div class="rows" style="margin-bottom:8px">';
  SLOTS.forEach(function(s){
    var it=LD[s[0]]?stashFind(LD[s[0]]):null,inf=it?itemInfo(it):null;
    h+='<div class="sr slot" style="--rc:'+(it?RC[itemRar(it)]:'#2b342a')+'"><span class="t">'+s[1]+'</span><span class="n">'+(it?inf.name+'<small>'+rarTxt(it,itemRar(it))+' · '+(inf.det||inf.sub)+'</small>':'<small>비어 있음 · 오른쪽 창고에서 장착</small>')+'</span><span class="btns">'+(it?'<button type="button" class="btn sm" data-act="sel" data-k="'+s[0]+'" data-v="0">해제</button>':'')+'</span></div>';
  });
  h+='<div class="sr slot'+(LD.pick?' eq':'')+'" style="--rc:'+(LD.pick?RC[PICK_RECIPE.rar]:'#2b342a')+'"><span class="t">락픽</span><span class="n">'+(LD.pick?'락픽 '+LD.pick+'개':'락픽 미지참')+'<small>잠긴 문에 설치 후 10초 · 개당 가방 1칸 · 보유 '+stashPickCount()+'개</small></span><span class="btns"><button type="button" class="btn sm" data-act="loadPick" data-v="'+Math.max(0,(LD.pick|0)-1)+'"'+(!LD.pick?' disabled':'')+'>−1</button><button type="button" class="btn sm primary" data-act="loadPick" data-v="'+((LD.pick|0)+1)+'"'+((LD.pick|0)>=stashPickCount()?' disabled':'')+'>+1</button><button type="button" class="btn sm" data-act="loadPick" data-v="'+stashPickCount()+'"'+((LD.pick|0)>=stashPickCount()?' disabled':'')+'>전부</button></span></div>';
  h+='</div>';
  var need=neededCals();
  Object.keys(CAL).forEach(function(c){
    if(!need[c])return;
    var a=LD.ammo[c],cl='',qt='',any=false,k;
    for(k=1;k<=6;k++){var st=stashCount(c,k);if(st>0){any=true;cl+=chipHtml('ammoC',c,k,(isGL(c)?GL_GR[glC(k)]:ROMAN[k])+' ×'+st,a.c===k,RC[k])}}
    var buyH='<div class="ammorow"><span class="lb">'+CAL[c].name+' 탄 구매</span><div class="chips">';
    for(k=1;k<=6;k++)buyH+=chipHtml('ammoGrade','g',k,RN[k]+'급',HUB.ammoGrade===k);
    [1,3,10].forEach(function(m){var bp=shopPrice(ammoBuyItem(c,m));buyH+='<button type="button" class="btn sm primary" data-act="buyAmmo" data-k="'+c+'" data-v="'+m+'"'+(SAVE.cash<bp?' disabled':'')+'>+'+(ammoBundle(c)*m)+'발 ₩'+fmt(bp)+'</button>'});
    buyH+='</div></div>';
    if(!any){h+='<div class="ammorow"><span class="lb">'+CAL[c].name+' 총 탄약</span><div class="chips"><span style="color:var(--mute);font-size:12px;align-self:center">창고에 탄약 없음 · 아래에서 바로 구매</span></div></div>'+buyH;return}
    var av=stashCount(c,a.c);
    QTY[c].forEach(function(q){if(q<=av)qt+=chipHtml('ammoN',c,q,q+'발',a.n===q)});
    qt+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+av+'" step="1" value="'+a.n+'" data-num="ammoN" data-k="'+c+'" title="직접 입력 (최대 '+av+')" aria-label="'+CAL[c].name+' 탄 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">발 직접 입력</span>';
    h+='<div class="ammorow"><span class="lb">'+CAL[c].name+' 총 탄약</span><div class="chips">'+cl+'</div><div class="chips">'+qt+'</div></div>'+buyH;
  });
  /* 소모품·투척·지뢰: 분류별로 묶고, 보유 없는 항목은 숨기고, 맨 위에 선택 요약 */
  function ldRow(name,desc,have,cur,inner,col){return '<div class="lr2'+(cur>0?' sel':'')+'" style="--gc:'+col+'"><div class="top"><span class="nm">'+name+(cur>0?' <b style="color:'+col+'">×'+cur+'</b>':'')+'</span><span class="ds">'+desc+' · 보유 '+have+'</span></div><div class="chips">'+inner+'</div></div>'}
  function ldGrp(name,sub,col,sel,body){return '<div class="grp" style="--gc:'+col+'">'+name+(sub?'<small>'+sub+'</small>':'')+'<span class="cnt">'+(sel>0?'선택 '+sel+'개':'')+'</span></div>'+body}
  var gB={},gS={},hidN=0,pills='';
  MCAT.forEach(function(c){gB[c[0]]='';gS[c[0]]=0});
  MEDNAMES.forEach(function(m){
    var md=MEDS[m],st=stashMedCount(m),cur=LD.med[m]||0;
    if(st<=0&&cur<=0){hidN++;return}
    var ct=medCat(md),col=MCAT.filter(function(c){return c[0]===ct})[0][2],inner='';
    for(var q=0;q<=Math.min(MED_CAP[m],st);q++)inner+=chipHtml('med',m,q,q,cur===q);
    inner+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+st+'" step="1" value="'+cur+'" data-num="med" data-k="'+m+'" title="직접 입력 (최대 '+st+')" aria-label="'+md.name+' 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">개 직접 입력</span>';
    gB[ct]+=ldRow(md.name,medDesc(md)+' · 별도 보관 '+MED_CAP[m]+'개',st,cur,inner,col);
    if(cur>0){gS[ct]+=cur;pills+='<span class="pill" style="--gc:'+col+'">'+md.name+' ×'+cur+'</span>'}
  });
  var medH='';
  MCAT.forEach(function(c){if(gB[c[0]])medH+=ldGrp(c[1],'',c[2],gS[c[0]],gB[c[0]])});
  var thrIds=Object.keys(THR).filter(function(id){return stashThrCount(id)>0||(LD.tp[id]||0)>0}),thrH='',thrS=0;
  thrIds.forEach(function(id){
    var have=stashThrCount(id),cur=LD.tp[id]||0,mx=Math.min(have,THR_LD_MAX),inn='';
    for(var qt=0;qt<=Math.min(mx,10);qt++)inn+=chipHtml('thr',id,qt,qt,cur===qt);if(mx>10)inn+=chipHtml('thr',id,mx,'전부 '+mx,cur===mx);
    inn+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+mx+'" step="1" value="'+cur+'" data-num="thr" data-k="'+id+'" title="직접 입력" aria-label="'+THR[id].name+' 수량 직접 입력">';
    thrH+=ldRow(THR[id].name,THR[id].desc,have,cur,inn,'#e8583f');
    if(cur>0){thrS+=cur;pills+='<span class="pill" style="--gc:#e8583f">'+THR[id].name+' ×'+cur+'</span>'}
  });
  if(thrH)medH+=ldGrp('투척류','보유 수량만큼 · 출격 후 Q 투척 / Z 선택','#e8583f',thrS,thrH);
  var smn=stashMineCount(),mpws=stashMinePws(),mineH='';
  if(smn>0||ldMineTotal()>0){
    mpws.forEach(function(pw){
      var have=stashMineBy(pw),cur=LD.mp[pw]||0,mx=Math.min(have,MINE_LD_MAX),inn='';
      for(var qm=0;qm<=Math.min(mx,10);qm++)inn+=chipHtml('mine',pw,qm,qm,cur===qm);if(mx>10)inn+=chipHtml('mine',pw,mx,'전부 '+mx,cur===mx);
      inn+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+mx+'" step="1" value="'+cur+'" data-num="mine" data-k="'+pw+'" title="직접 입력" aria-label="'+mineLabel(pw)+' 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">개 직접 입력</span>';
      mineH+=ldRow(mineLabel(pw),'반경 '+mineBlast(pw)+' · 피해 '+mineDmg(pw),have,cur,inn,'#e8a33a');
      if(cur>0)pills+='<span class="pill" style="--gc:#e8a33a">'+mineLabel(pw)+' ×'+cur+'</span>';
    });
    medH+=ldGrp('대인지뢰','합계 '+ldMineTotal()+'개 · 출격 후 X 위력 선택 / G 설치','#e8a33a',ldMineTotal(),mineH);
  }
  h+='<div class="sub" style="margin:12px 0 4px">지참 요약</div><div class="sumbar">'+(pills||'<span class="none">선택한 소모품 없음</span>')+'</div>'+medH;
  if(hidN)h+='<div class="hint" style="margin-top:8px">보관함에 없는 소모품 '+hidN+'종은 숨겼습니다</div>';
  h+='<div class="capbar'+(over?' over':'')+'"><span>가방 슬롯</span><span>'+used+' / '+cap+(over?' · 초과':'')+'</span></div><div class="capline"><i style="width:'+Math.min(100,used/cap*100)+'%"></i></div>';
  h+='<div class="rowbar"><span>반입 장비 가치 ₩'+fmt(lv)+'</span><span style="color:'+(lock0?'#e0533f':'#79b665')+'">['+m0.name+'] 최소 ₩'+fmt(m0.minVal)+(lock0?' · 부족':'')+'</span></div>';
  h+='<div class="btns"><button type="button" class="btn sm" data-act="auto">최고 장비 자동 선택</button><button type="button" class="btn sm" data-act="clear">모두 해제</button></div>';
  h+='<button class="btn primary" id="go" type="button" data-act="go"'+((over||lock0)?' disabled':'')+'>출격 · '+m0.name+'</button>';
  h+='</div>';
  /* 오른쪽: 창고 */
  var f=HUB.filt,cats=[['all','전체'],['gear','방어구'],['weapon','무기'],['ammo','탄약'],['med','의료'],['mine','지뢰·재료·투척'],['pick','도구'],['val','물품']];
  var list=SAVE.stash.filter(function(it){return f==='all'||it.k===f||(f==='weapon'&&it.k==='melee')||(f==='mine'&&(it.k==='part'||it.k==='mat'||it.k==='thr'))});
  list.sort(function(a,b){return itemRar(b)-itemRar(a)||itemValue(b)-itemValue(a)});
  var worth=0,vcnt=0;SAVE.stash.forEach(function(it){worth+=itemValue(it)*SELL;if(it.k==='val')vcnt++});
  h+='<div class="pane"><h4>창고<small>'+SAVE.stash.length+' / '+stashCap()+' · 판매가치 ₩'+fmt(worth)+'</small></h4>'+stashWarn();
  h+='<div class="chips" style="margin-bottom:8px">'+cats.map(function(c){return chipHtml('filt','f',c[0],c[1],f===c[0])}).join('')+'</div>';
  h+='<div class="rowbar"><span>보관함 확장 +'+STASH_STEP+'칸 (현재 '+stashCap()+'칸)</span><button type="button" class="btn sm" data-act="expand"'+(SAVE.cash<expandPrice()?' disabled':'')+'>확장 ₩'+fmt(expandPrice())+'</button></div>';
  h+='<div class="rowbar"><span>장착·담기로 왼쪽에 챙기고, 현금화는 판매처에서</span><button type="button" class="btn sm" data-act="tab" data-v="sell">판매처로 이동 →</button></div>';
  if(!list.length)h+='<div class="hint">비어 있습니다.</div>';
  else{
    h+='<div class="rows list">'+list.map(function(it){
      var inf=itemInfo(it),rar=itemRar(it),eq=isEquipped(it.uid),b='',tag='';
      if(it.k==='gear'||it.k==='weapon'||it.k==='melee'){
        b+=eq?'<button type="button" class="btn sm" data-act="unequip" data-k="'+it.uid+'">해제</button>':'<button type="button" class="btn sm primary" data-act="equip" data-k="'+it.uid+'">장착</button>';
        if(eq)tag=' · 출격 예정';
      }else if(it.k==='ammo'){
        var ca=LD.ammo[it.cal],q=(ca.c===it.c&&need[it.cal])?ca.n:0;
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">담기</button>';
        if(q)tag=' · 출격 '+q+'발';
      }else if(it.k==='mine'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        var qmp=LD.mp[mkey(it)];if(qmp)tag=' · 출격 '+qmp+'개';
      }else if(it.k==='thr'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        var qth=LD.tp[it.id];if(qth)tag=' · 출격 '+qth+'개';
      }else if(it.k==='med'){
        var q2=LD.med[it.id];
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        if(q2)tag=' · 출격 '+q2+'개';
      }else if(it.k==='pick'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        if(LD.pick){b+='<button type="button" class="btn sm" data-act="loadPick" data-v="0">해제</button>';tag=' · 출격 '+LD.pick+'개'}
      }
      return '<div class="sr'+(tag?' eq':'')+'" data-uid="'+it.uid+'" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+tag+'</small></span><span class="btns">'+b+'</span></div>';
    }).join('')+'</div>';
  }
  h+='</div></div>';
  return h;
}
/* v73: 판매처 — 보관함과 분리된 매입 상인 */
var SFILT=[['all','전체'],['val','물품'],['gear','방어구'],['weapon','무기'],['ammo','탄약'],['med','의료'],['mine','지뢰·재료·투척'],['pick','도구']];
function sellMatch(it,f){return f==='all'||it.k===f||(f==='mine'&&(it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='mine'))}
function sellList(){
  var f=HUB.sfilt||'all';
  return SAVE.stash.filter(function(it){return sellMatch(it,f)}).sort(function(a,b){return itemValue(b)-itemValue(a)||itemRar(b)-itemRar(a)});
}
function sellPriceAll(it){return Math.round(itemValue(it)*SELL)}
function sellSelUids(){return Object.keys(HUB.sel).map(Number).filter(function(u){return !!stashFind(u)})}
function sellSelectAll(on){
  HUB.sel={};
  if(on)sellList().forEach(function(it){if(!isEquipped(it.uid))HUB.sel[it.uid]=1});
  HUB.confirm='';
}
function sellSelected(){
  var uids=sellSelUids();if(!uids.length)return;
  var tot=0;uids.forEach(function(u){tot+=sellPriceAll(stashFind(u))});
  if(HUB.confirm!=='sel'){HUB.confirm='sel';return}
  HUB.confirm='';
  uids.forEach(function(u){stashDel(u)});
  HUB.sel={};SAVE.cash+=tot;fixLD();persist();
  hubMsg('선택한 '+uids.length+'종 판매 +₩'+fmt(tot),'#79b665');
}
function renderSell(){
  Object.keys(HUB.sel).forEach(function(u){if(!stashFind(+u))delete HUB.sel[u]});
  var f=HUB.sfilt||'all',list=sellList(),uids=sellSelUids(),selTot=0,worth=0,vcnt=0,vtot=0;
  uids.forEach(function(u){selTot+=sellPriceAll(stashFind(u))});
  SAVE.stash.forEach(function(it){worth+=sellPriceAll(it);if(it.k==='val'){vcnt++;vtot+=sellPriceAll(it)}});
  var h='<div class="pane"><h4>판매처<small>암시장 매입상 · 시세의 '+Math.round(SELL*100)+'%로 매입</small></h4>';
  h+='<div class="hint" style="margin:0 0 8px">보관함 물건은 여기서만 팔 수 있습니다. 여러 개를 골라 한 번에 팔거나 줄마다 따로 팔 수 있어요. 출격 예정 장비는 일괄 선택에서 빠집니다.</div>';
  h+=stashWarn()+'<div class="rowbar"><span>보관함 '+SAVE.stash.length+' / '+stashCap()+' · 전체 매입가 ₩'+fmt(worth)+'</span><button type="button" class="btn sm" data-act="sellval"'+(vcnt?'':' disabled')+'>물품 전부 판매 ('+vcnt+') ₩'+fmt(vtot)+'</button></div>';
  h+='<div class="chips" style="margin-bottom:8px">'+SFILT.map(function(c){var n=SAVE.stash.filter(function(it){return sellMatch(it,c[0])}).length;return chipHtml('sfilt','f',c[0],c[1]+' '+n,f===c[0])}).join('')+'</div>';
  var conf=HUB.confirm==='sel';
  h+='<div class="rowbar"><span>선택 '+uids.length+'종 · ₩'+fmt(selTot)+'</span><span class="btns" style="margin:0"><button type="button" class="btn sm" data-act="sselAll" data-v="1"'+(list.length?'':' disabled')+'>이 분류 전체 선택</button><button type="button" class="btn sm" data-act="sselAll" data-v="0"'+(uids.length?'':' disabled')+'>선택 해제</button><button type="button" class="btn sm primary" data-act="sellSel"'+(uids.length?'':' disabled')+'>'+(conf?'정말 판매? ₩'+fmt(selTot):'선택 판매 ₩'+fmt(selTot))+'</button></span></div>';
  if(!list.length)h+='<div class="hint">팔 물건이 없습니다.</div>';
  else{
    h+='<div class="rows list">'+list.map(function(it){
      var inf=itemInfo(it),rar=itemRar(it),eq=isEquipped(it.uid),on=!!HUB.sel[it.uid];
      var b='<button type="button" class="btn sm'+(on?' primary':'')+'" data-act="ssel" data-k="'+it.uid+'" aria-pressed="'+on+'">'+(on?'✓ 선택됨':'선택')+'</button>';
      b+=(it.n>1?sellBtn(it,'one'):'')+sellBtn(it,'all');
      return '<div class="sr'+(on?' eq':'')+'" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+(eq?' · <b style="color:#e8a33a">출격 예정</b>':'')+'</small></span><span class="btns">'+b+'</span></div>';
    }).join('')+'</div>';
  }
  h+='</div>';
  return h;
}
function renderShop(){
  var cats=[['gear','방어구·배낭'],['gun:rifle','소총'],['gun:smg','기관단총'],['gun:pistol','권총'],['gun:shotgun','산탄총'],['gun:sniper','저격총'],['gun:lmg','기관총'],['gun:gl','유탄발사기'],['melee','근접무기'],['ammo','탄약'],['thr','투척'],['med','의료']];
  var list=shopList(HUB.shop);
  var h='<div class="chips" style="margin-bottom:8px">'+cats.map(function(c){return chipHtml('shop','s',c[0],c[1],HUB.shop===c[0])}).join('')+'</div>';
  h+=stashWarn()+'<div class="rowbar"><span>보관함 '+SAVE.stash.length+' / '+stashCap()+'</span><span>구매가 시세 125% · 판매는 판매처(70%)</span></div>';
  if(HUB.shop==='ammo'){
    h+='<div class="hint" style="margin:0 0 8px">장착 무기 탄종이 맨 위에 표시됩니다. 탄종마다 한 줄에서 1~6급을 선택해 구매하세요.</div><div class="lrw"><span class="lb">탄 등급 선택</span><div class="chips">';
    for(var g=1;g<=6;g++)h+=chipHtml('ammoGrade','g',g,RN[g]+'급',HUB.ammoGrade===g);
    h+='</div></div>';
  }else h+='<div class="hint" style="margin:0 0 8px">무기 피해는 Ⅰ급 탄 기준이며 탄 등급이 오를수록 올라갑니다.</div>';
  h+='<div class="rows list">'+list.map(function(it,i){
    var inf=itemInfo(it),rar=itemRar(it),p=shopPrice(it),equipped=it.k==='ammo'&&it.cal===equippedCal();
    return '<div class="sr" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+(equipped?' · 장착 무기 탄종':'')+'</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="buy" data-k="'+i+'"'+(SAVE.cash<p?' disabled':'')+'>구매 ₩'+fmt(p)+'</button></span></div>';
  }).join('')+'</div>';
  return h;
}
function doCraft(cnt){
  var pw=HUB.cpw||MINE_PW_BASE,need=pw*cnt,have=stashPartCount();
  if(have<need){hubMsg('부품이 부족합니다 (필요 '+need+' · 보유 '+have+')','#e0533f');return}
  stashTakePart(need);
  if(!stashAdd(mineItem(cnt,pw))){
    var back=partItem(need);back.uid=nid();SAVE.stash.push(back);
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('위력 '+pw+' 대인지뢰 ×'+cnt+' 제작 (부품 −'+need+')','#79b665');
}
function doCraftMax(){
  var pw=HUB.cpw||MINE_PW_BASE,parts=stashPartCount(),cnt=Math.floor(parts/pw),rem=parts-cnt*pw;
  function giveBack(n){var b=partItem(n);if(!stashAdd(b)){b.uid=nid();SAVE.stash.push(b)}}
  if(cnt<1){hubMsg('부품이 부족합니다 (필요 '+pw+' · 보유 '+parts+')','#e0533f');return}
  stashTakePart(cnt*pw);
  if(!stashAdd(mineItem(cnt,pw))){giveBack(cnt*pw);hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  var msg='위력 '+pw+' 대인지뢰 ×'+cnt+' 제작';
  if(rem>0){
    stashTakePart(rem);
    if(stashAdd(mineItem(1,rem)))msg+=' + 남은 부품으로 위력 '+rem+' ×1';
    else{giveBack(rem);msg+=' (남은 부품 '+rem+'개는 보관함이 가득 차 유지)'}
  }
  persist();hubMsg(msg+' (부품 전부 사용)','#79b665');
}
function doCraftSpecial(ty,q){
  var id=MTY[ty],pw=HUB.cpw||MINE_PW_BASE;if(!id||!(q>0))return;
  var hb=stashMineBy(pw),ht=stashThrCount(id);
  if(hb<q||ht<q){hubMsg('재료가 부족합니다 (위력 '+pw+' 대인지뢰 '+q+'개 · '+THR[id].name+' '+q+'개 필요 · 보유 '+hb+' / '+ht+')','#e0533f');return}
  var tk=stashTakeMine((function(o){o[pw]=q;return o})({}));stashTakeThr(id,q);
  if(!stashAdd(mineItem(q,pw+100*ty))){
    var b1=mineItem(q,pw),b2=thrItem(id,q);
    if(!stashAdd(b1)){b1.uid=nid();SAVE.stash.push(b1)}if(!stashAdd(b2)){b2.uid=nid();SAVE.stash.push(b2)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(mineLabel(pw+100*ty)+' ×'+q+' 조합 (위력 '+pw+' 지뢰 + '+THR[id].name+' 각 '+q+')','#79b665');
}
function doUnmake(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='mine')return;
  if(it.ty===BARR_TY){hubMsg('바리케이드는 분해할 수 없습니다 (수리하거나 판매하세요)','#e8a33a');return}
  if(it.ty){
    var c0=mode==='all'?it.n:1,t0=it.ty,pw0=it.pw||MINE_PW_BASE;
    it.n-=c0;if(it.n<=0)stashDel(uid);
    var r1=mineItem(c0,pw0),r2=thrItem(MTY[t0],c0);
    if(!stashAdd(r1)){r1.uid=nid();SAVE.stash.push(r1)}if(!stashAdd(r2)){r2.uid=nid();SAVE.stash.push(r2)}
    persist();hubMsg(MTY_NAME[t0]+' ×'+c0+' 분해 → 위력 '+pw0+' 대인지뢰 + '+THR[MTY[t0]].name+' 각 '+c0,'#79b665');return;
  }
  var pw=it.pw||MINE_PW_BASE,cnt=mode==='all'?it.n:1,parts=pw*cnt,had=it.n;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  if(!stashAdd(partItem(parts))){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('위력 '+pw+' 지뢰 ×'+cnt+' 분해 → 부품 +'+parts,'#79b665');
}
function craftMedHtml(){
  var ph=stashMatCount(PICK_RECIPE.mat),h='<div class="sub" style="margin:14px 0 6px">락픽 제작 · 잠긴 보안문에 설치하면 10초 뒤 개방</div><div class="rows"><div class="sr" style="--rc:'+RC[PICK_RECIPE.rar]+'"><span class="t">락픽</span><span class="n">락픽<small>설치 후 10초 · 잠긴 보안문 개방</small><small>'+MATS[PICK_RECIPE.mat].name+' ×'+PICK_RECIPE.n+' (보유 '+ph+' · '+MATS[PICK_RECIPE.mat].src+' 전용)</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="craftPick" data-v="1"'+(ph<PICK_RECIPE.n?' disabled':'')+'>제작</button><button type="button" class="btn sm primary" data-act="craftPick" data-v="'+Math.floor(ph/PICK_RECIPE.n)+'"'+(ph<PICK_RECIPE.n?' disabled':'')+'>최대 ×'+Math.floor(ph/PICK_RECIPE.n)+'</button></span></div></div><div class="sub" style="margin:14px 0 6px">소모품 제작 · 맵 고유 재료로 만드는 범용 소모품 (어느 맵에서나 사용)</div><div class="rows">';
  CRAFTS.slice().sort(function(a,b){return (stashMatCount(b.mat)>=b.n?1:0)-(stashMatCount(a.mat)>=a.n?1:0)}).forEach(function(c){
    var md=MEDS[c.id],mt=MATS[c.mat],have=stashMatCount(c.mat);
    h+='<div class="sr" style="--rc:'+RC[md.rar]+'"><span class="t">의료</span><span class="n">'+md.name+'<small>'+medDesc(md)+'</small><small>'+mt.name+' ×'+c.n+' (보유 '+have+' · '+mt.src+' 전용)</small></span><span class="btns">';
    [1,5].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftM" data-k="'+c.id+'" data-v="'+q+'"'+(have<c.n*q?' disabled':'')+'>×'+q+'</button>'});
    var mxm=Math.floor(have/c.n);h+='<button type="button" class="btn sm primary" data-act="craftM" data-k="'+c.id+'" data-v="'+mxm+'"'+(mxm<1?' disabled':'')+'>최대 ×'+mxm+'</button>';
    h+='</span></div>';
  });
  h+='</div>'+barrHubHtml()+'<div class="sub" style="margin:14px 0 6px">투척류 제작 · Q 로 던져 쓰는 범용 투척 장비</div><div class="rows">';
  CRAFT_THR.slice().sort(function(a,b){return (stashMatCount(THR[b].mat)>=THR[b].n?1:0)-(stashMatCount(THR[a].mat)>=THR[a].n?1:0)}).forEach(function(id){
    var t=THR[id],mt=MATS[t.mat],have=stashMatCount(t.mat);
    h+='<div class="sr" style="--rc:'+RC[t.rar]+'"><span class="t">투척</span><span class="n">'+t.name+'<small>'+t.desc+'</small><small>'+mt.name+' ×'+t.n+' (보유 '+have+' · '+mt.src+' 전용)</small></span><span class="btns">';
    [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftT" data-k="'+id+'" data-v="'+q+'"'+(have<t.n*q?' disabled':'')+'>×'+q+'</button>'});
    var mxt=Math.floor(have/t.n);h+='<button type="button" class="btn sm primary" data-act="craftT" data-k="'+id+'" data-v="'+mxt+'"'+(mxt<1?' disabled':'')+'>최대 ×'+mxt+'</button>';
    h+='</span></div>';
  });
  return h+'</div><div class="hint">재료는 해당 맵에서만 나옵니다 (화학 공단: 촉매 앰풀 · 방사능 폐광: 우라늄 광석 · 설원 기지: 서리 결정 · 교도소 폭동: 락픽 부품 · 병원: 의료 약품 앰풀·드론 모듈 · 항구 야간: 컨테이너 봉인 · 백병전 구역: 단련 칼날 · 구조 작전지: 구조대 보급품 · 지하 연구소: 연구 샘플 · 은행 강도: 금괴 조각 · 군 보안 시설: 암호 키 조각 · 외곽 부지: 신호 화약 · 국경 검문소: 검문 인장 · 폐허 도심: 철근 다발 · 공단: 정제 강철 · 사막 기지: 사막 약초 · 황무지: 황무지 유물 파편). 귀환해야 보관함에 반입되며, 만든 소모품은 분해해 재료로 되돌릴 수 있습니다.</div>';
}
function doCraftMed(id,q){
  var c=CRAFTS.filter(function(x){return x.id===id})[0];if(!c||!(q>0))return;
  var need=c.n*q,have=stashMatCount(c.mat);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[c.mat].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(c.mat,need);
  if(!stashAdd({k:'med',id:id,n:q})){
    var back=matItem(c.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(MEDS[id].name+' ×'+q+' 제작 ('+MATS[c.mat].name+' −'+need+')','#79b665');
}
function doCraftPick(q){
  q=Math.max(1,Math.floor(q)||1);var need=PICK_RECIPE.n*q;
  if(stashMatCount(PICK_RECIPE.mat)<need){hubMsg('락픽 부품이 부족합니다','#e0533f');return}
  stashTakeMat(PICK_RECIPE.mat,need);
  if(!stashAdd({k:'pick',n:q,r:PICK_RECIPE.rar,v:PICK_RECIPE.val})){
    var back=matItem(PICK_RECIPE.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('락픽 ×'+q+' 제작 완료 · 출격 준비에서 원하는 만큼 담을 수 있습니다','#79b665');
}
function doCraftBarr(q){
  if(!(q>0))return;
  var need=BARR_CRAFT_N*q,have=stashMatCount(BARR_MATERIAL);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[BARR_MATERIAL].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(BARR_MATERIAL,need);
  if(!stashAdd(mineItem(q,10+100*BARR_TY))){
    var back=matItem(BARR_MATERIAL,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('접이식 바리케이드 ×'+q+' 제작 ('+MATS[BARR_MATERIAL].name+' −'+need+')','#79b665');
}
function doRepairBarr(uid,how){
  var it=stashFind(uid);if(!it||it.k!=='mine'||it.ty!==BARR_TY)return;
  var pw=it.pw||1;if(pw>=10)return;
  var cost=(10-pw)*BARR_FIX_PER;
  if(how==='mat'){
    if(stashMatCount(BARR_MATERIAL)<1){hubMsg('수리 재료가 부족합니다 ('+MATS[BARR_MATERIAL].name+' 1개 필요)','#e0533f');return}
    stashTakeMat(BARR_MATERIAL,1);
  }else{
    if(SAVE.cash<cost){hubMsg('현금이 부족합니다 (₩'+fmt(cost)+' 필요)','#e0533f');return}
    SAVE.cash-=cost;
  }
  it.n--;if(it.n<=0)stashDel(uid);
  var nw=mineItem(1,10+100*BARR_TY);
  if(!stashAdd(nw)){nw.uid=nid();SAVE.stash.push(nw)}
  persist();hubMsg('바리케이드 수리 완료 → 내구 10/10 ('+(how==='mat'?MATS[BARR_MATERIAL].name+' −1':'₩'+fmt(cost))+')','#79b665');
}
function barrHubHtml(){
  var have=stashMatCount(BARR_MATERIAL),h='<div class="sub" style="margin:14px 0 6px">접이식 바리케이드 · G 로 설치(지뢰와 같은 슬롯, X 로 선택) · 총알(내 것 포함)을 막는 철판 · E 로 회수</div><div class="rows">';
  h+='<div class="sr" style="--rc:'+RC[3]+'"><span class="t">엄폐</span><span class="n">접이식 바리케이드<small>설치 '+BARR_ARM+'초 뒤 펴짐 · 내구 10 · 폭발에 2배 피해</small><small>'+MATS[BARR_MATERIAL].name+' ×'+BARR_CRAFT_N+' (보유 '+have+' · '+MATS[BARR_MATERIAL].src+')</small></span><span class="btns">';
  [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftB" data-k="b" data-v="'+q+'"'+(have<BARR_CRAFT_N*q?' disabled':'')+'>×'+q+'</button>'});
  var mxb=Math.floor(have/BARR_CRAFT_N);h+='<button type="button" class="btn sm primary" data-act="craftB" data-k="b" data-v="'+mxb+'"'+(mxb<1?' disabled':'')+'>최대 ×'+mxb+'</button></span></div>';
  SAVE.stash.filter(function(it){return it.k==='mine'&&it.ty===BARR_TY&&(it.pw||1)<10}).forEach(function(it){
    var cost=((10-(it.pw||1)))*BARR_FIX_PER;
    h+='<div class="sr" style="--rc:'+RC[2]+'"><span class="t">수리</span><span class="n">'+mineLabel(mkey(it))+' ×'+it.n+'<small>1개 수리 → 내구 10/10 · ₩'+fmt(cost)+' 또는 '+MATS[BARR_MATERIAL].name+' ×1</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="repB" data-k="'+it.uid+'" data-v="cash"'+(SAVE.cash<cost?' disabled':'')+'>₩'+fmt(cost)+'</button><button type="button" class="btn sm" data-act="repB" data-k="'+it.uid+'" data-v="mat"'+(have<1?' disabled':'')+'>'+MATS[BARR_MATERIAL].name+' ×1</button></span></div>';
  });
  return h+'</div>';
}
function doCraftThr(id,q){
  var t=THR[id];if(!t||!(q>0))return;
  var need=t.n*q,have=stashMatCount(t.mat);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[t.mat].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(t.mat,need);
  if(!stashAdd(thrItem(id,q))){
    var back=matItem(t.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(t.name+' ×'+q+' 제작 ('+MATS[t.mat].name+' −'+need+')','#79b665');
}
function doUnmakeThr(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='thr')return;
  var t=THR[it.id],cnt=mode==='all'?it.n:1,had=it.n,got=t.n*cnt;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  if(!stashAdd(matItem(t.mat,got))){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(t.name+' ×'+cnt+' 분해 → '+MATS[t.mat].name+' +'+got,'#79b665');
}
function doUnmakeMed(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='med')return;
  var c=CRAFTS.filter(function(x){return x.id===it.id})[0];if(!c)return;
  var cnt=mode==='all'?it.n:1,had=it.n,got=c.n*cnt;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  var mi=matItem(c.mat,got);
  if(!stashAdd(mi)){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(MEDS[c.id].name+' ×'+cnt+' 분해 → '+MATS[c.mat].name+' +'+got,'#79b665');
}
function renderCraft(){
  var pw=HUB.cpw||MINE_PW_BASE,parts=stashPartCount(),h='<div class="split"><div class="pane"><h4>제작소<small>부품 n개 ↔ 위력 n 지뢰 1개 (분해 시 전량 환원)</small></h4>';
  h+='<div class="hint" style="margin:0 0 8px">지뢰를 해체할 때마다 부품 '+DEFUSE_PARTS[0]+'~'+DEFUSE_PARTS[1]+'개를 얻습니다(레이드 중 가방에 담김 · 귀환해야 반입). 위력이 높을수록 폭발 반경과 피해가 커집니다.</div>';
  h+='<div class="sub" style="margin:0 0 6px">위력 선택</div><div class="chips" style="margin-bottom:10px">';
  for(var i=1;i<=MINE_PW_MAX;i++)h+=chipHtml('cpw','p',i,i,pw===i);
  h+='</div><div class="sum"><span>소요 부품</span><b>'+pw+'개</b><span>보유 부품</span><b>'+parts+'개</b><span>폭발 반경</span><b>'+mineBlast(pw)+' ('+Math.round(mineBlast(pw)/12)+'m)</b><span>스캐브 중심 피해</span><b>'+mineDmg(pw)+'</b><span>플레이어 중심 피해(오폭)</span><b>'+mineSelf(pw)+'</b><span>가치</span><b>₩'+fmt(mineVal(pw))+'</b></div>';
  h+='<div class="btns">';
  [1,5,10].forEach(function(c){h+='<button type="button" class="btn primary" data-act="craft" data-k="'+c+'"'+(parts<pw*c?' disabled':'')+'>제작 ×'+c+' (부품 '+pw*c+')</button>'});
  var mxc=Math.floor(parts/pw),mxr=parts-mxc*pw;
  h+='<button type="button" class="btn primary" data-act="craftMax"'+(mxc<1?' disabled':'')+'>최대 제작 · 부품 전부 사용 (위력 '+pw+' ×'+mxc+(mxr>0?' + 위력 '+mxr+' ×1':'')+')</button>';
  h+='</div><div class="sub" style="margin:14px 0 6px">특수 지뢰 조합 · 위력 '+pw+' 대인지뢰 1 + 투척류 1 → 특수 지뢰 1 (폭발 피해 '+Math.round(MTY_DMG*100)+'%, 대신 투척 효과가 함께 발동 · 위력은 위 선택값)</div><div class="rows">';
  var craftTypes=[];for(var ty=1;ty<MTY.length;ty++)craftTypes.push(ty);
  craftTypes.sort(function(a,b){var ca=stashMineBy(pw)>=1&&stashThrCount(MTY[a])>=1,cb=stashMineBy(pw)>=1&&stashThrCount(MTY[b])>=1;return (cb?1:0)-(ca?1:0)}).forEach(function(ty){
    var tid=MTY[ty],tt=THR[tid],hb=stashMineBy(pw),ht=stashThrCount(tid),sk=pw+100*ty;
    h+='<div class="sr" style="--rc:'+RC[mineItem(1,sk).r]+'"><span class="t">'+(ty===C4_TY?'드론':'지뢰')+'</span><span class="n">'+mineLabel(sk)+'<small>'+(ty===C4_TY?'G 로 전개하면 마우스를 따라다니는 살포 드론 · B 로 소형 지뢰 3개 투하(위력 절반)':'폭발 후 '+tt.desc)+'</small><small>위력 '+pw+' 대인지뢰 ×1 (보유 '+hb+') + '+tt.name+' ×1 (보유 '+ht+')</small></span><span class="btns">';
    [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftS" data-k="'+ty+'" data-v="'+q+'"'+(hb<q||ht<q?' disabled':'')+'>×'+q+'</button>'});
    var mxs=Math.min(hb,ht);h+='<button type="button" class="btn sm primary" data-act="craftS" data-k="'+ty+'" data-v="'+mxs+'"'+(mxs<1?' disabled':'')+'>최대 ×'+mxs+'</button>';
    h+='</span></div>';
  });
  h+='</div>'+craftMedHtml()+'</div><div class="pane"><h4>보유 재료·제작품<small>보관함 '+SAVE.stash.length+' / '+stashCap()+'</small></h4><div class="rows">';
  var any=false;
  SAVE.stash.filter(function(it){return it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'||(it.k==='med'&&MEDS[it.id].craft)}).sort(function(a,b){return (b.pw||0)-(a.pw||0)}).forEach(function(it){
    any=true;var inf=itemInfo(it);
    h+='<div class="sr" style="--rc:'+RC[itemRar(it)]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+' ×'+it.n+'<small>'+(inf.det||inf.sub)+'</small></span><span class="btns">'+(it.k==='thr'?(it.n>1?'<button type="button" class="btn sm" data-act="unmakeT" data-k="'+it.uid+'" data-v="one">1개 분해</button>':'')+'<button type="button" class="btn sm" data-act="unmakeT" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해</button>':'')+(it.k==='med'?(it.n>1?'<button type="button" class="btn sm" data-act="unmakeM" data-k="'+it.uid+'" data-v="one">1개 분해</button>':'')+'<button type="button" class="btn sm" data-act="unmakeM" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해</button>':'')+(it.k==='mine'?(it.n>1?'<button type="button" class="btn sm" data-act="unmake" data-k="'+it.uid+'" data-v="one">1개 분해'+(it.ty?' → 지뢰+투척':' +'+(it.pw||MINE_PW_BASE))+'</button>':'')+'<button type="button" class="btn sm" data-act="unmake" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해'+(it.ty?' → 지뢰+투척':' +'+(it.pw||MINE_PW_BASE)*it.n)+'</button>':'')+'</span></div>';
  });
  if(!any)h+='<div class="hint">재료와 제작품이 없습니다. 재료는 맵마다 고유합니다 (지뢰밭 폐기지·지하 연구소·은행 강도·군 보안 시설·화학 공단·방사능 폐광·설원 기지·교도소 폭동·항구 야간).</div>';
  h+='</div></div></div>';
  return h;
}
/* v70: 친구 선물용 다리 — 클라우드 모듈이 보관함·현금을 안전하게 다룬다 */
var GOK={gear:1,ammo:1,med:1,mine:1,part:1,mat:1,thr:1,weapon:1,melee:1,val:1,pick:1};
function gOk(it){
  if(!it||typeof it!=='object'||!GOK[it.k])return false;
  if(it.n!=null){it.n=Math.round(+it.n);if(!(it.n>=1&&it.n<=999999))return false}
  switch(it.k){
    case 'gear':return !!GEAR[it.t]&&it.c>=1&&it.c<=6;
    case 'ammo':return !!CAL[it.cal]&&it.n>=1;
    case 'med':return !!MEDS[it.id];
    case 'mat':return !!MATS[it.id];
    case 'thr':return !!THR[it.id];
    case 'weapon':return !!it.w&&!!WEAP[it.w.id];
    case 'melee':return !!MELEE[it.id];
    case 'val':return typeof it.name==='string'&&it.name.length<40&&+it.v>=0&&+it.v<=1000000;
    default:return true;
  }
}
window.XZG={
  stash:function(){var o=[];SAVE.stash.forEach(function(it){if(!GOK[it.k])return;var inf=itemInfo(it);o.push({uid:it.uid,name:inf.name,sub:String(inf.sub||'').slice(0,46),k:it.k,n:it.n||1,r:itemRar(it)})});return o},
  viewStash:function(name,o,sz){vwOpen(name,o,sz)},
  tile:function(it){try{return itemTile(it,0,'data-adi')}catch(e){return ''}},
  describe:function(it){try{var inf=itemInfo(it);return inf.name+((it.n||1)>1?' ×'+it.n:'')}catch(e){return '알 수 없는 아이템'}},
  take:function(uid,qty){
    var it=stashFind(uid);if(!it||!GOK[it.k])return null;
    var have=it.n||1,out;qty=Math.max(1,Math.min((qty|0)||1,have));
    if(have>1&&qty<have){out=JSON.parse(JSON.stringify(it));out.n=qty;it.n-=qty}
    else{out=JSON.parse(JSON.stringify(stashDel(uid)))}
    delete out.uid;if(out.w)delete out.w.uid;
    persist();try{fixLD();renderHub()}catch(e){}return out},
  give:function(it){
    if(!gOk(it))return false;it=JSON.parse(JSON.stringify(it));delete it.uid;if(it.w)delete it.w.uid;
    var ok=stashAdd(it);if(ok){persist();try{renderHub()}catch(e){}}return ok},
  runlog:function(){return SAVE.runlog||[]},
  valid:function(it){return gOk(it)},
  fits:function(it){if(!gOk(it))return false;if(it.k==='ammo'||it.k==='med'||it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'){for(var i=0;i<SAVE.stash.length;i++)if(sameStack(SAVE.stash[i],it))return true}return SAVE.stash.length<stashCap()},
  /* v73: 관리자 전용 — 모든 아이템 카탈로그와 생성기 */
  catalog:function(){
    var o=[],id;
    Object.keys(WEAP).forEach(function(i){var w=WEAP[i];o.push({cat:'weapon',t:'weapon',id:i,name:w.name,r:w.rar,sub:'무기'})});
    Object.keys(GEAR).forEach(function(i){o.push({cat:'gear',t:'gear',id:i,name:GEAR[i].name,r:6,sub:'방어구 · 등급 선택'})});
    Object.keys(CAL).forEach(function(i){o.push({cat:'ammo',t:'ammo',id:i,name:CAL[i].name,r:4,sub:'탄약 · 등급 선택'})});
    Object.keys(MEDS).forEach(function(i){var m=MEDS[i];o.push({cat:'med',t:'med',id:i,name:m.name,r:m.rar||1,sub:'의약품'})});
    Object.keys(THR).forEach(function(i){o.push({cat:'thrmine',t:'thr',id:i,name:THR[i].name,r:THR[i].rar,sub:'투척류'})});
    for(var ty=0;ty<MTY_NAME.length;ty++)o.push({cat:'thrmine',t:'mine',id:String(ty),name:MTY_NAME[ty],r:ty?5:3,sub:'지뢰 · 위력 선택'});
    o.push({cat:'thrmine',t:'mine',id:String(BARR_TY),name:'접이식 바리케이드',r:3,sub:'엄폐물 · 내구 선택 (1~10)'});
    Object.keys(MATS).forEach(function(i){o.push({cat:'matpart',t:'mat',id:i,name:MATS[i].name,r:MATS[i].rar,sub:'재료 · '+(MATS[i].src||'')})});
    o.push({cat:'matpart',t:'part',id:'part',name:'지뢰 부품',r:2,sub:'재료'});
    o.push({cat:'matpart',t:'pick',id:'pick',name:'락픽',r:PICK_RECIPE.rar,sub:'락픽 전용 방 입장'});
    for(var r=1;r<=7;r++)(VALS[r]||[]).forEach(function(n){o.push({cat:'val',t:'val',id:n+'|'+r,name:n,r:r,sub:'고가 물품 · ₩'+fmt(VAL_PRICE[r])})});
    var seen={};Object.keys(PKR_LOOT).forEach(function(m){PKR_LOOT[m].forEach(function(e){if(seen[e[0]])return;seen[e[0]]=1;o.push({cat:'val',t:'val',id:e[0]+'|'+e[1]+'|x',name:e[0],r:e[1],sub:'락픽실 전용 · ₩'+fmt(VAL_PRICE[e[1]])})})});
    return o},
  make:function(sp,n,c,pw){
    n=Math.max(1,Math.min(999999,Math.round(+n)||1));c=Math.round(+c)||6;
    switch(sp.t){
      case 'weapon':{var wc=clamp(c,1,6);var cal=WEAP[sp.id].cal,mx=(QTY[cal]||[0,0,0]).length-1;return {k:'weapon',w:newW(sp.id,clamp(wc,1,Math.max(1,mx))),r:WEAP[sp.id].rar,n:1}}
      case 'gear':{var g=GEAR[sp.id],cc=clamp(c,1,6);return gearItem(sp.id,mkGear(sp.id,cc))}
      case 'ammo':{var mx2=(QTY[sp.id]||[0,0]).length-1;return {k:'ammo',cal:sp.id,c:clamp(c,1,Math.max(1,mx2)),n:n}}
      case 'med':return {k:'med',id:sp.id,n:n};
      case 'thr':return thrItem(sp.id,n);
      case 'mine':return mineItem(n,clamp(Math.round(+pw)||MINE_PW_BASE,1,+sp.id===BARR_TY?10:MINE_PW_MAX)+100*(+sp.id));
      case 'mat':return matItem(sp.id,n);
      case 'part':return partItem(n);
      case 'pick':return {k:'pick',n:n,r:PICK_RECIPE.rar,v:PICK_RECIPE.val};
      case 'val':{var a=sp.id.split('|'),rr=+a[1];return {k:'val',name:a[0],r:rr,v:Math.round(VAL_PRICE[rr]*(a[2]?1.15:1)),n:1,pkx:a[2]?1:undefined}}
    }
    return null},
  grant:function(sp,n,c,pw){
    var it=XZG.make(sp,n,c,pw);if(!it)return 0;
    var stack=it.k==='ammo'||it.k==='med'||it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick';
    var cnt=stack?1:Math.min(Math.max(1,Math.round(+n)||1),60),done=0;
    for(var i=0;i<cnt;i++){var x=i?XZG.make(sp,n,c,pw):it;if(!stashAdd(x))break;done++}
    persist();try{renderHub()}catch(e){}return stack?(done?Math.round(+n)||1:0):done},
  inRaid:function(){return state==='raid'},
  /* v215: 압수 — 지금 내 저장을 고쳐도 되는지 / 같은 물품인지 / 압수 명령 적용 */
  busy:function(){return state==='raid'||!!window.__mpOn||!!window.__noPersist},
  sig:function(it){return [it.k,it.t||'',it.id||'',it.cal||'',it.w?it.w.id:'',it.c||'',it.name||'',it.k==='mine'?mkey(it):'',it.k==='val'?it.r:''].join('|')},
  seize:function(orders){
    var done={},got=[];(SAVE.adq||[]).forEach(function(o){done[o.id]=1});
    (orders||[]).forEach(function(o){
      if(done[o.id])return;
      var c=Math.min(Math.max(0,+o.cash||0),Math.max(0,+SAVE.cash||0));
      if(c){SAVE.cash-=c;got.push('₩'+fmt(c))}
      (o.items||[]).forEach(function(w){
        var left=w.n||1,n=0,nm='';
        /* 같은 uid 를 먼저, 없으면(출격 후 번호가 바뀐 경우) 같은 종류에서 */
        var L=SAVE.stash.filter(function(x){return XZG.sig(x)===w.sig}).sort(function(a,b){return (b.uid===w.uid)-(a.uid===w.uid)});
        for(var i=0;i<L.length&&left>0;i++){
          var x=L[i],have=x.n||1,m=Math.min(have,left);if(!nm)nm=XZG.describe(Object.assign({},x,{n:1}));
          if(m>=have)SAVE.stash.splice(SAVE.stash.indexOf(x),1);else x.n=have-m;
          left-=m;n+=m}
        if(n)got.push(nm+(n>1?' ×'+n:''))
      })
    });
    SAVE.adq=(orders||[]).slice(-30);
    try{fixLD();saveLD()}catch(e){}persist();try{renderHub()}catch(e){}
    return got},
  notice:function(t){try{toast(t,'#e0533f')}catch(e){}try{qsFloat(t,'#e0533f')}catch(e){}},
  cash:function(){return SAVE.cash|0},
  addCash:function(n){n=Math.round(+n)||0;SAVE.cash=Math.max(0,SAVE.cash+n);persist();try{renderHub()}catch(e){}}
};

/* v214: 관리자 — 다른 플레이어의 보관함을 인게임 '보관함 · 출격 준비' 화면 그대로 본다 (읽기 전용) */
var VW=null;
function vwNorm(o){
  var sv=JSON.parse(JSON.stringify(o));
  if(!Array.isArray(sv.stash))sv.stash=[];
  /* v216: 압수 대상을 서버 저장과 맞춰 보려면 정리 전 식별값이 필요하다 */
  var raw={};sv.stash.forEach(function(it){raw[it.uid]=XZG.sig(it)});
  sv.stash.forEach(function(it){try{normAmmo(it)}catch(e){}});
  if(typeof sv.cash!=='number')sv.cash=30000;
  sv.cap=Math.max(100,Math.round(+sv.cap)||100);
  if(typeof sv.uid!=='number')sv.uid=1;
  sv.mode=MODES[sv.mode]?sv.mode:'n';sv.map=MAPS[sv.map]?sv.map:'o';
  sv._sig=raw;return sv
}
/* v216: 관리자 압수 — 보관함 화면 안에서 */
function vwSzUi(){
  var body=VW.el.querySelector('.vwbody'),cash=VW.save.cash||0;
  var bar=document.createElement('div');bar.className='vwtool';
  bar.innerHTML='<b>압수</b><input type="number" inputmode="numeric" min="1" max="'+cash+'" placeholder="금액" data-vamt="1" aria-label="압수할 금액">'+
    '<button type="button" class="vwb" data-vsz="cash">현금 압수</button><button type="button" class="vwb" data-vsz="cashall">현금 전액</button>'+
    '<button type="button" class="vwb" data-vsz="all"'+(VW.save.stash.length?'':' disabled')+'>보관함 전체</button>'+
    '<span class="vwnote" aria-live="polite">'+vwEsc(VW.note)+'</span>';
  body.insertBefore(bar,body.querySelector('.stats').nextSibling);
  Array.prototype.forEach.call(body.querySelectorAll('.sr[data-uid]'),function(row){
    var uid=+row.getAttribute('data-uid'),it=VW.save.stash.filter(function(x){return x.uid===uid})[0];if(!it)return;
    var sp=document.createElement('span');sp.className='vwsz';
    sp.innerHTML=((it.n||1)>1?'<input type="number" inputmode="numeric" min="1" max="'+it.n+'" value="'+it.n+'" aria-label="압수 수량">':'')+'<button type="button" class="vwb" data-vsz="one" data-u="'+uid+'">압수</button>';
    row.appendChild(sp)});
}
function vwSzClick(t){
  if(VW.busy)return;
  if(!t.getAttribute('data-c')){t.setAttribute('data-c','1');t.setAttribute('data-l',t.textContent);t.textContent='정말 압수?';
    setTimeout(function(){if(t.getAttribute('data-c')){t.removeAttribute('data-c');t.textContent=t.getAttribute('data-l')}},4000);return}
  var kind=t.getAttribute('data-vsz'),amt=0,picks=[],v=VW;
  function pick(it,n){return {uid:it.uid,sig:v.save._sig[it.uid],n:n}}
  if(kind==='cash'){amt=Math.floor(+v.el.querySelector('[data-vamt]').value);if(!(amt>=1)){v.note='금액을 입력하세요';vwRender();return}}
  else if(kind==='cashall')amt=9e15;
  else if(kind==='all')picks=v.save.stash.map(function(it){return pick(it,it.n||1)});
  else{var u=+t.getAttribute('data-u'),it=v.save.stash.filter(function(x){return x.uid===u})[0],inp=t.parentNode.querySelector('input'),n=inp?Math.floor(+inp.value):1;
    if(!(n>=1)){v.note='수량을 확인하세요';vwRender();return}picks=[pick(it,n)]}
  v.busy=true;t.disabled=true;t.textContent='압수 중…';
  function done(){v.busy=false;if(VW!==v)return;var y=v.el.scrollTop,l=v.el.querySelector('.list'),ly=l?l.scrollTop:0;vwRender();v.el.scrollTop=y;l=v.el.querySelector('.list');if(l)l.scrollTop=ly}
  v.sz(amt,picks).then(function(res){v.save=vwNorm(res.o);v.ld=vwBuildLD(v.save.ld);v.note='압수했습니다: '+res.what;done()},function(why){v.note=String(why);done()})
}
function vwEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function vwBuildLD(src){
  var l={helmet:0,armor:0,pack:0,rig:0,w0:0,w1:0,w2:0,ammo:{},med:{},mine:0,mp:{},tp:{},pick:0};
  MEDNAMES.forEach(function(m){l.med[m]=0});Object.keys(CAL).forEach(function(c){l.ammo[c]={c:3,n:0}});
  if(src&&typeof src==='object'){
    ['helmet','armor','pack','rig','w0','w1','w2'].forEach(function(k){l[k]=+src[k]||0});
    Object.keys(CAL).forEach(function(c){if(src.ammo&&src.ammo[c])l.ammo[c]={c:clamp(+src.ammo[c].c||1,1,6),n:+src.ammo[c].n||0}});
    MEDNAMES.forEach(function(m){if(src.med&&typeof src.med[m]==='number')l.med[m]=src.med[m]});
    l.pick=Math.max(0,Math.floor(+src.pick)||0);
    if(src.tp&&typeof src.tp==='object')Object.keys(THR).forEach(function(id){var n=Math.floor(+src.tp[id])||0;if(n>0)l.tp[id]=n});
    if(src.mp&&typeof src.mp==='object')Object.keys(src.mp).forEach(function(k){var n=Math.floor(+src.mp[k])||0;if(n>0)l.mp[k]=n});
  }
  return l;
}
function vwRender(){
  if(!VW)return;
  var sb=SAVE,lb=LD,fb=HUB.filt,html='';
  try{
    SAVE=VW.save;LD=VW.ld;HUB.filt=VW.f;
    try{html=renderStash()}catch(e){html='<div class="hint">이 저장은 화면으로 그릴 수 없습니다 ('+vwEsc(e.message||e)+')</div>'}
    var st=VW.save;
    var hd='<div class="vwhd"><b>'+vwEsc(VW.name)+'</b> 의 보관함 <small>'+(VW.sz?'압수 가능':'보기 전용')+'</small><span class="cash">₩'+fmt(st.cash||0)+'</span><button type="button" class="btn sm" data-vwx="1">닫기</button></div>'+
      '<div class="stats" style="margin:6px 0 10px"><span>출격 <b>'+(st.raids|0)+'</b></span><span>탈출 <b>'+(st.ext|0)+'</b></span><span>사망·실종 <b>'+(st.dead|0)+'</b></span><span>최고 수익 <b>₩'+fmt(st.best||0)+'</b></span></div>';
    VW.el.querySelector('.vwbody').innerHTML=hd+html;
  }finally{SAVE=sb;LD=lb;HUB.filt=fb}
  /* 조작 전용 부분(맵·모드 선택, 탄약·소모품 수량, 출격)은 빼고 창고와 지참 장비만 남긴다 */
  Array.prototype.forEach.call(VW.el.querySelectorAll('.maps,.modes'),function(n){var p=n.previousElementSibling;if(p&&p.classList.contains('sub'))p.remove();n.remove()});
  Array.prototype.forEach.call(VW.el.querySelectorAll('.ammorow,.lr2,.grp,.sumbar,.capbar,.capline,.rowbar,.stashwarn'),function(n){n.remove()});
  var ps=VW.el.querySelectorAll('.split > .pane');
  if(ps.length>1){var h0=ps[0].querySelector('.sub');Array.prototype.forEach.call(ps[0].querySelectorAll(':scope > .sub'),function(n){n.remove()})}
  var inputs=VW.el.querySelectorAll('input');for(var i=0;i<inputs.length;i++){inputs[i].disabled=true}
  if(VW.sz)vwSzUi();
}
function vwOpen(name,o,sz){
  if(state!=='menu'){toast('메인 화면에서만 볼 수 있습니다','#e8a33a');return}
  if(!o||typeof o!=='object'){toast('저장을 읽을 수 없습니다','#e0533f');return}
  var sv=vwNorm(o);
  var el=$('vwr');
  if(!el){el=document.createElement('div');el.id='vwr';el.className='vwr';el.innerHTML='<div class="vwbody"></div>';document.body.appendChild(el);
    el.addEventListener('click',function(e){
      var t=e.target.closest('button');if(!t||!VW)return;
      if(t.dataset.vwx){VW=null;el.hidden=true;return}
      if(t.dataset.vsz){vwSzClick(t);return}
      if(t.dataset.act==='filt'){VW.f=t.dataset.v;vwRender()}
    });
    document.addEventListener('keydown',function(e){if(VW&&e.code==='Escape'){VW=null;el.hidden=true;e.stopPropagation()}},true)}
  VW={name:name,save:sv,ld:vwBuildLD(sv.ld),f:'all',el:el,sz:sz||null,note:''};el.hidden=false;el.scrollTop=0;vwRender();
}
function renderHub(sig){try{capCash()}catch(e){}
  normSave();relief();
  var tabs=[['stash','보관함 · 출격 준비'],['shop','상점'],['sell','판매처'],['craft','제작소']];
  $('tabs').innerHTML=tabs.map(function(t){return '<button type="button" class="tab" role="tab" data-act="tab" data-v="'+t[0]+'" aria-selected="'+(HUB.tab===t[0])+'">'+t[1]+'</button>'}).join('')+'<span class="cash">₩'+fmt(SAVE.cash)+'</span>';
  var old=$('hubBody').querySelector('.list'),st=old?old.scrollTop:0;
  $('hubBody').innerHTML=HUB.tab==='shop'?renderShop():HUB.tab==='sell'?renderSell():HUB.tab==='craft'?renderCraft():renderStash();
  var nl=$('hubBody').querySelector('.list');if(nl&&old)nl.scrollTop=st;
  $('stats').innerHTML='<span>출격 <b>'+SAVE.raids+'</b></span><span>탈출 <b>'+SAVE.ext+'</b></span><span>사망·실종 <b>'+SAVE.dead+'</b></span><span>최고 수익 <b>₩'+fmt(SAVE.best)+'</b></span>';
  qsSync();
  if(sig){var els=$('hub').querySelectorAll('[data-act]');for(var i=0;i<els.length;i++){var el=els[i];if(el.dataset.act+'|'+(el.dataset.k||'')+'|'+(el.dataset.v||'')===sig){try{el.focus({preventScroll:true})}catch(e){}break}}}
}

/* v116: 폰의 '바로 출격' 버튼 — PC 출격 버튼과 달리 출격 불가 상태가 안 보였고, 거절 메시지는 화면 위쪽 hubMsg 에만 떠서 아무 반응이 없는 것처럼 보였다.
   버튼 글자로 지금 상태(출격 가능 / 장비 가치 부족 / 가방 초과)를 보여주고, 눌렀을 때 거절되면 버튼 바로 위에 이유를 띄운다 */
function qsSync(){
  var b=$('quickStart');if(!b)return;
  var m=MODES[SAVE.mode]||MODES.n,mp=MAPS[SAVE.map]||MAPS.o,t,bad='';
  try{var v=ldValue(),u=ldUsed(),c=ldCap();
    if(v<m.minVal)bad='장비 가치 부족 ₩'+fmt(v)+' / ₩'+fmt(m.minVal);
    else if(u>c)bad='가방 초과 '+u+' / '+c;}catch(e){}
  t=bad?'출격 불가 · '+bad:'바로 출격<small style="display:block;font-size:12px;letter-spacing:.04em;opacity:.8">'+(mp.name||'')+' · '+m.name+'</small>';
  if(b.innerHTML!==t)b.innerHTML=t;
  b.classList.toggle('blocked',!!bad);
}
var qsFloatT=0;
function qsFloat(t,col){
  var e=$('qsFloat');if(!e){e=document.createElement('div');e.id='qsFloat';e.setAttribute('aria-live','polite');document.body.appendChild(e)}
  e.textContent=t;e.style.borderColor=col||'';e.style.color=col||'';e.hidden=false;
  clearTimeout(qsFloatT);qsFloatT=setTimeout(function(){e.hidden=true},3500);
}
/* ============ 설정 화면 ============ */
function setRow(g,k,name,desc){var on=SET[g][k];return '<div class="setrow"><span class="sn">'+name+(desc?'<small>'+desc+'</small>':'')+'</span><button type="button" class="btn sm'+(on?' primary':'')+'" data-sg="'+g+'" data-sk="'+k+'">'+(on?'켜짐':'꺼짐')+'</button></div>'}
function volRow(k,vk,name,desc){var on=SET.snd[k];return '<div class="setrow"><span class="sn">'+name+(desc?'<small>'+desc+'</small>':'')+'</span><input type="range" min="0" max="100" step="5" value="'+SET.snd[vk]+'" data-sv="'+vk+'" aria-label="'+name+' 음량"><span class="sv" id="sv_'+vk+'">'+SET.snd[vk]+'%</span><button type="button" class="btn sm'+(on?' primary':'')+'" data-sg="snd" data-sk="'+k+'">'+(on?'켜짐':'꺼짐')+'</button></div>'}
function renderSettings(){
  var h='<h2>설정</h2><p class="why">변경 즉시 저장됩니다 · Esc 로 닫습니다.</p>';
  h+='<div class="setsec">소리</div>';
  h+=setRow('snd','all','전체 소리','끄면 아래 항목과 관계없이 모두 꺼집니다 · 게임 중 M 키로도 전환');
  h+=volRow('gun','gv','총소리','내 총 · 적 · 아군 총 발사음');
  h+=volRow('fx','fv','효과음','폭발 · 투척 · 상호작용 · 피격 등 총소리를 뺀 나머지 소리');
  h+='<div class="setsec">사거리 표시 (게임 화면에 겹쳐 그립니다 · 1m = 12px)</div>';
  h+=setRow('rng','me','내 총 유효사거리','들고 있는 총의 사거리를 초록 점선 원과 조준선 거리(m)로 표시');
  h+=setRow('rng','foe','적 총 유효사거리','보이는 적이 든 총의 사거리를 붉은 점선 원으로 표시');
  h+=setRow('rng','knife','내 근접 공격 범위','칼 공격이 닿는 부채꼴(반경 64)을 표시');
  h+=setRow('rng','foeM','적 근접 공격 범위','근접 전용·탄이 떨어진 적의 타격 반경(36)을 표시');
  h+=setRow('rng','noise','내 소음 반경','지금 내 행동(걷기·달리기·살금걸음)이 적에게 들리는 거리를 표시');
  h+=setRow('rng','snd','소리 인식 거리 (원)','소리가 날 때마다 그 소리가 들리는 거리를 0.3초간 원으로 표시 (걷기 등 지속되는 소리는 깜빡이지 않고 계속 표시) (청록=내 소리 · 주황=스캐브가 듣는 거리 · 노랑=내가 듣는 스캐브 소리)');
  h+='<div class="setsec">섬광 색 (섬광탄에 맞았을 때 내 화면)</div><div class="btns">'+[[0,'흰색'],[1,'검은색']].map(function(x){return '<button type="button" class="btn'+(SET.scr.dark===x[0]?' primary':'')+'" data-fc="'+x[0]+'" aria-pressed="'+(SET.scr.dark===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  h+='<div class="setsec">쉐이더'+(SFX.ok?' (고급은 그래픽 성능을 더 씁니다 · F8 켜고 끄기)':' · 사용 불가 (WebGL 차단)')+'</div><div class="btns">'+[[0,'끄기'],[1,'기본'],[2,'✨ 고급']].map(function(x){var cur=!SFX.on?0:SFX.hq&&SFX.hqOk?2:1,dis=!SFX.ok||(x[0]===2&&!SFX.hqOk);return '<button type="button" class="btn'+(SFX.ok&&cur===x[0]?' primary':'')+'" data-sh="'+x[0]+'" aria-pressed="'+(cur===x[0])+'"'+(dis?' disabled':'')+'>'+x[1]+'</button>'}).join('')+'</div>';
  h+='<div class="setsec">화면</div><div class="btns"><button class="btn" id="setAuto" type="button">'+(GFX.auto?'자동 화질(60fps 유지) 켜짐 · 누르면 끄기':'자동 화질 꺼짐 · 누르면 켜기')+'</button>'+(GFX.auto?'':'<button class="btn" id="setQ" type="button">화질 고정 '+GFX.q+'/'+GFX.max+' · 누르면 변경</button>')+'<button class="btn" id="setGtex" type="button">'+(GTEX&&!GFX.flat?'바닥 질감 켜짐 · 누르면 끄기':GFX.flat?'바닥 질감 꺼짐 (입체 효과 꺼짐과 연동)':'바닥 질감 꺼짐 · 누르면 켜기')+'</button><button class="btn" id="setFlat" type="button">'+(GFX.flat?'입체 효과 꺼짐 · 누르면 켜기':'입체 효과 켜짐 · 누르면 끄기')+'</button></div>';
  h+=packRows();
  h+='<div class="setsec">도움말</div><div class="btns"><button class="btn" id="setTut" type="button">튜토리얼 다시 보기</button><button class="btn" id="setTutMap" type="button">🎯 연습 맵 열기</button></div>';
  h+='<div class="btns" style="margin-top:14px"><button class="btn primary" id="setClose" type="button">닫기</button></div>';
  $('setBox').innerHTML=h;
}
function openSettings(){renderSettings();$('settings').hidden=false}
function closeSettings(){$('settings').hidden=true}
$('settings').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.id==='setClose'){closeSettings();return}
  if(t.dataset.pk){try{packClick(t)}catch(e){window.__xzErr('리소스팩 버튼',e)}return}
  if(t.id==='setAuto'){gfxAutoToggle();renderSettings();return}
  if(t.id==='setQ'){gfxManual();renderSettings();return}
  if(t.id==='setGtex'){gtexToggle();renderSettings();return}
  if(t.id==='setFlat'){flatToggle();renderSettings();return}
  if(t.dataset.sh){SFX.set(+t.dataset.sh);renderSettings();return}
  if(t.id==='setTut'){closeSettings();if(state==='menu')tutStart();else toast('튜토리얼은 메인 화면에서 볼 수 있습니다');return}
  if(t.id==='setTutMap'){closeSettings();if(state==='menu')startTutorialRaid();else toast('연습 맵은 메인 화면에서 열 수 있습니다');return}
  if(t.dataset.fc){SET.scr.dark=+t.dataset.fc;saveSet();renderSettings();return}
  if(t.dataset.sg){var g=t.dataset.sg,k=t.dataset.sk;SET[g][k]=SET[g][k]?0:1;saveSet();renderSettings()}
});
$('settings').addEventListener('input',function(e){
  var t=e.target;if(!t.dataset||!t.dataset.sv)return;
  SET.snd[t.dataset.sv]=+t.value;var l=$('sv_'+t.dataset.sv);if(l)l.textContent=t.value+'%';saveSet();
});
$('settings').addEventListener('change',function(e){
  var t=e.target;if(t.dataset&&t.dataset.pf){try{packFile(t)}catch(e){window.__xzErr('리소스팩 불러오기',e)}return}if(!t.dataset||!t.dataset.sv)return;
  if(t.dataset.sv==='gv')sfxShot(1500,.14,.12);else sfxTick(620,.12,.1,'square');
});
$('quickStart').addEventListener('click',function(){
  if(state!=='menu'){qsFloat('지금은 출격할 수 없습니다 · 메인 화면으로 돌아온 뒤 다시 눌러주세요','#e8a33a');return}
  startRaid();
  if(state==='menu'){var hm=$('hubMsg');qsFloat(hm&&hm.textContent?hm.textContent:'출격 조건을 확인하세요','#e0533f');qsSync()}
});
$('setBtn').addEventListener('click',openSettings);
$('pSet').addEventListener('click',openSettings);

'use strict';
/* ============ 사거리 오버레이 (설정에서 켜고 끔) ============ */
function rngLabel(x,y,t,col){ctx.save();ctx.setLineDash([]);ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.65)';ctx.strokeText(t,x,y);ctx.fillStyle=col;ctx.fillText(t,x,y);ctx.restore()}
var fogC=null,fogCtx=null;
function drawFogMulti(z,vx,vy){
  if(!fogC){fogC=document.createElement('canvas');fogCtx=fogC.getContext('2d')}
  if(fogC.width!==cv.width||fogC.height!==cv.height){fogC.width=cv.width;fogC.height=cv.height}
  var c=fogCtx,k,polys=[R.visPoly];R.rv.forEach(function(r){polys.push(r.poly)});
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,fogC.width,fogC.height);
  c.fillStyle='rgba(3,5,4,.74)';c.fillRect(0,0,fogC.width,fogC.height);
  c.setTransform(z,0,0,z,-vx*z,-vy*z);c.globalCompositeOperation='destination-out';c.fillStyle='#000';
  polys.forEach(function(p){c.beginPath();c.moveTo(p[0],p[1]);for(k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.closePath();c.fill()});
  c.globalCompositeOperation='source-over';
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(fogC,0,0);ctx.restore();
}
function rvHoles(c){if(!R.rv)return;R.rv.forEach(function(r){var g=c.createRadialGradient(r.x,r.y,r.r*.3,r.x,r.y,r.r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(r.x,r.y,r.r,0,TAU);c.fill()})}
function drawRanges(vx,vy,vw,vh){
  var G=SET.rng;if(!P||!(G.me||G.foe||G.knife||G.foeM||G.noise||G.snd))return;
  var i,s,r;
  ctx.save();ctx.lineWidth=2;
  if(G.noise&&P.noise>0){ctx.setLineDash([4,8]);ctx.strokeStyle='rgba(232,163,58,.55)';ctx.beginPath();ctx.arc(P.x,P.y,P.noise,0,TAU);ctx.stroke();rngLabel(P.x,P.y-P.noise-6,'소음 '+Math.round(P.noise/12)+'m','rgba(240,190,100,.95)')}
  if(G.me&&P.cur<3){var w=curW();if(w&&WEAP[w.id]){var d=WEAP[w.id];r=d.range;
    ctx.setLineDash([16,10]);ctx.strokeStyle='rgba(121,182,101,.6)';ctx.beginPath();ctx.arc(P.x,P.y,r,0,TAU);ctx.stroke();
    var lim=Math.min(r,Math.hypot(vw,vh)*.42),ca=Math.cos(P.ang),sa=Math.sin(P.ang);
    ctx.setLineDash([2,8]);ctx.strokeStyle='rgba(121,182,101,.4)';ctx.beginPath();ctx.moveTo(P.x+ca*30,P.y+sa*30);ctx.lineTo(P.x+ca*lim,P.y+sa*lim);ctx.stroke();
    rngLabel(P.x+ca*lim,P.y+sa*lim-8,d.short+' 유효 '+Math.round(r/12)+'m'+(lim<r?' →':''),'rgba(165,235,145,.95)')}}
  if(G.knife){ctx.setLineDash([]);ctx.fillStyle='rgba(235,240,245,.10)';ctx.strokeStyle='rgba(235,240,245,.65)';ctx.beginPath();ctx.moveTo(P.x,P.y);ctx.arc(P.x,P.y,meleeStats().range,P.ang-meleeStats().arc,P.ang+meleeStats().arc);ctx.closePath();ctx.fill();ctx.stroke();rngLabel(P.x+Math.cos(P.ang)*76,P.y+Math.sin(P.ang)*76,meleeShort()+' '+Math.round(meleeStats().range/12)+'m','rgba(235,240,245,.95)')}
  if(G.foe||G.foeM){
    for(i=0;i<scavs.length;i++){s=scavs[i];if(s.dead||!canSee(s.x,s.y))continue;
      if(s.melee){if(!G.foeM)continue;ctx.setLineDash([]);ctx.fillStyle='rgba(255,110,80,.13)';ctx.strokeStyle='rgba(255,120,90,.8)';ctx.beginPath();ctx.arc(s.x,s.y,MEL_R,0,TAU);ctx.fill();ctx.stroke()}
      else if(G.foe&&s.w&&WEAP[s.w.id]){r=WEAP[s.w.id].range;ctx.setLineDash([12,10]);ctx.strokeStyle='rgba(224,83,63,.4)';ctx.beginPath();ctx.arc(s.x,s.y,r,0,TAU);ctx.stroke();
        rngLabel(s.x,s.y-r-6<vy-40?s.y+18:s.y-r-6,WEAP[s.w.id].short+' '+Math.round(r/12)+'m','rgba(255,140,120,.9)')}}
  }
  if(G.snd&&R.snd){ctx.setLineDash([]);for(i=0;i<R.snd.length;i++){var q=R.snd[i],k=1-q.t/SND_FX_T,c=q.p?'120,230,240':q.k==='s'?'245,197,66':'232,163,58';
    ctx.fillStyle='rgba('+c+','+(.10*k)+')';ctx.beginPath();ctx.arc(q.x,q.y,q.rad,0,TAU);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='rgba('+c+','+(.85*k)+')';ctx.beginPath();ctx.arc(q.x,q.y,q.rad,0,TAU);ctx.stroke()}}
  ctx.restore();
}
/* ============ INPUT ============ */
function onKey(code){
  if(paused){if(code==='Escape')setPause(false);return}
  switch(code){
    case 'Escape':
      if(!$('inv').hidden||lootC){closeLoot();$('inv').hidden=true}else setPause(true);break;
    case 'Tab':{var inv=$('inv');if(inv.hidden){renderInv();inv.hidden=false}else{inv.hidden=true;closeLoot()}break}
    case 'KeyE':
      if(lootC){closeLoot();$('inv').hidden=true}
      else if(R.near){var c=R.near;if(c.sw)toggleBelts(c);else if(c.gen){if(c.on&&!turRehack(c))toast(c.name+' 가동 중','#e8a33a');else toast('E를 '+genHold(c)+'초간 누르고 있으면 '+(c.crn?'가동됩니다':c.vlt?'열립니다':(c.brk||c.ctl||c.trt)?'해킹됩니다':'가동됩니다'),'#e8a33a')}else if(c.lock)tryUnlock(c);else if(c.items.length||!c.opened)openLoot(c);else{toast('비어 있습니다');c.opened=true}}
      else if(R.da)toast('E 를 5초 유지하면 동료를 소생시킵니다'+' · H: 치료 아이템으로 소생','#79b665');else if(R.dm)toast('E 를 '+defT(R.dm)+'초간 누르고 있으면 '+(R.dm.own?'지뢰를 회수합니다':'지뢰를 해체합니다'),'#e8a33a');
      break;
    case 'KeyG':if(mineCount()<=0)toast('지뢰가 없습니다 · 지뢰를 해체해 부품을 모은 뒤 메인 메뉴 제작소에서 만드세요');break;
    case 'KeyC':sneakOn=!sneakOn;toast(sneakOn?'살금걸음 켜짐 (C 로 해제)':'살금걸음 해제','#79b665');break;
    case 'KeyR':startReload();break;
    case 'KeyX':cycleMine();break;
    case 'KeyB':detonateC4();break;
    case 'KeyN':scoutNoise();break;
    case 'KeyQ':beginThrow();break;
    case 'KeyZ':cycleThr();break;
    case 'Digit1':selectSlot(0);break;
    case 'Digit2':selectSlot(1);break;
    case 'Digit3':selectSlot(2);break;
    case 'Digit4':selectSlot(3);break;
    case 'KeyV':if(P.fireT<=0&&!P.heal)knifeAttack();break;
    case 'KeyH':quickHeal();break;
    case 'KeyY':healMate();break;
    case 'KeyU':cycleHealItem();break;
    case 'KeyF':autoLoot();break;
    case 'KeyT':cycleAmmo();break;
    case 'KeyM':SET.snd.all=SET.snd.all?0:1;saveSet();toast(SET.snd.all?'소리 켬':'소리 끔');break;
  }
}
function syncZoomUI(){var p=Math.round(ZM*100);$('zRange').value=p;$('zVal').textContent=p+'%'}
function setZoom(v){ZM=clamp(Math.round(v*20)/20,.25,1.8);SC=BASE*ZM;SAVE.zoom=ZM;persist();syncZoomUI()}
function setPause(v){paused=v;$('pause').hidden=!v;if(v){syncZoomUI();var tq=!!(R&&R.tut);$('pQuit').textContent=tq?(R.range?'사격장 나가기':'연습 나가기'):'포기 (장비 전부 상실)';var pw=$('pause').querySelector('.why');if(pw)pw.textContent=tq?'Esc 로 돌아갑니다. 연습은 장비·돈에 영향이 없습니다.':'Esc 로 돌아갑니다. 포기하면 가진 모든 것을 잃습니다.'}else{SAVE.zoom=ZM;persist();$('stage').focus()}}
$('zOut').addEventListener('click',function(){setZoom(ZM-.05)});
$('zIn').addEventListener('click',function(){setZoom(ZM+.05)});
$('zReset').addEventListener('click',function(){setZoom(1)});
$('zRange').addEventListener('input',function(){setZoom(+this.value/100)});
window.addEventListener('keydown',function(e){
  if(!$('settings').hidden){if(e.code==='Escape'){e.preventDefault();closeSettings()}return}
  if(state!=='raid'){return}
  if(['Tab','Space','ArrowUp','ArrowDown'].indexOf(e.code)>=0)e.preventDefault();
  if(e.repeat){return}
  keys[e.code]=true;onKey(e.code);
});
window.addEventListener('keyup',function(e){keys[e.code]=false;if(e.code==='KeyQ'&&throwCharging&&TI.on){throwCharging=false;throwThr()}});
window.addEventListener('blur',function(){for(var k in keys)keys[k]=false;mouse.down=false;throwCharging=false});
cv.addEventListener('mousedown',function(e){if(TI.on)return;
  $('stage').focus();
  if(throwCharging&&state==='raid'){e.preventDefault();if(e.button===0){if(thrCdT>0)return;throwCharging=false;throwThr()}else if(e.button===2){throwCharging=false;toast('투척 조준 취소')}return}
  if(e.button===0){mouse.down=true;mouse.press=true;actx()}
  else if(e.button===1&&state==='raid'&&!paused&&!P.downed&&R.map.ally){e.preventDefault();var cr=cv.getBoundingClientRect();var qq=[e.clientX-cr.left,e.clientY-cr.top];commandAllyScout(cam.x+(qq[0]-CW/2)/SC,cam.y+(qq[1]-CH/2)/SC)}
  else if(e.button===2&&state==='raid'&&!paused&&P.fireT<=0&&!P.heal&&!P.downed)knifeAttack();
});
window.addEventListener('mouseup',function(e){if(e.button===0&&!TI.on)mouse.down=false});
cv.addEventListener('contextmenu',function(e){e.preventDefault()});
cv.addEventListener('auxclick',function(e){if(e.button===1)e.preventDefault()});
window.addEventListener('mousemove',function(e){if(TI.on)return;var r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
cv.addEventListener('wheel',function(e){if(state==='raid'&&!paused){e.preventDefault();ZM=clamp(ZM*(e.deltaY>0?.9:1.1),.25,1.8);SC=BASE*ZM;toast('시야 배율 '+Math.round(ZM*100)+'%')}},{passive:false});

$('inv').addEventListener('click',function(e){if(e.target.closest('[data-x]')){closeLoot();$('inv').hidden=true;return}
  var pmc=e.target.closest('[data-pm]');if(pmc){startHeal(pmc.dataset.pm);renderInv();return}
  var gc=e.target.closest('[data-gc]');if(gc){cycleGunAmmo(gc.dataset.gc);renderInv();return}
  var tsc=e.target.closest('[data-ts]');if(tsc){P.tSel=tsc.dataset.ts;toast('투척: '+THR[P.tSel].name,'#4fd1c5');renderInv();return}
  var msc=e.target.closest('[data-ms]');if(msc){P.mSel=+msc.dataset.ms;toast('설치 지뢰: '+mineLabel(P.mSel),'#4fd1c5');renderInv();return}
  var cell=e.target.closest('[data-i]');if(cell){invClick(+cell.dataset.i,false,e.shiftKey);return}
  var ws=e.target.closest('[data-ws]');if(ws){selectSlot(+ws.dataset.ws);renderInv()}
});
$('inv').addEventListener('contextmenu',function(e){
  e.preventDefault();
  var pmc=e.target.closest('[data-pm]');if(pmc){returnPouch(pmc.dataset.pm);renderInv();return}
  var gc=e.target.closest('[data-gc]');if(gc){returnGunAmmo(gc.dataset.gc);renderInv();return}
  var cell=e.target.closest('[data-i]');if(cell){invClick(+cell.dataset.i,true);return}
  var eq=e.target.closest('[data-eq]');if(eq){unequipGear(eq.dataset.eq);renderInv();return}
  var ws=e.target.closest('[data-ws]');
  if(ws){var i=+ws.dataset.ws;if(i<3&&P.w[i]){var w=P.w[i],it={k:'weapon',w:w,r:WEAP[w.id].rar,n:1};
    if(P.inv.length<invCap()){P.w[i]=null;P.inv.push(it);if(P.cur===i){P.cur=P.w[0]?0:P.w[1]?1:P.w[2]?2:3;P.rel=null}renderInv()}else toast('가방이 가득 찼습니다','#e0533f')}}
});
$('loot').addEventListener('mouseover',function(e){var b=e.target.closest('[data-t]');lootHover=b?+b.dataset.t:-1});
$('loot').addEventListener('mouseleave',function(){lootHover=-1});
$('loot').addEventListener('click',function(e){if(e.target.closest('[data-x]')){closeLoot();$('inv').hidden=true;return}
  var b=e.target.closest('[data-t]');
  if(b){takeLoot(+b.dataset.t);afterLootChange();return}
  if(e.target.id==='takeAll'&&lootC){
    if(R.mpAll&&lootC.bk){lootC.items.slice().forEach(function(x){MPG.boxTake(lootC,x,false)});afterLootChange();return}
    var guard=0;while(lootC&&lootC.items.length&&guard++<60){var before=lootC.items.length,n0=lootC.items[0].n;if(!takeLoot(0))break;if(lootC.items.length===before&&lootC.items[0]&&lootC.items[0].n===n0)break}
    afterLootChange();
  }
});
$('hub').addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  var a=b.dataset.act,v=b.dataset.v,k=b.dataset.k,sig=a+'|'+(k||'')+'|'+(v||'');
  if(a==='go'){startRaid();return}
  if(a==='tab'){HUB.tab=v;HUB.confirm='';HUB.sel={}}
  else if(a==='mode'){SAVE.mode=v}
  else if(a==='map'){SAVE.map=v;persist()}
  else if(a==='sel'){LD[k]=+v}
  else if(a==='ammoC'){LD.ammo[k].c=+v}
  else if(a==='ammoN'){LD.ammo[k].n=+v}
  else if(a==='med'){LD.med[k]=+v}
  else if(a==='mine'){LD.mp[+k]=+v}
  else if(a==='thr'){LD.tp[k]=+v}
  else if(a==='loadPick'){LD.pick=Math.max(0,Math.floor(+v)||0)}
  else if(a==='filt'){HUB.filt=v;HUB.confirm=''}
  else if(a==='shop'){HUB.shop=v}
  else if(a==='ammoGrade'){HUB.ammoGrade=clamp(+v,1,6)}
  else if(a==='cpw'){HUB.cpw=+v}
  else if(a==='craft'){doCraft(+k)}
  else if(a==='craftMax'){doCraftMax()}
  else if(a==='craftPick'){doCraftPick(+v||1)}
  else if(a==='craftS'){doCraftSpecial(+k,+v)}
  else if(a==='unmake'){doUnmake(+k,v)}
  else if(a==='unmakeM'){doUnmakeMed(+k,v)}
  else if(a==='craftM'){doCraftMed(k,+v)}
  else if(a==='craftT'){doCraftThr(k,+v)}
  else if(a==='craftB'){doCraftBarr(+v)}
  else if(a==='repB'){doRepairBarr(+k,v)}
  else if(a==='unmakeT'){doUnmakeThr(+k,v)}
  else if(a==='sell'){doSell(+k,v)}
  else if(a==='sellval'){sellAllVal()}
  else if(a==='sfilt'){HUB.sfilt=v;HUB.confirm=''}
  else if(a==='ssel'){if(HUB.sel[k])delete HUB.sel[k];else HUB.sel[k]=1;HUB.confirm=''}
  else if(a==='sselAll'){sellSelectAll(v==='1')}
  else if(a==='sellSel'){sellSelected()}
  else if(a==='expand'){var ep=expandPrice();if(SAVE.cash<ep)hubMsg('잔액이 부족합니다','#e0533f');else{SAVE.cash-=ep;SAVE.cap=stashCap()+STASH_STEP;persist();hubMsg('보관함 +'+STASH_STEP+'칸 확장 (현재 '+stashCap()+'칸) −₩'+fmt(ep),'#79b665')}}
  else if(a==='buy'){doBuy(+k)}
  else if(a==='buyAmmo'){buyAmmo(k,+v)}
  else if(a==='equip'){equipItem(+k)}
  else if(a==='unequip'){SLOTS.forEach(function(s){if(LD[s[0]]===+k)LD[s[0]]=0})}
  else if(a==='pack'){packItem(+k)}
  else if(a==='auto'){autoBest()}
  else if(a==='clear'){clearLD()}
  if(a==='mode'||a==='sel'||a==='ammoC'||a==='ammoN'||a==='med'||a==='mine'||a==='equip'||a==='unequip'||a==='pack'||a==='loadPick'||a==='auto'||a==='clear'){fixLD();saveLD()}
  renderHub(sig);
});
$('hub').addEventListener('change',function(e){
  var t=e.target;if(!t||!t.dataset||!t.dataset.num)return;
  var v=Math.max(0,Math.floor(+t.value)||0),k=t.dataset.k;
  if(t.dataset.num==='ammoN')LD.ammo[k].n=v;else if(t.dataset.num==='med')LD.med[k]=v;else if(t.dataset.num==='mine')LD.mp[+k]=v;else if(t.dataset.num==='thr')LD.tp[k]=v;
  fixLD();saveLD();renderHub();
  var el=$('hub').querySelector('input[data-num="'+t.dataset.num+'"][data-k="'+k+'"]');
  if(el&&+el.value!==v)hubMsg('보유 수량('+el.value+')까지만 챙길 수 있습니다','#e8a33a');
});
$('pResume').addEventListener('click',function(){setPause(false)});
$('pQuit').addEventListener('click',function(){paused=false;$('pause').hidden=true;endRaid('quit')});
$('result').addEventListener('click',function(e){
  var id=e.target.id;
  if(id==='again'||id==='toStash'){HUB.tab='stash';HUB.confirm='';state='menu';$('result').hidden=true;$('menu').hidden=false;R=null;P=null;renderHub()}
  else if(id==='tutAgain'||id==='tutCards'){HUB.tab='stash';HUB.confirm='';state='menu';$('result').hidden=true;$('menu').hidden=false;R=null;P=null;renderHub();if(id==='tutAgain')startTutorialRaid();else tutStart()}
});
window.addEventListener('resize',resize);window.addEventListener('orientationchange',function(){setTimeout(resize,200)});
if(window.ResizeObserver)new ResizeObserver(resize).observe($('stage'));

/* ============ TOUCH / PHONE MODE (v37) ============ */
var tui=$('tui'),TR=76,tPz={},tBP={},tBtns={},tRot=$('rot'),jbM=null,jbA=null,tPtr=false;
/* [id, key, label, sub, css, type]  type: tap / hold / throw(누른 채 드래그) / cmd(동료 수색 지시) */
var TDEF=[
['R','KeyR','R','재장전','right:72px;bottom:10px;width:74px','tap'],
['T','KeyT','탄종','-','right:10px;bottom:10px;width:62px','tap'],
['Q','KeyQ','Q','투척','right:72px;bottom:72px;width:74px','throw'],
['Z','KeyZ','투척종류','-','right:10px;bottom:72px;width:62px','tap'],
['G','KeyG','G','지뢰설치','right:72px;bottom:134px;width:74px','hold'],
['X','KeyX','지뢰종류','-','right:10px;bottom:134px;width:62px','tap'],
['V','KeyV','V','칼공격','right:10px;bottom:196px;width:64px','tap'],
['H','KeyH','H','치료','right:82px;bottom:196px;width:64px','tap'],
['B','KeyB','B','지뢰투하','right:10px;bottom:258px;width:64px','tap'],
['N','KeyN','N','드론소음','right:80px;bottom:258px;width:64px','tap'],
['E','KeyE','E','수색','left:8px;bottom:10px;width:64px','hold'],
['F','KeyF','F','획득','left:8px;bottom:72px;width:64px','tap'],
['C','KeyC','C','살금','left:8px;bottom:134px;width:64px','tap'],
['K','','📍','수색지시','left:8px;bottom:196px;width:64px','cmd'],
['Y','KeyY','Y','팀원치료','left:80px;bottom:10px;width:64px','tap'],
['U','KeyU','치료템','-','left:80px;bottom:72px;width:64px','tap'],
['I','Tab','🎒','가방','left:8px;top:8px;width:56px','tap'],
['P','Escape','⏸','정지','left:70px;top:8px;width:56px','tap']
];
var TDEFM={};
TDEF.forEach(function(d){TDEFM[d[0]]=d});
for(var tsi=0;tsi<4;tsi++)TDEFM['S'+tsi]=['S'+tsi,'Digit'+(tsi+1),'','','','tap'];
var TGR={R:'gun',T:'gun',Q:'thr',Z:'thr',G:'mine',X:'mine',E:'use',F:'use',K:'use',Y:'use',U:'use'},TTY={T:1,Z:1,X:1,U:1};
function tuiBuild(){
  var h='<div class="jh" id="jhL">이동</div><div class="jh" id="jhR">조준<br>많이 당기면<br>사격</div><div class="jb" id="jbM"><div class="jk"></div></div><div class="jb aim" id="jbA"><div class="jk"></div></div><div class="tslots">',i;
  for(i=0;i<4;i++)h+='<button type="button" class="tb" tabindex="-1" data-b="S'+i+'"><span>'+(i+1)+'</span><small>-</small></button>';
  h+='</div>';
  TDEF.forEach(function(d){h+='<button type="button" class="tb'+(TTY[d[0]]?' ty':'')+'" tabindex="-1" data-b="'+d[0]+'" data-g="'+(TGR[d[0]]||'o')+'" style="'+d[4]+'"><span>'+d[2]+'</span><small>'+d[3]+'</small></button>'});
  tui.innerHTML=h;
  jbM=$('jbM');jbA=$('jbA');
  var bs=tui.querySelectorAll('.tb');
  for(i=0;i<bs.length;i++)tBtns[bs[i].dataset.b]=bs[i];
}
function stickShow(el,x,y){el.style.left=x+'px';el.style.top=y+'px';el.classList.add('act');el.firstChild.style.transform='translate(0px,0px)'}
function stickKnob(el,dx,dy){el.firstChild.style.transform='translate('+dx+'px,'+dy+'px)'}
function stickPos(e){var r=tui.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height}}
function tuiHints(off){var a=$('jhL'),b=$('jhR');if(a)a.classList.toggle('gone',off);if(b)b.classList.toggle('gone',off)}
function btnDown(el,e){
  e.preventDefault();
  if(state!=='raid'||!P)return;
  var id=el.dataset.b,d=TDEFM[id];if(!d)return;
  try{el.setPointerCapture(e.pointerId)}catch(_){}
  el.classList.add('press');
  tBP[e.pointerId]={id:id,el:el,x:e.clientX,y:e.clientY};
  actx();
  if(d[5]==='throw'){TI.aimDist=300;onKey('KeyQ')}
  else if(d[5]==='cmd'){TI.cmd=true;TI.aimDist=300}
  else{keys[d[1]]=true;onKey(d[1])}
}
function btnMove(e,s){
  var d=TDEFM[s.id];if(d[5]!=='throw'&&d[5]!=='cmd')return;
  var dx=e.clientX-s.x,dy=e.clientY-s.y,len=Math.hypot(dx,dy);
  if(len>10){var lo=d[5]==='cmd'?150:100,hi=d[5]==='cmd'?1100:560;TI.aim=Math.atan2(dy,dx);TI.aimDist=lo+clamp(len/110,0,1)*(hi-lo)}
}
function btnUp(e){
  var s=tBP[e.pointerId];if(!s)return;
  delete tBP[e.pointerId];
  s.el.classList.remove('press');
  var d=TDEFM[s.id],cancel=e.type==='pointercancel';
  if(d[5]==='throw'){if(throwCharging){throwCharging=false;if(!cancel)throwThr()}}
  else if(d[5]==='cmd'){TI.cmd=false;if(!cancel&&state==='raid'&&P&&R.allies)commandAllyScout(P.x+Math.cos(TI.aim)*TI.aimDist,P.y+Math.sin(TI.aim)*TI.aimDist)}
  else if(d[1])keys[d[1]]=false;
}
function tuiDown(e){
  var b=e.target.closest?e.target.closest('.tb'):null;
  if(b){btnDown(b,e);return}
  if(state!=='raid'||paused||!P)return;
  e.preventDefault();actx();
  var p=stickPos(e);
  try{tui.setPointerCapture(e.pointerId)}catch(_){}
  if(p.y<p.h*.28){tPz[e.pointerId]={x:e.clientX,y:e.clientY};TI.pd=0;return}
  var left=p.x<p.w*.5,ox=clamp(p.x,TR+6,Math.max(TR+6,p.w-TR-6)),oy=clamp(p.y,TR+6,Math.max(TR+6,p.h-TR-6));
  if(left){
    if(TI.moveId!=null)return;
    TI.moveId=e.pointerId;TI.mox=ox;TI.moy=oy;TI.mx=0;TI.my=0;TI.sprint=false;stickShow(jbM,ox,oy);jbM.classList.remove('run');
  }else{
    if(TI.aimId!=null)return;
    TI.aimId=e.pointerId;TI.aox=ox;TI.aoy=oy;stickShow(jbA,ox,oy);
    TI.fire=false;
  }
  tuiHints(true);
}
function tuiMove(e){
  var s=tBP[e.pointerId];if(s){btnMove(e,s);return}
  var id=e.pointerId;
  if(id===TI.moveId){
    var p=stickPos(e),dx=p.x-TI.mox,dy=p.y-TI.moy,len=Math.hypot(dx,dy),k=len>TR?TR/len:1;
    stickKnob(jbM,dx*k,dy*k);
    if(len<TR*.18){TI.mx=0;TI.my=0;TI.sprint=false}
    else{TI.mx=dx/len;TI.my=dy/len;TI.sprint=len>=TR*.98||(TI.sprint&&len>TR*.82)}
    jbM.classList.toggle('run',TI.sprint);
  }else if(id===TI.aimId){
    var q=stickPos(e),ax=q.x-TI.aox,ay=q.y-TI.aoy,al=Math.hypot(ax,ay),ak=al>TR?TR/al:1;
    stickKnob(jbA,ax*ak,ay*ak);
    if(al>TR*.12){TI.aim=Math.atan2(ay,ax);TI.aimDist=140+Math.min(1,al/TR)*360}
    TI.fire=al>=TR*(TI.fire?.55:.7);jbA.classList.toggle('fire',TI.fire);
  }else if(tPz[id]){
    tPz[id].x=e.clientX;tPz[id].y=e.clientY;
    var ks=Object.keys(tPz);
    if(ks.length>=2){
      var a=tPz[ks[0]],b=tPz[ks[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(TI.pd>0){ZM=clamp(ZM*d/TI.pd,.25,1.8);SC=BASE*ZM}
      TI.pd=d;
    }
  }
}
function tuiUp(e){
  var id=e.pointerId;
  if(tBP[id]){btnUp(e);return}
  if(id===TI.moveId){TI.moveId=null;TI.mx=0;TI.my=0;TI.sprint=false;jbM.classList.remove('act','run')}
  else if(id===TI.aimId){TI.aimId=null;TI.fire=false;mouse.down=false;jbA.classList.remove('act','fire')}
  else if(tPz[id]){delete tPz[id];TI.pd=0}
}
tui.addEventListener('pointerdown',tuiDown);
/* v115: 상자·발전기·지뢰·동료 근처에 뜨는 'E ...' 안내 표시를 누르면 E 키와 똑같이 동작 (누르고 있으면 E 유지) */
(function(){var pr=$('prompt'),pid=null;
  function up(e){if(pid===null||(e&&e.pointerId!==pid))return;pid=null;keys.KeyE=false;pr.classList.remove('press')}
  pr.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();
    if(state!=='raid'||!P||paused||pid!==null)return;
    pid=e.pointerId;try{pr.setPointerCapture(e.pointerId)}catch(_){}
    pr.classList.add('press');if(typeof actx==='function')actx();
    keys.KeyE=true;onKey('KeyE')});
  pr.addEventListener('pointerup',up);pr.addEventListener('pointercancel',up);pr.addEventListener('lostpointercapture',up);
  pr.addEventListener('mousedown',function(e){e.stopPropagation()});
  pr.addEventListener('contextmenu',function(e){e.preventDefault()});
})();
tui.addEventListener('pointermove',tuiMove);
tui.addEventListener('pointerup',tuiUp);
tui.addEventListener('pointercancel',tuiUp);
/* Use Pointer Events on current phones. Only fall back to Touch Events on older browsers;
   cancelling touchstart on modern Safari can suppress the pointer/click sequence. */
if(!window.PointerEvent){
  function touchAsPointer(t,e){return {pointerId:t.identifier+10000,clientX:t.clientX,clientY:t.clientY,target:document.elementFromPoint(t.clientX,t.clientY)||tui, type:e.type==='touchcancel'?'pointercancel':e.type.replace('touch','pointer'), preventDefault:function(){e.preventDefault()}}}
  tui.addEventListener('touchstart',function(e){e.preventDefault();for(var i=0;i<e.changedTouches.length;i++)tuiDown(touchAsPointer(e.changedTouches[i],e))},{passive:false});
  tui.addEventListener('touchmove',function(e){e.preventDefault();for(var i=0;i<e.changedTouches.length;i++)tuiMove(touchAsPointer(e.changedTouches[i],e))},{passive:false});
  tui.addEventListener('touchend',function(e){e.preventDefault();for(var i=0;i<e.changedTouches.length;i++)tuiUp(touchAsPointer(e.changedTouches[i],e))},{passive:false});
  tui.addEventListener('touchcancel',function(e){for(var i=0;i<e.changedTouches.length;i++)tuiUp(touchAsPointer(e.changedTouches[i],e))},{passive:false});
}
tui.addEventListener('contextmenu',function(e){e.preventDefault()});
document.addEventListener('gesturestart',function(e){e.preventDefault()});
function resetTouch(){
  TI.moveId=null;TI.aimId=null;TI.mx=0;TI.my=0;TI.sprint=false;TI.fireQ=false;TI.fire=false;TI.cmd=false;TI.pd=0;
  tPz={};
  Object.keys(tBP).forEach(function(k){var s=tBP[k];if(s.el)s.el.classList.remove('press');var d=TDEFM[s.id];if(d&&d[1])keys[d[1]]=false});
  tBP={};
  throwCharging=false;mouse.down=false;keys.ShiftLeft=false;
  if(jbM){jbM.classList.remove('act','run');jbA.classList.remove('act','fire')}
}
function tuiEnter(){
  resetTouch();tuiHints(false);TI.sk='';
  try{var el=document.documentElement;if(!document.fullscreenElement&&el.requestFullscreen){var p=el.requestFullscreen();if(p&&p.catch)p.catch(function(){})}}catch(e){}
  try{if(screen.orientation&&screen.orientation.lock){var q=screen.orientation.lock('landscape');if(q&&q.catch)q.catch(function(){})}}catch(e){}
}
function tuiFrame(){
  var raid=state==='raid'&&TI.on;
  /* Portrait orientation lock is rejected by many mobile browsers. Keep the raid running instead of covering the screen with the rotate prompt. */
  TI.pr=false;tRot.hidden=true;
  if(raid!==TI.vis){TI.vis=raid;tui.hidden=!raid;if(!raid)resetTouch()}
}function tuiSync(){
  var i,k='';
  for(i=0;i<4;i++)k+=(i===3?meleeShort():P.w[i]?WEAP[P.w[i].id].short:'-')+(P.cur===i?'*':'|');
  var hasT=thrIds().length>0,hasM=mineCount()>0,hasA=!!(R.map&&R.map.ally);
  k+=(R.mt?'y':'')+(sneakOn?'S':'')+((R.near||R.dm||R.da)?'E':'')+(hasT?'Z':'')+(hasM?'X':'')+(hasA?'A':'')+(minePws().length>1?'M':'');
  var w0=curW(),tv=(P.cur!==3&&w0)?ROMAN[w0.sel||1]+'급':'-',tid=selThr(),tn=tid?THR[tid].name:'-',tc=tid?thrInv()[tid]:0,mp=selMine(),mnn=mp?mineSelN():0,mv=mp?'Lv'+mkPw(mp):'-';
  var hsel=selHeal(),hn=hsel?MEDS[hsel].name:'-',hcn=hsel?medCount(hsel):0;
  k+='|'+tv+'|'+tn+tc+'|'+mv+mnn+'|'+hn+hcn;
  var av=tuiAvail();for(var ak in av)k+=av[ak]?'1':'0';
  for(var pk in tBtns)if(tBtns[pk].classList.contains('press'))k+='p'+pk;
  if(k===TI.sk)return;
  TI.sk=k;
  tBtns.T.lastChild.textContent=tv;tBtns.Z.lastChild.textContent=tn;tBtns.X.lastChild.textContent=mv;
  tBtns.U.lastChild.textContent=hn;tBtns.Y.lastChild.textContent=hcn?'팀원치료 ×'+hcn:'팀원치료';tBtns.Y.classList.toggle('hot',!!R.mt);
  tBtns.Q.lastChild.textContent=tc?'투척 ×'+tc:'투척';tBtns.G.lastChild.textContent=mnn?'지뢰 ×'+mnn:'지뢰설치';
  for(i=0;i<4;i++){var b=tBtns['S'+i];b.lastChild.textContent=(i===3?meleeShort():P.w[i]?WEAP[P.w[i].id].short:'-');b.classList.toggle('on',P.cur===i)}
  tBtns.E.classList.toggle('hot',!!(R.near||R.dm||R.da));
  tBtns.C.classList.toggle('on',sneakOn);
  tBtns.Q.classList.toggle('dim',!hasT);tBtns.Z.classList.toggle('dim',!hasT);
  tBtns.G.classList.toggle('dim',!hasM);tBtns.X.classList.toggle('dim',!hasM);
  tBtns.K.hidden=!hasA;
  /* v114: 지금 쓸 수 없는 버튼은 숨김 (누르고 있는 버튼은 손을 뗄 때까지 유지) */
  for(var bid in av){var bb=tBtns[bid];if(!bb)continue;bb.hidden=!av[bid]&&!bb.classList.contains('press')}
}
function tuiCanHeal(){
  if(R.da)return true;
  if(P.burn>0&&medCount('burnk')>0)return true;
  if((P.tox>0||P.rad>0)&&medCount('antiD')>0)return true;
  return MEDNAMES.some(function(m){var d=MEDS[m];return medCount(m)>0&&!d.craft&&!d.boost&&!d.cure&&!d.flatRed&&!d.upT&&!d.rep&&!d.filt&&!d.anti});
}
function tuiAvail(){
  var w=curW(),gun=P.cur!==3&&!!w,ag=0;
  if(gun){var cal=WEAP[w.id].cal;for(var c=1;c<=6;c++)if(ammoCount(cal,c)>0)ag++}
  var hasBomb=scouts.some(function(d){return d.bomb});
  return {S0:!!P.w[0],S1:!!P.w[1],S2:!!P.w[2],
    R:gun,T:gun&&ag>1,
    Q:thrIds().length>0,Z:thrIds().length>1,
    G:mineCount()>0,X:minePws().length>1,
    H:tuiCanHeal(),B:hasBomb,N:scouts.length>0,
    E:!!(R.near||R.dm||R.da||lootC),F:!!(R.near||lootC),
    Y:!!(R.mpAll&&window.MPG&&MPG.hasMate())&&healList().length>0,U:!!(R.mpAll&&window.MPG&&MPG.hasMate())&&healList().length>1};
}
function drawCmdAim(){
  if(!TI.cmd||!P||paused)return;
  var x=P.x+Math.cos(TI.aim)*TI.aimDist,y=P.y+Math.sin(TI.aim)*TI.aimDist;
  ctx.save();ctx.strokeStyle='rgba(121,182,101,.9)';ctx.lineWidth=2;ctx.setLineDash([9,7]);ctx.beginPath();ctx.moveTo(P.x,P.y);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(x,y,16,0,TAU);ctx.stroke();ctx.fillStyle='#b9e0a6';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('수색 지점',x,y-22);ctx.restore();
}
function applyTouchUI(){
  TI.on=!!SAVE.touch;
  document.body.classList.toggle('tm',TI.on);
  var c=$('touchChk');if(c)c.checked=TI.on;
  $('keysD').hidden=TI.on;$('keysT').hidden=!TI.on;$('hintD').hidden=TI.on;$('hintT').hidden=!TI.on;
  $('tNote').textContent=TI.on?'조이스틱 + 터치 버튼 · 가로 모드 권장':'키보드 + 마우스';
  if(!TI.on)resetTouch();
  resize();
}
function setTouch(v){SAVE.touch=!!v;try{localStorage.setItem('xz.devtouch',v?'1':'0')}catch(e){}persist();applyTouchUI()}
/* 폰인데 아직 PC 모드면 첫 터치에서 자동으로 터치 모드 전환 */
window.addEventListener('touchstart',function(){if(!TI.on&&devFlag()==null&&isMobileDev()){SAVE.touch=true;applyTouchUI()}},{once:true,passive:true});
$('touchChk').addEventListener('change',function(){setTouch(this.checked)});
/* 인벤토리 길게 누르기 = 우클릭(버리기·가방으로) */
(function(){
  var inv=$('inv'),lt=0,lx=0,ly=0,fired=false;
  function clr(){if(lt){clearTimeout(lt);lt=0}}
  inv.addEventListener('pointerdown',function(e){
    tPtr=e.pointerType!=='mouse';
    if(!tPtr)return;
    fired=false;lx=e.clientX;ly=e.clientY;clr();
    lt=setTimeout(function(){
      lt=0;fired=true;
      var el=document.elementFromPoint(lx,ly);
      if(el&&inv.contains(el))el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:lx,clientY:ly,button:2}));
      if(navigator.vibrate){try{navigator.vibrate(20)}catch(_){}}
    },450);
  });
  inv.addEventListener('pointermove',function(e){if(lt&&Math.hypot(e.clientX-lx,e.clientY-ly)>12)clr()});
  inv.addEventListener('pointerup',clr);
  inv.addEventListener('pointercancel',clr);
  inv.addEventListener('click',function(e){if(fired){fired=false;e.stopPropagation();e.preventDefault()}},true);
  inv.addEventListener('contextmenu',function(e){if(e.isTrusted&&tPtr){e.preventDefault();e.stopImmediatePropagation()}},true);
})();

/* ============ LOOP ============ */
var last=0;

/* ============ 쉐이더판: 탑뷰 WebGL 후처리 — 벽 그림자 조명 · 블룸 · 충격파 · 색 보정 (F8 / 설정에서 끄기) ============ */
var SFX=(function(){
  var o={on:true,hq:false,hqOk:false,ok:false,vx:0,vy:0,toggle:function(){},set:function(){},draw:function(){}};
  try{if(LS.getItem('xz.shader')==='0')o.on=false;o.hq=LS.getItem('xz.shaderHq')==='1'}catch(e){}
  var g=document.createElement('canvas');g.id='sfx';g.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
  var gl=null;try{gl=g.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'})||g.getContext('experimental-webgl')}catch(e){}
  if(!gl)return o;
  var PR='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;';
  var VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  /* 좌표: q = 화면 CSS 픽셀(왼쪽 위 원점) */
  var FS_LIGHT=PR+'uniform sampler2D uOcc;uniform vec2 uRes,uPos,uDir;uniform vec3 uCol;uniform float uR,uCone,uShadow,uSteps;'+
    'float occ(vec2 q){return texture2D(uOcc,vec2(q.x/uRes.x,1.-q.y/uRes.y)).a;}'+
    'void main(){vec2 q=vec2(v.x,1.-v.y)*uRes,d=q-uPos;float l=length(d);if(l>=uR)discard;'+
    'float a=1.-l/uR;a*=a;'+
    'if(uCone>-1.5){float c=dot(d/max(l,.001),uDir);a*=smoothstep(uCone,uCone+(1.-uCone)*.6,c)*smoothstep(8.,46.,l);}'+
    'if(a<.004)discard;float s=1.;'+
    'if(uShadow>.5){vec2 st=-d/uSteps;vec2 n=vec2(-d.y,d.x)/max(l,.001)*5.;float sum=0.;'+
    'for(int k=0;k<2;k++){vec2 off=n*(float(k)*2.-1.);vec2 sp=(-d+off)/uSteps;vec2 p=q;float out_=occ(q)>.5?0.:1.,h=1.;'+
    'for(int i=1;i<40;i++){if(float(i)>=uSteps)break;p+=sp;float o=occ(p);if(o<.5)out_=1.;else if(out_>.5){h=0.;break;}}sum+=h;}'+
    's=sum*.5;}'+
    'gl_FragColor=vec4(uCol*a*s*.5,1.);}';
  var FS_BRIGHT=PR+'uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=(texture2D(uT,v+uPx*vec2(-1.,-1.)).rgb+texture2D(uT,v+uPx*vec2(1.,-1.)).rgb+texture2D(uT,v+uPx*vec2(-1.,1.)).rgb+texture2D(uT,v+uPx*vec2(1.,1.)).rgb)*.25;'+
    'float m=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float k=smoothstep(.58,.95,m)*(.55+.9*(m-mn));gl_FragColor=vec4(c*k,1.);}';
  var FS_BLUR=PR+'uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=texture2D(uT,v).rgb*.227;'+
    'c+=(texture2D(uT,v+uPx*1.385).rgb+texture2D(uT,v-uPx*1.385).rgb)*.316;c+=(texture2D(uT,v+uPx*3.231).rgb+texture2D(uT,v-uPx*3.231).rgb)*.070;gl_FragColor=vec4(c,1.);}';
  var FS_MIX=PR+'uniform sampler2D uT,uL,uB,uB2,uOcc;uniform vec2 uRes,uSun;uniform vec3 uTint,uShadeTint;uniform vec4 uW0,uW1,uW2,uW3;'+
    'uniform float uAmb,uSat,uAb,uTime,uBloom,uSunK,uAO,uGrain;uniform vec4 uBlind;'+
    'float occ(vec2 q){return texture2D(uOcc,vec2(q.x/uRes.x,1.-q.y/uRes.y)).a;}'+
    'vec2 wave(vec2 q,vec4 w){if(w.w<=0.)return vec2(0.);vec2 d=q-w.xy;float l=length(d),x=(l-w.z)/26.;return d/max(l,1.)*exp(-x*x)*w.w;}'+
    'void main(){vec2 q=vec2(v.x,1.-v.y)*uRes;'+
    'vec2 off=wave(q,uW0)+wave(q,uW1)+wave(q,uW2)+wave(q,uW3);vec2 uv=v-vec2(off.x,-off.y)/uRes;'+
    'vec2 cd=uv-.5;vec2 ab=cd*uAb*(.3+dot(cd,cd)*2.);'+
    'vec3 c=vec3(texture2D(uT,uv+ab).r,texture2D(uT,uv).g,texture2D(uT,uv-ab).b);'+
    'float here=occ(q),sh=0.,ao=0.;'+
    'if(here<.5){'+
    'if(uSunK>0.){for(int i=1;i<=12;i++){float t=float(i)/12.;sh=max(sh,occ(q+uSun*t)*(1.-t*.55));}}'+
    'if(uAO>0.){for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 e=vec2(cos(a),sin(a));ao+=occ(q+e*6.)+occ(q+e*14.)*.6;}ao/=12.8;}}'+
    'vec3 L=texture2D(uL,uv).rgb*2.;'+
    'vec3 amb=uTint*uAmb;amb=mix(amb,amb*uShadeTint,clamp(sh*uSunK,0.,1.));amb*=1.-ao*uAO;'+
    'vec3 col=c*(amb+L*1.5)+L*.05;'+
    'col+=(texture2D(uB,uv).rgb*.85+texture2D(uB2,uv).rgb*1.1)*uBloom;'+
    'vec3 over=max(col-.8,0.);col=min(col,vec3(.8))+.2*(1.-exp(-over*5.));'+
    'float y=dot(col,vec3(.299,.587,.114));col=mix(vec3(y),col,uSat);'+
    'col=mix(col,col*col*(3.-2.*col),.22);'+
    'col+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;'+
    'gl_FragColor=vec4(mix(col,uBlind.rgb,uBlind.a),1.);}';
  /* ===== v261: 고급 쉐이더 — 반그림자 조명 · 긴 부드러운 햇빛 그림자 · 넓은 AO · 벽 테두리 입체 · 3단 블룸 · 빛 산란 · 색 보정 · 선명화 ===== */
  var FS_LHQ=PR+'uniform sampler2D uOcc;uniform vec2 uRes,uPos,uDir;uniform vec3 uCol;uniform float uR,uCone,uShadow,uSteps,uN;'+
    'float occ(vec2 q){return texture2D(uOcc,vec2(q.x/uRes.x,1.-q.y/uRes.y)).a;}'+
    'void main(){vec2 q=vec2(v.x,1.-v.y)*uRes,d=q-uPos;float l=length(d);if(l>=uR)discard;'+
    'float a=1.-l/uR;a*=a*(1.+.35*(1.-a));'+
    'if(uCone>-1.5){float c=dot(d/max(l,.001),uDir);a*=smoothstep(uCone-(1.-uCone)*.12,uCone+(1.-uCone)*.75,c)*smoothstep(8.,46.,l);}'+
    'if(a<.003)discard;float s=1.;'+
    'if(uShadow>.5){vec2 n=vec2(-d.y,d.x)/max(l,.001);float sum=0.;'+
    'float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;'+
    'for(int k=0;k<4;k++){if(float(k)>=uN)break;float o2=((float(k)+.5)/uN-.5)*(8.+l*.05);vec2 sp=(-d+n*o2)/uSteps;vec2 p=q+sp*jit;float out_=occ(q)>.5?0.:1.,h=1.;'+
    'for(int i=1;i<48;i++){if(float(i)>=uSteps)break;p+=sp;float o=occ(p);if(o<.5)out_=1.;else if(out_>.5){h=0.;break;}}sum+=h;}'+
    's=sum/uN;}'+
    'gl_FragColor=vec4(uCol*a*s*.5,1.);}';
  var FS_HQ=PR+'uniform sampler2D uT,uL,uB,uB2,uB3,uOcc;uniform vec2 uRes,uSun,uPx;uniform vec3 uTint,uShadeTint;uniform vec4 uW0,uW1,uW2,uW3,uBlind;'+
    'uniform float uAmb,uSat,uAb,uTime,uBloom,uSunK,uAO,uGrain;'+
    'float occ(vec2 q){return texture2D(uOcc,vec2(q.x/uRes.x,1.-q.y/uRes.y)).a;}'+
    'vec2 wave(vec2 q,vec4 w){if(w.w<=0.)return vec2(0.);vec2 d=q-w.xy;float l=length(d),x=(l-w.z)/30.;return d/max(l,1.)*exp(-x*x)*w.w*1.25;}'+
    'void main(){vec2 q=vec2(v.x,1.-v.y)*uRes;'+
    'vec2 off=wave(q,uW0)+wave(q,uW1)+wave(q,uW2)+wave(q,uW3);vec2 uv=v-vec2(off.x,-off.y)/uRes;'+
    'vec2 cd=uv-.5;vec2 ab=cd*uAb*(.3+dot(cd,cd)*2.);'+
    'vec3 c=vec3(texture2D(uT,uv+ab).r,texture2D(uT,uv).g,texture2D(uT,uv-ab).b);'+
    'vec3 nb=(texture2D(uT,uv+vec2(uPx.x,0.)).rgb+texture2D(uT,uv-vec2(uPx.x,0.)).rgb+texture2D(uT,uv+vec2(0.,uPx.y)).rgb+texture2D(uT,uv-vec2(0.,uPx.y)).rgb)*.25;'+
    'c=clamp(c+clamp(c-nb,-.12,.12)*.75,0.,1.);'+
    'float here=occ(q),sh=0.,ao=0.,rim=0.;vec2 sd=normalize(uSun);'+
    'if(here<.5){'+
    'if(uSunK>0.){vec2 pn=vec2(-sd.y,sd.x);for(int i=1;i<=18;i++){float t=float(i)/18.;vec2 b=q+uSun*t*1.3;float w=2.+t*11.;'+
    'float o=(occ(b+pn*w)+occ(b)+occ(b-pn*w))/3.;sh=max(sh,o*(1.-t*.6));}}'+
    'if(uAO>0.){for(int i=0;i<12;i++){float a=float(i)*.523599;vec2 e=vec2(cos(a),sin(a));ao+=occ(q+e*5.)+occ(q+e*12.)*.65+occ(q+e*24.)*.35;}ao/=18.;}'+
    '}else if(uAO>0.){rim=(1.-occ(q+sd*5.))*.9+(1.-occ(q+sd*10.))*.35-(1.-occ(q-sd*5.))*.6;}'+
    'vec3 L=texture2D(uL,uv).rgb*2.;'+
    'vec3 amb=uTint*uAmb;amb=mix(amb,amb*uShadeTint,clamp(sh*uSunK,0.,1.));amb*=1.-ao*uAO;'+
    'vec3 col=c*(amb*1.1+L*1.7);'+
    'col*=1.+rim*.42;'+
    'col+=L*L*.1+L*.05;'+
    'col+=(texture2D(uB,uv).rgb*.75+texture2D(uB2,uv).rgb*.9+texture2D(uB3,uv).rgb*1.05)*uBloom;'+
    'vec3 over=max(col-.72,0.);col=min(col,vec3(.72))+.28*(1.-exp(-over*3.4));'+
    'float y=dot(col,vec3(.299,.587,.114));col=mix(vec3(y),col,uSat*1.08);'+
    'col*=mix(vec3(.93,.98,1.09),vec3(1.07,1.01,.92),smoothstep(.1,.65,y));'+
    'col=mix(col,clamp(col,0.,1.)*clamp(col,0.,1.)*(3.-2.*clamp(col,0.,1.)),.3);'+
    'col=pow(max(col,0.),vec3(.94));'+
    'vec2 vd=v-.5;col*=1.-.24*smoothstep(.12,.5,dot(vd,vd));'+
    'col+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;'+
    'gl_FragColor=vec4(mix(col,uBlind.rgb,uBlind.a),1.);}';
  function sh(t,s){var h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));return h}
  function prog(fs,names){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    var u={p:p};names.split(' ').forEach(function(n){u[n]=gl.getUniformLocation(p,n)});return u}
  function tex(){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t}
  function fbo(){var t=tex(),f=gl.createFramebuffer();return {t:t,f:f,w:0,h:0}}
  function size(b,w,h){if(b.w===w&&b.h===h)return;b.w=w;b.h=h;gl.bindTexture(gl.TEXTURE_2D,b.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,b.t,0)}
  var PL,PB,PG,PM,PLH,PH,sceneT,occT,light,b1,b2,b3,c1,c2,c3;
  var oc=document.createElement('canvas'),ox=oc.getContext('2d');
  function init(){
    PL=prog(FS_LIGHT,'uOcc uRes uPos uDir uCol uR uCone uShadow uSteps');
    PB=prog(FS_BRIGHT,'uT uPx');PG=prog(FS_BLUR,'uT uPx');
    PM=prog(FS_MIX,'uT uL uB uB2 uOcc uRes uSun uTint uShadeTint uW0 uW1 uW2 uW3 uAmb uSat uAb uTime uBloom uSunK uAO uGrain uBlind');
    try{PLH=prog(FS_LHQ,'uOcc uRes uPos uDir uCol uR uCone uShadow uSteps uN');
      PH=prog(FS_HQ,'uT uL uB uB2 uB3 uOcc uRes uSun uPx uTint uShadeTint uW0 uW1 uW2 uW3 uAmb uSat uAb uTime uBloom uSunK uAO uGrain uBlind');o.hqOk=true}
    catch(e){o.hqOk=false;if(window.console)console.warn('hq shader failed',e)}
    var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    sceneT=tex();occT=tex();light=fbo();b1=fbo();b2=fbo();b3=fbo();c1=fbo();c2=fbo();c3=fbo();
  }
  try{init()}catch(e){if(window.console)console.warn('shader init failed',e);return o}
  o.ok=true;
  cv.parentNode.insertBefore(g,cv.nextSibling);
  g.addEventListener('webglcontextlost',function(e){e.preventDefault();o.ok=false;g.style.display='none'});
  g.addEventListener('webglcontextrestored',function(){try{init();o.ok=true}catch(e){}});
  o.toggle=function(){o.on=!o.on;try{LS.setItem('xz.shader',o.on?'1':'0')}catch(e){}if(!o.on)g.style.display='none';
    if(state==='raid')toast(o.on?'쉐이더 켜짐 (F8)':'쉐이더 꺼짐 (F8)')};
  /* 0 끄기 · 1 기본 · 2 고급 */
  o.set=function(n){o.on=n>0;if(n>0)o.hq=n===2;try{LS.setItem('xz.shader',o.on?'1':'0');LS.setItem('xz.shaderHq',o.hq?'1':'0')}catch(e){}if(!o.on)g.style.display='none'};
  window.addEventListener('keydown',function(e){if(e.code==='F8'){e.preventDefault();if(!e.repeat)o.toggle()}});

  function vis(x,y){try{return canSee(x,y)}catch(e){return false}}
  var LT=[];
  function add(x,y,r,col,k,shadow,dir,cone){
    var sx=(x-o.vx)*SC,sy=(y-o.vy)*SC,sr=r*SC;
    if(sx+sr<0||sy+sr<0||sx-sr>CW||sy-sr>CH)return;
    if(R.map.snow)k*=.55;LT.push([sx,sy,sr,col[0]*k,col[1]*k,col[2]*k,shadow?1:0,dir?Math.cos(dir):1,dir?Math.sin(dir):0,cone==null?-2:cone])}
  var WARM=[1,.72,.38],LAMP=[1,.9,.72],COOL=[.55,.75,1];
  function collect(dark,waves){
    var i,m=R.map,n;LT.length=0;
    if(!R.spec){
      var pc=(m.port||m.lab)?COOL:LAMP;
      add(P.x,P.y,dark?220:330,pc,dark?.45:.42,true);
      if(!P.downed)add(P.x,P.y,(dark?430:390)*(P.scopeM||1),pc,dark?1.05:.8,true,P.ang||.0001,.82);
      if(P.flash>0)add(P.x+Math.cos(P.ang)*26,P.y+Math.sin(P.ang)*26,300,WARM,1.15,true);
    }
    for(i=0,n=0;i<scavs.length&&n<5;i++){var s=scavs[i];if(s.dead||!(s.flash>0)||!vis(s.x,s.y))continue;n++;add(s.x+Math.cos(s.ang)*24,s.y+Math.sin(s.ang)*24,250,WARM,.95,true)}
    for(i=0,n=0;i<blasts.length&&n<4;i++){var b=blasts[i];if(b.ping)continue;if(!vis(b.x,b.y)&&!(P&&dist(b.x,b.y,P.x,P.y)<b.r))continue;var k=clamp(1-b.t/.45,0,1);if(k<=0)continue;n++;
      var bc=b.col?b.col.split(','):null;add(b.x,b.y,b.r*(bc?1.5:3.4),bc?[bc[0]/255,bc[1]/255,bc[2]/255]:b.fl?[1,1,1]:WARM,(bc?.8:1.7)*k,true);
      if(!bc)waves.push([(b.x-o.vx)*SC,(b.y-o.vy)*SC,(14+b.t*b.r*4.2)*SC,11*k*SC])}
    for(i=0,n=0;i<bullets.length&&n<14;i++){var u=bullets[i];if(u.src!=='p'&&!vis(u.x,u.y))continue;n++;add(u.x,u.y,62,(u.src==='p'||u.src==='a')?[.45,.65,1]:[1,.5,.3],.7,false)}
    for(i=0,n=0;i<thrZ.length&&n<6;i++){var z=thrZ[i];if(z.kind==='smoke'||!z.col||!vis(z.x,z.y))continue;n++;
      var c=String(z.col).split(',');add(z.x,z.y,z.r*1.35,[c[0]/255,c[1]/255,c[2]/255],.5+.08*Math.sin(performance.now()/160+i),false)}
    if(R.port&&R.port.lights){var al2=R.alarm&&R.alarm.t>0;for(i=0,n=0;i<R.port.lights.length&&n<4;i++){var sl=R.port.lights[i];if(!sl.on||!vis(sl.x,sl.y))continue;n++;add(sl.x,sl.y,LIGHT_RANGE*.95,al2?[1,.35,.28]:[1,.93,.75],.8,true,sl.a,.955)}}
    for(i=0,n=0;i<gasZ.length&&n<3;i++){var gz=gasZ[i];if(gz.rect||!vis(gz.x,gz.y))continue;n++;add(gz.x,gz.y,gz.r*1.1,[.45,.65,.15],.22,false)}
    for(i=0,n=0;i<conts.length&&n<8;i++){var q=conts[i];if(q.tier!==3||q.opened||q.corpse||q.gen||!vis(q.x,q.y))continue;n++;add(q.x,q.y,70,[1,.72,.25],.42+.14*Math.sin(performance.now()/300+i),false)}
  }
  function drawOcc(w,h){
    if(oc.width!==w||oc.height!==h){oc.width=w;oc.height=h}else ox.clearRect(0,0,w,h);
    var k=w/CW*SC,vw=CW/SC,vh=CH/SC,vx=o.vx,vy=o.vy;
    ox.setTransform(k,0,0,h/CH*SC,-vx*k,-vy*h/CH*SC);ox.fillStyle='#fff';ox.beginPath();
    for(var i=0;i<solids.length;i++){var r=solids[i],t=r.kind;
      if(t==='river'||t==='water')continue;
      if(r.x>vx+vw+80||r.x+r.w<vx-80||r.y>vy+vh+80||r.y+r.h<vy-80)continue;
      ox.rect(r.x,r.y,r.w,r.h)}
    ox.fill();ox.setTransform(1,0,0,1,0,0);
  }
  function pass(p,target,w,h){gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,w,h)}
  function bind(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}
  function blur(src,a,b){
    pass(PG,b.f,b.w,b.h);bind(0,src.t);gl.uniform1i(PG.uT,0);gl.uniform2f(PG.uPx,1/a.w,0);gl.drawArrays(gl.TRIANGLES,0,3);
    pass(PG,a.f,a.w,a.h);bind(0,b.t);gl.uniform2f(PG.uPx,0,1/a.h);gl.drawArrays(gl.TRIANGLES,0,3)}

  o.draw=function(){
    var q=GFX.q;
    if(!o.ok||!o.on||q<1||!R||!P||state==='menu'){if(g.style.display!=='none')g.style.display='none';return}
    var W0=cv.width,H0=cv.height;
    if(g.width!==W0||g.height!==H0){g.width=W0;g.height=H0}
    var m=R.map,dark=!!(m.lab||m.port),waves=[],i,hq=o.hq&&o.hqOk;
    var lw=Math.max(2,Math.round(CW/(q>=3?2:3))),lh=Math.max(2,Math.round(CH/(q>=3?2:3)));
    var od=hq&&q>=2?2:3,ow=Math.max(2,Math.round(CW/od)),oh=Math.max(2,Math.round(CH/od));
    gl.activeTexture(gl.TEXTURE0);
    size(light,lw,lh);size(b1,W0>>2,H0>>2);size(c1,W0>>2,H0>>2);size(b2,W0>>3,H0>>3);size(c2,W0>>3,H0>>3);if(hq){size(b3,W0>>4,H0>>4);size(c3,W0>>4,H0>>4)}
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    bind(0,sceneT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
    drawOcc(ow,oh);bind(1,occT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,oc);
    /* 1) 조명 버퍼: 광원마다 한 번씩 더하기 */
    collect(dark,waves);
    var pl=hq?PLH:PL;
    pass(pl,light.f,lw,lh);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(pl.uOcc,1);gl.uniform2f(pl.uRes,CW,CH);gl.uniform1f(pl.uSteps,hq?(q>=3?44:24):(q>=3?32:18));
    if(hq)gl.uniform1f(pl.uN,q>=3?4:2);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);
    var kx=lw/CW,ky=lh/CH;
    for(i=0;i<LT.length;i++){var L=LT[i];
      gl.scissor(Math.floor((L[0]-L[2])*kx),Math.floor((CH-L[1]-L[2])*ky),Math.ceil(L[2]*2*kx)+1,Math.ceil(L[2]*2*ky)+1);
      gl.uniform2f(pl.uPos,L[0],L[1]);gl.uniform1f(pl.uR,L[2]);gl.uniform3f(pl.uCol,L[3],L[4],L[5]);gl.uniform1f(pl.uShadow,L[6]);gl.uniform2f(pl.uDir,L[7],L[8]);gl.uniform1f(pl.uCone,L[9]);
      gl.drawArrays(gl.TRIANGLES,0,3)}
    gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
    /* 2) 블룸 */
    pass(PB,b1.f,b1.w,b1.h);bind(0,sceneT);gl.uniform1i(PB.uT,0);gl.uniform2f(PB.uPx,1/W0,1/H0);gl.drawArrays(gl.TRIANGLES,0,3);
    blur(b1,b1,c1);
    pass(PG,b2.f,b2.w,b2.h);bind(0,b1.t);gl.uniform1i(PG.uT,0);gl.uniform2f(PG.uPx,1/b1.w,1/b1.h);gl.drawArrays(gl.TRIANGLES,0,3);
    blur(b2,b2,c2);
    if(hq){pass(PG,b3.f,b3.w,b3.h);bind(0,b2.t);gl.uniform1i(PG.uT,0);gl.uniform2f(PG.uPx,1/b2.w,1/b2.h);gl.drawArrays(gl.TRIANGLES,0,3);blur(b3,b3,c3)}
    /* 3) 합성 */
    var outdoor=!m.indoor&&!dark;
    var amb=dark?.86:m.snow?.8:m.indoor?.68:.8;
    var tint=m.snow?[.93,.99,1.08]:dark?[.9,.98,1.1]:m.indoor?[.96,1,1.02]:[1.1,1.02,.9];
    var shade=m.snow?[.48,.6,.9]:[.3,.36,.6];
    var hurt=R.spec?0:Math.max(P.dmgFx||0,P.hurt>0?P.hurt:0),low=(R.spec||!(P.hp>0))?0:clamp(1-P.hp/(P.maxhp*.35),0,1);
    var pm=hq?PH:PM;pass(pm,null,W0,H0);
    bind(0,sceneT);bind(1,occT);bind(2,light.t);bind(3,b1.t);bind(4,b2.t);
    if(hq){bind(5,b3.t);gl.uniform1i(pm.uB3,5);gl.uniform2f(pm.uPx,1/W0,1/H0)}
    var bc=flashRGB().split(',');gl.uniform4f(pm.uBlind,bc[0]/255,bc[1]/255,bc[2]/255,R.spec?0:blindA());
    gl.uniform1i(pm.uT,0);gl.uniform1i(pm.uOcc,1);gl.uniform1i(pm.uL,2);gl.uniform1i(pm.uB,3);gl.uniform1i(pm.uB2,4);
    gl.uniform2f(pm.uRes,CW,CH);gl.uniform2f(pm.uSun,-70*SC,-84*SC);
    gl.uniform3f(pm.uTint,tint[0],tint[1],tint[2]);gl.uniform3f(pm.uShadeTint,shade[0],shade[1],shade[2]);
    for(i=0;i<4;i++){var w=waves[i]||[0,0,0,0];gl.uniform4f(pm['uW'+i],w[0],w[1],w[2],w[3])}
    gl.uniform1f(pm.uAmb,amb);gl.uniform1f(pm.uSat,1.1-.6*low);gl.uniform1f(pm.uAb,.0022+.012*Math.min(1,hurt)+.004*low);
    gl.uniform1f(pm.uTime,performance.now()/1000);gl.uniform1f(pm.uBloom,(m.snow?.45:dark?.95:.75)*(hq?.95:1));
    gl.uniform1f(pm.uSunK,outdoor&&!GFX.flat?(m.snow?.7:.85):0);gl.uniform1f(pm.uAO,q>=2&&!GFX.flat?.6:0);gl.uniform1f(pm.uGrain,.022);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.activeTexture(gl.TEXTURE0);
    if(g.style.display!=='block')g.style.display='block';
  };
  return o;
})();

try{resize()}catch(e){}
mouse.fx=mouse.x;mouse.fy=mouse.y;
var FT=1000/60,fNext=0,fPrev=0;
function frame(ts){
  requestAnimationFrame(frame);
  try{frameBody(ts)}catch(e){window.__xzErr('게임 화면',e)}
}
function frameBody(ts){
  var gd=ts-(fPrev||ts),t0=performance.now();
  if(!fNext){fNext=ts;fPrev=ts}
  if(ts<fNext-3)return; /* 60Hz 슬롯만 통과 → 고주사율 화면에서도 60 고정 */
  fNext+=FT;if(ts>fNext+FT*2)fNext=ts+FT;
  var steps=clamp(Math.round((ts-fPrev)/FT),1,4);fPrev=ts;last=ts;
  tuiFrame();
  if(state==='raid'&&R&&P&&!TI.pr){
    for(var s=0;s<steps;s++){update(1/60);if(state!=='raid')break}
    if(state==='raid'){updateHUD();drawMini();if(TI.on)tuiSync()}
  }else if(state==='result'&&R&&R.spec&&window.MPG)MPG.specTick(1/60);
  render();SFX.draw();
  if(state==='raid'&&!paused)gfxTick(gd,performance.now()-t0);
}
(function(){
  var step=0,dlg=$('rstDlg');
  function open(n){step=n;dlg.hidden=false;
    $('rstT').textContent=n===1?'정말 초기화하시겠습니까?':'마지막 확인입니다';
    $('rstP').textContent=n===1?'보관함의 장비, 보유 금액, 전적 기록, 설정이 모두 삭제되고 처음 상태로 돌아갑니다.':'이 작업은 되돌릴 수 없습니다. 지금 초기화하면 저장된 모든 데이터가 사라집니다. 정말 진행할까요?';
    $('rstYes').textContent=n===1?'계속':'네, 전부 삭제합니다'}
  function wipe(){
    try{var ks=[];for(var i=0;i<LS.length;i++){var k=LS.key(i);if(k&&k.indexOf('xz.')===0)ks.push(k)}ks.forEach(function(k){LS.removeItem(k)})}catch(e){}
    try{sessionStorage.clear()}catch(e){}
    window.__noPersist=true;
    location.reload()}
  var rstB=$('rstBtn');if(rstB)rstB.addEventListener('click',function(){open(1)});
  $('rstNo').addEventListener('click',function(){step=0;dlg.hidden=true});
  $('rstYes').addEventListener('click',function(){if(step===1)open(2);else if(step===2)wipe()});
})();
/* ============ v81: 인게임 튜토리얼 — 작은 연습 맵에서 직접 조작해 보기 ============ */
var TMAP={id:'tut',name:'연습 맵',col:'#e8a33a',W:2600,H:1400,time:36000,sm:0,
  g:'#25301f',pc:['#1d2618','#222c1c','#1a2215','#262f1f','#1f2819'],tf:'#33402b',mg:'#1a2118',fc:['#3a3d34','#35382f','#3d3f36'],
  desc:'튜토리얼 연습 맵'};
var TP=null;
var TX={spawn:{x:240,y:700},line:{x:790,y:700},door:{x:1540,y:700},crateA:{x:1570,y:600},crateB:{x:1810,y:820},foe:{x:2250,y:600},ext:{x:2480,y:700}};
function tk(pc,tc){return TI.on?tc:pc}
function tutDummy(x,y,ang,label,hp){
  var s=spawnScav(x,y,1);s.dummy=true;s.helmet=null;s.armor=null;s.ang=ang;s.hp=s.maxhp=hp||150;s.dlabel=label;s.noGun=true;s.rsT=0;
  scavs.push(s);return s;
}
function tutBuildMap(){
  solids=[];floors=[];blds=[];conts=[];wps=[];patches=[];tufts=[];decals=[];reserved=[];alarms=[];gasZ=[];extracts=[];
  spawns=[{x:TX.spawn.x,y:TX.spawn.y}];R.spIdx=0;
  extracts.push({x:TX.ext.x,y:TX.ext.y,r:80,id:'A',t:3});
  var t=16,i;
  function wall(x,y,w,h){solids.push({x:x,y:y,w:w,h:h})}
  /* 사격장: 위·아래 벽 + 가운데 출구가 뚫린 뒷벽 */
  wall(700,470,636,20);wall(700,930,636,20);wall(1316,470,20,182);wall(1316,748,20,202);
  /* 보급 창고: 좌·우에 문(96px) */
  var bx=1480,by=520,bw=420,bh=360;
  wall(bx,by,bw,t);wall(bx,by+bh-t,bw,t);
  wall(bx,by,t,652-by);wall(bx,748,t,by+bh-748);
  wall(bx+bw-t,by,t,652-by);wall(bx+bw-t,748,t,by+bh-748);
  var b={x:bx,y:by,w:bw,h:bh,t:t,doors:[],vault:0,col:'#3a3d34'};floors.push(b);blds.push(b);
  solids.push({x:bx+130,y:by+56,w:96,h:34,kind:'desk'},{x:bx+250,y:by+230,w:46,h:46,kind:'crate'});
  /* 연습 적 구역 엄폐물 */
  solids.push({x:2080,y:610,w:50,h:50,kind:'crate'},{x:2140,y:770,w:26,h:110,kind:'barrier'},{x:2300,y:470,w:96,h:46,kind:'car'},{x:2330,y:790,w:110,h:26,kind:'barrier'});
  /* 상자 */
  var ca={x:TX.crateA.x,y:TX.crateA.y,w:32,h:22,tier:2,name:'군용 보급 상자',items:[gearItem('helmet',mkGear('helmet',2)),{k:'ammo',cal:'c556',c:3,n:40},{k:'med',id:'ifak',n:1}],opened:false,ph:0};
  var cb={x:TX.crateB.x,y:TX.crateB.y,w:32,h:22,tier:1,name:'서랍장',items:[{k:'val',name:VALS[2][1],r:2,v:VAL_PRICE[2],n:1},{k:'med',id:'bandage',n:2}],opened:false,ph:2};
  conts.push(ca,cb);
  TP.cA=ca;TP.cB=cb;TP.crPrev=tutCrSum();
  for(i=0;i<150;i++)patches.push({x:rnd(0,W),y:rnd(0,H),rx:rnd(60,200),ry:rnd(40,140),c:pick(TMAP.pc)});
  for(i=0;i<420;i++)tufts.push([rnd(0,W),rnd(0,H),rnd(0,1)]);
  [[2000,700],[2250,620],[2200,900],[2450,560]].forEach(function(p){wps.push({x:p[0],y:p[1]})});
  R.comps=[{x:420,y:610,n:'연습장'},{x:1018,y:452,n:'사격장'},{x:1690,y:502,n:'보급 창고'},{x:2250,y:440,n:'연습 적'}];
}
function tutCrSum(){var n=0;[TP.cA,TP.cB].forEach(function(c){if(c)c.items.forEach(function(it){n+=(it.n||1)})});return n}
function tutNewPlayer(sp){
  var p={x:sp.x,y:sp.y,r:13,ang:0,hp:100,maxhp:100,guard:0,guardRed:0,upA:0,upAT:0,upH:0,upHT:0,eq:{helmet:null,armor:null,pack:null,rig:null},
    inv:[],w:[null,null,null],cur:0,fireT:0,recoil:0,sta:100,exhaust:false,rel:null,heal:null,exT:0,noise:40,spd:0,hurt:0,hitT:0,hitDir:0,kills:0,sneak:false,sprint:false,knifeAnim:0,flash:0,hpShow:0};
  p.w[0]=newW('ar',3);p.w[2]=newW('glock',2);
  p.ga={c556:{c:3,n:90},c9:{c:2,n:51}};
  p.pouch={};p.kitRem={};MEDNAMES.forEach(function(m){p.pouch[m]=0});p.pouch.bandage=3;
  return p;
}
var TPS=[
 {id:'move',t:'이동',ev:'dist',n:300,
  b:function(){return tk('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 로 걸어 다녀 보세요. 오른쪽 위 <b>미니맵</b>에서 내 위치(주황 화살표)를 볼 수 있습니다.','왼쪽 <b>이동 조이스틱</b>으로 걸어 다녀 보세요. 오른쪽 위 미니맵에 내 위치(주황 화살표)가 보입니다.')}},
 {id:'sprint',t:'달리기',ev:'sprintT',n:1.2,
  b:function(){return tk('이동하면서 <kbd>Shift</kbd> 를 누르고 있으면 달립니다.','이동 조이스틱을 <b>끝까지</b> 밀면 달립니다.')+' 스태미너(체력 바 아래 파란 줄)가 줄고, <b>소음이 커져</b> 멀리 있는 스캐브에게도 들립니다.'}},
 {id:'sneak',t:'살금걸음',ev:'sneakT',n:1.2,
  b:function(){return tk('<kbd>C</kbd> 로 살금걸음을 켜고(다시 누르면 꺼짐) 걸어 보세요.','<b>살금</b> 버튼으로 켜고(다시 누르면 꺼짐) 걸어 보세요.')+' 느리지만 소리가 작아 스캐브 뒤로 접근할 때 꼭 필요합니다.'}},
 {id:'range',t:'사격장으로',reach:true,
  b:function(){return '주황색 <b>화살표</b>를 따라 사격장의 <b>사격선</b>(점선)까지 가세요.'},
  target:function(){return {x:TX.line.x-10,y:TX.line.y,r:60}}},
 {id:'shoot',t:'사격',ev:'hits',n:3,
  b:function(){return tk('<b>마우스</b>로 조준(십자선)하고 <b>좌클릭</b>으로 쏩니다. 노란 <b>표적</b>을 3번 맞혀 보세요.','오른쪽 <b>조준 조이스틱</b>을 밀어 조준하고, 많이 당기면 발사됩니다. 표적을 3번 맞혀 보세요.')+' 총소리는 주변 스캐브에게 들립니다.'},
  target:function(){return tutNearDummy(false)}},
 {id:'head',t:'헤드샷',ev:'head',n:1,
  b:function(){return '머리를 맞히면 피해가 <b>2배</b>입니다 (헬멧이 있으면 막힐 수 있음). 가까운 표적을 노리고, 멈춰서 '+tk('<kbd>C</kbd> 살금걸음','살금걸음')+'으로 쏘면 <b>조준 원(십자선 둘레)이 절반으로 줄고</b> 탄이 덜 퍼집니다. 서 있을 때와 원 크기를 비교해 보세요. 머리 맞히기 1회.'},
  target:function(){return tutNearDummy(false)}},
 {id:'reload',t:'재장전',ev:'rel',n:1,
  b:function(){return tk('<kbd>R</kbd> 로 재장전합니다.','<b>R</b> 버튼으로 재장전합니다.')+' 탄창이 비면 자동으로 시작되지만, 교전 사이 틈에 미리 해 두는 게 안전합니다. 재장전 중에는 쏠 수 없습니다.'}},
 {id:'swap',t:'무기 교체',
  b:function(){return tk('<kbd>1</kbd> 주무기 · <kbd>2</kbd> 주무기2 · <kbd>3</kbd> 보조무기 · <kbd>4</kbd> 칼. 지금 <b>3번</b>을 눌러 보조무기(권총)를 꺼내 보세요.','화면 왼쪽의 무기 칸에서 <b>3번</b>을 눌러 보조무기(권총)를 꺼내 보세요.')},
  enter:function(){if(P.cur===2)selectSlot(0)},ok:function(){return P.cur===2}},
 {id:'knife',t:'칼 공격',ev:'kh',n:1,
  b:function(){return tk('<b>우클릭</b> 또는 <kbd>V</kbd> 로 칼을 휘두릅니다 (사거리 짧음).','<b>V</b> 버튼으로 칼을 휘두릅니다 (사거리 짧음).')+' 사격선 옆 <b>근접 표적</b>은 등을 돌리고 있습니다. 살금살금 <b>뒤로 다가가</b> 베면 피해 2.4배 + 5초 기절!'},
  target:function(){return tutKnifeDummy()}},
 {id:'door',t:'보급 창고로',reach:true,
  b:function(){return '사격장 뒷벽 가운데 출구를 지나 <b>보급 창고</b> 입구로 가세요. 벽에 막혀 있으면 총알도, 시야도 막힙니다.'},
  target:function(){return {x:TX.door.x,y:TX.door.y,r:70}}},
 {id:'search',t:'상자 수색',ev:'open',n:1,
  b:function(){return '상자에 가까이 가면 <kbd>E</kbd> 안내가 뜹니다. '+tk('<kbd>E</kbd> 를 눌러','<b>E</b> 버튼으로')+' <b>군용 보급 상자</b>를 열어 보세요. 다시 누르면 닫힙니다.'},
  target:function(){return {x:TX.crateA.x,y:TX.crateA.y,r:34}}},
 {id:'take',t:'물건 챙기기',ev:'took',n:1,
  b:function(){return tk('물건 칸을 <b>클릭</b>하면 가방으로 들어옵니다. <kbd>F</kbd> 는 가장 비싼 물건 자동 획득, <b>모두 가져가기</b> 버튼도 있습니다.','물건 칸을 <b>탭</b>하면 가방으로 들어옵니다. <b>F</b> 는 가장 비싼 물건 자동 획득입니다.')+' 가방 칸은 한정되어 있고, 죽으면 전부 잃습니다.'}},
 {id:'equip',t:'장비 착용',
  b:function(){return tk('<kbd>Tab</kbd> 으로 가방을 열고,','🎒 버튼으로 가방을 열고,')+' <b>방탄 헬멧</b>을 클릭해 착용해 보세요 (상자에서 헬멧을 못 챙겼다면 다시 가져오세요). 방탄 등급이 높을수록 총알을 잘 막습니다.'},
  ok:function(){return !!P.eq.helmet}},
 {id:'heal',t:'치료',ev:'heal',n:1,
  enter:function(){P.hp=Math.min(P.hp,45);toast('총상을 입었습니다! 체력 '+Math.ceil(P.hp),'#e0533f')},
  b:function(){return tk('<kbd>H</kbd> 를 눌러','<b>H</b> 버튼으로')+' 치료 아이템(붕대)을 사용하세요. 치료 중에는 느려지고 쏠 수 없으니 <b>엄폐물 뒤</b>에서 쓰는 게 좋습니다. 가방의 치료 아이템을 클릭해도 됩니다.'}},
 {id:'foe',t:'스캐브 처치',ev:'foeKill',n:1,
  b:function(){return '오른쪽 <b>연습 적</b> 구역에 스캐브 1명이 서 있습니다 (연습용이라 약하고, 체력이 20 밑으로는 안 떨어집니다). 스캐브는 <b>정면 부채꼴 안에서만</b> 나를 보고, 등 뒤의 소리는 못 듣습니다. 뒤로 돌아 베거나, 엄폐물 뒤에서 쏴 보세요.'},
  target:function(){var f=tutFoe();return f?{x:f.x,y:f.y,r:30}:null}},
 {id:'corpse',t:'시체 수색',ev:'corpse',n:1,
  b:function(){return '쓰러뜨린 스캐브는 <b>시체</b>가 되어 장비와 탄약을 남깁니다. 가까이 가서 '+tk('<kbd>E</kbd>','<b>E</b> 버튼')+'로 수색해 보세요.'},
  target:function(){var c=tutCorpse();return c?{x:c.x,y:c.y,r:30}:null}},
 {id:'extract',t:'탈출',last:true,
  b:function(){return '오른쪽 끝 <b>탈출 지점</b>(초록 원)에 들어가 <b>3초</b>간 버티면 탈출합니다. 실전에서는 6초이며, 탈출해야만 전리품이 보관함으로 들어옵니다.'},
  target:function(){return {x:TX.ext.x,y:TX.ext.y,r:80}}}
];
function tutNearDummy(knife){var b=null,bd=1e9;scavs.forEach(function(s){if(!s.dummy||s.dead||!!s.knifeD!==!!knife)return;var d=dist(s.x,s.y,P.x,P.y);if(d<bd){bd=d;b=s}});return b?{x:b.x,y:b.y,r:26}:null}
function tutKnifeDummy(){var s=scavs.filter(function(q){return q.dummy&&q.knifeD&&!q.dead})[0];return s?{x:s.x,y:s.y,r:26}:null}
function tutFoe(){return scavs.filter(function(q){return q.tutFoe&&!q.dead})[0]||null}
function tutCorpse(){var f=scavs.filter(function(q){return q.tutFoe&&q.dead})[0];if(!f)return null;return conts.filter(function(c){return c.corpse&&dist(c.x,c.y,f.x,f.y)<4})[0]||null}
function tutRender(){
  var el=$('tutHud'),st=TPS[TP.i];if(!el||!st)return;
  el.innerHTML='<div class="tph"><span>연습 '+(TP.i+1)+' / '+TPS.length+'</span><span class="tpa">'+(st.last?'':'<button type="button" class="btn sm" data-tp="skip">건너뛰기</button>')+'<button type="button" class="btn sm" data-tp="exit">나가기</button></span></div><h4>'+st.t+'</h4><p>'+st.b()+'</p>'+(st.ev?'<div class="tpb"><i id="tpBar"></i></div>':'');
  el.hidden=false;TP.barW=-1;
}
function tutNext(skipped){
  if(!TP)return;var st=TPS[TP.i];
  if(!skipped&&st){toast('✔ '+st.t+' 완료','#79b665');sfxTick(760,.09,.07,'triangle');setTimeout(function(){sfxTick(1020,.1,.06,'triangle')},90)}
  if(TP.i<TPS.length-1)TP.i++;
  TP.b=Object.assign({},TP.c);TP.entered=false;tutRender();
}
function tutTick(dt){
  if(!TP||!R||!R.tut||!P)return;
  var c=TP.c,i,s;
  var mv=Math.hypot(P.x-TP.lx,P.y-TP.ly);TP.lx=P.x;TP.ly=P.y;if(mv<60)c.dist+=mv;
  if(P.sprint&&P.spd>0)c.sprintT+=dt;
  if(P.sneak&&P.spd>0)c.sneakT+=dt;
  var rn=!!P.rel;if(rn&&!TP.relPrev)c.rel++;TP.relPrev=rn;
  if(P.heal)TP.healPrev=true;else if(TP.healPrev){TP.healPrev=false;c.heal++}
  var lc=lootC;if(lc&&lc!==TP.lcPrev){c.open++;if(lc.corpse)c.corpse++}TP.lcPrev=lc;
  var cs=tutCrSum();if(cs<TP.crPrev)c.took++;TP.crPrev=cs;
  /* 표적은 쓰러져도 3초 뒤 일어선다 */
  for(i=0;i<scavs.length;i++){s=scavs[i];if(s.dummy&&s.dead){s.rsT-=dt;if(s.rsT<=0){s.dead=false;s.hp=s.maxhp;s.hpShow=0}}}
  /* 연습 중에는 탄이 떨어지지 않는다 */
  [['c556',90],['c9',51]].forEach(function(q){var g=P.ga[q[0]];if(g&&g.n<30)g.n=q[1]});
  var lowP=!!lootC||!$('inv').hidden;if(lowP!==TP.low){TP.low=lowP;$('tutHud').classList.toggle('low',lowP)}
  var st=TPS[TP.i];if(!st)return;
  if(!TP.entered){TP.entered=true;TP.b=Object.assign({},c);if(st.enter)st.enter();tutRender()}
  var done=false;
  if(st.ev){var pr=clamp((c[st.ev]-TP.b[st.ev])/st.n,0,1);if(Math.abs(pr-TP.barW)>.01){TP.barW=pr;var bar=$('tpBar');if(bar)bar.style.width=(pr*100)+'%'}if(pr>=1)done=true}
  if(st.reach){var tg=st.target();if(tg&&dist(P.x,P.y,tg.x,tg.y)<(tg.r||60))done=true}
  if(st.ok&&st.ok())done=true;
  if(done&&!st.last)tutNext(false);
}
function drawTutWorld(now){
  var L=TX.line;
  ctx.save();ctx.strokeStyle='rgba(232,163,58,.55)';ctx.lineWidth=4;ctx.setLineDash([18,12]);
  ctx.beginPath();ctx.moveTo(L.x,492);ctx.lineTo(L.x,928);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(232,163,58,.85)';ctx.font='700 13px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('사격선',L.x,514);
  ctx.restore();
}
function drawTutGuide(now){
  if(!TP)return;var st=TPS[TP.i];if(!st||!st.target)return;var tg=st.target();if(!tg)return;
  var sx=CW/2+(tg.x-cam.x)*SC,sy=CH/2+(tg.y-cam.y)*SC,m=46,pul=.5+.5*Math.sin(now*4);
  ctx.save();ctx.lineWidth=3;
  if(sx>m&&sx<CW-m&&sy>m&&sy<CH-m){
    var rr=(tg.r||40)*SC*.6+12+pul*6;
    ctx.strokeStyle='rgba(232,163,58,'+(.55+.4*pul)+')';ctx.beginPath();ctx.arc(sx,sy,rr,0,TAU);ctx.stroke();
    ctx.fillStyle='#e8a33a';ctx.beginPath();ctx.moveTo(sx,sy-rr-4);ctx.lineTo(sx-8,sy-rr-18);ctx.lineTo(sx+8,sy-rr-18);ctx.closePath();ctx.fill();
  }else{
    var cx=CW/2,cy=CH/2,dx=sx-cx,dy=sy-cy,k=Math.min((CW/2-m)/Math.abs(dx||1e-6),(CH/2-m)/Math.abs(dy||1e-6)),ex=cx+dx*k,ey=cy+dy*k,a=Math.atan2(dy,dx);
    ctx.translate(ex,ey);ctx.rotate(a);
    ctx.fillStyle='rgba(232,163,58,'+(.7+.3*pul)+')';ctx.strokeStyle='rgba(0,0,0,.6)';
    ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,-12);ctx.lineTo(-4,0);ctx.lineTo(-10,12);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.rotate(-a);ctx.fillStyle='#e8a33a';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText(Math.round(dist(P.x,P.y,tg.x,tg.y)/12)+'m',0,-20);
  }
  ctx.restore();
}
function startTutorialRaid(){
  if(state!=='menu')return;
  if(tutI>=0){tutI=-1;tutClear();$('tutCard').hidden=true}
  if($('tutAsk'))$('tutAsk').hidden=true;
  SAVE.tut=1;persist();
  var mp=TMAP;W=mp.W;H=mp.H;MF=Math.hypot(W,H)/Math.hypot(3600,2800);
  mmc.width=240;mmc.style.width=mmc.width+'px';mmc.height=Math.round(mmc.width*H/W);
  R={time:mp.time,total:mp.time,start:performance.now(),spIdx:0,near:null,visPoly:[],cand:[],mode:MODES.n,map:mp,clock:0,alarm:{t:0,x:0,y:0,cd:0},bliz:{on:false,next:1e9,end:0,k:0},bz:1,bk:1,capKeys:[],safeKeys:[],mines:[],mineZ:[],radZ:[],rl:0,mdef:0,pt:0,myAmmo:[],tut:true};
  sneakOn=false;NAV=null;
  TP={i:0,entered:false,barW:-1,lx:TX.spawn.x,ly:TX.spawn.y,relPrev:false,healPrev:false,lcPrev:null,crPrev:0,cA:null,cB:null,
    c:{dist:0,sprintT:0,sneakT:0,hits:0,head:0,rel:0,kh:0,open:0,corpse:0,took:0,heal:0,foeKill:0}};
  TP.b=Object.assign({},TP.c);
  bullets=[];parts=[];floaters=[];ghosts=[];blasts=[];scavs=[];thrown=[];thrZ=[];covW=[];drones=[];scouts=[];cdrones=[];clusQ=[];thrCdT=0;lootC=null;txtCache={};prints=[];VIS_R=VIS_BASE;
  tutBuildMap();
  P=tutNewPlayer(spawns[0]);
  tutDummy(1000,640,Math.PI,'근거리 표적',150);
  tutDummy(1130,830,Math.PI,'표적',150);
  tutDummy(1250,590,Math.PI,'원거리 표적',150);
  var kd=tutDummy(880,820,0,'근접 표적',400);kd.knifeD=true;
  var f=spawnScav(TX.foe.x,TX.foe.y,1);f.tutFoe=true;f.tutHold=true;f.ang=0;f.helmet=null;f.armor=null;f.w=newW('makarov',1);f.ac=1;f.ammo=40;f.hp=f.maxhp=120;f.reactT=.9;f.aimNeed=.8;
  scavs.push(f);
  R.startVal=0;
  buildMiniStatic();
  cam.x=P.x;cam.y=P.y;
  state='raid';paused=false;if(TI.on)tuiEnter();
  ['menu','result','pause'].forEach(function(id){$(id).hidden=true});
  $('hud').hidden=false;$('loot').hidden=true;$('inv').hidden=true;
  $('toasts').innerHTML='';
  resize();$('stage').focus();
  toast('연습 맵입니다 · 장비와 돈은 소모되지 않고, 여기서 얻은 물건도 보관함에 들어가지 않습니다','#e8a33a');
  tutRender();
}
function tutFinish(kind){
  var ok=kind==='extract';
  state='result';closeLoot();$('inv').hidden=true;$('hud').hidden=true;$('tutHud').hidden=true;
  SAVE.tut=1;if(ok)SAVE.tutDone=1;persist();
  TP=null;
  $('resBox').innerHTML=ok?
    '<h2 class="ok">튜토리얼 완료</h2><p class="why">이동 · 사격 · 재장전 · 상자 수색 · 장비 착용 · 치료 · 스캐브 처치 · 탈출까지 모두 해 봤습니다. 연습 맵에서 얻은 물건은 보관함에 들어가지 않습니다. 이제 메인 화면에서 맵과 작전 모드를 고르고 실전에 출격해 보세요.</p><div class="btns"><button class="btn" id="tutCards" type="button">메뉴 화면 설명 보기</button><button class="btn" id="tutAgain" type="button">연습 맵 다시 하기</button><button class="btn primary" id="again" type="button">보관함으로</button></div>':
    '<h2>연습 종료</h2><p class="why">연습을 중단했습니다. 장비와 돈은 그대로입니다. 메인 화면의 🎯 연습 맵 버튼으로 언제든 다시 할 수 있습니다.</p><div class="btns"><button class="btn" id="tutAgain" type="button">처음부터 다시</button><button class="btn primary" id="again" type="button">보관함으로</button></div>';
  $('result').hidden=false;
}
$('tutHud').addEventListener('click',function(e){
  var b=e.target.closest('[data-tp]');if(!b||!TP)return;
  if(b.dataset.tp==='skip')tutNext(true);
  else if(b.dataset.tp==='exit'){paused=false;$('pause').hidden=true;endRaid('quit')}
});

/* v79: 기본 세팅(출격 기록 없음)으로 처음 시작하면 튜토리얼을 볼지 묻는다 */
var TUT=[
  {tab:'stash',sel:'.maps',t:'맵과 작전 모드',b:'<p>먼저 <b>맵</b>을 고르고, 아래에서 <b>작전 모드</b>를 고릅니다.</p><ul><li>정규 모드는 적이 약하고 전리품도 평범합니다</li><li>위 모드일수록 적과 전리품이 강해지지만 최소 장비 가치가 필요합니다</li></ul>'},
  {tab:'stash',sel:'#hubBody .split>.pane:first-child',t:'다음 탐사 장비',b:'<p>여기 담긴 것만 들고 출격합니다.</p><ul><li>무기·방어구를 장착하고 탄약·치료템 수량을 고르세요</li><li>헷갈리면 <b>최고 장비 자동 선택</b> 버튼 하나면 됩니다</li><li>가방 슬롯을 넘기면 출격할 수 없습니다</li></ul>'},
  {tab:'stash',sel:'#hubBody .split>.pane:last-child',t:'창고',b:'<p>가진 모든 물건이 보관됩니다. <b>장착 · 담기</b>로 왼쪽 출격 장비에 챙기세요.</p><p>탈출에 성공하면 가져온 전리품이 전부 여기로 들어옵니다.</p>'},
  {tab:'shop',sel:'#tabs',t:'상점',b:'<p>현금으로 무기·방어구·탄약·의료품을 삽니다 (시세의 125%).</p><p>무기마다 쓰는 탄종이 다르니 <b>탄약</b>도 꼭 함께 사세요.</p>'},
  {tab:'sell',sel:'#tabs',t:'판매처',b:'<p>창고 물건은 여기서 팝니다 (시세의 70%).</p><p>레이드에서 주워 온 <b>물품</b>은 팔기 위한 것이니 <b>물품 전부 판매</b>로 한 번에 현금화하세요.</p>'},
  {tab:'craft',sel:'#tabs',t:'제작소',b:'<p>맵마다 나오는 재료와 지뢰 부품으로 지뢰·투척류·치료템을 만듭니다.</p><p>처음엔 몰라도 괜찮습니다. 재료가 모이면 들러 보세요.</p>'},
  {tab:'stash',sel:'#go',t:'출격과 조작',b:'<ul><li><b>WASD</b> 이동 · <b>Shift</b> 달리기 · <b>마우스</b> 조준·좌클릭 사격 · <b>R</b> 재장전</li><li><b>E</b> 상자·시체 수색 · <b>Tab</b> 인벤토리 · <b>H</b> 치료</li><li>미니맵의 <b>탈출 지점</b>에 들어가 잠시 버티면 탈출합니다</li><li>죽으면 들고 간 모든 것을 잃습니다. 위험하면 욕심 내지 말고 빠지세요</li></ul>'}
];
var tutI=-1;
function tutClear(){var o=document.querySelectorAll('.tutHL');for(var i=0;i<o.length;i++)o[i].classList.remove('tutHL')}
function tutShow(){
  var st=TUT[tutI];HUB.tab=st.tab;HUB.confirm='';renderHub();tutClear();
  var el=document.querySelector(st.sel);if(el){el.classList.add('tutHL');try{el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){el.scrollIntoView()}}
  var last=tutI===TUT.length-1;
  $('tutCard').innerHTML='<div class="st">튜토리얼 '+(tutI+1)+' / '+TUT.length+'</div><h3>'+st.t+'</h3>'+st.b+'<div class="btns"><button class="btn sm" type="button" data-tut="end">그만 보기</button>'+(tutI>0?'<button class="btn sm" type="button" data-tut="prev">이전</button>':'')+'<button class="btn sm primary" type="button" data-tut="'+(last?'done':'next')+'">'+(last?'시작하기':'다음')+'</button>'+(last?'<button class="btn sm primary" type="button" data-tut="map">🎯 연습 맵에서 해보기</button>':'')+'</div>';
  $('tutCard').hidden=false;
}
function tutStart(){SAVE.tut=1;persist();$('tutAsk').hidden=true;tutI=0;tutShow()}
function tutEnd(){tutI=-1;tutClear();$('tutCard').hidden=true;HUB.tab='stash';renderHub()}
$('tutCard').addEventListener('click',function(e){
  var b=e.target.closest('[data-tut]');if(!b)return;var a=b.dataset.tut;
  if(a==='map'){tutEnd();startTutorialRaid();return}
  if(a==='next'&&tutI<TUT.length-1){tutI++;tutShow()}else if(a==='prev'&&tutI>0){tutI--;tutShow()}
  else{tutEnd();if(a==='done'){var g=$('go');if(g){g.classList.add('tutHL');setTimeout(function(){g.classList.remove('tutHL')},2500)}}}
});
$('tutGo').addEventListener('click',tutStart);
$('tutMapGo').addEventListener('click',startTutorialRaid);
$('tutMapBtn').addEventListener('click',startTutorialRaid);
$('tutBtn').addEventListener('click',function(){if(state==='menu')tutStart()});
$('tutSkip').addEventListener('click',function(){SAVE.tut=1;persist();$('tutAsk').hidden=true;hubMsg('튜토리얼은 📖 튜토리얼 버튼으로 언제든 다시 볼 수 있습니다','#8e978a')});
function isDefaultSetup(){return !SAVE.tut&&!(SAVE.raids>0)&&!(SAVE.ext>0)&&!(SAVE.dead>0)}
tuiBuild();applyTouchUI();if(freshLD)defaultLD();resize();renderHub();
if(isDefaultSetup())$('tutAsk').hidden=false;
requestAnimationFrame(frame);if(window.__lsFallback)hubMsg("이 뷰어에서는 저장이 막혀 있어 닫으면 진행이 사라집니다 (Chrome으로 열면 저장됩니다)","#e8a33a");

/* ===== v129: 멀티플레이 1단계 훅 — 같은 시드로 출격, 끝나면 저장 원상복구(1단계는 시험용이라 보관함에 영향 없음) ===== */
(function(){
var snap=null,live=null; /* v192: live = 실전 라운드에서 들고 나간 장비 사본 (무효 처리용) */
function seedRng(a){a=a>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function restore(){
  if(!snap)return;var o=JSON.parse(snap);snap=null;
  Object.keys(SAVE).forEach(function(k){delete SAVE[k]});Object.keys(o).forEach(function(k){SAVE[k]=o[k]});
  window.__mpOn=false;window.__noPersist=false;try{renderHub()}catch(e){}
}
window.MPH={
  /* v192: 실전 라운드 출격 가능 여부. 문제가 있으면 이유를, 없으면 '' 을 돌려준다 */
  check:function(mode){
    if(state!=='menu')return '메인 화면에 있어야 합니다';
    normSave();fixLD();var m=MODES[mode]||MODES.n;
    if(ldValue()<m.minVal)return '['+m.name+'] 최소 장비 가치 ₩'+fmt(m.minVal)+' 이상이 필요합니다';
    if(ldUsed()>ldCap())return '가방 슬롯을 초과했습니다';
    return ''},
  isReal:function(){return !!live},
  /* 실전 라운드 중 방 연결이 끊기면: 들고 나간 장비를 돌려주고 라운드를 없던 일로 */
  voidRaid:function(){
    if(!live||state!=='raid')return false;
    var k=live;live=null;closeLoot();P=k;bankRaid();
    if(!SAVE.kitRem)SAVE.kitRem={};Object.keys(k.kitRem||{}).forEach(function(m){if(k.kitRem[m]>0)SAVE.kitRem[m]=k.kitRem[m]});
    state='menu';['result','hud','pause','loot','inv'].forEach(function(id){$(id).hidden=true});$('menu').hidden=false;R=null;P=null;
    window.__mpOn=false;persist();try{if(window.XZC)XZC.flush()}catch(e){}try{renderHub()}catch(e){}
    return true},
  maps:function(){return Object.keys(MAPS).filter(function(k){return !MAPS[k].tut&&!MAPS[k].ally}).map(function(k){var b=MPH.bigMap(MAPS[k]);return {id:k,name:MAPS[k].name,big:b!==MAPS[k],W:b.W,H:b.H}})},
  /* 멀티 전용 확장 맵: 가로·세로 1.4배(넓이 약 2배). 건물·엄폐물·상자·스캐브 수도 넓이만큼, 시간은 1.25배.
     좌표가 고정된 실내 맵(지하 연구소·병원)은 구조상 그대로 둔다 */
  BIG:1.4,
  bigMap:function(m){
    if(!m||m.lab||m.hosp||m.tut||m.ally)return m;
    var f=MPH.BIG,a=f*f,c={};Object.keys(m).forEach(function(k){c[k]=m[k]});
    c.W=Math.round(m.W*f/20)*20;c.H=Math.round(m.H*f/20)*20;c.mk=a;
    c.bn=Math.round(m.bn*a);c.cv=Math.round(m.cv*a);c.out=Math.round(m.out*a);c.sm=m.sm*a;c.time=Math.round(m.time*1.25/60)*60;
    if(m.shaft){c.shG=[5,4];c.radN=10}
    return c},
  modes:function(){return Object.keys(MODES).map(function(k){return {id:k,name:MODES[k].name}})},
  curMap:function(){return SAVE.map},curMode:function(){return SAVE.mode},
  state:function(){return state},
  start:function(o){
    if(state!=='menu'||!MAPS[o.map])return false;
    if(o.real&&MPH.check(o.mode))return false;
    live=null;
    snap=JSON.stringify(SAVE);var pm=SAVE.map,pd=SAVE.mode,orig=Math.random;
    SAVE.map=o.map;if(MODES[o.mode])SAVE.mode=o.mode;
    window.__noPersist=!o.real;window.__mpOn=true;
    var om=MAPS[o.map];MAPS[o.map]=MPH.bigMap(om);
    window.__mpCfg={n:Math.max(1,o.n|0),idx:Math.max(0,o.idx|0),co:!!o.co,teams:o.teams};
    Math.random=seedRng(o.seed);window.__mpRs=function(k){Math.random=seedRng((o.seed^Math.imul(k,0x9E3779B1))>>>0)};
    try{startRaid()}catch(e){window.__mpRs=null;window.__mpCfg=null;MAPS[o.map]=om;Math.random=orig;SAVE.map=pm;SAVE.mode=pd;restore();if(o.real)persist();throw e}
    window.__mpRs=null;window.__mpCfg=null;MAPS[o.map]=om;Math.random=orig;SAVE.map=pm;SAVE.mode=pd;
    if(state!=='raid'){restore();if(o.real)persist();return false}
    if(o.real){ /* 실전: 되돌리지 않고 그대로 저장한다 */
      snap=null;live=JSON.parse(JSON.stringify({eq:P.eq,w:P.w,inv:P.inv,ga:P.ga,pouch:P.pouch,kitRem:P.kitRem}));
      persist();try{if(window.XZC)XZC.flush()}catch(e){}
    }
    MPH.startSigV=MPH.sig();
    if(R.mpAll)detBuild(o.seed);
    return true},
  abort:function(){if(state==='raid'){try{endRaid('mia')}catch(e){}}},
  seedProbe:function(seed,map,mode){ /* 테스트용: 같은 시드로 상자 내용 요약 */
    var ok=MPH.start({seed:seed,map:map,mode:mode});if(!ok)return null;
    return MPH.sig()},
  raw:function(){return conts.map(function(c){return [Math.round(c.x),Math.round(c.y),c.tier,c.name,c.items.map(function(i){return i.k+(i.name||i.id||i.cal||'')+(i.n||'')}).join(',')]})},
  sig:function(){
    var sig=JSON.stringify(conts.map(function(c){return [Math.round(c.x),Math.round(c.y),c.tier,c.items.length,c.items.map(function(i){return i.k+(i.name||i.id||i.cal||'')+(i.n||'')}).join(',')]}))+'|'+JSON.stringify(scavs.map(function(c){return [Math.round(c.x),Math.round(c.y),c.tier||0]}));
    var h=0,hc=0,k=sig.indexOf('|[[');for(var i=0;i<sig.length;i++){h=(h*31+sig.charCodeAt(i))|0;if(i<k)hc=(hc*31+sig.charCodeAt(i))|0}
    return {h:h,hc:hc,conts:conts.length,scavs:scavs.length}},
  forceReset:function(){live=null;window.__mpOn=false;state='menu';$('result').hidden=true;$('hud').hidden=true;$('menu').hidden=false;R=null;P=null;restore()}
};
setInterval(function(){if(state!=='menu')return;if(snap)restore();if(live){live=null;window.__mpOn=false}},700);
})();

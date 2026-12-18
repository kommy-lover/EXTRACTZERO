/* ===== v129: 멀티플레이 1단계 — 방 생성 · 6자리 코드 · 참가 · 대기실 · 시작 · 시드 공유 =====
   연결: WebRTC DataChannel (방장 = 스타의 중심). 시그널링: Firestore rooms/{code}/sig/{sid}.
   방장이 나가면 모두 종료(결정 사항). 전투·스캐브·보관함 연동은 이후 단계. */
(function(){
'use strict';
var AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/* v233: 중계(TURN) 서버. 직접 연결이 막힌 네트워크(휴대폰 데이터·학교·회사)에서 필요하다.
   metered.ca 대시보드의 iceServers 배열 안 항목들을 아래 대괄호 [ ] 안에 그대로 붙여 넣는다. */
var TURN=[
];
var ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}].concat(TURN)};
var HAS_TURN=TURN.some(function(x){return /^turns?:/.test([].concat(x.urls)[0])});
var MAXP_DEF=6,TTL=12*36e5,GAME_T={w:1,z:1,zf:1,zm:1,zd:1,za:1,cc:1,cy:1,cz:1,co:1,cl:1,s:1,b:1,hit:1,mel:1,die:1,ext:1,gone:1,cs:1,cq:1,cd:1,cn:1,cp:1,ca:1,ck:1,rv:1,hl:1,cg:1,ch:1};
function $(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var IV=null,SENT={},SENTT={};
/* v207: 초대 버튼은 보낸 뒤 8초만 잠그고 다시 누를 수 있다. 방이 바뀌면 처음부터 */
function invWait(u){return SENT[u]==='ok'&&Date.now()-(SENTT[u]||0)<8000}
var M={banned:{},drops:{},resuming:false,backs:{},backSent:false,phase:'idle',code:'',host:false,sid:'',name:'',uid:'',max:MAXP_DEF,map:'o',mode:'n',co:false,style:'solo',rule:'friendly',rev:1,agreed:0,players:[],peers:{},unsubs:[],pc:null,dc:null,err:'',busy:false,seed:0,hostGone:false};

/* ---------- 스타일 + 모달 ---------- */
var css=document.createElement('style');
css.textContent='#mpMod{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:16px}#mpMod.open{display:flex}'+
'#mpBox{width:min(400px,100%);max-height:100%;overflow:auto;background:#161a15;border:1px solid #4a5246;padding:16px;color:#e4e1d3;font:400 13px/1.5 "Noto Sans KR",sans-serif}'+
'#mpBox h3{margin:0 0 10px;font:900 18px/1.2 "Noto Sans KR",sans-serif}#mpBox .note{color:#9aa293;font-size:12px;margin:6px 0}#mpBox .msg{color:#ff9a86;min-height:18px;font-size:12px;margin:6px 0}'+
'#mpBox .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#mpBox .row>*{flex:1}#mpBox button,#mpBox select,#mpBox input{font:700 13px "Noto Sans KR",sans-serif;padding:9px 10px;border-radius:2px;border:1px solid #4a5246;background:#1d231c;color:#cfe3c4}'+
'#mpBox button{cursor:pointer}#mpBox button.pri{background:#79b665;color:#10130f;border-color:#79b665}#mpBox button:disabled{opacity:.45;cursor:default}'+
'#mpBox input{width:100%;box-sizing:border-box;text-transform:uppercase;letter-spacing:.35em;text-align:center;font-size:20px}'+
'#mpCode{font:900 34px/1.1 monospace;letter-spacing:.3em;text-align:center;padding:10px 0;color:#9fe08a;user-select:all}'+
'#mpBox .pl{display:flex;justify-content:space-between;padding:6px 8px;border:1px solid #2c332a;margin-top:4px;background:#12160f}#mpBox .pl b{color:#cfe3c4}#mpBox .pl i{color:#e8a33a;font-style:normal;font-size:11px}'+
'#mpBox label{display:block;font-size:11px;color:#9aa293;margin:8px 0 3px}';
document.head.appendChild(css);
var mod=document.createElement('div');mod.id='mpMod';mod.innerHTML='<div id="mpBox"></div>';document.body.appendChild(mod);
['keydown','keyup','keypress'].forEach(function(t){mod.addEventListener(t,function(e){e.stopPropagation()})});
mod.addEventListener('pointerdown',function(e){if(e.target===mod&&M.phase==='idle')close()});
function open(){mod.classList.add('open');view()}
function close(){mod.classList.remove('open');chSync()}

/* ---------- Firebase 접근 ---------- */
function fbReady(){return window.firebase&&firebase.apps&&firebase.apps.length}
function waitFb(cb){var n=0;(function t(){if(fbReady())return cb(null);if(++n>50)return cb(new Error('nofb'));setTimeout(t,200)})()}
function me(){try{return firebase.auth().currentUser}catch(e){return null}}
function db(){return firebase.firestore()}
function nameOf(u){return u&&u.email?u.email.replace('@extractzero.game',''):'player'}
function rcode(){var s='';for(var i=0;i<6;i++)s+=AL.charAt(Math.floor(Math.random()*AL.length));return s}
function errTxt(e){var c=e&&e.code||'';if(c==='resource-exhausted')return '서버 무료 사용량을 초과했습니다. 내일 다시 시도하세요';if(c==='permission-denied')return '서버 규칙에 rooms 가 없습니다 (firestore.rules 를 게시하세요)';return '오류: '+(c||(e&&e.message)||'알 수 없음')}
/* v233: 후보를 다 모을 때까지 기다리지 않는다. 외부 주소(중계를 쓰면 중계 주소)가 나오면 잠깐 뒤 바로 보낸다 */
function waitIce(pc,ms){return new Promise(function(res){
  if(pc.iceGatheringState==='complete')return res();
  var d=false,soon=0;function f(){if(d)return;d=true;res()}
  pc.addEventListener('icegatheringstatechange',function(){if(pc.iceGatheringState==='complete')f()});
  pc.addEventListener('icecandidate',function(e){
    if(!e.candidate)return f();
    var want=HAS_TURN?/ typ relay/:/ typ srflx/;
    if(!soon&&want.test(e.candidate.candidate))soon=setTimeout(f,500)});
  setTimeout(f,ms||5000)})}
function tx(dc,o){try{if(dc&&dc.readyState==='open')dc.send(JSON.stringify(o));return true}catch(e){return false}}

/* ---------- 정리 ---------- */
function unsubAll(){M.unsubs.forEach(function(u){try{u()}catch(e){}});M.unsubs=[]}
function reset(msg){
  SENT={};SENTT={};M.drops={};M.banned={};M.resuming=false;
  unsubAll();
  Object.keys(M.peers).forEach(function(k){try{M.peers[k].dc.close()}catch(e){}try{M.peers[k].pc.close()}catch(e){}});
  try{if(M.dc)M.dc.close()}catch(e){}try{if(M.pc)M.pc.close()}catch(e){}
  try{if(window.MPG){MPG.out=null;MPG.stop()}}catch(e){}
  M.phase='idle';M.code='';M.host=false;M.agreed=0;M.rev=1;M.players=[];M.peers={};M.pc=null;M.dc=null;M.busy=false;M.hostGone=false;M.err=msg||'';
  chClear();
}
function dropRoomDoc(c){
  try{db().collection('rooms').doc(c).collection('sig').get().then(function(q){q.forEach(function(d){d.ref.delete().catch(function(){})})}).catch(function(){})}catch(e){}
  try{db().collection('rooms').doc(c).delete().catch(function(){})}catch(e){}
}
function leave(){
  if(M.host&&M.code&&fbReady()){
    var c=M.code;Object.keys(M.peers).forEach(function(k){tx(M.peers[k].dc,{t:'end',why:'host-left'})});
    dropRoomDoc(c);
  }
  reset('');view();
}
/* v134: 모두 출격을 마치면(탈출·사망·나감) 방을 닫는다 — 안 그러면 방이 '진행 중'으로 계속 남는다 */
function roundEnd(){
  M.phase='lobby';M.backs={};M.drops={};M.rev++;M.agreed=0;M.err='';
  try{MPG.out=null;MPG.stop()}catch(e){}
  updRoom({state:'lobby'});
  Object.keys(M.peers).forEach(function(k){if(M.peers[k].ready)tx(M.peers[k].dc,{t:'rend'})});
  banner('방이 유지됩니다 · 🌐 에서 다음 판을 시작하세요');
  bcast();
}
function allDone(){
  if(M.phase!=='playing'||MPH.state()==='raid')return false;
  var l=[];try{l=MPG.list()}catch(e){}
  return l.every(function(r){return r&&(r.dead||r.gone||r.drop)});
}
setInterval(function(){
  if(M.phase!=='playing')return;
  /* v208: 출격이 끝나도 방은 유지한다. 참가자는 메인 화면으로 돌아오면 방장에게 알리고, 모두 돌아오면 방장이 방을 대기실로 되돌린다 */
  if(!M.host){if(MPH.state()==='menu'&&!M.backSent){M.backSent=true;tx(M.dc,{t:'back'})}return}
  if(MPH.state()==='menu'&&M.players.every(function(p){return p.host||M.backs[p.id]}))roundEnd();
},700);
window.addEventListener('beforeunload',function(){if(M.phase!=='idle'){if(M.host){Object.keys(M.peers).forEach(function(k){tx(M.peers[k].dc,{t:'end',why:'host-left'})});try{db().collection('rooms').doc(M.code).delete()}catch(e){}}else{tx(M.dc,{t:'bye'})}}});

/* ---------- 방장 ---------- */
function publicPlayers(){return M.players.map(function(p){return {id:p.id,name:p.name,host:!!p.host,team:p.team||1,ok:!!p.host||p.agree===M.rev}})}
function bcast(){var o={t:'lobby',players:publicPlayers(),max:M.max,map:M.map,mode:M.mode,host:M.sid,style:M.style,rule:M.rule,rev:M.rev};Object.keys(M.peers).forEach(function(k){if(M.peers[k].ready)tx(M.peers[k].dc,o)});view()}
function uniqueName(n){var base=n,i=2,ex=function(x){return M.players.some(function(p){return p.name===x})};while(ex(n))n=base+'#'+(i++);return n}
function createRoom(){
  if(M.busy)return;M.busy=true;M.err='';view();
  waitFb(function(e){
    var u=me();if(e||!u){M.busy=false;M.err=e?'서버 연결을 기다리는 중입니다. 잠시 후 다시 시도하세요':'☁ 로그인이 필요합니다';return view()}
    M.uid=u.uid;M.name=nameOf(u);M.sid='h'+Date.now().toString(36);
    var tries=0;
    (function attempt(){
      var code=rcode();
      db().collection('rooms').doc(code).set({host:u.uid,hostName:M.name,max:M.max,state:'lobby',map:M.map,mode:M.mode,ts:Date.now()}).then(function(){
        M.code=code;M.host=true;M.phase='lobby';M.busy=false;
        M.players=[{id:M.sid,name:M.name,host:true}];
        var un=db().collection('rooms').doc(code).collection('sig').onSnapshot(function(snap){
          snap.docChanges().forEach(function(ch){if(ch.type==='removed')return;var d=ch.doc.data();if(d&&d.offer&&!d.answer&&!d.reject&&!M.peers[ch.doc.id])hostAccept(ch.doc.id,d,ch.doc.ref)})
        },function(er){M.err=errTxt(er);view()});
        M.unsubs.push(un);view()
      }).catch(function(er){
        if(er&&er.code==='permission-denied'&&++tries<6)return attempt();
        M.busy=false;M.err=errTxt(er);view()})
    })()
  })
}
function updRoom(o){try{db().collection('rooms').doc(M.code).update(o).catch(function(){})}catch(e){}}
function hostAccept(sid,d,ref){
  if(M.players.length+Object.keys(M.peers).filter(function(k){return !M.peers[k].ready}).length>=M.max){ref.update({reject:'full'}).catch(function(){});return}
  var pc=new RTCPeerConnection(ICE),P={pc:pc,dc:null,ready:false,sid:sid};M.peers[sid]=P;
  pc.ondatachannel=function(ev){
    var dc=ev.channel;P.dc=dc;
    dc.onmessage=function(m){var o;try{o=JSON.parse(m.data)}catch(e){return}hostMsg(P,o)};
    dc.onclose=function(){hostDrop(P)};
  };
  pc.onconnectionstatechange=function(){if(pc.connectionState==='failed'||pc.connectionState==='closed'){if(!P.ready)hostFail(d.name);hostDrop(P)}
    else if(pc.connectionState==='disconnected')setTimeout(function(){if(pc.connectionState==='disconnected')hostDrop(P)},15000)};
  pc.setRemoteDescription({type:'offer',sdp:d.offer}).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)})
   .then(function(){return waitIce(pc,5000)}).then(function(){return ref.update({answer:pc.localDescription.sdp})})
   .catch(function(){hostDrop(P)});
  setTimeout(function(){if(M.peers[sid]===P&&!P.ready){hostFail(d.name);hostDrop(P)}},40000);
}
function hostFail(n){M.err=String(n||'참가자').slice(0,20)+' 님과 연결하지 못했습니다 · '+p2pWhy();view()}
function p2pWhy(){return HAS_TURN?'중계 서버 설정(TURN)을 확인하세요':'네트워크가 직접 연결을 막고 있습니다. 둘 다 다른 와이파이/데이터로 바꿔 보세요'}
function hostMsg(P,o){
  if(o.t==='hello'&&!P.ready){
    if(M.banned[String(o.uid||'')]){tx(P.dc,{t:'end',why:'kicked'});setTimeout(function(){hostDrop(P)},300);return}
    /* v210: 출격 중 끊긴 참가자가 같은 방에 다시 들어오면 원래 자리에서 이어서 한다 */
    if(M.phase==='playing'&&o.rid){
      var rid=String(o.rid),rs=M.drops[rid],old=null;
      Object.keys(M.peers).forEach(function(k){var q=M.peers[k];if(q!==P&&q.ready&&q.pid===rid)old=q});
      if(!rs&&old)rs={uid:old.uid,name:old.name,team:(M.players.filter(function(p){return p.id===rid})[0]||{}).team};
      if(rs&&rs.uid===String(o.uid||'')){
        if(old){delete M.peers[old.sid];try{old.dc&&old.dc.close()}catch(e){}try{old.pc.close()}catch(e){}M.players=M.players.filter(function(p){return p.id!==rid})}
        delete M.drops[rid];
        P.ready=true;P.uid=rs.uid;P.name=rs.name;P.pid=rid;
        M.players.push({id:rid,name:rs.name,host:false,team:rs.team});
        tx(P.dc,{t:'welcome',id:rid,name:rs.name,resumed:true});
        relay({t:'rejoin',id:rid},P.sid);try{MPG.peerBack(rid)}catch(e){}
        try{db().collection('rooms').doc(M.code).collection('sig').doc(P.sid).delete().catch(function(){})}catch(e){}
        return}
    }
    if(M.phase!=='lobby'){tx(P.dc,{t:'end',why:'started'});return}
    if(M.players.length>=M.max){tx(P.dc,{t:'end',why:'full'});return}
    P.ready=true;P.uid=String(o.uid||'');P.name=uniqueName(String(o.name||'player').slice(0,20));P.pid=P.sid;
    M.players.push({id:P.sid,name:P.name,host:false});
    tx(P.dc,{t:'welcome',id:P.sid,name:P.name});bcast();
    try{db().collection('rooms').doc(M.code).collection('sig').doc(P.sid).delete().catch(function(){})}catch(e){}
  }else if(o.t==='agree'&&P.ready){
    if(M.phase==='lobby'&&o.rev===M.rev){M.players.forEach(function(p){if(p.id===P.pid)p.agree=o.ok?M.rev:0});bcast()}
  }else if(o.t==='back'&&P.ready){M.backs[P.pid]=1}
  else if(o.t==='bye'){hostDrop(P)}
  else if(o.t==='chat'&&P.ready){chHostRecv(P,o)}
  else if(GAME_T[o.t]&&P.ready){o.id=P.pid||P.sid;relay(o,P.sid);try{MPG.recv(o)}catch(e){}}
}
function relay(o,except){var js=JSON.stringify(o);Object.keys(M.peers).forEach(function(k){var q=M.peers[k];if(k!==except&&q.ready&&q.dc&&q.dc.readyState==='open')try{q.dc.send(js)}catch(e){}})}
function gameSend(o){if(M.phase!=='playing')return;if(M.host)relay(o,null);else tx(M.dc,o)}
/* v211: 방장은 대기실에서 참가자를 추방할 수 있다. 추방된 계정은 이 방에 다시 못 들어온다 */
function kick(id){
  if(!M.host||M.phase!=='lobby')return;
  var P=null;Object.keys(M.peers).forEach(function(k){var q=M.peers[k];if(q.ready&&q.pid===id)P=q});
  if(!P)return;
  if(P.uid)M.banned[P.uid]=1;
  tx(P.dc,{t:'end',why:'kicked'});
  setTimeout(function(){hostDrop(P)},300);
  M.err=P.name+' 님을 추방했습니다';
}
function hostDrop(P){
  if(M.peers[P.sid]!==P)return;delete M.peers[P.sid];
  try{P.dc&&P.dc.close()}catch(e){}try{P.pc.close()}catch(e){}
  var pid=P.pid||P.sid;
  try{db().collection('rooms').doc(M.code).collection('sig').doc(P.sid).delete().catch(function(){})}catch(e){}
  if(Object.keys(M.peers).some(function(k){return M.peers[k].ready&&M.peers[k].pid===pid}))return; /* 같은 사람이 이미 다시 접속함 */
  var pp=M.players.filter(function(p){return p.id===pid})[0],was=!!pp;
  M.players=M.players.filter(function(p){return p.id!==pid});
  if(was&&M.phase==='playing'){M.drops[pid]={uid:P.uid,name:P.name,team:pp.team};relay({t:'gone',id:pid,why:'drop'},null);try{MPG.peerGone(pid)}catch(e){}}
  if(was)bcast();else view();
}
/* v192: 방 설정이 바뀌면 이전 실전 동의는 무효 */
function changed(){M.rev++;M.err='';bcast()}
function waiting(){return M.rule==='real'?M.players.filter(function(p){return !p.host&&p.agree!==M.rev}).length:0}
function agree(){
  if(M.host||M.phase!=='lobby'||M.rule!=='real')return;
  var ok=M.agreed!==M.rev;
  if(ok){var why=MPH.check(M.mode);if(why){M.err=why;return view()}}
  M.err='';M.agreed=ok?M.rev:0;tx(M.dc,{t:'agree',ok:ok,rev:M.rev});view();
}
function hostStart(){
  if(!M.host||M.phase!=='lobby')return;
  if(waiting()){M.err='모든 참가자가 실전 참가에 동의해야 시작할 수 있습니다';return view()}
  if(M.rule==='real'){var why=MPH.check(M.mode);if(why){M.err=why;return view()}}
  var seed=(Math.random()*4294967296)>>>0;
  var pls=publicPlayers();
  var o={t:'start',seed:seed,map:M.map,mode:M.mode,style:M.style,rule:M.rule,teams:pls.map(function(p,i){return M.style==='coop'?1:M.style==='team'?p.team:i+1}),players:pls};
  M.phase='playing';M.backs={};M.drops={};updRoom({state:'playing'});
  Object.keys(M.peers).forEach(function(k){if(M.peers[k].ready)tx(M.peers[k].dc,o)});
  runGame(o);
}

/* ---------- 참가자 ---------- */
/* v233: 참가 과정을 3단계로 보여 주고, 단계마다 시간 제한과 실패 이유를 따로 둔다 */
var JT=0,JREF=null,JIV=0,JSTG='',JEND=0,JWHY='';
function joinLabel(){return M.busy&&JSTG?JSTG+' ('+Math.max(0,Math.ceil((JEND-Date.now())/1000))+'초)':'연결 중…'}
function joinStage(name,sec,why){
  JSTG=name;JEND=Date.now()+sec*1000;JWHY=why;
  if(!JIV)JIV=setInterval(function(){
    if(Date.now()>=JEND)return joinFail(JWHY);
    var b=$('mpJoin');if(b)b.textContent=joinLabel()},500);
  var b=$('mpJoin');if(b)b.textContent=joinLabel();
}
function joinDone(){JT++;clearInterval(JIV);JIV=0;JSTG='';JREF=null}
function joinFail(msg){
  var r=JREF;joinDone();
  if(r)r.delete().catch(function(){});
  reset(msg);view();
}
function joinRoom(code){
  if(M.busy)return;code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length!==6){M.err='6자리 방 코드를 입력하세요';return view()}
  M.busy=true;M.err='';joinStage('1/3 방 찾는 중',20,'서버가 응답하지 않습니다. 인터넷 연결을 확인하고 다시 시도하세요');view();
  var tk=JT;
  waitFb(function(e){
    if(tk!==JT)return;
    var u=me();if(e||!u){joinDone();M.busy=false;M.err=e?'서버 연결을 기다리는 중입니다. 잠시 후 다시 시도하세요':'☁ 로그인이 필요합니다';return view()}
    M.uid=u.uid;M.name=nameOf(u);M.sid='g'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
    var rref=db().collection('rooms').doc(code);
    rref.get().then(function(d){
      if(tk!==JT)return;
      if(!d.exists)throw {m:'방을 찾을 수 없습니다'};
      var r=d.data();
      if(r.state!=='lobby')throw {m:'이미 시작된 방입니다'};
      if(Date.now()-(r.ts||0)>TTL)throw {m:'만료된 방입니다'};
      M.max=r.max||MAXP_DEF;M.map=r.map;M.mode=r.mode;
      var pc=new RTCPeerConnection(ICE),dc=pc.createDataChannel('g',{ordered:true});M.pc=pc;M.dc=dc;M.code=code;
      var sref=rref.collection('sig').doc(M.sid),got=false;JREF=sref;
      dc.onopen=function(){tx(dc,{t:'hello',name:M.name,uid:M.uid})};
      dc.onmessage=function(m){var o;try{o=JSON.parse(m.data)}catch(e){return}guestMsg(o)};
      dc.onclose=function(){guestLost()};
      pc.onconnectionstatechange=function(){if(M.pc!==pc)return;if(pc.connectionState==='failed'){if(M.phase==='idle')joinFail('직접 연결에 실패했습니다 · '+p2pWhy());else guestLost()}else if(pc.connectionState==='disconnected')setTimeout(function(){if(pc.connectionState==='disconnected')guestLost()},15000)};
      return pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){return waitIce(pc,5000)}).then(function(){
        if(tk!==JT)return;
        return sref.set({uid:M.uid,name:M.name,offer:pc.localDescription.sdp,ts:Date.now()})}).then(function(){
        if(tk!==JT){sref.delete().catch(function(){});return}
        joinStage('2/3 방장 응답 기다리는 중',30,'방장이 응답하지 않습니다. 방장이 게임 화면을 켜 둔 상태인지 확인하세요 (다른 앱·탭으로 가면 멈춥니다)');
        var un=sref.onSnapshot(function(s){var x=s.data();if(!x||got)return;
          if(x.reject){got=true;joinDone();reset(x.reject==='full'?'방이 가득 찼습니다':'참가가 거절되었습니다');view();return}
          if(x.answer){got=true;joinStage('3/3 방장과 연결하는 중',20,'연결에 실패했습니다 · '+p2pWhy());pc.setRemoteDescription({type:'answer',sdp:x.answer}).catch(function(){guestLost()})}});
        M.unsubs.push(un)})
    }).catch(function(er){if(tk!==JT)return;joinDone();reset(er&&er.m?er.m:errTxt(er));view()})
  })
}
function guestMsg(o){
  if(o.t==='welcome'&&M.resuming){
    if(o.resumed){M.resuming=false;M.rnx=0;unsubAll();try{MPG.backAll()}catch(e){}banner('재접속했습니다 · 이어서 진행합니다')}
    else{tx(M.dc,{t:'bye'});M.resuming=false;hostEnded('host-left')}
    return}
  if(o.t==='rejoin'){try{MPG.peerBack(o.id)}catch(e){}return}
  if(o.t==='welcome'){joinDone();M.phase='lobby';M.busy=false;M.sid=o.id;M.name=o.name;unsubAll();view()}
  else if(o.t==='lobby'){M.players=o.players||[];M.max=o.max;M.map=o.map;M.mode=o.mode;M.style=o.style||'solo';M.rule=o.rule==='real'?'real':'friendly';if(M.rev!==o.rev){M.rev=o.rev;M.err=''}view()}
  else if(o.t==='start'){M.phase='playing';M.backSent=false;runGame(o)}
  else if(o.t==='rend'){if(M.phase==='playing'){M.phase='lobby';M.backSent=false;M.agreed=0;try{MPG.out=null;MPG.stop()}catch(e){}banner('방이 유지됩니다 · 🌐 에서 다음 판을 기다리세요');view()}}
  else if(o.t==='end'){hostEnded(o.why)}
  else if(o.t==='chat'){var ct=chClean(o.text);if(ct)chAdd(String(o.name||'?').slice(0,24),ct,false)}
  else if(GAME_T[o.t]){try{MPG.recv(o)}catch(e){}}
}
function hostEnded(why){
  if(M.phase==='idle')joinDone();
  M.hostGone=true;
  var inGame=M.phase==='playing';
  var txt=why==='full'?'방이 가득 찼습니다':why==='started'?'이미 시작된 방입니다':why==='kicked'?'방장이 추방했습니다':'방장이 나가 게임이 종료되었습니다';
  if(inGame&&!allDone()){showEnd(txt)}else{reset(inGame?'':txt);view()}
}
function guestLost(){
  if(M.host||M.hostGone||M.phase==='idle'||M.resuming)return;
  if(M.phase==='playing'&&MPH.state()==='raid'){startResume();return}
  hostEnded('host-left')}
/* v210: 출격 중 연결이 끊기면 출격을 이어 간 채로 같은 방에 다시 접속을 시도한다(최대 90초) */
function startResume(){
  M.resuming=true;M.rt0=Date.now();M.rnx=0;
  try{if(M.dc){M.dc.onclose=null;M.dc.onmessage=null;M.dc.close()}}catch(e){}try{if(M.pc){M.pc.onconnectionstatechange=null;M.pc.close()}}catch(e){}
  M.dc=null;M.pc=null;
  try{MPG.dropAll()}catch(e){}
  banner('연결이 끊겼습니다 · 재접속을 시도합니다 (최대 90초) · 그동안 혼자 진행됩니다');
  resumeTry();
}
function resumeFail(){
  if(!M.resuming)return;M.resuming=false;
  try{if(M.dc){M.dc.onclose=null;M.dc.close()}}catch(e){}try{if(M.pc)M.pc.close()}catch(e){}
  hostEnded('host-left')}
function resumeTry(){
  if(!M.resuming||M.hostGone||M.phase!=='playing')return;
  if(Date.now()-M.rt0>90000||M.rnx>=4)return resumeFail();
  var again=function(){if(M.resuming)setTimeout(resumeTry,5000)};
  waitFb(function(e){
    var u=!e&&me();if(!u)return again();
    var rref=db().collection('rooms').doc(M.code);
    rref.get().then(function(d){
      if(!d.exists){M.rnx++;return again()}
      if(d.data().state!=='playing'){M.rnx++;return again()}
      M.rnx=0;
      var sg='g'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
      var pc=new RTCPeerConnection(ICE),dc=pc.createDataChannel('g',{ordered:true});M.pc=pc;M.dc=dc;
      var sref=rref.collection('sig').doc(sg),got=false;
      dc.onopen=function(){tx(dc,{t:'hello',name:M.name,uid:M.uid,rid:M.sid})};
      dc.onmessage=function(m){var o;try{o=JSON.parse(m.data)}catch(e){return}guestMsg(o)};
      dc.onclose=function(){if(M.dc===dc)guestLost()};
      pc.onconnectionstatechange=function(){if(M.pc!==pc)return;if(pc.connectionState==='failed')guestLost();else if(pc.connectionState==='disconnected')setTimeout(function(){if(M.pc===pc&&pc.connectionState==='disconnected')guestLost()},15000)};
      var giveUp=function(){if(M.pc===pc&&M.resuming){try{dc.onclose=null;pc.close()}catch(e){}M.dc=null;M.pc=null;again()}};
      return pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){return waitIce(pc,5000)}).then(function(){
        return sref.set({uid:M.uid,name:M.name,offer:pc.localDescription.sdp,ts:Date.now()})}).then(function(){
        var un=sref.onSnapshot(function(s){var x=s.data();if(!x||got)return;
          if(x.reject){got=true;giveUp();return}
          if(x.answer){got=true;pc.setRemoteDescription({type:'answer',sdp:x.answer}).catch(giveUp)}});
        M.unsubs.push(un);
        setTimeout(function(){if(M.resuming&&M.pc===pc)giveUp()},12000)})
    }).catch(function(){M.rnx++;again()})
  })
}

/* ===== v227: 멀티 채팅 — 대기실·인게임. 방장이 중계(WebRTC), 서버에는 저장하지 않는다.
   Enter 열기/보내기 · Esc 닫기 · 폰은 💬 버튼 ===== */
var CH_MAX=100,CH_KEEP=50,CH_SHOW=10000,chLog=[],chOpen=false,chSent=[];
var chCss=document.createElement('style');
chCss.textContent='#mpMod{flex-direction:column;gap:8px}#mpMod #mpBox{min-height:0;flex:0 1 auto}'+
'#mpChat{width:min(400px,100%);flex:0 0 auto;box-sizing:border-box;color:#e4e1d3;font:500 12px/1.45 "Noto Sans KR",sans-serif}#mpChat[hidden]{display:none}'+
'#mpChat .log{overflow-y:auto;overflow-wrap:anywhere}#mpChat .log div{padding:1px 0}#mpChat .log b{color:#9fe08a;margin-right:5px}#mpChat .log .mine b{color:#e8a33a}'+
'#mpChat form{display:flex;gap:6px;margin:6px 0 0}#mpChat input{flex:1;min-width:0;font:500 16px "Noto Sans KR",sans-serif;padding:6px 8px;border-radius:2px;border:1px solid #4a5246;background:#10130f;color:#e4e1d3}'+
'#mpChat button{font:700 12px "Noto Sans KR",sans-serif;padding:6px 10px;border-radius:2px;border:1px solid #4a5246;background:#1d231c;color:#cfe3c4;cursor:pointer;white-space:nowrap}'+
'#mpChat.dock{background:#161a15;border:1px solid #4a5246;padding:10px}#mpChat.dock .log{height:min(130px,20vh)}#mpChat.dock .tg{display:none}'+
'#mpChat.float{position:fixed;left:10px;top:42%;z-index:99990;width:min(300px,calc(100% - 20px));pointer-events:none}'+
'#mpChat.float .log{max-height:min(150px,24vh)}#mpChat.float .log div{background:rgba(10,12,10,.72);padding:1px 6px;width:fit-content}#mpChat.float .log div.old{display:none}'+
'#mpChat.float.on{background:rgba(16,19,15,.94);border:1px solid #4a5246;padding:8px;pointer-events:auto}#mpChat.float.on .log div.old{display:block}#mpChat.float.on .log div{background:none}'+
'#mpChat.float form{display:none}#mpChat.float.on form{display:flex}#mpChat .tg{pointer-events:auto;margin-top:4px;opacity:.85}#mpChat.float.on .tg{display:none}';
document.head.appendChild(chCss);
var chEl=document.createElement('div');chEl.id='mpChat';chEl.hidden=true;
chEl.innerHTML='<div class="log" aria-live="polite"></div><form autocomplete="off"><input maxlength="'+CH_MAX+'" placeholder="메시지 입력 (Enter 보내기)" aria-label="채팅 메시지" enterkeyhint="send"><button type="submit">보내기</button><button type="button" class="x" aria-label="채팅 닫기">✕</button></form><button type="button" class="tg">💬 채팅 (Enter)</button>';
document.body.appendChild(chEl);
var chBox=chEl.querySelector('.log'),chIn=chEl.querySelector('input'),chX=chEl.querySelector('.x');
function chClean(s){return String(s==null?'':s).replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g,' ').trim().slice(0,CH_MAX)}
function chBottom(){chBox.scrollTop=chBox.scrollHeight}
function chAdd(name,text,mine){
  var d=document.createElement('div'),b=document.createElement('b');if(mine)d.className='mine';
  b.textContent=name;d.appendChild(b);d.appendChild(document.createTextNode(text));chBox.appendChild(d);
  chLog.push({el:d,ts:Date.now()});if(chLog.length>CH_KEEP)chBox.removeChild(chLog.shift().el);
  chBottom();chSync();
}
function chSys(t){chAdd('알림',t,false)}
function chFloating(){return chEl.classList.contains('float')}
/* 방에 있을 때만 보인다. 대기실 창이 열려 있으면 그 아래에 붙고, 닫히면 화면 왼쪽에 뜬다 */
function chSync(){
  if(M.phase==='idle'){chEl.hidden=true;return}
  var dock=mod.classList.contains('open'),home=dock?mod:document.body;
  if(chEl.parentNode!==home){home.appendChild(chEl);chOpen=false;chIn.blur()}
  chEl.hidden=false;chEl.classList.toggle('dock',dock);chEl.classList.toggle('float',!dock);chEl.classList.toggle('on',!dock&&chOpen);
  chX.hidden=dock;
  var now=Date.now();chLog.forEach(function(m){m.el.classList.toggle('old',now-m.ts>CH_SHOW)});
}
function chClear(){chLog=[];chSent=[];chOpen=false;chBox.textContent='';chIn.value='';chIn.blur();chEl.hidden=true}
function chShow(){
  chOpen=true;chSync();
  window.dispatchEvent(new Event('blur')); /* 누르고 있던 이동·사격 키를 풀어 준다 */
  chIn.focus();chBottom();
}
function chHide(){chOpen=false;chIn.blur();chSync();var st=$('stage');if(st&&MPH.state()==='raid')st.focus()}
/* 방장: 이름은 방장이 붙인다(사칭 방지). 5초에 5개까지 */
function chHostRecv(P,o){
  var t=chClean(o.text),now=Date.now();if(!t)return;
  P.chat=(P.chat||[]).filter(function(x){return now-x<5000});if(P.chat.length>=5)return;P.chat.push(now);
  relay({t:'chat',id:P.pid,name:P.name,text:t},P.sid);chAdd(P.name,t,false);
}
function chSend(){
  var t=chClean(chIn.value);if(!t){if(chFloating())chHide();return}
  var now=Date.now();chSent=chSent.filter(function(x){return now-x<5000});
  if(chSent.length>=5){chSys('너무 빠르게 보내고 있습니다. 잠시 후 다시 보내세요');return}
  var o={t:'chat',id:M.sid,name:M.name,text:t};
  if(M.host)relay(o,null);
  else if(M.dc&&M.dc.readyState==='open')tx(M.dc,o);
  else{chSys('연결이 끊겨 보내지 못했습니다');return}
  chSent.push(now);chIn.value='';chAdd(M.name,t,true);
  if(chFloating())chHide();
}
chEl.querySelector('form').addEventListener('submit',function(e){e.preventDefault();chSend()});
chEl.querySelector('.tg').addEventListener('click',chShow);
chX.addEventListener('click',chHide);
['keydown','keyup','keypress'].forEach(function(t){chIn.addEventListener(t,function(e){
  e.stopPropagation(); /* 타자 치는 동안 게임 조작키가 눌리지 않게 */
  if(t==='keydown'&&e.key==='Escape'){e.preventDefault();if(chFloating())chHide();else chIn.blur()}
  if(t==='keydown'&&e.key==='Enter'&&(e.isComposing||e.keyCode===229))e.preventDefault(); /* 한글 조합 중 Enter 중복 전송 방지 */
})});
window.addEventListener('keydown',function(e){
  if(e.key!=='Enter'||e.repeat||e.isComposing||M.phase==='idle'||chEl.hidden)return;
  var a=document.activeElement,tag=a&&a.tagName;
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
  if(tag==='BUTTON'&&MPH.state()!=='raid')return;
  e.preventDefault();e.stopPropagation();
  if(chFloating())chShow();else chIn.focus();
},true);
setInterval(chSync,500);

/* ---------- 게임 시작 ---------- */
function runGame(o){
  close();
  var pl=o.players||[],idx=0;for(var i=0;i<pl.length;i++)if(pl[i].id===M.sid)idx=i;
  var real=o.rule==='real',why=real?MPH.check(o.mode):'';M.rule=real?'real':'friendly';
  var ok=false;if(!why)try{ok=MPH.start({seed:o.seed,map:o.map,mode:o.mode,teams:o.teams,n:pl.length,idx:idx,real:real})}catch(e){ok=false}
  M.seed=o.seed;
  if(!ok){tx(M.dc,{t:'bye'});showEnd('출격에 실패했습니다 ('+(why||'메인 화면에서만 시작할 수 있습니다')+')');return}
  try{MPG.out=gameSend;MPG.begin(M.sid,pl);MPG.boxInit(M.host)}catch(e){}
  banner((real?'⚔ 실전':'🤝 친선')+' · 방 '+M.code+' · '+o.players.length+'명 · 다른 플레이어는 이름표가 붙은 색깔 병사로 보입니다');
}
function banner(t){
  var b=$('mpBanner');if(!b){b=document.createElement('div');b.id='mpBanner';b.style.cssText='position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:9000;background:rgba(16,19,15,.82);border:1px solid #4a5246;color:#9fe08a;font:700 11px "Noto Sans KR",sans-serif;padding:4px 10px;pointer-events:none';document.body.appendChild(b)}
  b.textContent=t;b.hidden=false;setTimeout(function(){if(b)b.hidden=true},6000)}
function showEnd(txt){
  var back=false;try{back=MPH.voidRaid()}catch(e){}
  if(back){txt+=' · 실전 라운드는 무효 처리되어 들고 나간 장비를 돌려받았습니다 (라운드 중 얻은 물품은 사라집니다)';try{MPG.out=null;MPG.stop()}catch(e){}}
  else try{MPH.abort()}catch(e){}
  var e=$('mpEnd');if(e)e.remove();
  e=document.createElement('div');e.id='mpEnd';e.style.cssText='position:fixed;inset:0;z-index:99997;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px';
  e.innerHTML='<div style="background:#161a15;border:1px solid #4a5246;padding:18px;color:#e4e1d3;font:700 14px/1.5 \'Noto Sans KR\',sans-serif;text-align:center;max-width:340px">'+esc(txt)+'<div style="margin-top:14px"><button id="mpEndOk" type="button" style="font:700 13px \'Noto Sans KR\',sans-serif;padding:9px 18px;border:1px solid #79b665;background:#79b665;color:#10130f;cursor:pointer">확인</button></div></div>';
  document.body.appendChild(e);
  $('mpEndOk').onclick=function(){e.remove();reset('');try{if(MPH.state()!=='menu')MPH.forceReset()}catch(x){}};
}

/* ---------- 화면 ---------- */
function mapOpts(sel){return MPH.maps().map(function(m){return '<option value="'+m.id+'"'+(m.id===sel?' selected':'')+'>'+esc(m.name)+(m.big?' · 확장':' · 기본 크기')+'</option>'}).join('')}
var STYLES={solo:'개인전 (서로 공격 가능)',coop:'협동 (모두 한 팀)',team:'팀전 (방장이 팀 지정)'};
function coOpts(st,off){return '<label>방식</label><select id="mpCo"'+(off?' disabled':'')+'>'+Object.keys(STYLES).map(function(k){return '<option value="'+k+'"'+(k===st?' selected':'')+'>'+STYLES[k]+'</option>'}).join('')+'</select>'}
var RULES={friendly:'🤝 친선 (아이템 돌려받음)',real:'⚔ 실전 (아이템을 쓰고, 얻음)'};
function ruleOpts(r,off){return '<label>아이템 정산</label><select id="mpRule"'+(off?' disabled':'')+'>'+Object.keys(RULES).map(function(k){return '<option value="'+k+'"'+(k===r?' selected':'')+'>'+RULES[k]+'</option>'}).join('')+'</select>'+ruleNote(r)}
function ruleNote(r){return r==='real'?'<div class="note" style="color:#e8a33a">실전: 쓴 탄약·치료템은 없어지고, 탈출하면 얻은 물품이 보관함에 들어옵니다. 사망·실종·포기하면 들고 나간 장비를 잃습니다. 작전 모드의 최소 장비 가치가 적용됩니다. 죽은 플레이어의 장비는 시체를 뒤져 가져갈 수 있습니다.</div>':'<div class="note">친선: 결과와 상관없이 라운드가 끝나면 보관함이 출격 전 상태로 돌아갑니다. 얻은 물품은 남지 않습니다.</div>'}
function teamTag(p){
  if(M.style!=='team')return '';
  if(!M.host||M.phase!=='lobby')return '<i>팀 '+(p.team||1)+'</i>';
  return '<select class="mpTeam" data-id="'+esc(p.id)+'" style="width:auto">'+[1,2,3,4,5].map(function(t){return '<option value="'+t+'"'+((p.team||1)===t?' selected':'')+'>팀 '+t+'</option>'}).join('')+'</select>';
}
function modeOpts(sel){return MPH.modes().map(function(m){return '<option value="'+m.id+'"'+(m.id===sel?' selected':'')+'>'+esc(m.name)+'</option>'}).join('')}
function view(){
  chSync();
  var b=$('mpBox');if(!b||!mod.classList.contains('open'))return;
  var h='',u=me();
  if(M.phase==='idle'){
    h='<h3>🌐 멀티플레이</h3>';
    if(!u)h+='<div class="note">멀티플레이는 ☁ 로그인 후 이용할 수 있습니다. 메인 화면의 ☁ 버튼으로 먼저 로그인하세요.</div>';
    h+='<div class="note">구조 작전지를 뺀 모든 맵에서 함께 출격합니다. 멀티 맵은 가로·세로 1.4배로 커지고(지하 연구소·병원은 구조상 기본 크기), 사람마다 출발 지점과 탈출 지점 2곳이 따로 정해집니다. 아이템 정산(친선·실전)은 방장이 정합니다.</div>'+
      '<label>맵</label><select id="mpMap">'+mapOpts(M.map)+'</select><label>작전 모드</label><select id="mpMode">'+modeOpts(M.mode)+'</select>'+coOpts(M.style)+ruleOpts(M.rule)+
      '<label>최대 인원 (방장 포함)</label><select id="mpMax">'+[2,3,4,5,6,7,8,10].map(function(n){return '<option'+(n===M.max?' selected':'')+'>'+n+'</option>'}).join('')+'</select>'+
      '<div class="row"><button class="pri" id="mpMake" type="button"'+(M.busy||!u?' disabled':'')+'>'+(M.busy?'만드는 중…':'방 만들기')+'</button></div>'+
      '<label>방 코드로 참가</label><input id="mpIn" maxlength="6" placeholder="ABC123" autocomplete="off">'+
      '<div class="row"><button id="mpJoin" type="button"'+(M.busy||!u?' disabled':'')+'>'+(M.busy?joinLabel():'참가')+'</button></div>';
    h+='<div class="msg">'+esc(M.err)+'</div><div class="row"><button id="mpClose" type="button">닫기</button></div>';
  }else{
    var isH=M.host,pl=M.players;
    h='<h3>대기실</h3><div class="note">방 코드를 친구에게 알려 주세요</div><div id="mpCode">'+esc(M.code)+'</div>'+
      '<div class="note">참가자 '+pl.length+' / '+M.max+'</div>'+
      pl.map(function(p){return '<div class="pl"><b>'+esc(p.name)+(p.id===M.sid?' (나)':'')+'</b>'+(p.host?'<i>방장</i>':'')+(M.rule==='real'&&!p.host&&M.phase==='lobby'?'<i style="color:'+((isH?p.agree===M.rev:p.ok)?'#79b665':'#9aa293')+'">'+((isH?p.agree===M.rev:p.ok)?'✔ 동의':'동의 대기')+'</i>':'')+teamTag(p)+(isH&&!p.host&&M.phase==='lobby'?'<button class="mpKick" data-id="'+esc(p.id)+'" type="button" style="margin-left:auto;padding:2px 8px;font-size:11px">추방</button>':'')+'</div>'}).join('');
    if(isH&&M.phase==='lobby'&&window.XZF){
      var fl=XZF.list();
      h+='<label>친구 초대 (방 코드 없이)</label>'+(fl.length?fl.map(function(f){return '<div class="pl"><b>'+esc(f.name)+'</b><button class="mpInv" data-u="'+esc(f.uid)+'" type="button" style="padding:3px 10px"'+(invWait(f.uid)?' disabled':'')+'>'+(invWait(f.uid)?'초대함':SENT[f.uid]==='err'?'실패 · 다시':SENT[f.uid]?'다시 초대':'초대')+'</button></div>'}).join(''):'<div class="note">친구가 없습니다. ☁ 메뉴에서 친구를 추가하세요.</div>');
    }
    if(isH){
      h+='<label>맵</label><select id="mpMap"'+(M.phase!=='lobby'?' disabled':'')+'>'+mapOpts(M.map)+'</select><label>작전 모드</label><select id="mpMode"'+(M.phase!=='lobby'?' disabled':'')+'>'+modeOpts(M.mode)+'</select>'+coOpts(M.style,M.phase!=='lobby')+ruleOpts(M.rule,M.phase!=='lobby');
      h+='<div class="row"><button class="pri" id="mpStart" type="button"'+(M.phase!=='lobby'||waiting()?' disabled':'')+'>'+(waiting()?'참가자 동의 대기 ('+waiting()+'명)':pl.length<2?'혼자 시작 (시험용)':'게임 시작')+'</button></div>';
    }else{
      var mn=(MPH.maps().filter(function(m){return m.id===M.map})[0]||{}).name||M.map,mo=(MPH.modes().filter(function(m){return m.id===M.mode})[0]||{}).name||M.mode;
      h+='<div class="note">맵: <b>'+esc(mn)+'</b> · 모드: <b>'+esc(mo)+'</b> · 방식: <b>'+(STYLES[M.style]||'').split(' (')[0]+'</b> · 정산: <b>'+RULES[M.rule].split(' (')[0]+'</b></div>'+ruleNote(M.rule);
      if(M.rule==='real'&&M.phase==='lobby')h+='<div class="row"><button id="mpAgree" type="button"'+(M.agreed===M.rev?'':' class="pri"')+'>'+(M.agreed===M.rev?'동의 취소':'실전 참가 동의')+'</button></div>';
      h+='<div class="note">'+(M.rule==='real'&&M.agreed!==M.rev?'출격 장비를 확인한 뒤 동의해 주세요 (숨기기를 눌러 장비를 바꿀 수 있습니다)':'방장이 시작하기를 기다리는 중…')+'</div>';
    }
    if(M.phase==='playing')h+='<div class="note">진행 중인 방입니다.'+(M.host&&MPH.state()==='menu'?' 다른 플레이어가 출격을 마치길 기다리는 중 ('+M.players.filter(function(p){return !p.host&&!M.backs[p.id]}).length+'명)':'')+'</div>';
    h+='<div class="msg">'+esc(M.err)+'</div><div class="row"><button id="mpLeave" type="button">'+(isH?'방 닫기 (모두 종료)':'방 나가기')+'</button><button id="mpClose" type="button">숨기기</button></div>';
  }
  b.innerHTML=h;
  var g=function(id){return $(id)};
  if(g('mpMap'))g('mpMap').onchange=function(){M.map=this.value;if(M.host&&M.phase==='lobby'){updRoom({map:M.map});changed()}};
  if(g('mpMode'))g('mpMode').onchange=function(){M.mode=this.value;if(M.host&&M.phase==='lobby'){updRoom({mode:M.mode});changed()}};
  if(g('mpCo'))g('mpCo').onchange=function(){M.style=this.value;if(M.host&&M.phase==='lobby')changed();else view()};
  if(g('mpRule'))g('mpRule').onchange=function(){M.rule=this.value;if(M.host&&M.phase==='lobby')changed();else view()};
  if(g('mpAgree'))g('mpAgree').onclick=agree;
  Array.prototype.forEach.call(b.querySelectorAll('.mpTeam'),function(el){el.onchange=function(){var id=el.getAttribute('data-id'),t=+el.value;M.players.forEach(function(p){if(p.id===id)p.team=t});changed()}});
  Array.prototype.forEach.call(b.querySelectorAll('.mpKick'),function(el){el.onclick=function(){var id=el.getAttribute('data-id');if(confirm('이 참가자를 추방할까요? 다시 들어올 수 없습니다.')){kick(id);view()}}});
  Array.prototype.forEach.call(b.querySelectorAll('.mpInv'),function(el){el.onclick=function(){var u=el.getAttribute('data-u');if(invWait(u))return;SENT[u]='ok';SENTT[u]=Date.now();setTimeout(function(){if(M.phase==='lobby')view()},8100);view();
    XZF.invite(u,M.code).catch(function(e){SENT[u]='err';M.err=(e&&e.code==='permission-denied')?'서버 규칙이 초대(inbox type inv)를 막고 있습니다':'초대를 보내지 못했습니다';view()})}});
  if(g('mpMax'))g('mpMax').onchange=function(){M.max=+this.value};
  if(g('mpMake'))g('mpMake').onclick=createRoom;
  if(g('mpJoin'))g('mpJoin').onclick=function(){joinRoom(g('mpIn').value)};
  if(g('mpIn'))g('mpIn').onkeydown=function(e){if(e.key==='Enter')joinRoom(this.value)};
  if(g('mpStart'))g('mpStart').onclick=hostStart;
  if(g('mpLeave'))g('mpLeave').onclick=leave;
  if(g('mpClose'))g('mpClose').onclick=close;
}

/* ---------- 연결 ---------- */
M.map=MPH.curMap();M.mode=MPH.curMode();
$('mpBtn').addEventListener('click',function(){if(MPH.state()==='menu'||M.phase!=='idle')open()});
/* v200: 친구가 보낸 방 초대 알림 */
function gotInvite(uid,name,code){
  if(M.phase!=='idle'||(window.MPH&&MPH.state()!=='menu'))return;
  var e=$('mpInv');if(e)e.remove();
  e=document.createElement('div');e.id='mpInv';
  e.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99996;background:#161a15;border:1px solid #79b665;color:#e4e1d3;font:700 13px/1.5 "Noto Sans KR",sans-serif;padding:10px 14px;max-width:calc(100% - 20px);text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.6)';
  e.innerHTML='<div>🌐 <b>'+esc(name||'친구')+'</b> 님이 방에 초대했습니다</div><div style="margin-top:8px"><button id="mpInvY" type="button" style="padding:6px 14px;margin-right:6px;border:1px solid #79b665;background:#79b665;color:#10130f;font:700 13px sans-serif;cursor:pointer">참가</button><button id="mpInvN" type="button" style="padding:6px 14px;border:1px solid #4a5246;background:#1d231c;color:#cfe3c4;font:700 13px sans-serif;cursor:pointer">거절</button></div>';
  document.body.appendChild(e);
  var t=setTimeout(function(){e.remove()},60000);
  $('mpInvN').onclick=function(){clearTimeout(t);e.remove()};
  $('mpInvY').onclick=function(){clearTimeout(t);e.remove();if(M.phase!=='idle')return;open();joinRoom(code)};
}
window.MPX={gotInvite:gotInvite,M:M,agree:agree,open:open,createRoom:createRoom,joinRoom:joinRoom,hostStart:hostStart,leave:leave,view:view};
})();

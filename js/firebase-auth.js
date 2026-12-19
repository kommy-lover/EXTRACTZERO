/* ===== v69: 아이디·비밀번호 로그인 + 클라우드 저장 (Firebase) =====
   아래 FB_CONFIG 에 Firebase 웹앱 설정값을 넣으면 활성화됩니다. 비어 있으면 로그인 버튼이 안내만 보여 줍니다. */
(function(){
var FB_CONFIG={apiKey:'AIzaSyAsBNSHIkQSEtfiXNdqZ2JicYzuFzSJOwQ',authDomain:'extract-zero.firebaseapp.com',projectId:'extract-zero',storageBucket:'extract-zero.firebasestorage.app',messagingSenderId:'111445288609',appId:'1:111445288609:web:03ae84e65121044eee72e0'};
var SDK='https://www.gstatic.com/firebasejs/10.12.2/';
var KEY='xz.save.v2',CK='xz.cloud',DOM='@extractzero.game';
var PR={},F={m:{},loaded:false},MB=[],unsub=null,unsubS=null,TAB='info',GF=null;
var S={open:false,ready:false,cfg:!!FB_CONFIG.apiKey,user:null,auth:null,db:null,timer:0,busy:false,loading:false};
function ls(){return window.LS||window.localStorage}
function rd(k){try{return JSON.parse(ls().getItem(k)||'null')}catch(e){return null}}
function wr(k,v){try{ls().setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}}
function $(id){return document.getElementById(id)}
function cl(){return rd(CK)||{uid:null,ts:0,dirty:false}}
function setCl(o){wr(CK,o)}
function fmt(n){return Math.round(n||0).toLocaleString('ko-KR')}
function when(ts){if(!ts)return '-';var d=new Date(ts);return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
function sum(json,ts){var o=null;try{o=JSON.parse(json)}catch(e){}
  if(!o)return '<div class="sum">저장 없음</div>';
  return '<div class="sum">현금 ₩'+fmt(o.cash)+' · 출격 '+(o.raids|0)+'회 · 탈출 '+(o.ext|0)+'회<br><span style="color:#8d9685">저장 시각 '+when(ts)+'</span></div>'}
function idOk(s){return /^[a-z0-9_]{3,20}$/.test(s)}
function mail(id){return id.toLowerCase()+DOM}
function idFrom(u){return u&&u.email?u.email.replace(DOM,''):''}
function errTxt(e){var c=e&&e.code||'';
  if(c==='auth/email-already-in-use')return '이미 사용 중인 아이디입니다';
  if(c==='auth/weak-password')return '비밀번호는 6자 이상이어야 합니다';
  if(c==='auth/invalid-credential'||c==='auth/wrong-password'||c==='auth/user-not-found'||c==='auth/invalid-login-credentials')return '아이디 또는 비밀번호가 틀렸습니다';
  if(c==='auth/network-request-failed')return '인터넷 연결을 확인하세요';
  if(c==='auth/operation-not-allowed')return '서버에서 이메일/비밀번호 로그인이 꺼져 있습니다';
  if(c==='auth/too-many-requests')return '시도가 너무 많습니다. 잠시 후 다시 하세요';
  if(c==='permission-denied'||c==='firestore/permission-denied')return '서버 접근 권한이 없습니다 (Firestore 규칙 확인)';
  return '오류: '+(c||(e&&e.message)||'알 수 없음')}
function mailN(){var n=0;MB.forEach(function(x){if(x.type==='req'||x.type==='gift')n++});return n}
function btn(){var b=$('cloudBtn');if(!b)return;
  b.className=S.user?'on':'';b.textContent=S.user?('☁ '+idFrom(S.user)+(mailN()?' · 우편 '+mailN():'')+(S.busy?' · 저장 중':'')):'☁ 로그인';}
function msg(t,ok){var m=$('cloudMsg');if(!m)return;m.textContent=t||'';m.className='msg'+(ok?' ok':'')}
function load(src,cb){var s=document.createElement('script');s.src=src;s.onload=function(){cb()};s.onerror=function(){cb(new Error('load'))};document.head.appendChild(s)}
function init(cb){
  if(S.ready)return cb();
  if(!S.cfg)return cb(new Error('nocfg'));
  if(S.loading)return;S.loading=true;
  load(SDK+'firebase-app-compat.js',function(e){if(e){S.loading=false;return cb(e)}
  load(SDK+'firebase-auth-compat.js',function(e){if(e){S.loading=false;return cb(e)}
  load(SDK+'firebase-firestore-compat.js',function(e){S.loading=false;if(e)return cb(e);
    try{firebase.initializeApp(FB_CONFIG);S.auth=firebase.auth();S.db=firebase.firestore();S.ready=true;
      S.auth.onAuthStateChanged(function(u){S.user=u;btn();if(u){startUser();sync()}else stopUser()});cb()}catch(x){cb(x)}})})})
}
/* v124: 내 총합 자산 순위 — 저장할 때 ranks/{uid} 에 {name,total,ts} 만 남기고, 계정 창에서 ranks 를 읽어 '내 등수'만 계산해 보여 준다.
   총합 = 현금 + 보관함 물품 가치 (관리자 순위와 같은 계산). test·admin 은 집계에서 제외. 규칙에 ranks 가 없으면 조용히 실패 */
var RK_SKIP={test:1,admin:1},RK={st:'idle',rank:0,n:0,total:0,best:0,drank:0,dn:0};
function rkTotal(j){try{var o=JSON.parse(j),st=Array.isArray(o.stash)?o.stash:[],t=0;st.forEach(function(it){try{t+=(it.v||0)*(it.n||1)}catch(e){}});return (o.cash!=null?o.cash:30000)+t}catch(e){return null}}
/* v128: 오늘의 순위 — 한국 시간 오늘(0시 초기화) 탈출 성공한 출격 중 최고 이익(출격 후 - 출격 전). 같은 ranks 문서에 day·best 로 함께 저장 (쓰기 횟수 그대로) */
function rkToday(){return new Date(Date.now()+9*36e5).toISOString().slice(0,10)}
function rkBest(j){try{var o=JSON.parse(j),rl=Array.isArray(o.runlog)?o.runlog:[],d=rkToday(),b=0;
  rl.forEach(function(r){if(r&&!r.adm&&r.res==='extract'&&new Date((r.ts||0)+9*36e5).toISOString().slice(0,10)===d)b=Math.max(b,(r.v1||0)-(r.v0||0))});return Math.round(b)}catch(e){return 0}}
function rkPush(j){
  if(!S.user||!S.db)return;var id=myId();if(RK_SKIP[id.toLowerCase()])return;
  var t=rkTotal(j);if(t==null||!isFinite(t))return;
  /* v127: ranks 쓰기도 2시간 주기마다 한 번만 (주기 안 첫 클라우드 저장 때) */
  var uid=S.user.uid,p=rkDay(),c=rd('xz.rkp')||{};if(c[uid]===p)return;
  try{S.db.collection('ranks').doc(uid).set({name:id,total:Math.round(t),ts:Date.now(),day:rkToday(),best:rkBest(j)}).then(function(){var c2=rd('xz.rkp')||{};c2[uid]=p;wr('xz.rkp',c2)}).catch(function(){})}catch(e){}
}
function rkCalc(rows,myUid,myTotal){
  var higher=0,n=0,self=false;
  rows.forEach(function(r){
    if(RK_SKIP[String(r.name).toLowerCase()]||typeof r.total!=='number')return;
    n++;if(r.uid===myUid){self=true;return}
    if(r.total>myTotal)higher++});
  if(!self)n++;
  return {rank:higher+1,n:n};
}
/* v128: 오늘의 순위 — day 가 오늘이고 best>0 인 사람만 집계. 나는 기록이 있을 때만 포함 */
function rkCalcDay(rows,myUid,myBest){
  var d=rkToday(),higher=0,n=0;
  rows.forEach(function(r){
    if(RK_SKIP[String(r.name).toLowerCase()]||r.uid===myUid||r.day!==d||typeof r.best!=='number'||r.best<=0)return;
    n++;if(r.best>myBest)higher++});
  if(myBest>0)n++;
  return {rank:myBest>0?higher+1:0,n:n};
}
/* v127: 순위 갱신 주기 = 하루 12번, 한국 시간 2시간 단위 (0~2시, 2~4시 …). 주기 안에서 읽기·쓰기 각 1번 */
function rkDay(){var d=new Date(Date.now()+9*36e5);return d.toISOString().slice(0,10)+'#'+Math.floor(d.getUTCHours()/2)}
function rkLoad(cb){
  var id=myId();
  if(RK_SKIP[id.toLowerCase()]){RK={st:'skip',rank:0,n:0,total:0};cb();return}
  var mine=rkTotal(ls().getItem(KEY)),best=rkBest(ls().getItem(KEY));
  if(mine==null){RK={st:'err',rank:0,n:0,total:0};cb();return}
  /* v125: ranks 전체 읽기는 하루 한 번(한국 시간 날짜 기준)만. 받은 목록을 xz.rk 에 캐시하고,
     같은 날 다시 열면 캐시 목록 + 지금 내 총합으로 등수만 다시 계산한다 (Firestore 읽기 절약) */
  var uid=S.user.uid,today=rkDay(),c=rd('xz.rk');
  function done(rows){var r=rkCalc(rows,uid,mine),dr=rkCalcDay(rows,uid,best);RK={st:'ok',rank:r.rank,n:r.n,total:mine,best:best,drank:dr.rank,dn:dr.n};cb()}
  if(c&&c.d===today&&c.uid===uid&&Array.isArray(c.rows)){done(c.rows);return}
  S.db.collection('ranks').get().then(function(q){
    var rows=[];q.forEach(function(d){var x=d.data()||{};rows.push({uid:d.id,name:x.name,total:x.total,day:x.day,best:x.best})});
    wr('xz.rk',{d:today,uid:uid,rows:rows});done(rows)
  }).catch(function(){
    if(c&&c.uid===uid&&Array.isArray(c.rows)){done(c.rows);return}
    RK={st:'err',rank:0,n:0,total:mine};cb()});
}
function rkHtml(){
  if(RK.st==='ok')return '총합 자산 <b>₩'+fmt(RK.total)+'</b> · 순위 <b style="color:#e8a33a">'+RK.rank+'등</b> / 총 '+RK.n+'명 <span style="color:#8d9685;font-size:11px">(현금 + 보관함 물품 가치)</span>'+
    '<br>오늘의 순위 · '+(RK.best>0?'최고 출격 이익 <b style="color:#79b665">+₩'+fmt(RK.best)+'</b> · <b style="color:#e8a33a">'+RK.drank+'등</b> / '+RK.dn+'명':'<span style="color:#8d9685">오늘 탈출 이익 기록이 없습니다 ('+RK.dn+'명 참여 중)</span>')+
    ' <span style="color:#8d9685;font-size:11px">(한 번 출격해서 번 최고 이익 · 매일 0시 초기화)</span>'+
    '<br><span style="color:#8d9685;font-size:11px">다른 사람 순위는 2시간마다 갱신 · 하루 12번</span>';
  if(RK.st==='skip')return '<span style="color:#8d9685">순위 집계 대상이 아닌 계정입니다.</span>';
  if(RK.st==='err')return '<span style="color:#8d9685">순위를 아직 불러올 수 없습니다.</span>';
  return '<span style="color:#8d9685">순위 집계 중…</span>';
}
function rkRefresh(){
  RK.st='load';var bx=$('rkBox');if(bx)bx.innerHTML=rkHtml();
  rkLoad(function(){var b2=$('rkBox');if(b2)b2.innerHTML=rkHtml()});
}
function docRef(){return S.db.collection('saves').doc(S.user.uid)}
function push(){
  if(!S.user||!S.ready)return Promise.resolve();
  if(S.busy&&S.cur)return S.cur.then(push);
  var j=ls().getItem(KEY);if(!j)return Promise.resolve();
  if(j.length>900000){msg('저장 용량이 너무 큽니다');return Promise.resolve()}
  S.busy=true;btn();var ts=Date.now();
  /* v215: 올리기 전에 서버에 적용 안 한 압수가 있는지 확인 — 있으면 먼저 적용하고, 지금 적용할 수 없으면 덮어쓰지 않는다 */
  S.cur=docRef().get().then(function(snap){
    var x=snap.exists?snap.data():null,q=x&&szOrders(x);
    if(q&&cl().uid===S.user.uid){if(XZG.busy()){S.pendSz=x;throw {code:'seize-wait'}}szRun(q);j=ls().getItem(KEY)}
    return docRef().set({data:j,ts:ts,v:1})}).then(function(){setCl({uid:S.user.uid,ts:ts,dirty:false});rkPush(j)}).catch(function(e){var c=cl();c.dirty=true;setCl(c);var b=$('cloudBtn');if(b)b.className='err'}).then(function(){S.busy=false;btn()});
  return S.cur
}
function queue(){
  /* v126: 로컬 저장 때는 '저장 필요' 표시만. 클라우드 자동 업로드는 출격 직전·출격 종료 때만 (XZC.flush) */
  var c=cl();c.dirty=true;if(S.user)c.uid=c.uid||S.user.uid;setCl(c)
}
/* v215: 압수 문서(관리자가 압수하며 쓴 저장)이고 아직 적용 안 한 명령이 있으면 명령 목록을 돌려준다 */
function szOrders(x){
  if(!x||!x.adm||!window.XZG)return null;
  try{var o=JSON.parse(x.data);if(o.adqAt!==x.ts||!Array.isArray(o.adq))return null;
    var me=JSON.parse(ls().getItem(KEY)||'null');if(!me)return null;
    var done={};(me.adq||[]).forEach(function(a){done[a.id]=1});
    return o.adq.some(function(a){return !done[a.id]})?o.adq:null}catch(e){return null}
}
function szRun(q){
  var got=XZG.seize(q);if(!got.length)return;
  var t='관리자가 압수했습니다: '+got.slice(0,5).join(', ')+(got.length>5?' 외 '+(got.length-5)+'건':'');
  XZG.notice(t);LOG('adm','admin',t)
}
/* 저장 전체를 덮어쓰지 않고 내 저장에서 압수분만 뺀다 (아직 안 올린 진행분 유지) */
function szTake(x){
  var q=szOrders(x);if(!q||cl().uid!==S.user.uid)return false;
  if(XZG.busy()){S.pendSz=x;return true}
  S.pendSz=null;szRun(q);setCl({uid:S.user.uid,ts:x.ts,dirty:true});push();return true
}
function useCloud(d){window.__noPersist=true;wr(KEY,d.data);setCl({uid:S.user.uid,ts:d.ts,dirty:false});location.reload()}
function useLocal(){setCl({uid:S.user.uid,ts:0,dirty:true});return push().then(function(){S.choosing=false;closeMod()})}
/* v107: 한 번도 플레이하지 않은 기본 저장(출격 0회·기록 없음·시작 현금)은 묻지 않고 계정 저장을 바로 사용 */
function isFreshSave(j){
  if(!j)return true;
  try{var o=JSON.parse(j);return !(o.raids|0)&&!(o.ext|0)&&!(o.runlog&&o.runlog.length)&&(o.cash==null||o.cash===30000)}catch(e){return false}
}
function sync(){
  if(!S.user)return;
  var ask=S.askNext;S.askNext=false;
  docRef().get().then(function(snap){
    var c=cl(),local=ls().getItem(KEY);
    if(!snap.exists){if(local)push();return}
    var d=snap.data();
    if(local===d.data){if(c.uid!==S.user.uid||c.ts!==d.ts||c.dirty)setCl({uid:S.user.uid,ts:d.ts,dirty:false});return}
    if(szTake(d))return;
    if(ask&&local&&local!==d.data){if(isFreshSave(local))return useCloud(d);return choose(d,local,c.uid===S.user.uid?c.ts:0)}
    if(d.adm&&d.ts>(c.uid===S.user.uid?c.ts:0))return useCloud(d);
    if(c.uid!==S.user.uid){if(local&&local!==d.data&&!isFreshSave(local))return choose(d,local,c.ts);return useCloud(d)}
    if(d.ts>c.ts){if(c.dirty&&local&&local!==d.data&&!isFreshSave(local))return choose(d,local,c.ts);return useCloud(d)}
    if(c.dirty)push()
  }).catch(function(e){var b=$('cloudBtn');if(b)b.className='err'})
}
function choose(d,local,lts){
  S.choosing=true;openMod();
  $('cloudBody').innerHTML='<h3>저장 선택</h3><div class="note" style="margin:0 0 6px">이 기기와 계정의 저장이 서로 다릅니다. 하나를 고르세요. 고르지 않은 쪽은 사라집니다.</div>'+
  '<div>☁ 계정 저장</div>'+sum(d.data,d.ts)+'<div>📱 이 기기 저장</div>'+sum(local,lts)+
  '<div class="row"><button class="pri" id="cmCloud">계정 저장 사용</button><button class="dng" id="cmLocal">이 기기 저장으로 덮어쓰기</button></div><div class="msg" id="cloudMsg"></div>';
  $('cmCloud').onclick=function(){useCloud(d)};
  $('cmLocal').onclick=function(){this.disabled=true;useLocal()};
}

/* ===== 친구 · 우편함 · 선물 ===== */
function fsv(){return firebase.firestore.FieldValue}
function myId(){return idFrom(S.user)}
function startUser(){
  var uid=S.user.uid,id=myId();
  F={m:{},loaded:false};MB=[];
  S.db.collection('names').doc(id).get().then(function(d){if(!d.exists)return S.db.collection('names').doc(id).set({uid:uid})}).catch(function(){});
  logClean();
  S.db.collection('friends').doc(uid).get().then(function(d){F.m=(d.exists&&d.data().m)||{};F.loaded=true;procInbox();resumePend();rerender()}).catch(function(){F.loaded=true});
  if(unsubS)unsubS();
  unsubS=S.db.collection('saves').doc(uid).onSnapshot(function(d){
    if(!d.exists)return;var x=d.data();if(!x.adm)return;
    if(szTake(x))return;
    var c=cl();if(c.uid===uid&&x.ts<=c.ts)return;if(ls().getItem(KEY)===x.data)return;
    if(window.XZG&&XZG.inRaid()){S.pendAdm=x;return}
    useCloud(x)},function(){});
  if(unsub)unsub();
  unsub=S.db.collection('inbox').doc(uid).collection('items').onSnapshot(function(q){
    MB=[];q.forEach(function(d){var x=d.data();x.id=d.id;if(x.type!=='inv'||!PR[x.id])MB.push(x)});
    MB.sort(function(a,b){return (b.ts||0)-(a.ts||0)});procInbox();btn();rerender()},function(){})
}
function stopUser(){if(unsub){unsub();unsub=null}if(unsubS){unsubS();unsubS=null}F={m:{},loaded:false};MB=[];GF=null;TAB='info'}
function mbDoc(id){return S.db.collection('inbox').doc(S.user.uid).collection('items').doc(id)}
function procInbox(){
  if(!S.user||!F.loaded)return;
  MB.forEach(function(x){
    /* v200: 친구 방 초대 — 받으면 바로 지우고, 10분 안의 초대만 알림으로 띄운다 */
    if(x.type==='inv'&&!PR[x.id]){PR[x.id]=1;mbDoc(x.id).delete().catch(function(){});
      if(Date.now()-(x.ts||0)<6e5&&/^[A-Z0-9]{6}$/.test(x.code||'')&&window.MPX&&MPX.gotInvite)try{MPX.gotInvite(x.from,x.fromName,x.code)}catch(e){}}
    if(x.type==='accept'&&!PR[x.id]){PR[x.id]=1;
      var o={};o[x.from]=String(x.fromName||'').slice(0,20);F.m[x.from]=o[x.from];
      S.db.collection('friends').doc(S.user.uid).set({m:o},{merge:true}).then(function(){return mbDoc(x.id).delete()}).catch(function(){})}
  })
}
function rerender(){if(!(S.open&&S.user&&!S.choosing))return;var a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&$('cloudBody').contains(a))return;renderMain()}
function friendList(){return Object.keys(F.m).map(function(u){return {uid:u,name:F.m[u]}}).sort(function(a,b){return a.name<b.name?-1:1})}
/* v228: 우편 쪽지 — 400자, UTF-8 100바이트까지 무료, 넘는 부분은 10바이트마다 ₩15,000. 선물과 함께 보내면 서버 쓰기 1번 */
var NOTE_MAX=400,NOTE_FREE=100,NOTE_UNIT=10,NOTE_PRICE=15000;
function noteBytes(s){return new TextEncoder().encode(s).length}
function noteFee(s){return Math.ceil(Math.max(0,noteBytes(s)-NOTE_FREE)/NOTE_UNIT)*NOTE_PRICE}
function noteBox(label){return '<label for="gfNote">'+label+'</label><textarea id="gfNote" maxlength="'+NOTE_MAX+'" rows="3" placeholder="함께 보낼 말 (선택)" style="width:100%;box-sizing:border-box;resize:vertical;font:500 16px/1.5 \'Noto Sans KR\',sans-serif;padding:8px;border-radius:2px;border:1px solid #4a5246;background:#10130f;color:#e4e1d3"></textarea>'}
function noteHtml(x){return x.text?'<div style="margin-top:4px;padding:5px 8px;border-left:2px solid #79b665;background:#12160f;color:#e4e1d3;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(String(x.text).slice(0,NOTE_MAX))+'</div>':''}
function isNote(x){return !!x.text&&!x.item&&!(x.cash>0)}
function sendMail(toUid,o){
  var d={type:o.type,from:S.user.uid,fromName:myId(),item:o.item||'',cash:o.cash||0,ts:Date.now()};if(o.code)d.code=String(o.code).slice(0,6);if(o.text)d.text=String(o.text).slice(0,NOTE_MAX);
  return S.db.collection('inbox').doc(toUid).collection('items').add(d)
}
function addFriend(){
  var id=($('fdId').value||'').trim().toLowerCase();
  if(!idOk(id)){msg('아이디 형식을 확인하세요');return}
  if(id===myId()){msg('내 아이디입니다');return}
  msg('찾는 중…',true);
  S.db.collection('names').doc(id).get().then(function(d){
    if(!d.exists){msg('없는 아이디입니다');return}
    var uid=d.data().uid;
    if(F.m[uid]){msg('이미 친구입니다');return}
    return sendMail(uid,{type:'req'}).then(function(){$('fdId').value='';msg('친구 요청을 보냈습니다',true)})
  }).catch(function(e){msg(errTxt(e))})
}
function accept(x){
  var o={};o[x.from]=String(x.fromName||'').slice(0,20);F.m[x.from]=o[x.from];
  S.db.collection('friends').doc(S.user.uid).set({m:o},{merge:true})
    .then(function(){return sendMail(x.from,{type:'accept'})})
    .then(function(){return mbDoc(x.id).delete()}).then(function(){msg('친구가 되었습니다',true)}).catch(function(e){msg(errTxt(e))})
}
function decline(x){mbDoc(x.id).delete().catch(function(){})}
function unfriend(uid){
  var o={};o[uid]=fsv().delete();delete F.m[uid];renderMain();
  S.db.collection('friends').doc(S.user.uid).set({m:o},{merge:true}).catch(function(e){msg(errTxt(e))})
}
var LG={rows:null,all:false,busy:false};
/* v126: 거래 로그는 7일만 보관. 로그인 때 하루 한 번 7일 지난 내 로그를 지우고, 관리자는 모든 사람의 오래된 로그를 최대 300개씩 정리 */
function logClean(){
  if(!S.user||!S.db)return;
  var uid=S.user.uid,day=new Date(Date.now()+9*36e5).toISOString().slice(0,10),c=rd('xz.lgc')||{};
  if(c[uid]===day)return;
  var cut=Date.now()-7*864e5-36e5,col=S.db.collection('logs');
  var q=isAdm()?col.where('ts','<',cut).limit(300):col.where('uid','==',uid);
  q.get().then(function(r){var ps=[];r.forEach(function(d){if((d.data().ts||0)<cut)ps.push(d.ref.delete())});return Promise.all(ps)})
   .then(function(){var c2=rd('xz.lgc')||{};c2[uid]=day;wr('xz.lgc',c2);LG.rows=null}).catch(function(){});
}
function LOG(type,peer,text){
  if(!S.user||!S.db)return;
  try{S.db.collection('logs').add({uid:S.user.uid,name:myId(),type:type,peer:String(peer||'').slice(0,20),text:String(text||'').slice(0,799),ts:Date.now()}).then(function(){LG.rows=null}).catch(function(){})}catch(e){}
}
/* v296: 기록 한 줄 = 요약 + (줄바꿈) + 쪽지 본문 — 서버 필드는 그대로 text 하나(300자) */
function logNote(what,note){return note?(what+'\n'+String(note).slice(0,NOTE_MAX)):what}
function mailPlain(x){
  var t='';if(x.item){try{t=XZG.describe(JSON.parse(x.item))}catch(e){t='아이템'}}
  if(x.cash>0)t+=(t?' + ':'')+'₩'+fmt(x.cash);return t||'빈 선물'
}
function loadLogs(){
  if(LG.busy)return;LG.busy=true;
  var col=S.db.collection('logs'),q=LG.all&&isAdm()?(col.orderBy?col.orderBy('ts','desc').limit(200):col):col.where('uid','==',S.user.uid);
  q.get().then(function(r){var a=[];r.forEach(function(d){a.push(d.data())});a.sort(function(x,y){return y.ts-x.ts});LG.rows=a.slice(0,200)}).catch(function(e){LG.rows=[];msg(errTxt(e))}).then(function(){LG.busy=false;if(TAB==='log')renderMain()})
}
/* v230: 출격 기록은 한 줄(결과·시간)로 보여 주고, 누르면 그 판의 상세 화면 */
function runTime(r){return Math.floor(r.sec/60)+'분 '+(r.sec%60)+'초'}
function runLabel(r){return r.res==='extract'?'<b style="color:#79b665">탈출</b>':'<b style="color:#e0533f">실패</b>'}
function runDetail(r){
  var ok=r.res==='extract',why=r.res==='mia'?'실종':r.res==='quit'?'포기':'사망',df=r.v1-r.v0;
  return '<button type="button" data-runback="1" style="margin-bottom:8px">← 기록 목록</button>'+
    '<h3 style="margin:0 0 6px;font-size:15px">'+runLabel(r)+(ok?'':' ('+why+')')+' · '+runTime(r)+'</h3>'+
    '<div style="color:#aab3a2;font-size:12px;line-height:1.7">'+when(r.ts)+'<br>'+esc(r.map)+' · '+esc(r.mode)+' · 처치 '+r.kills+'<br>출격 전 ₩'+fmt(r.v0)+(ok?' → 출격 후 ₩'+fmt(r.v1)+' ('+(df>=0?'+':'−')+'₩'+fmt(Math.abs(df))+')':' → 잃음 −₩'+fmt(r.v1))+'</div>'+
    (r.kit&&window.xzKit?xzKit(r.kit,r.res,true):'<div class="note">'+(r.loot&&r.loot.length?'얻은 물품: '+esc(r.loot.join(', '))+(r.lootN>r.loot.length?' 외 '+(r.lootN-r.loot.length)+'개':''):'얻은 물품 없음')+'<br>예전 기록이라 출격 전 · 후 물품 표는 없습니다.</div>')
}
function logHtml(){
  var rl=window.XZG?XZG.runlog():[];
  var sel=rl.filter(function(r){return r.ts===LG.sel})[0];
  if(sel)return runDetail(sel);
  var h='<h3 style="margin:0 0 6px;font-size:15px">출격 기록 <small style="color:#8d9685">최근 '+rl.length+'회</small></h3>';
  h+=rl.length?rl.slice().reverse().map(function(r){
    return '<button type="button" class="li" data-run="'+(+r.ts)+'" style="display:flex;width:100%;box-sizing:border-box;justify-content:space-between;align-items:center;text-align:left;cursor:pointer"><span>'+runLabel(r)+' · '+runTime(r)+'</span><span style="color:#8d9685;flex:0 0 auto;min-width:0">›</span></button>'}).join(''):'<div class="note">출격 기록이 없습니다.</div>';
  h+='<h3 style="margin:14px 0 6px;font-size:15px">선물·우편 기록</h3>';
  if(isAdm())h+='<div class="chips"><button data-lgs="me" class="'+(LG.all?'':'cur')+'">내 기록</button><button data-lgs="all" class="'+(LG.all?'cur':'')+'">전체 기록 (관리자)</button></div>';
  if(LG.rows==null){h+='<div class="note">불러오는 중…</div>';loadLogs()}
  else h+=LG.rows.length?LG.rows.map(function(x){
    var tp=x.type==='send'?'보냄':x.type==='recv'?'받음':'관리';
    return '<div class="li" style="display:block"><span style="color:#aab3a2;font-size:12px">'+when(x.ts)+(LG.all?' · '+esc(x.name):'')+'</span><br><b>'+tp+'</b>'+(x.peer?' · '+esc(x.peer):'')+' · '+esc(String(x.text||'').split('\n')[0])+noteHtml({text:String(x.text||'').split('\n').slice(1).join('\n')})+'</div>'}).join(''):'<div class="note">기록이 없습니다.</div>';
  return h
}
function takeMail(id){
  var ref=mbDoc(id);
  if(S.db.runTransaction)return S.db.runTransaction(function(t){return t.get(ref).then(function(d){if(!d.exists)return false;t.delete(ref);return true})});
  return ref.get().then(function(d){if(!d.exists)return false;return ref.delete().then(function(){return true})})
}
function pend(){return rd('xz.pend')||{}}
function setPend(o){wr('xz.pend',o)}
function claim(x){
  if(S.claiming)return;
  var cd=rd('xz.claimed')||[];
  if(cd.indexOf(x.id)>=0){mbDoc(x.id).delete().catch(function(){});return}
  var it=null;
  if(x.item){try{it=JSON.parse(x.item)}catch(e){it=null}
    if(!it||!window.XZG||!XZG.valid(it)){msg('받을 수 없는 선물입니다');return}
    if(!XZG.fits(it)){msg('보관함 칸이 부족합니다. 창고를 정리하거나 확장한 뒤 받으세요');return}}
  var cash=(x.cash>0&&isFinite(+x.cash))?Math.round(+x.cash):0;
  S.claiming=true;
  var pd=pend();pd[x.id]={item:it,cash:cash};setPend(pd);
  takeMail(x.id).then(function(got){
    var p2=pend();delete p2[x.id];setPend(p2);
    if(!got){msg('이미 받은 선물입니다');return}
    if(it)XZG.give(it);
    if(cash&&window.XZG)XZG.addCash(cash);
    var c2=rd('xz.claimed')||[];c2.push(x.id);wr('xz.claimed',c2.slice(-300));
    LOG('recv',x.fromName,logNote(isNote(x)?'쪽지':mailPlain(x)+(x.text?' + 쪽지':''),x.text));msg(isNote(x)?'쪽지를 확인했습니다':'선물을 받았습니다',true);push();
  }).catch(function(e){msg(errTxt(e))}).then(function(){S.claiming=false})
}
/* 받는 도중 앱이 꺼졌을 때 복구: 우편이 서버에서 지워졌고 아직 안 받았다면 지급 */
function resumePend(){
  var pd=pend(),ids=Object.keys(pd);if(!ids.length||!S.user)return;
  ids.forEach(function(id){
    mbDoc(id).get().then(function(d){
      var p2=pend(),e=p2[id];delete p2[id];setPend(p2);
      if(d.exists||!e)return;
      var cd=rd('xz.claimed')||[];if(cd.indexOf(id)>=0)return;
      if(e.item&&!XZG.give(e.item))return;
      if(e.cash)XZG.addCash(e.cash);
      cd.push(id);wr('xz.claimed',cd.slice(-300));push()
    }).catch(function(){})
  })
}
function mailText(x){
  if(x.type==='req')return '<b>'+esc(x.fromName)+'</b>님이 친구 요청을 보냈습니다';
  var t='';if(x.item){try{t=XZG.describe(JSON.parse(x.item))}catch(e){t='아이템'}}
  if(x.cash>0)t+=(t?' + ':'')+'₩'+fmt(x.cash);
  if(isNote(x))return '<b>'+esc(x.fromName)+'</b>님의 쪽지'+noteHtml(x);
  return '<b>'+esc(x.fromName)+'</b>님의 선물<br><span style="color:#aab3a2">'+esc(t||'빈 선물')+'</span>'+noteHtml(x)
}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var RCOL=['#444','#9aa39a','#6fbf5a','#4aa3e0','#a566e0','#e8a33a','#e0533f','#ffffff'];
var CATS=[['all','전체'],['weapon','무기'],['gear','방어구'],['ammo','탄약'],['med','의약품'],['thrmine','투척·지뢰'],['matpart','재료'],['val','물품']];
function catOf(k){return k==='weapon'?'weapon':k==='gear'?'gear':k==='ammo'?'ammo':k==='med'?'med':(k==='thr'||k==='mine')?'thrmine':(k==='mat'||k==='part'||k==='pick')?'matpart':'val'}
var GS={cat:'all',q:'',sel:null,items:[]};
function pickList(){
  var q=GS.q.trim().toLowerCase();
  return GS.items.filter(function(i){return (GS.cat==='all'||catOf(i.k)===GS.cat)&&(!q||i.name.toLowerCase().indexOf(q)>=0)})
    .sort(function(a,b){return (b.r-a.r)||(a.name<b.name?-1:a.name>b.name?1:0)})
}
function drawPick(){
  var cs=$('gfChips'),ls2=$('gfList');if(!cs||!ls2)return;
  cs.innerHTML=CATS.map(function(c){var n=c[0]==='all'?GS.items.length:GS.items.filter(function(i){return catOf(i.k)===c[0]}).length;
    return '<button type="button" data-cat="'+c[0]+'" class="'+(GS.cat===c[0]?'cur':'')+'">'+c[1]+' '+n+'</button>'}).join('');
  var L=pickList();
  ls2.innerHTML=L.length?L.map(function(i){return '<div class="pit'+(GS.sel&&GS.sel.uid===i.uid?' sel':'')+'" data-u="'+i.uid+'"><i style="background:'+(RCOL[i.r]||RCOL[1])+'"></i><b>'+esc(i.name)+'<small>'+esc(i.sub)+'</small></b><em>'+(i.n>1?'×'+fmt(i.n):'')+'</em></div>'}).join(''):'<div class="note" style="padding:10px">해당하는 아이템이 없습니다.</div>';
  Array.prototype.forEach.call(cs.querySelectorAll('[data-cat]'),function(e){e.onclick=function(){GS.cat=this.getAttribute('data-cat');drawPick()}});
  Array.prototype.forEach.call(ls2.querySelectorAll('[data-u]'),function(e){e.onclick=function(){var u=+this.getAttribute('data-u');GS.sel=GS.items.filter(function(i){return i.uid===u})[0]||null;drawPick();drawSel()}});
}
function drawSel(){
  var b=$('gfSelBox');if(!b)return;
  if(!GS.sel){b.innerHTML='<span style="color:#8d9685">위 목록에서 보낼 아이템을 누르세요</span>';return}
  var i=GS.sel;
  b.innerHTML='<div>선택: <b>'+esc(i.name)+'</b>'+(i.n>1?' (보유 '+fmt(i.n)+')':'')+'</div>'+(i.n>1?'<label for="gfQty">보낼 수량</label><div class="row" style="margin-top:0"><input id="gfQty" type="number" inputmode="numeric" min="1" max="'+i.n+'" value="1" style="flex:1"><button type="button" id="gfAll" style="flex:0 0 auto;min-width:0">전부</button></div>':'');
  if($('gfAll'))$('gfAll').onclick=function(){$('gfQty').value=GS.sel.n}
}
function giftForm(){
  var b=$('cloudBody');
  GS.items=window.XZG?XZG.stash():[];
  if(GS.sel&&!GS.items.some(function(i){return i.uid===GS.sel.uid}))GS.sel=null;
  else if(GS.sel)GS.sel=GS.items.filter(function(i){return i.uid===GS.sel.uid})[0];
  b.innerHTML='<h3>🎁 '+esc(GF.name)+'님께 선물</h3>'+
  '<div class="chips"><button type="button" id="gfTc" class="'+(GF.mode==='item'?'':'cur')+'">현금</button><button type="button" id="gfTi" class="'+(GF.mode==='item'?'cur':'')+'">보관함 아이템</button></div>'+
  (GF.mode==='item'?
    '<input id="gfQ" placeholder="이름으로 찾기" value="'+esc(GS.q)+'" autocomplete="off"><div class="chips" id="gfChips"></div><div class="plist" id="gfList"></div><div class="selbox" id="gfSelBox"></div>'
  :'<label for="gfAmt">금액 (보유 ₩'+fmt(window.XZG?XZG.cash():0)+')</label><input id="gfAmt" type="number" inputmode="numeric" min="1" value="1000">')+
  noteBox('쪽지')+'<div class="note" id="gfFee"></div>'+
  '<div class="row"><button class="pri" id="gfSend">보내기</button><button id="gfBack">뒤로</button></div><div class="msg" id="cloudMsg"></div>'+
  '<div class="note">친구가 다음에 접속하면 우편함에서 받을 수 있습니다. 보낸 선물은 되돌릴 수 없습니다.'+(GF.mode==='item'?'':' 쪽지만 보내려면 금액을 0으로 두세요.')+'</div>';
  var nt=$('gfNote');nt.value=GF.text||'';
  nt.oninput=function(){GF.text=this.value;var f=noteFee(this.value.trim());$('gfFee').textContent=noteBytes(this.value.trim())+'바이트 · '+(f?'쪽지 비용 ₩'+fmt(f):'무료 ('+NOTE_FREE+'바이트까지)')};
  nt.oninput();
  $('gfTc').onclick=function(){GF.mode='cash';giftForm()};
  $('gfTi').onclick=function(){GF.mode='item';giftForm()};
  if(GF.mode==='item'){$('gfQ').oninput=function(){GS.q=this.value;drawPick()};drawPick();drawSel()}
  $('gfBack').onclick=function(){GF=null;TAB='friends';renderMain()};
  $('gfSend').onclick=function(){
    var btnS=this,toUid=GF.uid,form=GF,note=$('gfNote').value.trim(),fee=noteFee(note);
    if(fee>XZG.cash()){msg('쪽지 비용 ₩'+fmt(fee)+'이 부족합니다');return}
    if(GF.mode!=='item'){
      var n=Math.floor(+$('gfAmt').value);
      if(!(n>=0)||(n===0&&!note)||n+fee>XZG.cash()){msg('금액을 확인하세요');return}
      var what=n?'₩'+fmt(n)+(note?' + 쪽지':''):'쪽지';
      btnS.disabled=true;XZG.addCash(-(n+fee));
      sendMail(toUid,{type:'gift',cash:n,text:note}).then(function(){LOG('send',F.m[toUid],logNote(what,note));form.text='';giftForm();msg('보냈습니다 · '+what,true)})
        .catch(function(e){XZG.addCash(n+fee);btnS.disabled=false;msg(errTxt(e)+' · 현금은 돌려받았습니다')})
    }else{
      if(!GS.sel){msg('보낼 아이템을 선택하세요');return}
      var q=$('gfQty')?Math.floor(+$('gfQty').value):1;
      if(!(q>=1)||q>GS.sel.n){msg('수량을 확인하세요');return}
      var out=XZG.take(GS.sel.uid,q);if(!out){msg('아이템을 찾을 수 없습니다');return}
      btnS.disabled=true;var nm=XZG.describe(out)+(note?' + 쪽지':'');if(fee)XZG.addCash(-fee);msg('서버에 먼저 저장하는 중…',true);
      var c1=cl();c1.dirty=true;setCl(c1);
      push().then(function(){
        if(cl().dirty)throw {code:'xz/unsynced'};
        return sendMail(toUid,{type:'gift',item:JSON.stringify(out),text:note})
      }).then(function(){LOG('send',F.m[toUid],logNote(nm,note));form.text='';giftForm();msg(nm+' 선물을 보냈습니다',true)})
        .catch(function(e){XZG.give(out);if(fee)XZG.addCash(fee);btnS.disabled=false;msg((e&&e.code==='xz/unsynced'?'서버에 저장하지 못했습니다. 연결을 확인하세요':errTxt(e))+' · 아이템은 돌려받았습니다')})
    }
  }
}

/* ===== v73: 관리자 도구 (서버 규칙이 admin 계정만 허용) ===== */
var AD={dt:null,tg:'me',mode:'item',cat:'all',q:'',sel:null,who:'',names:null,cat0:null,pl:null};
function isAdm(){return !!S.user&&idFrom(S.user)==='admin'}
window.xzIsAdm=isAdm;
function adNames(cb){
  S.db.collection('names').get().then(function(q){var a=[];q.forEach(function(d){a.push({name:d.id,uid:d.data().uid})});a.sort(function(x,y){return x.name<y.name?-1:1});AD.names=a;cb&&cb()}).catch(function(e){msg(errTxt(e))})
}
function adList(){
  var L=(AD.cat0||(AD.cat0=XZG.catalog())),q=AD.q.trim().toLowerCase();
  return L.map(function(x,i){x.i=i;return x}).filter(function(x){return (AD.cat==='all'||x.cat===AD.cat)&&(!q||x.name.toLowerCase().indexOf(q)>=0)}).sort(function(a,b){return (b.r-a.r)||(a.name<b.name?-1:1)})
}
function adDraw(){
  var cs=$('adChips'),ls2=$('adList');if(!cs||!ls2)return;
  var L=AD.cat0||(AD.cat0=XZG.catalog());
  cs.innerHTML=CATS.map(function(c){var n=c[0]==='all'?L.length:L.filter(function(i){return i.cat===c[0]}).length;return '<button type="button" data-adc="'+c[0]+'" class="'+(AD.cat===c[0]?'cur':'')+'">'+c[1]+' '+n+'</button>'}).join('');
  var X=adList().slice(0,150);
  ls2.innerHTML=X.length?X.map(function(i){return '<div class="pit'+(AD.sel===i.i?' sel':'')+'" data-i="'+i.i+'"><i style="background:'+(RCOL[i.r]||RCOL[1])+'"></i><b>'+esc(i.name)+'<small>'+esc(i.sub)+'</small></b></div>'}).join('')+(adList().length>150?'<div class="note" style="padding:8px">검색으로 더 좁혀 보세요 (150개까지 표시)</div>':''):'<div class="note" style="padding:10px">없습니다.</div>';
  Array.prototype.forEach.call(cs.querySelectorAll('[data-adc]'),function(e){e.onclick=function(){AD.cat=this.getAttribute('data-adc');adDraw()}});
  Array.prototype.forEach.call(ls2.querySelectorAll('[data-i]'),function(e){e.onclick=function(){AD.sel=+this.getAttribute('data-i');adDraw();adSel()}});
}
function adSel(){
  var b=$('adSelBox');if(!b)return;
  if(AD.sel==null){b.innerHTML='<span style="color:#8d9685">위 목록에서 아이템을 누르세요</span>';return}
  var x=AD.cat0[AD.sel],t=x.t;
  b.innerHTML='<div>선택: <b>'+esc(x.name)+'</b></div><label for="adQty">수량'+(t==='weapon'||t==='gear'||t==='val'?' (한 번에 최대 60개)':'')+'</label><input id="adQty" type="number" inputmode="numeric" min="1" value="'+(AD.qty||1)+'">'+
   (t==='weapon'||t==='gear'||t==='ammo'?'<label for="adCls">등급 (1~6)</label><input id="adCls" type="number" inputmode="numeric" min="1" max="6" value="'+(AD.cls||6)+'">':'')+
   (t==='mine'?(x.id==='7'?'<label for="adPw">바리케이드 내구 (1~10, 1은 파손)</label><input id="adPw" type="number" inputmode="numeric" min="1" max="10" value="'+Math.min(10,AD.pw||10)+'">':'<label for="adPw">지뢰 위력</label><input id="adPw" type="number" inputmode="numeric" min="1" max="12" value="'+Math.min(12,AD.pw||12)+'">'):'');
  b.oninput=function(e){var i=e.target,v=+i.value;if(!(v>=1))return;if(i.id==='adQty')AD.qty=Math.floor(v);else if(i.id==='adCls')AD.cls=Math.min(6,Math.floor(v));else if(i.id==='adPw')AD.pw=Math.floor(v)}
}
function adHtml(){
  var h='<div class="note" style="margin:0 0 6px">관리자 도구 · 서버 규칙으로 보호됩니다</div>'+
  '<div class="chips"><button data-adt="me" class="'+(AD.tg==='me'?'cur':'')+'">내 보관함</button><button data-adt="all" class="'+(AD.tg==='all'?'cur':'')+'">모든 플레이어</button><button data-adt="one" class="'+(AD.tg==='one'?'cur':'')+'">특정 플레이어</button></div>';
  if(AD.tg==='one'){
    h+=AD.names?'<select id="adWho"><option value="">플레이어 선택</option>'+AD.names.filter(function(n){return n.uid!==S.user.uid}).map(function(n){return '<option value="'+esc(n.uid)+'"'+(AD.who===n.uid?' selected':'')+'>'+esc(n.name)+'</option>'}).join('')+'</select>':'<div class="note">플레이어 목록을 불러오는 중…</div>';
  }
  h+='<div class="chips"><button data-adm="item" class="'+(AD.mode==='item'?'cur':'')+'">아이템</button><button data-adm="cash" class="'+(AD.mode==='cash'?'cur':'')+'">현금</button></div>';
  if(AD.mode==='cash')h+='<label for="adAmt">금액</label><input id="adAmt" type="number" inputmode="numeric" min="1" value="1000000">';
  else h+='<input id="adQ" placeholder="이름으로 찾기" value="'+esc(AD.q)+'" autocomplete="off"><div class="chips" id="adChips"></div><div class="plist" id="adList"></div><div class="selbox" id="adSelBox"></div>';
  if(AD.tg!=='me')h+=noteBox('쪽지 (관리자는 무료)').replace('id="gfNote"','id="adNote"').replace('for="gfNote"','for="adNote"');
  h+='<div class="row"><button class="pri" id="adGo">'+(AD.tg==='me'?'내 보관함에 지급':AD.tg==='all'?'모든 플레이어에게 보내기':'선택한 플레이어에게 보내기')+'</button></div>'+
  '<h3 style="margin:16px 0 6px;font-size:15px">플레이어 목록</h3><div class="row" style="margin-top:0"><button id="adLoad">불러오기</button></div><div id="adPl"></div>';
  return h
}
function adGo(){
  var n,cash=0,item='',spec=null,c,pw;
  if(AD.mode==='cash'){cash=Math.floor(+$('adAmt').value);if(!(cash>=1)){msg('금액을 확인하세요');return}}
  else{
    if(AD.sel==null){msg('아이템을 선택하세요');return}
    spec=AD.cat0[AD.sel];n=Math.floor(+$('adQty').value)||1;c=$('adCls')?+$('adCls').value:6;pw=$('adPw')?+$('adPw').value:12;
    if(!(n>=1)){msg('수량을 확인하세요');return}
  }
  if(AD.tg==='me'){
    if(cash){XZG.addCash(cash);LOG('adm','','내 보관함에 현금 ₩'+fmt(cash)+' 지급');msg('₩'+fmt(cash)+' 지급 완료',true);return}
    var d=XZG.grant(spec,n,c,pw);if(d)LOG('adm','','내 보관함에 '+spec.name+' ×'+d+' 지급');msg(d?(spec.name+' 지급 완료'+(d>1?' ×'+d:'')):'보관함 칸이 부족합니다 (창고를 확장하세요)',!!d);return
  }
  if(!cash){var it=XZG.make(spec,n,c,pw);if(!it){msg('만들 수 없는 아이템입니다');return}item=JSON.stringify(it);if(item.length>7500){msg('아이템 데이터가 너무 큽니다');return}}
  var targets=[];
  if(AD.tg==='one'){var w=$('adWho')?$('adWho').value:'';if(!w){msg('플레이어를 선택하세요');return}targets=[w]}
  else{(AD.names||[]).forEach(function(x){if(x.uid!==S.user.uid)targets.push(x.uid)});if(!targets.length){msg('보낼 플레이어가 없습니다');return}}
  var note=$('adNote')?$('adNote').value.trim():'';
  msg('보내는 중… ('+targets.length+'명)',true);
  Promise.all(targets.map(function(u){return sendMail(u,{type:'gift',item:item,cash:cash,text:note})})).then(function(){var what=cash?'₩'+fmt(cash):mailPlain({item:item});LOG('adm',AD.tg==='one'?(AD.names||[]).filter(function(n){return n.uid===targets[0]}).map(function(n){return n.name})[0]:'전체 '+targets.length+'명',what+' 선물');msg(targets.length+'명에게 보냈습니다',true)}).catch(function(e){msg(errTxt(e))})
}
/* v212: 관리자 — 보관함 용량(기본 100칸 + 확장) */
function adCap(o){return Math.max(100,Math.round(+(o&&o.cap))||100)}
function adLoad(){
  var box=$('adPl');if(box)box.innerHTML='<div class="note">불러오는 중…</div>';
  Promise.all([S.db.collection('names').get(),S.db.collection('saves').get(),S.db.collection('backups').get()]).then(function(r){
    var sv={},bk={},rows=[];
    r[1].forEach(function(d){sv[d.id]=d.data()});r[2].forEach(function(d){bk[d.id]=d.data()});
    r[0].forEach(function(d){var u=d.data().uid,x=sv[u],o=null;if(x){try{o=JSON.parse(x.data)}catch(e){}}rows.push({o:o,name:d.id,uid:u,cash:o?(o.cash!=null?o.cash:30000):null,raids:o?(o.raids|0):0,ext:o?(o.ext|0):0,sn:o&&Array.isArray(o.stash)?o.stash.length:0,cap:adCap(o),ts:x?x.ts:0,has:!!x,bk:bk[u]||null})});
    rows.sort(function(a,b){return a.name<b.name?-1:1});AD.pl=rows;adPlDraw()
  }).catch(function(e){msg(errTxt(e))})
}
/* v106: 관리자 — 플레이어 상세(자산·출격 기록). 저장 문서는 이미 admin 규칙으로 읽고 있으므로 읽기 전용 표시만 추가 */
function adDetail(r){
  var o=r.o;if(!o)return '<div class="note">저장을 읽을 수 없습니다.</div>';
  var st=Array.isArray(o.stash)?o.stash:[],tot=0,rows=[];
  st.forEach(function(it){var v=0;try{v=(it.v||0)*(it.n||1)}catch(e){}tot+=v;var nm='';try{nm=XZG.describe(it)}catch(e){nm=it.name||it.k}rows.push({nm:nm,v:v})});
  rows.sort(function(a,b){return b.v-a.v});
  var cash=o.cash!=null?o.cash:30000,rl=Array.isArray(o.runlog)?o.runlog:[];
  var h='<div class="li" style="display:block;background:#161a14"><b>자산</b><br><span style="color:#aab3a2;font-size:12px">현금 ₩'+fmt(cash)+' · 보관함 '+st.length+' / '+adCap(o)+'칸 (물품 가치 ₩'+fmt(tot)+') · 합계 ₩'+fmt(cash+tot)+' · 출격 '+(o.raids|0)+'회 · 탈출 '+(o.ext|0)+'회</span>';
  h+='<div style="max-height:360px;overflow:auto;margin-top:6px;font-size:12px;line-height:1.5">'+(rows.length?rows.map(function(x,i){return '<span style="color:#6f776a">'+(i+1)+'.</span> '+esc(x.nm)+' <span style="color:#8d9685">₩'+fmt(x.v)+'</span>'}).join('<br>'):'보관함이 비어 있습니다')+'</div>';
  h+='<br><b>출격 기록</b> <small style="color:#8d9685">최근 '+rl.length+'회</small>';
  h+=rl.length?rl.slice().reverse().map(function(q){
    var ok=q.res==='extract',col=ok?'#79b665':'#e0533f',lab=ok?'탈출':q.res==='mia'?'실종':q.res==='quit'?'포기':'사망',df=q.v1-q.v0;
    return '<div style="margin-top:6px"><b style="color:'+col+'">'+lab+'</b> · '+esc(q.map)+' · '+esc(q.mode)+' · '+Math.floor(q.sec/60)+'분 '+(q.sec%60)+'초<br><span style="color:#aab3a2;font-size:12px">'+when(q.ts)+' · 처치 '+q.kills+' · 출격 전 ₩'+fmt(q.v0)+(ok?' → ₩'+fmt(q.v1)+' ('+(df>=0?'+':'−')+'₩'+fmt(Math.abs(df))+')':' → 잃음 −₩'+fmt(q.v1))+
      (q.loot&&q.loot.length?'<br>얻은 물품: '+esc(q.loot.join(', '))+(q.lootN>q.loot.length?' 외 '+(q.lootN-q.loot.length)+'개':''):'')+'</span>'+(window.xzKit?xzKit(q.kit,q.res,false):'')+'</div>'}).join(''):'<div class="note">출격 기록이 없습니다.</div>';
  return h+'</div>'
}
/* v215: 관리자 — 플레이어의 현금·보관함 물품 압수 */
function adSeize(r,amt,picks){
  if(AD.szBusy)return Promise.reject('처리 중입니다');AD.szBusy=true;
  var ref=S.db.collection('saves').doc(r.uid);
  return ref.get().then(function(d){
    var x=d.exists?d.data():null,o=null;try{o=JSON.parse(x.data)}catch(e){}
    if(!o||!Array.isArray(o.stash))throw {why:'압수할 저장이 없습니다'};
    if(x.adm&&o.adqAt!==x.ts)throw {why:'초기화·되돌리기가 아직 플레이어에게 적용되지 않았습니다'};
    var have=o.cash!=null?o.cash:30000,c=Math.min(Math.max(0,Math.floor(amt)||0),have),items=[],names=[];
    o.cash=have-c;if(c)names.push('₩'+fmt(c));
    picks.forEach(function(p){
      var i=-1;o.stash.some(function(it,k){if(it.uid===p.uid&&XZG.sig(it)===p.sig){i=k;return true}return false});if(i<0)return;
      var it=o.stash[i],q=it.n||1,m=Math.max(1,Math.min(Math.floor(p.n)||1,q));
      names.push(XZG.describe(Object.assign({},it,{n:m})));items.push({uid:p.uid,sig:p.sig,n:m});
      if(m>=q)o.stash.splice(i,1);else it.n=q-m});
    if(!c&&!items.length)throw {why:'압수할 대상이 없습니다 (다시 불러오세요)'};
    var ts=Date.now();
    o.adq=(Array.isArray(o.adq)?o.adq:[]).concat({id:ts.toString(36)+Math.random().toString(36).slice(2,6),cash:c,items:items}).slice(-30);o.adqAt=ts;
    return ref.set({data:JSON.stringify(o),ts:ts,v:1,adm:true}).then(function(){
      var what=names.slice(0,5).join(', ')+(names.length>5?' 외 '+(names.length-5)+'건':'');
      LOG('adm',r.name,what+' 압수');adLoad();return {o:o,what:what}})
  }).then(function(res){AD.szBusy=false;return res},function(e){AD.szBusy=false;throw e&&e.why?e.why:errTxt(e)})
}
/* v123: 관리자 — 플레이어별 총합 자산 순위. 총합 = 현금 + 보관함 물품 가치(플레이어 상세의 '합계'와 같은 계산). test·admin 계정과 저장이 없는 계정은 제외 */
var AD_RANK_SKIP={test:1,admin:1};
function adRankRows(){
  var rows=[];
  (AD.pl||[]).forEach(function(r){
    if(!r.has||!r.o||AD_RANK_SKIP[String(r.name).toLowerCase()])return;
    var st=Array.isArray(r.o.stash)?r.o.stash:[],tot=0;
    st.forEach(function(it){try{tot+=(it.v||0)*(it.n||1)}catch(e){}});
    var cash=r.o.cash!=null?r.o.cash:30000;
    rows.push({name:r.name,cash:cash,items:tot,total:cash+tot})});
  rows.sort(function(a,b){return b.total-a.total||(a.name<b.name?-1:1)});
  return rows;
}
function adRankText(rows){return rows.map(function(x,i){return (i+1)+'위 '+x.name+' ₩'+fmt(x.total)+' (현금 ₩'+fmt(x.cash)+' + 물품 ₩'+fmt(x.items)+')'}).join('\n')}
function adRankHtml(){
  var rows=adRankRows();
  var h='<div class="li" style="display:block;background:#161a14"><b>총합 자산 순위</b> <small style="color:#8d9685">현금 + 보관함 물품 가치 · test·admin 제외 · '+rows.length+'명</small>';
  h+=rows.length?'<div style="margin-top:6px;font-size:13px;line-height:1.6">'+rows.map(function(x,i){return '<div><b style="color:'+(i<3?'#e8a33a':'#e4e1d3')+'">'+(i+1)+'위</b> '+esc(x.name)+' <b>₩'+fmt(x.total)+'</b> <span style="color:#8d9685;font-size:11px">현금 ₩'+fmt(x.cash)+' · 물품 ₩'+fmt(x.items)+'</span></div>'}).join('')+'</div><div class="row" style="margin-top:8px"><button id="adRankCopy">순위 복사</button></div>':'<div class="note">집계할 플레이어가 없습니다.</div>';
  return h+'</div>';
}
function adPlDraw(){
  var box=$('adPl');if(!box||!AD.pl)return;
  box.innerHTML=adRankHtml()+AD.pl.map(function(r,i){return '<div class="li"><span><b>'+esc(r.name)+'</b><br><span style="color:#aab3a2;font-size:12px">'+(r.has?('₩'+fmt(r.cash)+' · 보관함 '+r.sn+'/'+r.cap+'칸 · 출격 '+r.raids+'회 · 탈출 '+r.ext+'회<br>'+when(r.ts)):'저장 없음')+(r.bk?'<br>백업 '+when(r.bk.at):'')+'</span></span>'+(r.has?'<button data-vs="'+i+'">보관함</button><button data-dt="'+i+'">'+(AD.dt===r.uid?'닫기':'상세')+'</button>':'')+(r.uid===S.user.uid?'':'<button class="dng" data-rs="'+i+'">초기화</button>'+(r.bk?'<button data-rt="'+i+'">되돌리기</button>':''))+'</div>'+(AD.dt===r.uid?adDetail(r):'')}).join('')||'<div class="note">플레이어가 없습니다.</div>';
  Array.prototype.forEach.call(box.querySelectorAll('[data-rs]'),function(e){e.onclick=function(){if(this.getAttribute('data-c')){adReset(AD.pl[+this.getAttribute('data-rs')])}else{this.setAttribute('data-c','1');this.textContent='정말 초기화?'}}});
  Array.prototype.forEach.call(box.querySelectorAll('[data-vs]'),function(e){e.onclick=function(){var r=AD.pl[+this.getAttribute('data-vs')];closeMod();try{XZG.viewStash(r.name,r.o,r.uid===S.user.uid?null:function(amt,picks){return adSeize(r,amt,picks)})}catch(x){msg('보관함을 열 수 없습니다')}}});
  Array.prototype.forEach.call(box.querySelectorAll('[data-dt]'),function(e){e.onclick=function(){var r=AD.pl[+this.getAttribute('data-dt')];AD.dt=AD.dt===r.uid?null:r.uid;adPlDraw()}});
  var cp=$('adRankCopy');if(cp)cp.onclick=function(){var t=adRankText(adRankRows()),b=this;try{navigator.clipboard.writeText(t).then(function(){b.textContent='복사됨'},function(){b.textContent='복사 실패'})}catch(e){b.textContent='복사 실패'}};
  Array.prototype.forEach.call(box.querySelectorAll('[data-rt]'),function(e){e.onclick=function(){if(this.getAttribute('data-c')){adRestore(AD.pl[+this.getAttribute('data-rt')])}else{this.setAttribute('data-c','1');this.textContent='정말 되돌리기?'}}})
}
function adReset(r){
  msg('초기화 중…',true);
  S.db.collection('saves').doc(r.uid).get().then(function(d){
    var p=d.exists?S.db.collection('backups').doc(r.uid).set({data:d.data().data,ts:d.data().ts||0,name:r.name,at:Date.now()}):Promise.resolve();
    return p}).then(function(){return S.db.collection('saves').doc(r.uid).set({data:'{}',ts:Date.now(),v:1,adm:true})})
  .then(function(){LOG('adm',r.name,'저장 초기화 (백업됨)');msg(r.name+' 저장을 초기화했습니다 (백업됨)',true);adLoad()}).catch(function(e){msg(errTxt(e))})
}
function adRestore(r){
  msg('되돌리는 중…',true);
  S.db.collection('backups').doc(r.uid).get().then(function(d){if(!d.exists)throw {code:'none'};return S.db.collection('saves').doc(r.uid).set({data:d.data().data,ts:Date.now(),v:1,adm:true})})
  .then(function(){LOG('adm',r.name,'저장 되돌리기');msg(r.name+' 저장을 되돌렸습니다',true);adLoad()}).catch(function(e){msg(e&&e.code==='none'?'백업이 없습니다':errTxt(e))})
}
function adBind(){
  Array.prototype.forEach.call(document.querySelectorAll('[data-adt]'),function(e){e.onclick=function(){AD.tg=this.getAttribute('data-adt');if(AD.tg!=='me'&&!AD.names)adNames(function(){renderMain()});renderMain()}});
  Array.prototype.forEach.call(document.querySelectorAll('[data-adm]'),function(e){e.onclick=function(){AD.mode=this.getAttribute('data-adm');renderMain()}});
  if($('adWho'))$('adWho').onchange=function(){AD.who=this.value};
  if($('adQ')){$('adQ').oninput=function(){AD.q=this.value;adDraw()};adDraw();adSel()}
  if($('adGo'))$('adGo').onclick=adGo;
  if($('adLoad'))$('adLoad').onclick=adLoad;
  adPlDraw()
}
function delAcct(){
  if(isAdm()){msg('관리자 계정은 삭제할 수 없습니다');return}
  var pw=$('dlPw').value,id=($('dlId').value||'').trim().toLowerCase();
  if(!pw){msg('비밀번호를 입력하세요');return}
  if(id!==myId()){msg('아이디가 일치하지 않습니다');return}
  var bt=$('dlBtn');
  if(!bt.getAttribute('data-c')){bt.setAttribute('data-c','1');bt.textContent='정말 삭제? 한 번 더 누르세요';return}
  bt.disabled=true;msg('삭제 중…',true);
  var u=S.user,uid=u.uid,name=myId(),db=S.db;
  var cred=firebase.auth.EmailAuthProvider.credential(u.email,pw);
  u.reauthenticateWithCredential(cred).then(function(){
    if(unsub){unsub();unsub=null}if(unsubS){unsubS();unsubS=null}
    return db.collection('inbox').doc(uid).collection('items').get()
  }).then(function(q){
    var ps=[];q.forEach(function(d){ps.push(db.collection('inbox').doc(uid).collection('items').doc(d.id).delete())});return Promise.all(ps)
  }).then(function(){return Promise.all([db.collection('saves').doc(uid).delete(),db.collection('friends').doc(uid).delete(),db.collection('names').doc(name).delete(),db.collection('ranks').doc(uid).delete().catch(function(){})])})
  .then(function(){return u.delete()}).then(function(){
    try{ls().removeItem(CK)}catch(e){}
    S.user=null;F={m:{},loaded:false};MB=[];TAB='info';btn();view();msg('계정을 삭제했습니다',true)
  }).catch(function(e){
    bt.disabled=false;bt.removeAttribute('data-c');bt.textContent='계정 삭제';
    var c=e&&e.code||'';
    msg(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials'?'비밀번호가 틀렸습니다':errTxt(e));
    if(S.user&&!unsub)startUser()
  })
}
function changePw(){
  var o=$('pwOld').value,n=$('pwNew').value,n2=$('pwNew2').value;
  if(!o||!n||!n2){msg('모두 입력하세요');return}
  if(n.length<6){msg('새 비밀번호는 6자 이상이어야 합니다');return}
  if(n!==n2){msg('새 비밀번호 확인이 다릅니다');return}
  if(n===o){msg('현재와 다른 비밀번호를 입력하세요');return}
  msg('변경 중…',true);
  var cred=firebase.auth.EmailAuthProvider.credential(S.user.email,o);
  S.user.reauthenticateWithCredential(cred).then(function(){return S.user.updatePassword(n)}).then(function(){
    $('pwOld').value='';$('pwNew').value='';$('pwNew2').value='';msg('비밀번호를 변경했습니다',true)
  }).catch(function(e){var c=e&&e.code||'';
    msg(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials'?'현재 비밀번호가 틀렸습니다':c==='auth/requires-recent-login'?'다시 로그인한 뒤 시도하세요':errTxt(e))})
}
function renderMain(){
  if(!S.user)return view();
  if(GF)return giftForm();
  var b=$('cloudBody'),mn=mailN();
  var tabs='<div class="tabs2"><button data-t="info" class="'+(TAB==='info'?'cur':'')+'">내 계정</button><button data-t="friends" class="'+(TAB==='friends'?'cur':'')+'">친구</button><button data-t="mail" class="'+(TAB==='mail'?'cur':'')+'">우편함'+(mn?' ('+mn+')':'')+'</button><button data-t="log" class="'+(TAB==='log'?'cur':'')+'">기록</button>'+(isAdm()?'<button data-t="admin" class="'+(TAB==='admin'?'cur':'')+'">관리자</button>':'')+'</div>';
  var h='';
  if(TAB==='info'){
    h='<h3>☁ '+esc(myId())+'</h3><div class="note" style="margin:0 0 8px">로그인됨 · 진행 상황이 자동으로 저장됩니다.</div>'+
    '<div class="sum" id="rkBox">'+rkHtml()+'</div>'+
    '<div class="row"><button class="pri" id="cmSync">지금 저장</button><button class="dng" id="cmOut">로그아웃</button></div>'+
    '<h3 style="margin-top:16px;font-size:15px">비밀번호 변경</h3><label for="pwOld">현재 비밀번호</label><input id="pwOld" type="password" autocomplete="current-password"><label for="pwNew">새 비밀번호 (6자 이상)</label><input id="pwNew" type="password" autocomplete="new-password"><label for="pwNew2">새 비밀번호 확인</label><input id="pwNew2" type="password" autocomplete="new-password"><div class="row"><button id="pwBtn">비밀번호 변경</button></div>'+
    (isAdm()?'':'<h3 style="margin-top:16px;font-size:15px;color:#ffb09a">계정 삭제</h3><div class="note" style="margin:0 0 6px">계정과 서버에 저장된 진행 상황, 친구 목록, 우편이 모두 삭제되며 되돌릴 수 없습니다. 이 기기의 게임 저장은 그대로 남습니다.</div><label for="dlPw">비밀번호</label><input id="dlPw" type="password" autocomplete="current-password"><label for="dlId">확인을 위해 내 아이디를 입력</label><input id="dlId" autocapitalize="none" spellcheck="false" autocomplete="off"><div class="row"><button class="dng" id="dlBtn">계정 삭제</button></div>')
  }else if(TAB==='friends'){
    var fl=friendList();
    h='<label for="fdId">친구 추가 (상대 아이디)</label><input id="fdId" autocapitalize="none" spellcheck="false"><div class="row"><button class="pri" id="fdAdd">요청 보내기</button></div>'+
    '<div class="sub" style="margin:12px 0 4px;color:#aab3a2;font-size:12px">친구 '+fl.length+'명</div>'+
    (fl.length?fl.map(function(f){return '<div class="li"><span>'+esc(f.name)+'</span><button class="pri" data-gift="'+esc(f.uid)+'">선물</button><button class="dng" data-un="'+esc(f.uid)+'">삭제</button></div>'}).join(''):'<div class="note">아직 친구가 없습니다.</div>')
  }else if(TAB==='log'){
    h=logHtml()
  }else if(TAB==='admin'&&isAdm()){
    h=adHtml()
  }else{
    var ms=MB.filter(function(x){return x.type==='req'||x.type==='gift'});
    h=ms.length?ms.map(function(x,i){return '<div class="li"><span>'+mailText(x)+'</span>'+(x.type==='req'?'<button class="pri" data-ac="'+i+'">수락</button><button data-dc="'+i+'">거절</button>':'<button class="pri" data-cl="'+i+'">'+(isNote(x)?'확인':'받기')+'</button>')+'</div>'}).join(''):'<div class="note">받은 우편이 없습니다.</div>';
    window.__ms=ms
  }
  b.innerHTML=tabs+h+'<div class="row"><button id="cmClose">닫기</button></div><div class="msg" id="cloudMsg"></div>';
  Array.prototype.forEach.call(b.querySelectorAll('[data-t]'),function(e){e.onclick=function(){TAB=this.getAttribute('data-t');LG.sel=null;if(TAB==='log')LG.rows=null;renderMain()}});
  if($('cmSync'))$('cmSync').onclick=function(){msg('저장 중…',true);var c=cl();c.dirty=true;setCl(c);push().then(function(){msg(cl().dirty?'저장 실패 · 연결 확인':'저장 완료',!cl().dirty)})};
  if($('cmOut'))$('cmOut').onclick=function(){
    var bt=this;
    if(!bt.getAttribute('data-c')){bt.setAttribute('data-c','1');bt.textContent='이 기기 저장이 초기화됩니다. 한 번 더';msg('로그아웃하면 이 기기의 게임 저장이 새로 시작됩니다. 계정(서버) 저장은 그대로 남고, 다시 로그인하면 불러올 수 있습니다.');return}
    bt.disabled=true;msg('서버에 저장하는 중…',true);
    var c0=cl();c0.dirty=true;setCl(c0);
    push().then(function(){
      if(cl().dirty){bt.disabled=false;bt.removeAttribute('data-c');bt.textContent='로그아웃';msg('서버에 저장하지 못해 로그아웃을 취소했습니다. 연결을 확인하세요');return}
      return S.auth.signOut().then(function(){
        window.__noPersist=true;try{ls().removeItem(KEY);ls().removeItem(CK);ls().removeItem('xz.pend')}catch(e){}
        location.reload()})
    }).catch(function(e){bt.disabled=false;bt.removeAttribute('data-c');bt.textContent='로그아웃';msg(errTxt(e))})};
  Array.prototype.forEach.call(b.querySelectorAll('[data-lgs]'),function(e){e.onclick=function(){LG.all=this.getAttribute('data-lgs')==='all';LG.rows=null;renderMain()}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-run]'),function(e){e.onclick=function(){LG.sel=+this.getAttribute('data-run');renderMain()}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-runback]'),function(e){e.onclick=function(){LG.sel=null;renderMain()}});
  if($('fdAdd'))$('fdAdd').onclick=addFriend;
  if($('pwBtn'))$('pwBtn').onclick=changePw;
  if($('dlBtn'))$('dlBtn').onclick=delAcct;
  if(TAB==='info')rkRefresh();
  if(TAB==='admin'&&isAdm())adBind();
  Array.prototype.forEach.call(b.querySelectorAll('[data-gift]'),function(e){e.onclick=function(){var u=this.getAttribute('data-gift');GF={uid:u,name:F.m[u],mode:'cash'};GS.sel=null;GS.q='';GS.cat='all';renderMain()}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-un]'),function(e){e.onclick=function(){if(this.getAttribute('data-c')){unfriend(this.getAttribute('data-un'))}else{this.setAttribute('data-c','1');this.textContent='정말 삭제?'}}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-ac]'),function(e){e.onclick=function(){accept(window.__ms[+this.getAttribute('data-ac')])}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-dc]'),function(e){e.onclick=function(){decline(window.__ms[+this.getAttribute('data-dc')])}});
  Array.prototype.forEach.call(b.querySelectorAll('[data-cl]'),function(e){e.onclick=function(){claim(window.__ms[+this.getAttribute('data-cl')])}});
  $('cmClose').onclick=closeMod;
}
function openMod(){$('cloudMod').className='open';S.open=true}
function closeMod(){$('cloudMod').className='';S.open=false;GF=null}
function view(){
  if(S.choosing)return;
  var b=$('cloudBody');
  if(!S.cfg){b.innerHTML='<h3>계정 로그인</h3><div class="note">서버 설정이 아직 연결되지 않았습니다. 설정값을 넣으면 아이디와 비밀번호로 저장을 불러올 수 있습니다.</div><div class="row"><button id="cmClose">닫기</button></div>';$('cmClose').onclick=closeMod;return}
  if(S.user){renderMain();return}
  b.innerHTML='<h3>계정 로그인</h3>'+
  '<label for="cmId">아이디 (영문 소문자·숫자·_ 3~20자)</label><input id="cmId" autocomplete="username" autocapitalize="none" spellcheck="false">'+
  '<label for="cmPw">비밀번호 (6자 이상)</label><input id="cmPw" type="password" autocomplete="current-password">'+
  '<div class="row"><button class="pri" id="cmIn">로그인</button><button id="cmUp">회원가입</button></div><div class="row"><button id="cmClose">닫기</button></div>'+
  '<div class="msg" id="cloudMsg"></div><div class="note">비밀번호를 잊으면 복구할 수 없습니다. 계정 저장은 로그인한 뒤 자동으로 올라갑니다.</div>';
  function go(create){
    var id=($('cmId').value||'').trim().toLowerCase(),pw=$('cmPw').value||'';
    if(!idOk(id)){msg('아이디 형식을 확인하세요');return}
    if(pw.length<6){msg('비밀번호는 6자 이상이어야 합니다');return}
    msg('처리 중…',true);
    var p=create?S.auth.createUserWithEmailAndPassword(mail(id),pw):S.auth.signInWithEmailAndPassword(mail(id),pw);
    S.askNext=true;p.then(function(){view()}).catch(function(e){S.askNext=false;msg(errTxt(e))})}
  $('cmIn').onclick=function(){go(false)};$('cmUp').onclick=function(){go(true)};$('cmClose').onclick=closeMod;
}
function mount(){
  var hub=$('hub');if(!hub||$('cloudBtn'))return;
  var bar=document.createElement('div');bar.className='cloudbar';bar.innerHTML='<button id="cloudBtn" type="button">☁ 로그인</button>';hub.insertBefore(bar,hub.firstChild);
  var m=document.createElement('div');m.id='cloudMod';m.innerHTML='<div id="cloudBox"><div id="cloudBody"></div></div>';document.body.appendChild(m);
  m.addEventListener('pointerdown',function(e){if(e.target===m&&!$('cmCloud'))closeMod()});
  ['keydown','keyup','keypress'].forEach(function(t){m.addEventListener(t,function(e){e.stopPropagation()})});
  $('cloudBtn').onclick=function(){openMod();
    if(!S.cfg||S.ready){view();return}
    $('cloudBody').innerHTML='<h3>계정 로그인</h3><div class="note">서버에 연결하는 중…</div>';
    init(function(e){if(e){$('cloudBody').innerHTML='<h3>계정 로그인</h3><div class="note">서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.</div><div class="row"><button id="cmClose">닫기</button></div>';$('cmClose').onclick=closeMod;return}view()})}
}
setInterval(function(){if(S.pendAdm&&S.user&&!(window.XZG&&XZG.inRaid())){var x=S.pendAdm;S.pendAdm=null;useCloud(x)}},4000);
setInterval(function(){if(S.pendSz&&S.user&&window.XZG&&!XZG.busy()){var x=S.pendSz;S.pendSz=null;szTake(x)}},4000);
window.XZF={list:function(){return (S.user&&F.loaded)?friendList():[]},invite:function(uid,code){if(!S.user)return Promise.reject({code:'login'});return sendMail(uid,{type:'inv',code:code})},ready:function(){return !!(S.user&&F.loaded)}};
window.XZC={queue:queue,flush:function(){if(S.user&&cl().dirty)push()}};
function boot(){mount();if(S.cfg)init(function(){})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();

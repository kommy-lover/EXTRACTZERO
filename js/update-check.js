/* v175: 새 버전 안내 — 접속 직후, 켜 둔 동안 3분마다, 탭·창으로 돌아올 때(최소 3분 간격) 서버의 최신 파일 제목(버전)을 캐시 없이 확인해, 지금 실행 중인 버전과 다르면 새로고침 안내를 띄운다.
   로컬 파일(file://)이나 네트워크 오류일 땐 조용히 넘어간다. 레이드 중에는 안내만 하고 강제 새로고침은 하지 않는다 */
(function(){
  if(!/^https?:$/.test(location.protocol))return;
  var cur=(document.title.match(/v\d+/)||[''])[0],last=0,shown=false;
  if(!cur)return;
  function check(){
    var now=Date.now();if(shown||document.hidden||now-last<180000)return;last=now;
    fetch(location.pathname+location.search+(location.search?'&':'?')+'_vchk='+now,{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){
      var m=t.slice(0,30000).match(/<title>[^<]*?(v\d+)/);if(!m||m[1]===cur||shown)return;
      shown=true;
      var d=document.createElement('div');
      d.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;background:#e8a33a;color:#10130f;font:700 14px/1.5 sans-serif;padding:8px 12px;box-shadow:0 4px 18px rgba(0,0,0,.5);max-width:calc(100% - 20px);text-align:center';
      d.innerHTML='새 버전('+m[1]+')이 올라왔어요. <button type="button" id="ezNewReload" style="margin:0 4px;padding:3px 10px;font:700 13px sans-serif;cursor:pointer">새로고침</button> <button type="button" id="ezNewClose" style="padding:3px 10px;font:700 13px sans-serif;cursor:pointer">나중에</button><div style="font:500 11px sans-serif;margin-top:2px">레이드 중이면 끝난 뒤에 눌러 주세요 (새로고침하면 진행 중인 레이드가 사라질 수 있어요)</div>';
      document.body.appendChild(d);
      /* 그냥 새로고침하면 브라우저에 남은 옛 파일이 다시 뜰 수 있어, 버전을 붙인 주소로 연다 */
      document.getElementById('ezNewReload').onclick=function(){var q=new URLSearchParams(location.search);q.set('v',m[1]);location.replace(location.pathname+'?'+q.toString()+location.hash)};
      document.getElementById('ezNewClose').onclick=function(){d.remove()};
    }).catch(function(){});
  }
  setTimeout(check,2500);
  setInterval(check,30000);
  window.addEventListener('focus',check);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
})();

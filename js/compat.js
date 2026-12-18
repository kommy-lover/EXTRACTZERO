(function(){
/* v39: 폰 자체 HTML 뷰어 호환 — 저장소 접근 차단·구형 엔진 대비 */
var ok=false;try{var w=window['local'+'Storage'];w.setItem('__t','1');w.removeItem('__t');window.LS=w;ok=true}catch(e){}
if(!ok){var m={};window.LS={getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}};window.__lsFallback=true}
if(!Object.assign)Object.assign=function(t){for(var i=1;i<arguments.length;i++){var s=arguments[i];if(s)for(var k in s)if(Object.prototype.hasOwnProperty.call(s,k))t[k]=s[k]}return t};
if(!Math.hypot)Math.hypot=function(){var t=0;for(var i=0;i<arguments.length;i++)t+=arguments[i]*arguments[i];return Math.sqrt(t)};
if(!Array.prototype.find)Array.prototype.find=function(f,th){for(var i=0;i<this.length;i++)if(f.call(th,this[i],i,this))return this[i]};
if(!Array.prototype.includes)Array.prototype.includes=function(v){return this.indexOf(v)>=0};
[window.Float32Array,window.Uint8Array,window.Int32Array].forEach(function(T){if(T&&!T.prototype.fill)T.prototype.fill=function(v){for(var i=0;i<this.length;i++)this[i]=v;return this}});
if(!window.requestAnimationFrame)window.requestAnimationFrame=function(f){return setTimeout(function(){f(Date.now())},16)};
})()
'use strict';
var $=function(id){return document.getElementById(id)};
var TAU=Math.PI*2;
var clamp=function(v,a,b){return v<a?a:v>b?b:v};
var rnd=function(a,b){return a+Math.random()*(b-a)};
var ri=function(a,b){return Math.floor(rnd(a,b+1))};
var pick=function(a){return a[(Math.random()*a.length)|0]};
var wpick=function(list){var s=0,i;for(i=0;i<list.length;i++)s+=list[i][1];var r=Math.random()*s;for(i=0;i<list.length;i++){r-=list[i][1];if(r<0)return list[i][0]}return list[0][0]};
var angDiff=function(a,b){var d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return Math.abs(d)};
var angToward=function(a,b,m){var d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI;return a+clamp(d,-m,m)};
var fmt=function(n){return Math.round(n).toLocaleString('ko-KR')};
var dist=function(ax,ay,bx,by){return Math.hypot(ax-bx,ay-by)};

/* ============ DATA ============ */
var W=3600,H=2800,VIS_R=820,VIS_BASE=820,rollVault=false,rollBoost=false,gasZ=[],VAULT_MUL=[.3,.7,1,1.2,1.4,3];
var RN=['','일반','고급','희귀','영웅','전설','신화','초월'];
var RC=['#444','#9aa39a','#6fbf5a','#4aa3e0','#a566e0','#e8a33a','#e0533f','#ffffff'];
var ROMAN=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ'];
var GEAR={
  helmet:{name:'방탄 헬멧',ico:'헬멧',max:[0,30,40,50,60,75,90],val:[0,1200,3000,6500,13000,26000,52000]},
  armor:{name:'방탄복',ico:'방탄',max:[0,50,70,90,115,140,170],val:[0,1800,4200,9000,18000,36000,70000]},
  pack:{name:'배낭',ico:'배낭',slots:[0,8,12,16,20,24,30],val:[0,900,2400,5200,10500,21000,40000]},
  rig:{name:'체스트 리그',ico:'리그',slots:[0,3,4,5,6,8,10],val:[0,800,2000,4200,8500,17000,32000]}
};
var CAL={
  c556:{name:'5.56×45',dmg:26,step:2,pel:1,rv:1},
  c762:{name:'7.62×51',dmg:40,step:2.5,pel:1,rv:1.4},
  g12:{name:'12게이지',dmg:10,step:1.5,pel:7,rv:3},
  a50:{name:'.50 AE',dmg:48,step:3,pel:1,rv:2},
  c9:{name:'9×19',dmg:20,step:1.5,pel:1,rv:.1},
  c45:{name:'.45 ACP',dmg:28,step:2,pel:1,rv:.8},
  c545:{name:'5.45×39',dmg:28,step:2,pel:1,rv:1},
  /* 신규 일반 탄종 */
  c22:{name:'.22 LR',dmg:16,step:1.6,pel:1,rv:.05,q:.5},
  c357:{name:'.357 매그넘',dmg:36,step:2.4,pel:1,rv:.9},
  c44:{name:'.44 매그넘',dmg:46,step:2.8,pel:1,rv:1.2},
  c68:{name:'6.8×51',dmg:44,step:2.8,pel:1,rv:1.6},
  c65:{name:'6.5 크리드모어',dmg:52,step:3,pel:1,rv:2},
  c338:{name:'.338 라푸아',dmg:72,step:4.2,pel:1,rv:3.5,hv:1},
  /* 특수탄: 철갑(AP)=방어구 관통↑ · RIP=비방어 부위 대박/방어구에 약함 · 소이=화상 · 아음속=소음 · 슬러그=단발 고위력 */
  c57:{name:'5.7×28 AP',dmg:22,step:1.8,pel:1,rv:.9,fx:'ap',sp:1,note:'철갑'},
  c46:{name:'4.6×30 AP',dmg:21,step:1.8,pel:1,rv:.9,fx:'ap',sp:1,note:'철갑'},
  c556a:{name:'5.56 AP',dmg:26,step:2.2,pel:1,rv:1.5,fx:'ap',sp:1,note:'철갑'},
  c127:{name:'12.7×108 AP',dmg:100,step:5.5,pel:1,rv:5.5,fx:'ap',sp:1,hv:1,note:'철갑'},
  c556r:{name:'5.56 RIP',dmg:27,step:2,pel:1,rv:.35,fx:'rip',sp:1,note:'RIP'},
  c9r:{name:'9×19 RIP',dmg:22,step:1.6,pel:1,rv:.2,fx:'rip',sp:1,note:'RIP'},
  c762i:{name:'7.62 소이',dmg:38,step:2.2,pel:1,rv:1.8,fx:'inc',sp:1,note:'소이'},
  g12i:{name:'12게이지 소이',dmg:7,step:1,pel:8,rv:3.2,fx:'inc',sp:1,sh:1,note:'소이'},
  c939:{name:'9×39 아음속',dmg:36,step:2.4,pel:1,rv:1.2,q:.4,sp:1,note:'아음속·소음'},
  c300:{name:'.300 BLK 아음속',dmg:32,step:2.2,pel:1,rv:1.1,q:.4,sp:1,note:'아음속·소음'},
  g12s:{name:'12게이지 슬러그',dmg:78,step:4,pel:1,rv:3,sh:1,sp:1,note:'슬러그'},
  /* 파쇄탄: 방어구 내구도를 3배로 깎음 · 살점 피해는 15% 낮음 */
  c9b:{name:'9×19 파쇄',dmg:19,step:1.6,pel:1,rv:.8,fx:'shred',sp:1,note:'파쇄'},
  c556b:{name:'5.56 파쇄',dmg:24,step:2,pel:1,rv:1.3,fx:'shred',sp:1,note:'파쇄'},
  c762b:{name:'7.62 파쇄',dmg:38,step:2.4,pel:1,rv:1.6,fx:'shred',sp:1,note:'파쇄'},
  /* 소이탄 확장: 일반 소이 + 아음속 소이(q=소음, 소음기 무기와 함께 쓰면 스캐브가 경계만 함). 모두 상점 전용 */
  c9i:{name:'9×19 소이',dmg:20,step:1.6,pel:1,rv:.9,fx:'inc',sp:1,note:'소이'},
  c45i:{name:'.45 소이',dmg:28,step:2,pel:1,rv:1,fx:'inc',sp:1,note:'소이'},
  a50i:{name:'.50 AE 소이',dmg:46,step:2.8,pel:1,rv:2.2,fx:'inc',sp:1,note:'소이'},
  c338i:{name:'.338 소이',dmg:68,step:4,pel:1,rv:3.8,fx:'inc',hv:1,sp:1,note:'소이'},
  c22i:{name:'.22 아음속 소이',dmg:15,step:1.5,pel:1,rv:.6,q:.4,fx:'inc',sp:1,note:'아음속·소이'},
  c9is:{name:'9×19 아음속 소이',dmg:24,step:1.8,pel:1,rv:1.1,q:.4,fx:'inc',sp:1,note:'아음속·소이'},
  c939i:{name:'9×39 아음속 소이',dmg:34,step:2.2,pel:1,rv:1.4,q:.4,fx:'inc',sp:1,note:'아음속·소이'},
  c300i:{name:'.300 BLK 아음속 소이',dmg:30,step:2,pel:1,rv:1.3,q:.4,fx:'inc',sp:1,note:'아음속·소이'},
  /* RIP 확장: 립탄은 전부 싼 탄 (몸통 맨몸 판정 / 헤드 약함) */
  c762r:{name:'7.62 RIP',dmg:38,step:2.4,pel:1,rv:.5,fx:'rip',sp:1,note:'RIP'},
  c545r:{name:'5.45 RIP',dmg:27,step:2,pel:1,rv:.35,fx:'rip',sp:1,note:'RIP'},
  c45r:{name:'.45 RIP',dmg:28,step:2,pel:1,rv:.25,fx:'rip',sp:1,note:'RIP'},
  g12r:{name:'12게이지 RIP',dmg:9,step:1.5,pel:7,rv:.8,fx:'rip',sh:1,sp:1,note:'RIP'},
  /* v78: 40mm 유탄 — 맞은 곳(벽·적·조준 지점)에서 폭발 · 반경 피해 + 벽 철거 · 상점 전용 */
  g40:{name:'40mm 유탄',dmg:45,step:17.5,pel:1,rv:5,gl:1,sp:1,note:'폭발'}
};
var AMMO_PRICE_MULT=19.25; /* 모든 탄약 가격 배율 (탄 1발 가치 = 등급별 기본값 × 탄종 배율 rv × 이 값). 19.25 → 3급 rv1 탄 가치 616 · 6급 rv1 탄 가치 2,079 */
var ROUND_VAL=[0,14,21,32,48,72,108].map(function(v){return v*AMMO_PRICE_MULT}); /* 등급 간 약 1.5배 (3급 기준 고정) */
var WEAP={
  slingshot:{name:'새총',short:'새총',cal:'c22',mag:1,delay:.3,auto:false,spread:.008,rec:.006,reload:.5,speed:760,mul:.48,rar:1,range:360,noise:100,val:300,len:17,sec:true,free:true,ignoreArmor:true,snd:[3000,.035]},
  ar:{name:'AR-5 돌격소총',short:'AR',cal:'c556',mag:30,delay:.092,auto:true,spread:.032,rec:.0055,reload:2.2,speed:1100,mul:1,rar:3,range:1100,noise:950,val:9000,len:26},
  m14:{name:'M14',short:'M14',cal:'c762',mag:20,delay:.15,auto:false,spread:.018,rec:.009,reload:2.6,speed:1250,mul:1,rar:4,range:1250,noise:1050,val:16000,len:28},
  dmr:{name:'DMR 정밀소총',short:'DMR',cal:'c762',mag:10,delay:.34,auto:false,spread:.002,rec:.004,reload:3,speed:1550,mul:1.2,rar:5,range:1600,noise:1150,val:34000,len:32},
  shot:{name:'M870 샷건',short:'샷건',cal:'g12',mag:8,delay:.8,auto:false,spread:.16,rec:.03,reload:.48,speed:950,mul:1,rar:2,range:520,noise:1000,val:5000,len:27,shell:true},
  deagle:{name:'데저트 이글',short:'D.E.',cal:'a50',mag:7,delay:.26,auto:false,spread:.02,rec:.03,reload:1.9,speed:1050,mul:1,rar:4,range:900,noise:1100,val:14000,len:15,sec:true},
  glock:{name:'G17 권총',short:'G17',cal:'c9',mag:17,delay:.12,auto:false,spread:.03,rec:.016,reload:1.6,speed:900,mul:1,rar:1,range:600,noise:700,val:2500,len:13,sec:true,snd:[1800,.07]},
  m1911:{name:'M1911 .45 권총',short:'1911',cal:'c45',mag:8,delay:.2,auto:false,spread:.024,rec:.022,reload:1.8,speed:900,mul:1.1,rar:2,range:650,noise:800,val:5500,len:14,sec:true,snd:[1500,.1]},
  mac10:{name:'MAC-10 머신피스톨',short:'MAC',cal:'c9',mag:32,delay:.05,auto:true,spread:.085,rec:.008,reload:2,speed:850,mul:.85,rar:3,range:450,noise:850,val:9000,len:14,sec:true,snd:[2400,.06]},
  revolver:{name:'M500 리볼버',short:'REV',cal:'a50',mag:5,delay:.55,auto:false,spread:.018,rec:.045,reload:3,speed:1150,mul:1.45,rar:5,range:1000,noise:1250,val:24000,len:17,sec:true,snd:[1100,.22]},
  smg:{name:'MP-9 기관단총',short:'MP9',cal:'c9',mag:30,delay:.065,auto:true,spread:.05,rec:.006,reload:1.9,speed:900,mul:1,rar:2,range:650,noise:800,val:6500,len:20,snd:[2200,.07]},
  spas:{name:'SPAS-12 반자동 샷건',short:'SPAS',cal:'g12',mag:8,delay:.45,auto:false,spread:.14,rec:.028,reload:.5,speed:950,mul:1.1,rar:3,range:540,noise:1000,val:9500,len:27,shell:true,snd:[900,.2]},
  ak74:{name:'AK-74',short:'AK',cal:'c545',mag:30,delay:.1,auto:true,spread:.042,rec:.0075,reload:2.3,speed:1050,mul:1.05,rar:3,range:1050,noise:950,val:11000,len:27,snd:[1900,.1]},
  sks:{name:'SKS 카빈',short:'SKS',cal:'c762',mag:10,delay:.18,auto:false,spread:.024,rec:.016,reload:2.4,speed:1200,mul:1.1,rar:3,range:1300,noise:1050,val:12000,len:25,snd:[1300,.13]},
  vector:{name:'KRISS 벡터',short:'VEC',cal:'c45',mag:25,delay:.055,auto:true,spread:.04,rec:.005,reload:2,speed:950,mul:.95,rar:4,range:700,noise:800,val:22000,len:19,snd:[2000,.07]},
  aa12:{name:'AA-12 자동 샷건',short:'AA12',cal:'g12',mag:20,delay:.2,auto:true,spread:.15,rec:.03,reload:3.4,speed:950,mul:.8,rar:5,range:480,noise:1050,val:29000,len:30,snd:[800,.2]},
  lmg:{name:'M249 경기관총',short:'LMG',cal:'c556',mag:100,delay:.075,auto:true,spread:.06,rec:.009,reload:5.5,speed:1100,mul:.95,rar:5,range:1100,noise:1050,val:38000,len:34,snd:[1700,.11]},
  awm:{name:'AWM 볼트액션',short:'AWM',cal:'c762',mag:5,delay:1.1,auto:false,spread:.001,rec:.005,reload:3.6,speed:1900,mul:2.2,rar:6,range:2000,noise:1300,val:80000,len:38,snd:[900,.25]},
  /* v78: 유탄발사기 — 탄이 날아가 착탄 지점에서 폭발 (가까이 쏘면 나도 휘말림) */
  m79:{name:'M79 유탄발사기',short:'M79',cal:'g40',mag:1,delay:.8,auto:false,spread:.03,rec:.03,reload:3.6,speed:520,mul:1,rar:5,range:700,noise:1150,val:120000,len:24,gl:true,snd:[320,.28]},
  m32:{name:'M32 연발 유탄발사기',short:'M32',cal:'g40',mag:6,delay:1.15,auto:false,spread:.035,rec:.035,reload:2.2,speed:520,mul:1,rar:6,range:750,noise:1200,val:280000,len:27,gl:true,shell:true,snd:[300,.3]},
  mosin:{name:'모신나강 소총',short:'MOS',cal:'c762',mag:5,delay:.85,auto:false,spread:.01,rec:.012,reload:3,speed:1300,mul:1.15,rar:2,range:1400,noise:1100,val:3500,len:36,snd:[1100,.17]},
  /* ===== 1급 ===== */
  ruger22:{name:'Ruger 10/22 소총',short:'10/22',cal:'c22',mag:10,delay:.16,auto:false,spread:.02,rec:.005,reload:2,speed:1000,mul:1,rar:1,range:800,noise:420,val:1800,len:24,snd:[2600,.05]},
  mkiv22:{name:'Mk IV .22 소음 권총',short:'MkIV',cal:'c22',mag:10,delay:.14,auto:false,spread:.022,rec:.01,reload:1.5,speed:900,mul:1,rar:1,range:500,noise:380,val:1500,len:14,sec:true,suppressed:true,snd:[2800,.04]},
  dbl:{name:'쌍대 산탄총',short:'쌍대',cal:'g12',mag:2,delay:.3,auto:false,spread:.17,rec:.04,reload:.6,speed:950,mul:1.05,rar:1,range:500,noise:1050,val:2800,len:25,shell:true,snd:[850,.22]},
  makarov:{name:'PM 마카로프',short:'PM',cal:'c9',mag:8,delay:.18,auto:false,spread:.035,rec:.02,reload:1.6,speed:880,mul:.95,rar:1,range:520,noise:650,val:2000,len:13,sec:true,snd:[1900,.07]},
  /* ===== 2급 ===== */
  python:{name:'콜트 파이슨 .357',short:'PYT',cal:'c357',mag:6,delay:.42,auto:false,spread:.018,rec:.04,reload:2.8,speed:1100,mul:1,rar:2,range:850,noise:1100,val:6000,len:16,sec:true,snd:[1200,.17]},
  uzi:{name:'UZI 기관단총',short:'UZI',cal:'c9',mag:32,delay:.06,auto:true,spread:.06,rec:.007,reload:1.9,speed:880,mul:.95,rar:2,range:500,noise:800,val:6500,len:18,snd:[2300,.06]},
  g18:{name:'G18 머신 권총',short:'G18',cal:'c9',mag:33,delay:.055,auto:true,spread:.09,rec:.01,reload:1.7,speed:880,mul:.85,rar:2,range:420,noise:800,val:7000,len:13,sec:true,snd:[2500,.05]},
  mini14:{name:'미니-14 카빈',short:'M-14C',cal:'c556',mag:20,delay:.13,auto:false,spread:.017,rec:.01,reload:2.3,speed:1150,mul:1.05,rar:2,range:1100,noise:950,val:7000,len:27,snd:[2000,.1]},
  garand:{name:'M1 가란드',short:'M1',cal:'c762',mag:8,delay:.2,auto:false,spread:.02,rec:.014,reload:2.4,speed:1200,mul:1.05,rar:2,range:1250,noise:1050,val:7500,len:28,snd:[1250,.14]},
  aks74u:{name:'AKS-74U 카빈',short:'AKSU',cal:'c545',mag:30,delay:.08,auto:true,spread:.06,rec:.01,reload:2,speed:950,mul:1,rar:2,range:600,noise:900,val:8000,len:18,snd:[2000,.09]},
  remslug:{name:'레밍턴 슬러그건',short:'슬러그',cal:'g12s',mag:4,delay:.75,auto:false,spread:.012,rec:.04,reload:.55,speed:1100,mul:1,rar:2,range:700,noise:1000,val:6500,len:27,shell:true,snd:[850,.2]},
  /* ===== 3급 ===== */
  mp5:{name:'MP5 기관단총',short:'MP5',cal:'c9',mag:30,delay:.07,auto:true,spread:.03,rec:.005,reload:1.9,speed:920,mul:1.05,rar:3,range:700,noise:780,val:9500,len:20,snd:[2100,.08]},
  famas:{name:'FAMAS',short:'FAMAS',cal:'c556',mag:25,delay:.058,auto:true,spread:.04,rec:.006,reload:2.2,speed:1100,mul:.98,rar:3,range:950,noise:950,val:10500,len:24,snd:[2000,.09]},
  fiveseven:{name:'Five-seveN 권총',short:'5-7',cal:'c57',mag:20,delay:.1,auto:false,spread:.02,rec:.012,reload:1.7,speed:1050,mul:1,rar:3,range:700,noise:750,val:9000,len:14,sec:true,snd:[2100,.08]},
  mp7:{name:'MP7 기관단총',short:'MP7',cal:'c46',mag:40,delay:.063,auto:true,spread:.035,rec:.005,reload:2,speed:1000,mul:1,rar:3,range:650,noise:760,val:11000,len:17,snd:[2400,.06]},
  anaconda:{name:'콜트 아나콘다 .44',short:'ANA',cal:'c44',mag:6,delay:.5,auto:false,spread:.016,rec:.05,reload:3,speed:1150,mul:1.1,rar:3,range:950,noise:1200,val:11000,len:18,sec:true,snd:[1000,.22]},
  ripcarb:{name:'RC-5 RIP 카빈',short:'RC-5',cal:'c556r',mag:30,delay:.09,auto:true,spread:.035,rec:.007,reload:2.2,speed:1050,mul:1,rar:3,range:800,noise:950,val:12000,len:24,snd:[1900,.1]},
  ripp:{name:'R9 RIP 권총',short:'R9',cal:'c9r',mag:15,delay:.13,auto:false,spread:.026,rec:.018,reload:1.6,speed:880,mul:1,rar:3,range:550,noise:720,val:9500,len:13,sec:true,snd:[1900,.07]},
  ks23:{name:'KS-23 슬러그 카빈',short:'KS-23',cal:'g12s',mag:4,delay:.9,auto:false,spread:.01,rec:.05,reload:.6,speed:1100,mul:1.2,rar:3,range:800,noise:1100,val:11000,len:30,shell:true,snd:[750,.25]},
  kar98:{name:'Kar98k 볼트액션',short:'K98',cal:'c762',mag:5,delay:.8,auto:false,spread:.008,rec:.012,reload:3,speed:1400,mul:1.2,rar:3,range:1500,noise:1100,val:9000,len:36,snd:[1050,.18]},
  rpk74:{name:'RPK-74 경기관총',short:'RPK',cal:'c545',mag:45,delay:.085,auto:true,spread:.05,rec:.007,reload:3.6,speed:1050,mul:1,rar:3,range:900,noise:950,val:14000,len:32,slow:.05,snd:[1800,.1]},
  /* ===== 4급 ===== */
  p90:{name:'P90 기관단총',short:'P90',cal:'c57',mag:50,delay:.062,auto:true,spread:.04,rec:.004,reload:2.6,speed:1050,mul:1,rar:4,range:800,noise:800,val:14000,len:20,snd:[2200,.07]},
  ripsmg:{name:'RS-9 RIP 기관단총',short:'RS-9',cal:'c9r',mag:30,delay:.06,auto:true,spread:.045,rec:.006,reload:1.9,speed:900,mul:1,rar:4,range:550,noise:800,val:15500,len:19,snd:[2200,.07]},
  asval:{name:'AS VAL 소음 돌격소총',short:'VAL',cal:'c939',mag:20,delay:.07,auto:true,spread:.035,rec:.006,reload:2.1,speed:950,mul:1,rar:4,range:700,noise:700,val:24000,len:22,suppressed:true,snd:[3000,.04]},
  honey:{name:'허니 배저 소음 PDW',short:'HB',cal:'c300',mag:30,delay:.085,auto:true,spread:.03,rec:.006,reload:2.2,speed:950,mul:1,rar:4,range:750,noise:700,val:22000,len:20,suppressed:true,snd:[3000,.04]},
  scarh:{name:'SCAR-H',short:'SCAR',cal:'c762',mag:20,delay:.1,auto:true,spread:.03,rec:.011,reload:2.6,speed:1250,mul:1,rar:4,range:1250,noise:1050,val:20000,len:28,snd:[1500,.12]},
  hk416:{name:'HK416',short:'416',cal:'c556',mag:30,delay:.08,auto:true,spread:.026,rec:.0045,reload:2.1,speed:1150,mul:1.05,rar:4,range:1100,noise:950,val:18000,len:26,snd:[2000,.09]},
  sr25:{name:'SR-25 DMR',short:'SR25',cal:'c762',mag:20,delay:.2,auto:false,spread:.005,rec:.007,reload:2.7,speed:1450,mul:1.1,rar:4,range:1500,noise:1100,val:25000,len:30,snd:[1300,.14]},
  svd:{name:'SVD 드라구노프',short:'SVD',cal:'c762',mag:10,delay:.28,auto:false,spread:.004,rec:.007,reload:3,speed:1500,mul:1.15,rar:4,range:1600,noise:1100,val:26000,len:34,snd:[1200,.17]},
  saiga:{name:'사이가-12',short:'S-12',cal:'g12',mag:8,delay:.2,auto:false,spread:.14,rec:.028,reload:3.2,speed:950,mul:1.1,rar:4,range:520,noise:1000,val:17000,len:28,snd:[850,.2]},
  benelli:{name:'베넬리 M4 반자동',short:'M4S',cal:'g12',mag:7,delay:.32,auto:false,spread:.12,rec:.026,reload:.45,speed:950,mul:1.05,rar:4,range:540,noise:1000,val:15500,len:27,shell:true,snd:[900,.2]},
  dragon:{name:'용의 숨결 소이 샷건',short:'소이샷',cal:'g12i',mag:5,delay:.6,auto:false,spread:.15,rec:.03,reload:.5,speed:900,mul:1,rar:4,range:380,noise:1000,val:20000,len:26,shell:true,snd:[800,.22]},
  m60:{name:'M60 기관총',short:'M60',cal:'c762',mag:100,delay:.1,auto:true,spread:.065,rec:.01,reload:6,speed:1150,mul:1,rar:4,range:1100,noise:1100,val:26000,len:34,slow:.1,snd:[1500,.12]},
  pkm:{name:'PKM 기관총',short:'PKM',cal:'c762',mag:100,delay:.085,auto:true,spread:.06,rec:.009,reload:5.5,speed:1150,mul:.98,rar:4,range:1150,noise:1100,val:30000,len:33,slow:.09,snd:[1600,.11]},
  negev:{name:'네게브 경기관총',short:'NEG',cal:'c556',mag:150,delay:.065,auto:true,spread:.065,rec:.007,reload:6.2,speed:1100,mul:.95,rar:4,range:1000,noise:1000,val:30000,len:31,slow:.08,snd:[1800,.1]},
  m29:{name:'S&W M29 .44',short:'M29',cal:'c44',mag:6,delay:.55,auto:false,spread:.015,rec:.055,reload:3.2,speed:1200,mul:1.25,rar:4,range:1000,noise:1250,val:16000,len:19,sec:true,snd:[950,.24]},
  /* ===== 5급 ===== */
  vss:{name:'VSS 비토레즈 소음 저격',short:'VSS',cal:'c939',mag:10,delay:.22,auto:false,spread:.003,rec:.005,reload:2.4,speed:1300,mul:1.2,rar:5,range:1200,noise:650,val:36000,len:28,suppressed:true,snd:[3200,.04]},
  xm7:{name:'XM7 스파이크',short:'XM7',cal:'c68',mag:20,delay:.085,auto:true,spread:.022,rec:.007,reload:2.4,speed:1300,mul:1,rar:5,range:1400,noise:1100,val:38000,len:28,snd:[1400,.12]},
  m110:{name:'M110 SASS',short:'M110',cal:'c65',mag:20,delay:.24,auto:false,spread:.003,rec:.008,reload:3,speed:1600,mul:1.1,rar:5,range:1800,noise:1150,val:44000,len:34,snd:[1100,.17]},
  hk416a:{name:'HK416 철갑탄 특화',short:'416AP',cal:'c556a',mag:30,delay:.08,auto:true,spread:.026,rec:.005,reload:2.1,speed:1150,mul:1.05,rar:5,range:1100,noise:950,val:28000,len:26,snd:[2000,.09]},
  usas:{name:'USAS-12 드럼 샷건',short:'USAS',cal:'g12',mag:24,delay:.22,auto:true,spread:.15,rec:.03,reload:3.4,speed:950,mul:.9,rar:5,range:500,noise:1050,val:30000,len:30,snd:[800,.2]},
  mg3:{name:'MG3 기관총',short:'MG3',cal:'c762',mag:120,delay:.05,auto:true,spread:.075,rec:.01,reload:6.5,speed:1150,mul:.9,rar:5,range:1000,noise:1150,val:48000,len:36,slow:.12,snd:[1400,.12]},
  mk48:{name:'Mk 48 기관총',short:'Mk48',cal:'c762',mag:100,delay:.08,auto:true,spread:.045,rec:.008,reload:5,speed:1250,mul:1,rar:5,range:1300,noise:1100,val:52000,len:34,slow:.09,snd:[1500,.12]},
  ripmg:{name:'RM-5 RIP 경기관총',short:'RM-5',cal:'c556r',mag:75,delay:.07,auto:true,spread:.06,rec:.008,reload:4.6,speed:1100,mul:.95,rar:5,range:850,noise:1000,val:36000,len:32,slow:.08,snd:[1800,.1]},
  pkmi:{name:'PKM-I 소이 기관총',short:'PKM-I',cal:'c762i',mag:80,delay:.09,auto:true,spread:.06,rec:.009,reload:5.2,speed:1150,mul:.95,rar:5,range:1000,noise:1100,val:40000,len:33,slow:.1,snd:[1600,.11]},
  /* ===== 6급 ===== */
  axmc:{name:'AXMC .338 볼트액션',short:'AXMC',cal:'c338',mag:5,delay:1,auto:false,spread:.001,rec:.006,reload:3.4,speed:2000,mul:1.1,rar:6,range:2300,noise:1300,val:95000,len:38,snd:[800,.28]},
  barrett:{name:'M82 대물 저격소총',short:'M82',cal:'c127',mag:10,delay:.5,auto:false,spread:.004,rec:.03,reload:4,speed:1900,mul:1,rar:6,range:2400,noise:1350,val:120000,len:40,slow:.12,snd:[600,.3]},
  lmgap:{name:'M249 철갑 기관총',short:'249AP',cal:'c556a',mag:100,delay:.07,auto:true,spread:.05,rec:.007,reload:5,speed:1150,mul:1,rar:6,range:1200,noise:1050,val:60000,len:34,slow:.08,snd:[1700,.11]},
  kord:{name:'KORD 12.7 중기관총',short:'KORD',cal:'c127',mag:50,delay:.12,auto:true,spread:.09,rec:.014,reload:8,speed:1700,mul:.95,rar:6,range:1800,noise:1350,val:140000,len:42,slow:.22,snd:[650,.28]},
  minigun:{name:'M134 미니건',short:'M134',cal:'c762',mag:200,delay:.035,auto:true,spread:.09,rec:.01,reload:9,speed:1200,mul:.85,rar:6,range:1100,noise:1250,val:180000,len:38,slow:.28,snd:[1300,.1]},
  /* ===== 파쇄탄 전용 ===== */
  brksmg:{name:'BS-9 파쇄 기관단총',short:'BS-9',cal:'c9b',mag:30,delay:.065,auto:true,spread:.045,rec:.006,reload:1.9,speed:900,mul:1,rar:3,range:600,noise:800,val:11000,len:19,snd:[2200,.07]},
  brkar:{name:'BR-5 파쇄 돌격소총',short:'BR-5',cal:'c556b',mag:30,delay:.09,auto:true,spread:.032,rec:.0055,reload:2.2,speed:1100,mul:1,rar:4,range:1050,noise:950,val:17000,len:26,snd:[1900,.1]},
  brkdmr:{name:'BM-7 파쇄 배틀라이플',short:'BM-7',cal:'c762b',mag:20,delay:.14,auto:false,spread:.014,rec:.009,reload:2.6,speed:1250,mul:1.05,rar:4,range:1250,noise:1050,val:21000,len:28,snd:[1400,.13]},
  brkmg:{name:'BL-7 파쇄 기관총',short:'BL-7',cal:'c762b',mag:100,delay:.09,auto:true,spread:.06,rec:.009,reload:5.5,speed:1150,mul:.95,rar:5,range:1100,noise:1100,val:42000,len:34,slow:.1,snd:[1600,.11]},
  /* ===== 소이탄 보조무기 ===== */
  mkivinc:{name:'Mk IV 소이 소음 권총',short:'MkIV-I',cal:'c22i',mag:10,delay:.14,auto:false,spread:.022,rec:.01,reload:1.5,speed:900,mul:1,rar:2,range:500,noise:380,val:3200,len:14,sec:true,suppressed:true,snd:[2800,.04]},
  inc9:{name:'FP-9 소이 권총',short:'FP-9',cal:'c9i',mag:15,delay:.13,auto:false,spread:.026,rec:.018,reload:1.6,speed:880,mul:1,rar:3,range:550,noise:720,val:9500,len:13,sec:true,snd:[1900,.07]},
  inc45:{name:'인페르노 .45 권총',short:'INF',cal:'c45i',mag:8,delay:.2,auto:false,spread:.022,rec:.022,reload:1.8,speed:900,mul:1.1,rar:3,range:650,noise:800,val:10500,len:14,sec:true,snd:[1500,.1]},
  sd9i:{name:'SD-9 소이 소음 권총',short:'SD-9',cal:'c9is',mag:15,delay:.12,auto:false,spread:.024,rec:.014,reload:1.7,speed:880,mul:1,rar:3,range:600,noise:600,val:11500,len:15,sec:true,suppressed:true,snd:[3000,.04]},
  incdeagle:{name:'데저트 이글 소이',short:'D.E.-I',cal:'a50i',mag:7,delay:.26,auto:false,spread:.02,rec:.03,reload:1.9,speed:1050,mul:1,rar:4,range:900,noise:1100,val:20000,len:15,sec:true,snd:[1500,.17]},
  increv:{name:'M500 소이 리볼버',short:'REV-I',cal:'a50i',mag:5,delay:.55,auto:false,spread:.018,rec:.045,reload:3,speed:1150,mul:1.45,rar:5,range:1000,noise:1250,val:32000,len:17,sec:true,snd:[1100,.22]},
  /* ===== 소이탄 저격·소음 ===== */
  mosini:{name:'모신나강 소이 소총',short:'MOS-I',cal:'c762i',mag:5,delay:.85,auto:false,spread:.01,rec:.012,reload:3,speed:1300,mul:1.15,rar:3,range:1400,noise:1100,val:8000,len:36,snd:[1100,.17]},
  svdi:{name:'SVD 소이 드라구노프',short:'SVD-I',cal:'c762i',mag:10,delay:.28,auto:false,spread:.004,rec:.007,reload:3,speed:1500,mul:1.15,rar:4,range:1600,noise:1100,val:30000,len:34,snd:[1200,.17]},
  dmri:{name:'SR-25 소이 DMR',short:'SR25-I',cal:'c762i',mag:20,delay:.2,auto:false,spread:.005,rec:.007,reload:2.7,speed:1450,mul:1.1,rar:5,range:1500,noise:1100,val:38000,len:30,snd:[1300,.14]},
  vssi:{name:'VSS 소이 소음 저격',short:'VSS-I',cal:'c939i',mag:10,delay:.22,auto:false,spread:.003,rec:.005,reload:2.4,speed:1300,mul:1.2,rar:5,range:1200,noise:650,val:44000,len:28,suppressed:true,snd:[3200,.04]},
  asvali:{name:'AS VAL 소이 소음 돌격소총',short:'VAL-I',cal:'c939i',mag:20,delay:.07,auto:true,spread:.035,rec:.006,reload:2.1,speed:950,mul:1,rar:5,range:700,noise:700,val:36000,len:22,suppressed:true,snd:[3000,.04]},
  honeyi:{name:'허니 배저 소이 소음 PDW',short:'HB-I',cal:'c300i',mag:30,delay:.085,auto:true,spread:.03,rec:.006,reload:2.2,speed:950,mul:1,rar:5,range:750,noise:700,val:34000,len:20,suppressed:true,snd:[3000,.04]},
  awmi:{name:'AWM 소이 볼트액션',short:'AWM-I',cal:'c762i',mag:5,delay:1.1,auto:false,spread:.001,rec:.005,reload:3.6,speed:1900,mul:2.2,rar:6,range:2000,noise:1300,val:95000,len:38,snd:[900,.25]},
  axmci:{name:'AXMC .338 소이 볼트액션',short:'AXMC-I',cal:'c338i',mag:5,delay:1,auto:false,spread:.001,rec:.006,reload:3.4,speed:2000,mul:1.1,rar:6,range:2300,noise:1300,val:115000,len:38,snd:[800,.28]},
  /* ===== RIP 총 (몸통 맨몸 판정 · 헤드 약함) ===== */
  rip45:{name:'R45 RIP .45 권총',short:'R45',cal:'c45r',mag:8,delay:.2,auto:false,spread:.024,rec:.022,reload:1.8,speed:900,mul:1.1,rar:3,range:650,noise:800,val:9500,len:14,sec:true,snd:[1500,.1]},
  ripmp:{name:'RM-9 RIP 머신피스톨',short:'RM-9',cal:'c9r',mag:30,delay:.055,auto:true,spread:.085,rec:.01,reload:1.8,speed:850,mul:.85,rar:3,range:450,noise:850,val:10500,len:14,sec:true,snd:[2400,.06]},
  ripak:{name:'RK-74 RIP 돌격소총',short:'RK-74',cal:'c545r',mag:30,delay:.1,auto:true,spread:.042,rec:.0075,reload:2.3,speed:1050,mul:1.05,rar:3,range:1050,noise:950,val:12500,len:27,snd:[1900,.1]},
  ripshot:{name:'RS-12 RIP 샷건',short:'RS-12',cal:'g12r',mag:8,delay:.8,auto:false,spread:.16,rec:.03,reload:.48,speed:950,mul:1,rar:3,range:520,noise:1000,val:8000,len:27,shell:true,snd:[900,.22]},
  ripvec:{name:'RV-45 RIP 기관단총',short:'RV-45',cal:'c45r',mag:25,delay:.055,auto:true,spread:.04,rec:.005,reload:2,speed:950,mul:.95,rar:4,range:700,noise:800,val:18000,len:19,snd:[2000,.07]},
  ripbr:{name:'RB-7 RIP 배틀라이플',short:'RB-7',cal:'c762r',mag:20,delay:.1,auto:true,spread:.03,rec:.011,reload:2.6,speed:1250,mul:1,rar:4,range:1250,noise:1050,val:22000,len:28,snd:[1500,.12]},
  ripdmr:{name:'RD-7 RIP DMR',short:'RD-7',cal:'c762r',mag:20,delay:.2,auto:false,spread:.005,rec:.007,reload:2.7,speed:1450,mul:1.1,rar:4,range:1500,noise:1100,val:26000,len:30,snd:[1300,.14]},
  ripspas:{name:'RS-12A RIP 반자동 샷건',short:'RS-12A',cal:'g12r',mag:8,delay:.32,auto:false,spread:.12,rec:.026,reload:.45,speed:950,mul:1.05,rar:4,range:540,noise:1000,val:16500,len:27,shell:true,snd:[900,.2]},
  ripmg7:{name:'RM-7 RIP 기관총',short:'RM-7',cal:'c762r',mag:100,delay:.09,auto:true,spread:.06,rec:.009,reload:5.5,speed:1150,mul:.98,rar:5,range:1100,noise:1100,val:40000,len:33,slow:.09,snd:[1600,.11]},
  ripbolt:{name:'RX-7 RIP 볼트액션',short:'RX-7',cal:'c762r',mag:5,delay:.9,auto:false,spread:.002,rec:.008,reload:3.2,speed:1700,mul:1.4,rar:5,range:1800,noise:1150,val:52000,len:38,snd:[1000,.2]},
  /* ===== 저렴한 RIP 권총 ===== */
  ripp1:{name:'RP-9 보급형 RIP 권총',short:'RP-9',cal:'c9r',mag:10,delay:.16,auto:false,spread:.035,rec:.02,reload:1.6,speed:880,mul:.95,rar:1,range:520,noise:650,val:1800,len:13,sec:true,snd:[1900,.07]},
  ripp2:{name:'RM-45 중고 RIP 권총',short:'RM-45',cal:'c45r',mag:7,delay:.22,auto:false,spread:.028,rec:.024,reload:1.8,speed:900,mul:1.05,rar:2,range:600,noise:780,val:3800,len:14,sec:true,snd:[1500,.1]}
};
/* v279: 총 가격 +10% (무료 총 제외) */
for(var wid in WEAP){if(!WEAP[wid].free)WEAP[wid].val=Math.round(WEAP[wid].val*1.1/100)*100}
var MEDS={
  bandage:{name:'붕대',hp:20,t:1.6,rar:1,stack:4,val:700},
  ifak:{name:'IFAK 구급 키트',hp:45,t:3,rar:3,stack:3,val:3800},
  surg:{name:'외과 수술 키트',hp:85,t:5,rar:5,stack:2,val:15000},
  gauze:{name:'거즈',hp:10,t:.8,rar:1,stack:6,val:350},
  burnk:{name:'화상 연고',hp:10,t:1,rar:2,stack:4,val:900,cure:1},
  antiD:{name:'제독제',hp:10,t:1,rar:2,stack:4,val:1500,anti:1},
  gasF:{name:'정화 필터',hp:0,t:1,rar:3,stack:3,val:4500,filt:10},
  trauma:{name:'외상 키트',hp:30,t:2.2,rar:2,stack:4,val:1800},
  pain:{name:'진통제',hp:45,t:.6,rar:3,stack:4,val:2600,hot:12},
  adren:{name:'아드레날린 주사',hp:15,t:.6,rar:4,stack:3,val:6500,boost:8},
  grizzly:{name:'그리즐리 의료 키트',hp:65,t:4,rar:4,stack:3,val:8500},
  blood:{name:'응급 수혈 팩',hp:100,t:2.8,rar:6,stack:2,val:32000},
  /* 방호제 계열: 사용 후 guardTime 초 동안 받는 피해를 flatRed 만큼 차감 (같은 계열끼리 겹치면 큰 값·긴 시간 유지) */
  guardL:{name:'경량 방호제',hp:0,t:.8,rar:2,stack:4,val:2200,flatRed:6,guardTime:25},
  guard:{name:'전투 방호제',hp:0,t:1,rar:3,stack:3,val:4200,flatRed:10,guardTime:30},
  guardH:{name:'강화 방호제',hp:0,t:1.2,rar:4,stack:3,val:8500,flatRed:14,guardTime:35},
  guardX:{name:'정예 방호제',hp:0,t:1.5,rar:5,stack:2,val:16000,flatRed:18,guardTime:45},
  /* 강화제 계열: upA=방탄복 클래스 +N · upH=헬멧 클래스 +N · upT=지속(초). 착용한 방어구가 있어야 사용 가능, 클래스 상한 없음 */
  armA:{name:'경량 장갑 강화제',hp:0,t:1,rar:2,stack:3,val:3000,upA:1,upT:120},
  /* 수리 키트: rep=키트 자체 내구도(복구 가능한 총량) · repT=대상 부위 · t=전량 사용 시 걸리는 시간. 사용하는 동안 서서히 올라가고 올린 만큼 키트 내구도가 줄어든다 */
  repA:{name:'방탄복 수리 키트',hp:0,t:4,rar:2,stack:3,val:2500,rep:60,repT:'armor'},
  repB:{name:'정밀 방탄복 수리 세트',hp:0,t:7,rar:4,stack:2,val:9000,rep:140,repT:'armor'},
  repH:{name:'헬멧 수리 키트',hp:0,t:3,rar:2,stack:3,val:2000,rep:40,repT:'helmet'},
  repHB:{name:'정밀 헬멧 수리 세트',hp:0,t:5,rar:4,stack:2,val:7000,rep:90,repT:'helmet'},
  armB:{name:'장갑 강화제',hp:0,t:1.2,rar:3,stack:3,val:6500,upA:1,upT:180},
  helB:{name:'두부 보호 강화제',hp:0,t:1.2,rar:3,stack:3,val:5500,upH:1,upT:180},
  bodyA:{name:'전신 강화제',hp:0,t:1.5,rar:4,stack:3,val:13000,upA:1,upH:1,upT:180},
  armC:{name:'고강도 장갑 강화제',hp:0,t:1.5,rar:5,stack:2,val:22000,upA:2,upT:120},
  bodyC:{name:'정예 전신 강화제',hp:0,t:2,rar:6,stack:2,val:48000,upA:2,upH:2,upT:150},
  /* 제작 전용 소모품(craft:1): 맵 고유 재료로만 만들며 상점·루팅에는 없음. spdT/spdM=가속 지속·배율(스태미나 무소모) · visT/visM=시야 지속·배율 */
  fastInj:{name:'속효 주사기',hp:70,t:.5,rar:4,stack:3,val:9000,craft:1},
  antiGel:{name:'만능 해독 젤',hp:20,t:.7,rar:3,stack:4,val:4500,cure:1,anti:1,craft:1},
  regen:{name:'재생 앰풀',hp:120,t:.8,rar:5,stack:2,val:22000,hot:20,craft:1},
  sprintA:{name:'도주 앰풀',hp:0,t:.6,rar:4,stack:3,val:9000,spdT:25,spdM:1.3,craft:1},
  sprintB:{name:'전력 도주 앰풀',hp:0,t:.6,rar:5,stack:2,val:20000,spdT:45,spdM:1.4,craft:1},
  visA:{name:'전술 시야 앰풀',hp:0,t:.6,rar:3,stack:3,val:7000,visT:45,visM:1.25,craft:1},
  visB:{name:'광역 전술 시야 앰풀',hp:0,t:.6,rar:5,stack:2,val:18000,visT:70,visM:1.45,craft:1},
  /* 일반 맵 재료로 만드는 소모품 */
  guardP:{name:'검문소 방호제',hp:0,t:1,rar:4,stack:3,val:7500,flatRed:12,guardTime:40,craft:1},
  armU:{name:'철근 보강 장갑재',hp:0,t:1.2,rar:3,stack:3,val:6000,upA:1,upT:300,craft:1},
  helI:{name:'강철 헬멧 보강재',hp:0,t:1.2,rar:4,stack:3,val:10000,upH:2,upT:150,craft:1},
  herbK:{name:'사막 약초 팩',hp:40,t:1,rar:3,stack:4,val:4000,hot:20,cure:1,craft:1},
  bodyW:{name:'황무지 전신 보강제',hp:0,t:1.8,rar:5,stack:2,val:26000,upA:2,upH:1,upT:200,craft:1},
  serumP:{name:'면역 혈청',hp:25,t:.8,rar:4,stack:3,val:9000,hot:10,cure:1,anti:1,craft:1},
  nanoK:{name:'나노 재생 주사',hp:90,t:.7,rar:5,stack:2,val:24000,hot:12,craft:1},
  rageA:{name:'광전사 앰풀',hp:0,t:.8,rar:4,stack:3,val:9000,flatRed:14,guardTime:35,craft:1},
  bladeP:{name:'방검 보강 패드',hp:0,t:1.2,rar:4,stack:3,val:8000,upA:1,upH:1,upT:200,craft:1},
  fieldK:{name:'야전 구호 팩',hp:60,t:1.2,rar:3,stack:4,val:5000,hot:15,craft:1},
  scoutV:{name:'수색 시야 앰풀',hp:0,t:.6,rar:4,stack:3,val:10000,visT:60,visM:1.35,craft:1},
  catM:{name:'촉매 응급제',hp:50,t:.7,rar:3,stack:4,val:5000,cure:1,anti:1,craft:1},
  uraM:{name:'방사 제독 주사',hp:35,t:.7,rar:4,stack:3,val:10000,hot:12,cure:1,anti:1,craft:1},
  frostM:{name:'서리 냉각 젤',hp:65,t:.8,rar:3,stack:4,val:5500,cure:1,craft:1},
  cuffM:{name:'결박 탈출 앰풀',hp:0,t:.6,rar:3,stack:3,val:6000,spdT:25,spdM:1.25,craft:1},
  sealM:{name:'컨테이너 장갑 패널',hp:0,t:1.2,rar:3,stack:3,val:6000,upA:1,upT:250,craft:1},
  powM:{name:'화약 지혈제',hp:35,t:.8,rar:2,stack:4,val:3000,hot:10,craft:1},
  rescueI:{name:'구조대 응급 주사',hp:100,t:.6,rar:5,stack:2,val:21000,hot:10,cure:1,craft:1}
};
function medDesc(md){
  if(md.rep)return (md.repT==='helmet'?'헬멧':'방탄복')+' 내구도 최대 +'+md.rep+' · 키트 내구도만큼 서서히 복구 / '+md.t+'초';
  if(md.upT)return (md.upA?'방탄복 +'+md.upA+'클 ':'')+(md.upH?'헬멧 +'+md.upH+'클 ':'')+'/ '+md.upT+'초';
  if(md.flatRed)return '피격 피해 −'+md.flatRed+' / '+md.guardTime+'초';
  if(md.filt)return '독가스·방사능 면역 / '+md.filt+'초';
  if(md.spdT)return '이동 속도 +'+Math.round((md.spdM-1)*100)+'% · 스태미나 무소모 / '+md.spdT+'초';
  if(md.visT)return '시야 +'+Math.round((md.visM-1)*100)+'% / '+md.visT+'초';
  return '+'+md.hp+' HP'+(md.hot?' · '+md.hot+'초 지속':'')+(md.boost?' · 가속':'')+(md.cure?' · 화상해제':'')+(md.anti?' · 독·방사능 해제':'');
}
/* 특수 효과: hot=N초간 지속 회복 · boost=N초간 이동 +18%·스태미나 무소모 · cure=사용 즉시 화상 해제 */
var MED_POOL={1:['gauze','bandage','burnk'],2:['bandage','trauma','burnk','gauze','guardL','armA','repA','repH','antiD'],3:['ifak','pain','trauma','guard','armB','helB','repA','repH','gasF','antiD'],4:['ifak','grizzly','adren','pain','guard','guardH','armB','helB','repB','repHB','bodyA','gasF'],5:['surg','grizzly','adren','guardH','guardX','bodyA','armC','repB','repHB'],6:['surg','blood','guardX','armC','bodyC']};
var VALS=[null,['고철 부품','낡은 라이터','구리선 뭉치'],['건전지 묶음','손목시계','석유 램프'],['군용 무전기','노트북 SSD','위성 안테나'],['GPU 카드','군용 암호 장치','고급 시계','위성 통신 단말','군용 야간투시경','정밀 광학 렌즈'],['금괴','기밀 서류 케이스','희귀 약품 상자','골동 보석 상자','군용 드론 컨트롤러','전략 지도 세트'],['다이아몬드 케이스','프로토타입 칩','정부 USB 드라이브','왕실 유물 상자','양자 암호 모듈','핵심 설계도 금고'],['초월 코어 결정체','실종된 왕관 보석','관리자 마스터 키 코어','시간의 균열 결정','기원 설계도 원본']];
function rollR7(items){if(Math.random()<.017)items.push({k:'val',name:pick(VALS[7]),r:7,v:Math.round(VAL_PRICE[7]*rnd(.85,1.2)),n:1})}
var VAL_PRICE=[0,800,2500,10000,40000,160000,600000,2000000];
/* 대인지뢰: 설치형 무기. 가방에서는 5개가 1칸, 출격 구성에서는 최대 10개 */
var MINE_VAL=15000,MINE_STACK=5,MINE_LD_MAX=99999,MINE_PLANT_T=0,MINE_ARM_T=2,MINE_PW_BASE=5,MINE_PW_MAX=12,PART_VAL=2000,PART_STACK=30,DEFUSE_PARTS=[6,10];
var THR_STACK=4,THR_LD_MAX=99999;
/* 투척류: 재료 n개 → 1개. Q 로 마우스 방향 투척, Z 로 종류 선택. kind: gas/rad=독성 구역(초당 피해 dps) · frost=스캐브 둔화 · flash=기절 · smoke=스캐브 시야 차단 */
var THR={
  tGas:{name:'독가스 수류탄',mat:'cata',n:3,val:6000,rar:4,kind:'gas',r:150,dur:20,dps:40,col:'150,200,60',desc:'진짜 독가스 20초 · 구름 안에서 초당 12 중독 피해(방어구 무시, 평소 독가스의 3배) + 벗어나도 중독 지속 · 스캐브 초당 40 피해 + 벗어난 뒤에도 중독 · 정화 필터로 방어'},
  tRad:{name:'방사 수류탄',mat:'ura',n:4,val:11000,rar:5,kind:'rad',r:175,dur:24,dps:60,col:'95,224,192',desc:'진짜 방사선 구역 24초 · 안에 있으면 피폭이 빠르게(평소의 5배) 누적되고 벗어나도 오래 남아 지속 피해 · 스캐브 초당 60 피해 + 벗어난 뒤에도 피폭 · 정화 필터로 방어, 제독제로 제거'},
  tFrost:{name:'빙결 수류탄',mat:'frost',n:3,val:7000,rar:4,kind:'frost',dps:6,r:160,dur:13,col:'154,208,232',desc:'넓은 빙결 구역 13초 · 스캐브 행동이 매우 느려짐 + 초당 6 냉기 피해'},
  tFlash:{name:'폭동 진압 섬광탄',mat:'cuff',n:2,val:5000,rar:4,kind:'flash',r:195,stun:2.5,col:'255,255,255',desc:'반경 195 · 시선이 닿는 스캐브 최대 2.5초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tSmoke:{name:'야간 위장 연막탄',mat:'seal',n:2,val:4000,rar:3,kind:'smoke',r:150,dur:16,col:'190,196,200',desc:'연막 16초 · 시야를 막는 벽 — 너머는 서로 안 보임 · 안에 들어가면 바로 곁만 보임 (나와 스캐브 모두)'},
  tCover:{name:'긴급 엄폐 신호탄',mat:'powder',n:3,val:6000,rar:3,kind:'cover',r:115,dur:10,len:210,th:24,life:28,col:'232,92,64',desc:'던진 곳에 방탄 엄폐벽 28초 + 연막 10초 · 총알·시선 차단 (신호 섬광에 근처 스캐브가 반응)'},
  tHeal:{name:'치료 연막탄',mat:'serum',n:3,val:7000,rar:4,kind:'heal',r:125,dur:14,hps:7,col:'110,230,150',desc:'치료 연막 14초 · 안에 있으면 초당 7 회복 + 화상·중독 완화 · 시야를 막는 벽 — 너머는 서로 안 보임, 안에선 바로 곁만 보임'},
  tHealX:{name:'고농도 치료 연막탄',mat:'serum',n:6,val:16000,rar:5,kind:'heal',r:150,dur:20,hps:11,col:'90,235,190',desc:'넓은 치료 연막 20초 · 안에 있으면 초당 11 회복 + 화상·중독 완화 · 시야를 막는 벽 — 너머는 서로 안 보임, 안에선 바로 곁만 보임'},
  tDrone:{name:'치료 드론',mat:'dcore',n:3,val:9000,rar:4,kind:'drone',dur:40,hps:4,desc:'던지면 전개 · 40초간 따라다니며 초당 4 회복 · 화상 진화'},
  tDroneX:{name:'정예 치료 드론',mat:'dcore',n:6,val:22000,rar:5,kind:'drone',dur:50,hps:8,cure:1,desc:'50초간 따라다니며 초당 8 회복 · 화상·중독·피폭 완화'},
  tSample:{name:'실험체 독성탄',mat:'sample',n:3,val:8000,rar:4,kind:'gas',r:150,dur:14,dps:38,col:'190,120,230',desc:'변이 독구름 14초 · 넓은 반경 · 스캐브 초당 38 피해 (나도 중독됨)'},
  tHerb:{name:'독초 연기탄',mat:'herb',n:2,val:4500,rar:3,kind:'gas',r:138,dur:17,dps:22,col:'120,170,70',desc:'독초 연기 17초 · 넓은 반경 · 스캐브 초당 22 피해 (나도 중독됨)'},
  tRelic:{name:'황무지 낙진탄',mat:'relic',n:4,val:14000,rar:5,kind:'rad',r:162,dur:18,dps:51,col:'230,200,120',desc:'유물 방사 구역 18초 · 넓은 반경 · 스캐브 초당 51 피해 (나도 피폭)'},
  tSerum:{name:'산성 약품탄',mat:'serum',n:3,val:7000,rar:4,kind:'gas',r:144,dur:13,dps:35,col:'200,230,90',desc:'산성 구름 13초 · 넓은 반경 · 스캐브 초당 35 피해 (나도 중독됨)'},
  tShopFrag:{name:'일반 수류탄',shop:1,val:9000,rar:2,kind:'cluster',r:105,cr:[105],cd:[78],kids:[],col:'200,170,140',desc:'상점 판매 일반 수류탄 · 착탄 폭발 1회 · 폭심에서 일반 스캐브를 빈사로 만드는 피해(가장자리는 약함) · 범위 좁음 (내가 맞으면 고정 20)'},
  tShopFlash:{name:'일반 섬광탄',shop:1,val:8000,rar:2,kind:'flash',r:140,stun:1.4,col:'255,255,255',desc:'상점 판매 일반 섬광탄 · 반경 140 · 스캐브 최대 1.4초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tShopSmoke:{name:'일반 연막탄',shop:1,val:7000,rar:2,kind:'smoke',r:105,dur:9,col:'190,196,200',desc:'상점 판매 일반 연막탄 · 9초 · 좁은 반경 · 시야를 막는 벽 (나와 스캐브 모두)'},
  tKey:{name:'해킹 교란탄',mat:'key',n:3,val:7000,rar:4,kind:'flash',r:210,stun:3,col:'120,200,255',desc:'반경 210 · 시선이 닿는 스캐브 최대 3초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tStamp:{name:'검문 경보 섬광탄',mat:'stamp',n:2,val:5000,rar:3,kind:'flash',r:180,stun:2,col:'255,230,120',desc:'반경 180 · 시선이 닿는 스캐브 최대 2초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tRelay:{name:'구조 조명탄',mat:'relay',n:3,val:8000,rar:4,kind:'flash',r:225,stun:2.5,col:'150,255,200',desc:'반경 225 · 시선이 닿는 스캐브 최대 2.5초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tDcore:{name:'전자기 펄스탄',mat:'dcore',n:3,val:10000,rar:4,kind:'flash',r:205,stun:3.5,col:'160,200,255',desc:'반경 205 · 시선이 닿는 스캐브 최대 3.5초 기절(멀수록 짧음) (나도 눈이 멈)'},
  tGold:{name:'황금 파편탄',mat:'gold',n:2,val:11000,rar:4,kind:'cluster',r:180,cr:[180,135,107],cd:[60,41,31],kids:[3,2],col:'255,210,90',desc:'착탄 폭발 → 파편탄 3개 → 각각 2개로 분열 · 총 10회 연쇄 폭발 (내가 맞으면 고정 20)'},
  tRebar:{name:'철근 파편탄',mat:'rebar',n:2,val:6500,rar:3,kind:'cluster',r:171,cr:[171,126],cd:[54,36],kids:[3],col:'200,170,140',desc:'착탄 폭발 → 파편탄 3개 · 총 4회 연쇄 폭발 (내가 맞으면 고정 20)'},
  tSteel:{name:'강철 파편 폭탄',mat:'steel',n:3,val:13000,rar:4,kind:'cluster',r:207,cr:[207,162,126],cd:[78,54,38],kids:[3,3],col:'190,200,210',desc:'착탄 폭발 → 파편탄 3개 → 각각 3개로 분열 · 총 13회 연쇄 폭발 (내가 맞으면 고정 20)'},
  tCombat:{name:'전투 드론',mat:'sensor',n:5,val:26000,rar:5,kind:'combat',dur:40,hp:110,spd:190,desc:'던지면 전개 · 마우스를 따라다니며 시야 안의 스캐브를 자동 사격(발당 7) · 체력 110 · 스캐브가 쏘면 맞음(피격 판정 있음) · 40초'},
  tScout:{name:'정찰 드론',mat:'sensor',n:2,val:9000,rar:4,kind:'scout',dur:80,vr:460,spd:190,desc:'던지면 전개 · 마우스를 따라다님 · 80초 · 시야 반경 460 · 반경 160 원 안은 벽·어둠에 상관없이 항상 시야 확보(적·지뢰 모두 보임) · N 키로 소리를 내 스캐브 유인'},
  tCluster:{name:'칼날 파편 수류탄',mat:'blade',n:2,val:9000,rar:4,kind:'cluster',r:197,cr:[188,143,117],cd:[66,46,34],kids:[3,2],col:'255,150,60',desc:'착탄 폭발 → 파편탄 3개 → 각각 2개로 또 분열 · 총 10회 연쇄 폭발 (내가 맞으면 고정 20)'},
  tClusterX:{name:'대형 칼날 파편 수류탄',mat:'blade',n:4,val:22000,rar:5,kind:'cluster',r:233,cr:[233,180,143],cd:[96,66,46],kids:[4,3],col:'255,120,40',desc:'착탄 폭발 → 파편탄 4개 → 각각 3개로 분열 · 총 17회 연쇄 폭발 · 큰 반경 (내가 맞으면 고정 20)'}
};
function thrItem(id,n){return {k:'thr',id:id,n:n,r:THR[id].rar,v:THR[id].val}}
var MATS={sensor:{name:'정찰 센서 모듈',src:'지뢰밭 폐기지',val:2500,rar:3},cata:{name:'촉매 앰풀',src:'화학 공단',val:3000,rar:3},ura:{name:'우라늄 광석',src:'방사능 폐광',val:4000,rar:4},frost:{name:'서리 결정',src:'설원 기지',val:3000,rar:3},cuff:{name:'락픽 부품',src:'교도소 폭동',val:2500,rar:3},seal:{name:'컨테이너 봉인',src:'항구 야간',val:2500,rar:3},sample:{name:'연구 샘플',src:'지하 연구소',val:3500,rar:3},gold:{name:'금괴 조각',src:'은행 강도',val:4500,rar:4},key:{name:'암호 키 조각',src:'군 보안 시설',val:3000,rar:3},
  /* 일반 맵 6곳 전용 재료 (외곽 부지~황무지) */
  powder:{name:'신호 화약',src:'외곽 부지',val:2000,rar:2},stamp:{name:'검문 인장',src:'국경 검문소',val:2500,rar:3},rebar:{name:'철근 다발',src:'폐허 도심',val:2500,rar:3},steel:{name:'정제 강철',src:'공단',val:3000,rar:3},herb:{name:'사막 약초',src:'사막 기지',val:2500,rar:3},relic:{name:'황무지 유물 파편',src:'황무지',val:4000,rar:4},blade:{name:'단련 칼날',src:'백병전 구역',val:2500,rar:3},relay:{name:'구조대 보급품',src:'구조 작전지',val:3500,rar:3},serum:{name:'의료 약품 앰풀',src:'병원',val:3000,rar:3},dcore:{name:'의료 드론 모듈',src:'병원',val:4500,rar:4}},MAT_STACK=20;
var STD_MAT={m:'sensor',o:'powder',d:'stamp',u:'rebar',i:'steel',s:'herb',e:'relic',k:'blade',a:'relay'};
function matItem(id,n){return {k:'mat',id:id,n:n,r:MATS[id].rar,v:MATS[id].val}}
/* 제작 레시피: 맵 고유 재료 n개 → 범용 소모품 1개 */
var CRAFTS=[{id:'antiGel',mat:'sample',n:2},{id:'fastInj',mat:'sample',n:3},{id:'regen',mat:'sample',n:6},{id:'sprintA',mat:'gold',n:3},{id:'sprintB',mat:'gold',n:6},{id:'visA',mat:'key',n:3},{id:'visB',mat:'key',n:6},{id:'herbK',mat:'herb',n:2},{id:'armU',mat:'rebar',n:3},{id:'guardP',mat:'stamp',n:3},{id:'helI',mat:'steel',n:4},{id:'bodyW',mat:'relic',n:5},{id:'serumP',mat:'serum',n:3},{id:'nanoK',mat:'serum',n:6},{id:'fieldK',mat:'relay',n:2},{id:'scoutV',mat:'relay',n:3},{id:'rescueI',mat:'relay',n:6},{id:'bladeP',mat:'blade',n:4},{id:'powM',mat:'powder',n:2},{id:'catM',mat:'cata',n:2},{id:'frostM',mat:'frost',n:2},{id:'sealM',mat:'seal',n:3}];
var CRAFT_THR=['tScout','tCombat','tCover','tGas','tRad','tFrost','tFlash','tSmoke','tHeal','tHealX','tDrone','tDroneX','tCluster','tClusterX','tSample','tHerb','tRelic','tSerum','tKey','tRelay','tDcore','tRebar','tSteel'];
var PICK_RECIPE={mat:'cuff',n:2,val:4000,rar:4};
/* 특수 지뢰: 대인지뢰 + 투척류 → 터질 때 투척 효과가 함께 발동 (폭발 피해는 MTY_DMG 배). 지뢰 종류 키 = 위력 + 100×종류번호 (0 = 일반) */
var MTY=[null,'tGas','tRad','tFrost','tFlash','tSmoke','tScout'],MTY_NAME=['대인지뢰','독가스 지뢰','방사 지뢰','빙결 지뢰','섬광 지뢰','연막 지뢰','지뢰 살포 드론'],MTY_DMG=.6,C4_TY=6,C4_VIS=300,C4_HOVER=34;
/* v105: 접이식 바리케이드 = 지뢰 종류 7번. 위력(pw) 자리에 내구(1~10)를 넣어 지뢰 보관·장비·선택(X)·설치(G) 시스템을 그대로 쓴다. 내구 1 이하 = 파손(수리 필요) */
var BARR_TY=7,BARR_HP=200,BARR_LEN=130,BARR_TH=12,BARR_ARM=.5,BARR_VAL=9000,BARR_FIX_PER=1200,BARR_MATERIAL='rebar',BARR_CRAFT_N=2;
function isBarr(k){return Math.floor((+k||0)/100)===BARR_TY}
function mkPw(k){return (+k||MINE_PW_BASE)%100||MINE_PW_BASE}
function mkTy(k){return Math.floor((+k||0)/100)}
function mkey(o){return (o.pw||MINE_PW_BASE)+100*(o.ty||0)}
function mineLabel(k){if(isBarr(k))return mkPw(k)<=1?'파손된 바리케이드':'접이식 바리케이드 내구 '+mkPw(k)+'/10';return MTY_NAME[mkTy(k)]+' 위력 '+mkPw(k)}
function mineVal(k){if(isBarr(k))return Math.round(BARR_VAL*mkPw(k)/10);var t=mkTy(k);return Math.round(MINE_VAL*mkPw(k)/MINE_PW_BASE)+(t?THR[MTY[t]].val:0)}
function mineItem(n,k){k=k||MINE_PW_BASE;var pw=mkPw(k),ty=mkTy(k);return {k:'mine',name:ty===BARR_TY?'접이식 바리케이드':MTY_NAME[ty],r:clamp(Math.ceil(pw/2)+(ty?1:0),1,6),v:mineVal(k),n:n,pw:pw,ty:ty}}
function partItem(n){return {k:'part',name:'지뢰 부품',r:2,v:PART_VAL,n:n}}
function mineBlast(k){return 115+7*mkPw(k)}
function mineDmg(k){return Math.round((50+14*mkPw(k))*(mkTy(k)&&mkTy(k)!==C4_TY?MTY_DMG:1))}
function mineSelf(k){return Math.round((40+9*mkPw(k))*(mkTy(k)&&mkTy(k)!==C4_TY?MTY_DMG:1))}
var TIERW={1:[44,28,16,8,3,1],2:[16,26,28,19,9,2],3:[3,10,22,28,23,14]};
var CONT_NAMES={1:['서랍장','가방','공구함','냉장고','쓰레기통'],2:['군용 보급 상자','의료 가방','탄약 상자'],3:['금고','무기 보관함','VIP 가방']};
var CONT_COL={1:'#6b5a3d',2:'#4f6040',3:'#7a5a22'};
var MEDNAMES=['powM','catM','frostM','cuffM','sealM','uraM','rageA','bladeP','fieldK','scoutV','rescueI','gauze','bandage','burnk','antiD','trauma','guardL','armA','repA','pain','gasF','ifak','guard','armB','repB','repH','repHB','helB','adren','grizzly','guardH','bodyA','surg','guardX','armC','blood','bodyC','antiGel','herbK','armU','visA','guardP','fastInj','sprintA','helI','regen','visB','sprintB','bodyW','serumP','nanoK']; /* 등급 순 정렬 */
var MCAT=[['heal','회복','#79b665'],['cure','해독·정화','#4fd1c5'],['guard','방호제','#e8a33a'],['up','방어구 강화','#a566e0'],['buff','능력 강화','#e0533f']];
function medCat(md){if(md.upT||md.rep)return 'up';if(md.flatRed)return 'guard';if(md.spdT||md.visT)return 'buff';if(md.filt||md.anti||(md.cure&&!(md.hp>20)))return 'cure';return 'heal'}
var MED_CAP={powM:4,catM:4,frostM:4,cuffM:3,sealM:3,uraM:3,rageA:3,bladeP:3,fieldK:4,scoutV:3,rescueI:2,repA:3,repB:2,repH:3,repHB:2,guardP:3,armU:3,helI:3,herbK:4,bodyW:2,serumP:3,nanoK:2,fastInj:3,antiGel:4,regen:2,sprintA:3,sprintB:2,visA:3,visB:2,antiD:4,gasF:3,gauze:8,bandage:6,burnk:4,trauma:5,guardL:4,armA:3,pain:4,ifak:4,guard:3,armB:3,helB:3,adren:3,grizzly:3,guardH:3,bodyA:3,surg:2,guardX:2,armC:2,blood:2,bodyC:2}; /* 별도 치료 보관 한도 */
var WEAP_POOL={
  1:['slingshot','shot','glock','ruger22','mkiv22','dbl','makarov','ripp1'],
  2:['shot','ar','smg','m1911','mosin','python','uzi','g18','mini14','garand','aks74u','remslug','mkivinc','ripp2'],
  3:['ar','m14','ak74','sks','spas','mac10','mp5','famas','fiveseven','mp7','anaconda','ripcarb','ripp','ks23','kar98','rpk74','brksmg','inc9','inc45','sd9i','mosini','rip45','ripmp','ripak','ripshot'],
  4:['m14','deagle','vector','ak74','sks','p90','ripsmg','asval','honey','scarh','hk416','sr25','svd','saiga','benelli','dragon','m60','pkm','negev','m29','brkar','brkdmr','incdeagle','svdi','ripvec','ripbr','ripdmr','ripspas'],
  5:['dmr','deagle','lmg','aa12','revolver','vss','xm7','m110','hk416a','usas','mg3','mk48','ripmg','pkmi','brkmg','increv','dmri','vssi','asvali','honeyi','ripmg7','ripbolt'],
  6:['dmr','awm','lmg','revolver','axmc','barrett','lmgap','kord','minigun','awmi','axmci']
};
/* 스캐브가 선호하는 교전 거리 */
var PREF={slingshot:210,ar:380,m14:480,dmr:560,shot:200,deagle:300,glock:260,m1911:280,mac10:200,revolver:340,smg:260,spas:230,ak74:400,sks:480,vector:240,aa12:220,lmg:450,awm:700,mosin:520,
  ruger22:350,mkiv22:220,dbl:180,makarov:230,python:320,uzi:240,g18:200,mini14:430,garand:480,aks74u:300,remslug:300,mp5:260,famas:380,fiveseven:260,mp7:260,anaconda:320,ripcarb:380,ripp:240,ks23:320,kar98:560,rpk74:430,
  p90:270,ripsmg:250,asval:330,honey:360,scarh:480,hk416:400,sr25:560,svd:600,saiga:210,benelli:220,dragon:170,m60:430,pkm:440,negev:400,m29:340,
  vss:520,xm7:480,m110:650,hk416a:400,usas:200,mg3:420,mk48:480,ripmg:420,pkmi:440,axmc:760,barrett:850,lmgap:450,kord:520,minigun:420,brksmg:260,brkar:380,brkdmr:480,brkmg:440};

/* ============ SAVE / STASH / LOADOUT ============ */
var STASH_BASE=100,STASH_STEP=20,STASH_PRICE=150000,SELL=.7,BUY=1.25;
function stashCap(){return Math.max(STASH_BASE,Math.round(+SAVE.cap)||STASH_BASE)}
function expandPrice(){return STASH_PRICE}
function stashWarn(){
  var left=stashCap()-SAVE.stash.length;if(left>50)return '';
  return left<=0?'<div class="rowbar" style="color:#fff;background:#8c2a22;border:1px solid #e0533f;padding:6px 8px;border-radius:4px">⚠ 창고가 가득 찼습니다. 새 물품을 가져와도 자동 판매됩니다. 정리하거나 확장하세요</div>'
   :'<div class="rowbar" style="color:#ffd9a0;background:#4a3515;border:1px solid #e8a33a;padding:6px 8px;border-radius:4px">⚠ 창고 남은 칸 '+left+'칸 (50칸 이하). 곧 가득 찹니다</div>'
}
var QTY={g40:[0,2,4,6,9,12,18],c556:[0,30,60,90,120,180,240],c762:[0,20,40,60,100,140],g12:[0,8,16,24,32,48],a50:[0,14,28,42,56],c9:[0,30,60,90,120,180,240],c45:[0,25,50,75,100,150],c545:[0,30,60,90,120,180,240]};
/* v103: 유탄은 3종(표준·고폭·열압력 = 내부 등급 2·4·6)으로 통일. 1발 가격은 고정값(GL_PRICE), 출격 수량 단계도 소량 */
var GL_GR={2:'표준',4:'고폭',6:'열압력'},GL_PRICE={2:6600,4:9900,6:14850};
function glC(c){return c<=2?2:c<=4?4:6}
function isGL(cal){return !!(CAL[cal]&&CAL[cal].gl)}
function normAmmo(it){if(it&&it.k==='ammo'&&isGL(it.cal))it.c=glC(it.c);if(it&&it.k==='weapon'&&it.w&&WEAP[it.w.id]&&isGL(WEAP[it.w.id].cal))it.w.mag.cls=glC(it.w.mag.cls);return it}
function roundVal(cal,c){return isGL(cal)?GL_PRICE[glC(c)]:ROUND_VAL[c]*CAL[cal].rv}
Object.keys(CAL).forEach(function(c){if(CAL[c].gl)QTY[c]=[0,2,4,6,9,12,18]});
Object.keys(CAL).forEach(function(c){if(!QTY[c])QTY[c]=CAL[c].hv?[0,5,10,20,30,50]:CAL[c].sh?[0,8,16,24,32,48]:[0,30,60,90,120,180,240]});
var SAVE={cap:100,raids:0,ext:0,dead:0,best:0,total:0,cash:30000,stash:null,mode:'n',map:'o',ld:null,uid:1};
try{
  var sv=JSON.parse(LS.getItem('xz.save.v2')||'null');
  if(sv&&typeof sv==='object'){for(var k0 in sv)SAVE[k0]=sv[k0]}
  else{var o1=JSON.parse(LS.getItem('xz.save.v1')||'null');if(o1&&typeof o1==='object')['raids','ext','dead','best','total'].forEach(function(k){if(typeof o1[k]==='number')SAVE[k]=o1[k]})}
}catch(e){}
function normSave(){try{(SAVE.stash||[]).forEach(normAmmo);if(typeof LD!=='undefined'&&LD&&LD.ammo)Object.keys(LD.ammo).forEach(function(c){if(isGL(c)&&LD.ammo[c])LD.ammo[c].c=glC(LD.ammo[c].c||2)})}catch(e){}}
function persist(){if(window.__noPersist)return;try{capCash()}catch(e){}try{LS.setItem('xz.save.v2',JSON.stringify(SAVE));if(window.XZC)XZC.queue()}catch(e){}}
function nid(){return SAVE.uid++}

/* 작전 모드: 스캐브 등급/무장, 전리품 희귀도, 입장 장비가치 */
var MODES={
  n:{id:'n',name:'정규',col:'#79b665',minVal:0,scavs:14,
    tm:[[[1,55],[2,38],[3,6],[4,1]],[[1,82],[2,15],[3,3]],[[1,95],[2,5]]],hp:.9,err:1.4,react:1.25,armor:.45,helmet:.35,
    rmul:[1,1,.9,.8,.4,.15],bld:[[1,70],[2,28],[3,2]],out:[[1,78],[2,22]],
    desc:'스캐브 소수 · 대부분 저등급 · 고등급 전리품은 희박'},
  c:{id:'c',name:'기밀',col:'#e8a33a',minVal:30000,scavs:17,
    tm:[[[1,3],[2,30],[3,42],[4,22],[5,3]],[[1,18],[2,42],[3,30],[4,9],[5,1]],[[1,45],[2,38],[3,14],[4,3]]],hp:1,err:1.1,react:1,armor:.7,helmet:.6,
    rmul:[.7,.9,1,1.2,1.25,.45],bld:[[1,35],[2,45],[3,20]],out:[[1,50],[2,50]],
    desc:'중등급 스캐브 위주 · 전설(Ⅴ) 전리품 가능'},
  t:{id:'t',name:'극비',col:'#e0533f',minVal:100000,scavs:20,
    tm:[[[2,8],[3,22],[4,40],[5,30]],[[1,3],[2,20],[3,40],[4,27],[5,10]],[[1,10],[2,38],[3,35],[4,15],[5,2]]],hp:1.1,err:.95,react:.85,armor:.9,helmet:.8,
    rmul:[.4,.65,.9,1.2,1.6,1.6],bld:[[1,15],[2,40],[3,45]],out:[[1,35],[2,55],[3,10]],
    desc:'정예 스캐브 위주 · 고등급 장비 · 신화(Ⅵ) 전리품 가능'}
};
if(!MODES[SAVE.mode])SAVE.mode='n';
/* 터치 모드는 기기별 설정: 클라우드/다른 기기 세이브의 값에 덮어쓰이지 않게 이 기기 localStorage 에 따로 둔다 */
function devFlag(){try{return localStorage.getItem('xz.devtouch')}catch(e){return null}}
function isMobileDev(){try{return !!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||(navigator.maxTouchPoints>0&&/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent))}catch(e){return false}}
function devTouch(){var v=devFlag();if(v==='1')return true;if(v==='0')return false;return isMobileDev()}
SAVE.touch=devTouch();
/* 맵: 크기, 시간, 건물/엄폐물 밀도, 지형 색 */
var MAPS={
  o:{id:'o',name:'외곽 부지',col:'#79b665',W:3600,H:2800,time:1200,sm:1,bn:20,bw:[240,420],bh:[200,340],gap:150,cv:76,ck:[['crate',50],['barrier',30],['car',20]],out:24,
    g:'#232b1f',pc:['#1b2217','#20281b','#171d14','#232a1d','#1e2518'],tf:'#2f3a29',mg:'#1a2118',fc:['#34372f','#3a3429','#2f3836'],
    desc:'기본 맵 · 균형 잡힌 중형 · 20분'},
  d:{id:'d',name:'국경 검문소',col:'#4aa3e0',W:2400,H:1900,time:780,sm:.7,bn:11,bw:[220,340],bh:[190,280],gap:120,cv:50,ck:[['crate',30],['barrier',45],['car',25]],out:14,
    g:'#272a26',pc:['#1f221e','#2a2d28','#1c1f1b','#2e312b','#242722'],tf:'#3a3d34',mg:'#1c1e19',fc:['#3a3a33','#34352f','#2f3430'],
    desc:'소형 · 교전이 빠름 · 13분'},
  u:{id:'u',name:'폐허 도심',col:'#e0533f',W:3200,H:3200,time:1200,sm:1.25,bn:30,bw:[190,300],bh:[170,260],gap:70,cv:100,ck:[['crate',40],['barrier',45],['car',15]],out:18,
    g:'#26292b',pc:['#202325','#2b2e30','#1c1f21','#2f3234','#242729'],tf:'#383c3e',mg:'#1b1d1f',fc:['#383b3d','#34373a','#3d3b38'],
    desc:'시가지 · 건물 밀집 근접전 · 20분'},
  s:{id:'s',name:'사막 기지',col:'#e8a33a',W:4800,H:3600,time:1500,sm:1.2,bn:16,bw:[260,440],bh:[220,360],gap:260,cv:90,ck:[['crate',60],['barrier',30],['car',10]],out:32,
    g:'#4a4130',pc:['#52472f','#463d2b','#5a4e35','#3f3626','#4e442f'],tf:'#6a5c3c',mg:'#2e281c',fc:['#5a5242','#625846','#544c3c'],
    desc:'초대형 · 건물이 드문 개활지 · 25분'},
  e:{id:'e',name:'황무지',col:'#8e978a',W:3600,H:2800,time:1200,sm:0,alt:1,bn:3,bw:[260,380],bh:[200,300],gap:400,cv:7,ck:[['crate',45],['barrier',25],['car',30]],out:14,
    g:'#2c2a26',pc:['#25231f','#312e29','#211f1c','#34312b','#292723'],tf:'#3d3a33',mg:'#1c1b18',fc:['#3a3935','#35342f','#3b3832'],
    desc:'스캐브 없음 · 유물 제단 4기 · 활성화하면 입구가 봉쇄되고 수호자(근접)를 모두 처치해야 나갈 수 있음'},
  i:{id:'i',name:'공단',col:'#a566e0',W:4200,H:3200,time:1500,sm:2,bn:28,bw:[300,480],bh:[220,360],gap:120,cv:60,ck:[['crate',35],['barrier',25],['car',40]],out:28,fac:1,
    g:'#2b2a26',pc:['#24231f','#2e2c27','#201f1b','#322f29','#282621'],tf:'#413e35',mg:'#1d1c19',fc:['#3b3a37','#33353a','#3a3630'],
    desc:'고정 공장 단지 · 공장동 3채·용광로·화물 열차 · 컨베이어·증기 분출·크레인 화물 · 25분'},
  /* 백병전 구역: 총 없이 칼만 든 스캐브가 대량으로 몰려온다 (소리에 반응해 달려듦) */
  k:{id:'k',name:'백병전 구역',col:'#d6453a',W:3600,H:3000,time:1200,sm:4.2,bn:24,bw:[200,320],bh:[180,280],gap:90,cv:110,ck:[['crate',40],['barrier',45],['car',15]],out:22,melee:1,
    g:'#2b2523',pc:['#231d1b','#2f2826','#1f1a18','#332b28','#272120'],tf:'#40352f',mg:'#1d1816',fc:['#3d3532','#38302d','#423936'],
    desc:'칼만 든 스캐브 대량 · 총소리에 몰려옴 · 거리 벌리기·뒤통수 공략 · 20분'},
  /* 은행 강도: 중앙의 은행 금고를 드릴로 열면 경보·셔터 봉쇄·증원 웨이브. 은행 안에는 정예 경비 6명 */
  g:{id:'g',name:'은행 강도',col:'#f0c040',W:3600,H:2800,time:1380,sm:1.05,bn:14,bw:[220,360],bh:[190,300],gap:110,cv:84,ck:[['crate',30],['barrier',45],['car',25]],out:22,bank:1,
    g:'#2a2c2f',pc:['#222427','#2e3033','#1e2023','#323437','#26282b'],tf:'#3a3d40',mg:'#1a1c1e',fc:['#3c3f43','#383b3f','#42454a'],
    desc:'중앙 은행 금고 드릴(12초) · 열면 경보·셔터 25초 봉쇄·정예 증원 6웨이브 · 경비 6명 · 23분'},
  /* 설원 기지: 발자국이 남고 스캐브가 따라온다 · 90초마다 25초간 눈보라 */
  w:{id:'w',name:'설원 기지',col:'#9ad0e8',W:4000,H:3000,time:1380,sm:1.1,bn:18,bw:[240,400],bh:[200,320],gap:150,cv:84,ck:[['crate',35],['barrier',25],['car',40]],out:26,snow:1,
    g:'#8a97a1',pc:['#7f8d98','#94a1ab','#76848f','#9aa6af','#889590'],tf:'#b4c0c8',mg:'#4d5860',fc:['#586168','#525b62','#5e676d'],
    desc:'발자국 · 눈보라 · 체온 · 얼음 호수 · 눈사태 · 23분'},
  /* 군 보안 시설: 카드키로 여는 보안실 A·B, 경보기 */
  v:{id:'v',name:'군 보안 시설',col:'#4fd1c5',W:3800,H:3000,time:1380,sm:1.15,bn:18,bw:[240,420],bh:[200,320],gap:120,cv:96,ck:[['crate',20],['barrier',55],['car',25]],out:20,vault:2,alm:0,turret:1,
    g:'#2a2d2a',pc:['#232622','#2e312d','#1f221f','#313431','#262926'],tf:'#3b3f3a',mg:'#1b1d1b',fc:['#3f423c','#3a3d38','#43463f'],
    desc:'카드키 보안실 · 자동 포탑(해킹하면 스캐브 공격) · 경비대장 사망 시 경보 · 23분'},
  /* 화학 공단: 독가스 원형 구역 6~8개 (방어구 무시 지속 피해) · 구역 안 전리품은 한 단계 상향 */
  c:{id:'c',name:'화학 공단',col:'#b9d94a',W:3800,H:3000,time:1380,sm:1.15,bn:24,bw:[260,440],bh:[200,340],gap:120,cv:100,ck:[['crate',25],['barrier',20],['car',55]],out:24,gas:[6,8],indoor:1,
    g:'#2c3025',pc:['#262a1e','#32372a','#22261b','#363b2d','#2a2f21'],tf:'#4a5236',mg:'#1c2016',fc:['#3d4033','#383b2f','#43463a'],
    desc:'실내 공장 · 정문·후문 탈출 · 독가스 방 4~5개 · 방 안 전리품 상향 · 정화 필터 10초 · 23분'},
  /* 지하 연구소: 비상등만 켜진 어둠(시야 380) · 발전기 3대로 구역 조명 · 엘리베이터는 전력 필요 · 비상 계단은 전력 없이 사용(길고 시끄러움) · 3대 모두 가동 시 중앙 격리실 개방 */
  l:{id:'l',name:'지하 연구소',col:'#7aa2ff',W:3800,H:3000,time:1380,sm:1.1,bn:0,bw:[240,420],bh:[200,320],gap:120,cv:0,ck:[['crate',40],['barrier',45],['car',15]],out:0,indoor:1,lab:1,
    g:'#23262b',pc:['#1d2024','#262a2f','#191c20','#2a2e33','#20242a'],tf:'#33383f',mg:'#15171a',fc:['#33373d','#2f3339','#383c42'],
    desc:'어둠 속 실내 · 발전기 3대로 조명·엘리베이터 복구 · 전부 켜면 신화 격리실 · 23분'},
  /* 지뢰밭 폐기지: 탈출 경로 위에 지뢰 지대 4곳 · 지뢰는 보이지 않음 · 살금걸음(C)으로 접근하면 경고음, 가까이 가면 표시 · E 5초 유지로 해체 · 지대 안 상자는 한 단계 높음 */
  m:{id:'m',name:'지뢰밭 폐기지',col:'#d9843a',W:3800,H:3000,time:1380,sm:1.1,bn:8,bw:[240,400],bh:[200,300],gap:200,cv:96,ck:[['crate',25],['barrier',30],['car',45]],out:24,mines:1,
    g:'#2d2a24',pc:['#26231e','#322e27','#221f1a','#36322a','#2a2721'],tf:'#433d31',mg:'#1d1b17',fc:['#3a3730','#36342d','#403c33'],
    desc:'숨은 지뢰 지대 4곳 · C 살금걸음 경고음 · 해체하면 지뢰 부품 획득 · 지대 안 상급 상자 · 23분'},
  /* 방사능 폐광: 바위를 파낸 갱도 + 채굴실 12곳(4×3). v141: 폭발물로 바위벽을 파낼 수 있다. 방사선 구역은 모퉁이 스폰 방·탈출 방을 뺀 채굴실 5곳에 숨어 있고 경고 표지판과 가이거 계수기 소리로만 알 수 있다 */
  r:{id:'r',name:'방사능 폐광',col:'#5fe0c0',W:3800,H:3000,time:1380,sm:1.1,bn:0,bw:[220,380],bh:[180,300],gap:90,cv:0,ck:[['crate',25],['barrier',40],['car',35]],out:22,rad:1,indoor:1,shaft:1,
    g:'#232a29',pc:['#1c2322','#273130','#192120','#2b3534','#212a29'],tf:'#34453f',mg:'#171d1c',fc:['#363d3b','#323a38','#3b413f'],
    desc:'좁은 갱도와 채굴실 12곳 · 맵 곳곳(바위 속 포함)에 보이지 않는 방사선 · 가이거 소리로 판단 · 바위 속 매몰 상자 · 폭발물·총·칼로 바위를 파내 새 길 개척 · 정화 필터/제독제 · 신화 보관함 · 23분'},
  /* 항구 야간: 맵 전체가 어둡고 서치라이트(원뿔)가 회전 순찰 · 빛에 걸리면 경보 · 배전함 4곳(구역별)을 해킹하면 그 구역 서치라이트 정지 · 컨테이너 미로 */
  a:{id:'a',name:'구조 작전지',col:'#79b665',W:4800,H:3800,time:1800,sm:2.6,bn:40,bw:[240,420],bh:[200,340],gap:150,cv:150,ck:[['crate',35],['barrier',45],['car',20]],out:50,ally:1,g:'#30352c',pc:['#282d25','#353a30','#242922','#383d33','#2e332a'],tf:'#444b3d',mg:'#1c211a',fc:['#45483e','#3c433a','#4a453b'],desc:'2인 작전 · 일반 맵과 같은 구성의 중형 맵 · 동료와 측면 우회·십자 사격 · 스캐브 다수 · 쓰러지면 동료가 구조 · 30분'},
  /* 교도소 폭동: 구획 4곳(A~D) · 구획마다 전기 제어실 · 감방 문 잠김 · 제어실 해킹 → 문 개방 + 죄수 석방 (무장/근접 혼합) */
  j:{id:'j',name:'교도소 폭동',col:'#e07a3a',W:3000,H:2400,time:1380,sm:.8,bn:0,bw:[240,380],bh:[200,300],gap:150,cv:0,ck:[['crate',30],['barrier',50],['car',20]],out:0,prison:1,
    g:'#2d2d2a',pc:['#252522','#30302c','#21211e','#34342f','#282825'],tf:'#403f38',mg:'#1b1b19',fc:['#3d3d3a','#383835','#42423e'],
    desc:'맵 전체가 교도소 · 경비(청)와 죄수(주황) 적대 · 주기적 폭동 · 소장실 · 수감자 두목 · 진압대 · 23분'},
  p:{id:'p',name:'항구 야간',col:'#3aa0c8',W:4000,H:3000,time:1380,sm:1.15,bn:9,vault:4,pv:1,bw:[260,420],bh:[200,300],gap:200,cv:0,ck:[['crate',30],['barrier',20],['car',50]],out:30,port:1,
    g:'#1f262b',pc:['#192026','#222a30','#161c21','#252d33','#1d242a'],tf:'#2c353c',mg:'#12171b',fc:['#2e3439','#33393e','#2a3036'],
    desc:'야간 · 회전 서치라이트에 걸리면 경보 · 배전함 해킹으로 구역 소등 + 근처 보안실 카드키 · 컨테이너 미로 · 23분'},
  /* 병원(복층): 1층(x 0~2000)과 2층(x 2200~4200)을 나란히 놓고 계단 패드로 오간다. 상자 대부분이 치료템, 재료 = 의료 약품 앰풀·드론 모듈 */
  h:{id:'h',name:'병원 (복층)',col:'#5fd0a8',W:4200,H:2600,time:1500,sm:1.3,bn:0,bw:[240,420],bh:[200,320],gap:120,cv:0,ck:[['crate',30],['barrier',25],['bed',45]],out:0,indoor:1,hosp:1,
    g:'#27302f',pc:['#202927','#2a3432','#1c2422','#2e3836','#242d2b'],tf:'#38453f',mg:'#16201e',fc:['#3a4546','#364041','#3f494a'],
    desc:'2층 병원 · 계단으로 1·2층 이동 · 치료템 대량 · 치료 연막·드론 재료 · 2층 약제 저장고(카드키) · 25분'}
};
if(!MAPS[SAVE.map])SAVE.map='o';
var MF=1; /* 맵 대각선 길이 / 기본 맵 대각선 */

function stashFind(u){if(!u)return null;for(var i=0;i<SAVE.stash.length;i++)if(SAVE.stash[i].uid===u)return SAVE.stash[i];return null}
function stashDel(u){for(var i=0;i<SAVE.stash.length;i++)if(SAVE.stash[i].uid===u)return SAVE.stash.splice(i,1)[0];return null}
function stashCount(cal,c){var n=0;SAVE.stash.forEach(function(s){if(s.k==='ammo'&&s.cal===cal&&s.c===c)n+=s.n});return n}
function stashMedCount(id){var n=0;SAVE.stash.forEach(function(s){if(s.k==='med'&&s.id===id)n+=s.n});return n}
function stashTakeAmmo(cal,c,n){
  var got=0;
  for(var i=0;i<SAVE.stash.length&&got<n;i++){var s=SAVE.stash[i];if(s.k==='ammo'&&s.cal===cal&&s.c===c){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return got;
}
function stashTakeMed(id,n){
  var got=0;
  for(var i=0;i<SAVE.stash.length&&got<n;i++){var s=SAVE.stash[i];if(s.k==='med'&&s.id===id){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return got;
}
function stashMineCount(){var n=0;SAVE.stash.forEach(function(s){if(s.k==='mine')n+=s.n});return n}
function stashMineBy(pw){var n=0;SAVE.stash.forEach(function(x){if(x.k==='mine'&&mkey(x)===pw)n+=x.n});return n}
function stashMinePws(){var g={};SAVE.stash.forEach(function(x){if(x.k==='mine')g[mkey(x)]=1});return Object.keys(g).map(Number).sort(function(a,b){return mkPw(b)-mkPw(a)||a-b})}
function ldMineList(){return Object.keys(LD.mp||{}).map(function(k){return {pw:+k,n:LD.mp[k]}}).filter(function(e){return e.n>0}).sort(function(a,b){return b.pw-a.pw})}
function ldMineTotal(){var t=0;ldMineList().forEach(function(e){t+=e.n});return t}
function stashTakeMine(map){
  var out=[];
  Object.keys(map||{}).forEach(function(k){
    var pw=+k,left=Math.floor(map[k])||0,got=0;
    for(var i=0;i<SAVE.stash.length&&left>0;i++){var s=SAVE.stash[i];if(s.k==='mine'&&mkey(s)===pw){var m=Math.min(s.n,left);s.n-=m;left-=m;got+=m}}
    if(got>0)out.push({pw:pw,n:got});
  });
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return out;
}
function stashMatCount(id){var n=0;SAVE.stash.forEach(function(s){if(s.k==='mat'&&s.id===id)n+=s.n});return n}
function stashPickCount(){var n=0;SAVE.stash.forEach(function(s){if(s.k==='pick')n+=s.n||1});return n}
function stashTakeMat(id,n){
  var got=0;
  for(var i=0;i<SAVE.stash.length&&got<n;i++){var s=SAVE.stash[i];if(s.k==='mat'&&s.id===id){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return got;
}
function stashThrCount(id){var n=0;SAVE.stash.forEach(function(s){if(s.k==='thr'&&s.id===id)n+=s.n});return n}
function stashTakeThr(id,n){
  var got=0;
  for(var i=0;i<SAVE.stash.length&&got<n;i++){var s=SAVE.stash[i];if(s.k==='thr'&&s.id===id){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return got;
}
function stashPartCount(){var n=0;SAVE.stash.forEach(function(s){if(s.k==='part')n+=s.n});return n}
function stashTakePart(n){
  var got=0;
  for(var i=0;i<SAVE.stash.length&&got<n;i++){var s=SAVE.stash[i];if(s.k==='part'){var m=Math.min(s.n,n-got);s.n-=m;got+=m}}
  SAVE.stash=SAVE.stash.filter(function(s){return s.n>0});
  return got;
}
function stashAdd(it){
  normAmmo(it);
  if(it.k==='ammo'||it.k==='med'||it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'){for(var i=0;i<SAVE.stash.length;i++){var s=SAVE.stash[i];if(sameStack(s,it)){s.n+=it.n;return true}}}
  if(SAVE.stash.length>=stashCap())return false;
  if(it.k==='weapon'){if(!it.w.uid)it.w.uid=nid();it.uid=it.w.uid}else if(!it.uid)it.uid=nid();
  SAVE.stash.push(it);return true;
}
if(Array.isArray(SAVE.stash)){
  /* v36: 락픽 부품(pickScrap)과 수갑 열쇠(cuff)를 하나로 통합 */
  var cuffS=null;
  SAVE.stash=SAVE.stash.filter(function(s0){
    if(!s0||s0.k!=='mat')return true;
    if(s0.id==='pickScrap'){s0.id='cuff';s0.r=MATS.cuff.rar;s0.v=MATS.cuff.val}
    if(s0.id!=='cuff')return true;
    if(!cuffS){cuffS=s0;return true}
    cuffS.n+=s0.n;return false;
  });
}
if(!SAVE.kitRem||typeof SAVE.kitRem!=='object')SAVE.kitRem={};
function capCash(){if(!(SAVE.cash<=9e15))SAVE.cash=(SAVE.cash===SAVE.cash)?9e15:30000}capCash();
if(!Array.isArray(SAVE.stash)){
  SAVE.stash=[];SAVE.cash=30000;
  [['helmet',2],['armor',3],['pack',3],['rig',2]].forEach(function(a){stashAdd(gearItem(a[0],mkGear(a[0],a[1])))});
  ['ar','dmr','deagle'].forEach(function(id){stashAdd({k:'weapon',w:newW(id,3),r:WEAP[id].rar,n:1})});
  stashAdd({k:'ammo',cal:'c556',c:3,n:120});stashAdd({k:'ammo',cal:'c762',c:3,n:60});stashAdd({k:'ammo',cal:'a50',c:3,n:28});stashAdd({k:'ammo',cal:'g12',c:3,n:16});
  stashAdd({k:'med',id:'bandage',n:2});stashAdd({k:'med',id:'ifak',n:1});
  persist();
}
/* v167: 저가 장비는 새총만 유지. 기존 저장 데이터의 제거 대상 장비와 전용탄도 정리 */
(function(){
  var removed={},gone={stone:1,pipe22:1,airgun:1,zip9:1,nailer:1};
  SAVE.stash=SAVE.stash.filter(function(it){
    if(it&&it.k==='weapon'&&it.w&&gone[it.w.id]){if(it.uid)removed[it.uid]=1;return false}
    if(it&&it.k==='ammo'&&it.cal==='ccheap')return false;
    return true;
  });
  if(SAVE.ld){['w0','w1','w2'].forEach(function(k){if(removed[SAVE.ld[k]])SAVE.ld[k]=0});if(SAVE.ld.ammo)delete SAVE.ld.ammo.ccheap}
  if(SAVE.specialAmmo)delete SAVE.specialAmmo.heavy;
  persist();
})();
/* ============ v289 근접무기 ============
   기본은 군용 칼(KNIFE_STAT). 상점에서 사서 장비창 '근접 무기' 칸에 장착하면 그 무기를 들고 출격한다. 들고 간 채 죽으면 잃고, 탈출하면 보관함으로 돌아온다.
   range=타격 사거리(px, 12px=1m) · arc=타격 부채꼴 반각(rad) · dmg=피해(뒤통수 ×2.4 + 기절) · delay=공격 후 딜레이(초) · spd=들고 있을 때(4번) 이동속도 배율 · noise=소음 반경 */
var KNIFE_STAT={name:'군용 칼',short:'칼',range:64,arc:.95,dmg:38,delay:.55,spd:1,noise:160,snd:900,col:'#d8dde0',lw:2.5};
var MELEE={
  dagger:{name:'전술 단검',short:'단검',range:52,arc:1.0,dmg:30,delay:.30,spd:1.10,noise:90,snd:1150,rar:2,val:1800,col:'#cfd8dc',lw:2,desc:'짧고 아주 빠른 단검 · 소음이 작음'},
  machete:{name:'마체테',short:'마체테',range:78,arc:1.05,dmg:52,delay:.62,spd:1.0,noise:170,snd:850,rar:3,val:5200,col:'#c9d2c0',lw:3.2,desc:'균형 잡힌 넓은 칼날 · 칼보다 길고 강함'},
  axe:{name:'소방 도끼',short:'도끼',range:74,arc:.95,dmg:78,delay:.90,spd:.96,noise:200,snd:560,rar:3,val:6800,col:'#b9b3a6',lw:4,desc:'묵직한 한 방 · 느리지만 칼의 두 배 피해'},
  crowbar:{name:'쇠지렛대',short:'지렛대',range:82,arc:.9,dmg:64,delay:.80,spd:.97,noise:190,snd:480,rar:3,val:4800,col:'#8f6a4a',lw:3.4,desc:'길고 단단한 철봉 · 사거리가 긴 중간 무기'},
  spear:{name:'전투 창',short:'창',range:118,arc:.45,dmg:62,delay:.95,spd:.94,noise:170,snd:700,rar:4,val:11000,col:'#d9c9a0',lw:2.6,desc:'아주 긴 사거리 · 정면 좁은 범위만 찌름'},
  sledge:{name:'대형 망치',short:'망치',range:80,arc:1.2,dmg:150,delay:1.55,spd:.84,noise:260,snd:300,rar:5,val:19000,col:'#7d848a',lw:5.5,desc:'한 방이 치명적 · 매우 느리고 이동도 느려짐 · 넓게 휩쓺'},
  saber:{name:'군도',short:'군도',range:92,arc:1.0,dmg:70,delay:.50,spd:1.04,noise:150,snd:1300,rar:6,val:42000,col:'#f1f6f9',lw:3,desc:'빠르고 길고 강한 최고급 근접무기'},
  /* v291 특수 근접무기 — 현실적인 장비 특성(감전·출혈·암살·관통·충격·연타) */
  stunbaton:{name:'전기충격봉',short:'충격봉',range:66,arc:.95,dmg:26,delay:.70,spd:1.0,noise:140,snd:1700,rar:4,val:14000,col:'#7fd6ff',lw:3.6,stun:2,desc:'★ 전기충격: 맞은 적을 2초간 기절시킴(기절 면역 중엔 안 걸림) · 피해는 낮음'},
  serrated:{name:'톱날 사냥칼',short:'사냥칼',range:58,arc:1.0,dmg:30,delay:.45,spd:1.04,noise:110,snd:1250,rar:4,val:16000,col:'#c9ced1',lw:2.6,bleed:[5,7],desc:'★ 출혈: 맞은 적이 5초간 초당 14 출혈 피해를 입음 · 도망쳐도 지속'},
  stiletto:{name:'암살용 스틸레토',short:'스틸레토',range:54,arc:.9,dmg:22,delay:.36,spd:1.08,noise:25,snd:1500,rar:5,val:26000,col:'#aab4ba',lw:2,backMul:4.2,desc:'★ 암살: 뒤통수 공격 피해 ×4.2 · 소음이 거의 없음'},
  pickaxe:{name:'전투 곡괭이',short:'곡괭이',range:74,arc:.95,dmg:56,delay:.85,spd:.97,noise:200,snd:520,rar:5,val:34000,col:'#9a8f80',lw:4,pierce:1,desc:'★ 관통: 방어구를 무시하고 그대로 피해를 입힘 · 중장갑 상대에 강함'},
  breaker:{name:'파쇄 슬레지',short:'슬레지',range:76,arc:1.3,dmg:80,delay:1.2,spd:.9,noise:280,snd:280,rar:6,val:48000,col:'#8a9096',lw:5,knock:80,knockStun:.7,desc:'★ 충격: 부채꼴 안의 적을 80px 밀어내고 0.7초 비틀거리게 함'},
  karambit:{name:'카람빗',short:'카람빗',range:56,arc:1.1,dmg:40,delay:.30,spd:1.12,noise:90,snd:1400,rar:6,val:80000,col:'#e3e8eb',lw:2.4,combo:1,bleed:[4,5],desc:'★ 연타: 1.2초 안에 같은 적을 이어 베면 피해 +20%씩(최대 +60%) · 출혈'}
};
/* v291: v290 의 구 특수무기 id 를 새 무기로 이전 */
var MEL_ALIAS={venom:'serrated',leech:'stiletto',flame:'pickaxe',quake:'breaker',scythe:'karambit'};
(function(){var arr=(SAVE&&SAVE.stash)||[];arr.forEach(function(it){if(it&&it.k==='melee'&&MEL_ALIAS[it.id]){it.id=MEL_ALIAS[it.id];var m=MELEE[it.id];it.r=m.rar;it.v=m.val}})})();
function meleeStats(){return (typeof P!=='undefined'&&P&&P.mel&&MELEE[P.mel.id])||KNIFE_STAT}
function meleeShort(){return meleeStats().short||'칼'}
function meleeItem(id){var m=MELEE[id];return {k:'melee',id:id,n:1,r:m.rar,v:m.val}}
function meleeBrief(m){var sp=Math.round((m.spd-1)*100);return '사거리 '+Math.round(m.range/12)+'m · 공격력 '+m.dmg+' · 딜레이 '+m.delay+'초 · 이동속도 '+(sp>0?'+':'')+sp+'%'}
var LD={helmet:0,armor:0,pack:0,rig:0,w0:0,w1:0,w2:0,mel:0,ammo:{},med:{},mine:0,mp:{},tp:{},pick:0};MEDNAMES.forEach(function(m){LD.med[m]=0});
Object.keys(CAL).forEach(function(c){LD.ammo[c]={c:3,n:0}});
var freshLD=!(SAVE.ld&&typeof SAVE.ld==='object');
if(!freshLD){
  ['helmet','armor','pack','rig','w0','w1','w2'].forEach(function(k){LD[k]=+SAVE.ld[k]||0});
  Object.keys(CAL).forEach(function(c){if(SAVE.ld.ammo&&SAVE.ld.ammo[c])LD.ammo[c]={c:clamp(+SAVE.ld.ammo[c].c||1,1,6),n:+SAVE.ld.ammo[c].n||0}});
  MEDNAMES.forEach(function(m){if(SAVE.ld.med&&typeof SAVE.ld.med[m]==='number')LD.med[m]=SAVE.ld.med[m]});
  LD.pick=Math.max(0,Math.floor(+SAVE.ld.pick)||0);
  LD.tp={};if(SAVE.ld.tp&&typeof SAVE.ld.tp==='object'){Object.keys(THR).forEach(function(id){var n=Math.floor(+SAVE.ld.tp[id])||0;if(n>0)LD.tp[id]=n})}
  LD.mp={};
  if(SAVE.ld.mp&&typeof SAVE.ld.mp==='object'){Object.keys(SAVE.ld.mp).forEach(function(k){var n=Math.floor(+SAVE.ld.mp[k])||0;if(n>0)LD.mp[k]=n})}
  else if((+SAVE.ld.mine||0)>0)LD.mp[MINE_PW_BASE]=Math.floor(+SAVE.ld.mine);
}

/* ============ ITEMS ============ */
function mkGear(t,c){var g=GEAR[t];return g.max?{c:c,dur:g.max[c],max:g.max[c]}:{c:c}}
function gearItem(t,g){return {k:'gear',t:t,c:g.c,dur:g.dur,max:g.max,n:1,uid:g.uid}}
function newW(id,cls){return {id:id,mag:{n:WEAP[id].mag,cls:cls},sel:cls}}
function calDmg(cal,c){return CAL[cal].dmg+CAL[cal].step*(c-1)}
function itemRar(it){if(it.r)return it.r;if(it.k==='gear'||it.k==='ammo')return it.c;if(it.k==='med')return MEDS[it.id].rar;if(it.k==='weapon')return WEAP[it.w.id].rar;return 1}
function itemValue(it){
  if(it.k==='weapon'&&WEAP[it.w.id].free)return WEAP[it.w.id].val;
  switch(it.k){
    case 'gear':{var g=GEAR[it.t];var f=it.max?(0.5+0.5*it.dur/it.max):1;return g.val[it.c]*f}
    case 'ammo':return roundVal(it.cal,it.c)*it.n;
    case 'med':return MEDS[it.id].val*it.n;
    case 'weapon':return WEAP[it.w.id].val+it.w.mag.n*roundVal(WEAP[it.w.id].cal,it.w.mag.cls);
    default:return it.v*it.n;
  }
}
function itemInfo(it){
  switch(it.k){
    case 'gear':{var g=GEAR[it.t];return {name:g.name+' '+ROMAN[it.c]+'급',sub:it.max?('내구 '+Math.ceil(it.dur)+'/'+it.max):(g.slots[it.c]+'칸'),ico:g.ico}}
    case 'ammo':return {name:isGL(it.cal)?'40mm '+GL_GR[glC(it.c)]+' 유탄':CAL[it.cal].name+' '+ROMAN[it.c]+'급',sub:'피해 '+Math.round(calDmg(it.cal,it.c))+(CAL[it.cal].note?' · '+CAL[it.cal].note:''),ico:'탄약'};
    case 'melee':{var mm=MELEE[it.id];return {name:mm.name,sub:meleeBrief(mm),ico:'근접',det:meleeBrief(mm)+' · '+mm.desc+' · 들고 간 채 죽으면 잃음'}}
    case 'med':{var md=MEDS[it.id];return {name:md.name,sub:medDesc(md),ico:'의료'}}
    case 'mine':{var mk0=mkey(it),mt0=mkTy(mk0),mx0=mt0&&MTY[mt0]?THR[MTY[mt0]].name:'';if(mt0===BARR_TY)return {name:mineLabel(mk0),sub:'설치형 엄폐물 · G 설치 · E 회수',ico:'엄폐',det:'접이식 바리케이드 · G 를 누르고 있다가 떼면 설치되고 '+BARR_ARM+'초 뒤 펴져 총알(내 것 포함)을 막음 · 내구 '+mkPw(mk0)+'/10 (총알·폭발로 깎임, 폭발은 2배) · E 로 회수 · 파손/손상은 제작소에서 수리 · ₩'+fmt(it.v)};if(mt0===C4_TY)return {name:mineLabel(mk0),sub:'살포 드론 · 소형 지뢰 '+DROP_N+'개 · B 로 투하',ico:'C4',det:'지뢰 살포 드론 · G 로 전개하면 마우스를 따라다니며 주변 시야 확보 · B 를 누를 때마다 드론 아래에 소형 지뢰(위력 '+dropPw(mk0)+', 반경 '+mineBlast(dropPw(mk0))+', 중심 '+mineDmg(dropPw(mk0))+' 피해)를 투하 · '+DROP_N+'개 · 스캐브가 밟아야 터짐 · 60초 · ₩'+fmt(it.v)};return {name:mineLabel(mk0),sub:mt0?'설치형 · '+mx0+' 효과 동반':'설치형 · G 즉시 설치',ico:'지뢰',det:'설치형 무기 · 스캐브가 밟으면 폭발(반경 '+mineBlast(mk0)+', 중심 '+mineDmg(mk0)+' 피해)'+(mt0?' + '+mx0+' 효과 발동':'')+' · G 즉시 설치 · E 회수 · ₩'+fmt(it.v)}}
    case 'thr':{var tt=THR[it.id];return {name:tt.name,sub:tt.desc,ico:'투척',det:tt.desc+' · Q 로 조준, 좌클릭으로 투척 (Q·우클릭 취소) · Z 종류 변경 · ₩'+fmt(it.v)}}
    case 'mat':{var mt=MATS[it.id];return {name:mt.name,sub:mt.src+' 전용 · ₩'+fmt(it.v),ico:'재료',det:mt.src+'에서만 얻는 제작 재료 · 메인 메뉴 제작소에서 소모품으로 제작'}}
    case 'part':return {name:'지뢰 부품',sub:'제작소 재료 · ₩'+fmt(it.v),ico:'부품',det:'지뢰 해체로 얻는 부품 · 메인 메뉴 제작소에서 부품 n개로 위력 n 지뢰 제작'};
    case 'pick':return {name:'락픽',sub:'설치형 · 잠긴 보안문을 10초 후 개방',ico:'락픽',det:'잠긴 보안문에서 E를 눌러 설치 · 10초 후 문 개방 · 출격 시 원하는 만큼 휴대'};
    case 'weapon':{var d=WEAP[it.w.id],pl=CAL[d.cal].pel;return {name:d.name,sub:d.free?'탄약 불필요':it.w.mag.n+'/'+d.mag,ico:'총',det:(d.free?'탄약 불필요':CAL[d.cal].name)+' · 피해 '+Math.round(calDmg(d.cal,it.w.sel||1)*d.mul)+(pl>1?'×'+pl:'')+' · '+Math.round(60/d.delay)+'RPM · '+(d.free?'탄창 없음':'탄창 '+it.w.mag.n+'/'+d.mag)+(CAL[d.cal].note?' · '+CAL[d.cal].note+'탄':'')+(d.slow?' · 이동 −'+Math.round(d.slow*100)+'%':'')}}
    default:return it.pkx?{name:it.name,sub:'락픽실 전용 · ₩'+fmt(it.v),ico:'물품',det:'이 맵의 락픽 전용 방에서만 나오는 고유 물품 · ₩'+fmt(it.v)}:{name:it.name,sub:'₩'+fmt(it.v),ico:'물품'};
  }
}
function maxStack(it){return it.k==='ammo'?60:it.k==='med'?MEDS[it.id].stack:it.k==='mine'?MINE_STACK:it.k==='part'?PART_STACK:it.k==='mat'?MAT_STACK:it.k==='thr'?THR_STACK:1}
function sameStack(a,b){return a.k===b.k&&((a.k==='ammo'&&a.cal===b.cal&&a.c===b.c)||(a.k==='med'&&a.id===b.id)||(a.k==='mine'&&mkey(a)===mkey(b))||a.k==='part'||(a.k==='mat'&&a.id===b.id)||(a.k==='thr'&&a.id===b.id)||a.k==='pick')}
function rollRarity(tier){
  var w=TIERW[tier],m=rollVault?VAULT_MUL:(R&&R.mode)?R.mode.rmul:null,s=0,i,ww=[];
  for(i=0;i<6;i++){ww[i]=w[i]*(m?m[i]:1);s+=ww[i]}
  var r=Math.random()*s;
  for(i=0;i<6;i++){r-=ww[i];if(r<0)return rollBoost?Math.min(6,i+2):i+1}
  return 1;
}
/* v62: 락픽 전용 방 전용 물품 — 맵마다 고유 3종(5등급 2 + 6등급 1). 다른 곳에서는 나오지 않는다 */
var PKR_LOOT={
  o:[['외곽 부지 측량 원본도',5],['폐쇄된 초소의 금고 열쇠함',5],['지휘관의 은제 나침반',6]],
  d:[['검문소 위조 여권 뭉치',5],['국경 통과 도장 원판',5],['밀수 두목의 금 인장',6]],
  u:[['도심 재개발 비밀 계약서',5],['붕괴 직전 은행의 보석 트레이',5],['시장의 도시 설계 원본',6]],
  i:[['공단 설비 도면 원판',5],['특허 시제품 부품 세트',5],['공장주의 금도금 만능 렌치',6]],
  s:[['사막 기지 암호 지도 두루마리',5],['유전 채굴권 증서',5],['사령관의 황금 쌍안경',6]],
  e:[['황무지 고대 유물 석판',5],['메마른 수맥 탐사 장치',5],['잊힌 왕의 모래시계',6]],
  k:[['검투사 챔피언의 허리띠',5],['피 묻은 승리 트로피',5],['백병전 전쟁영웅의 단검 세트',6]],
  g:[['은행 지점장의 비밀 장부',5],['금고 마스터 키 세트',5],['황금 도금 금고 문짝',6]],
  w:[['설원 기지 극비 기상 기록',5],['얼음 속에 보존된 시료함',5],['북극 탐사대의 크리스털 나침반',6]],
  v:[['군 핵심 암호 해독기',5],['작전 지휘부 인가 인장',5],['비밀 병기 설계 마이크로필름',6]],
  c:[['화학 공단 촉매 레시피 원본',5],['밀폐 보관된 합성 샘플 세트',5],['특허 분자 구조 결정체',6]],
  l:[['연구소 폐기 예정 데이터 코어',5],['격리 보관 배양체 케이스',5],['소장 전용 양자 연산기',6]],
  m:[['지뢰 설치 지도 원본',5],['군용 지뢰 탐지기 시제품',5],['폐기지 관리자의 금장 해체 도구',6]],
  r:[['폐광 우라늄 정제 샘플 케이스',5],['방사선 차폐 납 상자',5],['광산 소유주의 야광 원석',6]],
  a:[['구조 작전 극비 일정표',5],['구조대장의 훈장 케이스',5],['인질 협상용 금고 다이아몬드',6]],
  j:[['소장실 비밀 수감 명부',5],['간수장의 은제 열쇠 꾸러미',5],['두목의 금니 수집품',6]],
  p:[['항구 야간 하역 화물 장부',5],['선장의 황금 컴퍼스',5],['밀수 컨테이너 봉인 원판',6]],
  h:[['병원 비밀 임상 시험 기록',5],['희귀 약품 냉장 보관함',5],['원장 전용 의료 드론 설계 금고',6]]
};
function pkrLoot(rar){
  var l=PKR_LOOT[SAVE.map]||PKR_LOOT.o,c=l.filter(function(x){return x[1]===rar});
  var e=pick(c.length?c:l);
  return {k:'val',name:e[0],r:e[1],v:Math.round(VAL_PRICE[e[1]]*rnd(1.05,1.3)),n:1,pkx:1};
}
function genItem(r,inCrate){
  var cat=wpick([['gear',20],['ammo',26],['med',14],['weapon',8],['val',32]]);
  if(cat==='gear'){var t=pick(['helmet','armor','pack','rig']);var g=mkGear(t,r);return gearItem(t,g)}
  if(cat==='ammo'){
    var amN=function(c){return CAL[c].sh?ri(6,16):CAL[c].hv?ri(5,15):ri(20,60)};
    /* 상자 탄약은 원래 뽑힌 등급을 유지하고, 30% 확률로 출격 시 가져간 탄종으로 바꿉니다. */
    /* 특수탄(sp)은 기본 탄약 후보에서 제외하지만, 직접 가져온 탄종이면 대체 탄약으로 나올 수 있습니다. */
    var cal=wpick(Object.keys(CAL).filter(function(k){return !CAL[k].sp}).map(function(k){return [k,CAL[k].hv?1:3]}));
    var mpR3=Math.random(),mpR4=Math.random();if(!window.__mpOn&&inCrate&&R&&R.myAmmo&&R.myAmmo.length&&mpR3<.3)cal=R.myAmmo[(mpR4*R.myAmmo.length)|0].cal;
    if(isGL(cal))return {k:'ammo',cal:cal,c:glC(r),n:ri(1,3)};
    return {k:'ammo',cal:cal,c:r,n:amN(cal)}}
  if(cat==='med'){var id=pick(MED_POOL[r]);return {k:'med',id:id,n:(id==='bandage'||id==='gauze')?ri(1,2):1}}
  if(cat==='weapon'){var wid=pick(WEAP_POOL[r]);var w=newW(wid,clamp(r,1,6));return {k:'weapon',w:w,r:r,n:1}}
  return {k:'val',name:pick(VALS[r]),r:r,v:Math.round(VAL_PRICE[r]*rnd(.85,1.2)),n:1};
}

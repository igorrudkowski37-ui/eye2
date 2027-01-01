(()=>{
const $=id=>document.getElementById(id),MK='godseye_world_map_markers_v1';
const css=document.createElement('style');
css.textContent='#scan{position:fixed;inset:0;z-index:900;pointer-events:none;display:none;place-items:center;font:14px ui-monospace,monospace;color:#8fe4ff;text-shadow:0 0 8px #36baff}#scan.on{display:grid}#scan i{position:absolute;width:82vw;max-width:420px;aspect-ratio:1;border-radius:50%;border:2px solid #36baff;background:conic-gradient(#36baff66,transparent 25%);animation:sw 1.4s linear infinite}#scan b{position:relative;background:#061321dd;padding:8px 12px}@keyframes sw{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#scan i{animation:none}}';
document.head.append(css);
const scan=document.createElement('div');scan.id='scan';scan.innerHTML='<i></i><b></b>';document.body.append(scan);
let timer,sat=null,quakes=null,iss=null,issTimer=null;
const overlay=text=>{scan.querySelector('b').textContent=text;scan.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>scan.classList.remove('on'),2800)};
const map=()=>{showTab('map');initWorldMap();worldMapInstance?.invalidateSize();if(!worldMapInstance)updateMapStatus('КАРТА НЕДОСТУПНА БЕЗ СЕТИ');return worldMapInstance};
const json=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r.json()};
const fail=()=>updateMapStatus('ИСТОЧНИК НЕДОСТУПЕН. ПРОВЕРЬТЕ СЕТЬ');
const tip=t=>{const d=document.createElement('div');d.textContent=t;return d};

const bar=document.createElement('div');bar.className='map-toolbar';
bar.innerHTML='<button type="button" id="sat">🛰 СПУТНИК</button><button type="button" id="issBtn">МКС LIVE</button><button type="button" id="quake">СЕЙСМИКА 24Ч</button><button type="button" id="wx">ПОГОДА В ЦЕНТРЕ</button>';
$('mapStatus').before(bar);

$('sat').onclick=()=>{const m=map();if(!m)return;
 if(sat){sat.remove();sat=null}else{sat=L.tileLayer('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',{maxNativeZoom:8,maxZoom:19,zIndex:2,attribution:'NASA GIBS'}).addTo(m);m.setZoom(Math.min(m.getZoom(),7))}
 $('sat').classList.toggle('active',!!sat)};

async function trackIss(first){
 try{const d=await json('https://api.wheretheiss.at/v1/satellites/25544'),p=[d.latitude,d.longitude];
  if(!issTimer)return;
  if(!iss)iss=L.circleMarker(p,{radius:10,color:'#ffd166'}).addTo(worldMapInstance).bindTooltip('МКС',{permanent:true});else iss.setLatLng(p);
  if(first)worldMapInstance.setView(p,3);
  updateMapStatus('МКС · высота '+Math.round(d.altitude)+' км · '+Math.round(d.velocity)+' км/ч')}catch(_){fail()}
}
function toggleIss(){if(!map())return;
 if(issTimer){clearInterval(issTimer);issTimer=null;iss?.remove();iss=null}else{overlay('ЗАХВАТ ОРБИТЫ…');issTimer=setInterval(()=>{if(!document.hidden)trackIss()},5000);trackIss(true)}
 $('issBtn').classList.toggle('active',!!issTimer)}
async function showQuakes(){const m=map();if(!m)return;
 if(quakes){quakes.remove();quakes=null;$('quake').classList.remove('active');return}
 overlay('СЕЙСМИЧЕСКОЕ СКАНИРОВАНИЕ…');
 try{const d=await json('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson');
  quakes?.remove();quakes=L.layerGroup(d.features.map(f=>{const[lng,lat]=f.geometry.coordinates;return L.circleMarker([lat,lng],{radius:f.properties.mag*2,color:'#ff6b6b'}).bindPopup(tip('M'+f.properties.mag+' · '+f.properties.place))})).addTo(m);
  m.setView([20,0],1);$('quake').classList.add('active');updateMapStatus('СОБЫТИЙ ЗА СУТКИ (M2.5+): '+d.features.length+' · USGS')}catch(_){fail()}}
$('issBtn').onclick=toggleIss;$('quake').onclick=showQuakes;
$('wx').onclick=async()=>{const m=map();if(!m)return;const c=m.getCenter().wrap();
 try{const w=(await json(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lng.toFixed(2)}&current=temperature_2m,wind_speed_10m`)).current;
  updateMapStatus('ПОГОДА · '+w.temperature_2m+' °C · ветер '+w.wind_speed_10m+' км/ч · Open-Meteo')}catch(_){fail()}};

const marks=()=>{try{return JSON.parse(localStorage.getItem(MK)||'[]')}catch(_){return[]}};
const base=window.extCommand;
window.extCommand=s=>{let m;const t=s.replace(/[.!?]+$/,'');
 if(m=t.match(/^назови метку\s+(.+)/i)){const a=marks();if(!a.length)return 'Сначала поставьте метку на карте.';a[0].label=m[1];writeMapMarkers(a);renderSavedMarkers();return 'Последняя метка: '+m[1]}
 if(m=t.match(/^(?:найди )?цель\s+(.+)/i)){const x=marks().find(k=>String(k.label).toLowerCase().includes(m[1].toLowerCase()));if(!x)return 'Такой метки нет.';
  const w=map();if(!w)return 'Карта недоступна.';overlay('ПОИСК ЦЕЛИ: '+x.label);w.flyTo([x.lat,x.lng],15,{duration:2.5});return 'Цель найдена: '+x.label}
 if(/мкс/i.test(t)&&/где|покажи/i.test(t)){if(!issTimer)toggleIss();else map();return 'Отслеживаю МКС.'}
 if(/землетряс|сейсм/i.test(t)){if(!quakes)showQuakes();else map();return 'Показываю землетрясения за сутки.'}
 if(/^глаз бога/i.test(t)){const w=map();if(!w)return 'Карта недоступна.';overlay('GOD’S EYE · АКТИВАЦИЯ');w.setView([20,0],1);if(!sat)$('sat').click();return 'Глаз Бога активирован.'}
 return base?base(s):null;
};
})();

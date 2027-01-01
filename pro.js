(()=>{
const $=id=>document.getElementById(id);
const say=t=>{$('answer').textContent=t;window.sayAnswer?.()};
const panel=(parent,title,html)=>{const p=document.createElement('div');p.className='panel';p.innerHTML='<div class="ptitle">'+title+'</div>'+html;$(parent).append(p);return p};
const consent=(k,text)=>{if(localStorage.getItem(k))return true;if(!confirm(text))return false;localStorage.setItem(k,'1');return true};
const map=()=>{showTab('map');initWorldMap();if(!worldMapInstance)return null;worldMapInstance.invalidateSize();hook();return worldMapInstance};

// Карта
const tools=document.querySelector('#map .map-toolbar');
tools.insertAdjacentHTML('beforeend','<button type="button" id="me">◉ ГДЕ Я</button><button type="button" id="ruler">↔ РАССТОЯНИЕ</button>');
tools.insertAdjacentHTML('afterend','<div class="entry"><input id="place" placeholder="Город или адрес"><button type="button" id="placeGo">Найти</button></div>');
let ruler=false,points=[],line=null,here=null,hooked=false;
function hook(){if(hooked||!worldMapInstance)return;hooked=true;
 worldMapInstance.on('click',e=>{if(!ruler)return;points.push(e.latlng);
  line?.remove();line=L.polyline(points,{color:'#57e39a'}).addTo(worldMapInstance);
  const m=points.slice(1).reduce((s,p,i)=>s+worldMapInstance.distance(points[i],p),0);
  updateMapStatus('РАССТОЯНИЕ: '+(m<1000?Math.round(m)+' м':(m/1000).toFixed(2)+' км'))});
}
$('ruler').onclick=()=>{if(!map())return;ruler=!ruler;points=[];line?.remove();$('ruler').classList.toggle('active',ruler);updateMapStatus(ruler?'КАСАЙТЕСЬ КАРТЫ, ЧТОБЫ СТРОИТЬ ПУТЬ':'ЛИНЕЙКА ВЫКЛЮЧЕНА')};
function locate(){
 if(!navigator.geolocation)return updateMapStatus('ГЕОПОЗИЦИЯ НЕДОСТУПНА');
 updateMapStatus('ОПРЕДЕЛЯЮ МЕСТО…');
 navigator.geolocation.getCurrentPosition(p=>{const c=[p.coords.latitude,p.coords.longitude],m=map();
  $('mapCoords').textContent=c[0].toFixed(5)+' / '+c[1].toFixed(5);
  if(m){here?.remove();here=L.circle(c,{radius:p.coords.accuracy,color:'#36baff'}).addTo(m);m.setView(c,15)}
  updateMapStatus('ВЫ ЗДЕСЬ · ТОЧНОСТЬ '+Math.round(p.coords.accuracy)+' м')},
 ()=>updateMapStatus('НЕТ ДОСТУПА К ГЕОПОЗИЦИИ. ПРОВЕРЬТЕ РАЗРЕШЕНИЯ SAFARI'),{enableHighAccuracy:true,timeout:15000});
}
$('me').onclick=locate;
async function find(q){
 q=q.trim();if(!q||!consent('godseye_geo_ok','Название места будет отправлено в поиск OpenStreetMap. Разрешить?'))return;
 updateMapStatus('ПОИСК…');
 try{const r=await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ru&q='+encodeURIComponent(q))).json();
  if(!r.length)return updateMapStatus('МЕСТО НЕ НАЙДЕНО');
  const m=map();if(m)m.setView([+r[0].lat,+r[0].lon],13);updateMapStatus(r[0].display_name);
 }catch(_){updateMapStatus('ПОИСК НЕДОСТУПЕН. ПРОВЕРЬТЕ СЕТЬ')}
}
$('placeGo').onclick=()=>find($('place').value);

// Калькулятор без eval
function calc(src){
 const t=src.replace(/,/g,'.').replace(/\s/g,'').match(/\d+(\.\d+)?|[-+*/()]|./g)||[];let i=0;
 const factor=()=>{const x=t[i++];if(x==='-')return-factor();if(x==='('){const v=sum();if(t[i++]!==')')throw 0;return v}if(!/^\d/.test(x))throw 0;return +x};
 const prod=()=>{let v=factor();while(t[i]==='*'||t[i]==='/')v=t[i++]==='*'?v*factor():v/factor();return v};
 const sum=()=>{let v=prod();while(t[i]==='+'||t[i]==='-')v=t[i++]==='+'?v+prod():v-prod();return v};
 const v=sum();if(i<t.length||!isFinite(v))throw 0;return Math.round(v*1e8)/1e8;
}

// ИИ: ключ пользователя хранится только на устройстве
const AI='godseye_ai_key';
const ai=panel('system','ОБЛАЧНЫЙ ИИ (ПО ЖЕЛАНИЮ)','<p>Вставьте свой API-ключ Anthropic. Он хранится только на этом устройстве и не входит в копии. Запросы платные. Команда: «спроси …».</p><div class="entry"><input id="key" type="password" placeholder="API-ключ"><button type="button" id="keySave">OK</button></div><div class="map-toolbar"><button class="smallbtn" id="keyDel" type="button">Удалить ключ</button></div><div class="status" id="aiState"></div>');
const state=()=>$('aiState').textContent=localStorage.getItem(AI)?'КЛЮЧ СОХРАНЁН':'ИИ ОТКЛЮЧЁН';
$('keySave').onclick=()=>{const k=$('key').value.trim();if(k){localStorage.setItem(AI,k);$('key').value=''}state()};
$('keyDel').onclick=()=>{localStorage.removeItem(AI);state()};state();
async function ask(q){
 try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':localStorage.getItem(AI),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
   body:JSON.stringify({model:'claude-haiku-5-5',max_tokens:1000,system:'Ты ассистент приложения GOD’S EYE. Отвечай по-русски, кратко.',messages:[{role:'user',content:q}]})});
  const d=await r.json();if(!r.ok)return say('Ошибка ИИ ('+r.status+'): '+(d.error?.message||''));
  say(d.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')||'Пустой ответ.');
 }catch(_){say('ИИ недоступен. Проверьте сеть.')}
}

const base=window.extCommand;
window.extCommand=s=>{let m;
 if(m=s.match(/^спроси[,:]?\s+(.+)/i)){if(!localStorage.getItem(AI))return 'Сначала добавьте ключ во вкладке «Система».';ask(m[1]);return 'Думаю…'}
 if(m=s.match(/^(?:посчитай|сколько будет)\s+(.+?)[?.=]*$/i)){try{return 'Результат: '+calc(m[1].replace(/[x×х]/gi,'*').replace(/÷/g,'/'))}catch(_){return 'Не понял выражение. Пример: посчитай (2+3)*4'}}
 if(/^где я/i.test(s)){showTab('map');locate();return 'Определяю местоположение.'}
 if(m=s.match(/^(?:найди место|покажи на карте)\s+(.+?)[.!?]?$/i)){showTab('map');find(m[1]);return 'Ищу место: '+m[1]}
 return base?base(s):null;
};

// Шифрованная копия (AES-GCM)
const KEYS=['godseye_db_v1','godseye_command_history_v2','godseye_world_map_markers_v1','godseye_tasks_v1'];
panel('system','ЗАЩИЩЁННАЯ КОПИЯ','<p>Копия с паролем. Забытый пароль восстановить нельзя.</p><input id="pass" type="password" placeholder="Пароль, от 8 символов"><div class="map-toolbar"><button class="smallbtn" id="enc" type="button">Сохранить</button><label class="smallbtn">Открыть<input type="file" id="dec" hidden></label></div>');
const derive=async(p,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
$('enc').onclick=async()=>{const p=$('pass').value;if(p.length<8)return alert('Нужно минимум 8 символов.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),d={};
 KEYS.forEach(k=>d[k]=JSON.parse(localStorage.getItem(k)||'[]'));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(p,salt),new TextEncoder().encode(JSON.stringify(d)));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([salt,iv,data]));a.download='godseye-secure.bin';a.click()};
$('dec').onchange=async e=>{try{const b=new Uint8Array(await e.target.files[0].arrayBuffer());
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},await derive($('pass').value,b.slice(0,16)),b.slice(28)),d=JSON.parse(new TextDecoder().decode(raw));
 if(confirm('Заменить текущие данные копией?')){KEYS.forEach(k=>{if(Array.isArray(d[k]))localStorage.setItem(k,JSON.stringify(d[k]))});location.reload()}
}catch(_){alert('Неверный пароль или повреждённый файл.')}e.target.value=''};

// Самодиагностика
panel('system','ДИАГНОСТИКА','<button class="smallbtn" id="diag" type="button">Проверить систему</button><div class="chat" id="report"></div>');
$('diag').onclick=async()=>{
 let store=false,cached=false;try{localStorage.setItem('godseye_t','1');localStorage.removeItem('godseye_t');store=true}catch(_){}
 try{cached=!!(await caches.match('./pro.js'))}catch(_){}
 const rows=[['HTTPS',isSecureContext],['Сеть',navigator.onLine],['Хранилище',store],['Service Worker',!!navigator.serviceWorker?.controller],['Офлайн-кэш',cached],['Карта (Leaflet)',typeof L!=='undefined'],['Распознавание речи (наличие)',!!(window.SpeechRecognition||window.webkitSpeechRecognition)],['Озвучка',!!window.speechSynthesis],['Геопозиция (наличие)',!!navigator.geolocation],['Шифрование',!!crypto.subtle]];
 $('report').textContent=rows.map(r=>(r[1]?'✅ ':'❌ ')+r[0]).join('\n')+'\nРежим: '+(navigator.standalone?'с главного экрана':'браузер');
};
})();

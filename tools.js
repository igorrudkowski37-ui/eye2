(()=>{
const $=id=>document.getElementById(id),TK='godseye_tasks_v1';
const sec=document.createElement('section');sec.id='tools';sec.className='hidden';document.querySelector('main').append(sec);
const P=(title,html)=>sec.insertAdjacentHTML('beforeend',`<div class="panel"><div class="ptitle">${title}</div>${html}</div>`);
sec.innerHTML='<h1>Инструменты</h1>';
P('Задачи · офлайн','<div class="entry"><input id="task" placeholder="Новая задача"><button id="taskAdd">＋</button></div><div id="tasks"></div>');
P('Таймер и секундомер · офлайн','<div class="big" id="clock">00:00</div><div class="entry"><input id="mins" type="number" inputmode="decimal" placeholder="Минуты (пусто: секундомер)"><button id="go">▶</button></div><p>Не закрывайте приложение: в фоне сигнал не прозвучит.</p>');
P('Конвертер · офлайн','<div class="entry"><input id="val" type="number" inputmode="decimal" value="1"><select id="unit"></select></div><div class="big" id="conv"></div>');
P('Компас · офлайн','<div class="big" id="head">—</div><button class="smallbtn" id="compass">Включить компас</button>');
P('Генератор паролей · офлайн','<div class="chat" id="pw" style="user-select:all;word-break:break-all"></div><button class="smallbtn" id="gen">Создать пароль</button>');
P('Погода на 3 дня · онлайн','<button class="smallbtn" id="forecast">Показать по моей геопозиции</button><div class="chat" id="fc"></div><p>Координаты отправляются в Open-Meteo.</p>');
P('Курсы валют · онлайн','<button class="smallbtn" id="rates">Обновить</button><div class="chat" id="rt"></div>');
P('Википедия · онлайн','<div class="entry"><input id="wq" placeholder="Что узнать?"><button id="wgo">➜</button></div><div class="chat" id="wiki"></div>');

const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){alert('Не удалось сохранить.')}};
function tasks(){const a=load(TK,[]);$('tasks').replaceChildren(...a.map((t,i)=>{
 const r=document.createElement('div');r.className='history-item';
 const b=document.createElement('button');b.className='history-run';b.textContent=(t.done?'✅ ':'⬜ ')+t.text;b.onclick=()=>{t.done=!t.done;save(TK,a);tasks()};
 const x=document.createElement('button');x.className='smallbtn';x.textContent='✕';x.setAttribute('aria-label','Удалить задачу');x.onclick=()=>{a.splice(i,1);save(TK,a);tasks()};
 r.append(b,x);return r}))}
const addTask=t=>{if(!t.trim())return;const a=load(TK,[]);a.unshift({text:t.trim()});save(TK,a);tasks()};
$('taskAdd').onclick=()=>{addTask($('task').value);$('task').value=''};tasks();

let timer,audio;
$('go').onclick=()=>{
 if(timer){clearInterval(timer);timer=null;$('go').textContent='▶';return}
 audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();
 const m=parseFloat($('mins').value),t0=Date.now();$('go').textContent='■';
 const tick=()=>{const p=(Date.now()-t0)/1000,s=Math.max(0,m>0?Math.ceil(m*60-p):Math.floor(p));
  $('clock').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  if(m>0&&!s){clearInterval(timer);timer=null;$('go').textContent='▶';const o=audio.createOscillator();o.frequency.value=880;o.connect(audio.destination);o.start();o.stop(audio.currentTime+1.2)}};
 timer=setInterval(tick,250);tick()};

const U=[['км → мили',v=>v*.621371],['мили → км',v=>v*1.609344],['кг → фунты',v=>v*2.204623],['фунты → кг',v=>v*.453592],['°C → °F',v=>v*9/5+32],['°F → °C',v=>(v-32)*5/9],['м → футы',v=>v*3.28084],['л → галлоны США',v=>v*.264172]];
U.forEach((u,i)=>$('unit').add(new Option(u[0],i)));
const conv=()=>$('conv').textContent=(+U[$('unit').value][1](+$('val').value).toFixed(3)).toLocaleString('ru-RU');
$('val').oninput=$('unit').onchange=conv;conv();

$('compass').onclick=async()=>{const D=window.DeviceOrientationEvent;if(!D)return $('head').textContent='Нет датчика';
 try{if(D.requestPermission&&await D.requestPermission()!=='granted')return $('head').textContent='Нет доступа'}catch(_){return $('head').textContent='Нет доступа'}
 addEventListener('deviceorientation',e=>{const h=e.webkitCompassHeading;if(h!=null)$('head').textContent=Math.round(h)+'° '+['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(h/45)%8]})};
$('gen').onclick=()=>{const c='abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%*-_';let s='';const b=new Uint8Array(1),max=256-256%c.length;
 while(s.length<18){crypto.getRandomValues(b);if(b[0]<max)s+=c[b[0]%c.length]}$('pw').textContent=s};

// Онлайн-данные с сохранением последнего ответа для офлайна
async function online(id,key,make){const box=$(id),old=load(key,null);box.textContent='Загрузка…';
 try{const text=await make();box.textContent=text;save(key,{text,at:Date.now()})}
 catch(_){box.textContent=old?'Нет связи. Данные от '+new Date(old.at).toLocaleString('ru-RU')+':\n'+old.text:'Не удалось получить данные.'}}
const json=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r.json()};
$('forecast').onclick=()=>navigator.geolocation.getCurrentPosition(p=>online('fc','godseye_c_weather',async()=>{
 const d=(await json(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude.toFixed(2)}&longitude=${p.coords.longitude.toFixed(2)}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`)).daily;
 return d.time.map((t,i)=>`${t.slice(8)}.${t.slice(5,7)}: ${d.temperature_2m_min[i]}…${d.temperature_2m_max[i]} °C, осадки ${d.precipitation_probability_max[i]}%`).join('\n')}),()=>$('fc').textContent='Нет доступа к геопозиции.');
$('rates').onclick=()=>online('rt','godseye_c_rates',async()=>{const d=await json('https://open.er-api.com/v6/latest/USD'),r=d.rates;
 return ['USD','EUR','CNY','KZT'].map(c=>`1 ${c} = ${(r.RUB/r[c]).toFixed(2)} ₽`).join('\n')+'\nИсточник: exchangerate-api.com (не банковский курс)'});
const wiki=q=>{if(!q.trim())return;online('wiki','godseye_c_wiki',async()=>{
 const s=await json('https://ru.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch='+encodeURIComponent(q));
 const title=s.query.search[0]?.title;if(!title)return 'Ничего не найдено.';
 const d=await json('https://ru.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title));return d.title+'\n'+d.extract+'\nИсточник: Википедия'})};
$('wgo').onclick=()=>wiki($('wq').value);

tabs.push('tools');
const nb=document.createElement('button');nb.dataset.tab='tools';nb.innerHTML='<span>✦</span>ИНСТР.';nb.onclick=()=>showTab('tools');
document.querySelector('nav').insertBefore(nb,document.querySelector('nav button[data-tab="system"]'));
const base=window.extCommand;
window.extCommand=s=>{let m;
 if(m=s.match(/^(?:задача|добавь задачу)[,:]?\s+(.+)/i)){addTask(m[1]);return 'Задача добавлена.'}
 if(m=s.match(/^(?:википедия|что такое|кто такой)\s+(.+?)[?.]*$/i)){showTab('tools');$('wq').value=m[1];wiki(m[1]);return 'Ищу в Википедии: '+m[1]}
 return base?base(s):null};
})();

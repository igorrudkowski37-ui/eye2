(()=>{
const $=id=>document.getElementById(id), KEY='godseye_db_v1';
const read=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(_){return[]}};
const write=a=>{try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(_){alert('Не хватает места в хранилище Safari.');return false}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};

$('intel').innerHTML=`<div class="eyebrow">АНАЛИТИЧЕСКИЙ ЦЕНТР</div><h1>Аналитика</h1>
<div class="panel"><div class="ptitle">НОВАЯ ЗАПИСЬ</div><textarea id="note" rows="4" placeholder="Заметка, текст или таблица CSV…"></textarea>
<div class="map-toolbar"><button class="smallbtn" id="addNote">Сохранить</button><label class="smallbtn">Загрузить TXT/CSV<input type="file" id="file" accept=".txt,.csv,text/plain,text/csv" hidden></label></div></div>
<div class="panel"><div class="ptitle">ЛОКАЛЬНАЯ БАЗА</div><div class="entry"><input id="find" placeholder="Поиск по базе…"></div><div id="records"></div></div>
<div class="panel"><div class="ptitle">СВОДКА</div><div class="chat" id="stats"></div></div>`;

function num(v){const n=Number(v.trim().replace(/\s/g,'').replace(',','.'));return v.trim()&&isFinite(n)?n:null}
function csv(text){
 const lines=text.split(/\r?\n/).filter(l=>l.trim());if(lines.length<2)return'';
 const sep=lines[0].includes(';')?';':lines[0].includes('\t')?'\t':',';
 const rows=lines.map(l=>l.split(sep)),head=rows.shift();if(head.length<2)return'';
 return head.map((h,i)=>{const n=rows.map(r=>num(r[i]||'')).filter(v=>v!==null);if(!n.length||n.length<rows.length/2)return'';
  const sum=n.reduce((a,b)=>a+b,0),f=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:2});
  return `${h.trim()}: сумма ${f(sum)}, среднее ${f(sum/n.length)}, мин. ${f(n.reduce((a,b)=>Math.min(a,b)))}, макс. ${f(n.reduce((a,b)=>Math.max(a,b)))}`}).filter(Boolean).join('\n');
}
function summary(){
 const a=read();if(!a.length)return'База пуста. Добавьте заметку или файл.';
 const words=a.map(r=>r.text).join(' ').toLowerCase().match(/[a-zа-яё]{4,}/g)||[],c=new Map();
 words.forEach(w=>c.set(w,(c.get(w)||0)+1));
 const top=[...c].sort((x,y)=>y[1]-x[1]).slice(0,5).map(x=>`${x[0]} (${x[1]})`).join(', ');
 const tables=a.map(r=>{const t=csv(r.text);return r.name.toLowerCase().endsWith('.csv')&&t?`\n\n${r.name}\n${t}`:''}).join('');
 return `Записей: ${a.length}\nСлов от 4 букв: ${words.length}\nЧастые слова: ${top||'нет'}${tables}`;
}
function render(){
 const q=$('find').value.toLowerCase(),box=$('records');box.replaceChildren();
 const list=read().filter(r=>(r.name+' '+r.text).toLowerCase().includes(q));
 if(!list.length)box.append(el('p','',q?'Ничего не найдено.':'Записей пока нет.'));
 list.slice(0,30).forEach(r=>{const row=el('div','history-item'),t=el('div','history-run',r.name),del=el('button','smallbtn','Удалить');
  t.append(el('span','history-time',r.text.slice(0,140)));
  del.onclick=()=>{if(confirm('Удалить запись?')){write(read().filter(x=>x.id!==r.id));render()}};
  row.append(t,del);box.append(row)});
 $('stats').textContent=summary();
}
function add(text,name){
 if(!text.trim())return false;
 const a=read();a.unshift({id:Date.now()+Math.random(),name:name||text.trim().slice(0,40),text,time:Date.now()});
 const ok=write(a);render();return ok;
}
$('addNote').onclick=()=>{if(add($('note').value))$('note').value=''};
$('find').oninput=render;
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>500000)alert('Файл больше 500 КБ.');else add(await f.text(),f.name);e.target.value=''};
render();

window.extCommand=s=>{
 let m;
 if(m=s.match(/^запомни[,:]?\s+(.+)/i))return add(m[1])?'Сохранено в локальной базе.':'Не удалось сохранить.';
 if(m=s.match(/^найди[,:]?\s+(.+?)[.!?]?$/i)){showTab('intel');$('find').value=m[1];render();return 'Ищу в базе: '+m[1]}
 if(/анализ|сводк/i.test(s)){showTab('intel');return summary()}
 if(/котор(ый|ое) час|время/i.test(s))return 'Сейчас '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
 return null;
};

// Голос
const answer=$('answer'),bar=el('div','map-toolbar'),mic=el('button','smallbtn','🎙 Сказать команду'),sound=el('button','smallbtn','Озвучка: выкл');
mic.type=sound.type='button';bar.append(mic,sound);document.querySelector('#query').parentNode.after(bar);
let speak=false;
sound.onclick=()=>{speak=!speak;sound.textContent='Озвучка: '+(speak?'вкл':'выкл');if(!speak)speechSynthesis.cancel()};
window.sayAnswer=()=>{if(!speak||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(answer.textContent);u.lang='ru-RU';speechSynthesis.cancel();speechSynthesis.speak(u)};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const fallback='Голосовой ввод здесь недоступен. Нажмите на поле команды и используйте микрофон на клавиатуре (диктовка).';
let rec=null;
mic.onclick=()=>{
 if(!SR){answer.textContent=fallback;return}
 if(rec){rec.stop();return}
 if(!localStorage.getItem('godseye_voice_ok')){
  if(!confirm('Распознавание речи может отправлять аудио на серверы Apple. Разрешить?'))return;
  localStorage.setItem('godseye_voice_ok','1');
 }
 rec=new SR();rec.lang='ru-RU';rec.interimResults=false;
 rec.onresult=e=>{$('query').value=e.results[0][0].transcript.replace(/[.]$/,'');$('send').click()};
 rec.onerror=()=>{answer.textContent=fallback};
 rec.onend=()=>{rec=null;mic.textContent='🎙 Сказать команду'};
 try{rec.start();mic.textContent='■ Слушаю…'}catch(_){rec=null;answer.textContent=fallback}
};

// Резервная копия и очистка меток
const panel=el('div','panel');
panel.innerHTML='<div class="ptitle">РЕЗЕРВНАЯ КОПИЯ</div><div class="map-toolbar"><button class="smallbtn" id="exp">Скачать копию</button><label class="smallbtn">Восстановить<input type="file" id="imp" accept=".json" hidden></label><button class="smallbtn" id="delMarks">Удалить метки карты</button></div><p>Копия не зашифрована. Не храните в приложении пароли и чужие персональные данные.</p>';
$('system').append(panel);
const KEYS=[KEY,'godseye_command_history_v2','godseye_world_map_markers_v1','godseye_tasks_v1'];
$('exp').onclick=()=>{const d={};KEYS.forEach(k=>d[k]=JSON.parse(localStorage.getItem(k)||'[]'));
 const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='godseye-backup.json';a.click()};
$('imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
 if(!KEYS.some(k=>Array.isArray(d[k])))throw 0;
 if(confirm('Заменить текущие данные копией?')){KEYS.forEach(k=>{if(Array.isArray(d[k]))localStorage.setItem(k,JSON.stringify(d[k]))});location.reload()}
}catch(_){alert('Это не резервная копия God\'s Eye.')}e.target.value=''};
$('delMarks').onclick=()=>{if(confirm('Удалить все метки?')){localStorage.removeItem(KEYS[2]);location.reload()}};
})();

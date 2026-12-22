'use strict';
const $=id=>document.getElementById(id), form=document.querySelector('form');
const services=[
 ['Консультация',45,'2 000 ₽','Осмотр, обсуждение снимков и индивидуальный план лечения.'],
 ['Лечение кариеса',90,'8 500 ₽','Удаление повреждённых тканей и восстановление формы зуба композитом.'],
 ['Эстетическая реставрация',120,'14 000 ₽','Восстановление скола или изменение формы зуба с подбором оттенка и прозрачности.'],
 ['Профессиональная гигиена',60,'6 500 ₽','Удаление налёта и зубного камня, полировка и подбор средств для ухода дома.']
];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const drawer=$('drawer'), opener=$('menu');
document.addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.classList.add('keyboard-nav')},true);
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keyboard-nav'),true);
drawer.querySelectorAll('nav a').forEach((link,i)=>link.style.setProperty('--n',i));
opener.onclick=()=>{
 drawer.showModal();
 opener.setAttribute('aria-expanded','true');
 drawer.getBoundingClientRect();
 drawer.classList.add('active');
};
function closeDrawer(link){
 if(!drawer.classList.contains('active'))return;
 drawer.classList.remove('active');
 opener.setAttribute('aria-expanded','false');
 function finish(){
  drawer.close();
  if(!link){(opener.offsetWidth?opener:document.querySelector('header .brand')).focus({preventScroll:true});return}
  const target=document.querySelector(link.hash);
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  location.hash=link.hash;
  target.scrollIntoView();
 }
 if(reduced.matches)finish();else setTimeout(finish,450);
}
$('closeMenu').onclick=()=>closeDrawer();
drawer.oncancel=e=>{e.preventDefault();closeDrawer()};
drawer.onclick=e=>{
 const a=e.target.closest('a');
 if(a){e.preventDefault();closeDrawer(a)}
 else if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)closeDrawer();
};
matchMedia('(min-width:1101px)').onchange=e=>{if(e.matches&&drawer.open)closeDrawer()};
function fade(el){
 if(!reduced.matches)el.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
}
const key='belova.demo.v1',dayMs=86400000;
const now=()=>Date.now()+5*3600000;
const today=()=>Math.floor(now()/dayMs)*dayMs;
const monthOf=d=>new Date(d).setUTCDate(1);
const format=(d,opts)=>new Date(d).toLocaleDateString('ru-RU',{timeZone:'UTC',...opts});
const full=d=>format(d,{day:'numeric',month:'long',year:'numeric'});
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
let explicit=false;
let month=monthOf(today()),day=null,time=null,records=[];
const service=() => services[$('service').selectedIndex];
function read(){
 try{records=JSON.parse(localStorage.getItem(key)||'[]');return true}
 catch{$('notice').textContent='Хранилище недоступно. Разрешите сохранение данных в браузере.';records=[];return false}
}
function slots(d){
 const weekday=new Date(d).getUTCDay();
 if(!weekday||weekday===6||d<today())return [];
 const busy=[[780,840],...(d/dayMs%2?[[600,675],[930,975]]:[[690,750],[870,930]])];
 for(const [date,start,end] of records)if(date===d)busy.push([start,end]);
 const length=service()[1],result=[];
 for(let t=540;t+length<=1080;t+=15){
  if(d+t*60000>now()&&!busy.some(([a,b])=>t<b&&t+length>a))result.push(t);
 }
 return result;
}
function button(title,value,current,choose){
 const el=document.createElement('button');
 el.type='button';el.textContent=title;el.setAttribute('aria-pressed',value===current);
 el.onclick=()=>{choose(value);el.focus()};return el;
}
function summary(target){
 const [name,min,price]=service();
 const cost=price.replaceAll(' ','\u00a0'), duration=min+'\u00a0мин';
 $('cost').textContent=cost;
 $('duration').textContent=duration;
 const items=[
  ['Услуга',name],
  ['Дата',day?full(day).replaceAll(' ','\u00a0'):'—'],
  ['Время (Екатеринбург)',time===null?'—':clock(time)+'\u202f–\u202f'+clock(time+min)],
  ['Продолжительность',duration],
  ['Стоимость',cost]
 ];
 $(target).replaceChildren(...items.map(([label,value])=>{
  const group=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=value;group.append(dt,dd);return group;
 }));
}
function update(){
 $('error').textContent='';
 summary('summary');
 document.querySelectorAll('#times button').forEach(b=>b.setAttribute('aria-pressed',time!==null&&b.textContent===clock(time)));
}
function times(){
 const previous=$("times").textContent;
 const options=slots(day);
 if(!options.includes(time))time=null;
 $('date').textContent=day?format(day,{day:'numeric',month:'long',weekday:'short'}):'Нет свободных дат. Выберите следующий месяц.';
 $('availability').textContent=day&&!options.length?'На эту дату нет свободного времени для выбранной услуги. Выберите другой день.':'';
 $('times').replaceChildren(...options.map(t=>button(clock(t),t,time,v=>{explicit=true;time=v;update()})));
 if(previous!==$('times').innerText)fade($('times'));
 document.querySelectorAll('#calendar button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.day===day));
 update();
}
function draw(){
 const active=document.activeElement;
 const oldDay=active.dataset.day;
 const oldTime=active.parentElement===$('times')?active.textContent:null;
 $('prev').disabled=month<=monthOf(today());
 $('month').textContent=format(month,{month:'long',year:'numeric'});
 const grid=$('calendar');
 grid.innerHTML='Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(x=>'<span>'+x+'</span>').join('');
 let first=null;
 for(let d=month;monthOf(d)===month;d+=dayMs){
  const b=button(new Date(d).getUTCDate(),d,day,v=>{explicit=true;day=v;time=null;times()});
  b.dataset.day=d;b.setAttribute('aria-label',full(d));
  if(d===month)b.style.gridColumnStart=new Date(d).getUTCDay()||7;
  b.disabled=!slots(d).length;
  if(!b.disabled&&first===null)first=d;
  grid.append(b);
 }
 if(!day||monthOf(day)!==month||(!explicit&&!slots(day).length))day=first;
 times();
 if(oldDay||oldTime){
  const candidates=[...document.querySelectorAll(oldTime?'#times button':'#calendar button')].filter(b=>!b.disabled);
  const match=candidates.find(b=>oldDay?+b.dataset.day>=+oldDay:b.textContent>=oldTime);
  (match||candidates.at(-1)||document.querySelector('#calendar button:enabled')||$('next')).focus({preventScroll:true});
 }
}
function move(delta){
 let m=new Date(month);m.setUTCMonth(m.getUTCMonth()+delta);
 month=Math.max(+m,monthOf(today()));explicit=false;day=time=null;draw();fade($("calendar"));
}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
$('service').onchange=()=>{time=null;draw()};
services.forEach(([title,min,price,description],i)=>{
 $('service').add(new Option(title,i));
 const a=document.createElement('a');a.href='#book';a.className='row';
 a.innerHTML='<span>0'+(i+1)+'</span><div><h3>'+title+'</h3><p>'+description+'</p></div><span>'+min+' мин</span><b>'+price+'</b><span class="circle"><svg class="arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></span>';
 a.onclick=()=>{$('service').selectedIndex=i;if(form.hidden)restart();else{time=null;draw()}};$('list').append(a);
});
function restart(){
 form.hidden=false;$('done').hidden=true;$('notice').textContent='';
 $('phoneError').textContent=$('nameError').textContent='';
 explicit=false;day=time=null;month=monthOf(today());read();draw();if(!day)move(1);
}
document.querySelectorAll('a[href="#book"]:not(.row)').forEach(link=>link.addEventListener('click',()=>{
 if(form.hidden)restart();
}));
$('again').onclick=()=>{restart();$('service').focus()};
$('reset').onclick=()=>{
 try{localStorage.removeItem(key);form.reset();restart();$('notice').textContent='Ваши демозаписи удалены. Базовое расписание восстановлено.'}
 catch{$('notice').textContent='Не удалось очистить хранилище.'}
};
$('phone').oninput=()=>$('phoneError').textContent='';
$('person').oninput=()=>$('nameError').textContent='';
form.onsubmit=e=>{
 e.preventDefault();
 const name=$('person').value.trim(),phone=$('phone').value.trim().replace(/[\s()-]/g,'');
 $('nameError').textContent=/^\p{L}+(?:[ ’'-]\p{L}+)*$/u.test(name)&&name.replace(/[ ’'-]/g,'').length>=2?'':'Укажите имя буквами, минимум две буквы.';
 $('phoneError').textContent=/^(?:\+?7|8)?\d{10}$/.test(phone)?'':'Введите 10 цифр номера или 11 с префиксом 7 или 8.';
 if($('nameError').textContent||$('phoneError').textContent){$($('nameError').textContent?'person':'phone').focus();return}
 if(time===null){$('error').textContent='Выберите свободное время приёма.';return}
 if(!read())return;
 if(!slots(day).includes(time)){draw();$('error').textContent='Время уже недоступно. Выберите другой интервал.';return}
 try{localStorage.setItem(key,JSON.stringify([...records,[day,time,time+service()[1]]]))}
 catch{$('error').textContent='Не удалось сохранить интервал. Проверьте настройки браузера.';return}
 summary('receipt');form.reset();form.hidden=true;
 $('notice').textContent='';$('done').hidden=false;$('done').focus();fade($('done'));
};
window.addEventListener('storage',()=>{read();draw()});
window.addEventListener('pageshow',()=>{read();draw()});
function refresh(){
 if(form.hidden||document.hidden)return;
 if(month<monthOf(today()))move(0);else draw();
}
setInterval(refresh,60000);
document.addEventListener('visibilitychange',refresh);
form.reset();restart();

document.querySelectorAll('details').forEach(panel=>{
 const head=panel.querySelector('summary');
 let animation,opening;
 head.onclick=e=>{
  if(reduced.matches)return;
  e.preventDefault();
  opening=animation?!opening:!panel.open;
  const start=panel.offsetHeight;
  animation?.cancel();
  panel.open=true;
  const end=opening?panel.offsetHeight:head.offsetHeight+panel.offsetHeight-panel.clientHeight;
  animation=panel.animate([{height:start+'px'},{height:end+'px'}],{duration:370,easing:'cubic-bezier(.22,.65,.28,1)'});
  animation.onfinish=()=>{panel.open=opening;animation=null};
 };
});
const reveal=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting,boundingClientRect:rect} of entries){
  if(!isIntersecting){
   if(rect.top>=innerHeight-2&&!target.getAnimations().length)target.dataset.waiting='1';
   continue;
  }
  if(!target.dataset.waiting)continue;
  delete target.dataset.waiting;
  if(reduced.matches||rect.top<0||target.matches(':focus-within'))continue;
  const lag=target.matches('.row,li')?[...target.parentElement.children].indexOf(target)*110:0;
  const photo=target.matches('.photos');
  const motion=target.animate([{opacity:0,transform:photo?'translateY(20px) scale(.98)':'translateY(22px)'},{opacity:1,transform:'none'}],{duration:photo?1080:900,delay:lag,easing:'cubic-bezier(.2,.64,.26,1)',fill:'backwards'});
  target.onfocus=()=>motion.finish();
 }
});
document.querySelectorAll('#about>div,#services>.label,#services>h2,.row,.photos,#first h2,li,#faq>*,#book>h2,#book>form,footer .wrap').forEach(el=>reveal.observe(el));

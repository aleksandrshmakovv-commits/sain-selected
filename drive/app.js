const $=s=>document.querySelector(s), money=n=>n.toLocaleString('ru-RU')+' ₽',dlg=$('dialog')
function modal(title,html){
 dlg.innerHTML='<button class="close" aria-label="Закрыть" onclick="dlg.close()">×</button><small>Демо · Москва</small><h2 id="title">'+title+'</h2>'+html
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 $('.close').focus()
}
const menu=$('.menu'),nav=$('nav')
function toggle(on){nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
nav.onclick=()=>toggle(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}})
function filters(items,render){
 $('.filters').innerHTML=items.map((s,i)=>'<button aria-pressed="'+(i===0)+'">'+s+'</button>').join('')
 Array.from($('.filters').children).forEach((b,i)=>b.onclick=()=>{for(const t of b.parentNode.children)t.setAttribute('aria-pressed',t===b);render(i)})
 render(0)
}
const fleet=[['Сити','Хэтчбек',9],['Комфорт','Кроссовер',14],['Бизнес','Седан',22]]
const type=$('#type'),time=$('#time')
if($('.filters'))filters(['Все',...fleet.map(a=>a[0])],c=>$('.grid').innerHTML=fleet.map(([n,d,r],i)=>c&&c!==i+1?'':`<article><img src="${i}.webp" alt="${d}"><div class="row between"><h3>${n}</h3><b>${r} ₽/мин</b></div>${d} · Автомат<button class="btn" onclick="location.href=\'car-${i}.html\'">О классе ${n}</button></article>`).join(''))
if(type)type.innerHTML=fleet.map(([n,d,r])=>`<option>${n} · ${d} · ${r} ₽/мин</option>`).join('')
function choose(i){location.href='trip.html?car='+i}
function calc(){
 let [n,d,r]=fleet[type.selectedIndex]
 $('#minutes').textContent=time.value+' мин'
 $('#sum').innerHTML=`${time.value} мин × ${r} ₽/мин<h2>${money(time.value*r)}</h2>`
}
if(time){
 const q=new URLSearchParams(location.search)
 let last
 try{last=JSON.parse(localStorage.getItem('impuls-draft'))}catch{}
 type.selectedIndex=[0,1,2].includes(Number(q.get('car')??last?.car))?Number(q.get('car')??last?.car):0
 time.value=last?.mins||30
 time.oninput=type.onchange=()=>{calc();try{localStorage.setItem('impuls-draft',JSON.stringify({car:type.selectedIndex,mins:time.value}))}catch{}}
 time.oninput()
}
let ride
try{
 const r=JSON.parse(localStorage.getItem('impuls-ride'))
 if(r&&Number.isInteger(r.i)&&fleet[r.i]&&Number.isInteger(r.min)&&r.min>0&&r.min<=240)ride=r
}catch{}
function rideStatus(){
 if(type)$('#calc button').textContent=ride?'Моя демо-бронь ↗':'Тестовая бронь ↗'
 try{localStorage.setItem('impuls-ride',JSON.stringify(ride||null))}catch{}
}
rideStatus()
function book(){if(ride)return confirmRide();modal('Проверьте поездку',type.value+'<p>'+$('#sum').innerText+'</p>Бронь учебная. Машина не резервируется.<button class="btn" onclick="confirmRide()">Подтвердить бронь</button>')}
function confirmRide(){ride ||= {i:type.selectedIndex,min:+time.value};rideStatus();modal('Демо-бронь подтверждена',type.options[ride.i].text+' · '+ride.min+' мин<button class="btn" onclick="endRide()">Завершить поездку</button>')}
function endRide(){ride=null;rideStatus();modal('Поездка завершена','Списаний нет.<button class="btn" onclick="dlg.close()">Готово</button>')}

const stage=$('#studio'),screen3d=$('#model'),hint=$('#hint')
function loadLocal(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
async function mountScene(){
 function fallback(){
  stage.classList.remove('active')
  hint.textContent='Интерактивный просмотр недоступен. Показано изображение модели.'
 }
 try{
  if(!screen3d.getContext('webgl2',{antialias:true,alpha:true}))return fallback()
  await Promise.all([loadLocal('scene.js'),location.protocol==='file:'?loadLocal('offline.js'):null])
  await window.showModel(stage,screen3d,fallback)
  stage.classList.add('active')
  hint.textContent='Поверните модель мышью, стрелками или движением пальца вбок. Масштаб — кнопками или двумя пальцами.'
 }catch{fallback()}
}
if(stage&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();mountScene()}
 },{rootMargin:'480px 0px'})
 observer.observe(stage)
}else if(stage)mountScene()

if($('#district')){
 const zone=()=>$('#response').textContent=['Можно начать и завершить поездку.','Разрешено движение, завершить нужно в центре.','За пределами демо-зоны. Выберите другой маршрут.'][$('#district').selectedIndex]
 $('#district').onchange=zone;zone()
}

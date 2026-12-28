(() => {
'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const projects=[
 {name:'Сосна 112',kind:0,file:'hero.webp',area:112,features:'Три спальни, просторная кухня-гостиная и выход на террасу. Витраж в торце дома открывает вид на участок, а глубокий свес защищает от полуденного солнца.',description:'Загородный дом с панорамным остеклением и террасой'},
 {name:'Лён 78',kind:0,file:'len.webp',area:78,features:'Две спальни на тихой стороне, кухня-гостиная с окнами на сад. Для вещей предусмотрены кладовая и гардеробная у входа.',description:'Светлый деревянный дом с крыльцом в лесу'},
 {name:'Пар 36',kind:1,file:'par.webp',area:36,features:'Комната отдыха с окном на воду, душевая и парная со сплошным полком. Вход на террасу прямо из комнаты отдыха. Купель можно добавить к проекту отдельно.',description:'Компактная тёмная баня на берегу'}
];
const options=['Контур','Инженерия','Под ключ'];
const prices=[[72000,87000,108000],[88000,101000,127000]];
const specs=['Фундамент, каркас, утеплённые стены, кровля, окна и наружные двери.','Тёплый контур, разводка электрики и воды, отопление, внутренняя канализация.','Инженерия, чистовая отделка, межкомнатные двери, светильники и сантехника.'];
const info=p=>'<div class="info"><span>'+(p.kind?'Баня':'Дом')+'</span><span>'+p.area+' м²</span><span>от '+money(prices[p.kind][0]*p.area)+'</span></div>';
const modal=$('#modal'),inside=$('#dialog-content');
function show(html){inside.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;$('.close').focus({preventScroll:true})}
$('.close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
function menu(on){$('#menu').classList.toggle('open',on);$('#toggle').setAttribute('aria-expanded',on)}
$('#toggle').onclick=()=>menu(!$('#menu').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function pressed(btns,i){btns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
const dots=$$('#dots button');
let slide=0;
function choose(i){
 slide=(i+projects.length)%projects.length;
 const p=projects[slide],img=$('#mainpic');
 img.src=p.file;img.alt=p.description;img.classList.remove('enter');void img.offsetWidth;img.classList.add('enter');
 $('#mainname').textContent=p.name;pressed(dots,slide);
}
dots.forEach((b,i)=>b.onclick=()=>choose(i));
let x;$('.hero').addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});$('.hero').addEventListener('touchend',e=>{const d=x-e.changedTouches[0].clientX;if(Math.abs(d)>65)choose(slide+Math.sign(d))});
const type=$('#type'),area=$('#area');
function calc(){
 const k=+type.value,a=+area.value,b=+$('input[name=package]:checked').value,price=prices[k][b];
 $('.area output').textContent=a;
 $('#price').textContent=money(price*a);
 $('#rate').textContent=money(price)+' за м² · '+a+' м²';
 $('#spec').textContent=specs[b]+(k&&b===2?' В парной также установим печь и полок.':'');
 $('#estimate h2').textContent=k?'Сколько стоит баня?':'Сколько стоит дом?';
 return [k?'Баня':'Дом',a+' м²',options[b],money(price*a)].join(' · ');
}
function limits(n){area.min=+type.value?20:36;area.max=+type.value?100:240;area.value=n;$('#min').textContent=area.min+' м²';$('#max').textContent=area.max+' м²';calc()}
type.onchange=()=>limits(+type.value?36:112);
area.oninput=calc;$$('input[name=package]').forEach(x=>x.onchange=calc);calc();
const catalog=$('.catalog');
projects.forEach(p=>{
 const b=document.createElement('button');b.className='project';b.innerHTML='<span class="crop"><img loading="lazy" src="'+p.file+'" alt="'+p.description+'"></span><strong>'+p.name+'</strong>'+info(p)+'<span class="line">Подробнее</span>';
 b.onclick=()=>{show('<h3>'+p.name+'</h3><img src="'+p.file+'" alt="'+p.description+'">'+info(p)+'<p>'+p.features+'</p><p class="note">Указана цена за комплектацию «Контур» без дополнительных работ.</p><button id="to-calc" class="solid">Рассчитать проект</button>');
 $('#to-calc').onclick=()=>{type.value=p.kind;$('input[name=package]').checked=true;limits(p.area);modal.close();$('#estimate').scrollIntoView()}};
 catalog.append(b);
});
const filters=$$('.tabs button');filters.forEach((btn,i)=>btn.onclick=()=>{pressed(filters,i);$$('.project').forEach((b,j)=>b.hidden=i!==0&&projects[j].kind!==i-1);catalog.scrollLeft=0});
$('[data-guarantee]').onclick=()=>show('<h3>Условия гарантии</h3><p>10 лет с даты приёмки на несущие элементы каркаса и фундамент. На монтаж инженерных сетей и отделку — 2 года.</p><p>Приложите к обращению фото и номер договора. После осмотра согласуем объём и сроки ремонта.</p><p class="note">Демонстрационные условия вымышленного бюро.</p>');
function enquiry(){
 const summary=calc();
 show('<h3>Заявка на смету</h3><p>'+summary+'</p><p class="note">Демоформа. Не указывайте личные данные. Заявка останется только на экране.</p><form><label for="where">Где планируете строить?</label><input id="where" required maxlength="80" placeholder="Например, Истринский район" pattern=".*[^ ].*" autocomplete="off"><label for="more">Что важно учесть?</label><textarea id="more" maxlength="700" placeholder="Есть участок, нужна терраса"></textarea><button type="submit" class="solid">Сформировать заявку</button></form>');
 $('form').onsubmit=e=>{e.preventDefault();const w=$('#where').value.trim(),d=$('#more').value.trim();if(!w)return;show('<h3>Заявка готова</h3><p>'+summary+'</p><p id="where-val"></p><p id="more-val"></p><p class="note">Это демонстрация. Заявка не отправлена. Сохраните параметры в текстовом файле.</p><button class="solid" id="save">Скачать заявку</button>');$('#where-val').textContent=w;$('#more-val').textContent=d;$('#save').onclick=()=>{let url=URL.createObjectURL(new Blob(['СТВОР · Демонстрационная смета\n'+summary+'\n'+w+'\n'+d],{type:'text/plain;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='stvor.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}}
}
$$('[data-enquiry]').forEach(b=>b.onclick=enquiry);
})();

'use strict';
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const rubles = n => new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const projects = ['Квартира у парка · 64 м²','Спальня на Пресне · 18 м²','Дом у озера · 142 м²'];
const reviews = [[one('#opinion').textContent, one('#by').textContent],
  ['В старой квартире обнаружили алюминиевую проводку. Нам показали два варианта замены и сразу пересчитали смету. Доплату согласовали до начала работ.', 'Илья · квартира на Пресне'],
  ['Хотелось сохранить дубовую лестницу. Её аккуратно закрыли на всё время стройки, а перед сдачей восстановили пару ступеней.', 'Лидия · дом у озера']];
let projectIndex=0, reviewIndex=0;
all('[data-slide]').forEach(button=> button.addEventListener('click',()=>{
  projectIndex=(projectIndex+Number(button.dataset.slide)+projects.length)%projects.length;
  all('.photos img').forEach((img,i)=>img.classList.toggle('active',i===projectIndex));
  one('#project').textContent=projects[projectIndex];
}));
all('[data-quote]').forEach(button=>button.addEventListener('click',()=>{
  reviewIndex=(reviewIndex+Number(button.dataset.quote)+reviews.length)%reviews.length;
  one('#opinion').textContent=reviews[reviewIndex][0]; one('#by').textContent=reviews[reviewIndex][1];
}));
const menu=one('#menu'), menuBtn=one('.menubtn');
function showMenu(open) {menu.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',String(open))}
menuBtn.addEventListener('click',()=>showMenu(!menu.classList.contains('open')));
document.addEventListener('click',e=>{if(!menuBtn.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)});
const split=one('#split');
split.addEventListener('input',()=>{
  const value=Number(split.value); one('.compare').style.setProperty('--split',value+'%');
  one('.lhs').hidden=value<16; one('.rhs').hidden=value>84;
  split.setAttribute('aria-valuetext','До ремонта: '+value+'%, после: '+(100-value)+'%')
});
const plans = [
 {name:'Косметический',price:8500,base:1,speed:32},
 {name:'Капитальный',price:18000,base:4,speed:16},
 {name:'По проекту',price:24500,base:6,speed:12}
];
const area=one('#area');
function estimate(){
 const sqm=Number(area.value), plan=plans[Number(one('[name=plan]:checked').value)];
 const min=plan.base+Math.ceil(sqm/plan.speed),max=min+Math.ceil(min/4);
 const range=min+'–'+max+' '+(max%100>=11&&max%100<=14?'недель':max%10===1?'неделя':max%10>=2&&max%10<=4?'недели':'недель');
 const total=rubles(sqm*plan.price);
 one('#sqm').textContent=sqm+' м²';area.setAttribute('aria-valuetext',sqm+' м²');
 area.style.setProperty('--progress',((sqm-Number(area.min))/(Number(area.max)-Number(area.min)))*100+'%');
 one('#tariff').textContent=rubles(plan.price)+'/м²';one('#timing').textContent=range;one('#total').textContent=total;
 return 'Здравствуйте! Хочу обсудить ремонт в Москве или области.\nПлощадь: '+sqm+' м².\nПакет: «'+plan.name+'».\nОриентир по работам: '+total+' без материалов. Срок: '+range+'.\nКогда можно договориться об обмере?';
}
all('[name=plan]').forEach(plan=>plan.addEventListener('change',estimate));area.addEventListener('input',estimate);estimate();
const dialog=one('#request'),msg=one('#message'),feedback=one('#feedback');
one('#apply').addEventListener('click',()=>{feedback.textContent='';msg.value=estimate();dialog.showModal()});
one('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
one('#copy').addEventListener('click',async()=>{
 if(!msg.value.trim()){feedback.textContent='Добавьте текст сообщения.';msg.focus();return}
 try{await navigator.clipboard.writeText(msg.value);feedback.textContent='Скопировано. Вставьте текст в выбранный мессенджер.'}
 catch{msg.focus();msg.select();feedback.textContent='Текст выделен. Выберите «Копировать» на устройстве.'}
});
if(typeof navigator.share==='function'){
 one('#share').hidden=false;
 one('#share').addEventListener('click',async()=>{if(!msg.value.trim()){feedback.textContent='Добавьте текст сообщения.';return}
 try{await navigator.share({text:msg.value})}catch(err){if(err.name!=='AbortError')feedback.textContent='Меню обмена недоступно. Скопируйте текст.'}
 });
}


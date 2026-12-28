(() => {
 'use strict';
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
 const cabin=[
 {name:'Ольха',max:2,size:30,price:6900,file:'olha',location:'Ольха у излучины реки. Самый тихий домик у воды, с отдельной тропинкой через мох и валуны.',amenities:['Двуспальная кровать','Камин','Душ с горячей водой','Вид на реку и лес','Мини-кухня']},
 {name:'Ива',max:3,size:38,price:8500,file:'iva',location:'Ива чуть выше по склону, между елями. Уединённая терраса выходит в сторону реки. Отсюда ближе всего к лесной тропе.',amenities:['Большая кровать и кресло-кровать','Камин','Купель на террасе за доплату','Лесная тропа рядом','Кухня с обеденной зоной']},
 {name:'Мох',max:4,size:46,price:10400,file:'moh',location:'Мох на просторной поляне справа от пристани. За столом на террасе уместятся четверо, а до воды всего пара минут пешком.',amenities:['Спальня и раскладной диван','Дровяная печь','Душ с горячей водой','Панорама лесной долины','Кухня и стол на террасе']}
 ];
 const extras=[
 {name:'Костёр у реки',file:'camp',text:'Отдельная площадка на вечер. Подготовим дрова, пледы и чай в термосе.',price:1500},
 {name:'Купель на воздухе',file:'bath',text:'Полтора часа в горячей воде с видом на лес. Дадим халаты и полотенца.',price:3900},
 {name:'Прогулка на каноэ',file:'canoe',text:'Два часа на воде в тёплый сезон. Весла и спасательные жилеты входят в стоимость.',price:2500}
 ];
 const bundles=[
 {name:'Уикенд вдвоём',items:[0,1],price:4800},
 {name:'День на реке',items:[0,2],price:3500},
 {name:'Три впечатления',items:[0,1,2],price:6900}
 ];
 const pics=[...cabin,...extras,{name:'Вечер на берегу',file:'hero'}],icons=['bed','fire','water','mount','cook'];
 const modal=$('#dialog'),inside=$('#dialog-content');
 let selected=0,guests=2,from=null,to=null,prefer=-1,packageIdx=-1,add=new Set(),album=0;
 function setMenu(v){$('#menu').classList.toggle('open',v);$('#toggle').setAttribute('aria-expanded',v)}
 $('#toggle').onclick=()=>setMenu(!$('#menu').classList.contains('open'));
 document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))setMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);if(modal.open&&$('.photo-nav')&&['ArrowLeft','ArrowRight'].includes(e.key))gallery(album+(e.key==='ArrowRight'?1:-1))});
 function show(html,cls='',keep=false){
  const scroll=modal.scrollTop;
  inside.innerHTML=html;modal.className=cls;
  if(!modal.open)modal.showModal();modal.scrollTop=keep?scroll:0;
  $('.close').focus({preventScroll:true})
 }
 $('.close').onclick=()=>modal.close();
 modal.onclick=e=>{if(e.target===modal)modal.close()};
 modal.onclose=()=>{inside.innerHTML=''};
 $('#watch').onclick=()=>{show('<video controls muted autoplay playsinline poster="hero.webp" src="quiet.mp4" aria-label="Глэмпинг у воды"></video><p class="note">Затишье · Видеозарисовка из визуализаций проекта</p>','media')};
 function gallery(n){
   album=(n+pics.length)%pics.length;let item=pics[album];
   show('<img src="'+item.file+'.webp" alt="'+item.name+'"><div class="photo-nav"><button class="circ" aria-label="Предыдущее фото" id="prev">‹</button><span>'+item.name+' · '+(album+1)+' / '+pics.length+'</span><button class="circ" aria-label="Следующее фото" id="next">›</button></div>','media');
   $('#prev').onclick=()=>gallery(album-1);$('#next').onclick=()=>gallery(album+1)
 }
 $('#photo').onclick=()=>gallery(selected);
 $$('[data-view]').forEach(x=>x.onclick=()=>gallery(+x.dataset.view));
 const guestLabel=x=>x+(x===1?' гость':' гостя');
 function cabinSelect(i){
  selected=i;const a=cabin[i];$('#cabin-name').textContent=a.name;$('#size').textContent=guestLabel(a.max)+' · '+a.size+' м²';
  $('#where').textContent=a.location;$('#photo-main').src=a.file+'.webp';$('#photo-main').alt='Домик «'+a.name+'» в сосновом лесу';
  $('#amenities').innerHTML=a.amenities.map((text,j)=>'<li><svg class="icon" aria-hidden="true"><use href="#'+icons[j]+'"/></svg>'+text+'</li>').join('');
  $('#from').textContent=money(a.price);
  $$('[data-cabins]').forEach(group=>[...group.children].forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i)));
 }
 $$('[data-cabins]').forEach(group=>[...group.children].forEach((btn,i)=>btn.onclick=()=>cabinSelect(i)));cabinSelect(0);
 function addonCost(){return packageIdx>=0?bundles[packageIdx].price:[...add].reduce((sum,i)=>sum+extras[i].price,0)}
 function addonName(){return packageIdx>=0?bundles[packageIdx].name:[...add].map(i=>extras[i].name).join(', ')}
 function updateExtras(){
  $$('.things input').forEach((btn,i)=>btn.checked=add.has(i));
  $$('#packages input').forEach((btn,i)=>btn.checked=i===packageIdx);
  $('#total-extra').textContent=add.size?'К проживанию: '+money(addonCost()):'Без дополнительных услуг';
 }
 $('.things').innerHTML=extras.map((e,i)=>'<article><img src="'+e.file+'.webp" loading="lazy" alt="'+e.name+'"><h4>'+e.name+'</h4><p>'+e.text+'</p><label><input type="checkbox" aria-label="Добавить: '+e.name+'">Добавить <span>'+money(e.price)+'</span></label></article>').join('');
 $('#packages').innerHTML=bundles.map(p=>'<label class="pack"><input type="checkbox" aria-label="'+p.name+'"><span><b>'+p.name+' · '+money(p.price)+'</b><small>'+p.items.map(j=>extras[j].name).join(' + ')+'</small></span></label>').join('');
 $$('.things input').forEach((btn,i)=>btn.onchange=()=>{packageIdx=-1;if(btn.checked)add.add(i);else add.delete(i);updateExtras()});
 $$('#packages input').forEach((btn,i)=>btn.onchange=()=>{packageIdx=btn.checked?i:-1;add=new Set(btn.checked?bundles[i].items:[]);updateExtras()});
 /* Calendar dates are civil days in Moscow. Do not mix browser-local hours into availability. */
 const DAY=86400000;
 const dateParts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,+x.value]));
 const today=Date.UTC(dateParts.year,dateParts.month-1,dateParts.day)/DAY,start=today+1,last=start+190;
 const stamp=d=>new Date(d*DAY);
 const initial=d=>Date.UTC(stamp(d).getUTCFullYear(),stamp(d).getUTCMonth(),1)/DAY;
 const moveMonth=(m,step)=>Date.UTC(stamp(m).getUTCFullYear(),stamp(m).getUTCMonth()+step,1)/DAY;
 const dateLabel=(d,long=false)=>new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',day:'numeric',month:long?'long':'short'}).format(stamp(d)).replace('.','');
 const nights=n=>n+(n===1?' ночь':n<5?' ночи':' ночей');
 const taken=[];
 const vacant=(idx,d)=>{const a=(d+13*idx)%17,b=(d+7*idx)%29;return a!==3&&a!==4&&b!==1&&!taken.some(r=>r.idx===idx&&d>=r.a&&d<r.b)};
 const rates=(idx,a,b)=>{let price=0;for(let i=a;i<b;i++){const dow=stamp(i).getUTCDay();price+=cabin[idx].price+([5,6].includes(dow)?1200:0)}return price};
 function options(a,b,k=-1){
  if(!a||!b||a<start||b>last||a>=b||b-a>14)return [];
  return cabin.map((_,i)=>i).filter(i=>{if((k!==-1&&k!==i)||guests>cabin[i].max)return false;for(let d=a;d<b;d++)if(!vacant(i,d))return false;return true});
 }
 function refresh(){ $('#howmany').textContent=guestLabel(guests);$('#arrive').textContent=from?dateLabel(from):'Заезд';$('#leave').textContent=to?dateLabel(to):'Выезд' }
 function guestDialog(done){
  let x=guests;
  const draw=()=>{show('<h3>Сколько гостей?</h3><div class="guest-count"><button class="circ" id="dec" aria-label="Убрать гостя" '+(x<=1?'disabled':'')+'>−</button><strong>'+guestLabel(x)+'</strong><button class="circ" id="inc" aria-label="Добавить гостя" '+(x>=4?'disabled':'')+'>+</button></div><p class="note">В одном домике могут разместиться от одного до четырёх гостей.</p><div class="dialog-controls"><button class="subtle" id="cancel">Отмена</button><button class="button" id="go">Готово</button></div>');
   $('#dec').onclick=()=>{x--;draw()};$('#inc').onclick=()=>{x++;draw()};
   $('#cancel').onclick=()=>done();$('#go').onclick=()=>{guests=x;refresh();done()};
  };draw()
 }
 $('#guests').onclick=()=>guestDialog(()=>modal.close());
 const small=()=>matchMedia('(max-width:680px)').matches;
 function calendar(focus=-1){
  prefer=focus;
  let a=from,b=to,cursor=initial(a||start),message='';
  function month(m){
   const label=new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',month:'long',year:'numeric'}).format(stamp(m)).replace(' г.','');
   let html='<div class="month"><h4>'+label[0].toUpperCase()+label.slice(1)+'</h4><div class="days">'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(n=>'<span>'+n+'</span>').join('')+'<i></i>'.repeat((stamp(m).getUTCDay()+6)%7);
   for(let d=m;d<moveMonth(m,1);d++){
    const inBounds=d>=start&&d<=last,canStart=options(d,d+1,prefer).length>0;
    const ending=a&&!b&&d>a,canEnd=ending&&options(a,d,prefer).length>0;
    const allowed=inBounds&&(ending?canEnd:canStart);
    let cl=d===a||d===b?'chosen':a&&b&&d>a&&d<b?'range':inBounds&&!allowed?'busy':'';
    html+='<button type="button" class="'+cl+'" data-day="'+d+'" aria-label="'+dateLabel(d,true)+(d===a?', заезд':d===b?', выезд':!allowed?', недоступно':'')+'" '+(allowed?'':'disabled')+'>'+(1+d-m)+'</button>';
   }return html+'</div></div>'
  }
  function draw(still=false){
   const capacity=prefer>=0&&guests>cabin[prefer].max,valid=options(a,b,prefer).length>0;
   if(capacity)message='В этом домике до '+cabin[prefer].max+' гостей. Выберите другой домик или измените число гостей.';
   const endText=!a?'Выберите заезд':!b?'Выберите выезд':dateLabel(a)+' — '+dateLabel(b)+', '+nights(b-a);
   show('<h3>Выберите даты</h3><div class="cal-head"><button class="circ" id="backmonth" aria-label="Предыдущий месяц" '+(cursor<=initial(start)?'disabled':'')+'>‹</button><label><select aria-label="Домик" id="which"><option value="-1">Любой домик</option>'+cabin.map((c,i)=>'<option value="'+i+'" '+(prefer===i?'selected':'')+'>'+c.name+' · до '+c.max+' гостей</option>').join('')+'</select></label><button class="circ" id="nextmonth" aria-label="Следующий месяц" '+(cursor>=initial(last)?'disabled':'')+'>›</button></div><div class="months">'+month(cursor)+month(moveMonth(cursor,1))+'</div><p class="note">Демокалендарь · Зачёркнутые даты недоступны. От 1 до 14 ночей. В пятницу и субботу +1 200 ₽ за ночь.</p><button class="subtle" id="changeguests">'+guestLabel(guests)+'</button> · <button class="subtle" id="clear">Сбросить даты</button>'+(message?'<p role="status" class="warning">'+message+'</p>':'')+'<div class="dialog-controls"><span>'+endText+'</span><button class="button" id="continue" '+(valid?'':'disabled')+'>Найти домик</button></div>','calendar',still);
   $('#which').onchange=e=>{prefer=+e.target.value;message='';if(!options(a,b||a+1,prefer).length)a=b=null;draw(true)};
   $('#backmonth').onclick=()=>{cursor=moveMonth(cursor,-1);draw(true)};$('#nextmonth').onclick=()=>{cursor=moveMonth(cursor,1);draw(true)};
   $('#changeguests').onclick=()=>guestDialog(()=>{message='';if(!options(a,b||a+1,prefer).length)a=b=null;draw()});
   $('#clear').onclick=()=>{a=null;b=null;message='';draw(true)};
   $$('[data-day]').forEach(btn=>btn.onclick=()=>{
    const d=+btn.dataset.day;message='';if(!a||b||d<=a){a=d;b=null}else{b=d}
    if(a&&!b&&small()&&moveMonth(cursor,1)===a+1)cursor=moveMonth(cursor,1);
    draw(true);
    const remain=$('[data-day="'+d+'"]');if(remain&&!remain.disabled)remain.focus({preventScroll:true});
   });
   $('#continue').onclick=()=>{from=a;to=b;refresh();results(prefer)}
  }
  draw()
 }
 $$('[data-book]').forEach(btn=>btn.onclick=()=>calendar());
 $('#pick-cabin').onclick=()=>calendar(selected);
 $('#find').onclick=()=>{if(from&&to)results(-1);else calendar()};


 function summary(){return dateLabel(from,true)+' — '+dateLabel(to,true)+' · '+nights(to-from)+' · '+guestLabel(guests)}
 function results(focus=-1){
  prefer=focus;
  const ids=options(from,to,prefer);
  show('<h3>'+(ids.length?'Свободные домики':'Нет свободных домиков')+'</h3><p>'+summary()+'</p>'+
   ids.map(i=>'<button class="list-option" data-house="'+i+'"><img src="'+cabin[i].file+'.webp" alt=""><span><b>'+cabin[i].name+'</b><span>'+money(rates(i,from,to)+addonCost())+' за весь отдых</span></span></button>').join('')+
   (ids.length?'<p class="note">Выберите домик, чтобы проверить расчёт. '+(add.size?'Услуги уже включены в итог.':'Без дополнительных услуг.')+'</p>':'<p>Попробуйте другие даты или другое число гостей.</p>')+
   '<div class="dialog-controls"><button class="subtle" id="change-dates">Другие даты</button><button class="subtle" id="change-guests">Изменить гостей</button></div>');
  $$('[data-house]').forEach(x=>x.onclick=()=>checkout(+x.dataset.house));
  $('#change-dates').onclick=()=>calendar(prefer);
  $('#change-guests').onclick=()=>guestDialog(()=>results(prefer))
 }
 function checkout(idx){
  if(!options(from,to,idx).length){results(-1);return}
  cabinSelect(idx);
  const c=cabin[idx],amount=rates(idx,from,to),total=amount+addonCost();
  show('<h3>Домик «'+c.name+'»</h3><p>'+summary()+'</p><div class="bill"><span>Проживание</span><span>'+money(amount)+'</span></div>'+
   (add.size?'<div class="bill"><span>'+addonName()+'</span><span>'+money(addonCost())+'</span></div>':'')+
   '<div class="bill"><h4>К оплате</h4><h4>'+money(total)+'</h4></div><p class="notice">Демооплата. Платёж не отправится в банк, реальное бронирование не создаётся. Реквизиты не нужны.</p>'+
   (add.has(2)?'<p class="note">Каноэ доступно с мая по сентябрь. В остальное время вместо него предлагаем прогулку с проводником за ту же цену.</p>':'')+
   '<label class="pay-label"><input type="radio" name="payment" value="Карта" checked>Тестовая карта</label><label class="pay-label"><input type="radio" name="payment" value="СБП">СБП · деморежим</label>'+
   '<p><button class="subtle" id="change-extra">Изменить услуги</button></p><div class="dialog-controls"><button class="subtle" id="back">Назад</button><button class="button" id="pay">Оплатить в деморежиме</button></div>');
  $('#change-extra').onclick=()=>{modal.close();$('#activities').scrollIntoView()};
  $('#back').onclick=()=>results(prefer);
  $('#pay').onclick=()=>{
   const pay=$('input[name=payment]:checked').value,details=summary(),booking={idx,a:from,b:to};taken.push(booking);
   from=to=null;refresh();packageIdx=-1;add.clear();updateExtras();
   show('<h3>Демобронь готова</h3><p>'+c.name+' · '+details+'</p><div class="bill"><span>'+pay+' · демо</span><span>'+money(total)+'</span></div><p class="notice">Деньги не списаны. Выбранные даты заняты только в этой вкладке до перезагрузки страницы.</p><div class="dialog-controls"><button class="subtle" id="undo">Отменить демобронь</button><button class="button" id="finish">Готово</button></div>');
   $('#finish').onclick=()=>modal.close();
   $('#undo').onclick=()=>{taken.splice(taken.indexOf(booking),1);show('<h3>Даты снова свободны</h3><p>Демонстрационная бронь отменена.</p><button class="button" id="again">Выбрать даты</button>');$('#again').onclick=()=>calendar(idx)}
  }
 }
})();

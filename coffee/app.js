import {$,rub,num,modal,download,read,save} from '../assets/ui.js'
import {coffees,quote} from './core.js'
const fields=['cups','days','grams'], state=read('coffee',[0,120,28,18])
if($('#pick')){$('#pick').onclick=()=>{
 modal('Что чаще заказывают?', ['Капучино и флэт уайт','Фильтр и чёрный кофе','Эспрессо и американо'].map((t,i)=>'<button class="choice" data-i="'+i+'">'+t+'</button>').join(''))
 document.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{location.href=['brazil','ethiopia','colombia'][b.dataset.i]+'.html'})
}
}
if($('#lots')){
const preset=new URLSearchParams(location.search).get('lot')
if(['0','1','2'].includes(preset))state[0]=Number(preset)
let q
$('#lots').innerHTML=coffees.map(([name,taste,price],i)=>`<label><input type="radio" name="lot" value="${i}" ${i===state[0]?'checked':''}><span class="origin">${name}</span><b>${rub(price)}/кг</b><small>${taste}</small></label>`).join('')
fields.forEach((s,i)=>$('#'+s).value=state[i+1])
function render(){
 const id=Number($(':checked')?.value??0),args=[id,...fields.map(s=>Number($('#'+s).value))]
 $('#flavour').textContent=coffees[id][3]
 try{
  q=quote(...args);save('coffee',args);if(location.search)history.replaceState(null,'',location.pathname)
  $('#result').innerHTML='За весь период<b>'+rub(q.total)+'</b>'+q.name+' · '+q.kg+' кг · '+(q.discount?'−'+q.discount+'%':'базовая цена')
  $('#schedule').textContent='По неделям, кг  /  '+q.batches.join('  ·  ')+'     /     Доставка '+(q.delivery?rub(q.delivery):'включена')
  $('#offer').disabled=false
 }catch(e){$('#result').textContent=e.message;$('#schedule').textContent='Проверьте параметры';$('#offer').disabled=true}
}
$('main').oninput=render;render()
function rules(){modal('Поставки по Москве','<p>Планируем отгрузки раз в неделю с первого рабочего дня. Если зерна мало, объединяем партии до минимальных 5 кг.</p><p>Округляем расход вверх до килограмма. От 40 кг скидка 5%, от 80 кг — 10%. Округляем стоимость зерна до рубля.</p><p>До 20 кг доставка за весь период стоит 900 ₽, от 20 кг включена. Даты и остатки в демо не бронируются.</p><button class="primary" id="go">К расчёту</button>');$('#go').onclick=()=>{$('dialog').close();location.hash='calc'}}
$('#rules').onclick=rules
$('#offer').onclick=()=>{
 const lines=['Гуща · Москва · Тестовое предложение',q.name+' / '+rub(q.price)+' за кг',q.cups+' чашек × '+q.days+' дн. × '+q.grams+' г = '+num(q.required)+' кг','К поставке '+q.kg+' кг, скидка '+q.discount+'%','Зерно '+rub(q.cost)+' · Доставка '+rub(q.delivery),'Итого '+rub(q.total),'Затраты на зерно с доставкой на чашку ≈ '+num(Math.round(q.total*100/q.cups/q.days)/100)+' ₽',...q.batches.map((n,i)=>'Неделя '+(i+1)+' — '+n+' кг'),'Демо. Условные цены. Заявка не отправляется.']
 modal('Предложение',lines.map(l=>'<p>'+l+'</p>').join('')+'<button class="primary" id="get">Скачать расчёт · TXT</button><button class="primary" id="print">Печать / PDF</button>')
 $('#print').onclick=()=>window.print()
 $('#get').onclick=()=>download('gusha.txt',lines.join('\n'))
}

}
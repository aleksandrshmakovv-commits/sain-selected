import {parse,plan,check,csv,example} from './core.js'
import {$,rub,num,modal,esc,download,save,read} from '../assets/ui.js'
let data=example,rows=[],budget,horizon,dirty=false,order
const body=$('tbody')
function recalc(source=data){
 try{
  const b=Number($('#budget').value),h=Number($('#horizon').value)
  rows=plan(parse(source),h,b)
  data=source;budget=b;horizon=h;dirty=false
  rows.forEach(r=>r.auto=r.qty)
  body.innerHTML=rows.map((r,i)=>`<tr>
   <td><input type="checkbox" aria-label="Выбрать ${r.sku}" ${r.qty?'checked':''}></td><td><button>${r.sku}</button></td><td>${esc(r.name)}</td>
   <td data-label="Остаток, шт."><span class="bar ${r.days<=r.lead+2?'low':''}" style="--p:${Math.min(100,r.stock/(r.target||1)*100)}%"></span>${r.stock}</td>
   <td data-label="Дней запаса" class="${r.days<r.lead?'low':''}">${isFinite(r.days)?Math.floor(r.days):'∞'}</td>
   <td data-label="Нужно, шт.">${r.need}</td><td data-label="В заказ, шт."><input type="number" value="${r.qty}" min="0" step="${r.pack}" aria-label="Количество ${r.sku}"></td>
   <td data-label="Сумма, ₽"></td></tr>`).join('')
  rows.forEach((r,i)=>{
   const tr=body.rows[i],box=tr.querySelector('[type=checkbox]'),input=tr.querySelector('[type=number]')
   tr.querySelector('button').onclick=()=>modal(r.sku+' / '+r.name,`<p>Средний расход ${r.daily} шт. в день. Срок поставки ${r.lead} дн. + горизонт ${horizon} дн. = целевой запас ${r.target} шт.</p><p>На складе ${r.stock} шт. После округления вверх до упаковки по ${r.pack} шт. нужно ${r.need} шт. Цена ${rub(r.price)} за единицу.</p><p>С учётом бюджета предложено ${r.auto} шт. В заказе ${r.qty||0} шт.</p>${r.days<r.lead?'<p class="low">Запас закончится до поставки. Проверьте возможность срочной доставки.</p>':''}`)
   input.oninput=()=>{r.qty=input.value===''?NaN:Number(input.value);box.checked=r.qty>0;update()}
   box.onchange=()=>{input.value=box.checked?r.auto||r.need||r.pack:0;input.oninput()}
  })
  update()
  return true
 }catch(e){if($('dialog').open&&$('#error'))$('#error').textContent=e.message;else error(e.message);return false}
}
function error(msg){$('#total').textContent=msg;$('#total').className='err';$('#review').disabled=true}
function update(){
 const count=rows.filter(r=>r.qty>0).length
 $('#all').checked=count===rows.length;$('#all').indeterminate=count>0&&count<rows.length
 rows.forEach((r,i)=>{body.rows[i].cells[7].textContent=Number.isFinite(r.qty)&&r.qty>=0?num(r.price*r.qty):'—'})
 $('#count').textContent='Выбрано '+count+' из '+rows.length
 $('#stats').textContent='Риск до поставки · '+rows.filter(r=>r.days<r.lead).length+'   /   Ниже потребности · '+rows.filter(r=>r.need>r.qty).length
 if(dirty)return error('Параметры изменены. Пересчитайте заказ.')
 try{
  const {total}=check(rows,budget)
  $('#total').textContent=rub(total);$('#total').className='';$('#review').disabled=false
 }catch(e){error(e.message)}
}
$('#all').onchange=()=>{
 const on=$('#all').checked
 rows.forEach((r,i)=>{const box=body.rows[i].querySelector('input');if(box.checked!==on){box.checked=on;box.onchange()}})
}
$('#calc').oninput=()=>{dirty=true;update()}
$('#calc').onsubmit=e=>{e.preventDefault();recalc()}
$('#math').onclick=()=>modal('Правила пополнения','<p>К среднему спросу за горизонт добавляем расход за время доставки. Вычитаем остаток, округляем вверх до целой упаковки.</p><p>Бюджет получают первыми товары с наименьшим запасом дней за вычетом срока поставки. При равенстве сортируем по SKU. Оранжевый индикатор означает запас до двух дней сверх срока поставки или меньше.</p><p>Измените количество вручную или снимите флажок. Пересчёт заменит правки рекомендациями. Импорт живёт до перезагрузки, история остаётся в этом браузере.</p>')
$('#import').onclick=()=>{
 modal('Импорт остатков','<p>Только тестовые данные, UTF-8, до 100 строк и 64 КБ. Импорт заменит текущий расчёт.</p><p><small>SKU, название, остаток (0–1 млн), расход в день (0–10 000), срок в днях (0–90), упаковка (1–10 000), цена в ₽ (1–100 000). Только целые числа.</small></p><input type="file" id="file" accept=".csv,text/csv" aria-label="Выберите файл CSV"><p><button id="sample">Скачать пример CSV</button></p><textarea id="source" rows="7" maxlength="65536" aria-label="Данные CSV"></textarea><p id="error" role="alert"></p><div class="row"><button id="apply" class="primary">Применить</button><button id="reset">Вернуть пример</button></div>')
 const source=$('#source');source.value=data
 $('#sample').onclick=()=>download('example.csv',example,'text/csv')
 $('#reset').onclick=()=>source.value=example
 $('#file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  try{if(f.size>65536)throw Error();source.value=await f.text();$('#error').textContent=''}catch{$('#error').textContent='Файл недоступен или больше 64 КБ.'}
 }
 $('#apply').onclick=()=>{if(recalc(source.value))$('dialog').close()}
}
$('#review').onclick=()=>{
 const {total,count}=check(rows,budget)
 order={time:new Date().toLocaleString('ru-RU'),csv:csv(rows),total,count,budget,horizon}
 modal('Проверка заказа','<p>'+count+' поз. · '+rub(total)+' из '+rub(budget)+'</p><p class="low">'+$('#stats').textContent+'</p>'+rows.filter(r=>r.qty).map(r=>'<article>'+esc(r.name)+' · '+r.qty+' × '+rub(r.price)+' = '+rub(r.qty*r.price)+'</article>').join('')+'<p>Сохранится только в этом браузере. Поставщикам ничего не отправляется.</p><button class="primary" id="confirm">Подтвердить и сохранить</button>')
 $('#confirm').onclick=()=>{
  const ok=save('orders',[order,...read('orders',[])].slice(0,12))
  modal(ok?'Заказ в истории':'Хранилище недоступно','<p>Итого '+rub(total)+'. Можно скачать копию для проверки.</p><button class="primary" id="get">Скачать CSV</button>')
  $('#get').onclick=()=>download('order.csv',order.csv,'text/csv')
 }
}
$('#log').onclick=()=>{
 const list=read('orders',[])
 modal('История',list.length?'<p>Последние 12 заказов на этом устройстве.</p>'+list.map((r,i)=>'<article>'+esc(r.time)+' · '+r.count+' поз. · '+rub(r.total)+'<br><button class="primary" data-n="'+i+'">Скачать CSV</button></article>').join('')+'<button id="clear">Очистить историю</button>':'<p>Нет подтверждённых заказов.</p>')
 document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>download('order.csv',list[b.dataset.n].csv,'text/csv'))
 if(list.length)$('#clear').onclick=()=>{if(confirm('Очистить заказы на этом устройстве?')&&save('orders',[]))$('#log').click()}
}
recalc()

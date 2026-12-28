import {kb,analyse,draft} from './core.js'
import {$,esc,modal,save,read,download} from '../assets/ui.js'
const samples=[
 ['Запрос доступа к проекту','Добрый день! У сотрудника нет доступа к проекту «Орбита». Проверьте права, пожалуйста. Как добавить его в команду?'],
 ['Повторная оплата','Деньги за подписку списали дважды. Где получить счет и акт?'],
 ['Сбой синхронизации','У всех пользователей перестала работать синхронизация с CRM через API.'],
 ['Незнакомый запрос','Хотите выступить на конференции в Москве?']
]
const out=$('#output'),input=$('#message')
$('#examples').innerHTML=samples.map(([label],i)=>'<button data-index="'+i+'">'+label+'</button>').join('')
function example(i){input.value=samples[i][1];render()}
$('#examples').onclick=e=>{if(e.target.dataset.index)example(Number(e.target.dataset.index))}
input.oninput=()=>{out.innerHTML='<h2>Текст изменён</h2><p>Нажмите «Разобрать», чтобы обновить маршрут и черновик.</p>'}
function render(){
 let result
 try{result=analyse(input.value)}catch(e){out.textContent=e.message;return}
 const {scores,id,urgent,why}=result
 out.innerHTML=`<h2>Результат разбора</h2>
 <div id="scores"><strong>Тема</strong><strong>Сходство</strong><span></span>${scores.map(s=>'<div>'+kb[s.id].name+'</div><div class="track"><i style="width:'+100*s.score+'%"></i></div><span>'+Math.round(100*s.score)+'%</span>').join('')}</div>
 <div class="route"><label><b>Категория заявки</b><select id="category"><option value="-1">Вручную</option>${kb.map((a,i)=>'<option value="'+i+'">'+a.name+'</option>').join('')}</select></label>
 <div><b id="team"></b><button id="article"></button></div></div>
 <details><summary>${why} · Ход разбора</summary><p>Ближайшие категории по косинусному сходству. Проценты отражают сходство текстов, а не вероятность правильного ответа.</p>${scores.map(s=>'<p>'+kb[s.id].name+' / '+esc(s.hits.join(', ')||'нет совпадений')+'</p>').join('')}<p>Порог 14%, отрыв от второй темы 8 п. п. При второй теме от 19% или признаках инцидента решает дежурный. Изменение категории заменит шаблон ответа.</p></details>
 <label><strong>Черновик ответа</strong><textarea id="draft" rows="4" maxlength="2000"></textarea></label>
 <button class="primary" id="approve"></button>`
 const select=$('#category'),reply=$('#draft'),approve=$('#approve')
 select.value=id;select.disabled=urgent
 function route(){
  const item=kb[select.value]
  $('#team').textContent=item?item.team:urgent?'Срочно · Дежурный инженер':'Первая линия'
  $('#article').textContent=item?'№ 10'+select.value+' · '+item.title:'Ручная проверка'
  $('#article').onclick=()=>modal(item?.title||'Ручная проверка','<p>'+(item?.rule||'Не обещайте сроки. Передайте контекст дежурному для проверки причины и масштаба.')+'</p>')
  reply.value=draft(select.value)
  approve.textContent=item?'Утвердить ответ':'Сохранить для проверки'
  approve.disabled=false
 }
 route();select.onchange=route
 reply.oninput=()=>{approve.disabled=!reply.value.trim();approve.textContent=kb[select.value]?'Утвердить ответ':'Сохранить для проверки'}
 approve.onclick=()=>{
  const entry={time:new Date().toLocaleString('ru-RU'),message:input.value,model:kb[id]?.name||why,decision:kb[select.value]?.name||'На проверку',team:$('#team').textContent,reply:reply.value}
  const ok=save('tickets',[entry,...read('tickets',[])].slice(0,20))
  approve.textContent=ok?'В журнале · Без отправки':'Хранилище недоступно';approve.disabled=ok
 }
}
$('#run').onclick=()=>{render();out.focus();out.scrollIntoView({block:'nearest'})}
$('#model').onclick=()=>modal('Локальная модель','<p>Классификатор обучается на 40 синтетических фразах при открытии страницы. Сравнивает признаки TF-IDF с центрами четырёх категорий, затем применяет правила эскалации.</p><p>Справочник и шаблоны находятся в браузере. Здесь нет генеративной модели или подключения к службе поддержки.</p>')
$('#log').onclick=()=>{
 const items=read('tickets',[])
 modal('Журнал',items.length?'<p>Последние 20 решений в этом браузере.</p><button class="primary" id="export">Скачать JSON</button> '+items.map(e=>'<article><small>'+esc(e.time)+'</small><h3>'+esc(e.decision)+' · '+esc(e.team)+'</h3><p>'+esc(e.message)+'</p><p>'+esc(e.reply)+'</p><small>Модель / '+esc(e.model)+'</small></article>').join('')+'<button id="clear">Очистить журнал</button>':'<p>Пока нет сохранённых решений.</p>')
 if(items.length){
  $('#export').onclick=()=>download('tickets.json',JSON.stringify(items,null,2),'application/json')
  $('#clear').onclick=()=>{if(confirm('Удалить локальную историю?')&&save('tickets',[]))$('#log').click()}
 }
}
example(0)

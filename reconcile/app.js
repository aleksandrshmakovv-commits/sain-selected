import {roles,num,rub,signed,number,scalar,lineText,reconcile,letter} from './engine.js';
import {buildCase,fixtures,filenames,csv,asMatrix} from './samples.js';
import {readDocument} from './reader.js';

const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const escape=v=>String(v??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
const paths={
 plus:'M12 3v18M3 12h18',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',up:'M5 19 19 5M6 5h13v13',
 export:'M12 16V3m-5 5 5-5 5 5M3 13v7q0 1 1 1h16q1 0 1-1v-7',
 download:'M12 3v13m-5-5 5 5 5-5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
 doc:'M5 1h9l6 6v14q0 2-2 2H5q-2 0-2-2V3q0-2 2-2ZM14 1v6h6M7.5 12h8M7.5 16h8',
 shield:'M12 2 3.5 5v6c0 5 3.5 9 8.5 11 5-2 8.5-6 8.5-11V5zM8 12l3 3 5-6',
 mail:'M3 4h18q1 0 1 1v14q0 1-1 1H3q-1 0-1-1V5q0-1 1-1Zm-1 2 10 7L22 6',
 close:'M5 5 19 19M5 19 19 5',copy:'M5 16H3V3h13v2M8 8h13v13H8Z',
 pen:'m4 15 11-11q2-2 4 0l1 1q2 2 0 4L9 20l-7 2zM14 5l5 5M4 15l5 5',
 link:'M8 12h8M9 8H6a4 4 0 0 0 0 8h3m6 0h3a4 4 0 0 0 0-8h-3',
 question:'M9 9a3 3 0 1 1 4.2 2.8c-1 .4-1.2 1-1.2 2.2M12 17v.15',
 info:'M12 11v5M12 7.5v.1',err:'M12 7v6M12 16.8v.1',ok:'m6.8 12.3 3.4 3.3 7-7.3',
 undo:'M3 5v6h6m-6 0 3-3a8 8 0 1 1-1 10', tick:'m4 12 5 5L20 6',
};
const icon=(name,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='doc'?1.5:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(['ok','err','info','question'].includes(name)?'<circle cx="12" cy="12" r="10.25"/>':'')+'<path d="'+paths[name]+'"/></svg>';
$$('[data-icon]').forEach(s=>s.className?s.innerHTML=icon(s.dataset.icon):s.outerHTML=icon(s.dataset.icon));
const narrow=matchMedia('(max-width: 930px)'),dialog=$('#modal');
let group,manual,adjusted,res,focus,filter,example,toastTimer,staging=null;
const alert=(s)=>{const a=$('#notice');a.textContent=s;a.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>a.classList.remove('show'),3500)};
const count=(n,a='строка',b='строки',c='строк')=>num(n)+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:[2,3,4].includes(n%10)?b:c);
const sku=r=>r?.sku?'SKU '+escape(r.sku):'Без артикула';
const standing=x=>x.unknown?'warn':x.problem?'bad':'good';
const symbol=(x,size=21)=>'<span class="'+standing(x)+'">'+icon(x.unknown?'question':x.problem?'err':'ok',size)+'</span>';
function menu(open=false){$('#examples').hidden=!open;$('#toggle').setAttribute('aria-expanded',open)}
function start(data,n=-1){
 group=data;example=n;
 manual=[null,new Map(),new Map()];adjusted=new Map();
 filter='all';res=reconcile(group.docs,manual,adjusted);
 focus=res.rows.find(x=>x.problem)?.i??0;
 $('#title').textContent=group.title;
 $('#meta').textContent=group.meta;
 $('#examples').innerHTML=fixtures.map((v,k)=>'<button data-act="example" data-n="'+k+'"><span><strong>№ '+v.id+'</strong><small>'+v.desc+'</small></span>'+(k===n?icon('tick'):'')+'</button>').join('');
 $('#files').innerHTML=group.docs.map((d,k)=>'<button data-act="source" data-d="'+k+'">'+icon('doc',34)+'<span><strong>'+roles[k]+'</strong><small>'+escape(d.name)+'</small></span>'+icon('up',20)+'</button>').join('');
 menu();draw();
}
function difference(x){
 return x.unknown?'?':x.delta?signed(x.delta):x.billDiff?'Счёт':x.priceDiff?'Цена':'0';
}
function row(x,active){
 const state=standing(x);
 return '<button class="item grid'+(active?' active':'')+'" data-act="select" data-i="'+x.i+'" aria-pressed="'+active+'"><span class="phone">'+icon(active?'down':'right',18)+'</span>'+
 '<span class="name">'+escape(x.a.name)+'<small>'+sku(x.a)+'</small></span>'+
 [x.o,x.b,x.r].map((v,d)=>'<span class="desk" aria-label="'+roles[d]+'">'+(v===null?'—':num(v))+(d===2&&x.choices[d]&&adjusted.has(x.choices[d].j)?'<sup>*</sup>':'')+'</span>').join('')+
 '<span class="diff '+(x.problem?state:'')+'">'+difference(x)+'<span class="phone">'+(x.delta?'&nbsp;шт.':'')+'</span></span>'+symbol(x)+'</button>';
}
function draw(){
 const all=res.rows,issues=all.filter(x=>x.problem&&!x.unknown),review=all.filter(x=>x.unknown);
 const current=filter==='all'?all:filter==='issue'?issues:review;
 const tabs=[['all','Все',all.length],['issue','Расхождения',issues.length]];
 if(review.length||filter==='review')tabs.push(['review','Проверить',review.length]);
 const focused=all[focus];
 const free=[1,2].filter(d=>res.refs[d].free.length);
 const sub=free.length?'<div class="extra">'+icon('question',18)+'<div>Без пары в заказе: '+free.map(d=>'<button class="text" data-act="source" data-d="'+d+'" data-free="1">'+roles[d]+' ('+res.refs[d].free.length+')</button>').join(', ')+'.</div></div>':'';
 let work='<div class="board"><section class="card ledger"><div class="legend"><h2>Сопоставление</h2><div class="filters">'+tabs.map(([id,s,n])=>'<button data-act="tab" data-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+s+'<span>'+n+'</span></button>').join('')+'</div></div>'+sub+
 '<div class="grid columns desk"><span>Наименование</span><span>Заказ</span><span>Счёт</span><span>Принято</span><span>Разница</span><span></span></div>';
 if(!current.length)work+='<div class="empty">'+icon('ok',36)+'<strong>Нет подтверждённых расхождений</strong><button class="text" data-act="tab" data-filter="all">Показать все позиции</button></div>';
 else work+='<div class="rows">'+current.map(x=>row(x,x.i===focus)+(narrow.matches&&x.i===focus?inspector(x):'')).join('')+'</div>';
 if(adjusted.size)work+='<p class="footnote">* Количество изменено при сверке. Исходный файл не изменён.</p>';
 work+='</section>'+(!narrow.matches&&focused&&current.length?inspector(focused):'')+'</div>';
 const live=$('#qty');
 if(live&&live===document.activeElement&&live.isConnected){
  // Keep the focused native input in place, including its cursor and mobile keyboard.
  const next=document.createElement('template');next.innerHTML=work;
  const old=$('.inspector'),fresh=$('.inspector',next.content),row=$('.item.active');
  const sameRow=row&&row.dataset.i===String(focus)&&$('.item').length===$('.item',next.content).length;
  if(old&&fresh&&sameRow&&$('#qty',fresh)){
   const current=old.querySelector('.sources'),target=fresh.querySelector('.sources');
   while(current.previousElementSibling)current.previousElementSibling.remove();
   while(current.nextElementSibling)current.nextElementSibling.remove();
   old.prepend(...[...fresh.children].slice(0,[...fresh.children].indexOf(target)));
   old.append(...[...fresh.children].slice(1));
   [...current.children].filter(c=>!c.classList.contains('origin')).forEach(c=>c.remove());
   current.append(...[...target.children].filter(c=>!c.classList.contains('origin')));
   live.style.setProperty('--digits',Math.max(3,live.value.length));
   row.replaceWith($('.item.active',next.content));
   $('.filters').replaceWith($('.filters',next.content));
   const note=$('.footnote',next.content);$('.footnote')?.remove();
   if(note)$('.ledger').append(note);
   return;
  }
 }
 $('#work').innerHTML=work;
}
function sourceLine(x,k){
 const v=x.vals[k],ref=x.choices[k]?.j;
 const btn='<button class="source" data-act="'+(v?'source':'match')+'" data-d="'+k+'" data-j="'+ref+'" title="'+escape(v?v.ref:'Выбрать соответствие')+'">'+icon('doc',18)+roles[k]+'</button>';
 const info=!v?'<button class="text" data-act="match">Выбрать строку</button>':k===2?
 '<div class="adjust"><input type="number" step="1" min="0" max="'+Math.min(10000000,Math.floor(10000000/v.pack))+'" id="qty" value="'+v.qty+'" inputmode="numeric" aria-label="Принято, '+v.unit+'" style="--digits:'+Math.max(3,String(v.qty).length)+'"><span>'+v.unit+(v.pack>1?' × '+num(v.pack):'')+'</span><button data-act="edit" aria-label="Исправить количество">'+icon('pen',17)+'</button></div>':
 '<button data-act="source" data-d="'+k+'" data-j="'+ref+'" class="inline" title="'+escape(v.ref)+'">'+lineText(v)+'</button>';
 return '<div class="origin">'+btn+info+'</div>';
}
function inspector(x){
 const fixed=x.choices[2]&&adjusted.has(x.choices[2].j);
 const hand=x.choices.some(v=>v?.kind==='Вручную');
 const needs=res.rows.some(v=>v.problem&&!v.unknown);
 const learned=x.choices.find(v=>v?.kind==='Модель');
 const reason=x.unknown?'Проверить соответствие':hand?'Связано вручную':x.choices.slice(1).every(v=>v.kind==='Артикул')?'Связано по артикулу':learned?'Модель: '+Math.round(learned.score*100)+'/100':'Связано по названию';
 return '<aside class="card inspector">'+
 '<div class="desk"><h2>'+escape(x.a.name)+'</h2><p class="sku">'+sku(x.a)+'</p></div>'+
 '<div class="status '+standing(x)+'" aria-live="polite">'+symbol(x,28)+escape(narrow.matches&&x.delta?num(x.r)+' из '+num(x.o)+' шт.':x.title)+'</div><p class="note">'+escape(x.note)+'</p>'+
 '<div class="sources">'+roles.map((_,k)=>sourceLine(x,k)).join('')+
 (fixed?'<button class="text restore" data-act="undo">'+icon('undo',15)+'Вернуть '+lineText(group.docs[2].rows[x.choices[2].j])+'</button>':'')+
 '<button data-act="match" class="match '+(x.unknown?'primary':'text')+'">'+icon('link',18)+reason+icon('right',15)+'</button></div>'+
 (x.problem&&!x.unknown?'<div class="money"><span>К уточнению</span><strong>'+rub(x.cost)+'</strong></div><p class="calc">'+(x.cost!==null?num(Math.abs(x.delta))+' шт. × '+rub(x.rate)+' за штуку':x.billDiff||x.priceDiff?'Сумма не рассчитана: проверьте счёт.':'Нет цены за штуку или сумма слишком велика.')+'</p>':'')+
 (needs?'<button class="primary wide" data-act="letter">'+icon('mail')+(x.unknown||!x.problem?'Письмо по расхождениям':'Черновик письма')+'</button>':'')+
 '<p class="privacy">'+icon('info',17)+'Файлы остаются в браузере</p></aside>';
}
function show(title,description,content,wide=false){
 dialog.className=wide?'big':'';
 dialog.innerHTML='<div class="dialogBar"><span class="brand"><img width="27" height="27" alt="" src="./mark.svg">Сверка</span><button class="plain" aria-label="Закрыть" data-act="close">'+icon('close',22)+'</button></div><div class="inside"><h2 id="modalHeading">'+escape(title)+'</h2>'+(description?'<p class="intro">'+escape(description)+'</p>':'')+content+'</div>';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function download(file,name){
 const link=document.createElement('a'),local=typeof file!=='string';
 link.href=local?URL.createObjectURL(file):file;
 link.download=name;document.body.append(link);link.click();link.remove();
 if(local)setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}
const tableFile=matrix=>new Blob([csv(matrix)],{type:'text/csv;charset=utf-8'});
function source(d,j,free=false){
 const doc=group.docs[d],f=res.refs[d]?.free||[];
 const list=doc.rows.map((r,i)=>{
  if(free&&!f.includes(i))return '';
  const owner=d?res.refs[d].out.findIndex(z=>z?.j===i):i;
  const changed=d===2&&adjusted.has(i);
  return '<li id="source'+i+'" class="'+(j===i?'current':'')+'"><div class="docName"><span>'+escape(r.ref)+'</span><span>'+sku(r)+'</span></div><strong>'+escape(r.name)+'</strong><p>'+lineText(r)+(r.pack>1?' = '+num(scalar(r))+' шт.':'')+(r.price!==null?' · '+rub(r.price)+' за шт.':'')+'</p>'+
  (changed?'<p class="warn">В сверке: '+lineText({...r,qty:adjusted.get(i)})+'. Оригинал не изменён.</p>':'')+
  (owner<0?'<p class="warn">Нет пары в заказе</p>':'<button class="text" data-act="jump" data-i="'+owner+'">В таблицу '+icon('right',14)+'</button>')+'</li>';
 }).join('');
 show(roles[d],doc.name+' · '+count(free?f.length:doc.rows.length)+(free?' без пары':''),'<div class="tools"><button data-act="original" data-d="'+d+'">'+icon('download',17)+'Скачать оригинал</button></div><ul class="sourceList">'+list+'</ul>');
 if(j>=0)requestAnimationFrame(()=>$('#source'+j,dialog)?.scrollIntoView({block:'center',behavior:'instant'}));
}
function confidence(x){
 if(!x)return 'Не выбрано';
 if(x.kind==='Вручную')return 'Решение пользователя';
 if(x.kind==='Модель')return 'Оценка модели: '+Math.round(x.score*100)+' из 100';
 return x.kind==='Название'?'Совпало название':'Совпал артикул';
}
function match(){
 const x=res.rows[focus];
 const sections=[1,2].map(d=>{
  const ranks=res.refs[d].ranks[focus],choice=x.choices[d];
  const options=ranks.map(v=>{
   const r=group.docs[d].rows[v.j];
   const taken=res.refs[d].used.has(v.j)&&choice?.j!==v.j;
   const kind=v.kind==='Модель'?'Модель: '+Math.round(v.score*100)+'/100':v.kind;
   return '<option value="'+v.j+'" '+(choice?.j===v.j?'selected ':'')+(taken?'disabled':'')+'>'+escape(r.name)+' · '+lineText(r)+(r.sku?' · '+escape(r.sku):'')+' · '+escape(r.ref)+' · '+kind+(taken?' (занято)':'')+'</option>';
  }).join('');
  return '<div class="field"><label for="pair'+d+'">'+roles[d]+'</label><select id="pair'+d+'" data-d="'+d+'"><option value="-1" '+(choice?'':'selected')+'>Не связывать</option>'+options+'</select><p class="hint" id="pairHint'+d+'"></p></div>';
 }).join('');
 show('Связь строк',x.a.name+' · '+lineText(x.a)+(x.a.sku?' · '+x.a.sku:''),sections+
 '<p class="hint">Проверьте артикулы и фасовку по оригиналам. Оценка модели показывает сходство, а не вероятность. Занятые строки сначала отвяжите от других позиций.</p>'+
 '<div class="tools end"><button class="text" data-act="auto">'+icon('undo',16)+'Автоподбор</button><button class="primary" data-act="confirm">Подтвердить</button></div>');
 [1,2].forEach(d=>showHint(d));
}
function showHint(d){
 const j=+$('#pair'+d).value;
 const choice=res.rows[focus].choices[d],r=group.docs[d].rows[j];
 const info=choice?.j===j?confidence(choice):'Выбрано вручную';
 $('#pairHint'+d).textContent=r?[r.name,r.ref,lineText(r),info].join(' · '):'Пара не выбрана. Сумма не рассчитывается.';
}
function draft(){
 const n=res.rows.filter(x=>x.unknown).length;
 show('Черновик письма',n||res.extra?'Включены только подтверждённые расхождения. Остались строки без пары.':'Проверьте текст перед отправкой. Письмо не отправляется автоматически.',
 '<textarea id="draft" rows="12" aria-label="Текст письма">'+escape(letter(group,res))+'</textarea><p id="copyMessage" role="status"></p><div class="tools end"><button data-act="copy">'+icon('copy',17)+'Скопировать</button><button class="primary" data-act="save">'+icon('download',17)+'Скачать TXT</button></div>');
}
function report(){
 const m=[['Артикул','Наименование','Заказ, шт.','Счёт, шт.','Принято, шт.','Разница, шт.','Цена заказа, ₽/шт.','Цена счёта, ₽/шт.','К уточнению, ₽','Результат','Комментарий','Заказ: источник','Счёт: источник','Приёмка: источник','Исходная приёмка','Связь со счётом','Связь с приёмкой']];
 const money=v=>v==null?'':(v/100).toFixed(2).replace('.',',');
 const origin=(d,r)=>r?group.docs[d].name+' · '+r.ref:'';
 for(const x of res.rows){
  m.push([x.a.sku,x.a.name,x.o,x.b,x.r,x.delta,money(x.a.price),money(x.vals[1]?.price),money(x.cost),x.title,x.note,...x.vals.map((r,d)=>origin(d,r)),lineText(group.docs[2].rows[x.choices[2]?.j]),...x.choices.slice(1).map(confidence)]);
 }
 for(const d of [1,2])for(const i of res.refs[d].free){
  const r=group.docs[d].rows[i];
  const row=Array(m[0].length).fill('');row[0]=r.sku;row[1]=r.name;row[d+2]=scalar(r);row[9]='Нет пары в заказе';row[11+d]=origin(d,r);m.push(row);
 }
 download(tableFile(m),'Сверка_'+(fixtures[example]?.id||'поставки')+'.csv');
}
function help(){
 show('Как работает сверка','В примере № 1048 не хватает одной коробки. Измените 11 на 12 в приёмке, чтобы увидеть пересчёт.',
 '<div class="explain"><h3>1. Сравните три документа</h3><p>Откройте «Новую сверку» и добавьте три таблицы. Количество сравнивается в штуках, цена в рублях за штуку. Поддерживаются целые количества, коробки и упаковки. В документах можно открыть конкретные строки.</p>'+
 '<h3>2. Проверьте связи</h3><p>Сначала сверяем артикулы и нормализованные названия. Если названия разные, локальная модель ранжирует кандидатов по словам, частям слов и числам. Это логистическая регрессия на 10 000 синтетических парах товарных названий. Модель не видит цены и количество. Она может ошибаться: проверяйте артикулы и характеристики.</p>'+
 '<p>При разных артикулах или спорных парах выберите строку вручную. Строка без пары не считается недостачей. Значок «?» означает, что требуется проверка.</p>'+
 '<h3>3. Уточните разницу</h3><p>Разница равна приёмке минус заказ. Сумма по позиции равна модулю разницы, умноженному на цену из счёта или, если её нет, из заказа. Если количество в счёте расходится с заказом, цены различаются или отсутствуют, суммы нет. Расчёты выполняются в копейках, письмо собирается по шаблону.</p>'+
 '<h3>Данные и лицензии</h3><p>Всё обрабатывается в этой вкладке. Внешних ИИ-сервисов нет. При обновлении страницы файлы и правки сбросятся. Экспортируйте результат в CSV. Все примеры вымышлены.</p><p><a href="./vendor/pdfjs-LICENSE.txt" target="_blank" rel="noopener">PDF.js · Apache 2.0</a> · <a href="./vendor/inter-OFL.txt" target="_blank" rel="noopener">Inter · OFL</a></p></div><div class="tools end"><button class="primary" data-act="close">Понятно</button></div>');
}
function upload(){
 staging=roles.map(()=>({}));
 const list=roles.map((name,d)=>'<div class="drop" data-d="'+d+'"><div class="dropBody">'+icon('doc',24)+'<div><strong>'+name+'</strong><p id="file'+d+'" role="status">PDF · XLSX · CSV</p></div><div class="uploadActions"><button class="outline" aria-label="Загрузить: '+name+'" id="pick'+d+'" data-act="pick" data-d="'+d+'">'+icon('plus',16)+'Выбрать</button><button class="plain" data-act="remove" data-d="'+d+'" hidden aria-label="Убрать: '+name+'">'+icon('close',17)+'</button></div><input hidden type="file" data-d="'+d+'" id="upload'+d+'" accept=".pdf,.xlsx,.csv,.tsv"></div><p class="error" id="err'+d+'"></p></div>').join('');
 show('Новая сверка','Выберите или перетащите три таблицы. До 5 МБ и 300 позиций в каждой. PDF только с текстовым слоем, без сканов.',
 '<div class="uploads">'+list+'</div><details><summary>Формат таблиц и образцы</summary><p>Обязательны «Наименование» и «Кол-во». Можно добавить «Артикул», «Ед.», «В упаковке» и «Цена за шт.» в рублях. Без единицы считаем штуки. Для коробок и упаковок укажите число штук внутри. Количество целое.</p><p>XLSX: первый лист без формул. CSV: UTF-8 или Windows-1251. PDF: до 30 страниц, по одной позиции на строке, шапка в одну строку. Сложную вёрстку лучше перенести в CSV.</p><div class="templates">'+filenames.map((f,d)=>'<a href="./samples/'+f+'" download>'+icon('download',16)+roles[d]+' · '+f.split('.')[1].toUpperCase()+'</a>').join('')+'</div></details>'+
 '<div class="tools end"><button class="text" data-act="testfiles">Загрузить пример</button><button class="primary" data-act="process" id="process" disabled>Сопоставить</button></div><p class="privacy">'+icon('shield',17)+'Чтение файлов прямо в браузере</p>');
}
function progress(d){
 const {busy,doc,message}=staging[d];
 const pick=$('#pick'+d);
 pick.disabled=!!busy;
 pick.innerHTML=doc?'Заменить':icon('plus',16)+'Выбрать';
 pick.nextElementSibling.hidden=!doc;
 $('#file'+d).textContent=busy?'Читаем таблицу…':doc?doc.name+' · '+count(doc.rows.length):'PDF · XLSX · CSV';
 $('#err'+d).textContent=message||'';
 pick.closest('.drop').classList.toggle('filled',!!doc);
 $('#process').disabled=!staging.every(x=>x.doc&&!x.busy);
 $('[data-act="testfiles"]',dialog).disabled=staging.some(x=>x.busy);
}
async function ingest(d,file,local=false){
 if(!file||!staging||staging[d].busy)return;
 const target={busy:true};staging[d]=target;progress(d);
 try{
  if(local){
   const response=await fetch('./samples/'+filenames[d],{credentials:'omit'});
   if(!response.ok)throw Error('Не удалось открыть встроенный файл.');
   file=new File([await response.arrayBuffer()],filenames[d]);
  }
  const doc=await readDocument(file);
  target.doc={...doc,file};
 }catch(e){
  target.message=/[а-яё]/i.test(e.message)?e.message:'Не удалось разобрать файл. Используйте образец без пароля и формул.';
 }
 target.busy=false;
 if(staging?.[d]===target&&dialog.open)progress(d);
}
function choose(i,scroll=false){
 const next=res.rows[i];
 if(!next)return;
 if((filter==='issue'&&(next.unknown||!next.problem))||(filter==='review'&&!next.unknown))filter='all';
 focus=i;draw();
 const chosen=$('.item.active');
 if(scroll||narrow.matches)chosen?.scrollIntoView({block:'nearest'});
}
function adjust(val,reset=false){
 const x=res.rows[focus],r=x?.vals[2];
 if(!r)return;
 const key=x.choices[2].j;
 if(reset||val===group.docs[2].rows[key].qty)adjusted.delete(key);
 else adjusted.set(key,val);
 // The text model does not use quantity. Keep its verified links stable while typing.
 const updated=reconcile(group.docs,manual,adjusted,res.refs);res=updated;
 if(!updated.rows[focus].problem&&filter!=='all')filter='all';
 const active=$('#qty')===document.activeElement;
 const top=$('#qty')?.getBoundingClientRect().top;
 draw();
 if(active){
  const q=$('#qty');
  q?.focus({preventScroll:true});
  if(q&&top!==undefined&&narrow.matches)window.scrollBy(0,q.getBoundingClientRect().top-top);
 }
}
function setMatch(auto){
 for(const d of [1,2]){
  if(auto)manual[d].delete(focus);
  else manual[d].set(focus,+$('#pair'+d).value);
 }
 res=reconcile(group.docs,manual,adjusted);
 dialog.close();choose(focus);
 alert(auto?'Восстановлен автоматический подбор':'Выбор сохранён для этой сверки');
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');
 if(!e.target.closest('.relative'))menu();
 if(!el)return;
 const {act}=el.dataset,d=+el.dataset.d,i=+el.dataset.i;
 switch(act){
  case 'menu':menu($('#examples').hidden);break;
  case 'example':start(buildCase(+el.dataset.n),+el.dataset.n);break;
  case 'new':upload();break;
  case 'pick':$('#upload'+d).click();break;
  case 'remove':staging[d]={};progress(d);break;
  case 'testfiles':await Promise.all(roles.map((_,k)=>ingest(k,true,true)));break;
  case 'process':
   if(staging?.every(x=>x.doc)){
    const docs=staging.map(x=>x.doc);
    dialog.close();
    start({title:'Моя поставка',meta:'Свои документы · '+count(docs[0].rows.length,'позиция','позиции','позиций')+' в заказе',docs});
    alert('Сверка готова. Проверьте связи и количества.');
   }
   break;
  case 'help':help();break;
  case 'source':source(d,+el.dataset.j,!!el.dataset.free);break;
  case 'original':{
   const doc=group.docs[d];download(doc.file||doc.url||tableFile(asMatrix(doc)),doc.name);break;
  }
  case 'close':dialog.close();break;
  case 'select':
   if(narrow.matches&&focus===i){focus=-1;draw()}else choose(i);
   break;
  case 'jump':dialog.close();choose(i,true);break;
  case 'tab':{
   filter=el.dataset.filter;
   const opts=res.rows.filter(x=>filter==='all'||(filter==='issue'?x.problem&&!x.unknown:x.unknown));
   focus=opts.find(x=>x.i===focus)?.i??opts[0]?.i??-1;draw();break;
  }
  case 'edit':$('#qty')?.focus();$('#qty')?.select();break;
  case 'undo':adjust(0,true);break;
  case 'match':match();break;
  case 'auto':setMatch(true);break;
  case 'confirm':setMatch(false);break;
  case 'letter':draft();break;
  case 'save':download(new Blob([$('#draft').value],{type:'text/plain;charset=utf-8'}),'Письмо_поставщику.txt');break;
  case 'copy':{
   const area=$('#draft'),feedback=$('#copyMessage');
   try{await navigator.clipboard.writeText(area.value);feedback.textContent='Текст скопирован.'}
   catch{area.select();feedback.textContent=document.execCommand('copy')?'Текст скопирован.':'Текст выделен. Скопируйте его вручную.'}
   break;
  }
  case 'export':report();break;
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('#examples').hidden)$('#toggle').focus();menu()}
 if(e.target.id==='qty'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
});
document.addEventListener('input',e=>{
 const q=e.target;
 if(q.id!=='qty')return;
 const value=number(q.value,+q.max,true);
 if(value===null){q.setCustomValidity('Введите целое число от 0 до '+num(+q.max)+'.');q.setAttribute('aria-invalid','true');return}
 q.setCustomValidity('');q.removeAttribute('aria-invalid');adjust(value);
});
document.addEventListener('focusout',e=>{
 const q=e.target;
 if(q.id==='qty'&&q.isConnected&&q.getAttribute('aria-invalid')==='true'){
  q.value=res.rows[focus].vals[2].qty;q.removeAttribute('aria-invalid');q.setCustomValidity('');
  alert('Недопустимое количество. Возвращено предыдущее значение.');
 }
});
dialog.addEventListener('change',e=>{
 const el=e.target,d=+el.dataset.d;
 if(el.type==='file'){ingest(d,el.files[0]);el.value=''}
 if(el.tagName==='SELECT')showHint(d);
});
dialog.addEventListener('close',()=>{staging=null;dialog.innerHTML=''});
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const {left,right,top,bottom}=dialog.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dialog.close();
});
for(const event of ['dragover','dragleave','drop'])document.addEventListener(event,e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();
 const b=e.target.closest('.drop');
 if(!b)return;
 b.classList.toggle('over',event==='dragover');
 if(event==='drop'){
  const files=e.dataTransfer.files,d=+b.dataset.d;
  if(files.length===1)ingest(d,files[0]);
  else $('#err'+d).textContent='Для каждой роли выберите один файл.';
 }
});
narrow.addEventListener('change',()=>{if(!narrow.matches&&focus<0)focus=0;draw()});
start(buildCase(0),0);

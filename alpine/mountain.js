const menu=document.querySelector('.menu'),nav=document.querySelector('header nav');
function toggle(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open);menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!nav.contains(e.target))toggle(false)});
const routes=[["Семейная","1,4","Начальный","120","Учебный","Плавный склон и широкий выкат к школе. Подойдёт для первых поворотов."],["Панорамная","2,1","Лёгкий","390","Западный","Длинные дуги по открытому плато. На середине есть площадка с видом на долину."],["Лесная","2,3","Лёгкий","390","Западный","Участок среди елей переходит в пологий спуск к нижней станции."],["Северная","2,8","Сложный","870","Вершина","Крутой первый участок с серией узких поворотов. Дальше склон становится шире."],["Каскад","1,9","Сложный","740","Вершина","Чередование крутых ступеней и пологих площадок. Финиш у пересадки."],["Гребень","3,6","Экспертный","1190","Вершина","Самый большой перепад. Узкий вход с гребня и длинный крутой участок внизу."]];
const paths=document.querySelectorAll('.path'), names=document.querySelectorAll('.list button'),legend=document.querySelector('.legend');
function selectTrail(i){
 const [name,length,level,drop,lift,description]=routes[i];
 names.forEach((b,j)=>{b.setAttribute('aria-pressed',j===i);paths[j].classList.toggle('active',i===j)});
 legend.innerHTML='<strong>'+name+' · '+length+' км</strong><span>Перепад '+drop+' м · Подъёмник «'+lift+'»</span><p>'+description+'</p><a class="aux" href="trail-'+i+'.html">Описание трассы</a>';
}
names.forEach((b,i)=>{b.onclick=paths[i].onclick=()=>{
 selectTrail(i);
 const map=document.querySelector('.map');
 if(map.getBoundingClientRect().top<0&&matchMedia('(max-width:920px)').matches)map.scrollIntoView({block:'start'});
}});
const selected=Number(new URLSearchParams(location.search).get('trail'))
if(legend)selectTrail(Number.isInteger(selected)&&routes[selected]?selected:0);
const transport=document.querySelectorAll('.options button'),help=document.querySelector('#route');
const advice=['Выбирайте утренний рейс, чтобы заселиться до вечера. При сравнении билетов проверьте, включён ли провоз лыж.','Прибывайте на вокзал Минеральных Вод. Заложите время на получение багажа и встречу с водителем у выхода.','Ориентир в плане поездки — парковка у нижней станции. Для вещей пригодится багажная тележка, до шале ещё десять минут пешком.'];
transport.forEach((b,i)=>b.onclick=()=>{transport.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));help.textContent=advice[i]});
transport[0]?.click();

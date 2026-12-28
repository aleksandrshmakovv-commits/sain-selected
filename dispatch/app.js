(() => {
  'use strict';
  const {jobs, job, crew, crews, services, roads, plan, two, clock, duration} = DispatchModel;
  const $ = id => document.getElementById(id);
  const icon = key => '<svg aria-hidden="true" class="icon"><use href="#i-' + key + '"></use></svg>';
  const labels = [['Арбат',13.5,53.8],['Тверской',46,10],['Пресненский',11,33],['Хамовники',13,88],['Якиманка',39,89],['Замоскворечье',62,86],['Таганский',90,70],['Басманный',87,28],['Красносельский',82,6],['Москва',53,43]];
  const routes = {
    '1-5':[[22,41],[28,39],[35,22]], '5-9':[[30,21],[25,24],[20,23]],
    '2-6':[[18,77],[22,82],[28,82]], '6-10':[[41,72],[46,72],[53,67]],
    '3-7':[[43,33],[41,34],[37,44]], '7-11':[[44,51],[51,52],[61,49],[64,39],[72,36]],
    '4-8':[[70,70],[74,68],[79,66],[79,63]], '8-12':[[89,49],[92,39],[90,30]]
  };
  const crewText = g => 'Бригада ' + g;
  const severity = ['Без пробок','Плотно','Пробки'];
  const interval = (from,to)=>clock(from)+'–'+clock(to);
  const shift = g=>interval(g.start,g.end);
  const initial = () => ({absent:3,traffic:0,stage:'start',map:false});
  const wrapDistrict = name => ({
    'Замоскворечье':'Замоскво&shy;речье','Красносельский':'Красно&shy;сельский',
    'Хамовники':'Хамов&shy;ники','Пресненский':'Преснен&shy;ский',
    'Басманный':'Басман&shy;ный','Таганский':'Таган&shy;ский'
  }[name] || name);
  let state = initial(), day = plan(), previous = '';
  const review = ()=>state.stage!=='start';
  const working = ()=>review() ? day.after : day.baseline;
  const match = id => working().flat().find(v=>v.id===id);
  const dot = n => '<i class="dot g'+n+'" aria-hidden="true"></i>';
  const descr = id => {
    const j=job(id), v=match(id);
    return 'Заказ № '+two(id)+', '+j.district+', '+(v?interval(v.start,v.end)+', '+crewText(v.team):'перенести')+
      (!review() && j.crew===state.absent?', нужна замена':'');
  };
  function renderSchedule(){
    const hours = Array.from({length:13},(_,i)=>'<span style="left:'+i*100/12+'%">'+two(8+i)+':00</span>').join('');
    const bars = Array.from({length:13},(_,i)=>'<i style="left:'+i*100/12+'%"></i>').join('');
    const rows = crews.map(g=>{
      const absent = g.id===state.absent;
      const tasks = working()[g.id-1];
      const list = tasks.map((v,i)=>{
        const j=job(v.id), next=tasks[i+1];
        const diff=review() && (j.crew!==g.id || v.start!==j.at);
        const info=descr(j.id);
        const start=(v.start-480)/7.2, length=j.minutes/7.2;
        const line=next?'<i class="drive" style="left:'+((v.end-480)/7.2)+'%;width:'+((next.start-v.end)/7.2)+'%" aria-hidden="true"></i>':'';
        const band='<span class="visit-window" aria-hidden="true" style="left:'+((j.from-480)/7.2)+'%;width:'+((j.to-j.from)/7.2)+'%"><span>Окно '+interval(j.from,j.to)+'</span></span>';
        return line+'<button type="button" class="visit'+(absent?' missing':'')+(diff?' reassigned':'')+'" data-order="'+j.id+'" aria-label="'+info+', окно '+interval(j.from,j.to)+'" style="--at:'+start+'%;--length:'+length+'%"><span class="visit-line"><b>'+two(j.id)+'</b><time>'+clock(v.start)+'</time></span><span class="district">'+wrapDistrict(j.district)+'</span></button>'+band;
      }).join('');
      return '<div class="crew-row g'+g.id+(absent?' away':'')+'"><button class="crew-caption" type="button" data-crew="'+g.id+'" aria-label="'+crewText(g.id)+', '+(absent?'не вышла':'состав смены')+'">'+dot(g.id)+'<span><b>'+crewText(g.id)+'</b><small>'+(absent?'Не вышла':shift(g))+'</small></span>'+icon('more')+'</button><div class="track'+(tasks.length===4?' four':'')+'">'+(list||'<span class="idle">Нет выездов</span>')+'</div></div>';
    }).join('');
    $('timeline').innerHTML='<div class="hours" aria-hidden="true">'+hours+'</div><div class="grid-lines" aria-hidden="true">'+bars+'</div>'+rows;
  }
  function mapHTML(){
    const lines=working().map((row,idx)=>{
      const points=[];
      row.forEach((v,i)=>{
        const j=job(v.id);
        if (i) {
          const prev=job(row[i-1].id);
          const via=routes[prev.id+'-'+j.id] || [[(prev.x+j.x)/2,prev.y+(j.y-prev.y)*.32],[(prev.x+j.x)/2,j.y+(prev.y-j.y)*.32]];
          points.push(...via);
        }
        points.push([j.x,j.y]);
      });
      return points.length<2?'':'<g class="g'+(idx+1)+'">'+['halo','route'].map(c=>'<polyline class="'+c+(idx+1===state.absent?' dashed':'')+'" points="'+points.map(p=>p.join(',')).join(' ')+'"/>').join('')+'</g>';
    }).join('');
    const names=labels.map(([label,x,y])=>'<span class="location'+(label==='Москва'?' center':'')+'" style="left:'+x+'%;top:'+y+'%">'+label+'</span>').join('');
    const pins=jobs.map(j=>{
      const v=match(j.id), info=descr(j.id);
      return '<button class="pin g'+(v?v.team:j.crew)+(v?'':' stranded')+'" style="left:'+j.x+'%;top:'+j.y+'%" data-order="'+j.id+'" aria-label="'+info+'" title="'+info+'">'+two(j.id)+'</button>';
    }).join('');
    return '<svg aria-hidden="true" class="routes" viewBox="0 0 100 100" preserveAspectRatio="none">'+lines+'</svg>'+names+pins;
  }
  function changeRows(){
    $('change-title').textContent=review()?'Изменения':'Нужна замена';
    $('count').hidden=review();
    const select=review()?day.changes:day.changes.filter(x=>job(x.id).crew===state.absent);
    $('count').textContent=select.length;
    const head=review()?'<div class="change-line column-head" aria-hidden="true"><span>№</span><span>Район</span><span>Изменение</span><span>Детали</span></div>':'';
    $('change-list').innerHTML=head+select.map(({id,match:v,reason})=>{
      const j=job(id);
      const initialLine='<span class="time">'+icon('clock')+interval(j.at,j.at+j.minutes)+'</span><span class="duration">'+icon('clock')+duration(j.minutes)+'</span>';
      const newTime = !v?'Перенести':(v.start===j.at?clock(v.start):clock(j.at)+icon('go')+clock(v.start));
      const updatedLine='<span class="status '+(v?'shifted':'deferred')+'">'+newTime+'</span><span class="note">'+(v?crewText(v.team)+(v.team===j.crew?' · сдвиг времени':v.start===j.at?' · без сдвига':''):reason)+'</span>';
      return '<button class="change-line '+(review()?'proposal':'planned')+'" data-order="'+id+'"><b>'+(review()?dot(v?v.team:'0'):'')+'№ '+two(id)+'</b><span>'+j.district+'</span>'+(review()?updatedLine:initialLine)+icon('more')+'</button>';
    }).join('');
  }
  function renderMetrics(){
    const values=[['Вовремя','book','assigned'],['В дороге','car','drive'],['Перенести','shift','pending']];
    return values.map(([label,mark,key])=>{
      const fmt=k=>key==='drive'?duration(k):k;
      return '<div class="metric '+key+'"><span class="metric-ico">'+icon(mark)+'</span><div><span class="metric-name">'+label+'</span><div class="metric-value"><strong><span class="sr">Было: </span>'+fmt(day.first[key])+'</strong>'+icon('go')+'<strong class="'+(key!=='drive'&&day.first[key]!==day.best[key]?'better':'')+'"><span class="sr">Стало: </span>'+fmt(day.best[key])+'</strong></div></div></div>';
    }).join('');
  }
  function switchPane(toMap){
    state.map=toMap;
    $('workspace').classList.toggle('map-visible',state.map);
    $('show-map').setAttribute('aria-pressed',String(toMap));
    $('show-schedule').setAttribute('aria-pressed',String(!toMap));
  }
  function render(){
    day=plan(state.absent,state.traffic);
    document.body.classList.toggle('review',review());
    $('page-title').textContent=state.stage==='start'?'План на день':state.stage==='review'?'Новый план':'План применён';
    $('subtitle').textContent=!review()?'12 заказов · 4 бригады':crewText(state.absent)+' не вышла · '+severity[state.traffic].toLowerCase();
    $('settings').hidden=review();
    $('absent').value=String(state.absent);
    $('traffic').value=String(state.traffic);
    $('traffic').disabled=review();
    $('reject').textContent='Отмена';
    $('review-actions').hidden=state.stage!=='review';
    $('back').hidden=state.stage!=='applied';
    $('metrics').hidden=!review();
    $('metrics').innerHTML=review()?renderMetrics():'';
    switchPane(state.map);
    renderSchedule();
    $('map').innerHTML=mapHTML();
    changeRows();
  }
  function status(text){$('announce').textContent=text}
  function transition(stage,text){
    state.stage=stage;
    render();
    $('page-title').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
    status(text);
  }
  function openDialog(title,html,wide=false){
    const modal=$('details');
    $('modal-title').textContent=title;
    $('modal-body').innerHTML=html;
    modal.classList.toggle('wide',wide);
    if(!modal.open)modal.showModal();
    $('dismiss').focus({preventScroll:true});
    modal.scrollTop=0;
  }
  function orderInfo(id){
    const j=job(id), v=match(id);
    const needs=state.absent===j.crew;
    const route=v?working()[v.team-1]:[];
    const prior=v&&v.drive?route[route.indexOf(v)-1]:null;
    const stateText=!v?'Перенести':!review()&&needs?'Нужна замена':v.team!==j.crew?'Передан другой бригаде':v.start!==j.at?'Начало изменено':'По расписанию';
    const reason=review()&&!v?day.changes.find(ch=>ch.id===id).reason:'';
    const rows=[
      ['Район',j.district],['Адрес',j.address],['Работа',services[j.skill]],['Окно визита',interval(j.from,j.to)],['Длительность',duration(j.minutes)],
      ['Было',crewText(j.crew)+' · '+interval(j.at,j.at+j.minutes)],
      v&&(!needs||review())?['План',crewText(v.team)+' · '+interval(v.start,v.end)]:null,
      prior&&(!needs||review())?['От заказа № '+two(prior.id),duration(v.drive)+' в пути']:null,
      reason?['Причина',reason]:null
    ].filter(Boolean);
    const returnBtn=previous?'<button id="return" class="outline">'+(previous==='map'?'К схеме':'К маршруту')+'</button>':'';
    openDialog('Заказ № '+two(id),'<p class="state-label">'+stateText+'</p><dl>'+rows.map(([k,val])=>'<div><dt>'+k+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>'+returnBtn);
    if(previous)$('return').onclick=()=>previous==='map'?expandMap():crewInfo(Number(previous));
  }
  function crewInfo(g){
    previous=String(g);
    const team=crew(g), tasks=working()[g-1];
    const visits=tasks.map((v,i)=>{
      const j=job(v.id);
      return (i?'<div class="route-gap">'+icon('car')+duration(v.drive)+' в пути</div>':'')+'<button class="leg g'+g+'" data-order="'+j.id+'"><b>№ '+two(j.id)+' · '+j.district+'</b><span>'+interval(v.start,v.end)+'</span>'+icon('more')+'</button>';
    }).join('');
    openDialog(crewText(g),'<p class="state-label">'+(g===state.absent?'Не вышла · ':'')+shift(team)+' МСК</p><p class="skills">'+team.skills.map(s=>services[s]).join(' · ')+'</p>'+(visits||'<p>Бригада снята со смены.</p>'));
  }
  function expandMap(){
    previous='map';
    openDialog('Маршруты','<div class="map">'+mapHTML()+'</div><p class="helper">Условная схема Москвы. Нажмите на номер, чтобы открыть заказ.</p>',true);
  }
  function about(){
    openDialog('Как устроен расчёт','<div class="help"><p><b>Исходный план.</b> В каждой бригаде три выезда. Выберите, кто не вышел. На схеме отсутствующая бригада выделена пунктиром, в расписании — штриховкой.</p><p><b>Время.</b> Каждый визит должен целиком поместиться в согласованное окно и смену. Учитывается дорога между адресами, но не выезд из дома и не возвращение. Время в пути задано учебной матрицей, без данных о реальных пробках. Доступны три сценария дороги.</p><p><b>Перераспределение.</b> Алгоритм вставляет свободные заказы в маршруты подходящих бригад. Порядок прежних выездов сохраняется, их начало может сдвинуться в пределах окна. Сначала важнее назначить больше заказов, затем меньше менять время прежних выездов и сократить путь. Это вариант плана, не гарантия абсолютного оптимума.</p><p><b>Применение.</b> Демо работает только в этой вкладке. Клиентам и бригадам ничего не отправляется. Обновление страницы возвращает начальные данные.</p></div>');
  }
  $('solve').onclick=()=>transition('review','Предложен новый план. Назначено: '+day.best.assigned+'. Перенести: '+day.best.pending+'.');
  $('approve').onclick=()=>transition('applied','План изменён только в демо. Уведомления не отправлялись.');
  $('reject').onclick=()=>transition('start','Новый план отклонён.');
  $('back').onclick=()=>transition('start','Вы вернулись к прежнему плану.');
  $('restart').onclick=()=>{state=initial();transition('start','Исходный сценарий восстановлен.')};
  $('absent').onchange=e=>{state.absent=Number(e.target.value);render();status(crewText(state.absent)+' не вышла. Нужно заменить три выезда.')};
  $('traffic').onchange=e=>{if(review())return;state.traffic=Number(e.target.value);render();status('Время в пути обновлено.')};
  $('show-map').onclick=()=>switchPane(true);
  $('show-schedule').onclick=()=>switchPane(false);
  $('dismiss').onclick=()=>$('details').close();
  $('details').addEventListener('close',()=>{previous='';$('modal-body').replaceChildren()});
  $('details').addEventListener('click',e=>{
    if(e.target!==$('details'))return;
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('details').close();
  });
  $('expand').onclick=expandMap;
  $('about').onclick=about;
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.dataset.order){if(!$('details').open)previous='';orderInfo(Number(button.dataset.order))}
    if(button.dataset.crew)crewInfo(Number(button.dataset.crew));
  });
  render();
})();

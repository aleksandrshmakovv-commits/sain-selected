/* «Пересмена» • учебный набор данных. Все времена — минуты по Москве. */
(function (root) {
  'use strict';
  const services = { clean: 'Поддерживающая уборка', glass: 'Мытьё окон', deep: 'Генеральная уборка', dry: 'Химчистка мебели' };
  const time = str => str.split(':').reduce((h, m) => Number(h) * 60 + Number(m));
  const two = n => String(n).padStart(2, '0');
  const clock = t => two(Math.floor(t / 60)) + ':' + two(t % 60);
  const duration = t => [t >= 60 ? Math.floor(t / 60) + ' ч' : '', t % 60 || !t ? (t % 60) + ' мин' : ''].filter(Boolean).join(' ');
  const crews = [
    {id: 1, start: 480, end: 1200, skills: ['clean', 'glass', 'deep']},
    {id: 2, start: 510, end: 1170, skills: ['clean', 'glass', 'deep']},
    {id: 3, start: 480, end: 1140, skills: ['clean', 'dry', 'deep']},
    {id: 4, start: 540, end: 1200, skills: ['clean', 'glass']}
  ];
  // id, usual crew, district, fictional location, start, duration, allowed interval, task, % x/y on the map.
  const jobs = [
    [1,1,'Арбат','Сивцев переулок, 12','08:30',120,'08:00','13:30','clean',19,46],
    [2,2,'Хамовники','Лужнецкая улица, 9','09:00',135,'08:30','13:45','deep',11,78],
    [3,3,'Тверской','Каретный переулок, 4','08:30',120,'08:30','11:30','dry',45,27],
    [4,4,'Замоскворечье','Пятницкий переулок, 25','09:30',120,'09:00','13:30','clean',67,77],
    [5,1,'Тверской','Садовая площадь, 7','12:00',120,'10:45','15:30','glass',37,18],
    [6,2,'Якиманка','Якиманский переулок, 17','13:00',120,'11:00','16:00','clean',37,75],
    [7,3,'Арбат','Плотниковская улица, 6','12:30',105,'11:00','16:15','deep',32,51],
    [8,4,'Таганский','Таганский проезд, 11','13:15',105,'11:00','16:30','clean',86,60],
    [9,1,'Пресненский','Пресненская улица, 8','16:30',150,'14:00','19:30','deep',17,23],
    [10,2,'Замоскворечье','Ордынский проезд, 32','17:00',150,'14:00','20:00','clean',57,66],
    [11,3,'Басманный','Бауманский переулок, 3','16:30',120,'14:30','19:30','clean',83,37],
    [12,4,'Красносельский','Красносельский проезд, 18','17:30',120,'15:00','20:00','glass',87,15]
  ].map(([id,crew,district,address,at,minutes,from,to,skill,x,y]) =>
    ({id,crew,district,address,at:time(at),minutes,from:time(from),to:time(to),skill,x,y}));
  const job = n => jobs[n - 1];
  const crew = n => crews[n - 1];
  const roads = ['Обычная', 'Плотная', 'Пробки'];
  const matrix = jobs.map(a => jobs.map(b => a === b ? 0 :
    Math.ceil((5 + Math.hypot((a.x - b.x) * 1.15, a.y - b.y) * 0.34) / 5) * 5));
  const travel = (a,b,traffic) => Math.ceil((matrix[a-1][b-1] * [1, 1.3, 1.7][traffic]) / 5) * 5;

  // Keep the nine confirmed crews. For a fixed collection of insertions,
  // use the earliest feasible times, then move toward the preferred times from the end.
  function schedule(group,ids,absent,traffic,flex=null) {
    const team = crew(group), row = [];
    let cursor = team.start, last = null;
    for (const id of ids) {
      const j = job(id);
      if (!team.skills.includes(j.skill)) return null;
      const drive = last === null ? 0 : travel(last,id,traffic);
      const earliest = Math.max(cursor + drive, j.from);
      const start = flex?.has(id) || j.crew === absent ? earliest : j.at;
      if (start < earliest || start + j.minutes > Math.min(j.to,team.end)) return null;
      row.push({id,start,end:start+j.minutes,drive,team:group});
      cursor = start + j.minutes;
      last = id;
    }
    for (let k = row.length - 1; k >= 0; k--) {
      const visit = row[k], j = job(visit.id);
      if (!flex?.has(j.id) && j.crew !== absent) continue;
      const next = row[k+1];
      const latest = Math.min(team.end,j.to,next ? next.start - next.drive : Infinity) - j.minutes;
      visit.start = Math.max(visit.start, Math.min(j.at,latest));
      visit.end = visit.start + j.minutes;
    }
    return row;
  }

  function insert(group, ids, absent, traffic, flex) {
    const fixed = schedule(group,ids,absent,traffic);
    if (fixed || !flex) return fixed;
    // Allow shifts inside confirmed customer windows, keeping the other crews' visits in order.
    const original = ids.filter(id => job(id).crew!==absent);
    let preferred = null;
    for (let mask=1; mask<(1<<original.length); mask++){
      const allowed = new Set(original.filter((id,i)=>mask & (1<<i)));
      const row = schedule(group,ids,absent,traffic,allowed);
      if (row && (!preferred || outranks(metrics([row],absent),metrics([preferred],absent)))) preferred = row;
    }
    return preferred;
  }
  function metrics(routes,absent){
    const visits = routes.flat();
    return {
      assigned:visits.length, pending:jobs.length-visits.length,
      moved:visits.filter(v => job(v.id).crew!==absent && job(v.id).at!==v.start).length,
      drive:visits.reduce((n,v) => n + v.drive,0),
      distanceFromPlan:visits.reduce((n,v) => n + Math.abs(v.start - job(v.id).at),0)
    };
  }
  function outranks(a,b){
    if (a.assigned !== b.assigned) return a.assigned > b.assigned;
    if (a.moved !== b.moved) return a.moved < b.moved;
    if (a.drive !== b.drive) return a.drive < b.drive;
    return a.distanceFromPlan < b.distanceFromPlan;
  }
  function plan(absent=3,traffic=0,flex=true) {
    if (!crew(absent) || !roads[traffic]) throw new RangeError('Неизвестный сценарий.');
    const baseline = crews.map(g => schedule(g.id,jobs.filter(j=>j.crew===g.id).map(j=>j.id),0,traffic));
    if (baseline.some(row=>!row)) throw new Error('В исходном расписании есть пересечения.');
    const open = jobs.filter(j=>j.crew===absent);
    const before = baseline.map((r,i) => i+1===absent ? [] : r);
    const first = metrics(before,absent);
    let winner = before, best = first;
    const slots = new Set();
    function visit(queue,idx) {
      if (idx === open.length) {
        const score = metrics(queue,absent);
        if (outranks(score,best)) {best=score;winner=queue}
        return;
      }
      const j = open[idx];
      visit(queue,idx+1); // leave in transfer list
      for (const c of crews) {
        if (c.id===absent || !c.skills.includes(j.skill)) continue;
        const old = queue[c.id-1].map(v=>v.id);
        for (let pos = 0; pos <= old.length; pos++) {
          const ids = [...old];ids.splice(pos,0,j.id);
          const next = insert(c.id,ids,absent,traffic,flex);
          if (!next) continue;
          slots.add(j.id);
          const variant = queue.slice();
          variant[c.id-1] = next;
          visit(variant,idx+1);
        }
      }
    }
    visit(before,0);
    const entries = winner.flat();
    const changes = open.map(j => {
      const match = entries.find(v=>v.id===j.id);
      if (match) return {id:j.id,match,reason:''};
      const eligible = crews.filter(c => c.id!==absent && c.skills.includes(j.skill));
      let reason = 'Нет окна с учётом дороги';
      if (!eligible.length) reason = 'Химчистку выполняет только бригада 3';
      else if (slots.has(j.id)) reason = 'Окно занято другим выездом';
      else if (!eligible.some(c=>Math.min(j.to,c.end) - Math.max(j.from,c.start) >= j.minutes))
        reason = 'Не помещается в рабочую смену';
      return {id:j.id,match:null,reason};
    });
    for (const v of entries) if (job(v.id).crew!==absent && job(v.id).at!==v.start) changes.push({id:v.id,match:v,reason:''});
    return {absent,traffic,baseline,before,after:winner,first,best,changes,flex};
  }
  root.DispatchModel = {crews,jobs,crew,job,services,roads,travel,clock,duration,two,plan};
})(globalThis);

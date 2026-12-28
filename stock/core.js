export const header='sku;name;stock;daily;lead;pack;price'
export const example=header+`
KF-101;Кофе зерновой, 1 кг;40;7;4;6;1440
TE-112;Чай чёрный, 100 г;320;15;5;10;390
SH-125;Сахар, 1 кг;980;23;3;10;80
ML-139;Овсяное молоко, 1 л;120;18;8;12;135
SR-142;Сироп ваниль, 1 л;16;2;3;6;460
KP-161;Стакан, 50 шт.;420;15;5;10;285
CW-179;Какао, 500 г;56;8;4;8;410
FL-185;Фильтры, 100 шт.;260;14;2;5;350
WT-193;Вода, 1,5 л;180;36;6;6;72
AP-204;Сок яблочный, 1 л;340;20;3;12;115
CL-215;Газировка, 0,5 л;760;22;2;12;75
CH-220;Шоколад, 90 г;90;11;5;10;145`
export function parse(text){
 const [first,...rows]=text.trim().split(/\r?\n/)
 if(first!==header||rows.length<1||rows.length>100)throw Error('Сверьте заголовок с образцом. Нужны от 1 до 100 строк.')
 const seen=new Set()
 return rows.map((row,i)=>{
  const [sku,name,...values]=row.split(';').map(s=>s.trim())
  if(!/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(sku)||seen.has(sku)||!name||name.length>60||/^[=+@-]|[\x00-\x1f"]/.test(name))throw Error('Строка '+(i+2)+'. Проверьте название и уникальный SKU (A–Z, цифры, дефис и подчёркивание).')
  seen.add(sku)
  if(values.length!==5||values.some((v,j)=>!/^\d+$/.test(v)||+v<[0,0,0,1,1][j]||+v>[1000000,10000,90,10000,100000][j]))throw Error('Строка '+(i+2)+'. Проверьте целые числа и допустимые диапазоны.')
  const [stock,daily,lead,pack,price]=values.map(Number)
  return {sku,name,stock,daily,lead,pack,price}
 })
}
export function plan(items,horizon,budget){
 if(!Number.isInteger(horizon)||horizon<1||horizon>90||!Number.isInteger(budget)||budget<1||budget>1e9)throw Error('Введите целый бюджет от 1 до 1 000 000 000 ₽ и период от 1 до 90 дней.')
 let left=budget
 const rows=items.map(o=>{
  const days=o.daily?o.stock/o.daily:Infinity
  const target=(o.lead+horizon)*o.daily
  const need=Math.ceil(Math.max(0,target-o.stock)/o.pack)*o.pack
  return {...o,days,target,need}
 })
 for(const r of [...rows].sort((a,b)=>(a.days-a.lead)-(b.days-b.lead)||a.sku.localeCompare(b.sku))){
  r.qty=Math.min(r.need,Math.floor(left/(r.pack*r.price))*r.pack)
  left-=r.qty*r.price
 }
 return rows
}
export function check(rows,budget){
 let total=0,count=0
 for(const r of rows){
  if(!Number.isInteger(r.qty)||r.qty<0||r.qty>2000000||r.qty%r.pack)throw Error(r.sku+' · Нужно от 0 до 2 000 000 шт., кратно '+r.pack)
  total+=r.qty*r.price
  if(r.qty)count++
 }
 if(total>budget)throw Error('Сумма превышает бюджет на '+(total-budget).toLocaleString('ru-RU')+' ₽')
 if(!count)throw Error('Нет позиций. Проверьте бюджет, период и количество.')
 return {count,total}
}
export function csv(rows){
 return ['sku;name;qty;price;cost',...rows.filter(r=>r.qty).map(r=>[r.sku,r.name,r.qty,r.price,r.qty*r.price].join(';'))].join('\r\n')
}

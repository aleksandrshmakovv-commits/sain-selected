import {describe,features,key} from './features.js';
import {coefficients as beta} from './model.js';
export const roles=['Заказ','Счёт','Приёмка'];
export function num(v){return new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(v)}
export const rub=kp=>kp===null?'—':num(kp/100)+' ₽';
export const signed=v=>v<0?'−'+num(-v):v>0?'+'+num(v):'0';
export function scalar(row) {return row?row.qty*row.pack:null}
export function lineText(r) { return r ? num(r.qty)+' '+r.unit+(r.pack>1?' × '+num(r.pack):''):'Нет строки' }
export function number(v,cap,allowZero=false){
 const t=String(v??'').replace(/[\u00A0\u202F ]/g,'').trim().replace(/([.,]0+)$/,'');
 if(!/^\d+$/.test(t)||+t>cap||(!allowZero&&+t===0))return null;
 return +t;
}
export function price(v){
 let t=String(v??'').trim().replace(/(руб\.?|₽|rub)$/i,'').replace(/[\u00A0\u202F ]/g,'').replace(',','.');
 if(!t)return null;
 if(!/^\d{1,8}(\.\d{1,2})?$/.test(t))throw Error('Цена должна быть в рублях за штуку, не более двух знаков после запятой.');
 const [r,k='']=t.split('.');return +r*100+Number(k.padEnd(2,'0'));
}
export function normalize(raw) {
 const sku=String(raw.sku||'').trim(),name=String(raw.name||'').trim();
 if(!name||name.length>150||sku.length>64)throw Error('Проверьте название (до 150 символов) и артикул (до 64).');
 let u=String(raw.unit||'').trim().toLowerCase().replace(/\./g,''),mult=String(raw.pack??'').trim();
 let q=String(raw.qty??'').trim().toLowerCase();
 const tail=q.match(/^([\d \u00A0\u202F]+(?:[.,]0+)?)\s*(шт(?:ук[аи]?)?|кор(?:об(?:ок|ка|ки)?)?|уп(?:ак(?:овок|овка|овки)?)?|пач(?:ек|ка|ки)?)?\.?\s*(?:(?:[*xх×]|по)\s*(\d+)\s*(?:шт\.?)?)?$/i);
 if(tail){q=tail[1];if(tail[2]&&!u)u=tail[2];if(tail[3])mult=tail[3]}
 const um=u.match(/^(.*?)\s*(?:[*xх×]|по|\/|\()\s*(\d+)\s*(?:шт)?\)?$/);
 if(um){u=um[1].trim();mult=um[2]}
 if(u&&!/^(шт(ук[аи]?)?|ед|pcs?|кор(об(ка|ки|ок)?)?|уп(ак(овок|овка|овки)?)?|пач(ек|ка|ки)?)$/.test(u))
  throw Error('Поддерживаются штуки, коробки и упаковки. Обозначьте единицу измерения.');
 let box=/^(кор|уп|пач)/.test(u);
 if(box&&!mult) throw Error('Укажите «В упаковке»: сколько штук в одной коробке или упаковке.');
 const qty=number(q,10000000,true),pack=number(mult||1,100000);
 if(qty===null||pack===null||qty*pack>10000000)throw Error('Проверьте количество: нужны целые значения от 0 до 10 000 000 штук.');
 const unit=(box||pack>1)?u.startsWith('уп')||u.startsWith('пач')?'уп.':'кор.':'шт.';
 const kop=price(raw.price);
 if(kop!==null&&!Number.isSafeInteger(qty*pack*kop))throw Error('Стоимость слишком велика для точного вычисления.');
 return {sku,name,qty,pack,unit,price:kop,ref:raw.ref||'',baseQty:qty};
}
function pair(a,b) {
 const same=!!key(a.sku)&&key(a.sku)===key(b.sku);
 const diff=!!key(a.sku)&&!!key(b.sku)&&!same;
 const f=features(a.vec,b.vec);
 const z=f.reduce((s,v,i)=>s+v*beta[i+1],beta[0]);
 const p=1/(1+Math.exp(-z));
 const colors=/^(черный|белый|серый|красный|синий|розовый|желтый|прозрачный|зеленый|голубой)$/;
 const ac=[...a.vec.words].filter(w=>colors.test(w));
 const bc=[...b.vec.words].filter(w=>colors.test(w));
 const conflict=!!(same&&!f[0]&&!f[2]&&f[1]<.18)||!!f[6]||!!(ac.length&&bc.length&&!ac.some(w=>bc.includes(w)));
 const score=f[0]&&!diff&&!same?1:same&&!conflict?2+p:diff||conflict?Math.min(p,.76):p;
 return {score,kind:same&&!conflict?'Артикул':diff?'Артикулы различаются':conflict?'Параметры различаются':f[0]?'Название':'Модель',match:same&&!conflict||(!diff&&!conflict&&(f[0]||p>=.91))};
}
function assign(order,other,chosen) {
 const decorated=other.map(x=>({...x,vec:describe(x.name)}));
 const ranks=order.map(r=>{
  const a={...r,vec:describe(r.name)};
  return decorated.map((b,j)=>({j,...pair(a,b)})).sort((x,y)=>y.score-x.score)
 });
 const used=new Set(),out=order.map(()=>null);
 for(const [i,j] of chosen)if(j>=0&&other[j]&&!used.has(j)){used.add(j);out[i]={j,kind:'Вручную'}}
 // Unique mutual bests only. Ambiguous close runners-up always need a human.
 const tops=ranks.map((a,i)=>chosen.has(i)?[]:a.filter(x=>!used.has(x.j)));
 for(let i=0;i<order.length;i++){
  const [v,u]=tops[i];if(!v||!v.match||used.has(v.j)) continue;
  if(u&&v.score-u.score<.095)continue;
  if(tops.some((b,k)=>k!==i&&b[0]?.j===v.j&&v.score-b[0].score<.095))continue;
  out[i]=v;used.add(v.j);
 }
 return {out,ranks,used,other,free:other.map((r,j)=>used.has(j)?null:j).filter(j=>j!==null)};
}
export function reconcile(docs,manual,adjusted,previousLinks=null) {
 const order=docs[0].rows;
 const refs=previousLinks??[null,...[1,2].map(d=>assign(order,docs[d].rows,manual[d]))];
 const rows=order.map((a,i)=>{
  const choices=[{j:i,kind:'Исходная строка'},refs[1].out[i],refs[2].out[i]];
  const vals=choices.map((v,d)=>v?docs[d].rows[v.j]:null);
  if(vals[2]&&adjusted.has(choices[2].j))vals[2]={...vals[2],qty:adjusted.get(choices[2].j)};
  const [o,b,r]=vals.map(scalar),unknown=!vals[1]||!vals[2];
  const delta=r===null||unknown?null:r-o;
  const priceDiff=!unknown&&vals[0].price!==null&&vals[1].price!==null&&vals[0].price!==vals[1].price;
  const billDiff=!unknown&&b!==o;
  const problem=unknown||delta!==0||priceDiff||billDiff;
  const rate=vals[1]?.price??vals[0]?.price??null;
  const cost=unknown||priceDiff||billDiff||rate===null||!Number.isSafeInteger(delta*rate)?null:Math.abs(delta*rate);
  let title=unknown?'Нужно сверить':delta?signed(delta)+' шт.':billDiff?'В счёте '+signed(b-o)+' шт.':priceDiff?'Разная цена':'Всё совпало';
  let note=[];
  if(unknown)note.push('Не удалось однозначно связать строки. Проверьте документы и выберите соответствие.');
  else{
   if(delta)note.push('Принято '+(delta<0?'меньше':'больше')+', чем по заказу'+(!billDiff?' и счёту':'')+'.');
   if(billDiff)note.push('Счёт: '+num(b)+' шт. при заказе '+num(o)+' шт.');
   if(priceDiff)note.push('Цена за штуку: заказ '+rub(vals[0].price)+', счёт '+rub(vals[1].price)+'.');
   if(!problem)note.push('Количество совпадает во всех документах.'+(a.price!==null&&vals[1].price!==null?' Цена не расходится.':' Цена не проверена.'));
  }
  return {i,a,choices,vals,o,b,r,delta,unknown,priceDiff,billDiff,problem,title,note:note.join(' '),cost,rate};
 });
 return {rows,refs,extra:refs[1].free.length+refs[2].free.length};
}
export function letter(group,results) {
 const issues=results.rows.filter(x=>x.problem&&!x.unknown);
 const intro='Добрый день!\n\nПри сверке документов по поставке'+(group.title.startsWith('Поставка ')?group.title.slice(8):'')+' обнаружены расхождения:';
 const lines=issues.map((x,i)=>String(i+1)+'. '+x.a.name+(x.a.sku?' ('+x.a.sku+')':'')+'. Заказ: '+lineText(x.vals[0])+', счёт: '+lineText(x.vals[1])+', принято: '+lineText(x.vals[2]).replace(/\.$/,'')+'.'+
  (x.delta?' '+(x.delta<0?'Недостача':'Излишек')+': '+num(Math.abs(x.delta))+' шт.':'')+
  (x.cost!==null&&x.cost>0?' Разница по стоимости: '+rub(x.cost)+'.':'')+
  (x.priceDiff?' Цена за штуку в заказе '+rub(x.vals[0].price)+', в счёте '+rub(x.vals[1].price)+'.':''));
 return [intro,...lines,'Просим проверить данные и сообщить, как можно урегулировать расхождения.','Спасибо!'].join('\n\n');
}

import {roles,normalize} from './engine.js';
export const fixtures = [
 {id:1048,desc:'Не хватает коробки',meta:'Маяк Снаб · 12 декабря 2026',data:[
  ['FL-250','Флаконы 250 мл',120,480,'Флакон 250 мл',12,10,'Флакон 250 мл',11,10],
  ['CP-28','Крышки винтовые 28 мм',500,8.5,'Винтовая крышка 28 мм',5,100,'Крышка 28 мм',500,1],
  ['LB-6040','Этикетки 60 × 40 мм',1000,3.8,'Стикеры 60 × 40 мм',10,100,'Этикетка 60х40 мм',10,100],
  ['DP-1','Пипетки 1 мл',200,26,'Пипетка 1 мл',2,100,'Пипетки 1 мл',2,100],
  ['BX-40','Коробки транспортные',40,92,'Короб транспортный',40,1,'Транспортные короба',40,1]
 ]},
 {id:1052,desc:'Без расхождений',meta:'Арка · 15 декабря 2026',data:[
  ['BL-5','Блокноты А5',60,115,'Блокнот А5',6,10,'Блокнот А5',12,5],
  ['M-300','Маркеры синие',180,55,'Маркер синий офисный',18,10,'Синий маркер',18,10],
  ['PN-24','Ручка шариковая',200,32,'Шариковая ручка',10,20,'Ручки шариковые',200,1]
 ]},
 {id:1054,desc:'Спорное название и цена',meta:'Бюро Склад · 17 декабря 2026',data:[
  ['P-01','Папка А4 синяя',40,140,'Папки А4 синие',4,10,'Папка А4',4,10],
  ['P-02','Папка А4 белая',60,140,'Папки А4 белые',6,10,'Папка А4',6,10],
  ['ST-03','Степлер № 10',15,280,'Степлер № 10',15,1,'Степлер № 10',15,1,310],
  ['RF-19','Скрепки 19 мм',1000,1.1,'Скрепка 19 мм',10,100,'Скрепки 19 мм',10,100]
 ]}
];
export const header=['Артикул','Наименование','Кол-во','Ед.','В упаковке','Цена за шт.'];
export const filenames=['order.pdf','invoice.xlsx','receipt.csv'];
export function buildCase(n){
 const {id,meta,data}=fixtures[n];
 const docs=roles.map((role,d)=>{
  const rows=data.map(([sku,name,total,price,bn,b,mb,rn,r,mr,invoicePrice],i)=>{
    const qty=[total,b,r][d],pack=[1,mb,mr][d];
    const hide=n===2&&i<2&&d===2||n===0&&i===2&&d===1||n===1&&d>0;
    return normalize({sku:hide?'':sku,name:[name,bn,rn][d],qty,pack,unit:pack>1?'кор.':'шт.',price:d===2?'':d===1?(invoicePrice??price):price,ref:n===0?[('Стр. 1 · позиция '+(i+1)),('Счёт · строка '+(i+6)),('Строка '+(i+2))][d]:'Строка '+(i+2)});
  });
  const ext=n===0?filenames[d].split('.').pop():'csv';
  return {name:role+'_'+id+'.'+ext,url:n===0?'samples/'+filenames[d]:null,rows,notes:[]};
 });
 return {title:'Поставка № '+id,meta,docs};
}
export function csv(m){
 return '\uFEFF'+m.map(row=>row.map(v=>{
 const s=String(v??'');return '"'+(/^[\s]*[=@+\-]/.test(s)&&typeof v!=='number'?"'":'')+s.replaceAll('"','""')+'"';
 }).join(';')).join('\r\n');
}
export const asMatrix=doc=>[header,...doc.rows.map(r=>[r.sku,r.name,r.qty,r.unit,r.pack,r.price===null?'':r.price/100])];

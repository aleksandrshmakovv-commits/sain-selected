export const coffees=[
 ['Бразилия','Шоколад, орех, карамель',2350,'Сладкая и плотная. Для капучино и флэт уайта.'],
 ['Эфиопия','Цитрус, бергамот, жасмин',2890,'Цветочная и лёгкая. Для фильтра и чёрного кофе.'],
 ['Колумбия','Красное яблоко, какао',2690,'Яркая и сочная. Для эспрессо и американо.']
]
export function quote(id,cups,days,grams){
 if(![id,cups,days,grams].every(Number.isInteger)||!coffees[id]||cups<1||cups>5000||days<1||days>31||grams<7||grams>30)throw Error('Введите целые значения. Чашек от 1 до 5000, дней от 1 до 31, доза от 7 до 30 г.')
 const required=cups*days*grams/1000,kg=Math.max(5,Math.ceil(required)),discount=kg>=80?10:kg>=40?5:0
 const [name,,price]=coffees[id],cost=Math.round(price*kg*(100-discount)/100),delivery=kg>=20?0:900
 const weeks=Math.min(Math.ceil(days/7),Math.floor(kg/5))
 const batches=Array.from({length:weeks},(_,i)=>Math.floor(kg/weeks)+Number(i<kg%weeks))
 return {name,price,cups,days,grams,required,kg,discount,cost,delivery,batches,total:cost+delivery}
}

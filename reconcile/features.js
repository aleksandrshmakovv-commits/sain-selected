/* Shared feature extractor. Matching never uses amounts or prices as evidence. */
const synonyms = {
  'флакон':'флакон','флаконы':'флакон','бутылочка':'флакон','бутылочки':'флакон',
  'этикетки':'этикетка','стикеры':'этикетка','наклейки':'этикетка','стикер':'этикетка',
  'крышки':'крышка','колпачок':'крышка','колпачки':'крышка',
  'пипетки':'пипетка','короба':'коробка','коробки':'коробка','короб':'коробка',
  'гофрокороб':'коробка','транспортные':'транспортный','транспортная':'транспортный',
  'пакеты':'пакет','плёнка':'пленка','стретч':'стрейч','скотч':'лента',
  'ручки':'ручка','папки':'папка','карандаши':'карандаш','блокноты':'блокнот',
  'синие':'синий','синяя':'синий','шариковые':'шариковая','маркеры':'маркер','провода':'кабель','провод':'кабель','кабели':'кабель',
  'винтовые':'винтовой','винтовая':'винтовой','черная':'черный','черные':'черный',
  'белая':'белый','белые':'белый','серые':'серый','серая':'серый',
  'листы':'лист','шт':'','штук':'','с':'','для':'','на':'','по':'','из':''
};
export const key = s=>String(s||'').toUpperCase().replace(/[ \t‐‑‒–—\-_./]+/g,'');
function names(s) {
  return String(s).toLowerCase().replaceAll('ё','е').replace(/(\d)\s*[хx×*]\s*(?=\d)/g,'$1 ')
    .replace(/(\d)\s*(мл|см|мм|гр|кг|вт|шт)/g,'$1 $2').replace(/(\d),(\d)/g,'$1.$2')
    .match(/[0-9]+(?:\.[0-9]+)?|[а-яa-z]+/gu)?.map(w=>Object.hasOwn(synonyms,w)?synonyms[w]:w).filter(Boolean)||[];
}
function grams(s) {
  s=' '+s+' ';return new Set(Array.from({length:Math.max(s.length-2,1)},(_,i)=>s.slice(i,i+3)));
}
function overlap(a,b) {let i=0;for(let v of a)if(b.has(v))i++;return i}
export function describe(s) {
  const tokens=names(s), words=new Set(tokens.filter(t=>!/^\d/.test(t))), nums=new Set(tokens.filter(t=>/^\d/.test(t)));
  return {words,nums,grams:grams(tokens.join(' ')),sort:[...tokens].sort().join(' '),length:tokens.join('').length};
}
export function features(a,b){
  const n=overlap(a.words,b.words),m=overlap(a.nums,b.nums),g=overlap(a.grams,b.grams);
  return [Number(a.sort!==''&&a.sort===b.sort),2*g/(a.grams.size+b.grams.size||1),
    n/Math.max(1,a.words.size,b.words.size),n/Math.max(1,Math.min(a.words.size,b.words.size)),
    Math.min(a.length,b.length)/Math.max(1,a.length,b.length),+!!(m&&m===Math.max(a.nums.size,b.nums.size)),
    +(a.nums.size>0&&b.nums.size>0&&m!==Math.min(a.nums.size,b.nums.size)),
    +!!(a.nums.size!==b.nums.size),+!!(n>1)];
}

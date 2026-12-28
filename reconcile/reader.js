import {normalize} from './engine.js';
const utf8=new TextDecoder('utf-8',{fatal:true});
const fail=msg=>{throw new Error(msg)};
const clean=s=>String(s??'').trim().replace(/\s+/g,' ');
const tokens={
 sku:/^(артикул|арт|код(товара|номенклатуры)?|sku|article|productid|itemcode|partnumber|кодпозиции)$/,
 name:/^(наименование.*|название.*|товар.*|позиция|продукция|номенклатура.*|материал|product(name)?|item(name)?|name|description|описание(товара)?)$/,
 qty:/^(колво.*|количество.*|кол.*|заказано|принято|отгружено|поступило|колич|qty|quantity|amount|count|received|units|шт|факт)$/,
 unit:/^(ед(иница)?(изм(ерения)?)?|unit|uom|мера|единицы)$/,
 pack:/^(вупаковке|вкоробке|вуп|штуквупаковке|штуквкоробке|штупак|штвкоробке|штвупаковке|штвуп|шткор|штуп|фасовка|кратность|pack|packsize|perpack|pcsperbox|коэффициент)$/,
 price:/^(ценаза(шт(уку)?|ед(иницу)?)(руб)?|ценашт|цена(руб)?|unitprice|price|стоимостьза(ед|шт))$/
};
const identify=s=>{
 const word=clean(s).toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/gu,'');
 return Object.keys(tokens).find(k=>tokens[k].test(word));
};
function headings(cells){
 const map={};
 cells.forEach((value,i)=>{const k=identify(value);if(k&&map[k]===undefined)map[k]=i});
 return map.name!==undefined&&map.qty!==undefined?map:null;
}
export function parseTable(rows,name,notes=[]) {
 let map=null,out=[],end=false;
 for (const {cells,ref} of rows){
  if(!cells.some(c=>clean(c)))continue;
  const header=headings(cells);
  if(header){map=header;end=false;continue}
  if(!map)continue;
  const raw={ref};
  for(let k of Object.keys(map))raw[k]=clean(cells[map[k]]);
  if(/^(итого|всего|в т\. ?ч|в том числе|ндс|сумма к оплате)/i.test(cells.map(clean).filter(Boolean)[0])){end=true;continue}
  if(end){if(raw.qty&&/\d/.test(raw.qty))notes.push(ref+': строка после итога не включена.');continue}
  if(!raw.qty&&!raw.name&&!raw.sku)continue;
  if(!raw.qty&&!raw.name&&String(raw.sku).length>20){notes.push(ref+': пропущено примечание.');continue}
  try {
   if(!raw.qty&&raw.name.length>45&&!raw.sku){notes.push(ref+': пропущена строка без количества.');continue}
   out.push(normalize(raw));
  }catch(e){notes.push(ref+': '+e.message)}
  if(out.length>300)fail('В одном файле допускается до 300 позиций.');
 }
 if(!map)fail('Не найдены столбцы «Наименование» и «Кол-во». Скачайте образец и проверьте шапку.');
 if(out.length===0)fail(notes[0]||'В таблице нет позиций.');
 return {name,rows:out,notes};
}
export function csvRows(text) {
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const lines=text.split('\n').slice(0,20);
 const delim=[';','\t',',','|'].map(d=>[d,Math.max(...lines.map(s=>s.split(d).length))]).sort((a,b)=>b[1]-a[1])[0][0];
 let rows=[],cells=[],cell='',quote=false,n=1,start=1;
 for(let i=0;i<=text.length;i++) {
   let c=text[i]??'\n';
   if(c==='"'&&(quote||!cell)){if(quote&&text[i+1]==='"'){cell+='"';i++}else quote=!quote}
   else if(!quote&&(c===delim||c==='\n')){
    cells.push(cell);cell='';if(cells.length>150) fail('Слишком много столбцов в CSV.');
    if(c==='\n'){rows.push({cells,ref:'Строка '+start});cells=[];start=n+1}
   }
   else cell+=c;
   if(c==='\n'&&++n>3000)fail('Слишком много строк в CSV.');
 }
 if(quote)fail('В CSV не закрыты кавычки.');
 return rows;
}
function xml(s) {
 if(!s||/<!DOCTYPE|<!ENTITY/i.test(s))fail('Не удалось прочитать лист Excel.');
 let doc=new DOMParser().parseFromString(s,'application/xml');
 if(doc.querySelector('parsererror'))fail('Файл Excel повреждён.');
 return doc;
}
const tags=(el,n)=>[...el.getElementsByTagNameNS('*',n)];
const plain=el=>tags(el,'t').map(t=>t.textContent).join('');
async function excel(bytes,notes) {
 // Read only named OOXML entries, never run formulas, macros or external relationships.
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let pos=bytes.length-22;
 while(pos>=0&&pos>bytes.length-65560&&u32(pos)!==0x06054b50)pos--;
 if(pos<0||u32(pos)!==0x06054b50)fail('Нужен файл XLSX без пароля.');
 const count=u16(pos+10),index=new Map();
 if(count>2000)fail('Слишком много элементов в файле.');
 let cur=u32(pos+16);
 for(let i=0;i<count;i++){
  if(u32(cur)!==0x02014b50)fail('Проверьте структуру файла Excel.');
  const size=u32(cur+20),raw=u32(cur+24),n=u16(cur+28);
  const path=utf8.decode(bytes.slice(cur+46,cur+46+n));
  index.set(path,{size,raw,method:u16(cur+10),offset:u32(cur+42)});
  cur+=46+n+u16(cur+30)+u16(cur+32);
 }
 async function entry(path){
  const f=index.get(path);if(!f)fail('В XLSX не найден первый лист.');
  if(f.raw>7000000||f.size>5000000||u32(f.offset)!==0x04034b50) fail('Лист слишком большой или повреждён.');
  const begin=f.offset+30+u16(f.offset+26)+u16(f.offset+28);
  const data=bytes.slice(begin,begin+f.size);
  if(f.method===0)return utf8.decode(data);
  if(f.method!==8||typeof DecompressionStream==='undefined')fail('Сохраните таблицу в CSV или обновите браузер.');
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  let total=0,all=[];
  for(;;){const {done,value}=await stream.read();if(done)break;total+=value.length;
   if(total>f.raw||total>7000000){stream.cancel();fail('Превышен размер листа.')}all.push(value)}
  if(total!==f.raw)fail('Неполный файл Excel.');
  return new Blob(all).text();
 }
 const book=xml(await entry('xl/workbook.xml')),sheet=tags(book,'sheet')[0];
 if(!sheet)fail('Книга не содержит листов.');
 const rels=xml(await entry('xl/_rels/workbook.xml.rels'));
 const rid=sheet.getAttribute('r:id')||sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
 const file=tags(rels,'Relationship').find(e=>e.getAttribute('Id')===rid)?.getAttribute('Target')||'worksheets/sheet1.xml';
 const path=file.startsWith('/')?file.slice(1):'xl/'+file;
 if(!/^xl\/worksheets\/[^/]+\.xml$/i.test(path))fail('Выберите таблицу, у которой первым идёт лист данных.');
 const dict=index.has('xl/sharedStrings.xml')?tags(xml(await entry('xl/sharedStrings.xml')),'si').map(plain):[];
 const content=xml(await entry(path)),sheetName=sheet.getAttribute('name');
 const result=[];
 for(let [i,row] of tags(content,'row').entries()){
  if(i>=3000)fail('Оставьте в Excel не больше 3000 строк.');
  const cells=[];
  for(const cell of tags(row,'c')){
   const ref=cell.getAttribute('r')?.match(/^[A-Z]+/i)?.[0];
   let col=ref?[...ref.toUpperCase()].reduce((v,c)=>v*26+c.charCodeAt(0)-64,0)-1:cells.length;
   if(col>149)continue;
   const val=tags(cell,'v')[0]?.textContent??'',t=cell.getAttribute('t');
   if(tags(cell,'f').length)fail('В Excel есть формулы. Скопируйте таблицу как значения, чтобы не использовать устаревшие расчёты.');
   cells[col]=t==='s'?dict[+val]:t==='inlineStr'?plain(cell):val;
  }
  result.push({cells,ref:sheetName+' · строка '+(row.getAttribute('r')||i+1)});
 }
 return result;
}
async function pdf(bytes,notes) {
 const pdfjs=await import('./vendor/pdf.min.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWorkerFetch:false,useWasm:false,stopAtErrors:false,verbosity:0});
 task.onPassword=()=>{task.destroy().catch(()=>{})};
 try {
  const doc=await task.promise;
  if(doc.numPages>30)fail('Разделите PDF на файлы до 30 страниц.');
  let rows=[],anchors=null,qtyHeader=false;
  for(let page=1;page<=doc.numPages;page++) {
   const p=await doc.getPage(page),content=await p.getTextContent();
   if(content.items.length>18000)fail('Слишком сложная таблица PDF.');
   let lines=[];
   for(let it of content.items.filter(i=>i.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5])){
    const x=it.transform[4],y=it.transform[5];
    if(!lines.length||Math.abs(lines.at(-1).y-y)>2.7)lines.push({y,items:[]});
    lines.at(-1).items.push({x,end:x+it.width,str:it.str.trim()});
   }
   if(!lines.length)fail('На странице '+page+' нет текста. Сканы не поддерживаются, используйте XLSX или CSV.');
   for(const [idx,l] of lines.entries()) {
    const ref='Стр. '+page+' · строка '+(idx+1),items=[];
    for(const it of l.items.sort((a,b)=>a.x-b.x)) {
     const a=items.at(-1);
     if(a&&it.x-a.end<6){a.str+=(it.x-a.end>1.3?' ':'')+it.str;a.end=it.end}
     else items.push({...it});
    }
    const chunks=items.map(v=>v.str);
    if(headings(chunks)){anchors=items;qtyHeader=true;rows.push({cells:chunks,ref});continue}
    const line=chunks.join(' ').trim();
    if(line.includes(';')||line.includes('|')){
     const cells=line.split(/[;|]/).map(clean);
     if(headings(cells))qtyHeader=true;
     if(qtyHeader)rows.push({cells,ref});
     continue;
    }
    if(!anchors)continue;
    if(l.y<100&&items.length<=2&&/^(?:стр(?:аница)?\.?\s*)?\d+\s*(?:(?:\/|из)\s*\d+)?$/i.test(chunks.at(-1))&&(!items[0].str.match(/\d/)||items.length===1))continue;
    if(items.length===1&&(!/\d/.test(line)||line.length>45))continue;
    let cells=chunks;
    if(items.length!==anchors.length){
     cells=anchors.map(()=>'');
     for(let it of items){
      let ix=anchors.findLastIndex(a=>a.x-5<=it.x);
      ix=Math.max(0,ix);cells[ix]=clean(cells[ix]+' '+it.str);
     }
    }
    rows.push({cells,ref})
   }
  }
  if(!qtyHeader)fail('В PDF не найдена текстовая таблица с наименованием и количеством. Сканы не читаются.');
  return rows;
 }finally{await task.destroy().catch(()=>{})}
}
export async function readDocument(file) {
 const suffix=file.name.split('.').pop().toLowerCase();
 if(!file.size||file.size>5*1024*1024)fail('Нужен непустой файл до 5 МБ.');
 const bytes=new Uint8Array(await file.arrayBuffer());let rows,notes=[];
 if(suffix==='csv'||suffix==='tsv'){
   let s;try{s=utf8.decode(bytes)}catch{s=new TextDecoder('windows-1251').decode(bytes)}
   rows=csvRows(s);
 } else if(suffix==='xlsx') rows=await excel(bytes,notes);
 else if(suffix==='pdf')rows=await pdf(bytes,notes);
 else fail('Загрузите текстовый PDF, XLSX или CSV.');
 const parsed=parseTable(rows,file.name,notes);
 if(notes.length)fail('Не все строки удалось прочитать. '+notes[0]+' Исправьте таблицу или используйте образец.');
 return parsed;
}

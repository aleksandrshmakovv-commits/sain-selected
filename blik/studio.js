import {$,read,save,rub,download,esc} from '../assets/ui.js'
import {palette,tones,presets,geometry,price} from './tube.js'
const walls=['Бар','Зал','Кафе']
const looks=[...presets,...['MODA','ВОСХОД','СЕВЕР'].map((name,i)=>({...presets[i],name,color:[5,1,3][i]}))]
const photos=walls.map((_,i)=>{const img=new Image();img.src='wall'+i+'.webp';return img})
const key='blik.variants',draft='blik.last'
function valid(c){
 try{return !!(palette[c.color]&&walls[c.wall]&&Number.isFinite(c.x+c.y)&&geometry(c.name,c.width))}catch{return false}
}
let variants=read(key,[])
variants=Array.isArray(variants)?variants.filter(valid).slice(0,3):[]
function measure(c){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path')
 return price(c,geometry(c.name,c.width).paths.reduce((n,d)=>{if(!d)return n;p.setAttribute('d',d);return n+p.getTotalLength()},0))
}
function parts(q){
 return [['Трубка · '+q.meters.toFixed(1)+' м',q.tube],['Подложка',q.plate],['Блок питания',q.power],['Монтаж',q.mount]]
}
const costs=q=>parts(q).map(([k,v])=>'<div class="line">'+k+'<b>'+rub(v)+'</b></div>').join('')
function vector(c,q){
 const pad=5,unit=c.width/q.span,h=100+q.high+q.low
 const svg=q.paths.map((d,i)=>d?'<path transform="translate('+85*i+' 0)" d="'+d+'"/>':'').join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(q.span+2*pad)*unit+'cm" height="'+(h+2*pad)*unit+'cm" viewBox="-5 '+(-q.high-pad)+' '+(q.span+2*pad)+' '+(h+2*pad)+'"><title>БЛИК · '+esc(q.text)+' · эскиз для согласования</title><g fill="none" stroke="'+palette[c.color]+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+svg+'</g></svg>'
}
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
function paint(canvas,c,lit=true,guide=false){
 const photo=photos[c.wall]
 if(!photo.complete){photo.addEventListener('load',()=>{if(canvas.id==='view')refresh();else paint(canvas,c,lit,guide)},{once:true});return}
 const W=1440,H=960
 if(canvas.width!==W){canvas.width=W;canvas.height=H}
 const ctx=canvas.getContext('2d')
 ctx.shadowBlur=0
 ctx.drawImage(photo,0,0,W,H)
 const g=geometry(c.name,c.width),s=c.width*Math.min(W/308/g.span,H*.60/240/(100+g.high+g.low)),w=g.span*s,h=(100+g.high+g.low)*s
 c.x=limit(c.x,.055+w/2/W,.945-w/2/W)
 c.y=limit(c.y,.075+h/2/H,.92-h/2/H)
 const x=c.x*W-w/2,y=c.y*H-h/2
 const signature=[g.text,c.width,c.color,lit].join(':')
 if(!guide||paint.cache?.signature!==signature){
  const target=document.createElement('canvas')
  target.width=W;target.height=H
  const ctx=target.getContext('2d'),x=(W-w)/2,y=(H-h)/2
  const path=new Path2D()
 g.paths.forEach((d,i)=>{if(d)path.addPath(new Path2D(d),new DOMMatrix([s,0,0,s,x+85*i*s,y+g.high*s]))})
 ctx.lineJoin=ctx.lineCap='round'
 const color=palette[c.color]
 const stroke=(ink,width,blur,shadow=color)=>{
   ctx.shadowBlur=blur;ctx.shadowColor=shadow;ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke(path)
 }
 const tube=limit(5*s,5,10)
 ctx.shadowOffsetY=8;stroke('#2e1725',tube+3,8,'black');ctx.shadowOffsetY=0
 if(lit){
  ctx.globalCompositeOperation='screen'
  for(const blur of [100,56,36,19,10])stroke(color,tube+1,blur)
  ctx.globalCompositeOperation='source-over'
  stroke(color,tube+1,8);stroke('#fff8fa',tube*.65,5)
 }else stroke('#c9c1bb',tube,0)
  if(guide)paint.cache={signature,target}
  canvas.getContext('2d').drawImage(target,c.x*W-W/2,c.y*H-H/2)
 }else ctx.drawImage(paint.cache.target,c.x*W-W/2,c.y*H-H/2)
 if(guide){
  ctx.strokeStyle='#ffffffac';ctx.lineWidth=2
  const Y=y+h+38
  ctx.beginPath();ctx.moveTo(x,Y-10);ctx.lineTo(x,Y+10);ctx.moveTo(x,Y);ctx.lineTo(x+w,Y);ctx.moveTo(x+w,Y-10);ctx.lineTo(x+w,Y+10);ctx.stroke()
 }
}
const box=$('#looks')
if(box)box.innerHTML=looks.slice(0,box.hasAttribute('data-full')?6:3).map((c,i)=>'<a href="studio.html?look='+i+'"><canvas data-look="'+i+'"></canvas><h3>'+c.name+'<span>↗</span></h3><small>'+walls[c.wall]+' · '+c.width+' см · '+rub(measure(c).total)+'</small></a>').join('')
document.querySelectorAll('canvas[data-look]').forEach(el=>paint(el,{...looks[el.dataset.look]}))
const select=$('#base')
if(select){
 select.onchange=()=>$('#advice').textContent=['Предусмотрите точки под дистанционные держатели. До сверления мастер проверит скрытую проводку и состояние кладки.','Для витрины рассмотрите подвес к потолку. Измерьте расстояние до него и проверьте ход дверей.','Покажите мастеру схему закладных. Тип крепежа зависит от профиля и веса подложки.'][select.selectedIndex]
 select.onchange()
}
let refresh
const view=$('#view')
if(view){
 const url=new URLSearchParams(location.search),prev=read(draft,null)
 let c={...(looks[url.get('look')]||variants[url.get('edit')]||(valid(prev)?prev:looks[0]))},lit=true
 const word=$('#word'),width=$('#width'),mount=$('#mount')
 word.value=c.name;width.value=c.width;mount.checked=c.mount
 $('#colors').innerHTML=palette.map((p,i)=>'<button style="--c:'+p+'" aria-label="'+tones[i]+'" title="'+tones[i]+'"></button>').join('')
 $('#scenes').innerHTML=walls.map(w=>'<button>'+w+'</button>').join('')
 function buttons(id,field){
  document.querySelectorAll(id+' button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',c[field]===i)
   b.onclick=()=>{c[field]=i;refresh()}
  })
 }
 refresh=()=>{
  c.name=word.value;c.width=Number(width.value);c.mount=mount.checked
  buttons('#scenes','wall');buttons('#colors','color')
  $('#tone').textContent=tones[c.color];$('#cm').textContent=c.width+' см'
  try{
   const q=measure(c)
   paint(view,c,lit,true)
   $('#sum').textContent=rub(q.total);$('#parts').innerHTML=costs(q)
   $('#size').textContent=c.width+' × '+q.height+' см'
   $('#warning').textContent='';$('#keep').disabled=false
   save(draft,c)
  }catch(e){
   view.width=view.width
   $('#size').textContent='Нет макета';$('#warning').textContent=e.message;$('#keep').disabled=true
   $('#sum').textContent='—';$('#parts').textContent='Проверьте текст'
  }
 }
 word.oninput=width.oninput=mount.onchange=refresh
 $('#light').onclick=e=>{lit=!lit;e.target.setAttribute('aria-pressed',lit);e.target.textContent=lit?'● Свет вкл.':'○ Свет выкл.';refresh()}
 function move(e){
  const r=view.getBoundingClientRect()
  c.x=(e.clientX-r.left)/r.width;c.y=(e.clientY-r.top)/r.height;refresh()
 }
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);move(e)}
 view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId))move(e)}
 view.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault();c.x+=.02*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));c.y+=.02*((e.key==='ArrowDown')-(e.key==='ArrowUp'));refresh()
 }
 $('#keep').onclick=()=>{
  c.name=geometry(c.name,c.width).text
  const next=variants.filter(v=>JSON.stringify(v)!==JSON.stringify(c))
  if(next.length>=3){$('#warning').innerHTML='Уже три макета. <a href="brief.html">Удалите один для сравнения.</a>';return}
  if(save(key,[c,...next]))location.assign('brief.html')
  else $('#warning').textContent='Браузер запретил хранение макетов.'
 }
 refresh()
}
if($('#saved')){
 const list=$('#saved')
 function show(){
  list.innerHTML=variants.length?'':'<a class="primary" href="collection.html">Выбрать первый макет ↗</a>'
  variants.forEach((c,i)=>{
   const q=measure(c),card=document.createElement('article')
   card.innerHTML='<canvas></canvas><h3>'+esc(q.text)+'<span>'+rub(q.total)+'</span></h3><p>'+c.width+' × '+q.height+' см · '+tones[c.color]+' · '+walls[c.wall]+'</p><div class="cost">'+costs(q)+'</div><div class="line"><button>Эскиз PNG</button><button>Расчёт TXT</button><button>Контур SVG</button><a href="studio.html?edit='+i+'">Вариант ↗</a><button>Удалить</button></div>'
   list.append(card)
   const canvas=card.querySelector('canvas')
   paint(canvas,c)
   const [pic,txt,svg,del]=card.querySelectorAll('button')
   pic.onclick=async()=>{
    await photos[c.wall].decode();paint(canvas,c)
    const link=document.createElement('a');link.href=canvas.toDataURL();link.download=q.text+'.png';link.click()
   }
   txt.onclick=()=>download(q.text+'.txt',['БЛИК · деморасчёт без доставки и замера',q.text+' · '+tones[c.color]+' · '+c.width+' × '+q.height+' см',...parts(q).map(([n,v])=>n+' — '+rub(v)),'Итого '+rub(q.total),'Предварительный эскиз. Проверьте габариты и радиусы гиба с технологом.'].join('\n'))
   svg.onclick=()=>download(q.text+'.svg',vector(c,q),'image/svg+xml')
   del.onclick=()=>{const next=variants.filter((_,j)=>i!==j);if(save(key,next)){variants=next;show()}else del.textContent='Не удалось удалить'}
  })
 }
 show()
}

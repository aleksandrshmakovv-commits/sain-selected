import {$,read,save,esc} from '../assets/ui.js'
import {sample,inspect,scratch,W,H} from './vision.js'
const frames=Array.from({length:6},(_,i)=>sample(i)),key='caliber.records'
const records=read(key,[]),log=Array.isArray(records)?records.slice(0,50):[]
const fmt=n=>n.toFixed(2).replace('.',','),id=i=>'МК-0'+(i+1)
const update=()=>$('#count').textContent=log.length?'('+log.length+')':''
update()
function render(canvas,data,r){
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(W,H)
 for(let i=0;i<data.length;i++){
  const v=data[i]
  img.data.set([v,v,v+1,255],i*4)
 }
 ctx.putImageData(img,0,0)
 if(!r)return
 ctx.save();ctx.strokeStyle='#fff9';ctx.fillStyle='#fff';ctx.font='15px monospace';ctx.textAlign='center'
 function line(x,y,a,b){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
 function text(s,x,y){ctx.fillStyle='#141414e0';ctx.fillRect(x-ctx.measureText(s).width/2-6,y-14,ctx.measureText(s).width+12,21);ctx.fillStyle='white';ctx.fillText(s,x,y+2)}
 ctx.font='12px monospace'
 for(let i=0;i<=120;i+=2){
  const a=i*5,major=i%10===0
  line(100+a,3,100+a,major?14:9)
  if(major)ctx.fillText(i,100+a,27)
  if(i>80)continue
  line(3,80+a,major?14:9,80+a)
  if(major)ctx.fillText(i,29,84+a)
 }
 ctx.font='16px monospace'
 line(100,53,700,53);line(100,43,100,78);line(700,43,700,78);text('120,00 мм',400,56)
 line(65,80,65,480);line(55,80,98,80);line(55,480,98,480)
 ctx.save();ctx.translate(65,280);ctx.rotate(-Math.PI/2);text('80,00 мм',0,4);ctx.restore()
 ctx.setLineDash([4,6]);ctx.strokeStyle='#ffffff85';line(400,77,400,490);line(93,280,710,280);ctx.setLineDash([])
 ctx.translate(r.cx,280);ctx.rotate(-.33)
 ctx.strokeStyle=r.rows[2].fail?'#ff5114':'white';ctx.lineWidth=2
 line(-r.rad,0,r.rad,0);for(const x of [-r.rad,r.rad])line(x,-6,x,6)
 text('Ø '+fmt(r.rows[2].value),0,-7);ctx.restore()
 ctx.strokeStyle='#ff4500';ctx.lineWidth=3
 if(r.rows[2].fail||r.rows[3].fail){ctx.beginPath();ctx.arc(r.cx,280,r.rad+3,0,Math.PI*2);ctx.stroke()}
 for(const m of r.marks)ctx.strokeRect(m.x1-7,m.y1-7,m.x2-m.x1+14,m.y2-m.y1+14)
}
function report(r){
 const rows=r.rows.map(a=>'<tr class="'+(a.fail?'fail':'')+'"><td>'+a.name+'</td><td>'+fmt(a.nominal)+'</td><td>'+fmt(a.value)+'</td><td>'+fmt(a.value-a.nominal)+'</td><td>'+(a.fail?'×':'✓')+'</td></tr>').join('')
 const flags=r.rows.filter(a=>a.fail).map(a=>a.name+' вне допуска').concat(r.marks.map(m=>m.type+' · '+fmt(m.area)+' мм²'))
 return '<table><thead><tr><th>Параметр</th><th>План</th><th>Факт</th><th>Δ, мм</th><th></th></tr></thead><tbody>'+rows+'</tbody></table><h2>Контроль</h2>'+(flags.length?flags.map(s=>'<div class="mark fail">⚠ '+s+'</div>').join(''):'<div class="mark">Отклонений не обнаружено</div>')
}
function replay(i,strokes){
 const data=frames[i].slice()
 for(const line of strokes) scratch(data,...line)
 return data
}
const v=$('#viewer')
if(v){
 let i=1,layer=true,drawing=false,prev=null,strokes=[],r,data,decision
 const tol=$('#tol'),strip=$('#strip')
 function refresh(){
  r=inspect(data,Number(tol.value))
  render(v,data,layer?r:null)
  $('#part').textContent=id(i)
  $('#report').innerHTML=report(r)
  $('#result').textContent=r.review?'На проверку':'В допуске'
  $('#status').textContent='Решение принимает оператор. Запись только в этом браузере.'
  $('#reset').disabled=!strokes.length
 }
 function select(j){
  i=j;strokes=[];data=frames[i].slice()
  Array.from(strip.children).forEach((b,k)=>b.setAttribute('aria-pressed',k===j));refresh()
 }
 frames.forEach((f,j)=>{
  const b=document.createElement('button')
  b.innerHTML='<canvas width="800" height="560"></canvas>0'+(j+1)
  render(b.firstChild,f);strip.append(b);b.onclick=()=>select(j)
 })
 select(i);tol.onchange=refresh
 $('#layer').onclick=e=>{layer=!layer;e.target.setAttribute('aria-pressed',layer);render(v,data,layer?r:null)}
 $('#draw').onclick=e=>{
  drawing=!drawing;e.target.setAttribute('aria-pressed',drawing);v.classList.toggle('drawing',drawing)
  $('#hint').textContent=drawing?'Проведите по металлу':'Серия МК-12 / 6 кадров'
  $('#hint').classList.toggle('live',drawing)
 }
 $('#reset').onclick=()=>select(i)
 function add(e){
  const box=v.getBoundingClientRect(),point=[Math.round((e.clientX-box.left)*W/box.width),Math.round((e.clientY-box.top)*H/box.height)]
  if(strokes.length>=800){$('#hint').textContent='Лимит линий · нажмите Сброс';return}
  const line=[...(prev||point),...point]
  strokes.push(line);scratch(data,...line);prev=point;render(v,data)
 }
 v.onpointerdown=e=>{if(drawing&&e.isPrimary){v.setPointerCapture(e.pointerId);prev=null;add(e)}}
 v.onpointermove=e=>{if(v.hasPointerCapture(e.pointerId))add(e)}
 v.onpointerup=v.onpointercancel=v.onlostpointercapture=()=>{prev=null;refresh()}
 const modal=$('dialog'),note=$('textarea')
 function ask(accept){
  decision=accept
  $('#decision').textContent=id(i)+(accept?' · Принять':' · В брак')
  $('#summary').textContent=accept===r.review?'Решение расходится с проверкой. Укажите причину.':'Решение совпадает с проверкой. Комментарий по желанию.'
  $('#message').textContent='';note.value='';note.required=accept===r.review
  modal.showModal()
 }
 $('#yes').onclick=()=>ask(true);$('#no').onclick=()=>ask(false)
 $('#cancel').onclick=()=>modal.close()
 $('form').onsubmit=e=>{
  e.preventDefault()
  if(note.required&&!note.value.trim()){$('#message').textContent='Нужна причина.';return}
  const entry={frame:i,strokes,tolerance:+tol.value,time:new Date().toISOString(),result:r,accept:decision,note:note.value.trim()}
  const next=[entry,...log].slice(0,50)
  if(!save(key,next)){$('#message').textContent='Нет места в хранилище браузера. Решение не записано.';return}
  log.splice(0,log.length,...next);update();modal.close()
  $('#status').innerHTML='Решение сохранено. <a href="protocol.html">Открыть протокол →</a>'
 }
}else{
 $('.export').disabled=!log.length
 $('.export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({series:'МК-12',synthetic:true,scalePxPerMm:5,records:log},null,2)],{type:'application/json'}));a.download='caliber.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 }
 if(!log.length)$('#log').textContent='Решений пока нет. Откройте образец и подтвердите результат.'
 for(const item of log){
  const row=document.createElement('article')
  row.innerHTML='<div><canvas width="800" height="560"></canvas><small>'+esc(new Date(item.time).toLocaleString('ru-RU'))+' · ±'+fmt(item.tolerance)+' мм</small></div><div><h2>'+id(item.frame)+' / '+(item.accept?'Принято':'В брак')+'</h2><p>'+esc(item.note||'Без комментария')+'</p>'+report(item.result)+'</div>'
  $('#log').append(row);render(row.querySelector('canvas'),replay(item.frame,item.strokes),item.result)
 }
}

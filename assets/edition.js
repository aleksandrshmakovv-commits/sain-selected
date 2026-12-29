const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const menu=one('.menu')
function toggle(v){menu.setAttribute('aria-expanded',String(v))}
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}})
one('[data-about]').onclick=()=>one('#about').showModal()
for(const d of all('dialog')){
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
}
one('#about .back').onclick=()=>one('#about').close()
for(const b of all('[data-zoom]'))b.onclick=()=>{
 const img=b.querySelector('img')
 one('#zoom img').src=img.src;one('#zoom img').alt=img.alt
 one('#zoom p').textContent=img.alt
 one('#zoom').showModal()
}
const groups=all('[data-group]')
const categories=['all','sites','tools','art','architecture']
const url=new URL(location.href)
function param(k,v){
 if(v===null)url.searchParams.delete(k);else url.searchParams.set(k,v)
 url.hash=location.hash
 history.replaceState(null,'',url)
}
function mark(list,active){list.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)))}
if(groups.length){
 const cards=all('.card')
 function filter(k){
  if(!categories.includes(k))k='all'
  groups.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===k)))
  for(const c of cards){
   c.hidden=k!=='all'&&c.dataset.kind!==k
   c.href=c.getAttribute('href').split('?')[0]+(k!=='all'?'?from='+k:'')
  }
  one('sup').textContent=cards.filter(c=>!c.hidden).length
 }
 filter(url.searchParams.get('group'))
 groups.forEach(b=>b.onclick=()=>{filter(b.dataset.group);param('group',b.dataset.group==='all'?null:b.dataset.group)})
 const slides=all('.slide'),stage=one('.feature')
 let index=0,x,y
 function shift(n){
  index=(index+n+slides.length)%slides.length
  slides.forEach((s,i)=>s.hidden=i!==index)
  one('#count').textContent='0'+(index+1)+' / 0'+slides.length
 }
 all('[data-move]').forEach(b=>b.onclick=()=>shift(+b.dataset.move))
 stage.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true})
 stage.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-x
  if(Math.abs(dx)>55&&Math.abs(e.changedTouches[0].clientY-y)<40)shift(dx>0?-1:1)
 },{passive:true})
 stage.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){shift(e.key==='ArrowRight'?1:-1);if(e.target.tagName==='A')slides[index].querySelector('a').focus()}
 })
}else{
 const from=url.searchParams.get('from')
 if(categories.includes(from))all('.back').forEach(a=>{a.href='../?group='+from+'#works';if(a.textContent.includes('Все'))a.textContent='← К подборке'})
}
if(one('#source')){
 const models=JSON.parse(one('#source').textContent)
 const choices=all('[data-choose]')
 function show(i,j){
  if(!models[i]||!Number.isInteger(i))i=0
  const [name,images]=models[i]
  if(!images[j]||!Number.isInteger(j))j=0
  mark(choices,i)
  if(one('#modes').dataset.model!==String(i)){
   one('#modes').dataset.model=i
   one('#modes').replaceChildren(...images.map(([text],n)=>{
    const b=document.createElement('button')
    b.textContent=text;b.onclick=()=>{show(i,n);param('view',n)}
    return b
   }))
  }
  mark(all('#modes button'),j)
  one('#display').src='../'+images[j][1]
  const title=name+' · '+images[j][0]
  one('#display').alt=title
  one('#caption').textContent=images[j][0]==='Сравнение'?name+' · Слева первая версия, справа результат согласования тона и детализации.':title
 }
 choices.forEach((b,i)=>b.onclick=()=>{show(i,0);param('item',i);param('view',null)})
 show(Number(url.searchParams.get('item')),Number(url.searchParams.get('view')))
}

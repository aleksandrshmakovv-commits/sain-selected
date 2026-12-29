(() => {
  const q = s => document.querySelector(s)
  const shots = Array.from(document.querySelectorAll('.stage .picture'))
  const tabs = Array.from(document.querySelectorAll('.angles button'))
  const tray = q('.other')
  const modal = q('#zoom')
  const nodes = [...shots, q('.diagram')]
  const images = nodes.map(el => el.querySelector('img'))
  const rail = document.createElement('div')
  rail.className = 'rail'
  rail.innerHTML = '<button aria-label="Предыдущий вид">←</button><button aria-label="Следующий вид">→</button>'
  const caption = modal.querySelector('p')
  caption.setAttribute('aria-live','polite')
  rail.insertBefore(caption,rail.lastChild)
  modal.append(rail)
  modal.setAttribute('aria-label','Ракурсы и конструктивная схема')
  const address = new URL(location.href)
  let current = 0, enlarged = 0
  function select(i, persist=true) {
    current=i
    shots.forEach((el,j) => {
      el.hidden=j!==i
      tabs[j].setAttribute('aria-pressed',String(j===i))
    })
    const other=1-i
    const label=tabs[other].lastChild.textContent
    tray.querySelector('span').textContent=label
    tray.querySelector('img').src=images[other].src
    tray.setAttribute('aria-label','Показать ракурс «'+label+'»')
    q('.status').textContent=images[i].alt
    if (persist) {
      if (i===1) address.searchParams.set('view','b')
      else address.searchParams.delete('view')
      address.hash=location.hash
      history.replaceState(null,'',address)
    }
  }
  function enlarge(i) {
    enlarged=(i+nodes.length)%nodes.length
    const img=images[enlarged]
    modal.classList.toggle('diagram-open',enlarged===2)
    const big=modal.querySelector('img')
    big.src=img.src
    big.alt=img.alt
    caption.textContent=(enlarged+1)+' / 3 · '+img.alt
    if(!modal.open) modal.showModal()
  }
  function gestures(el,step) {
    let start
    el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
    el.addEventListener('touchend',e=>{
      if(!start)return
      let dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
      start=null
      if(Math.abs(dx)>52&&Math.abs(dy)<44)step(dx>0?-1:1)
    },{passive:true})
  }
  select(address.searchParams.get('view')==='b'?1:0,false)
  tabs.forEach((tab,i)=>{tab.onclick=()=>select(i)})
  tray.onclick=()=>{
    select(1-current)
    if(matchMedia('(max-width:920px)').matches) {
      shots[current].focus({preventScroll:true})
      q('.stage').scrollIntoView({block:'center'})
    }
  }
  nodes.forEach((node,i)=>{node.onclick=()=>enlarge(i)})
  rail.firstChild.onclick=()=>enlarge(enlarged-1)
  rail.lastChild.onclick=()=>enlarge(enlarged+1)
  gestures(q('.stage'),()=>select(1-current))
  gestures(modal.querySelector('img'),delta=>enlarge(enlarged+delta))
  document.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return
    if(modal.open)enlarge(enlarged+(e.key==='ArrowLeft'?-1:1))
    else if(e.target.closest('.exterior')){
      select(1-current)
      tabs[current].focus()
    }else return
    e.preventDefault()
  })
})()

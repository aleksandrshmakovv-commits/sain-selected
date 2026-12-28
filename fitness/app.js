const menu=document.querySelector('.menu'),nav=document.querySelector('header nav');
function toggle(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open);menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!nav.contains(e.target))toggle(false)});
const thumbs=[...document.querySelectorAll('.thumbs button')],images=document.querySelectorAll('.photos img');
thumbs.forEach((b,i)=>b.onclick=()=>{thumbs.forEach((btn,j)=>{btn.setAttribute('aria-pressed',j===i);images[j].classList.toggle('active',j===i)})});
const feature=document.querySelector('.feature img');
document.querySelectorAll('details').forEach((el,i)=>el.ontoggle=()=>{
 if(!el.open)return;
 feature.src=['strength.webp','boxing.webp','mobility.webp'][i];feature.alt=el.querySelector('summary').textContent;
});

if(document.querySelector('#visits')){
 const input=document.querySelector('#visits')
 input.oninput=()=>{const v=+input.value,[name,cost]=v<=4?['Базовый',4900]:v<=8?['Оптимальный',7900]:['Безлимитный',11900]
 document.querySelector('#rate').textContent=v<1||v>31||!Number.isInteger(v)?'Введите от 1 до 31.':name+' · около '+Math.round(cost/v)+' ₽ за посещение'}
 input.oninput()
}

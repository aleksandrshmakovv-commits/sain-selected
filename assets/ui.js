export const $=s=>document.querySelector(s)
export const num=n=>n.toLocaleString('ru-RU')
export const rub=n=>num(n)+' ₽'
export function download(name,data,type='text/plain'){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\uFEFF',data],{type:type+';charset=utf-8'}))
 link.download=name
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export function read(k,fallback){
 try{return JSON.parse(localStorage.getItem('sain.b2b.'+k))??fallback}catch{return fallback}
}
export function save(k,v){
 try{localStorage.setItem('sain.b2b.'+k,JSON.stringify(v));return true}catch{return false}
}
export function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
export function modal(title,html){
 const d=$('dialog')
 d.innerHTML='<button class="close" aria-label="Закрыть">×</button><h2>'+esc(title)+'</h2>'+html
 d.querySelector('button').onclick=()=>d.close()
 if(!d.open)d.showModal()
}

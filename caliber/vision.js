// Grayscale fixture generator. Inspection below receives pixels only.
export const W=800,H=560,scale=5
const bolts=[[162,142],[638,142],[162,418],[638,418]]
export function sample(n){
 const plane=new Uint8Array(W*H)
 let seed=91+n
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 const dx=n===4?9:0,r=n===2?107:n===5?102:100
 for(let y=0;y<H;y++){
  const strip=rand()*13
  let grain=0
  for(let x=0;x<W;x++){
   const u=Math.abs(x+.5-400),v=Math.abs(y+.5-280)
   const rim=47-Math.hypot(Math.max(0,u-253),Math.max(0,v-153))
   let edge=Math.min(rim,Math.hypot(x+.5-400-dx,y+.5-280)-r)
   if(u>185&&v>80)edge=Math.min(edge,Math.hypot(u-238,v-138)-28)
   grain=grain*.88+rand()*7
   const metal=168+22*Math.sin((x-.5*y)/70)+11*Math.cos(x/33+y/69)+strip+grain+rand()*25
   const bevel=edge<5?Math.cos(edge*1.5)*45+25:edge<9?-21:0
   plane[y*W+x]=edge<0?16+rand()*9+5*Math.cos(y/42):Math.max(90,Math.min(251,metal+bevel))
  }
 }
 if(n===1){
  scratch(plane,542,328,589,208,2.4)
  scratch(plane,547,320,575,263,1)
 }
 if(n===3)scratch(plane,218,310,227,314,15)
 return plane
}
export function scratch(plane,x,y,a,b,r=3){
 const steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)))
 for(let i=0;i<=steps;i++){
  const u=Math.round(x+(a-x)*i/steps),v=Math.round(y+(b-y)*i/steps)
  for(let dy=-r|0;dy<=r;dy++)for(let dx=-r|0;dx<=r;dx++){
   const X=u+dx,Y=v+dy,k=Y*W+X
   if(X>=0&&X<W&&Y>=0&&Y<H&&plane[k]>38&&dx*dx+dy*dy<=r*r)plane[k]=45+Math.round(22*Math.abs(dx)/r)
  }
 }
}
export function inspect(data,tol){
 if(data?.length!==W*H||!Number.isFinite(tol)||tol<=0)throw Error('Проверьте кадр и допуск')
 function run(x,y,dx,dy,metal){
  let d=0
  while(x>=0&&x<W&&y>=0&&y<H&&(data[y*W+x]>38)===metal){d++;x+=dx;y+=dy}
  return d
 }
 const left=run(0,280,1,0,false),top=run(400,0,0,1,false)
 const width=W-left-run(W-1,280,-1,0,false),height=H-top-run(400,H-1,0,-1,false)
 const a=400-run(399,280,-1,0,false),b=400+run(400,280,1,0,false)
 if(width<=0||height<=0||b<=a||b-a>width*.8)throw Error('Кромки не найдены')
 const cx=(a+b)/2,rad=(b-a)/2
 const rows=[['Длина',120,width/scale],['Ширина',80,height/scale],['Диаметр',40,2*rad/scale],['Смещение X',0,(cx-left-width/2)/scale]].map(([name,nominal,value])=>({name,nominal,value,fail:Math.abs(value-nominal)>tol+1e-8}))
 // Inspect the interior ROI, excluding a margin at all edges and bores.
 const mask=new Uint8Array(W*H)
 for(let y=top+12;y<top+height-12;y++)for(let x=left+12;x<left+width-12;x++){
  const k=y*W+x
  if(data[k]>=78||data[k]<=38||Math.hypot(x-cx,y-280)<rad+9||bolts.some(([u,v])=>Math.hypot(x-u,y-v)<38))continue
  mask[k]=1
 }
 const marks=[]
 for(let i=0;i<mask.length;i++)if(mask[i]){
  let count=0,x1=W,y1=H,x2=0,y2=0
  let xx=0,yy=0,xy=0,sx=0,sy=0
  const stack=[i];mask[i]=0
  while(stack.length){
   const k=stack.pop(),x=k%W,y=Math.floor(k/W)
   count++;x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)
   sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y
   for(const n of [k-1,k+1,k-W,k+W])if(mask[n]){mask[n]=0;stack.push(n)}
  }
  const area=count/scale**2
  if(area<1.2)continue
  const vx=xx/count-(sx/count)**2,vy=yy/count-(sy/count)**2,cov=xy/count-sx*sy/count**2
  const d=Math.hypot(vx-vy,2*cov),ratio=Math.sqrt((vx+vy+d)/Math.max(.01,vx+vy-d))
  marks.push({x1,y1,x2,y2,area,type:ratio>=4?'Царапина':'Пятно'})
 }
 return {rows,marks,cx,rad,review:marks.length>0||rows.some(r=>r.fail)}
}

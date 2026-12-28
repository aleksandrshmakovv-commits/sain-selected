/* SAIN — orthographic 3D mesh viewer, depth-rendered on the CPU. No network or WebGL required. */
function makeScene(canvas,params) {
 const context=canvas.getContext('2d',{alpha:true}), PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 let yaw=params.angle,tilt=params.tilt||.36,smoothTurn=0,raf=null,drag=null,faces=[],marks=[],width,height,buffer,depth,pixels,xCenter,yCenter,scale,cosA,sinA,cosT,sinT;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const shade=(color,light=1)=>{let n=typeof color==='string'?parseInt(color.slice(1),16):color;return 0xff000000|Math.min(255,Math.round((n>>16)*light))|Math.min(255,Math.round(((n>>8)&255)*light))<<8|Math.min(255,Math.round((n&255)*light))<<16};
 function face(points,col,light=1){faces.push([points,shade(col,light)])}
 function box(x,y,z,w,h,d,c,rz=0,rx=0,ry=0){
  const u=Math.cos(rz),v=Math.sin(rz),s=Math.sin(rx),q=Math.cos(rx),a=Math.cos(ry),b=Math.sin(ry);
  const pts=[];
  for(let i=0;i<8;i++){const X=(i&1?.5:-.5)*w,Y=(i&2?.5:-.5)*h,Z=(i&4?.5:-.5)*d;
   let xx=X*u-Y*v, yy=X*v+Y*u, zz=yy*s+Z*q;
   pts.push([x+xx*a-zz*b,y+yy*q-Z*s,z+xx*b+zz*a]);
  }
  for(const [a,b,c1,d,m] of [[0,2,6,4,.72],[1,3,7,5,.98],[0,1,5,4,.54],[2,3,7,6,1.10],[0,1,3,2,.81],[4,5,7,6,.86]])face([pts[a],pts[b],pts[c1],pts[d]],c,m)
 }
 function cone(x,y,z,r,h,c,n=8,tip=0,phase=0){
 const point=(k,up)=>[x+(up?tip:r)*Math.cos(phase+2*PI*k/n),y+(up?h:0),z+(up?tip:r)*Math.sin(phase+2*PI*k/n)];
 const top=[];
 for(let i=0;i<n;i++){let p=[point(i,0),point(i+1,0),point(i+1,1)];if(tip)p.push(point(i,1));face(p,c,.87+.22*Math.cos(phase+2*PI*(i+.5)/n));top.push(point(i,1))}if(tip)face(top,c,1.07)
 }
 function project([x,y,z]){const n=x*sinA+z*cosA;return [xCenter+scale*(x*cosA-z*sinA),yCenter+scale*(sinT*n-cosT*y),cosT*n+sinT*y]}
 function triangle(a,b,c,color){
 const left=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),right=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0]))),top=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),bottom=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));
 const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-cx*by;
 if(Math.abs(det)<.01||left>right||top>bottom)return;
 const ux=cy/det,uy=-cx/det,vx=-by/det,vy=bx/det;
 let lu=ux*(left-a[0])+uy*(top-a[1]),lv=vx*(left-a[0])+vy*(top-a[1]);
 const dz1=b[2]-a[2],dz2=c[2]-a[2];
 for(let y=top;y<=bottom;y++,lu+=uy,lv+=vy){
  let u=lu,v=lv,i=y*width+left;for(let x=left;x<=right;x++,i++,u+=ux,v+=vx){if(u<-.00001||v<-.00001||u+v>1.00001)continue;const z=a[2]+u*dz1+v*dz2;if(z>depth[i]){pixels[i]=color;depth[i]=z}}
 }
 }
 function draw(){
  raf=null;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const density=drag||smoothTurn?Math.min(1,760/w):Math.min(2,1550/w);
  let iw=Math.max(1,Math.round(w*density)),ih=Math.max(1,Math.round(h*density));
  if(iw!==width||ih!==height){width=canvas.width=iw;height=canvas.height=ih;buffer=context.createImageData(width,height);depth=new Float32Array(width*height);pixels=new Uint32Array(buffer.data.buffer)}
  pixels.fill(0);depth.fill(-Infinity);cosA=Math.cos(yaw);sinA=Math.sin(yaw);cosT=Math.cos(tilt);sinT=Math.sin(tilt);xCenter=0;yCenter=0;scale=1;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  const shaped=[];
  for(const [pts,color] of faces){
    const p=pts.map(project);shaped.push([p,color]);
    for(const v of p){if(minX>v[0])minX=v[0];if(maxX<v[0])maxX=v[0];if(minY>v[1])minY=v[1];if(maxY<v[1])maxY=v[1]}
  }
  if(!shaped.length){context.clearRect(0,0,width,height);return}
  scale=Math.min(width*.944/Math.max(1,maxX-minX),height*.903/Math.max(1,maxY-minY));
  xCenter=width/2-(minX+maxX)*scale/2;yCenter=height/2-(minY+maxY)*scale/2;
  for(const [p,color] of shaped){
   for(const v of p){v[0]=xCenter+scale*v[0];v[1]=yCenter+scale*v[1]}
   for(let i=2;i<p.length;i++)triangle(p[0],p[i-1],p[i],color)
  }
  context.putImageData(buffer,0,0);
  for(const [mark,point]of marks){const xy=project(point);mark.style.left=xy[0]/width*w+'px';mark.style.top=xy[1]/height*h+'px'}
 }
 function request(){if(!raf)raf=requestAnimationFrame(draw)}
 const api={box,face,cone,mark:(button,position)=>marks.push([button,position]),render(fn){faces=[];marks=[];fn(api);request()},turn(k){
   let a=yaw,ay=tilt,goal=k?yaw+k*.45:params.angle,gt=k?tilt:(params.tilt||.36);
   cancelAnimationFrame(smoothTurn);
   if(reduced){yaw=goal;tilt=gt;smoothTurn=0;request();return}
   const start=performance.now();function step(now){const t=1-(1-clamp((now-start)/300,0,1))**3;yaw=a+(goal-a)*t;tilt=ay+(gt-ay)*t;smoothTurn=t<1?requestAnimationFrame(step):0;request()}smoothTurn=requestAnimationFrame(step);
 }};
 canvas.onpointerdown=e=>{if(e.button)return;cancelAnimationFrame(smoothTurn);smoothTurn=0;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:yaw,t:tilt}};
 canvas.onpointermove=e=>{if(!drag)return;yaw=drag.a-(e.clientX-drag.x)*.011;tilt=clamp(drag.t+(e.clientY-drag.y)*.005,.09,1.12);request()};
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;request()};
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowDown'||e.key==='ArrowUp'){tilt=clamp(tilt+(e.key==='ArrowDown'?-.1:.1),.09,1.12);request()}else api.turn(e.key==='Home'?0:e.key==='ArrowRight'?1:-1)};
 for(const btn of document.querySelectorAll('[data-turn]'))btn.onclick=()=>api.turn(+btn.dataset.turn);
 new ResizeObserver(request).observe(canvas);
 return api;
}


(() => {
 const scene=makeScene(document.getElementById('scene'),{angle:.83,tilt:.29});
 const $=s=>document.querySelector(s), slider=$('#separate'),toggle=$('#assemble');
 const labels=['Кровля','Стропила','Каркас и пол','Фасады','Остекление','Фундамент'];
 const selected=labels.map(()=>true);
 let f=+slider.value/100,animation=0;
 function build({box,face}){
  const [roof,truss,frame,siding,windows,base]=selected, charcoal='#303232',black='#202224',oak='#c29560',light='#e7c194',glass='#708181';
  const walls=f*.95+.06, H=2.85, bottom=walls+.40,wallTop=bottom+H,rise=1.42, run=2.88, pitch=Math.atan(rise/run),length=Math.hypot(run,rise);
  if(base){
   for(let x=-4.5;x<=4.51;x+=2.25)for(let z=-2.45;z<=2.46;z+=2.45)box(x,-.37,z,.33,.74,.33,'#98938a');
   for(let z of [-2.45,0,2.45])box(0,.1,z,9.5,.20,.33,'#c7c4bd');
   for(let x of [-4.5,4.5])box(x,.1,0,.33,.2,5.25,'#aba8a0');
  }
  if(frame){
   box(0,.33+f*.42,0,9.6,.24,5.4,oak);
   for(let x=-4.72;x<4.8;x+=.19)box(x,.475+f*.42,0,.177,.055,5.34,x%1>.5?'#d8b27e':'#d0a570');
   for(let side of [-1,1]){
    for(let i=0;i<17;i++){let x=i*.585-4.68;if((side===1&&i===4)||(side===-1&&i===13))continue;box(x,bottom+H/2,side*2.53,.125,H,.19,i%2?oak:light)}
    for(let y of [bottom,wallTop])box(0,y,side*2.53,9.57,.14,.21,light);
    box(side*4.68,wallTop,0,.21,.15,5.1,oak);
    for(let i=-2;i<=2;i++){if(side>0&&i!==0)continue;let z=i*.84;box(side*4.68,bottom+H/2,z,.17,H,.14,light)}
    for(let z of [-1.77,1.77])box(side*2.08,bottom+H/2,z,.14,H,.13,oak);
   }
   for(let x of [-2.1,2.1])box(x,wallTop,0,.15,.13,4.97,light);
  }
  if(truss){for(let i=0;i<15;i++){
    let x=-4.85+i*9.7/14;
    for(let sign of [-1,1])box(x,wallTop+rise/2+.18+f*.95,sign*run/2,.12,.19,length, i%3===0?oak:light,0,sign*pitch);
    if(i===0||i===14||i===7)box(x,wallTop+.18+f*.95,0,.13,.15,5.66,light)
   }box(0,wallTop+rise+.08+f*.95,0,9.98,.18,.15,oak)
  }
  if(siding){for(let s of [-1,1]){
    for(let i=0;i<57;i++){let x=-4.65+i*.166;
     const hole=s===1&&(i>9&&i<17||i>31&&i<41);
     const z=s*(2.70+1.6*f);
     box(x,bottom+(hole?H*.92:H*.50),z,.161,hole?H*.16:H,.12,['#423f39','#353638','#3b3836','#494741'][i%4]);
     if(hole){box(x,bottom+.3,z,.161,.60,.12,charcoal);box(x,bottom+H*.52,z-.05,.17,H*.65,.05,glass)}
    }
   }
   for(let i=-14;i<=14;i++){const z=i*.18, h=H+rise*(1-Math.abs(z)/2.88);box(-4.77-1.6*f,bottom+h/2,z,.11,h,.173,i%2?'#393536':'#45413d')}
  }
  if(windows){let x=4.83+f*1.82;
   for(let z=-2;z<3;z++){const zz=z*1.02, tone=['#6c7d7b','#8e9386','#b7986d','#697a77','#6e7c78'][z+2];box(x,bottom+H/2,zz,.07,H,.995,tone);box(x+.037,bottom+.61,zz,.012,.82,.955,z===0?'#ab8456':'#737f7a')}
   for(let i=0;i<=5;i++){let z=i*1.02-2.55;box(x+.06,bottom+H/2,z,.14,H,.067,black)}
   face([[x,wallTop,-2.62],[x,wallTop,2.62],[x,wallTop+rise,0]],'#576766');
   box(x+.05,wallTop+.65,0,.095,1.39,.075,black);
   for(let y of [bottom,wallTop])box(x+.055,y,0,.13,.10,5.29,black);
   for(let side of [-1,1])box(x+.055,wallTop+.73,side*1.30,.13,.09,2.98,black,0,side*.495);
  }
  if(roof){let y=wallTop+rise/2+.39+f*2.3;
   for(let sign of [-1,1]){box(0,y,sign*run*.51,10.06,.14,length*1.04,charcoal,0,sign*pitch);
    for(let x=-5;x<5.03;x+=.37)box(x,y+.075,sign*(run*.51+.033),.028,.06,length*1.04,'#1f2224',0,sign*pitch);
    for(let x of [-5.03,5.03])box(x,y,sign*run*.51,.05,.22,length*1.04,black,0,sign*pitch)
   }
   box(0,y+rise*.51,0,10.18,.12,.14,black);
   box(-3.04,y+1.1,.8,.29,1.68,.31,black);
   box(-3.04,y+1.94,.8,.45,.09,.46,charcoal)
  }
 }
 function update(){
  f=+slider.value/100;$('#pct').textContent='Разборка '+slider.value+'%';
  toggle.setAttribute('aria-pressed',f>.5);toggle.querySelector('span').textContent=f>.5?'Собрать дом':'Разобрать дом';
  scene.render(build)
 }
 labels.forEach((s,i)=>{const label=document.createElement('label');label.innerHTML='<input type="checkbox" checked>'+s;
  label.firstChild.onchange=e=>{if(!e.target.checked&&selected.filter(Boolean).length===1){e.target.checked=true;return}selected[i]=e.target.checked;update()};$('#layers').append(label)
 });
 slider.oninput=()=>{cancelAnimationFrame(animation);update()};
 toggle.onclick=()=>{cancelAnimationFrame(animation);const start=performance.now(),from=f,to=f>.5?0:1;function move(ms){const step=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(ms-start)/680);slider.value=Math.round(100*(from+(to-from)*(.5-.5*Math.cos(Math.PI*step))));update();if(step<1)animation=requestAnimationFrame(move)}animation=requestAnimationFrame(move)};
 update();
})();

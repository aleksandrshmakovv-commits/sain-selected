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
 const scene=makeScene(document.querySelector('#scene'),{angle:.23,tilt:.54});
 const low=['#506447','#34543a','#526340','#40644e','#284737','#3a5738'];
 let seed=81237;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 scene.render(({box,face,cone,mark})=>{
  const keys=[...document.querySelectorAll('.pins button')];
  const places=[[-4.48,1.15],[-.65,-2.62],[3.62,.29]],tau=2*Math.PI;
  const path=(x,z,X,Z,width,y,c)=>box((x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.07,.018,width,c,0,0,Math.atan2(Z-z,X-x));
  // Continuous low-poly riverbank: a ring of triangular faces, then the weathered cliff edge.
  const coastline=[],outer=[],deep=[];
  for(let i=0;i<42;i++){
   let t=i*tau/42;let a=Math.cos(t),b=Math.sin(t),s=.957+.08*random();
   let x=Math.sign(a)*Math.pow(Math.abs(a),.73)*7*s,z=Math.sign(b)*Math.pow(Math.abs(b),.75)*4.65*s;
   const bed=z>0?1+.58*b:1.04;
   coastline.push([x,0,z]);outer.push([x*1.04,-.55,z*bed]);deep.push([x*1.04,-.83,z*bed]);
  }
  coastline.forEach((v,i)=>{
    const j=(i+1)%coastline.length,w=coastline[j],lo=[v[0]*1.026,-.56,v[2]*1.04],p=[w[0]*1.026,-.56,w[2]*1.04];
    face([[0,0,0],v,w],['#899659','#879354','#8e955a','#839555'][i%4]);
    face([lo,p,w,v],['#746448','#665b47','#7f6b49','#9e8555'][i%4]);
    face([[0,-.55,0],outer[i],outer[j]],['#4a7772','#47766f','#50847c'][i%3]);
    face([outer[i],outer[j],deep[j],deep[i]],v[2]>0?'#315654':'#6b6045');
    for(let k=0;k<4;k++){
     const a=random(),x=v[0]*a+w[0]*(1-a),z=v[2]*a+w[2]*(1-a),r=.07+.24*random();
     cone(x,-.45,z,r,.46+random()*.18,['#85816c','#766e5b','#9d9783'][k%3],6,r*.75,k);
    }
  });
  for(let i=0;i<35;i++){let x=random()*9-4.5,z=random()*1.25+4.9;if((x/6.6)**2+(z/7.1)**2<1)box(x,-.537,z,random()*.66+.1,.008,.024,'#80a498')}
  for(let i=0;i<250;i++){let x=(random()-.5)*12.4,z=(random()-.5)*8.3;if((x/6.6)**2+(z/4.5)**2<1)cone(x,.004,z,.04+.15*random(),.01,random()>.5?'#9ca466':'#7b894b',5,.088,i)}
  const pinetree=(x,z,size)=>{
    cone(x,.016,z,size*.27,.018,'#566540',7,size*.26);
    cone(x,0,z,size*.034,size*.68,'#604c38',5,size*.021);
    let wood=low[Math.floor(random()*low.length)];
    let phase=random();for(let j=0;j<4;j++)cone(x,(.18+j*.144)*size,z,(.235-j*.033)*size,(.5-j*.025)*size,wood,7,0,phase+j*.28)
  };
  const pathcolor='#cfc39a';
  [[-.1,4.52,.62,3.8],[.62,3.8,.5,2.4],[.5,2.4,-1.7,1.7],[-1.7,1.7,-3.4,2.5],[-3.4,2.5,-4.58,2.48],[.5,2.4,1.62,1.64],[1.62,1.64,3.68,1.61],[.5,2.4,.51,.1],[.51,.1,-.66,-1.35]].forEach(v=>path(...v,.27,.036,pathcolor));
  for(let i=0;i<145;i++){
   const x=(random()-.5)*13.2,z=(random()-.5)*8.9;
   if((x/6.7)**2+(z/4.45)**2>.97||places.some(([X,Z])=>Math.abs(X-x)<1.55&&Math.abs(Z-z)<1.72)||Math.abs(x-.1)<1.05||z>1.3&&Math.abs(x)<4.8)continue;
   pinetree(x,z,.63+random()*(z<-.5?2.45:1.15))
  }
  for(const [x,z,r] of [[-5.7,-1,2.42],[1.53,-2.89,2.32],[-3.14,-3.1,2.65],[1.3,-1.6,2.03],[4.54,-2.24,2.03],[5.49,1.85,1.52],[-2.65,.31,1.23],[-1.6,3.1,1.04]])pinetree(x,z,r);
  places.forEach(([x,z],i)=>{
    const r=[.91,1.01,1.1][i],w=r*.94,h=r*1.68,base=.18,midY=base+h*.5,roof=['#2c3636','#724b34','#343e37'][i];
    box(x,.08,z+.23,w*2.56,.19,2.45*r,'#946d49');
    for(let a=0;a<15;a++)box(x+(a-7)*w*.17,.187,z+.24,w*.15,.014,2.4*r,a%2?'#b18a5e':'#c09569');
    for(let s of [-1,1]){
     const b=z+s*.88*r;
     face([[x-w,base,b],[x+w,base,b],[x,base+h,b]],s>0?'#e79d52':'#a66f47');
     box(x+s*w/2,midY,z,.105,Math.hypot(w,h)+.19,2.08*r,roof,s*Math.atan(w/h));
     box(x+s*w/2,midY,z+1.05*r,.094,Math.hypot(w,h)+.16,.09,'#985f32',s*Math.atan(w/h));
     box(x+s*.36*r,base+.5*r,z+.9*r,.077,1.07*r,.1,'#4d412e');
     box(x+s*.4*r,base+.37*r,z+.889*r,.65*r,.63*r,.025,s<0?'#ffcd79':'#efb362');
    }
    box(x,base+.77*r,z+.93*r,w*1.16,.067,.067,'#604126');
    box(x,base+.786*r,z+.93*r,.075,h,.076,'#4a3828');
    box(x+.35*r,base+h*.83,z-.32,.145,.98*r,.145,'#262e2e');
    box(x,.08,z+1.54*r,1.15,.095,.34,'#b6824d');
    mark(keys[i],[x,base+h+.14,z])
  });
  for(let j=0;j<=16;j++)box(-.15,.05,4.44+j*.123,1.15,.08,.113,'#bb925d');
  for(const x of [-.61,.3])for(const z of [4.57,5.23,6.32])cone(x,-.66,z,.062,.97,'#815e3e',7,.067);
  for(const [x,z]of [[.13,3.39],[-2.11,2.37],[1.42,2.02],[-.52,.4],[3.21,2.1],[-4.43,2.85]]){cone(x,0,z,.05,.43,'#382f26',6,.051);cone(x,.43,z,.088,.15,'#ffb953',6,.088);cone(x,.58,z,.11,.08,'#41432e',6)}
 })
})();

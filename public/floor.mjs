// Red boundary tape is a narrow ridge on a much wider low-chroma mat.
// Coordinates are relative to the video, distances in units of video height.
const clamp=x=>Math.max(0,Math.min(1,x))
const angles=Array.from({length:90},(_,i)=>[Math.cos(i*Math.PI/90),Math.sin(i*Math.PI/90)])
export function locateFloor(rgba,w,h){
 const n=Math.min(w,h),off=Math.max(3,Math.round(n*.014))
 const red=new Int16Array(w*h),mat=new Uint8Array(w*h)
 for(let i=0,j=0;i<red.length;i++,j+=4){
  const r=rgba[j],g=rgba[j+1],b=rgba[j+2]
  red[i]=r-g
  mat[i]=+(g>99&&g>=r-43&&g>=b-18&&r>=g-18&&b>=g-55)
 }
 const pts=[]
 for(let y=off;y<h-off;y++)for(let x=off,i=y*w+x;x<w-off;x++,i++){
  const c=red[i]
  if(c<14||rgba[4*i]<85||rgba[4*i]<rgba[4*i+2]-3||2*c+rgba[4*i+2]-rgba[4*i+1]<25)continue
  const ridge=d=>mat[i+d]&&mat[i-d]&&c-Math.max(red[i+d],red[i-d])>=12&&Math.abs(rgba[4*(i+d)+1]-rgba[4*(i-d)+1])<45
  if(ridge(off)||ridge(w*off))pts.push([x,y])
 }
 const min=Math.max(32,n*.165)
 if(pts.length<min*.48||pts.length>w*h*.074)return []
 const z=Math.ceil(Math.hypot(w,h)/2)+3,counts=new Uint16Array(2*z)
 const bins=[]
 for(const [u,v] of angles){
  counts.fill(0)
  for(const [x,y] of pts)counts[z+Math.round((u*x+v*y)/2)]++
  for(let i=2;i<counts.length-2;i++){
   const c=counts[i]+counts[i+1]
   if(c>=min*.52&&counts[i]>=counts[i+2]&&counts[i+1]>counts[i-1])bins.push([c,u,v,(i-z)*2+1])
  }
 }
 const candidates=[]
 for(let [,u,v,r] of bins.sort((a,b)=>b[0]-a[0]).slice(0,42)){
  // Refine the normal using the covariance of inlying pixels.
  let set
  for(const epsilon of [3.6,2.25,1.9]){
   set=pts.filter(([x,y])=>Math.abs(x*u+y*v-r)<epsilon)
   if(set.length<min*.46)break
   let x=0,y=0,xx=0,yy=0,xy=0
   for(const [a,b] of set){x+=a;y+=b;xx+=a*a;yy+=b*b;xy+=a*b}
   x/=set.length;y/=set.length
   const theta=.5*Math.atan2(2*(xy-set.length*x*y),xx-yy-set.length*(x*x-y*y))
   u=-Math.sin(theta);v=Math.cos(theta);r=x*u+y*v
  }
  if(set.length<min*.46)continue
  if(candidates.some(a=>Math.abs(u*a.u+v*a.v)>.999&&Math.abs(r-a.x*u-a.y*v)<4))continue
  const axis=set.map(([x,y])=>Math.round(x*v-y*u)).sort((a,b)=>a-b)
  let start=0,best=0,lo,hi,hit=1
  for(let i=1;i<=axis.length;i++){
   if(i===axis.length||axis[i]-axis[i-1]>n*.075){
    const span=axis[i-1]-axis[start]
    if(span>=min&&hit>=span*.62&&hit>best){best=hit;lo=axis[start];hi=axis[i-1]}
    start=i;hit=1
   }else if(axis[i]!==axis[i-1])hit++
  }
  if(!best)continue
  const x=u*r+v*(lo+hi)/2,y=v*r-u*(lo+hi)/2
  // Look well beyond the tape on both sides. The side extending into
  // carpet, not the side where the athlete happens to be, faces inward.
  const quality=sign=>{
   let sum=0
   for(let j=1;j<=12;j++)for(const s of [.027,.064,.12,.19]){
    const m=lo+(hi-lo)*j/13,k=r+sign*s*n
    const a=Math.round(k*u+m*v),b=Math.round(k*v-m*u)
    if(a>=0&&b>=0&&a<w&&b<h)sum+=mat[b*w+a]
   }
   return sum/48
  }
  const a=quality(1),b=quality(-1)
  if(Math.max(a,b)<.64)continue
  const centre=u*w*.5+v*h*.65-r
  if(Math.abs(a-b)<.19&&Math.abs(centre)<n*.12)continue
  const side=Math.abs(a-b)>.18?Math.sign(a-b):Math.sign(centre)
  const width=Math.max(1.1,Math.min(2.65,set.length/(hi-lo)*.55+.45))/h
  const edge=[clamp((u*r+v*lo)/w),clamp((v*r-u*lo)/h),clamp((u*r+v*hi)/w),clamp((v*r-u*hi)/h)]
  candidates.push({u,v,x,y,best,edge,side,width})
 }
 const lines=[]
 for(const a of candidates.sort((a,b)=>b.best-a.best)){
  if(lines.some(b=>Math.abs(b.u*a.u+b.v*a.v)>.99&&Math.abs((a.x-b.x)*b.u+(a.y-b.y)*b.v)<n*.07))continue
  lines.push(a)
  if(lines.length===4)break
 }
 return lines.map(({edge,side,width})=>({edge,side,width}))
}

export function floorCamera(w,h){
 const c=document.createElement('canvas'),scale=Math.min(1,512/Math.max(w,h))
 c.width=Math.round(w*scale);c.height=Math.round(h*scale)
 const ctx=c.getContext('2d',{willReadFrequently:true}),floor=[]
 let last=-1
 return {floor,read(src,t){
  if(t-last<.185)return
  last=t
  ctx.drawImage(src,0,0,c.width,c.height)
  const lines=locateFloor(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
  if(lines.length)floor.push({t,lines})
 }}
}

export function validFloor(rows){
 return Array.isArray(rows)&&rows.length<=20000&&rows.every((a,i)=>Number.isFinite(a?.t)&&a.t>=0&&
  (!i||a.t>rows[i-1].t)&&Array.isArray(a.lines)&&a.lines.length<=4&&a.lines.every(l=>
   Array.isArray(l?.edge)&&l.edge.length===4&&l.edge.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&
   [1,-1].includes(l.side)&&Number.isFinite(l.width)&&l.width>0&&l.width<.04))
}

function segment(l,ratio){
 const [x,y,X,Y]=l.edge,dx=(X-x)*ratio,dy=Y-y,len=Math.hypot(dx,dy)
 if(len<.25*Math.min(1,ratio))return
 const u=-dy*l.side/len,v=dx*l.side/len
 return {...l,len,u,v,x:(x+X)*.5,y:(y+Y)*.5,dist:p=>u*(p.x-x)*ratio+v*(p.y-y)}
}
function follows(a,b,ratio,dt){
 return a.u*b.u+a.v*b.v>.995&&Math.abs(a.dist(b))<.012+dt*.21&&
  Math.hypot((a.x-b.x)*ratio,a.y-b.y)<.54*(a.len+b.len)
}
// Associate finite strips across frames. Never use the video edge as a line.
// Only interpolate between matching, observed strips on both sides of a time.
function associate(floor,ratio){
 const paths=[]
 let active=[]
 for(const row of floor){
  active=active.filter(p=>row.t-p.at(-1).t<.42)
  for(const l of row.lines){
   const a=segment(l,ratio)
   if(!a)continue
   a.t=row.t
   let path=active.find(p=>p.at(-1).t<a.t&&follows(p.at(-1),a,ratio,a.t-p.at(-1).t))
   if(!path){path=[];active.push(path);paths.push(path)}
   path.push(a)
  }
 }
 return paths.filter(p=>p.length>=3&&p.at(-1).t-p[0].t>=.35)
}
function contacts(f){
 if(f.conf<.41||f.size<.025||f.size>.37||f.flat&&f.wide>115&&!f.anchor)return []
 if(f.contacts)return f.contacts
 // Legacy pose files can still be combined with a new scan of the video.
 if(f.anchor?.visibility>=.48&&f.anchor.y>=f.hips.y+1.13*f.size)return [{...f.anchor,id:27}]
 return []
}
export function boundaryEvents({frames,floor=[],apparatus=[],falls=[],balls=[],duration},ending,range){
 const ratio=frames[0]?.ratio
 if(!(ratio>0)||!floor.length)return {events:[],samples:0}
 const from=range?.from??0,to=Math.min(range?.to??Infinity,ending?.t??duration??Infinity)
 const paths=associate(floor,ratio),contactsByTime=[]
 for(const f of frames){
  if(f.t<from||f.t>to)continue
  const points=contacts(f)
  if(points.length)contactsByTime.push({t:f.t,points,size:f.size,hips:f.hips})
 }
 const gear=[]
 for(const p of apparatus){
  if(p.t<from||p.t>to||!(p.r>0&&p.size>0&&p.count>=31))continue
  const grounded=Math.abs(p.ground)<.24
  if(!grounded&&!(p.gap<.28&&p.free===false))continue
  gear.push({t:p.t,points:[{x:p.x,y:p.y+p.r,id:0}],size:p.size,r:p.r,control:!grounded})
 }
 for(const p of balls){
  if(p.t<from||p.t>to||p.quality<18)continue
  const contact=p.ground!=null&&Math.abs(p.ground)<.19&&p.free
  if(!contact&&!p.held)continue
  gear.push({t:p.t,points:[{x:p.x,y:p.y+p.r,id:2}],size:p.size,r:p.r,control:!contact})
 }
 for(const e of falls){
  if(!e.trail||e.t<from||e.t>to)continue
  if(e.origin&&e.start>=from)gear.push({t:e.start,points:[{...e.origin,id:1}],size:e.trail[0]?.size,control:true})
  // An earlier in-bounds impact/roll starts the trail for a compact prop.
  for(const p of e.trail)if(p.t<=to&&p.grounded&&p.free)
   gear.push({t:p.t,points:[{x:p.x,y:p.y+p.r,id:1}],size:p.size,r:p.r})
 }
 gear.sort((a,b)=>a.t-b.t)
 const events=[],times=new Set()
 for(const path of paths){
  if(path[0].t>to||path.at(-1).t<from)continue
  for(const a of path)if(a.t>=from&&a.t<=to)times.add(a.t)
  for(const [key,seq] of [['body',contactsByTime],['gear',gear]]){
   let inside=[],outside=[],ready=false,index=0,lastInside=-Infinity
   for(const f of seq){
    if(f.t<path[0].t)continue
    if(f.t>path.at(-1).t)break
    while(path[index+1]?.t<f.t)index++
    const a=path[index],b=path[index+1]
    if(!b||b.t-a.t>.34)continue
    const t=(f.t-a.t)/(b.t-a.t)
    const line=segment({...a,edge:a.edge.map((x,i)=>x+(b.edge[i]-x)*t),width:Math.max(a.width,b.width)},ratio)
    if(!line)continue
    const observed=[]
    for(const p of f.points){
     if(!(p.x>0&&p.x<1&&p.y>0&&p.y<1))continue
     const along=(p.x-line.x)*ratio*line.v-(p.y-line.y)*line.u
     if(Math.abs(along)>line.len*.5+.14*f.size)continue
     const ankle=p.id===27||p.id===28
     // The raised ankle is only a proxy for the sole. Be conservative on
     // the far boundary, where an ankle can project beyond the tape.
     const allowance=ankle ? .115+.22*Math.max(0,line.v) : p.id===15||p.id===16 ? .12 : .055
     const d=line.dist(p)
     observed.push({p,d,margin:line.width+Math.max(.002,allowance*f.size)})
    }
    if(!observed.length)continue
    const q=observed.sort((p,q)=>p.d-q.d)[0]
    // Airborne points cannot incur a penalty or reset an existing exit.
    if(f.control){
     if(!ready&&!outside.length&&q.d>q.margin+f.size){
      ready=true;lastInside=f.t
     }
     continue
    }
    if(q.d>q.margin){
     outside=[]
     if(f.t-lastInside>.34)inside=[]
     lastInside=f.t
     inside.push(f)
     if(inside.length>=2&&f.t-inside[0].t>=(key==='gear'?.09:.22))ready=true
     continue
    }
    inside=[]
    if(q.d>=-q.margin||!ready||f.t-lastInside>1.45){outside=[];continue}
    const prev=outside.at(-1)
    if(prev){
     if(f.t-prev.t<.043)continue
     if(f.t-prev.t>.23||Math.abs(f.size/prev.size-1)>.31||q.p.id!==prev.p.id||
       Math.abs(q.d-prev.d)>(key==='gear'?.72:.34)*f.size||
       Math.hypot((q.p.x-prev.p.x)*ratio,q.p.y-prev.p.y)>(key==='gear'?.95:.65)*f.size||
       f.r&&Math.abs(f.r/prev.r-1)>.24)outside=[]
    }
    outside.push({...f,...q,edge:line.edge})
    const first=outside[0]
    if(outside.length<2||f.t-first.t<.087)continue
    if(key==='body'&&outside.length<3&&Math.abs(q.d-first.d)>.1*f.size)continue
    const mark=outside.reduce((a,b)=>a.d<b.d?a:b)
    const label=key==='gear'?'수구':mark.p.id<17?'손':'발'
    if(!events.some(e=>e.lineSubject===key&&Math.abs(mark.t-e.t)<.5)){
     events.push({code:'lineOut',lineSubject:key,t:mark.t,x:mark.p.x,y:mark.p.y,start:first.t,end:f.t,
      edge:mark.edge,action:label+' 라인 아웃',metric:'선 밖 접촉 '+outside.length+'프레임',
      why:label+(label==='수구'?'가':'이')+' 경계선 바깥쪽 바닥에 닿은 모습이 이어집니다.'})
    }
    ready=false
    outside=[]
   }
  }
 }
 return {events:events.sort((a,b)=>a.t-b.t),samples:times.size}
}

// Recover the square only when all four finite lines enclose the carpet.
// Each corner must be supported by both adjacent strips. A broadcast crop
// or a room with a second set of red lines cannot define a missing zone.
function squareView(row,ratio){
 if(row.lines.length!==4)return
 const edges=row.lines.map(l=>segment(l,ratio))
 if(edges.some(a=>!a||a.len<.32))return
 const points=[]
 const onStrip=(l,p)=>{
  const [x,y,X,Y]=l.edge
  const fraction=((p.x-x)*(X-x)*ratio*ratio+(p.y-y)*(Y-y))/(l.len*l.len)
  return fraction>=-.18&&fraction<=1.18
 }
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
  const a=edges[i],b=edges[j],det=a.u*b.v-a.v*b.u
  if(Math.abs(det)<.31)continue
  const r=a.u*a.x*ratio+a.v*a.y,s=b.u*b.x*ratio+b.v*b.y
  const p={x:(b.v*r-a.v*s)/det/ratio,y:(a.u*s-b.u*r)/det}
  if(p.x<0||p.x>1||p.y<0||p.y>1||!onStrip(a,p)||!onStrip(b,p)||edges.some(l=>l.dist(p)<-.002))continue
  points.push(p)
 }
 if(points.length!==4)return
 const [a,b,c,d]=points.sort((a,b)=>a.y-b.y)
 const [tl,tr]=a.x<b.x?[a,b]:[b,a],[bl,br]=c.x<d.x?[c,d]:[d,c]
 if(Math.min(bl.y,br.y)-Math.max(tl.y,tr.y)<.27||
    Math.min(tr.x-tl.x,br.x-bl.x)<.28||Math.max(Math.abs(a.y-b.y),Math.abs(c.y-d.y))>.13)return
 // Project the unit square onto the measured quadrilateral, then invert
 // the two linear equations at each observed foot contact.
 const dx=tl.x-tr.x+br.x-bl.x,dy=tl.y-tr.y+br.y-bl.y
 const u=tr.x-br.x,v=tr.y-br.y,w=bl.x-br.x,z=bl.y-br.y
 const den=u*z-w*v
 if(Math.abs(den)<.054)return
 const g=(dx*z-w*dy)/den,h=(u*dy-dx*v)/den
 if(Math.min(1+g,1+h,1+g+h)<.35)return
 return {corners:[tl,tr,br,bl],t:row.t,project(p){
  const ax=tr.x-tl.x+g*(tr.x-p.x),ay=tr.y-tl.y+g*(tr.y-p.y)
  const bx=bl.x-tl.x+h*(bl.x-p.x),by=bl.y-tl.y+h*(bl.y-p.y)
  const k=ax*by-ay*bx,x=p.x-tl.x,y=p.y-tl.y
  return [(x*by-y*bx)/k,(ax*y-ay*x)/k]
 }}
}

// Use the five regions in the space-use diagram, with an outward margin.
// Losing the feet near a zone, a cut or an unsupported interval abstains.
export function floorCoverage(frames,floor,window){
 const {from,to}=window,seconds=to-from,ratio=frames[0]?.ratio
 if(!ratio||seconds<74||seconds>96||!floor?.length)return
 const maps=floor.filter(row=>row.t>=from-.24&&row.t<=to+.24).map(row=>squareView(row,ratio)).filter(Boolean)
 if(maps.length<seconds*2||maps[0].t>from+.32||maps.at(-1).t<to-.32||
    maps.some((m,i)=>i&&(m.t-maps[i-1].t>.52||m.corners.some((p,k)=>{
     const q=maps[i-1].corners[k]
     return Math.hypot((p.x-q.x)*ratio,p.y-q.y)>.025
    }))))return
 const zones=[[0,0],[1,0],[1,1],[0,1],[.5,.5]].map(([x,y])=>({x,y,min:Infinity}))
 let j=0,count=0,last=from
 for(const f of frames){
  if(f.t<from||f.t>to)continue
  const feet=contacts(f).filter(p=>p.id>=27)
  if(!feet.length)continue
  while(j+1<maps.length&&Math.abs(maps[j+1].t-f.t)<Math.abs(maps[j].t-f.t))j++
  if(Math.abs(maps[j].t-f.t)>.24)continue
  if(f.t-last>.45)return
  last=f.t
  count++
  for(const foot of feet){
   const [x,y]=maps[j].project(foot)
   if(!Number.isFinite(x+y)||Math.min(x,y)<-.08||Math.max(x,y)>1.08)return
   for(const q of zones){
    const dist=Math.hypot(q.x-x,q.y-y)
    if(dist<q.min){q.min=dist;q.point=foot;q.t=f.t}
   }
  }
 }
 if(count<seconds*3.5||to-last>.45)return
 const absent=zones.filter(q=>q.min>(q.x===.5?.26:.44))
 if(!absent.length)return
 const q=absent[0],place=q.x===.5?'중앙':(q.y?'화면 아래쪽 ':'화면 위쪽 ')+(q.x?'오른편':'왼편')
 return {code:'floorUse',t:q.t,x:q.point.x,y:q.point.y,action:'경기장 활용',routineStart:from,routineEnd:to,
  metric:'이동이 닿지 않은 구역 '+absent.length+'곳',
  why:place+' 구역에 들어간 발 위치가 보이지 않습니다. 가장 가까이 갔던 장면입니다.'}
}

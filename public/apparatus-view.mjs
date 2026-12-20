import {floorOutline,validOutlines} from './reception.mjs?v=261220d'
import {lightLevel} from './performance.mjs?v=261220d'
import {studio,validFlights} from './flight.mjs?v=261220d'
import {uprightRun} from './wide.mjs?v=261220d'
// Additional image evidence for ball and clubs. Keep timestamps in seconds,
// positions in video coordinates and lengths relative to the video height.
import {raisedLeg,validLegs,supportWindows,supportProjection,validSupports,bentContour,validBent} from './ribbon.mjs?v=261220d'
import {splitReader,splitWindows,validSweeps} from './leap.mjs?v=261220d'
const mid=a=>a.sort((a,b)=>a-b)[a.length>>1]
const during=(a,b)=>p=>p.t>=a&&p.t<=b
const span=g=>g.length?g.at(-1).t-g[0].t:0
const chunks=(v,gap,ok=()=>true)=>{
 const all=[]
 for(const p of v){
  const a=all.at(-1)?.at(-1)
  if(!a||p.t-a.t>gap||!ok(a,p))all.push([])
  all.at(-1).push(p)
 }
 return all
}
const distance=(a,b,r)=>Math.hypot((a.x-b.x)*r,a.y-b.y)
const axes=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])
// Metallic finishes have highlights and a dark lower hemisphere. Test hue
// across the disk and contrast across its perimeter separately. A warm
// costume or an isolated highlight is not evidence of a ball.
function spots(w,h){
 const mask=new Uint8Array(w*h),queue=new Int32Array(w*h)
 return (buf,t)=>{
  const list=[]
  for(let i=w+1;i<w*(h-1)-1;i++){
   const j=4*i,r=buf[j],g=buf[j+1],b=buf[j+2],u=r-g,v=g-b
   mask[i]=v>=15&&u>=-6&&u<=.85*v+1&&r>=35&&r<231&&v>.16*g?1:0
  }
  for(let k=w+2;k<w*(h-1)-2;k++){
   if(!mask[k])continue
   let n=1,l=w,r=0,a=h,b=0
   queue[0]=k;mask[k]=0
   for(let j=0;j<n;j++){
    const i=queue[j],x=i%w,y=(i-x)/w
    if(x<l)l=x;if(x>r)r=x;if(y<a)a=y;if(y>b)b=y
    for(let u=i-w;u<=i+w;u+=w)for(let q=u-1;q<=u+1;q++){
     if(mask[q]){queue[n++]=q;mask[q]=0}
    }
   }
   const dx=r-l+1,dy=b-a+1
   if(n<10||Math.min(dx,dy)<3||n<dx*dy*.43||dx>h*.44||dy>h*.44||dx>dy*1.85||dy>dx*1.85||
      l<3||r>=w-3||a<3||b>=h-3)continue
   const cx=(l+r)/2,cy=(a+b)/2,s=(dx+dy)/4
   let edge=0,hue=0,outer=0,jump=0
   for(const [vx,vy] of axes){
    const at=m=>4*(Math.round(cy+vy*m*s)*w+Math.round(cx+vx*m*s))
    const inside=at(.63),outside=at(1.38)
    const color=i=>{
     const u=buf[i]-buf[i+1],v=buf[i+1]-buf[i+2]
     return v>11&&u>=-8&&u<.96*v+3&&v>.12*buf[i+1]
    }
    const diff=Math.abs(buf[inside]-buf[outside])+Math.abs(buf[inside+1]-buf[outside+1])+Math.abs(buf[inside+2]-buf[outside+2])
    if(color(inside))hue++
    if(color(outside))outer++
    if(diff>73)edge++
    if(diff>134)jump++
   }
   if(hue<7||outer>7||edge<6||hue-outer<5)continue
   const q=hue-outer+edge+.5*jump-6*Math.abs(dx-dy)/(dx+dy)
   if(q>14)list.push({t,x:cx/w,y:cy/h,r:s/h,q:Math.round(q)})
  }
  return list.sort((a,b)=>b.q-a.q).slice(0,12)
 }
}
export function apparatusPlan(frames,h,seconds){
 const legs=new Set(),jump=splitWindows(frames,h),feet=supportWindows(frames,seconds)
 // After a camera switch use the anchor in the new shot solely to
 // locate a new search window. Never count a missing frame as a turn.
 const gaps=new Map()
 const extended=frames.filter(f=>f.stretched&&f.anchor&&f.tilt<32&&f.conf>.29)
 for(let i=1;i<extended.length;i++){
  const a=extended[i-1],b=extended[i]
  if(b.t-a.t<.53||b.t-a.t>1.6||b.size<a.size*1.62||
   ![...feet].some(t=>Math.abs(t-a.t)<.15)||!extended.some(p=>p.t>b.t&&p.t<b.t+1.05&&p.swing*b.swing<0))continue
  const next=frames.filter(f=>f.t>=b.t-.31&&f.t<=b.t+.34&&f.size>b.size*.68&&f.anchor&&f.tilt<30&&f.conf>.34)
  if(next.length<3)continue
  for(let i=Math.ceil(a.t*20)+1;i/20<=b.t+.21&&i/20<seconds&&feet.size<360;i++){
   feet.add(i/20);gaps.set(i/20,next)
  }
 }
 const down=frames.filter(f=>f.conf>=.24&&f.size>=.04&&f.size<.27&&f.tilt>=56)
 for(const g of chunks(down,.51)){
  if(g.length<2||!g.some(f=>f.wide>=119||f.tilt>=82&&f.size>.08))continue
  for(let k=Math.max(0,Math.floor(g[0].t*20)-8);k<=g.at(-1).t*20+8&&k/20<seconds&&legs.size<480;k++)legs.add(k/20)
 }
 const small=new Set()
 for(const g of chunks(frames.filter(f=>f.tilt>=80&&f.conf>.23&&f.size<.102&&f.size>.025),.62)){
  if(span(g)<.61||!g.some(f=>f.tilt>124)||!g.some(f=>f.wide>=139&&f.anchor))continue
  for(let i=Math.max(0,Math.floor(g[0].t*20)-9);i<=g.at(-1).t*20+6&&i/20<seconds&&small.size<190;i++)small.add(i/20)
 }
 const times=new Set([...jump.keys()].filter(t=>t<seconds))
 for(let k=0;k<Math.min(3000,(seconds-.005)*20);k++)times.add(k/20)
 return {legs,jump,feet,small,gaps,times:[...times].sort((a,b)=>a-b)}
}
function location(frames,t){
 const v=frames.filter(f=>Math.abs(f.t-t)<.32&&f.conf>=.23&&f.size>=.034&&f.size<.256)
 if(!v.length)return
 return {x:mid(v.map(f=>f.hips.x)),y:mid(v.map(f=>f.hips.y)),size:mid(v.map(f=>f.size))}
}
export function apparatusReader(frames,w,h,plan,type){
 const sweeps=[],legs=[],supports=[],bent=[],disks=[],sky=[]
 const jump=splitReader(w,h,sweeps),find=spots(w,h)
 const track=airborne(w,h,sky),small=reception(w,h),returns=[]
 const floor=studio(w,h),distant=[]
 const view={sweeps,legs,supports,bent,disks,sky,returns,distant,...(type==='볼'?{outlines:[]}:type==='곤봉'?{rods:[]}:{})}
 return {view,read(buf,t){
  if(plan.jump.has(t))jump(buf,t,plan.jump.get(t))
  if(Math.abs(t*20-Math.round(t*20))>.001)return
  const far=frames.some(f=>Math.abs(f.t-t)<1.45&&f.conf>=.21&&f.size<.068&&f.hips.y>.47)
  track(buf,t,far)
  if(far&&distant.length<460){
   const mark=floor.read(buf,t)
   if(mark&&mark.sky<=8&&mark.dx<=.22*h&&frames.some(f=>Math.abs(t-f.t)<1.45&&Math.abs(mark.x-f.hips.x*w)<.142*w))distant.push(mark)
  }
  if(type==='볼'){
   if(frames.some(p=>Math.abs(t-p.t)<=1&&!p.anchor&&p.tilt>=44&&p.hips.y>.46)){
    const silhouette=floorOutline(buf,w,h,t)
    if(silhouette)view.outlines.push(silhouette)
   }
   const g=far?frames.filter(f=>Math.abs(f.t-t)<.375&&f.conf>.23&&f.size<.073):[]
   const v=small(buf,t,g)
   if(v)returns.push(v)
  }
  if(type==='곤봉'&&frames.some(f=>Math.abs(f.t-t)<.6&&!f.anchor&&f.conf>.25&&f.tilt>63&&f.tilt<120&&f.hips.y>.45)){
   const a=frames.filter(f=>Math.abs(f.t-t)<.5&&f.conf>.25)
   if(a.length){
    const f=a.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b)
    view.rods.push(...looseClubs(buf,w,h,t,f))
   }
  }
  const pos=location(frames,t)
  if(type==='볼'||plan.legs.has(t)||plan.feet.has(t)){
   const min=type==='볼'?.115:.034
   disks.push(...find(buf,t).filter(p=>p.q>=19&&(
    pos&&p.r>=min*pos.size&&p.r<=.48*pos.size&&
    Math.abs(p.x-pos.x)*w/h<Math.max(.23,3.2*pos.size)&&Math.abs(p.y-pos.y)<3.5*pos.size||
    type==='볼'&&p.r>.057&&p.q>=21&&Math.abs(p.x-.5)<.35)).slice(0,4))
  }
  if(plan.feet.has(t)){
   const p=plan.gaps.has(t)?supportProjection(buf,w,h,t,plan.gaps.get(t).map(f=>({...f,t}))):supportProjection(buf,w,h,t,frames)
   if(p)supports.push(p)
  }
  if(plan.small.has(t)&&bent.length<240){
   const g=frames.filter(p=>Math.abs(p.t-t)<.36&&p.size>.027&&p.size<.17)
   if(g.length){
    const x=mid(g.map(p=>p.hips.x)),y=mid(g.map(p=>p.hips.y)),s=mid(g.map(p=>p.size))
    let best
    if(s<.1)for(const k of [.91,1.08,1.28,1.52])for(const dx of [0,-.38,.38])for(const dy of [0,-.38,.32]){
     const size=Math.min(.111,Math.max(.0556,s*k))
     const q=bentContour(buf,w,h,t,{x:x+dx*s*h/w,y:y+dy*s,size})
     if(q&&(!best||q.span>best.span))best=q
    }
    if(best)bent.push(best)
   }
  }
  if(!plan.legs.has(t)&&!frames.some(f=>Math.abs(f.t-t)<1.08&&f.conf>.3&&f.tilt>78&&f.wide>=145&&f.size>=.072))return
  let p=raisedLeg(buf,w,h,t,frames)
  const nearby=frames.filter(f=>Math.abs(f.t-t)<1.05&&f.size>.08&&f.size<.23&&f.tilt>=62&&f.conf>=.23)
  if(nearby.length>=3){
   const size=mid(nearby.map(f=>f.size)),x=mid(nearby.map(f=>f.hips.x)),y=mid(nearby.map(f=>f.hips.y))
   if(!p||p.free<7){
    const alt=raisedLeg(buf,w,h,t,nearby.map(f=>({...f,t})))
    if(alt&&alt.free>(p?.free||0))p=alt
    if(!p){
     const prior=nearby.filter(f=>f.t<t),next=nearby.filter(f=>f.t>t)
     if(prior.length>=2&&next.length>=2){
      const recent=prior.at(-1),future=next[0]
      if(distance(recent.hips,future.hips,w/h)<2.6*size){
       const center={x:(recent.hips.x+future.hips.x)/2,y:(recent.hips.y+future.hips.y)/2}
       const q=raisedLeg(buf,w,h,t,nearby.map(f=>({...f,t,hips:center})))
       if(q&&q.free>=9)p=q
      }
     }
    }
   }
   if(bent.at(-1)?.t!==t&&size<.21&&bent.length<240&&nearby.some(f=>f.wide>144&&Math.abs(f.t-t)<.77)){
    // The ankle can obscure the hip. Test adjacent origins, retaining
    // a single measured contour, never extrapolating a direction.
    const options=[0,-.38,.38].map(k=>bentContour(buf,w,h,t,{x:x+k*size*h/w,y,size}))
    const best=options.filter(Boolean).sort((p,q)=>q.span-p.span)[0]
    if(best)bent.push(best)
   }
  }
  if(p&&legs.length<480)legs.push(p)
 }}
}
// A wide shot may show only 2-5 pixels of the apparatus. Compare BOTH
// neighbours to remove stationary lights. Retain only local maxima, then
// require a smooth flight independent of these single-frame measurements.
function airborne(w,h,sky){
 const n=w*Math.floor(.62*h),d=new Float32Array(n),s=new Float32Array(n)
 let a,b,time
 return (buf,t,active)=>{
  if(a&&b&&active&&t-time<.055){
   for(let i=0;i<n;i++){
    const j=4*i
    const delta=f=>Math.abs(f[j]-b[j])+Math.abs(f[j+1]-b[j+1])+Math.abs(f[j+2]-b[j+2])
    d[i]=Math.max(0,Math.min(delta(a),delta(buf))-37)
   }
   const left=Math.ceil(w*.17),right=w-left
   for(let i=left;i<n-right;i++)s[i]=d[i-1]+d[i]+d[i+1]
   const best=[]
   for(let y=2;y<Math.floor(.62*h)-2;y++){
    for(let i=y*w+left;i<y*w+right;i++){
     const q=s[i-w]+s[i]+s[i+w]
     if(q<48||q<s[i-1-w]+s[i-1]+s[i-1+w]||q<=s[i+1-w]+s[i+1]+s[i+1+w]||
        s[i-2*w]>s[i+w]||s[i+2*w]>=s[i-w])continue
     best.push({t:time,x:(i%w)/w,y:y/h,q})
    }
   }
   const top=[]
   for(const p of best.sort((a,b)=>b.q-a.q)){
    if(top.every(q=>distance(p,q,w/h)*h>5))top.push(p)
    if(top.length===10)break
   }
   sky.push(...top)
  }
  a=b;b=buf;time=t
 }
}
export function highPaths(rows,ratio){
 if(!rows?.length)return []
 const frames=new Map(),paths=[]
 for(const q of rows){
  const i=Math.round(q.t*20)
  if(!frames.has(i))frames.set(i,[])
  frames.get(i).push(q)
 }
 for(const [i,left] of frames)for(const step of [5,7,9,12]){
  const middle=frames.get(i+step),right=frames.get(i+step*2)
  if(!middle||!right)continue
  const dt=step/20
  for(const a of left.slice(0,5))for(const b of middle.slice(0,6)){
   if(Math.abs(a.x-b.x)*ratio>.47*dt||b.y>.46)continue
   for(const c of right.slice(0,6)){
    const k=(c.y+a.y-2*b.y)/(2*dt*dt)
    if(k<.176||k>1.62||Math.abs(2*b.x-c.x-a.x)*ratio>.032)continue
    const vx=(c.x-a.x)/2/dt,vy=(c.y-a.y)/2/dt
    const peak=b.t-vy/(2*k),height=b.y-vy*vy/(4*k)
    if(Math.abs(peak-b.t)>dt+.235||height<-.08||height>.415)continue
    const group=[]
    for(let m=Math.ceil((peak-1.32)*20);m<=(peak+1.32)*20;m++){
     const f=frames.get(m)
     if(!f)continue
     const z=m/20-b.t,x=b.x+vx*z,y=b.y+vy*z+k*z*z
     if(y<0||y>.65)continue
     let best,err=.023
     for(const p of f){
      const dist=Math.hypot((p.x-x)*ratio,(p.y-y)*.78)
      if(dist<err){best=p;err=dist}
     }
     if(best)group.push(best)
    }
    for(const g of chunks(group,.405)){
     if(g.length<13||span(g)<.74||g.length<span(g)*12||g[0].t>peak-.21||g.at(-1).t<peak+.2||
       Math.min(g[0].y,g.at(-1).y)-height<.038||Math.max(g[0].y,g.at(-1).y)-height<.145)continue
     const top=g.reduce((p,q)=>p.y<q.y?p:q)
     const rise=g.filter(q=>q.t<peak-.15),fall=g.filter(q=>q.t>peak+.15)
     if([rise,fall].some(v=>v.length<3||v.some((p,j)=>j&&(p.y-v[j-1].y)*(v===rise?1:-1)>.015)))continue
     paths.push({g,top,peak,k,height})
    }
   }
  }
 }
 const out=[]
 for(const u of paths.sort((a,b)=>b.g.length-a.g.length||span(b.g)-span(a.g))){
  if(!out.some(p=>Math.abs(p.peak-u.peak)<1))out.push(u)
 }
 return out.sort((a,b)=>a.peak-b.peak)
}
export function validApparatusView(view,seconds,width,height){
 const finite=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi
 const valid=(arr,perFrame,more)=>Array.isArray(arr)&&arr.length<=3000*perFrame&&arr.every((p,i)=>
  p&&finite(p.t,0,seconds)&&finite(p.x,0,1)&&finite(p.y,0,1)&&Math.abs(p.t*20-Math.round(p.t*20))<.001&&
  Number.isInteger(p.q)&&(!i||arr[i-1].t<=p.t)&&(i<perFrame||p.t-arr[i-perFrame].t>.048)&&more(p))
 return !!view&&(view.outlines==null||validOutlines(view.outlines,seconds))&&validFlights(view.distant,seconds,width,height,8)&&validLegs(view.legs,seconds)&&validSweeps(view.sweeps,seconds)&&validBent(view.bent,seconds)&&
  validSupports(view.supports,seconds)&&valid(view.disks,4,p=>finite(p.r,.001,.25)&&finite(p.q,19,40))&&
  (view.rods==null||valid(view.rods,4,p=>finite(p.len,.001,.5)&&finite(p.q,1,700)&&
    finite(p.dx,0,1)&&finite(p.dy,-1,1)&&Math.abs(Math.hypot(p.dx,p.dy)-1)<.001))&&
  valid(view.sky,10,p=>finite(p.q,48,6600))&&
  Array.isArray(view.returns)&&view.returns.length<=3000&&view.returns.every((p,i)=>p&&finite(p.t,0,seconds)&&
   (!i||p.t-view.returns[i-1].t>.048)&&Number.isInteger(p.line)&&finite(p.line,0,16)&&
   Array.isArray(p.dots)&&p.dots.length<=4&&p.dots.every(q=>q&&finite(q.x,0,1)&&finite(q.y,0,1)&&
    Number.isInteger(q.q)&&finite(q.q,7,65)))
}
const blocked=(events,from,to,more=[])=>events.some(e=>(e.start??e.t)<=to&&(e.end??e.t)>=from&&
 (e.code.startsWith('drop')||['support','fall','step','risk',...more].includes(e.code)))
const best=(g,fn)=>g.reduce((a,b)=>fn(a)>=fn(b)?a:b)
const opposed=(g,fn)=>[-1,1].every(sign=>g.some(p=>fn(p)*sign>0))
const insideDB=['pencheTurn','raffaeli','fouettePair','turn','backFree','sideHold','sideHelp','frontFree','split','turningSplit']
function splitRotation({frames,type,apparatus,objectView:{disks,legs}},events,r){
 // A split turn is a return, not the number of frames in which two legs
 // are seen. The tilted free leg and the hip must move in opposite phases.
 const peaks=chunks(legs.filter(p=>Math.abs(p.top)>=.135&&p.strength>=15&&p.free>=6&&Math.abs(p.base)<=.46),.155,
  (a,b)=>a.top*b.top>0).filter(g=>g.length>=2).map(g=>best(g,p=>Math.abs(p.top)))
 const sequences=chunks(peaks,.58,(a,b)=>{
  const dt=b.t-a.t,s=(a.size+b.size)/2
  const drift=(b.x-a.x)*r*Math.sign(a.top)/s
  return a.top*b.top<0&&dt>=.145&&drift>.13&&drift<1.9&&Math.abs(a.y-b.y)<.8*s&&
    Math.max(a.size,b.size)<2.4*Math.min(a.size,b.size)&&legs.filter(during(a.t,b.t)).length>=dt*11
 })
 for(const g of sequences){
  if(g.length<5)continue
  let rotations=0
  for(let i=2;i<g.length&&i<=20;i+=2){
   const dt=g[i].t-g[i-2].t
   if(dt<.38||dt>1.03||Math.abs(g[i].x-g[i-2].x)*r>1.14*g[i].size||
    i>2&&Math.abs(dt-g[i-2].t+g[i-4].t)>.345)break
   rotations++
  }
  if(rotations<2)continue
  const start=g[0].t,end=g[2*rotations].t,at=during(start,end)
  const poses=frames.filter(f=>at(f)&&f.tilt>=86&&f.conf>=.23),shape=poses.filter(f=>f.wide>=145)
  if(poses.length<rotations*3||shape.length<2||!shape.some(f=>f.wide>=155)||
    !opposed(poses,f=>f.shoulders.x-f.hips.x)||blocked(events,start,end,['raffaeli','fouettePair'])||
    poses.some(f=>f.floor&&f.conf>.46))continue
  const s=mid(g.map(p=>p.size)),x=mid(g.map(p=>p.x)),y=mid(g.map(p=>p.y))
  const path=type==='볼'?disks.filter(p=>at(p)&&p.r>.143*s&&p.r<.42*s&&p.q>=22&&Math.abs(p.y-y)<1.24*s&&
   Math.abs(p.x-x)*r<2*s):apparatus.filter(p=>at(p)&&!p.r&&p.score>=265&&Math.abs(p.by)<3.3)
  if(path.length<rotations||span(path)<(end-start)*.5||
    !path.some(p=>Math.abs(path[0].x-p.x)*r>.73*s))continue
  const old=events.find(e=>e.code==='pencheTurn'&&e.start<=end&&e.end>=start)
  if(old&&old.rotations>=rotations)continue
  const peak=best(shape,f=>f.wide)
  const change={code:'pencheTurn',start,end,t:peak.t,...peak.hips,rotations,
   metric:'팡셰 '+rotations+'회 / 다리 방향 복귀 '+rotations+'회',
   why:'골반과 든 다리의 반대 방향 이동을 확인하고 처음 자세로 돌아온 횟수만 셌습니다. '+type+'의 이동과 상체 방향도 대조했습니다. 발꿈치와 중간 자세는 확인이 필요합니다.'}
  if(old)Object.assign(old,change)
  else events.push(change)
 }
}
function bentRotation({frames,objectView:{bent,disks}},events,r){
 const peaks=chunks(bent.filter(p=>p.span>=1&&Math.abs(p.dir)>=.64&&p.area>.28),.12,
   (a,b)=>a.dir*b.dir>0).map(g=>best(g,p=>p.span))
 for(const seq of chunks(peaks,.55,(a,b)=>a.dir*b.dir<0&&b.t-a.t>=.145&&
   Math.abs(a.x-b.x)*r<.94*a.size&&Math.abs(a.y-b.y)<.5*a.size&&
   bent.some(p=>p.t>a.t&&p.t<b.t&&p.span<1.27&&Math.abs(p.dir)<.68))){
  if(seq.length<4||seq.length>11)continue
  const start=seq[0].t,end=seq.at(-1).t
  if(blocked(events,start,end,insideDB))continue
  const s=mid(seq.map(p=>p.size)),x=mid(seq.map(p=>p.x))
  const g=frames.filter(f=>during(start-.13,end+.12)(f)&&f.tilt>=72&&f.conf>.3&&f.wide>151)
  if(!opposed(g,f=>f.shoulders.x-f.hips.x)||!g.some(f=>f.anchor&&f.thighVisible&&f.tilt<=120)||
    g.some(f=>f.floor||f.flat)||bent.filter(during(start,end)).length<16*(end-start))continue
  const peak=best(g.filter(during(start,end)).length?g.filter(during(start,end)):g,f=>f.wide)
  const arc=disks.filter(p=>during(start,end)(p)&&p.r>=s*.125&&p.r<s*.4&&p.q>=21&&
    Math.abs(p.y-peak.hips.y)<s&&Math.abs(p.x-x)*r<1.9*s)
  if(arc.length<4||span(arc)<.39||!opposed(arc,p=>p.x-x)||!arc.some(p=>Math.abs(p.x-x)*r>.56*s))continue
  const rotations=seq.length-1
  events.push({code:'raffaeli',start,end,t:Math.min(end,Math.max(start,peak.t)),...peak.hips,rotations,
   metric:'굽힌 다리 방향 전환 '+rotations+'회 / '+rotations*180+'°',
   why:'수평에 가까운 상체와 접힌 종아리의 방향이 교대로 바뀌었습니다. 볼이 지지 다리 양쪽에서 보였습니다. 다리의 고정과 발꿈치 높이를 확인하세요.'})
 }
}
function supportedShapes({frames,type,apparatus,objectView:{disks,legs}},events,r){
 const g=legs.filter(p=>p.strength>=16&&p.free>=7&&Math.abs(p.base)<=.36)
 for(const path of chunks(g,.155,(a,b)=>distance(a,b,r)<.85*Math.max(a.size,b.size))){
  if(span(path)<.29||span(path)>2.14||path.length<7)continue
  let start=path[0].t,end=path.at(-1).t
  const s=mid(path.map(p=>p.size)),x=mid(path.map(p=>p.x)),y=mid(path.map(p=>p.y))
  if(path.some(p=>Math.abs(p.y-y)>.4*s||Math.abs(p.x-x)*r>.83*s)||blocked(events,start,end,insideDB))continue
  const view=frames.filter(f=>during(start-.055,end+.06)(f)&&f.conf>.3&&Math.abs(f.hips.y-y)<s*.65)
  const wide=view.filter(f=>f.wide>=150&&f.tilt>=56&&f.tilt<=135)
  const foot=view.filter(f=>f.anchor&&f.anchor.y>y+1.34*s)
  const stand=foot.length>=4&&span(foot)>.23&&foot.every(f=>Math.abs(f.anchor.y-foot[0].anchor.y)<.3*s&&
   Math.abs(f.anchor.x-foot[0].anchor.x)*r<.82*s)
  const level=wide.filter(f=>Math.abs(f.tilt-90)<24)
  const side=stand&&level.length>=4&&wide.some(f=>f.wide>=163&&f.thighVisible)&&
   !opposed(level,f=>f.shoulders.x-f.hips.x)&&path.filter(p=>Math.abs(p.top)<.36).length>=6
  let code,peak,why
  if(type==='볼'){
   const arc=disks.filter(p=>p.t>=start-.33&&p.t<=end+.02&&p.q>=22&&p.r>.14*s&&p.r<.4*s&&Math.abs(p.x-x)*r<2.71*s)
   if(arc.length<5||span(arc)<.28)continue
   if(side){
    const fall=arc.filter(p=>p.t<start+.05&&p.y<y-.35*s)
    const rebound=arc.filter(p=>p.t>=start&&p.y>y+.38*s&&p.y<foot[0].anchor.y+.18*s)
    if(fall.length<2||rebound.length<4)continue
    const bottom=best(rebound,p=>p.y)
    const back=rebound.filter(p=>p.t>bottom.t&&p.y<bottom.y-.18*s&&Math.abs(p.x-bottom.x)*r<.79*s)
    if(back.length<2||Math.abs(bottom.y-foot[0].anchor.y)>.29*s||!fall.some(p=>Math.abs(p.x-bottom.x)*r<.51*s&&
      bottom.t-p.t<.48&&bottom.y-p.y>1.8*s)||!back.some(p=>bottom.y-p.y>1.03*s))continue
    code='sideHold';peak=best(level,f=>f.wide)
    why='볼의 하강과 바닥 부근의 반동, 무릎 높이까지의 상승을 다리 벌림과 함께 확인했습니다.'
   }else if(stand&&wide.length>=5&&wide.filter(f=>f.tilt>103).length>=4&&span(wide)>.43){
    const low=arc.filter(p=>p.t>=start&&p.y>y+.25*s&&p.y<y+2.2*s)
    const near=low.filter(p=>Math.abs(p.x-x)*r<1.67*s)
    if(near.length<2||low.length<6||!low.some(p=>distance(p,near[0],r)>1.22*s&&p.t>near[0].t+.16)||
       !wide.some(f=>f.anchor&&f.wide>=165&&f.thighVisible))continue
    code='backFree';peak=best(wide,f=>f.wide)
    why='뒤로 든 다리와 아래로 숙인 상체가 유지되는 동안 볼이 어깨 부근에서 팔을 따라 이동했습니다.'
   }
  }else if(side){
   const near=disks.filter(p=>during(start,end)(p)&&p.q>=20&&p.r<.2*s&&Math.abs(p.y-y)<.7*s&&Math.abs(p.x-x)*r<.49*s)
   if(near.length<3||span(near)<.14||!near.some(p=>distance(p,near[0],r)>.16*s))continue
   code='sideHold';peak=best(level,f=>f.wide)
   why='양쪽으로 벌어진 다리와 수평에 가까운 상체가 보였고 든 다리 옆에서 곤봉 끝이 움직였습니다.'
  }else if(span(path)>=1.05&&path.filter(p=>Math.abs(p.top)<.175).length>=18){
   // First the two hands are on the mat. Start the hold only once
   // both have left it. A voluntary entry is not a loss of balance.
   const floor=view.filter(f=>f.tilt>135&&f.wide>=153&&f.contacts?.filter(p=>p.id<=16&&p.y>y+1.7*s).length===2)
   const free=view.filter(f=>f.t>floor.at(-1)?.t&&f.tilt>126)
   const tools=apparatus.filter(p=>!p.r&&p.t>=start&&p.t<=end&&p.by>1.45&&p.score>=280)
   if(floor.length<3||span(floor)<.19||free.length<4||span(free)<.32||tools.length<3||
      !tools.some(p=>p.t>floor.at(-1).t)||!free.some(f=>f.conf>.36)||!path.some(p=>p.t>floor.at(-1).t+.57&&p.free>=9))continue
   start=free[0].t;peak=free[free.length>>1];code='backFree'
   why='처음 두 손이 닿은 구간을 제외한 뒤 수직 다리 윤곽과 곤봉의 이동이 이어졌습니다. 손이 바닥에서 완전히 떨어졌는지 확인하세요.'
  }
  if(!code)continue
  const event={code,start,end,t:Math.max(start,Math.min(end,peak.t)),...peak.hips,
   metric:'다리 윤곽 '+path.length+'프레임 / '+(end-start).toFixed(2)+'초',
   why:why+' 보조 손과 지지발 높이는 영상에서 확인이 필요합니다.'}
  events.push(event)
 }
}
export function refineApparatus(data,events){
 if(!data.objectView||!data.frames.length||data.cycle==='2022'||!['곤봉','볼'].includes(data.type))return
 const ratio=data.frames[0].ratio
 splitRotation(data,events,ratio)
 if(data.type==='볼')bentRotation(data,events,ratio)
 supportedShapes(data,events,ratio)
 if(data.type==='곤봉')distantBent(data,events,ratio)
 pairedLeaps(data,events,ratio)
 closeSequence(data,events)
 repeatedDip(data,events,ratio)
 if(data.type==="곤봉")rotatingClubs(data,events)
 if(data.type==="볼")shoulderRoll(data,events,ratio)
 aerialTurns(data,events,ratio)
 clubRecoveries(data,events)
}

function distantBent({frames,apparatus,objectView:{bent}},events,r){
 // At full mat scale, ankles and wrists can swap. Require an unbroken
 // sequence of extended, folded and oppositely extended calf silhouettes.
 const wide=bent.filter(p=>p.size<.095&&p.span>=1.01&&Math.abs(p.dir)>=.56&&p.area>=.25)
 const views=chunks(wide,.115,(a,b)=>a.dir*b.dir>0).filter(g=>g.length>=2)
   .map(g=>best(g,p=>p.span))
 for(const seq of chunks(views,.46,(a,b)=>a.dir*b.dir<0&&b.t-a.t>=.14&&Math.abs(b.x-a.x)*r<.73*a.size&&
  Math.abs(a.y-b.y)<.87*a.size&&Math.max(a.size/b.size,b.size/a.size)<1.46&&
  bent.some(p=>p.t>a.t&&p.t<b.t&&p.span<.86&&Math.abs(p.dir)<.41))){
  if(seq.length<6||seq.length>11)continue
  const start=seq[0].t,end=seq.at(-1).t,turns=seq.length-1
  const samples=bent.filter(during(start,end)),s=mid(seq.map(p=>p.size))
  if(samples.length<span(seq)*17||blocked(events,start,end,insideDB)||
    samples.some((p,i)=>i&&p.t-samples[i-1].t>.115))continue
  const poses=frames.filter(f=>during(start-.16,end+.16)(f)&&f.conf>=.23&&
    Math.abs(f.hips.x-seq[0].x)*r<s*1.91)
  const aligned=poses.filter(f=>f.anchor&&f.wide>150&&Math.abs(f.tilt-90)<32)
  if(!aligned.length||poses.filter(f=>f.tilt>94).length<turns||poses.some(p=>p.floor)||
    !opposed(poses.filter(p=>p.tilt>75),p=>p.shoulders.x-p.hips.x))continue
  const handles=apparatus.filter(p=>!p.r&&p.t>=start-.1&&p.t<=end+.25&&Math.abs(p.by)<2.5&&p.score>=265)
  if(handles.length<2||!handles.some(p=>Math.hypot(p.bx-handles[0].bx,p.by-handles[0].by)>.36))continue
  const peak=best(aligned,f=>f.wide)
  events.push({code:'raffaeli',start,end,t:Math.min(end,Math.max(start,peak.t)),...peak.hips,rotations:turns,
   metric:'종아리 방향 전환 '+turns+'회 / '+turns*180+'°',
   why:'굽힌 다리가 좁아졌다 반대쪽으로 펼쳐지는 구간마다 180°를 셌습니다. 상체가 기운 방향과 곤봉 이동을 대조했습니다. 발꿈치와 높이 유지 여부는 확인이 필요합니다.'})
 }
}
function pairedLeaps({frames,type,apparatus,objectView:{sweeps,disks}},events,r){
 const feet=frames.filter(f=>f.anchor&&f.conf>.3&&f.tilt<54)
 const runs=[]
 for(let i=1;i<feet.length;i++){
  const a=feet[i-1],b=feet[i],s=(a.size+b.size)/2
  if(b.t-a.t<.29||b.t-a.t>.68||Math.abs(a.anchor.y-b.anchor.y)>.98*s||
    Math.abs(a.size-b.size)>.57*s||blocked(events,a.t,b.t,insideDB.concat(['stag','splitLarge'])))continue
  const inside=during(a.t+.004,b.t-.004)
  const pose=frames.filter(inside)
  if(!pose.length||pose.some(f=>f.conf>.4&&(f.tilt>59||f.floor||f.anchor)))continue
  const peak=best(pose,p=>p.wide||0)
  const lift=Math.max(a.hips.y,b.hips.y)-Math.min(...pose.map(p=>p.hips.y))
  if(lift<.33*s||Math.abs(b.hips.x-a.hips.x)*r>2*s)continue
  if(type==='곤봉'){
   const trace=sweeps.filter(inside)
   const lines=trace.filter(p=>p.gap>=4&&p.pair?.n>=28&&p.pair.ends>=7&&p.pair.edge>=13&&Math.abs(p.pair.l)<51&&
    Math.abs(p.pair.r)<51&&Math.min(a.anchor.y,b.anchor.y)-p.pair.y>1.59*s)
   if(lines.length<3||span(lines)<.06||!lines.some(p=>p.pair.n>=35)||
     !trace.some(p=>p.left>=28)||!trace.some(p=>Math.abs(p.left)<=9)||!trace.some(p=>p.right>=15))continue
   const hands=frames.filter(f=>during(a.t-.22,b.t+.15)(f)&&f.wrist&&f.wrist.y<f.hips.y-1.18*s)
   if(!hands.length)continue
   runs.push({a,b,s,peak:best(lines,p=>p.pair.n).pair,t:best(lines,p=>p.pair.n).t,lines:lines.length})
  }else{
   // The distant view has too few pixels for the full-size ray scanner.
   // Require opposite airborne leg projections at the same hip, with
   // an independently seen disk before take-off or after landing.
   const views=pose.filter(p=>p.swing&&p.conf>.21&&p.tilt<44)
   if(s>.069||!opposed(views,p=>p.swing)||!(peak.wide>=145)||views.length<2||
     !views.some(p=>p.t<=peak.t+.045&&p.swing===-1)||!views.some(p=>p.t>=peak.t-.015&&p.swing===1))continue
   const tools=disks.filter(p=>during(a.t-.28,b.t+.26)(p)&&p.q>=22&&p.r>.14*s&&p.r<.44*s&&
    Math.abs(p.x-peak.hips.x)*r<2.84*s&&Math.abs(p.y-peak.hips.y)<1.85*s)
   if(tools.length<2||span(tools)<.045)continue
   runs.push({a,b,s,peak:peak.hips,t:peak.t,lines:views.length})
  }
 }
 for(const [j,p] of runs.entries()){
  const q=runs[j+1]
  if(!q||q.a.t-p.b.t<.16||q.a.t-p.b.t>.88||q.t-p.t>1.48||Math.abs(q.s-p.s)>p.s*.42||
    blocked(events,p.a.t,q.b.t,insideDB))continue
  const mid=frames.filter(during(p.b.t,q.a.t))
  if(!opposed(mid.filter(f=>f.anchor&&Math.abs(f.facing)>.34),f=>f.facing))continue
  if(type==='곤봉'&&!apparatus.some(v=>!v.r&&v.score>=265&&v.t>p.a.t-.26&&v.t<q.b.t+.18))continue
  for(const u of [p,q]){
   events.push({code:'turningSplit',flight:true,t:u.t,x:u.peak.x,y:u.peak.y,start:u.a.t,end:u.b.t,
    metric:'연속 회전 스플릿 / 비행 '+(u.b.t-u.a.t).toFixed(2)+'초',
    why:'두 이륙 사이에 착지와 방향 전환이 보였습니다. '+(type==='곤봉'?'공중에서 서로 반대 방향의 다리 윤곽이 세 프레임 이상 보이고 곤봉을 든 팔이 올라갔습니다.':'공중에서 다리 방향이 바뀌고 도약 전후로 볼이 이동했습니다.')+' 상체 젖히기의 추가 점수는 보류했습니다.'})
  }
 }
}

// Tight shots and full-mat shots do not have the same minimum disk size.
// Close to a supported pose on a distant camera, track a small moving
// colour patch relative to the torso even when it intersects an arm.
function reception(w,h){
 let prev
 const energy=new Float32Array(w*h)
 return (buf,t,g)=>{
  const a=prev;prev=buf
  if(!a||g.length<2)return
  const x=mid(g.map(f=>f.hips.x)),y=mid(g.map(f=>f.hips.y)),s=mid(g.map(f=>f.size))*h
  if(s<5||s>19||y<.49||x<.16||x>.84)return
  const cx=x*w,cy=y*h,lo=Math.max(2,Math.round(cx-2.85*s)),hi=Math.min(w-3,Math.round(cx+2.85*s))
  const top=Math.max(2,Math.round(cy-4.6*s)),bottom=Math.min(h-3,Math.round(cy+.48*s))
  for(let j=top;j<=bottom;j++)for(let i=j*w+lo;i<=j*w+hi;i++){
   const k=i*4,r=buf[k],green=buf[k+1],b=buf[k+2],v=green-b
   const move=Math.abs(a[k]-r)+Math.abs(a[k+1]-green)+Math.abs(a[k+2]-b)
   energy[i]=green>r+24?0:Math.max(0,Math.min(65,v-.76*(r-green)))*Math.min(move/45,1)
  }
  const list=[]
  for(let j=top+1;j<bottom;j++)for(let i=j*w+lo+1;i<j*w+hi;i++){
   const sum=p=>energy[p-1]+energy[p]+energy[p+1]
   const q=Math.round((sum(i-w)+sum(i)+sum(i+w))/9)
   if(q>=7)list.push({x:(i%w)/w,y:j/h,q})
  }
  const dots=[]
  for(const p of list.sort((a,b)=>b.q-a.q)){
   if(dots.every(q=>distance(p,q,w/h)*h>=4))dots.push(p)
   if(dots.length>=4)break
  }
  // A long limb above the hip, isolated from an adjacent dark backdrop.
  const ray=dir=>{
   let n=0
   for(let step=0;step<16;step++){
    const length=s*(.3+step*.132)
    const j=Math.round(cy-length),k=4*(j*w+Math.round(cx+length*dir))
    if(j<1)break
    const r=buf[k],green=buf[k+1],b=buf[k+2]
    const light=i=>buf[i]+2*buf[i+1]+buf[i+2]
    const off=4*Math.max(3,Math.round(s*.45))
    if(r>91&&green>49&&r>green+5&&green>=b-10&&r-b<123&&
     light(k)-Math.min(light(k-off),light(k+off))>99)n++
   }
   return n
  }
  let line=0
  if(g.some(f=>f.tilt>46))for(let i=-10;i<=10;i++)line=Math.max(line,ray(i/16))
  if(dots.length||line>=7)return {t,dots,line}
 }
}
function shoulderRoll({frames,balls,objectView:{disks}},events,r){
 // Verify both sides of a shot change. The outgoing large disk has to
 // roll down towards the shoulder. The incoming disk must start at that
 // shoulder and continue along an extended arm into the hand.
 for(const db of events.filter(e=>e.code==='backFree'&&e.end-e.start>=.5)){
  const near=frames.filter(f=>during(db.start,db.end)(f)&&f.tilt>100&&f.conf>.4)
  if(near.length<5||blocked(events,db.start-.45,db.end,['daRoll','daSmall','daCatch']))continue
  const first=near[0],s=first.size
  const upper=disks.filter(p=>during(db.start-.57,db.start)(p)&&p.r>s*.96&&p.q>=25)
  if(upper.length<3||span(upper)<.093||upper.some((p,i)=>i&&(p.t-upper[i-1].t>.083||
    p.y<=upper[i-1].y||Math.abs(p.r/upper[0].r-1)>.26))||
    upper.at(-1).y-upper[0].y<.73*upper[0].r||
    !frames.some(f=>during(upper[0].t-.21,db.start)(f)&&f.size>s*2.4&&f.tilt>72))continue
  const lower=disks.filter(p=>during(db.start,db.end)(p)&&p.r>.14*s&&p.r<.38*s&&p.q>=22&&
   distance(p,first.shoulders,r)<2.25*s)
  const start=lower[0]
  if(!start||lower.length<6||distance(start,first.shoulders,r)>.7*s||start.t-upper.at(-1).t>.21)continue
  const end=lower.find(p=>distance(p,start,r)>1.22*s&&p.y>start.y+.58*s&&
   balls.some(b=>Math.abs(b.t-p.t)<.071&&b.held&&distance(b,p,r)<.34*s))
  if(!end||end.t-start.t<.18||end.t-start.t>.75)continue
  const path=lower.filter(during(start.t,end.t))
  if(path.length<5||path.some((p,i)=>i&&(p.t-path[i-1].t>.115||
    distance(p,path[i-1],r)>.61*s||distance(p,start,r)+.19*s<distance(path[i-1],start,r))))continue
  events.push({code:'daRoll',start:start.t,end:end.t,t:start.t,x:start.x,y:start.y,radius:start.r,dbAt:db.t,
   metric:'어깨에서 팔로 / 밸런스와 시야 밖 구르기 추정',
   why:'확대 화면에서 등 쪽으로 내려온 볼이 전환 직후 어깨 부근에 보였고 팔을 따라 손까지 이동했습니다. 전환 순간에 볼이 몸에서 떨어졌는지 확인하세요.'})
 }
}
function aerialCatch({frames,objectView:{returns}},events,r,path,s){
 const last=path.at(-1)
 const pose=frames.filter(f=>during(last.t-.15,last.t+.84)(f)&&Math.abs(f.hips.x-last.x)*r<2.65*s)
 const hold=pose.filter(f=>f.tilt>=60&&f.tilt<119&&f.conf>.25)
 const planted=pose.filter(f=>f.anchor&&f.anchor.y>f.hips.y+1.3*s)
 if(hold.length<4||span(hold)<.36||planted.length<3||span(planted)<.3||
  !hold.some(f=>f.wide>=138)||opposed(hold,f=>f.shoulders.x-f.hips.x)||
  planted.some(f=>distance(f.anchor,planted[0].anchor,r)>.96*s))return
 const start=hold[0].t-.11,end=hold.at(-1).t
 if(blocked(events,start,end,insideDB.concat(['daCatch','daRoll','daCatchRebound'])))return
 const outline=returns.filter(v=>during(start,end)(v)&&v.line>=7)
 if(outline.length<6||span(outline)<.28||!outline.some(v=>v.line>=10))return
 const peak=best(hold,p=>p.wide||0)
 const dots=returns.filter(during(last.t-.01,end)).flatMap(v=>v.dots.map(p=>({...p,t:v.t})))
 const lower=dots.filter(p=>p.t>=start-.065&&p.t<=start+.18&&p.q>=12&&p.y>last.y+1.09*s&&
  Math.abs(p.x-last.x)*r<.64*s&&distance(p,peak.shoulders,r)<1.46*s)
 if(lower.length<2)return
 const bounce=best(lower,p=>p.y)
 const up=dots.filter(p=>p.t>bounce.t&&p.t<=end&&p.q>=18&&p.y<bounce.y-.37*s&&p.y>bounce.y-1.68*s&&
  (p.x-bounce.x)*Math.sign(peak.shoulders.x-peak.hips.x)*r>.19*s&&Math.abs(p.x-bounce.x)*r<1.57*s)
 if(up.length<4||span(up)<.14||up[0].t-bounce.t>.23||!up.some(p=>bounce.y-p.y>.55*s)||
   !lower.some(p=>p.t<bounce.t&&p.y<bounce.y-.35*s)||
   !dots.some(p=>p.t>=last.t-.01&&p.t<start+.02&&distance(p,last,r)<.65*s))return
 events.push({code:'frontFree',start,end,t:peak.t,...peak.hips,
  metric:'앞 스플릿 / 상체 수평 / 다리 윤곽 '+outline.length+'프레임',
  why:'높은 던지기 직후 지지발 위치를 유지하며 다리를 올렸고 상체가 뒤로 기울었습니다. 원거리 촬영이므로 스플릿과 손의 보조 여부를 확인하세요.'},
  {code:'daCatchRebound',start:bounce.t,end:up.at(-1).t,t:bounce.t,x:bounce.x,y:bounce.y,dbAt:peak.t,
   metric:'높은 던지기 받기와 몸통 반동 / 밸런스',
   why:'하강한 볼이 가슴 부근에서 위로 방향을 바꿨고 밸런스 중에 이어졌습니다. 받기와 반동을 한 번만 계산했습니다. 손이나 팔이 먼저 닿았는지 확인하세요.'})
}
function aerialTurns(data,events,r){
 const {frames,objectView:{sky,distant},type}=data
 const h=Math.round(data.h*Math.min(1,480/Math.max(data.w,data.h)))
 for(const {g,top,peak,height} of highPaths(sky,r)){
  const a=g[0],b=g.at(-1)
  if(g.length<19||span(g)<1.15||Math.min(peak-a.t,b.t-peak)<.47||height>.36||
   blocked(events,a.t,b.t,insideDB))continue
  const f=frames.filter(p=>during(a.t,b.t)(p)&&p.conf>=.23&&p.size<=.079&&p.hips.y>.5)
  if(f.length<9||span(f)<.96)continue
  const s=mid(f.map(p=>p.size)),x=mid(f.map(p=>p.hips.x)),y=mid(f.map(p=>p.hips.y))
  // Check height using the same camera, excluding cases where the
  // apparatus is simply offset horizontally from another person.
  if(y-top.y<9.3*s||Math.abs(top.x-x)*r>3.8*s||Math.abs(a.x-f[0].hips.x)*r>3.55*s||
    Math.abs(b.x-f.at(-1).hips.x)*r>2.64*s)continue
  if(type==='볼'&&b.y>y-3.51*s){
   aerialCatch(data,events,r,g,s)
   if(events.some(e=>e.code==='daCatchRebound'&&Math.abs(e.t-b.t)<.33))continue
  }
  if(changeOfView(data,events,r,g,top,s,h))continue
  const flat=f.filter(p=>p.tilt<32&&p.anchor)
  if(flat.length<8||span(flat)<1||flat.some((p,i)=>i&&p.t-flat[i-1].t>.25))continue
  const run=uprightRun(distant.filter(p=>during(a.t-.1,b.t+.08)(p)&&Math.abs(p.x/h-x*r)<s*3.65),flat)
  const phases=[]
  for(const p of flat){
   if(Math.abs(p.facing)<.37)continue
   const prev=phases.at(-1)
   if(!prev||p.facing*prev.facing<0)phases.push(p)
  }
  const two=phases.length>=5&&span(phases)>=.83&&phases.every((p,i)=>!i||p.t-phases[i-1].t<=.59)
  if(!run&&!two)continue
  const before=frames.filter(during(a.t-.92,a.t+.16))
  const crossing=before.filter(f=>f.tilt>148&&f.conf>=.3&&f.wrist&&f.wrist.y>f.hips.y+f.size)
  const axle=!!run&&crossing.length>=2&&opposed(crossing,p=>p.hips.x-p.shoulders.x)&&
    before.some(f=>f.tilt>=66&&f.tilt<=134&&f.t<crossing[0].t)&&
    before.some(f=>f.tilt>96&&f.tilt<145&&f.t>crossing.at(-1).t)&&
    crossing.at(-1).t>=a.t-.39
  const after=frames.filter(during(b.t,b.t+.78))
  if(!after.length||blocked(events,a.t,b.t+.43,['catch2','catch3']))continue
  let catchPose=after.find(f=>f.tilt>85||f.anchor||f.wrist&&f.reach>1)
  if(!catchPose&&run&&type==='볼'&&Math.abs(b.x-after[0].hips.x)*r<1.05*s&&after[0].t-b.t<.125){
   // A cut at the catch may remove the pose. Require controlled
   // movement at the new scale with positive evidence of the ball.
   const held=data.objectView.disks.filter(p=>during(b.t+.05,b.t+1.23)(p)&&p.q>=28&&p.r>.29*s&&
    frames.some(f=>Math.abs(f.t-p.t)<.16&&f.size>1.65*s&&f.conf>.38&&distance(p,f.hips,r)<2.1*f.size))
   if(held.length>=3&&span(held)>=.095&&held.some(p=>distance(p,held[0],r)>.48*s))catchPose=after[0]
  }
  if(!catchPose||catchPose.t-b.t>.62)continue
  const start=axle?crossing[0].t:a.t
  events.push({code:'risk',start,end:catchPose.t,t:top.t,x:top.x,y:top.y,...(axle?{axisRelease:true}:{}),
   metric:'높은 던지기 / '+(axle?'옆돌기와 ':'' )+'두 바퀴 / 궤적 '+g.length+'프레임',
   why:type+'의 상승과 하강을 연결하고 비행 중 '+(run?'상체 윤곽이 좁아졌다 넓어지는 주기':'어깨 방향 전환과 지지발')+'로 두 회전을 추정했습니다. 받는 순간과 추가 회전은 확인이 필요합니다.'})
 }
}

// A cut during a long fouetté is not a rotation. Validate each missing
// side in the new shot using the independently measured horizontal
// silhouette. Do not extrapolate a count from elapsed time or the music.
function closeSequence({frames,objectView:{supports}},events){
 for(const db of events.filter(e=>e.code==='fouettePair'&&e.rotations>=4&&e.rotations<10)){
  const next=events.find(e=>e.code==='fouetteSpin'&&e.start>db.end&&e.start-db.end<1.65&&
    e.end-e.start>1.24&&e.end-db.start<12)
  if(!next||blocked(events,db.start,next.end,['turn','raffaeli','pencheTurn']))continue
  const part=frames.filter(during(db.start,next.end))
  const near=part.filter(p=>p.anchor&&p.conf>.36&&p.tilt<31)
  const first=near.findLast(p=>p.t<=db.end),last=near.find(p=>p.t>=next.start)
  if(!first||!last||last.size<first.size*1.62||part.some(p=>p.floor||p.tilt>=51&&p.conf>.36))continue
  const data=part.filter(f=>f.swing&&f.conf>.28&&f.tilt<34).map(f=>({t:f.t,dir:f.swing,pose:true}))
  const sides=supports.filter(p=>p.t>db.start&&p.t<next.end&&Math.abs(p.extent)>=.28)
  for(const g of chunks(sides,.101,(a,b)=>a.extent*b.extent>0)){
   if(g.length<2)continue
   const p=best(g,x=>Math.abs(x.extent))
   if(!data.some(f=>Math.abs(f.t-p.t)<.118)&&
     (Math.abs(p.extent)>=.62||g.length>=3&&p.t>db.end&&p.t<next.start))data.push({t:p.t,dir:Math.sign(p.extent)})
  }
  const peaks=chunks(data.sort((a,b)=>a.t-b.t),.22,(a,b)=>a.dir===b.dir)
   .map(g=>({t:(g[0].t+g.at(-1).t)/2,dir:g[0].dir,pose:g.some(p=>p.pose)}))
  const chain=chunks(peaks,.49,(a,b)=>a.dir!==b.dir&&b.t-a.t>=.145)
   .find(g=>g[0].t<=db.start+.17&&g.at(-1).t>=next.end-.24)
  if(!chain||chain.length<13)continue
  const slices=chain.filter(p=>!p.pose&&p.t>db.end-.05&&p.t<next.start)
  if(slices.length<3||!opposed(slices,p=>p.dir)||chain.some((p,i)=>i>=2&&
   (p.t-chain[i-2].t<.39||p.t-chain[i-2].t>.89)))continue
  const count=Math.min(10,Math.floor((chain.length-1)/2))
  if(count<=db.rotations||part.filter(p=>p.stretched&&p.thighVisible&&p.anchor).length<count*1.4)continue
  db.rotations=count
  db.end=Math.min(next.end,chain[count*2].t+.045)
  db.metric='포에테 '+count+'회 / 전환 구간 윤곽 '+slices.length+'회'
  db.why='다리가 양쪽으로 펼쳐진 뒤 처음 방향으로 돌아온 구간을 셌습니다. 카메라 전환부는 지지발 주변의 다리 윤곽과 대조했습니다. 다른 자세로 바뀌거나 발꿈치를 댄 지점은 확인하세요.'
 }
}
function repeatedDip({frames},events,r){
 for(const db of events.filter(e=>e.code==='fouettePair'&&e.rotations>=5)){
  if(blocked(events,db.start,db.end,['legLow','legLower','legLarge']))continue
  const poses=frames.filter(p=>p.t>db.start+(db.end-db.start)/db.rotations&&p.t<db.end-.12&&
   p.conf>=.5&&p.tilt<25&&p.stretched&&p.reliable&&p.thighVisible&&p.anchor&&p.leg&&p.supportSide&&
   p.supportAngle>=162&&p.bend>=160&&p.anchor.visibility>.42)
  const views=[]
  for(const f of poses){
   const dx=(f.leg.x-f.hips.x)*r*f.swing
   if(dx<.8*f.size||dx>1.45*f.size)continue
   const knee=Math.atan2(f.leg.y-f.hips.y,dx)*180/Math.PI
   const dev=Math.min(knee,-f.elevation,90-f.wide,90-f.extension)
   if(!(dev>=5&&dev<=20)||Math.abs(knee+f.elevation)>7)continue
   views.push({f,dev})
  }
  if(views.length<5||views.at(-1).f.t-views[0].f.t<1.55||
    !views.every(p=>p.f.supportSide===views[0].f.supportSide))continue
  const sides=[-1,1].map(sign=>views.filter(p=>p.f.swing===sign))
  if(!sides.every(g=>g.length>=2&&g.at(-1).f.t-g[0].f.t>.43))continue
  const item=sides.map(g=>g.slice().sort((p,q)=>q.dev-p.dev)[1]).sort((p,q)=>p.dev-q.dev)[0]
  const f=item.f,dev=Math.round(item.dev)
  events.push({code:dev<=10?'legLow':'legLower',t:f.t,x:f.leg.x,y:f.leg.y,start:db.start,end:db.end,
   metric:'포에테 수평 편차 약 '+dev+'° / 양쪽 측면 '+views.length+'프레임',
   why:'첫 회전 이후 같은 지지 다리 위에서 양쪽 측면 모두 무릎과 발목이 수평보다 낮게 보였습니다. 한 번만 감점했습니다. 카메라 기울기는 확인이 필요합니다.'})
 }
}
// Split direction into individual sweeps. A sparse view can bridge at most
// one gap and a half-turn at the angle seam needs a previous high velocity.
// Never wrap a reversal just to complete a turn.
export function clubSweeps(rows){
 const out=[]
 for(let i=0;i+4<rows.length;i++){
  let theta=0,prior=0,unwrapped=false,bridges=0
  for(let j=i+1;j<rows.length;j++){
   const p=rows[j],a=rows[j-1],dt=p.t-a.t
   if(dt<.032||dt>.505||p.t-rows[i].t>1.45||Math.abs(p.size/rows[i].size-1)>.265)break
   if(dt>.35&&++bridges>1)break
   let u=Math.atan2(a.dx*p.dy-a.dy*p.dx,a.dx*p.dx+a.dy*p.dy)
   if(Math.abs(u)>2.90){
    if(unwrapped||dt>.145||Math.abs(prior)<1.65||prior*theta<=0||Math.abs(theta)<Math.PI||
      Math.abs(prior)/Math.abs(u)<.57)break
    if(theta*u<0)u-=Math.sign(u)*2*Math.PI
    unwrapped=true
   }
   if(theta*u<0&&Math.abs(u)>.26&&Math.abs(theta)>.26)break
   theta+=u;prior=u
   if(Math.abs(theta)<Math.PI*2-.0001)continue
   const path=rows.slice(i,j+1)
   if(path.length<5||span(path)<.32||!opposed(path,p=>p.dx)||!opposed(path,p=>p.dy))break
   const dirs=path.map(p=>Math.atan2(p.dy,p.dx)).sort((p,q)=>p-q)
   if(dirs.some((u,k)=>u-(k?dirs[k-1]:dirs.at(-1)-2*Math.PI)>2.85))break
   out.push({path,unwrapped,bridges})
   break
  }
 }
 return out
}
function insideLeg(f,p){
 if(!f||f.conf<.48||!(f.wide>=76&&f.tilt<28&&f.leg&&f.leg.visibility>=.4))return false
 if(p.under&&f.wrist?.y>f.hips.y+.10*f.size&&f.leg.y<f.hips.y+.12*f.size)return true
 // A slightly lowered thigh is not necessarily level. Project the actual
 // hip-to-knee segment and require both wrists below it, not below the hip.
 if(!Array.isArray(f.wrists)||f.wrists.length!==2||Math.abs(f.leg.x-f.hips.x)*f.ratio<.78*f.size)return false
 return f.wrists.every(q=>{
  if(!q)return false
  const u=(q.x-f.hips.x)/(f.leg.x-f.hips.x)
  return u>=.1&&u<=.94&&q.y>f.hips.y+u*(f.leg.y-f.hips.y)+.15*f.size
 })
}
export function rotatingClubs({apparatus,frames},events){
 for(const db of events.filter(e=>e.code==='fouettePair'&&e.rotations>=4)){
  if(blocked(events,db.start,db.end,['daClub','daMill','daSmall','daRoll']))continue
  const rows=apparatus.filter(p=>!p.r&&during(db.start,db.end)(p)&&p.score>=280&&[4,5].includes(p.hand)&&
   Math.abs(Math.hypot(p.dx,p.dy)-1)<.02&&Math.abs(p.bx)<2&&Math.abs(p.by)<1.15)
  const [a,b]=[4,5].map(side=>clubSweeps(rows.filter(p=>p.hand===side)))
  chron:for(const left of a)for(const right of b){
   if(left.unwrapped&&right.unwrapped||left.bridges+right.bridges>2)continue
   const u=left.path,v=right.path
   const both=Math.min(u.at(-1).t,v.at(-1).t)-Math.max(u[0].t,v[0].t)
   if(both<.68*Math.max(span(u),span(v)))continue
   const pairs=u.filter(p=>v.some(q=>Math.abs(p.t-q.t)<.035&&
    Math.hypot(p.bx-q.bx,p.by-q.by)>.4))
   if(pairs.length<3||span(pairs)<.38||pairs.filter(p=>v.some(q=>Math.abs(p.t-q.t)<.035&&
    p.dx*q.dx+p.dy*q.dy<.79)).length<2)continue
   const anchor=pairs.find(p=>insideLeg(frames.find(f=>Math.abs(f.t-p.t)<.021),p))
   if(!anchor)continue
   events.push({code:'daClub',dbAt:db.t,start:Math.min(u[0].t,v[0].t),end:Math.max(u.at(-1).t,v.at(-1).t),
    t:anchor.t,x:anchor.x,y:anchor.y,metric:'포에테 중 다리 아래 / 두 곤봉 각 1회전 추정',
    why:'다리 아래 손목과 두 곤봉의 각도 변화를 대조했습니다. '+
     (left.unwrapped||right.unwrapped?'반 바퀴에 가까운 변화는 직전 방향으로 추정했습니다. ':'')+'원 완성 여부를 확인하세요.'})
   break chron
  }
 }
}
// Only use the uninterrupted part of the sky track at this camera scale.
// Count an entire change of view (broad, narrow, broad) as one half-turn.
// Width alone can change with gestures, so require a mass minimum too.
export function projectionSeries(body,low=false){
 const flat=body.map(p=>({...p,v:p.mass+4*p.width}))
 const peaks=flat.filter((p,i)=>p.width>0&&p.v>=(flat[i-1]?.v??0)&&p.v>(flat[i+1]?.v??0))
 const gap=(a,b)=>b.t-a.t
 const valley=(a,b)=>flat.some(v=>v.t>a.t+.035&&v.t<b.t-.035&&
  v.width<=Math.min(a.width,b.width)*(low?.68:.82)&&v.mass<=Math.min(a.mass,b.mass)*(low?.84:.905))
 let longest=[]
 for(let i=0;i<peaks.length;i++){
  const chain=[peaks[i]]
  for(const b of peaks.slice(i+1)){
   const a=chain.at(-1),d=gap(a,b)
   if(d>(low?.52:.27))break
   if(d<(low?.19:.133)||!valley(a,b))continue
   if(chain.length>=2&&Math.abs(d-gap(chain.at(-2),a))>(low?.207:.097))break
   chain.push(b)
  }
  if(chain.length>longest.length)longest=chain
 }
 return longest
}
function changeOfView(data,events,ratio,group,top,s,h){
 const {frames,objectView:{distant,disks},type,apparatus}=data
 const low=type==='볼'
 const track=chunks(group,.315).find(g=>g.includes(top))
 if(!track||track.length<18||span(track)<1.19)return false
 const a=track[0],b=track.at(-1),step=s*h
 const f=frames.filter(q=>during(a.t-.055,b.t+.055)(q)&&q.size>.6*s&&q.size<1.55*s&&q.conf>=.26&&q.tilt<48)
 if(f.length<11||span(f)<1.08||f.some((p,i)=>i&&p.t-f[i-1].t>.228))return false
 const raw=distant.filter(p=>during(a.t-.055,b.t+.055)(p)&&f.some(q=>
  Math.abs(p.t-q.t)<.11&&Math.abs(p.x-q.hips.x*ratio*h)<.91*step))
 const chain=chunks(raw,.078,(p,q)=>Math.abs(q.x-p.x)<.74*step&&Math.abs(q.b-p.b)<.61*step)
  .find(g=>g.length>=22&&span(g)>=1.12)
 if(!chain||Math.abs(a.x-f[0].hips.x)*ratio>s*3.6||Math.abs(b.x-f.at(-1).hips.x)*ratio>2*s||
  blocked(events,a.t,b.t+.82,['daCatch','daBall','daThrow','daSmall','catch2','catch3',...insideDB]))return false
 const peaks=projectionSeries(chain,low)
 if(peaks.length<5||peaks[0].t>top.t||peaks.at(-1).t<top.t||
    Math.abs(peaks[0].x-peaks.at(-1).x)<.52*step)return false
 const after=frames.filter(p=>during(b.t,b.t+.9)(p)&&p.size>(low?1.8:1.35)*s&&p.conf>.28)
 if(!after.length||after[0].t-b.t>.58)return false
 if(!low){
  // For very small people at the horizon, the lower half of the trunk
  // can disappear. Require planted observations and two facing signs.
  if(peaks.length<7||span(peaks)<.86||!opposed(f.filter(p=>Math.abs(p.facing)>.38),p=>p.facing)||
     f.filter(p=>p.anchor&&p.tilt<20&&p.anchor.y-p.hips.y>s*.94).length<8)return false
  const contact=apparatus.find(q=>!q.r&&q.score>370&&q.t>b.t&&q.t-b.t<.87&&
   after.some(p=>Math.abs(p.t-q.t)<.055&&p.tilt>116&&p.wrist&&p.wrist.y>p.hips.y+.42*p.size))
  if(!contact||!after.some(p=>p.t<contact.t&&p.tilt>=67&&p.tilt<=149))return false
  events.push({code:'risk',start:peaks[0].t,t:top.t,end:contact.t,x:top.x,y:top.y,extraTurn:true,
   metric:'높은 던지기 / 세 바퀴 / 몸통 윤곽 '+peaks.length+'회',
   why:'비행 중 몸통의 폭과 면적이 함께 변한 주기를 셌습니다. 화면 전환 뒤 손에 있는 곤봉을 확인했습니다. 실제 받는 시각과 두 곤봉의 위치는 확인하세요.'})
  return true
 }
 const stand=f.filter(p=>p.anchor&&p.anchor.y-p.hips.y>.96*s)
 const seated=f.filter(p=>!p.anchor&&p.tilt<45&&p.hips.y>=f[0].hips.y+1.1*s)
 if(stand.length<2||seated.length<6||span(seated)<.5||seated[0].t-stand[0].t>.7||
    peaks[0].t>=seated[0].t||peaks.at(-1).t-seated[0].t<.68||
    Math.abs(peaks[0].t+peaks[4].t-2*peaks[2].t)>.26)return false
 // Follow a second, larger disk in the close shot, descending towards
 // the lap and staying between the knees and the pelvis, away from hands.
 const seat=after.find(p=>p.tilt<47&&p.wrist&&p.wrist.y>=p.hips.y-.27*p.size)
 if(!seat)return false
 const large=disks.filter(p=>during(b.t+.01,b.t+.67)(p)&&p.q>=25&&p.r>.12*seat.size&&p.r<.38*seat.size)
 const points=large.filter(p=>Math.abs(p.y-seat.hips.y)<.32*seat.size&&distance(p,seat.hips,ratio)<1.43*seat.size&&
  Math.abs(p.x-seat.hips.x)*ratio>.52*seat.size&&distance(p,seat.wrist,ratio)>1.22*seat.size&&
  (p.x-seat.hips.x)*(seat.wrist.x-seat.hips.x)<0)
 const settle=chunks(points,.079,(p,q)=>distance(p,q,ratio)<.22*seat.size).find(g=>g.length>=4)
 if(!settle)return false
 const caught=settle[0]
 if(!large.some(p=>p.t<caught.t&&caught.t-p.t<.21&&p.y<caught.y-1.3*seat.size&&
   Math.abs(p.x-caught.x)*ratio<1.1*seat.size&&Math.abs(p.r/caught.r-1)<.38))return false
 events.push({code:'risk',seated:true,legCatch:true,start:a.t,end:caught.t,t:top.t,x:top.x,y:top.y,
   metric:'높은 던지기 / 서서 앉기 / 다리로 받기 추정',
   why:'회전 중 몸통 폭과 면적이 두 주기 변했고 앉은 뒤 볼이 손목 반대쪽 다리 사이에서 멈췄습니다. 회전 완성과 손이 닿았는지 확인하세요.'})
 return true
}

// Thin detached shafts on a light, relatively uniform carpet.
// A ridge needs a brighter neighbour on BOTH sides. Reject broad
// silhouettes, carpet borders and clipped line segments.
export function looseClubs(buf,w,h,t,f){
 const s=h*f.size
 if(!(s>=17&&s<=.33*h&&f.hips.y>.41))return []
 const x0=Math.max(6,Math.round(f.hips.x*w-3*s)),x1=Math.min(w-7,Math.round(f.hips.x*w+3*s))
 const y0=Math.max(6,Math.round(f.hips.y*h-.11*s)),y1=Math.min(h-7,Math.round(f.hips.y*h+1.7*s))
 const exposure=Math.min(1.13,Math.max(.72,lightLevel(buf,w,h,.85)/225))
 const ink=new Set(),clubs=[]
 const d=Math.min(6,Math.max(3,Math.round(s*.13))),offsets=[4*d,4*d*w,4*d*(w-1),4*d*(w+1)]
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const j=w*y+x,k=j*4+1,g=buf[k]
  if(g>219*exposure||buf[k-1]-g>102*exposure)continue
  for(const u of offsets){
   const a=buf[k-u],b=buf[k+u]
   if(Math.min(a,b)>Math.max(151*exposure,g+19*exposure)&&Math.abs(a-b)<32*exposure){ink.add(j);break}
  }
 }
 for(const head of ink){
  const group=[head];ink.delete(head)
  let X=0,Y=0,light=255
  for(const j of group){
   const x=j%w,y=(j-x)/w
   X+=x;Y+=y;light=Math.min(light,buf[j*4+1])
   for(let u=j-w*2;u<=j+w*2;u+=w)for(let k=u-2;k<=u+2;k++)if(ink.delete(k))group.push(k)
  }
  const n=group.length
  if(n<.35*s||n>7*s||light>166*exposure)continue
  X/=n;Y/=n
  let xx=0,xy=0,yy=0
  for(const j of group){
   const u=j%w-X,v=Math.floor(j/w)-Y
   xx+=u*u;xy+=u*v;yy+=v*v
  }
  const theta=Math.atan2(2*xy,xx-yy)/2,dx=Math.cos(theta),dy=Math.sin(theta)
  let lo=0,hi=0,width=0
  for(const j of group){
   const u=j%w-X,v=Math.floor(j/w)-Y,a=u*dx+v*dy
   lo=Math.min(lo,a);hi=Math.max(hi,a);width+=(u*dy-v*dx)**2
  }
  const len=hi-lo,sigma=Math.sqrt(width/n)
  if(len<.39*s||len>1.44*s||sigma>len*.119||n<.56*len||n>5*len)continue
  const x=(X+(hi+lo)*dx/2)/w,y=(Y+(hi+lo)*dy/2)/h
  clubs.push({t,x,y,q:n,dx,dy,len:len/h})
 }
 return clubs.sort((a,b)=>b.q-a.q).slice(0,4)
}

// Follow an individual shaft through several rebounds, a distinct rest
// and a stationary reach to retrieve it. A placement or an uninterrupted
// spin does not have the required sequence of damping reversals.
export function clubRecoveries({frames,type,cycle,objectView,apparatus},events){
 const rods=objectView?.rods
 if(type!=='곤봉'||!rods?.length||cycle==='2022'||!frames.length)return
 const r=frames[0].ratio
 const dist=(a,b)=>Math.hypot((a.x-b.x)*r,a.y-b.y)
 const delta=(p,q)=>Math.atan2(p.dx*q.dy-p.dy*q.dx,p.dx*q.dx+p.dy*q.dy)
 for(let k=0;k<rods.length;k++){
  const a=rods[k]
  if(a.q<a.len*270||a.len<.055||events.some(e=>e.code.startsWith('drop')&&Math.abs(e.t-a.t)<1.8))continue
  const path=[a]
  for(let j=k+1;j<rods.length&&rods[j].t<=a.t+1.66;){
   const p=path.at(-1),t=rods[j].t
   if(t-p.t>.08)break
   const next=[]
   do{next.push(rods[j++])}while(j<rods.length&&rods[j].t===t)
   if(t===p.t)continue
   const q=next.filter(c=>dist(c,p)<.31*Math.max(p.len,c.len)&&
    c.len>=p.len*.63&&c.len<p.len*1.87&&Math.abs(delta(p,c))<.86)
    .sort((u,v)=>dist(u,p)-dist(v,p))[0]
   if(!q)break
   path.push(q)
  }
  if(path.length<14)continue
  const rest=path.findIndex((p,i)=>i>=5&&path.length-i>=6&&
   path.slice(i,i+6).every(q=>dist(q,p)<.14*p.len&&Math.abs(delta(p,q))<.145&&Math.abs(q.len-p.len)<.22*p.len))
  if(rest<0)continue
  const anchor=path[rest],stop=path[rest+5]
  const angles=path.slice(0,rest+1).map(p=>delta(anchor,p))
  const swings=[]
  for(let i=1;i<angles.length;i++){
   const d=angles[i]-angles[i-1]
   if(Math.abs(d)<.08)continue
   if(swings.length&&swings.at(-1)*d>0)swings[swings.length-1]+=d
   else swings.push(d)
  }
  if(swings.length<3||Math.abs(swings[0])<.62||Math.abs(swings[1])<.43||
     Math.abs(swings[2])<.26||dist(anchor,a)<.25*anchor.len||
     Math.max(...angles)-Math.min(...angles)<.74||Math.max(...angles)<.14||Math.min(...angles)>-.14)continue
  const poses=frames.filter(f=>f.t>=a.t-.12&&f.t<=stop.t+.09&&f.conf>=.25)
  if(poses.length<6||poses.some((f,i)=>f.anchor||f.tilt<40||f.tilt>123||i&&f.t-poses[i-1].t>.23||
    dist(f.hips,anchor)>2.1*f.size||anchor.y<f.hips.y+.36*f.size)||
    poses.filter(f=>f.tilt>=70).length<3||
    poses.filter(f=>f.wrist&&dist(f.wrist,anchor)>1.2*anchor.len).length<4)continue
  const reach=frames.find(f=>f.t>stop.t&&f.t<=stop.t+.64&&f.conf>.38&&f.wrist&&
   dist(f.wrist,anchor)<.59*anchor.len&&dist(f.hips,poses[0].hips)<.86*anchor.len&&f.tilt<47&&!f.anchor)
  if(!reach||rods.some(q=>q.t>reach.t+.12&&q.t<reach.t+.52&&dist(q,anchor)<.17*anchor.len&&
    Math.abs(delta(q,anchor))<.2)||!frames.some(f=>f.t>reach.t&&f.t<reach.t+.47&&
    f.conf>.35&&f.wrist&&f.wrist.y<anchor.y-.41*anchor.len))continue
  const end=reach.t
  if(events.some(e=>(e.end??e.t)>=a.t-.21&&(e.start??e.t)<=end&&
    (['risk','fall','support'].includes(e.code)||e.code.startsWith('da')||e.code.startsWith('drop'))))continue
  if(!apparatus?.some(p=>!p.r&&p.score>250&&p.t>=a.t-.4&&p.t<stop.t))continue
  events.push({code:'drop0',start:a.t,end,t:a.t,x:a.x,y:a.y,action:'곤봉 제자리 회수',
   metric:'바닥 방향 전환 '+swings.length+'회 / 회수까지 '+(end-a.t).toFixed(2)+'초',
   why:'곤봉 하나가 매트에서 여러 번 방향을 바꾸고 멈춘 뒤 손이 그 자리로 이동했습니다. 발을 옮기지 않은 회수로 추정했습니다. 안무상 놓기인지 확인하세요.'})
 }
}

// FIG A 5.2.5. A clearly observed high throw can interrupt dance steps
// even when there is no DA or R. The flight alone never awards difficulty.
// Only use the visible portion of the arc and the scale in the same shot.
export function highThrowIntervals(data){
 const {frames,objectView,type,cycle,w,h}=data
 if(!objectView?.sky?.length||!frames?.length||cycle==='2022'||!['볼','곤봉'].includes(type)||!(w>0&&h>0))return []
 const r=w/h,out=[]
 for(const {g,top,peak} of highPaths(objectView.sky,r)){
  const a=g[0],z=g.at(-1)
  if(g.length<24||span(g)<1.22||Math.min(peak-a.t,z.t-peak)<.44||
    g.some((q,i)=>i&&q.t-g[i-1].t>.158))continue
  const people=frames.filter(f=>during(a.t,z.t)(f)&&f.conf>=.23)
  if(people.length<9||span(people)<.95||people[0].t-a.t>.24||z.t-people.at(-1).t>.24)continue
  const s=mid(people.map(p=>p.size))
  if(s>.085||people.some((p,i)=>p.size<s*.6||p.size>s*1.45||i&&p.t-people[i-1].t>.34))continue
  const heights=people.filter(p=>p.anchor&&p.tilt<25&&p.bend>=153).map(p=>p.anchor.y-p.hips.y+1.79*p.size)
  const stature=Math.max(3.55*s,heights.length>=3?mid(heights):3.95*s)
  if(!(Math.min(a.y,z.y)-top.y>2*stature)||
     Math.abs(a.x-people[0].hips.x)*r>2.8*s||Math.abs(z.x-people.at(-1).hips.x)*r>2.8*s||
     Math.abs(top.x-mid(people.map(p=>p.hips.x)))*r>3.3*s)continue
  out.push({high:true,t:top.t,start:a.t,end:z.t})
 }
 return out
}

import {lightLevel} from './performance.mjs?v=261220e'
// A roll can hide both wrists and reverse the pose landmarks. Around a
// low, folded pose, inspect the carpet, moving leg and adjacent ribbon
// separately. Keep only normalized geometry. Insufficient contrast is a miss.
const median=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]
export function rollWindows(frames,duration){
 const groups=[]
 for(const p of frames){
  if(p.tilt<65||p.hips.y<.575||p.shoulders.y<=.54||p.conf<.24)continue
  if(!groups.length||p.t-groups.at(-1).at(-1).t>.56)groups.push([])
  groups.at(-1).push(p)
 }
 const times=new Set()
 for(const g of groups){
  if(g.length<3||g.at(-1).t-g[0].t<.38)continue
  for(let i=Math.max(0,Math.floor(g[0].t*20)-15);i<=Math.ceil(g.at(-1).t*20)+12&&i/20<duration;i++){
   if(times.size>=440)break
   times.add(i/20)
  }
 }
 return [...times]
}

export function floorReader(w,h){
 const tones=new Uint8Array(w*h),color=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 return (buf,t,frames)=>{
  const views=frames.filter(f=>Math.abs(f.t-t)<.48&&f.conf>.24&&f.size*h>=14)
  if(views.length<2)return
  const s=median(views.map(f=>f.size))*h,cx=median(views.map(f=>f.hips.x))*w,cy=median(views.map(f=>f.hips.y))*h
  if(cy<h*.49||s<16||s>h*.235)return
  const left=Math.max(1,Math.floor(cx-s*3.6)),right=Math.min(w-2,Math.ceil(cx+s*3.6))
  const top=Math.max(1,Math.floor(cy-3.15*s)),bottom=Math.min(h-2,Math.round(cy+s*1.6))
  let ground=0
  tones.fill(0);color.fill(0)
  for(let y=bottom;y>=top;y--){
   let light=0
   for(let x=left;x<=right;x++){
    const n=y*w+x,j=4*n,r=buf[j],g=buf[j+1],b=buf[j+2]
    const max=Math.max(r,g,b),range=max-Math.min(r,g,b)
    if(g>130&&r>145&&b>92&&range<105)light++
    if(max>=119&&range>88)color[n]=1
    if(r>=91&&g>=55&&r-g>13&&r-g<73&&g-b>5&&g-b<57&&r-b<104&&g<168)tones[n]=1
   }
   if(light>.5*(right-left)&&y>cy-1.3*s)ground=y
  }
  if(!ground||ground>cy+.92*s)return
  let best,weight=0
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const seed=y*w+x
   if(!tones[seed])continue
   let n=1,lo=x,hi=x,base=y
   queue[0]=seed;tones[seed]=0
   for(let k=0;k<n;k++){
    const p=queue[k],a=p%w,b=(p-a)/w
    if(a<lo)lo=a
    if(a>hi)hi=a
    if(b>base)base=b
    for(let j=p-w;j<=p+w;j+=w)for(let l=j-1;l<=j+1;l++)if(tones[l]){
     queue[n++]=l;tones[l]=0
    }
   }
   if(base<ground-.23*s||base>ground+1.74*s||hi-lo<.26*s||n<.11*s*s||
      Math.abs((lo+hi)/2-cx)>2.55*s||base-y<.62*s||base-y>3.75*s)continue
   const merit=n/(1+.32*Math.abs((lo+hi)/2-cx)/s)
   if(merit<weight)continue
   let upper=0,un=0,lower=0,ln=0
   for(let k=0;k<n;k++){
    const p=queue[k],a=p%w,b=(p-a)/w
    if(b<y+.24*(base-y)){upper+=a;un++}
    if(b>base-.24*(base-y)){lower+=a;ln++}
   }
   if(un<5||ln<5)continue
   weight=merit
   best={t,size:s/h,top:y/h,base:base/h,x:lower/ln/w,tip:upper/un/w,ground:ground/h}
  }
  if(!best)return
  // Count separated stripe crossings in parallel rows. Suppress solid
  // patches and large empty gaps, then retain only the densest cluster.
  let stripes=0,full=0,core=[]
  for(let y=Math.max(top,Math.floor(best.base*h-1.53*s));y<=Math.min(bottom,best.base*h-.25*s);y++){
   const row=[]
   let last=-100,first=last
   const push=()=>{if(last-first>=1&&last-first<.35*s)row.push((first+last)/2)}
   for(let x=left;x<=right;x++)if(color[y*w+x]){
    if(x-last>Math.max(2,.08*s)){push();first=x}
    last=x
   }
   push()
   let start=0
   for(let i=0;i<row.length;i++){
    if(i&&row[i]-row[i-1]>.98*s)start=i
    while(row[i]-row[start]>2.75*s)start++
    const count=i-start+1
    if(count<4||row[i]-row[start]<.82*s)continue
    stripes=Math.max(stripes,count)
    if(count>=4){full++;core.push([y,row[start],row[i]]);break}
   }
  }
  if(core.length){
   const [y,a,b]=core[Math.floor(core.length/2)]
   best.left=a/w;best.right=b/w;best.y=y/h
  }
  return {...best,stripes,full}
 }
}
export function validRipples(rows,duration){
 const ok=(n,lo=0,hi=1)=>Number.isFinite(n)&&n>=lo&&n<=hi
 return Array.isArray(rows)&&rows.length<=440&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&
  (!i||p.t-rows[i-1].t>.048)&&ok(p.x)&&ok(p.tip)&&ok(p.size,.01,.24)&&ok(p.ground)&&
  ok(p.top)&&ok(p.base,p.top,1)&&Number.isInteger(p.stripes)&&Number.isInteger(p.full)&&
  ok(p.full,0,480)&&(p.full?ok(p.left)&&ok(p.right,p.left,1)&&ok(p.y)&&ok(p.stripes,4,120):
   p.stripes===0&&p.left==null&&p.right==null&&p.y==null))
}

// A single frame with four crossings does not establish a spiral. Look
// for a continuous moving pattern, a low support and a complete roll
// from an upright trunk through inversion and out on the other side.
export function rollSpirals(rows,frames,events){
 if(!rows?.length||!frames.length)return []
 const groups=[],ratio=frames[0].ratio
 const mid=p=>(p.left+p.right)/2
 const side=p=>Math.sign(mid(p)-p.x)
 const angle=p=>(p.tip-p.x)*ratio/p.size
 const tall=p=>(p.base-p.top)/p.size
 for(const p of rows){
  if(p.stripes<4||p.full<7||tall(p)<1.43||p.base<p.ground-.05*p.size||
     Math.abs(mid(p)-p.x)*ratio>2.45*p.size||p.y>p.base||p.y<p.base-1.65*p.size)continue
  const last=groups.at(-1)?.at(-1)
  if(!last||p.t-last.t>.12||Math.abs(last.ground-p.ground)>.04||
     Math.abs(mid(last)-mid(p))*ratio>.86*p.size||side(last)!==side(p))groups.push([])
  groups.at(-1).push(p)
 }
 const out=[]
 for(const g of groups){
  const a=g[0],b=g.at(-1),start=a.t,end=b.t
  if(g.length<7||end-start<.33||end-start>1.34||g.filter(p=>p.full>=11).length<4||
     Math.abs(mid(b)-mid(a))*ratio<.32*a.size||!g.some(p=>tall(p)>2.12)||
     !g.some(p=>Math.abs((mid(p)-p.x)-(mid(a)-a.x))*ratio>.17*a.size))continue
  const dir=Math.sign(a.x-b.x)
  if((a.x-b.x)*ratio*dir<.44*a.size||g.filter(p=>angle(p)*dir>.34).length<2||
     !g.some(p=>Math.abs(angle(p))<.24&&tall(p)>1.78))continue
  const exit=rows.filter(p=>p.t>end&&p.t<=end+.58&&Math.abs(p.ground-a.ground)<.046&&
    Math.abs(p.x-b.x)*ratio<1.36*a.size&&angle(p)*dir<-.42&&tall(p)<1.74)
  if(exit.length<3||exit.at(-1).t-exit[0].t<.096)continue
  const low=f=>f.hips.y>=a.ground-.5*a.size&&f.conf>=.25
  const before=frames.filter(f=>f.t>=start-.78&&f.t<start&&low(f)&&f.tilt<48&&
   (f.hips.x-f.shoulders.x)*dir*ratio>.12*f.size)
  const roll=frames.filter(f=>f.t>=start&&f.t<=end+.16&&low(f)&&f.tilt>=72&&f.tilt<=139&&
   f.shoulders.y>a.ground-.45*a.size)
  const after=frames.filter(f=>f.t>end&&f.t<=end+1.13&&f.tilt<50&&f.conf>=.28)
  if(before.length<2||roll.length<2||after.length<2||
     events.some(e=>e.t>=start-.22&&e.t<=end+.48&&
      (e.code.startsWith('drop')||['risk','fall','support','pencheTurn','daSpiral','daSnake'].includes(e.code))))continue
  const peak=g.reduce((a,b)=>a.full>=b.full?a:b)
  out.push({code:'daSpiral',start,end,t:peak.t,x:mid(peak),y:peak.y,
   radius:Math.min(.28,Math.max(.065,(peak.right-peak.left)*.76)),
   metric:'바닥 구르기 / 반복 윤곽 '+g.length+'프레임',
   why:'등을 대고 다리가 머리 위를 지나 반대쪽으로 넘어가는 동안 리본 무늬가 이어져 나선과 바닥 회전으로 추정했습니다.'})
 }
 return out
}

// A multicolour spiral may be split into many short arcs. Work in the
// lower part of a supported balance, independently of the wrist tracker.
// Repeated crossings are measured on many parallel scanlines. Motion is
// required on the actual strokes, so a stationary carpet print fails.
const raisedKnee=f=>f.anchor&&f.leg&&f.conf>.36&&f.size>=.063&&f.tilt<29&&
 f.anchor.y>f.hips.y+1.54*f.size&&Math.abs(f.leg.x-f.hips.x)*f.ratio>.56*f.size&&
 Math.abs(f.leg.y-f.hips.y)<.65*f.size&&f.bend>=18&&f.bend<=104
export function coilWindows(frames,duration){
 const plan=new Map()
 for(const f of frames.filter(raisedKnee)){
  for(let i=Math.max(0,Math.round(f.t*20)-2);i<=Math.round(f.t*20)+2&&i/20<duration;i++){
   const t=i/20
   if(!plan.has(t)||Math.abs(plan.get(t).t-t)>Math.abs(f.t-t))plan.set(t,f)
  }
 }
 return plan
}
export function coilReader(w,h){
 const last=new Uint8Array(w*h*4)
 let time=-1
 return (buf,t,f)=>{
  const cx=f.anchor.x*w,cy=f.anchor.y*h,s=f.size*h
  const x0=Math.max(2,Math.round(cx-2.4*s)),x1=Math.min(w-2,Math.round(cx+2.4*s))
  const y0=Math.max(2,Math.round(cy-1.62*s)),y1=Math.min(h-2,Math.round(cy+.1*s))
  const dt=t-time
  time=t
  if(dt>.115||dt<.024||s<15){last.set(buf);return}
  const exposure=Math.max(.73,Math.min(1,lightLevel(buf,w,h)/225))
  const hits=[]
  for(let y=y0;y<y1;y++){
   const strokes=[]
   let a=-1,n=0
   for(let x=x0;x<=x1;x++){
    const k=4*(y*w+x),r=buf[k],g=buf[k+1],b=buf[k+2]
    const high=Math.max(r,g,b),chroma=high-Math.min(r,g,b)
    if(x<x1&&high>=58*exposure&&chroma>39*exposure&&chroma>.47*high){
     if(a<0)a=x
     if(Math.abs(r-last[k])+Math.abs(g-last[k+1])+Math.abs(b-last[k+2])>=64*exposure&&
       Math.abs((r-g)-(last[k]-last[k+1]))+Math.abs((g-b)-(last[k+1]-last[k+2]))>32*exposure)n++
    }else if(a>=0){
     if(x-a<=Math.max(4,.23*s)&&n)strokes.push({x:(x+a-1)/2,n})
     a=-1;n=0
    }
   }
   let best
   for(let i=0;i<strokes.length-3;i++){
    let ink=strokes[i].n
    for(let j=i+1;j<strokes.length;j++){
     const gap=strokes[j].x-strokes[j-1].x
     if(gap<.088*s||gap>.76*s)break
     ink+=strokes[j].n
     const spread=strokes[j].x-strokes[i].x
     if(j-i<3||spread<.52*s||spread>2*s||ink<.13*s)continue
     const power=j-i+1
     if(!best||best.power<power)best={x:(strokes[j].x+strokes[i].x)/2,y,power,spread}
    }
   }
   if(best)hits.push(best)
  }
  last.set(buf)
  if(hits.length<3)return
  let group=[]
  for(const p of hits){
   const g=hits.filter(a=>Math.abs(a.y-p.y)<.45*s&&Math.abs(a.x-p.x)<.3*s)
   if(g.length>group.length)group=g
  }
  if(group.length<3||group.at(-1).y-group[0].y<.08*s)return
  return {t,x:median(group.map(p=>p.x))/w,y:median(group.map(p=>p.y))/h,
   span:median(group.map(p=>p.spread))/w,lines:group.length,bands:Math.max(...group.map(p=>p.power))}
 }
}
export function validCoils(rows,duration){
 return Array.isArray(rows)&&rows.length<=duration*20+1&&rows.every((p,i)=>p&&
  [p.x,p.y,p.span].every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&p.span>0&&
  Number.isFinite(p.t)&&p.t>=0&&p.t<=duration&&(!i||p.t-rows[i-1].t>.044)&&
  Number.isInteger(p.lines)&&p.lines>=3&&p.lines<=480&&
  Number.isInteger(p.bands)&&p.bands>=4&&p.bands<=120)
}

// A spiral during an already detected passé still needs a second
// criterion. A pattern under a lifted leg alone is never sufficient.
// Two sightings at the back of the pelvis, a stable standing leg and
// absence of contradictory wrist positions are required for this estimate.
export function balanceCoils({type,cycle,frames,coils},events){
 if(type!=='리본'||cycle==='2022'||!coils?.length)return
 for(const db of events.filter(e=>e.code==='passe'&&e.end-e.start>=.45)){
  const a=db.start,b=db.end
  if(events.some(e=>(e.end??e.t)>=a-.07&&(e.start??e.t)<=b+.07&&
    (e.code.startsWith('da')||e.code.startsWith('drop')||['risk','support','step','fall'].includes(e.code))))continue
  const rows=coils.filter(p=>p.t>=a&&p.t<=b)
  const strong=p=>p.lines>=6&&p.bands>=5
  if(rows.length<7||rows.at(-1).t-rows[0].t<.37||
    rows.filter(strong).length<4||
    rows.some((p,i)=>i&&p.t-rows[i-1].t>.16))continue
  const poses=frames.filter(f=>f.t>=rows[0].t-.06&&f.t<=rows.at(-1).t+.06)
  const g=poses.filter(raisedKnee)
  if(g.length<5||g.length<poses.length*.75||g.some((p,i)=>i&&p.t-g[i-1].t>.22))continue
  const f=g[g.length>>1],s=median(g.map(p=>p.size)),r=f.ratio
  const dir=Math.sign(f.leg.x-f.hips.x),along=(x,y)=>(x-y)*dir*r/s
  // Different ridges can be strongest for one exposure. Reject a
  // displaced group, but tolerate a single swapped peak when both
  // neighbours agree and stay within the tracking window.
  const centers=rows.map((p,i)=>i&&i+1<rows.length?median([rows[i-1].x,p.x,rows[i+1].x]):p.x)
  if(!dir||g.some(q=>along(q.leg.x,q.hips.x)<.51||q.profileSide===-dir||
    Math.abs(along(q.anchor.x,f.anchor.x))>.32||Math.abs(q.anchor.y-f.anchor.y)>.38*s)||
    rows.some((p,i)=>Math.abs(along(p.x,f.anchor.x))>2.1||p.y<f.hips.y+.65*s||
     p.y>f.anchor.y+.21*s||p.span*r>2.4*s||Math.abs(along(p.x,centers[i]))>.81||
     i&&(Math.abs(along(p.x,rows[i-1].x))>1.26||Math.abs(along(centers[i],centers[i-1]))>.92))||
    Math.max(...rows.map(p=>p.span))-Math.min(...rows.map(p=>p.span))<.29*s/r||
    Math.max(...centers)-Math.min(...centers)<.21*s/r)continue
  // A wrist may be hidden by the pelvis for a few frames. The terminal
  // sighting may occur within one sampling interval of the last coil.
  const behind=frames.filter(q=>q.t>=rows[0].t-.11&&q.t<=rows.at(-1).t+.11&&
    q.wrist&&q.conf>=.37&&q.tilt<22&&Math.abs(q.wrist.y-q.hips.y)<.5*s)
  const rear=behind.filter(q=>along(q.wrist.x,q.hips.x)<-.4&&along(q.wrist.x,q.shoulders.x)<-.35)
  const known=rear.map(q=>q.wristId??({'왼쪽':15,'오른쪽':16})[q.wristSide]).filter(Boolean)
  if(known.length<2||new Set(known).size!==1||rear.at(-1).t-rear[0].t<.19||
     !rear.some(q=>q.t>=rows[0].t&&q.t<=rows.at(-1).t)||
     behind.some(q=>along(q.wrist.x,q.hips.x)>.36))continue
  const peak=rows.reduce((a,b)=>a.lines>b.lines?a:b)
  events.push({code:'daSpiral',start:rows[0].t,end:rows.at(-1).t,t:peak.t,dbAt:db.t,
   x:peak.x,y:peak.y,radius:Math.max(.05,peak.span*.75),
   metric:'파세 / 등 뒤 손목 '+rear.length+'회 / 나선 '+rows.length+'프레임',
   why:'파세 중 지지발 부근의 리본 무늬와 골반 뒤쪽 손목을 대조했습니다. 손목이 가려진 동안에도 시야 밖 조작이 이어졌는지 확인하세요.'})
 }
}
// Long shots: the stick may be only one pixel wide. Keep the position
// of a moving streak above the mat and the silhouette of the kicking
// leg separately. Do not extrapolate the trajectory across a cut.
export function distantPlan(frames,duration){
 const map=new Map()
 for(const f of frames)if(f.conf>=.25&&f.size>=.027&&f.size<.067&&f.hips.y>.49){
  for(let k=Math.max(0,Math.round(f.t*20)-2);k<=Math.round(f.t*20)+2&&k/20<duration&&map.size<720;k++){
   const t=k/20
   if(!map.has(t)||Math.abs(map.get(t).t-t)>Math.abs(f.t-t))map.set(t,f)
  }
 }
 return map
}
export function distantReader(w,h){
 const prev=new Uint8Array(w*h*4)
 let time=-1
 return (buf,t,f)=>{
  const s=f.size*h,cx=Math.round(f.hips.x*w),cy=Math.round(f.hips.y*h)
  const elapsed=t-time;time=t
  if(s<7||elapsed>.115||elapsed<.034||cx<3.7*s||w-cx<3.7*s||cy>h-2*s){prev.set(buf);return}
  const left=Math.max(4,Math.round(cx-6*s)),right=Math.min(w-5,Math.round(cx+6*s))
  const rows=[]
  let changes=0
  const top=Math.max(4,Math.round(cy-12*s)),base=Math.round(cy-2.35*s)
  for(let y=top;y<base;y++)for(let x=left;x<=right;x++){
   const j=4*(y*w+x)
   const r=buf[j],g=buf[j+1],b=buf[j+2],lum=r+2*g+b
   const motion=Math.abs(r-prev[j])+Math.abs(g-prev[j+1])+Math.abs(b-prev[j+2])
   if(motion<39)continue
   changes++
   const u=buf[j-12]+2*buf[j-11]+buf[j-10],v=buf[j+12]+2*buf[j+13]+buf[j+14]
   if(Math.abs(u-v)>102||Math.abs(lum-u)<63||Math.abs(lum-v)<63||(lum-u)*(lum-v)<0)continue
   rows.push({x,y})
  }
  prev.set(buf)
  if(changes>(right-left)*(base-top)*.075)return
  const trace=rows.filter((p,i)=>rows.slice(Math.max(0,i-9),i+10).filter(q=>Math.abs(q.y-p.y)<4&&Math.abs(q.x-p.x)<5).length>=4)
  const air=trace.length>=7?{top:trace[0].y/h,far:trace[0].x/w,base:trace.at(-1).y/h,n:trace.length}:null
  // A small initial patch on either side must resemble plain carpet.
  // Ray tests require a solid moving limb and continuity with the hip.
  const light=(x,y)=>buf[4*(w*Math.round(y)+Math.round(x))+1]
  const ground=Math.min(light(cx-3*s,cy),light(cx+3*s,cy))
  const legs=[]
  if(ground>137)for(const dir of [-1,1]){
   let best=0,angle
   for(let a=-36;a<=84;a+=4){
    const dx=dir*Math.cos(a*Math.PI/180),dy=-Math.sin(a*Math.PI/180)
    let count=0,distal=0
    for(let j=0;j<20;j++){
     const u=(.32+j*.093)*s,x=cx+dx*u,y=cy+dy*u
     const low=Math.min(light(x,y),light(x-dy,y+dx),light(x+dy,y-dx))
     if(low<ground-38){count++;if(j>=14)distal++}
    }
    if(distal>=4&&count>best){best=count;angle=a}
   }
   if(best>=14)legs.push({dir,angle,n:best})
  }
  return {t,x:f.hips.x,y:f.hips.y,s:f.size,legs,...(air?{air}:{})}
 }
}
export function validDistant(rows,seconds){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1
 return Array.isArray(rows)&&rows.length<=720&&rows.every((p,i)=>p&&unit(p.x)&&unit(p.y)&&unit(p.s)&&p.s>0&&p.s<=.068&&
  Number.isFinite(p.t)&&p.t>=0&&p.t<=seconds&&(!i||p.t-rows[i-1].t>.048)&&
  Array.isArray(p.legs)&&p.legs.length<=2&&p.legs.every(q=>q&&[-1,1].includes(q.dir)&&
   Number.isInteger(q.angle)&&q.angle>=-36&&q.angle<=84&&Number.isInteger(q.n)&&q.n>=14&&q.n<=20)&&
  (!p.air||unit(p.air.top)&&unit(p.air.base)&&p.air.top<=p.air.base&&unit(p.air.far)&&
    Number.isInteger(p.air.n)&&p.air.n>=7&&p.air.n<=480*480))
}
export function distantBoomerangs({type,cycle,frames,farRibbon},events){
 const out=[]
 if(type!=='리본'||cycle==='2022'||!farRibbon?.length||!frames?.length)return out
 const r=frames[0].ratio
 const elapsed=g=>g.length?g.at(-1).t-g[0].t:0
 const at=(p,dir)=>p.legs.find(a=>a.dir===dir)?.angle
 for(let i=3;i<farRibbon.length;i++)for(const side of [-1,1]){
  const rise=farRibbon[i]
  if(!(at(rise,side)>=64))continue
  const s=rise.s
  const prior=farRibbon.slice(Math.max(0,i-13),i).filter(p=>rise.t-p.t<=.58)
  const lift=prior.filter(p=>rise.t-p.t<.36&&at(p,side)!=null)
  const forward=prior.filter(p=>at(p,-side)>=0)
  if(lift.length<3||elapsed(lift)<.094||at(lift[0],side)>6||
    !lift.some(p=>at(p,side)>18&&at(p,side)<62)||
    lift.some((p,j)=>j&&at(p,side)<at(lift[j-1],side)-8)||
    forward.length<3||at(forward[0],-side)-at(forward.at(-1),-side)<31||
    prior.filter(p=>p.air&&p.air.base-p.air.top>1.85*s).length>1)continue
  const group=farRibbon.slice(i,i+49)
  const far=group.filter(p=>p.air&&p.y-p.air.top>=4.75*s&&p.air.n>=16)
  if(far.length<14||far[0].t-rise.t>.21||elapsed(far)<.68||
    far.some((p,j)=>j&&p.t-far[j-1].t>.156)||
    far.some(p=>Math.abs(p.x-rise.x)*r>2.3*s||Math.abs(p.y-rise.y)>2*s))continue
  const line=far.filter(p=>p.air.base-p.air.top>=2.7*s)
  const upright=far.filter(p=>Math.abs(at(p,side))>=66&&p.t-rise.t<.58)
  if(upright.length<4||elapsed(upright)<.19||line.length<10||
    !far.some(p=>p.t>upright.at(-1).t&&at(p,side)<17&&at(p,side)>-36))continue
  const peak=line.reduce((a,b)=>a.air.top<b.air.top?a:b)
  const across=p=>(rise.x-p.air.far)*side*r
  if(peak.y-peak.air.top<6.75*s||Math.abs(across(line[0]))>1.42*s||
    line[0].air.top-peak.air.top<1.42*s||line.filter(p=>across(p)>2*s).length<5)continue
  const returning=group.filter(p=>p.t>peak.t&&p.air&&p.air.n>=9&&across(p)>.5*s)
  const tip=returning.find(p=>p.t>peak.t+.35&&p.air.top>peak.air.top+3.5*s&&
   p.air.base-p.air.top<1.65*s&&p.y-p.air.top<4.15*s)
  if(!tip||tip.t-rise.t>2.3)continue
  const down=returning.filter(p=>p.t<=tip.t)
  if(down.length<7||down.some((p,j)=>j&&p.t-down[j-1].t>.153)||
    !down.some(p=>across(p)-across(tip)>1.25*s))continue
  const hands=frames.filter(f=>f.t>=peak.t&&f.t<=tip.t&&f.wrist&&f.conf>.32&&
    f.wrist.y<f.shoulders.y-.46*f.size&&Math.abs(f.wrist.x-rise.x)*r<2.5*s)
  if(!hands.length||!frames.some(f=>f.t>hands[0].t&&f.t<=tip.t+.36&&f.wrist&&
    (f.wrist.x-hands[0].wrist.x)*r*side<-.67*s&&f.wrist.y>hands[0].wrist.y+.48*s))continue
  const start=lift[0].t,end=tip.t
  if([...events,...out].some(e=>(e.start??e.t)<=end&&(e.end??e.t)>=start&&
    (e.code.startsWith('drop')||e.code.startsWith('da')||['risk','support','fall'].includes(e.code))))continue
  out.push({code:'daAirBoomerang',start,end,t:rise.t,x:rise.x,y:rise.y,radius:.075,
    metric:'뒤로 차올리기 / 리본 상승과 회수 '+line.length+'프레임',
    why:'상체를 숙이는 반대쪽에서 다리를 차올린 직후 긴 리본이 솟았다가 손 쪽으로 돌아왔습니다. 발로 보낸 시야 밖 조작과 스틱 회수를 확인하세요.'})
 }
 return out
}

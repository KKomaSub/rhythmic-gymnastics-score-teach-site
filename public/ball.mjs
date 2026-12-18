// Scale is shoulder-to-hip distance. Detect the whole disk, including a
// contrast boundary. A single colourful pixel beside a wrist is not a ball.
const axes=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
const median=a=>a.sort((u,v)=>u-v)[a.length>>1]
const dist=(a,b)=>Math.hypot((a.x-b.x)*a.ratio,a.y-b.y)/a.size
const span=g=>g.at(-1).t-g[0].t
export function discs(rgba,w,h,unit,allowNeutral=false){
 if(!(unit>=16&&unit<=48))return []
 const candidates=[]
 const delta=(i,j)=>Math.max(Math.abs(rgba[i]-rgba[j]),Math.abs(rgba[i+1]-rgba[j+1]),Math.abs(rgba[i+2]-rgba[j+2]))
 const edge=Math.ceil(.545*unit),stride=Math.max(2,Math.round(.105*unit))
 const radii=[.17,.22,.275,.33,.39].map(k=>{
  const off=f=>axes.map(([a,b])=>4*(Math.round(a*f*unit*k)+w*Math.round(b*f*unit*k)))
  return {r:unit*k,inside:off(.58),outside:off(1.36)}
 })
 const d=4*Math.round(.29*unit)
 for(let y=edge;y<h-edge;y+=stride)for(let x=edge;x<w-edge;x+=stride){
  const i=4*(y*w+x)
  const r=rgba[i],g=rgba[i+1],b=rgba[i+2],v=(r+2*g+b)/4
  const chroma=Math.max(r,g,b)-Math.min(r,g,b)
  if(chroma<17&&(!allowNeutral||v>108&&v<211))continue
  if((delta(i,i-d)>25)+(delta(i,i+d)>25)+(delta(i,i-w*d)>25)+(delta(i,i+w*d)>25)<2)continue
  let best
  for(const q of radii){
   let good=0,similar=0,contrast=0,opposed=0,bits=0
   for(let k=0;k<12;k++){
    const core=delta(i,i+q.inside[k]),outer=delta(i,i+q.outside[k])
    if(core<46)similar++
    if(outer>30&&outer>core+12){
     good++
     contrast+=Math.min(88,outer-core)
     if(k>=6&&bits&1<<k-6)opposed++
     bits|=1<<k
    }
    if(k===5&&(good<2||similar<3))break
   }
   if(good<8||opposed<3||similar<9||contrast<370)continue
   const quality=good+opposed+similar*.4+contrast*.007
   if(!best||best.quality<quality)best={x,y,r:q.r,quality,u:r-g,v:b-g,light:v}
  }
  if(best)candidates.push(best)
 }
 const peaks=[]
 for(const c of candidates.sort((a,b)=>b.quality-a.quality)){
  if(peaks.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<Math.max(p.r,c.r)))continue
  peaks.push(c)
  if(peaks.length===48)break
 }
 return peaks
}
const hue=p=>Math.atan2(p.v,p.u)
function tone(a,b){
 const m=Math.hypot(a.u,a.v),n=Math.hypot(b.u,b.v)
 if(m<16||n<16)return m<20&&n<20&&Math.abs(a.light-b.light)<42
 return a.u*b.u+a.v*b.v>.875*m*n&&Math.min(m,n)>.36*Math.max(m,n)&&Math.abs(a.light-b.light)<68
}
// Identify the colour from repeated, moving hand contacts across this
// recording. No palette, file name, score, competition or venue is assumed.
export function selectBall(groups,automatic=false){
 const votes=new Map()
 for(const group of groups){
  const seen=new Set()
  for(const p of group){
   if(p.gap>.52||p.quality<25||p.nearBody||p.hand==null)continue
   const k=Math.hypot(p.u,p.v)<16?'n'+Math.round(p.light/42):Math.round(hue(p)*6/Math.PI)
   if(seen.has(k))continue
   seen.add(k)
   if(!votes.has(k))votes.set(k,[])
   votes.get(k).push(p)
  }
 }
 let colour,weight=0
 for(const rows of votes.values()){
  const min=automatic?12:4
  if(rows.length<min||span(rows)<.36)continue
  const c=Object.fromEntries(['u','v','light'].map(k=>[k,median(rows.map(p=>p[k]))]))
  const agree=rows.filter(p=>tone(c,p))
  if(agree.length<min)continue
  const cells=new Set(agree.map(p=>Math.round(p.bx*2)+','+Math.round(p.by*2)))
  const bins=new Set(agree.map(p=>Math.floor(p.t*2)))
  if(cells.size<(automatic?7:2)||bins.size<(automatic?8:2))continue
  const score=(agree.length+bins.size+cells.size)*(Math.hypot(c.u,c.v)<16?.55:1)
  if(score>weight){colour=c;weight=score}
 }
 if(!colour)return []
 const result=[]
 let last,prior
 for(const group of groups){
  let chosen,best=-Infinity
  for(const p of group){
   if(!tone(colour,p)||p.quality<16||p.nearHead)continue
   let rank=p.quality+Math.max(0,1-p.gap)*8-(p.nearBody?3:0)
   const dt=p.t-last?.t
   if(dt>0&&dt<.245){
    const gap=dist(p,last)
    if(gap>.76+dt*19||Math.abs(p.r/last.r-1)>.68)continue
    rank+=5-Math.min(7,gap*4)
    if(prior&&last.t-prior.t<.22&&prior.t<last.t){
     const k=dt/(last.t-prior.t)
     const pred={x:last.x+(last.x-prior.x)*k,y:last.y+(last.y-prior.y)*k}
     rank-=Math.min(10,dist(p,pred)*5)
    }
   }else if(p.gap>.68&&(p.nearBody||p.quality<20))continue
   if(rank>best){chosen=p;best=rank}
  }
  if(chosen){
   prior=last;last=chosen
   const {u,v,light,nearHead,nearBody,...p}=chosen
   result.push(p)
  }
 }
 // Isolated circles (balloons or printed logos) must not create events.
 const cleaned=result.filter((p,i)=>[result[i-1],result[i+1]].some(q=>q&&Math.abs(q.t-p.t)<.23&&dist(p,q)<2.15))
 if(automatic){
  const held=cleaned.filter(p=>p.held)
  if(held.length<22||held.length<cleaned.length*.2||new Set(held.map(p=>Math.floor(p.t))).size<8)return []
  // A leotard can match the wrists. Require evidence of the same disk
  // moving away from the head and trunk on consecutive frames.
  if(!cleaned.some((p,i)=>{
   if(p.by>-2.7||p.quality<23||!i)return false
   const q=cleaned[i-1],a=cleaned[i+1]
   return q.by<-2&&a?.by<-2&&p.t-q.t<.21&&a.t-p.t<.21&&
    (p.y-q.y)*(a.y-p.y)>0&&Math.abs(a.y-q.y)>.56*p.size&&Math.abs(a.x-q.x)*p.ratio<1.5*p.size&&
    Math.abs(p.r/a.r-1)<.52&&Math.abs(p.r/q.r-1)<.52
  }))return []
 }
 return cleaned
}
export function ballCamera(type){
 if(!['볼','자동'].includes(type))return
 const canvas=document.createElement('canvas'),w=240,h=450,unit=30
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),groups=[]
 let last=-1,anchor
 return {
  read(src,f,joints,t=f?.t){
   if(!Number.isFinite(t)||t-last<.048||groups.length>=20000)return
   const observed=f&&f.conf>=.29&&f.size*src.height>=15
   if(observed)anchor=f
   else{
    // A previous crop can locate a disk. It cannot establish contact.
    if(!anchor||t-anchor.t>.55)return
    f={hips:anchor.hips,shoulders:anchor.shoulders,size:anchor.size,ratio:anchor.ratio}
    joints=null
   }
   last=t
   const {ratio,size,hips,shoulders}=f
   const project=p=>p&&[(p.x-hips.x)*ratio/size,(p.y-hips.y)/size]
   const head=project(f.head),shoulder=project(shoulders)
   const points=Array.from({length:12},(_,i)=>joints?.[i]?project({x:joints[i][0],y:joints[i][1]}):null)
   for(const p of f.wrists||[])points[p.id-11]??=project(p)
   if(!points[4]&&!points[5]&&f.wrist&&f.wristSide)points[f.wristSide==='왼쪽'?4:5]=project(f.wrist)
   const hands=[4,5].filter(i=>points[i])
   const scale=size*src.height
   ctx.fillStyle='#808080';ctx.fillRect(0,0,w,h)
   ctx.drawImage(src,hips.x*src.width-4*scale,hips.y*src.height-12*scale,8*scale,15*scale,0,0,w,h)
   const pixels=ctx.getImageData(0,0,w,h).data
   const group=[]
   for(const disk of discs(pixels,w,h,unit,type==='볼')){
    const bx=disk.x/unit-4,by=disk.y/unit-12
    const x=hips.x+bx*size/ratio,y=hips.y+by*size
    if(x<=0||x>=1||y<=0||y>=1)continue
    const distance=p=>p?Math.hypot(p[0]-bx,p[1]-by):12
    const nearHead=distance(head)<.38&&Math.hypot(disk.u,disk.v)<22
    if(nearHead)continue
    const nearBody=Math.hypot(bx,by)<.38||distance(shoulder)<.34||distance(shoulder.map(v=>v*.5))<.32
    const hand=hands.length?hands.reduce((a,b)=>distance(points[a])<distance(points[b])?a:b):null
    const gap=distance(points[hand]),r=disk.r*size/unit
    const feet=f.anchor?.y??f.feet
    const ground=Number.isFinite(feet)?(y+r-feet)/size:null
    const held=gap<.51
    const free=hands.length===2&&gap>.67&&!nearBody&&points.every((p,i)=>i===4||i===5||distance(p)>.34)
    const width=hands.length===2?Math.hypot(points[4][0]-points[5][0],points[4][1]-points[5][1]):0
    const both=held&&hands.length===2&&distance(points[9-hand])<.48&&width>.26&&width<.89
    const arm=points[hand],elbow=hand&&points[hand-2]
    const face=head?head[0]-shoulder[0]:0
    const behind=!!(held&&elbow&&Math.abs(face)>.22&&Math.abs(f.facing)<.34&&f.tilt<27&&
     (arm[0]-shoulder[0])*Math.sign(face)<-.55&&(elbow[0]-shoulder[0])*Math.sign(face)<-.24&&arm[1]>shoulder[1]+.18)
    const front=held&&!behind&&f.tilt<32&&by<.63&&by>shoulder[1]-.55&&
     (Math.abs(face)>.2?(bx-shoulder[0])*Math.sign(face)>.25:f.facing<-.42)
    let forearm=false
    if(held&&elbow&&gap>.17&&!both){
     const dx=elbow[0]-arm[0],dy=elbow[1]-arm[1],len=Math.hypot(dx,dy)
     const along=((bx-arm[0])*dx+(by-arm[1])*dy)/len
     const normal=Math.abs((bx-arm[0])*dy-(by-arm[1])*dx)/len
     forearm=len>.52&&len<1.18&&along>.145&&along<len-.14&&normal<disk.r/unit+.071&&normal>disk.r/unit*.52
    }
    let under=false
    if(held)for(const k of [8,9]){
     const leg=[points[k-2],points[k],points[k+2]]
     if(!leg.every(Boolean)||leg[1][1]>leg[0][1]+.1)continue
     for(let j=1;j<=2;j++){
      const [x0,y0]=leg[j-1],[x1,y1]=leg[j]
      if(Math.abs(x1-x0)<.38)continue
      const u=(arm[0]-x0)/(x1-x0)
      if(u>0&&u<1&&arm[1]>y0+u*(y1-y0)+.15)under=true
     }
    }
    // Look for a surface immediately below the disk, at 5 lateral
    // positions. A bare carpet also visible on the sides is not contact.
    let support=0
    for(let j=-2;j<=2;j++){
     const idx=(dy,dx=j*.32)=>4*(Math.round(disk.x+disk.r*dx)+w*Math.round(disk.y+disk.r*dy))
     const lower=idx(1.46),bg=idx(1.46,j<0?-2.4:2.4)
     const sat=Math.max(pixels[lower],pixels[lower+1],pixels[lower+2])-Math.min(pixels[lower],pixels[lower+1],pixels[lower+2])
     if(sat>23||pixels[lower+1]<pixels[bg+1]-26||pixels[lower+1]<104)support++
    }
    group.push({t,x,y,bx,by,ratio,size,r,gap,ground,hand,held,free,both,behind,front,forearm,nearBody,under,support,
     u:disk.u,v:disk.v,light:disk.light,quality:disk.quality})
   }
   groups.push(group)
  },
  replace(from,to,cam){
   let n=0
   for(const g of groups)if(g.length&&(g[0].t<from||g[0].t>=to))groups[n++]=g
   groups.length=n
   groups.push(...cam.groups.filter(g=>g.length))
   groups.sort((a,b)=>a[0].t-b[0].t)
  },
  groups,
  result:()=>selectBall(groups,type==='자동')
 }
}
export function validBalls(path,duration){
 const bool=['held','free','both','front','behind','forearm','under']
 return Array.isArray(path)&&path.length<=20000&&path.every((p,i)=>p&&
  [p.t,p.x,p.y,p.r,p.bx,p.by,p.ratio,p.size,p.gap,p.quality].every(Number.isFinite)&&
  p.t>=0&&p.t<=duration+.01&&(!i||p.t-path[i-1].t>=.045)&&
  p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&p.ratio>0&&p.ratio<12&&p.size>.015&&p.size<.75&&
  p.r/p.size>.14&&p.r/p.size<.41&&Math.abs(p.bx)<4&&Math.abs(p.by)<12&&
  p.gap>=0&&p.quality>=16&&p.quality<=32&&[4,5,null].includes(p.hand)&&
  (p.ground===null||Number.isFinite(p.ground))&&Number.isInteger(p.support)&&p.support>=0&&p.support<=5&&
  bool.every(k=>typeof p[k]==='boolean')&&(!p.held||!p.free&&p.hand!=null&&p.gap<.515)&&
  (!p.free||p.gap>.665)&&(!p.both||p.held)&&(!p.front||!p.behind))
}
const nearFloor=p=>p.ground!=null&&Math.abs(p.ground)<.28
const continues=(p,q)=>p&&q&&p.t>q.t&&p.t-q.t<.219&&Math.abs(p.r/q.r-1)<.52&&
 Math.abs(p.size/q.size-1)<.36&&dist(p,q)<.55+16*(p.t-q.t)
const locate=(p,code,path,metric,why)=>({t:p.t,x:p.x,y:p.y,radius:p.r,code,start:path[0].t,end:path.at(-1).t,metric,why})
// Express the path along the body, not the screen. Normalise by a local
// torso length so that camera motion alone cannot produce a roll.
export function bodyRolls(path,frames){
 const floor=frames.filter(f=>f.conf>=.29&&f.tilt>=63&&f.tilt<=132&&!f.anchor&&f.shoulders&&f.hips)
 if(floor.length<5)return []
 const marks=[],out=[]
 let k=0
 for(const p of path){
  while(k<floor.length&&floor[k].t<p.t-.28)k++
  const g=[]
  for(let j=k;j<floor.length&&floor[j].t<=p.t+.28;j++)g.push(floor[j])
  if(!g.length||p.quality<21)continue
  const s=median(g.map(f=>f.size)),x=median(g.map(f=>f.hips.x)),y=median(g.map(f=>f.hips.y))
  const dx=median(g.map(f=>(f.shoulders.x-f.hips.x)*f.ratio)),dy=median(g.map(f=>f.shoulders.y-f.hips.y))
  if(Math.abs(dx)<s*.62||p.r/s<.15||p.r/s>.52)continue
  const a=(p.x-x)*p.ratio,b=p.y-y,u=(a*dx+b*dy)/(dx*dx+dy*dy),v=(b*dx-a*dy)*Math.sign(dx)/s/s
  if(u< -2.5||u>2.8||v< -1.23||v>.46)continue
  const f=g.reduce((a,b)=>Math.abs(a.t-p.t)<Math.abs(b.t-p.t)?a:b)
  marks.push({p,u,v,f,side:Math.sign(dx),t:p.t})
 }
 for(let i=0;i<marks.length;i++){
  const a=marks[i],sign=a.u<-.82?1:a.u>1.75?-1:0
  if(!sign||a.t<(out.at(-1)?.end??-1)+.23)continue
  let reverse=0
  const run=[a]
  for(let j=i+1;j<marks.length&&marks[j].t-a.t<=2.3;j++){
   const b=marks[j],q=run.at(-1),step=(b.u-q.u)*sign
   reverse+=Math.max(0,-step)
   if(b.side!==a.side||b.t-q.t>.225||dist(b.p,q.p)>1.04||step>.94||reverse>.64||
      Math.abs(b.f.size/q.f.size-1)>.72)break
   run.push(b)
   if((sign>0?b.u<1.18:b.u>.12)||run.length<7||span(run)<.49||(b.u-a.u)*sign<1.92)continue
   const torso=run.filter(m=>m.u>=0&&m.u<=1)
   if(torso.length<3||!torso.some(m=>m.u<=.5)||!torso.some(m=>m.u>=.5)||
     torso.some(m=>m.p.held)||run.filter(m=>m.p.support>=2).length<run.length*.6)continue
   const poses=floor.filter(f=>f.t>=a.t-.14&&f.t<=b.t+.14)
   // Require actual floor support and a visible path over the back.
   // The other criterion is the lying position for the complete base.
   if(poses.filter(f=>f.floor).length<2||poses.length<5||poses[0].t>a.t+.14||
      poses.at(-1).t<b.t-.14||poses.some((f,j)=>j&&f.t-poses[j-1].t>.52)||
      poses.filter(f=>f.proneView===true||f.head&&f.head.y>=f.shoulders.y-.08*f.size).length<2||
      torso.filter(m=>m.v<-.13&&m.p.support>=2).length<2)continue
   if(frames.some(f=>f.t>=a.t&&f.t<=b.t&&f.conf>.42&&(f.anchor||f.tilt<57||f.tilt>138)))continue
   const point=torso[torso.length>>1].p,action=sign>0?'다리에서 등으로 굴리기':'팔에서 등으로 굴리기'
   out.push({...locate(point,'daRoll',run,'바닥 자세 / 시야 밖',
    '바닥에 엎드린 상태에서 볼이 등을 지나 두 신체 구간을 연속으로 굴렀습니다.'),action})
   break
  }
 }
 return out
}
// A clearly airborne ball can disprove a supposed floor contact even
// when release or catch is occluded. This does not award difficulty.
export function airborneAt(path,t){
 const g=path.filter(p=>Math.abs(p.t-t)<.24&&p.by<-2.52&&!p.held&&p.quality>=22)
 if(g.length<3||!g.some(p=>Math.abs(t-p.t)<.078))return false
 return g.some((p,i)=>{
  if(!i||!g[i+1])return false
  const a=g[i-1],b=g[i+1]
  return p.t-a.t<.21&&b.t-p.t<.21&&Math.abs(b.y-a.y)>.56*p.size&&
   (b.y-p.y)*(p.y-a.y)>0&&Math.abs(b.x-a.x)*p.ratio<1.4*p.size&&
   Math.abs(a.r/b.r-1)<.6&&Math.abs(p.r/b.r-1)<.6
 })
}

// Partial arcs can mark apparatus accents. They never establish a
// difficulty, an incorrect catch or a drop by themselves.
export function flightAccents(path){
 const out=[]
 for(let i=0;i<path.length;i++){
  const start=path[i]
  if(!start.held||start.quality<21||path[i+1]?.held||start.t<(out.at(-1)?.end??-1))continue
  const g=[start]
  for(let j=i+1;j<path.length&&path[j].t-start.t<=2.4;j++){
   const q=path[j],a=g.at(-1),dt=q.t-a.t
   if(dt>.225||dt<=0||q.quality<19||Math.abs(q.size/start.size-1)>.42||
      dist(a,q)>dt*19+.4||nearFloor(q))break
   g.push(q)
   if(q.held)break
  }
  const last=g.at(-1),duration=span(g)
  if(!last.held||g.length<7||duration<.56||last.quality<21)continue
  const scale=median(g.map(p=>p.size))
  const top=g.reduce((p,q)=>p.y<q.y?p:q)
  if(top.t-start.t<.19||last.t-top.t<.19||Math.min(start.y,last.y)-top.y<2.15*scale||
    top.by>-2.9||g.filter(q=>q.free||q.by<-2.9).length<g.length*.44)continue
  // Fit the whole flight in real time, including the two measured endpoints.
  // Large residuals reject camera cuts and switches to similarly coloured props.
  const samples=g.slice(1,-1).map(q=>{
   const u=(q.t-start.t)/duration
   return {u,x:(q.x-start.x-u*(last.x-start.x))*q.ratio/scale,
    h:(start.y+u*(last.y-start.y)-q.y)/scale,base:4*u*(1-u)}
  })
  const rise=median(samples.map(p=>p.h/p.base))
  if(rise<2||samples.some(p=>Math.abs(p.x)>.85||Math.abs(p.h-rise*p.base)>Math.max(.57,rise*.18)))continue
  out.push({start:start.t,t:top.t,end:last.t,high:(start.y-top.y)>8.4*scale&&duration>.95,
   release:start,catch:last})
 }
 return out
}

// A high descent alone blocks a dance sequence but cannot prove DA.
// Require a continuous, accelerating descent ending on the observed arm.
export function highDescents(path){
 const arcs=[]
 for(let i=3;i<path.length;i++){
  const p=path[i]
  if(!p.held||p.quality<22||p.t<(arcs.at(-1)?.end??-1)+.42)continue
  const g=[p]
  for(let j=i-1;j>=0&&p.t-path[j].t<=1.65;j--){
   const q=path[j],a=g[0],dt=a.t-q.t
   if(q.held||dt<=0||dt>.31||q.quality<21||q.by>-2.3||q.y>=a.y||
     Math.abs(q.r/p.r-1)>.56||Math.abs(q.size/p.size-1)>.34||
     Math.abs(q.x-a.x)*p.ratio>(.45+dt*5)*p.size)break
   g.unshift(q)
  }
  if(g.length<4||span(g)<.44-1e-6||g.filter(q=>q.free).length<3)continue
  const unit=median(g.map(q=>q.size))
  const speeds=g.slice(1).map((q,j)=>(q.y-g[j].y)/(q.t-g[j].t)/unit)
  if(p.y-g[0].y<8.4*unit||p.by-g[0].by<7.5||speeds.at(-1)<=speeds[0]||
    speeds.some((s,j)=>s<1||s>33||j&&s<speeds[j-1]-4))continue
  arcs.push({start:g[0].t,t:g[g.length>>1].t,end:p.t,high:true})
 }
 return arcs
}
export function controlledElsewhere(path,e){
 if(e.code!=='dropPath')return false
 const g=path.filter(q=>Math.abs(q.t-e.t)<.22&&q.quality>23&&
    q.ground!=null&&q.ground<-.64&&(q.held||q.support>=4&&Math.abs(q.bx)<1.2&&q.by> -2.3))
 return g.length>=3&&span(g)>=.18&&g.some(q=>Math.abs(q.t-e.t)<.07)&&
   g.every((q,i)=>Math.hypot((q.x-e.x)*q.ratio,q.y-e.y)>q.size&&(!i||continues(q,g[i-1])))
}

function inDB(events,p,table){
 return events.find(e=>e.code!=='risk'&&table[e.code]?.[2]>0&&table[e.code][0]!=='수구'&&e.start<=p.t&&e.end>=p.t)
}
// Accept a measured departure and a measured return only. Fast camera
// motion, switching hands and a cut to a different athlete do not count.
export function ballActions(path,frames,events,table){
 const out=bodyRolls(path,frames),impacts=[],arcs=[],losses=[]
 let grip=[]
 function finishGrip(){
  if(grip.length>=5&&span(grip)>=.46&&grip.filter(p=>p.quality>=20).length>=3&&
     grip.some(p=>Math.hypot(p.bx-grip[0].bx,p.by-grip[0].by)>.39)){
   out.push(locate(grip[grip.length>>1],'ballGrip',grip,'아래팔 밀착 '+span(grip).toFixed(2)+'초',
    '손목에서 팔꿈치 쪽으로 볼이 기울어 아래팔에 닿은 채 이동했습니다.'))
  }
  grip=[]
 }
 for(let i=0;i<path.length;i++){
  const p=path[i],prev=path[i-1]
  if(!p.forearm||!continues(p,prev)||p.hand!==prev?.hand)finishGrip()
  if(p.forearm)grip.push(p)
  if(!p.held||i<1||!prev.held||!continues(p,prev)||!path[i+1]?.free)continue
  const g=[p]
  let j=i+1
  while(j<path.length&&path[j].t-p.t<2.75&&continues(path[j],g.at(-1))){
   g.push(path[j++])
   if(g.at(-1).held)break
  }
  const last=g.at(-1),secure=last.held&&path[j]?.held&&continues(path[j],last)
  const landing=g.find(q=>nearFloor(q)&&q.free)
  if(landing&&landing.t-p.t>=.17&&landing.y-p.y>.66*p.size&&
     g.slice(1,g.indexOf(landing)+1).every((q,k)=>q.free&&q.y>g[k].y-.04*p.size)){
   const trail=[]
   for(let k=i+g.indexOf(landing);k<path.length&&path[k].t-landing.t<=5.3&&trail.length<60;k++){
    const q=path[k]
    if(trail.length&&!continues(q,trail.at(-1)))break
    trail.push({...q,grounded:nearFloor(q)})
   }
   const returned=trail.findIndex(q=>q.held)
   if(returned>=2&&trail[returned+1]?.held&&trail[returned].t-landing.t<=.8&&
      trail.slice(1,returned+1).every((q,k)=>q.y<=trail[k].y+.06*p.size&&!q.grounded)){
    const b=trail[returned],knee=frames.find(f=>Math.abs(f.t-b.t)<.062&&f.conf>.46&&f.supportKnee&&f.anchor)
    impacts.push({start:p.t,t:landing.t,end:b.t})
    // The under-leg criterion is unavailable for a ball bounce.
    if(knee&&b.y<=knee.supportKnee.y&&landing.y-b.y>.63*p.size&&p.behind&&prev.behind){
     const db=inDB(events,p,table)
     if(db&&db.start<=prev.t)out.push({...locate(p,'daBounce',[prev,p],'신체난도 / 시야 밖 / 무릎 높이',
      '난도 중 몸 뒤에서 볼을 밀어 바닥에 튕기고 무릎 높이 이상에서 회수했습니다.'),dbAt:db.t})
    }
   }else if(trail.length>=3&&trail.slice(0,3).every(q=>q.grounded&&q.free)){
    losses.push({...locate(landing,'dropPath',g.slice(0,g.indexOf(landing)+1),'볼 낙하','볼이 양손에서 떨어져 바닥에 남았습니다.'),
     origin:{x:p.x,y:p.y},trail})
   }
   continue
  }
  if(!secure||g.length<5||span(g)<.32||g.slice(1,-1).some(q=>!q.free||nearFloor(q)))continue
  const top=g.reduce((a,b)=>a.y<b.y?a:b),mid=g.indexOf(top)
  if(mid<2||mid>g.length-3||Math.min(last.y,p.y)-top.y<1.07*p.size||
    Math.min(p.by,last.by)-top.by<.77||g.some((q,k)=>k&&(q.y-g[k-1].y)*(k<=mid?1:-1)>.12*p.size))continue
  // Second differences in real time must be consistent with a ballistic arc.
  let curved=0
  for(let k=1;k<g.length-1;k++){
   const [a,b,c]=g.slice(k-1,k+2)
   const speed=(a,b,key)=>(b[key]-a[key])/(b.t-a.t)/p.size
   if(speed(b,c,'y')-speed(a,b,'y')>.28)curved++
   if(Math.abs(speed(b,c,'x')-speed(a,b,'x'))*p.ratio>6){curved=0;break}
  }
  if(curved<(g.length-2)*.58)continue
  const height=(p.y-top.y)/p.size
  const high=height>8.4&&span(g)>.95
  arcs.push({t:top.t,start:p.t,end:last.t,high})
  const next=path[j]
  if(last.both&&last.front&&next.both&&next.front&&!last.behind&&!next.behind)
   out.push(locate(last,'ballHands',[last,next],'비행 후 양손 접촉','볼이 내려온 순간부터 양손이 공 양쪽에서 함께 움직였습니다.'))
  // Both criteria have to be visible at the same end of the throw.
  for(const [a,b,q] of [[prev,p,p],[last,next,last]]){
   const behind=a.behind&&b.behind,under=a.under&&b.under
   const db=inDB(events,q,table)
   const withDB=db&&db.start<=a.t&&db.end>=b.t
   const labels=[behind&&'시야 밖',under&&'다리 아래',withDB&&'신체난도'].filter(Boolean)
   if(labels.length<2||!high&&height>=6.2)continue
   if(q===last&&last.both&&!behind)continue
   const code=high?(q===last?'daCatch':'daThrow'):'daSmall'
   const item=locate(q,code,[a,b],labels.join(' / '),'볼의 이탈과 비행, 회수를 확인했고 같은 동작에서 두 조건을 충족했습니다.')
   if(labels.length===2&&withDB)item.dbAt=db.t
   out.push(item)
   if(!high)break
  }
 }
 finishGrip()
 const accents=flightAccents(path)
 for(const a of [...accents,...highDescents(path)])if(!arcs.some(b=>Math.abs(a.t-b.t)<.32))arcs.push(a)
 return {events:out,arcs,impacts,losses,accents}
}

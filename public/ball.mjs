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
// Search for a single physical arc through measured disks on both sides
// of a dropout. The apex may be above the video. Never insert samples at
// predicted positions. Use the fit to associate points, not to award DA.
export function linkedFlights(points){
 const flights=[]
 const strong=points.filter(p=>p.quality>=21).sort((a,b)=>a.t-b.t)
 const low=p=>p.by>=-2.36&&p.by<1.1&&Math.abs(p.bx)<2.1&&p.quality>=23
 for(let i=0;i<strong.length;i++){
  const a=strong[i]
  if(!low(a)||a.t<(flights.at(-1)?.end??-1)-.1)continue
  // Anchor the arc at the last controlled sample before release.
  if(a.held&&strong[i+1]?.held&&strong[i+1].t-a.t<.14&&
     strong[i+1].hand===a.hand&&dist(a,strong[i+1])<1.2)continue
  let best
  const mid=[]
  for(let j=i+1;j<strong.length&&strong[j].t-a.t<2.66;j++){
   const b=strong[j],dt=b.t-a.t
   if(!b.held&&b.by<-2.38&&b.quality>=21&&Math.abs(b.bx)<2.85)mid.push(b)
   if(dt<1.17||mid.length<3||mid.length>68||!low(b)||Math.abs(b.r/a.r-1)>.49)continue
   const near=mid.filter(q=>q.t>a.t+.051&&q.t<b.t-.051&&q.r/a.r>.53&&q.r/a.r<1.65&&
     Math.abs(q.x-a.x-(q.t-a.t)/dt*(b.x-a.x))*a.ratio<.95*a.size)
   if(near.length<3||near.length>38||!near.some(p=>p.by< -7.15))continue
   const unit=median([a,b,...near].map(p=>p.size))
   if(unit<.68*a.size||unit>1.35*a.size||Math.abs(b.x-a.x)*a.ratio>unit*5.8||
      Math.abs(a.y-b.y)>unit*4.6)continue
   const fit=near.map(q=>{
    const u=(q.t-a.t)/dt,h=(a.y+u*(b.y-a.y)-q.y)/unit,k=4*u*(1-u)
    return {q,h,k,rise:h/k}
   })
   const rise=median(fit.map(v=>v.rise))
   if(rise<8.4||rise>27||rise/dt**2<2.2||rise/dt**2>6.3)continue
   const tol=Math.max(.81,rise*.108)
   const ok=fit.filter(f=>Math.abs(f.h-f.k*rise)<tol)
   const g=[a]
   for(const {q} of ok)if(q.t-g.at(-1).t>=.046)g.push(q)
   g.push(b)
   if(g.length<5||g[1].t-a.t>.466||b.t-g.at(-2).t>.417||
    (a.y-g[1].y)/(g[1].t-a.t)<6*unit||(b.y-g.at(-2).y)/(b.t-g.at(-2).t)<6*unit||
    g[1].t-a.t>dt*.38||b.t-g.at(-2).t>dt*.38)continue
   const peak=g.reduce((x,y)=>x.y<y.y?x:y)
   // Both the release and the return are observed. A flight too short
   // to clear the height threshold on screen remains unclassified.
   if((a.y-peak.y)/unit<7.3||g.some((q,k)=>k&&(
     Math.abs(q.x-g[k-1].x)*a.ratio>unit*(.52+5.8*(q.t-g[k-1].t))||
     (q.y-g[k-1].y)*(q.t<=peak.t?1:-1)>.15*unit)))continue
   if(strong.slice(i+1,j).some(q=>q.held&&q.t>a.t+.23&&q.t<b.t-.18&&q.quality>=25))continue
   const score=g.length*2-ok.reduce((n,p)=>n+Math.abs(p.h-p.k*rise),0)+b.quality*.12
   if(!best||score>best.score)best={score,start:a.t,t:peak.t,end:b.t,release:a,catch:b,
    samples:g,high:(a.y-peak.y)/unit>=8.4}
  }
  if(best)flights.push(best)
 }
 return flights
}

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
 const result=[],disks=[]
 let last,prior
 for(const group of groups){
  let chosen,best=-Infinity
  for(const p of group){
   if(!tone(colour,p)||p.quality<16||p.nearHead)continue
   if(p.quality>=21&&(disks.at(-3)?.t!==p.t))disks.push(p)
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
 let cleaned=result.filter((p,i)=>[result[i-1],result[i+1]].some(q=>q&&Math.abs(q.t-p.t)<.23&&dist(p,q)<2.15))
 // Recover fast disks filtered out by the nearest-neighbour pass.
 // A static background disk cannot bridge a throw by colour alone.
 for(const f of linkedFlights(disks)){
  cleaned=cleaned.filter(q=>q.t<f.start-.046||q.t>f.end+.046)
  for(const {u,v,light,nearHead,nearBody,...p} of f.samples)cleaned.push(p)
 }
 cleaned.sort((a,b)=>a.t-b.t)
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
   for(const disk of discs(pixels,w,h,unit,true)){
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
    const clearArms=[2,3,4,5].every(i=>points[i]&&distance(points[i])>.64)&&[4,5].every(i=>{
    const a=points[i],b=points[i-2],dx=b[0]-a[0],dy=b[1]-a[1]
    const u=Math.max(0,Math.min(1,((bx-a[0])*dx+(by-a[1])*dy)/(dx*dx+dy*dy)))
    return distance([a[0]+u*dx,a[1]+u*dy])>.46
   })
   group.push({t,x,y,bx,by,ratio,size,r,gap,ground,hand,held,free,both,behind,front,forearm,nearBody,under,support,
    ...(clearArms?{clearArms:true}:{}),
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
  (p.clearArms==null||typeof p.clearArms==='boolean'&&(!p.clearArms||!p.held&&p.gap>.635))&&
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

// A failed reception can start at the body and finish several bounces
// later. Require an incoming ball, a deflection, TWO unassisted low
// reversals away from the body and actual pursuit ending in a secure grip.
// Do not infer steps from screen displacement (the camera follows the ball).
export function deflectedLosses(path,frames){
 const out=[]
 for(let i=3;i<path.length-6;i++){
  const hit=path[i],before=path[i-1],after=path[i+1]
  if(hit.t<(out.at(-1)?.end??-1)+.2||hit.held||hit.support>1||hit.gap<.95||
    hit.y<=before.y||hit.y<=after.y||Math.abs(hit.bx)<1.65)continue
  const run=[hit]
  for(let j=i-1;j>=0&&hit.t-path[j].t<.95;j--){
   const p=path[j]
   if(p.held||p.quality<21||run[0].t-p.t>.163||dist(p,run[0])>2.1)break
   run.unshift(p)
  }
  const k=run.findLastIndex((p,j)=>j&&Math.abs(p.bx)<.69&&p.by<.1&&p.by>-1.94&&
    run[j-1].y<p.y-.55*p.size&&run[j+1]?.y<p.y-.08*p.size)
  if(k<1||run.length-k<4||hit.t-run[k].t<.26)continue
  const contact=run[k],side=Math.sign(hit.bx),away=run.slice(k+1)
  if(away.some((p,j)=>p.gap<.72||p.bx*side<.42||j&&(p.bx-away[j-1].bx)*side<-.46)||
    !away.some(p=>p.free)||!away.some(p=>p.y<contact.y-.21*p.size))continue
  const trail=[hit]
  for(let j=i+1;j<path.length&&path[j].t-hit.t<1.55;j++){
   const p=path[j]
   if(p.quality<21||p.t-trail.at(-1).t>.159||dist(p,trail.at(-1))>1.26)break
   trail.push(p)
   if(p.held&&trail.at(-2).held)break
  }
  const caught=trail.at(-2)
  if(!caught?.held||!trail.at(-1).held||caught.t-hit.t<.42)continue
  const loose=trail.slice(0,-2),r=median(loose.map(p=>p.r)),unit=median(loose.map(p=>p.size))
  if(loose.length<5||loose.some(p=>p.held||p.bx*side<1.18||p.r/r<.68||p.r/r>1.41)||
    Math.abs(caught.r/r-1)>.37||caught.bx*side<.84)continue
  const peak=loose.reduce((a,b)=>a.y<b.y?a:b),j=loose.indexOf(peak)
  const second=loose.slice(j+1).find((p,n)=>p.t-hit.t>.29&&p.t-peak.t>.11&&
    p.y>loose[j+n].y&&trail[j+n+2].y<p.y-.29*r)
  if(!second||j<2||second.t-hit.t>.89||second.t>=caught.t-.068||
    hit.y-peak.y<1.73*r||second.y-peak.y<1.04*r||second.y-caught.y<1.05*r||
    loose.some(p=>p.t<second.t-.006&&(p.gap<.84||p.support>1))||
    loose.some((p,n)=>n&&p.t<=second.t&&(p.y-loose[n-1].y)*(n<=j?1:-1)>.27*r))continue
  // Floor evidence can come from neighbouring feet when the athlete
  // is seated and the actual contact frame lacks a visible ankle.
  const floor=loose.some(p=>Math.abs(p.t-second.t)<.153&&p.ground!=null&&Math.abs(p.ground)<.32)
  if(!floor||!(nearFloor(hit)||hit.by>-.52&&hit.by<.53&&second.by>-.35))continue
  const g=frames.filter(f=>f.t>=hit.t-.08&&f.t<=caught.t+.07&&f.conf>.32&&f.hips)
  if(g.length<5||span(g)<.39||g.some((f,n)=>n&&f.t-g[n-1].t>.226))continue
  const seated=g.filter(f=>Number.isFinite(f.feet)&&Math.abs(f.feet-f.hips.y)<1.16*unit)
  const separation=p=>side*p.bx*p.size/unit
  const closure=Math.max(...loose.map(separation))-separation(caught)
  // Short recovery from sitting to knees. The simultaneous transfer of
  // support and closing gap distinguish a chase from a stationary catch.
  if(seated.length<3||g.some(f=>f.anchor)||closure<.74||closure>2.85||
    g.at(-1).tilt-g[0].tilt<19||g[0].hips.y-g.at(-1).hips.y<.65*unit||
    caught.t-hit.t>1.15||!loose.some(p=>p.gap>1.23&&p.gap<8&&p.t>hit.t))continue
  out.push({...locate(hit,'drop1',[contact,caught],'바닥 반동 2회 / 이동 후 회수',
   '몸에 맞고 멀어진 볼이 손에 닿지 않고 두 번 튀었습니다. 몸을 일으켜 짧게 이동한 뒤 다시 잡았습니다.'),action:'볼 받기와 회수'})
 }
 return out
}

function inDB(events,p,table){
 return events.find(e=>e.code!=='risk'&&table[e.code]?.[2]>0&&table[e.code][0]!=='수구'&&e.start<=p.t&&e.end>=p.t)
}
// Calibrate height from upright leg length near release. When the feet
// are hidden fall back to the more conservative torso multiple.
function clearsHeight(arc,frames){
 const near=frames.filter(f=>f.t>=arc.start-.85&&f.t<=arc.start+.38&&f.anchor&&f.conf>.4&&
  f.bend>158&&f.tilt<18&&f.size>.7*arc.release.size&&f.size<1.4*arc.release.size)
 if(near.length<3)return arc.high
 const height=median(near.map(f=>f.anchor.y-f.hips.y+1.79*f.size))
 if(!Number.isFinite(height)||height<2.65*arc.release.size)return arc.high
 const peak=Math.min(...arc.samples.map(q=>q.y))
 return arc.release.y-peak>2*height
}
// A decreasing leg separation after a sideways correction, followed
// by another adjustment on the other foot. Reject a run, turn, jump,
// loss or a continuous dance step in the direction of travel.
function footCorrection(arc,frames){
 const g=[]
 for(const f of frames){
  if(f.t<arc.start+.15||f.t>arc.end-.015||f.tilt>17||f.conf<.39||f.wide>47||!f.anchor)continue
  const feet=[0,1].map(i=>f.contacts?.find(p=>p.id>=27&&p.id%2===1-i))
  if(!feet.every(Boolean)||Math.abs(feet[0].y-feet[1].y)>.25*f.size)continue
  const x=feet.map(p=>(p.x-f.hips.x)*f.ratio/f.size)
  g.push({f,t:f.t,x,width:Math.abs(x[0]-x[1])})
 }
 if(g.length<7||span(g)<.61||g.at(-1).t<arc.end-.23)return
 const peak=g.reduce((a,b)=>a.width>b.width?a:b)
 const before=g.filter(p=>p.t<peak.t-.17&&p.t>peak.t-.63&&p.width<.4).sort((a,b)=>a.width-b.width)[0]
 const after=g.find(p=>p.t>peak.t+.11&&p.width<.4)
 if(!before||!after||peak.width<.7||peak.t<arc.end-1.02||after.t-before.t>1.05)return
 const rows=g.filter(p=>p.t>=before.t&&p.t<=after.t)
 if(rows.length<5||rows.filter(p=>p.width>.53).length<2||
    rows.some((p,i)=>i&&(p.t-rows[i-1].t>.175||p.f.facing*before.f.facing<-.04||
      (p.x[0]-p.x[1])*(peak.x[0]-peak.x[1])<=0)))return
 const diff=(a,b)=>a.x.map((x,i)=>Math.abs(x-b.x[i]))
 const left=diff(peak,before),right=diff(peak,after)
 const leading=left.indexOf(Math.max(...left))
 if(left[leading]<.43||right[1-leading]<.20||peak.width-after.width<.42)return
 return {code:'catch1',start:before.t,t:peak.t,end:arc.end,...peak.f.anchor,action:'볼 받기',
  metric:'낙하지점으로 발 위치 조정',why:'볼이 내려올 때 한쪽 발을 옆으로 벌리고 반대쪽 발을 당겨 받는 위치를 맞췄습니다.'}
}
// Count a rotation only after the shoulders have shown front, profile,
// back, the opposite profile and the original face. A sign flip or a
// half turn followed by an unwind cannot satisfy this sequence.
export function flightTurns(frames,arc){
 const g=frames.filter(f=>f.t>=arc.start&&f.t<=arc.end&&f.conf>=.39&&f.tilt<38&&f.anchor)
 const phases=[]
 let consecutive=0,turns=0,last
 for(const f of g){
  const sector=Math.abs(f.facing)>.44?(f.facing>0?0:2):
   f.profileSide&&Math.abs(f.facing)<.31?(f.profileSide>0?1:3):null
  if(sector==null)continue
  if(last&&(f.t-last.t>.221||!Number.isFinite(f.anchor.x+last.anchor.x)||
    Math.hypot((f.hips.x-last.hips.x)*f.ratio,f.hips.y-last.hips.y)>f.size*.76||
    Math.abs(f.size/last.size-1)>.32))phases.length=0
  last=f
  const a=phases.at(-1)
  if(a?.sector===sector)continue
  const delta=a?(sector-a.sector+4)%4:0
  if(a&&(delta===2||f.t-a.t>.355||f.t-a.t<.05||
     phases.length>=2&&(a.sector-phases.at(-2).sector+4)%4!==delta)){
   phases.length=0
   if(delta!==2&&f.t-a.t<=.355&&f.t-a.t>=.05)phases.push(a)
  }
  phases.push({sector,t:f.t,f})
  if(phases.length<5)continue
  const q=phases.slice(-5)
  if(span(q)<.37||span(q)>1.16)continue
  turns=1
  if(phases.length<9)continue
  const pair=phases.slice(-9),first=span(pair.slice(0,5)),second=span(q)
  if(first<.37||first>1.16||Math.max(first,second)>Math.min(first,second)*1.56)continue
  const mid=pair[4].f
  const near=g.filter(p=>Math.abs(p.t-mid.t)<.21)
  const offset=p=>(p.anchor.x-p.hips.x)*p.ratio/p.size
  if(near.length<3||near.some((p,k)=>k&&Math.abs(offset(p)-offset(near[k-1]))>.51))continue
  consecutive=2
 }
 return consecutive||turns
}
// A certified torso rebound uses two bases and one shared criterion.
// Both hands and both elbows must be observed away from the point of
// contact. A change of direction at a missing wrist is not enough.
function reboundBase(arc,path,frames,i){
 const p=arc.catch,q=path[i+1],s=path[i+2]
 if(!arc.high||!p.clearArms||p.held||p.gap<.8||p.support<2||p.quality<24||
    p.ground==null||p.ground>-.86||!q||!s||q.held||s.held||q.t-p.t>.165||s.t-q.t>.165||
    q.y>p.y-.45*p.size||s.y>q.y-.22*p.size||s.gap<.84||
    Math.abs(s.x-p.x)*p.ratio>.83*p.size||Math.abs(q.r/p.r-1)>.48||Math.abs(s.r/p.r-1)>.48)return
 const f=frames.find(a=>Math.abs(a.t-p.t)<.036&&a.conf>.45&&a.tilt>48&&a.tilt<133&&a.shoulders)
 if(!f||!f.hips)return
 const dx=(f.shoulders.x-f.hips.x)*f.ratio/f.size,dy=(f.shoulders.y-f.hips.y)/f.size
 const along=p.bx*dx+p.by*dy,above=(dy*p.bx-dx*p.by)*Math.sign(dx)
 if(along<.12||along>.86||above<.14||above>.55)return
 const recovery=path.slice(i+3,i+28).filter(a=>a.t-p.t<1.65)
 const j=recovery.findIndex(a=>a.held)
 if(j<1||!recovery[j+1]?.held||!continues(recovery[j+1],recovery[j])||
    recovery.slice(0,j+1).some((a,k)=>nearFloor(a)||a.t-(k?recovery[k-1]:s).t>.24))return
 return locate(p,'daCatchRebound',[p,q],'높은 던지기 / 몸통 반동 / 손 미사용',
  '높게 던진 볼이 손과 팔에 닿지 않고 몸통에서 바로 튀어 올랐습니다. 이어진 두 기술을 한 번만 합산했습니다.')
}

export function linkedActions(path,frames,events,table){
 const out=[],flights=linkedFlights(path)
 for(const arc of flights){
  arc.high=clearsHeight(arc,frames)
  const {release:a,catch:b}=arc
  const i=path.indexOf(b),next=path[i+1],prev=path[path.indexOf(a)-1]
  const secure=b.held&&next?.held&&continues(next,b)
  const body=b.support>=1&&Math.abs(b.bx)<.66&&b.by<0&&
    path.slice(i+1,i+4).some(q=>q.t-b.t<.32&&q.quality>23&&q.support>=1&&Math.abs(q.bx)<.8&&
      q.by<0&&Math.abs(q.r/b.r-1)<.44&&dist(b,q)<1.42)
  const turns=arc.high?flightTurns(frames,arc):0
  if(turns)arc.rotating=true
  if(!turns){
   const rebound=reboundBase(arc,path,frames,i)
   if(rebound){out.push(rebound);continue}
  }
  if(!secure&&!body)continue
  if(secure&&b.both&&b.front&&next.both&&next.front&&!b.behind&&!next.behind)
   out.push(locate(b,'ballHands',[b,next],'양손 접촉 / 비행 후 회수',
    '볼이 내려오자 양손이 동시에 닿아 함께 받았습니다.'))
  const step=footCorrection(arc,frames)
  if(step)out.push(step)
  // Only a secured reception following a high throw can earn a new
  // base. Each end has to show both criteria independently of the fit.
  if(!arc.high||!secure||nearFloor(next)||nearFloor(b))continue
  if(turns){
   if(turns===2&&prev?.held&&a.held&&continues(a,prev)&&!events.some(e=>
      e.t>=arc.start&&e.t<=arc.end&&(e.code==='fall'||e.code==='support'||e.code.startsWith('drop'))))
    out.push(locate(b,'risk',[a,b],'높은 던지기 / 연속 2회전 / 받기',
     '볼이 떠 있는 동안 같은 방향으로 두 바퀴를 돌고 볼을 받았습니다.'))
   continue
  }
  for(const [p,q,v] of [[prev,a,a],[b,next,b]]){
   if(!p?.held||!q.held||!continues(q,p)||p.hand!==q.hand)continue
   const behind=p.behind&&q.behind,under=p.under&&q.under
   const db=inDB(events,v,table),whole=db&&db.start<=p.t&&db.end>=q.t
   const labels=[behind&&'시야 밖',under&&'다리 아래',whole&&'신체난도'].filter(Boolean)
   if(labels.length<2||v===b&&(p.both||q.both)&&!behind)continue
   const item=locate(v,v===a?'daThrow':'daCatch',[p,q],labels.join(' / '),
    '높은 던지기의 상승과 하강을 확인했고 같은 동작에서 두 조건이 함께 보입니다.')
   if(whole&&labels.length===2)item.dbAt=db.t
   out.push(item)
  }
 }
 return {flights,out}
}

// Viewed along the body axis, the moving leg can be fully hidden. Preserve
// the visible support and lift as a non-scoring movement in that case.
export function supportedLifts(path,frames){
 const out=[]
 const near=p=>p.quality>=22&&Math.abs(p.bx)<.63&&p.by<-.08&&p.by>-1.45&&!nearFloor(p)
 for(let i=0;i<path.length-6;i++){
  const a=path[i]
  if(!near(a)||a.t<(out.at(-1)?.end??-1)+.35)continue
  const group=[a]
  for(let j=i+1;j<path.length;j++){
   const q=path[j]
   if(!near(q)||q.t-group.at(-1).t>.17||q.t-a.t>1.65||
      Math.abs(q.r/a.r-1)>.49||Math.hypot((q.x-a.x)*q.ratio,q.y-a.y)>1.38*a.r)break
   group.push(q)
  }
  if(span(group)<.55||group.filter(p=>p.support>=3&&p.ground<-.93).length<4)continue
  const hands=group.findIndex((p,k)=>p.held&&group[k+1]?.held)
  if(hands<2||group.slice(0,hands).filter(p=>p.support>=2&&p.gap>.7&&p.gap<5).length<2)continue
  const lift=path.slice(i+group.length,i+group.length+7),b=group.at(-1)
  const raised=lift.findIndex(p=>p.by< -1.41&&p.ground< -2.05&&b.y-p.y>2.5*b.r)
  if(raised<1||lift[raised].t-b.t>.47||lift.slice(0,raised+1).some((p,j)=>{
   const prev=j?lift[j-1]:b
   return p.t-prev.t>.165||p.quality<22||Math.abs(p.r/b.r-1)>.47||
    p.y-prev.y>.34*b.r||Math.abs(p.x-b.x)*b.ratio>1.48*b.r
  }))continue
  const base=frames.filter(f=>f.t>=a.t&&f.t<=b.t&&f.anchor&&f.conf>.33)
  if(base.length<4||span(base)<.34||base.some(f=>Math.abs(f.anchor.x-base[0].anchor.x)*a.ratio>2.1*a.r))continue
  const p=group[hands-1]
  out.push({...locate(p,'ballLift',[a,lift[raised]],'상체 가까이 유지 후 들어 올리기',
   '상체 가까이 있던 볼을 손으로 들어 올렸습니다. 다리 각도와 수구 기술이 모두 보여야 난도에 반영합니다.'),action:'볼 받치고 들어 올리기'})
 }
 return out
}

// During a leap the ankle rises with the athlete. Its distance to the ball
// is no longer the distance to the carpet. Interpolate the floor only from
// two neighbouring, grounded stances. Never interpolate the ball itself.
export function leapBounces(path,frames,events){
 const out=[]
 if(!path?.length)return out
 for(const e of events){
  if(!e.flight||!['split','stag','jumpReview','splitReview','splitMedium','splitSmall','splitLarge'].includes(e.code)||
     !(e.end-e.start>=.13&&e.end-e.start<=.92)||out.some(g=>g.t>=e.start&&g.t<=e.end))continue
  const grounded=f=>f.anchor&&f.conf>=.42&&f.tilt<44&&f.anchor.y>f.hips.y+f.size
  const left=frames.findLast(f=>f.t<=e.start+.012&&f.t>=e.start-.24&&grounded(f))
  const right=frames.find(f=>f.t>=e.end-.012&&f.t<=e.end+.24&&grounded(f))
  if(!left||!right||right.t<=left.t||Math.abs(left.size/right.size-1)>.25||
   Math.abs(left.anchor.y-right.anchor.y)>.66*left.size)continue
  const unit=(left.size+right.size)/2
  const rows=path.filter(p=>p.t>=e.start-.72&&p.t<=e.end+.89)
  for(let i=3;i+3<rows.length;i++){
   const p=rows[i]
   if(p.held||p.t<e.start||p.t>e.end||p.quality<23)continue
   const floor=left.anchor.y+(right.anchor.y-left.anchor.y)*(p.t-left.t)/(right.t-left.t)
   if(Math.abs(p.y+p.r-floor)>.51*unit)continue
   const a=rows.findLastIndex(q=>q.t<p.t&&q.held),b=rows.findIndex(q=>q.t>p.t&&q.held)
   if(a<1||i-a<2||b-i<2||!rows[a-1].held||!rows[b+1]?.held||
      p.t-rows[a].t>.61||rows[b].t-p.t>.85||
      p.y-Math.max(rows[a].y,rows[b].y)<.95*unit)continue
   const run=rows.slice(a-1,b+2)
   if(run.some((q,k)=>q.quality<21||Math.abs(q.size/unit-1)>.36||
      q.r/p.r<.58||q.r/p.r>1.56||k&&(q.t-run[k-1].t>.158||
       Math.abs(q.x-run[k-1].x)*p.ratio>.85*unit)))continue
   const down=rows.slice(a,i+1),up=rows.slice(i,b+1)
   if(!down.some(q=>q.free)||!up.some(q=>q.free)||
     down.some((q,k)=>k&&q.y<down[k-1].y-.04*unit)||
     up.some((q,k)=>k&&q.y>up[k-1].y+.23*unit))continue
   const speed=(q,v)=>(v.y-q.y)/unit/(v.t-q.t)
   const fall=speed(rows[i-1],p),rise=-speed(p,rows[i+1])
   if(fall<3||fall>23||rise<2.4||rise>fall*1.4||rise<fall*.33)continue
   if(events.some(f=>f.code.startsWith('drop')&&f.t>=rows[a].t&&f.t<=rows[b].t))continue
   out.push({t:p.t,start:rows[a].t,end:rows[b].t,impact:p,release:rows[a],previous:rows[a-1],catch:rows[b]})
   break
  }
 }
 return out
}
// Accept a measured departure and a measured return only. Fast camera
// motion, switching hands and a cut to a different athlete do not count.
export function ballActions(path,frames,events,table){
 const out=[...bodyRolls(path,frames),...deflectedLosses(path,frames)],impacts=[],arcs=[],losses=[]
 for(const e of supportedLifts(path,frames))if(!out.some(p=>p.end>=e.start&&e.end>=p.start))out.push(e)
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
  const high=span(g)>.95&&clearsHeight({release:p,start:p.t,samples:g,high:height>8.4},frames)
  // Only a continuous, resolved low arc can disprove an isolated
  // difficulty under the flight. An unclassified throw is not small.
  const small=!high&&height<4.5&&g.every((q,k)=>q.quality>=23&&
   Math.abs(q.size/p.size-1)<.23&&(!k||q.t-g[k-1].t<=.145))
  arcs.push({t:top.t,start:p.t,end:last.t,high,...(small?{small:true,freeFrom:g[1].t,freeTo:g.at(-2).t}:{})})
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
 for(const item of leapBounces(path,frames,events)){
  if(impacts.some(g=>g.start<=item.t&&g.end>=item.t))continue
  impacts.push(item)
  const {release,previous,catch:b}=item
  const db=inDB(events,release,table)
  if(!db?.flight||db.start>previous.t||db.end<item.t||!previous.behind||!release.behind||
     !frames.some(f=>Math.abs(f.t-b.t)<.062&&f.conf>.46&&f.supportKnee&&f.anchor&&b.y<=f.supportKnee.y))continue
  out.push({...locate(release,'daBounce',[previous,release],'도약 / 시야 밖 / 무릎 높이',
   '도약 중 몸 뒤에서 볼을 밀어 바닥에 튕기고 무릎 높이 이상에서 회수했습니다.'),dbAt:db.t})
 }
 const accents=flightAccents(path)
 const linked=linkedActions(path,frames,events,table)
 for(const f of linked.flights)if(f.rotating){
  for(let i=out.length-1;i>=0;i--)if(['daThrow','daCatch','daSmall'].includes(out[i].code)&&
    out[i].t>=f.start-.16&&out[i].t<=f.end+.16)out.splice(i,1)
 }
 for(const e of linked.out)if(!out.some(x=>x.code===e.code&&Math.abs(x.t-e.t)<.23))out.push(e)
 for(const f of linked.flights){
  if(!arcs.some(g=>g.start<f.end&&g.end>f.start))arcs.push(f)
  if(!accents.some(g=>g.start<f.end&&g.end>f.start))accents.push(f)
 }
 for(const a of [...accents,...highDescents(path)])if(!arcs.some(b=>Math.abs(a.t-b.t)<.32||a.start<b.end&&a.end>b.start))arcs.push(a)
 return {events:out,arcs,impacts,losses,accents}
}

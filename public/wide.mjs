// Backup for a static wide camera. A high ribbon crossing alone never
// earns points. Each accepted flight needs rotation evidence, a returning
// strand and recovery. Use the scale of the person in this shot only.
import {airWindows} from './flight.mjs?v=261219d'
const elapsed=g=>g.length?g.at(-1).t-g[0].t:0
const middle=a=>a.sort((x,y)=>x-y)[a.length>>1]
const bodySize=g=>middle(g.map(p=>Math.max(p.b-p.a,2*Math.sqrt(p.n))))
const groups=(g,dt)=>{
 const out=[]
 for(const p of g){
  if(!out.length||p.t-out.at(-1).at(-1).t>dt)out.push([])
  out.at(-1).push(p)
 }
 return out
}
// Travel toward a corner changes the projected height. A minimum in
// BOTH shoulder width and upper body area between broad views corroborates
// each half-turn. The first and last broad views must both be in flight.
export function uprightRun(g,poses,s=bodySize(g)){
 const value=p=>p.width+2.5*p.mass/s
 const broad=g.filter((p,i)=>i>0&&i+1<g.length&&p.dx<.64*s&&p.width>=.27*s&&
  p.b-p.a>.55*s&&p.b-p.a<1.4*s&&value(p)>=value(g[i-1])&&value(p)>value(g[i+1]))
 const sequence=[]
 for(const p of broad){
  const prev=sequence.at(-1)
  if(prev&&(p.t-prev.t<.144||p.t-prev.t<.26&&
     !g.some(v=>v.t>prev.t&&v.t<p.t&&Math.min(prev.mass,p.mass)-v.mass>.25*s))){
   if(value(p)>value(prev))sequence[sequence.length-1]=p
  }else sequence.push(p)
 }
 for(let i=0;i+4<sequence.length;i++){
  const peaks=sequence.slice(i,i+5),a=peaks[0],b=peaks.at(-1)
  const step=(b.t-a.t)/4
  if(step<.16||step>.36)continue
  const path=g.filter(p=>p.t>=a.t&&p.t<=b.t)
  if(path.some((p,j)=>p.dx>.78*s||p.b-p.a<s*.53||!p.width||
    j&&(p.t-path[j-1].t>.082||Math.abs(p.x-path[j-1].x)>.39*s)))continue
  const valleys=peaks.slice(1).map((p,j)=>{
   const q=peaks[j]
   if(Math.abs(p.t-q.t-step)>.43*step)return
   return path.find(v=>v.t>q.t&&v.t<p.t&&Math.min(p.width,q.width)-v.width>=.045*s&&
    Math.min(p.mass,q.mass)-v.mass>=.28*Math.min(s,v.b-v.a)&&Math.min(value(p),value(q))-value(v)>.105*s)
  })
  if(valleys.some(p=>!p))continue
  const upright=poses.filter(f=>f.t>=a.t-.06&&f.t<=b.t+.06&&f.conf>=.3&&f.anchor&&
    f.tilt<24&&Math.abs(f.anchor.y-f.hips.y)>1.04*f.size)
  if(upright.length<6||elapsed(upright)<.64*elapsed(path)||upright.some((p,j)=>j&&p.t-upright[j-1].t>.23))continue
  const travel=Math.abs(b.x-a.x)
  if(travel<.38*s||travel>2.6*s)continue
  return {first:a,last:b,peaks}
 }
}
// Track the two returns of a sideways floor roll. A collapsing or static
// silhouette is insufficient. Alternating offsets must be corroborated
// by a broad / narrow / broad torso and sustained travel at floor level.
export function rollingRun(g,s=bodySize(g)){
 const side=g.filter(p=>Math.abs(p.side)>.07*s&&p.dx<.94*s&&p.b-p.a<.91*s)
 const ext=[]
 for(const p of side){
  const a=ext.at(-1)
  if(!a||a.side*p.side<0)ext.push(p)
  else if(p.t-a.t<.28&&Math.abs(p.side)>Math.abs(a.side))ext[ext.length-1]=p
 }
 for(let i=0;i+4<ext.length;i++){
  const seq=ext.slice(i,i+5),a=seq[0],b=seq[4]
  if(seq.some((p,j)=>j&&(p.t-seq[j-1].t<.18||p.t-seq[j-1].t>.57)))continue
  const path=g.filter(p=>p.t>=a.t&&p.t<=b.t)
  if(path.length<20||Math.abs(b.x-a.x)<1.5*s||path.some((p,j)=>j&&(p.t-path[j-1].t>.08||
   Math.abs(p.b-path[j-1].b)>.16*s||Math.abs(p.x-path[j-1].x)>.32*s)))continue
  if(!seq.slice(1).every((p,j)=>path.some(v=>v.t>seq[j].t&&v.t<p.t&&Math.abs(v.side)<.056*s)))continue
  if(Math.max(...path.map(p=>p.width))-Math.min(...path.map(p=>p.width))<.32*s)continue
  return {first:a,last:b}
 }
}
export function wideFlights(d,events){
 if(d.cycle==='2022'||!d.flights?.length||!d.ribbon?.length||!d.frames?.length)return []
 const scale=Math.min(1,480/Math.max(d.w,d.h)),w=Math.round(d.w*scale),h=Math.round(d.h*scale),out=[]
 for(const g of airWindows(d.flights,w,h,true)){
  const lo=g[0].t,hi=g.at(-1).t,s=bodySize(g)
  if(elapsed(g)<1.65||[...events,...out].some(e=>(e.end??e.t)>=lo-.46&&(e.start??e.t)<=hi+.5&&
    (['risk','support','fall','step','catchBody','catchHelp','daCatch','daAirBoomerang','daFloorBoomerang'].includes(e.code)||e.code.startsWith('drop'))))continue
  const high=g.filter(p=>p.top!=null&&p.a-p.top>2.55*s&&p.a-p.bot>1.5*s&&p.bot-p.top>.26*s&&Math.abs(p.x-p.tx)<2.35*s)
  if(high.length<11||elapsed(high)<.85||!groups(high,.12).some(seq=>seq.length>=5&&
    seq.some(p=>p.top<.25*h)&&seq.some((p,j)=>j&&Math.abs(p.tx-seq[j-1].tx)<.42*s)))continue
  const poses=d.frames.filter(f=>f.t>=lo&&f.t<=hi&&g.some(p=>Math.abs(f.t-p.t)<.06&&Math.abs(f.hips.x*w-p.x)<.54*s))
  const up=uprightRun(g,poses,s),roll=!up&&rollingRun(g,s),turn=up||roll
  const before=d.ribbon.filter(p=>p.t>=lo-1.06&&p.t<lo&&p.span>=1.45&&p.gap<1.4)
  const after=d.ribbon.filter(p=>p.t>hi&&p.t<hi+1.5&&(p.span>=1.3&&p.gap<1.45||p.span>=.95&&p.gap<.45))
  const entry=poses.filter(f=>f.t<high[0].t+.52&&f.conf>.3&&f.tilt>112&&f.wrist&&f.wrist.y>f.hips.y+.9*f.size)
  const downward=g.filter(p=>p.t>=(turn?.last.t??lo)&&p.tx!=null&&Math.abs(p.tx-p.x)<s*.92&&p.bot<h*.55)
  const descent=groups(downward,.13).find(path=>path.length>=4&&elapsed(path)>=.14&&
    Math.max(...path.map(p=>p.bot))-path[0].bot>.62*s&&path.some(p=>p.bot>p.horizon*.68))
  const mid=high[high.length>>1]
  const at={x:mid.x/w,y:(mid.a+mid.b)/(2*h),t:mid.t,start:lo,end:hi}
  const clearUp=up&&descent&&high[0].t<=up.first.t+.1&&high.at(-1).t>=up.last.t-.19&&
    high.filter(p=>p.t>=up.first.t&&p.t<=up.last.t).length>=6&&
    (before.length||entry.length>=2)&&after.length>=2&&after.some(p=>p.gap<.81)
  const floor=d.frames.filter(f=>f.t>hi&&f.t<=hi+.85&&f.conf>.32&&Math.abs(f.tilt-90)<17&&
    f.hips.y>.56&&f.size>.08&&!f.anchor)
  const settled=g.filter(p=>p.t>hi-.38&&p.dx>=1.55*(p.b-p.a))
  const close=d.strands?.filter(p=>p.t>hi&&p.t<=hi+.8&&p.top>.47&&p.bottom>.65&&p.width>.08)
  const clearRoll=roll&&descent&&floor.length>=4&&elapsed(floor)>.26&&settled.length>=4&&
    Math.abs(settled.at(-1).x-settled[0].x)<.46*s&&close?.length>=3&&
    high.some(p=>p.t<roll.first.t+.34)&&high.some(p=>p.t>=roll.last.t-.2)&&
    d.frames.some(p=>p.t<lo&&p.t>=lo-.85&&p.wrist?.y<p.shoulders.y-p.size*.8&&p.anchor)
  if(clearUp||clearRoll){
   const axis=clearUp&&entry.length>=2&&entry.some(p=>p.tilt>148&&p.wide>145)&&
    high.some(p=>p.t<entry.at(-1).t)&&poses.some(f=>f.t>entry.at(-1).t&&f.t<up.first.t&&f.anchor&&f.tilt<22)
   const t=(turn.first.t+turn.last.t)/2,center=g.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b)
   out.push({...at,t:center.t,x:center.x/w,y:(center.a+center.b)/(2*h),code:'risk',
    start:axis?entry[0].t:Math.min(high[0].t,turn.first.t),end:clearRoll?floor[0].t:descent.at(-1).t,
    ...(axis?{axisRelease:true}:{}),metric:(axis?'옆돌기와 회전축 변화 / ':'')+(clearRoll?'바닥 구르기':'선 자세 회전')+' 2회 / 리본 비행',
    why:'고정 화면에서 리본의 상승과 하강, '+(clearRoll?'몸통이 두 번 구른 뒤 누운 자세에서 리본이 멈추는 모습':'비행 중 상체 윤곽이 두 번 돌아오고 리본 조작이 이어지는 모습')+'을 근거로 추정했습니다. 받기 방법과 추가 회전은 확인이 필요합니다.'})
  }else out.push({...at,code:'flightReview',metric:'리본 비행 / 높은 궤적 '+high.length+'프레임',
   why:'높은 리본 궤적이 보입니다. 비행 중 완전한 두 바퀴와 받기를 함께 확인하지 못해 난도에 포함하지 않았습니다.'})
 }
 return out
}

// Interleave two independently sampled contours. A projection can disappear
// at a cut. Permit a gap only if the next profile is on the expected side
// and both contour readers confirm repeated direction changes.
const during=(a,b)=>p=>p.t>=a&&p.t<=b
const blocked=(events,a,b,extra=[])=>events.some(e=>(e.end??e.t)>=a&&(e.start??e.t)<=b&&
 (e.code.startsWith('drop')||['support','fall','step','risk','pencheTurn','raffaeli',...extra].includes(e.code)))
export function profileTurns(d,events){
 if(!d.raised?.length||!d.pivots?.length||d.cycle==='2022'||d.type!=='리본')return []
 const out=[]
 const usable=p=>p.strength>=15&&Math.abs(p.base)<.42&&Math.abs(p.top)>=.19
 for(const g of groups([...d.raised,...d.pivots].filter(usable).sort((a,b)=>a.t-b.t),.38)){
  if(elapsed(g)<1.44||g.length<22)continue
  const poles=[]
  for(const p of g){
   const q=poles.at(-1)
   if(!q||q.top*p.top<0)poles.push(p)
   else if(Math.abs(q.top)<Math.abs(p.top)||p.t-q.t>.4)poles[poles.length-1]=p
  }
  let best
  for(let i=0;i+6<poles.length;i++){
   const a=poles[i]
   for(let j=i+1;j<poles.length;j++){
    const b=poles[j],prev=poles[j-1],half=b.t-prev.t
    if(half<.14||half>.5||Math.abs(b.y-prev.y)>.82*prev.size||
       (b.x-prev.x)*Math.sign(prev.top)<.052*prev.size||Math.abs(b.x-prev.x)>1.06*prev.size)break
    if(j-i<6||(j-i)%2)continue
    const start=a.t,end=b.t,inside=during(start-.06,end+.07)
    const seq=poles.slice(i,j+1),period=(end-start)/(j-i)
    if(seq.some((p,k)=>k&&Math.abs(p.t-seq[k-1].t-period)>.48*period))continue
    if(![d.raised,d.pivots].every(rows=>seq.filter(p=>rows.some(q=>Math.abs(p.t-q.t)<=.11&&q.top*p.top>0&&usable(q))).length>=seq.length-1))continue
    const pose=d.frames.filter(f=>inside(f)&&f.conf>=.25&&f.tilt>=94)
    if(pose.length<12||pose.some((f,k)=>k&&f.t-pose[k-1].t>.39)||blocked([...events,...out],start,end)||
       pose.some(f=>f.floor&&f.conf>.45))continue
    if(seq.filter(p=>pose.some(f=>Math.abs(f.t-p.t)<.15&&(f.shoulders.x-f.hips.x)*p.top<0)).length<seq.length*.55)continue
    const wide=pose.filter(f=>f.wide>=144),trace=d.ribbon?.filter(p=>inside(p)&&p.span>=1.3&&p.gap<1.3)||[]
    if(wide.length<2||trace.length<3||elapsed(trace)<.25||!trace.some(p=>Math.hypot(p.x-trace[0].x,p.y-trace[0].y)>a.size))continue
    const peak=wide.reduce((x,y)=>x.wide>=y.wide?x:y),rotations=(j-i)/2
    if(!best||best.rotations<rotations)best={start,end,t:peak.t,...peak.hips,code:'pencheTurn',rotations,
     metric:'팡셰 '+rotations+'회 / 교차 확인한 다리 방향 '+seq.length+'개',
     why:'두 간격으로 읽은 다리 윤곽에서 골반과 반대 방향의 움직임이 반복되고 상체가 숙여진 동안 리본이 이동했습니다. 회전 중 발꿈치와 자세 유지를 확인하세요.'}
   }
  }
  if(best)out.push(best)
 }
 return out
}

// During a tucked roll the projected height shrinks. Check the direction
// change with the torso instead of requiring a long visible raised leg.
export function tuckedSpirals(d,events){
 if(!d.ripples?.length||d.cycle==='2022'||!d.frames?.length)return []
 const out=[],r=d.frames[0].ratio
 for(const g of groups(d.ripples.filter(p=>p.stripes>=4&&p.full>=5&&p.base>=p.ground-.14*p.size&&
   p.right-p.left>.48*p.size/r&&p.y<p.base&&p.y>p.base-1.2*p.size),.16)){
  if(g.length<7||elapsed(g)<.42||elapsed(g)>1.58||g.filter(p=>p.full>=11).length<4)continue
  const a=g[0],b=g.at(-1),s=a.size,dir=Math.sign(a.x-b.x),mid=p=>(p.left+p.right)/2
  if(Math.abs(a.x-b.x)*r<.55*s||g.some(p=>Math.abs(p.ground-a.ground)>.28*s||
     (mid(p)-p.x)*r*dir<.2*s||(mid(p)-p.x)*r*dir>3.45*s)||
     !g.some(p=>(p.tip-p.x)*r*dir>.38*s)||!g.some(p=>(p.tip-p.x)*r*dir<-.46*s))continue
  const pose=d.frames.filter(f=>f.t>=a.t-.56&&f.t<b.t+.58&&f.conf>=.21&&!f.anchor&&f.hips.y>a.ground-1.24*s)
  const face=pose.find(f=>f.t<a.t&&f.tilt>72&&Math.abs(f.hips.y-f.shoulders.y)<.3*s)
  const roll=pose.filter(f=>f.t>=a.t&&f.t<=b.t&&f.tilt>95&&f.shoulders.y>f.hips.y+.16*s)
  const sit=pose.filter(f=>f.t>b.t&&f.tilt<36&&f.conf>.34)
  if(!face||roll.length<2||!roll.some(f=>f.tilt>126)||sit.length<2||
    (face.hips.x-sit[0].hips.x)*dir*r<.85*s||blocked([...events,...out],a.t-.2,b.t+.3,['daSpiral','daSnake']))continue
  const peak=g.reduce((a,b)=>a.full>=b.full?a:b)
  out.push({code:'daSpiral',start:a.t,end:b.t,t:peak.t,x:mid(peak),y:peak.y,
    metric:'바닥 구르기 / 리본 나선 '+g.length+'프레임',
    why:'누운 상태에서 골반이 어깨 위를 지나 반대 방향으로 일어날 때 몸 옆에 나선이 이어져 바닥 자세와 회전으로 추정했습니다.'})
 }
 return out
}

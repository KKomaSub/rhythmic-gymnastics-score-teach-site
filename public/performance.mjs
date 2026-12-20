// Secondary checks run AFTER all image-dependent DB and R decisions.
// A clipped recording is never proof of a short balance or missing dance.
const span=q=>q.length?q.at(-1).t-q[0].t:0
const median=q=>q.slice().sort((a,b)=>a-b)[q.length>>1]
const inside=(lo,hi)=>p=>p.t>=lo-1e-6&&p.t<=hi+1e-6
const near=(a,b)=>Math.max(a.start??a.t,b.start??b.t)<=Math.min(a.end??a.t,b.end??b.t)+1e-6
const critical=e=>['support','step','fall','catch2','catch3'].includes(e.code)||/^drop(End|Out|Spare|[012])$/.test(e.code)
const fixed=['sideHold','sideHelp','frontFree','frontHeld','uprightFree','backFree','backHeld','deepFront']
const section=(events,db,names)=>events.some(e=>near(db,e)&&names.includes(e.code))
const between=(q,gap)=>q.every((v,i)=>!i||v.t>q[i-1].t&&v.t-q[i-1].t<gap)
const closeScale=(f,g)=>f.size/g.size>.64&&f.size/g.size<1.54&&
 Math.abs(f.hips.x-g.hips.x)*f.ratio<2.1*g.size&&Math.abs(f.hips.y-g.hips.y)<1.26*g.size

function shortHold(d,db,part){
 const upright=db.code==='uprightFree'
 const r=part.filter(p=>p.conf>=.3&&p.hips&&p.shoulders&&
  (upright?p.tilt<30&&p.wide>=145&&p.height>.3&&p.anchor:p.tilt>=54))
 if(r.length<3||span(r)<.18||span(r)>.94||!between(r,.325))return
 const mid=r.find(p=>p.size===median(r.map(f=>f.size)))
 const up=p=>p.wide>=149&&p.height>.16
 const forms=r.filter(p=>up(p)||p.anchor&&p.anchor.y-p.hips.y>1.32*p.size)
 if(forms.length<2)return
 // Only use a visible entrance AND a visible exit in the same shot.
 // A guessed start or end of a tracked difficulty is not a time bound.
 const out=p=>p.conf>=.25&&p.hips&&closeScale(p,mid)&&(
  p.wide!=null&&p.wide<135&&(p.height<.18||!upright&&p.tilt<55)||
  ['frontFree','sideHold','sideHelp'].includes(db.code)&&p.tilt<48)
 // A deep front balance can lose the upper ankle while bending back.
 // Require a visible upright approach and actual leg descent on exit.
 const entering=p=>out(p)||db.code==='deepFront'&&p.conf>=.35&&p.anchor&&
   p.hips&&closeScale(p,mid)&&p.tilt<=55&&p.wide>90&&p.wide<145
 const start=d.frames.findLast(f=>f.t<r[0].t&&r[0].t-f.t<=.36&&entering(f))
 const end=d.frames.find(f=>f.t>r.at(-1).t&&f.t-r.at(-1).t<=.36&&out(f))
 if(!start||!end||end.t-start.t>=.99999)return
 const window=d.frames.filter(inside(start.t,end.t))
 if(!between(window,.32)||window.some(p=>p.conf>=.38&&!closeScale(p,mid)))return
 const axis=d.objectView?.returns?.filter(p=>p.line>=7&&inside(start.t,end.t)(p))||[]
 if(!forms.some(up)&&!(axis.length>=6&&span(axis)>=.24))return
 const st=r.filter(p=>p.anchor&&p.conf>.32)
 if(st.length<2||Math.max(...st.map(p=>Math.abs(p.anchor.x-st[0].anchor.x)*p.ratio))>.43*mid.size)return
 const gap=end.t-start.t
 return {code:'brief',t:mid.t,...mid.hips,start:db.start,end:db.end,
  metric:'진입 전부터 이탈 후까지 '+gap.toFixed(2)+'초',
  why:'같은 화면에서 다리가 올라가기 전과 내려간 뒤의 자세를 찾았습니다. 두 순간 사이가 1초보다 짧아 유지 시간 감점을 추정했습니다.'}
}

function supportLeg(d,db,part){
 // Check the supporting knee independently of the free leg. When a
 // turned-out or hidden ankle shortens a segment, rely on neither angle.
 const stable=part.filter(p=>p.anchor&&p.plant?.point&&p.plant.side&&p.conf>=.38&&p.tilt>53&&
  p.wide>=152&&p.anchor.visibility>=.42&&p.plant.point.visibility>=.42&&
  p.anchor.y-p.hips.y>1.52*p.size&&p.size>=.075&&p.plant.angle>=130)
 if(stable.length<4||span(stable)<.26||
  stable.some(p=>p.plant.side!==stable[0].plant.side||p.plant.angle>=170))return
 const centre=stable[stable.length>>1],s=centre.size
 const measurements=stable.filter(p=>{
  const {point:k,angle}=p.plant
  if(!(angle<=163&&k.y>p.hips.y+.54*s&&p.anchor.y>k.y+.52*s))return false
  const q=(k.y-p.hips.y)/(p.anchor.y-p.hips.y)
  const offset=(k.x-p.hips.x-q*(p.anchor.x-p.hips.x))*p.ratio/s
  return Math.abs(offset)>.116&&q>=.32&&q<=.69&&Math.abs(p.anchor.x-centre.anchor.x)*p.ratio<.22*s
 })
 if(measurements.length<4||span(measurements)<.22||measurements.length<stable.length*.7)return
 if(!measurements.some((p,i)=>measurements.slice(i+3).some((q,j)=>
  q.t-p.t>=.24&&between(measurements.slice(i,i+j+4),.18))))return
 const value=median(measurements.map(f=>f.plant.angle))
 if(value>160)return
 const mark=measurements.find(p=>p.plant.angle===value)
 return {code:'supportKnee',t:mark.t,x:mark.plant.point.x,y:mark.plant.point.y,side:mark.plant.side,
  start:db.start,end:db.end,metric:'지지 무릎 약 '+Math.round(value)+'° / '+measurements.length+'프레임',
  why:'다리를 든 동안 지지발 위치와 골반, 무릎의 각도를 비교했습니다. 지지 무릎이 굽어 보이는 구간을 한 번 반영했습니다. 촬영 방향을 확인하세요.'}
}
export function lateExecution(d,events){
 if(d.cycle==='2022'||!d.frames?.length)return
 for(const db of events.filter(e=>fixed.includes(e.code)&&e.end>e.start)){
  if(events.some(q=>critical(q)&&near(q,db)))continue
  const part=d.frames.filter(inside(db.start,db.end))
  for(const [test,avoid] of [[heldSlope,["torsoSmall","torsoMedium","torsoLarge"]],[shortHold,["brief"]],[splitDuration,["brief"]],[supportLeg,['knee','supportKnee']]]){
   if(section(events,db,avoid))continue
   const decision=test(d,db,part)
   if(decision)events.push(decision)
  }
 }
}

// A §8.2.2. A clear physical accent inside a gap is also assessable when
// a constant tempo cannot be fitted (rubato, changes of instrument).
// Use raw onsets in BOTH bands, not merely the quantized beat grid.
export function gapAccents({marks,beats,levels,frames,events,claimed=[],fps=10}){
 const possible=[],result=[]
 if(!(levels?.length&&marks?.length>=6&&frames?.length&&beats?.length))return result
 const onsets=beats.flatMap(b=>[b,b.low]).filter(b=>b&&b.strength>.28&&Number.isFinite(b.t))
 const margin=.14+.5/Math.max(1,fps)
 for(const m of marks){
  if(m.on||m.uncertain||!m.label||!Number.isFinite(m.x+m.y)||!(m.conf>=.55)||Math.abs(m.delta)<margin||
    !(m.strength>=1.32||m.silhouette||m.source==='landing')||
    claimed.some(e=>Math.abs(e.t-m.t)<1.2)||events.some(e=>Math.abs(e.t-m.t)<.83&&
      (critical(e)||e.code==='rhythm'||e.code.startsWith('drop')||e.code==='endMusic')))continue
  const i=Math.round(m.t*10)
  if(i<20||i+20>=levels.length||Math.min(...levels.slice(i-1,i+2))< -48||
    median(levels.slice(i-1,i+2))<median(levels.slice(i-17,i+18))-12)continue
  const local=onsets.filter(p=>Math.abs(p.t-m.t)<2.5)
  if(local.length<6)continue
  const closest=local.reduce((a,b)=>Math.abs(a.t-m.t)<Math.abs(b.t-m.t)?a:b)
  const delta=m.t-closest.t
  if(Math.abs(delta)<margin-1e-6||Math.abs(delta)>.8)continue
  const someMotion=frames.filter(p=>Math.abs(p.t-m.t)<.29&&p.conf>.32&&p.size>0)
  if(someMotion.length<4||!between(someMotion,.212)||someMotion[0].t>m.t-.14||
    someMotion.at(-1).t<m.t+.14||someMotion.some(f=>!closeScale(f,someMotion[someMotion.length>>1])))continue
  const context=marks.filter(p=>p!==m&&Math.abs(p.t-m.t)<3.6)
  const inTime=context.filter(p=>p.on&&p.conf>.42&&!p.uncertain&&Math.abs(p.delta)<=.118)
  if(!inTime.length||!m.strong&&inTime.length<2)continue
  // Repeated offbeat accents can be intentional. Do not charge them
  // individually or convert a review of a syncopation into a fault.
  if(m.pulse&&Math.abs(m.pulse.offset/m.pulse.period)>.36&&
    context.some(p=>!p.on&&p.pulse&&Math.abs((p.t-m.t)/m.pulse.period-Math.round((p.t-m.t)/m.pulse.period))<.14))continue
  const before=local.filter(p=>p.t<m.t),after=local.filter(p=>p.t>m.t)
  const common=median(local.map(p=>p.strength))
  if([before,after].some(g=>g.length<2||!g.some(p=>Math.abs(p.t-m.t)<1.07&&p.strength>=.68*common)))continue
  if(!(m.strong&&inTime.length>=2||m.strength>=2&&Math.abs(delta)>.22||
    m.strong&&m.strength>2.5&&m.conf>=.65&&someMotion.length>=7&&inTime.length))continue
  possible.push({m,delta})
 }
 for(const {m,delta} of possible.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))){
  if(result.some(p=>Math.abs(m.t-p.t)<1.2))continue
  result.push({code:'rhythm',t:m.t,x:m.x,y:m.y,action:m.label,
   metric:'가장 가까운 음 시작과 '+Math.abs(delta).toFixed(2)+'초 차이',
   why:m.label+' 정점이 주변의 뚜렷한 동작과 달리 저음과 전체 음역의 강세 사이에 있었습니다. 의도한 엇박인지 확인하세요.'})
 }
 return result.sort((a,b)=>a.t-b.t)
}

// FIG 3.3.2, 5.4.3 and 5.9. Follow a roll in the gymnast's frame.
// A shift of the camera moves the ball, shoulders and pelvis together.
// For a supine roll a second tracker must see the ball reach the arm.
// Do not join unrelated tracks merely because both end near the hands.
function floorPoint(f,p){
 const s=f.size,dir=Math.sign(f.shoulders.x-f.hips.x),r=f.ratio
 const u=(p.x-f.hips.x)*dir*r/s
 const v=(p.y-f.hips.y)/s
 const radius=p.r*r/s
 if(!Number.isFinite(u+v+radius)||radius<.145||radius>.76||v< -1.1||v>.22||u<-.91||u>2.7)return
 return {u,v,p,f,dir}
}
function advancing(g){
 if(g.length<6||!between(g.map(q=>q.p),.211))return false
 let fall=0
 for(let i=1;i<g.length;i++){
  const a=g[i-1],b=g[i],dt=b.p.t-a.p.t
  if(b.dir!==a.dir||!closeScale(a.f,b.f)||b.u-a.u>dt*6.4+.17||
    Math.abs(b.v-a.v)>.33+dt*2.4||b.u<a.u-.26)return false
  fall+=Math.max(0,a.u-b.u)
 }
 return fall<.42&&g.some(q=>q.u>.45&&q.u<1.02)&&g.some(q=>q.u>1.03&&q.u<1.65)
}
const armReach=(f,dir)=>(f.wrists||[]).some(w=>(w.x-f.hips.x)*dir*f.ratio>1.65*f.size)
function proneRoll(g){
 // Prone torso, lower back to shoulder to outstretched arm. Require
 // direct views of the head and legs on both sides of the shoulder pass.
 if(g.some(q=>q.p.r*q.f.ratio/q.f.size>.6)||!advancing(g)||g[0].u>.2||g.at(-1).u<1.96||
    g.at(-1).u-g[0].u<1.87||g.filter(q=>q.f.proneView).length<.7*g.length||
    !g.slice(0,3).some(q=>q.f.proneView)||!g.slice(-3).some(q=>q.f.proneView)||
    g.filter(q=>Number.isFinite(q.f.wide)).length<.6*g.length||
    g.some(q=>!q.f.leg||!Number.isFinite(q.f.height)||Math.abs(q.f.height)>.36||q.f.wide>42||q.v>-.085)||
    g.filter(q=>armReach(q.f,q.dir)).length<4||
    g.filter(q=>q.u<1.18&&q.v<=-.19).length<3)return
 return '엎드린 자세 / 등 뒤 시야 밖'
}
function supineRoll(g,disks){
 // A raised flexed leg can hide the ball as it crosses the hip.
 // Bridge at most 0.2 s, with a separate track over the chest & arm.
 const bent=g.slice(0,3)
 if(!disks?.length||g.length<7||bent[0].u>-.29||!bent.every(q=>
    q.f.height>.47&&q.f.leg&&q.v<-.2&&q.u<.14&&q.p.gap>.62)||
    g.filter(q=>armReach(q.f,q.dir)).length<5||g.some(q=>q.f.height<.43||q.f.tilt<84)||
    !g.some(q=>q.f.floor)||g.filter(q=>q.f.proneView).length>2)return
 const path=g.slice(0,3)
 const queue=disks.filter(p=>p.t>path.at(-1).p.t&&p.t<=g.at(-1).p.t&&p.q>=19)
 const times=[...new Set([...queue,...g.slice(3).map(q=>q.p)].map(p=>p.t))].sort((a,b)=>a-b)
 for(const t of times){
  const q=g.reduce((a,b)=>Math.abs(a.f.t-t)<Math.abs(b.f.t-t)?a:b)
  const prev=path.at(-1),dt=t-prev.p.t
  if(Math.abs(q.f.t-t)>.06||dt<.024)continue
  const seen=queue.filter(p=>p.t===t).map(p=>floorPoint(q.f,{...p,r:p.r/q.f.ratio}))
   .filter(p=>p&&p.u>prev.u-.09&&p.u<=prev.u+6.4*dt+.17&&p.u<=2.45)
   .sort((x,y)=>y.p.q-x.p.q)
  if(seen.length)path.push(seen[0])
  else if(q.p.t===t&&prev.u<.4&&q.u>prev.u-.16&&q.p.gap>.63&&q.u<.6&&
    !queue.some(p=>p.t>t&&p.t<=t+.06))path.push(q)
 }
 if(path.length<8||path.at(-1).u<1.77||path.at(-1).u-path[0].u<2.12||
    path.at(-1).p.t!==g.at(-1).p.t||!advancing(path)||
    path.filter(q=>q.u>1&&Number.isFinite(q.p.q)).length<4||
    path.some(q=>q.u>.4&&q.u<1.4&&q.f.wrists?.some(w=>
     Math.hypot((q.p.x-w.x)*q.f.ratio,q.p.y-w.y)<.42*q.f.size)))return
 return {path,label:'누운 자세 / 손 없이 다리에서 팔까지'}
}
export function floorRolls({type,frames,balls,objectView,cycle},events){
 if(type!=='볼'||cycle==='2022'||!balls?.length||!frames?.length)return
 const trace=[]
 let i=0
 for(const p of balls){
  while(i+1<frames.length&&Math.abs(frames[i+1].t-p.t)<Math.abs(frames[i].t-p.t))i++
  const f=frames[i]
  if(Math.abs(f.t-p.t)>.051||f.anchor||f.tilt<66||f.tilt>117||f.conf<.32||
    !(p.quality>=15)||f.size<.06||f.leg?.visibility<.25||p.both)continue
  const q=floorPoint(f,p)
  if(q)trace.push(q)
 }
 for(let k=0;k<trace.length;k++){
  const a=trace[k]
  if(a.u>.2)continue
  for(let j=k+5;j<trace.length&&trace[j].p.t-a.p.t<=1.5;j++){
   const g=trace.slice(k,j+1),start=a.p.t,end=g.at(-1).p.t
   if(end-start<.44||!between(g.map(q=>q.p),.211))continue
   if(events.some(e=>near({start:start-.12,end:end+.12},e)&&
     (critical(e)||e.code==='risk'||e.code.startsWith('da')||e.code.startsWith('drop'))))continue
   const prone=proneRoll(g),supine=!prone&&supineRoll(g,objectView?.disks)
   if(!prone&&!supine)continue
   const path=prone?g:supine.path
   const {p}=path.reduce((a,b)=>Math.abs(a.u-1)<Math.abs(b.u-1)?a:b)
   events.push({code:'daRoll',start,end,t:p.t,x:p.x,y:p.y,radius:p.r,
    metric:(prone||supine.label)+' / '+path.length+'프레임',
    why:prone?'엎드린 채 볼이 허리 뒤에서 어깨를 지나 뻗은 팔 끝까지 이동했습니다. 구르기가 끊기지 않았는지 확인하세요.':
     '누운 동안 다리에서 몸통과 팔 쪽으로 이어지는 볼을 두 경로에서 추적했습니다. 손의 도움과 중간 튕김이 없었는지 확인하세요.'})
   k=j
   break
  }
 }
}

// Artistry 8.2.2. A lower arm can mark a sharp accent while the higher
// wrist stays still. Keep anatomical IDs and signed coordinates, and
// reject a sign change due to turning away from the camera.
export function directionalAccents(frames,hits){
 const picks=[],out=[]
 const channels=[
  ['상체 방향 전환',f=>f.tilt<122&&({x:(f.shoulders.x-f.hips.x)*f.ratio/f.size,y:(f.shoulders.y-f.hips.y)/f.size,point:f.shoulders}),.34],
  ...[15,16].map(id=>[id===15?'왼팔 방향 전환':'오른팔 방향 전환',f=>{
   const p=f.wrists?.find?.(w=>w.id===id)
   return p&&{x:p.dx,y:p.dy,point:p}
  },.54])
 ]
 for(const [label,get,unit] of channels){
  const points=frames.map(f=>f.conf>=.4&&f.size>.047&&{f,...get(f)})
   .filter(q=>q&&Number.isFinite(q.x+q.y+q.point?.x+q.point?.y))
  for(let i=2;i<points.length-2;i++){
   const p=points[i],f=p.f,t=f.t
   if(f.conf<.485||hits.some(h=>Math.abs(h.t-t)<.32))continue
   const range=points.slice(i-10<0?0:i-10,i+11).filter(q=>Math.abs(q.f.t-t)<.34)
   const poses=range.map(q=>q.f)
   if(range.length<4||!between(poses,.215)||poses.some(q=>!closeScale(q,f)||
     Math.abs(q.size/f.size-1)>.36||q.facing*f.facing<-.06||Math.abs(q.facing-f.facing)>.68))continue
   const a=range[0],b=range.at(-1)
   if(t-a.f.t<.19||b.f.t-t<.19)continue
   const u=q=>p.x-q.x,v=q=>p.y-q.y,mag=q=>Math.hypot(u(q),v(q))
   const amount=Math.min(mag(a),mag(b))
   if(amount<unit||u(a)*u(b)+v(a)*v(b)<.48*mag(a)*mag(b))continue
   const dx=u(a)+u(b),dy=v(a)+v(b),along=q=>(u(q)*dx+v(q)*dy)/Math.hypot(dx,dy)
   if(range.some((q,j)=>along(q)<-.001||j&&magDiff(q,range[j-1])>unit*2.25))continue
   const l=points[i-1],r=points[i+1]
   if(along(l)<.09*unit||along(r)<.09*unit||Math.max(along(l),along(r))>1.21*amount)continue
   const strength=amount/unit
   picks.push({t,x:p.point.x,y:p.point.y,conf:f.conf,strength,label})
  }
 }
 for(const p of picks.sort((a,b)=>b.strength-a.strength)){
  if(out.every(q=>Math.abs(p.t-q.t)>.32))out.push(p)
 }
 return out.sort((a,b)=>a.t-b.t)
}
function magDiff(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}

// A shiny ball can change colour completely at impact. Look for the
// V-shaped path in the independent contour measurements. A visible
// bounce during a DB is not sufficient for DA. Only the main tracker
// can also prove the working arm criterion for automatic credit.
export function contourBounces({type,cycle,objectView,frames},events){
 const disks=objectView?.disks
 if(type!=='볼'||cycle==='2022'||!disks?.length)return
 for(const db of events.filter(e=>fixed.includes(e.code)&&e.end-e.start>=.38)){
  const a=db.start,b=db.end
  if(events.some(e=>near(e,db)&&(critical(e)||e.code==='risk'||e.code==='bounceReview'||
    e.code.startsWith('da')||e.code.startsWith('drop'))))continue
  const poses=frames.filter(f=>inside(a,b)(f)&&f.conf>.4&&f.anchor&&f.plant?.point&&
    f.plant.point.visibility>=.4&&f.size>.055&&f.plant.point.y>f.hips.y+.46*f.size)
  if(poses.length<3||span(poses)<.26)continue
  const f=poses[poses.length>>1],s=f.size,r=f.ratio
  if(poses.some(g=>!closeScale(g,f)||Math.abs(g.anchor.y-f.anchor.y)>.23*s||
    Math.abs(g.plant.point.y-f.plant.point.y)>.25*s))continue
  const ground=median(poses.map(g=>g.anchor.y))
  const knee=median(poses.map(g=>g.plant.point.y))
  const rows=disks.filter(p=>inside(a-.23,b)(p)&&p.q>=23&&p.r>=s*.135&&p.r<s*.39&&
    Math.abs(p.x-f.hips.x)*r<1.85*s&&p.y+p.r<=ground+.18*s)
  const dist=(p,q)=>Math.hypot((p.x-q.x)*r,p.y-q.y)
  const wrist=p=>frames.some(g=>Math.abs(g.t-p.t)<=.056&&g.conf>.38&&
    [g.wrist,...(g.wrists||[])].some(w=>w&&dist(w,p)<.56*s))
  for(const hit of rows.filter(p=>p.t>=a+.12&&p.q>=29&&Math.abs(p.y+p.r-ground)<=.14*s)){
   const descent=rows.filter(p=>p.t<hit.t&&p.t>=hit.t-.35&&
    (hit.y-p.y)/s>(hit.t-p.t)*4.2&&Math.abs(hit.x-p.x)*r<.49*s)
   const release=descent.findLast(p=>p.t>=a&&p.t<=hit.t-.075&&p.y<hit.y-.57*s&&wrist(p))
   if(!release||descent.length<2||!descent.some(p=>p.t<release.t&&p.y<release.y-.43*s))continue
   const path=[hit]
   for(const p of rows){
    const last=path.at(-1),dt=p.t-last.t
    if(dt<.04||dt>.16||p.t-hit.t>.61||Math.abs(p.x-last.x)*r>(dt*3+.085)*s||
       p.y>last.y-.045*s||last.y-p.y>dt*10*s||p.r/hit.r>1.69||p.r/hit.r<.62)continue
    path.push(p)
    if(path.length<5||span(path)<.19||p.y>knee-.025*s||!wrist(p))continue
    events.push({code:'bounceReview',t:hit.t,x:hit.x,y:hit.y,radius:hit.r/r,
     start:release.t,end:p.t,dbAt:db.t,metric:'바닥 반동 후 무릎 이상 / '+path.length+'프레임',
     why:'밸런스 중 볼이 매트에서 튀어 무릎 위 손 쪽으로 이동했습니다. 신체난도 외에 시야 밖 조작 등 두 번째 기준을 확인하세요. 다리 아래만으로는 인정되지 않습니다.'})
    break
   }
   if(events.some(e=>e.code==='bounceReview'&&e.dbAt===db.t))break
  }
 }
}

// Estimate the bright end of each frame without basing a threshold on
// a single specular glint. Subsample both dimensions. A dark background
// or camera flash must not amplify noise or make pale shafts disappear.
export function lightLevel(buf,w,h,q=.95){
 const bins=new Uint32Array(256)
 let n=0
 for(let j=1;j<h;j+=4)for(let i=1;i<w;i+=4){bins[buf[4*(w*j+i)+1]]++;n++}
 let left=n*q
 for(let i=0;i<256;i++)if((left-=bins[i])<=0)return i
 return 255
}

// A §8. A continuous exchange can put the extremum between two wrist
// tracks. Only bridge different IDs if BOTH hands meet in the same
// frame. A single fast wrist, disappearing limb or track swap is not
// a reversal. Check both audio bands, tempo and the surrounding phrase.
export function exchangeAccents({marks,beats,levels,frames,events=[],claimed=[],fps}){
 if(!marks?.length||!beats?.length||!levels?.length||!frames?.length||!(fps>=8))return []
 const raw=beats.flatMap(p=>[p,p.low]).filter(p=>p?.strength>.28&&Number.isFinite(p.t)).sort((a,b)=>a.t-b.t)
 const out=[]
 for(const h of marks){
  if(!['팔 내리기','팔 올리기'].includes(h.label)||h.on||h.uncertain||!h.strong||!(h.conf>=.55)||
     !(h.pulse?.cover>=.7&&h.pulse.beats>=5&&Math.abs(h.pulse.offset)>=.17)||
     [...claimed,...out].some(x=>Math.abs(x.t-h.t)<1.2)||
     events.some(e=>Math.abs(e.t-h.t)<1&&(critical(e)||['rhythm','endMusic','continuity'].includes(e.code))))continue
  const neighbors=marks.filter(m=>m!==h&&Math.abs(m.t-h.t)<=Math.min(8,9*h.pulse.period))
  const sync=neighbors.filter(m=>m.on&&!m.uncertain&&Math.abs(m.delta)<=.12&&m.conf>=.45)
  if(!sync.some(m=>m.t<h.t)||!sync.some(m=>m.t>h.t)||neighbors.some(m=>!m.on&&
    Math.abs(m.delta-h.delta)<.085&&(!m.pulse||Math.abs(m.pulse.period/h.pulse.period-1)<.15)))continue
  const a=raw.findLast(m=>m.t<=h.t),b=raw.find(m=>m.t>=h.t)
  if(!a||!b||Math.min(h.t-a.t,b.t-h.t)<.14+.5/fps||
     Math.abs((b.t-a.t)/h.pulse.period-1)>.16||Math.abs(h.t-(a.t+b.t)/2)<.09)continue
  const k=Math.round(h.t*10),l=levels.slice(k-3,k+4)
  if(l.length!==7||Math.min(...l)<-44||median(l)<median(levels.slice(k-15,k+16))-7)continue
  const g=frames.filter(inside(h.t-.31,h.t+.31)),mid=g.find(p=>Math.abs(p.t-h.t)<.026)
  if(!mid||!mid.wrists?.length||!mid.hips||!between(g,.15)||
    g.some(p=>!(p.conf>=.38)||!p.hips||!closeScale(p,mid)))continue
  const sign=h.label==='팔 내리기'?1:-1
  const track=(id,side)=>g.filter(p=>(p.t-mid.t)*side>=0).map(p=>p.wrists?.find(w=>w.id===id))
  const distance=(a,b)=>Math.hypot(a.dx-b.dx,a.dy-b.dy)
  const visible=q=>q.length>=3&&q.every((w,i)=>w&&Number.isFinite(w.dx+w.dy)&&
    (!i||distance(w,q[i-1])<1.55))&&sign*(q[0].dy-q.at(-1).dy)>.54&&
    q.slice(1).every((w,i)=>sign*(w.dy-q[i].dy)<.12)
  let peak
  for(const u of mid.wrists)for(const v of mid.wrists){
   if(u.id===v.id||distance(u,v)>.65||Math.abs(u.dy-v.dy)>.25||
      !(sign*u.dy>(sign>0?1:.5)&&sign*v.dy>(sign>0?1:.5)))continue
   if(visible(track(u.id,-1).reverse())&&visible(track(v.id,1)))peak=v
  }
  if(!peak)continue
  out.push({code:'rhythm',t:mid.t,x:peak.x,y:peak.y,action:'두 손 방향 전환',
    metric:'두 손 교차 / 가까운 강세와 '+Math.min(h.t-a.t,b.t-h.t).toFixed(2)+'초 차이',
    why:'두 손이 모인 뒤 반대 방향으로 움직이는 시점이 주변 동작과 달리 일정한 음악 강세 사이에 있습니다. 의도한 엇박자인지 확인하세요.'})
 }
 return out
}

// A long gap between attacks need not have a stable tempo. Test only
// a clearly extended leg accent, with motion both into and out of it.
// Silence, a cut or an audible subdivision makes this inconclusive.
export function openAccents({marks,beats,levels,frames,events=[],claimed=[],fps}){
 const out=[]
 if(!(fps>=8&&marks?.length>=5&&levels?.length&&beats?.length&&frames?.length))return out
 const raw=beats.flatMap(b=>[b,b.low]).filter(b=>b?.strength>.28&&Number.isFinite(b.t)).sort((a,b)=>a.t-b.t)
 for(const h of marks){
  if(h.on||h.uncertain||h.label!=='다리 벌리기'||h.conf<.68||!(h.strong||h.strength>=2.3)||
    !Number.isFinite(h.x+h.y+h.conf)||!(h.gap>=.7&&h.gap<=1.8)||Math.abs(h.delta)<.32||
    [...out,...claimed].some(e=>Math.abs(e.t-h.t)<1.2)||
    events.some(e=>Math.abs(e.t-h.t)<1&&(critical(e)||/^drop|^rhythm|^endMusic/.test(e.code))))continue
  const k=Math.round(h.t*10),clip=levels.slice(k-3,k+4)
  if(k<21||k+21>=levels.length||Math.min(...clip)<-44||median(clip)<median(levels.slice(k-17,k+18))-7)continue
  const local=raw.filter(p=>Math.abs(p.t-h.t)<3.2)
  if(local.length<7||local.some(p=>Math.abs(p.t-h.t)<.28+.5/fps))continue
  const a=local.findLast(p=>p.t<h.t),b=local.find(p=>p.t>h.t)
  if(!a||!b||b.t-a.t>1.75||Math.min(a.strength,b.strength)<.47*median(local.map(p=>p.strength)))continue
  const context=marks.filter(p=>p!==h&&Math.abs(p.t-h.t)<4.2)
  if(context.filter(p=>p.on&&Math.abs(p.delta)<.131).length<2||
   context.some(p=>!p.on&&p.label===h.label&&Math.abs(p.delta-h.delta)<.13))continue
  const g=frames.filter(inside(h.t-.31,h.t+.31))
  const p=g.find(q=>Math.abs(q.t-h.t)<.03&&q.wide>=70&&q.conf>=.55)
  if(!p||g.length<6||!between(g,.155)||!g.every(q=>closeScale(q,p))||
    !g.some(q=>q.t<h.t-.12&&q.wide<=p.wide-30)||!g.some(q=>q.t>h.t+.12&&q.wide<=p.wide-30)||
    g.filter(q=>q.wide>=p.wide-28&&q.conf>=.38&&Math.abs(q.t-h.t)<.16).length<2)continue
  out.push({code:'rhythm',t:h.t,x:h.x,y:h.y,action:h.label,
   metric:'다리 '+Math.round(p.wide)+'° / 전후 음까지 '+(h.t-a.t).toFixed(2)+'초, '+(b.t-h.t).toFixed(2)+'초',
   why:'다리를 열었다가 닫는 정점 부근에서 전체 대역과 저음 모두 강세가 검출되지 않았습니다. 의도적인 쉼이나 엇박자인지 확인하세요.'})
 }
 return out
}

// A leg opening recurs for only one frame per revolution. Compare
// independently measured rays on the SAME side in distinct openings.
// The exit and bent support phase are not a test of a held horizontal.
export function repeatedOpenings(d,events){
 if(!d.actionView?.length||d.cycle==='2022')return []
 const out=[]
 for(const db of events){
  if(db.code!=='fouettePair'||!(db.rotations>=3)||db.evidenceStatus==='unresolved'||db.airReview||
    events.some(e=>near(e,db)&&(critical(e)||['legLow','legLower','legLarge'].includes(e.code))))continue
  const frames=d.frames.filter(inside(db.start+.08,db.end-.08))
  for(const side of [-1,1]){
   const matched=[]
   for(const p of frames){
    if(!p.anchor||!p.leg||!p.stretched||p.swing!==side||!(p.conf>=.48&&p.supportAngle>=160&&
      p.tilt<28&&p.wide>=68&&p.wide<=110&&p.height!=null)||p.t-(matched.at(-1)?.t??-9)<.42)continue
    const q=d.actionView.find(v=>Math.abs(v.t-p.t)<.026&&v.profile)
    const j=side>0?3:0
    if(!q||q.profile[j]<145||Math.abs(q.s/p.size-1)>.28||Math.abs(p.leg.x-p.hips.x)*p.ratio<p.size*.7)continue
    const limb=-p.elevation,ankle=Math.atan2(p.leg.y-p.hips.y,Math.abs(p.leg.x-p.hips.x)*p.ratio)*180/Math.PI
    const edge=Math.atan2(q.profile[j+1]+q.profile[j+2],40)*180/Math.PI
    const values=[limb,ankle,edge]
    if(!values.every(v=>v>=4&&v<=20)||Math.max(...values)-Math.min(...values)>6)continue
    matched.push({...p,dev:median(values)})
   }
   if(matched.length<3||span(matched)<1.02)continue
   const v=median(matched.map(q=>q.dev)),same=matched.filter(p=>Math.abs(p.dev-v)<=4.5)
   if(same.length<3||span(same)<1.02||same.some((p,j)=>j&&p.t-same[j-1].t>2.15))continue
   const p=same.find(f=>f.dev===v)
   out.push({code:same.every(f=>f.dev>10)?'legLower':'legLow',start:db.start,end:db.end,t:p.t,x:p.leg.x,y:p.leg.y,
    metric:'같은 쪽 펼침 '+same.length+'회 / 아래로 약 '+v.toFixed(1)+'°',
    why:'지지 다리를 펴고 같은 쪽으로 다리를 연 순간에 발목, 허벅지와 영상 윤곽이 모두 수평 아래였습니다. 한 포에테에서 한 번만 감점했습니다.'})
   break
  }
 }
 return out
}

// Bound a fixed split balance by two *visible* sub-split positions.
// The lifted ankle can stay above hip height after fixation has already
// ended. The guessed DB endpoints and the edge of a clip are not bounds.
export function splitDuration(d,db){
 if(!['sideHold','sideHelp','frontFree','frontHeld','backFree','backHeld','deepFront'].includes(db.code)||
    !(db.end>db.start)||d.cycle==='2022'||!d.actionView?.length)return
 const g=d.frames.filter(inside(db.start-.42,db.end+.42))
 const fixed=g.filter(f=>f.t>=db.start&&f.t<=db.end&&f.wide>=150&&f.height>.45&&f.tilt>=53&&f.conf>=.4)
 if(fixed.length<4||span(fixed)<.24||span(fixed)>=.9)return
 const first=fixed[0],last=fixed.at(-1)
 const margin=f=>f.conf>=.4&&f.leg?.visibility>=.37&&f.wide>=60&&f.wide<=132&&f.tilt>=28
 const enter=g.findLast(f=>f.t<first.t&&first.t-f.t<=.28&&margin(f)&&f.height<=first.height-.24)
 const exit=g.find(f=>f.t>last.t&&f.t-last.t<=.28&&margin(f)&&f.height<=last.height-.24)
 if(!enter||!exit||exit.t-enter.t>=1-1e-6)return
 const region=g.filter(inside(enter.t,exit.t)),centre=fixed[fixed.length>>1]
 const axis=d.actionView.filter(inside(enter.t,exit.t))
 if(!between(region,.155)||!between(axis,.11)||span(axis)<exit.t-enter.t-.11||
    region.some(f=>!closeScale(f,centre)||Math.abs(f.hips.y-centre.hips.y)>.46*centre.size)||
    region.filter(q=>q.anchor&&q.plant?.angle>=160).length<3||
    axis.filter(p=>p.cross?.[0]>=155).length<4||axis.filter(p=>p.cross?.[3]>=145).length<4)return
 return {code:'brief',t:centre.t,...centre.hips,start:enter.t,end:exit.t,
  metric:'고정 가능 시간 '+(exit.t-enter.t).toFixed(2)+'초 미만 / '+Math.round(enter.wide)+'° → '+Math.round(exit.wide)+'°',
  why:'다리를 충분히 벌리기 전과 다시 내린 뒤의 관절과 윤곽을 대조했습니다. 그 사이 전체가 1초보다 짧습니다.'}
}

// Complement the 20 Hz contours with the original high-rate poses. A
// re-sampled frame cannot supply an extra vote. Horizontal trunk only,
// never a free back balance where below-horizontal is also legal.
export function heldSlope(d,db,part){
 if(!['sideHold','sideHelp','frontHeld','frontFree'].includes(db.code))return
 const g=part.filter(f=>f.anchor&&f.hips&&f.shoulders&&f.conf>=.4&&f.wide>=155&&f.height>.27&&
   f.tilt>61&&f.tilt<119&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio>=.79*f.size&&
   f.anchor.y-f.hips.y>1.18*f.size)
 if(g.length<5||span(g)<.19||!between(g,.145))return
 const p=g[g.length>>1],tilt=median(g.map(q=>q.tilt)),off=Math.abs(tilt-90)
 if(off<5||off>20||g.some(f=>!closeScale(f,p)||Math.abs(f.tilt-tilt)>8||
    (f.tilt-90)*(tilt-90)<=0||Math.abs(f.tilt-90)<4||
    Math.sign(f.shoulders.x-f.hips.x)!==Math.sign(p.shoulders.x-p.hips.x)||
    Math.abs(f.anchor.x-p.anchor.x)*p.ratio>.195*p.size))return
 const vertical=d.actionView?.filter(inside(g[0].t,g.at(-1).t)).filter(q=>q.cross?.[0]>105&&
   (q.cross[3]>95||q.profile?.[0]>108))||[]
 if(vertical.length<3||span(vertical)<.12)return
 const delta=Math.round(off)
 return {code:delta>10?'torsoMedium':'torsoSmall',t:p.t,...p.shoulders,start:db.start,end:db.end,
    metric:'수평에서 '+delta+'° / 고정 자세 '+g.length+'장',
    why:'다리를 올리고 지지발을 고정한 채 어깨와 골반을 잇는 선이 수평에서 같은 쪽으로 기울었습니다. 촬영 각도를 확인하세요.'}
}

// Check a lateral sweep of the same wrist or a ball changing direction
// against a local beat supported by other physical accents on both sides.
// No penalty for a consistent off-beat motif, a missing beat track, or
// an audible subdivision inside the pose sampling error.
export function sweepAccents({marks,beats,levels,frames,balls,events=[],claimed=[],fps}){
 if(!(fps>=8&&marks?.length>=5&&levels?.length&&beats?.length&&frames?.length))return []
 const out=[]
 const raw=beats.flatMap(b=>[b,b.low]).filter(q=>q?.strength>.28&&Number.isFinite(q.t))
 for(const h of marks){
  const {t,pulse}=h,k=Math.round(t*10)
  if(h.on||h.uncertain||!h.strong||!Number.isFinite(h.x+h.y+h.conf)||h.conf<.6||
    !pulse||!(pulse.cover>=.6&&pulse.beats>=5&&Math.abs(pulse.offset)>=.36*pulse.period)||
    k<28||k+28>=levels.length||Math.min(...levels.slice(k-2,k+3))< -39||
    median(levels.slice(k-2,k+3))<median(levels.slice(k-19,k+20))-6||
    events.some(e=>(critical(e)||/^drop|^endMusic/.test(e.code))&&Math.abs(t-e.t)<1.1)||
    [...out,...claimed].some(q=>Math.abs(q.t-t)<1.25))continue
  const notes=raw.filter(p=>Math.abs(p.t-t)<2.8)
  const gap=Math.min(...notes.map(q=>Math.abs(q.t-t)))
  if(notes.length<6||gap<.18+.5/fps||!notes.some(q=>q.t<t&&q.t>t-1.1)||
     !notes.some(q=>q.t>t&&q.t<t+1.1))continue
  const context=marks.filter(p=>p!==h&&Math.abs(p.t-t)<5)
  const aligned=context.filter(p=>p.on&&Math.abs(p.delta)<.135)
  if(aligned.length<3||!aligned.some(p=>p.t<t)||!aligned.some(p=>p.t>t)||
    context.some(p=>!p.on&&p.label===h.label&&Math.abs(p.delta-h.delta)<.135))continue
  const band=frames.filter(inside(t-.25,t+.25))
  if(band.length<5||!between(band,.155)||!band.every(f=>closeScale(f,band[0])&&f.tilt<36))continue
  let metric
  if(['팔 내리기','팔 올리기','팔 뻗기'].includes(h.label)){
   for(const side of [15,16]){
    const path=band.map(f=>({t:f.t,q:f.wrists?.find(p=>p.id===side)})).filter(p=>p.q)
    if(path.length<4||!between(path,.155)||path[0].t>=t-.06||path.at(-1).t<=t+.06)continue
    const u=path.map(p=>p.q.dx)
    if(u.some(x=>!Number.isFinite(x))||Math.min(...u)>-.37||Math.max(...u)<.37||
      u.some((x,i)=>i&&(Math.abs(x-u[i-1])>1.1||(x-u[i-1])*(u.at(-1)-u[0])<0))||
      !path.some(p=>Math.abs(p.t-t)<.06&&Math.abs(p.q.dx)<.36))continue
    metric='손목 좌우 이동 '+path.length+'장'
   }
  }else if(h.label==='볼 방향 전환'&&balls?.length){
   const b=balls.filter(inside(t-.32,t+.32)).filter(p=>p.quality>=19&&Number.isFinite(p.bx+p.by))
   const at=b.find(q=>Math.abs(q.t-t)<.055)
   if(!at?.held||b.length<5||!between(b,.215)||b.some(p=>Math.abs(p.size/at.size-1)>.32)||
      !b.some(q=>q.t<t-.12&&q.by<at.by-.73&&Math.abs(q.bx-at.bx)>1)||
      !b.some(q=>q.t>t+.12&&q.by<at.by-.73))continue
   metric='볼 진행 방향 전환 '+b.length+'장'
  }
  if(metric)out.push({code:'rhythm',t,x:h.x,y:h.y,action:h.label,
   metric:metric+' / 가장 가까운 강세와 '+gap.toFixed(2)+'초 차이',
   why:'앞뒤 동작이 박에 맞는 구간에서 움직임의 중심이 박 사이에 놓였습니다. 저음과 전체 음역의 강세를 함께 비교했습니다. 의도한 엇박인지 확인하세요.'})
 }
 return out
}

// Resolve an ambiguous movement peak with the apparatus tip, sampled
// between pose frames. Only revisit an existing musical phrase decision.
// A blurred plateau, repeated syncopation, cut or secondary onset vetoes it.
export function clubAccents(d,faults,marks,beats,events){
 if(d.type!=='곤봉'||d.cycle==='2022'||!d.actionView?.length||!d.apparatus?.length)return
 for(const e of faults){
  if(e.code!=='rhythmReview'||e.action!=='팔 올리기'||!Number.isFinite(e.t)||
     faults.some(q=>q!==e&&Math.abs(q.t-e.t)<1.2)||events.some(q=>Math.abs(q.t-e.t)<.9&&
       (critical(q)||q.code==='rhythm'||q.code==='endMusic')))continue
  const h=marks.find(p=>p.t===e.t)
  if(!h||h.on||h.uncertain||h.conf<.5||!(h.pulse?.beats>=6)||
     Math.abs(h.pulse.offset)<.121||Math.abs(h.delta)<.165)continue
  const local=marks.filter(q=>q!==h&&Math.abs(q.t-h.t)<4.5)
  if(local.filter(q=>q.on&&q.conf>.4).length<2||
    local.some(q=>!q.on&&Math.abs(q.t-h.t)<6*h.pulse.period&&Math.abs(q.delta-h.delta)<.066))continue
  const raw=beats.flatMap(q=>[q,q.low]).filter(q=>q?.strength>.28&&Math.abs(q.t-e.t)<1.3)
  if(raw.length<4||!raw.some(q=>q.t<e.t)||!raw.some(q=>q.t>e.t)||
     raw.some(q=>Math.abs(q.t-e.t)<.165-1e-6))continue
  const poses=d.frames.filter(inside(e.t-.21,e.t+.21))
  if(poses.length<5||!between(poses,.14)||poses.some(f=>!f.anchor||f.conf<.41||f.tilt>32||!closeScale(f,poses[2])))continue
  const tracks=d.apparatus.filter(inside(e.t-.14,e.t+.14)).filter(q=>q.score>320)
  const p=tracks.find(q=>Math.abs(q.t-e.t)<.021&&q.by<-2&&Math.abs(q.bx)>.47&&q.dy<-.7)
  if(!p||![1,-1].every(dir=>tracks.some(q=>q.hand===p.hand&&(q.t-p.t)*dir>.065&&q.by-p.by>.29)))continue
  const crops=d.actionView.filter(inside(e.t-.11,e.t+.11))
  if(crops.length!==5||!between(crops,.055))continue
  const y=crops.map(c=>Math.min(0,...(c.spots||[]).filter(([u,v,q])=>
   Math.abs(u-p.bx*24)<10&&v< -28&&q>47).map(q=>q[1])))
  if(y.includes(0)||y[2]>-49||Math.abs(y[2]-p.by*24)>10||
   y[1]-y[2]<2||y[3]-y[2]<2||Math.min(y[0],y[4])-y[2]<8||y[1]>y[0]||y[3]>y[4])continue
  e.code='rhythm'
  e.metric='곤봉 정점 5장 / 가까운 음과 '+Math.min(...raw.map(q=>Math.abs(q.t-e.t))).toFixed(2)+'초 차이'
  e.why='팔을 올렸다가 내리는 사이 곤봉 끝이 가장 높았던 순간을 추적했습니다. 저음과 전체 음역의 강세, 주변 동작의 박자를 대조했습니다. 의도한 엇박인지 확인하세요.'
 }
}

// Count separate near-thigh and distal contours. A folded knee can
// disappear from the landmark set while the supporting foot stays put.
// Compare each scan line to its own background and reject printed bands.
const dist=(a,i,j)=>Math.abs(a[i]-a[j])+Math.abs(a[i+1]-a[j+1])+Math.abs(a[i+2]-a[j+2])
export function legBands(img){
 const res=[]
 for(const dir of [-1,1]){
  for(const [lo,hi] of [[10,23],[28,43]]){
   let weight=0,sy=0,n=0
   for(let u=lo;u<=hi;u++){
    let best=0,at=0,start
    for(let y=-19;y<=19;y++){
     const line=(y+72)*576,i=line+288+dir*u*4
     let count=0
     for(const x of [6,17,127,138])if(img[line+x*4+3]&&dist(img,i,line+x*4)>77)count++
     if(y<19&&img[i+3]&&count>=3){
      start??=y
     }else if(start!=null){
      const w=y-start,v=(start+y-1)/2
      if(w>=3&&w<=14&&Math.abs(v)<16&&w>best){best=w;at=v}
      start=undefined
     }
    }
    if(best){weight+=best;sy+=best*at;n++}
   }
   res.push(n,weight,weight?Math.round(sy/weight):0)
  }
 }
 return res
}
export function validBands(a){
 return Array.isArray(a)&&a.length===12&&a.every((v,i)=>Number.isInteger(v)&&
  (i%3===2?Math.abs(v)<=16:i%3===0?v>=0&&v<=(i%6===0?14:16):v>=a[i-1]*3&&v<=a[i-1]*14))
}

const inside=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const near=(e,a,z)=>(e.start??e.t)<=z&&(e.end??e.t)>=a
const median=g=>[...g].sort((x,y)=>x-y)[g.length>>1]
const range=g=>Math.max(...g)-Math.min(...g)
const span=g=>g.length?g.at(-1).t-g[0].t:0
const ground=f=>f.anchor&&f.anchor.y>f.hips.y+1.18*f.size&&Math.abs(f.anchor.x-f.hips.x)*f.ratio<.61*f.size
const freeAngle=f=>f.supportSide==='왼쪽'?f.rightBend:f.leftBend
const upright=f=>f.tilt<23&&f.conf>=.26&&ground(f)
const faults=/^(fall|step|support|drop[012]|dropEnd|dropOut|dropSpare|slide|sway|catch[123])$/
const located=(f,p)=>({t:f.t,x:p.x,y:p.y})
const grip=h=>({t:h.t,u:24*(h.bx-.6*h.dx),v:24*(h.by-.6*h.dy),h})
const chroma=p=>{
 const x=p[4]-.5*(p[5]+p[6]),y=.866*(p[5]-p[6])
 return Math.hypot(x,y)<62?null:Math.atan2(y,x)
}
const same=(a,b)=>a!=null&&b!=null&&Math.cos(a-b)>.91

// Track a change of hands around the raised leg. The hand must be
// underneath, not just the projected end of a shaft. This transfer is a
// technical element for a DB. By itself it is not a DA.
function underTransfer(d,g,rows,dir){
 const first=g[0],last=g.at(-1),start=first.t-.105,end=last.t+.059
 const track=(d.apparatus||[]).filter(inside(start,end)).filter(p=>p.score>=255&&
  !p.r&&Math.abs(Math.hypot(p.dx,p.dy)-1)<.12).map(grip)
  .filter(p=>p.u*dir>=5&&p.u*dir<=34)
 for(const a of track){
  if(!a.h.under||a.t<first.t-.001)continue
  const f=g.find(p=>Math.abs(p.t-a.t)<.114)
  if(!f||a.v-24*(f.leg.y-f.hips.y)/f.size<4)continue
  const b=track.find(p=>p.h.hand!==a.h.hand&&p.t-a.t>=.12&&p.t-a.t<.52&&p.v<a.v-8)
  if(!b)continue
  const path=track.filter(inside(a.t-.33,b.t+.11))
  if(new Set(path.map(p=>p.t)).size<4||!path.some(p=>p.h.score>420)||
    path.some((p,k)=>k&&p.t-path[k-1].t>.224))continue
  const seq=rows.filter(inside(a.t-.13,b.t+.13))
  const hand=(p,h)=>p.hands.some(q=>Math.hypot(q.u-h.u,q.v-h.v)<9)
  if(!seq.some(p=>Math.abs(p.t-a.t)<.063&&hand(p,a))||!seq.some(p=>Math.abs(p.t-b.t)<.08&&hand(p,b)))continue
  return {a,b,path,seq}
 }
}
// On a free rotation around a shin it is possible to resolve the cap
// crossing the leg while the handle turns through the opposite side.
// Verify the change of shaft direction on both sides of the leg. Never
// promote a hand-off or a single swipe to a paired small throw.
export function shinRotation(action,dir,db){
 const {a,b,path,seq}=action
 if(path.length<5||seq.length<6||span(seq)<.3||a.t<db.start||b.t>db.end)return
 const p=path.filter(q=>q.t<=b.t+.001)
 if(p.length<5||p[0].t<db.start-.001||p.some((v,i)=>i&&(v.t-p[i-1].t<.034||v.t-p[i-1].t>.16)))return
 const angles=[]
 for(let j=1;j<p.length;j++){
  const h=p[j-1].h,k=p[j].h
  const angle=Math.atan2(h.dx*k.dy-h.dy*k.dx,h.dx*k.dx+h.dy*k.dy)
  if(Math.abs(angle)>2.95)return
  angles.push(angle)
 }
 const sum=angles.reduce((a,b)=>a+b,0)
 if(Math.abs(sum)<Math.PI*2||angles.some(v=>v* Math.sign(sum)<-.25))return
 const q=seq.filter(inside(a.t-.13,b.t+.02))
 for(const row of q){
  for(const tip of row.spots||[]){
   const tint=chroma(tip)
   if(tint==null||tip[0]*dir<24||tip[1]>-12)continue
   const trail=[]
   for(const v of q){
    const z=(v.spots||[]).find(s=>s[0]*dir>20&&s[0]*dir<46&&s[1]<=-9&&s[2]>=60&&same(chroma(s),tint)&&
     (!trail.length||Math.hypot(trail.at(-1).s[0]-s[0],trail.at(-1).s[1]-s[1])<=13))
    if(z)trail.push({...v,s:z})
   }
   if(trail.length<5||span(trail)<.195||trail.some((v,i)=>i&&v.t-trail[i-1].t>.105)||
    !trail.some(v=>v.t<=a.t+.001&&v.hands.length&&v.hands.every(h=>h.v>=v.s[1]+11))||
    !trail.some(v=>Math.abs(v.t-b.t)<.1&&Math.hypot(v.s[0]-b.u,v.s[1]-b.v)<=20)||
    range(trail.map(v=>v.s[0]))<5||range(trail.map(v=>v.s[1]))<6)continue
   return {code:'daShin',t:a.t,x:a.h.x,y:a.h.y,start:a.t,end:b.t,dbAt:db.t,
    evidenceStatus:'confirmed',evidence:{base:'daShin',trajectoryVerified:true,baseVerified:true,
      samples:trail.length,criteria:['underLeg','validDB']},
    metric:'곤봉 끝 '+trail.length+'장 / 축 방향 변화 '+Math.round(Math.abs(sum)*180/Math.PI)+'°',
    why:'앞다리 아래에서 손을 놓은 뒤 곤봉의 축 방향이 한 바퀴 돌아오고 정강이 반대편에서 다시 잡았습니다. 회전 중 손 접촉을 확인하세요.'}
  }
 }
}
function ballTransfer(d,g,dir){
 const points=(d.balls||[]).filter(inside(g[0].t,g.at(-1).t)).filter(p=>p.quality>=19&&p.bx*dir>.18)
 if(points.length<5||span(points)<.25)return
 const a=points.find(p=>p.held&&p.under)
 if(!a)return
 const b=points.find(p=>p.held&&p.t>a.t+.12&&p.hand!==a.hand&&p.by<a.by-.35)
 if(!b)return
 const path=points.filter(inside(a.t,b.t))
 if(path.length<3||path.some((p,j)=>j&&(p.t-path[j-1].t>.155||Math.hypot(p.bx-path[j-1].bx,p.by-path[j-1].by)>.78)))return
 return {a,b,path}
}
export function forwardBalances(d,rows,events,table){
 const out=[]
 if(d.cycle==='2022'||!['곤봉','볼'].includes(d.type)||!rows.length)return out
 const sets=[]
 for(const f of d.frames){
  if(!(upright(f)&&f.leg&&f.reliable&&f.supportAngle>=136&&f.wide>=79&&f.wide<=141&&
    f.elevation>=-26&&freeAngle(f)>=108&&Math.abs(f.leg.x-f.hips.x)*f.ratio>.45*f.size))continue
  const dir=Math.sign(f.leg.x-f.hips.x)
  const last=sets.at(-1)
  if(!last||last.dir!==dir||f.supportSide!==last.g.at(-1).supportSide||f.t-last.g.at(-1).t>.215)sets.push({dir,g:[]})
  sets.at(-1).g.push(f)
 }
 for(const {dir,g} of sets){
  if(g.length<4||span(g)<.285||span(g)>4.2)continue
  const first=g[0],last=g.at(-1),f=g[g.length>>1],s=median(g.map(p=>p.size))
  if(g.some(p=>p.profileSide===-dir||Math.abs(p.size/s-1)>.32)||
    range(g.map(p=>p.anchor.x))*f.ratio>.64*s||range(g.map(p=>p.hips.y))>.58*s||
    g.filter(p=>p.supportAngle>=157).length<g.length*.6)continue
  const start=first.t,end=last.t
  const poses=d.frames.filter(inside(start,end))
  if(poses.some(p=>!upright(p))||events.some(e=>near(e,start-.15,end+.15)&&
     (table[e.code]?.[2]>0||faults.test(e.code)||e.code==='fouetteSpin')))continue
  const k=dir>0?6:0
  const fixed=rows.filter(inside(start,end)).filter(p=>p.bands&&p.bands[k]>=7&&p.bands[k+2]<=2&&
    p.bands[k+3]>=6&&p.bands[k+4]>=32&&p.bands[k+5]<6)
  if(fixed.length<5||span(fixed)<.19||fixed.some((p,i)=>i&&p.t-fixed[i-1].t>.158))continue
  const bend=median(g.map(freeAngle)),straight=bend>=160&&g.filter(p=>freeAngle(p)>=158).length>=3
  if(!straight&&(bend<124||bend>159||g.filter(p=>Math.abs(freeAngle(p)-150)<=21).length<3))continue
  const trace=d.type==='곤봉'?underTransfer(d,g,rows,dir):ballTransfer(d,g,dir)
  const pose=located(f,f.leg)
  const metric='지지발 '+g.length+'장 / 다리 윤곽 '+fixed.length+'장 / 무릎 '+Math.round(bend)+'°'
  if(!trace){
   if(span(fixed)>=.36&&!events.some(e=>near(e,start,end)&&e.code==='levelReview'))
    out.push({...pose,start,end,code:'levelReview',metric,why:'한쪽 발을 딛고 앞다리를 들었습니다. 고정 중에 연결된 수구 기술을 확인하지 못해 보류했습니다.'})
   continue
  }
  const db={...pose,code:straight?'forwardStraight':'forwardBent',start,end,metric,
   why:'지지발을 딛고 허벅지를 수평 이상으로 유지했습니다. 다리 아래에서 수구가 반대 손으로 이동했습니다. 발꿈치와 무릎 각도를 확인하세요.'}
  out.push(db)
  if(d.type==='곤봉'){
   const da=shinRotation(trace,dir,db)
   if(da)out.push(da)
  }
  // A clipped stance is not evidence of a short hold. Bound it with
  // measured, non-horizontal legs on both sides of the fixed section.
  const down=p=>p.tilt<34&&p.anchor&&p.wide<74&&p.elevation<-21&&p.conf>=.3&&Math.abs(p.size/s-1)<.33
  const before=d.frames.findLast(p=>p.t<start&&start-p.t<.41&&down(p))
  const after=d.frames.find(p=>p.t>end&&p.t-end<.41&&down(p))
  if(before&&after&&after.t-before.t<.999&&!events.some(e=>e.code==='brief'&&near(e,start-.2,end+.2)))
   out.push({...pose,code:'brief',start,end,metric:'진입 전부터 해제까지 '+(after.t-before.t).toFixed(2)+'초',
    why:'들기 전과 내린 뒤의 자세까지 포함해 1초에 못 미쳤습니다. 고정 시간과 지지발을 확인하세요.'})
 }
 return out
}

import {legBands,validBands} from './basics.mjs?v=261220e'
import {jersey,validJersey} from './air-turns.mjs?v=261220e'
import {armRays,chestReturn,reboundArcs,flightBalance,dorsalRebounds} from './return-arc.mjs?v=261220e'
import {columnProfile,validColumn,columnTurns} from './columns.mjs?v=261220e'
import {leapThrough,rimGeometry,validRimGeometry,groundedHoop} from './continuity.mjs?v=261220e'
import {upperContrast,contourProfile,validProfile,validAngles,supportedReturn,turnDuring,liftedPass} from './phases.mjs?v=261220e'
import {trappedBall} from './reception.mjs?v=261220e'
import {calfProfile,validCalf,crossSection,validCross} from './kinematics.mjs?v=261220e'
import {highPaths} from './apparatus-view.mjs?v=261220e'
// Measure a square spanning six torso lengths, stabilised for zoom. Do not
// infer contact from an interpolated hand or carry a track over a cut.
const mid=list=>[...list].sort((a,b)=>a-b)[list.length>>1]
const within=(a,b)=>q=>q.t>=a-1e-6&&q.t<=b+1e-6
const length=g=>g.length?g.at(-1).t-g[0].t:0
const dist=(a,b,r)=>Math.hypot((a.x-b.x)*r,a.y-b.y)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const fix=n=>Math.round(n*1e6)/1e6
export function actionWindows(frames,type,duration){
 const plan=[]
 if(!['볼','리본','후프','곤봉'].includes(type)||!frames.length)return plan
 let i=0
 for(let k=0;k<duration*20-.1;k++){
  const t=k/20
  while(i<frames.length-1&&frames[i+1].t<=t+1e-6)i++
  const a=frames[i],b=frames[i+1]||a
  const f=t-a.t<b.t-t?a:b
  if(Math.abs(f.t-t)>.125||f.conf<.215||f.size<.019||f.size>.35)continue
  const context=frames.slice(Math.max(0,i-12),i+13).filter(within(t-.36,t+.36))
   .filter(q=>Math.abs(q.size/f.size-1)<.72&&dist(q.hips,f.hips,f.ratio)<1.8*f.size)
  if(context.length<3)continue
  const s=mid(context.map(g=>g.size))
  if(s<.026||s>.32)continue
  const part=a!==b&&t>a.t&&t<b.t&&b.t-a.t<=.17&&dist(a.hips,b.hips,f.ratio)<.94*s&&
    Math.abs(b.size/a.size-1)<.34?(t-a.t)/(b.t-a.t):f===a?0:1
  const x=fix(a.hips.x+(b.hips.x-a.hips.x)*part),y=fix(a.hips.y+(b.hips.y-a.hips.y)*part)
  if(x>=0&&x<=1&&y>=0&&y<=1)plan.push({t,x,y,s:fix(s),ratio:f.ratio})
 }
 return plan
}
export function actionCrop(){
 const c=document.createElement('canvas')
 c.width=c.height=144
 const ctx=c.getContext('2d',{willReadFrequently:true})
 return (image,p)=>{
  const h=image.height,w=image.width,u=h*p.s*3
  ctx.clearRect(0,0,144,144)
  ctx.drawImage(image,p.x*w-u,p.y*h-u,2*u,2*u,0,0,144,144)
  return ctx.getImageData(0,0,144,144).data
 }
}
// A 19 cm ball is roughly .35-.5 shoulder-to-hip lengths across. Compare
// radial samples to reject lines, flat colour and incomplete circles. Keep
// several candidates until we know which colours actually follow the athlete.
const discRays=[3.8,5,6.5].map(r=>Array.from({length:16},(_,i)=>{
 const at=k=>4*(Math.round(Math.cos(i*Math.PI/8)*r*k)+144*Math.round(Math.sin(i*Math.PI/8)*r*k))
 return [at(.51),at(.86),at(1.28)]
}))
function disks(img){
 const found=[]
 for(let y=10;y<134;y+=2)for(let x=10;x<134;x+=2){
  const j=(144*y+x)*4,R=img[j],G=img[j+1],B=img[j+2]
  if(img[j+3]===0||Math.max(R,G,B)<74)continue
  const mx=Math.max(R,G,B),mn=Math.min(R,G,B)
  if(mx-mn<30&&mx<156)continue
  let best=0,radius
  for(let k=0;k<discRays.length;k++){
   let total=0,good=0,bad=0,r=0,g=0,b=0
   for(const [a,m,o] of discRays[k]){
    const l=j+a,n=j+o,u=j+m
    const d=Math.max(Math.abs(img[l]-img[n]),Math.abs(img[l+1]-img[n+1]),Math.abs(img[l+2]-img[n+2]))
    const e=Math.max(Math.abs(img[u]-img[n]),Math.abs(img[u+1]-img[n+1]),Math.abs(img[u+2]-img[n+2]))
    const cost=Math.abs(R-img[l])+Math.abs(G-img[l+1])+Math.abs(B-img[l+2])
    if(d>38&&e>22&&cost<215)good++
    else if(++bad>5)break
    total+=Math.min(125,.55*d+.45*e)-.22*cost
    r+=img[l];g+=img[l+1];b+=img[l+2]
   }
   if(bad>5||total<380)continue
   const quality=Math.round(total/26+good*2)
   if(quality>best){best=quality;radius=[4,5,6][k]}
  }
  if(best>44)found.push([x-72,y-72,radius,best,R,G,B])
 }
 const out=[]
 for(const a of found.sort((a,b)=>b[3]-a[3])){
  if(out.some(b=>(a[0]-b[0])**2+(a[1]-b[1])**2<90))continue
  out.push(a)
  if(out.length===7)break
 }
 return out
}
export function measureCrop(img,p,type){
 const row={t:p.t,x:p.x,y:p.y,s:p.s,cross:crossSection(img),profile:contourProfile(img,type),column:columnProfile(img)}
 row.calf=calfProfile(img,row)
 row.bands=legBands(img)
 if(type==='후프'){row.rim=rimGeometry(img);row.upper=upperContrast(img)}
 if(type==='곤봉'||type==='볼'){const v=jersey(img);if(v)row.jersey=v}
 if(type==='볼'){
  row.reflect=reflections(img)
  row.braced=bracedArms(img)
  const mat=matArms(img)
  if(mat[0]||mat[3])row.mat=mat
  row.disks=disks(img)
  row.glints=glints(img)
  const rays=armRays(img,row.disks)
  if(rays.length)row.arms=rays
 }
 else row.strips=strips(img,type)
 if(type==='곤봉'){row.tips=tips(img);row.spots=spots(img)}
 return row
}
// A narrow object has matching contrast on BOTH sides. A long one-sided
// boundary (floor or backdrop) is a poor match. Keep only the endpoints
// and directions of the strongest segments, not any part of the image.
const ridgeAxes=[3,432,290,286]
function strokes(rgb){
 const a=new Uint8Array(144*144)
 for(let i=144*4+4;i<144*140-4;i++){
  if(!(rgb[i*4+3]))continue
  let v=0
  for(let j=4*i;j<4*i+3;j++){
   const h=rgb[j]
   for(let k=0;k<4;k++){
    const d=4*ridgeAxes[k],b=h-rgb[j+d],c=h-rgb[j-d]
    if(b*c>0){
     const m=Math.min(Math.abs(b),Math.abs(c))
     if(m>v)v=m
    }
   }
  }
  if(v>=17)a[i]=v
 }
 return a
}
const slopes=Array.from({length:18},(_,j)=>{
 const u=Math.cos(Math.PI*j/18),v=Math.sin(Math.PI*j/18)
 return Array.from({length:23},(_,k)=>Math.round((k-11)*u)+144*Math.round((k-11)*v))
})
function clubLines(a,img){
 const segments=[]
 for(let y=16;y<128;y+=2)for(let x=16;x<128;x+=2){
  const i=y*144+x
  if(a[i]<23)continue
  let best=0,line
  for(let j=0;j<18;j++){
   const ray=slopes[j]
   let n=0,w=0,l=0,r=0
   for(let k=0;k<23;k++){
    const v=a[i+ray[k]]
    if(v>=18){n++;w+=Math.min(140,v);if(k<6)l++;if(k>16)r++}
   }
   if(n<14||!l||!r)continue
   const score=Math.round(w/23+3*n)
   if(score>best){best=score;line=[x-72,y-72,j,score]}
  }
  if(best>79)segments.push(line)
 }
 const kept=[]
 for(const l of segments.sort((x,y)=>y[3]-x[3])){
  const x=l[0],y=l[1]
  if(kept.some(q=>(x-q[0])**2+(y-q[1])**2<135))continue
  const j=4*((y+72)*144+x+72)
  kept.push([...l,img[j],img[j+1],img[j+2]])
  if(kept.length===14)break
 }
 return kept
}
function strips(img,type){
 const a=strokes(img)
 if(type==='곤봉')return clubLines(a,img)
 const rows=[]
 // Orthogonal cuts through the athlete's projected working area. Reject
 // single pixels and wide clusters. Each coordinate is 1/24 torso length.
 for(const sign of [-1,1])for(const vertical of [false,true]){
  const row=[]
  for(let k=0;k<11;k++){
   const d=12+5*k
   let n=0,total=0,last=-10
   const group=[]
   for(let v=-50;v<=54;v++){
    const x=72+sign*(vertical?d:v),y=72+(vertical?v:d-25),j=144*y+x
    const u=a[j]
    if(u<20||a[j-1]+a[j+1]+a[j+144]+a[j-144]<49)continue
    if(v-last>3){
     if(n&&n<=7&&total>=55)group.push(last-Math.floor(n/2))
     n=total=0
    }
    last=v;n++;total+=u
   }
   if(n&&n<=7&&total>=55)group.push(last-Math.floor(n/2))
   row.push(group.slice(0,12))
  }
  rows.push(row)
 }
 return rows
}
// Preserve a low-contrast white highlight when the lower half of a sphere
// is lost on a pale carpet. This cue alone is never proof of a roll.
function glints(img){
 const list=[]
 for(let y=11;y<=133;y+=2)for(let x=11;x<=133;x+=2){
  const i=4*(y*144+x)
  const lo=Math.min(img[i],img[i+1],img[i+2]),hi=Math.max(img[i],img[i+1],img[i+2])
  if(lo<176||hi-lo>48||img[i+3]<250)continue
  let light=0,dark=0,total=0,below=0
  for(const [a,,b] of discRays[1]){
   light+=img[i+a+1]
   const v=img[i+b+1]
   if(v<img[i+1]-32)dark++
   if(b>400&&v<img[i+1]-34)below++
   total+=v
  }
  if(!below||dark<4||light<2690||light-total<178)continue
  list.push([x-72,y-72,Math.round((lo+hi)*.5+(light-total)/42+below)])
 }
 const kept=[]
 for(const item of list.sort((a,b)=>b[2]-a[2])){
  if(kept.some(b=>(item[0]-b[0])**2+(item[1]-b[1])**2<81))continue
  kept.push(item)
  if(kept.length===12)break
 }
 return kept
}
const chunks=(points,dt)=>{
 const group=[]
 for(const p of points){
  const next=group.at(-1),q=next?.at(-1)
  if(!q||p.t-q.t>dt+.00001||q.s&&p.s&&(p.s/q.s>1.55||p.s/q.s<.64||dist(p,q,p.ratio)>1.38*p.s))group.push([])
  group.at(-1).push(p)
 }
 return group
}
const range=a=>a.length?Math.max(...a)-Math.min(...a):0
const span=g=>({start:g[0].t,end:g.at(-1).t})
export function synchronise(d){
 let i=0
 return d.actionView.map(p=>{
  while(i<d.frames.length-1&&Math.abs(p.t-d.frames[i+1].t)<Math.abs(p.t-d.frames[i].t))i++
  const f=d.frames[i],ratio=f.ratio
  if(Math.abs(p.t-f.t)>.126||Math.abs(f.size/p.s-1)>.75||dist(f.hips,p,ratio)>1.2*p.s)return
  const projection=q=>({u:24*(q.x-p.x)*ratio/p.s,v:24*(q.y-p.y)/p.s})
  const shoulder=projection(f.shoulders)
  return {...p,f,ratio,shoulder,hands:(f.wrists||[]).map(projection)}
 }).filter(Boolean)
}
const near=(a,b,r=0)=>a.start<=b.end+r&&b.start<=a.end+r
const pos=(q,u=0,v=0)=>({t:q.t,x:clamp(q.x+u*q.s/24/q.ratio,0,1),y:clamp(q.y+v*q.s/24,0,1)})
const body=(e,rules)=>rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구'&&e.code!=='risk'
const step=(e,rules)=>rules[e.code]?.[2]>0&&rules[e.code][0]==='수구'
const icon=n=>n.toFixed(2)+'초'
const stable=(g,ratio)=>range(g.map(p=>p.x))*ratio<mid(g.map(p=>p.s))*1.2
function hue([,,,,r,g,b],threshold=47){
 const x=r-.5*(g+b),y=.866*(g-b)
 if(x*x+y*y<threshold*threshold)return
 return Math.round(Math.atan2(y,x)*12/Math.PI+24)%24
}
const similar=(a,b)=>a!=null&&b!=null&&Math.min(Math.abs(a-b),24-Math.abs(a-b))<=1
// Follow the equipment that actually travels with the gymnast. In particular
// a reserve ball next to a boundary is not a release from a hand.
function principalColour(rows){
 const hist=Array(24).fill(0)
 for(const p of rows){
  for(const q of p.disks){
   const [u,v,,w]=q,k=hue(q)
   if(k==null||w<61||Math.abs(u)>56||v< -52||v>26)continue
   const near=p.hands.some(h=>Math.hypot(h.u-u,h.v-v)<11)
   hist[k]+=(near?6:1)*(w-54)**1.5
  }
 }
 const k=hist.indexOf(Math.max(...hist))
 return hist[k]>850?k:null
}
export function coloured(rows){
 const key=principalColour(rows)
 if(key==null)return []
 return rows.flatMap(p=>{
  const q=p.disks.find(a=>similar(hue(a),key)&&a[3]>=55)
  return q?[{...p,u:q[0],v:q[1],quality:q[3],hue:hue(q)}]:[]
 })
}
function rollingBall(rows){
 const out=[],track=coloured(rows)
 function roll(g,peak,metric,why,criteria=['outsideVisualField','withoutHands']){
  if(out.some(e=>near(e,span(g),.6)))return
  out.push({...span(g),code:'daRoll',criteria,samples:g.length,...pos(peak,peak.u,peak.v),radius:peak.s*.21,metric,why})
 }
 // Transition from the back of the raised leg to hip and shoulder. The
 // ball must continue across the back after separation from the hand.
 for(const g of chunks(track.filter(p=>p.f.tilt>=55&&p.f.tilt<=134&&Math.abs(p.shoulder.u)>11&&
   p.v<1&&p.v>=-32&&Math.abs(p.u)<=37&&p.hands.every(h=>Math.hypot(h.u-p.u,h.v-p.v)>8)),.16)){
  if(g.length<7||length(g)<.38||length(g)>1.72||!g.some(p=>p.f.height>.15)||!g.some(p=>p.f.tilt>=85))continue
  const sign=Math.sign(g[0].shoulder.u)
  if(g.some(p=>p.shoulder.u*sign<10))continue
  const u=g.map(p=>p.u*sign)
  const first=u.findIndex((x,k)=>x<=-8&&g[k].v< -5)
  const last=u.findIndex((x,k)=>k>=first+4&&x>=15&&g[k].v<=g[k].shoulder.v+1)
  if(first<0||last<0)continue
  const path=g.slice(first,last+1)
  if(length(path)<.33||!path.some(p=>Math.abs(p.u)<=5)||!path.some(p=>p.quality>=71)||
   path.some((p,i)=>i&&((p.u-path[i-1].u)*sign< -6||Math.hypot(p.u-path[i-1].u,p.v-path[i-1].v)>17))||
   Math.hypot(u[last]-u[first],g[first].v-g[last].v)<29)continue
  roll(path,path.at(-1),'다리에서 등으로 / 시야 밖 / 손 미사용',
   '들어 올린 다리에서 골반을 지나 어깨 쪽으로 볼이 이동했습니다. 손이 닿는지와 두 부위를 따라 구르는 구간을 확인하세요.')
 }
 // Arms -> back of the neck -> opposite arm while turning. Demand a
 // front/back/front cycle, lateral approach, centre dwell and exit.
 const across=track.filter(p=>p.f.tilt<31&&p.v<=-19&&p.v>=-47&&Math.abs(p.u)<=58)
 for(const g of chunks(across,.205)){
  if(g.length<15||length(g)<.95)continue
  for(let i=0;i<g.length-10;i++){
   const a=g[i],sign=Math.sign(a.u)
   if(Math.abs(a.u)<28||Math.abs(a.f.facing)<.22)continue
   const path=g.slice(i).filter(p=>p.t<=a.t+2.05)
   const b=path.findIndex(p=>p.t>a.t+.94&&p.u*sign<=-18&&Math.sign(p.f.facing)===Math.sign(a.f.facing)&&Math.abs(p.f.facing)>.2)
   if(b<12)continue
   const motion=path.slice(0,b+1)
   const centre=motion.filter(p=>Math.abs(p.u)<=11&&p.v>-43&&p.v<=-21)
   if(centre.length<6||length(centre)<.29||!motion.some(p=>p.f.facing*a.f.facing<-.075)||
     !motion.some(p=>Math.abs(p.u)>17&&Math.abs(p.u)<27)||
     motion.some((p,k)=>k&&Math.abs(p.v-motion[k-1].v)>15)||
     centre.filter(p=>p.hands.some(h=>Math.hypot(h.u-p.u,h.v-p.v)<9)).length>1||
     motion.filter(p=>p.quality>=70).length<6)continue
   const peak=centre[centre.length>>1]
   roll(motion,peak,'팔과 어깨 구르기 / 시야 밖 / 한 바퀴',
    '양팔 사이로 볼이 이동하면서 목 뒤 높이를 지났고 어깨 방향이 돌아왔습니다. 가려진 구간의 손 접촉과 회전 완성을 확인하세요.',['outsideVisualField','rotation360'])
   break
  }
 }
 // In a prone position a pale apparatus can merge into the mat. Link a
 // round white start to highlights running down the outstretched arms to
 // the back. A static logo or white mat alone cannot start the track.
 for(const group of chunks(rows.filter(p=>p.f.tilt>42&&p.f.tilt<116&&Math.abs(p.shoulder.u)>12&&
   p.f.leg&&Math.abs(p.f.leg.y-p.y)<p.s*.55&&Math.abs(p.f.leg.x-p.x)*p.ratio>p.s*.22),.16)){
  if(length(group)<.64||group.length<12||group.filter(p=>Math.abs(p.f.leg.x-p.x)*p.ratio>p.s*.7).length<9)continue
  for(let j=0;j+10<group.length;j++){
   const a=group[j],dir=Math.sign(a.shoulder.u)
   const disk=a.disks.find(([u,v,r,w,R,G,B])=>u*dir>28&&v< -29&&w>=55&&Math.min(R,G,B)>170&&Math.max(R,G,B)-Math.min(R,G,B)<47)
   if(!disk)continue
   const path=[{...a,u:disk[0],v:disk[1]}]
   for(const p of group.slice(j+1)){
    const last=path.at(-1)
    if(p.t-last.t>.151||p.t-a.t>1.45||p.shoulder.u*dir<10)break
    const hit=p.glints.filter(([u,v,w])=>w>=229&&v< -9&&u*dir>=-3&&
      v>last.v-6&&u*dir<=last.u*dir+5&&Math.hypot(u-last.u,v-last.v)<=11&&
      Math.abs(u*dir+v)<13).sort((a,b)=>b[2]-a[2])[0]
    if(hit)path.push({...p,u:hit[0],v:hit[1]})
    if(path.length>=11&&Math.abs(path.at(-1).u)<=5)break
   }
   const last=path.at(-1)
   if(length(path)<.57||path.length<11||last.u*dir>5||last.v< -16||path[0].v>last.v-20||
    !path.some(p=>p.u*dir>15&&p.u*dir<24&&p.v> -30)||path.filter(p=>p.f.tilt>62).length<6||
    !stable(path,a.ratio))continue
   roll(path,last,'팔에서 등으로 / 바닥 자세 / 시야 밖',
    '바닥에 누운 자세에서 밝은 볼의 윤곽과 반사점이 팔에서 어깨를 거쳐 등까지 이어졌습니다. 바닥 지지와 진행 방향을 확인하세요.',['floorPosition','outsideVisualField'])
   break
  }
 }
 return out
}
export function actionEvents(d,events,rules){
 if(d.cycle==='2022'||!d.actionView?.length||!d.frames?.length)return []
 const rows=synchronise(d),out=[]
 const balance=d.type==="볼"&&d.objectView?.sky?.length?flightBalance(d,rows,highPaths(d.objectView.sky,d.w/d.h),events,rules):[]
 const potential=d.type==='볼'?[...balance,...ballBalances(d,rows,[...events,...balance],rules),...rollingBall(rows),...recliningRolls(rows),...dorsalRolls(rows),...columnTurns(rows,coloured(rows),events,rules)]:d.type==='후프'?[...rimRolls(rows,events,rules,d.apparatus||[]),...groundedHoop(rows)]:d.type==='리본'&&d.ribbon?ribbons(d,rows,events,rules):d.type==='곤봉'?[...doubleClubs(d,rows,events,rules),...acrobaticClubs(d,rows,events),...splitCatches(d,rows,events,rules),...underThigh(d,rows,events,rules),...floorClubs(rows)]:[]
 for(const e of potential){
  if([...events,...out].some(b=>(b.code==='risk'||step(b,rules)||['support','fall','handReview','catch2','catch3'].includes(b.code)||/^drop/.test(b.code))&&near(e,{start:b.start??b.t,end:b.end??b.t},.1)))continue
  if(!step(e,rules)){out.push(e);continue}
  const {samples,criteria,...item}=e
  if(!criteria||!(samples>=2)||criteria.includes('validDB')&&!Number.isFinite(item.dbAt))continue
  out.push({...item,evidenceStatus:'confirmed',
   evidence:{base:item.code,baseVerified:true,trajectoryVerified:true,samples,criteria}})
 }
 return out
}
// Profile views of a split. Keep the actual high leg and the support-foot
// evidence separate, as a limb swap can hide one of them for a few frames.
function shapes(rows){
 const list=[]
 for(const sign of [-1,1]){
  const profile=rows.filter(p=>p.f.conf>=.29&&p.f.tilt>=36&&p.f.tilt<=144&&p.shoulder.u*sign>10&&
   p.f.height>.21&&(p.f.wide>=136||p.f.height>.65))
  for(const section of chunks(profile,.235)){
   if(section.length<5||length(section)<.245||length(section)>1.8)continue
   const split=section.filter(p=>p.f.wide>=149&&p.f.height>=.3)
   const foot=section.filter(p=>p.f.anchor?.y-p.y>1.38*p.s&&p.f.anchor.y-p.y<3.25*p.s&&p.f.supportAngle>=144)
   const fixed=foot.map(p=>p.f.anchor.x),s=mid(section.map(p=>p.s)),ratio=section[0].ratio
   if(split.length<3||length(split)<.19||foot.length<2||range(fixed)*ratio>.58*s||
     !stable(section,ratio)||!section.some(p=>p.f.tilt>=64)||!split.some(p=>p.f.wide>=155)||
     !split.some(p=>p.f.supportAngle>=153)||section.some(p=>Math.abs(p.s/s-1)>.54))continue
   const peak=split.reduce((a,b)=>a.f.wide>b.f.wide?a:b)
   const high=section.filter(p=>p.hands.some(h=>h.v< -32&&Math.abs(h.u)<16))
   list.push({g:section,sign,peak,angle:peak.f.wide,held:high.length>=2,foot,...span(section)})
  }
 }
 return list.sort((a,b)=>a.start-b.start)
}
function newBalance(shape,code,skill){
 const {g,peak,angle,start,end}=shape
 return {...pos(peak),code,start,end,metric:'지지발 '+shape.foot.length+'장 / 벌림 '+Math.round(angle)+'° / '+icon(length(g)),
  why:'한쪽 다리를 올린 채 상체를 기울이고 '+skill+' 동작이 이어졌습니다. 촬영 각도와 손 보조, 발꿈치 위치를 확인하세요.'}
}
function owner(scene,events,rules){
 return events.find(e=>body(e,rules)&&near(scene,e,.05))
}
function eligible(scene,events){
 return !events.some(e=>['handReview','fall','support','step','catch2','catch3','risk'].includes(e.code)&&
  near(scene,{start:e.start??e.t,end:e.end??e.t},.1))
}
// Recover a split only when the apparatus action overlaps the held shape.
// Never derive a separate DA from the same evidence alone.
function ballBalances(d,rows,events,rules){
 const out=[],track=coloured(rows)
 for(const shape of shapes(rows)){
  if(!eligible(shape,events)||owner(shape,[...events,...out],rules)||shape.angle<165)continue
  const {g,start,end,sign}=shape
  const tilted=g.filter(p=>p.f.tilt>=65&&p.f.tilt<=95&&p.f.wide>=154)
  if(tilted.length<4||length(tilted)<.195||shape.foot.length<3)continue
  const prior=events.find(e=>['sideReview','inclineReview'].includes(e.code)&&near(shape,e))
  if(!prior)continue
  // A loose circle on the mat does not move through shoulder level.
  // Check both the coloured disk and an independent hand contact.
  const flight=track.filter(within(start,end)).filter(p=>p.v< -18&&p.v>=-52&&
   Math.abs(p.u)<=28&&p.quality>=69)
  const holds=(d.balls||[]).filter(within(start-.16,end+.16)).filter(p=>p.held&&p.quality>21&&p.gap<.4)
  const lifted=chunks(flight,.112).some(chain=>chain.length>=6&&length(chain)>=.246&&
   chain.some(p=>p.v< -37&&p.quality>=79)&&range(chain.map(p=>p.u))>=10&&
   range(chain.map(p=>p.v))>=11&&chain.every((p,j)=>!j||Math.hypot(p.u-chain[j-1].u,p.v-chain[j-1].v)<13)&&
   chain.some(p=>p.hands.some(h=>Math.hypot(h.u-p.u,h.v-p.v)<12)||
     holds.some(h=>Math.abs(h.t-p.t)<.105&&dist(h,pos(p,p.u,p.v),p.ratio)<.4*p.s)))
  if(prior.code==='sideReview'&&lifted){
   out.push(newBalance(shape,'sideHold','볼 이동과 손 접촉'))
   continue
  }
  // Pale ball bounce: look for a continuous specular path towards the
  // support foot, its reversal, and a hand closing near the rising ball.
  if(!shape.held||!holds.length||prior.code!=='inclineReview')continue
  const spec=rows.filter(within(start-.1,end)).flatMap(p=>{
   const q=p.glints.filter(([u,v,w])=>u*sign>=12&&u*sign<42&&v>16&&w>=243).sort((a,b)=>b[2]-a[2])[0]
   return q?[{...p,u:q[0],v:q[1]}]:[]
  })
  for(const path of chunks(spec,.11)){
   if(path.length<6||length(path)<.245||range(path.map(p=>p.u))>13)continue
   const lo=path.reduce((a,b)=>a.v>b.v?a:b)
   if(lo.v<43||lo.v-path[0].v<14||lo.v-path.at(-1).v<14||
    !path.some(p=>p.t>lo.t&&p.hands.some(h=>Math.hypot(h.u-p.u,h.v-p.v)<11))||
    path.some((p,j)=>j&&((p.v-path[j-1].v)*(p.t<=lo.t?1:-1)<-3||Math.abs(p.v-path[j-1].v)>17)))continue
   out.push(newBalance(shape,'backHeld','볼 바운드와 회수'))
   break
  }
 }
 return out
}
function rimRolls(rows,events,rules,apparatus){
 const out=[]
 for(const shape of shapes(rows)){
  const {g,sign}=shape
  if(!eligible(shape,events)||length(g)<.35||g.length<7||!g.some(p=>p.f.tilt>82))continue
  // Measure displacement of the upper arc from the arm, across the
  // shoulders and towards the back. A hoop fixed to one arm cannot pass.
  const arc=[]
  for(const p of g){
   const u=[]
   for(const k of [1,3])p.strips[k].forEach((list,i)=>{
    for(const y of list)if(y<=-2)u.push(sign*(k-2)*(12+5*i))
   })
   if(u.length<3||u.length>24)continue
   arc.push({...p,c:u.reduce((a,b)=>a+b,0)/u.length,n:u.length})
  }
  if(arc.length<7||length(arc)<.32||!g.some(p=>p.hands.some(h=>Math.abs(h.u)>32)))continue
  const path=arc.map(p=>p.c)
  const leading=arc.filter(p=>p.c>13&&p.n>=4)
  const rear=arc.filter(p=>p.c<10)
  if(leading.length<3||rear.length<2||!arc.some(p=>p.c>19)||
    range(path)<27||!leading.some(p=>rear.some(q=>q.t-p.t>=.14&&q.t-p.t<=.74&&p.c-q.c>=23))||
    !g.some(p=>p.f.tilt>92)||!arc.some(p=>p.n>=7))continue
  let db=owner(shape,[...events,...out],rules)
  if(!db){
   if(!g.some(p=>p.f.height>1.05)||!g.some(p=>p.f.tilt>=105)||!g.some(p=>p.f.tilt<=78))continue
   // The arm extends over the shoulder during a lateral lean.
   // Do not label an extended side shape as a second deep front.
   const lateral=g.filter(p=>p.hands.some(h=>h.u*sign>34&&h.v< -13)).length>=4&&
     g.filter(p=>Math.abs((p.f.leg.x-p.x)*p.ratio)>p.s*.28).length>=3
   db=newBalance(shape,lateral?'sideHold':'deepFront','후프 구르기')
   out.push(db)
  }
  if(!['sideHold','sideHelp','backFree','frontFree','deepFront','frontHeld'].includes(db.code))continue
  const a=arc.filter(within(db.start,db.end))
  if(a.length<6||length(a)<.29||range(a.map(p=>p.c))<26)continue
  // The visible upper arc changes sides as the hoop tips over the
  // hand. Use the tracked centre to distinguish an ascent from a return.
  const sweep=apparatus.filter(within(shape.start-.52,shape.end)).filter(p=>p.r)
  const low=sweep.find(p=>p.inside>0&&p.by>.25&&Math.abs(p.bx)<1.1&&p.t<shape.start)
  const back=low&&sweep.find(p=>p.inside>=2&&Math.abs(p.bx)<.9&&p.by<-.58&&
   p.t>=shape.start&&p.t<=shape.start+.2)
  const hand=back&&sweep.find(p=>p.bx*sign>1.55&&p.by< -1&&p.hands>0&&p.t>back.t+.2&&p.t<=shape.end)
  if(hand){
   const ascent=a.filter(within(back.t,hand.t))
   if(ascent.length>=5&&length(ascent)>=.24){
    out.push({...span(ascent),t:hand.t,x:hand.x,y:hand.y,code:'daRoll',dbAt:db.t,radius:hand.r,
     samples:ascent.length,criteria:['validDB','outsideVisualField'],
     metric:'후프 등에서 팔로 / 신체난도 / 시야 밖',
     why:'골반 높이에서 출발한 테두리가 등 뒤를 지나 뻗은 팔 쪽으로 이동했습니다. 두 부위 접촉과 구르기의 연속성을 확인하세요.'})
   }
   continue
  }
  const peak=a.reduce((p,q)=>Math.abs(p.c)<Math.abs(q.c)?p:q)
  out.push({...pos(peak,peak.c*sign,-20),...span(a),code:'daRoll',dbAt:db.t,radius:peak.s,
   criteria:['validDB','outsideVisualField'],samples:a.length,
   metric:'후프 테두리 '+a.length+'장 / 신체난도 / 시야 밖',
   why:'스플릿을 고정한 동안 후프 테두리가 뻗은 팔에서 어깨 뒤로 이동했습니다. 두 신체 부위 위를 끊기지 않고 굴렀는지 확인하세요.'})
 }
 return out
}
function folds(p,sign){
 const bins=p.strips[sign>0?3:1]
 const cuts=bins.map(r=>r.filter(v=>v>=-10&&v<=53))
 const ridge=cuts.map(a=>a.length>=2&&range(a)>=8?a.length:0)
 const across=p.strips[sign>0?2:0].slice(2).map(r=>r.filter(v=>v>=7).length)
 const runs=cuts.flat().filter(v=>v>=6)
 return {n:ridge.filter(Boolean).length,peak:Math.max(...ridge,...across),
  extent:range(runs),mean:runs.length?runs.reduce((a,b)=>a+b,0)/runs.length:0,
  lower:runs.length,inner:cuts.slice(0,5).flat().length}
}
function ribbons(d,rows,events,rules){
 const out=[]
 for(const shape of shapes(rows)){
  const {g,sign}=shape
  if(!eligible(shape,events)||length(g)<.28||shape.angle<160)continue
  let db=owner(shape,[...events,...out],rules)
  if(db&& !['sideHold','frontHeld','frontFree','backFree','sideHelp','deepFront'].includes(db.code))continue
  const points=d.ribbon.filter(within(shape.start-.081,shape.end+.081))
  const torn=points.filter(p=>p.rings>=3&&p.peak>=3)
  if(torn.length<1||!torn.some(p=>p.rings>=6))continue
  const back=g.map(p=>({...p,...folds(p,-sign)}))
  const front=g.map(p=>({...p,...folds(p,sign)}))
  const strongest=x=>x.filter(p=>p.peak>=3&&p.lower>=4&&p.extent>11)
  // Distinguish a forward fold with the stick behind the hip from
  // a backward bend where the stick is directed down behind the trunk.
  const grip=back.filter(p=>p.hands.some(h=>h.u*sign< -6&&h.v<12))
  const extended=g.filter(p=>p.f.tilt>96)
  const fold=extended.length>=3&&grip.length>=1&&back.filter(p=>p.n>=2).length>=3
  const low=g.filter(p=>p.f.tilt>=55&&p.f.wrist&&p.f.wrist.y<p.y-.44*p.s&&p.hands.every(h=>h.v< -11))
  const both=points.filter(p=>p.repeat>=2&&p.rings>=4)
  const compact=both.length>=2&&g.filter(p=>p.hands.some(h=>h.v< -16&&h.u*sign>4)).length>=2
  const a=strongest(back),b=strongest(front)
  const axis=fold||a.length>b.length?-sign:sign
  const series=axis===sign?front:back
  const coils=series.filter(p=>p.peak>=3&&p.n>=1&&p.lower>=4&&p.extent>12)
  const wide=series.filter(p=>p.n>=2&&p.extent>14&&p.lower>=6)
  const high=torn.filter(p=>p.rings>8&&p.span>1.1)
  const rear=fold||compact||low.length>=4&&(high.length>=1||both.length>=1)&&wide.length>=2
  if(!fold&&!compact&&g.filter(p=>p.hands.some(h=>h.u*sign>38&&h.v> -22)).length>=3)continue
  if(torn.length<2&&(wide.length<4||coils.length<3||!shape.held||!both.length))continue
  if(!rear||(!fold&&!compact&&coils.length<2)||!compact&&range(series.map(p=>p.mean))<3||
    (!both.length&&!high.length)||!torn.some(p=>p.span>1))continue
  if(!db){
   const code=fold?'backFree':shape.held&&!compact?'frontHeld':compact?'frontFree':'sideHold'
   db=newBalance(shape,code,'리본 무늬')
   out.push(db)
  }
  const chain=series.filter(within(db.start,db.end))
  if(chain.length<5||length(chain)<.24)continue
  const point=chain.reduce((a,b)=>a.lower>b.lower?a:b)
  out.push({...span(chain),...pos(point,axis*26,point.mean),code:'daSpiral',dbAt:db.t,radius:point.s*.7,
   criteria:['validDB','outsideVisualField'],samples:chain.length,
   metric:'리본 무늬 '+Math.max(coils.length,torn.length)+'장 / 신체난도 / 시야 밖',
   why:'지지발을 고정한 동안 몸 뒤쪽으로 이어지는 나선 윤곽이 반복됐습니다. 손이 가려진 구간의 위치와 나선 수를 확인하세요.'})
 }
 for(const db of events.filter(e=>e.code==='pencheTurn')){
  const q=rows.filter(within(db.start,db.end))
  const branch=d.rotationPatterns?.filter(within(db.start,db.end))||[]
  const pattern=d.ribbon.filter(within(db.start,db.end)).filter(p=>p.peak>=4&&p.rings>=4&&p.repeat>=2&&p.span>1.1)
  if(pattern.length<3||length(pattern)<.25||branch.length<9)continue
  const arms=branch.filter(p=>p.down&&p.hands.some(h=>h.y<.45&&h.y>-.75&&Math.abs(h.x)<1.05))
  const spread=q.filter(p=>p.f.tilt>79&&Math.abs(p.shoulder.u)>10&&folds(p,-Math.sign(p.shoulder.u)).peak>=3)
  if(arms.length<3||length(arms)<.2||spread.length<6||range(spread.map(p=>p.shoulder.u))<31||
     !pattern.some(p=>p.repeat>=4&&p.gap<1.45))continue
  const point=pattern.reduce((a,b)=>a.repeat>b.repeat?a:b)
  out.push({...span(pattern),t:point.t,x:point.x,y:point.y,code:'daSpiral',dbAt:db.t,
   criteria:['validDB','outsideVisualField'],samples:pattern.length,
   metric:'나선 '+pattern.length+'장 / 팡셰 / 시야 밖',
   why:'팡셰 중 몸의 방향이 바뀔 때마다 등 쪽 무늬가 이동했습니다. 반복된 나선과 몸 뒤 손의 윤곽을 대조했습니다. 손 위치를 확인하세요.'})
 }
 return out
}
// Club bulbs and handles are frequently the only visible parts of a
// foreshortened shaft. Reject straight edges and broad coloured regions.
const rays=[-1,1,-144,144,-145,145,-143,143].map(v=>[4*v,8*v,16*v])
function tips(img){
 const peaks=[]
 for(let y=6;y<138;y++)for(let x=6;x<138;x++){
  const i=(144*y+x)*4,r=img[i],g=img[i+1],b=img[i+2]
  if(!img[i+3])continue
  const high=Math.max(r,g,b),low=Math.min(r,g,b),sat=high-low
  const luminous=low>=132&&sat<63
  const chroma=sat>62&&high>=118
  if(!luminous&&!chroma&&high>163)continue
  const opposite=luminous?1:chroma?0:-1
  let n=0,power=0,hit=0,alike=0
  for(const [a,d,e] of rays){
   const j=i+e,R=img[j],G=img[j+1],B=img[j+2]
   const delta=opposite?opposite*((r+2*g+b)-(R+2*G+B))/4:
      Math.max(Math.abs(r-R-g+G),Math.abs(b-B-g+G),Math.abs(r-R-b+B))
   if(delta>=25){n++;power+=Math.min(135,delta)}
   if(Math.max(Math.abs(r-img[i+a]),Math.abs(g-img[i+a+1]),Math.abs(b-img[i+a+2]))<=64)alike++
   if(Math.max(Math.abs(r-img[i+d]),Math.abs(g-img[i+d+1]),Math.abs(b-img[i+d+2]))>=26)hit++
  }
  if(n<6||power<288||hit<2||alike<2||n===6&&hit<4)continue
  const score=Math.round(power/8+n*5+hit*2+alike+Math.min(35,sat*.18)+(low>188?19:0))
  peaks.push([x-72,y-72,score,opposite,r,g,b])
 }
 const out=[],count=[0,0,0]
 for(const p of peaks.sort((a,b)=>b[2]-a[2])){
  if(count[p[3]+1]>=8||out.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<40))continue
  out.push(p);count[p[3]+1]++
  if(out.length>=21)break
 }
 return out
}

// This stream contains observations only. Do not accept imported events,
// confidence flags or scores in place of a geometric measurement.
export function validActions(rows,type,duration){
 if(!['볼','리본','곤봉','후프'].includes(type)||!Array.isArray(rows)||
    rows.length>Math.min(36000,Math.ceil(duration*20)+1))return false
 const rgb=[255,255,255]
 const tuples=(a,max,limits)=>Array.isArray(a)&&a.length<=max&&a.every(b=>
  Array.isArray(b)&&b.length===limits.length&&b.every((v,i)=>{
   const lim=limits[i]
   return Number.isInteger(v)&&(Array.isArray(lim)?v>=lim[0]&&v<=lim[1]:v>=0&&v<=lim)
  }))
 const fields=type==='곤봉'?['strips','tips','spots']:type==='볼'?['disks','glints','arms','reflect','mat','braced']:['strips']
 return rows.every((p,i)=>{
  if(!p||typeof p!=='object'||'upper' in p&&(type!=='후프'||!Array.isArray(p.upper)||p.upper.length&&!tuples([p.upper],1,[[-18,18],177,237,[-150,150],[-170,170]]))||'bands' in p&&!validBands(p.bands)||'jersey' in p&&(!['곤봉','볼'].includes(type)||!validJersey(p.jersey))||'calf' in p&&!validCalf(p.calf)||'column' in p&&!validColumn(p.column)||'rim' in p&&(type!=='후프'||!validRimGeometry(p.rim))||'cross' in p&&!validCross(p.cross)||'profile' in p&&!validProfile(p.profile,type)||'views' in p&&!validAngles(p.views)||
     'sweep' in p&&(!['후프','볼'].includes(type)||!validAngles(p.sweep)||p.sweep.length>1)||Object.keys(p).some(k=>!['t','x','y','s','upper','bands','calf','cross','profile','views','sweep','column','rim','jersey',...fields].includes(k))||
     ![p.t,p.x,p.y,p.s].every(Number.isFinite)||p.t<0||p.t>duration+.001||
     Math.abs(p.t*20-Math.round(p.t*20))>1e-6||i&&p.t-rows[i-1].t<.049||
     p.x<0||p.x>1||p.y<0||p.y>1||p.s<.026||p.s>.32)return false
  if(type==='볼')return (p.reflect===undefined||tuples(p.reflect,12,[[-58,58],[-58,58],[5,15],[67,160],...rgb]))&&
    (p.braced===undefined||tuples([p.braced],1,[10,10]))&&
    (p.mat===undefined||tuples([p.mat],1,[10,[-17,42],[-4,4],10,[-17,42],[-4,4]]))&&
    tuples(p.disks,7,[[-62,62],[-62,62],[4,6],125,...rgb])&&
    (p.arms===undefined||tuples(p.arms,7,[6,[-64,64],[-65,0],26,[-64,64],[-65,0],26])&&p.arms.every((a,k)=>a[0]<p.disks.length&&(!k||p.arms[k-1][0]<a[0])))&&
    tuples(p.glints,12,[[-61,61],[-61,61],400])
  if(type==='곤봉')return tuples(p.strips,14,[[-56,56],[-56,56],17,209,...rgb])&&
    tuples(p.spots,18,[[-68,68],[-68,68],160,8,...rgb])&&
    tuples(p.tips,21,[[-66,66],[-66,66],275,[-1,1],...rgb])
  return Array.isArray(p.strips)&&p.strips.length===4&&p.strips.every(side=>
   Array.isArray(side)&&side.length===11&&side.every(line=>Array.isArray(line)&&line.length<=12&&
    line.every(u=>Number.isInteger(u)&&u>=-50&&u<=54)))
 })
}
// Colour contrast at a small club end is often still available in frames
// where the rest of the shaft blends into the carpet. Both 2D locations
// must survive local non-maximum suppression to form a pair.
function spots(img){
 const hits=[]
 for(let y=4;y<140;y+=2)for(let x=4;x<140;x+=2){
  const i=(144*y+x)*4,r=img[i],g=img[i+1],b=img[i+2]
  if(!img[i+3]||Math.max(r,g,b)<86||Math.max(r,g,b)-Math.min(r,g,b)<43)continue
  let count=0,contrast=0
  for(const [,,d] of rays){
   const j=i+d,R=r-img[j],G=g-img[j+1],B=b-img[j+2]
   const a=Math.max(R,G,B)-Math.min(R,G,B)
   if(a>=27){count++;contrast+=Math.min(160,a)}
  }
  if(count>=5&&contrast>=240)hits.push([x-72,y-72,Math.round(contrast/8),count,r,g,b])
 }
 const out=[]
 for(const p of hits.sort((a,b)=>b[2]-a[2])){
  if(out.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<33))continue
  out.push(p)
  if(out.length>=18)break
 }
 return out
}
// Disjoint sets of two compact, chromatically similar heads. Evaluate both
// associations against predicted motion through a crossing. If only one
// head remains visible we never manufacture its partner.
export function clubPairs(rows){
 const result=[]
 let live=[]
 const norm=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 const next=(v,u)=>!u?v:[1.5*v[0]-.5*u[0],1.5*v[1]-.5*u[1]]
 for(const p of rows){
  const candidates=p.spots.filter(q=>q[1]<12&&q[1]>=-60&&Math.abs(q[0])<49&&
    q[2]>=61&&hue(q)!=null&&Math.max(...q.slice(4))>101)
  const pairs=[]
  for(let j=0;j<candidates.length;j++)for(const b of candidates.slice(j+1)){
   const a=candidates[j],d=norm(a,b)
   if(d<7||d>33||!similar(hue(a),hue(b))||Math.abs(a[2]-b[2])>86)continue
   pairs.push({a,b})
  }
  live=live.filter(track=>p.t-track.at(-1).t<=.101)
  const options=[]
  for(const track of live){
   const last=track.at(-1),prev=track.at(-2)
   for(const pair of pairs)for(const flip of [0,1]){
    const {a,b}=flip?{a:pair.b,b:pair.a}:pair
    if(
      !similar(hue(a),hue(track[0].a))||!similar(hue(b),hue(track[0].b)))continue
    const da=norm(next(last.a,prev?.a),a),db=norm(next(last.b,prev?.b),b)
    if(Math.max(da,db)>16||Math.abs(p.s/last.s-1)>.4||dist(p,last,p.ratio)>p.s)continue
    options.push({a,b,track,cost:da+db})
   }
  }
  const used=new Set()
  for(const {a,b,track} of options.sort((x,y)=>x.cost-y.cost)){
   if(used.has(a)||used.has(b)||track.at(-1).t===p.t)continue
   used.add(a);used.add(b)
   track.push({...p,a,b})
  }
  for(const {a,b} of pairs){
   if(used.has(a)||used.has(b))continue
   used.add(a);used.add(b)
   const path=[{...p,a,b}]
   result.push(path);live.push(path)
  }
 }
 return result.filter(path=>path.length>=5&&length(path)>=.194&&['a','b'].every(k=>
  Math.hypot(range(path.map(p=>p[k][0])),range(path.map(p=>p[k][1])))>=9))
}
function doubleClubs(d,rows,events,rules){
 const out=[]
 for(const path of clubPairs(rows)){
  const a=path[0],z=path.at(-1),zone=span(path)
  if(length(path)>1||!eligible(zone,events)||!stable(path,a.ratio))continue
  const peak=path[path.length>>1],dir=Math.sign(peak.shoulder.u)
  const center=(q,k)=>(q.a[k]+q.b[k])/2
  const part=rows.filter(within(a.t-.55,z.t+.29))
  // In supine work, separate the two heads during the upward swing,
  // release and return. A held pair travelling as one lacks the change in
  // separation and in relative angle required here.
  if(path.every(q=>q.f.tilt>=69&&q.f.tilt<122&&q.shoulder.u*dir>14&&Math.abs(q.shoulder.v)<=11)){
   const horizontal=part.filter(p=>p.f.leg&&Math.abs(p.f.leg.y-p.y)<.3*p.s&&
     (p.x-p.f.leg.x)*p.ratio*dir>.52*p.s)
   const leg=part.filter(p=>p.f.leg&&p.y-p.f.leg.y>.68*p.s&&Math.abs(p.f.leg.x-p.x)*p.ratio<p.s*.75)
   const flight=part.filter(q=>q.t<a.t&&q.spots.some(s=>similar(hue(s),hue(a.a))&&s[1]<=-38&&s[0]*dir>10&&s[2]>90))
   const back=part.filter(q=>q.t<=z.t+.055&&q.f.tilt>=78&&q.f.tilt<126&&q.shoulder.u*dir>15)
   if(leg.length<3||length(leg)<.12||flight.length<2||back.length<12||length(back)<.69||
     !stable(back,a.ratio)||range(back.map(p=>p.y))>.48*a.s||
     !back.some(p=>p.f.wide>=40&&p.f.height>.6)&&horizontal.length<2||
     center(z,1)<center(a,1)+6||center(z,0)*dir>center(a,0)*dir-10||
     range(path.map(q=>q.a[0]-q.b[0]))<9||!path.every(q=>center(q,1)< -17)||
     path.filter(q=>Math.min(q.a[2],q.b[2])>=80).length<3)continue
   out.push({...zone,...pos(z,center(z,0),center(z,1)),code:'daTwinSmall',radius:z.s*.6,
    criteria:['floorPosition','underLeg'],samples:path.length,
    metric:'두 곤봉 '+path.length+'장 / 누운 자세 / 다리 아래',
    why:'몸통이 바닥에 누운 동안 두 곤봉 끝이 공중에서 분리되고 움직이는 다리 아래쪽으로 내려왔습니다. 받는 순간 손과 다리의 위치를 확인하세요.'})
  }
  // Two separate small throws in an unsupported upright split. The
  // release, not merely the return, must be under the raised thigh.
  if(path.every(p=>p.f.tilt<23&&p.f.height>.4)&&path.length>=6){
   const lift=path.filter(p=>p.f.wide>=153)
   const split=part.filter(p=>p.f.tilt<21&&p.f.wide>=149&&p.f.height>.43&&p.f.leg)
   const rests=split.filter(p=>p.f.anchor&&p.f.anchor.y-p.y>1.34*p.s&&p.f.supportAngle>=155)
   const release=split.find(p=>p.t<=a.t&&p.t>=a.t-.14&&p.hands.length===2&&p.hands.some(h=>
    Math.abs(h.u)<11&&h.v>(p.f.leg.y-p.y)*24/p.s+4&&h.v<1))
   const exit=d.apparatus.filter(p=>p.t>=z.t-.13&&p.t<=z.t+.34&&p.score>=300)
   if(!release||lift.length<5||length(split)<.39||rests.length<2||
     range(rests.map(p=>p.f.anchor.x))*a.ratio>.44*a.s||!split.some(p=>p.f.wide>=170)||
     !['a','b'].every(k=>Math.min(...path.map(p=>p[k][1]))<=a[k][1]-10&&range(path.map(p=>p[k][0]))<12)||
      ![4,5].every(k=>exit.some(q=>q.hand===k))||!path.some(p=>p.a[1]< -39&&p.b[1]< -39)||
      !path.some(p=>Math.abs(p.a[0]-p.b[0])>=10))continue
   let db=owner(span(split),events,rules)
   if(!db){
    const top=split.reduce((u,v)=>u.f.wide>v.f.wide?u:v)
    db={...span(split),...pos(top),code:'uprightFree',
     metric:'다리 '+Math.round(top.f.wide)+'° / 지지발 '+rests.length+'장',
     why:'한 발로 서서 다른 다리를 올린 상태에서 두 곤봉을 던졌습니다. 발꿈치와 무릎의 모양을 확인하세요.'}
    out.push(db)
   }
   if(db.code!=='uprightFree')continue
   out.push({code:'daTwinSmall',dbAt:db.t,...pos(release),start:release.t,end:z.t,
    samples:path.length,criteria:['underLeg','validDB'],radius:a.s*.75,
    metric:'두 곤봉 '+path.length+'장 / 다리 아래 / 신체난도',
    why:'다리 아래에서 분리된 두 곤봉의 상승 궤적과 이후 양손의 곤봉 방향이 확인됐습니다. 놓는 순간의 자세를 확인하세요.'})
  }
 }
 return out
}

// A walkover needs a continuous traverse from upright, to inverted, to
// upright with the shoulder line emerging on the *other* side. Never count
// a forward fold returning on its original side, a cut, or the R flight.
export function walkovers(frames){
 const shapes=[]
 for(const p of frames){
  if(p.tilt<156||p.conf<.31||shapes.some(s=>s.end>=p.t))continue
  const a=frames.findLast(q=>q.t<p.t&&q.t>p.t-1.1&&q.tilt<25&&q.conf>.32)
  const z=frames.find(q=>q.t>p.t+.25&&q.t<p.t+1.55&&q.tilt<25&&q.conf>.32)
  if(!a||!z||z.t-a.t<.72)continue
  const g=frames.filter(within(a.t,z.t)).filter(q=>q.conf>.20)
  const inverted=g.filter(q=>q.tilt>=152)
  if(g.length<9||inverted.length<3||length(inverted)<.185||
    g.some((q,i)=>i&&(q.t-g[i-1].t>.255||dist(q.hips,g[i-1].hips,a.ratio)>1.85*Math.max(q.size,g[i-1].size))))continue
  const crossing=g.filter(q=>q.tilt>42&&q.tilt<140)
  const first=crossing.filter(q=>q.t<p.t),last=crossing.filter(q=>q.t>p.t)
  if(first.length<1||last.length<2)continue
  const side=q=>Math.sign(q.shoulders.x-q.hips.x),dir=side(first[0])
  if(!dir||first.some(x=>side(x)!==dir)||last.some(x=>side(x)!==-dir)||
     !inverted.some(f=>f.wrists?.some(w=>w.y-f.hips.y>1.37*f.size))||
     !inverted.some(f=>f.leg&&f.leg.y<f.hips.y-.29*f.size))continue
  const turn=g.filter(q=>q.tilt>30)
  if(turn.some((q,i)=>i&&q.t-turn[i-1].t>.292)||
     !turn.some(q=>q.tilt>161&&q.tilt<=180))continue
  shapes.push({...span(g),g,dir,entry:first.at(-1),pivot:p})
 }
 return shapes
}
// Follow a long, uninterrupted descending segment even when the apex
// is above the frame. Do not guess the height for a partially observed
// short arc or cross a broadcast cut to extrapolate the catch.
function descent(sky,shape,ratio){
 const {entry}=shape
 const data=sky.filter(within(entry.t-1.24,entry.t+.05))
 const candidates=[]
 for(const last of data.filter(p=>Math.abs(p.t-entry.t)<=.22&&p.y<entry.hips.y)){
  const path=[last]
  for(const q of data.slice().reverse()){
   const b=path[0],dt=b.t-q.t
   if(dt<=0||dt>.083||q.y>=b.y-.004||q.y<b.y-.081||Math.abs(q.x-b.x)*ratio>.037)continue
   const c=path[1]
   if(c&&Math.abs(q.x-2*b.x+c.x)*ratio>.014)continue
   path.unshift(q)
  }
  if(path.length<13||length(path)<.59||last.y-path[0].y<8.5*entry.size)continue
  const near=shape.g.filter(f=>f.t<=last.t+.27&&f.t>=last.t&&f.tilt>=82&&f.tilt<=144)
  const prev=path.at(-4),speed=(last.y-prev.y)/(last.t-prev.t)
  if(speed<.44||speed>1.9)continue
  const time=(entry.hips.y-last.y)/speed
  const x=last.x+(last.x-prev.x)*time/(last.t-prev.t)
  const contact=near.find(f=>Math.abs(f.t-last.t-time)<=.085&&
   (x-f.hips.x)*ratio*shape.dir>0&&Math.abs(x-f.shoulders.x)*ratio<1.92*f.size)
  if(!contact||time<.025||time>.23||Math.abs(x-last.x)*ratio>.065)continue
  candidates.push({path,contact,x})
 }
 return candidates.sort((a,b)=>b.path.length-a.path.length)[0]
}
function acrobaticClubs(d,rows,events){
 const sky=d.objectView?.sky
 if(!sky?.length||!rows.length)return []
 const arcs=highPaths(sky,rows[0].ratio),out=[]
 for(const shape of walkovers(d.frames)){
  const {g,dir,entry,pivot}=shape,r=entry.ratio
  if(!eligible(shape,events)||events.some(e=>e.code.startsWith('da')&&!e.airReview&&e.t>=shape.start-.3&&e.t<=shape.end))continue
  const reach=rows.filter(within(entry.t-.42,pivot.t+.18))
  if(reach.length<4||!reach.some(q=>q.f.tilt>82&&q.shoulder.u*dir>5&&q.f.tilt<=158))continue
  const ending=descent(sky,shape,r)
  if(ending){
   const {path,contact,x}=ending
   const shoulder=reach.filter(p=>p.f.tilt>71&&p.f.tilt<155&&p.shoulder.u*dir>2)
   const high=shoulder.filter(p=>p.strips.some(([u,v,j])=>u*dir>p.shoulder.u*dir+2&&v<0&&j>4&&j<14))
   const hand=shoulder.filter(p=>p.tips.some(([u,v,w])=>u*dir>p.shoulder.u*dir+3&&u*dir<48&&v<0&&v>-26&&w>116))
   if(!high.length||high.length+hand.length<3||!high.some(p=>Math.abs(p.t-contact.t)<.13))continue
   out.push({code:'daCatch',t:contact.t,x,y:contact.hips.y,start:Math.min(path.at(-1).t,contact.t),end:pivot.t,
    criteria:['outsideVisualField','rotation360'],samples:path.length,radius:contact.size*.85,
    metric:'하강 '+path.length+'장 / 시야 밖 / 앞뒤 회전',
    why:'높이에서 내려온 곤봉이 몸통을 뒤로 젖히는 순간 어깨 뒤의 곤봉 선과 만났고, 물구나무 자세를 지나 반대편으로 일어났습니다.'})
   continue
  }
  for(const {g:path,height,peak} of arcs){
   const a=path[0],b=path.at(-1),s=mid(g.map(p=>p.size))
   if(Math.abs(b.t-entry.t)>.255||Math.abs(pivot.t-b.t)>.205||path.length<15||
    length(path)<.79||length(path)>1.44||peak>shape.start+.15||peak<shape.start-.62||
    a.y-height<1.26*s||a.y-height>5.7*s||Math.abs(b.y-entry.hips.y)>.72*s||
    Math.abs(b.x-entry.hips.x)*r>.68*s||path.filter(q=>q.t>=peak+.08).length<5)continue
   const before=rows.filter(within(a.t-.12,a.t+.18))
   if(!before.some(q=>q.f.tilt<30&&q.hands.some(h=>Math.hypot(h.u-24*(a.x-q.x)*r/q.s,h.v-24*(a.y-q.y)/q.s)<26)))continue
   const back=reach.filter(p=>p.f.tilt>43&&p.f.tilt<159&&p.shoulder.u*dir>7)
   if(back.length<3||!back.some(p=>p.f.tilt>90))continue
   const trace=path.filter(v=>v.t>=entry.t-.265&&v.t<=pivot.t+.06&&
    Math.abs(v.x-entry.hips.x)*r<=1.34*s&&v.y<entry.hips.y+.1*s)
   if(trace.length<4||length(trace)<.14||trace.at(-1).y-trace[0].y<.9*s)continue
   const peakRow=back.find(p=>p.f.tilt>90)
   out.push({code:'daSmall',start:Math.min(entry.t,b.t),end:Math.max(b.t,pivot.t),t:b.t,x:b.x,y:b.y,
    radius:peakRow.s*.8,criteria:['outsideVisualField','rotation360'],samples:path.length,
    metric:'작은 던지기 '+path.length+'장 / 시야 밖 / 앞뒤 회전',
    why:'손 근처에서 출발한 포물선이 등을 젖힐 때 몸통 뒤에서 끝나고 양어깨가 수직을 넘어 반대편으로 돌아왔습니다. 잡은 손의 위치를 확인하세요.'})
   break
  }
 }
 return out
}

// When the pose model places both knees on the same leg, require actual
// opposing limb contours and the visible take-off and return. Do not
// infer a split from the height of a single foot.
function splitCatches(d,rows,events,rules){
 const out=[]
 for(const sign of [-1,1]){
  const low=rows.filter(p=>p.f.tilt>=22&&p.f.tilt<=73&&!p.f.anchor&&p.shoulder.u*sign>8&&
    p.hands.some(h=>h.u*sign>=19&&h.u*sign<=42&&h.v>=2&&h.v<27))
  for(const g of chunks(low,.113)){
   if(g.length<3||length(g)>.5||new Set(g.map(p=>p.f.t)).size<2)continue
   const a=g[0],z=g.at(-1),around=rows.filter(within(a.t-.68,z.t+.57))
   const take=around.findLast(p=>p.t<a.t&&p.f.tilt<23&&p.f.anchor&&p.f.anchor.y-p.y>1.27*p.s)
   const land=around.find(p=>p.t>z.t&&(p.f.anchor||p.f.tilt>105)&&p.y>mid(g.map(q=>q.y)))
   if(!take||!land||a.t-take.t>.36||land.t-z.t>.47||land.t-take.t>.91||
      !eligible({start:take.t,end:land.t},events)||
      [...events,...out].some(e=>e.t>=take.t&&e.t<=land.t&&(body(e,rules)||step(e,rules)||e.code==='splitLarge')))continue
   const leg=p=>p.f.leg&&(p.x-p.f.leg.x)*sign*p.ratio/p.s>.7&&Math.abs(p.f.leg.y-p.y)<.47*p.s
   const peak=around.filter(within(a.t,z.t+.105)).filter(p=>!p.f.anchor&&leg(p))
   if(peak.length<2||!peak.some(q=>q.f.conf>.38)||
     take.y-Math.min(...g.map(p=>p.y))<.125*take.s||
     Math.abs(take.x-z.x)*take.ratio>take.s*2.85)continue
   const front=around.filter(within(a.t-.05,z.t+.06)).filter(q=>q.strips.some(([u,v,j,w])=>
     u*sign>28&&u*sign<55&&v<=1&&v>=-24&&w>90&&Math.min(j,18-j)<=5))
   const trail=peak.filter(q=>q.strips.some(([u,v,j,w])=>u*sign<=-19&&Math.abs(v)<=11&&Math.min(j,18-j)<=3&&w>80))
   if(front.length<2||!trail.length||!peak.some(p=>front.some(q=>Math.abs(p.t-q.t)<=.06)))continue
   const grip=d.apparatus.filter(within(a.t-.04,z.t+.082)).find(h=>h.score>300&&[4,5].includes(h.hand)&&
     h.bx*sign>.46&&h.by>.34&&h.dy>.3)
   if(!grip)continue
   const hit=g.reduce((a,b)=>Math.abs(a.t-grip.t)<Math.abs(b.t-grip.t)?a:b)
   const waist=hit.hands.find(h=>h.u*sign>=19&&h.v>=2)
   const head=around.filter(within(a.t-.55,a.t-.04)).filter(q=>q.f.tilt<34)
   // Follow an isolated moving end above the hand, requiring a descent
   // and a rotating shaft before the hand passes beneath the thigh.
   let path=[]
   for(const p of head){
    for(const v of p.spots.filter(([u,y,w,,r,b,c])=>u*sign>19&&u*sign<46&&y< -16&&y>=-58&&w>67&&r>Math.max(b,c)+18)){
     const chain=[{...p,u:v[0],v:v[1]}]
     for(const q of head.filter(q=>q.t>p.t)){
      const last=chain.at(-1)
      if(q.t-last.t>.16)break
      const x=q.spots.find(([u,y,w,,r,g,b])=>w>52&&r>g+19&&r>b+7&&
       Math.abs(u-last.u)<9&&u*sign>18&&y<-2&&y>last.v-9&&y<=last.v+16)
      if(x)chain.push({...q,u:x[0],v:x[1]})
     }
     const finish=chain.at(-1),top=Math.min(...chain.map(p=>p.v))
     if(chain.length>=4&&length(chain)>=.14&&finish.v-top>=11&&
       a.t-finish.t<.22&&Math.abs(waist.u-finish.u)<15&&
       chain.filter(p=>p.strips.some(([u,v])=>Math.abs(p.u-u)<10&&Math.abs(p.v-v)<15)).length>=2&&
       chain.length>path.length)path=chain
    }
   }
   if(!path.length)continue
   const apex=peak[0],start=take.t,end=land.t
   const db={code:'split',...pos(apex),start,end,flight:true,
    metric:'도약과 착지 / 다리 양쪽 윤곽 / 수구 받기',
    why:'지지발이 바닥에서 떨어진 뒤 공중에서 다리가 양쪽으로 펼쳐지고 착지했습니다. 앞다리의 무릎과 벌림을 확인하세요.'}
   out.push(db,{code:'daSmall',dbAt:db.t,...pos(hit,waist.u,waist.v),start:a.t,end:z.t,
    criteria:['underLeg','validDB'],samples:path.length,radius:a.s*.54,
    metric:'곤봉 하강 '+path.length+'장 / 앞다리 아래 / 신체난도',
    why:'도약 전 손 위에서 떨어지는 곤봉이 앞다리 아래로 내려왔습니다. 공중에서 손이 다리 아래로 들어갈 때 잡은 곤봉의 방향을 확인했습니다.'})
  }
 }
 return out
}

// Separate the independent proofs of a base and its two criteria. Frames
// are 20 Hz and wrist evidence is tested in the same projected coordinates.
function floorPass(rows){
 const result=[],track=coloured(rows)
 for(const sign of [-1,1]){
  const points=track.filter(p=>p.f.tilt>=68&&p.f.tilt<=112&&p.shoulder.u*sign>13&&
   p.f.height>-.18&&!p.f.anchor&&p.quality>=68&&p.v>=-23&&p.v<=9&&p.u*sign>=-16)
  for(const g of chunks(points,.16)){
   if(g.length<10||length(g)<.46||length(g)>2.8)continue
   const path=g.map(p=>p.u*sign),first=g[0],last=g.at(-1)
   if(path[0]>-5||path.at(-1)<22||range(path)<32||
    !g.some(p=>Math.abs(p.u)<5)||!g.some(p=>p.u*sign>9&&p.u*sign<18)||
    !g.some(p=>p.u*sign>=p.shoulder.u*sign-2)||g.filter(p=>p.quality>=76).length<6||
    g.some((p,j)=>j&&(path[j]-path[j-1]<-4||Math.hypot(path[j]-path[j-1],p.v-g[j-1].v)>12))||
    g.some(p=>p.hands.some(w=>Math.hypot(w.u-p.u,w.v-p.v)<10)))continue
   const free=g.filter(p=>p.hands.some(w=>w.u*sign>38&&w.u*sign>p.u*sign+14))
   if(free.length<5||length(free)<.24)continue
   // Require continued support and a downstream arm contact. Do not
   // interpolate a missing segment or turn a catch into another roll.
   const arm=track.find(p=>p.t>last.t&&p.t<=last.t+.39&&p.f.tilt>70&&p.f.tilt<111&&
    p.shoulder.u*sign>15&&p.u*sign>=37&&Math.abs(p.v-last.v)<12&&p.quality>=72)
   if(!arm||!rows.some(p=>p.t>=first.t&&p.t<=last.t&&p.f.height>.25&&p.f.wide<70))continue
   result.push({...span(g),...pos(last,last.u,last.v),code:'daRoll',radius:last.s*.21,
    samples:g.length,criteria:['floorPosition','withoutHands'],
    metric:'다리에서 몸통으로 / 바닥 자세 / 손 미사용 / '+g.length+'장',
    why:'누운 자세에서 볼이 다리 쪽에서 골반을 지나 어깨까지 이동한 뒤 팔 위에서 다시 관측됐습니다. 연속 경로에서 손목은 볼과 떨어져 있었습니다. 몸통 접촉과 구르기 시작 지점을 확인하세요.'})
  }
 }
 return result
}
// A hoop viewed nearly edge-on disappears from a circular Hough tracker.
// Follow its leading edge and then its exit on the other side of the back.
// Rule out an isolated arc or a static horizontal line behind the gymnast.
function backRim(rows,dbs,apparatus){
 const result=[]
 for(const db of dbs.filter(e=>e.code==='backFree'&&e.end-e.start>=.34)){
  const g=rows.filter(within(db.start,db.end))
  if(g.length<7)continue
  const sign=Math.sign(mid(g.map(p=>p.shoulder.u)))
  const rings=apparatus.filter(within(db.start-.23,db.end+.25)).filter(p=>p.r>0&&p.count>=27)
  const over=rings.find(p=>p.t<db.start+.2&&p.bx*sign>1.65)
  const exit=over&&rings.find(p=>p.t>over.t+.25&&p.bx*sign<1&&p.inside>=1)
  if(!exit||!g.some(p=>p.hands.some(w=>w.u*sign>26))||
   g.filter(p=>p.hands.some(w=>w.u*sign< -14&&w.v<6)).length<2)continue
  const path=[]
  for(const p of g){
   const x=[]
   for(const s of [-1,1])p.strips[2+s].forEach((ys,i)=>{
    for(const y of ys)if(y<0)x.push((12+5*i)*s*sign)
   })
   if(x.length>=3&&x.length<24)path.push({...p,c:x.reduce((a,b)=>a+b,0)/x.length})
  }
  if(path.length<7||length(path)<.3||!path.some(p=>Math.abs(p.c)<13))continue
  const crossing=path.find(p=>Math.abs(p.c)<13&&p.t>over.t&&p.hands.some(w=>w.u*sign>24))
  if(!crossing||path.filter(p=>p.t>crossing.t&&p.c< -14).length<3||
     !path.some(p=>p.t>crossing.t&&p.c< -28))continue
  result.push({...span(path),...pos(crossing),radius:crossing.s,code:'daRoll',dbAt:db.t,
   samples:path.length,criteria:['validDB','outsideVisualField'],
   metric:'팔에서 등 뒤로 / 신체난도 / 시야 밖 / 테두리 '+path.length+'장',
   why:'고정한 백 스플릿에서 뻗은 팔과 등 위를 지나 반대편 손 쪽으로 이동하는 후프를 추적했습니다. 팔에서 등으로 끊김 없이 굴렀는지 확인하세요.'})
 }
 return result
}

export function linkedActions(d,events,rules){
 if(d.cycle==='2022'||!d.actionView?.length||!d.frames.length||!d.actionView.some(p=>p.cross))return []
 const rows=synchronise(d).filter(p=>p.cross)
 const dbs=events.filter(e=>body(e,rules)&&e.start<e.end)
 const colour=d.type==='볼'?principalColour(rows):null
 const arcs=d.type==='볼'&&d.objectView?.sky?.length?highPaths(d.objectView.sky,d.w/d.h):[]
 const returns=colour!=null?reboundArcs(d,rows,arcs,q=>similar(hue(q,38),colour),events):[]
 returns.push(...dorsalRebounds(d,rows,arcs,events))
 const list=d.type==='볼'?[...returns,...rearTransfers(d,rows,dbs),...tuckedTransfer(d,rows),...floorPass(rows),...turnRoll(d,rows,dbs),...balanceReturns(d,rows,dbs),
   ...(d.objectView?.outlines?.length?trappedBall(d,arcs,colour,coloured(rows),events):[])]:
  d.type==='곤봉'?rearClubs(d,rows,dbs):
  d.type==='후프'?[...backRim(rows,dbs,d.apparatus||[]),...liftedPass(d),...leapThrough(d,rows,dbs,events)]:d.type==='리본'&&d.ribbon?[...invertedPattern(d,rows,events),...waistSpirals(d,rows,events)]:[]
 const out=[]
 for(const candidate of list){
  const {criteria,samples,...e}=candidate
  if([...events,...out].some(b=>(b.code==='risk'||step(b,rules)||['support','fall','handReview','catch2','catch3'].includes(b.code)||/^drop/.test(b.code))&&near(e,{start:b.start??b.t,end:b.end??b.t},.1)))continue
  if(e.evidenceStatus==='unresolved'){out.push(e);continue}
  const combined=criteria?.length===1&&(e.code==='daCatchRebound'&&criteria[0]==='withoutHands'||
    e.code==='daCatchPass'&&criteria[0]==='validDB')
  if(!combined&&(criteria?.length!==2||new Set(criteria).size!==2)||!(samples>=2))continue
  if(criteria.includes('validDB')&&!dbs.some(db=>db.t===e.dbAt&&db.start<=e.start&&db.end>=e.end))continue
  out.push({...e,evidenceStatus:'confirmed',evidence:{base:e.code,baseVerified:true,trajectoryVerified:true,samples,criteria}})
 }
 return out
}

// Require entry and exit on opposite sides of an inverted torso. The
// projected shoulder span contracts in the middle of a walkover, so
// check scale, position and the support arm separately on both sides.
export function traverse(frames,includeIncomplete=false){
 const result=[]
 for(const inv of chunks(frames.filter(p=>p.conf>=.2&&p.tilt>=148),.215)){
  if(inv.length<2||length(inv)>.85||!inv.some(f=>f.tilt>=161))continue
  const pivot=inv.reduce((a,b)=>a.tilt>b.tilt?a:b)
  const entry=frames.findLast(p=>p.t<inv[0].t&&p.t>pivot.t-1.18&&p.conf>=.3&&p.tilt<36)
  const finish=frames.find(p=>p.t>inv.at(-1).t+.1&&p.t<pivot.t+1.18&&p.conf>=.3&&p.tilt<36)
  if(!entry||!finish||finish.t-entry.t<.64||finish.t-entry.t>1.98)continue
  const g=frames.filter(within(entry.t,finish.t)).filter(f=>f.conf>=.18)
  const size=mid(g.map(p=>p.size)),r=entry.ratio
  const transitions=g.filter(p=>p.tilt>=55&&p.tilt<148)
  const dir=Math.sign((transitions[0]?.shoulders.x||0)-(transitions[0]?.hips.x||0))
  const left=transitions.filter(p=>p.t<pivot.t&&(p.shoulders.x-p.hips.x)*dir>.24*p.size/r)
  const right=transitions.filter(p=>p.t>pivot.t&&(p.shoulders.x-p.hips.x)*dir<-.24*p.size/r)
  const floor=g.filter(f=>f.tilt>88&&f.wrists?.some(w=>w.y>f.hips.y+1.25*f.size))
  if(!dir||left.length<2||!floor.length||!inv.some(f=>f.height>.18)||
    !g.some(p=>p.tilt>110&&p.tilt<148)||g.length<8||size<.033||
    result.some(e=>Math.abs(e.t-pivot.t)<1.1))continue
  const incomplete=right.length<2||g.length<9||
    g.some((p,i)=>i&&(p.t-g[i-1].t>.215||dist(p.hips,g[i-1].hips,r)>1.97*size||
      Math.abs(p.size/g[i-1].size-1)>.58))||
    Math.max(entry.size/finish.size,finish.size/entry.size)>1.92
  if(incomplete&&!includeIncomplete)continue
  result.push({start:entry.t,end:finish.t,t:pivot.t,entry,finish,left,right,pivot,dir,g,floor,incomplete})
 }
 return result
}
function invertedPattern(d,rows,events){
 const out=[]
 for(const shape of traverse(d.frames,true)){
  if(!eligible(shape,events))continue
  const sign=-shape.dir
  const band=rows.filter(within(shape.start,shape.end)).filter(p=>p.f.tilt>=38)
  const rear=band.filter(p=>p.shoulder.u*sign< -10&&
    p.hands.some(h=>h.u*sign>p.shoulder.u*sign+14&&h.v<p.shoulder.v-6&&h.v< -5))
  const signal=d.ribbon.filter(within(shape.start,shape.end)).filter(p=>
   p.peak>=4&&p.repeat>=4&&p.rings>=4&&p.gap<1.65&&p.span>1.1)
  if(!signal.length||rear.length<2||new Set(rear.map(p=>p.f.t)).size<2)continue
  const stripes=band.map(p=>({...p,...folds(p,sign),front:folds(p,-sign)}))
  for(const path of chunks(stripes.filter(p=>p.peak>=3&&p.n>=4&&p.extent>=14&&p.lower>=10),.11)){
   if(path.length<7||length(path)<.31||!path.some(p=>p.f.tilt>152)||
    !signal.some(p=>path.some(q=>Math.abs(q.t-p.t)<.061))||
    path.filter(p=>p.peak>=4).length<3||path.filter(p=>p.n>=p.front.n+3).length<5||
    range(path.map(p=>p.mean))<3||range(path.map(p=>p.extent))<7||
    !rear.some(p=>p.t>=path[0].t-.12&&p.t<=path.at(-1).t))continue
   const q=path.reduce((a,b)=>a.n>b.n?a:b)
   const recovered=shape.incomplete&&supportedReturn(d,shape)
   const pending=shape.incomplete&&!recovered
   out.push({...span(path),...pos(q,sign*36,q.mean),code:'daSnake',radius:q.s*.82,samples:path.length,
    ...(pending?{evidenceStatus:'unresolved'}:{}),
    criteria:['outsideVisualField','rotation360'],metric:'회전 중 물결 / 시야 밖 / 윤곽 '+path.length+'장',
    why:recovered?'등 뒤 손의 물결이 이어지고, 지지손 위로 두 다리가 넘어갔습니다. 회전 후반은 다른 방향에서 찾은 어깨와 손, 발로 확인했습니다. 물결 높이를 확인하세요.':pending?'물결 윤곽과 등 뒤의 손이 보이나 회전 후반의 자세가 끊겼습니다. 360° 완료를 확인할 수 없어 보류했습니다.':'어깨와 지지손이 거꾸로 선 자세를 거쳐 반대편으로 돌아왔습니다. 등 뒤 손에서 시작해 움직이는 물결을 두 방향의 윤곽과 리본 추적으로 대조했습니다. 네 물결의 높이와 손 위치를 확인하세요.'})
   break
  }
 }
 return out
}

// A high catch with a direct rebound can be a single compound base.
// A missing wrist is not evidence of a hands-free rebound. Even if the
// incoming and outgoing ball agree, keep occlusion for frame review.
function balanceReturns(d,rows,dbs){
 const out=[]
 if(!d.objectView?.sky?.length||!d.balls?.length||!dbs.length)return out
 const balls=coloured(rows)
 for(const {g,top} of highPaths(d.objectView.sky,d.w/d.h)){
  const z=g.at(-1)
  const db=dbs.find(e=>['sideHold','frontFree','frontHeld','backFree','deepFront'].includes(e.code)&&
   z.t>e.start-.39&&z.t<e.end-.12)
  if(!db||g.length<20||length(g)<1.1)continue
  const band=balls.filter(within(z.t,z.t+.69))
  for(const path of chunks(band,.112)){
   if(path.length<7||length(path)<.31||path[0].t-z.t>.13)continue
   const p=path.reduce((a,b)=>a.v>b.v?a:b),r=p.ratio,s=p.s
   const fall=path.filter(q=>q.t<=p.t),rise=path.filter(q=>q.t>=p.t&&q.t<=db.end&&q.t<p.t+.33)
   if(fall.length<3||rise.length<4||p.t<db.start||p.t-z.t>.39||p.y-top.y<8*s||
     p.v< -31||p.v>8||Math.abs(p.u-p.shoulder.u)>12||Math.abs(p.v-p.shoulder.v)>16||
     Math.abs(pos(p,p.u,p.v).x-z.x)*r>1.01*s||
     p.v-fall[0].v<23||p.v-rise.at(-1).v<13||length(rise)<.142||
     rise.some((q,j)=>j&&(q.v>rise[j-1].v+3||Math.abs(q.u-rise[j-1].u)>8))||
     fall.some((q,j)=>j&&(q.v<fall[j-1].v-4||Math.abs(q.u-fall[j-1].u)>8))||
     path.some(q=>Math.abs(q.s/s-1)>.33||Math.abs(q.y-p.y)>.59*s))continue
   const contact=path.filter(q=>Math.abs(q.t-p.t)<.106&&q.v>=p.v-9)
   const clear=contact.filter(q=>q.hands.length===2&&q.hands.every(h=>Math.hypot(h.u-q.u,h.v-q.v)>15))
   const conflict=d.balls.some(q=>Math.abs(q.t-p.t)<.106&&(q.held||q.forearm))
   const profile=chestReturn(d,fall,rise,band)
   const certain=profile||!conflict&&Math.hypot(p.u-p.shoulder.u,p.v-p.shoulder.v)<10&&
    Math.abs(p.f.tilt-90)<21&&clear.length===contact.length&&new Set(clear.map(q=>q.f.t)).size>=2
   out.push({...pos(p,p.u,p.v),start:p.t,end:rise.at(-1).t,code:'daCatchRebound',dbAt:db.t,
    ...(certain?{}:{evidenceStatus:'unresolved'}),criteria:['withoutHands'],samples:path.length,
    metric:'높은 던지기 '+g.length+'장 / 반동 후보 '+path.length+'장',
    why:profile?'가슴 앞에서 볼이 방향을 바꾸는 순간 양팔 윤곽이 볼과 떨어져 있습니다. 다른 배율에서 재검출한 궤적, 재상승과 회수까지 한 건으로 묶었습니다. 팔 접촉 여부를 확인하세요.':certain?'높은 던지기에서 하강한 볼이 고정 자세의 어깨 부근에서 반동했습니다. 두 손이 볼과 떨어진 구간에서만 반영했습니다.':
     '볼이 내려와 어깨 근처에서 위로 방향을 바꿨습니다. 손이나 팔에 먼저 닿았는지 확인이 필요해 제외했습니다.'})
   break
  }
 }
 return out
}

// Compare the near-floor start and the two separate club ends behind
// the pelvis. Check continuous angular travel around each corresponding
// wrist. A single backswing cannot complete a circle.
function rearClubs(d,rows,dbs){
 const out=[]
 for(const db of dbs.filter(e=>['sideHold','backFree','deepFront'].includes(e.code))){
  const g=rows.filter(within(db.start,db.end))
  if(g.length<8)continue
  const dir=Math.sign(mid(g.map(p=>p.shoulder.u)))
  if(!dir||g.filter(p=>p.shoulder.u*dir>18).length<6)continue
  const start=g.find(p=>p.hands.some(w=>w.u*dir>14&&w.v>=23)&&
    p.tips.filter(q=>q[0]*dir>=15&&q[1]>=26&&q[2]>117&&hue(q)!=null).length>=2)
  if(!start)continue
  const pairs=[]
  for(const p of g.filter(q=>q.t>start.t)){
   const tips=p.spots.filter(v=>v[0]*dir< -11&&v[1]>0&&v[1]<=36&&v[2]>61&&hue(v)!=null&&
    start.tips.some(a=>a[0]*dir>14&&a[1]>25&&similar(hue(a),hue(v))))
   const a=tips[0],b=a&&tips.find(v=>similar(hue(a),hue(v))&&Math.hypot(v[0]-a[0],v[1]-a[1])>=7)
   if(a&&b)pairs.push({...p,a,b})
  }
  const track=chunks(pairs,.113).find(q=>q.length>=4&&length(q)>=.14)
  if(!track||!d.apparatus?.some(p=>p.score>400&&p.bx*dir<-.47&&within(track[0].t-.12,track.at(-1).t+.1)(p))||
    !track.some(p=>p.hands.some(w=>w.u*dir< -5)))continue
  const z=track.at(-1)
  // Without continuous paired directions a reversal could be a swing,
  // a transfer, or a brief release. Reserve it for review.
  out.push({...pos(z,z.a[0],z.a[1]),code:'daClub',dbAt:db.t,start:start.t,end:z.t,
   evidenceStatus:'unresolved',metric:'등 뒤 곤봉 두 끝 '+track.length+'장',
   why:'바닥 가까이에서 시작해 몸 뒤쪽에 두 곤봉이 보입니다. 두 곤봉이 각각 작은 원을 완성했는지 확인할 수 없어 보류했습니다.'})
 }
 return out
}

// When the body turns, the opposite anatomical arm can appear on the
// SAME side of the screen. Follow the ball relative to both shoulder
// and hip, and require an intervening turn, not a simple out-and-back.
function turnRoll(d,rows,dbs){
 const result=[]
 const track=coloured(rows).filter(p=>p.f.tilt<36&&p.v>=-48&&p.v<=-15&&
  p.f.conf>.205&&Math.abs(p.u)<50&&p.quality>=56)
 const end=p=>Math.abs(p.u)>=23&&Math.abs(p.u-p.shoulder.u)>=12&&p.v< -21
 // Remove an isolated disk jumping onto the costume and back in one
 // exposure. Drop the outlier instead of interpolating a contact.
 const steady=track.filter((p,i)=>{
  const a=track[i-1],b=track[i+1]
  return !a||!b||b.t-a.t>.105||Math.hypot(a.u-b.u,a.v-b.v)>6||
   Math.hypot(p.u-a.u,p.v-a.v)<12||Math.hypot(p.u-b.u,p.v-b.v)<12
 })
 for(const g of chunks(steady,.202)){
  if(g.length<19||length(g)<1.04)continue
  for(let i=0;i<g.length-18;i++){
   const a=g[i],dir=Math.sign(a.u)
   if(!end(a))continue
   const arm=g.slice(i).filter(q=>q.t<=a.t+.32&&end(q)&&dir*q.u>0)
   if(arm.length<3)continue
   const centre=g.filter(p=>p.t>a.t+.15&&p.t<a.t+1.54&&Math.abs(p.u)<11&&
    Math.abs(p.u-p.shoulder.u)<10&&p.v-p.shoulder.v<=-1&&p.v-p.shoulder.v> -15)
   if(centre.length<7||length(centre)<.37||centre.some(p=>p.hands.some(w=>Math.hypot(w.u-p.u,w.v-p.v)<9)))continue
   const exit=g.filter(p=>p.t>centre.at(-1).t&&p.t<a.t+2.05&&end(p)&&p.u*dir>0)
   if(exit.length<3||exit[0].t-centre.at(-1).t>.4)continue
   const z=exit[2],path=g.slice(i).filter(p=>p.t<=z.t)
   if(length(path)<1.04||path.length<19||path.filter(p=>p.quality>=65).length<16||
    path.some((p,j)=>j&&(Math.abs(p.s/path[j-1].s-1)>.38||
     Math.hypot(p.u-path[j-1].u,p.v-path[j-1].v)>10+90*(p.t-path[j-1].t)))||
    !path.some(q=>q.t<centre[0].t&&q.u*dir>=12&&q.u*dir<=21)||
    !path.some(q=>q.t>centre.at(-1).t&&q.u*dir>=12&&q.u*dir<=21)||
    !centre.some(q=>q.u*dir< -2)||dbs.some(e=>near(e,span(path),.1)))continue
   // Differentiate motion across two arms from a ball held against
   // the head throughout a pivot, or lifted and lowered by one arm.
   const gear=(d.balls||[]).filter(within(a.t-.06,z.t+.06))
   if(!gear.some(b=>b.quality>=22&&Math.abs(b.by)>=.86&&path.some(q=>
     Math.abs(b.t-q.t)<.055&&Math.hypot(b.bx*24-q.u,b.by*24-q.v)<7)))continue
   const turn=d.frames.filter(within(a.t,z.t+.27)).filter(f=>f.conf>.21&&f.tilt<38&&f.anchor)
   const left=turn.find(q=>q.t<=centre.at(-1).t&&Math.abs(q.facing)>=.31)
   const other=left&&turn.filter(q=>q.t>left.t+.16&&q.t<=z.t+.025&&q.facing*left.facing<-.124)
   const returned=other?.length>=2&&turn.find(p=>p.t>=other.at(-1).t+.18&&p.facing*left.facing>.12)
   const extra=turnDuring(d.actionView,a.t,z.t)
   const solid=extra||returned&&turn.some(q=>q.t>=left.t&&q.t<other[0].t&&Math.abs(q.facing)<.22)&&
    turn.some(q=>q.t>other.at(-1).t&&q.t<returned.t&&Math.abs(q.facing)<.24)&&
    !turn.some((p,k)=>k&&p.t-turn[k-1].t>.256)
   if(!other?.length&&!extra)continue
   const p=centre[centre.length>>1]
   result.push({...span(path),...pos(p,p.u,p.v),code:'daRoll',radius:p.s*.44,samples:path.length,
    criteria:['rotation360','outsideVisualField'],...(solid?{}:{evidenceStatus:'unresolved'}),
    metric:'팔과 목 주변 구르기 / 공 궤적 '+path.length+'장'+(extra?' / 어깨와 골반 복귀':''),
    why:solid?'몸이 도는 동안 볼이 한쪽 팔에서 목 뒤 높이를 거쳐 반대편 팔로 이동했습니다. 지지발과 양 어깨 방향의 복귀를 대조했습니다. 목 뒤 통과와 연속 접촉을 확인하세요.':
     '팔에서 목 주변을 지나 다시 바깥쪽으로 이어지는 볼을 관측했습니다. 회전 완료와 목 뒤 통과를 함께 확인할 수 없어 보류했습니다.'})
   break
  }
 }
 return result
}

// Link end caps in the athlete coordinate system. Keep the colour of the
// first cap, so a sequence of colour changes cannot migrate to a jersey.
// The two ends are not assumed to be a pair when they merge.
function capPath(rows,k,tip,dir,accept,seconds){
 const start=rows[k],tone=hue(tip),path=[{...start,u:tip[0],v:tip[1],q:tip[2]}]
 for(let i=k+dir;rows[i];i+=dir){
  const p=rows[i],z=path.at(-1),dt=Math.abs(p.t-z.t)
  if(dt>.104||Math.abs(p.t-start.t)>seconds||Math.abs(p.s/z.s-1)>.38||
    dist(z,p,p.ratio)>1.18*p.s)break
  const list=p.spots.filter(v=>v[2]>=47&&similar(hue(v),tone)&&
    Math.hypot(v[0]-z.u,v[1]-z.v)<8+dt*217&&accept(v,z))
  if(!list.length)continue
  const cost=a=>Math.hypot(a[0]-z.u,a[1]-z.v)-a[2]*.08
  const [u,v,q]=list.sort((a,b)=>cost(a)-cost(b))[0]
  path.push({...p,u,v,q})
 }
 return dir>0?path:path.reverse()
}
// A low, moving hand in a split is easily occluded. Match its shaft to
// a descending cap and an independent above-thigh contour, then follow
// that same end through the hand's return. Keep the other club separate.
export function underThigh(d,rows,events,rules){
 const out=[]
 for(const h of d.apparatus||[]){
  if(!(h.score>=275&&h.by>.45&&h.by<1.35&&Math.abs(h.bx)>1&&Math.abs(h.dx)>.53))continue
  const k=rows.findIndex(p=>Math.abs(p.t-h.t)<.021&&p.profile&&p.f.tilt>24&&p.f.tilt<79&&!p.f.anchor)
  if(k<0)continue
  const p=rows[k],dir=Math.sign(h.bx),grip=(h.bx-.6*h.dx)*24*dir,y=(h.by-.6*h.dy)*24
  if(h.dx*dir<0||grip<11||grip>34||y<4||p.shoulder.u*dir<10)continue
  const v=p.spots.find(a=>a[2]>=58&&hue(a)!=null&&Math.hypot(a[0]-h.bx*24,a[1]-h.by*24)<6)
  if(!v)continue
  const arc=capPath(rows,k,v,-1,([u,y],z)=>u*dir>8&&y<z.v+4,.63)
  const tail=capPath(rows,k,v,1,([u,y])=>u*dir>6&&y>4,.2)
  if(arc.length<7||length(arc)<.32||tail.length<3||arc[0].v> -37||
     Math.min(...arc.map(a=>a.v))< -63||arc.filter(q=>q.q>=74).length<4||
     !arc.some(q=>q.v< -17&&q.v> -38)||!arc.some(q=>Math.abs(q.v)<12)||
     !arc.some(q=>q.t<p.t-.17&&q.hands.some(w=>w.v>q.v+19)))continue
  const both=[...arc.slice(-3),...tail.slice(1)].filter(q=>q.spots.some(a=>
    similar(hue(a),hue(v))&&a[2]>58&&a[0]*dir< -7&&Math.abs(a[1])<19))
  if(both.length<3||length(both)<.091)continue
  const before=rows.slice(0,k).findLast(q=>q.t>=p.t-.43&&q.f.anchor&&q.f.tilt<37)
  const after=rows.slice(k+1).find(q=>q.t<=p.t+.53&&q.f.anchor&&q.y>p.y+.19*p.s)
  if(!before||!after||before.y-p.y<.18*p.s||after.t-before.t<.29||after.t-before.t>.79)continue
  const window={start:before.t,end:after.t}
  if(!eligible(window,events)||[...events,...out].some(e=>(body(e,rules)||step(e,rules))&&near(window,{start:e.start??e.t,end:e.end??e.t},.12)))continue
  const group=rows.filter(within(before.t+.01,after.t-.01)).filter(q=>q.profile&&!q.f.anchor)
  const split=group.filter(q=>q.profile[0]>140&&q.profile[3]>140&&Math.abs(q.profile[1]+q.profile[4])<=13)
  const lead=dir>0?3:0
  const leg=split.find(q=>Math.abs(q.t-h.t)<=.064&&q.profile[lead+2]+grip*q.profile[lead+1]/40<y-6)
  if(!leg||split.length<2||!group.some(q=>q.f.wide>=153&&Math.abs(q.t-p.t)<.13)||
    !group.some(q=>q.t<p.t&&q.profile[lead]>=145&&q.profile[lead+1]<-8))continue
  const mark=split[0]
  out.push({...window,code:'split',...pos(mark),flight:true,metric:'도약 / 양쪽 다리 윤곽 '+split.length+'장',
   why:'지지발이 사라진 사이 양쪽 다리가 반대 방향으로 벌어지고 곤봉을 받았습니다. 착지와 무릎 펴짐을 확인하세요.'},
   {code:'daSmall',dbAt:mark.t,...pos(p,dir*grip,y),start:Math.min(p.t,leg.t),end:Math.max(p.t,leg.t),
    samples:arc.length+tail.length-1,criteria:['underLeg','validDB'],radius:p.s*.5,
    metric:'곤봉 하강과 회수 '+(arc.length+tail.length-1)+'장 / 다리 아래 / 신체난도',
    why:'손 위에서 내려온 곤봉 끝과 손잡이 방향을 대조했습니다. 앞다리 아래에서 잡은 곤봉과 반대편 곤봉을 따로 추적했습니다. 정확한 손 접촉 시점을 확인하세요.'})
 }
 return out
}

// From the floor, follow a compact pair from below the raised knees to
// an unsupported arc and the receiving hands. A merged spot alone cannot
// establish a two-club throw. Require two resolved ends before credit.
export function floorClubs(rows){
 const out=[]
 for(const [k,p] of rows.entries()){
  if(p.f.tilt<75||p.f.tilt>125||p.f.anchor||p.f.height<.4||Math.abs(p.shoulder.u)<15||
     p.hands.length!==2||out.some(q=>Math.abs(q.t-p.t)<1.1))continue
  const dir=Math.sign(p.shoulder.u)
  if(!p.hands.every(w=>w.u*dir< -8&&w.v>0))continue
  const tip=p.spots.find(v=>v[0]*dir< -24&&v[0]*dir> -48&&v[1]>=3&&v[1]<=16&&v[2]>97&&hue(v)!=null)
  if(!tip)continue
  const path=capPath(rows,k,tip,1,([u,v],z)=>u*dir>=z.u*dir-6&&v<=z.v+7,.92)
  if(path.length<13||length(path)<.65||path.some(q=>q.f.tilt<70||q.f.tilt>130||q.shoulder.u*dir<13||q.f.anchor)||
    path.filter(q=>q.f.height>.56&&q.f.wide<36).length<6)continue
  const mid=path.findIndex(q=>q.v<=-20&&q.u*dir<=-12)
  if(mid<3||!path.slice(0,mid).some(q=>q.v< -6&&q.v> -21))continue
  const high=path.slice(mid).filter(q=>q.v<=-23)
  const apex=high.find(q=>q.u*dir> -10&&q.u*dir<7&&q.q>=96)
  const caught=high.filter(q=>q.u*dir>=8&&q.hands.some(w=>w.u*dir>7&&Math.hypot(w.u-q.u,w.v-q.v)<16))
  if(!apex||caught.length<2||!caught.some(q=>q.hands.length===2)||caught[0].t-apex.t<.18)continue
  const pairs=high.filter(q=>q.t>apex.t&&q.u*dir>=5&&q.spots.some(v=>v[2]>=50&&
    similar(hue(tip),hue(v))&&v[0]*dir>0&&Math.hypot(v[0]-q.u,v[1]-q.v)>=5&&Math.hypot(v[0]-q.u,v[1]-q.v)<11))
  if(pairs.length<2||length(pairs)<.045||!high.some(q=>q.t>apex.t&&q.u*dir>14&&
     Math.abs(q.u-apex.u)>19))continue
  out.push({...pos(p,tip[0],tip[1]),start:p.t,end:path[mid].t,code:'daTwinSmall',radius:p.s*.45,
   criteria:['underLeg','floorPosition'],samples:path.length,
   metric:'등 지지 / 다리 아래 / 곤봉 두 끝 '+pairs.length+'장',
   why:'누운 자세에서 굽힌 두 무릎 아래의 손과 곤봉 끝을 추적했습니다. 위로 분리된 뒤 회수할 때 두 끝이 나뉘어 보였습니다. 두 곤봉의 결합 여부와 놓는 시점을 확인하세요.'})
 }
 return out
}

// A forward roll can transfer the ball from the back to the folded
// leg. The colour crop can contain two disks (including clothing), so
// corroborate EACH transmitted point with the full-frame ball tracker.
// The base already requires no hands: only rotation + outside count.
export function tuckedTransfer(d,rows){
 const out=[]
 if(d.type!=='볼'||!d.balls?.length||!rows.length)return out
 const colour=principalColour(rows)
 if(colour==null)return out
 const points=[]
 for(const p of rows){
  if(p.f.tilt<48||p.f.conf<.2)continue
  const q=p.disks.find(v=>v[3]>=62&&similar(hue(v),colour)&&v[1]<-2&&v[1]>=-33&&Math.abs(v[0])<24&&
   p.hands.every(h=>Math.hypot(h.u-v[0],h.v-v[1])>=13))
  if(!q)continue
  const loc=pos(p,q[0],q[1])
  const match=d.balls.find(b=>Math.abs(b.t-p.t)<.054&&b.quality>=21&&b.support>=3&&
   !b.held&&!b.forearm&&b.gap>.52&&dist(loc,b,p.ratio)<.42*p.s)
  if(match)points.push({...p,...loc,u:q[0],v:q[1],match})
 }
 for(const g of chunks(points,.164)){
  if(g.length<7||length(g)<.38||length(g)>1.23||new Set(g.map(q=>q.match.t)).size<5)continue
  const a=g[0],z=g.at(-1),s=mid(g.map(p=>p.s)),dir=Math.sign(a.shoulder.u)
  const low=g.filter(p=>p.shoulder.u*dir>12&&p.f.tilt>=68&&p.f.tilt<=125&&
   p.u*dir>=5&&p.u*dir<=20&&p.v<p.shoulder.v-6)
  const up=g.filter(p=>p.f.tilt>=115&&p.v<=-16&&Math.abs(p.u)<=11)
  if(!dir||low.length<3||up.length<2||length(low)<.13||length(up)<.08||
     up.at(-1).t-low[0].t<.29||!up.some(q=>q.f.tilt>155&&q.f.height>.18)||
     !low.some(q=>q.f.leg&&q.f.height>=.1)||g.some((p,i)=>i&&(dist(p,g[i-1],p.ratio)>.79*s||
      Math.abs(p.s/g[i-1].s-1)>.39||p.t-g[i-1].t>.16)))continue
  const start=d.frames.findLast(p=>p.t<a.t&&p.t>a.t-.58&&p.tilt<=38&&p.conf>.24)
  const stop=d.frames.find(p=>p.t>z.t&&p.t<z.t+.52&&p.tilt<=40&&p.conf>.24)
  if(!start||!stop||(stop.hips.x-start.hips.x)*dir*a.ratio<1.32*s||
    (stop.shoulders.x-stop.hips.x)*dir>=0||stop.hips.y-start.hips.y<.24*s||
    d.balls.some(q=>within(low[0].t,z.t)(q)&&(q.held||q.forearm))||
    !d.balls.some(q=>within(stop.t,stop.t+.46)(q)&&q.held&&q.quality>=22))continue
  const p=up[0]
  out.push({t:p.t,x:p.x,y:p.y,start:low[0].t,end:z.t,code:'daTransfer',radius:p.s*.23,
   criteria:['rotation360','outsideVisualField'],samples:g.length,
   metric:'등에서 다리로 전달 / 앞구르기 / 볼 대조 '+g.length+'장',
   why:'등 뒤의 볼이 골반을 거쳐 들어 올린 다리 쪽으로 옮겨 갔습니다. 몸이 뒤집혔다가 다시 일어나는 순서와 볼 위치를 두 추적으로 대조했습니다. 신체 접촉과 시야 밖 조건을 확인하세요.'})
 }
 return out
}

// The stick can disappear behind the waist during a vertical turn.
// Require the SAME low wrist and hand-linked ribbon before and after
// the reversal, profile views on both sides, and a second half-turn.
// The moving band below the hips must be visible in orthogonal cuts.
export function waistSpirals(d,rows,events){
 const out=[]
 if(!d.ribbon?.length||d.cycle==='2022')return out
 const poses=[]
 for(const p of rows){
  const f=p.f
  if(!p.strips||f.tilt>22||f.conf<.4||!f.anchor||Math.abs(f.facing)<.28||Math.abs(p.t-f.t)>.024)continue
  for(const [j,w] of p.hands.entries()){
   const id=f.wrists[j].id
   if(!(id===15||id===16)||Math.abs(w.u)<9||Math.abs(w.u)>30||w.v< -11||w.v>6)continue
   if((id===16?1:-1)*w.u*f.facing<=0)continue
   poses.push({...p,id,side:Math.sign(w.u),w})
  }
 }
 for(const a of poses){
  if(out.some(e=>e.end>=a.t-.39))continue
  const peers=poses.filter(b=>b.id===a.id&&b.t>a.t&&b.t<a.t+1.14)
  const b=peers.find(q=>q.side!==a.side&&q.t-a.t>=.154&&q.t-a.t<=.48)
  if(!b)continue
  const z=peers.find(q=>q.side===a.side&&q.t-b.t>=.154&&q.t-b.t<.48&&q.t-a.t>.42)
  if(!z||Math.abs((b.t-a.t)-(z.t-b.t))>.22)continue
  const g=rows.filter(within(a.t,z.t+.41)),tail=g.filter(p=>p.t>z.t+.1&&p.f.facing*z.f.facing<-.16)
  if(!tail.length)continue
  const end=tail[0].t,start=a.t,part=g.filter(within(start,end))
  if(!eligible({start,end},events)||events.some(e=>e.code==='risk'&&near(e,{start,end},.25))||
    part.length<12||part.some((p,j)=>p.f.tilt>27||p.f.conf<.3||!p.f.anchor||
     Math.abs(p.s/a.s-1)>.31||j&&(p.t-part[j-1].t>.078||dist(p,part[j-1],a.ratio)>.62*a.s)))continue
  const track=d.ribbon.filter(within(start-.075,end+.065))
  const linked=track.filter(q=>q.hand===a.id&&q.gap<2.1&&q.span>1.6)
  if(linked.length<3||!linked.some(q=>q.t<=a.t+.13)||!linked.some(q=>Math.abs(q.t-z.t)<.15)||
    !track.some(q=>q.t>=z.t&&q.gap<1.35)||track.filter(q=>q.length>=2.1).length<4)continue
  // Alternating narrow pairs on the same side must move and reappear.
  // Ignore the leg in the middle and isolated background strokes.
  const data=part.map(p=>{
   const bands=p.strips[a.side<0?1:3].slice(0,8).map(c=>c.filter(v=>v>=-3&&v<=52))
    .filter(c=>c.length>=2&&range(c)>=7&&range(c)<=38)
   const across=p.strips[2].slice(3).filter(c=>c.filter(v=>Math.abs(v)>6).length>=3).length
   return {t:p.t,n:bands.length,centre:mid(bands.flat()),depth:bands.filter(c=>c.length>=3).length,across}
  })
  const wide=data.filter(p=>p.n>=4)
  if(wide.length<6||length(wide)<.38||!wide.some(p=>p.t<b.t)||!wide.some(p=>p.t>=z.t-.02)||
    wide.filter(p=>p.depth>=2).length<2||data.filter(p=>p.across>=1).length<4||
    range(data.filter(p=>p.n>=2).map(p=>p.centre))<9||!data.some(p=>p.n<=1&&p.t>b.t&&p.t<=z.t+.01))continue
  out.push({...pos(b,b.w.u,b.w.v),code:'daSpiral',start,end,criteria:['rotation360','outsideVisualField'],
   samples:part.length,metric:'허리 뒤 나선 / 손목 좌우 복귀 / 윤곽 '+wide.length+'장',
   why:'낮은 손목이 등 뒤를 지나 원래 쪽으로 돌아왔습니다. 지지발과 어깨, 허리 아래 나선의 이동을 대조했습니다. 손 위치와 나선 4개의 모양은 영상에서 확인하세요.'})
 }
 return out
}
// A glossy ball may have a white crown and a dark lower hemisphere.
// Test the rim at several diameters, independently of the colour at
// the centre. Avoid voting for a corner, an arm or a mat boundary.
const sectors=Array.from({length:16},(_,j)=>[Math.cos(Math.PI*j/8),Math.sin(Math.PI*j/8)])
const probes=[5,6,7,8,9,10,11,12,13,14,15].map(r=>sectors.map(([x,y])=>[r-2,r+2,r+4,r/2].map(k=>4*(Math.round(k*x)+144*Math.round(k*y)))))
const delta=(a,i,j)=>Math.abs(a[i]-a[j])+Math.abs(a[i+1]-a[j+1])+Math.abs(a[i+2]-a[j+2])
export function reflections(a){
 const found=[]
 for(let y=14;y<130;y+=2)for(let x=14;x<130;x+=2){
  const j=(y*144+x)*4
  if(!a[j+3])continue
  // Specular reflection above the centre and a darker patch below it.
  let light=0,dark=765
  for(let dy=-9;dy<=-1;dy++)for(let dx=-5;dx<=5;dx+=2){
   const i=j+576*dy+dx*4
   const lum=a[i]+a[i+1]+a[i+2]
   if(lum>light)light=lum
  }
  if(light<465)continue
  for(let dy=1;dy<=5;dy+=2)for(let dx=-3;dx<=3;dx+=2){
   const i=j+576*dy+dx*4,lum=a[i]+a[i+1]+a[i+2]
   if(lum<dark)dark=lum
  }
  if(light-dark<260||dark>374)continue
  let best=0,row
  for(let k=0;k<probes.length;k++){
   if(k>=6&&(x<19||x>124||y<19||y>124))continue
   const ring=probes[k]
   let weight=0,hits=0,missing=0,quadrants=0,r=0,g=0,b=0
   for(let m=0;m<16;m++){
    const offsets=ring[m],u=j+offsets[0],v=j+offsets[1],w=j+offsets[2],z=j+offsets[3]
    const contrast=delta(a,u,v),drift=delta(a,v,w)
    if(a[w+3]&&contrast>=92&&contrast>.63*drift+41&&delta(a,u,w)>=66){
     hits++;weight+=Math.min(350,contrast)-Math.min(100,drift)*.4;quadrants|=1<<(m>>2)
    }else if(++missing>=8)break
    r+=a[z];g+=a[z+1];b+=a[z+2]
   }
   if(hits<9||quadrants!==15)continue
   const quality=Math.round(weight/50+hits*3)
   if(quality>best){best=quality;row=[x-72,y-72,k+5,best,Math.round(r/16),Math.round(g/16),Math.round(b/16)]}
  }
  if(best>=67)found.push(row)
 }
 const out=[]
 for(const p of found.sort((a,b)=>b[3]-a[3])){
  if(out.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<(q[2]+p[2])*.5+1))continue
  out.push(p)
  if(out.length>=12)break
 }
 return out
}
// Track a limb lying almost parallel to the mat. Sample the far end
// separately so a bright ball resting on the shoulder is not an arm.
function matLine(a,dir){
 const lines=[]
 for(let i=0;i<10;i++){
  const x=72+(20+5*i)*dir,band=[]
  let start=0
  for(let y=55;y<=115;y++){
   const k=(y*144+x)*4
   if(a[k+3]&&a[k]+a[k+1]+a[k+2]<486&&y<115){start||=y;continue}
   if(start&&y-start>=3&&y-start<=15&&a[k-576*(y-start+2)]+a[k-576*(y-start+2)+1]+a[k-576*(y-start+2)+2]>=512&&a[k+576]+a[k+577]+a[k+578]>=510)band.push(Math.round((start+y-1)/2)-72)
   start=0
  }
  lines.push(band)
 }
 let best=0,origin=0,slope=0
 for(const h of lines.slice(4).flat()){
  for(let rise=-4;rise<=4;rise++){
   const cover=lines.map((g,i)=>g.some(y=>Math.abs(y-h-(i-6)*rise/2)<=3))
   const n=cover.filter(Boolean).length
   if(n>best&&cover.slice(7).some(Boolean)&&cover.slice(0,4).some(Boolean)){best=n;origin=h;slope=rise}
  }
 }
 return [best,origin,slope]
}
export function matArms(img){return [...matLine(img,-1),...matLine(img,1)]}

// A supine gymnast can point towards the camera. In this view the
// shoulders lie below the pelvis in the image, as in a handstand.
// Look for a stationary trunk and a long mat-level arm under the moving
// ball. An uninterrupted flight, a reflection and a head cannot replace it.
export function recliningRolls(rows){
 const out=[]
 const norm=(a,b)=>Math.hypot(a[4]-b[4],a[5]-b[5],a[6]-b[6])
 for(const [j,p] of rows.entries()){
  if(!p.reflect||p.f.anchor||p.f.tilt<145||p.shoulder.v<12||out.some(e=>e.end>p.t-.35))continue
  for(const a of p.reflect){
   if(Math.abs(a[0])>8||a[1]>-10||a[1]<-29||a[3]<110||a[2]<6)continue
   const path=[{p,b:a}]
   for(let k=j+1;k<rows.length;k++){
    const q=rows[k],last=path.at(-1),dt=q.t-last.p.t
    if(dt>.205||q.t-p.t>1.32||q.f.anchor||q.f.tilt<104||q.f.conf<.23||
       Math.abs(q.s/p.s-1)>.25||Math.abs(q.y-p.y)>p.s||Math.abs(q.y-rows[k-1].y)>.4*p.s||Math.abs(q.x-p.x)*q.ratio>.8*p.s)break
    const b=q.reflect?.filter(b=>b[3]>=78&&norm(a,b)<35&&Math.abs(b[2]-a[2])<=2&&
      b[1]>=last.b[1]-5&&Math.abs(b[0])>=Math.abs(last.b[0])-5&&
      Math.hypot(b[0]-last.b[0],b[1]-last.b[1])<=5+104*dt)
     .sort((x,y)=>norm(x,a)-norm(y,a))[0]
    if(!b)continue
    if(dt>.106){
     // At contact with the leotard part of the contour can disappear.
     // Require a glint on every intervening frame, with no skipped crops.
     const gap=rows.slice(j,k).filter(r=>r.t>last.p.t)
     if(gap.length<Math.round(dt*20)-1||gap.some(r=>{
      const f=(r.t-last.p.t)/dt,u=last.b[0]+f*(b[0]-last.b[0]),v=last.b[1]+f*(b[1]-last.b[1])
      return !r.glints?.some(([x,y,w])=>w>=230&&Math.abs(x-u)<a[2]+1&&y<v&&y>v-a[2]*1.65)
     }))break
    }
    path.push({p:q,b})
    if(Math.abs(b[0])>=38&&b[1]>1)break
   }
   if(path.length<10||path.at(-1).p.t-p.t<.59||path.filter(q=>q.b[3]>=98).length<7)continue
   const last=path.at(-1).b,dir=Math.sign(last[0]),i=dir>0?3:0
   if(Math.abs(last[0])<36||last[1]-a[1]<17||path.some(q=>q.b[0]*dir< -6)||
     !path.some(q=>Math.abs(q.b[0])<=12&&Math.abs(q.b[1])<=6)||
     path.filter(q=>q.p.f.tilt>=145&&q.p.shoulder.v>=14).length<5)continue
   const exit=path.filter(q=>q.b[0]*dir>=16)
   const onArm=exit.filter(({p,b})=>{
    if(!(p.mat?.[i]>=5))return false
    const axis=p.mat[i+1]+(Math.abs(b[0])-50)*p.mat[i+2]/10
    return axis-b[1]>=b[2]*.62&&axis-b[1]<=b[2]*2.3
   })
   if(onArm.length<4||exit.length!==onArm.length||onArm.at(-1).p.t-onArm[0].p.t<.18||
     range(onArm.map(q=>q.b[0]))<14||range(onArm.map(q=>q.b[1]))>7||
     path.some(({p,b})=>p.hands.some(h=>Math.hypot(b[0]-h.u,b[1]-h.v)<b[2]+3)))continue
   const {p:at,b}=onArm[0]
   out.push({start:p.t,end:path.at(-1).p.t,...pos(at,b[0],b[1]),radius:at.s*b[2]/24,
    code:'daRoll',samples:path.length,criteria:['floorPosition','withoutHands'],
    metric:'등 지지 / 몸통에서 팔로 / 볼 '+path.length+'장 / 팔 접촉 '+onArm.length+'장',
    why:'누운 자세에서 볼이 몸통을 지나 바닥에 편 팔을 따라 굴렀습니다. 원형 테두리와 반사광, 팔 높이를 대조했습니다. 손이 중간에 개입했는지 확인하세요.'})
   break
  }
 }
 return out
}

// The projected torso shortens in a head-on view. In this pose the
// ball can be wider than the largest disk accepted by the side view.
// Measure paired forearm contours separately from pose wrist labels.
export function bracedArms(img){
 const score=dir=>{
  const levels=[]
  for(let h=12;h<=66;h+=6){
   const row=[],y=72+h
   let start=0
   for(let w=6;w<=70;w++){
    const j=(y*144+72+dir*w)*4
    if(img[j+3]&&img[j]+img[j+1]+img[j+2]<511&&w<70){start||=w;continue}
    if(start>=11&&w-start>=4&&w-start<=19&&w<70){
     const a=j-4*dir*(w-start+2),b=j+4*dir
     if(img[a]+img[a+1]+img[a+2]>=535&&img[b]+img[b+1]+img[b+2]>=535)row.push((start+w-1)/2)
    }
    start=0
   }
   levels.push(row)
  }
  let best=0
  for(let i=0;i<6;i++)for(const x of levels[i])for(let slope=-1;slope<=8;slope++){
   const hits=levels.map((r,j)=>r.some(v=>Math.abs(x+(j-i)*slope-v)<=4))
   if(hits.slice(0,6).some(Boolean)&&hits.slice(-3).some(Boolean))best=Math.max(best,hits.filter(Boolean).length)
  }
  return best
 }
 return [score(-1),score(1)]
}

// From a bent leg, along the posterior trunk and onto the shoulder.
// Foreshortening reverses the direction of motion in the image as the
// shoulders rise. Compare the path to the hip and shoulder coordinates,
// rather than requiring the ball to fall monotonically down the screen.
export function dorsalRolls(rows){
 const out=[]
 const braced=p=>p.braced?.every(n=>n>=4)&&p.braced.length===2
 const distance=(a,b)=>Math.hypot(a[4]-b[4],a[5]-b[5],a[6]-b[6])
 const point=(p,b)=>({...pos(p,b[0],b[1]),radius:p.s*b[2]/24,p,b})
 for(const [j,p] of rows.entries()){
  if(!braced(p)||p.f.tilt<135||p.shoulder.v<13||!p.reflect||out.some(e=>e.end>=p.t-.3))continue
  for(const seed of p.reflect){
   if(seed[2]<7||seed[3]<90||Math.abs(seed[0])>12||seed[1]>-1.65*seed[2]||seed[1]<-39)continue
   const origin=point(p,seed),path=[origin],r=origin.radius
   for(let k=j+1;k<rows.length&&rows[k].t-p.t<=1.14;k++){
    const q=rows[k],prev=path.at(-1),dt=q.t-prev.t
    if(dt>.155||q.t-rows[k-1].t>.066||q.f.conf<.24||Math.abs(q.s/p.s-1)>.54||
       dist(q,p,p.ratio)>r*3.5||dist(q,rows[k-1],p.ratio)>r*1.5)break
    const matches=(q.reflect||[]).filter(b=>b[2]>=7&&b[3]>=73&&distance(b,seed)<32)
     .map(b=>point(q,b)).filter(a=>Math.abs(a.radius/r-1)<.48&&
       dist(a,prev,p.ratio)<r*(.46+dt*10)&&a.b[1]<=5)
    const cost=a=>distance(a.b,seed)+dist(a,prev,p.ratio)*11/r
    const a=matches.sort((a,b)=>cost(a)-cost(b))[0]
    if(!a)continue
    if(dt>.11){
     const bridge=rows.slice(k-2,k).some(s=>s.glints?.some(([x,y,v])=>{
      const f=(s.t-prev.t)/dt
      const centre={x:prev.x+f*(a.x-prev.x),y:prev.y+f*(a.y-prev.y)}
      return v>=220&&dist(pos(s,x,y),centre,p.ratio)<r*1.5
     }))
     if(!bridge)break
    }
    path.push(a)
    if(q.f.tilt<35&&q.hands.length===2)break
   }
   if(path.length<11||length(path)<.57||path.filter(v=>v.b[3]>=95).length<3||
     path.some(a=>a.p.hands.some(h=>Math.hypot(h.u-a.b[0],h.v-a.b[1])<a.b[2]+2)))continue
   const supported=path.filter(a=>braced(a.p)&&a.p.f.tilt>100)
   const knee=supported.filter(({p,b})=>p.shoulder.v>14&&b[1]< -1.6*b[2])
   const back=supported.filter(({p,b})=>b[1]>=-1.33*b[2]&&Math.abs(b[0])<b[2]*2&&
     p.shoulder.v>b[1]+b[2]&&Math.abs(p.shoulder.u-b[0])<b[2]*1.4)
   const shoulder=path.filter(({p,b})=>p.f.tilt<66&&p.shoulder.v< -8&&b[1]< -24&&
     Math.hypot(b[0]-p.shoulder.u,b[1]-p.shoulder.v)<2.8*b[2])
   if(knee.length<3||length(knee)<.13||back.length<2||length(back)<.08||shoulder.length<3||
      knee.at(-1).t>=back[0].t||back.at(-1).t>=shoulder[0].t||supported.length<7||
      !knee.some(a=>a.p.f.leg?.y<a.p.y-1.2*a.p.s)||
      !shoulder.some(a=>a.p.hands.length===2&&a.p.f.tilt<35)||
      ![-1,1].some(dir=>shoulder.every(a=>(a.b[0]-a.p.shoulder.u)*dir>.34*a.b[2]))||
      Math.max(...back.map(a=>a.y))-Math.min(...knee.map(a=>a.y))<1.25*r||
      Math.max(...back.map(a=>a.y))-Math.min(...shoulder.map(a=>a.y))<1.5*r||
      Math.abs(shoulder.at(-1).x-origin.x)*p.ratio<r*1.55)continue
   const at=back.at(-1)
   out.push({...span(path),t:at.t,x:at.x,y:at.y,radius:at.radius,code:'daRoll',samples:path.length,
    criteria:['outsideVisualField','withoutHands'],
    metric:'다리 뒤에서 등과 어깨로 / 볼 '+path.length+'장 / 양팔 지지 '+supported.length+'장',
    why:'다리 뒤에서 등과 어깨 쪽으로 이동한 볼의 크기와 색을 대조했습니다. 양팔로 지지하다가 몸을 일으킬 때 손과 볼이 떨어져 있습니다. 무릎을 짚은 자세는 바닥 자세 조건으로 세지 않았습니다.'})
   break
  }
 }
 return out
}

// A small toss behind a supported side split may disappear behind the
// hip. Require an observed low release, the same coloured sphere rising
// on the far side of the hip, and control in the opposite hand. Missing
// wrist coordinates alone cannot establish either criterion.
export function rearTransfers(d,rows,dbs){
 if(d.type!=='볼'||d.cycle==='2022'||!d.balls?.length)return []
 const path=coloured(rows),out=[]
 const nearHand=(p,limit)=>p.hands.flatMap((h,i)=>Math.hypot(h.u-p.u,h.v-p.v)<=limit?
   [p.f.wrists?.[i]?.id]:[]).filter(Number.isInteger)
 for(const db of dbs.filter(e=>e.code==='sideHold'||e.code==='sideHelp')){
  const segment=path.filter(within(db.start,db.end))
  if(segment.length<8)continue
  for(let k=2;k<segment.length-4;k++){
   const a=segment[k],b=segment[k+1],dir=Math.sign(a.shoulder.u)
   if(b.t-a.t<.099||b.t-a.t>.26||!dir||a.v<10||a.v>28||a.u*dir<7||a.u*dir>29||
      b.v> -10||b.v< -32||Math.abs(b.u)>10||b.f.tilt<60||a.f.tilt<40||
      (a.u-b.u)*dir<8||a.quality<62||b.quality<62)continue
   const down=segment.slice(k-2,k+1)
   const from=nearHand(down[1],8)[0]
   if(!from||length(down)>.16||!nearHand(down[0],9).includes(from)||
      !nearHand(a,13).includes(from)||down[0].v>a.v-4||dir*(down[0].u-a.u)<5||
      !d.balls.some(p=>p.held&&Math.abs(p.t-a.t)<.12&&p.quality>20&&
       dist(pos(a,a.u,a.v),p,a.ratio)<.66*a.s))continue
   const up=segment.slice(k+1).filter(within(b.t,b.t+.34))
   const grasp=up.filter(p=>p.v<=b.v-13&&nearHand(p,9).some(n=>n!==from))
   if(up.length<5||grasp.length<2||length(grasp)<.049||grasp[0].t-b.t>.24||
      !b.hands.some((h,j)=>b.f.wrists[j]?.id!==from&&Math.hypot(h.u-b.u,h.v-b.v)>19)||
      up.slice(0,4).some((p,j)=>j&&(p.t-up[j-1].t>.081||p.v>up[j-1].v+1||
       Math.abs(p.u-up[j-1].u)>8))||up[2].v>b.v-9)continue
   const end=grasp[1].t
   const trace=rows.filter(within(a.t,end))
   if(!a.f.anchor||trace.length<7||trace.some((p,j)=>!p.f.anchor||Math.abs(p.s/a.s-1)>.26||
      Math.abs(p.f.anchor.x-a.f.anchor.x)*p.ratio>.26*a.s||
      j&&(p.t-trace[j-1].t>.079||dist(p,trace[j-1],p.ratio)>.46*a.s))||
      trace.filter(p=>p.f.wide>=155&&p.cross?.[0]>124&&p.f.tilt>55).length<5||
      !trace.some(p=>p.t>a.t&&p.t<b.t&&p.hands.some((h,j)=>p.f.wrists[j]?.id===from&&
       h.v>9&&dir*h.u<dir*a.u+3))||
      !trace.some(p=>p.t>=b.t&&p.hands.some((h,j)=>p.f.wrists[j]?.id===from&&
       h.v>4&&Math.abs(h.u)<17)))continue
   out.push({...pos(b,b.u,b.v),code:'daSmall',start:a.t,end,dbAt:db.t,
     criteria:['outsideVisualField','validDB'],samples:down.length+up.filter(p=>p.t<=end).length,
     metric:'사이드 밸런스 / 등 뒤 작은 던지기 / 반대 손 받기',
     why:'고정한 지지발과 수직으로 올린 다리를 기준으로 한 손이 몸 뒤로 들어갔습니다. 같은 색의 볼이 허리 반대편으로 솟아 다른 손에 닿는 과정을 추적했습니다. 가려진 순간의 팔 위치를 확인하세요.'})
   break
  }
 }
 return out
}

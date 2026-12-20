import {viewCycles,recoveredCycles,runningConflict} from './air-turns.mjs?v=261220e'
import {highPaths} from './apparatus-view.mjs?v=261220e'
// Measure a centred, 6-torso-wide crop. The two halves must be observed
// independently. A vertical line alone is not a split or a revolution.
const paths=[]
for(let dx=-16;dx<=16;dx+=4)for(let root=-6;root<=6;root+=3){
 const line=[]
 for(let d=11;d<=41;d+=3){
  const x=Math.round(root+dx*d/40),w=d<=21?10:7
  line.push([d,x,w])
 }
 paths.push({root,dx,line})
}
function ray(img,sign,horizontal){
 const step=horizontal?576:4
 let best=0,angle=0,offset=0
 for(const {root,dx,line} of paths){
  let hits=0,score=0,inner=0,outer=0
  for(const [d,x,w] of line){
   const i=41760+(horizontal?4*sign*d+576*x:576*sign*d+4*x)
   const a=i-w*step,b=i+w*step
   if(!img[a+3]||!img[b+3]||!img[i+3])continue
   let diff=0,match=0,side=0
   for(let c=i;c<i+3;c++){
    const l=img[c-w*step],r=img[c+w*step],mid=img[c]
    diff+=Math.min(Math.abs(l-mid),Math.abs(r-mid))
    match+=Math.abs(l-r)
    side+=Math.abs(img[c-2*step]-mid)+Math.abs(img[c+2*step]-mid)
   }
   if(diff<43||diff<match*.67||side>diff*1.4+55)continue
   hits++
   if(d<21)inner++
   if(d>30)outer++
   score+=Math.min(1,diff/168)
  }
  if(inner<2||outer<2||hits<6)continue
  const q=Math.round(hits*12+score*10)
  if(q>best){angle=dx;offset=root;best=q}
 }
 return [best,angle,offset]
}
export function crossSection(img){
 const up=ray(img,-1,false),down=ray(img,1,false)
 const left=ray(img,-1,true),right=ray(img,1,true)
 // Width of the two halves of a tilted torso, measured against the
 // background on the same scanline. A venue banner spans both sides.
 const flanks=[0,0]
 for(let y=56;y<89;y+=2)for(let x=13;x<=31;x+=2){
  const j=576*y+288
  for(let side=0;side<2;side++){
   const dx=side?4:-4,i=j+dx*x,h=j+dx*(x+20)
   if(!img[h+3]||!img[i+3])continue
   let dist=0,noise=0
   for(let k=0;k<3;k++){
    dist+=Math.abs(img[i+k]-img[h+k])
    noise+=Math.abs(img[h+k]-img[h+5*dx+k])
   }
   if(dist>=75+noise*.58)flanks[side]++
  }
 }
 return [...up,...down,...left,...right,...flanks]
}
export const validCross=v=>Array.isArray(v)&&v.length===14&&v.every((x,i)=>Number.isInteger(x)&&
 (i>=12?x>=0&&x<=170:i%3===0?x>=0&&x<=242:i%3===1?Math.abs(x)<=16&&x%4===0:Math.abs(x)<=6&&x%3===0))

const inside=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const elapsed=g=>g.length?g.at(-1).t-g[0].t:0
const median=v=>v.slice().sort((a,b)=>a-b)[v.length>>1]
const range=v=>v.length?Math.max(...v)-Math.min(...v):0
const intersects=(a,b,pad=0)=>(a.start??a.t)<=(b.end??b.t)+pad&&(a.end??a.t)>=(b.start??b.t)-pad
const hazardous=e=>['risk','support','fall','handReview','catch2','catch3'].includes(e.code)||/^drop/.test(e.code)
function groups(list,gap){
 const result=[]
 for(const p of list){
  if(!result.length||p.t-result.at(-1).at(-1).t>gap+1e-6)result.push([])
  result.at(-1).push(p)
 }
 return result
}
const interval=g=>({start:g[0].t,end:g.at(-1).t})
const raised=f=>f.height>.24&&f.wide>=146
const longAxis=p=>p.cross[0]>=106&&p.cross[3]>=106&&Math.abs(p.cross[1]+p.cross[4])<=20
const flank=p=>p.cross[13]-p.cross[12]
const geo=f=>({t:f.t,x:f.hips.x,y:f.hips.y})
const side=f=>Math.sign(f.shoulders.x-f.hips.x)
const equipment=d=>(d.type==='리본'?d.ribbon:d.type==='볼'?d.balls:d.apparatus)||[]
function manipulations(d,span){
 const points=equipment(d).filter(inside(span.start-.045,span.end+.045)).filter(p=>
  d.type==='리본'?p.length>1.1&&p.gap<=1.8:d.type==='곤봉'?p.score>=350&&Math.hypot(p.bx,p.by)<3.5:
  d.type==='볼'?p.quality>=20&&Math.hypot(p.bx,p.by)<3.1:p.count>=22&&p.r>0)
 return new Set(points.map(p=>p.t)).size>=2&&elapsed(points)>=.095&&
  (d.type==='리본'?range(points.map(p=>p.width))+range(points.map(p=>p.height))>.032:
   Math.hypot(range(points.map(p=>p.bx)),range(points.map(p=>p.by)))>.43||
   d.type==='곤봉'&&Math.hypot(range(points.map(p=>p.dx)),range(points.map(p=>p.dy)))>.86)
}
function opposing(g,dir,mindelta,maxdelta){
 let last=0
 const runs=[]
 for(const p of g){
  const sign=dir(p)
  if(!sign)continue
  if(sign===last){runs.at(-1).push(p);continue}
  if(runs.length&&p.t-runs.at(-1)[0].t<mindelta)continue
  if(runs.length&&p.t-runs.at(-1).at(-1).t>maxdelta)break
  runs.push([p]);last=sign
 }
 return runs
}
// A run of leg observations is verified against an independent contrast
// profile. The upper limb and the support must coincide in time. For turns
// use actual returns to the starting side, never elapsed time / a period.
function splitPhases(d,events,table,rows){
 const f=d.frames,out=[]
 for(const g of groups(f.filter(p=>p.conf>=.21&&(p.height>.28||p.tilt>=68&&p.tilt<150)),.353)){
  if(elapsed(g)<.31||elapsed(g)>5.2||g.length<5)continue
  const window=interval(g),{start,end}=window
  if(events.some(e=>hazardous(e)&&intersects(window,e,.1)))continue
  const local=rows.filter(inside(start-.025,end+.025)),axis=local.filter(longAxis)
  const anchors=g.filter(p=>p.anchor&&p.anchor.y>p.hips.y+1.19*p.size)
  const highs=g.filter(raised)
  if(axis.length<4||elapsed(axis)<.23||anchors.length<3||highs.length<3||
     !highs.some(p=>p.wide>=160)||!manipulations(d,window))continue
  const size=median(g.map(p=>p.size)),r=g[0].ratio
  // Smooth camera following may carry the whole figure several
  // torso lengths across the frame. Reject cuts, not cumulative panning.
  const moving=range(g.map(p=>p.hips.x))*r>2.5*size
  if(range(g.map(p=>p.hips.y))>1.46*size||moving&&(
    axis.length<12||anchors.length<6||elapsed(g)<1.5||
    local.some((q,i)=>i&&(q.t-local[i-1].t>.175||Math.hypot((q.x-local[i-1].x)*r,q.y-local[i-1].y)>1.28*size))))continue
  const grip=g.filter(p=>p.wrists?.some(w=>w.y<p.hips.y-1.23*size&&Math.abs(w.x-p.hips.x)*r<.85*size))
  const parent=events.find(e=>table[e.code]?.[2]>0&&table[e.code][0]!=='수구'&&intersects(window,e,.055))
  const point=highs.reduce((a,b)=>a.wide>b.wide?a:b)
  const metrics='다리 양쪽 윤곽 '+axis.length+'장 / 지지발 '+anchors.length+'장'
  const broad=g.filter(p=>p.tilt>=52&&p.tilt<147)
  const swings=opposing(local,p=>Math.abs(flank(p))>27&&(p.cross[3]>=100||p.cross[0]>=140&&moving)?Math.sign(flank(p)):0,.155,.43)
  const confirmed=swings.filter(seg=>seg.length>=2&&broad.some(q=>side(q)===Math.sign(flank(seg[0]))&&
   q.t>=seg[0].t-.065&&q.t<=seg.at(-1).t+.065))
  const phases=opposing(confirmed.map(a=>a[a.length>>1]),p=>Math.sign(flank(p)),.14,.55)
  if(phases.length>=3&&broad.length>=5&&elapsed(highs)>=.34){
   const n=phases.length-1
   const assisted=grip.length>=2&&g.some(p=>p.wrists?.some(w=>w.y>p.hips.y+.48*size))
   const code=assisted?'sideSplitTurn':'pencheTurn'
   if(assisted&&(!g.some(p=>p.tilt>72&&p.tilt<105)||!grip.some(p=>p.tilt>=52)))continue
   if(!assisted&&(broad.filter(p=>p.tilt>=85).length<5||grip.length||elapsed(broad)<1.05))continue
   const rotations=assisted?n:Math.floor(n/2)
   if(parent&&(parent.code!==code||!Number.isInteger(parent.rotations)||rotations<=parent.rotations||
      !inside(start,end)(parent)||parent.components))continue
   const detail={code,rotations,...window,metric:(assisted?n*180+'°':rotations+'회전')+' / '+metrics,
    why:'지지 다리와 들어 올린 다리의 윤곽, 양쪽으로 번갈아 보이는 상체 방향을 함께 추적했습니다. 수구 이동과 손의 보조 여부를 대조했습니다.'}
   if(parent)Object.assign(parent,detail,{start:Math.min(parent.start,start),end:Math.max(parent.end,end)})
   else out.push({...geo(point),...detail})
   continue
  }
  if(moving||parent||elapsed(highs)<.295||elapsed(g)>1.55||
    range(anchors.map(p=>p.anchor.x))*r>.5*size||highs.length<4)continue
  const upright=g.filter(p=>p.tilt<30)
  if(upright.length>=.85*g.length&&grip.length>=4&&highs.filter(p=>p.anchor).length>=4){
   const hands=grip.map(p=>({...p,u:median(p.wrists.filter(w=>w.y<p.hips.y-1.23*size).map(w=>(w.x-p.hips.x)*r/size))}))
   const turns=opposing(hands,p=>Math.abs(p.u)>.25?Math.sign(p.u):0,.14,.45)
   const vertical=turns.length>=3&&g.some(p=>p.facing>.05)&&g.some(p=>p.facing<-.3)
   if(turns.length>=2&&!vertical)continue
   if(vertical||elapsed(highs)>=.4&&g.every(p=>p.facing<=0||g.every(a=>a.facing>=0))){
    out.push({...geo(point),...window,code:vertical?'splitPivotHeld':'balance',
     ...(vertical?{rotations:Math.floor((turns.length-1)/2)}:{}),
     metric:metrics+' / 위쪽 손 '+hands.length+'장',
     why:'직립 스플릿에서 지지발과 높은 손의 위치를 추적하고 수구 방향 전환을 확인했습니다. 손의 보조와 발꿈치를 확인하세요.'})
   }
   continue
  }
  const hold=highs.filter(p=>p.tilt>=66&&p.tilt<=108&&p.anchor)
  if(hold.length>=4&&elapsed(hold)>=.24&&grip.length>=1&&
     hold.every(p=>side(p)===side(hold[0]))&&axis.length>=6&&
     local.filter(p=>flank(p)*side(hold[0])>20).length>=6&&
     events.some(e=>['sideReview','inclineReview'].includes(e.code)&&intersects(e,window,.1))){
   out.push({...geo(point),...window,code:'frontHeld',metric:metrics+' / 최대 '+Math.round(point.wide)+'°',
    why:'지지 다리와 위쪽 다리가 나란히 펴져 있고 높은 손과 수구 이동이 이어집니다. 스플릿 방향과 손의 보조를 확인하세요.'})
  }
 }
 return out
}
export function kineticEvents(d,events,table){
 if(d.cycle==='2022'||!d.actionView?.length||!d.frames?.length)return []
 const rows=d.actionView.filter(p=>p.cross)
 if(rows.length<6)return []
 classifyRear(d,events,rows)
 const out=splitPhases(d,events,table,rows)
 out.push(...verticalTurns(d,rows,[...events,...out],table))
 out.push(...backLine(d,rows,[...events,...out],table))
 if(d.type==='볼'&&d.balls?.length)out.push(...controlledLift(d,rows,[...events,...out],table))
 turningSequence(d,rows,[...events,...out],table)
 out.push(...revolvingLeg(d,rows,[...events,...out],table))
 if(d.objectView?.sky?.length){
  const arcs=highPaths(d.objectView.sky,d.w/d.h)
  out.push(...airborneCycles(d,[...events,...out],table,arcs))
  out.push(...recoveredCycles(d,arcs,[...events,...out],table))
 }
 return out
}

// Upright turn components. Count a crossed shoulder profile only when it
// is bracketed by returns to the same orientation. A cut or a pause
// breaks a run, and a bobbing knee cannot complete a turn.
export function shoulderCycles(frames){
 const segments=groups(frames.filter(f=>f.conf>=.20&&f.tilt<38&&Math.abs(f.facing)>.235),.34)
 const valid=[]
 for(const g of segments){
  const runs=opposing(g,p=>Math.sign(p.facing),.085,.35)
  const turns=[]
  for(let k=0;k+2<runs.length;k+=2){
   const a=runs[k].at(-1),z=runs[k+2][0],b=runs[k+1]
   const mid=b.reduce((x,y)=>Math.abs(x.facing)>Math.abs(y.facing)?x:y)
   const area=frames.filter(inside(a.t,z.t)),s=median(area.map(f=>f.size))
   if(z.t-a.t<.185||z.t-a.t>1||z.t-mid.t<.075||mid.t-a.t<.075||
      Math.abs(mid.facing)<.31||area.filter(f=>f.anchor).length<2||
      area.some((p,i)=>p.tilt>55||Math.abs(p.hips.y-a.hips.y)>1.25*s||
       i&&(p.t-area[i-1].t>.217||Math.abs(p.hips.x-area[i-1].hips.x)*p.ratio>1.28*s)))continue
   turns.push({start:a.t,end:z.t,t:mid.t,mid})
  }
  for(const part of groups(turns,.96))valid.push(part)
 }
 return valid.sort((a,b)=>b.length-a.length)[0]||[]
}
function movingDisk(section,first){
 const points=section.filter(inside(first.start,first.end))
 for(const row of points){
  for(const [x,y,,w,r,g,b] of row.disks||[]){
   if(w<73||Math.abs(x)>42||y>=0||y< -39||Math.max(r,g,b)-Math.min(r,g,b)<65)continue
   const path=[{t:row.t,x,y}]
   for(const p of points){
    const last=path.at(-1)
    if(p.t<=last.t||p.t-last.t>.11)continue
    const hit=p.disks.find(([u,v,,q,R,G,B])=>q>=61&&Math.hypot(u-last.x,v-last.y)<14&&
     Math.abs((R-G)-(r-g))+Math.abs((B-G)-(b-g))<110)
    if(hit)path.push({t:p.t,x:hit[0],y:hit[1]})
   }
   if(path.length>=5&&elapsed(path)>=.19&&range(path.map(p=>p.x))>=14)return true
  }
 }
 return false
}
function turningSequence(d,rows,events,table){
 for(const db of events.filter(e=>['fouettePair','fouetteSpin','fouettePasse'].includes(e.code)&&e.end-e.start>=2.4)){
  if(db.components||events.some(e=>hazardous(e)&&!['dropReview','dropPath','dropLoose'].includes(e.code)&&intersects(e,db)))continue
  const g=d.frames.filter(inside(db.start,db.end))
  if(!g.length||g.some((p,k)=>p.tilt>55||k&&p.t-g[k-1].t>.27))continue
  const turns=shoulderCycles(g)
  if(turns.length<4||elapsed(turns)<1.48||turns.some((p,j)=>j&&p.t-turns[j-1].t<.27))continue
  const section=rows.filter(inside(db.start,db.end))
  const verified=turns.map(p=>{
   const near=g.filter(inside(p.t-.32,p.t+.32))
   const mark=section.filter(inside(p.t-.32,p.t+.32)).find(q=>q.cross[3]>110&&
    Math.max(q.cross[6],q.cross[9])>=122&&Math.abs(q.cross[6]-q.cross[9])>63&&
    near.some(f=>Math.abs(f.t-q.t)<.076&&f.anchor&&f.swing===Math.sign(q.cross[9]-q.cross[6])))
   return {p,mark,open:near.some(q=>q.anchor&&q.swing&&q.wide>=63&&q.wide<=117)}
  })
  const openings=verified.filter(x=>x.open).length
  const parallel=new Set(verified.map(q=>q.mark?.t).filter(Number.isFinite))
  const first={start:db.start,end:Math.min(turns[1].end,db.start+1.6)}
  if(openings<turns.length*.68||parallel.size<3||
     !manipulations(d,first)&&!movingDisk(section,first))continue
  if(db.code==='fouetteSpin'&&events.some(e=>table[e.code]?.[2]>0&&table[e.code][0]!=='수구'&&intersects(e,db)))continue
  const rotations=Math.min(10,turns.length)
  if(rotations<=(db.rotations||0))continue
  // Distinguish an open leg in plié from a leg held straight during
  // the actual spin. Retain the lower passé value when the latter is hidden.
  const stretched=turns.filter(p=>section.some(q=>Math.abs(p.t-q.t)<.105&&
   q.cross[3]>100&&Math.abs(q.cross[9]-q.cross[6])>=110)).length
  const extended=turns.filter(p=>g.some(q=>Math.abs(q.t-p.t)<.105&&q.stretched&&
   Math.abs(q.elevation)<=18&&q.anchor&&q.wide>63&&q.wide<117)).length
  const code=stretched>=turns.length*.68&&extended>=turns.length*.5&&db.code!=='fouettePasse'?'fouettePair':'fouettePasse'
  if(db.code==='fouettePair'&&code==='fouettePasse'&&rotations<=db.rotations+1)continue
  Object.assign(db,{code,rotations,metric:'어깨 방향 복귀 '+rotations+'회 / 다리 윤곽 '+parallel.size+'회',
   why:'기존의 다리 방향 검출과 별도로 양 어깨가 반대 방향을 거쳐 돌아오는 순서를 셌습니다. 지지발과 처음 두 구간의 수구 움직임을 대조했습니다. 다리 모양과 각 회전의 완성 여부를 확인하세요.'})
 }
}

// Combine a high arc with upright resets. Use only the tracked interval,
// and require evidence of a release and a reception on the same axis.
function airborneCycles(d,events,table,paths){
 const out=[],r=d.w/d.h
 for(const {g,top,peak,k} of paths){
  if(g.length<24||elapsed(g)<1.23||Math.min(peak-g[0].t,g.at(-1).t-peak)<.46)continue
  const a=g[0],z=g.at(-1),part=d.frames.filter(inside(a.t,z.t))
  if(part.length<11||elapsed(part)<1.03||part.filter(p=>p.anchor).length<8)continue
  const s=median(part.map(p=>p.size)),y=median(part.map(p=>p.hips.y))
  if(s>.087||y-top.y<9*s||y<.51||Math.abs(a.x-part[0].hips.x)*r>3.4*s||
    Math.abs(z.x-part.at(-1).hips.x)*r>2.72*s||part.some((p,i)=>p.tilt>45||
     Math.abs(p.hips.y-y)>1.3*s||i&&p.t-part[i-1].t>.235))continue
  const half=Math.sqrt((y-s-top.y)/k)
  const before=peak-half,after=peak+half
  if(before>a.t+.13||after<z.t-.13||after-z.t>.52||a.t-before>.52)continue
  const turns=[]
  for(const p of shoulderCycles(part)){
   if(turns.length&&p.t-turns.at(-1).t<.27)break
   turns.push(p)
  }
  if(turns.length<2||elapsed(turns)<.345)continue
  const span={start:Math.min(a.t,before),end:Math.max(z.t,after)}
  if([...events,...out].some(e=>intersects(e,span,.075)&&(hazardous(e)||table[e.code]?.[2]>0)))continue
  const near=t=>d.frames.filter(inside(t-.33,t+.32)).filter(f=>Math.abs(f.size/s-1)<.6&&f.conf>=.225)
  const high=t=>near(t).some(p=>p.wrist&&p.wrist.y<p.shoulders.y-.18*s)
  const gear=t=>equipment(d).filter(inside(t-.38,t+.48)).some(p=>p.held||p.score>=320)
  if(!high(before)&&!gear(before)||!high(after)&&!gear(after))continue
  const detail=turns.length>=3&&elapsed(turns)>=.84
  const mark=turns[1].mid
  if(runningConflict(part,d.actionView.filter(inside(a.t,z.t)))){
   out.push({...geo(mark),...span,code:'flightReview',metric:'높은 궤적 '+g.length+'장 / 앞뒤 전환 불확실',
    why:'팔을 든 채 무릎을 번갈아 올리는 구간입니다. 어깨의 좌우 표시는 바뀌지만 상체가 두 바퀴 돌아온 단서가 부족해 회전 점수를 보류했습니다.'})
   continue
  }
  out.push({...geo(mark),...span,code:'risk',...(detail?{extraTurn:true}:{}),
   metric:'높은 궤적 '+g.length+'장 / 비행 중 '+(detail?3:2)+'회전',
   why:'포물선 상승과 하강, 던지기와 받기 위치, 지지발과 어깨의 앞뒤 전환을 대조했습니다. 같은 비행은 수구난도로 다시 더하지 않습니다. 최종 손 접촉을 확인하세요.'})
 }
 return out
}

// A fixed back split may be projected as an inversion with *both* feet
// missing. Require collinear upper and lower contours throughout, entry
// and exit on foot, plus a separately tracked technical element.
function backLine(d,rows,events,table){
 const out=[]
 if(!['볼','후프','곤봉'].includes(d.type))return out
 const holds=groups(rows.filter(longAxis),.16)
 for(const g of holds){
  if(g.length<7||elapsed(g)<.32||elapsed(g)>2.42)continue
  const span=interval(g),{start,end}=span
  if([...events,...out].some(e=>(hazardous(e)||table[e.code]?.[2]>0&&table[e.code][0]!=='수구')&&intersects(e,span,.22)))continue
  const work=d.frames.filter(inside(start-.15,end+.15))
  const low=work.filter(p=>p.tilt>105&&p.tilt<157&&p.conf>.21)
  if(low.length<4||elapsed(low)<.26||range(low.map(side))||
   !low.some(p=>p.height>.7&&p.wide>148)||!low.some(p=>p.tilt>=119))continue
  const s=median(g.map(p=>p.s)),r=work[0].ratio
  if(range(g.map(p=>p.x))*r>.8*s||range(g.map(p=>p.y))>.65*s||
   g.some(p=>Math.abs(p.s/s-1)>.41)||!work.some(p=>p.anchor)||
   !d.frames.some(p=>p.t<=start&&p.t>=start-.52&&p.anchor)||
   !d.frames.some(p=>p.t>=end&&p.t<=end+.56&&p.anchor)||
   work.some(p=>p.wrists?.some(w=>w.y-p.hips.y>1.46*s)&&p.tilt>142))continue
  const mark=low.find(p=>p.wide>148&&p.height>.7)
  const moving=manipulations(d,{start:start-.18,end:end+.18})
  if(!moving)continue
  const hands=low.filter(p=>p.wrists?.some(w=>w.y<p.hips.y-.8*s))
  if(hands.length)continue
  const aligned=g.filter(q=>Math.abs(q.cross[1]+q.cross[4])<=12)
  if(aligned.length<g.length*.65||elapsed(aligned)<.27)continue
  out.push({...geo(mark),start:Math.min(mark.t,start),end:Math.max(end,mark.t),code:'backFree',
   metric:'다리 윤곽 '+aligned.length+'장 / 상체 '+Math.round(median(low.map(p=>p.tilt)))+'°',
   why:'상체를 수평 아래로 기울인 동안 지지 다리와 위쪽 다리의 윤곽이 일직선에 가깝게 이어집니다. 손의 보조와 수구 이동, 지지발을 확인하세요.'})
 }
 return out
}

// Match each distinct camera observation once, even when the second
// pass of the pose estimator supplied three samples around that image.
function projections(frames,rows){
 const pairs=[]
 let i=0,last
 for(const p of rows){
  while(i+1<frames.length&&Math.abs(p.t-frames[i+1].t)<Math.abs(p.t-frames[i].t))i++
  const f=frames[i]
  if(!p.cross||!f||f===last||!f.hips||!f.shoulders||!(f.size>0)||f.conf<.24||
    Math.abs(f.t-p.t)>.027||Math.abs(p.s/f.size-1)>.45)continue
  last=f
  pairs.push({...f,c:p.cross})
 }
 return pairs
}
const degrees=(y,x)=>Math.atan2(y,x)*180/Math.PI
function smooth(g){
 return g.every((p,i)=>!i||p.t-g[i-1].t<=.16&&Math.abs(p.size/g[i-1].size-1)<.39&&
  Math.hypot((p.hips.x-g[i-1].hips.x)*p.ratio,p.hips.y-g[i-1].hips.y)<1.27*p.size)
}
const reach=f=>f.leg&&f.anchor&&f.swing&&f.tilt<37&&f.wide>55&&f.wide<120&&
 f.c[3]>=103&&Math.max(f.c[6],f.c[9])>=115&&Math.sign(f.c[9]-f.c[6])===f.swing&&
 Math.abs(f.c[9]-f.c[6])>44&&Math.abs(f.leg.x-f.hips.x)*f.ratio>=.68*f.size
function levelDeviation(g){
 // Compare the whole extended limb, its thigh and its contour. A bent
 // leg changing into passé has a different ankle elevation.
 const seen=[]
 for(const f of g.filter(reach)){
  const j=f.swing>0?9:6
  const limb=-f.elevation
  const knee=degrees(f.leg.y-f.hips.y,Math.abs(f.leg.x-f.hips.x)*f.ratio)
  const edge=degrees(f.c[j+1]+f.c[j+2],40)
  if(!Number.isFinite(limb)||Math.abs(knee-limb)>6||Math.abs(edge-limb)>6||
    Math.abs(limb)>20||Math.abs(limb)<4||Math.sign(knee)!==Math.sign(limb)||Math.sign(edge)!==Math.sign(limb))continue
  seen.push({...f,deg:median([limb,knee,edge])})
 }
 for(const sign of [-1,1]){
  const cluster=seen.filter(p=>sign*p.deg>=5)
  if(cluster.length<3||elapsed(cluster)<.19)continue
  const value=median(cluster.map(q=>q.deg))
  const matching=cluster.filter(q=>Math.abs(q.deg-value)<4)
  if(matching.length<3||elapsed(matching)<.19||Math.abs(value)>20)continue
  const best=matching.find(p=>p.deg===value)
  return {...geo(best),x:best.leg.x,y:best.leg.y,code:matching.every(p=>Math.abs(p.deg)>10)?'legLower':'legLow',
   metric:'수평 편차 '+Math.abs(value).toFixed(1)+'° / '+matching.length+'장',
   why:'포에테에서 다리를 펼친 순간의 허벅지와 발목, 영상 윤곽에서 같은 방향의 편차가 반복됐습니다. 접는 단계는 제외했습니다.'}
 }
}
export function formErrors(d,events){
 if(!d.actionView?.length||!d.frames?.length||d.cycle==='2022')return []
 const obs=projections(d.frames,d.actionView),out=[]
 for(const db of events){
  if(!(db.end-db.start>.28)||db.evidenceStatus==='unresolved'||db.airReview||
    events.some(e=>hazardous(e)&&intersects(e,db)))continue
  const linked=codes=>[...events,...out].some(e=>codes.includes(e.code)&&intersects(e,db,.12))
  const g=obs.filter(inside(db.start,db.end))
  if(g.length<4)continue
  if(['fouettePair','fouettePasse'].includes(db.code)){
   if(linked(['legLow','legLower','legLarge']))continue
   const fault=levelDeviation(g)
   if(fault)out.push({...fault,start:db.start,end:db.end})
   continue
  }
  const pivot=['pencheTurn','sideSplitTurn','splitPivotFree','splitPivotHeld'].includes(db.code)
  if(!pivot&&!['sideHold','sideHelp','frontFree','frontHeld','uprightFree','backFree','backHeld','deepFront'].includes(db.code))continue
  const core=g.filter(f=>f.anchor&&f.height>.31&&f.wide>=155&&f.c[0]>=100&&f.c[3]>=100&&
   f.anchor.y-f.hips.y>1.16*f.size&&f.t>db.start+.045&&f.t<db.end-.045)
  if(core.length<3||elapsed(core)<.16)continue
  const profile=core.filter(p=>Math.abs(p.shoulders.x-p.hips.x)*p.ratio>.85*p.size&&p.tilt>66&&p.tilt<115)
  if(['sideHold','sideHelp','frontHeld','frontFree','sideSplitTurn'].includes(db.code)&&
    !linked(['torsoSmall','torsoMedium','torsoLarge'])&&profile.length>=3){
   // The entrance and exit are usually more inclined than the actual
   // hold. Compare stable stretches and use the one NEAREST horizontal.
   // An isolated peak or an occluded torso cannot create a penalty.
   const stable=[]
   for(const block of groups(profile,.16))for(let i=0;i+2<block.length;i++){
    const part=block.slice(i).filter(f=>f.t<=block[i].t+.32)
    if(part.length>=3&&elapsed(part)>=.16&&smooth(part)&&range(part.map(p=>p.tilt))<9&&
     part.every(p=>side(p)===side(part[0])&&p.conf>=.32))stable.push(part)
   }
   const gap=g=>Math.abs(median(g.map(p=>p.tilt))-90)
   const group=stable.sort((a,b)=>gap(a)-gap(b)||elapsed(b)-elapsed(a))[0]||profile
   const v=median(group.map(p=>p.tilt)),off=Math.round(Math.abs(v-90))
   if(elapsed(group)>=.16&&smooth(group)&&range(group.map(p=>p.tilt))<9&&off>=5&&off<=20&&
    group.every(p=>Math.abs(p.tilt-90)>3&&side(p)===side(group[0])&&p.conf>=.32)){
    const point=group.find(p=>p.tilt===v)
    out.push({...geo(point),...interval(group),x:point.shoulders.x,y:point.shoulders.y,
     code:off>10?'torsoMedium':'torsoSmall',metric:'상체 수평 편차 '+off+'° / '+group.length+'장',
     why:'세로로 뻗은 두 다리와 지지발이 보이는 고정 구간에서 어깨와 골반을 잇는 선의 기울기를 비교했습니다. 원근에 의한 투영 오차를 확인하세요.'})
   }
  }
  if(linked(['pivotSmall','pivotMedium','balanceSmall','balanceMedium']))continue
  const line=core.map(f=>({...f,dev:180-f.wide,edge:Math.abs(degrees(f.c[1],40)+degrees(f.c[4],40))}))
  const agree=line.filter(p=>p.dev>=4&&p.dev<=20&&p.edge>=4&&Math.abs(p.dev-p.edge)<6&&p.conf>=.3)
  if(agree.length<3||elapsed(agree)<.15||agree.length<line.length*.6)continue
  const value=median(agree.map(p=>p.dev)),point=agree.find(p=>p.dev===value)
  if(range(agree.map(p=>p.dev))>8||!pivot&&core.some(f=>f.wide>177))continue
  out.push({...geo(point),...interval(agree),code:(pivot?'pivot':'balance')+(value>10?'Medium':'Small'),
   metric:'다리 벌림 '+Math.round(180-value)+'° / '+agree.length+'장',
   why:'지지발이 보이는 동안 두 허벅지 사이의 각도와 위아래 다리의 윤곽을 대조했습니다. 같은 구간은 한 번만 감점했습니다.'})
 }
 return out
}

// Distinguish profile back splits from frontal side balances. A profile
// with both shoulders superimposed, a forward fold and an arm trailing
// behind the hips is not a second instance of a later side balance.
function classifyRear(d,events,rows){
 for(const e of events.filter(p=>p.code==='sideHold'&&!p.manual&&p.end>p.start)){
  const g=d.frames.filter(inside(e.start,e.end))
  const folded=g.filter(f=>f.tilt>=100&&f.tilt<140&&Math.abs(f.facing)<.21&&f.conf>=.22)
  if(folded.length<5||elapsed(folded)<.31||range(folded.map(side))||
    folded.filter(p=>p.anchor&&raised(p)).length<3||
    !folded.some(p=>p.wrists?.some(w=>(w.x-p.hips.x)*p.ratio*side(p)<-.27*p.size&&w.y>p.hips.y))||
    folded.some(p=>p.wrists?.some(w=>w.y<p.hips.y-p.size))||
    rows.filter(inside(e.start,e.end)).filter(longAxis).length<4)continue
  const dir=side(folded[0])
  const low=g.filter(f=>f.tilt>90&&f.wrists?.some(w=>(w.x-f.hips.x)*f.ratio*dir>.58*f.size&&w.y>f.hips.y+1.18*f.size))
  if(!low.length||low[0].t>=folded.at(-1).t-.17)continue
  Object.assign(e,{code:'backFree',why:'두 어깨가 포개지는 옆모습에서 앞으로 숙이며 다리를 뒤로 올렸습니다. 손이 바닥 쪽에서 골반 뒤쪽으로 이동한 순서를 대조했습니다.'})
 }
}
// A raised knee can disappear behind the upper arm on each half turn.
// Bridge only gaps covered by the independent vertical contour AND a
// continuous standing support. Never manufacture unseen revolutions.
function verticalTurns(d,rows,events,table){
 const out=[]
 const poses=d.frames.filter(f=>f.conf>.21&&f.tilt<32&&f.anchor&&f.anchor.y>f.hips.y+1.22*f.size)
 for(const g of groups(poses,.212)){
  if(g.length<9)continue
  const lifted=g.filter(f=>f.height>.5&&f.wide>155&&f.wrists?.some(w=>w.y<f.hips.y-1.45*f.size))
  for(const high of groups(lifted,.66)){
   if(high.length<6||elapsed(high)<.78||elapsed(high)>4.5)continue
   const window=interval(high)
   if([...events,...out].some(e=>intersects(e,window,.1)&&(hazardous(e)||table[e.code]?.[2]>0&&table[e.code]?.[0]!=='수구')))continue
   const section=g.filter(inside(window.start,window.end)),r=section[0].ratio,s=median(section.map(q=>q.size))
   if(range(section.map(f=>f.hips.x))*r>.85*s||range(section.map(f=>f.hips.y))>.67*s||
     section.some(f=>Math.abs(f.size/s-1)>.45)||!manipulations(d,window))continue
   const axis=rows.filter(inside(window.start,window.end)).filter(longAxis)
   if(axis.length<10||elapsed(axis)<elapsed(high)*.68||axis.some((p,j)=>j&&p.t-axis[j-1].t>.32))continue
   const signals=high.map(f=>({...f,dir:median(f.wrists.filter(w=>w.y<f.hips.y-1.45*f.size).map(w=>(w.x-f.hips.x)*r/s))}))
   const phases=opposing(signals,f=>Math.abs(f.dir)>.22&&Math.abs(f.dir)<.93?Math.sign(f.dir):0,.135,.66)
   if(phases.length<3||phases.filter(p=>p.length>=2).length<2||
     !section.some(f=>Math.abs(f.facing)<.22)||!section.some(f=>Math.abs(f.facing)>.51)||
     signals.filter(p=>p.wrists.length>1).length<2)continue
   const rotations=Math.min(10,Math.floor((phases.length-1)/2))
   const peak=high.reduce((a,b)=>a.wide>b.wide?a:b)
   out.push({...window,...geo(peak),code:'splitPivotHeld',rotations,
    metric:'위쪽 손 방향 '+(2*rotations)+'회 전환 / 두 다리 윤곽 '+axis.length+'장',
    why:'다리를 잡은 손이 몸통 양옆으로 돌아온 구간에서 수구 움직임과 지지발을 확인했습니다. 손 위치가 가려지면 두 다리가 수직으로 이어지는 구간만 연결했습니다.'})
  }
 }
 return out
}

// For a back split close to the floor, the raised knee may be hidden by
// the pelvis. Validate the long leg contours against the moments in
// which both thighs are visible and a controlled change of ball height.
function controlledLift(d,rows,events,table){
 const out=[]
 for(const g of groups(rows.filter(q=>q.cross[0]>133&&q.cross[3]>118&&Math.abs(flank(q))>25),.12)){
  if(elapsed(g)<.85||elapsed(g)>3.5||g.length<16)continue
  const s=median(g.map(p=>p.s)),r=d.w/d.h,dir=Math.sign(flank(g[0]))
  if(range(g.map(p=>p.x))*r>s*.7||range(g.map(p=>p.y))>s*.62||
    g.some(p=>Math.sign(flank(p))!==dir||Math.abs(p.s/s-1)>.49))continue
  const work=d.frames.filter(inside(g[0].t,g.at(-1).t))
  const shape=work.filter(f=>f.tilt>94&&f.tilt<139&&side(f)===dir&&raised(f)&&f.conf>=.25)
  if(shape.length<6||elapsed(shape)<.66||shape.filter(p=>p.wide>=165).length<5||
     shape.some((p,j)=>j&&p.t-shape[j-1].t>.51)||shape.filter(p=>p.anchor).length<3||
     work.some(p=>p.tilt>=151||p.wrists?.some(w=>w.y<p.hips.y-s)))continue
  const span=interval(shape)
  if([...events,...out].some(e=>intersects(e,span,.2)&&(hazardous(e)||table[e.code]?.[2]>0&&table[e.code][0]!=='수구')))continue
  const balls=d.balls.filter(inside(span.start,span.end)).filter(p=>p.quality>=22&&p.bx*dir>.53&&p.by>1&&p.by<2.6)
  if(balls.length<8||elapsed(balls)<.65||!balls.some(b=>b.held&&b.by>=1.8)||
    balls.some((p,j)=>j&&p.t-balls[j-1].t>.231))continue
  const lift=balls.filter(q=>q.by<1.58&&q.held&&work.some(f=>Math.abs(f.t-q.t)<.04&&
   f.wrists?.some(w=>Math.hypot((w.x-q.x)*r,w.y-q.y)<s*.52)))
  const low=balls.filter(q=>q.held&&q.t<lift[0]?.t&&q.by>1.8)
  if(low.length<3||lift.length<2||elapsed(lift)<.085||median(low.map(q=>q.y))-median(lift.map(q=>q.y))<s*.28)continue
  const p=shape.reduce((a,b)=>a.wide>b.wide?a:b)
  out.push({...geo(p),...span,code:'backFree',
   metric:'두 다리 윤곽 '+g.length+'장 / 볼 이동 '+balls.length+'장',
   why:'한쪽 다리를 뒤로 올린 채 앞으로 숙이고 바닥 부근의 볼을 들어 올렸습니다. 볼이 손과 함께 움직이는 동안 세로 윤곽과 지지발을 대조했습니다. 볼에 체중을 실었는지 확인하세요.'})
 }
 return out
}

// Frontal occlusion can hide a knee when the extended leg points towards
// the camera. Count complete returns of the *observed* leg line only.
// A second mask and the support leg must corroborate each side view.
function sideViews(rows){
 const runs=[]
 for(const p of rows){
  if(!p.profile||p.cross[3]<135||Math.abs(p.cross[4])>12)continue
  const dir=p.cross[6]>p.cross[9]?-1:1,k=dir<0?6:9,j=k-6
  if(p.cross[k]<150||p.cross[15-k]>85)continue
  let g=runs.at(-1)
  if(!g||p.t-g.end>.115||g.dir!==dir){
   g={dir,start:p.t,end:p.t,views:[],hits:[]}
   runs.push(g)
  }
  g.end=p.t;g.views.push(p)
  const angle=p.profile[j+1]+p.profile[j+2],line=p.cross[k+1]+p.cross[k+2]
  if(p.profile[j]>=120&&p.profile[3-j]<85&&Math.abs(angle-line)<=9&&Math.abs(angle)<=24)g.hits.push(p)
 }
 return runs.filter(g=>g.views.length>=2&&g.hits.length).map(g=>({...g,t:(g.start+g.end)/2}))
}
// Alternating traces on *both* sides, corroborated by the full-frame
// ribbon tracker. A static floor logo cannot satisfy the alternation.
function travellingSilk(d,rows,span){
 const seen=d.ribbon?.filter(inside(span.start-.05,span.end+.05)).filter(p=>p.length>=1&&p.gap<=1.5)||[]
 if(seen.length<2||elapsed(seen)<.23||range(seen.map(p=>p.x))<.01)return false
 let dir=0,changes=0,last=-1
 for(const p of rows.filter(inside(span.start,span.end))){
  const scores=[1,3].map(k=>p.strips?.[k]?.filter(a=>a.length>1&&range(a)>7).length||0)
  if(Math.max(...scores)<4||Math.abs(scores[0]-scores[1])<3)continue
  const sign=Math.sign(scores[1]-scores[0])
  if(sign!==dir&&p.t-last>.13){if(dir)changes++;dir=sign;last=p.t}
 }
 return changes>=2
}
export function revolvingLeg(d,rows,events,table){
 if(d.cycle==='2022'||!d.frames?.length||events.some(e=>['fouettePair','fouettePasse'].includes(e.code)))return []
 const views=sideViews(rows)
 for(let j=0;j+4<views.length;j++){
  const g=[views[j]]
  for(const q of views.slice(j+1,j+21)){
   const dt=q.t-g.at(-1).t
   if(q.dir===g.at(-1).dir||dt<.14||dt>.43)break
   if(g.length>=3&&Math.abs(q.t-g.at(-2).t-(g[2].t-g[0].t))>.16)break
   g.push(q)
  }
  if(g.length<5)continue
  if(!(g.length%2))g.pop()
  const {start}=g[0],{end}=g.at(-1),span={start,end}
  if(events.some(e=>(hazardous(e)||table[e.code]?.[2]>0&&table[e.code][0]!=='수구')&&intersects(e,span,.12)))continue
  const poses=d.frames.filter(inside(start,end))
  const s=median(poses.map(f=>f.size)),track=rows.filter(inside(start,end))
  if(poses.length<9||elapsed(poses)<end-start-.12||poses.some((f,k)=>!f.anchor||f.tilt>39||f.conf<.24||
     k&&f.t-poses[k-1].t>.16)||range(poses.map(f=>f.anchor.x*f.ratio))>.91*s||
     range(poses.map(f=>f.anchor.y))>.7*s||range(poses.map(f=>f.facing))<.67||
     track.some((p,k)=>k&&(p.t-track[k-1].t>.11||Math.abs(p.s/track[k-1].s-1)>.4)))continue
  const matches=g.map(v=>poses.find(f=>Math.abs(f.t-v.t)<.12&&f.swing===v.dir&&f.wide>=60&&f.wide<=116))
  if(matches.filter(Boolean).length<Math.ceil(g.length*.7)||matches.filter(f=>f?.stretched).length<3||
    ![-1,1].every(k=>matches.some(f=>f?.swing===k&&f.plant?.angle>=158)))continue
  const first={start,end:g[4].end}
  if(!(d.type==='리본'?travellingSilk(d,track,first):manipulations(d,first)))continue
  const rotations=(g.length-1)/2,mark=matches.find(f=>f?.stretched)
  return [{...geo(mark),...span,code:'fouettePair',rotations,metric:'다리 양방향 '+g.length+'구간 / 완전 복귀 '+rotations+'회',
   why:'두 방향의 다리 윤곽과 지지발, 처음 두 회전의 수구 움직임이 함께 보입니다. 끊김 없이 출발 방향으로 돌아온 구간만 셌습니다. 발꿈치와 수평 자세를 확인하세요.'}]
 }
 return []
}

// A leap sometimes removes BOTH ankles from the pose track. Follow the
// opening of each leg in the image, bounded by actual floor support. A
// single high ray, the banner across the mat and a shot cut are not a leap.
function movingClubs(d,g,span){
 const objects=d.apparatus?.filter(inside(span.start-.13,span.end+.13)).filter(p=>
   p.score>=270&&Math.hypot(p.bx,p.by)<2.9)||[]
 if(new Set(objects.map(p=>p.hand)).size<2||objects.length<3||
    !objects.some(inside(span.start,span.end))||!manipulations(d,{start:span.start-.13,end:span.end+.13}))return false
 const pairs=g.map(p=>(p.tips||[]).filter(([u,v,q])=>Math.abs(u)<26&&v>=8&&v<=33&&q>=124))
   .map(a=>a.find(p=>a.some(q=>Math.abs(p[0]-q[0])>=7&&Math.abs(p[1]-q[1])<=10))).filter(Boolean)
 return pairs.length>=2&&Math.hypot(range(pairs.map(q=>q[0])),range(pairs.map(q=>q[1])))>=5
}
function movingStrand(d,opening,entry){
 const g=d.ribbon?.filter(inside(entry-.26,opening.at(-1).t)).filter(p=>p.length>=1.7)||[]
 if(g.length<3||!g.some(p=>p.gap<1.5)||g.at(-1).t<opening[0].t-.13||
    range(g.map(p=>p.height))+range(g.map(p=>p.width))<.05)return false
 // Track lines which cross several consecutive scan positions behind
 // the extended leg. Exclude the straight carpet boundary.
 const arcs=[]
 for(const p of opening){
  for(const side of p.strips||[]){
   const a=side.map(col=>col.find(v=>v>=30))
   for(let j=2;j<a.length;j++){
    const q=a.slice(j-2,j+1)
    if(q.every(Number.isFinite)&&range(q)>=6&&range(q)<24&&
       (q[2]-q[1])*(q[1]-q[0])>=0)arcs.push(p.t)
   }
  }
 }
 return new Set(arcs).size>=2
}
export function openingLeaps(d,rows,events,rules){
 if(d.cycle==='2022'||!d.frames?.length)return []
 const out=[]
 const clear=rows.filter(p=>p.profile&&p.cross&&p.cross[3]<98&&p.f.tilt<78&&p.f.conf>=.18)
 const opened=clear.filter(p=>p.profile[0]>=116&&p.profile[3]>=116&&
   Math.abs(p.profile[1]+p.profile[4])<=32)
 for(const g of groups(opened,.071)){
  if(g.length<3||elapsed(g)>.28)continue
  const a=g[0],z=g.at(-1),s=median(g.map(q=>q.s))
  const support=f=>f.anchor&&f.conf>=.25&&(f.anchor.y-f.hips.y)>1.25*s
  const before=d.frames.findLast(f=>f.t<a.t&&a.t-f.t<=.31&&support(f))
  const after=d.frames.find(f=>f.t>z.t&&f.t-z.t<=.36&&support(f))
  if(!before||!after||after.t-before.t>.63||after.t-before.t<.275||
    Math.abs(before.anchor.y-after.anchor.y)>.75*s)continue
  const span={start:before.t,end:after.t}
  if(events.concat(out).some(e=>intersects(e,span,.04)&&(hazardous(e)||
     rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구')))continue
  const seq=rows.filter(inside(span.start,span.end))
  const airborne=d.frames.filter(f=>f.t>before.t&&f.t<after.t&&!f.anchor)
  if(airborne.length<2||!airborne.some(inside(a.t,z.t))||seq.length<6||
    seq.some((p,j)=>Math.abs(p.s/s-1)>.38||j&&(p.t-seq[j-1].t>.11||
       Math.abs(p.x-seq[j-1].x)*p.ratio>.9*s||Math.abs(p.y-seq[j-1].y)>.52*s)))continue
  const peak=g.reduce((v,p)=>p.y<v.y?p:v)
  const rise=Math.min(before.hips.y,after.hips.y)-peak.y
  if(rise<.105*s||rise>1.3*s)continue
  // Swing on one side before the split, opposite leg after it.
  const swing=[0,3].some(j=>seq.some(p=>p.t<a.t&&p.profile?.[j]>=120&&p.profile[3-j]<75)&&
    seq.some(p=>p.t>z.t&&p.profile?.[3-j]>=120&&p.profile[j]<75))
  const straight=g.filter(p=>Math.abs(p.profile[1]+p.profile[4])<=12)
  if(!swing||!straight.length)continue
  const joint=airborne.some(f=>f.wide>=160)
  if(!joint&&(straight.length<2||elapsed(g)<.14||before.wide<80||after.wide<80||
      !airborne.some(f=>f.wide>=120)))continue
  const axis=f=>Math.sign(f.facing)
  const leave=d.frames.filter(inside(before.t-.15,before.t)).filter(f=>Math.abs(f.facing)>.32)
  const land=d.frames.filter(inside(Math.max(z.t+.05,after.t-.125),after.t+.13)).filter(f=>Math.abs(f.facing)>.32)
  const turn=leave.length>=2&&land.length>=2&&leave.every(f=>axis(f)===axis(before))&&
    land.every(f=>axis(f)===-axis(before))&&airborne.some(f=>Math.abs(f.facing)<.23)
  if(!turn&&airborne.some(f=>Math.abs(f.facing)>.38&&axis(f)===-axis(before))&&
     Math.abs(before.facing)>.32)continue
  if(d.type==='곤봉'?!movingClubs(d,seq,span):d.type==='리본'?!movingStrand(d,g,before.t):!manipulations(d,span))continue
  out.push({...span,code:turn?'turningSplit':'split',t:peak.t,x:peak.x,y:peak.y,flight:true,
   metric:'공중 벌림 '+g.length+'장 / 이륙부터 착지 '+(after.t-before.t).toFixed(2)+'초',
   why:'먼저 올라간 다리와 뒤쪽 다리의 윤곽을 추적하고 지지발이 사라졌다 다시 닿는 구간과 '+d.type+' 움직임을 대조했습니다. '+
    (turn?'도약 전후 어깨 방향이 바뀌었습니다. ':'')+'벌림 각도와 수구 조작을 확인하세요.'})
 }
 return out
}

// Look for an L-shaped limb above the hip in the stabilised crop.
// The horizontal part has to terminate. A line spanning the background
// and an uninterrupted straight leg both fail the corner test.
export function calfProfile(img,row){
 if(row&&(row.column[4]<40||row.cross[3]<108||Math.abs(row.cross[12]-row.cross[13])<30))return []
 const diff=(i,j)=>Math.abs(img[i]-img[j])+Math.abs(img[i+1]-img[j+1])+Math.abs(img[i+2]-img[j+2])
 const horizontal=new Uint8Array(144*56),vertical=new Uint8Array(144*72)
 for(let y=9;y<72;y+=2){
  for(let x=22;x<=122;x+=2){
   const j=144*y+x,i=j*4
   if(!img[i+3])continue
   if(y<=55&&img[i-4605]&&img[i+4611]&&diff(i-576,i+576)<108){
    const c=Math.min(diff(i,i-4608),diff(i,i+4608))
    if(c>56)horizontal[j]=Math.min(130,c)
   }
   if(x>=44&&x<=100&&img[i-37]&&img[i+43]&&diff(i-4,i+4)<120){
    const c=Math.min(diff(i,i-40),diff(i,i+40))
    if(c>56)vertical[j]=Math.min(130,c)
   }
  }
 }
 let best=0,line=[]
 for(let y=35;y<=49;y+=2)for(let x=60;x<=84;x+=2){
  const k=144*y+x,i=k*4
  let stem=0,above=0
  for(let v=8;v<=20;v+=2){
   const j=144*(y+v)+x-2*Math.round((x-72)*v/(2*(72-y)))
   if(vertical[j]||vertical[j-2]||vertical[j+2])stem++
   if(vertical[k-144*v])above++
  }
  if(stem<5||above>3)continue
  for(const side of [-1,1])for(const rise of [-6,-3,0,3,6]){
   let n=0,support=0,tail=0,distal=0
   for(let u=4;u<=42;u+=2){
    const j=k+u*side+288*Math.round(u*rise/48)
    if(j>=horizontal.length)continue
    if(!horizontal[j]||diff(i,j*4)>181)continue
    if(u<=28){n++;support+=horizontal[j];if(u>=20)distal++}
    if(u>=34)tail++
   }
   if(n<10||distal<2||tail>=4)continue
   const score=10*n+stem*5+Math.round(support/25)-tail*9-6*above
   if(score>=180&&score>best){best=score;line=[side,x-72,y-72,rise,n,stem,score]}
  }
 }
 return line
}
export const validCalf=c=>Array.isArray(c)&&(!c.length||c.length===7&&c.every(Number.isInteger)&&
 Math.abs(c[0])===1&&Math.abs(c[1])<=12&&c[1]%2===0&&c[2]>=-37&&c[2]<=-23&&c[2]%2!==0&&
 Math.abs(c[3])<=6&&c[3]%3===0&&c[4]>=10&&c[4]<=13&&c[5]>=5&&c[5]<=7&&c[6]>=180&&c[6]<=233)

// A straight and a bent free leg can give the same hip angle. Reclassify
// one already accepted pivot only when repeated, opposing parts of the
// calf are seen independently from the shoulders. Never add a second DB.
export function foldedPivot(d,e){
 if(e.code!=='pencheTurn'||d.cycle==='2022'||!d.actionView?.length||
   e.manual||e.components||e.airReview||e.evidenceStatus==='unresolved'||!(e.end-e.start>1))return
 const posts=d.frames.filter(inside(e.start,e.end))
 if(posts.some(f=>f.floor&&f.conf>.46))return
 const shapes=posts.filter(f=>f.anchor&&f.conf>.44&&Math.abs(f.tilt-90)<=20&&f.thighVisible&&
   f.wide>=155&&f.height>.4&&f.hips&&f.shoulders&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio>.68*f.size)
 const rows=d.actionView.filter(inside(e.start,e.end))
 const phases=[]
 for(const p of rows){
  if(!p.calf?.length||!p.cross||!p.column||p.column[4]<40||p.cross[3]<108)continue
  const [sign]=p.calf
  if(sign*flank(p)>-30)continue
  const f=shapes.filter(a=>Math.abs(a.t-p.t)<=.081&&side(a)===-sign)
   .sort((a,b)=>Math.abs(a.t-p.t)-Math.abs(b.t-p.t))[0]
  if(!f||Math.abs(f.size/p.s-1)>.32)continue
  const free=f.wrists?.length===2&&f.wrists.every(w=>(w.x-p.x)*sign*f.ratio<.12*p.s)
  if(!phases.length||phases.at(-1).sign!==sign||p.t-phases.at(-1).end>.135)
   phases.push({sign,start:p.t,points:[],free:false})
  const q=phases.at(-1)
  q.end=p.t;q.points.push({p,f});q.free||=free
 }
 if(phases.length<5||phases.length>11||phases.filter(q=>q.points.length<2).length>1||
    ![1,-1].every(k=>phases.some(q=>q.sign===k&&q.free)))return
 const start=phases[0].start,end=phases.at(-1).end
 const seen=rows.filter(inside(start,end))
 if(seen.length<14*(end-start)||seen.some((p,j)=>j&&(p.t-seen[j-1].t>.165||
    Math.abs(p.x-seen[j-1].x)*shapes[0].ratio>1.35*p.s||Math.abs(p.y-seen[j-1].y)>1.15*p.s)))return
 const centers=phases.map(q=>q.points[q.points.length>>1])
 const s=median(centers.map(q=>q.p.s))
 for(let j=1;j<centers.length;j++){
  const {f,p}=centers[j],prev=centers[j-1]
  if(phases[j].sign===phases[j-1].sign||p.t-prev.p.t<.145||p.t-prev.p.t>.55||
    Math.abs(p.s/s-1)>.3||Math.abs(p.y-prev.p.y)>.55*s||
    Math.abs(f.anchor.x-prev.f.anchor.x)*f.ratio>.9*s||Math.abs(f.anchor.y-prev.f.anchor.y)>.62*s||
    j>=2&&(p.t-centers[j-2].p.t<.395||p.t-centers[j-2].p.t>1.01))return
 }
 if(!manipulations(d,{start,end})||!centers.every(({f})=>f.wide>=160||f.line?.tip))return
 const rotations=phases.length-1,mid=centers[centers.length>>1].p
 return {code:'raffaeli',t:mid.t,start,end,x:mid.x,y:mid.y,rotations,
   metric:'굽힌 종아리와 상체 '+phases.length+'방향 / '+rotations*180+'°',
   why:'수평으로 기운 몸통 반대편에서 굽힌 종아리를 확인했습니다. 지지발과 수구 이동이 이어진 구간에서 양쪽 자세가 바뀔 때마다 180°를 셌습니다. 발꿈치와 손의 보조를 확인하세요.'}
}
export function distinguishPivots(d,events){
 for(const e of events){
  if(e.code!=='pencheTurn'||events.some(q=>q!==e&&intersects(e,q,.02)&&
   (hazardous(q)||q.code==='raffaeli'||q.dbAt===e.t)))continue
  const pivot=foldedPivot(d,e)
  if(pivot)Object.assign(e,pivot)
 }
}

// Determine the direction of a folded leg from the inner thigh, and
// that of an extended leg from its distal contour. A left-right swap
// in the pose tracker alone must never create a complete turn.
export function kneeCycles(rows){
 const runs=[]
 for(const p of rows){
  if(!p.bands||!p.cross)continue
  const v=p.bands[1]-p.bands[7],w=p.cross[6]-p.cross[9]
  const open=Math.abs(w)>90
  const f=p.f
  const s=open?Math.sign(w):Math.abs(v)>39?Math.sign(v):
    f?.anchor&&f.wide>=54&&f.wide<=116?-f.swing:0
  if(!s)continue
  const g=runs.at(-1)
  if(!g||s!==g.s||p.t-g.last>.205)runs.push({s,start:p.t,last:p.t,n:1,open,solid:open||Math.abs(v)>39})
  else{g.n++;g.last=p.t;g.open||=open;g.solid||=Math.abs(v)>39||open}
 }
 const seq=runs.filter(g=>g.n>=2&&g.solid).map(g=>({...g,t:(g.start+g.last)/2}))
 let best=[]
 for(let i=0;i<seq.length;i++){
  const list=[seq[i]]
  for(let j=i+1;j<seq.length;j++){
   const last=list.at(-1),q=seq[j],dt=q.t-last.t
   if(dt>.55)break
   if(q.s===last.s||dt<.095)continue
   if(list.length>1){
    const period=q.t-list.at(-2).t
    if(period<.30-1e-6||period>.83)break
   }
   list.push(q)
  }
  if(list.length%2===0)list.pop()
  if(list.length>best.length)best=list
 }
 return best
}
export function foldedTurns(d,rows,events,table){
 if(!['볼','곤봉'].includes(d.type)||d.cycle==='2022')return
 for(const db of events){
  if(!['fouettePair','fouettePasse','fouetteSpin'].includes(db.code)||db.manual||db.airReview||
    db.evidenceStatus==='unresolved'||db.components||db.rotations>=10||db.end-db.start<2.4)continue
  const zone={start:db.start-.32,end:db.end+.42}
  if(events.some(e=>e!==db&&intersects(e,zone)&&
   (hazardous(e)||table[e.code]?.[2]>0&&table[e.code][0]!=='수구')))continue
  const section=rows.filter(inside(zone.start,zone.end)),phases=kneeCycles(section)
  if(phases.length<9||phases.filter(v=>v.open).length<3)continue
  // §12.11: a component can include several turns before opening.
  // Mark complete components only between recurring openings on the
  // same side. Without that evidence keep the conservative 10-turn cap.
  const pieces=[]
  for(let offset=0;offset<=1;offset++){
   let prev=offset
   const parts=[]
   for(let j=offset+2;j<phases.length;j+=2){
    if(!phases[j].open)continue
    const n=(j-prev)/2
    if(n>3||parts.length===10)break
    parts.push(n);prev=j
   }
   if(parts.length>=2)pieces.push({offset,prev,parts})
  }
  const group=pieces.sort((a,b)=>(b.prev-b.offset)-(a.prev-a.offset))[0]
  const extended=group&&group.prev-group.offset>20&&group.parts.length>=4
  const start=phases[extended?group.offset:0].start,end=phases[extended?group.prev:phases.length-1].last
  const part=section.filter(inside(start,end)),g=d.frames.filter(inside(start,end))
  const turns=extended?(group.prev-group.offset)/2:Math.min(10,(phases.length-1)/2)
  if(turns<=(db.rotations||0)+(db.code==='fouettePair'?1:0)||end-start<1.85||
   part.some((p,i)=>!p.bands||i&&p.t-part[i-1].t>.11)||g.length<14||
   g.some((f,i)=>f.tilt>28||i&&f.t-g[i-1].t>.21)||
   g.filter(f=>f.anchor).length<.76*g.length||!viewCycles(part))continue
  const openings=g.filter(f=>f.anchor&&f.swing&&f.wide>=60&&f.wide<123)
  if(openings.length<turns||new Set(openings.map(f=>f.swing)).size<2||
    phases.some((p,i)=>i>=2&&p.t<=end&&phases[i-2].t>=start&&!g.some(f=>f.anchor&&f.t>=phases[i-2].t&&f.t<=p.t)))continue
  const boundary=group?group.offset+2*(group.parts[0]+group.parts[1]):4
  const first={start,end:phases[boundary].last}
  if(!manipulations(d,first)&&!(d.type==='볼'&&movingDisk(part,first)))continue
  // Repeatedly extended legs may already have their own, more
  // specific value. This path covers repeated flexion only.
  if(phases.filter(p=>p.open).length>phases.length*.77)continue
  Object.assign(db,{code:'fouettePasse',rotations:turns,...(extended?{components:group.parts}:{}),start,end,
   t:Math.min(end,Math.max(start,db.t)),metric:'다리 방향 '+phases.length+'구간 / 복귀 '+turns+'회',
   why:'다리를 접는 구간의 허벅지와 펴는 구간의 윤곽에서 좌우를 거쳐 돌아온 횟수를 셌습니다. 지지발, 상체 앞뒤의 반복, 초반 수구 움직임을 대조했습니다. 발꿈치와 자세를 확인하세요.'})
 }
}

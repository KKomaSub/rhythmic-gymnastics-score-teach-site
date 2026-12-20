import {clubAccents,gapAccents} from './performance.mjs?v=261220e'
import {floorCoverage} from './floor.mjs?v=261220e'
// Apparatus bases and musical phrasing from time-stamped, local measurements.
// For a supine athlete we can look for an axial spin in a small region above
// the torso. Resample this region only. A circle alone cannot identify a spin.
const median=a=>a.sort((x,y)=>x-y)[a.length>>1]
const dist=(a,b,f)=>Math.hypot((a.x-b.x)*f.ratio,a.y-b.y)/f.size
const span=a=>a.length?a.at(-1).t-a[0].t:0
const stable=(a,b)=>Math.abs(a.size/b.size-1)<.34&&dist(a.hips,b.hips,b)<.84
// Individual DB 12.2.4 and E 2.1.7. The wrist landmark sits above the
// palm. Estimate the local mat from actual foot contacts either side of
// the press, never from the bottom of the image or a hoop contour.
const leaningTurns=new Set(['pencheSpin','pencheTurn','raffaeli','inclineTurn',
 'splitSpin','splitPivotHeld','splitPivotFree'])
export function rotationSupports(frames,events,rings=[]){
 const out=[]
 for(const turn of events){
  if(!leaningTurns.has(turn.code)||!(turn.end-turn.start>=.65))continue
  const within=e=>e.t>=turn.start&&e.t<=turn.end
  if(events.some(e=>within(e)&&['support','fall'].includes(e.code)))continue
  const zone=frames.filter(f=>f.t>=turn.start-.25&&f.t<=turn.end+1.3&&
    f.hips&&f.shoulders&&f.size>0&&f.ratio>0)
  const feet=zone.flatMap(f=>(f.contacts||[]).filter(p=>p.id>=27&&p.id<=32)
   .map(p=>({...p,t:f.t})))
  const candidates=[]
  for(const id of [15,16]){
   const side=id===15?'왼쪽':'오른쪽'
   const presses=[]
   for(const f of zone){
    const p=f.contacts?.find(w=>w.id===id)
    if(!p||!(f.tilt>=66&&f.tilt<=139)||f.t<turn.start||f.t>turn.end+.35)continue
    let g=presses.at(-1)
    if(!g||f.t-g.at(-1).t>.155){g=[];presses.push(g)}
    g.push({t:f.t,f,p})
   }
   for(const g of presses){
    const {t,f,p}=g[0],end=g.at(-1).t
    if(!within(f)||t-turn.start<.42||span(g)<.06||span(g)>.48)continue
    const prev=feet.findLast(q=>q.t<=t&&t-q.t<=1.1),next=feet.find(q=>q.t>=end&&q.t-end<=.95)
    if(!prev||!next||dist(prev,next,f)>.95||dist(p,prev,f)>1.3||dist(p,next,f)>1.3)continue
    const ground=s=>prev.y+(next.y-prev.y)*(s-prev.t)/(next.t-prev.t)
    if(!g.every(a=>dist(p,a.p,f)<.23&&(ground(a.t)-a.p.y)/f.size>=-.13&&
      (ground(a.t)-a.p.y)/f.size<=.27&&a.p.y-a.f.shoulders.y>.43*f.size&&
      a.p.y-a.f.hips.y>.82*f.size))continue
    const before=zone.filter(a=>within(a)&&a.t<t),after=zone.filter(a=>a.t>end&&a.t-end<=1.24)
    // Reject a planted hand for a walkover, a roll, a transition to
    // kneeling or a continuing series of illusions.
    const inverted=a=>a.tilt>=148&&a.conf>=.38
    if(zone.some(a=>a.t>=t-.36&&a.t<=end+.44&&inverted(a))||
       after.some(a=>a.t-end<.55&&a.hips.y-f.hips.y>.65*f.size)||
       after.filter(a=>a.conf>=.42&&a.tilt<66&&a.hips.y<=f.hips.y+.18*f.size).length<2||
       after.some(a=>within(a)&&a.wide>=145&&a.tilt>=80&&a.conf>.42))continue
    const lifted=before.filter(a=>a.wide>=130&&a.tilt>=62&&a.tilt<=142&&a.conf>=.32)
    if(!lifted.length||t-lifted.at(-1).t>.45)continue
    const down=before.filter(a=>t-a.t<=.31&&a.wrists?.some(w=>w.id===id&&
     p.y-w.y>.5*f.size&&Math.abs(w.x-p.x)*f.ratio<1.35*f.size))
    const arm=g.filter(({f:a,p:contact})=>a.wristSide===side&&a.wrist?.visibility>=.55&&dist(contact,a.wrist,a)<.12&&
      a.elbowAngle>=55&&a.elbowAngle<=157&&a.conf>=.25)
    const held=rings.some(r=>r.t>=t-.08&&r.t<=end+.08&&Number.isInteger(r.hands)&&
     (r.hands&(id===15?1:2))&&Math.abs(Math.hypot((p.x-r.x)*f.ratio,p.y-r.y)-r.r)<.35*f.size)
    const clear=!held&&arm.length>=2&&down.length>=2&&span(down)>=.055&&
     span(lifted)>=.32&&g.some(a=>a.f.conf>=.4)&&g.every(a=>dist(p,a.p,f)<.14)
    candidates.push({code:clear?'support':'handReview',t,start:t,end,x:p.x,y:p.y,side,
     radius:Math.min(.10,.8*f.size),action:'회전 중 손 짚기',
     metric:side+' 손목 / 바닥 높이 '+g.length+'프레임 / '+span(g).toFixed(2)+'초',
     why:clear?'회전 중 손이 급히 내려가 바닥 높이에 멈춘 뒤 상체가 일어났습니다. 균형을 잃고 손으로 지지한 것으로 추정해 회전 난도를 제외했습니다.':
      '손목이 바닥 높이에 머물렀습니다. 균형을 잃어 체중을 실었는지 확인하세요.'})
   }
  }
  const best=candidates.find(e=>e.code==='support')||candidates[0]
  if(best)out.push(best)
 }
 return out
}
function supine(f){
 return f.conf>=.34&&f.tilt>=66&&f.tilt<=111&&f.size>=.022&&
  !f.anchor&&f.height<.32&&!(f.wide>39)&&!(f.bend<140)&&
  (f.base&&Math.abs(f.hips.x-f.base.x)*f.ratio>1.12*f.size||f.height<.11)
}
export function axisWindows(frames){
 const spans=[]
 let group=[]
 function flush(){
  if(group.length<4||span(group)<.35||!group.some(f=>f.reliable&&f.bend>149))return
  const low=group.filter(f=>f.wrist&&f.wrist.visibility>=.32&&(f.wrist.y-f.hips.y)/f.size>-.24)
  if(!low.length)return
  spans.push(group)
 }
 for(const f of frames.filter(supine)){
  if(group.length&&(f.t-group.at(-1).t>.25||!stable(f,group.at(-1)))){flush();group=[]}
  group.push(f)
 }
 flush()
 return spans
}
// Find both sides of an edge-on or open hoop. Reject horizontal arena
// lines by requiring repeated vertical support, allowing for perspective.
export function axisProfile(gray){
 const xs=[],centres=[],widths=[]
 for(let y=21;y<60;y++){
  const row=[]
  for(let x=6;x<114;x++){
   const j=y*120+x,v=gray[j],a=v-gray[j-5],b=v-gray[j+5]
   if(a*b<=0||Math.min(Math.abs(a),Math.abs(b))<8)continue
   if(v>gray[j-1]&&v<gray[j+1]||v<gray[j-1]&&v>gray[j+1])continue
   row.push(x)
  }
  xs.push(row)
 }
 for(let i=4;i<xs.length-4;i++){
  const row=xs[i].filter(x=>{
   let n=0
   for(let d=-4;d<=4;d++)if(xs[i+d].some(a=>Math.abs(x-a)<=1+1.2*Math.abs(d)))n++
   return n>=6
  })
  if(!row.length)continue
  widths.push(row.at(-1)-row[0])
  centres.push((row.at(-1)+row[0])/2)
 }
 if(widths.length<8)return
 return {width:median(widths)/30,cx:(median(centres)-60)/30,rows:widths.length}
}

// Two edge-on passages with an open rim on both sides of each are the
// signature of a full turn. A held circle or a single tilt is insufficient.
export function axisDifficulty(frames,tracks,profiles=[]){
 const credits=[]
 for(const group of axisWindows(frames)){
  const g=group[0],rows=profiles.filter(a=>a.t>=g.t-.06&&a.t<=group.at(-1).t+.06&&
   a.rows>=12&&Math.abs(a.cx)<1.24)
  if(rows.length<9)continue
  const peaks=rows.filter(p=>p.width>.97&&Math.abs(p.cx)<.76)
  const dips=rows.filter(p=>p.width<.78)
  const rim=tracks.filter(p=>p.t>=g.t-.12&&p.t<=group.at(-1).t+.12&&p.count>=30&&
   p.r/p.size>=.65&&p.r/p.size<1.28&&Math.abs(p.bx)<.8&&Math.abs(p.by+p.r/p.size)<.52)
  if(rim.length<2||span(rim)<.17)continue
  for(const a of dips){
   const b=dips.find(p=>p.t-a.t>=.14&&p.t-a.t<=.42)
   if(!b)continue
   const before=peaks.findLast(p=>p.t<a.t-.035&&a.t-p.t<.21)
   const inner=peaks.filter(p=>p.t>a.t+.025&&p.t<b.t-.025)
   const after=peaks.find(p=>p.t>b.t+.035&&p.t-b.t<.21)
   if(!before||inner.length<2||!after||Math.abs(before.cx-after.cx)>.72)continue
   const path=rows.filter(p=>p.t>=before.t&&p.t<=after.t)
   if(path.some((p,i)=>i&&p.t-path[i-1].t>.085)||span(path)<.29||
      Math.max(...inner.map(p=>p.width))<1.46)continue
   const down=group.filter(f=>f.t>=a.t-.05&&f.t<=b.t+.05&&f.wrist?.visibility>=.32&&
    f.wrist.y>f.hips.y-.18*f.size)
   if(!down.length||!group.some(f=>Math.abs(f.t-before.t)<.19&&f.t<a.t&&f.wrist?.y<f.hips.y-.25*f.size)||
     !group.some(f=>f.t>b.t&&Math.abs(f.t-after.t)<.21&&f.wrist?.y<f.hips.y-.25*f.size))continue
   // A wrist staying on the rim is a hand-assisted rotation. Require a
   // released middle phase, with contact restored on the same side.
   const middle=inner.reduce((x,y)=>x.width>y.width?x:y)
   const pivot=rim.find(p=>Math.abs(p.t-middle.t)<.079)
   if(!pivot||pivot.gap!=null&&pivot.gap<.35||pivot.hands>0)continue
   if(rim.some(p=>p.t>a.t&&p.t<b.t&&p.hands>0))continue
   credits.push({code:'daAxis',start:before.t,end:after.t,t:middle.t,x:pivot.x,y:pivot.y,radius:pivot.r,
    metric:'바닥 자세 / 손에서 분리 / 축 회전',action:'누워서 후프 축 회전',
    why:'누운 상태에서 손이 내려가고 몸 위 후프가 두 번 옆면을 보이며 회전했습니다.'})
   break
  }
 }
 return credits
}

// Accents of the lower body can fall between two wrist beats. Track
// foot separation within a frame (not screen velocity during a pan).
// Measure a turn through the vertical rather than a left/right label flip.
export function travellingBeats(frames){
 const peaks=[]
 const distance=f=>{
  if(!f.anchor||f.tilt>43||f.conf<.44||!f.thighVisible)return
  const foot=k=>f.contacts?.find(p=>p.id===k||p.id===k+2||p.id===k+4)
  const l=foot(27),r=foot(28)
  if(l&&r)return Math.abs(l.x-r.x)*f.ratio/f.size
 }
 const width=new Map(frames.map(f=>[f,distance(f)])),contact=f=>f.contacts?.some(p=>p.id===15||p.id===16)
 for(let i=1;i<frames.length-1;i++){
  const f=frames[i]
  if(f.conf<.45||!(f.size>0))continue
  const rows=frames.slice(Math.max(0,i-20),i+21).filter(a=>Math.abs(f.t-a.t)<.46)
  if(rows.length<5||rows.some((a,j)=>j&&(a.t-rows[j-1].t>.205||!stable(a,rows[j-1]))))continue
  const sides=[rows.filter(a=>a.t<f.t-.085),rows.filter(a=>a.t>f.t+.085)]
  const peak=(metric,min,point,label)=>{
   const v=metric(f)
   if(!point||rows.some(a=>metric(a)>v)||!sides.every(g=>g.some(a=>a.conf>=.42&&v-metric(a)>=min)))return
   peaks.push({t:f.t,x:point.x,y:point.y,conf:f.conf,label})
  }
  if(width.get(f)>=1.23&&width.get(f)<=2.8){
   const open=a=>width.get(a)
   if(rows.some(a=>a!==f&&Math.abs(a.t-f.t)<.185&&open(a)>.72))
    peak(open,.69,f.anchor,'스텝 벌리기')
  }
  if(f.tilt>155&&rows.filter(contact).length>=2&&
    rows.some(a=>a!==f&&a.tilt>137&&a.conf>.36&&Math.abs(a.t-f.t)<.185))
   peak(a=>a.tilt,54,f.hips,'손 짚고 회전')
  // View the whole arc of a raised leg. A brief single-frame swap of
  // knees or an extreme value without neighbouring elevation is ignored.
  const lifted=a=>a.conf>=.4&&a.thighVisible&&a.anchor&&a.tilt<30&&a.leg?.visibility>=.4
  if(lifted(f)&&f.height>-.25&&rows.some(a=>a!==f&&lifted(a)&&Math.abs(a.t-f.t)<.18&&
      a.height>f.height-.35)&&!rows.some(a=>a.tilt>45))
   peak(a=>lifted(a)?a.height:NaN,.52,f.leg,'다리 들기')
  // Follow the same wrist through a reversal. In particular the lower
  // arm can be doing the work while the other arm remains overhead.
  if(f.tilt<40&&f.conf>=.49)for(const w of f.wrists||[]){
   const arm=a=>a.tilt<46&&Math.abs(a.facing-f.facing)<.58&&a.wrists?.find(p=>p.id===w.id)
   const trace=rows.filter(arm)
   if(trace.length<5||trace.some((a,j)=>j&&a.t-trace[j-1].t>.21)||
      sides.some(g=>g.filter(arm).length<2))continue
   for(const axis of ['dx','dy']){
    const sign=Math.sign(w[axis]),value=a=>arm(a)?.[axis]*sign
    if(value(f)<.87||!trace.some(a=>a!==f&&Math.abs(a.t-f.t)<.17&&value(a)>.65))continue
    if(sides.every(g=>g.some(a=>a.conf>.49&&value(a)<value(f)-.6)))
     peak(value,.6,w,axis==='dx'?'팔 뻗기':sign<0?'팔 올리기':'팔 내리기')
   }
  }
 }
 return peaks
}

// Add motion landmarks in athlete coordinates. Compare a joint to its
// own incoming and outgoing motion, never to the opposite limb.
export function gestures(frames,tracks,initial){
 const samples=frames.filter(f=>f.conf>=.36&&f.size>0&&f.hips&&f.shoulders)
 const peaks=[]
 function add(f,p,label,strength){
  if(p&&strength>=1)peaks.push({t:f.t,x:p.x,y:p.y,conf:f.conf,label,strength})
 }
 for(const [i,f] of samples.entries()){
  const rows=samples.slice(Math.max(0,i-18),i+19).filter(a=>Math.abs(f.t-a.t)<=.38)
  if(rows.length<4||rows.some((a,j)=>j&&a.t-rows[j-1].t>.235))continue
  const side=d=>rows.filter(a=>(a.t-f.t)*d>=.115&&Math.abs(a.size/f.size-1)<.36&&dist(a.hips,f.hips,f)<1.63)
  const before=side(-1),after=side(1)
  if(!before.length||!after.length)continue
  function peak(value,amount,pt,label){
   const v=value(f)
   if(!Number.isFinite(v))return
   const vals=rows.map(value).filter(Number.isFinite)
   if(vals.length<4||v<Math.max(...vals))return
   const range=g=>Math.max(...g.map(value).filter(Number.isFinite).map(a=>v-a))
   add(f,pt,label,Math.min(range(before),range(after))/amount)
  }
  const arm=a=>a.wrist?.visibility>=.36&&(!a.wristSide||!f.wristSide||a.wristSide===f.wristSide)
  if(arm(f)){
   const x=a=>arm(a)?Math.abs((a.wrist.x-a.shoulders.x)*a.ratio/a.size):NaN
   if(x(f)>.93)peak(x,.35,f.wrist,'팔 뻗기')
   if(f.reach>.27)peak(a=>arm(a)?a.reach:NaN,.38,f.wrist,'팔 올리기')
   if(f.reach<-.24)peak(a=>arm(a)?-a.reach:NaN,.48,f.wrist,'팔 내리기')
  }
  if(f.tilt>30)peak(a=>a.tilt,23,f.shoulders,f.tilt>135?'몸 뒤집기':'상체 기울이기')
  if(f.wide>38&&f.leg?.visibility>=.36)peak(a=>a.wide,24,f.leg,'다리 벌리기')
  if(f.height>-.32&&f.leg?.visibility>=.4)peak(a=>a.height,.45,f.leg,'다리 들기')
  if(f.anchor&&f.tilt<38&&f.height<-.2)
   peak(a=>a.anchor?(a.hips.y-a.anchor.y)/a.size:NaN,.29,f.hips,'무릎 굽히기')
 }
 // A reversal in a continuous shaft or rim path can also mark an accent.
 for(const [i,p] of tracks.entries()){
  if(p.quality!=null?!p.held||p.quality<19:p.r?p.count<31||p.gap>.45:!(p.score>=350&&p.hand!=null))continue
  const path=tracks.slice(Math.max(0,i-10),i+11).filter(q=>!!p.r===!!q.r&&
   (p.r?Math.abs(q.r/p.r-1)<.22:q.hand===p.hand)&&Math.abs(q.t-p.t)<.36&&Math.abs(q.size/p.size-1)<.25)
  if(path.length<4||path.some((a,j)=>j&&a.t-path[j-1].t>.212))continue
  const a=path[0],b=path.at(-1)
  if(p.t-a.t<.14||b.t-p.t<.14)continue
  for(const key of ['bx','by']){
   const sx=p[key]-a[key],sy=p[key]-b[key]
   if(!(sx*sy>.42)||path.some(q=>(q[key]-p[key])*sx>0))continue
   add({...p,conf:.7},p,p.silk?'리본 방향 전환':p.quality!=null?'볼 방향 전환':p.r?'후프 방향 전환':'곤봉 방향 전환',Math.min(Math.abs(sx),Math.abs(sy))/.58)
  }
 }
 const hits=initial.map(p=>({...p}))
 for(const p of peaks.sort((a,b)=>b.strength-a.strength)){
  const existing=hits.find(h=>Math.abs(h.t-p.t)<.305)
  if(existing){
   if(!existing.label&&Math.abs(existing.t-p.t)<.08)existing.label=p.label
  }else hits.push(p)
 }
 for(const p of [...travellingBeats(samples),...kneeBeats(samples)].sort((a,b)=>b.conf-a.conf)){
  if(!hits.some(a=>Math.abs(a.t-p.t)<.31))hits.push(p)
 }
 return hits.sort((a,b)=>a.t-b.t)
}
// Group attacks in separate frequency bands into a single musical event.
// A soft subdivision still counts as a possible intentional syncopation.
export function attacks(beats){
 const notes=[]
 for(const b of beats){
  const full=b.strength>0?b.strength:0,low=b.low?.strength>0?b.low.strength:0
  if(!full&&!low)continue
  const t=full?b.t:b.low.t,power=Math.max(full,low*.86)+Math.min(full,low)*.42
  // Retain an independently resolved bass onset for synchronization,
  // but keep just one vote in the tempo grid.
  const bass=full>0&&low>=full&&Math.abs(b.low.t-t)<=.081?b.low.t:null
  const last=notes.at(-1)
  if(last&&t-last.t<.107){
   if(power>last.power){last.t=t;last.power=power;delete last.bass;if(bass!=null)last.bass=bass}
  }else notes.push({t,power,...(bass!=null?{bass}:{})})
 }
 return notes
}

// Estimate a local meter from observed intervals. Score a grid on distinct
// beats (one vote per beat), then refine its period and phase by regression.
// This tolerates tempo changes and isolated missed or extra onsets.
export function localMeter(notes,t){
 const nearby=notes.filter(a=>Math.abs(a.t-t)<3.3)
 if(nearby.length<6)return
 const med=median(nearby.map(a=>a.power))
 let best
 for(let i=0;i<nearby.length;i++){
  const a=nearby[i]
  if(Math.abs(a.t-t)>1.500001||a.power<.8*med)continue
  for(let j=i+1;j<nearby.length;j++){
   const distance=nearby[j].t-a.t
   if(distance>2.600001)break
   if(distance<.839999)continue
   for(let n=2;n<=7;n++){
    const p=distance/n
    if(p<.264999||p>.820001)continue
    const votes=new Map(),margin=Math.min(.082,p*.18)
    let total=0
    for(const b of nearby){
     const k=Math.round((b.t-a.t)/p),err=Math.abs(b.t-a.t-k*p)
     if(err>margin+1e-6)continue
     const weight=Math.min(b.power/med,2.5)*(1-.55*err/margin)
     if(weight<.46||(votes.get(k)?.weight||0)>weight)continue
     total+=weight-(votes.get(k)?.weight||0)
     votes.set(k,{k,weight,t:b.t})
    }
    const v=[...votes.values()],len=v.length
    if(len<5||v[1].t>=t||v[len-2].t<=t)continue
    const cover=len/(v.at(-1).k-v[0].k+1)
    if(cover<.55)continue
    const value=total*Math.sqrt(cover)
    if(best&&best.value+1e-6>=value)continue
    const x=v.reduce((s,b)=>s+b.k,0)/len,y=v.reduce((s,b)=>s+b.t,0)/len
    const period=v.reduce((s,b)=>s+(b.k-x)*(b.t-y),0)/v.reduce((s,b)=>s+(b.k-x)**2,0)
    const phase=y-x*period
    const offset=t-phase-Math.round((t-phase)/period)*period
    best={period,offset,value,cover,beats:len}
   }
  }
 }
 return best
}
const syncWindow=.13
export function phraseMarks(hits,notes){
 const marks=[]
 for(const h of hits){
  const near=notes.filter(p=>Math.abs(p.t-h.t)<2.599999)
  if(near.length<6||near[1].t>h.t||near.at(-2).t<h.t)continue
  const power=median(near.map(p=>p.power))
  const usable=near.filter(p=>p.power>=.76*power)
  const a=usable.findLast(p=>p.t<=h.t),b=usable.find(p=>p.t>h.t)
  if(!a||!b||h.t-a.t>1.1||b.t-h.t>1.1)continue
  const pulse=localMeter(near,h.t),closest=h.t-a.t<b.t-h.t?a:b
  const delta=Math.round((h.t-closest.t)*1e6)/1e6,abs=Math.abs(delta)
  const major=near.filter(p=>Math.abs(p.t-h.t)<.31).reduce((m,p)=>Math.max(m,p.power),0)
  // Preserve syncopation on an audible subdivision. In a denser phrase a
  // very weak onset alone should not outweigh a clearly accented beat.
  const distance=p=>Math.min(Math.abs(h.t-p.t),Math.abs(h.t-(p.bass??p.t)))
  const alternative=near.some(p=>p.power>=Math.max(.52*power,.4*major)&&distance(p)<.133)
  const on=abs<syncWindow||alternative||pulse&&Math.abs(pulse.offset)<Math.min(.104,.27*pulse.period)
  const strong=Math.max(a.power,b.power)>=power*1.15
  marks.push({...h,delta,pulse,on:!!on,strong,gap:b.t-a.t,
   nearest:Math.min(...near.map(distance)),nearestStrong:Math.min(...usable.map(distance))})
 }
 return marks
}

// The tempo vote discards weak and closely spaced attacks. It cannot
// establish that no musical event coincided with a movement. Compare
// both original bands before charging a gesture. A match to a weak
// subdivision is ambiguous, not a new vote or a confirmed alignment.
export function reviewTiming(e,mark,beats,fps){
 if(e.code!=='rhythm'||!mark||mark.t!==e.t)return e
 const raw=beats.flatMap(b=>[b,b.low]).filter(b=>b?.strength>.28&&Number.isFinite(b.t))
 const closest=Math.round(1e6*raw.reduce((d,b)=>Math.min(d,Math.abs(b.t-e.t)),Infinity))/1e6
 // Half a pose interval plus half an audio bin (50 Hz). Do not widen
 // the gate on gaps from missing frames or weak onsets.
 const resolution=.01+(Number.isFinite(fps)&&fps>0 ? .5/Math.max(10,fps) : 0)
 if(closest>=syncWindow&&!(mark.nearestStrong<syncWindow+resolution-1e-6))return e
 if(!Number.isFinite(closest))return e
 return {...e,code:'rhythmReview',
  metric:'가까운 음 시작과 '+closest.toFixed(2)+'초 차이',
  why:closest<syncWindow?'동작에 가까운 다른 음이 있습니다. 이 음에 맞춘 동작인지 확인하세요.':
   '측정 간격을 고려하면 동작과 강세가 어긋났는지 불분명합니다. 음악과 함께 확인하세요.'}
}

// An entrance, replay or ceremony is not a musical introduction. Look for
// a sustained jump above the arena noise after a multi-second quiet period.
export function musicWindow(range,ending,levels=[],duration){
 const to=ending?.weight>=2.3?ending.t:Math.min(range?.to??duration,duration)
 let from=range?.from||0,found=false
 if(to>=75&&levels.length>=to*10-4){
  for(let i=Math.max(24,Math.ceil(Math.max(from,to-96)*10));i<=(to-72)*10;i++){
   const quiet=levels.slice(i-24,i)
   if(median(quiet)>-26||levels[i]<median(quiet)+11)continue
   const after=levels.slice(i,i+60)
   if(after.slice(0,6).filter(v=>v>median(quiet)+7).length<4||median(after)<median(quiet)+10||after.filter(v=>v>median(quiet)+7).length<44)continue
   from=i/10;found=true;break
  }
 }
 return {from,to,found}
}
const trouble=new Set(['dropLoose','dropReview','dropPath','drop0','drop1','drop2','dropOut','dropSpare',
 'dropEnd','catch1','catch2','catch3','support','fall','wrap','drag'])
const troubled=(events,t)=>events.some(e=>trouble.has(e.code)&&t>=(e.start??e.t)-.75&&t<=(e.end??e.t)+.76)
function quietAt(levels,t){
 if(!levels?.length)return false
 const i=Math.round(t*10),near=levels.slice(Math.max(0,i-2),i+3)
 const baseline=median(levels.slice(Math.max(0,i-25),i+26))
 return near.length<3||median(near)<Math.max(-51,baseline-14)
}
// Distinguish a strong physical accent in a brief musical trough (A 8.2.2)
// from a stop, a dropout and the silence at either end. An audible weak
// subdivision in either band or a repeating offbeat protects the gesture.
function unaccompaniedAccent(h,levels){
 if(!(h.strength>=1.8&&h.conf>=.55&&h.nearest>=.2&&h.strong&&h.pulse?.beats>=7&&
   h.pulse.cover>=.7&&h.gap<=.95&&levels?.length))return false
 const i=Math.round(h.t*10)
 if(i<7||i+7>=levels.length)return false
 const centre=levels.slice(i-1,i+2)
 const volume=median([...centre])
 if(Math.min(...centre)<-44||volume< -36)return false
 return [levels.slice(i-7,i-1),levels.slice(i+2,i+8)].every(side=>
  side.filter(v=>v>=volume+8).length>=2)
}
export function phrasingFaults(marks,events,levels){
 const faults=[]
 const off=marks.filter(h=>!h.on&&!h.uncertain&&h.pulse?.beats>=6&&h.pulse.cover>=.56&&
  h.conf>=.49&&Math.abs(h.delta)>=.14&&Math.abs(h.pulse.offset)>.096&&
  Math.abs(h.delta)<=.5&&h.gap<1.26&&(!quietAt(levels,h.t)||unaccompaniedAccent(h,levels))&&!troubled(events,h.t))
 for(const h of off){
  if(faults.length&&h.t-faults.at(-1).t<1.2-1e-6)continue
  const others=marks.filter(m=>m!==h&&Math.abs(m.t-h.t)<3.15)
  const same=others.filter(q=>q.pulse&&Math.abs(q.pulse.period-h.pulse.period)<.055)
  // Repeating half-beat accents form their own deliberate pattern.
  const phase=p=>Math.abs(p.pulse.offset/p.pulse.period)
  if(phase(h)>.38&&same.some(q=>!q.on&&phase(q)>.38&&
    Math.abs((h.t-q.t)/h.pulse.period-Math.round((h.t-q.t)/h.pulse.period))<.12))continue
  const support=others.filter(q=>q.on).length
  const separate=off.some(q=>q!==h&&Math.abs(q.t-h.t)<2.85)
  const isolated=h.silhouette&&h.nearest>=.20&&h.conf>=.58&&h.pulse.cover>=.7&&support>=1
  if(!separate&&(!h.strong||support<2&&!isolated)||!h.strong&&!support&&h.pulse.beats<7)continue
  const delta=Math.abs(h.delta).toFixed(2)+'초 '+(h.delta>0?'늦음':'빠름')
  const action=h.label||'동작 정점'
  faults.push({t:h.t,x:h.x,y:h.y,code:'rhythm',action,metric:'가까운 강세보다 '+delta,
   why:action+' 시점이 주변 강세와 어긋났습니다. 앞뒤 '+h.pulse.beats+'박을 대조했습니다.'})
 }
 return faults
}

// A 8.2.2 also works in the reverse direction. Require a distinct accent
// in both bands and an uninterrupted view of arms, feet AND apparatus.
// Missing detections are not evidence that an accent was ignored.
export function missedAccents(frames,tracks,events,beats,notes,hits,marks,levels){
 const out=[]
 if(!levels?.length||!tracks.length||!frames.length||marks.length<4)return out
 for(const b of beats){
  const t=b.t
  if(!(b.strength>0&&b.low?.strength>0&&Math.abs(t-b.low.t)<.081)||troubled(events,t)||
     hits.some(p=>Math.abs(p.t-t)<.31)||out.some(p=>Math.abs(p.t-t)<1.2)||
     events.some(p=>t>=(p.start??p.t)-.4&&t<=(p.end??p.t)+.4&&p.code!=='hoopTrace'&&p.code!=='clubTrace'))continue
  const near=notes.filter(a=>Math.abs(a.t-t)<3)
  const n=near.find(p=>Math.abs(p.t-t)<.05),m=median(near.map(a=>a.power))
  if(near.length<8||!n||n.power<m*2||Math.min(b.strength,b.low.strength)<m*.62||
     near.some(a=>a!==n&&Math.abs(a.t-t)<.52&&a.power>.76*n.power)||quietAt(levels,t))continue
  const pulse=localMeter(near,t)
  if(!pulse||pulse.beats<7||pulse.cover<.65||Math.abs(pulse.offset)>.065||
     ![-1,1].every(d=>marks.some(p=>p.on&&p.conf>.5&&(p.t-t)*d>.35&&(p.t-t)*d<2.55)))continue
  const g=frames.filter(f=>Math.abs(f.t-t)<.29),a=g[0]
  if(g.length<5||a.t>t-.19||g.at(-1).t<t+.19||g.some((f,i)=>f.conf<.48||!f.anchor||
     !f.thighVisible||f.wrists?.length!==2||f.tilt>24||f.wide>49||f.height>-.28||
     i&&(!stable(f,g[i-1])||f.t-g[i-1].t>.17)))continue
  // A neutral pause can be expressive. Only consider continuous, even
  // travelling through the beat, without a stop, an impulse or reversal.
  const speeds=g.slice(1).map((f,i)=>dist(f.hips,g[i].hips,f)/(f.t-g[i].t))
  const v=median([...speeds])
  if(v<.65||v>4||speeds.some(s=>Math.abs(s-v)>.42*v)||dist(a.hips,g.at(-1).hips,a)<.78*v*span(g)||
    g.some(f=>Math.abs(f.tilt-a.tilt)>9||Math.abs(f.wide-a.wide)>16||Math.abs(f.facing-a.facing)>.26||
      f.wrists.some(w=>!a.wrists.some(q=>q.id===w.id&&Math.hypot(q.dx-w.dx,q.dy-w.dy)<.32))))continue
  const gear=tracks.filter(p=>Math.abs(p.t-t)<.3&&(p.quality!=null?p.held&&p.quality>=25:p.r?p.count>=32&&p.gap<.26:p.score>=350))
  if(gear.length<3||gear[0].t>t-.14||gear.at(-1).t<t+.14||
    gear.some((p,i)=>!Number.isFinite(p.bx+p.by)||!!p.r!==!!gear[0].r||
     Math.hypot(p.bx-gear[0].bx,p.by-gear[0].by)>.3||i&&p.t-gear[i-1].t>.22))continue
  out.push({t,...g[g.length>>1].hips,code:'rhythm',action:'음악 강세',
   metric:'주변 강세의 '+(n.power/m).toFixed(1)+'배',
   why:'이동 중 음악의 강세가 두드러졌지만 양팔과 다리, 수구 움직임에 뚜렷한 변화가 없었습니다.'})
 }
 return out
}

// Waits in neutral stance between two active movements. Require the feet,
// trunk and raised wrist to be stationary together. Pauses at a musical
// break, moving apparatus or balance elements are left alone.
export function transitions(frames,tracks,events,notes,levels,window){
 const stops=[],faults=[]
 const neutral=f=>f.conf>=.4&&f.wrist?.visibility>=.36&&f.anchor&&f.tilt<29&&f.height<-.32&&f.wide<49&&
  f.reach<.55&&!f.form&&!f.shape
 const byWrist=(a,b)=>Math.hypot((a.wrist.x-a.shoulders.x)*a.ratio/a.size-(b.wrist.x-b.shoulders.x)*b.ratio/b.size,a.reach-b.reach)
 for(let i=0;i<frames.length;i++){
  const first=frames[i]
  if(!neutral(first)||first.t<window.from+1||first.t>window.to-1.5)continue
  const held=[first]
  for(let j=i+1;j<frames.length;j++){
   const f=frames[j]
   if(f.t-held.at(-1).t>.245||!stable(f,first)||dist(f.hips,first.hips,first)>.44||
      Math.abs(f.tilt-first.tilt)>14||f.wide>55||f.height>-.22)break
   if(!neutral(f))continue
   if(byWrist(f,first)>.46||dist(first.anchor,f.anchor,first)>.51||Math.abs(first.wide-f.wide)>22||
     Math.abs(first.facing-f.facing)>.48)break
   held.push(f)
  }
  if(held.length<5||span(held)<.78)continue
  const last=held.at(-1),mid=held[held.length>>1],t=mid.t
  const start=first.t,end=last.t
  while(frames[i+1]?.t<=end)i++
  if(span(held)>3.7||troubled(events,t)||quietAt(levels,t)||
     events.some(e=>e.t>=start-.22&&e.t<=end+.22&&e.code!=='flowReview'&&e.code!=='rhythmReview'))continue
  const gear=tracks.filter(p=>p.t>=start&&p.t<=end)
  if(gear.some(p=>Math.hypot(p.bx-gear[0].bx,p.by-gear[0].by)>.41))continue
  const change=(a,d)=>frames.filter(f=>f.wrist&&f.conf>.38&&(f.t-a.t)*d>0&&(f.t-a.t)*d<.78&&
   Math.abs(f.size/a.size-1)<.4&&(byWrist(f,a)>.72||dist(f.hips,a.hips,f)>.9||f.tilt>50)).length>=2
  if(!change(first,-1)||!change(last,1))continue
  const pulse=localMeter(notes,t)
  if(!pulse||pulse.beats<6||notes.filter(n=>n.t>start&&n.t<end).length<2)continue
  stops.push({t,start,end})
  if(!notes.some(n=>Math.abs(n.t-start)<.105)&&!notes.some(n=>Math.abs(n.t-end)<.105)||span(held)>1.6)
   faults.push({code:'connection',t,start,end,...mid.hips,metric:'연결 중 정지 '+span(held).toFixed(2)+'초',
    why:'음악이 이어지는 동안 두 동작 사이에서 발과 상체, 손목 움직임이 함께 멈췄습니다.'})
 }
 return {faults,stops}
}

function intervals(frames,predicate,gap,duration){
 const out=[]
 let group=[]
 const check=()=>{if(group.length>=2&&span(group)+.0001>=duration)out.push(group)}
 for(const f of frames){
  if(!predicate(f))continue
  if(group.length&&f.t-group.at(-1).t>gap){check();group=[]}
  group.push(f)
 }
 check()
 return out
}
// Count an upper bound, not a judgement of dance style. An unobserved
// step leaves the window possible. Only visible interruptions close it.
export function danceCapacity(frames,events,stops,window,table){
 const blocks=[...stops]
 for(const e of events){
  const r=table[e.code]
  if(!r||e.t<window.from||e.t>window.to)continue
  if(r[2]>=2||['support','fall','rhythm','connection'].includes(e.code)||e.code.startsWith('drop'))
   blocks.push({start:e.start??e.t,end:e.end??e.t,t:e.t})
 }
 const inverted=intervals(frames,f=>f.conf>=.32&&f.tilt>=134,.23,.089)
 const floor=intervals(frames,f=>f.conf>=.35&&f.tilt>67&&f.tilt<112&&!f.anchor&&
  (f.floor||f.height<.15&&f.wide<40),.24,.78)
 // A sustained supported split or inclined rotation interrupts a step
 // sequence even when a hidden foot prevents valuing the difficulty.
 const held=intervals(frames,f=>f.conf>=.39&&f.anchor&&f.height>.23&&f.wide>116,.22,.35)
 for(const g of [...inverted,...floor,...held]){
  if(g.some((a,i)=>i&&dist(a.hips,g[i-1].hips,a)>1.7))continue
  blocks.push({start:g[0].t,end:g.at(-1).t,t:g[g.length>>1].t})
 }
 for(const e of events)if(['pencheSpin','fouetteSpin','splitSpin'].includes(e.code)&&e.end-e.start>1.25&&
    frames.filter(f=>f.t>=e.start&&f.t<=e.end&&f.wide>140).length>=3)
  blocks.push({start:e.start,end:e.end,t:e.t})
 for(const e of events){
  if(e.code==='fouetteOpen'&&e.end-e.start>=1.25||
    e.code==='brief'&&e.end-e.start>.27&&e.action==='직립 스플릿 밸런스'||
    e.flight&&['splitSmall','splitMedium','splitLarge'].includes(e.code)&&e.action==='사슴 도약')
   blocks.push({t:e.t,start:e.start,end:e.end})
 }
 const windows=[],shortfalls=[]
 let start=window.from
 for(const b of [...blocks.sort((a,b)=>a.start-b.start),{start:window.to,end:window.to}]){
  const room=b.start-start
  if(room>=6&&room<7.999)shortfalls.push({t:start,end:b.start,seconds:room})
  if(room>=7.999){
   for(let t=start;t+7.999<=b.start;){
    const seen=frames.filter(f=>f.t>=t&&f.t<t+8)
    const fixed=seen.length>45&&span(seen)>7.65&&seen.every((f,i)=>!i||f.t-seen[i-1].t<.28)&&
      seen.every(f=>dist(f.hips,seen[0].hips,f)<.58&&f.tilt<30&&f.wide<29)
    // A stationary opening does not prevent a later eight-second
    // sequence from starting as soon as the athlete travels.
    if(!fixed){windows.push(t);t+=8}
    else t+=.1
   }
  }
  start=Math.max(start,b.end)
 }
 return {possible:Math.min(2,windows.length),windows,blocks,shortfalls}
}
// A recording may stop just after a still ending on the floor. Confirm
// a sustained horizontal pose through the very end before inferring a
// missing full-routine requirement. Never change the timer here.
export function heldFloorFinish(data,ending){
 if(!ending||data.type!=='리본'||data.cycle==='2022'||data.duration<87||data.duration>93||
    ending.weight<1.8||!(ending.until>=data.duration-.24&&ending.until-ending.t>=.65))return false
 const tail=data.frames.filter(f=>f.t>=ending.t&&f.t<=ending.until)
 if(tail.length<7||span(tail)<.65)return false
 const mid=tail[tail.length>>1]
 return tail.every((f,i)=>f.hips&&f.size>.07&&f.conf>=.34&&!f.anchor&&Math.abs(f.tilt-90)<15&&
   (!i||f.t-tail[i-1].t<.16)&&dist(f.hips,mid.hips,f)<.3)
}
function completeView(frames,notes,marks,window,ending,data){
 const seconds=window.to-window.from
 if((!ending||ending.weight<2.3&&!heldFloorFinish(data,ending))&&!floorClosure(frames,window,data)||seconds<74||seconds>96||notes.length<seconds*1.15||marks.length<24||
    frames.length<seconds*4||!window.found&&window.from===0&&frames[0].t>1.2)return false
 const bins=new Set(frames.filter(f=>f.conf>=.35).map(f=>Math.floor((f.t-window.from)*2)))
 return bins.size>=seconds*1.68&&span(notes)>seconds*.91&&
  !frames.some((f,i)=>i&&f.t-frames[i-1].t>3.4)
}
// Combine broad changes of pace/intensity and musical effects. Use a
// generous reading for possible effects. A missing element can be inferred
// only with continuous audio, pose and apparatus coverage.
export function contrasts(frames,tracks,notes,marks,levels,window){
 if(!levels?.length||levels.length<window.to*10-4)return
 const speed=[]
 for(let i=1;i<frames.length;i++){
  const a=frames[i-1],b=frames[i],dt=b.t-a.t
  if(dt<.045||dt>.23||a.conf<.34||b.conf<.34||!stable(a,b))continue
  const arm=a.wrist&&b.wrist&&a.wristSide===b.wristSide?Math.min(1,Math.abs(a.reach-b.reach)):0
  const legs=Number.isFinite(a.wide+b.wide)?Math.min(1,Math.abs(a.wide-b.wide)/90):0
  speed.push({t:b.t,motion:(arm+legs+Math.abs(b.tilt-a.tilt)/70+dist(a.hips,b.hips,a))/dt})
 }
 const value=(rows,t,dt)=>median(rows.filter(p=>p.t>=t&&p.t<t+dt).map(p=>p.motion))
 const changes=[]
 const add=t=>{if(changes.every(x=>Math.abs(x-t)>2))changes.push(t)}
 for(let i=Math.ceil(window.from*10)+18;i<window.to*10-18;i+=4){
  const a=median(levels.slice(i-18,i)),b=median(levels.slice(i,i+18)),t=i/10
  const before=value(speed,t-1.8,1.8),after=value(speed,t,1.8)
  if(!Number.isFinite(before+after))continue
  const ratio=(after+1)/(before+1),change=Math.max(ratio,1/ratio)
  const powerChange=Math.abs(a-b)
  if(powerChange>4&&change>1.32||powerChange>2.5&&change>1.85)add(t)
  else if(change>1.55){
   const l=localMeter(notes.filter(n=>n.t<t&&n.t>=t-3.6),t-1.8)
   const r=localMeter(notes.filter(n=>n.t>=t&&n.t<t+3.6),t+1.8)
   if(l?.beats>=5&&r?.beats>=5&&l.cover>.63&&r.cover>.63&&
      Math.abs(l.period-r.period)>.12*Math.max(l.period,r.period)&&
      Math.max(l.period,r.period)<1.75*Math.min(l.period,r.period))add(t)
  }
 }
 const mid=median(notes.map(n=>n.power))
 for(const m of marks){
  if(!m.on||m.conf<.42)continue
  if(notes.some(n=>Math.abs(n.t-m.t)<.135&&n.power>1.6*mid))add(m.t)
 }
 const covered=list=>new Set(list.map(p=>Math.floor((p.t-window.from)/2))).size*2/(window.to-window.from)
 const clear=covered(speed)>.95&&covered(tracks)>.82&&covered(notes)>.95&&marks.length>39&&
  !speed.some((p,i)=>i&&p.t-speed[i-1].t>1.1)
 return {possible:Math.min(changes.length,2),clear}
}
function introduction(frames,tracks,notes,window){
 if(!window.found||!frames.length||frames[0].t>window.from+.14||notes.filter(p=>p.t<window.from+4).length<6)return
 const g=frames.filter(f=>f.t<=window.from+4.12)
 const a=g[0]
 if(!a?.posture||!Array.isArray(a.posture)||a.posture.length!==6||span(g)<4||
  !g.every((f,i)=>Array.isArray(f.posture)&&f.posture.length===6&&(!i||f.t-g[i-1].t<.24)&&
  Math.abs(f.tilt-a.tilt)<11&&dist(f.hips,a.hips,a)<.35&&
  f.posture.every((p,k)=>p&&a.posture[k]&&Math.hypot(p[0]-a.posture[k][0],p[1]-a.posture[k][1])<.36)))return
 const held=tracks.filter(p=>p.t<=g.at(-1).t)
 if(held.length<5||span(held)<3.4||held.some(p=>Math.hypot(p.bx-held[0].bx,p.by-held[0].by)>.43))return
 if(!frames.some(f=>f.t>g.at(-1).t&&f.t<window.from+6&&(dist(f.hips,a.hips,a)>.8||Math.abs(f.tilt-a.tilt)>25)))return
 return {code:'introLong',t:a.t,...a.hips,start:a.t,end:g.at(-1).t,metric:'시작 자세 '+span(g).toFixed(1)+'초',
  why:'음악이 시작된 뒤 첫 동작까지 같은 자세와 수구 위치가 4초 이상 이어졌습니다.'}
}
// A phrase boundary must be audible on each side, sustained for more
// than a beat and supported by the motion of more than one segment.
// Reject fades, missing frames, changing zoom and active gear accents.
export function unmarkedChanges(frames,tracks,events,notes,hits,levels,window){
 if(!levels?.length||levels.length<window.to*10-4||frames.length<22||!tracks.length)return []
 const activity=[]
 for(let i=1;i<frames.length;i++){
  const a=frames[i-1],b=frames[i],dt=b.t-a.t
  if(dt<.035||dt>.21||Math.min(a.conf,b.conf)<.37||!stable(a,b)||!a.shoulders||!b.shoulders)continue
  const body=Math.abs(b.tilt-a.tilt)/50+Math.abs(b.facing-a.facing)*.64
  const leg=Number.isFinite(b.wide+a.wide)?Math.abs(b.wide-a.wide)/64:undefined
  const hand=b.wrist&&a.wrist&&b.wristSide===a.wristSide?
   Math.hypot(b.reach-a.reach,(b.wrist.x-b.shoulders.x)*b.ratio/b.size-(a.wrist.x-a.shoulders.x)*a.ratio/a.size):undefined
  if(!Number.isFinite(body)||!Number.isFinite(leg)&&!Number.isFinite(hand))continue
  activity.push({t:b.t,body:body/dt,move:(body+Math.min(.99,Math.max(leg||0,hand||0)))/dt,point:b.hips})
 }
 const changes=[]
 for(let i=Math.ceil(window.from*10)+24;i<window.to*10-24;i++){
  const t=i/10
  if(troubled(events,t)||quietAt(levels,t))continue
  const pre=levels.slice(i-18,i),post=levels.slice(i,i+18)
  const a=median([...pre]),b=median([...post]),gap=Math.abs(b-a),sign=Math.sign(b-a)
  if(gap<7||Math.min(a,b)<-40||[0,9].some(j=>
    (median(post.slice(j,j+9))-median(pre.slice(j,j+9)))*sign<gap*.6))continue
  // Centre the check on the change itself. A pronounced movement on
  // the beat must also clear nearby, overlapping audio windows.
  if((median(post.slice(0,4))-median(pre.slice(-4)))*sign<gap*.61)continue
  const before=notes.filter(p=>p.t<t&&p.t>=t-2),after=notes.filter(p=>p.t>=t&&p.t<t+2)
  if(Math.min(before.length,after.length)<3)continue
  const near=activity.filter(p=>Math.abs(p.t-t)<1.8)
  if(near.length<20||span(near)<3.2||near.some((p,j)=>j&&p.t-near[j-1].t>.32))continue
  const left=near.filter(p=>p.t<t),right=near.filter(p=>p.t>=t)
  if(Math.min(left.length,right.length)<9)continue
  const speed=g=>median(g.map(p=>p.move)),ratio=(speed(right)+.5)/(speed(left)+.5)
  const body=g=>median(g.map(p=>p.body))
  const trunk=(body(right)+.5)/(body(left)+.5)
  // A clearly reflected contrast in any direction, including an
  // intentional counterpoint, is sufficient to avoid this inference.
  if(Math.min(speed(left),speed(right))<1||ratio<.85||ratio>1.18||trunk<.79||trunk>1.26)continue
  const gear=tracks.filter(p=>Math.abs(p.t-t)<.65&&Number.isFinite(p.bx+p.by)&&
   (p.quality!=null?p.quality>=22:p.r?p.count>=34:p.score>=340))
  if(gear.length<6||gear[0].t>t-.36||gear.at(-1).t<t+.36||
     gear.some((p,j)=>j&&(p.t-gear[j-1].t>.23||Math.hypot(p.bx-gear[j-1].bx,p.by-gear[j-1].by)>1)))continue
  if(hits.some(p=>Math.abs(p.t-t)<.36)||events.some(p=>Math.abs(t-p.t)<.43))continue
  const point=right[0].point
  changes.push({code:'rhythm',t,...point,action:'음악 강약 전환',gap,metric:'음량 변화 약 '+Math.round(gap)+' dB',
   why:'음악의 강약이 크게 바뀌는 동안 몸통과 팔다리의 속도가 비슷했고 수구에도 뚜렷한 강조가 보이지 않았습니다.'})
 }
 const out=[]
 for(const c of changes.sort((a,b)=>b.gap-a.gap))if(out.every(p=>Math.abs(c.t-p.t)>3.6))out.push(c)
 return out.sort((a,b)=>a.t-b.t)
}

// A sustained bend must also be supported by the knee angle. Pure
// camera zoom changes apparent hip height without flexing the knee.
export function kneeBeats(frames){
 const out=[]
 const leg=f=>f.anchor&&f.conf>.38&&f.tilt<33&&f.thighVisible&&Number.isFinite(f.supportAngle)
 for(let i=1;i<frames.length-1;i++){
  const f=frames[i]
  if(!leg(f)||f.supportAngle>151)continue
  const g=frames.slice(Math.max(0,i-20),i+21).filter(a=>Math.abs(a.t-f.t)<.48&&leg(a))
  if(g.length<6||g.some((p,j)=>p.supportAngle<f.supportAngle||j&&(p.t-g[j-1].t>.215||!stable(p,g[j-1]))))continue
  const before=g.filter(a=>a.t<f.t-.105),after=g.filter(a=>a.t>f.t+.105)
  if(![before,after].every(v=>v.length>=2&&v.some(a=>a.supportAngle>163&&a.supportAngle-f.supportAngle>=23)))continue
  const close=g.filter(p=>Math.abs(p.t-f.t)<.135&&p.supportAngle<159&&p.conf>.41)
  if(close.length<2||!close.some(a=>a.conf>.52)||g.some(a=>Math.abs(a.facing-f.facing)>.57))continue
  const strength=median(close.map(p=>p.conf))
  if(out.some(p=>Math.abs(p.t-f.t)<.35))continue
  out.push({t:f.t,...f.supportKnee||f.hips,conf:strength,label:'무릎 굽히기'})
 }
 return out
}

export function artistry(data,events,beats,hits,range,ending,table){
 const {levels,duration}=data
 const window=musicWindow(range,ending,levels,duration)
 const inside=p=>p.t>=window.from&&p.t<=window.to
 const frames=data.frames.filter(inside),tracks=(data.apparatus||[]).filter(inside)
 const played=beats.filter(inside)
 const notes=attacks(played),marks=phraseMarks(hits.filter(inside),notes)
 const report={marks,window,faults:[]}
 if(span(notes)<6)return report
 const off=marks.length>=5?phrasingFaults(marks,events,levels)
  .map(e=>reviewTiming(e,marks.find(m=>m.t===e.t),played,data.fps)):[]
 const links=transitions(frames,tracks,events,notes,levels,window)
 const faults=report.faults=[...off,...links.faults.filter(q=>!off.some(e=>Math.abs(q.t-e.t)<.6))]
 clubAccents(data,faults,marks,played,events)
 const missed=missedAccents(frames,tracks,events,beats.filter(inside),notes,hits,marks,levels)
 for(const e of missed)if(faults.every(q=>Math.abs(q.t-e.t)>=1.2))faults.push(e)
 for(const e of unmarkedChanges(frames,tracks,events,notes,hits,levels,window))
  if(faults.every(q=>Math.abs(q.t-e.t)>=1.2))faults.push(e)
 const delay=events.find(e=>['drop0','drop1','drop2'].includes(e.code)&&e.end-e.t>=4&&
  e.t>=window.from&&e.end<=window.to)
 if(delay)faults.push({code:'continuity',t:delay.t,x:delay.x,y:delay.y,start:delay.t,end:delay.end,
  metric:'수구 회수 '+(delay.end-delay.t).toFixed(2)+'초',why:'수구를 놓친 뒤 회수할 때까지 4초 이상 연기가 끊겼습니다.'})
 const intro=introduction(frames,tracks,notes,window)
 if(intro)faults.push(intro)
 if(data.cycle!=='2022')faults.push(...gapAccents({marks,frames,beats:played,levels,events,
  claimed:[...faults,...(data.rhythm||[])],fps:data.fps}))
 // Count visible opportunities even when the ending is obscured.
 // Negative evidence for a whole routine still needs a complete view.
 if(!frames.length||window.to-window.from<8)return report
 const throws=(data.arcs||[]).filter(a=>a.high&&inside(a)&&a.start<a.t&&a.t<a.end)
 const dance=danceCapacity(frames,[...events,...faults,...(data.rhythm||[])],[...links.stops,...throws],window,table)
 const changes=contrasts(frames,tracks,notes,marks,levels,window)
 const whole=completeView(frames,notes,marks,window,ending,data)
 report.observed={dance:dance.possible,changes:changes?.possible,whole,contrasts:whole&&!!changes?.clear}
 if(!whole)return report
 const coverage=floorCoverage(frames,data.floor,window)
 if(coverage)faults.push(coverage)
 const deficit=(number,code,label,why,references)=>{
  for(let i=number;i<2;i++){
   const cue=references[i-number]
   if(!cue)continue
   const f=frames.reduce((a,b)=>Math.abs(a.t-cue.t)<Math.abs(b.t-cue.t)?a:b)
   const span=cue.seconds?' / 추가 구간 '+cue.seconds.toFixed(2)+'초':''
   faults.push({t:f.t,...f.hips,code,routineStart:window.from,routineEnd:window.to,action:'전체 구성',
    metric:label+' '+number+' / 2'+span,why})
  }
 }
 // Show a representative interruption, not a fictitious missing timestamp.
 const examples=dance.shortfalls.sort((a,b)=>b.seconds-a.seconds).slice(0,1)
 for(const b of dance.blocks.slice().sort((a,b)=>(b.end-b.start)-(a.end-a.start)))
  if(examples.every(g=>Math.abs(g.t-b.t)>2))examples.push(b)
 report.dance=dance.possible
 deficit(dance.possible,'danceMissing','연속 8초 구간','연기 전체에서 난도나 리듬 단절 없이 이어질 수 있는 8초 구간이 두 곳 미만입니다.',examples)
 if(changes?.clear){
  report.changes=changes.possible
  deficit(changes.possible,'dynamicMissing','강약 변화와 효과','음악과 함께 바뀌는 동작의 속도와 강약 또는 뚜렷한 효과가 두 곳 미만입니다.',[frames[0],frames.at(-1)])
 }
 return report
}

// Track criteria on the same base. Only use a body difficulty that covers
// the entire base, and defer credit to the panel in case its DB is excluded.
function coveredDB(events,start,end,table){
 return events.find(e=>e.code!=='risk'&&table[e.code]?.[2]>0&&table[e.code][0]!=='수구'&&
  e.start<=start&&e.end>=end)
}
function floorPosition(frames,start,end){
 const g=frames.filter(f=>f.t>=start-.056&&f.t<=end+.056)
 return g.length>=3&&g[0].t<=start+.09&&g.at(-1).t>=end-.09&&g.some(f=>f.floor||supine(f))&&
  g.every((f,i)=>f.tilt>64&&f.tilt<112&&!f.anchor&&(!i||f.t-g[i-1].t<.22&&stable(f,g[i-1])))
}
function daEvent(code,path,labels,db){
 const p=path[path.length>>1],metric=labels.join(' / ')
 return {code,t:p.t,x:p.x,y:p.y,...(p.r?{radius:p.r}:{}),start:path[0].t,end:path.at(-1).t,
  ...(db?{dbAt:db.t}:{}),metric,why:metric+' 조건이 같은 수구 동작에서 확인됐습니다.'}
}
function separate(out,p){
 return !out.some(e=>p.start<e.end+.3&&p.end>e.start-.3)
}
export function hoopBases(frames,rings,events,table){
 const out=[]
 const multiple=m=>!!(m&1&&m&14||m&2&&m&12)
 for(let i=0;i<rings.length;i++){
  const a=rings[i]
  if(!(a.count>=31&&a.r>0))continue
  const path=[a]
  for(let j=i+1;j<rings.length;j++){
   const p=rings[j],b=path.at(-1)
   if(p.t-a.t>1.45||p.t-b.t>.23||p.count<31||Math.abs(p.r/a.r-1)>.22||
      Math.abs(p.size/a.size-1)>.27||Math.hypot((p.x-b.x)*p.ratio,p.y-b.y)>1.39*p.r)break
   path.push(p)
   if(path.length<4||span(path)<.235)continue
   const free=path.slice(1,-1).every(q=>q.free===true&&q.gap>.52)
   const under=path.filter(q=>q.under===true&&q.gap<.35).length>=2
   const moving=Math.hypot(a.bx-p.bx,a.by-p.by)>.9
   if(!moving)continue
   const behind=path.filter(q=>q.behind===true).length>=Math.ceil(path.length*.6)
   const db=coveredDB(events,a.t,p.t,table)
   // For the floor roll, the floor itself is not an additional criterion.
   // Require a visible impulse, a detached rolling interval and recapture.
   const prior=rings[i-1]
   if((db||a.behind===true&&prior?.behind===true&&a.t-prior.t<.16)&&free&&path.length>=5&&a.gap<.29&&p.gap<.29&&Math.abs(p.x-a.x)*p.ratio>2.1*a.r&&
     path.every((q,k)=>q.inside===0&&Math.abs(q.ground)<.32&&Math.abs(q.y-a.y)<.36*a.r&&
      (!k||(q.x-path[k-1].x)*(p.x-a.x)>0))){
    const e=daEvent('daFloorRoll',path,[db?'신체난도':'몸 뒤에서 시작','손에서 분리된 구르기'],db)
    if(separate(out,e))out.push(e)
    break
   }
   const enter=a.outMask&p.inMask,exit=a.inMask&p.outMask,mask=multiple(enter)?enter:exit
   if(!multiple(mask)||!path.slice(1,-1).some(q=>q.inMask&mask))continue
   const floor=floorPosition(frames,a.t,p.t)
   if(!floor&&!(db&&behind))continue
   const detached=free&&path.every(q=>q.free===true)&&Math.hypot((p.x-a.x)*p.ratio,p.y-a.y)>.75*a.r
   if(!detached&&!under&&!behind)continue
   const e=daEvent('daHoop',path,[floor?'바닥 자세':'신체난도',behind?'시야 밖':detached?'양손 분리':'다리 아래'],floor?null:db)
   if(separate(out,e))out.push(e)
   break
  }
 }
 return out
}
function circles(tracks,hand){
 const out=[]
 let path=[],angle=0
 for(const p of tracks){
  if(p.hand!==hand||p.score<310||Math.abs(Math.hypot(p.dx,p.dy)-1)>.02)continue
  const a=path.at(-1)
  if(!a){path=[p];continue}
  const dt=p.t-a.t,arc=Math.atan2(p.dy*a.dx-p.dx*a.dy,p.dx*a.dx+p.dy*a.dy)
  const wrist=Math.hypot(p.bx-a.bx-.6*(p.dx-a.dx),p.by-a.by-.6*(p.dy-a.dy))
  if(!Number.isFinite(wrist+arc)||dt>.205||dt<.035||p.t-path[0].t>1.32||Math.abs(arc)>2.57||
    Math.abs(a.size/p.size-1)>.26||wrist>.36+dt*5){path=[p];angle=0;continue}
  if(arc*angle<0&&Math.abs(arc)>.17){path=[a];angle=0}
  path.push(p);angle+=arc
  if(path.length>=5&&Math.abs(angle)>=Math.PI*2-1e-5&&span(path)>=.24){
   out.push(path);path=[p];angle=0
  }
 }
 return out
}
export function clubBases(frames,tracks,events,table){
 const left=circles(tracks,4),right=circles(tracks,5),out=[]
 for(const a of left){
  const b=right.find(q=>Math.min(a.at(-1).t,q.at(-1).t)-Math.max(a[0].t,q[0].t)>.68*Math.max(span(a),span(q)))
  if(!b)continue
  const different=a.filter(p=>b.some(q=>Math.abs(p.t-q.t)<.04&&dist(p,q,p)>.31))
  if(different.length<4)continue
  const path=[...a,...b].sort((u,v)=>u.t-v.t)
  const start=path[0].t,end=path.at(-1).t
  const db=coveredDB(events,start,end,table)
  const floor=floorPosition(frames,start,end)
  const below=[a,b].some(g=>g.filter(p=>p.under===true).length>=Math.ceil(g.length*.68))
  const behind=[a,b].every(g=>g.filter(p=>p.behind===true).length>=Math.ceil(g.length*.68))
  if(!below&&!behind||!db&&!floor)continue
  const e=daEvent('daClub',path,[db?'신체난도':'바닥 자세',below?'다리 아래':'시야 밖','양손 각 1회전'],db)
  if(separate(out,e))out.push(e)
 }
 return out
}

// Require both ends and a measured arc. Combine criteria from the same
// action (release or catch), never one criterion from each end.
export function smallHoopThrows(rings,events,table){
 const credits=[]
 for(let i=0;i<rings.length-5;i++){
  const a=rings[i]
  if(!(a.count>=32&&a.gap<.25&&a.free===false&&a.hands))continue
  const path=[a]
  for(let j=i+1;j<rings.length;j++){
   const p=rings[j],prev=path.at(-1)
   if(p.t-a.t>1.35||p.t-prev.t>.185||p.t-prev.t<.04||!(p.count>=32)||
    Math.abs(p.r/a.r-1)>.2||Math.abs(p.size/a.size-1)>.24||dist(p,prev,a)>1.85)break
   path.push(p)
   if(p.free===true&&p.gap>.48&&p.clear)continue
   if(path.length<6||span(path)<.36||!(p.gap<.25&&p.free===false&&p.hands))break
   const apex=path.reduce((u,v)=>u.by<v.by?u:v),high=path.indexOf(apex)
   if(high<2||high>=path.length-2||Math.min(a.by,p.by)-apex.by<1.22||
     Math.max(a.by,p.by)-apex.by>5.8||Math.min(a.y,p.y)-apex.y<.95*a.size||
     path.some((v,k)=>k&&(v.by-path[k-1].by)*(k<=high?1:-1)>.08))break
   const db=coveredDB(events,a.t,p.t,table)
   if(!db)break
   for(const q of [a,p]){
    const flank=rings[q===a?i-1:j+1]
    if(!flank||Math.abs(flank.t-q.t)>.165||!(flank.gap<.28&&flank.count>=31))continue
    const label=q.under===true&&flank.under===true?'다리 아래':q.behind===true&&flank.behind===true?'시야 밖':''
    if(!label)continue
    const e=daEvent('daSmall',path,['신체난도',label+(q===a?' 던지기':' 받기')],db)
    if(separate(credits,e))credits.push({...e,t:q.t,x:q.x,y:q.y,radius:q.r})
    break
   }
   break
  }
 }
 return credits
}
export function ballBounce(e,frames,events,table){
 const trail=e.trail
 if(e.behind!==true||!e.origin||!(e.t-e.start>=.18)||!trail||trail.length<4)return
 const a=trail[0],index=trail.findIndex(p=>p.held)
 if(!a.grounded||!a.free||index<2||!trail[index+1]?.held||a.r/a.size<.15||a.r/a.size>.27||
   a.y-e.origin.y<.62*a.size||Math.abs(e.t-a.t)>.035)return
 const b=trail[index]
 if(b.t-a.t>.76||b.t-a.t<.16||a.y-b.y<.68*a.size)return
 const path=trail.slice(0,index+2)
 if(path.some((p,i)=>i&&(p.t-path[i-1].t>.22||p.t<=path[i-1].t||dist(p,path[i-1],a)>.95||
    Math.abs(p.size/a.size-1)>.21||Math.abs(p.r/a.r-1)>.22||
    i<=index&&(p.y>path[i-1].y+.035*a.size||p.grounded))))return
 const knee=frames.find(f=>Math.abs(f.t-b.t)<.075&&f.conf>=.46&&f.anchor&&f.supportKnee&&
  Math.abs(f.anchor.y-a.y-a.r)<.38*a.size&&b.y<=f.supportKnee.y)
 const db=coveredDB(events,e.start,b.t,table)
 if(!knee||!db)return
 return {code:'daBounce',x:a.x,y:a.y,t:e.t,start:e.start,end:b.t,dbAt:db.t,
  metric:'시야 밖 / 신체난도 / 무릎 높이',why:'몸 뒤에서 내려보낸 볼이 바닥에 닿고 무릎 높이 이상 올라와 손에 돌아왔습니다.'}
}

// A physical accent may coincide with neither a strong beat nor a weak
// onset. Compare the actual audio on both sides, and only act if the
// neighbouring gestures set a clear local rhythm. Keep the original
// attack times, including subdivisions that failed the tempo vote.
export function accentIsolation({marks,beats,levels,frames,claimed=[],events=[],fps}){
 const out=[]
 if(!levels?.length||!frames?.length||!beats?.length||!(fps>=8)||!(marks?.length>=4))return out
 const raw=beats.flatMap(b=>[b,b.low]).filter(b=>b?.strength>.28&&Number.isFinite(b.t)).sort((a,b)=>a.t-b.t)
 for(const h of marks){
  if(h.on||!h.label||h.uncertain||!Number.isFinite(h.x+h.y)||!(h.conf>=.5&&h.strength>=1.6)||
    troubled(events,h.t)||[...claimed,...out].some(p=>Math.abs(p.t-h.t)<1.2)||
    quietAt(levels,h.t)||h.pulse&&Math.abs(h.pulse.offset)<.115)continue
  const near=raw.filter(b=>Math.abs(b.t-h.t)<3.1)
  const a=near.findLast(p=>p.t<=h.t),b=near.find(p=>p.t>=h.t)
  if(!a||!b||near.length<7||b.t-a.t>1.36)continue
  const delta=Math.min(h.t-a.t,b.t-h.t)
  if(delta+1e-6<.14+.5/fps||Math.max(a.strength,b.strength)<median(near.map(q=>q.strength)))continue
  const neighbours=marks.filter(p=>p!==h&&!p.uncertain&&Math.abs(p.t-h.t)<4.3)
  const related=neighbours.filter(p=>p.on&&p.conf>.41&&p.nearest<.11)
  if(!related.some(p=>p.t<h.t)||!related.some(p=>p.t>h.t))continue
  const phase=(h.t-a.t)/(b.t-a.t)
  if(neighbours.some(q=>!q.on&&(
    h.pulse&&q.pulse&&Math.abs(q.pulse.period-h.pulse.period)<.042&&
    Math.abs((q.t-h.t)/h.pulse.period-Math.round((q.t-h.t)/h.pulse.period))<.15||
    q.label===h.label&&(Math.abs(phase-.5)<.09||Math.abs(q.delta-h.delta)<.07))))continue
  const section=frames.filter(p=>Math.abs(p.t-h.t)<.26&&p.conf>=.25)
  const f=section.find(p=>Math.abs(p.t-h.t)<.065)
  if(!f||section.length<4||span(section)<.31||section.some((p,j)=>Math.abs(p.size/f.size-1)>.4||
    j&&(p.t-section[j-1].t>.21||Math.hypot((p.hips.x-section[j-1].hips.x)*p.ratio,
     p.hips.y-section[j-1].hips.y)>1.35*f.size)))continue
  const k=Math.round(h.t*10),audio=levels.slice(k-3,k+4)
  if(k<20||k+20>levels.length||audio.length!==7||Math.min(...audio)<-46)continue
  out.push({t:h.t,x:h.x,y:h.y,code:'rhythm',action:h.label,
   metric:'앞 음과 '+(h.t-a.t).toFixed(2)+'초 / 뒤 음과 '+(b.t-h.t).toFixed(2)+'초',
   why:h.label+' 동작이 앞뒤 '+related.length+'개 동작과 달리 저음과 전체 음역의 강세 사이에 있습니다. 반복되는 엇박과 촬영 전환을 검사했습니다. 음악에 맞춘 표현인지 확인하세요.'})
 }
 return out
}
// If the clip ends before the usual post-performance pause, require
// independently observed motion into the final floor pose, a held body
// line AND immobilisation of the apparatus. This only gates assessment
// of the composition. It never sets the stop time or a timing penalty.
export function floorClosure(frames,window,data){
 if(data.cycle==='2022'||!window.found||data.type!=='곤봉'||!frames?.length||
    !(data.duration-window.to>=0&&data.duration-window.to<=.16&&window.to-window.from>=75&&window.to-window.from<96)||
    frames[0].t-window.from>.28||window.to-frames.at(-1).t>.15||
    data.breaks?.some(t=>t>=window.to-2.3))return false
 const pose=frames.filter(f=>f.t>=window.to-1.25)
 if(pose.length<10||span(pose)<1)return false
 const centre=pose[pose.length>>1]
 if(!pose.every((f,i)=>f.hips&&f.conf>=.34&&!f.anchor&&f.size>.064&&Math.abs(f.tilt-90)<13&&
    (!i||f.t-pose[i-1].t<.155)&&dist(f.hips,centre.hips,centre)<.27&&Math.abs(f.size/centre.size-1)<.32))return false
 // The detector's left/right hand labels can swap during the transition
 // to the mat. Match the two club ends by colour and separation instead.
 const views=(data.actionView||[]).filter(p=>p.t>pose[0].t-1.25&&p.t<=window.to)
 const pair=(p,ref,far)=>{
  const seen=p.tips?.filter(([u,v,q,,r,g,b])=>q>=152&&v< -13&&Math.max(r,g,b)-Math.min(r,g,b)>50&&
    Math.hypot((r-g)-(ref[4]-ref[5]),(b-g)-(ref[6]-ref[5]))<72)
  return seen?.some(u=>seen.some(v=>u!==v&&(far?u[1]< -39&&Math.abs(u[1]-v[1])>=21&&
    Math.abs(u[0]-v[0])<=22:Math.hypot(u[0]-v[0],u[1]-v[1])<16)))
 }
 const ends=views.filter(p=>p.t>=pose[0].t)
 const ref=ends.flatMap(p=>p.tips||[]).find(([u,v,q,,r,g,b])=>q>=180&&v< -36&&Math.max(r,g,b)-Math.min(r,g,b)>75)
 if(!ref)return false
 const before=views.filter(p=>p.t<pose[0].t&&pair(p,ref,false)),held=ends.filter(p=>pair(p,ref,true))
 if(before.length<2||span(before)<.085||held.length<9||span(held)<.58||window.to-held.at(-1).t>.22)return false
 const gear=(data.apparatus||[]).filter(p=>p.score>=300&&Number.isFinite(p.bx+p.by)&&p.t<=window.to)
 for(const hand of [4,5]){
  const g=gear.filter(p=>p.hand===hand&&p.t>=pose[0].t&&p.by<-.7)
  if(g.length<9||span(g)<.95||window.to-g.at(-1).t>.16)continue
  const mid=g[g.length>>1]
  if(g.every((p,j)=>(!j||p.t-g[j-1].t<=.21)&&Math.hypot(p.bx-mid.bx,p.by-mid.by)<=.56))return true
 }
 return false
}

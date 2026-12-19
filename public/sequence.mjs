// Combine the pixel scan of an elevated leg and the joint track. In profile,
// MoveNet can swap ankles at full extension. Do not bridge a shot change,
// replace an existing difficulty, or count a contour alone as a difficulty.
const windowed=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const duration=a=>a.at(-1).t-a[0].t
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
const overlaps=(a,b,pad=.0)=>(a.end??a.t)+pad>=(b.start??b.t)&&(a.start??a.t)-pad<=(b.end??b.t)
const groups=(list,gap)=>{
 const result=[]
 for(const p of list){
  if(!result.length||p.t-result.at(-1).at(-1).t>gap+1e-6)result.push([])
  result.at(-1).push(p)
 }
 return result
}
const opposed=(f,axis)=>Math.sign(f.shoulders.x-f.hips.x)===-axis
const objectTrace=d=>d.type==='리본'?d.ribbon||[]:d.type==='볼'?d.balls||[]:d.apparatus||[]
const visible=p=>p.r>0?p.count>=26||p.quality>=19:p.peak!=null?p.span>1&&p.gap<1.8:p.score>=300
const conflict=(items,q,rules)=>items.some(e=>overlaps(q,e,.16)&&
 (rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구'||['fall','handReview','support','step'].includes(e.code)||/^drop/.test(e.code)))
function projectedTurn(path,pose,track){
 // Each extreme must persist across samples. Five alternating extremes
 // delimit two complete cycles, including both return phases.
 const flips=[]
 for(const p of path){
  if(Math.abs(p.top)<.18)continue
  const axis=Math.sign(p.top),prev=flips.at(-1)
  if(!prev||axis!==prev.axis)flips.push({axis,start:p.t,end:p.t,n:1})
  else{prev.end=p.t;prev.n++}
 }
 const clean=flips.filter(q=>q.n>=3&&q.end-q.start>=.09)
 if(clean.length<3)return
 const mid=g=>(g.start+g.end)/2
 const runs=[]
 for(const [i,q] of clean.entries()){
  const last=clean[i-1]
  if(!last||mid(q)-mid(last)>.62||mid(q)-mid(last)<.16||q.axis===last.axis)runs.push([])
  runs.at(-1).push(q)
 }
 const run=runs.sort((a,b)=>b.length-a.length)[0]
 const rotations=Math.floor((run.length-1)/2)
 if(!rotations||rotations>10)return
 const start=run[0].start,end=run.at(-1).end,inside=windowed(start,end)
 const bent=pose.filter(f=>inside(f)&&f.tilt>=83&&f.conf>=.3)
 if(bent.length<6||bent.filter(f=>f.tilt>105).length<4||duration(bent)<.6||
  !bent.some(f=>f.wide>=156)||!bent.some(f=>f.wrist)||
  track.filter(inside).length<4||pose.some(f=>inside(f)&&f.conf>.55&&f.tilt<47))return
 const sides=bent.filter(f=>Math.abs(f.shoulders.x-f.hips.x)*f.ratio>f.size*.45)
 if(![-1,1].every(axis=>sides.filter(f=>opposed(f,axis)).length>=2))return
 const peak=bent.reduce((a,b)=>(a.wide||0)>(b.wide||0)?a:b)
 return {code:'pencheTurn',t:peak.t,...peak.hips,start,end,rotations,
  metric:'다리 방향 '+run.length+'구간 / 팡셰 '+rotations+'회',
  why:'다리 윤곽이 좌우로 반복해 돌아오고 상체 방향도 바뀌었습니다. 수구 이동과 겹치는 완전한 회전 수를 추정했습니다. 지지발과 스플릿을 확인하세요.'}
}

export function contourSkills(data,events,rules){
 if(data.cycle==='2022'||!data.frames?.length)return []
 const legs=data.rimView?.legs||data.objectView?.legs||data.raised
 if(!legs?.length)return []
 const out=[],trace=objectTrace(data).filter(visible),ratio=data.frames[0].ratio
 for(const path of groups(legs.filter(p=>p.strength>=15&&p.free>=7&&Math.abs(p.base)<.43),.155)){
  if(path.length<6||duration(path)<.28)continue
  const start=path[0].t,end=path.at(-1).t,span={start,end}
  if(conflict([...events,...out],span,rules))continue
  const s=median(path.map(p=>p.size)),cx=median(path.map(p=>p.x)),cy=median(path.map(p=>p.y))
  if(!s||path.filter(p=>Math.abs(p.size/s-1)>.38||Math.abs(p.y-cy)>s*.47||Math.abs(p.x-cx)*ratio>s*.95).length>path.length*.12)continue
  const track=trace.filter(windowed(start-.12,end+.12))
  const poses=data.frames.filter(windowed(start-.055,end+.055)).filter(f=>f.conf>.28&&Math.abs(f.size/s-1)<.45)
  if(poses.length<4||track.length<2)continue
  if(duration(path)>=1){
   const pivot=projectedTurn(path,poses,track)
   if(pivot)out.push(pivot)
   continue
  }
  if(path.filter(p=>p.free>=10&&p.strength>=16).length<5)continue
  const split=poses.filter(f=>f.wide>=155&&f.height>.45&&f.conf>=.39&&f.tilt>=51&&f.tilt<117)
  const fixed=poses.filter(f=>f.anchor&&f.anchor.y-f.hips.y>1.55*s&&f.supportAngle>=154)
  if(split.length<3||duration(split)<.14||fixed.length<3||duration(fixed)<.18||
    !split.some(f=>f.wide>=165)||!split.some(f=>f.tilt>=70))continue
  const foot=median(fixed.map(f=>f.anchor.x))
  if(fixed.some(f=>Math.abs(f.anchor.x-foot)*ratio>.36*s)||!poses.some(f=>f.wrist)||!track.some(windowed(start,end)))continue
  const wide=poses.filter(f=>f.tilt>=60)
  if(wide.length<4||duration(wide)<.23||wide.some(f=>!opposed(f,Math.sign(cx-wide[0].shoulders.x))))continue
  const deep=wide.filter(f=>f.tilt>=105)
  const hands=wide.flatMap(f=>f.wrists||[])
  const held=hands.filter(w=>w.y<cy-1.22*s&&Math.abs(w.x-cx)*ratio<.78*s)
  const peak=split.reduce((a,b)=>a.wide>b.wide?a:b)
  const rec={...span,t:Math.min(end,Math.max(start,peak.t)),...peak.hips}
  const arch=deep.length>=3&&duration(deep)>=.14&&wide[0].tilt<=80&&wide.at(-1).tilt>105
  const stable=wide.filter(f=>Math.abs(f.tilt-90)<=20)
  const free=hands.length>=4&&!held.length&&hands.filter(w=>w.y>=cy-.55*s).length>=3
  const clip=events.find(e=>e.code==='sideReview'&&overlaps(e,span,.1))
  // Keep assistance or direction ambiguous if the two views disagree.
  if(!arch&&(stable.length<3||duration(stable)<.17||!free&&held.length<3)){
   if(!clip&&!events.some(e=>e.code==='inclineReview'&&overlaps(e,span)))out.push({...rec,code:'inclineReview',metric:'다리 윤곽 '+path.length+'장 / 지지발 '+fixed.length+'장',why:'들어 올린 다리와 지지발이 확인됩니다. 다리의 방향과 손의 도움, 수구 조작을 확인하세요.'})
   continue
  }
  const code=arch?'deepFront':free?'sideHold':'sideHelp'
  const db={...rec,code,metric:'다리 윤곽 '+path.length+'장 / 다리 벌림 최대 '+Math.round(peak.wide)+'°',
   why:'다리 윤곽과 지지발, 어깨 위치가 이어지고 수구가 움직였습니다. '+(arch?'상체가 수평보다 낮아졌습니다.':'촬영 방향에 따른 앞뒤 구분과 손의 보조 여부를 확인하세요.')}
  out.push(db)
  if(clip)events.splice(events.indexOf(clip),1)
  // Require a complete entry and release on the same shot for a short hold.
  const outside=f=>f.conf>=.42&&f.wide!=null&&f.wide<117&&f.height<.3&&f.tilt<60&&
   Math.abs(f.size/s-1)<.28&&Math.abs(f.hips.x-cx)*ratio<1.1*s&&Math.abs(f.hips.y-cy)<.5*s
  const before=data.frames.findLast(f=>f.t<start&&f.t>start-.42&&outside(f))
  const after=data.frames.find(f=>f.t>end&&f.t<end+.42&&outside(f))
  if(before&&after&&after.t-before.t<.99&&!events.some(e=>e.code==='brief'&&overlaps(e,span,.26))){
   out.push({...rec,code:'brief',metric:'진입부터 해제까지 '+(after.t-before.t).toFixed(2)+'초',
    why:'다리를 들기 전과 내린 후의 자세까지 포함해 1초 미만이었습니다.'})
  }
 }
 return out
}

// Locate distinct wrist accents missed by single-hand tracking. Use BOTH
// sides of a reversal and coordinates relative to the shoulders to remove
// camera motion. A new accent alone never creates a deduction.
export function pairedAccents(frames,other=[]){
 const found=[]
 for(let i=2;i<frames.length-2;i++){
  const f=frames[i]
  if(f.conf<.56||f.wrists?.length!==2||!f.shoulders||f.tilt>80||!(f.size>.025))continue
  const a=frames.slice(Math.max(0,i-7),i).findLast(q=>f.t-q.t>=.14)
  const b=frames.slice(i+1,i+8).find(q=>q.t-f.t>=.14)
  if(!a||!b||b.t-a.t>.48||[a,b].some(q=>q.conf<.48||q.wrists?.length!==2||
    Math.abs(q.size/f.size-1)>.22||Math.abs(q.shoulders.x-f.shoulders.x)*f.ratio>f.size*1.1||
    Math.abs(q.shoulders.y-f.shoulders.y)>f.size*.8))continue
  let signal=0,peak
  for(const p of f.wrists){
   const u=a.wrists.find(w=>w.id===p.id),v=b.wrists.find(w=>w.id===p.id)
   if(!u||!v||![p,u,v].every(w=>Number.isFinite(w.dx+w.dy)))continue
   const ax=p.dx-u.dx,ay=p.dy-u.dy,bx=p.dx-v.dx,by=p.dy-v.dy
   const l=Math.hypot(ax,ay),r=Math.hypot(bx,by)
   if(Math.min(l,r)<.36||Math.max(l,r)>2.3||(ax*bx+ay*by)<.53*l*r)continue
   const strength=Math.min(l,r)
   signal+=strength
   if(!peak||peak.strength<strength)peak={...p,strength}
  }
  if(!peak||signal<1.18||signal-peak.strength<.355||
    other.some(m=>Math.abs(m.t-f.t)<.34))continue
  found.push({t:f.t,x:peak.x,y:peak.y,conf:f.conf,strength:signal,label:'양팔 방향 전환'})
 }
 const out=[]
 for(const h of found.sort((a,b)=>b.strength-a.strength))if(!out.some(q=>Math.abs(q.t-h.t)<.46))out.push(h)
 return out.sort((a,b)=>a.t-b.t)
}

// A sharp, unaccompanied movement between two distinct music attacks, in
// an otherwise coordinated passage. Require a return to the original
// timing. Repeated displaced accents and sustained silence are ambiguous.
export function isolatedTiming({marks,beats,levels,frames,events,claimed,fps}){
 if(!marks?.length||!levels?.length||!(fps>=8))return []
 const raw=beats.flatMap(b=>[b,b.low]).filter(p=>p?.strength>.28).sort((a,b)=>a.t-b.t)
 const out=[]
 for(const h of marks){
  if(h.on||!h.label||h.uncertain||!(h.conf>=.49)||!h.strong||Math.abs(h.delta)<.17||
    !Number.isFinite(h.x+h.y)||events.some(e=>Math.abs(e.t-h.t)<.9&&
     (/^drop|^catch/.test(e.code)||['support','fall','step','endMusic'].includes(e.code)))||
    [...claimed,...out].some(e=>Math.abs(e.t-h.t)<1.2))continue
  const neighborhood=marks.filter(m=>m!==h&&Math.abs(m.t-h.t)<5.2)
  const aligned=neighborhood.filter(m=>m.on&&!m.uncertain&&Math.abs(m.delta)<.118&&m.conf>=.4)
  const regular=h.pulse?.cover>=.66&&h.pulse.beats>=6&&Math.abs(h.pulse.offset)>=.145&&h.conf>=.58
  if(regular?aligned.length<1:!aligned.some(m=>m.t<h.t)||!aligned.some(m=>m.t>h.t)||aligned.length<3)continue
  const nearby=raw.filter(m=>Math.abs(m.t-h.t)<2.7)
  const before=nearby.findLast(m=>m.t<h.t),after=nearby.find(m=>m.t>=h.t)
  if(!before||!after||nearby.length<7||after.t-before.t>1.05||
    Math.min(h.t-before.t,after.t-h.t)<.131+.5/fps||
    Math.min(before.strength,after.strength)<.45*median(nearby.map(p=>p.strength)))continue
  if(h.pulse&&Math.abs(h.pulse.offset)<.12)continue
  const fraction=(h.t-before.t)/(after.t-before.t)
  if(neighborhood.some(q=>!q.on&&Math.abs(q.t-h.t)<3.4&&
    (Math.abs(q.delta-h.delta)<.086||Math.abs(fraction-.5)<.15)))continue
  const k=Math.round(h.t*10),audio=levels.slice(k-3,k+4)
  if(audio.length!==7||Math.min(...audio)< -48||median(audio)<median(levels.slice(k-16,k+17))-8)continue
  const part=frames.filter(windowed(h.t-.28,h.t+.28))
  if(part.length<4||duration(part)<.3||part.some((f,j)=>f.conf<.3||Math.abs(f.size/part[0].size-1)>.34||
    j&&f.t-part[j-1].t>.151))continue
  const distance=Math.min(h.t-before.t,after.t-h.t).toFixed(2)
  out.push({t:h.t,x:h.x,y:h.y,code:'rhythm',action:h.label,metric:'음악 강세와 '+distance+'초 차이',
   why:h.label+' 전후에 음악과 맞는 동작이 있지만 이 순간은 저음과 전체 대역의 강세 사이에 있습니다. 의도한 엇박자인지 확인하세요.'})
 }
 return out
}

// Isolate one active performance within a longer broadcast. This is a
// generous analysis crop, NEVER a stopwatch or a source of time penalties.
// Only crop when the outside is quiet in terms of body and apparatus motion.
export function broadcastWindow(data,range,ending,musicWindow){
 const {frames,duration,levels}=data
 if(range&&range.to-range.from<=97||data.cycle==='2022'||!(duration>=100&&duration<215)||
   !levels?.length||!frames?.length)return range
 if(ending?.weight>=2.3&&musicWindow(range,ending,levels,duration).found)return range
 const bins=Array.from({length:Math.ceil(duration)},()=>({view:0,active:0,trace:0}))
 for(const f of frames){
  const bin=bins[Math.floor(f.t)]
  if(!bin||f.conf<.32||f.size<.021||f.size>.24)continue
  bin.view++
  if(f.tilt>54||f.wide>100||f.height>.33||f.reach>.62)bin.active++
 }
 for(const p of objectTrace(data))if(visible(p)&&bins[Math.floor(p.t)])bins[Math.floor(p.t)].trace++
 const weights=bins.map(b=>Math.min(b.view/6,1)*.25+Math.min(b.active/3,1)*2+Math.min(b.trace/3,1)*.45)
 const all=weights.reduce((x,y)=>x+y,0)
 if(all<62)return range
 const cues=[]
 for(let end=90;end<=duration+10;end+=15){
  const window=musicWindow(null,null,levels,Math.min(end,duration))
  if(window.found&&window.from+74<=duration&&!cues.some(t=>Math.abs(t-window.from)<.25))cues.push(window.from)
 }
 let best,runner=0
 for(let start=0;start<=duration-88;start++){
  const part=weights.slice(start,start+92),sum=part.reduce((x,y)=>x+y,0)
  if(part.filter(v=>v>1).length<23||part.slice(0,11).every(v=>v<1)||part.slice(-13).every(v=>v<1))continue
  const cue=cues.find(t=>t>=start-.6&&t<start+2.1)
  const score=sum+(cue==null?0:Math.max(0,6-2*Math.abs(cue-start-1)))
  if(!best||score>best.score)best={start,cue,score,sum}
 }
 if(!best||best.sum<all*.87)return range
 for(let i=0;i<=duration-88;i++)if(Math.abs(i-best.start)>16)
  runner=Math.max(runner,weights.slice(i,i+92).reduce((x,y)=>x+y,0))
 if(runner>best.score*.97)return range
 const from=Math.max(0,best.cue!=null?Math.floor((best.cue-1)*10)/10:best.start-1.5)
 const to=Math.min(duration,best.start+93.5)
 if(ending?.weight>=2.3&&(best.cue==null||ending.t<from+74||ending.t<=to+.5))return range
 return {from,to,broadcast:true}
}

// The wrist keypoint often disappears in an inverted turn. Cross-check a
// repeated ribbon trace against independently sampled hand silhouettes in
// opposite side views. DB and out-of-view are the two proposed criteria,
// never DB + rotation. No repeated award within a single accepted DB.
function turningRibbon(d,db){
 if(db.code!=='pencheTurn'||!d.rotationPatterns?.length||!d.raised?.length)return
 const axis=new Map(d.raised.map(p=>[p.t,p]))
 const within=windowed(db.start,db.end)
 const strip=d.ribbon.filter(within).filter(p=>p.peak>=4&&p.repeat>=2&&p.rings>=4&&p.gap<1.8&&p.span>1.2)
 const ratio=d.frames[0].ratio
 for(const g of groups(strip,.21)){
  if(g.length<4||duration(g)<.295||duration(g)>1.6||g.filter(p=>p.gap<.9).length<2||
    g.filter(p=>p.repeat>=4).length<2)continue
  const start=g[0].t,end=g.at(-1).t
  const pixels=d.rotationPatterns.filter(p=>p.down&&within(p)&&p.t>=start-.1&&p.t<=end+.08)
  if(pixels.length<9||duration(pixels)<.4||pixels.some((p,i)=>i&&(p.t-pixels[i-1].t>.106||
    Math.abs(p.size/pixels[i-1].size-1)>.24)))continue
  const rear=[]
  for(const p of pixels){
   const a=axis.get(p.t)
   if(!a||Math.abs(a.top)<.18||a.strength<17||a.free<10||Math.abs(a.y-p.y)>.41*p.size)continue
   const offset=(a.x-p.x)*ratio/p.size
   if(Math.abs(offset)>.63)continue
   if(p.hands.some(v=>Math.abs(v.y)<.35&&(offset-v.x)*Math.sign(a.top)>.13&&
     (offset-v.x)*Math.sign(a.top)<.79))rear.push({t:p.t,axis:Math.sign(a.top)})
  }
  const times=[-1,1].map(sign=>rear.filter(p=>p.axis===sign))
  const size=median(pixels.map(p=>p.size))
  const travel=(Math.max(...g.map(p=>p.x))-Math.min(...g.map(p=>p.x)))*ratio
  if(travel<size*1.18||Math.max(...g.map(p=>p.y))-Math.min(...g.map(p=>p.y))>size*1.4)continue
  const peak=g.reduce((a,b)=>a.repeat>b.repeat?a:b)
  const clear=pixels.filter(p=>p.span>.46&&p.fold>=.23&&p.strong>.063)
  const ok=times.every(q=>q.length>=2&&duration(q)>=.045)&&duration(rear)>=.29&&
    clear.length>=pixels.length*.66&&pixels.some(p=>p.left>p.right+.46)&&pixels.some(p=>p.right>p.left+.46)
  return {code:ok?'daSpiral':'coilReview',t:peak.t,x:peak.x,y:peak.y,start,end,...(ok?{dbAt:db.t}:{}),
   metric:'팡셰 / 리본 반복 '+g.length+'장 / 손 위치 '+rear.length+'장',
   why:ok?'회전 중 나선이 이동했고 서로 반대쪽에서 본 두 순간에 손의 윤곽이 몸 뒤로 보입니다. 나선 수와 시야 밖 조건의 지속 여부를 확인하세요.':
    '팡셰 중 리본의 반복이 보입니다. 나선의 모양과 동작 내내 손이 시야 밖에 있었는지 확인하세요.'}
 }
}

// Verify a release, visible autonomous flight and controlled return.
// Never combine one criterion at the throw with another at the catch.
function ballPasses(d,body){
 const path=d.balls||[],out=[]
 for(let i=1;i<path.length-4;i++){
  const p=path[i],prev=path[i-1]
  if(!p.held||!prev.held||p.t-prev.t>.165||!path[i+1].free)continue
  let j=i+1
  while(j<path.length&&path[j].free&&path[j].t-p.t<1.22)j++
  const last=path[j],next=path[j+1]
  if(!last?.held||!next?.held||next.t-last.t>.165||j-i<4||last.t-p.t<.32)continue
  const g=path.slice(i,j+1),peak=g.reduce((a,b)=>a.y<b.y?a:b),s=p.size
  const height=(Math.min(p.y,last.y)-peak.y)/s
  if(height<.82||height>4.7||peak.t-p.t<.13||last.t-peak.t<.13||
   g.some((q,k)=>q.quality<19||Math.abs(q.size/s-1)>.3||Math.abs(q.r/p.r-1)>.3||
    k&&(q.t-g[k-1].t>.21||Math.abs(q.x-g[k-1].x)*q.ratio>1.6*s||
     (q.y-g[k-1].y)*(q.t<=peak.t?1:-1)>.12*s)))continue
  const samples=g.slice(1,-1)
  if(samples.some(q=>q.gap<.42))continue
  const speeds=g.slice(1).map((q,k)=>(q.y-g[k].y)/s/(q.t-g[k].t))
  if(speeds.filter((v,k)=>k&&v>speeds[k-1]+.25).length<(speeds.length-1)*.6)continue
  const ends=[[prev,p],[last,next]]
  for(const [a,b] of ends){
   const db=body.find(e=>e.start<=a.t&&e.end>=b.t)
   const behind=a.behind&&b.behind,under=a.under&&b.under
   const labels=[db&&'신체난도',behind&&'시야 밖',under&&'다리 아래'].filter(Boolean)
   if(!labels.length)continue
   const ok=labels.length>=2
   out.push({code:ok?'daSmall':'ballArcReview',t:a.t,x:a.x,y:a.y,start:a.t,end:b.t,
    ...(ok&&db&&labels.length===2?{dbAt:db.t}:{}),metric:'작은 던지기 / '+labels.join(' / '),
    why:'손에서 분리된 볼의 상승과 하강, 회수가 이어졌습니다. '+(ok?'같은 순간에 유효한 두 기준을 추정했습니다.':'한 기준만 확인돼 두 번째 기준을 검토해야 합니다.')})
   break
  }
  i=j
 }
 return out
}

export function secondaryActions(d,events,rules){
 if(d.cycle==='2022'||!d.frames?.length)return []
 const body=events.filter(e=>e.code!=='risk'&&rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구'&&e.end>e.start)
 const out=[],trace=objectTrace(d)
 const blocked=q=>[...events,...out].some(e=>overlaps(e,q,.12)&&(
  e.code==='risk'||/^da[A-Z]|^drop/.test(e.code)||['fall','support','step','catch2','catch3'].includes(e.code)))
 if(d.type==='볼')for(const p of ballPasses(d,body))if(!blocked(p))out.push(p)
 for(const db of body){
  if(blocked(db))continue
  const inside=windowed(db.start,db.end)
  const points=trace.filter(inside).filter(visible)
  if(d.type==='리본'&&d.ribbon){
   const e=turningRibbon(d,db)
   if(e){out.push(e);continue}
   const g=points.filter(p=>p.gap<1.6&&p.peak>=4&&p.repeat>=2&&p.rings>=3)
   if(g.length>=2&&duration(g)>=.09){
    const p=g[0]
    out.push({code:'coilReview',t:p.t,x:p.x,y:p.y,start:p.t,end:g.at(-1).t,
     metric:'신체난도 중 반복 윤곽 '+g.length+'장',why:'리본이 반복해서 접힌 장면입니다. 나선이나 물결의 횟수와 손의 위치를 확인하세요.'})
   }
  }
  if(d.type==='후프'&&d.rimView?.arcs){
   const arcs=d.rimView.arcs.filter(inside).filter(p=>p.lo?.n>=10&&p.waist?.n>=6)
   if(arcs.length<3||duration(arcs)<.095||!points.length||
      events.some(e=>e.code==='passReview'&&overlaps(e,db)))continue
   const p=points[0]
   out.push({code:'rimReview',t:p.t,x:p.x,y:p.y,start:db.start,end:db.end,
    metric:'신체난도 중 후프 윤곽 '+arcs.length+'장',why:'다리와 골반 높이에서 테두리가 보입니다. 통과한 부위 수, 손의 위치와 후프가 구르는 경로를 확인하세요.'})
  }
  if(d.type==='곤봉'&&points.length>=6&&[4,5].every(h=>points.filter(p=>p.hand===h).length>=2)&&
    !events.some(e=>e.code==='circleReview'&&overlaps(e,db))){
   const g=points.filter(p=>points.some(q=>q.hand!==p.hand&&Math.abs(p.t-q.t)<.11&&p.dx*q.dx+p.dy*q.dy<.52))
   if(g.length>=3&&duration(g)>.16){
    const p=g[g.length>>1]
    out.push({code:'circleReview',t:p.t,x:p.x,y:p.y,start:g[0].t,end:g.at(-1).t,
     metric:'신체난도 중 양손 곤봉 '+g.length+'회 관측',why:'두 곤봉의 방향이 달라집니다. 원의 수, 손목 교차와 두 번째 수구 기준을 확인하세요.'})
   }
  }
 }
 return out
}

// One decision per supporting leg and element. In a turn, compare the same
// side at repeat phases. A single bent silhouette is too ambiguous to charge.
export function kneeSequence(d,events){
 const out=[]
 if(d.cycle==='2022')return out
 for(const db of events){
  if(!['pencheTurn','splitPivotHeld','splitPivotFree','sideHold','sideHelp','frontFree','deepFront','backFree','uprightFree'].includes(db.code)||!(db.end>db.start))continue
  if([...events,...out].some(e=>['knee','supportKnee','kneeReview','fall','step','support'].includes(e.code)&&overlaps(e,db,.17)))continue
  const samples=d.frames.filter(windowed(db.start,db.end)).filter(f=>{
   if(!(f.wide>=145&&f.height>.35&&f.conf>=.37&&f.supportAngle>=125&&f.supportKnee?.visibility>=.43&&
      f.anchor?.visibility>=.41&&f.supportSide&&f.plant?.side===f.supportSide&&
      f.anchor.y>f.hips.y+1.45*f.size&&f.anchor.y<f.hips.y+3.1*f.size))return false
   const q=(f.supportKnee.y-f.hips.y)/(f.anchor.y-f.hips.y)
   return q>=.33&&q<=.68
  })
  for(const side of ['왼쪽','오른쪽']){
   const seen=samples.filter(f=>f.supportSide===side)
   if(seen.length<3||duration(seen)<.23)continue
   const bent=seen.filter(f=>{
    const q=(f.supportKnee.y-f.hips.y)/(f.anchor.y-f.hips.y)
    const shift=(f.supportKnee.x-f.hips.x-q*(f.anchor.x-f.hips.x))*f.ratio/f.size
    return Math.abs(shift)>.138&&f.supportAngle<164
   })
   if(bent.length<3||duration(bent)<.22||bent.length<seen.length*.57)continue
   const angle=median(bent.map(f=>f.supportAngle))
   const middle=bent.find(f=>f.supportAngle===angle),k=middle.supportKnee
   const certain=angle<157&&seen.every(f=>f.supportAngle<169)&&
    groups(bent.filter(f=>f.supportAngle<=159),.135).some(g=>g.length>=4&&duration(g)>=.24&&
     g.every(p=>Math.abs(p.size/middle.size-1)<.25&&Math.abs(p.anchor.x-middle.anchor.x)*p.ratio<.23*middle.size))
   out.push({code:certain?'supportKnee':'kneeReview',side,start:db.start,end:db.end,t:middle.t,x:k.x,y:k.y,
    metric:'지지 무릎 '+Math.round(angle)+'° / '+bent.length+'장',
    why:certain?'같은 지지발에서 무릎 위치와 각도 변화가 연속으로 보입니다. 이 동작에서 한 번만 감점했습니다.':
     '여러 프레임에서 무릎이 구부러져 보이나 방향과 가림의 영향이 있습니다. 지지발과 무릎을 확인하세요.'})
   break
  }
 }
 return out
}

// An alternating ankle detection is not a revolution. On a distant view
// show how many shoulder returns and leg openings we actually observed.
// Only a full profile with foot and apparatus evidence is scorable.
export function inspectTurns(frames,events){
 for(const e of events){
  if(e.code!=='fouetteSpin'||e.end-e.start<1.35)continue
  const rows=frames.filter(windowed(e.start,e.end))
  const returns=[],openings=[]
  let base,back,last
  for(const f of rows){
   if(last&&(f.t-last.t>.21||Math.abs(f.size/last.size-1)>.4||
      Math.hypot((f.hips.x-last.hips.x)*f.ratio,f.hips.y-last.hips.y)>f.size*.92)){
    base=back=undefined
   }
   last=f
   if(f.tilt>29||f.conf<.26||!Number.isFinite(f.facing))continue
   const open=f.anchor&&f.stretched&&f.swing&&f.wide>=70&&f.wide<=110
   if(open&&(!openings.length||f.t-openings.at(-1)>.32))openings.push(f.t)
   if(Math.abs(f.facing)<.36)continue
   if(!base){base=f;continue}
   if(f.t-base.t>1.35){base=f;back=undefined;continue}
   if(!back&&f.facing*base.facing<0&&f.t-base.t>=.12)back=f
   if(back&&f.facing*base.facing>0&&f.t-back.t>=.12&&f.t-base.t>=.34){
    const part=rows.filter(windowed(base.t,f.t))
    if(part.filter(p=>p.anchor).length>=3)returns.push(f.t)
    base=f;back=undefined
   }
  }
  if(!returns.length||!openings.length)continue
  e.metric='어깨 방향 복귀 '+returns.length+'회 / 수평 다리 열기 '+openings.length+'회'
  e.why='어깨와 다리를 따로 추적했습니다. 지지발과 수구 조작을 한 회전 안에서 함께 확인하기 어려워 회전 점수는 보류했습니다.'
 }
}

// A body accent may be visible even if neither wrist can be tracked.
// Look for a simultaneous check in the torso and a clearly extended leg.
// This is a time landmark only. The audio comparison decides the fault.
export function splitAccents(frames,other=[]){
 const peaks=[]
 for(const [i,f] of frames.entries()){
  if(!(f.wide>=132&&f.leg?.visibility>=.43&&f.tilt>=26&&f.conf>=.48&&f.size>.032)||
    other.some(p=>Math.abs(p.t-f.t)<.34))continue
  const q=frames.slice(Math.max(0,i-16),i+17).filter(windowed(f.t-.32,f.t+.32))
  if(q.length<5||q[0].t>f.t-.175||q.at(-1).t<f.t+.175||q.some((p,j)=>
    j&&p.t-q[j-1].t>.16||p.conf<.31||Math.abs(p.size/f.size-1)>.28||
    Math.hypot((p.hips.x-f.hips.x)*f.ratio,p.hips.y-f.hips.y)>1.55*f.size||
    p.wide>f.wide+5||p.tilt>f.tilt+6))continue
  const flank=dir=>q.filter(p=>dir*(p.t-f.t)>.10&&Number.isFinite(p.wide)&&p.leg?.visibility>=.35)
  const sides=[flank(-1),flank(1)]
  if(sides.some(g=>!g.some(p=>p.wide<=f.wide-17&&p.tilt<=f.tilt-12)))continue
  const strength=Math.min(...sides.map(g=>Math.max(...g.map(p=>
   Math.min(2,(f.wide-p.wide)/34)+Math.min(2,(f.tilt-p.tilt)/28)))))
  if(strength>=1.28)peaks.push({t:f.t,...f.leg,conf:f.conf,strength,label:'스플릿과 상체 정점'})
 }
 const out=[]
 for(const p of peaks.sort((a,b)=>b.strength-a.strength))if(!out.some(a=>Math.abs(a.t-p.t)<.4))out.push(p)
 return out.sort((a,b)=>a.t-b.t)
}

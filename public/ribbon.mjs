import {flightCamera} from "./flight.mjs?v=261218k"
// Find thin chromatic strokes, in any hue. Compare the colour opponent
// channels on both sides of a ridge to avoid counting shadow boundaries.
const distance=(x,y)=>Math.hypot(x,y)
export function tracker(width,height){
 const n=width*height,tags=new Uint8Array(n),old=new Uint8Array(n)
 const ids=new Int32Array(n),todo=new Int32Array(n)
 function scan(pixels,f,t){
  const length=Math.max(8,Math.min(height*.3,(f?.size||.09)*height))
  const gap=Math.min(7,Math.max(3,Math.round(length*.18)))
  const stride=width*gap,off=[gap,stride,gap+stride,stride-gap]
  let found=0
  tags.fill(0)
  const loY=Math.max(gap,Math.floor((f?.hips.y??.5)*height-length*9))
  const hiY=Math.min(height-gap,Math.ceil((f?.hips.y??.5)*height+length*4.6))
  const loX=Math.max(gap,Math.floor((f?.hips.x??.5)*width-length*7))
  const hiX=Math.min(width-gap,Math.ceil((f?.hips.x??.5)*width+length*7))
  for(let y=loY;y<hiY;y++)for(let x=loX;x<hiX;x++){
   const k=y*width+x,i=k*4
   const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
   const top=Math.max(r,g,b),c=top-Math.min(r,g,b)
   if(top<104||c<50)continue
   const a=r-g,u=b-g
   for(let l=0;l<4;l++){
    const pre=i-4*off[l],post=i+4*off[l]
    const v=pixels[pre]-pixels[pre+1],z=pixels[pre+2]-pixels[pre+1]
    const j=pixels[post]-pixels[post+1],m=pixels[post+2]-pixels[post+1]
    if(Math.max(Math.abs(a-v),Math.abs(u-z),Math.abs(a-u-v+z))<37||
       Math.max(Math.abs(a-j),Math.abs(u-m),Math.abs(a-u-j+m))<37)continue
    if(Math.abs(v-j)+Math.abs(z-m)>Math.max(67,c*1.3))continue
    if(c<75&&c<Math.max(Math.abs(v),Math.abs(z),Math.abs(j),Math.abs(m))+20)continue
    tags[k]=1;ids[found++]=k;break
   }
  }
  const parts=[]
  const rad=length>23?3:2
  for(let i=0;i<found;i++){
   const start=ids[i]
   if(tags[start]!==1)continue
   tags[start]=2
   let k=0,count=1,minX=width,maxX=0,minY=height,maxY=0,changed=0,bright=0,xx=0,yy=0
   todo[0]=start
   while(k<count){
    const p=todo[k++],x=p%width,y=(p-x)/width,r=pixels[p*4],g=pixels[p*4+1],b=pixels[p*4+2]
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);xx+=x;yy+=y
    if(!old[p])changed++
    if(Math.max(r,g,b)-Math.min(r,g,b)>=85&&Math.max(r,g,b)>145)bright++
    for(let j=p-rad*width;j<=p+rad*width;j+=width)for(let q=j-rad;q<=j+rad;q++){
     if(tags[q]===1){tags[q]=2;todo[count++]=q}
    }
   }
   const extent=distance(maxX-minX,maxY-minY)
   if(count<Math.max(9,length*.55)||extent<length*.49||changed<count*.29||bright<count*.12||count>extent*gap*1.9)continue
   parts.push({x:xx/count,y:yy/count,minX,minY,maxX,maxY,count,extent,changed,bright,pts:todo.slice(0,count)})
  }
  old.set(tags)
  return parts
 }
 return {scan}
}

// Count separated bands on multiple neighbouring lines. A single crossing
// or a solid patch of colour cannot form a spiral or a snake.
function bands(rows,w,size){
 let peak=0,repeat=0,rings=0
 for(const [dx,dy] of [[1,0],[0,1],[.707,.707],[.707,-.707]]){
  const strips=new Map()
  for(const p of rows)for(const k of p.pts){
   const x=k%w,y=(k-x)/w
   const v=Math.round((y*dx-x*dy)/2)
   if(!strips.has(v))strips.set(v,[])
   strips.get(v).push(Math.round(x*dx+y*dy))
  }
  let count=0,prev=-99,longest=0,high=0,deep=0
  for(const key of [...strips.keys()].sort((a,b)=>a-b)){
   const xs=strips.get(key).sort((a,b)=>a-b)
   let first=xs[0],last=first,run=0,best=0
   for(const x of xs){
    if(x-last>Math.max(2,.088*size)){
     if(x-last>size*.95||last-first>size*.43)run=0
     else if(x-first>=size*.14)run++
     first=x
     best=Math.max(best,run+1)
    }
    last=x
   }
   if(best<3)continue
   if(key-prev>1)count=0
   count++;prev=key
   if(best>=4)deep++
   high=Math.max(best,high)
   longest=Math.max(longest,count)
  }
  if(high>=3&&longest>=2&&(high>peak||high===peak&&deep>repeat)){
   peak=high;repeat=deep;rings=longest
  }
 }
 return {peak,repeat,rings}
}

// A trace stores geometry, never a proposed score or a copy of the image.
export function ribbonReader(w,h){
 const {scan}=tracker(w,h),trace=[]
 let last=-1
 function read(pixels,f,t){
  if(!f?.hips||!f.shoulders||f.conf<.24||t-last<.078)return
  last=t
  const size=Math.max(8,Math.min(.3,f.size)*h),cx=f.hips.x*w,cy=f.hips.y*h
  const hands=f.wrists?.length?f.wrists:f.wrist?[f.wrist]:[]
  const parts=scan(pixels,f,t)
  const rows=[]
  for(const p of parts){
   const dx=Math.abs(p.x-cx)/size,dy=(p.y-cy)/size
   // Exclude compact clothing, straight pitch lines, and weakly moving graphics.
   if(dx<.48&&dy>=-1.38&&dy<=.5||p.extent<size*.57||
      p.maxY-p.minY<2&&p.maxX-p.minX>size||p.changed<p.count*.48||p.bright<p.count*.39)continue
   let gap=Infinity,hand
   for(const a of hands){
    const x=a.x*w,y=a.y*h
    const d=distance(Math.max(p.minX-x,0,x-p.maxX),Math.max(p.minY-y,0,y-p.maxY))/size
    if(d<gap){gap=d;hand=a.id}
   }
   if(gap>4.7||dx>5.5||dy>3.5||dy< -5.5)continue
   p.gap=gap;p.hand=hand
   rows.push(p)
  }
  if(!rows.length)return
  // Group nearby fragments, with preference for long arcs near a hand.
  const merit=p=>p.extent*Math.sqrt(p.bright/p.count)/(1+p.gap*.77)
  const seed=rows.sort((a,b)=>merit(b)-merit(a))[0]
  const group=[seed]
  const sep=(a,b)=>distance(Math.max(a.minX-b.maxX,0,b.minX-a.maxX),Math.max(a.minY-b.maxY,0,b.minY-a.maxY))
  for(const a of group)for(const p of rows){
   if(!group.includes(p)&&sep(a,p)<.69*size&&distance(seed.x-p.x,seed.y-p.y)<size*4)group.push(p)
  }
  const near=group.reduce((a,b)=>a.gap<b.gap?a:b)
  const x0=Math.min(...group.map(p=>p.minX)),x1=Math.max(...group.map(p=>p.maxX))
  const y0=Math.min(...group.map(p=>p.minY)),y1=Math.max(...group.map(p=>p.maxY))
  const length=group.reduce((n,p)=>n+p.extent,0)
  if(length<size*.78)return
  const dim=distance(x1-x0,y1-y0)
  const pattern=bands(group,w,size)
  trace.push({t,x:(x0+x1)/(2*w),y:(y0+y1)/(2*h),width:(x1-x0)/w,height:(y1-y0)/h,
   span:dim/size,length:length/size,hand:near.hand??0,gap:near.gap,...pattern})
 }
 return {read,trace}
}
export function ribbonCamera(type,width,height){
 if(!['리본','자동'].includes(type))return
 const scale=Math.min(1,480/Math.max(width,height)),w=Math.round(width*scale),h=Math.round(height*scale)
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const context=c.getContext('2d',{willReadFrequently:true})
 const reader=ribbonReader(w,h),camera=flightCamera(w,h)
 let time=-1
 return {trace:reader.trace,windows:()=>camera?.windows()||[],read(src,f,t){
  if(t-time<.078||!f?.hips&&!camera)return
  context.drawImage(src,0,0,w,h)
  const pixels=context.getImageData(0,0,w,h).data
  camera?.read(pixels,t)
  reader.read(pixels,f,t)
  time=t
 }}
}

export function validRibbon(rows,duration){
 const bounds=(n,min,max)=>Number.isFinite(n)&&min<=n&&n<=max
 return Array.isArray(rows)&&rows.length<=Math.min(9000,duration*13+2)&&rows.every((p,i)=>
  p&&bounds(p.t,0,duration)&&(!i||p.t-rows[i-1].t>.07)&&
  [p.x,p.y,p.width,p.height].every(x=>bounds(x,0,1))&&
  p.width/2<=Math.min(p.x,1-p.x)+.00001&&p.height/2<=Math.min(p.y,1-p.y)+.00001&&
  bounds(p.span,.1,20)&&bounds(p.length,.77,160)&&bounds(p.gap,0,4.71)&&
  [0,15,16].includes(p.hand)&&[p.peak,p.repeat,p.rings].every(n=>Number.isInteger(n)&&bounds(n,0,480)))
}
export function isRibbon(rows,duration){
 if(!rows?.length||!Number.isFinite(duration))return false
 const close=rows.filter(p=>p.gap<1.65&&p.span>=1.45&&p.length>=1.6)
 const bins=new Set(close.map(p=>Math.floor(p.t/1.5)))
 // A hoop may have two long edges. Require repeated internal folds too.
 return close.length>=Math.max(9,duration*.45)&&bins.size>=Math.max(3,Math.ceil(duration/9))&&
  new Set(close.filter(p=>p.peak>=3&&p.rings>=2).map(p=>Math.floor(p.t))).size>=3
}
function timedGroups(rows,gap,connect=()=>true){
 const groups=[]
 for(const p of rows){
  const last=groups.at(-1)?.at(-1)
  if(!last||p.t-last.t>gap||!connect(last,p))groups.push([])
  groups.at(-1).push(p)
 }
 return groups
}
const delta=(a,b)=>distance((a.x-b.x)*a.f.ratio,a.y-b.y)/a.size
const consistent=(a,b)=>Math.abs(Math.log(a.size/b.size))<.58&&
 distance((a.f.hips.x-b.f.hips.x)*a.f.ratio,a.f.hips.y-b.f.hips.y)<1.7*Math.max(a.size,b.size)
const duration=g=>g.at(-1).t-g[0].t

// Associate a trace with the *same* sample after detail frames were added.
// Never pair a missing frame with a later dancer or a new camera angle.
function matches(rows,frames){
 const out=[]
 let i=0
 for(const p of rows){
  while(i+1<frames.length&&Math.abs(frames[i+1].t-p.t)<Math.abs(frames[i].t-p.t))i++
  const f=frames[i]
  if(!f||Math.abs(f.t-p.t)>.05||f.conf<.27||!f.hips||!f.shoulders||!(f.size>0))continue
  const wrist=f.wrists?.find(a=>a.id===p.hand)
  out.push({...p,f,wrist,size:f.size,bx:(p.x-f.hips.x)*f.ratio/f.size,by:(p.y-f.hips.y)/f.size})
 }
 return out
}
function position(p){
 const {t,x,y,width,height}=p
 return {t,x,y,radius:Math.min(.38,Math.max(.048,.53*distance(width,height/p.f.ratio)))}
}
function behind(p){
 const {f,wrist:w}=p
 return !!(w&&f.profileSide&&f.tilt<36&&(w.x-f.shoulders.x)*f.profileSide*f.ratio<-.44*f.size)
}
function under(p){
 const {f,wrist:w}=p
 if(!w||f.tilt>50||!f.leg||!f.reliable||f.wide<64||f.leg.y>f.hips.y+.55*f.size)return false
 const along=(w.x-f.hips.x)/(f.leg.x-f.hips.x)
 return Math.abs(f.leg.x-f.hips.x)*f.ratio>.7*f.size&&along>.14&&along<1.08&&
  w.y>f.hips.y+along*(f.leg.y-f.hips.y)+.12*f.size
}
const lying=p=>!!p.f.floor&&Math.abs(p.f.tilt-90)<23&&!p.f.anchor
function criteria(g,db,cycle){
 const flags=[]
 if(db)flags.push('신체난도')
 if(!db&&g.every(lying))flags.push('바닥 자세')
 if(g.every(behind))flags.push('시야 밖')
 // Under-the-leg is unavailable for snakes and spirals in the current table.
 if(cycle==='2022'&&g.every(under))flags.push('다리 아래')
 return flags
}
function patterns(trace,body,cycle){
 // Upper arena signage and boundary lines can also create repeated
 // crossings. Reject flat banners and strokes remote from the performer.
 const folded=trace.filter(p=>p.gap<=1.78&&p.span>=.86&&p.peak>=3&&p.rings>=2&&
  Math.abs(p.by)<2.5&&p.height>.38*p.size&&p.width*p.f.ratio<4.9*p.height)
 const out=[]
 for(const seq of timedGroups(folded,.32,(a,b)=>consistent(a,b)&&delta(a,b)<2.35)){
  const clear=seq.filter(p=>p.peak>=4&&p.repeat>=2)
  if(!clear.length||seq.length<2||duration(seq)<.087||!seq.some(p=>p.gap<1.16))continue
  const best=clear.reduce((a,b)=>a.peak+a.repeat*.5>b.peak+b.repeat*.5?a:b)
  const group=seq.filter(p=>Math.abs(best.t-p.t)<.33)
  if(group.length<2||group.every(p=>delta(best,p)<.12)||group.some(p=>p.hand&&best.hand&&p.hand!==best.hand))continue
  const start=group[0].t,end=group.at(-1).t
  const db=body.find(e=>e.start<=start&&e.end>=end)
  const flags=criteria(group,db,cycle)
  const spiral=group.some(p=>p.peak>=5&&p.rings>=3)
  const label=spiral?'리본 나선':'리본 물결'
  // Record only an observed shape for an incomplete action. A DA requires
  // repeated clear views, a consistent hand and two distinct criteria.
  const scored=clear.filter(p=>group.includes(p)).length>=2&&flags.length>=2&&
   group.every(p=>p.wrist&&p.gap<1.55)&&duration(group)>=.18
  if(!scored&&(clear.length<2||group.length<3||out.length&&start-out.at(-1).end<=1.5))continue
  out.push({...position(best),start,end,code:scored?(spiral?'daSpiral':'daSnake'):'ribbonPattern',
   ...(db&&scored?{dbAt:db.t}:{}),action:label,
   metric:'반복 윤곽 '+best.peak+'개 / '+group.length+'프레임',
   why:scored?label+'과 '+flags.join(', ')+' 조건이 함께 보입니다.':'반복 무늬가 보입니다. 난도 조건 두 가지를 확인하지 못해 점수에서 제외했습니다.'})
 }
 return out
}
export function ribbonActions(rows,frames,events,rules,cycle,pivots=[],raised=[]){
 const trace=matches(rows,frames)
 const motion=trace.filter(p=>p.gap<1.65&&p.span>=1.15&&p.wrist)
  .map(({f,wrist,...p})=>({...p,silk:true,score:350}))
 const verified=supportedTurns(trace,frames,events)
 const recovered=trace.length?opticalReturns(pivots,frames,[...events,...verified]):[]
 const turns=[...ringBalances(trace,frames),...verified,...recovered,...heldSplits(trace,frames,events)]
 turns.push(...movingTurns(raised,frames,trace,[...events,...turns]))
 turns.push(...contourBalances(raised,frames,trace,[...events,...turns]))
 for(let i=turns.length-1;i>=0;i--){
  const p=turns[i]
  if(events.some(e=>e.code==='raffaeli'&&e.start<=(p.end??p.t)&&e.end>=(p.start??p.t)))turns.splice(i,1)
 }
 const body=[...events,...turns].filter(e=>rules[e.code]?.[2]>0&&['회전','밸런스','점프'].includes(rules[e.code][0])&&e.code!=='risk')
 return {events:[...turns,...supportedSpirals(raised,frames,trace,body),...patterns(trace,body,cycle)],motion}
}
// In a long penché the torso is briefly foreshortened twice per turn.
// Count pairs of opposite side views only if the support stays planted,
// an extended leg reappears and the ribbon is still being manipulated.
function supportedTurns(trace,frames,events){
 const result=[]
 const side=f=>Math.sign(f.shoulders.x-f.hips.x)
 const supported=f=>f.anchor||f.line?.base
 const clear=f=>f.wide>=155&&(f.extension>=150||f.line?.tip)&&f.thighVisible
 const seen=frames.filter(f=>f.conf>=.32&&f.tilt>=76&&f.tilt<=146&&
  Math.abs(f.shoulders.x-f.hips.x)*f.ratio>.62*f.size&&
  (f.wide>=125||f.height>.64||f.line?.tip)&&!f.floor)
 const group=timedGroups(seen,.56,(a,b)=>distance((a.hips.x-b.hips.x)*b.ratio,a.hips.y-b.hips.y)<1.14*Math.max(a.size,b.size))
 for(const seq of group){
  if(seq.length<5||duration(seq)<.7||seq.filter(clear).length<2)continue
  const phases=timedGroups(seq,.5,(a,b)=>side(a)===side(b)).map(g=>{
   const quality=f=>f.conf+Number(clear(f))+.5*Number(!!supported(f))
   return g.reduce((a,b)=>quality(a)>=quality(b)?a:b)
  })
  const chains=timedGroups(phases,.77,(a,b)=>side(a)!==side(b)&&b.t-a.t>=.16)
  for(const chain of chains){
   const count=Math.min(10,Math.floor((chain.length-1)/2))
   if(!count)continue
   const start=chain[0].t,end=chain[count*2].t
   const within=p=>p.t>=start&&p.t<=end
   const group=seq.filter(within),foot=group.filter(supported)
   if(foot.length<3||![-1,1].every(d=>foot.some(f=>side(f)===d&&clear(f))))continue
   const mid=foot[Math.floor(foot.length/2)],base=supported(mid)
   const interrupted=frames.filter(within).some((f,i,g)=>
    i&&f.t-g[i-1].t>.33||f.conf>.4&&(f.floor||f.tilt<48&&f.size>mid.size*.69||
     f.contacts?.some(p=>p.id<=16&&Math.abs(base.y-p.y)<mid.size*.27)))
   if(interrupted||foot.some(f=>distance((supported(f).x-base.x)*mid.ratio,supported(f).y-base.y)>mid.size*.84))continue
   const silk=trace.filter(p=>within(p)&&p.gap<1.85&&p.span>=1.25)
   if(silk.length<3||!silk.some(p=>p.peak>=4||silk.some(q=>Math.abs(p.t-q.t)<.42&&Math.abs(q.bx-p.bx)>1.6)))continue
   if(events.some(e=>within(e)&&['fall','support','step'].includes(e.code)))continue
   const best=foot.filter(clear).reduce((a,b)=>a.wide>b.wide?a:b)
   result.push({code:'pencheTurn',start,end,t:best.t,rotations:count,...best.hips,
    metric:'팡셰 '+count+'회 / 지지 '+foot.length+'프레임 / 리본 '+silk.length+'프레임',
    why:'한 발을 지지해 뒷다리를 올리고 상체가 반대편을 지나 원래 방향으로 돌아왔습니다. 리본의 움직임도 이어졌습니다.'})
  }
 }
 return result
}

// Schedule a bounded set of independent re-detections near occluded splits.
// Scores, apparatus difficulty and a presumed number of turns play no role.
export function retryViews(frames,fps,duration,precision,ribbon=[]){
 if(!frames.length||precision==='fast')return []
 const limit=Math.min(precision==='fine'?170:96,Math.ceil(duration*(precision==='fine'?2:1)))
 const high=frames.filter(f=>f.tilt>52&&(f.height>.2||f.wide>=128||f.tilt>110)||f.wide>150&&f.conf<.55)
 const tasks=[]
 let i=0
 for(let n=0;n<Math.ceil((duration-.005)*fps);n++){
  const t=n/fps
  while(frames[i+1]&&Math.abs(frames[i+1].t-t)<Math.abs(frames[i].t-t))i++
  const f=frames[i],lost=Math.abs(f.t-t)>.045
  if(!lost&&(f.reliable&&f.conf>.47||!high.some(a=>Math.abs(a.t-t)<.75)))continue
  const near=frames.slice(Math.max(0,i-fps*3),i+fps*3).filter(p=>Math.abs(p.t-t)<.9&&p.conf>.31)
  if(!near.length||Math.abs(t-f.t)>.85)continue
  const size=near.map(p=>p.size).sort((a,b)=>b-a)[Math.floor(near.length*.28)]
  const inclined=near.filter(a=>a.tilt>65&&a.tilt<156)
  const split=near.filter(a=>a.wide>142&&a.tilt>52)
  const weight=(lost?2:0)+(split.length?4:0)+Math.min(2,inclined.length/3)+(f.tilt>65?1:0)
  if(!lost&&weight<1.1)continue
  // Concentrate full-rate rechecks where a held pose and repeated
  // folds coincide. Elsewhere, sample at a lower rate.
  const active=inclined.length>=6&&ribbon.filter(p=>Math.abs(p.t-t)<.31&&p.peak>=4&&p.gap<1.52&&p.height>.06).length>=3
  tasks.push({t,weight:weight+(active?3:0),active,seed:{hips:f.hips,size}})
 }
 const result=[]
 for(const task of tasks.sort((a,b)=>b.weight-a.weight)){
  if(result.some(p=>Math.abs(p.t-task.t)<(task.active ? .079 : precision==='fine' ? .1 : .17)))continue
  result.push(task)
  if(result.length===limit)break
 }
 return result.sort((a,b)=>a.t-b.t)
}
export function recoverView(options,original){
 const clear=f=>f?.tilt>=59&&f.tilt<=161&&f.wide>=132&&f.thighVisible&&
   f.conf>=.38&&(f.line?.base||f.anchor||f.extension>=148)
 const candidates=options.filter(({f})=>clear(f)&&
  (!original||distance((original.hips.x-f.hips.x)*f.ratio,original.hips.y-f.hips.y)<1.04*Math.max(f.size,original.size)))
 if(!candidates.length||original?.reliable&&original.conf>.47)return
 const quality=({f})=>f.conf+(f.reliable ? .25 : 0)+(f.line?.tip ? .15 : 0)+(f.anchor?.visibility||0)*.22
 const best=candidates.sort((a,b)=>quality(b)-quality(a))[0]
 const f={...best.f},j=best.joints
 // Keep only the angle. Head coordinates are not written to exports.
 if(f.head&&f.leg&&f.anchor&&f.bend<=90&&f.supportAngle>150&&j){
  const ankle=j.slice(10,12).find(a=>a&&a[1]<f.hips.y-.45*f.size)
  if(ankle){
   const bearing=(x,y)=>Math.atan2(y-f.leg.y,(x-f.leg.x)*f.ratio)
   const change=bearing(...ankle)-bearing(f.head.x,f.head.y)
   if(distance((ankle[0]-f.head.x)*f.ratio,ankle[1]-f.head.y)<1.75*f.size)
    f.ringAngle=Math.round(Math.acos(Math.cos(change))*180/Math.PI)
  }
 }
 return {...best,f}
}

// Where the shoulder line misses the horizontal requirement, consider
// only the basic held side split. Require hand/ankle contact and a stable
// support on multiple frames, and movement of the opposite hand.
function heldSplits(trace,frames,events){
 const out=[]
 for(const e of events.filter(e=>e.code==='sideReview'&&e.end-e.start>=.48)){
  const inside=p=>p.t>=e.start&&p.t<=e.end
  const rows=frames.filter(f=>inside(f)&&f.line?.base&&f.line.tip&&f.wide>=160&&
   f.extension>=155&&f.conf>.45&&f.supportAngle>=151&&f.tilt>=47&&f.tilt<=74)
  if(rows.length<5||duration(rows)<.34)continue
  const contact=rows.filter(a=>a.line.gap!=null&&a.line.gap<.36)
  if(contact.length<3||duration(contact)<.14||rows.filter(a=>a.line.gap>.7).length>=contact.length)continue
  const peak=contact.reduce((a,b)=>a.wide>=b.wide?a:b),base=peak.line.base
  if(rows.some(a=>a.line.dir!==peak.line.dir||
    distance((base.x-a.line.base.x)*a.ratio,base.y-a.line.base.y)>.34*peak.size))continue
  const arm=rows.map(a=>a.wrists?.find(w=>w.y>a.shoulders.y+.45*a.size)).filter(Boolean)
  const active=trace.filter(p=>inside(p)&&p.gap<2&&p.span>=1.05)
  if(arm.length<3||!arm.some(w=>distance((w.x-arm[0].x)*peak.ratio,w.y-arm[0].y)>.26*peak.size)||
    active.length<2||!active.some(p=>delta(p,active[0])>.25))continue
  out.push({...e,code:'balance',action:'사이드 밸런스',metric:'다리 '+Math.round(peak.wide)+'° / 지지 '+rows.length+'프레임',
   why:'위쪽 발목 가까이에 한 손이 보이고 지지발이 고정됐습니다. 상체가 기울어 기본 사이드 밸런스로 추정했습니다.'})
  const outside=f=>f.thighVisible&&f.wide<140&&f.extension<140&&f.anchor&&f.conf>.47
  const before=frames.findLast(f=>f.t<e.start&&outside(f)),after=frames.find(f=>f.t>e.end&&outside(f))
  if(before&&after&&after.t-before.t<.99)out.push({...e,code:'brief',action:'사이드 밸런스',
   metric:'최대 유지 '+(after.t-before.t).toFixed(2)+'초',why:'다리를 벌리기 전부터 다시 내린 뒤까지의 시간도 1초 미만입니다.'})
 }
 return out
}

// In a horizontal ring the stick hand may be beyond a foreshortened
// shoulder. Require a planted leg, consistent torso direction, the lifted
// knee, a folded shin directed towards the head and simultaneous handling.
function ringBalances(trace,frames){
 const out=[]
 const eligible=frames.filter(f=>f.tilt>=84&&f.tilt<=117&&f.height>1&&f.anchor?.visibility>.38&&
  f.wide>=158&&f.conf>=.36&&f.thighVisible&&f.leg?.visibility>.42&&
  f.anchor.y>f.hips.y+1.37*f.size&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio>.73*f.size)
 const steady=(a,b)=>(a.shoulders.x-a.hips.x)*(b.shoulders.x-b.hips.x)>0&&
  distance((a.anchor.x-b.anchor.x)*a.ratio,a.anchor.y-b.anchor.y)<.32*a.size&&
  distance((a.hips.x-b.hips.x)*a.ratio,a.hips.y-b.hips.y)<.41*a.size
 for(const g of timedGroups(eligible,.26,steady)){
  const closed=g.filter(f=>f.bend<=90&&f.supportAngle>=153&&f.ringAngle<=20)
  if(g.length<4||closed.length<2||duration(closed)<.16||duration(g)<.32||!g.every(f=>steady(g[0],f)))continue
  const start=g[0].t,end=g.at(-1).t
  const near=frames.filter(f=>f.t>=start&&f.t<=end)
  if(near.some(f=>f.contacts?.some(p=>p.id<=16&&p.y>=g[0].anchor.y-.19*g[0].size))||
     near.some(f=>f.line?.gap!=null&&f.line.gap<.55))continue
  const arc=trace.filter(p=>p.t>=start&&p.t<=end&&p.span>1&&p.gap<1.52)
  if(arc.length<3||!arc.some(p=>delta(arc[0],p)>.22))continue
  const best=closed.reduce((a,b)=>a.ringAngle<b.ringAngle?a:b)
  const hand=arc.filter(p=>g.includes(p.f)&&p.f.wrist?.visibility>.36&&
    (p.f.wrist.x-p.f.hips.x)*p.f.ratio*Math.sign(p.f.hips.x-p.f.shoulders.x)>.58*p.size&&
    p.f.wrist.y>p.f.hips.y-.15*p.size&&p.f.wrist.y<p.f.hips.y+.92*p.size)
  if(hand.length<2)continue
  const db={code:'ringFree',t:best.t,x:best.leg.x,y:best.leg.y,start,end,
   metric:'다리 '+Math.round(best.wide)+'° / 지지 '+g.length+'프레임',
   why:'한 발을 고정하고 든 다리를 머리 쪽으로 굽힌 링 자세로 추정했습니다. 발끝의 실제 접촉은 화면에서 확인하기 어렵습니다.'}
  out.push(db)
  const folds=hand.filter(p=>p.peak>=4&&p.repeat>=2&&p.rings>=3)
  if(folds.length<2||duration(folds)<.175||hand.length<3||!folds.some(p=>p.peak>=5)||
     hand.some((p,i)=>p.bx*(p.f.hips.x-p.f.shoulders.x)<=0||i&&p.t-hand[i-1].t>.17))continue
  const p=folds.reduce((a,b)=>a.repeat>=b.repeat?a:b)
  out.push({...position(p),code:'daSpiral',start:folds[0].t,end:folds.at(-1).t,dbAt:db.t,
   metric:'신체난도 / 시야 밖 / 반복 윤곽 '+p.peak+'개',
   why:'링 밸런스 동안 리본을 쥔 손이 몸 뒤쪽에 있고 나선 윤곽이 이어져 수구난도로 추정했습니다.'})
 }
 return out
}

// Compare narrow rays above and below the estimated hips. The same garment
// must have a continuous interior with contrast on both edges. This is a
// second measurement for an existing rotation candidate, never a generic
// detector of standing people. No RGB values are retained.
function legAxis(p,w,h,cx,cy,s){
 const offset=(x,y)=>4*(Math.round(y)*w+Math.round(x))
 const color=(a,b)=>Math.abs(p[a]-p[b])+Math.abs(p[a+1]-p[b+1])+Math.abs(p[a+2]-p[b+2])
 const inc=Math.max(1,Math.round(.08*s)),inset=Math.max(1,Math.round(.06*s))*4
 const gap=Math.round(s*.33)*4
 let pair,best=0
 for(let x=Math.round(cx-s*.88);x<=cx+s*.88;x+=inc){
  const up=[],down=[]
  for(let sign of [-1,1]) for(let k=-10;k<=10;k++){
   const slope=k*.05
   let count=0,credit=0,ids=[],outside=0
   for(let n=0;n<17;n++){
    const dy=s*(.45+n*.104),a=x+dy*slope,b=cy+dy*sign
    if(b<0||b>=h-.5||a<s*.4||a>w-s*.4-1)continue
    const j=offset(a,b)
    ids.push(j)
   }
   if(ids.length<13)continue
   let anchor=ids[6]
   let goodness=0
   for(let j of [3,6,9,12]){
    let same=0
    for(const i of ids)if(color(ids[j],i)<53)same++
    if(same>goodness){goodness=same;anchor=ids[j]}
   }
   if(goodness<9)continue
   for(const i of ids){
    const err=color(i,anchor)
    if(err>73)continue
    const internal=Math.min(100,(color(i,i+inset)+color(i,i-inset))*.5)
    const external=Math.min(120,color(i,i+gap),color(i,i-gap))
    if(external>35)outside++
    credit+=(1-Math.min(1,err/80))*.65+.4*external/90-.35*internal/65
    count++
   }
   if(outside<4)continue
   const item={slope,count,anchor,credit,outside}
   if(sign<0)up.push(item);else down.push(item)
  }
  for(const a of up)for(const b of down){
   const chroma=color(a.anchor,b.anchor)
   if(chroma>80||Math.abs(a.slope+b.slope)>.54)continue
   const merit=a.credit+b.credit-chroma*.04-Math.abs(x-cx)/s
   if(merit>best){best=merit;pair={x,top:a.slope,base:b.slope,merit,u:a.count,d:b.count,edge:a.outside+b.outside}}
  }
 }
 return pair
}
export function pivotWindow(e,frames,w,h){
 const rows=frames.filter(f=>f.t>=e.start&&f.t<=e.end)
 if(rows.length<5||!rows.some(f=>f.thighVisible&&f.wide>=150))return
 const mid=fn=>rows.map(fn).sort((a,b)=>a-b)[Math.floor(rows.length/2)]
 const x=mid(f=>f.hips.x),y=mid(f=>f.hips.y),size=mid(f=>f.size)
 if(size*h<16||size*h>Math.min(h*.23,w*.25)||y<1.85*size||y>1-1.85*size)return
 const {scan}=tracker(w,h),s=size*h
 return (pixels,t)=>{
  const strokes=scan(pixels,{size,hips:{x,y}},t)
  const a=legAxis(pixels,w,h,x*w,y*h,s)
  if(!a||a.merit<12||Math.min(a.u,a.d)<10||a.edge<14)return
  const band=strokes.filter(p=>p.bright>.36*p.count&&p.changed>.48*p.count&&
   p.y>y*h-.36*s&&p.y<y*h+2.34*s&&Math.abs(p.x-a.x)<2.91*s&&
   p.maxX-p.minX>Math.max(1.9*(p.maxY-p.minY),s*.54))
  const span=Math.min(16,band.reduce((n,p)=>n+p.extent,0)/s)
  const by=band.length?(band.reduce((n,p)=>n+p.y,0)/band.length-y*h)/s:0
  return {t,x:a.x/w,y,size,top:a.top,base:a.base,strength:Math.round(a.merit),span,by}
 }
}
export function validPivots(rows,duration){
 const within=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi
 return Array.isArray(rows)&&rows.length<=156&&rows.every((p,i)=>p&&
  within(p.t,0,duration)&&(!i||p.t-rows[i-1].t>.05)&&within(p.x,0,1)&&within(p.y,0,1)&&
  within(p.size,.01,.24)&&within(p.top,-.5,.5)&&within(p.base,-.5,.5)&&
  Number.isInteger(p.strength)&&within(p.strength,12,41)&&within(p.span,0,16)&&within(p.by,-.36,2.34))
}
// Match the lateral motion of the axis with the slant of the raised leg.
// Skip short reversals, jumps in camera position and stationary ribbons.
export function opticalReturns(rows,frames,events){
 const turns=[]
 for(const e of events){
  if(e.code!=='pencheSpin'||!Number.isFinite(e.start)||!Number.isFinite(e.end))continue
  const poses=frames.filter(f=>f.t>=e.start&&f.t<=e.end)
  const strong=poses.filter(f=>f.wide>=145&&f.tilt>69&&f.tilt<175)
  if(strong.length<2||duration(strong)<.33||!strong.some(p=>p.thighVisible))continue
  const ratio=strong[0].ratio
  const keep=rows.filter(p=>p.t>=e.start-1.11&&p.t<=e.end+1.11&&p.strength>=15&&
   Math.abs(p.base)<=.33&&distance((p.x-e.x)*ratio,p.y-e.y)<1.68*p.size)
  const groups=timedGroups(keep,.21,(a,b)=>Math.abs(a.x-b.x)*ratio<=1.06*a.size&&
   Math.abs(a.y-b.y)<.13*a.size&&Math.abs(a.size-b.size)<.12*a.size)
  let best
  for(const g of groups){
   if(duration(g)<.85||g.length<9||g[0].t>strong[0].t+.12||g.at(-1).t<strong.at(-1).t-.12)continue
   const phase=p=>(p.x-e.x)*ratio/g[0].size-.75*p.top
   // Hysteresis prevents two nearly identical frames adding a turn.
   const peaks=[g[0]]
   let direction=0
   for(const p of g.slice(1)){
    const change=phase(p)-phase(peaks.at(-1))
    if(direction&&p.t-peaks.at(-1).t>.66)break
    if(direction&&direction*change>=0){
     if(p.t-peaks.at(-2).t>.66)break
     if(change)peaks[peaks.length-1]=p
    }
    else if(Math.abs(change)>=.51){
     peaks.push(p);direction=Math.sign(change)
    }
   }
   for(let i=0;i+4<peaks.length;i++){
    for(let j=i+2;j<peaks.length&&j-i<=20;j+=2){
     const a=peaks[j-2],b=peaks[j-1],c=peaks[j]
     const full=c.t-a.t
     if(full<.34||full>1.17||Math.min(b.t-a.t,c.t-b.t)<.13||
        Math.max(b.t-a.t,c.t-b.t)>.66||Math.abs(c.x-a.x)*ratio>1.02*a.size||
        Math.abs(phase(a)-phase(c))>.89)break
     const sweep=g.filter(p=>p.t>=a.t&&p.t<=c.t&&p.span>=1.15)
     if(sweep.length<2||duration(sweep)<.12||
        !sweep.some(p=>Math.abs(p.by-sweep[0].by)>.18))break
     if(j-i<4)continue
     const start=peaks[i].t,end=c.t,rotations=(j-i)/2,interval=peaks.slice(i,j+1)
     if(start>e.t||end<e.t||best&&best.rotations>=rotations)continue
     const slants=interval.filter((p,k)=>{
      const opposite=interval[k===0?1:k-1]
      return Math.abs(p.top)>=.09&&p.top*(p.x-opposite.x)<0
     })
     if(slants.length<Math.ceil(interval.length*.65))continue
     const within=p=>p.t>=start&&p.t<=end
     if(events.some(f=>within(f)&&(['support','step','fall','pencheTurn'].includes(f.code)||f.code.startsWith('drop')))||
        frames.some(f=>within(f)&&f.conf>.45&&(f.floor||f.contacts?.some(q=>q.id<=16&&q.y>g[0].y+1.78*g[0].size))))continue
     best={code:'pencheTurn',t:e.t,x:e.x,y:e.y,start,end,rotations,
      metric:'팡셰 '+rotations+'회 / 다리 윤곽 '+g.filter(within).length+'프레임',
      why:'기울어진 상체와 든 다리가 같은 방향으로 돌아온 횟수를 셌습니다. 회전마다 움직이는 리본을 확인했습니다. 발꿈치 높이는 불확실합니다.'}
    }
   }
  }
  if(best)turns.push(best)
 }
 return turns
}

// Follow the hips through a pan. A single averaged centre over the
// complete spin will search the empty carpet when the camera moves.
export function legWindows(frames,durationSec){
 const poses=frames.filter(f=>f.tilt>=58&&f.conf>=.27&&f.hips&&f.size>0)
 const windows=timedGroups(poses,.36,(a,b)=>Math.abs(Math.log(a.size/b.size))<1.18&&
  distance((a.hips.x-b.hips.x)*a.ratio,a.hips.y-b.hips.y)<2.2*Math.max(a.size,b.size))
 const times=new Set()
 for(const group of windows){
  if(group.length<3||duration(group)<.24||duration(group)>6.5||
     !group.some(f=>f.wide>=95||Math.abs(f.tilt-90)<18))continue
  for(let i=Math.max(0,Math.floor(group[0].t*20)-6);i<=Math.ceil(group.at(-1).t*20)+6&&i/20<durationSec;i++){
   if(times.size>=480)break
   times.add(i/20)
  }
 }
 return [...times]
}
export function raisedLeg(pixels,w,h,t,frames){
 const group=frames.filter(f=>Math.abs(f.t-t)<.47&&f.tilt>=36&&f.hips&&f.conf>=.27)
 if(group.length<3)return
 const mid=fn=>group.map(fn).sort((a,b)=>a-b)[Math.floor(group.length/2)]
 const x=mid(f=>f.hips.x),y=mid(f=>f.hips.y),size=mid(f=>f.size),s=size*h
 if(s<12||s>Math.min(h*.23,w*.25)||y<1.85*size||y>1-1.85*size||x*w<2*s||x*w>w-2*s)return
 const a=legAxis(pixels,w,h,x*w,y*h,s)
 if(!a||a.merit<14||Math.min(a.u,a.d)<10||a.edge<14)return
 // Search for the lifted calf separated from the arm and torso.
 // A high landmark alone may be a hand, an ankle or a crossing ribbon.
 let free=0
 for(let j=0;j<14;j++){
  const dy=(.78+.085*j)*s,x=Math.round(a.x+a.top*dy),y0=Math.round(y*h-dy)
  const point=4*(y0*w+x)
  const near=off=>{
   const other=point+4*Math.round(s*off)
   return Math.abs(pixels[point]-pixels[other])+Math.abs(pixels[point+1]-pixels[other+1])+Math.abs(pixels[point+2]-pixels[other+2])
  }
  if(near(-.29)>80&&near(.29)>80&&near(-.43)>64&&near(.43)>64)free++
 }
 return {t,x:a.x/w,y,size,top:a.top,base:a.base,strength:Math.round(a.merit),free}
}
export function validLegs(rows,duration){
 const ok=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi
 return Array.isArray(rows)&&rows.length<=480&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&
  (!i||p.t-rows[i-1].t>.048)&&ok(p.x,0,1)&&ok(p.y,0,1)&&ok(p.size,.01,.24)&&
  ok(p.top,-.5,.5)&&ok(p.base,-.5,.5)&&Number.isInteger(p.strength)&&ok(p.strength,14,41)&&Number.isInteger(p.free)&&ok(p.free,0,14)&&
  (p.bands==null||ok(p.bands.x,0,1)&&ok(p.bands.y,0,1)&&[-1,1].includes(p.bands.dir)&&
   ['peak','repeat','rings'].every(k=>Number.isInteger(p.bands[k])&&ok(p.bands[k],0,480))&&p.bands.peak>=3))
}

// Opposite slants must coincide with opposite hip displacement and come
// back on a plausible period. A side lean on its own is not a revolution.
export function movingTurns(raised,frames,trace,events){
 const out=[],groups=timedGroups(raised.filter(p=>p.strength>=16&&Math.abs(p.base)<=.41),.26,
  (a,b)=>Math.abs(a.y-b.y)<.55*a.size&&Math.abs(a.size-b.size)<.48*a.size)
 for(const g of groups){
  if(g.length<14||duration(g)<.97)continue
  const inside=p=>p.t>=g[0].t-.12&&p.t<=g.at(-1).t+.12
  const view=frames.filter(inside),poses=view.filter(f=>f.conf>=.27&&f.tilt>=94)
  const ratio=poses[0]?.ratio
  if(!ratio||poses.length<9||poses.length<view.length*.6||
    poses.filter(f=>f.wide>=138).length<2||!poses.some(f=>f.wide>=150&&(f.thighVisible||g.some(p=>Math.abs(p.t-f.t)<=.11&&p.strength>=19)))||
    events.some(e=>inside(e)&&(['support','step','fall','pencheTurn','risk'].includes(e.code)||e.code.startsWith('drop')))||
    view.some(f=>f.conf>.45&&f.floor))continue
  // In a folded pose an ankle may be labelled a wrist. Treat contact
  // away from the supporting leg as a veto, including two-hand support.
  if(poses.some(f=>{
   const hands=f.contacts?.filter(a=>a.id<=16&&a.y>f.hips.y+1.78*f.size)||[]
   return hands.length>1||hands.some(a=>!g.some(p=>Math.abs(p.t-f.t)<=.13&&
    Math.abs((a.x-p.x)*ratio-(a.y-p.y)*p.base)<.65*p.size))
  }))continue
  const poles=[]
  for(const p of g){
   if(Math.abs(p.top)<.145)continue
   const q=poles.at(-1)
   if(q&&p.top*q.top>0){
    if(p.t-q.t>.33||Math.abs(p.top)>=Math.abs(q.top))poles[poles.length-1]=p
   }else poles.push(p)
  }
  let best
  for(let i=0;i+4<poles.length;i++){
   const cycle=[]
   for(let j=i+2;j<poles.length&&j<=i+20;j+=2){
    const a=poles[j-2],b=poles[j-1],c=poles[j],dt=c.t-a.t
    const half=(p,q)=>(q.x-p.x)*ratio*Math.sign(p.top)/p.size
    if(Math.min(b.t-a.t,c.t-b.t)<.135||Math.max(b.t-a.t,c.t-b.t)>.64||
       dt<.38||dt>1.13||cycle.some(d=>Math.max(dt/d,d/dt)>1.7)||
       Math.min(half(a,b),half(b,c))<.16||Math.max(half(a,b),half(b,c))>1.7||
       Math.abs(a.x-c.x)*ratio>1.04*a.size)break
    const segment=view.filter(f=>f.t>=a.t-.05&&f.t<=c.t+.05&&f.tilt>96&&f.conf>=.20)
    if(segment.length<3||!segment.some(f=>(f.shoulders.x-f.hips.x)*ratio>.23*f.size)||
       !segment.some(f=>(f.shoulders.x-f.hips.x)*ratio<-.23*f.size))break
    cycle.push(dt)
    if(cycle.length<2||best&&cycle.length<=best.rotations)continue
    const start=poles[i].t,end=c.t,within=p=>p.t>=start&&p.t<=end
    const strokes=trace.filter(p=>within(p)&&p.gap<1.28&&p.span>=1.3)
    const open=poses.filter(f=>within(f)&&f.wide>=138)
    if(open.length<2||strokes.length<3||!strokes.some(p=>delta(strokes[0],p)>.45)||
       duration(strokes)<(end-start)*.45)continue
    const peak=open.reduce((a,b)=>a.wide>=b.wide?a:b)
    const rotations=cycle.length
    best={code:'pencheTurn',start,end,t:peak.t,...peak.hips,rotations,
     metric:'팡셰 '+rotations+'회 / 다리 윤곽 '+g.filter(within).length+'프레임',
     why:'든 다리와 골반이 반대 방향으로 움직이고 어깨가 양쪽을 지나 원래 방향으로 돌아왔습니다. 회전 중 리본의 이동도 확인했습니다.'}
   }
  }
  if(best)out.push(best)
 }
 return out
}

// Look for a stop in the split itself. A kick can have a high ankle,
// but it cannot replace a planted foot, a stable calf and apparatus work.
export function contourBalances(raised,frames,trace,events){
 const out=[]
 for(const g of timedGroups(raised.filter(p=>p.free>=11&&p.strength>=22),.108,
   (a,b)=>Math.abs(a.size-b.size)<.22*a.size&&Math.abs(a.y-b.y)<.17*a.size)){
  if(g.length<7||duration(g)<.34||duration(g)>2.6)continue
  const start=g[0].t,end=g.at(-1).t
  const near=f=>f.t>=start-.12&&f.t<=end+.12
  const poses=frames.filter(near)
  if(events.some(e=>near(e)&&(['risk','split','stag','fall','support','step','pencheTurn','turn','balance','frontHeld','frontFree','sideHold','sideHelp','backFree','backHeld','ringFree'].includes(e.code)||e.code.startsWith('drop')))||
    poses.some(f=>f.floor||f.tilt>125||f.contacts?.some(q=>q.id<=16&&q.y>f.hips.y+1.37*f.size)))continue
  const mid=g[Math.floor(g.length/2)],s=mid.size,r=poses[0]?.ratio
  const torso=poses.filter(f=>f.t>=start&&f.t<=end&&f.tilt>=70&&f.tilt<=124&&f.conf>=.22&&
   Math.abs(f.shoulders.x-f.hips.x)*f.ratio>.68*s)
  if(!r||torso.length<3||duration(torso)<.18||
     !poses.some(f=>f.wide>125&&f.conf>.4&&f.thighVisible))continue
  const dir=Math.sign(torso[0].shoulders.x-torso[0].hips.x)
  if(torso.some(f=>(f.shoulders.x-f.hips.x)*dir<0))continue
  const anchors=poses.filter(f=>f.anchor&&f.conf>.34&&f.anchor.y>mid.y+1.92*s&&
   f.anchor.y<mid.y+3.22*s&&(f.anchor.x-mid.x)*dir*r>.23*s)
  if(anchors.length<3||duration(anchors)<.23||anchors.some(f=>
     Math.abs(f.anchor.y-anchors[0].anchor.y)>.19*s||Math.abs(f.anchor.x-anchors[0].anchor.x)*r>.65*s))continue
  const still=g.filter(p=>p.t>=torso[0].t-.055&&p.t<=torso.at(-1).t+.055&&
    Math.abs(p.top)<=.32&&p.base*dir>.085&&p.base*dir<.39&&
    Math.abs((p.x-mid.x)*r)<.32*s&&p.strength>=24)
  if(still.length<4||duration(still)<.14||
     !still.some((p,j)=>j>=2&&p.t-still[j-2].t<.12&&
       Math.abs(p.top-still[j-1].top)<.105&&Math.abs(p.top-still[j-2].top)<.105))continue
  const reach=f=>f.wrists?.some(w=>w.y<mid.y-1.48*s&&Math.abs(w.x-mid.x)*r<.65*s)
  if(torso.filter(reach).length>=2)continue
  const active=trace.filter(p=>near(p)&&p.gap<=1&&p.span>=1.4)
  if(active.length<2||duration(active)<.19||!active.some(p=>delta(active[0],p)>.43))continue
  const front=torso.filter(p=>p.tilt>=89).length>=3&&torso.every(f=>f.tilt>=88)&&
   torso.filter(f=>Math.abs(f.facing)<.14).length>=2
  const side=torso.every(p=>p.tilt<=99)&&torso.some(p=>Math.abs(p.facing)>.2)
  if(!front&&!side)continue
  const peak=torso.reduce((a,b)=>Math.abs(a.tilt-90)<Math.abs(b.tilt-90)?a:b)
  const action=front?'프런트 밸런스':'사이드 밸런스'
  const e={t:peak.t,x:mid.x,y:mid.y,start,end,action}
  out.push({...e,code:front?'frontFree':'sideHold',
   metric:action+' / 정지 윤곽 '+still.length+'프레임',
   why:'지지발과 든 다리의 윤곽이 고정되고 리본이 이동했습니다. 상체 방향과 다리 주변의 빈 공간으로 보조 없는 스플릿을 추정했습니다.'})
  const upright=f=>f.tilt<47&&f.conf>.4&&f.anchor
  const before=frames.findLast(f=>f.t<torso[0].t&&upright(f))
  const after=frames.find(f=>f.t>torso.at(-1).t&&upright(f))
  if(before&&after&&after.t-before.t<.99)out.push({...e,code:'brief',
   metric:'최대 유지 '+(after.t-before.t).toFixed(2)+'초',
   why:'상체를 기울이기 전과 다시 세운 뒤의 시각 차이도 1초 미만입니다.'})
 }
 return out
}

// A sustained downward spiral travels next to the support leg. Exclude
// the upper half of the frame and the centre line of the planted leg.
export function raisedBands(pixels,p,w,h){
 const s=p.size*h
 let best
 for(const dir of [-1,1]){
  const pts=[]
  const y0=Math.floor(p.y*h),end=Math.min(h-2,Math.ceil(y0+1.84*s))
  for(let y=y0;y<=end;y++){
   const base=p.x*w+(y-y0)*p.base
   for(let i=Math.round(.25*s);i<2.65*s;i++){
    const x=Math.round(base+i*dir)
    if(x<2||x>=w-2)continue
    const j=4*(y*w+x),r=pixels[j],g=pixels[j+1],b=pixels[j+2],m=Math.max(r,g,b)
    if(m>=120&&m-Math.min(r,g,b)>90)pts.push(y*w+x)
   }
  }
  if(pts.length<s*2.6||pts.length>s*s*.75)continue
  const shape=bands([{pts}],w,s)
  if(shape.peak<3)continue
  const xs=pts.map(i=>i%w).sort((a,b)=>a-b),ys=pts.map(i=>Math.floor(i/w))
  const x=xs[pts.length>>1],y=ys[pts.length>>1]
  const span=ys[Math.floor(.96*pts.length)]-ys[Math.floor(.04*pts.length)]
  if(span<.43*s)continue
  if(!best||best.repeat<shape.repeat||best.peak<shape.peak)
   best={x:x/w,y:y/h,dir,...shape}
 }
 return best
}

// Match the working hand on both sides of a brief occlusion. The ribbon
// alone moving behind the gymnast is insufficient (individual DA §5.4).
export function supportedSpirals(raised,frames,trace,body){
 const output=[]
 for(const e of body){
  if(e.code!=='sideHold'||!Number.isFinite(e.start)||!Number.isFinite(e.end))continue
  const prior=trace.filter(p=>p.t<e.start&&p.t>=e.start-.64&&behind(p)&&p.gap<1.18&&p.span>1.15)
  const first=prior.at(-1)
  if(!first||e.start-first.t>.32||!prior.some(p=>p.hand===first.hand&&first.t-p.t>.07&&
    p.f.profileSide===first.f.profileSide))continue
  const dir=-first.f.profileSide,r=first.f.ratio
  const folded=raised.filter(p=>p.t>=e.start&&p.t<=e.end&&p.bands?.dir===dir&&
   p.bands.peak>=3&&p.bands.rings>=2&&p.bands.y>p.y+.27*p.size&&p.bands.y<p.y+1.8*p.size&&
   (p.bands.x-p.x)*dir*r<2.42*p.size)
  const seq=timedGroups(folded,.11,(a,b)=>distance((a.bands.x-b.bands.x)*r,a.bands.y-b.bands.y)<.55*a.size)
  const g=seq.find(a=>a.length>=7&&duration(a)>=.32&&a.filter(p=>p.bands.peak>=4).length>=2&&
   a.some(p=>p.bands.repeat>=2)&&distance((a[0].bands.x-a.at(-1).bands.x)*r,a[0].bands.y-a.at(-1).bands.y)>.23*a[0].size)
  if(!g)continue
  const start=g[0].t,end=g.at(-1).t
  const path=frames.filter(f=>f.t>first.t&&f.t<=end+.35).map(f=>({f,w:f.wrists?.find(a=>a.id===first.hand)})).filter(p=>p.w)
  const back=path.find(({w,f})=>f.t>=end&&w.y>f.hips.y+.14*f.size&&(w.x-f.hips.x)*dir*r>.36*f.size)
  if(!back||path.some(({w,f})=>f.t<=back.f.t&&(w.x-f.hips.x)*dir*r<-.32*f.size))continue
  const tilted=frames.filter(f=>f.t>=start&&f.t<=end&&f.tilt>=66&&
   (f.shoulders.x-f.hips.x)*dir*r>.64*f.size)
  if(tilted.length<2||!trace.some(p=>p.t>=start&&p.t<=end&&p.peak>=4&&p.repeat>=2&&
     p.y>p.f.hips.y&&(p.x-p.f.hips.x)*dir*r>.36*p.size))continue
  const peak=g.reduce((a,b)=>a.bands.repeat>b.bands.repeat?a:b)
  output.push({code:'daSpiral',t:peak.t,x:peak.bands.x,y:peak.bands.y,radius:.115,
   dbAt:e.t,start,end,metric:'사이드 밸런스 / 나선 윤곽 '+g.length+'프레임',
   why:'밸런스 중 지지 다리 옆에 나선이 이어졌습니다. 가려지기 전후 같은 손의 위치로 시야 밖 조작을 추정했습니다.'})
 }
 return output
}

// The bent free leg of a Raffaeli pivot folds back into the silhouette.
// Use two opposite side views of the supported split to set the scale.
// Near a frontal view the calf must shorten again before switching sides.
const bentPose=f=>f.conf>=.32&&f.anchor&&f.wide>=155&&f.leg&&f.tilt>=70&&f.tilt<=113&&
 f.leg.y<f.hips.y-.78*f.size&&f.anchor.y>f.hips.y+1.1*f.size&&
 Math.abs(f.hips.x-f.shoulders.x)*f.ratio>.63*f.size&&!f.floor
export function bentWindows(frames,seconds){
 const times=new Map(),side=f=>Math.sign(f.shoulders.x-f.hips.x)
 const poses=frames.filter(bentPose)
 for(let i=1;i<poses.length;i++){
  const a=poses[i-1],b=poses[i],size=(a.anchor.y-a.hips.y+b.anchor.y-b.hips.y)/4
  if(size<.055||size>.21||b.t-a.t>.56||b.t-a.t<.15||side(a)===side(b)||
    distance((b.anchor.x-a.anchor.x)*a.ratio,b.anchor.y-a.anchor.y)>.78*size||
    Math.abs(a.hips.y-b.hips.y)>.34*size)continue
  const aim={x:(a.anchor.x+b.anchor.x)/2,y:(a.hips.y+b.hips.y)/2,size}
  for(let k=Math.max(0,Math.ceil(a.t*20)-26);k<=Math.floor(b.t*20)+26&&k/20<seconds&&times.size<240;k++){
   if(!times.has(k/20))times.set(k/20,aim)
  }
 }
 return times
}
export function bentContour(buf,w,h,t,{x,y,size}){
 const s=size*h,cx=x*w,cy=y*h
 if(s<14||cx<2.2*s||cx>w-2.2*s||cy<2.15*s)return
 // Require a compact upper leg near the support axis. Measure the horizontal
 // extent of its connected lower-leg contour above it, in torso lengths.
 const lo=Math.round(cx-2.1*s),hi=Math.round(cx+2.1*s)
 const top=Math.round(cy-2.1*s),bottom=Math.round(cy-.51*s)
 const width=hi-lo+1,n=width*(bottom-top+1),mask=new Uint8Array(n),queue=new Int32Array(n)
 for(let j=top;j<=bottom;j++)for(let i=lo;i<=hi;i++){
  const p=4*(j*w+i),r=buf[p],g=buf[p+1],b=buf[p+2]
  if(r>80&&g>45&&g<196&&r-g>=9&&r-g<=86&&g-b>=-5&&g-b<70&&r-b<115)mask[(j-top)*width+i-lo]=1
 }
 let best
 for(let k=0;k<n;k++){
  if(!mask[k])continue
  let l=hi,r=lo,u=bottom,rootL=hi,rootR=lo,count=0,tail=1
  mask[k]=0;queue[0]=k
  for(let head=0;head<tail;head++){
   const m=queue[head],col=m%width,i=lo+col,j=top+Math.floor(m/width)
   if(j>=bottom-.16*s){rootL=Math.min(rootL,i);rootR=Math.max(rootR,i);count++}
   if(j<=cy-.86*s){l=Math.min(l,i);r=Math.max(r,i)}
   u=Math.min(u,j)
   for(let z=-width;z<=width;z+=width)for(let d=col?-1:0;d<=(col<width-1?1:0);d++){
    const next=m+z+d
    if(mask[next]){mask[next]=0;queue[tail++]=next}
   }
  }
  const mid=(rootL+rootR)/2,high=(cy-u)/s,area=tail/(s*s),span=(r-l)/s,dir=(r+l-2*mid)/s
  if(count<.024*s*s||Math.abs(mid-cx)>.57*s||rootR-rootL>.78*s||high<1.18||high>2.07||
    span<.13||span>2.25||area<.17||area>1.22||Math.abs(dir)>2.5)continue
  if(!best||area>best.area)best={t,x:mid/w,y:u/h,size,span,dir,area}
 }
 return best
}
export function validBent(rows,duration){
 const ok=(a,lo,hi)=>Number.isFinite(a)&&a>=lo&&a<=hi
 return Array.isArray(rows)&&rows.length<=240&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&(!i||p.t-rows[i-1].t>.048)&&
  ok(p.x,0,1)&&ok(p.y,0,1)&&ok(p.size,.055,.21)&&ok(p.span,.13,2.25)&&ok(p.dir,-2.5,2.5)&&ok(p.area,.17,1.22))
}
export function bentTurns({bent,frames,ribbon,cycle},events){
 const result=[]
 if(!bent?.length||!ribbon?.length||cycle==='2022')return result
 for(const g of timedGroups(bent,.11,(a,b)=>Math.abs(a.size/b.size-1)<.18&&Math.abs(a.y-b.y)<.35*a.size)){
  const wide=g.filter(p=>p.span>=1.04&&Math.abs(p.dir)>=.64&&p.area>.34)
  const side=(a,b)=>Math.sign(a.dir)===Math.sign(b.dir)
  const peaks=timedGroups(wide,.12,side).filter(group=>group.length>=2)
   .map(group=>group.reduce((a,b)=>a.span>b.span?a:b))
  const pairs=timedGroups(peaks,.53,(a,b)=>!side(a,b)&&b.t-a.t>=.17&&
   g.some(p=>a.t<p.t&&p.t<b.t&&p.span<Math.min(1,.65*a.span,.65*b.span)&&Math.abs(p.dir)<.64))
  for(const chain of pairs){
   if(chain.length<4)continue
   const rotations=Math.min(10,chain.length-1),start=chain[0].t,end=chain[rotations].t
   const during=p=>p.t>=start-.055&&p.t<=end+.055
   const poses=frames.filter(during),support=poses.filter(bentPose)
   if(![-1,1].every(d=>support.some(f=>(f.hips.x-f.shoulders.x)*d>0&&
     wide.some(p=>Math.abs(p.t-f.t)<.115&&p.dir*d>0&&Math.abs(p.y-f.leg.y)<.4*p.size&&
       Math.abs(p.x-f.anchor.x)*f.ratio<.7*p.size))))continue
   if(support.some(f=>Math.hypot((f.anchor.x-support[0].anchor.x)*f.ratio,
      f.anchor.y-support[0].anchor.y)>.64*f.size))continue
   if(!support.some(f=>f.bend>=30&&f.bend<=120&&!f.flat)||support.some(f=>f.flat)||
     poses.some(f=>f.conf>=.4&&(f.floor||f.tilt<42&&f.size>chain[0].size*.8||
       f.wrists?.some(p=>p.y<f.hips.y-.91*f.size)))||
     [...events,...result].some(e=>(e.start??e.t)<=end&&(e.end??e.t)>=start&&
       (['support','fall','step','risk','turn','pencheTurn','raffaeli','splitPivotFree','splitPivotHeld'].includes(e.code)||e.code.startsWith('drop'))))continue
   const silk=ribbon.filter(p=>during(p)&&p.gap<1.65&&p.span>=1.2)
   if(silk.length<3||!silk.some(p=>p.peak>=3&&p.rings>=3)||!silk.some(p=>Math.abs(p.span-silk[0].span)>1))continue
   const best=support.reduce((a,b)=>a.wide>=b.wide?a:b)
   result.push({code:'raffaeli',start,end,t:Math.max(start,Math.min(end,best.t)),...best.hips,rotations,
    metric:'무릎 방향 전환 '+rotations+'회 / '+(180*rotations)+'°',
    why:'지지발과 수평에 가까운 상체, 굽힌 다리의 좌우 전환과 리본 무늬가 보입니다. 뒤꿈치와 손 지지 여부를 확인하세요.'})
  }
 }
 return result
}

// FIG 10.2.2. A short but clearly stopped passé can be valid and incur
// a separate E deduction. Require both entry and exit before timing it.
// A concealed ankle alone is insufficient to infer a folded free leg.
export function ribbonPasses({frames,ribbon,cycle},events){
 if(!ribbon?.length||!frames?.length||cycle==='2022')return []
 const out=[],seen=f=>f.tilt<22&&f.conf>=.36&&f.thighVisible&&f.leg&&
  Math.abs(f.swing)===1&&!f.stretched&&Math.abs(f.height)<.525&&
  Math.abs(f.leg.x-f.hips.x)*f.ratio>.63*f.size&&Math.abs(f.leg.x-f.hips.x)*f.ratio<1.28*f.size
 const groups=timedGroups(frames.filter(seen),.211,(a,b)=>a.swing===b.swing&&
  Math.abs(a.hips.x-b.hips.x)*a.ratio<.35*a.size&&Math.abs(a.hips.y-b.hips.y)<.34*a.size)
 for(const g of groups){
  const a=g[0],b=g.at(-1)
  if(g.length<5||duration(g)<.46||duration(g)>3.5||g.filter(p=>Math.abs(p.height)<=.34).length<3)continue
  const view=frames.filter(f=>f.t>=a.t&&f.t<=b.t)
  const clean=g.find(f=>f.anchor&&f.bend>=26&&f.bend<=80&&f.supportAngle>=158&&f.conf>.48&&f.supportKnee)
  if(!clean||view.some(f=>f.flat||f.floor||f.stretched||f.tilt>31||f.swing&&f.swing!==a.swing)||
    view.some((f,i)=>i&&f.t-view[i-1].t>.16))continue
  const anchored=g.filter(f=>f.anchor&&f.anchor.y>f.hips.y+1.76*f.size)
  if(anchored.length<4||duration(anchored)<.37||anchored.some(f=>
    distance((f.anchor.x-clean.anchor.x)*f.ratio,f.anchor.y-clean.anchor.y)>.29*f.size))continue
  const lifted=g.filter(f=>Math.abs((f.leg.x-f.hips.x)*f.ratio/f.size-
    (clean.leg.x-clean.hips.x)*clean.ratio/clean.size)<.22)
  if(lifted.length<g.length*.8)continue
  const closest=f=>f.conf>.36&&f.leg&&f.tilt<36&&f.leg.y>f.hips.y+.58*f.size
  const prior=frames.findLast(f=>f.t<a.t&&f.t>=a.t-.46&&closest(f))
  const later=frames.find(f=>f.t>b.t&&f.t<=b.t+.46&&closest(f))
  if(!prior||!later||[...events,...out].some(e=>(e.start??e.t)<=b.t+.1&&(e.end??e.t)>=a.t-.1&&
   (e.code.startsWith('drop')||e.code.startsWith('fouette')||['passe','support','step','fall','risk','brief','turn'].includes(e.code))))continue
  const coil=ribbon.filter(p=>p.t>=a.t&&p.t<=b.t&&p.gap<1.65&&p.y>clean.hips.y+.55*clean.size&&
   Math.abs(p.x-clean.anchor.x)*clean.ratio<1.37*clean.size&&p.span>=1.5&&p.peak>=4&&p.rings>=3&&p.repeat>=2)
  if(coil.length<4||duration(coil)<.36||coil.filter(p=>p.peak>=5).length<2||
    !coil.some(p=>Math.abs(p.span-coil[0].span)>1)||coil.some((p,i)=>i&&p.t-coil[i-1].t>.31))continue
  const point={start:a.t,end:b.t,t:clean.t,x:clean.leg.x,y:clean.leg.y}
  out.push({...point,code:'passe',metric:'무릎 고정 '+duration(g).toFixed(2)+'초 / 리본 나선',
   why:'한쪽 발이 같은 위치에 있고 반대 무릎을 들어 접은 동안 리본 나선이 이어졌습니다. 발꿈치 높이는 확인이 필요합니다.'})
  if(later.t-prior.t<.995)out.push({...point,code:'brief',action:'파세 균형',
   metric:'최대 유지 '+(later.t-prior.t).toFixed(2)+'초',why:'무릎을 들기 전부터 내린 직후까지 합쳐도 1초보다 짧습니다.'})
  // The knee and torso indicate the front. The working hand, not just
  // the silk, must stay behind throughout the observed pattern.
  const hand=coil.filter(p=>p.hand&&p.gap<.83)
  const rear=view.filter(f=>f.wrist&&(f.wrist.x-f.shoulders.x)*a.swing*f.ratio<-.41*f.size&&
   (f.wrist.x-f.hips.x)*a.swing<0&&Math.abs(f.wrist.y-f.hips.y)<.54*f.size)
  if(hand.length<2||hand.some(p=>p.hand!==hand[0].hand)||rear.length<4||duration(rear)<.39||
    coil.some(p=>!rear.some(q=>Math.abs(q.t-p.t)<.125))||
    !hand.every(p=>rear.some(f=>Math.abs(p.t-f.t)<.055&&f.wrists?.some(w=>w.id===p.hand&&
     distance((w.x-f.wrist.x)*f.ratio,w.y-f.wrist.y)<.22*f.size))))continue
  const peak=hand.reduce((u,v)=>u.repeat>v.repeat?u:v)
  out.push({code:'daSpiral',t:peak.t,start:coil[0].t,end:coil.at(-1).t,x:peak.x,y:peak.y,dbAt:clean.t,
   radius:.11,metric:'파세 균형 / 등 뒤 나선',
   why:'파세 중 지지발 옆에서 나선이 반복됐습니다. 든 무릎 반대편에서 손목이 허리 뒤로 향해 시야 밖 조작으로 추정했습니다.'})
 }
 return out
}

// Fouetté components are separated by pliés. A component may contain
// several complete turns. Revisit only plausible long, upright sequences.
export function supportWindows(frames,seconds){
 const times=new Set()
 for(const g of timedGroups(frames.filter(f=>f.swing&&f.tilt<38),.83)){
  if(duration(g)<2.3||g.filter(f=>f.stretched).length<7||
     ![-1,1].every(sign=>g.filter(f=>f.swing===sign).length>=3))continue
  for(let i=Math.max(0,Math.floor(g[0].t*20)-10);i<=g.at(-1).t*20+6&&i/20<seconds;i++){
   if(times.size>=360)break
   times.add(i/20)
  }
 }
 return times
}
// Near-horizontal projections of the free leg provide side profiles.
// The visible width of the distal support is an indirect heel cue.
export function supportProjection(px,w,h,t,poses){
 const mid=a=>a.sort((a,b)=>a-b)[a.length>>1]
 const nearby=poses.filter(f=>Math.abs(f.t-t)<.28&&f.anchor&&f.anchor.y>f.hips.y+1.24*f.size&&f.conf>=.31&&f.tilt<36)
 if(nearby.length<2)return
 const x=mid(nearby.map(f=>f.anchor.x)),y=mid(nearby.map(f=>f.hips.y)),foot=mid(nearby.map(f=>f.anchor.y))
 const cx=Math.round(x*w),cy=Math.round(y*h),s=(foot-y)*h
 if(s<30||s>h*.47||cx<1.2*s||cx>w-1.2*s||cy<.3*s||foot>.95)return
 const limb=(x,y)=>{
 const i=4*(y*w+x),r=px[i],g=px[i+1],b=px[i+2]
 return r>=92&&g>=58&&g<=196&&r-g>=8&&r-g<83&&g-b>-9&&g-b<64&&r-b<105
 }
 const sides=[]
 for(const dir of [-1,1]){
  let best=0,total=0
  for(let i=4;i<=23;i++){
   const xx=Math.round(cx+s*dir*i*.05)
   let n=0,top=0,bottom=0
   for(let j=-Math.round(.28*s);j<=Math.round(s*.32);j++){
    if(!limb(xx,cy+j))continue
    if(!n)top=j
    bottom=j;n++
   }
   if(n<s*.041||n>s*.35||bottom-top>s*.38)continue
   total++
   if(total>=i-6)best=i
  }
  sides.push(best/20)
 }
 const [l,r]=sides

 const support=[]
 for(let y=cy+Math.round(s*.26);y<Math.min(h,cy+1.3*s);y++){
  const runs=[]
  for(let j=cx-Math.round(.38*s);j<cx+.38*s;j++){
   if(!limb(j,y))continue
   if(runs.length&&j-runs.at(-1).r<3)runs.at(-1).r=j
   else runs.push({l:j,r:j})
  }
  const best=runs.sort((a,b)=>b.r-b.l-a.r+a.l)[0]
  if(!best||best.r-best.l<s*.023||best.r-best.l>.35*s)continue
  const centre=(best.r+best.l)/2
  if(support.length&&Math.abs(support.at(-1).c-centre)>.21*s)continue
  support.push({y,width:(best.r-best.l+1)/s,c:centre})
 }
 const f=support.at(-1),floor=f?.y
 const footShape=support.filter(p=>floor-p.y<.095*s)
 const span=footShape.length?Math.max(...footShape.map(p=>p.c/s+p.width/2))-Math.min(...footShape.map(p=>p.c/s-p.width/2)):null
 const measured=footShape.length>=4&&Math.abs(floor-foot*h)<.24*s&&support.length>.55*s
 return {t,x,y,leg:foot-y,extent:r-l,...(measured?{sole:span,floor:floor/h}:{})}
}
export function validSupports(rows,seconds){
 const ok=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h
 return Array.isArray(rows)&&rows.length<=360&&rows.every((p,i)=>p&&ok(p.t,0,seconds)&&(!i||p.t-rows[i-1].t>.048)&&
  ok(p.leg,.062,.47)&&ok(p.x,0,1)&&ok(p.y,0,1-p.leg+.00001)&&ok(p.extent,-1.15,1.15)&&
  (p.sole==null&&p.floor==null||ok(p.sole,0,1.1)&&ok(p.floor,0,1)&&Math.abs(p.floor-p.y-p.leg)<.25*p.leg))
}
export function refineFouettes({frames,supports,ribbon,cycle},events){
 if(!supports?.length||!ribbon?.length||cycle==='2022')return
 for(const e of events){
  if(e.code!=='fouettePair'||e.rotations<4)continue
  const rows=supports.filter(p=>p.t>=e.start-.46&&p.t<=e.end+.18)
  const groups=timedGroups(rows.filter(p=>Math.abs(p.extent)>=.485),.155,(a,b)=>a.extent*b.extent>0)
  const peaks=groups.filter(g=>g.length>=2&&duration(g)<=.36)
   .map(g=>g.reduce((a,b)=>Math.abs(a.extent)>=Math.abs(b.extent)?a:b))
  const valid=(a,b)=>a.extent*b.extent<0&&b.t-a.t>=.145&&b.t-a.t<=.525&&
   Math.abs(a.x-b.x)*frames[0].ratio<.59*a.leg&&Math.abs(a.y-b.y)<.31*a.leg&&
   Math.abs(b.leg/a.leg-1)<.235&&rows.some(p=>p.t>a.t&&p.t<b.t&&Math.abs(p.extent)<.42)
  for(const chain of timedGroups(peaks,.53,valid)){
   if(chain.length<11||chain[0].t>e.start+.34||chain.at(-1).t<e.end-.56)continue
   const start=chain[0].t
   const silk=ribbon.filter(p=>p.t>=start-.08&&p.t<=chain[4].t&&p.gap<1.45&&p.span>1.55)
   if(silk.length<3||duration(silk)<.36||!silk.some(p=>Math.abs(p.span-silk[0].span)>1.3))continue
   const parts=[]
   let pulses=0,finish=start
   for(let j=2;j<chain.length&&j<=40;j+=2){
    const a=chain[j-2],b=chain[j-1],c=chain[j],dt=c.t-a.t
    if(dt<.39||dt>.96||j>2&&Math.abs(dt-a.t+chain[j-4].t)>.28)break
    const reach=frames.filter(f=>f.t>=a.t-.08&&f.t<=c.t+.08&&f.conf>=.35)
    const ground=rows.filter(p=>p.t>=a.t&&p.t<=c.t&&p.sole!=null)
    if(ground.length<dt*10||duration(ground)<dt*.68||reach.length<4||
       !reach.some(f=>f.stretched&&f.anchor&&f.tilt<30&&
         [a,b,c].some(p=>Math.abs(f.t-p.t)<.155&&f.swing*p.extent>0))||
       reach.some(f=>f.floor||f.tilt>=55&&f.conf>=.45)||reach.filter(f=>f.tilt>=55).length>1||
       events.some(p=>p.t>=a.t&&p.t<=c.t&&(p.code.startsWith('drop')||['support','step','fall','risk'].includes(p.code))))break
    const sole=ground.map(p=>p.sole).sort((a,b)=>a-b)
    // Only link adjacent revolutions with sustained narrow contact at
    // the crossing and no detectable plié. A gap starts a new component.
    const at=rows.filter(p=>Math.abs(p.t-a.t)<=.151)
    const narrow=at.length>=6&&at.every(p=>p.sole!=null&&p.sole<.19&&Math.abs(p.floor-at[0].floor)<.055*p.leg)
    const knee=reach.filter(f=>Math.abs(f.t-a.t)<=.18&&f.plant)
    const join=parts.length&&narrow&&knee.length&&knee.every(f=>f.plant.angle>=162)&&
      !reach.some(f=>Math.abs(f.t-a.t)<=.17&&f.flat)&&parts.at(-1)<3
    if(!join&&parts.length===10)break
    if(join)parts[parts.length-1]++
    else parts.push(1)
    if(sole.at(-1)>.19&&sole[0]<.155)pulses++
    finish=c.t
   }
   const rotations=parts.reduce((sum,x)=>sum+x,0)
   if(pulses<2||rotations<=e.rotations||e.t<start||e.t>finish)continue
   Object.assign(e,{start,end:finish,rotations,components:parts,
    metric:'완성한 회전 '+rotations+'회 / 지지 구간 추정 '+parts.length+'개',
    why:'뻗은 다리가 반대편을 거쳐 다시 돌아오는 횟수를 셌습니다. 지지발의 폭과 무릎 굽힘으로 구간을 나눴습니다. 뒤꿈치 접촉은 확인이 필요합니다.'})
  }
 }
}

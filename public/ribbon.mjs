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
 const reader=ribbonReader(w,h)
 let time=-1
 return {trace:reader.trace,read(src,f,t){
  if(!f?.hips||t-time<.078)return
  context.drawImage(src,0,0,w,h)
  reader.read(context.getImageData(0,0,w,h).data,f,t)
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
export function ribbonActions(rows,frames,events,rules,cycle,pivots=[]){
 const trace=matches(rows,frames)
 const motion=trace.filter(p=>p.gap<1.65&&p.span>=1.15&&p.wrist)
  .map(({f,wrist,...p})=>({...p,silk:true,score:350}))
 const verified=supportedTurns(trace,frames,events)
 const recovered=trace.length?opticalReturns(pivots,frames,[...events,...verified]):[]
 const turns=[...ringBalances(trace,frames),...verified,...recovered,...heldSplits(trace,frames,events)]
 const body=[...events,...turns].filter(e=>rules[e.code]?.[2]>0&&['회전','밸런스','점프'].includes(rules[e.code][0])&&e.code!=='risk')
 return {events:[...turns,...patterns(trace,body,cycle)],motion}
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

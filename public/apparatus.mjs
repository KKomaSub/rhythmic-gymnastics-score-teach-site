// Geometric tracks stay unscored unless separate body and apparatus checks agree.
const directions=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)])
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function pixels(gray,w,h){
 return (x,y)=>x>=0&&x<w-1&&y>=0&&y<h-1?gray[Math.round(x)+w*Math.round(y)]:NaN
}
// A narrow rim must stand out against the background on BOTH sides.
function ridge(a,b,c){
 return (a-b)*(c-b)>0?Math.min(Math.abs(a-b),Math.abs(c-b)):0
}
export function hoop(gray,w,h,size,hands,blocked){
 if(size<7||size>85)return
 const edges=[]
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x,gx=gray[i+1]-gray[i-1],gy=gray[i+w]-gray[i-w]
  const power=gx*gx+gy*gy
  if(power<540)continue
  const scale=1/Math.sqrt(power)
  edges.push(x,y,gx*scale,gy*scale)
 }
 if(edges.length<60)return
 const at=pixels(gray,w,h),cols=Math.ceil(w/3),cells=new Uint16Array(cols*Math.ceil(h/3))
 let best
 for(let r=Math.max(6,Math.round(size*.64));r<=size*1.27;r+=Math.max(1,Math.round(size*.067))){
  cells.fill(0)
  for(let i=0;i<edges.length;i+=4){
   for(let d=-1;d<=1;d+=2){
    const x=edges[i]+d*r*edges[i+2],y=edges[i+1]+d*r*edges[i+3]
    if(x>=r-1&&x<w-r+1&&y>=r-1&&y<h-r+1)cells[Math.floor(y/3)*cols+Math.floor(x/3)]++
   }
  }
  // Search several local centres. A sign, face or other ring in the
  // stands can win the global vote before the athlete's hoop is tested.
  const peaks=[]
  for(let i=0;i<cells.length;i++){
   const max=cells[i]
   if(max<=Math.max(6,r*.29)||peaks.length>=3&&max<=peaks.at(-1).max)continue
   if(max<cells[i-1]||max<cells[i+1]||max<cells[i-cols]||max<cells[i+cols])continue
   const x=3*(i%cols)+1,y=3*Math.floor(i/cols)+1
   if(!hands.some(p=>(x-p.x)**2+(y-p.y)**2<(r+size*1.65)**2)||blocked?.({x,y},r))continue
   peaks.push({x,y,max})
   peaks.sort((a,b)=>b.max-a.max)
   if(peaks.length>3)peaks.pop()
  }
  for(const {x,y,max} of peaks){
   let count=0,sections=[0,0,0,0],contrast=0
   for(let i=0;i<48;i++){
    const [dx,dy]=directions[i],width=Math.max(2,r*.11)
    let value=0
    for(let dr=-2;dr<=2;dr++){
     const u=x+dx*(r+dr),v=y+dy*(r+dr)
     const response=ridge(at(u-dx*width,v-dy*width),at(u,v),at(u+dx*width,v+dy*width))
     if(response>value)value=response
    }
    if(value>=14){count++;sections[Math.floor(i/12)]++;contrast+=Math.min(60,value)}
    if(i%12===11&&sections[Math.floor(i/12)]<4)break
   }
   if(count<28||Math.min(...sections)<4)continue
   // Reject crowds and advertising text with equally strong "rims"
   // at neighbouring radii instead of tracing them as a moving hoop.
   let noise=0
   for(let i=0;i<48;i+=2){
    const [dx,dy]=directions[i],width=Math.max(2,r*.11)
    for(const off of [-1,1]){
     let peak=0
     for(let dr=-2;dr<=2;dr++){
      const rad=r+off*Math.max(6,.25*r)+dr,u=x+dx*rad,v=y+dy*rad
      const response=ridge(at(u-dx*width,v-dy*width),at(u,v),at(u+dx*width,v+dy*width))
      if(response>peak)peak=response
     }
     if(peak>=14)noise++
    }
   }
   if(count-noise<13||noise>count*.53)continue
   const score=count+contrast/160+Math.min(12,max/r*4)-noise*.22
   if(!best||score>best.score)best={x,y,r,score,count}
  }
 }
 return best
}
// A shaft may be only one pixel wide. Use finer angular samples than
// the rim test and track each wrist independently, including a weaker club.
const shaftAngles=Array.from({length:96},(_,i)=>[Math.cos(i*Math.PI/48),Math.sin(i*Math.PI/48)])
// Test the working wrist against a raised thigh or shin in the same frame.
function beneathLeg(hand,joints,unit){
 for(const k of [8,9]){
  const hip=joints[k-2],knee=joints[k],ankle=joints[k+2]
  if(!hip||!knee||!ankle||knee.y>hip.y+.1*unit)continue
  for(const [a,b] of [[hip,knee],[knee,ankle]]){
   if(Math.abs(a.x-b.x)<.38*unit)continue
   const u=(hand.x-a.x)/(b.x-a.x)
   if(u>=0&&u<=1&&hand.y>a.y+u*(b.y-a.y)+.15*unit)return true
  }
 }
 return false
}
// Estimate a working arm behind the body only in a clear side view.
// Do not retain face coordinates in the apparatus measurements.
export function behindArm(f,hand,joints,scale){
 if(!f.head||f.head.visibility<.55||f.tilt>23||Math.abs(f.facing)>.32||!hand?.elbow)return false
 const face=(f.head.x-f.shoulders.x)*f.ratio/f.size
 if(Math.abs(face)<.21||Math.abs(face)>.67||f.head.y>f.shoulders.y-.11*f.size)return false
 const shoulder=joints[hand.index-4]
 if(!shoulder)return false
 const side=Math.sign(face),behind=p=>(p.x-shoulder.x)*side/scale
 return behind(hand)<-.55&&behind(hand.elbow)<-.22&&hand.y>shoulder.y+.18*scale&&hand.elbow.y>shoulder.y
}
export function clubPair(gray,w,h,size,hands){
 if(size<13)return []
 const at=pixels(gray,w,h),shafts=[]
 const width=Math.max(2.5,.073*size)
 for(const hand of hands){
  if(!hand.elbow)continue
  const ux=hand.elbow.x-hand.x,uy=hand.elbow.y-hand.y,elbow=Math.hypot(ux,uy)
  if(elbow<size*.12)continue
  let best
  for(const [dx,dy] of shaftAngles){
   if(ux*dx+uy*dy>elbow*.48)continue
   for(const shift of [0,-1.5,1.5,-3,3]){
    let count=0,score=0,sign=0
    const ridgeAt=d=>{
     const x=hand.x+d*size*dx-dy*shift,y=hand.y+d*size*dy+dx*shift
     const l=at(x-width*dy,y+width*dx),r=at(x+width*dy,y-width*dx),v=at(x,y)
     return Math.sign(v-l)*ridge(l,v,r)||0
    }
    for(let i=0;i<14;i++){
     const v=ridgeAt(.16+.046*i),amount=Math.abs(v)
     if(amount>11){count++;score+=Math.min(amount,80);sign+=Math.sign(v)}
    }
    if(count<9||Math.abs(sign)<8||score<265||score<345&&(count<10||Math.abs(sign)<9))continue
    if(best&&score<=best.score)continue
    // An arena stripe or ledge continues well past the end of a club.
    let beyond=0
    for(let j=0;j<5;j++)if(ridgeAt(1.2+j*.085)*Math.sign(sign)>13)beyond++
    if(beyond>=4)continue
    best={x:hand.x+size*.6*dx-dy*shift,y:hand.y+size*.6*dy+dx*shift,dx,dy,score,hand:hand.index}
   }
  }
  if(best)shafts.push(best)
 }
 shafts.sort((a,b)=>b.score-a.score)
 // Nearby wrists can vote for the same object. Keep one such ray.
 return shafts.filter((p,i)=>!i||distance(p,shafts[0])>size*.24)
}
export function club(gray,w,h,size,hands){
 return clubPair(gray,w,h,size,hands)[0]
}
export function overlapsHead(center,r,head,shoulders,hips){
 if(head&&distance(head,center)<r*.84)return true
 const projected={x:shoulders.x+.38*(shoulders.x-hips.x),y:shoulders.y+.38*(shoulders.y-hips.y)}
 return distance(projected,center)<r*.8
}
// Inside/outside is tracked by segment, not by the number of landmarks.
// Opposite legs count as one segment. Unseen segments cannot cross the rim.
export function ringEvidence(ring,points,head){
 const mid=(a,b)=>a&&b&&{x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 const shoulder=mid(points[0],points[1]),hips=mid(points[6],points[7])
 const centre=mid(shoulder,hips),legL=mid(points[6],points[8]),legR=mid(points[7],points[9])
 const radius=p=>p?distance(p,ring)/ring.r:NaN
 const within=points=>points.reduce((bits,p,i)=>bits|(radius(p)<.78?1<<i:0),0)
 const outside=points=>points.reduce((bits,p,i)=>bits|(radius(p)>1.14?1<<i:0),0)
 const marks=[centre,head,legL,legR]
 const hands=points.slice(4,6)
 const under=hands.length===2&&hands.every(Boolean)&&hands.some(hand=>Math.abs(radius(hand)-1)<.28&&
  [8,9].some(k=>{
   const knee=points[k],ankle=points[k+2],hip=points[k-2]
   if(!knee||!ankle||!hip||knee.y>hip.y+.12*ring.r)return false
   // Require a wrist directly below a visible leg segment.
   return [[hip,knee],[knee,ankle]].some(([a,b])=>{
    if(Math.abs(b.x-a.x)<.32*ring.r)return false
    const u=(hand.x-a.x)/(b.x-a.x)
    return u>=0&&u<=1&&hand.y>a.y+u*(b.y-a.y)+.13*ring.r
   })
  }))
 const clear=points.length===12&&points.every(p=>p&&radius(p)>1.18)&&
  [centre,shoulder,hips,legL,legR].every(p=>radius(p)>1.2)
 return {inMask:within(marks),outMask:outside(marks),under,clear}
}
// Qualify a hoop passage only inside an observed body difficulty and
// with a second independently supported criterion (FIG 5.4.3 and 5.8).
export function hoopDifficulty(tracks,body){
 const credits=[]
 const multiple=mask=>!!(mask&1&&mask&14||mask&2&&mask&12)
 for(const db of body){
  if(!(db.end>db.start)||!['split','balance','sideHold','sideHelp','uprightFree','horizontal','passe','turn','pencheTurn','fouettePair'].includes(db.code))continue
  const rows=tracks.filter(p=>p.r&&p.t>=db.start&&p.t<=db.end&&p.count>=31&&p.inMask!=null&&
    (db.code!=='split'||Math.abs(db.t-p.t)<.205))
  for(let i=2;i<rows.length;i++){
   const path=rows.slice(i-2,i+1),[a,b,c]=path
   if(c.t-a.t<.14||path.some((p,k)=>k&&(p.t-path[k-1].t>.235||
    Math.abs(p.r/a.r-1)>.21||Math.abs(p.size/a.size-1)>.3||
    Math.hypot((p.x-path[k-1].x)*p.ratio,p.y-path[k-1].y)>1.48*p.r)))continue
   const enter=a.outMask&c.inMask,exit=a.inMask&c.outMask
   const mask=multiple(enter)?enter:exit
   if(!multiple(mask)||!(b.inMask&mask)||Math.hypot(a.bx-c.bx,a.by-c.by)<.9)continue
   const free=path.every(p=>p.free&&p.gap>.54)&&Math.hypot((c.x-a.x)*a.ratio,c.y-a.y)>.75*a.r
   const under=!free&&path.filter(p=>p.under).length>=2&&path.every(p=>p.gap<.4)
   if(!free&&!under)continue
   const basis=free?'양손 분리':'다리 아래 손목'
   credits.push({code:'daHoop',x:b.x,y:b.y,t:b.t,radius:b.r,start:a.t,end:c.t,dbAt:db.t,
    metric:'신체난도 / '+basis,why:'두 신체 구간의 후프 통과와 신체난도, '+basis+' 조건이 함께 보입니다.'})
   break
  }
 }
 return credits
}
// An observed release plus a detached, grounded rim through the finish.
// Failure to track the hoop, a floor roll, or a cut cannot prove a loss.
export function finishLoss(loss,tracks,ending,duration){
 if(loss.code!=='dropLoose'||!(ending?.weight>=2.3)||loss.t<ending.t-1.6||
   loss.t>ending.t+.35||duration-ending.t<1.15)return false
 const trail=tracks.filter(p=>p.r&&p.t>=loss.t&&p.t<=ending.t+1.1)
 const a=trail[0],b=trail.at(-1)
 if(trail.length<5||a.t!==loss.t||b.t<ending.t+.83||b.t-a.t<.58)return false
 return trail.every((p,i)=>p.free&&p.clear&&Math.abs(p.ground)<.31&&p.count>=31&&
  Math.abs(p.r/a.r-1)<.23&&Math.hypot((p.x-a.x)*a.ratio,p.y-a.y)<.75*a.r&&(!i||p.t-trail[i-1].t<.25))
}

export function equipment(type,duration=Infinity){
 const falling=type==='후프'?null:fallTracker(type)
 const canvas=document.createElement('canvas'),side=240
 canvas.width=canvas.height=side
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),gray=new Uint8Array(side*side)
 const tracks=[],rims=[],ringTracks=[]
 let last=-1,lastRing=-1,recentRing=-1,lastDetail=-1,recentDetail=-1
 return {
  tracks,rims,ringTracks,falls:falling?.events||[],
  read(src,f,joints){
   if(!f||!joints||f.t-last<.085||f.conf<.36)return
   last=f.t
   const size=f.size*src.height,span=Math.min(Math.max(src.width,src.height),Math.max(120,size*8))
   const x0=f.hips.x*src.width-span/2,y0=(f.hips.y+f.shoulders.y)*src.height/2-span/2
   const point=p=>p?{x:(p[0]*src.width-x0)*side/span,y:(p[1]*src.height-y0)*side/span}:null
   const hands=[4,5].filter(i=>joints[i]).map(i=>({...point(joints[i]),index:i,elbow:point(joints[i-2])}))
   if(!hands.length)return
   if(f.hips.y<.5&&Math.abs(f.hips.x-.5)>.32&&f.size<.11)return
   ctx.fillStyle='#555';ctx.fillRect(0,0,side,side)
   ctx.drawImage(src,x0,y0,span,span,0,0,side,side)
   const data=ctx.getImageData(0,0,side,side).data
   for(let i=0;i<gray.length;i++)gray[i]=(data[i*4]+2*data[i*4+1]+data[i*4+2])>>2
   if((type==='후프'||type==='자동')&&f.t>=Math.max(0,Math.min(duration-8,60))&&f.size<.25){
    const rim=carpetSample(gray,side,size*side/span,hands,joints.filter((p,i)=>p&&i!==4&&i!==5).map(point),f,
      p=>({x:(x0+p.x*span/side)/src.width,y:(y0+p.y*span/side)/src.height}))
    if(rim&&rim.x>0&&rim.x<1&&rim.y>0&&rim.y<1)rims.push(rim)
   }
   const landmarks=joints.map(point)
   for(const hand of hands)hand.behind=behindArm(f,hand,landmarks,size*side/span)
   if(falling){
    const feet=((f.anchor?.y??f.feet)*src.height-y0)*side/span
    const body=joints.filter((p,i)=>p&&i!==4&&i!==5).map(point)
    falling.read(gray,side,size*side/span,hands,feet,body,f,p=>({sx:(x0+p.x*span/side)/src.width,sy:(y0+p.y*span/side)/src.height}))
    if(!['곤봉','자동'].includes(type))return
   }
   let ring
   // Sample an observed rim more often, as a release can reach the
   // floor within two ordinary ring searches.
   // The automatic selector needs a strict sample to avoid round
   // background objects. Once it selects hoop, use the full detail
   // stream. Keep both clocks so an ambiguous rim cannot affect club
   // selection or suppress the next frame of a real hoop flight.
   const due=(at,seen)=>f.t-at>=(f.t-seen<=.37||f.wide>110||f.tilt>72 ? .085 : .145)
   const strict=type!=='곤봉'&&due(lastRing,recentRing)
   const detail=type==='자동'&&due(lastDetail,recentDetail)
   if(strict||detail){
    if(strict)lastRing=f.t
    if(detail)lastDetail=f.t
    const shoulders=point([f.shoulders.x,f.shoulders.y]),hips=point([f.hips.x,f.hips.y]),head=f.head&&point([f.head.x,f.head.y])
    ring=hoop(gray,side,side,size*side/span,hands,(p,r)=>overlapsHead(p,r,head,shoulders,hips))
    if(detail&&ring)record({...ring},true)
    if(!strict||type==='자동'&&ring?.count<31)ring=null
   }
   if(ring)record(ring)
   else if(type!=='후프'){
    for(const p of clubPair(gray,side,side,size*side/span,hands)){
     const hand=hands.find(h=>h.index===p.hand)
     p.under=beneathLeg(hand,landmarks,size*side/span)
     p.behind=hand.behind
     record(p)
    }
   }
   function record(p,detailOnly=false){
    if(p.r){
     // Retain an observed rim after release. An absent rim is never a loss.
     const offsets=hands.map(hand=>distance(p,hand)/p.r-1)
     const gap=Math.min(...offsets.map(Math.abs))
     if(gap>.64&&(f.t-(detailOnly?recentDetail:recentRing)>.44||p.count<32))return
     if(detailOnly)recentDetail=f.t
     else recentRing=f.t
     p.hands=hands.length===2?offsets.reduce((mask,v,i)=>mask|(Math.abs(v)<.22?1<<i:0),0):null
     const contacts=hands.filter((h,i)=>Math.abs(offsets[i])<.23)
     p.behind=contacts.length===1&&contacts[0].behind
     p.gap=gap
     p.free=hands.length===2&&Math.min(...offsets)>.52
     const head=f.head&&point([f.head.x,f.head.y])
     Object.assign(p,ringEvidence(p,landmarks,head))
     const ankle=f.anchor?.y??f.feet
     if(Number.isFinite(ankle))p.ground=(y0+(p.y+p.r)*span/side-ankle*src.height)/size
    }
    const x=(x0+p.x*span/side)/src.width,y=(y0+p.y*span/side)/src.height
    if(x<0||x>1||y<0||y>1)return
    const inside=p.r?[0,1,6,7,8,9,10,11].filter(i=>joints[i]&&distance(point(joints[i]),p)<.91*p.r).length:0
    const dest=detailOnly?ringTracks:tracks
    dest.push({...p,inside,x,y,bx:(x-f.hips.x)*f.ratio/f.size,by:(y-f.hips.y)/f.size,r:p.r?span*p.r/side/src.height:0,t:f.t,size:f.size,ratio:f.ratio})
   }
  }
 }
}
export function autoEquipmentEvents(tracks){
 const rings=equipmentEvents(tracks.filter(a=>a.r))
 const shafts=equipmentEvents(tracks.filter(a=>!a.r))
 // Decide from independent motion sequences, not the first two round objects.
 const confidence=events=>events.reduce((n,e)=>n+(e.code.endsWith('Review')||e.code==='dropLoose'?3:1),0)
 if((shafts.length>=3||shafts.some(e=>e.code==='circleReview'))&&confidence(shafts)>confidence(rings)*1.7)return shafts
 return rings
}
// An outline crossing a joint in a single image (or two unrelated circles)
// does not show a passage. Follow the same rim across the transition.
function passage(tracks,index){
 const p=tracks[index]
 const rows=[p]
 for(let i=index-1;i>=0;i--){
  const a=tracks[i],b=rows[0]
  if(p.t-a.t>.68)break
  if(!a.r||b.t-a.t<.044)continue
  if(b.t-a.t>.24||Math.abs(p.r/a.r-1)>.22||Math.abs(p.size/a.size-1)>.29||
     Math.hypot((a.x-b.x)*p.ratio,a.y-b.y)>1.45*p.r)break
  rows.unshift(a)
 }
 if(rows.length<4||p.t-rows[0].t<.23||rows.filter(a=>a.inside>=2).length<2)return
 const outside=rows.filter(a=>a.inside===0),inside=rows.filter(a=>a.inside>=2)
 if(!outside.length||!inside.some(a=>a.inside>=3)||rows.filter(a=>a.gap<.35).length<3)return
 const entry=outside.at(-1).t<inside[0].t
 if(!entry&&inside.at(-1).t>outside[0].t)return
 const a=rows[0],dx=p.bx-a.bx,dy=p.by-a.by,d=Math.hypot(dx,dy)
 if(!(d>1.05)||Math.hypot((a.x-p.x)*p.ratio,a.y-p.y)<p.r*.56)return
 // Reject a wobble back to the same location and one-frame limb swaps.
 if(rows.some((v,i)=>i&&((v.bx-rows[i-1].bx)*dx+(v.by-rows[i-1].by)*dy)/d<-.3))return
 if(inside.some(v=>v.inMask!=null)&&!inside.some(v=>(v.inMask & (v.inMask-1))!==0))return
 return {start:a.t,end:p.t,metric:'후프 연속 추적 '+rows.length+'프레임'}
}
export function equipmentEvents(tracks){
 const out=[]
 for(const [index,p] of tracks.entries()){
  const trace=[]
  for(let i=index-1;i>=0;i--){
   const q=tracks[i],dt=p.t-q.t
   if(dt>(p.r ? .68 : .82))break
   if(dt<.055||!!p.r!==!!q.r||Math.abs(p.size/q.size-1)>.4)continue
   const d=Math.hypot((p.x-q.x)*p.ratio,p.y-q.y)/p.size
   if(d>(p.r?2.4:3.65)||d<.085)continue
   if(p.r){
    if(Math.abs(p.r/q.r-1)>.26||Math.hypot(p.bx-q.bx,p.by-q.by)<.14)continue
   }else if(p.hand!=null&&q.hand!==p.hand)continue
   trace.unshift(q)
  }
  if(!trace.length)continue
  // A moving ring on the floor is different from a falling one. Require
  // movement relative to both the athlete and camera and reject pass-throughs.
  if(p.r&&trace.length>=2&&Math.abs(p.ground)<.4&&p.inside===0){
   const b=trace.at(-1),a=trace.at(-2)
   const path=[a,b,p],dx=(p.x-a.x)*p.ratio
   const linked=path.every((v,i)=>!i||v.t-path[i-1].t<=.38&&
     Math.hypot((v.x-path[i-1].x)*p.ratio,v.y-path[i-1].y)<1.38*p.r)
   const roll=linked&&path.every(v=>v.inside===0&&Math.abs(v.ground)<.4&&Math.abs(v.y-p.y)<p.r*.34)
    &&Math.abs(dx)>1.16*p.r&&Math.abs(p.bx-a.bx)>.72&&(b.x-a.x)*(p.x-b.x)>0
   // A dense scan may have several free frames before impact. Trace
   // back to the last actual contact instead of assuming it was two
   // samples ago. A hand inside the rim is not a detached hoop.
   const held=trace.findLastIndex(v=>v.gap<.31)
   const origin=trace[held]
   const loose=linked&&origin?.ground<-.58&&origin.inside===0&&b.free&&p.free&&p.gap>=b.gap-.1&&
    b.y>origin.y+.22*p.r&&p.y>b.y+.07*p.r&&p.by-origin.by>.5&&
    trace.slice(held+1).every((v,k)=>{
     const prev=trace[held+k]
     return v.inside===0&&v.t-prev.t<=.38&&v.y>=prev.y-.05*p.r&&v.gap>=prev.gap-.12&&
      Math.hypot((v.x-prev.x)*p.ratio,v.y-prev.y)<1.38*p.r
    })
   if(roll||loose){
    const event={t:p.t,start:loose?origin.t:a.t,end:p.t,x:p.x,y:p.y,radius:p.r,score:p.score,code:loose?'dropLoose':'floorRollReview'}
    const prev=out.at(-1)
    if(!prev||p.t-prev.t>1.25)out.push(event)
    else if(loose||prev.code==='hoopTrace')out[out.length-1]=event
    continue
   }
  }
  if(p.r&&p.gap>.64)continue
  if(!p.r&&!trace.some(a=>a.dx*p.dx+a.dy*p.dy<.85))continue
  const e={t:p.t,x:p.x,y:p.y,code:p.r?'hoopTrace':'clubTrace',why:p.r?'이동하는 원형 윤곽을 확인하세요.':'손목 근처에서 가느다란 물체의 방향이 바뀌었습니다.',radius:p.r,score:p.score}
  const pathEvidence=p.r&&passage(tracks,index)
  if(pathEvidence){
   Object.assign(e,pathEvidence)
   e.code='passReview';e.why='여러 프레임에서 후프 안팎으로 몸이 이동했습니다. 통과 범위를 확인하세요.'
  }else if(!p.r&&trace.length>=2){
   // Include intermediate shaft angles. Reject a switch to the other hand,
   // back-and-forth shakes and a single flipped direction.
   const path=[...trace,p]
   let angle=0,steps=0
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    const arc=Math.atan2(b.dy*a.dx-b.dx*a.dy,b.dx*a.dx+b.dy*a.dy)
    // Compare adjacent wrist displacements. The athlete can travel
    // substantially between the first and last points of a real arc.
    const wrist=Number.isFinite(a.bx+b.bx+a.by+b.by)
     ?Math.hypot(b.bx-a.bx-.6*(b.dx-a.dx),b.by-a.by-.6*(b.dy-a.dy))
     :Math.hypot((b.x-a.x)*p.ratio,b.y-a.y)/p.size
    if(b.t-a.t>.41||Math.abs(arc)>2.65||wrist>.55+(b.t-a.t)*6){angle=0;steps=0;continue}
    if(Math.abs(arc)<.18)continue
    if(angle*arc<0){angle=0;steps=0}
    angle+=arc;steps++
   }
   if(steps>=2&&Math.abs(angle)>=2.48){
    e.code='circleReview';e.why='손 근처 곤봉의 방향이 연속으로 바뀌었습니다. 두 곤봉과 난도 기준을 확인하세요.'
   }
  }
  const review=e.code.endsWith('Review')
  const last=out.at(-1),prev=last?.code.endsWith('Review')
  if(last&&['dropLoose','floorRollReview'].includes(last.code)&&p.t-last.t<=1.25)continue
  if(!last||p.t-last.t>(review&&prev?1.35:2.4))out.push(e)
  else if(review&&!prev||review===prev&&e.score>last.score)out[out.length-1]=e
 }
 return out
}

// A seek suggestion, never a time penalty. Look for a held posture after
// activity, allowing for a broadcast cut and footage after the routine.
export function endingCue(frames,duration){
 const upper=frames.filter(f=>f?.conf>=.28&&f.hips&&f.shoulders)
 const rows=upper.filter(f=>Number.isFinite(f.wide))
 if(rows.length<6)return
 const start=duration<70?Math.max(0,duration-6):Math.max(55,Math.min(75,duration-8))
 // During a zoom the hips can drift by a torso within a held floor
 // position. Measure the pose relative to the hips after an inversion.
 let best,prior=0
 for(const [i,a] of rows.entries()){
  if(a.t<start||a.tilt>29||a.wide>46||a.conf<.42||a.size>.22)continue
  // The torso can be upside down while both knees are occluded.
  while(upper[prior]?.t<a.t-1.65)prior++
  const before=upper.slice(prior,prior+105).filter(f=>f.t<a.t&&f.tilt>112&&
   Math.hypot((f.hips.x-a.hips.x)*a.ratio,f.hips.y-a.hips.y)<3.8*a.size)
  if(before.length<3||before.at(-1).t-before[0].t<.16)continue
  const still=[]
  for(let j=i;j<rows.length;j++){
   const f=rows[j],p=still.at(-1)||a
   if(f.t-a.t>2.4||f.t-p.t>.31||Math.abs(f.size/a.size-1)>.36||f.tilt>29||Math.abs(f.tilt-a.tilt)>19||
     f.wide>46||Math.hypot((f.hips.x-p.hips.x)*f.ratio,f.hips.y-p.hips.y)>.31*a.size||
     Math.hypot((f.hips.x-a.hips.x)*f.ratio,f.hips.y-a.hips.y)>1.08*a.size)break
   still.push(f)
  }
  const span=still.at(-1).t-a.t
  if(span<.95||still.length<6||still.filter(f=>f.reliable&&f.extension<26&&f.bend>148).length<4)continue
  const after=rows.slice(i+still.length).filter(f=>f.t-a.t<17&&f.size<.31&&(f.wide>80||f.tilt>52))
  if(after.length>=3&&after.at(-1).t-after[0].t>.62)continue
  const weight=1.38+span
  if(!best||weight>best.weight)best={t:a.t,...a.hips,weight,until:still.at(-1).t,floor:true}
 }
 for(const [i,a] of rows.entries()){
  if(a.t<start||a.t>Math.min(149,duration))continue
  const still=[]
  for(let j=i;j<rows.length;j++){
   const f=rows[j]
   if(f.t-a.t>2.8||f.t-(still.at(-1)?.t??a.t)>.4||Math.abs(f.size/a.size-1)>.31||
     Math.hypot((a.hips.x-f.hips.x)*a.ratio,a.hips.y-f.hips.y)>.34*a.size||
     Math.abs(a.tilt-f.tilt)>15||Math.abs(a.wide-f.wide)>24)break
   still.push(f)
  }
  const span=still.at(-1).t-a.t
  if(span<.62||still.length<4)continue
  const arms=still.filter(f=>f.wrist).map(f=>f.reach).sort((a,b)=>a-b)
  if(arms.length>=4&&arms.filter(v=>Math.abs(v-arms[Math.floor(arms.length/2)])>.51).length>arms.length*.28)continue
  const later=rows.slice(i+still.length,i+still.length+220).filter(f=>f.t-a.t<18&&f.size<.3&&(f.wide>88||f.tilt>55))
  if(later.length>=4&&later.at(-1).t-later[0].t>1.7)continue
  const before=rows.slice(Math.max(0,i-42),i).filter(f=>a.t-f.t<2.1)
  if(before.filter(f=>Math.abs(f.wide-a.wide)>27||Math.abs(f.tilt-a.tilt)>22||Math.abs(f.hips.x-a.hips.x)*a.ratio>.48*a.size||f.wrist&&a.wrist&&Math.abs(f.reach-a.reach)>.76).length<2)continue
  const weight=span+Math.min(a.t,115)*.009+(a.height>-.3?.35:0)
  const mark=still.find(f=>f.wrist)?.wrist||a.hips
  if(!best||weight>best.weight)best={t:a.t,x:mark.x,y:mark.y,weight,until:still.at(-1).t}
 }
 return best
}

// Follow a compact, contrasting feature (ball or end of a handle). The
// feature must separate from BOTH hands and descend to the ankle plane.
export function fallTracker(type){
 let paths=[],last=-1
 const events=[]
 return {events,read(gray,side,scale,hands,feet,body,f,map){
  if(f.t-last>.24||f.t<=last)paths=[]
  last=f.t
  if(scale<14){paths=[];return}
  // A blurred wrist can disappear briefly between valid detections.
  // Neither add a point nor infer a landing from an incomplete sample.
  if(hands.length!==2||!Number.isFinite(feet)){
   paths=paths.filter(path=>f.t-path.at(-1).t<=.14)
   return
  }
  const at=pixels(gray,side,side),next=[]
  const radii=type==='볼'?[.20]:type==='자동'?[.09,.20]:[.09]
  function spot(x,y,r){
   const gray0=at(x,y)
   if(!Number.isFinite(gray0))return
   let contrast=0,sign=0
   for(let i=0;i<48;i+=6){
    const [dx,dy]=directions[i]
    const inner=at(x+r*.48*dx,y+r*.48*dy)
    const outer=at(x+r*1.46*dx,y+r*1.46*dy)
    const delta=gray0-outer
    if(Math.abs(inner-gray0)<42&&Math.abs(delta)>27){contrast+=Math.min(100,Math.abs(delta));sign+=Math.sign(delta)}
   }
   if(Math.abs(sign)<6||contrast<290)return
   return {x,y,t:f.t,v:gray0,sign:Math.sign(sign),contrast,r,gap:Math.min(...hands.map(h=>distance(h,{x,y})))/scale}
  }
  // Keep observing after impact. A bounce, a missed frame or a ball
  // that returns directly to the hand cannot establish a terminal loss.
  function follow(p){
   const {sx:x,sy:y}=map(p),grounded=Math.abs(p.y+p.r-feet)<.28*scale
   return {t:f.t,x,y,size:f.size,ratio:f.ratio,r:p.r/scale*f.size,v:p.v,sign:p.sign,grounded,
    free:p.gap>.55&&body.every(b=>distance(b,p)>p.r+.1*scale),held:p.gap<.32}
  }
  const lastFall=events.at(-1),a=lastFall?.trail?.at(-1)
  if(a&&f.t-a.t<.25&&f.t-lastFall.t<5.4&&lastFall.trail.length<60&&Math.abs(f.size/a.size-1)<.28){
   const o=map({x:0,y:0}),b=map({x:side,y:side})
   const x0=(a.x-o.sx)*side/(b.sx-o.sx),y0=(a.y-o.sy)*side/(b.sy-o.sy)
   let match,rank=-Infinity
   for(let dy=-.65*scale;dy<.55*scale;dy+=2)for(let dx=-.68*scale;dx<.68*scale;dx+=2){
    const q=spot(x0+dx,y0+dy,a.r/a.size*scale)
    if(!q||q.sign!==a.sign||Math.abs(q.v-a.v)>34)continue
    const v=q.contrast-7*Math.abs(q.v-a.v)-10*Math.hypot(dx,dy)
    if(v>rank){match=q;rank=v}
   }
   if(match)lastFall.trail.push(follow(match))
  }
  for(const path of paths){
   const a=path.at(-1),dt=f.t-a.t
   if(f.t-path[0].t>.78||Math.abs(scale/a.scale-1)>.26||dt>.24)continue
   const prev=path.at(-2)
   const drift=prev?(a.x-prev.x)*dt/(a.t-prev.t):0
   let best,rank=-Infinity
   for(let y=a.y+2;y<=Math.min(feet+scale*.24,a.y+scale*dt*8);y+=2){
    for(let x=a.x+drift-scale*.34;x<=a.x+drift+scale*.34;x+=2){
     const b=spot(x,y,a.r)
     if(!b||b.sign!==a.sign||Math.abs(b.v-a.v)>43||b.gap<.27||body.some(p=>distance(b,p)<scale*.25))continue
     const score=b.contrast-12*Math.abs(b.v-a.v)-7*Math.abs(x-a.x-drift)
     if(score>rank){rank=score;best=b}
    }
   }
   if(!best)continue
   const p={...best,...map(best),scale},start=path[0]
   if(p.sy<=a.sy||Math.abs(p.sx-a.sx)*f.ratio>f.size*.85)continue
   if(path.length>=2&&p.t-start.t>=.18&&p.gap>.68&&p.sy-start.sy>.65*f.size&&
      p.y-start.y>.63*scale&&Math.abs(p.y+p.r-feet)<.32*scale){
    if(!events.length||f.t-events.at(-1).t>1.6)events.push({behind:!!start.behind,code:'dropPath',origin:{x:start.sx,y:start.sy},trail:[follow(p)],t:p.t,x:p.sx,y:p.sy,start:start.t,end:p.t,
     why:'손 옆의 물체가 양손에서 멀어지며 발 높이까지 내려왔습니다. 수구인지 확인하세요.'})
   }else if(p.y<feet)next.push([...path,p])
  }
  for(const hand of hands)for(const radius of radii){
   const r=Math.max(2,radius*scale)
   if(feet-hand.y<scale*.68)continue
   let best
   for(let i=0;i<48;i+=3)for(const k of [1,1.6]){
    const [dx,dy]=directions[i],p=spot(hand.x+dx*r*k,hand.y+dy*r*k,r)
    if(p&&(!best||p.contrast>best.contrast))best=p
   }
   if(best)next.push([{...best,...map(best),scale,behind:hand.behind}])
  }
  paths=next.slice(-12)
 }}
}

// A hoop that settles on the carpet projects to a narrow ellipse. Sample
// independent rim chords and arcs instead of treating a failed circle as a drop.
export function carpetRim(gray,w,h,unit){
 if(unit<14)return
 const at=pixels(gray,w,h),mask=new Uint8Array(gray.length)
 const d=Math.max(2,Math.round(unit*.096)),dy=d*w
 for(let y=d;y<h-d;y++)for(let x=d,i=y*w+x;x<w-d;x++,i++){
  const a=gray[i]
  if(ridge(gray[i-d],a,gray[i+d])>15||ridge(gray[i-dy],a,gray[i+dy])>15)mask[i]=1
 }
 const proposals=[]
 for(let y=2*d;y<h-2*d;y+=2){
  let last=-w
  for(let x=d;x<w-d;x++){
   if(!mask[y*w+x])continue
   const cx=Math.round((last+x)/2),rx=(x-last)*.5
   last=x
   if(rx<.61*unit||rx>1.6*unit||at(cx,y)<85)continue
   let top=y-1,base=y+1
   while(top>0&&y-top<rx*1.46&&!mask[top*w+cx])top--
   while(base<h-1&&base-y<rx*1.46&&!mask[base*w+cx])base++
   if(!mask[top*w+cx]||!mask[base*w+cx])continue
   const cy=(top+base)/2,ry=(base-top)/2
   if(ry<.21*rx||ry>.84*rx||Math.abs(cy-y)>.37*ry)continue
   proposals.push({cx,cy,rx,ry})
  }
 }
 let best
 // Fit a slanted ellipse, requiring visible edges in all four quadrants
 // and a clear, near-uniform interior. Reject stripes and dark clothing.
 const seen=[]
 for(const p of proposals.sort((a,b)=>b.rx-a.rx)){
  const {cx,cy,rx,ry}=p
  if(seen.some(q=>Math.abs(q.cx-cx)+Math.abs(q.cy-cy)<2.5&&Math.abs(q.rx-rx)<2.5))continue
  if(seen.push(p)>22)break
  const mid=at(cx,cy)
  if(directions.filter(([u,v])=>Math.abs(at(cx+rx*u*.56,cy+ry*v*.56)-mid)<23).length<43)continue
  for(const slope of [0,.12,-.12,.24,-.24]){
   let count=0,part=0,power=0
   for(const [index,[u,v]] of directions.entries()){
    const x=cx+u*rx,y=cy+v*ry+u*slope*rx
    let strength=0
    for(let offset=-2;offset<=2;offset++){
     const a=x+offset*u,b=y+offset*v
     const edge=ridge(at(a-d*u,b-d*v),at(a,b),at(a+d*u,b+d*v))
     if(edge>strength)strength=edge
    }
    if(strength>=14){part++;count++;power+=Math.min(strength,65)}
    if(index%12===11){
     if(part<5){count=0;break}
     part=0
    }
   }
   const score=power/70+count
   if(count>=32&&(!best||best.score<score))best={x:cx,y:cy,r:rx,ry,slope,count,score}
  }
 }
 return best
}

export function carpetSample(gray,side,scale,hands,body,f,project){
 const p=carpetRim(gray,side,side,scale)
 if(!p)return
 const distanceTo=q=>Math.hypot((q.x-p.x)/p.r,(q.y-p.y-p.slope*(q.x-p.x))/p.ry)
 const gap=Math.min(...hands.map(distanceTo))
 const centre=project(p),r=project({...p,y:p.y+p.r}).y-centre.y
 const free=hands.length===2&&gap>1.25&&body.length>=6&&body.every(q=>distanceTo(q)>1.08)
 return {t:f.t,...centre,r,ratio:f.ratio,aspect:p.ry/p.r,slope:p.slope,count:p.count,
  free,held:hands.some(q=>Math.abs(distanceTo(q)-1)<.23)}
}

// A terminal roll can drop a hoop edge-on, with no circular trace.
// Require a changing projection followed by a stable, separate ellipse
// through the held pose. A prop already lying there is not a release.
export function carpetLoss(rims,ending,duration){
 if(!ending?.floor||ending.weight<2.3||duration-ending.t<.82)return
 const t=ending.t,stop=Math.min(t+1.25,ending.until??t+1.25)
 const seen=rims.filter(p=>p.t>=t-.64&&p.t<=stop&&p.count>=37&&p.aspect<=.68)
 for(const p of seen){
  if(p.t>t+.26||!p.free)continue
  const same=q=>Math.abs(q.r/p.r-1)<.25&&Math.hypot((q.x-p.x)*p.ratio,q.y-p.y)<.92*p.r
  const d=Math.hypot((p.x-ending.x)*p.ratio,p.y-ending.y)/p.r
  if(d<1.24||d>3.8||rims.some(q=>q.t<t-.75&&q.t>t-2&&q.free&&same(q)))continue
  const trail=seen.filter(q=>q.t>=p.t&&same(q))
  const free=trail.filter(q=>q.free)
  if(trail.length<5||free.length<3||free.at(-1).t<t+.53||free.at(-1).t-p.t<.59||
     trail.some((q,i)=>q.held||i&&q.t-trail[i-1].t>.34)||
     trail.filter(q=>q.count>=40).length<(free.length>=6?3:4))continue
  const variation=k=>Math.max(...trail.map(q=>q[k]))-Math.min(...trail.map(q=>q[k]))
  if(variation('slope')<.12&&variation('aspect')<.09)continue
  const mark=free.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b)
  return {t:mark.t,start:p.t,end:trail.at(-1).t,x:mark.x,y:mark.y,radius:mark.r,code:'dropEnd',
   action:'마지막 수구 처리',metric:'분리된 후프 '+free.length+'프레임',
   why:'구르기 뒤 후프가 바닥에 따로 남았고 마지막 정지 자세까지 회수되지 않았습니다.'}
 }
}

// A late change of direction after an inversion can be followed by a
// corrective lunge under the hoop. Require a reach, a support change
// in body coordinates, a reversal of travel AND a sustained controlled
// catch. Neither ordinary running nor displacement on screen suffices.
export function hoopAdjustments(frames,rings){
 const out=[]
 const held=p=>p.count>=32&&p.gap<.21&&!p.free&&p.hands>0&&p.r>0&&p.ground<-.3
 const sole=(p,f)=>(p.x-f.hips.x)*f.ratio/f.size
 for(let j=0;j<rings.length;j++){
  const ring=rings[j]
  if(!held(ring)||out.some(e=>ring.t-e.t<1.8))continue
  const start=ring.t
  if(rings.slice(Math.max(0,j-18),j).some(p=>p.t>start-.94&&held(p)))continue
  const trail=rings.slice(j,j+6).filter(p=>p.t-start<.45&&held(p))
  if(trail.length<3||trail.at(-1).t-start<.175||trail.some((p,i)=>i&&
   (p.t-trail[i-1].t>.22||Math.abs(p.r/ring.r-1)>.22||
    Math.hypot((p.x-trail[i-1].x)*ring.ratio,p.y-trail[i-1].y)>ring.r*.83)))continue
  // Hand support is measured on the floor. A nearby split jump or
  // a shoulder-label swap cannot create an apparent flight.
  const hands=frames.filter(f=>f.t>=start-3.2&&f.t<start-1.05&&f.tilt>=140&&
   f.conf>=.36&&f.contacts?.some(p=>p.id===15||p.id===16))
  if(hands.length<2||!hands.some((p,i)=>i&&p.t-hands[i-1].t<=.23))continue
  const g=frames.filter(f=>f.t>hands.at(-1).t&&f.t<start+.23&&f.tilt<38&&f.conf>=.39)
  if(g.length<10||g.at(-1).t<start+.075||g.some((p,i)=>i&&
    (p.t-g[i-1].t>.27||Math.abs(p.size/g[i-1].size-1)>.42||
     Math.hypot((p.hips.x-g[i-1].hips.x)*p.ratio,p.hips.y-g[i-1].hips.y)>p.size*1.03)))continue
  const high=g.filter(f=>f.t>=start-.62&&f.t<start+.04&&f.wrist?.visibility>.4&&f.reach>.44)
  if(high.length<2||high.at(-1).t-high[0].t<.09||!high.some(f=>f.reach>.85))continue
  const peak=high.reduce((a,b)=>a.reach>b.reach?a:b)
  if(g.filter(f=>f.t>peak.t&&f.wrist&&f.reach<.34).length<2||
     !g.some(f=>f.t<high[0].t&&f.reach<-.4&&f.t>start-1.2))continue
  const run=g.filter(f=>f.anchor?.visibility>.41&&f.t>=peak.t-.85&&f.t<=peak.t+.025)
  if(run.length<5||run.some((p,i)=>i&&p.t-run[i-1].t>.215))continue
  const turn=run[0],dir=Math.sign(peak.hips.x-turn.hips.x)
  const offset=f=>(f.hips.x-turn.hips.x)*f.ratio*dir/turn.size
  if(offset(peak)<1.25||!g.some(p=>p.t<turn.t-.24&&p.t>turn.t-.92&&offset(p)>.42)||
    run.some((p,i)=>i&&offset(p)-offset(run[i-1])<-.22))continue
  const lunge=run.find(f=>{
   const feet=f.contacts?.filter(p=>p.id>=27).map(p=>sole(p,f)*dir)||[]
   return Math.min(...feet)<-.26&&Math.max(...feet)>1.03&&Math.max(...feet)-Math.min(...feet)>1.48
  })
  if(!lunge||!run.some(f=>f.t>lunge.t&&sole(f.anchor,f)*dir>.29)||
    !run.some(f=>f.t<=lunge.t&&sole(f.anchor,f)*dir<-.3))continue
  // Limit to the short adjustment case. Never infer a larger penalty
  // from camera distance, or credit a high throw without a visible apex.
  const switches=run.filter((p,i)=>i&&sole(p.anchor,p)*dir>.27&&sole(run[i-1].anchor,run[i-1])*dir<-.15)
  if(!switches.length||switches.length>2||offset(peak)>3.15)continue
  out.push({t:peak.t,start:turn.t,end:trail[0].t,x:peak.wrist.x,y:peak.wrist.y,
   code:'catch1',action:'후프 받기',metric:'이동 방향 전환 / 지지발 교체',
   why:'회전 뒤 이동 방향을 바꾸고 발을 길게 내디딘 직후 머리 위로 손을 뻗어 후프를 받았습니다.'})
 }
 return out
}

// Count actual support changes, not distance travelled by a panning camera.
function recoverySteps(frames,start,end){
 const rows=frames.filter(f=>f.t>=start-.08&&f.t<=end+.07&&f.conf>=.4)
 if(rows.length<3||rows[0].t>start+.21||rows.at(-1).t<end-.19)return
 let last,steps=0,first
 for(const f of rows){
  const foot=f.anchor
  if(!foot||foot.visibility<.4)continue
  const p={x:(foot.x-f.hips.x)*f.ratio/f.size,y:(foot.y-f.hips.y)/f.size,t:f.t}
  if(!last){first=last=p;continue}
  if(p.t-last.t>.38)return
  const advance=p.x-last.x
  if(Math.abs(advance)>.52&&Math.abs(advance)<1.6&&p.t-first.t>.12){
   steps++;first=p
  }
  last=p
 }
 if(!last||last.t<end-.26)return
 if(!steps){
  const a=rows[0]
  if(rows.some(b=>Math.hypot((b.hips.x-a.hips.x)*a.ratio,b.hips.y-a.hips.y)>a.size*.65))return
 }
 return steps
}
export function resolveLoss(e,tracks,frames,ending,duration,lines){
 if(!['dropLoose','dropPath'].includes(e.code))return
 const ring=e.code==='dropLoose'
 const trail=ring?tracks.filter(p=>p.r&&p.t>=e.t&&p.t<=e.t+5.4&&p.count>=31)
  .map(p=>({...p,grounded:Math.abs(p.ground)<.31,held:!p.free&&p.gap<.23&&p.inside===0,free:p.free&&p.clear})):e.trail||[]
 if(!trail.length||Math.abs(trail[0].t-e.t)>.04)return
 const connected=[]
 for(const p of trail){
  const q=connected.at(-1)
  if(q&&(p.t-q.t>.26||Math.abs(p.r/q.r-1)>.27||
    Math.hypot((p.x-q.x)*p.ratio,p.y-q.y)>1.08*p.size))break
  connected.push(p)
 }
 const free=[]
 for(const p of connected){
  if(!p.grounded||!p.free)break
  free.push(p)
 }
 if(free.length>=2&&lines.some(a=>a.lineSubject==='gear'&&a.t>=e.t-.12&&a.t<=free.at(-1).t+.1)){
  return {...e,code:'dropOut',why:'손을 벗어난 수구가 경계선 밖 바닥에 닿았습니다.'}
 }
 if(finishLoss(e,tracks,ending,duration))return {...e,code:'dropEnd',why:'후프가 손에서 벗어나 마지막 자세까지 바닥에 남았습니다.'}
 if(free.length<3||free.at(-1).t-e.t<.21)return
 const end=ending?.weight>=2.3?ending.t:undefined
 if(!ring&&free.length>=6&&e.t>=end-1.55&&e.t<=end+.2&&free.at(-1).t>=end+.76&&
    free.every(p=>Math.hypot((p.x-e.x)*p.ratio,p.y-e.y)<.4*p.size))
  return {...e,code:'dropEnd',why:'손에서 떨어진 수구가 마지막 정지 자세까지 바닥에 남았습니다.'}
 const held=connected.slice(free.length).filter(p=>p.held)
 if(held.length<2||held[1].t-held[0].t>.23||held[1].t>(end??duration)+.12||
   !held.some(p=>!p.grounded&&p.y<free.at(-1).y-.23*p.size))return
 const steps=recoverySteps(frames,e.start??e.t,held[0].t)
 if(steps==null)return
 return {...e,code:steps>=3?'drop2':steps?'drop1':'drop0',end:held[0].t,
  why:'수구가 바닥에 떨어진 뒤 '+(steps?steps+'걸음 이동해':'제자리에서')+' 다시 잡았습니다.'}
}

// An approaching hoop must actually rebound or slip away and be caught
// again. Two hands, a pass through the rim or a single overlap is not proof.
export function terminalCatch(tracks,ending){
 if(!(ending?.weight>=2.3))return
 const rows=tracks.filter(p=>p.t>=ending.t-2.2&&p.t<=ending.t+.21&&p.r&&p.count>=32&&
  p.hands!=null&&p.ground<-.38)
 for(let i=2;i<rows.length-3;i++){
  const a=rows[i-2],b=rows[i-1],c=rows[i],d=rows[i+1],e=rows[i+2],f=rows[i+3]
  if(c.t>ending.t||!a.free||!b.free||a.inside||b.inside||b.y<=a.y+.1*c.r||c.y<=b.y+.09*c.r||
     c.by-a.by<.28||!e.hands||!f.hands||e.free||f.free||f.t-e.t<.07)continue
  if([a,b,c,d,e,f].some((p,j,r)=>Math.abs(p.r/c.r-1)>.18||j&&(p.t-r[j-1].t>.22||
   Math.hypot((p.x-r[j-1].x)*c.ratio,p.y-r[j-1].y)>1.11*c.r)))continue
  const body=c.inMask===1&&c.inside>=2&&!c.hands&&d.by<c.by-.25&&d.y<c.y-.13*c.r&&
   !d.inMask&&!e.inside&&!f.inside
  const help=[1,2].includes(c.hands)&&!c.inside&&d.free&&d.gap>.54&&d.by>c.by+.26&&
   e.hands===3&&f.hands===3&&!e.inside&&!f.inside
  if(body||help)return {t:c.t,start:a.t,end:f.t,x:c.x,y:c.y,radius:c.r,code:body?'catchBody':'catchHelp',
   why:body?'내려오던 후프가 몸통에서 튕긴 뒤 손에 잡혔습니다.':'한 손에서 미끄러진 후프를 양손으로 다시 잡았습니다.'}
 }
}
// An old rim on the floor and a different, controlled ring must be seen
// at the same time, repeatedly. Never infer replacement from a tracking gap.
export function replacementAfterLoss(loss,rims,tracks,ending){
 if(loss.code!=='dropLoose'||!(ending?.weight>=2.3))return
 const ground=rims.filter(p=>p.free&&p.count>=39&&p.t>=loss.t&&p.t<=ending.t&&
  Math.abs(p.r/loss.radius-1)<.32&&Math.hypot((p.x-loss.x)*p.ratio,p.y-loss.y)<1.3*p.r)
 const paired=[]
 for(const p of ground){
  const q=tracks.find(q=>q.r&&q.count>=33&&Math.abs(q.t-p.t)<.05&&q.gap<.18&&!q.free&&
   q.ground<-.55&&Math.abs(q.r/p.r-1)<.27&&Math.hypot((p.x-q.x)*p.ratio,p.y-q.y)>2.6*p.r)
  if(q)paired.push({p,q})
 }
 if(paired.length<4||paired.at(-1).p.t-paired[0].p.t<.39||paired[0].p.t-loss.t>1.65||
   paired.some(({p},i)=>i&&p.t-paired[i-1].p.t>.26))return
 const a=paired[0].q,b=paired.at(-1).q
 if(Math.hypot((a.bx-b.bx),(a.by-b.by))<.47)return
 return {...loss,end:b.t,code:'dropSpare',why:'떨어진 후프가 바닥에 남아 있는 동안 다른 후프를 사용한 모습이 이어집니다.'}
}

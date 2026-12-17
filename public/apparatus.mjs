// Local geometric evidence for review only. No score depends on this module.
const directions=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)])
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function pixels(gray,w,h){
 return (x,y)=>x>=0&&x<w-1&&y>=0&&y<h-1?gray[Math.round(x)+w*Math.round(y)]:NaN
}
// A narrow rim must stand out against the background on BOTH sides.
function ridge(a,b,c){
 return (a-b)*(c-b)>0?Math.min(Math.abs(a-b),Math.abs(c-b)):0
}
export function hoop(gray,w,h,size,hands){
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
  let max=Math.max(6,r*.29),winner=-1
  for(let i=0;i<cells.length;i++)if(cells[i]>max){winner=i;max=cells[i]}
  if(winner<0)continue
  const x=3*(winner%cols)+1,y=3*Math.floor(winner/cols)+1
  if(!hands.some(p=>distance({x,y},p)<r+size*1.65))continue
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
  }
  if(count<28||Math.min(...sections)<4)continue
  const score=count+contrast/160+Math.min(12,max/r*4)
  if(!best||score>best.score)best={x,y,r,score,count}
 }
 return best
}
export function club(gray,w,h,size,hands){
 if(size<13)return
 const at=pixels(gray,w,h)
 let best
 for(const hand of hands){
  if(!hand.elbow)continue
  const ux=hand.elbow.x-hand.x,uy=hand.elbow.y-hand.y
  for(const [dx,dy] of directions){
   if(ux*dx+uy*dy>Math.hypot(ux,uy)*.48)continue
   for(const shift of [0,-1.5,1.5,-3,3]){
    const width=Math.max(2.5,.073*size)
    let count=0,score=0,sign=0
    for(let i=0;i<14;i++){
     const d=size*(.16+.046*i),x=hand.x+d*dx-dy*shift,y=hand.y+d*dy+dx*shift
     const l=at(x-width*dy,y+width*dx),r=at(x+width*dy,y-width*dx),v=at(x,y)
     const amount=ridge(l,v,r)
     if(amount>14){count++;score+=Math.min(amount,80);sign+=Math.sign(v-l)}
    }
    if(count<9||Math.abs(sign)<8||score<345)continue
    if(!best||score>best.score)best={x:hand.x+size*.6*dx,y:hand.y+size*.6*dy,dx,dy,score,hand:hand.index}
   }
  }
 }
 return best
}
export function overlapsHead(center,r,head,shoulders,hips){
 if(head&&distance(head,center)<r*.84)return true
 const projected={x:shoulders.x+.38*(shoulders.x-hips.x),y:shoulders.y+.38*(shoulders.y-hips.y)}
 return distance(projected,center)<r*.8
}
export function equipment(type){
 const falling=type==='후프'?null:fallTracker(type)
 const canvas=document.createElement('canvas'),side=240
 canvas.width=canvas.height=side
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),gray=new Uint8Array(side*side)
 const tracks=[]
 let last=-1,lastRing=-1
 return {
  tracks,falls:falling?.events||[],
  read(src,f,joints){
   if(!f||!joints||f.t-last<(type==='후프' ? .145 : .09)||f.conf<.36)return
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
   if(falling){
    const feet=((f.anchor?.y??f.feet)*src.height-y0)*side/span
    const body=joints.filter((p,i)=>p&&i!==4&&i!==5).map(point)
    falling.read(gray,side,size*side/span,hands,feet,body,f,p=>({sx:(x0+p.x*span/side)/src.width,sy:(y0+p.y*span/side)/src.height}))
    if(!['곤봉','자동'].includes(type))return
   }
   let p
   if(type!=='곤봉'&&f.t-lastRing>=.145){
    lastRing=f.t
    p=hoop(gray,side,side,size*side/span,hands)
    if(type==='자동'&&p?.count<35)p=null
   }
   if(!p&&type!=='후프'){
    p=club(gray,side,side,size*side/span,hands)
    if(type==='자동'&&p?.score<500)return
   }
   if(!p)return
   if(p.r){
    const shoulders=point([f.shoulders.x,f.shoulders.y]),hips=point([f.hips.x,f.hips.y])
    if(overlapsHead(p,p.r,f.head&&point([f.head.x,f.head.y]),shoulders,hips))return
    // Retain an observed rim after release. An absent rim is never a loss.
    const gap=Math.min(...hands.map(hand=>Math.abs(distance(p,hand)-p.r)))/p.r
    const last=tracks.findLast(v=>v.r)
    if(gap>.64&&(!last||f.t-last.t>.44||p.count<32))return
    p.gap=gap
    p.free=hands.length===2&&gap>.52
    const ankle=f.anchor?.y??f.feet
    if(Number.isFinite(ankle))p.ground=(y0+(p.y+p.r)*span/side-ankle*src.height)/size
   }
   const x=(x0+p.x*span/side)/src.width,y=(y0+p.y*span/side)/src.height
   if(x<0||x>1||y<0||y>1)return
   const inside=p.r?[0,1,6,7,8,9,10,11].filter(i=>joints[i]&&distance(point(joints[i]),p)<.91*p.r).length:0
   tracks.push({...p,inside,x,y,bx:(x-f.hips.x)*f.ratio/f.size,by:(y-f.hips.y)/f.size,r:p.r?span*p.r/side/src.height:0,t:f.t,size:f.size,ratio:f.ratio})
  },
  events(){
   if(type!=='자동')return equipmentEvents(tracks)
   const rings=equipmentEvents(tracks.filter(a=>a.r))
   if(rings.length>=2||rings.some(e=>e.code.endsWith('Review')||e.code==='dropLoose'))return rings
   const shafts=equipmentEvents(tracks.filter(a=>!a.r))
   return shafts.length>=3||shafts.some(e=>e.code==='circleReview')?shafts:rings
  }
 }
}
export function equipmentEvents(tracks){
 const out=[]
 for(const [index,p] of tracks.entries()){
  const trace=[]
  for(let i=index-1;i>=0;i--){
   const q=tracks[i],dt=p.t-q.t
   if(dt>.68)break
   if(dt<.055||!!p.r!==!!q.r||Math.abs(p.size/q.size-1)>.4)continue
   const d=Math.hypot((p.x-q.x)*p.ratio,p.y-q.y)/p.size
   if(d>2.4||d<.085)continue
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
   const loose=linked&&a.gap<.31&&a.ground<-.58&&b.free&&p.free&&b.inside===0&&
    b.y>a.y+.22*p.r&&p.y>b.y+.1*p.r&&p.by-a.by>.5&&p.gap>=b.gap-.1
   if(roll||loose){
    const event={t:p.t,start:a.t,end:p.t,x:p.x,y:p.y,radius:p.r,score:p.score,code:loose?'dropLoose':'floorRollReview'}
    const prev=out.at(-1)
    if(!prev||p.t-prev.t>1.25)out.push(event)
    else if(loose||prev.code==='hoopTrace')out[out.length-1]=event
    continue
   }
  }
  if(p.r&&p.gap>.64)continue
  if(!p.r&&!trace.some(a=>a.dx*p.dx+a.dy*p.dy<.85))continue
  const e={t:p.t,x:p.x,y:p.y,code:p.r?'hoopTrace':'clubTrace',why:p.r?'이동하는 원형 윤곽을 확인하세요.':'손목 근처에서 가느다란 물체의 방향이 바뀌었습니다.',radius:p.r,score:p.score}
  if(p.r&&trace.some(a=>Math.hypot(a.bx-p.bx,a.by-p.by)>.4&&
    (a.inside===0&&p.inside>=2||a.inside>=2&&p.inside===0))){
   e.code='passReview';e.why='후프 안쪽에 보이는 관절이 바뀌었습니다. 실제 통과와 기준 두 가지를 확인하세요.'
  }else if(!p.r&&trace.length>=2){
   // Include intermediate shaft angles. Reject a switch to the other hand,
   // back-and-forth shakes and a single flipped direction.
   const path=[...trace,p]
   let angle=0,steps=0
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    const arc=Math.atan2(b.dy*a.dx-b.dx*a.dy,b.dx*a.dx+b.dy*a.dy)
    if(b.t-a.t>.36||Math.abs(arc)>2.65){angle=0;steps=0;continue}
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
 const rows=frames.filter(f=>f?.conf>=.28&&f.hips&&f.shoulders&&Number.isFinite(f.wide))
 if(rows.length<6)return
 const start=duration<70?Math.max(0,duration-6):Math.max(55,Math.min(75,duration-8))
 let best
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
  if(!best||weight>best.weight)best={t:a.t,x:mark.x,y:mark.y,weight}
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
  if(hands.length!==2||!Number.isFinite(feet)||scale<14){paths=[];return}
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
    if(!events.length||f.t-events.at(-1).t>1.6)events.push({code:'dropPath',t:p.t,x:p.sx,y:p.sy,start:start.t,end:p.t,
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
   if(best)next.push([{...best,...map(best),scale}])
  }
  paths=next.slice(-12)
 }}
}

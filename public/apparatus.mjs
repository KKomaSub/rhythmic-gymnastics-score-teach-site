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
 if(!['후프','곤봉','자동'].includes(type))return
 const canvas=document.createElement('canvas'),side=240
 canvas.width=canvas.height=side
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),gray=new Uint8Array(side*side)
 const tracks=[]
 let last=-1,lastRing=-1
 return {
  tracks,
  read(src,f,joints){
   if(!f||f.t-last<(type==='후프' ? .145 : .09)||f.conf<.36)return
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
    if(!hands.some(hand=>Math.abs(distance(p,hand)-p.r)<p.r*.64))return
   }
   const x=(x0+p.x*span/side)/src.width,y=(y0+p.y*span/side)/src.height
   if(x<0||x>1||y<0||y>1)return
   const inside=p.r?[0,1,6,7,8,9,10,11].filter(i=>joints[i]&&distance(point(joints[i]),p)<.91*p.r).length:0
   tracks.push({...p,inside,x,y,bx:(x-f.hips.x)*f.ratio/f.size,by:(y-f.hips.y)/f.size,r:p.r?span*p.r/side/src.height:0,t:f.t,size:f.size,ratio:f.ratio})
  },
  events(){
   if(type!=='자동')return equipmentEvents(tracks)
   const rings=equipmentEvents(tracks.filter(a=>a.r))
   if(rings.length>=2||rings.some(e=>e.code==='passReview'))return rings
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
  if(!last||p.t-last.t>(review&&prev?1.35:2.4))out.push(e)
  else if(review&&!prev||review===prev&&e.score>last.score)out[out.length-1]=e
 }
 return out
}

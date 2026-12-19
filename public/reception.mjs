// A broadcast may switch from the apex to a close view of the floor.
// Reacquire the gymnast in that view independently of the pose model.
// Retain normalised silhouettes and compact colour observations, never pixels.
const bound=(n,l,h)=>Number.isFinite(n)&&n>=l&&n<=h
const max=a=>Math.max(0,...a)
export function floorOutline(buf,w,h,t){
 if(w<160||h<144||w>480||h>480||buf?.length!==w*h*4)return
 const dark=(x,y)=>{
  const j=4*(y*w+x)
  return buf[j]+buf[j+1]+buf[j+2]<494||Math.max(buf[j],buf[j+1],buf[j+2])-Math.min(buf[j],buf[j+1],buf[j+2])>65
 }
 const l=Math.round(w*.12),r=w-l
 let top=Math.round(h*.92),clear=0
 for(;top>h*.35;top--){
  let n=0
  for(let x=l;x<r;x+=3)if(dark(x,top))n++
  if(n>(r-l)*.145)break
  clear++
 }
 if(clear<h*.118)return
 const ceil=top+2,bottom=Math.round(h*.96)
 let left,right,weight=0,run=0,start,last
 const a=[],b=[]
 for(let x=l;x<=r;x++){
  let hits=0
  for(let y=ceil;y<bottom;y++)if(dark(x,y)){
   if(!hits++)a[x]=y
   b[x]=y
  }
  if(hits>=3){
   if(!run)start=x
   run+=hits;last=x
  }
  if(run&&(x-last>h*.027||x===r)){
   if(run>weight){weight=run;left=start;right=last}
   run=0
  }
 }
 const width=right-left+1
 if(!weight||width<h*.16||width>h*.7||left===l||right===r)return
 const y=max(b.slice(left,right+1).filter(Number.isFinite)),slices=[],dots=[]
 for(let j=0;j<16;j++){
  let height=0
  for(let x=left+Math.round(width*j/16);x<left+Math.round(width*(j+1)/16);x++){
   if(a[x]==null)continue
   height=Math.max(height,y-a[x])
  }
  slices.push(Math.round(100*height/width))
 }
 if(max(slices)<14||max(slices)>96||weight<width*width*.063)return
 // Connected chromatic patches must be compact, with a measurable
 // interior. The hue is compared with the in-hand track at replay.
 const low=Math.max(1,Math.floor(y-.93*width)),high=Math.min(h-1,y+2)
 const mask=new Int8Array((high-low+1)*width)
 for(let k=0;k<mask.length;k++){
  const i=4*((low+Math.floor(k/width))*w+left+k%width)
  const R=buf[i],G=buf[i+1],B=buf[i+2]
  const u=R-(G+B)/2,v=.866*(G-B)
  if(u*u+v*v>=68**2&&Math.max(R,G,B)>=98)mask[k]=1+(Math.round(Math.atan2(v,u)*12/Math.PI)+24)%24
 }
 for(let k=0;k<mask.length;k++){
  if(!mask[k])continue
  const q=[k],hue=mask[k]
  mask[k]=0
  let x0=width,x1=0,y0=high,y1=0
  for(let i=0;i<q.length;i++){
   const m=q[i],x=m%width,v=low+Math.floor(m/width)
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(v,y0);y1=Math.max(v,y1)
   for(const j of [m-width,m+width,x?m-1:-1,x<width-1?m+1:-1]){
    if(!mask[j])continue
    const diff=Math.abs(mask[j]-hue)
    if(diff>1&&diff<23)continue
    mask[j]=0;q.push(j)
   }
  }
  const dx=x1-x0+1,dy=y1-y0+1
  if(q.length<8||q.length<width*width*.0013||q.length<.32*dx*dy||
     dx>.24*width||dy>.3*width||dx<dy*.32||dy<dx*.33)continue
  dots.push([Math.round(50*(x0+x1)/width),Math.round(50*(2*y-y0-y1)/width),hue-1,q.length])
 }
 return {t,x:left/w,y:y/h,width:width/h,slices,dots:dots.sort((a,b)=>b[3]-a[3]).slice(0,8)}
}
export function validOutlines(v,duration){
 return Array.isArray(v)&&v.length<=3000&&v.every((p,i)=>p&&bound(p.t,0,duration)&&
  Math.abs(p.t*20-Math.round(p.t*20))<.001&&(!i||p.t-v[i-1].t>.048)&&bound(p.x,0,1)&&
  bound(p.y,0,1)&&bound(p.width,.15,.71)&&Array.isArray(p.slices)&&p.slices.length===16&&
  p.slices.every(u=>Number.isInteger(u)&&bound(u,0,96))&&Array.isArray(p.dots)&&p.dots.length<=8&&
  p.dots.every(d=>Array.isArray(d)&&d.length===4&&d.every(Number.isInteger)&&
   bound(d[0],0,100)&&bound(d[1],-6,100)&&bound(d[2],0,23)&&bound(d[3],8,15000)))
}

// A descending high arc must reach an independently observed leg trap.
// Look for a raised lower leg, its closure on the apparatus, and a
// sustained colour match under the calf. Never bridge the edit by
// extrapolating a wrist location. A later side view must confirm which
// end of the silhouette contains the shoulders, arms and hips.
const ordered=(a,b)=>q=>q.t>=a-1e-6&&q.t<=b+1e-6
const length=g=>g.at(-1).t-g[0].t
const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
export function trappedBall(data,paths,colour,tracks,events){
 const outlines=data.objectView?.outlines
 if(!outlines?.length||colour==null||data.type!=='볼'||data.cycle==='2022')return []
 const result=[],ratio=data.w/data.h
 for(const {g,peak,height,k} of paths){
  const z=g.at(-1)
  if(g.length<21||length(g)<1.15||z.t-peak<.45||peak-g[0].t<.36||
     g.at(-4).y>=z.y-.045||g.slice(-4).some((q,i,a)=>i&&(q.t-a[i-1].t>.095||q.y<a[i-1].y)))continue
  const near=data.frames.filter(ordered(z.t-.32,z.t+.03)).filter(p=>p.conf>=.23&&!p.anchor&&p.tilt>29&&p.tilt<113)
  if(near.length<2||z.t-near.at(-1).t>.135)continue
  const s=median(near.map(p=>p.size)),f=near.at(-1)
  if(f.hips.y-height<9*s||Math.abs(f.hips.x-z.x)*ratio>1.9*s||z.y>=f.hips.y||
     !near.some(p=>p.tilt>=43)||!k)continue
  const when=peak+Math.sqrt((f.hips.y-height)/k)
  if(!bound(when-z.t,.04,.41))continue
  if(events.some(e=>(e.code==='risk'||e.code.startsWith('drop')&&!['dropPath','dropReview'].includes(e.code)||
      ['catch2','catch3','fall','support'].includes(e.code))&&(e.end??e.t)>=g[0].t&&(e.start??e.t)<=when+.42))continue
  const band=outlines.filter(ordered(z.t-.03,when+.65))
  for(const sign of [-1,1]){
   const set=band.map(q=>{
    const p=sign===1?q.slices:q.slices.slice().reverse()
    const dots=q.dots.filter(([u,v,h])=>bound(sign===1?u:100-u,4,34)&&bound(v,8,38)&&
     (Math.abs(h-colour)<=1||Math.abs(h-colour)===23))
    const disk=dots.length?{x:q.x+dots[0][0]*q.width/100/ratio,y:q.y-dots[0][1]*q.width/100}:null
    return {...q,disk,heel:max(p.slice(0,4)),thigh:max(p.slice(4,7)),
     trunk:max(p.slice(7,14)),far:max(p.slice(13)),centre:q.x+q.width/(2*ratio)}
   })
   const start=set.findIndex(p=>p.disk&&Math.abs(p.t-when)<.126)
   if(start<2)continue
   const lock=set[start]
   const raised=set.slice(Math.max(0,start-4),start).filter(p=>p.heel>55&&p.heel-p.thigh>=19&&p.trunk>=36)
   if(raised.length<2||lock.t-raised.at(-1).t>.16||raised[0].heel-lock.heel<17||
     lock.trunk<38||lock.heel-lock.thigh>15||Math.abs(lock.centre-.5)*ratio>.5)continue
   const hold=[]
   for(const q of set.slice(start)){
    if(!q.disk||q.t-lock.t>.46||q.heel>56||
       hold.length&&(q.t-hold.at(-1).t>.079||Math.hypot((q.disk.x-hold.at(-1).disk.x)*ratio,q.disk.y-hold.at(-1).disk.y)>.16*lock.width))break
    hold.push(q)
   }
   if(hold.length<6||length(hold)<.245||hold.filter(q=>q.far<32).length<3)continue
   const whole=set.slice(start-2,start+hold.length)
   if(whole.some((q,j)=>Math.abs(q.y-lock.y)>.16*lock.width||Math.abs(q.centre-lock.centre)*ratio>.2*lock.width||
      Math.abs(q.width/lock.width-1)>.44||j&&q.t-whole[j-1].t>.079))continue
   const after=data.frames.filter(ordered(lock.t+.12,lock.t+.8)).filter(p=>!p.anchor&&p.conf>.25&&
    p.tilt>=62&&p.tilt<=120&&p.size>.18*lock.width&&p.size<.56*lock.width&&
    (p.shoulders.x-p.hips.x)*sign*ratio>.58*p.size&&Math.abs(p.hips.y-lock.y)<1.36*p.size&&
    (p.hips.x-lock.disk.x)*sign*ratio>0&&Math.abs(p.hips.x-lock.disk.x)*ratio<1.75*p.size)
   if(after.length<3||!after.some(p=>p.wrists?.some(w=>(w.x-p.hips.x)*sign*ratio>1.26*p.size)))continue
   if(data.frames.some(p=>Math.abs(p.t-lock.t)<.126&&p.size>.18*lock.width&&
     p.wrists?.some(w=>Math.hypot((w.x-lock.disk.x)*ratio,w.y-lock.disk.y)<.7*p.size)))continue
   const matching=tracks.filter(ordered(lock.t+.08,lock.t+.71)).filter(p=>Math.abs(p.f.tilt-90)<=29&&
    p.u*sign< -7&&p.u*sign> -39&&Math.abs(p.v)<12&&p.quality>=65)
   if(matching.length<3||!matching.some(p=>p.t<=hold.at(-1).t+.12)||
     matching.some(p=>p.hands.some(w=>Math.hypot(w.u-p.u,w.v-p.v)<15)))continue
   result.push({code:'daCatch',t:lock.t,start:lock.t,end:hold.at(-1).t,...lock.disk,
    samples:g.length+whole.length,criteria:['withoutHands','outsideVisualField'],
    metric:'높은 던지기 '+g.length+'장 / 다리 뒤로 받기 '+hold.length+'장',
    why:'볼이 하강한 뒤 올린 종아리가 접히며 뒤쪽 다리 사이에서 같은 색 볼이 유지됐습니다. 몸통과 팔 방향을 다시 확인했습니다. 화면 전환 사이의 손 접촉과 볼 위치를 검토하세요.'})
   break
  }
 }
 return result
}

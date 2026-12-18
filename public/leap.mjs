// Fast jumps can disappear between two samples with planted feet. The
// gap schedules a closer look, never a score by itself.
export function splitWindows(frames,h){
 const feet=frames.filter(f=>f.anchor&&f.conf>=.38&&f.tilt<53&&f.size*h>=16)
 const times=new Map()
 for(let i=1;i<feet.length;i++){
  const a=feet[i-1],b=feet[i],dt=b.t-a.t
  if(dt<.28||dt>.81||Math.abs(a.size/b.size-1)>.5||
    Math.abs(a.anchor.y-b.anchor.y)>.72*a.size||
    Math.abs(a.hips.x-b.hips.x)*a.ratio>2.75*a.size)continue
  const arc=frames.filter(f=>f.t>=a.t-.1&&f.t<=b.t+.1)
  if(arc.some(f=>f.tilt>62)||!arc.some(f=>f.wide>=54||
     f.hips.y<Math.min(a.hips.y,b.hips.y)-.22*a.size||dt>=.48&&Math.abs(a.hips.x-b.hips.x)*a.ratio>.5*a.size))continue
  for(let k=Math.ceil(a.t*30)+1;k<b.t*30-1;k++){
   if(times.size>=240)break
   times.set(k/30,{a,b})
  }
 }
 return times
}

const rays=Array.from({length:35},(_,i)=>{
 const angle=(i-17)*3,rad=angle*Math.PI/180
 return {angle,x:Math.cos(rad),y:-Math.sin(rad)}
})
export function splitReader(w,h){
 const limb=new Uint8Array(w*h)
 return (buf,t,{a,b})=>{
  const s=(a.size+b.size)*h/2,dt=(t-a.t)/(b.t-a.t)
  const cx=(a.hips.x*(1-dt)+b.hips.x*dt)*w,cy=(a.hips.y*(1-dt)+b.hips.y*dt)*h
  if(s>h*.23||cx<s*1.55||w-cx<s*1.55)return
  const left=Math.max(0,Math.floor(cx-s*3.35)),right=Math.min(w-1,Math.ceil(cx+s*3.35))
  const top=Math.max(0,Math.floor(cy-3.7*s)),bottom=Math.min(h-1,Math.ceil(cy+2.1*s))
  let band=0
  for(let y=top;y<=bottom;y++){
   let row=0
   for(let x=left;x<=right;x++){
    const p=y*w+x,k=p*4,r=buf[k],g=buf[k+1],u=buf[k+2],high=Math.max(r,g,u),range=high-Math.min(r,g,u)
    // Suppress white carpet and vivid ribbon, then check the actual
    // contrast on both sides of each putative leg below.
    limb[p]=+(r>65&&g>37&&g<202&&r-g>=6&&r-g<=86&&g-u>=-6&&g-u<70&&range<=118)
    if(high>118&&range>89&&y<cy+s*.9)row++
   }
   if(row>=2&&row<s*.62)band++
  }
  const at=(x,y)=>x<left||x>right||y<top||y>bottom?0:limb[Math.round(y)*w+Math.round(x)]
  const branches=(x,y,dir)=>{
   const slopes=[]
   for(const ray of rays){
    const vx=dir*ray.x,vy=ray.y
    let n=0,outer=0,edges=0,thick=0
    for(let j=0;j<20;j++){
     const d=(.38+.098*j)*s,xx=x+vx*d,yy=y+vy*d
     if(!at(xx,yy))continue
     n++
     if(j>=12)outer++
     const off=.29*s
     if(!at(xx-vy*off,yy+vx*off)&&!at(xx+vy*off,yy-vx*off))edges++
     if(at(xx-vy*.072*s,yy+vx*.072*s)&&at(xx+vy*.072*s,yy-vx*.072*s))thick++
    }
    if(n>=13&&outer>=3&&thick>=5&&edges>=5)slopes.push({a:ray.angle,n,edges,thick,outer,
     weight:n+.48*edges+.43*thick+.58*outer})
   }
   return slopes.sort((a,b)=>b.weight-a.weight)[0]
  }
  let best
  for(let yy=-1.28;yy<=.04;yy+=.08)for(let xx=-.55;xx<.56;xx+=.1){
   const x=cx+xx*s,y=cy+yy*s
   const l=branches(x,y,-1)
   if(!l)continue
   const r=branches(x,y,1)
   if(!r)continue
   const weight=l.weight+r.weight-Math.abs(xx)*3
   if(best&&best.weight>=weight)continue
   best={t,x:x/w,y:y/h,left:l.a,right:r.a,n:l.n+r.n,edges:l.edges+r.edges,
    thick:l.thick+r.thick,ends:l.outer+r.outer,band,weight}
  }
  if(!best)return
  // The entire expected landing strip must have a visible gap. A
  // stationary split in front of a bright sign still has a planted foot.
  let gap=h
  const floor=(a.anchor.y*(1-dt)+b.anchor.y*dt)*h
  for(let x=Math.floor(cx-1.63*s);x<=cx+1.63*s;x++){
   let light=0
   for(let y=Math.floor(floor-.66*s);y<=floor+.085*s;y++){
    if(y<0||y>=h||x<0||x>=w)continue
    const k=4*(y*w+x),r=buf[k],g=buf[k+1],z=buf[k+2]
    if(r+g+z>438&&Math.max(r,g,z)-Math.min(r,g,z)<92)light++
   }
   gap=Math.min(gap,light)
  }
  best.gap=gap
  delete best.weight
  return best
 }
}

export function validAirLegs(rows,duration){
 const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
 return Array.isArray(rows)&&rows.length<=240&&rows.every((p,i)=>p&&
  [p.t,p.x,p.y].every(Number.isFinite)&&p.t>=0&&p.t<=duration&&(!i||p.t-rows[i-1].t>.031)&&
  p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&[p.left,p.right].every(v=>integer(v,-51,51)&&v%3===0)&&
  integer(p.n,26,40)&&integer(p.edges,10,p.n)&&integer(p.ends,6,16)&&integer(p.thick,10,p.n)&&integer(p.band,0,480)&&integer(p.gap,0,480))
}

// Count a single apex between take-off and return. Other parts of this
// routine can refine a split already seen with reliable joints.
export function ribbonLeaps(data,events){
 const {airLegs,frames,ribbon,w,h}=data
 if(!airLegs?.length||!ribbon?.length||!(w>0&&h>0))return []
 const height=Math.round(h*Math.min(1,480/Math.max(w,h)))
 const windows=splitWindows(frames,height),out=[]
 for(const [i,p] of airLegs.entries()){
  const entry=windows.get(Math.round(p.t*30)/30)
  if(!entry)continue
  const {a,b}=entry,dt=b.t-a.t,s=(a.size+b.size)/2
  if(dt<.37||Math.abs(a.hips.x-b.hips.x)*a.ratio<.3*s||
     Math.min(a.anchor.y,b.anchor.y)-p.y<1.88*s||
     events.concat(out).some(e=>e.t>=a.t-.14&&e.t<=b.t+.14&&
      (['split','splitSmall','splitMedium','splitLarge','stag','risk','fall','support','step','leapArch'].includes(e.code)||
       e.code.startsWith('drop'))))continue
  const good=q=>q.n>=33&&q.edges>=20&&q.thick>=21&&q.ends>=10&&q.gap>=Math.max(3,.096*s*height)&&q.band>=1.3*s*height
  const opening=q=>q.left+q.right+180
  if(!good(p)||opening(p)<180||opening(p)>219)continue
  const next=q=>q&&Math.abs(q.t-p.t)<.073&&q.t>a.t&&q.t<b.t&&good(q)&&
   Math.hypot((q.x-p.x)*a.ratio,q.y-p.y)<.48*s&&
   Math.abs(q.left-p.left)<=30&&Math.abs(q.right-p.right)<=30
  const prior=airLegs[i-1],later=airLegs[i+1]
  const sweep=next(prior)&&opening(prior)>=145&&opening(prior)<180&&
   next(later)&&opening(later)>opening(p)&&opening(later)<=246
  if(!sweep&&![prior,later].some(q=>next(q)&&opening(q)>=170&&Math.abs(opening(q)-opening(p))<=24))continue
  const held=ribbon.filter(f=>f.gap<1.18&&f.span>1.5&&f.length>2)
  const release=held.findLast(f=>f.t<=p.t&&f.t>=a.t-.16)
  const returnToHand=held.find(f=>f.t>=p.t&&f.t<=b.t+.21)
  if(!release||!returnToHand||Math.hypot((release.x-returnToHand.x)*a.ratio,release.y-returnToHand.y)<.35*s)continue
  out.push({t:p.t,start:a.t,end:b.t,x:p.x,y:p.y,code:'split',flight:true,
   metric:'공중 스플릿 / 양쪽 다리 윤곽',
   why:'이륙과 착지 사이에 두 다리의 윤곽이 반대 방향으로 뻗고 리본이 이동했습니다. 회전과 상체 젖히기 추가점은 제외했습니다.'})
 }
 return out
}

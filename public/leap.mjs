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
   // Store only the derived projection in the measurements. Only the
   // simultaneous pose is eligible; do not bridge frames to fake contact.
   const apex=arc.find(f=>Math.abs(f.t-k/30)<.012&&f.head?.visibility>=.3&&f.conf>=.24&&!f.anchor)
   times.set(k/30,{a,b,apex})
  }
 }
 return times
}

const rays=Array.from({length:55},(_,i)=>{
 const angle=(i-27)*3,rad=angle*Math.PI/180
 return {angle,x:Math.cos(rad),y:-Math.sin(rad)}
})
export function splitReader(w,h,sweeps){
 const limb=new Uint8Array(w*h)
 return (buf,t,{a,b,apex})=>{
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
    if(n>=10&&outer>=2&&thick>=4&&edges>=4)slopes.push({a:ray.angle,n,edges,thick,outer,
     weight:n+.48*edges+.43*thick+.58*outer})
   }
   return slopes.sort((a,b)=>b.weight-a.weight)
  }
  let best,pair
  const drive=[]
  for(let yy=-1.28;yy<=.04;yy+=.08)for(let xx=-.55;xx<.56;xx+=.1){
   const x=cx+xx*s,y=cy+yy*s
   const L=branches(x,y,-1),R=branches(x,y,1)
   if(sweeps&&yy>=-.72&&Math.abs(xx)<.49){
    for(const [k,list] of [[0,L],[1,R]]){
     const r=list[0]
     if(!r||r.n<14||r.edges<7||r.thick<7)continue
     const w=r.weight-5*Math.abs(xx)-2*Math.abs(yy+.21)
     if(!drive[k]||drive[k].w<w)drive[k]={w,a:r.a,x,y,n:r.n,thick:r.thick}
    }
    for(const u of L)for(const v of R){
     const err=Math.abs(u.a+v.a)
     if(err>18)continue
     const merit=Math.min(u.weight,v.weight)+.22*(u.weight+v.weight)-.14*err-2*Math.abs(xx)
     if(!pair||pair.merit<merit)pair={x:x/w,y:y/h,l:u.a,r:v.a,n:u.n+v.n,
      edge:u.edges+v.edges,ends:u.outer+v.outer,thick:u.thick+v.thick,merit}
    }
   }
   const strong=q=>Math.abs(q.a)<=51&&q.n>=13&&q.outer>=3&&q.thick>=5&&q.edges>=5
   const l=L.find(strong),r=R.find(strong)
   if(!l||!r)continue
   const weight=l.weight+r.weight-Math.abs(xx)*3
   if(best&&best.weight>=weight)continue
   best={t,x:x/w,y:y/h,left:l.a,right:r.a,n:l.n+r.n,edges:l.edges+r.edges,
    thick:l.thick+r.thick,ends:l.outer+r.outer,band,weight}
  }
  if(!best&&(!sweeps||!pair&&!drive.length))return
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
  if(sweeps&&(pair||drive.length)){
   if(pair)delete pair.merit
   const dir=Math.sign(b.hips.x-a.hips.x),ray=drive[dir>0?1:0]
   let arch
   if(apex&&ray?.a>=28&&ray.n>=16&&ray.thick>=10&&gap>0){
    const rad=ray.a*Math.PI/180,dx=dir*(apex.head.x*w-ray.x)/s,dy=(apex.head.y*h-ray.y)/s
    const along=dx*Math.cos(rad)-dy*Math.sin(rad),offset=Math.abs(dx*Math.sin(rad)+dy*Math.cos(rad))
    const chin=dir*(apex.head.x-apex.shoulders.x)*w/s
    const bow=dir*(apex.hips.x-apex.shoulders.x)*w/s
    if(along>.5&&along<2.2&&offset<1&&chin>0&&chin<1&&bow>0&&bow<1)
     arch={along,offset,chin,bow}
   }
   sweeps.push({t,band,gap,left:drive[0]?.a,right:drive[1]?.a,pair,...(arch?{arch}:{})})
  }
  if(!best)return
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

// A fast turn can hide one thigh behind the other. Preserve the strongest
// two opposed contours separately from the strongest independent rays.
export function validSweeps(rows,duration){
 const count=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
 const angle=v=>count(v,-81,81)&&v%3===0
 const pos=v=>Number.isFinite(v)&&v>=0&&v<=1
 return Array.isArray(rows)&&rows.length<=240&&rows.every((q,i)=>{
  if(!q||!Number.isFinite(q.t)||q.t<0||q.t>duration||i&&q.t-rows[i-1].t<=.031||
     !count(q.gap,0,480)||!count(q.band,0,480)||q.left!=null&&!angle(q.left)||q.right!=null&&!angle(q.right))return false
  if(q.arch!=null&&(!pos(q.arch.offset)||!pos(q.arch.chin)||!pos(q.arch.bow)||
     !Number.isFinite(q.arch.along)||q.arch.along<.5||q.arch.along>2.2))return false
  const p=q.pair
  if(p==null)return angle(q.left)||angle(q.right)
  return pos(p.x)&&pos(p.y)&&angle(p.l)&&angle(p.r)&&Math.abs(p.l+p.r)<=18&&
    count(p.n,20,40)&&count(p.ends,4,16)&&count(p.edge,8,p.n)&&count(p.thick,8,p.n)
 })
}

// FIG Individual §2.4.3 and table 9, box 35. Check both flights on their
// own: the first leap can corroborate timing but cannot donate an apex,
// floor clearance, change of facing or apparatus movement to the next.
export function turningSeries(data,events){
 const {frames,ribbon,sweeps,w,h}=data
 if(data.cycle==='2022'||!sweeps?.length||!ribbon?.length||!frames.length||!(w>0&&h>0))return []
 const H=Math.round(h*Math.min(1,480/Math.max(w,h)))
 const windows=splitWindows(frames,H),groups=new Map(),observed=[]
 for(const p of sweeps){
  const view=windows.get(Math.round(p.t*30)/30)
  if(!view)continue
  if(!groups.has(view.a))groups.set(view.a,{...view,g:[]})
  groups.get(view.a).g.push(p)
 }
 const strong=f=>f.anchor&&f.conf>=.47&&Math.abs(f.facing)>.52&&f.tilt<35
 const held=p=>p.gap<1.16&&p.span>1.6&&p.length>2
 for(const {a,b,g} of groups.values()){
  const size=(a.size+b.size)/2,s=size*H,travel=(b.hips.x-a.hips.x)*a.ratio/size,dt=b.t-a.t
  if(dt<.4||dt>.78||Math.abs(travel)<.38||Math.abs(travel)>2.25||g.length<6||
     events.some(e=>e.t>=a.t-.1&&e.t<=b.t+.1&&(['stag','step','risk','support','fall','leapArch',
      'splitSmall','splitMedium','splitLarge'].includes(e.code)||e.code.startsWith('drop'))))continue
  const before=frames.filter(f=>f.t>=a.t-.26&&f.t<=a.t&&strong(f))
  const after=frames.filter(f=>f.t>=b.t-.015&&f.t<=b.t+.21&&strong(f))
  const from=before.at(-1),to=from&&after.find(f=>f.facing*from.facing<0)
  if(!to||before.filter(f=>f.facing*from.facing>0).length<2)continue
  const start=ribbon.findLast(p=>p.t<=a.t+.03&&p.t>=a.t-.21&&held(p))
  const end=ribbon.find(p=>p.t>=b.t-.03&&p.t<=b.t+.22&&held(p))
  if(!start||!end||Math.hypot((start.x-end.x)*a.ratio,start.y-end.y)<.48*size)continue
  const clear=p=>p.gap>=Math.max(3,s*.13)&&p.band>1.35*s
  const lead=travel>0?'right':'left'
  // A leg sweeps from below horizontal to high above it. A still
  // two-legged split or the same ray repeated at 30 Hz cannot pass.
  for(const mid of g){
   if(!clear(mid)||!(Math.abs(mid[lead])<=18))continue
   const low=g.findLast(p=>p.t<mid.t&&p.t>=mid.t-.16&&clear(p)&&p[lead]<=-33)
   const high=g.filter(p=>p.t>mid.t&&p.t<=mid.t+.18&&clear(p)&&p[lead]>=28)
   if(!low||high.length<2||!high.some(p=>p[lead]-low[lead]>=78))continue
   const run=g.filter(p=>p.t>=low.t&&p.t<=high.at(-1).t)
   if(run.length<5||run.some((p,i)=>!clear(p)||i&&p.t-run[i-1].t>.068))continue
   const peaks=run.filter(({pair:p})=>p&&p.n>=31&&p.edge>=17&&p.thick>=13&&p.ends>=8&&
    Math.abs(p.l)<=55&&Math.abs(p.r)<=55&&Math.min(a.anchor.y,b.anchor.y)-p.y>1.9*size)
   if(!peaks.length)continue
   const peak=peaks.reduce((p,q)=>p.pair.n+p.pair.ends>q.pair.n+q.pair.ends?p:q)
   const split=events.find(e=>e.code==='split'&&e.flight&&e.t>=a.t&&e.t<=b.t)
   // FIG §§8.7-8.8, box 35. A projected contact requires the
   // same airborne shape. Never count an arch performed after landing.
   const backbend=run.find(q=>q.arch&&q.arch.chin>.13&&q.arch.bow>.12&&
    q.arch.offset<=.31&&q.arch.along>=.78&&q.arch.along<=1.9&&q[lead]>=30&&
    q.t<=b.t-.13&&g.some(p=>Math.abs(p.t-q.t)<=.071&&clear(p)&&p.pair&&
     p.pair.n>=31&&p.pair.edge>=17&&p.pair.thick>=13&&p.pair.ends>=8&&
     p[lead]>=28&&Math.abs(p.pair.r)>=23&&Math.abs(p.pair.l)>=23)&&
    run.some(p=>p!==q&&Math.abs(p.t-q.t)<.068&&p[lead]>=28&&Math.abs(p[lead]-q[lead])<=19))
   observed.push({a,b,mid,peak,split,travel,from,backbend})
   break
  }
 }
 const output=[],used=new Set()
 for(let i=1;i<observed.length;i++){
  const u=observed[i-1],v=observed[i]
  if(!u.split&&!v.split||v.a.t-u.b.t<.06||v.a.t-u.b.t>.68||
    Math.abs((v.b.t-v.a.t)-(u.b.t-u.a.t))>.16||u.travel*v.travel<=0||
    u.from.facing*v.from.facing<0||Math.abs((u.mid.t-u.a.t)-(v.mid.t-v.a.t))>.16||
    events.some(e=>e.t>u.b.t&&e.t<v.a.t&&['risk','fall','support','step','stag','split'].includes(e.code)))continue
  for(const item of [u,v]){
   if(used.has(item))continue
   used.add(item)
   const {a,b,peak,split,backbend}=item
   output.push({code:'turningSplit',start:a.t,end:b.t,flight:true,t:backbend?.t??split?.t??peak.t,
    x:split?.x??peak.pair.x,y:split?.y??peak.pair.y,
    ...(backbend?{backbend:true,metric:'회전 스플릿 / 상체 젖히기 / 비행 '+(b.t-a.t).toFixed(2)+'초',
     why:'비행 중 어깨가 뒤로 휘고 머리와 다리의 윤곽이 겹쳐 상체 젖히기를 추정했습니다. 카메라 방향에 따라 실제 접촉과 다를 수 있습니다.'}:{
    metric:'회전 스플릿 / 이륙부터 착지까지 '+(b.t-a.t).toFixed(2)+'초',
    why:'발이 뜬 동안 다리가 수평선을 지나 벌어지고 착지 전후 어깨 방향이 바뀌었습니다. 연속 도약을 각각 추정했고 상체 젖히기와 다리 교차 가산은 제외했습니다.'})})
  }
 }
 return output
}

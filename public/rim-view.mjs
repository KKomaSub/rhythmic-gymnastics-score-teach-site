import {studio,periodRun,validFlights} from './flight.mjs?v=261220e'
// At a low camera angle a horizontal hoop projects to two short, almost
// parallel arcs. Record the thin contrasting rim independently of the
// circle detector. A line on its own is never a difficulty.
import {legWindows,raisedLeg,validLegs} from './ribbon.mjs?v=261220e'
import {splitReader,splitWindows,validSweeps} from './leap.mjs?v=261220e'
const median=a=>a.sort((x,y)=>x-y)[a.length>>1]
const duration=g=>g.length?g.at(-1).t-g[0].t:0
const within=(a,b)=>p=>p.t>=a&&p.t<=b
function chunks(g,gap){
 const out=[]
 for(const p of g){
  if(!out.length||p.t-out.at(-1).at(-1).t>gap)out.push([])
  out.at(-1).push(p)
 }
 return out
}
export function rimPlan(frames,h,seconds){
 const legs=new Set(legWindows(frames,seconds)),jump=splitWindows(frames,h)
 // Ankle and knee landmarks often vanish together when the torso turns
 // upside down. Extend a measured window while the inverted hip stays
 // nearby. A scheduled scan is never evidence of a turn.
 for(const g of chunks(frames.filter(f=>f.conf>=.27&&f.tilt>=116&&f.size*h>=16),.32)){
  if(g.length<5||duration(g)<.48||duration(g)>4)continue
  const a=g[0],b=g.at(-1),s=median(g.map(p=>p.size))
  if(!frames.some(f=>f.t<=a.t&&a.t-f.t<.75&&legs.has(Math.round(f.t*20)/20)&&
   Math.abs(a.hips.x-f.hips.x)*a.ratio<1.65*s&&Math.abs(a.hips.y-f.hips.y)<s))continue
  for(let i=Math.max(0,Math.floor(a.t*20)-5);i<=Math.ceil(b.t*20)+4&&i/20<seconds&&legs.size<480;i++)legs.add(i/20)
 }
 const times=new Set([...legs,...jump.keys()])
 const seeds=frames.filter(f=>f.wide>=118&&f.conf>=.28&&f.size*h>=17&&(!f.anchor||f.tilt>56))
 for(const g of chunks(frames.filter(f=>f.hips.y>.6&&f.conf>=.28&&!f.anchor&&Math.abs(f.tilt-90)<32),.25)){
  if(g.length<4||duration(g)<.3)continue
  for(let i=Math.max(0,Math.round(g[0].t*20)-5);i<=Math.round(g.at(-1).t*20)+7&&i/20<seconds&&times.size<860;i++)times.add(i/20)
 }
 for(const f of seeds)for(let i=Math.max(0,Math.round(f.t*20)-9);i<=Math.round(f.t*20)+9&&i/20<seconds&&times.size<1000;i++)times.add(i/20)
 const sky=new Set()
 // Cut to a full mat shot. Read the independently moving edge high
 // above the body. Only scan contiguous small-scale poses.
 for(const g of chunks(frames.filter(f=>f.size>.018&&f.size<.062&&f.conf>.22&&f.hips.y>.53),.24)){
  if(duration(g)<1.16||duration(g)>5)continue
  for(let i=Math.ceil(g[0].t*20);i<=g.at(-1).t*20+1&&i/20<seconds&&times.size<1420&&sky.size<420;i++){
   sky.add(i/20);times.add(i/20)
  }
 }
 const rolls=rollPlan(frames,seconds)
 const original=new Set(times)
 for(const t of rolls.keys())times.add(t)
 return {legs,jump,sky,rolls,original,times:[...times].sort((a,b)=>a-b)}
}
function rimLine(px,w,h,t,cx,cy,s){
 if(!(s>=13&&s<h*.25))return
 const x0=Math.max(3,Math.round(cx-3.35*s)),x1=Math.min(w-4,Math.round(cx+3.35*s)),cols=x1-x0+1
 const y0=Math.max(5,Math.round(cy-2.3*s)),y1=Math.min(h-6,Math.round(cy+1.45*s))
 if(cols<s||y1-y0<s)return
 const luma=k=>px[4*k]+2*px[4*k+1]+px[4*k+2]
 const points=[],offset=Math.max(2,Math.min(5,Math.round(.09*s)))*w
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
  const k=y*w+x,v=luma(k),a=v-luma(k-offset),b=v-luma(k+offset)
  if(a*b<=0)continue
  const dark=v>260&&a<0&&v-a>695&&v-b>695
  if(!dark&&(Math.min(Math.abs(a),Math.abs(b))<92||Math.abs(a+b)<275)||dark&&(Math.min(-a,-b)<37||a+b> -102))continue
  const dir=Math.sign(a)
  if(dir*(luma(k-w)-v)>0||dir*(luma(k+w)-v)>=0)continue
  const r=px[k*4],g=px[k*4+1],blue=px[k*4+2]
  if(Math.max(r,g,blue)-Math.min(r,g,blue)>83)continue
  points.push([x,y,dir,Math.min(3,Math.abs(a+b)/350),dark])
 }
 const rows=2*(w+h+2),last=new Int16Array(rows),first=new Int16Array(rows)
 const weight=new Float32Array(rows),hits=new Int16Array(rows)
 let best,top=0,shadow,contrast=0
 for(const slope of [0,-.045,.045,-.09,.09,-.15,.15,-.23,.23,-.34,.34,-.48,.48]){
  last.fill(-100)
  for(const [x,y,dir,v,dark] of points){
   const c=y-(x-cx)*slope
   // Overlapping bands permit a shallow curve, with only one vote per column.
   for(let j=0;j<2;j++){
    const index=2*(Math.floor((c+w/2+j*1.5)/3)+j*Math.floor((w+h)/2))+(dir>0?1:0)
    if(last[index]===x)continue
    if(x-last[index]>Math.max(4,s*.17)){
     first[index]=x;weight[index]=0;hits[index]=0
    }
    hits[index]++;last[index]=x;weight[index]+=v
    const len=x-first[index]+1
    if(len<.76*s||len>2.8*s||hits[index]<.62*len)continue
    const mid=(x+first[index])/2,my=y-(x-mid)*slope
    if(my<0||my>h)continue
    const score=weight[index]*hits[index]/len/(1+.18*Math.abs(mid-cx)/s)
    if(dark&&score>contrast&&Math.abs(mid-cx)<1.94*s&&Math.abs(my-cy)<1.52*s){
     contrast=score;shadow={x:mid/w,y:my/h,slope,len:len/h,hits:hits[index]}
    }
    if(score>top){
     top=score;best={t,x:mid/w,y:my/h,slope,len:len/h,hits:hits[index],dir}
    }
   }
  }
 }
 if(best&&shadow)best.shadow=shadow
 return best
}
export function rimReader(frames,w,h,plan){
 const legs=[],lines=[],sweeps=[],jump=splitReader(w,h,sweeps)
 const arcs=[],distant=[],sky=[],reader=studio(w,h),view={legs,lines,sweeps,arcs,distant,sky,rollEdges:[],rings:[]}
 return {view,read(px,t){
  if(plan.rolls?.has(t)){
   const edge=rollEdge(px,w,h,t,plan.rolls.get(t))
   if(edge)view.rollEdges.push(edge)
   if(!plan.original.has(t))return
  }
  if(plan.sky.has(t)){
   const f=frames.find(f=>Math.abs(f.t-t)<.075&&f.size>.018&&f.size<.064)
   const body=reader.read(px,t)
   if(body&&body.sky<=5&&body.dx<=.22*h)distant.push(body)
   if(f){
    const rings=distantRings(px,w,h,f)
    if(rings.length)view.rings.push({t,rings})
    const edge=brightLine(px,w,h,t,f)
    if(edge&&edge.score>=26)sky.push({t,...edge})
   }
  }
  if(plan.jump.has(t))jump(px,t,plan.jump.get(t))
  const local=frames.filter(f=>Math.abs(f.t-t)<.46&&f.conf>=.25&&f.size>=.046)
  if(!local.length)return
  const near=local.filter(f=>Math.abs(f.t-t)<.2)
  const center=near.length?near:local,s=median(local.map(f=>f.size))
  if(plan.legs.has(t)){
   let p=raisedLeg(px,w,h,t,frames)
   if(!p&&local.some(f=>f.tilt>=95)&&local.length>=3){
    // Intermittent loss of the torso in a spin. Reuse the last reliable
    // search region only. Each leg must still be visible at this instant.
    const around=frames.filter(f=>Math.abs(f.t-t)<.76&&f.conf>=.23&&f.tilt>=50&&f.size>.064)
    p=raisedLeg(px,w,h,t,around.map(f=>({...f,t})))
   }
   if(p)legs.push(p)
  }
  const pose=near.length?near:local
  const x=median(pose.map(f=>f.hips.x)),y=median(pose.map(f=>f.hips.y))
  if(s*h>=13&&s<=.24&&pose.some(f=>f.tilt>45||f.wide>=104)){
   const bands=matArc(px,w,h,x*w,y*h,s*h)
   arcs.push({t,x,y,size:s,...bands})
  }
  const q=rimLine(px,w,h,t,median(center.map(f=>f.hips.x))*w,median(center.map(f=>f.hips.y))*h,s*h)
  if(q)lines.push(q)
 }}
}
export function validRimView(d,seconds,width,height){
 const pos=v=>Number.isFinite(v)&&v>=0&&v<=1
 const band=b=>b==null||Number.isInteger(b.n)&&b.n>=3&&b.n<=480*480&&pos(b.l)&&pos(b.r)&&b.r>=b.l&&
  pos(b.top)&&pos(b.bottom)&&b.bottom>=b.top
 return !!d&&validRings(d.rings,seconds)&&validRollEdges(d.rollEdges,seconds)&&validFlights(d.distant,seconds,width,height)&&Array.isArray(d.sky)&&d.sky.length<=420&&
  d.sky.every((p,i)=>p&&Number.isFinite(p.t)&&p.t>=0&&p.t<=seconds&&(!i||p.t-d.sky[i-1].t>.048)&&
  [p.x,p.y,p.n,p.count,p.score].every(n=>Number.isInteger(n)&&n>=0&&n<=480)&&p.n>=5&&p.count<=p.n&&p.score<=70&&
  Number.isFinite(p.dx)&&Math.abs(p.dx)<=.35)&&Array.isArray(d.arcs)&&d.arcs.length<=1420&&d.arcs.every((p,i)=>p&&Number.isFinite(p.t)&&p.t>=0&&p.t<=seconds&&
  (!i||p.t-d.arcs[i-1].t>.015)&&pos(p.x)&&pos(p.y)&&pos(p.size)&&p.size>=.025&&p.size<=.24&&
  [p.hi,p.mid,p.waist,p.lo].every(band))&&validLegs(d.legs,seconds)&&validSweeps(d.sweeps,seconds)&&Array.isArray(d.lines)&&d.lines.length<=1420&&
  d.lines.every((p,i)=>p&&Number.isFinite(p.t)&&p.t>=0&&p.t<=seconds&&(!i||p.t-d.lines[i-1].t>.015)&&
   pos(p.x)&&pos(p.y)&&pos(p.len)&&p.len>0&&[-1,1].includes(p.dir)&&Number.isFinite(p.slope)&&
   Math.abs(p.slope)<=.5&&Number.isInteger(p.hits)&&p.hits>=5&&p.hits<=480&&(!p.shadow||pos(p.shadow.x)&&pos(p.shadow.y)&&pos(p.shadow.len)&&
   Number.isInteger(p.shadow.hits)&&p.shadow.hits>=5&&p.shadow.hits<=480&&Number.isFinite(p.shadow.slope)&&Math.abs(p.shadow.slope)<=.5))
}
const veto=(events,a,b,other=[])=>events.some(e=>(e.end??e.t)>=a&&(e.start??e.t)<=b&&
 (e.code.startsWith('drop')||['support','fall','step','risk','pencheTurn','raffaeli',...other].includes(e.code)))
// Retain only a return visible in both the raised leg and the rim.
// Neither the turnover of the hoop nor an inferred continuation counts.
export function hoopTurns({frames,rimView:{lines,legs}},events){
 const out=[]
 for(const g of chunks(legs.filter(p=>p.strength>=17&&p.free>=9&&Math.abs(p.base)<.43),.42)){
  if(g.length<21||duration(g)<1.38)continue
  const s=median(g.map(p=>p.size)),ratio=frames[0].ratio
  const poles=[]
  for(const p of g){
   if(Math.abs(p.top)<.24)continue
   const last=poles.at(-1)
   if(!last||last.top*p.top<0)poles.push(p)
   else if(Math.abs(p.top)>Math.abs(last.top)||p.t-last.t>.32)poles[poles.length-1]=p
  }
  let best
  for(let i=0;i+4<poles.length;i++){
   const first=poles[i]
   for(let j=i+1;j<poles.length;j++){
    const p=poles[j],q=poles[j-1],step=p.t-q.t
    const shift=(p.x-q.x)*ratio*Math.sign(q.top)/s
    if(step<.17||step>.59||shift<.18||shift>1.58||Math.abs(p.y-q.y)>.47*s)break
    if((j-i)%2||j-i<4)continue
    const seq=poles.slice(i,j+1),rotations=(j-i)/2
    if(rotations>10||best&&best.rotations>=rotations)continue
    const start=first.t,end=p.t,inside=within(start-.12,end+.12)
    if(veto([...events,...out],start,end))continue
    const pose=frames.filter(f=>inside(f)&&f.tilt>93&&f.conf>=.25)
    const observed=g.filter(inside)
    if(pose.length<rotations*3||observed.length<rotations*8||!pose.some(f=>f.wide>158&&f.conf>.38))continue
    // If the second hip angle is missing, require a clearly spread
    // thigh pair and multiple independent, nearly collinear calf traces.
    const fallback=pose.filter(f=>f.wide>=148).length<2
    if(fallback){
     const straight=observed.filter(q=>q.free>=11&&q.strength>=20&&Math.abs(q.top+q.base)<=.18)
     if(!pose.some(f=>f.thighVisible&&f.conf>=.42&&f.wide>=165)||straight.length<4||
        duration(straight)<.6||!seq.every(q=>observed.filter(b=>Math.abs(b.t-q.t)<=.11&&
         Math.sign(b.top)===Math.sign(q.top)&&Math.abs(b.top)>=.18).length>=2))continue
    }
    const rim=lines.filter(q=>inside(q)&&q.dir===1&&q.len>=1.06*s&&q.hits>=18&&Math.abs(q.slope)<.24)
    if(rim.length<rotations*5||duration(rim)<.72*(end-start))continue
    const matches=seq.filter(a=>rim.some(q=>Math.abs(q.t-a.t)<.145&&q.y>a.y-.14*s&&q.y<a.y+1.83*s&&
     (a.x-q.x)*Math.sign(a.top)*ratio>.68*s&&Math.abs(a.x-q.x)*ratio<2.78*s))
    if(matches.length<seq.length-(fallback?0:1)||matches.length<5)continue
    const inner=pose.filter(within(start,end))
    if(!inner.length)continue
    const peak=inner.reduce((a,b)=>(a.wide||0)>(b.wide||0)?a:b)
    best={code:'pencheTurn',t:peak.t,...peak.hips,start,end,rotations,
     metric:'팡셰 '+rotations+'회 / 후프 방향 대조 '+matches.length+'회'+(fallback?' / 다리 윤곽 보완':''),
     why:'든 다리와 골반이 반대로 움직이며 처음 방향으로 돌아왔습니다. 수평 후프의 좌우 이동을 함께 확인했습니다. 발꿈치와 자세 유지는 확인이 필요합니다.'}
   }
  }
  if(best)out.push(best)
 }
 return out
}

// Require two jumps with separate ground contact, not two peaks of a
// single leap. In a tracking shot image displacement can be almost zero.
export function projectedSeries(d,events){
 const hoop=d.type!=='리본',frames=d.frames
 const sweeps=hoop?d.rimView?.sweeps:d.sweeps
 if(!sweeps?.length||!frames.length||d.cycle==='2022')return []
 const candidates=[],out=[]
 const peaks=frames.filter(f=>f.tilt<52&&!f.anchor&&f.wide>=119&&f.conf>=.31&&f.size>=.06)
 for(const group of chunks(peaks,.21)){
  const peak=group.reduce((a,b)=>a.wide>b.wide?a:b)
  const a=frames.findLast(f=>f.t<peak.t&&f.anchor&&f.tilt<50&&f.conf>=.36)
  const b=frames.find(f=>f.t>peak.t&&f.anchor&&f.tilt<50&&f.conf>=.36)
  if(!a||!b||b.t-a.t<.29||b.t-a.t>.83||Math.abs(a.size/b.size-1)>.53||
   Math.abs(a.anchor.y-b.anchor.y)>.81*a.size||veto(events,a.t,b.t,['stag','split','turningSplit','splitLarge']))continue
  const size=(a.size+b.size)/2,r=a.ratio,apex=frames.filter(within(a.t+.015,b.t-.015))
  const prior=frames.filter(f=>f.t>=a.t-.36&&f.t<=a.t&&Math.abs(f.facing)>.35&&f.conf>.37)
  const next=frames.filter(f=>f.t>=b.t-.035&&f.t<=b.t+.27&&Math.abs(f.facing)>.33&&f.conf>.35)
  const side=Math.sign(prior.at(-1)?.facing)
  if(prior.filter(f=>f.facing*side>0).length<2||!next.some(f=>f.facing*side<0)||
     apex.some(f=>f.anchor&&f.conf>=.47)||apex.length<2||
     Math.max(a.hips.y,b.hips.y)-Math.min(...apex.map(f=>f.hips.y))<.35*size)continue
  const seq=sweeps.filter(within(a.t,b.t))
  const opposed=seq.filter(({pair:p,t})=>p&&p.n>=26&&p.ends>=6&&Math.abs(p.l+p.r)<=19&&
    Math.abs(p.l)<53&&Math.abs(p.r)<53&&Math.abs(t-peak.t)<.25&&Math.min(a.anchor.y,b.anchor.y)-p.y>1.72*size)
  const spread=group.filter(f=>f.wide>=155&&f.thighVisible)
  if(!(spread.length>=2||opposed.length>=2&&(peak.wide>=155||opposed.some(p=>p.pair.n>=35))))continue
  if(hoop){
   const path=d.rimView.lines.filter(p=>p.t>=a.t&&p.t<=b.t&&p.dir===1&&p.len>=.76*size&&
     p.y>=peak.hips.y-.35*size&&p.y<=peak.hips.y+1.52*size&&Math.abs(p.slope)>=.14)
   if(path.length<3||!path.some(p=>p.t>=peak.t-.2&&p.t<peak.t+.09&&(peak.hips.x-p.x)*side*r<-.33*size)||
      !path.some(p=>p.t>=peak.t-.04&&p.t<peak.t+.25&&(peak.hips.x-p.x)*side*r>.46*size))continue
  }else{
   const before=d.ribbon?.filter(p=>p.t>=a.t-.2&&p.t<=a.t+.1&&p.span>1.3)
   const after=d.ribbon?.filter(p=>p.t>=b.t-.12&&p.t<=b.t+.26&&p.span>1.3)
   if(!before?.length||!after?.length||![...before,...after].some(p=>p.gap<.83))continue
   if(!['right','left'].some(k=>seq.some(m=>Math.abs(m[k])<=17&&
    seq.some(p=>p.t<m.t&&m.t-p.t<.17&&p[k]<=-38)&&seq.filter(p=>p.t>m.t&&p.t-m.t<.21&&p[k]>=30).length>=2)))continue
  }
  candidates.push({a,b,peak,side})
 }
 for(const [i,p] of candidates.entries()){
  const q=candidates[i+1]
  if(!q||p.side!==q.side||q.a.t-p.b.t<.05||q.a.t-p.b.t>.72||q.peak.t-p.peak.t>1.55||
     veto(events,p.b.t,q.a.t,['split','stag','turningSplit']))continue
  for(const {a,b,peak} of [p,q])if(!out.some(e=>e.t===peak.t)){
   out.push({code:'turningSplit',flight:true,t:peak.t,...peak.hips,start:a.t,end:b.t,
    metric:'연속 회전 도약 / 화면상 관절각 '+Math.round(peak.wide)+'°',
    why:'두 번의 이륙과 착지를 분리하고 공중에서 양쪽 다리 윤곽과 몸의 방향 변화를 확인했습니다. '+(hoop?'후프 가장자리가 골반 아래에서 반대편으로 이동했습니다.':'발차기와 리본 이동을 함께 확인했습니다.')+' 상체 젖히기 가점은 보류했습니다.'})
  }
 }
 return out
}

// Narrow neutral ridges on a bright mat. Preserve separate horizontal
// bands so a floor shadow cannot fill in an edge-on view above the hips.
function matArc(px,w,h,cx,cy,s){
 const left=Math.max(Math.round(cx-3.04*s),4),right=Math.min(w-5,Math.round(cx+3.04*s))
 const top=Math.max(4,Math.round(cy-2.22*s)),bot=Math.min(h-5,Math.round(cy+1.94*s))
 const at=k=>(px[k*4]+2*px[k*4+1]+px[k*4+2])>>2
 const points=[],mask=new Uint8Array(w*h)
 for(let y=top;y<=bot;y++)for(let x=left;x<=right;x++){
  const k=y*w+x,v=at(k)
  if(v<79||v>241||Math.abs(px[k*4]-px[k*4+2])>40)continue
  for(const j of [1,w]){
   if(at(k-3*j)<188||at(k+3*j)<188||at(k-j)<v||at(k+j)<=v||Math.min(at(k-3*j)-v,at(k+3*j)-v)<7)continue
   points.push({x,y});mask[k]=1;break
  }
 }

 const band=(lo,hi)=>{
  let n=0,a=w,b=0,c=h,d=0
  for(const {x,y} of points){
   if((y-cy)/s<lo||(y-cy)/s>=hi)continue
   let hits=0
   for(let j=y-4;j<=y+4&&hits<5;j++)for(let i=x-4;i<=x+4;i++)hits+=mask[j*w+i]
   if(hits<5)continue
   n++;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)
  }
  if(n>=3)return {n,l:a/w,r:b/w,top:c/h,bottom:d/h}
 }
 return {hi:band(-1.8,-.7),mid:band(-.7,-.25),waist:band(-.25,.45),lo:band(.45,1.65)}
}

function grounded(f){
 return f.conf>=.23&&!f.anchor&&f.hips.y>.57&&f.shoulders.y>.54&&Math.abs(f.tilt-90)<47
}
const mid=b=>(b.l+b.r)/2
const span=(b,r)=>b?(b.r-b.l)*r:0
// In a fast axial rotation the open images are seen much longer than
// the edge. Require positive thin traces in both intervening gaps.
export function matRotations({frames,rimView:{arcs},apparatus},events){
 const out=[],r=frames[0].ratio
 for(const g of chunks(frames.filter(grounded),.26)){
  if(g.length<6||duration(g)<.54)continue
  const rows=arcs.filter(within(g[0].t,g.at(-1).t))
  const open=rows.filter(p=>p.hi?.n>=6&&p.mid?.n>=10&&p.hi.n+p.mid.n>=19&&[p.hi,p.mid].every(b=>
   span(b,r)>1.25*p.size&&span(b,r)<2.45*p.size&&Math.abs(mid(b)-p.x)*r<.91*p.size)&&
   Math.abs(mid(p.hi)-mid(p.mid))*r<.4*p.size)
  let review,scored=false
  const groups=chunks(open,.085)
  for(let i=0;i+2<groups.length;i++){
   const [a,b,c]=groups.slice(i,i+3).map(seq=>seq[0])
   const narrow=(u,v,review=false)=>rows.some(p=>p.t>u.t+.025&&p.t<v.t-.024&&
    (p.hi?.n>=5||p.mid?.n>=6)&&span(p.hi,r)<.75*p.size&&span(p.mid,r)<.75*p.size&&
    (Math.abs(mid(p.hi||p.mid)-p.x)*r<.91*p.size||review&&
     Math.abs((mid(p.hi||p.mid)-p.x)-((mid(u.hi)-u.x)+(mid(v.hi)-v.x))/2)*r<.74*p.size))
   if(b.t-a.t<.135||b.t-a.t>.42||Math.abs((c.t-b.t)/(b.t-a.t)-1)>.38||
     !narrow(a,b,true)||!narrow(b,c,true)||Math.abs(a.y-c.y)>.33*a.size||
     Math.abs((mid(a.hi)-a.x)-(mid(c.hi)-c.x))*r>.65*a.size)continue
   const start=a.t,end=c.t,active=within(start-.05,end+.05)
   if(veto([...events,...out],start,end,['daAxis','daRoll','daHoop'])||
     frames.some(f=>active(f)&&f.anchor&&f.conf>.38)||
     !g.some(f=>f.t<start&&f.t>=start-.5&&f.wrist?.y<f.hips.y-.24*f.size)||
     !frames.some(f=>grounded(f)&&f.t>end&&f.t<=end+.9&&f.wrist?.y<f.hips.y-.25*f.size)||
     g.some(f=>active(f)&&f.wrist?.y<f.hips.y-.22*f.size))continue
   const low=g.filter(f=>active(f)&&f.wrist?.visibility>=.3&&f.wrist.y>=f.hips.y+.06*f.size)
   const before=apparatus?.some(p=>p.r&&p.count>=28&&p.t>=start-.39&&p.t<=start+.11&&Math.abs(p.x-a.x)*r<1.12*a.size)
   if(!before||!narrow(a,b)||!narrow(b,c)||low.length<2||duration(low)<.075||[a,b,c].some(p=>p.hi.n<9)){
    // A ring after the apparent rotation cannot prove release. Offer
    // one zero-value review only, and discard it if a better view scores.
    if(!review&&apparatus?.filter(p=>p.r&&p.count>=28&&p.t>end&&p.t<=end+.82&&
       Math.abs(p.x-c.x)*r<1.5*c.size&&p.gap<.33).length>=2)
     review={code:'hoopAxisReview',start,end,t:b.t,x:mid(b.hi),y:b.y-b.size,
      metric:'후프 폭 2회 변화 / 손 분리 불확실',
      why:'누운 자세에서 후프의 폭이 반복해 변했습니다. 손을 떼었는지 확인하기 어려워 점수에서 제외했습니다.'}
    continue
   }
   scored=true
   out.push({code:'daAxis',start,end,t:b.t,x:mid(b.hi),y:b.y-b.size,radius:span(b.hi,r)/2,
    metric:'바닥 자세 / 손목 하강 / 후프 폭 2회 변화',
    why:'누운 자세에서 몸 위 후프가 넓은 면과 얇은 옆면을 두 차례 번갈아 보였습니다. 손목이 매트 쪽으로 내려가 손을 뗀 축 회전으로 추정했습니다. 반대 손의 접촉 여부를 확인하세요.'})
   break
  }
  if(!scored&&review)out.push(review)
 }
 return out
}
// At floor level, look for a transfer over the back of the shoulders.
// An oscillating wrist on one side, a static sign or only a vanishing
// hoop cannot produce a roll.
export function floorTraverse({frames,rimView:{arcs},apparatus},events){
 const out=[],r=frames[0].ratio
 for(const g of chunks(frames.filter(grounded),.24)){
  if(duration(g)<.72)continue
  for(const p of g){
   const dir=Math.sign(p.shoulders.x-p.hips.x),s=p.size
   if(p.conf<.32||p.tilt<77||Math.abs(p.hips.x-p.shoulders.x)*r<.83*s||
    !p.wrist||p.wrist.y>p.hips.y-.8*s||(p.wrist.x-p.shoulders.x)*r*dir>-.53*s)continue
   const contact=apparatus.filter(q=>q.r&&q.count>=30&&Math.abs(q.t-p.t)<.17&&
     (q.x-p.shoulders.x)*dir*r<-.95*s&&q.y<p.hips.y-1.1*s)
   if(contact.length<2||!contact.some(q=>q.gap<.32))continue
   const flex=g.filter(f=>f.t>p.t&&f.t<=p.t+.68&&f.tilt<76&&f.wrist&&
    f.wrist.y<f.hips.y-.86*s&&(f.wrist.x-f.shoulders.x)*r*dir<-.24*s)
   if(flex.length<2||duration(flex)<.084)continue
   const a=flex.at(-1)
   const crossed=g.filter(f=>f.t>a.t&&f.t<=a.t+.33&&f.wrist&&f.wrist.y>=f.hips.y-.15*s&&
     (f.wrist.x-f.shoulders.x)*dir*r>.28*s)
   if(crossed.length<2)continue
   const path=arcs.filter(q=>q.t>=a.t-.085&&q.t<=a.t+.29&&q.hi?.n>=9&&
      (mid(q.hi)-a.shoulders.x)*dir*r>.29*s&&Math.abs(q.y-p.hips.y)<.34*s)
   if(path.length<4||duration(path)<.143||span(path[0].hi,r)>.89*s||
      !path.some(q=>span(q.hi,r)>1.17*s&&(mid(q.hi)-a.shoulders.x)*dir*r>1.04*s)||
      Math.abs(mid(path.at(-1).hi)-contact[0].x)*r<2.05*s)continue
   const start=p.t,end=path.at(-1).t
   if(veto([...events,...out],start,end,['daAxis','daHoop','daRoll'])||
    !apparatus.some(q=>q.r&&q.count>=26&&q.t>end&&q.t<=end+.49&&Math.abs(q.y-p.hips.y)<1.33*s))continue
   out.push({code:'daRoll',t:a.t,x:a.shoulders.x,y:a.shoulders.y,start,end,
    metric:'바닥 자세 / 어깨 뒤로 후프 이동',
    why:'매트에 누운 상태에서 뒤로 뻗은 팔 쪽 후프가 어깨를 지나 반대편으로 이동했습니다. 시야 밖에서 팔과 등을 따라 굴린 것으로 추정했습니다. 몸에서 뜨거나 미끄러졌는지 확인하세요.'})
   break
  }
 }
 return out
}

// Verify the two halves of the silhouette before using a brief pose
// estimate. Torso, leg and apparatus evidence need to overlap in time.
export function splitHolds(d,events){
 const hoop=d.type!=='리본',legs=hoop?d.rimView?.legs:d.raised
 if(d.cycle==='2022'||!legs?.length||!d.frames?.length)return []
 const out=[],r=d.frames[0].ratio
 const clear=p=>p.strength>=21&&p.free>=8&&Math.abs(p.top)<=.32&&Math.abs(p.base)<=.34
 for(const g of chunks(legs.filter(clear),.103)){
  if(g.length<7||duration(g)<.299||duration(g)>1.9)continue
  const start=g[0].t,end=g.at(-1).t,inside=within(start-.06,end+.065)
  const s=median(g.map(p=>p.size)),y=median(g.map(p=>p.y)),x=median(g.map(p=>p.x))
  if(g.some(p=>Math.abs(p.y-y)>.22*s||Math.abs(p.x-x)*r>.69*s)||
     veto([...events,...out],start,end,['split','turningSplit','fouettePair','sideHelp','balance','uprightFree','frontHeld','frontFree','sideHold','backFree','ringFree']))continue
  const pose=d.frames.filter(f=>inside(f)&&f.conf>=.31&&Math.abs(f.hips.y-y)<.4*s&&Math.abs(f.hips.x-x)*r<.77*s)
  const torso=pose.filter(f=>f.tilt>=52&&f.tilt<=117&&Math.abs(f.shoulders.x-f.hips.x)*r>.52*s)
  const wide=torso.filter(f=>f.thighVisible&&f.wide>=150)
  if(torso.length<4||duration(torso)<.16||wide.length<1||
    pose.some(f=>f.floor||f.t>=start&&f.t<=end&&f.contacts?.some(a=>a.id<=16&&a.y>f.hips.y+1.72*s)))continue
  const peak=wide.reduce((a,b)=>a.wide>b.wide?a:b),dir=Math.sign(peak.shoulders.x-peak.hips.x)
  if(torso.some(f=>(f.shoulders.x-f.hips.x)*dir<=0))continue
  const anchors=pose.filter(f=>f.anchor&&f.anchor.y>y+1.98*s&&f.anchor.y<y+3.25*s)
  const support=anchors.length>=3&&duration(anchors)>.14&&anchors.every(f=>
    Math.abs(f.anchor.y-anchors[0].anchor.y)<.24*s&&Math.abs(f.anchor.x-anchors[0].anchor.x)*r<.54*s)
  const free=g.filter(p=>p.free>=11).length>=5,level=torso.filter(f=>Math.abs(f.tilt-90)<20)
  let code,action,da
  if(hoop){
   const around=d.apparatus.filter(p=>inside(p)&&p.count>=33&&p.r>.71*s&&p.r<1.42*s&&
    y-p.y>1.57*s&&y-p.y<2.91*s&&Math.abs(p.x-x)*r<.81*s)
   const near=d.rimView.arcs.filter(p=>inside(p)&&p.hi?.n>=13&&p.hi.bottom<y-.35*s)
   if(around.length>=3&&duration(around)>.21&&free&&level.length>=3&&torso.filter(f=>f.wide>=155).length>=2&&
      around.some(p=>Math.abs(p.x-around[0].x)*r>.36*s)&&
      g.filter(p=>Math.abs(p.base-p.top)<.16).length>=4&&
      d.frames.some(f=>f.t<start&&f.t>start-.54&&f.anchor&&f.anchor.y>y+2*s&&Math.abs(f.anchor.x-x)*r<1.1*s)&&
      d.frames.some(f=>f.t>end&&f.t<end+.43&&f.anchor&&f.anchor.y>y+2*s&&Math.abs(f.anchor.x-x)*r<1.45*s)){
    code='frontFree';action='든 다리 주위 후프'
   }else if(support&&wide.length>=4&&level.length>=3&&near.length>=3&&
      near.some(p=>span(p.hi,r)>.87*s&&Math.abs(mid(p.hi)-x)*r<.55*s)&&
      near.some(p=>(mid(p.hi)-x)*dir*r>1.14*s&&p.t-near[0].t>.14)&&
      torso.filter(f=>f.wrist?.y>f.hips.y+.67*s).length>=2&&
      g.filter(p=>Math.abs(p.base-p.top)<.19).length>=5){
    code='sideHold';action='어깨 위 후프 이동'
   }
  }else if(free&&support){
   const strand=d.strands?.filter(p=>inside(p)&&p.bottom-p.top>.94*s&&Math.abs(p.x-x)*r<1.42*s)||[]
   const bands=g.filter(p=>p.bands?.dir===-dir&&p.bands.peak>=3&&p.bands.rings>=2&&
     (x-p.bands.x)*dir*r>s&&p.bands.y>y+.42*s&&p.bands.y<y+1.96*s)
   if(level.length>=3&&strand.length>=3&&duration(strand)>=.15&&
      strand[0].bottom>y&&strand[0].bottom-strand.at(-1).bottom>1.65*s&&
      strand.every((p,i)=>!i||p.top<strand[i-1].top&&Math.abs(p.x-strand[i-1].x)*r<.76*s)){
    code='frontFree';action='리본 세로 이동'
   }else if(wide.length>=4&&bands.length>=4&&duration(bands)>.21&&
     bands.every((p,i)=>!i||Math.abs(p.bands.x-bands[i-1].bands.x)*r<.59*s&&p.t-bands[i-1].t<.17)&&
     bands.some(p=>p.bands.rings>=3)&&bands.filter(p=>p.bands.peak>=4).length>=3&&
     torso.filter(f=>(f.wrist?.x-f.hips.x)*dir*r>.64*s).length>=3){
    code=level.length>=3?'sideHold':'uprightFree';action='등 쪽 리본 나선'
    const p=bands.find(q=>q.bands.rings>=3)
    da={code:'daSpiral',start:bands[0].t,end:bands.at(-1).t,t:p.t,x:p.bands.x,y:p.bands.y,dbAt:peak.t,
     metric:'스플릿 밸런스 / 몸 뒤 나선 '+bands.length+'프레임',
     why:'몸통과 반대쪽에서 리본의 고리가 이어졌습니다. 신체난도와 시야 밖 조작으로 추정했습니다. 실제 손 위치와 나선 크기를 확인하세요.'}
   }
  }
  if(!code)continue
  const scene={start,end,t:peak.t,...peak.hips}
  out.push({...scene,code,metric:action+' / 다리 윤곽 '+g.length+'프레임',
   why:'지지 다리와 든 다리의 윤곽이 유지되면서 '+action+'이 보였습니다. 다리를 손으로 잡았는지와 발꿈치 높이는 확인이 필요합니다.'})
  if(da)out.push(da)
  const low=f=>f.wide<117&&f.conf>=.4&&f.anchor||f.tilt<45&&f.conf>.47&&f.anchor
  const before=d.frames.findLast(f=>f.t<start&&low(f)),after=d.frames.find(f=>f.t>end&&low(f))
  if(before&&after&&after.t-before.t<.995&&!events.some(e=>e.code==='brief'&&inside(e)))
   out.push({...scene,code:'brief',metric:'최대 유지 '+(after.t-before.t).toFixed(2)+'초',
     why:'다리를 올리기 전과 내린 뒤의 지지 자세 사이가 1초 미만입니다.'})
 }
 return out
}

function brightLine(px,w,h,t,f){
 const n=Math.round(f.size*h*1.6)
 if(n<5)return
 const L=Math.max(4,Math.round(f.hips.x*w-4*n)),R=Math.min(w-5,Math.round(f.hips.x*w+4*n)),B=Math.min(.42*h,Math.round(f.hips.y*h-1.95*n),h-n-1)
 const lum=k=>(px[4*k]+px[4*k+1]*2+px[4*k+2])/4
 let best=0,out
 for(let x=L;x<=R;x++)for(let y=3;y<B;y++){
  const k=y*w+x
  if(lum(k)-Math.max(lum(k+3),lum(k-3))<12)continue
  for(const dx of [-.35,-.2,-.11,-.04,.04,.11,.2,.35]){
   let count=0,score=0
   for(let j=0;j<n;j++){
    if(x+dx*j<3||x+dx*j>w-4)continue
    const u=k+w*j+Math.round(dx*j)
    const v=Math.max(lum(u),lum(u+1))-Math.max(lum(u-3),lum(u+3))
    if(v<12||lum(u)>225)continue
    count++;score+=Math.min(70,v)
   }
   if(count>=.7*n&&score>best){
    best=score;out={x,y,n,count,score:Math.round(score/n),dx}
   }
  }
 }
 return out
}

// A deep front split is a separate box (2.506) from a horizontal
// front split. Require control at both ends of the throw. The apex
// can be outside the image, so identify that uncertainty in the result.
export function deepReception({frames,apparatus,rimView:{legs,arcs}},events){
 const out=[],r=frames[0].ratio
 for(const g of chunks(legs.filter(p=>p.strength>=18&&p.free>=8&&Math.abs(p.base)<.27),.112)){
  if(g.length<9||duration(g)<.44||duration(g)>1.6)continue
  const s=median(g.map(p=>p.size)),y=median(g.map(p=>p.y))
  const poses=frames.filter(within(g[0].t-.15,g.at(-1).t+.08))
  const peak=poses.find(f=>f.tilt>=94&&f.conf>=.34&&f.anchor&&f.shoulders.y>f.hips.y+.072*s&&
    f.wrist?.y<f.hips.y-1.13*s&&f.anchor.y>y+2.05*s&&f.anchor.y<y+3.31*s)
  if(!peak)continue
  const dir=Math.sign(peak.shoulders.x-peak.hips.x),t=peak.t
  const still=g.filter(p=>p.t>=t-.21&&p.t<=t+.32&&p.top*dir>.19&&Math.abs(p.y-y)<.23*s)
  if(still.length<6||duration(still)<.34||still.filter(p=>p.free>=11).length<5||
    !poses.some(f=>f.t<t&&f.anchor&&f.tilt<56&&Math.abs(f.anchor.y-peak.anchor.y)<.45*s)||
    !poses.some(f=>f.t>t&&f.tilt>113&&f.wrist&&f.wrist.y>=f.hips.y+.19*s)||
    veto([...events,...out],t-.48,t+.58,['daCatch','deepFront','frontFree','sideHold','backFree']))continue
  const seen=arcs.filter(q=>q.t>=t-.04&&q.t<t+.65)
  const reception=seen.filter(q=>q.t<=t+.22&&q.waist?.n>=5&&q.mid?.n>=3&&
   (q.mid.r-q.x)*dir*r>.48*s)
  const control=seen.filter(q=>q.t>t+.23&&q.lo?.n>=18&&q.waist?.n>=12&&
    span(q.lo,r)>1.14*s&&span(q.lo,r)<3.35*s&&Math.abs(mid(q.lo)-q.x)*r<1.45*s)
  if(reception.length<2||control.length<3||duration(control)<.082||
    !control.some(q=>Math.abs(mid(q.waist)-q.x)*r>.8*s))continue
  const reach=frames.filter(f=>f.t>=t-2.24&&f.t<=t-1.49&&f.tilt<18&&f.conf>.43&&
    f.wrist?.y<f.shoulders.y-.8*f.size)
  const up=reach[0]
  if(!up||t-up.t<1.64||reach.length<3||duration(reach)<.16||
    !frames.some(f=>f.t>=up.t-.52&&f.t<up.t&&f.wrist?.y>f.hips.y+.06*f.size)||
    !apparatus.some(p=>p.t>=up.t-.52&&p.t<up.t&&p.r&&p.count>=27&&p.gap<.4)||
    !frames.some(f=>f.t>up.t+.45&&f.t<t-.45&&f.tilt<22&&f.wrist?.y>=f.shoulders.y)||
    frames.some(f=>f.t>up.t&&f.t<t-.35&&f.tilt>82&&f.conf>.32)||
    apparatus.some(p=>p.t>up.t+.55&&p.t<t-.2&&p.r&&p.gap<.32&&p.count>=31))continue
  const start=still[0].t,end=still.at(-1).t
  out.push({code:'deepFront',t,start,end,...peak.hips,metric:'프런트 스플릿 / 상체가 수평 아래',
    why:'고정된 지지발 위에서 다리 윤곽이 유지되고, 어깨가 골반보다 낮아진 동안 후프 가장자리가 나타났습니다. 몸통과 다리 각도를 확인하세요.'})
  const contact=reception.find(p=>p.t<=end)
  if(contact&&(peak.wrist.x-peak.hips.x)*dir*r>1.05*s&&
   poses.filter(f=>Math.abs(f.t-t)<.17&&f.wrist&&f.tilt>88&&(f.wrist.x-f.hips.x)*dir*r>1.03*s).length>=2){
   out.push({code:'daCatch',t:contact.t,x:peak.wrist.x,y:peak.wrist.y,dbAt:t,airReview:true,
    start:t,end:Math.min(end,reception.at(-1).t),
    metric:'등 뒤 받기 추정 / 던지기부터 약 '+(t-up.t).toFixed(2)+'초',
    why:'팔을 위로 뻗은 뒤 다시 내리고, 상체를 젖힌 상태에서 뻗은 팔 쪽으로 후프 가장자리가 나타났습니다. 비행 정점은 화면 밖이므로 높이와 시야 밖 받기를 확인하세요.'})
  }
 }
 return out
}

// A change to a wide camera is not itself proof of a throw. Match the
// rising edge with a sequence of high descending edges over the performer.
// A cut during the airborne rotations is a veto, never a missing half-turn.
export function edgeFlights({frames,rimView,apparatus,w,h},events){
 const out=[],s=Math.min(1,480/Math.max(w,h)),H=Math.round(h*s),W=Math.round(w*s)
 for(const g of chunks(rimView.distant,.116)){
  if(g.length<20||duration(g)<1.37||duration(g)>4.86)continue
  const turns=periodRun(g)
  if(!turns||turns.rotations<2)continue
  const lo=g[0].t,hi=g.at(-1).t,base=median(g.map(p=>p.b-p.a))
  const path=g.filter(within(turns.start,turns.end))
  const feet=frames.filter(f=>f.t>=turns.start&&f.t<=turns.end&&f.anchor&&f.conf>=.26&&f.tilt<35&&
   g.some(p=>Math.abs(p.t-f.t)<.066&&Math.abs(p.x-f.hips.x*W)<.68*base))
  if(feet.length<7||duration(feet)<.65*duration(path)||veto([...events,...out],lo-.5,hi+.83,['daCatch','daThrow']))continue
  const seen=rimView.sky.filter(p=>p.t>lo-.23&&p.t<hi+.1&&p.score>=39&&p.count>=.76*p.n&&p.n>.29*base&&
    Math.abs(p.dx)<.21&&p.y+p.n<median(g.map(q=>q.a))-2.05*base)
  const fall=chunks(seen.filter(p=>p.t>=turns.end-.36),.113).find(seq=>seq.length>=5&&
    seq[0].y<.13*H&&seq.at(-1).y-seq[0].y>1.13*base&&duration(seq)>.198&&seq.every((p,i)=>
     Math.abs(p.x-g.at(-1).x)<1.04*base&&(!i||p.y>=seq[i-1].y-1&&Math.abs(p.x-seq[i-1].x)<.21*base)))
  if(!fall)continue
  const high=seen.find(p=>p.t<turns.start&&p.y<.16*H&&Math.abs(p.x-g[0].x)<base&&
    Math.abs(p.x-fall[0].x)<1.34*base&&fall[0].t-p.t>=1.21)
  const receive=apparatus.filter(p=>p.r&&p.count>=32&&p.gap<.31&&p.t>=fall.at(-1).t&&p.t<=hi+.97)
  if(!high||receive.length<2||receive[1].t-receive[0].t>.24||
    !frames.some(f=>f.t>=fall[0].t-.1&&f.t<hi+.13&&f.wrist?.y<f.shoulders.y-.8*f.size))continue
  const floor=frames.filter(f=>f.t>=lo-.85&&f.t<lo&&f.tilt>134&&f.conf>.27&&f.wrist?.y>f.hips.y+1.32*f.size)
  const axis=floor.length>=3&&floor.some(f=>f.wide>149)&&duration(floor)>.22
  const p=path[path.length>>1]
  out.push({code:'risk',start:axis?floor[0].t:high.t,end:receive[0].t,t:p.t,x:p.x/W,y:(p.a+p.b)/2/H,
    ...(axis?{axisRelease:true}:turns.rotations>=3?{extraTurn:true}:{}),
    metric:(axis?'옆돌기와 회전축 변화 / ':'')+'비행 중 '+(axis?2:Math.min(3,turns.rotations))+'회전',
    why:'높은 후프 옆면과 하강 경로 사이에서 상체 너비와 면적이 반복해 변했습니다. 팔을 뻗은 뒤 다시 잡은 후프를 확인했습니다. 화면 전환 중 던지기와 받기는 검토가 필요합니다.'})
 }
 return out
}

// A close camera can crop the apex of the throw. Inspect the rim near
// both edges of the flight only after finding successive inversions.
function rollGroups(frames){
 const dips=chunks(frames.filter(f=>f.conf>.26&&!f.anchor&&f.hips.y>.54&&
  f.tilt>=135&&f.shoulders.y>f.hips.y+.55*f.size),.24)
 const sequences=[]
 for(const g of dips){
  const p=g.reduce((a,b)=>a.tilt>b.tilt?a:b)
  const last=sequences.at(-1)?.at(-1)
  if(!last||p.t-last.t>1.04||p.t-last.t<.37||
    !frames.some(f=>f.t>last.t&&f.t<p.t&&f.tilt<51&&f.conf>=.28))sequences.push([])
  sequences.at(-1).push(p)
 }
 return sequences.filter(g=>g.length>=2&&g.length<=4&&g[0].tilt>153)
}
export function rollPlan(frames,seconds){
 const net=new Map()
 for(const g of rollGroups(frames)){
  const size=median(g.map(p=>p.size))
  for(const f of [g[0],g.at(-1)]){
   const release=f===g[0]
   const a=release?f.t-1.16:f.t-.19,b=release?f.t-.29:f.t+.67
   for(let j=Math.max(0,Math.round(a*20));j<=b*20&&net.size<155&&j/20<seconds;j++){
    const near=frames.filter(p=>Math.abs(p.t-j/20)<.16&&p.conf>.26)
    if(near.length)net.set(j/20,{size:size*.64,hips:{x:median(near.map(p=>p.hips.x)),y:median(near.map(p=>p.hips.y))}})
   }
  }
 }
 return net
}
export function rollEdge(px,w,h,t,p){
 const q=brightLine(px,w,h,t,p)
 if(!q||q.score<19||q.count<.72*q.n)return
 return {t,x:q.x/w,y:q.y/h,len:q.n/h,score:q.score}
}
function validRollEdges(rows,seconds){
 return rows==null||Array.isArray(rows)&&rows.length<=155&&rows.every((p,i)=>p&&
  Number.isFinite(p.t)&&p.t>=0&&p.t<=seconds&&(!i||p.t-rows[i-1].t>.048)&&
  [p.x,p.y,p.len].every(n=>Number.isFinite(n)&&n>0&&n<=1)&&p.y<=.43&&
  Number.isInteger(p.score)&&p.score>=19&&p.score<=70)
}
export function rollFlightsClose({frames,rimView,apparatus,cycle},events){
 const out=[],edges=rimView?.rollEdges
 if(!edges?.length||cycle==='2022'||!frames.length)return out
 const r=frames[0].ratio
 for(const g of rollGroups(frames)){
  const a=g[0],b=g.at(-1)
  const poses=frames.filter(within(a.t-.48,b.t+.55))
  if(poses.some((p,i)=>i&&p.t-poses[i-1].t>.245)||
    g.slice(0,2).some(q=>!poses.some(p=>Math.abs(p.t-q.t)<.22&&p.wrist&&p.wrist.y>p.hips.y+.89*p.size))||
    poses.some(f=>f.t>a.t&&f.t<b.t&&f.anchor))continue
  const first=edges.filter(p=>p.t>=a.t-1.16&&p.t<=a.t-.34&&p.score>=19)
  const last=edges.filter(p=>p.t>=b.t-.09&&p.t<=b.t+.58&&p.score>=29)
  const up=first.find(p=>p.score>=37&&p.y<.16&&first.some(q=>q.t<p.t&&p.t-q.t<.115&&
    q.y-p.y>1.18*p.len&&Math.abs(p.x-q.x)*r<1.45*p.len))
  const down=last.find(p=>p.y<.16&&last.some(q=>q.t>p.t&&q.t-p.t<.115&&
    q.y-p.y>1.16*p.len&&Math.abs(p.x-q.x)*r<1.32*p.len))
  if(!up||!down||down.t-up.t<1.84||down.t-up.t>3.21||
    veto([...events,...out],up.t-.18,down.t+.51,['daThrow','daCatch','daAxis']))continue
  const launch=frames.find(f=>Math.abs(f.t-up.t)<.19&&f.tilt<28&&f.conf>.46&&
   f.wrist&&f.wrist.y<f.shoulders.y-.21*f.size&&Math.abs(f.wrist.x-up.x)*r<1.6*f.size)
  if(!launch||!apparatus.some(p=>p.r&&p.t>=launch.t-.86&&p.t<=launch.t&&p.count>=25&&
    Math.abs(p.x-launch.hips.x)*r<2.6*launch.size))continue
  const catchPose=frames.filter(f=>f.t>=down.t&&f.t<down.t+.51&&f.conf>.33&&!f.anchor&&
   f.tilt>55&&f.tilt<110&&f.wrist&&f.wrist.y<f.hips.y-.62*f.size&&
   Math.abs(f.wrist.x-down.x)*r<1.2*f.size)
  if(catchPose.length<2||duration(catchPose)<.08)continue
  const end=catchPose.at(-1).t,body=poses.filter(within(a.t,end))
  // Count a complete return to upright. The final tuck into a floor
  // catch is not by itself proof of another 360° or of a series bonus.
  const complete=g.filter((f,i)=>body.some(p=>p.t>f.t&&p.t<(g[i+1]?.t??end)&&p.tilt<44&&
   body.some(q=>q.t>f.t&&q.t<p.t&&q.tilt>62&&q.tilt<112&&q.shoulders.y>f.hips.y)))
  if(complete.length<2||complete[0]!==a||complete[1]!==g[1])continue
  out.push({code:'risk',start:Math.min(launch.t,up.t),end,t:g[1].t,...g[1].hips,
    ...(complete.length>=3?{extraTurn:true}:{}),
    metric:'연속 구르기 '+Math.min(3,complete.length)+'회 / 비행 '+(down.t-up.t).toFixed(2)+'초 이상',
    why:'후프 테두리가 화면 위로 올라갔다가 내려오고 손이 받는 위치에 도달했습니다. 상체가 다시 선 구르기만 셌습니다. 화면 밖 높이와 받기를 확인하세요.'})
 }
 return out
}

// A tracked hoop can change from a full ellipse in the close shot to
// a narrow bright edge in the wide shot. Never compare pixel heights
// across a cut. The wide shot must independently show an ascent, apex,
// descent and two rotations *before* the catch.
export function projectedTurns(g,frames,W){
 if(g.length<17||duration(g)<.67)return
 const scale=median(g.map(p=>p.b-p.a))
 const peaks=[]
 for(let j=2;j<g.length-2;j++){
  const p=g[j],value=q=>q.width+2*q.mass/scale
  if(value(p)<value(g[j-1])||value(p)<=value(g[j+1]))continue
  const lows=[g.slice(j-3<0?0:j-3,j),g.slice(j+1,j+4)].map(side=>side.reduce((a,b)=>value(a)<value(b)?a:b))
  if(lows.some(q=>p.width-q.width<.103*scale||p.mass<q.mass*1.09))continue
  peaks.push(p)
 }
 for(let j=0;j+4<peaks.length;j++){
  const run=peaks.slice(j,j+5),start=run[0].t,end=run[4].t
  const dt=run.slice(1).map((p,k)=>p.t-run[k].t)
  if(dt.some(v=>v<.135||v>.32)||Math.max(...dt)-Math.min(...dt)>.106)continue
  const rows=g.filter(within(start,end))
  if(rows.some((q,k)=>q.b-q.a<.76*scale||q.b-q.a>1.26*scale||
     k&&(q.t-rows[k-1].t>.077||Math.abs(q.x-rows[k-1].x)>.28*scale)))continue
  const pose=frames.filter(within(start-.07,end+.07))
  if(pose.length<7||duration(pose)<.66||pose.some((f,k)=>!f.anchor||f.tilt>28||
    k&&f.t-pose[k-1].t>.16||!rows.some(p=>Math.abs(f.t-p.t)<.077&&Math.abs(p.x-f.hips.x*W)<.43*scale)))continue
  // Each pair of broad silhouettes must be separated by a narrow one.
  // Also require independent reversals of the shoulder orientation.
  const facing=pose.filter(f=>f.conf>.37&&Math.abs(f.facing)>.36)
  const changes=facing.filter((p,k)=>k&&p.facing*facing[k-1].facing<0)
  if(changes.length<3||duration(changes)<.34||!dt.every((_,k)=>rows.some(p=>p.t>run[k].t&&p.t<run[k+1].t&&
      p.width<=Math.min(run[k].width,run[k+1].width)-.1*scale&&p.mass<Math.min(run[k].mass,run[k+1].mass)*.91)))continue
  return {start,end,peak:run[2],scale}
 }
}
function crossingFlight(d,at,H,W){
 const {frames,rimView:{sky,distant},apparatus}=d
 for(const track of chunks(distant.filter(within(at+.15,at+3.2)),.11)){
  if(track.length<25)continue
  const turns=projectedTurns(track,frames,W)
  if(!turns||turns.start-at>1.45)continue
  const {start,end,scale}=turns
  const path=sky.filter(p=>p.t>=at+.12&&p.t<=at+3.15&&p.score>=35&&p.count>=p.n*.68&&
    p.n>=scale*.24&&p.n<=scale*.72&&track.some(a=>Math.abs(p.t-a.t)<.09&&Math.abs(p.x-a.x)<.94*scale))
  // Discard a fixed bright sign near the top edge. A proposed apex
  // needs two-sided support and a physical approach and departure.
  for(const top of path.filter(p=>p.t>=start&&p.t<=end)){
   const near=path.filter(p=>Math.abs(p.t-top.t)<=1.18&&p.y>=top.y-3&&
    Math.abs(p.x-top.x)<=scale*(.58+Math.abs(p.t-top.t)))
   const rise=near.filter(p=>p.t<top.t),fall=near.filter(p=>p.t>top.t)
   if(rise.length<9||fall.length<9||rise[0].t>start-.1||fall.at(-1).t<end+.16||
      top.t-rise[0].t<.48||fall.at(-1).t-top.t<.48||rise[0].y-top.y<1.6*scale||
      fall.at(-1).y-top.y<1.6*scale||top.y+top.n>median(track.map(p=>p.a))-2.2*scale||
      near.some((p,k)=>k&&(p.t-near[k-1].t>.164||Math.abs(p.x-near[k-1].x)>.5*scale||
       (p.y-near[k-1].y)*(p.t<=top.t?1:-1)>scale*.16)))continue
   const last=fall.at(-1)
   const up=frames.filter(f=>f.t>=last.t-.13&&f.t<=last.t+.29&&f.conf>.32&&f.wrist?.y<f.shoulders.y-.7*f.size&&
      Math.abs(f.wrist.x*W-last.x)<.78*scale&&f.wrist.y*H>last.y)
   if(up.length<3||duration(up)<.15)continue
   const caught=apparatus.filter(p=>p.t>=up[0].t&&p.t<=last.t+1.02&&p.r>0&&p.count>=26&&p.hands>=1&&p.gap<.26)
   if(!caught.some((p,k)=>k&&p.t-caught[k-1].t<=.15&&Math.abs(p.r/caught[k-1].r-1)<.37))continue
   return {turns,high:near.length,receive:caught[0].t}
  }
 }
}
export function cartwheelFlight(d,events){
 if(d.cycle==='2022'||d.type!=='후프'||!d.rimView?.sky?.length||!d.rimView.distant?.length||
   !d.actionView?.length||!d.apparatus?.length)return []
 const {frames,actionView,apparatus,w,h}=d,zoom=Math.min(1,480/Math.max(w,h)),H=Math.round(h*zoom),W=Math.round(w*zoom)
 const out=[]
 for(const ring of apparatus){
  if(!ring.r||ring.hands!==0||ring.count<26||ring.by<.25||ring.by>1.55||Math.abs(ring.bx)>1.55)continue
  const t=ring.t,g=frames.filter(within(t-.27,t+.36))
  const inverted=g.filter(f=>f.tilt>=150&&f.conf>.32&&f.wrist?.y>f.hips.y+1.32*f.size)
  const support=inverted.filter(f=>f.wrists?.length===2&&f.wrists.every(w=>w.y>f.hips.y+1.21*f.size))
  if(inverted.length<4||support.length<2||!inverted.some(f=>f.wide>=148&&f.leg?.y<f.hips.y-.32*f.size)||
    !frames.some(f=>f.t>=t-1&&f.t<t-.26&&f.anchor&&f.tilt<28)||
    !frames.some(f=>f.t>=t+.3&&f.t<=t+.85&&f.anchor&&f.tilt<25))continue
  const rim=actionView.find(p=>p.t>t&&p.t<=t+.26&&p.rim?.[0]?.length&&p.rim[0][1]<-28&&
    p.rim[0][3]+p.rim[0][4]>=15&&Math.abs(p.rim[0][0])<=p.rim[0][2]+10&&p.y+p.rim[0][1]*p.s/24<ring.y-ring.r*1.5)
  if(!rim||veto([...events,...out],t-.4,t+1.8,['daCatch','daThrow']))continue
  const pass=crossingFlight(d,rim.t,H,W)
  if(!pass||veto([...events,...out],t,pass.receive,['daCatch','daThrow']))continue
  const {turns:{peak},high,receive}=pass
  out.push({code:'risk',start:inverted[0].t,end:receive,t:peak.t,x:peak.x/W,y:(peak.a+peak.b)/2/H,
    axisRelease:true,footRelease:true,metric:'옆돌기 발 던지기 / 비행 '+high+'장 / 두 바퀴 / 후프 회수',
    why:'양손을 짚은 채 다리 쪽에서 후프가 올라갔습니다. 원경에서 상승과 하강 사이 몸통 너비와 면적의 변화, 어깨 방향과 받기를 확인했습니다. 카메라 전환 전후의 연결을 확인하세요.'})
 }
 return out
}

// At long range the bright near-horizontal rim is often only one pixel
// thick. Find pairs of opposing vertical gradients, then test the two
// sides against an ellipse. Neither a single segment of a sign nor an
// ellipse at a fixed screen coordinate is a flight.
export function distantRings(px,w,h,f){
 const u=f.size*h,cx=f.hips.x*w
 if(u<5||u>26)return []
 const dx=Math.ceil(u*6.5),top=Math.floor(f.hips.y*h-u*1.6)
 const left=Math.max(3,Math.floor(cx-dx)),right=Math.min(w-3,Math.ceil(cx+dx))
 const luma=(x,y)=>{
  const k=4*(y*w+x)
  return (px[k]+2*px[k+1]+px[k+2])>>2
 }
 const hits=new Uint8Array(w*h),seeds=[]
 const lower=Math.max(7,Math.floor(u*.98)),upper=Math.min(40,Math.ceil(u*2.42))
 for(let y=3;y<top+u&&y<h-3;y++){
  const strips=[]
  for(let x=left;x<right;x++){
   const a=luma(x,y)
   if(a<42)continue
   const v=Math.max(Math.min(a-luma(x,y-2),a-luma(x,y+2)),
     Math.min(a-luma(x-2,y),a-luma(x+2,y)))
   if(v<16)continue
   hits[y*w+x]=Math.min(80,v)
   if(y>top||Math.min(a-luma(x,y-2),a-luma(x,y+2))<18||
      a<luma(x,y-1)||a<=luma(x,y+1))continue
   strips.push(x)
  }
  if(strips.length>24)continue
  for(let i=0;i<strips.length;i++)for(let j=i+1;j<strips.length;j++){
   const a=strips[i],b=strips[j],diam=b-a
   if(diam<lower||diam>upper)continue
   seeds.push({x:Math.round((a+b)/2),y,r:Math.round(diam/2),q:Math.min(hits[w*y+a],hits[w*y+b])})
  }
 }
 const best=[],tried=new Set()
 for(const p of seeds.sort((a,b)=>b.q-a.q).slice(0,240)){
  for(const k of [.58,.8,1])for(const shift of [-1,0,1]){
   const {x,r}=p,y=p.y+shift,b=Math.round(r*k)
   const id=((w*y+x)*32+r)*32+b
   if(x<=r+2||x>=w-r-2||y<=b+2||y>=h-b-2||tried.has(id))continue
   tried.add(id)
   let n=0,power=0,quadrants=0,inside=0
   for(let j=0;j<24;j++){
    const [c,s]=rimAngles[j],i=w*(y+Math.round(s*b))+x+Math.round(c*r)
    const v=Math.max(hits[i],hits[i+1],hits[i-1],hits[i+w],hits[i-w])
    if(v){power+=v;n++;quadrants|=1<<(j>>2)}
    if(hits[w*(y+Math.round(s*b*.56))+x+Math.round(c*r*.56)])inside++
   }
   if(n>=14&&inside<=6&&(quadrants&9)===9&&(quadrants&6)&&(quadrants&48))best.push([x,y,r,b,n,power-45*inside])
  }
 }
 const out=[]
 for(const q of best.sort((a,b)=>b[4]+b[5]/100-a[4]-a[5]/100)){
  if(out.every(p=>Math.hypot(q[0]-p[0],q[1]-p[1])>.7*q[2]))out.push(q)
  if(out.length===9)break
 }
 return out
}
const rimAngles=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
// A low contrast rim can have negative power (14 × 16 minus 6 × 45).
// Preserve that measurement on reload. Flight tests require power > 370.
function validRings(a,seconds){
 return a==null||Array.isArray(a)&&a.length<=420&&a.every((p,i)=>p&&Number.isFinite(p.t)&&
  p.t>=0&&p.t<=seconds&&(!i||p.t-a[i-1].t>.048)&&Array.isArray(p.rings)&&p.rings.length<=9&&
  p.rings.every(r=>Array.isArray(r)&&r.length===6&&r.every((v,j)=>Number.isInteger(v)&&
   v>=[0,0,4,2,14,-46][j]&&v<=[480,480,20,20,24,1920][j])&&r[3]<=r[2]))
}

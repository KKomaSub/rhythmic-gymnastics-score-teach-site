// The main tracker deliberately rejects abrupt changes of scale. At an
// edit just before reception, locate the athlete afresh in the whole image.
// Do not extrapolate wrist coordinates or the projectile across an edit.
import {highPaths} from './apparatus-view.mjs?v=261220e'
import {viewCycles} from './air-turns.mjs?v=261220e'
const median=g=>[...g].sort((a,b)=>a-b)[g.length>>1]
const inside=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
export function flightWindows(d){
 const r=d.w/d.h,arcs=[]
 if(!['곤봉','볼'].includes(d.type)||d.cycle==='2022')return arcs
 for(const {g,peak,top} of highPaths(d.objectView?.sky,r)){
  const a=g[0],z=g.at(-1)
  if(g.length<19||z.t-a.t<1.16||Math.min(z.t-peak,peak-a.t)<.4||g.some((p,j)=>j&&p.t-g[j-1].t>.26))continue
  const frames=d.frames.filter(inside(a.t-.02,z.t+.02))
  if(frames.length<7)continue
  const s=median(frames.map(f=>f.size)),x=median(frames.map(f=>f.hips.x)),y=median(frames.map(f=>f.hips.y))
  if(!(s>.016&&s<.112&&y-top.y>9.25*s&&Math.abs(top.x-x)*r<6*s&&
    Math.abs(z.x-frames.at(-1).hips.x)*r<3.75*s&&Math.abs(a.x-frames[0].hips.x)*r<5*s&&
    a.y-top.y>3*s&&z.y-top.y>3*s))continue
  arcs.push({g,peak,top,a,z,s,x,y,frames})
 }
 return arcs
}
export function returnTimes(d){
 const set=new Set()
 for(const {z} of flightWindows(d)){
  for(let j=-1;j<=16;j++){
   const t=(Math.round(z.t*20)+j)/20
   if(t<d.duration-.005&&t>=0&&set.size<420)set.add(t)
  }
 }
 return [...set].sort((a,b)=>a-b)
}

// Find thin high-chroma objects that moved in the camera frame. Saturated
// lettering is common above the mat, so compare the previous image and
// reject static or excessively large components. No preset club colour.
export function changingEnds(src,old,w,h,p){
 const marks=[],rgb=src
 if(!old)return marks
 const unit=p.s*h/24,cx=Math.round(p.x*w),cy=Math.round(p.y*h)
 const left=Math.max(2,Math.floor(cx-68*unit)),right=Math.min(w-3,Math.ceil(cx+68*unit))
 const top=Math.max(2,Math.floor(cy-96*unit)),bottom=Math.min(h-3,Math.ceil(cy+60*unit))
 const W=right-left+1
 if(W<=1||bottom<=top)return marks
 const mask=new Uint8Array(W*(bottom-top+1))
 let changes=0
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const k=(y*w+x)*4,r=rgb[k],g=rgb[k+1],b=rgb[k+2],bright=Math.max(r,g,b)
  const diff=Math.max(Math.abs(r-old[k]),Math.abs(g-old[k+1]),Math.abs(b-old[k+2]))
  if(diff<35)continue
  changes++
  if(bright<86||bright-Math.min(r,g,b)<44)continue
  mask[(y-top)*W+x-left]=1
 }
 if(changes>mask.length*.48)return marks
 const queue=[]
 for(let i=0;i<mask.length;i++){
  if(!mask[i])continue
  queue.length=0;queue.push(i);mask[i]=0
  let u=0,v=0,r=0,g=0,b=0,a=right,z=left,l=bottom,h1=top
  for(let m=0;m<queue.length;m++){
   const j=queue[m],x=j%W+left,y=Math.floor(j/W)+top,k=(y*w+x)*4
   u+=x;v+=y;r+=rgb[k];g+=rgb[k+1];b+=rgb[k+2]
   a=Math.min(a,x);z=Math.max(z,x);l=Math.min(l,y);h1=Math.max(h1,y)
   for(const t of [j-W,j+W,x>left?j-1:j,x<right?j+1:j]){
    if(mask[t]){mask[t]=0;queue.push(t)}
   }
  }
  const n=queue.length,wide=(z-a+1)/unit,tall=(h1-l+1)/unit
  if(n<Math.max(3,unit*unit*.62)||wide>16||tall>30||wide*tall>180)continue
  marks.push([(u/n-cx)/unit,(v/n-cy)/unit,Math.min(220,n/unit/unit*5),wide,tall,r/n,g/n,b/n].map(Math.round))
 }
 return marks.sort((a,b)=>b[2]-a[2]).slice(0,36)
}

export function validReturns(rows,type,duration){
 if(!Array.isArray(rows)||rows.length>420||!['곤봉','볼'].includes(type))return false
 const shape=(list,max,limits)=>Array.isArray(list)&&list.length<=max&&list.every(a=>
  Array.isArray(a)&&a.length===limits.length&&a.every((x,i)=>Number.isInteger(x)&&x>=(limits[i]<0?limits[i]:0)&&x<=Math.abs(limits[i])))
 const fields=type==='곤봉'?['spots','moves']:['disks']
 return rows.every((p,j)=>p&&Object.keys(p).every(k=>['t','x','y','s','hands','tilt',...fields].includes(k))&&
  [p.t,p.x,p.y,p.s].every(Number.isFinite)&&p.t>=0&&p.t<=duration&&Math.abs(20*p.t-Math.round(20*p.t))<.00001&&
  (!j||p.t-rows[j-1].t>.049)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&p.s>=.026&&p.s<=.32&&
  Number.isInteger(p.tilt)&&p.tilt>=0&&p.tilt<=180&&shape(p.hands,2,[-68,-68])&&
  (type==='곤봉'?shape(p.spots,18,[-68,-68,160,8,255,255,255])&&shape(p.moves,36,[-72,-100,220,16,30,255,255,255]):
    shape(p.disks,7,[-62,-62,6,125,255,255,255])&&p.disks.every(q=>q[2]>=4)))
}
const mag=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const colour=(a,b)=>{
 const [r,g,v]=a.slice(-3),[x,y,z]=b.slice(-3)
 return Math.hypot((r-g)-(x-y),(v-g)-(z-y))
}
const handHeight=(p,h)=>p.y+p.s*h[1]/24
// A high hand alone is also seen during the throw and during preparation.
// Require a descending shaft not present in the preceding frame, a free
// receiving hand, then coordinated lowering while the other club stays
// in the other hand. All measurements of contact use a single camera.
export function clubContact(rows,r){
 const bar=p=>p.moves.filter(([x,y,q,w,h])=>y<=-42&&q>=26&&h>=8&&h>=w*2.1&&w<=7)
 const occupied=(p,h)=>p.moves.filter(q=>q[2]>=28&&mag(q,h)<=15&&q[3]>=2&&q[4]>=2)
 const aligned=(p,v)=>p.spots.some(u=>u[2]>=62&&mag(v,u)<6&&colour(v,u)<96)
 for(let i=1;i+2<rows.length;i++){
  const [a,b,c,d]=rows.slice(i-1,i+3)
  if([b,c,d].some((p,j)=>p.t-[a,b,c][j].t>.062||Math.abs(p.s/a.s-1)>.39||
    p.tilt>35||Math.hypot((p.x-a.x)*r,p.y-a.y)>.62*a.s))continue
  if(a.hands.length!==2||b.hands.length!==2||c.hands.length!==2)continue
  for(const h of b.hands){
   if(h[1]>-34)continue
   const other=b.hands.find(q=>mag(q,h)>22)
   const cap=other&&occupied(b,other).find(q=>aligned(b,q)&&[a,c].every(p=>p.hands.some(g=>mag(g,other)<15&&
    occupied(p,g).some(u=>colour(u,q)<86&&(p===c||aligned(p,u))))))
   if(!cap)continue
   const h0=a.hands.find(g=>mag(g,h)<13&&g[1]<=-37)
   const h1=c.hands.find(g=>mag(g,h)<22&&g[1]>=h[1]+6)
   const h2=h1&&d.hands.find(g=>mag(g,h1)<23&&handHeight(d,g)>handHeight(c,h1)+.16*b.s)
   if(!h0||!h1||!h2||handHeight(c,h1)-handHeight(b,h)<.34*b.s)continue
   for(const p of bar(a))for(const q of bar(b)){
    const drop=(handHeight(b,q)-handHeight(a,p))/b.s
    const u=(b.x-a.x)*r+(q[0]*b.s-p[0]*a.s)/24
    if(Math.abs(p[0]-h0[0])>9||Math.abs(q[0]-h[0])>8||drop<.45||drop>2.6||
      Math.abs(u)>.59*b.s||colour(p,q)>58||h0[1]-p[1]<30||h[1]-q[1]<10||h[1]-q[1]>30||
      h0[1]-p[1]<h[1]-q[1]+7)continue
    if(bar(c).some(v=>colour(v,q)<55&&v[1]<h1[1]-23&&Math.abs(v[0]-q[0])<9))continue
    return {t:b.t,end:d.t,x:b.x+h[0]*b.s/(24*r),y:handHeight(b,h)}
   }
  }
 }
}
const active=(e,a,z)=>(e.start??e.t)<=z&&(e.end??e.t)>=a
export function returnDecisions(d,events,rules){
 if(!d.actionView?.length||!d.objectView?.sky?.length||!['곤봉','볼'].includes(d.type)||d.cycle==='2022')return []
 const out=[],r=d.w/d.h
 for(const {a,z,g,top,peak,frames,s} of flightWindows(d)){
  if([...events,...out].some(e=>active(e,a.t-.06,z.t+.48)&&
   (e.code==='risk'||/^da(Catch|Throw|TwinThrow|BallRebound)/.test(e.code))))continue
  const local=(d.returnView||[]).filter(inside(z.t-.05,z.t+.74))
  const hand=d.type==='곤봉'&&clubContact(local,r)
  const end=hand?hand.end:z.t
  const review=events.find(e=>e.code==='flightReview'&&active(e,a.t,z.t))
  const metric='상승과 하강 '+g.length+'장'+(hand?' / 손과 곤봉 회수':'')
  const conflict=events.some(e=>active(e,a.t-.13,end+.35)&&
   (/^(?:drop|fall|support|catch|step|handReview)/.test(e.code)||rules[e.code]?.[2]>0))
  if(hand&&!conflict&&!events.some(e=>e.code==='risk'&&!e.axisRelease&&!e.linkedRoll)&&
     !out.some(e=>e.code==='risk')&&g.length>=23&&g.every((p,i)=>!i||p.t-g[i-1].t<.226)){
   const rows=d.actionView.filter(inside(a.t,z.t)),cycles=viewCycles(rows)
   if(cycles&&cycles.start<=peak+.12&&cycles.end>=peak-.12){
    const part=frames.filter(inside(cycles.start-.05,cycles.end+.05))
    if(part.length>=6&&part.filter(f=>f.anchor).length>=.76*part.length&&
      part.every((f,i)=>f.tilt<=31&&Math.abs(f.size/s-1)<.4&&(!i||f.t-part[i-1].t<.22))&&
      part.filter(f=>Math.abs(f.facing)<.24).length>=2&&part.filter(f=>Math.abs(f.facing)>.37).length>=2){
     out.push({code:'risk',start:a.t,t:top.t,end,x:top.x,y:top.y,metric:metric+' / 두 바퀴',
      why:'비행 중 상체 앞뒤가 두 번 교차해 돌아왔습니다. 다시 찾은 손에 곤봉이 내려온 뒤 반대 손의 곤봉과 함께 내리는 구간까지 확인했습니다.'})
     if(review)events.splice(events.indexOf(review),1)
     continue
    }
   }
  }
  if(!review)out.push({code:'flightReview',start:a.t,t:top.t,end,x:top.x,y:top.y,metric,
   why:hand?'높이 던진 곤봉을 다시 받았습니다. 독립적인 두 가지 난도 기준과 비행 중 회전을 확인하세요.':
    '상승과 하강 궤적이 이어졌습니다. 놓는 위치와 받기, 추가 기준을 함께 확인할 수 없어 점수를 보류했습니다.'})
 }
 return out
}

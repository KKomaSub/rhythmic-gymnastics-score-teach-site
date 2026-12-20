// Recover a near-vertical leg line independently of the pose engine.
// When the raised leg is mistaken for the upper body, its keypoints can
// oscillate even with one fixed foot. Track the axis and the torso bulk
// in the original crop instead. Output contains no image pixels.
export function columnProfile(pixels){
 const w=72,mask=new Uint8Array(w*w)
 const floor=new Int16Array(w),yuv=new Uint16Array(w*w)
 // The lighter, smooth side is usually the carpet. Local contrast
 // also works against a dark broadcast background above the carpet.
 for(let y=0;y<w;y++){
  let a=0,b=0
  for(let x=0;x<w;x++){
   const k=1152*y+x*8
   if(!pixels[k+3])continue
   const l=(pixels[k]+pixels[k+1]*2+pixels[k+2])>>2
   if(x<8)a+=l
   if(x>=64)b+=l
   yuv[72*y+x]=l
  }
  floor[y]=Math.max(a,b)>>3
  if(floor[y]<132)continue
  const v=floor[y]-Math.max(32,floor[y]>>2)
  for(let x=1;x<w-1;x++)if(yuv[72*y+x]>0&&yuv[72*y+x]<v)mask[72*y+x]=1
 }
 const foreground=new Uint8Array(w*w)
 // Ignore the arena behind a sloping carpet edge. Require at least one
 // patch of mat above the torso *and* a second patch below, column by column.
 for(let x=4;x<68;x++){
  let from=58,to=0
  for(let y=8;y<=67;y++){
   const k=y*w+x
   if(yuv[k]>=152&&yuv[k-w]>=149&&yuv[k-1]>=143){
    from=Math.min(from,y)
    to=y
   }
  }
  for(let y=from+1;y<to;y++)foreground[y*w+x]=mask[y*w+x]
 }
 const tracks=[]
 for(let y=7;y<68;y+=2){
  const row=[]
  if(floor[y]>=132||y<35){
   let start=-1
   for(let x=11;x<=61;x++){
    const k=w*y+x
    const contrast=yuv[k]>63&&yuv[k]<182&&yuv[k]>Math.max(yuv[k-7],yuv[k+7])+31
    if(x<61&&(y<35&&contrast||mask[k]&&(y>=35||yuv[k]>43))){
     if(start===-1)start=x
    }else if(start!==-1){
     if(x-start>=2&&x-start<=11&&x<61&&start>11)row.push({x:(start+x-1)/2,width:x-start})
     start=-1
    }
   }
  }
  tracks.push({y,row})
 }
 function leg(up){
  let best=0,x=0,d=0,end=0
  const slice=tracks.filter(p=>up?p.y<32:p.y>43)
  for(let u=29;u<=43;u++)for(let slope=-6;slope<=6;slope++){
   let n=0,top=0,merit=0,low=0,hi=0
   for(const p of slice){
    const delta=p.y-36,pos=u+delta*slope/12
    const b=p.row.find(r=>Math.abs(r.x-pos)<2.5)
    if(b){
     n++;top=Math.max(top,Math.abs(delta))
     if(Math.abs(delta)>=19)hi++;else low++
     merit+=8-Math.abs(pos-b.x)*1.6-(b.width<3?1:0)
    }
   }
   if(n<4||!low||!hi)continue
   const v=Math.round(merit-.6*Math.abs(u-36))
   if(v>best){best=v;x=u-36;d=slope;end=top}
  }
  return [best,x,d,end]
 }
 const upper=leg(true),lower=leg(false)
 const origin=36+(lower[0]?lower[1]:upper[1])
 let left=0,right=0,level=0,count=0
 for(let j=0;j<tracks.length;j++){
  const {y}=tracks[j]
  if(y<24||y>57||floor[y]<139)continue
  let n=0
  for(const dir of [-1,1]){
   let amount=0
   for(let k=5;k<25;k++){
    const i=w*y+origin+dir*k
    if(foreground[i]&&foreground[i+dir]&&foreground[i-dir]&&(foreground[i-w]||foreground[i+w]))amount++
   }
   if(amount>=3){
    n+=amount
    if(dir<0)left+=amount
    else right+=amount
   }
  }
  level+=n*(y-36);count+=n
 }
 return [...upper,...lower,left,right,count?Math.round(level/count):0]
}
export function validColumn(v){
 return Array.isArray(v)&&v.length===11&&v.every((n,k)=>Number.isInteger(n)&&
  (k>=8?k===10?Math.abs(n)<=22:n>=0&&n<=400:k%4===1?Math.abs(n)<=7:k%4===2?Math.abs(n)<=6:n>=0&&n<=(k%4===0?128:32)))
}
const span=g=>g.at(-1).t-g[0].t
const extent=g=>Math.max(...g)-Math.min(...g)
const near=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
export function columnCycles(rows){
 const groups=[]
 for(const p of rows){
  const c=p.column
  if(!c||c[4]<31||c[7]<19||Math.abs(c[6])>4)continue
  const prev=groups.at(-1)?.at(-1)
  if(!prev||p.t-prev.t>.256||Math.abs(p.x-prev.x)*p.ratio>1.31*Math.max(p.s,prev.s))groups.push([])
  groups.at(-1).push(p)
 }
 const out=[]
 for(const g of groups){
  if(g.length<21||span(g)<1.35||span(g)>9||extent(g.map(p=>p.y))>2.1*median(g.map(p=>p.s)))continue
  const upright=g.filter(p=>{
   const c=p.column
   return c[0]>=31&&c[3]>=19&&Math.abs(c[2]-c[6])<=4&&Math.abs(c[1]-c[5])<=6
  })
  if(upright.length<9||span(upright)<1.1)continue
  const waves=[]
  for(const p of g){
   const c=p.column,side=Math.sign(c[9]-c[8])
   if(Math.abs(c[10])>(p.f.tilt<30?19:11)||Math.abs(c[9]-c[8])<12||Math.min(c[9],c[8])>.69*Math.max(c[9],c[8]))continue
   if(waves.at(-1)?.side!==side||p.t-waves.at(-1).g.at(-1).t>.22)waves.push({side,g:[]})
   waves.at(-1).g.push(p)
  }
  const lobes=[]
  for(const q of waves){
   if(q.g.length<2)continue
   if(lobes.at(-1)?.side===q.side&&q.g[0].t-lobes.at(-1).g.at(-1).t<.31)lobes.at(-1).g.push(...q.g)
   else lobes.push(q)
  }
  let best
  for(let j=0;j<lobes.length;j++){
   const l=[]
   for(let k=j;k<lobes.length;k++){
    const q=lobes[k],t=(q.g[0].t+q.g.at(-1).t)/2,prev=l.at(-1)
    if(span(q.g)>.43||prev&&(prev.side===q.side||t-prev.t<.122||t-prev.t>.51))break
    l.push({...q,t})
    if(l.length<5||l.length%2===0)continue
    const periods=l.slice(2).map((p,i)=>p.t-l[i].t)
    const mean=median(periods)
    if(mean<.31||mean>.89||periods.some(x=>Math.abs(x-mean)>mean*.4))continue
    const start=l[0].g[0].t,end=q.g.at(-1).t,inTime=near(start,end)
    const u=upright.filter(inTime)
    if(u.length<9||span(u)<(end-start)*.58||u[0].t-start>.28||end-u.at(-1).t>.28)continue
    if(!best||best.turns<(l.length-1)/2)best={start,end,turns:(l.length-1)/2,rows:g.filter(inTime),u}
   }
  }
  if(best)out.push(best)
 }
 return out
}
export function columnTurns(rows,balls,events,table){
 const out=[]
 for(const {start,end,turns,u,rows:g} of columnCycles(rows)){
  if(events.some(e=>(table[e.code]?.[2]>0&&table[e.code][0]!=='수구'||/^(support|fall|step|drop)/.test(e.code))&&
   (e.start??e.t)<=end+.15&&(e.end??e.t)>=start-.15))continue
  const scoped=near(start,end)
  const foot=g.filter(p=>p.f.anchor&&p.f.conf>=.31&&Math.abs((p.f.anchor.x-p.x)*p.ratio)<.72*p.s)
  const tilted=g.filter(p=>p.f.tilt>82&&p.f.conf>=.26)
  const wide=tilted.filter(p=>p.f.wide>=160&&p.f.height>.19)
  if(foot.length<6||span(foot)<.81||extent(foot.map(p=>p.f.anchor.x))*g[0].ratio>1.55*median(g.map(p=>p.s))||
   tilted.length<6||!wide.length||turns>10)continue
  // Count an apparatus action only if the ball itself traverses both
  // sides of the supporting leg. A spare at the edge cannot follow it.
  const track=balls.filter(scoped).filter(p=>Math.abs(p.u)<52&&Math.abs(p.v)<=49)
  if(track.length<8||span(track)<.7||!track.some(p=>p.u<=-12)||!track.some(p=>p.u>=12)||
    !track.some((p,i)=>i&&p.t-track[i-1].t<=.11&&Math.abs(p.u-track[i-1].u)>=5))continue
  const p=wide[wide.length>>1]
  out.push({code:'pencheTurn',rotations:turns,start,end,t:p.t,x:p.x,y:p.y,
   metric:'다리 축 '+u.length+'장 / 몸통 '+turns+'회전 / 볼 '+track.length+'장',
   why:'위아래로 뻗은 다리와 지지발을 대조하고, 몸통 윤곽이 축의 양쪽을 지나 돌아온 횟수를 셌습니다. 볼의 이동과 스플릿 각도를 확인하세요.'})
 }
 return out
}

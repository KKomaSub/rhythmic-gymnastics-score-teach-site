export function studio(w,h){
 const previous=new Uint8Array(w*h*4),air=new Uint8Array(w*h)
 let previousT=-1,previousHorizon=0
 const gray=new Uint8Array(w*h),mask=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 function read(buf,t){
  if(t-previousT<.049)return
  let horizon=0,delta=0
  for(let y=h-1;y>=0;y--){
   let n=0
   for(let x=0;x<w;x++){
    const i=y*w+x,j=4*i
    const g=gray[i]=(buf[j]+buf[j+1]*2+buf[j+2])>>2
    if(g>155)n++
    mask[i]=+(g<157&&x>.12*w&&x<.88*w)
   }
   if(n>w*.51&&y<h*.87)horizon=y
  }
  let allowed=t-previousT<.23&&Math.abs(horizon-previousHorizon)<h*.037&&horizon>h*.42&&horizon<h*.84
  previousT=t;previousHorizon=horizon
  const end=Math.floor(horizon*.82)
  for(let i=1;i<w*end&&allowed;i+=9){
   const off=i*4
   delta+=Math.abs(gray[i]-((previous[off]+2*previous[off+1]+previous[off+2])>>2))
  }
  if(!allowed||delta*9/(end*w)>15){previous.set(buf);return}
  air.fill(0)
  for(let y=2;y<end;y++)for(let x=4;x<w-4;x++){
   const i=y*w+x,j=4*i,r=buf[j],g=buf[j+1],b=buf[j+2]
   const hi=Math.max(r,g,b),c=hi-Math.min(r,g,b)
   if(hi<69||c<32||Math.abs(r-previous[j])+Math.abs(g-previous[j+1])+Math.abs(b-previous[j+2])<46)continue
   const diff=k=>Math.abs(r-g-buf[j+k]+buf[j+k+1])+Math.abs(b-g-buf[j+k+2]+buf[j+k+1])
   if(diff(12)<28||diff(-12)<28)continue
   air[i]=1
  }
  previous.set(buf)
  const streaks=[]
  for(let start=w*2;start<end*w;start++){
   if(!air[start])continue
   queue[0]=start;air[start]=0
   let count=1,left=w,right=0,top=h,bottom=0
   for(let m=0;m<count;m++){
    const pos=queue[m],x=pos%w,y=(pos-x)/w
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    for(let j=pos-w*3;j<=pos+w*3;j+=w)for(let p=j-3;p<=j+3;p++){
     if(air[p]){queue[count++]=p;air[p]=0}
    }
   }
   if(bottom-top>=h*.035&&count>=10&&count/(bottom-top)<7&&(right-left)<(bottom-top)*2)
    streaks.push({x:(left+right)/2,top,bottom,count})
  }
  const low=(horizon+2)*w,limit=w*(h-2),all=[]
  for(let k=low;k<limit;k++){
   if(!mask[k])continue
   mask[k]=0
   let l=w,r=0,a=h,b=0,m=0,n=1
   queue[0]=k
   for(;m<n;m++){
    const p=queue[m],x=p%w,y=(p-x)/w
    l=Math.min(l,x);r=Math.max(r,x);a=Math.min(a,y);b=Math.max(b,y)
    for(let row=p-w;row<=p+w;row+=w)for(let q=row-1;q<=row+1;q++){
     if(q<low||q>=limit||!mask[q])continue
     queue[n++]=q;mask[q]=0
    }
   }
   if(n>=8&&r-l<w*.23&&b-a>=2)all.push({l,r,a,b,n})
  }
  const bodies=all.filter(o=>o.l>w*.13&&o.r<w*.87&&o.n>=24&&o.b-o.a>=h*.035&&
   o.b-o.a<h*.23&&o.n<w*h*.0037&&o.r-o.l<h*.22&&o.b<h*.96).sort((a,b)=>b.n-a.n)
  if(!bodies.length)return
  const {l,r,a,b,n}=bodies[0],x=(l+r)/2
  const flight=streaks.filter(p=>Math.abs(p.x-x)<w*.245).sort((p,q)=>(q.bottom-q.top)-(p.bottom-p.top))[0]
  // Width and direction of the upper body against the edge of the mat.
  const size=Math.max(b-a,Math.sqrt(n)*1.9)
  let width=0,mass=0,side=0,above=0
  const widths=[]
  for(let y=Math.floor(a-.84*size);y<a+.43*size;y++){
   const i=y*w+Math.round(x)
   let left=w,right=0,m=0
   const lo=gray[i-Math.round(.82*size)],hi=gray[i+Math.round(.82*size)]
   if(Math.abs(lo-hi)>58)continue
   for(let j=Math.floor(x-.61*size);j<=x+.61*size;j++){
    const z=y*w+j,v=gray[z],v1=v-(lo+hi)/2
    if(Math.abs(v1)<34||y>=horizon&&v1>0)continue
    if(y<horizon)above++
    const off=j-x
    m++;mass++;side+=off
    left=Math.min(left,j);right=Math.max(right,j)
   }
   if(m>=3&&m>=.55*(right-left))widths.push(right-left+1)
  }
  widths.sort((a,b)=>b-a)
  width=widths[1]||0
  side/=mass||1
  return {t,x,a,b,n,width,mass,side,above,dx:r-l,top:flight?.top,bot:flight?.bottom,tx:flight?.x,sky:Math.round(delta*9/(w*end)),horizon}
 }
 return {read}
}
const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)]
const elapsed=g=>g.at(-1).t-g[0].t
// A stable global view needs the same carpet edge and an isolated silhouette.
// Lighting changes or a camera cut terminate the track immediately.
export function airWindows(rows,w,h,dense=false){
 const groups=[]
 for(const p of rows){
  if(p.sky>5)continue
  const last=groups.at(-1)?.at(-1)
  if(!last||p.t-last.t>(dense?.16:.25)||Math.abs(last.horizon-p.horizon)>.025*h||Math.abs(last.x-p.x)>w*.077)groups.push([])
  groups.at(-1).push(p)
 }
 return groups.filter(g=>{
  if(elapsed(g)<1||elapsed(g)>5.1||g.length<(dense?16:8)||median(g.map(p=>p.sky))>2)return false
  const size=median(g.map(p=>Math.max(p.b-p.a,Math.sqrt(p.n)*2)))
  if(size<h*.05||size>h*.21)return false
  const high=g.filter(p=>p.bot!=null&&p.top<p.a-2.6*size&&p.bot<p.a-1.55*size&&p.bot-p.top>.3*size)
  if(high.length<(dense?6:3)||elapsed(high)<.45||high.length<g.length*.16)return false
  return high.some((p,i)=>i&&p.t-high[i-1].t<=.23&&Math.abs(p.tx-high[i-1].tx)<size)
 })
}
export function flightCamera(width,height){
 const scale=Math.min(1,480/Math.max(width,height)),w=Math.round(width*scale),h=Math.round(height*scale)
 if(w<220||h<135||w<h)return
 const scanner=studio(w,h),rows=[]
 return {read(pixels,t){
   const p=scanner.read(pixels,t)
   if(p)rows.push(p)
  },windows(){return airWindows(rows,w,h)}}
}
// A torso turns from a narrow side projection to a broad projection
// twice in 360 degrees. Count complete periods, not each local peak.
// Keep a single contiguous run with matching changes in area and width.
export function periodRun(rows){
 if(rows.length<15)return
 const scale=median(rows.map(p=>Math.max(p.b-p.a,Math.sqrt(p.n)*2)))
 const val=p=>p.width+2.55*p.mass/scale
 const phases=[]
 for(const p of rows){
  const prev=phases.at(-1),other=phases.at(-2)
  if(!prev){phases.push(p);continue}
  const d=val(p)-val(prev)
  if(other&&d*(val(prev)-val(other))>=0){
   if(d)phases[phases.length-1]=p
  }else if(Math.abs(d)>.33*scale)phases.push(p)
 }
 let best
 for(let i=0;i+8<phases.length;i++){
  let matches=0
  for(let j=i+1;j<phases.length;j++){
   const a=phases[j-1],b=phases[j],t=b.t-a.t
   if(t<.039||t>.30||Math.abs(b.x-a.x)>scale*.87)break
   if(j>i+1&&(b.t-phases[j-2].t<.144||b.t-phases[j-2].t>.48))break
   if(j>i+3&&(b.t-phases[j-4].t<.32||b.t-phases[j-4].t>.87))break
   if((b.width-a.width)*(b.mass-a.mass)>0&&Math.abs(b.width-a.width)>.082*scale)matches++
   if((j-i)%4||j-i<8||matches<(j-i)*.66)continue
   const start=phases[i].t,end=b.t
   const run=rows.filter(p=>p.t>=start&&p.t<=end)
   if(run.some((p,k)=>!p.width||k&&p.t-run[k-1].t>.109||p.b-p.a<.52*scale||p.b-p.a>1.4*scale))break
   if(run.filter(p=>p.dx>.78*scale).length>.24*run.length)continue
   const half=phases.slice(i+2,j+1).map((p,n)=>p.t-phases[i+n].t)
   const mean=half.reduce((s,x)=>s+x)/half.length
   const full=half.slice(2).map((x,k)=>x+half[k])
   if(full.some(s=>Math.abs(s-2*mean)>.64*mean))continue
   if(half.some(s=>Math.abs(s-mean)>mean*.65))continue
   const rotations=(j-i)/4
   if(!best||best.rotations<rotations)best={start,end,rotations}
  }
 }
 return best
}
function dimensions(width,height){
 const scale=Math.min(1,480/Math.max(width,height))
 return [Math.round(width*scale),Math.round(height*scale)]
}
export function validFlights(rows,duration,width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false
 const [w,h]=dimensions(width,height)
 const ok=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 return Array.isArray(rows)&&rows.length<=460&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&(!i||p.t-rows[i-1].t>.048)&&
  ok(p.x,.12*w,.88*w)&&ok(p.horizon,.42*h,.84*h)&&ok(p.a,p.horizon,h)&&ok(p.b,p.a+1,h)&&
  ok(p.n,24,w*h*.0037)&&ok(p.dx,0,.22*h)&&ok(p.sky,0,5)&&ok(p.width,0,w)&&
  ok(p.mass,0,w*h)&&ok(p.above,0,w*h)&&ok(p.side,-w,w)&&
  (p.top==null&&p.bot==null&&p.tx==null||ok(p.top,0,p.horizon)&&ok(p.bot,p.top+1,p.horizon)&&ok(p.tx,0,w)))
}
// Credit only the two base turns. A moving coloured stripe above the
// carpet alone is not a catch, nor does it demonstrate extra criteria.
export function ribbonFlights(data,events){
 if(!data.flights?.length||!data.ribbon?.length)return []
 const [w,h]=dimensions(data.w,data.h)
 const output=[]
 for(const g of airWindows(data.flights,w,h,true)){
  const turns=periodRun(g)
  if(!turns)continue
  const size=median(g.map(p=>Math.max(p.b-p.a,Math.sqrt(p.n)*2)))
  const flight=g.filter(p=>p.t>=turns.start&&p.t<=turns.end&&p.top!=null&&
   p.a-p.top>2.6*size&&p.a-p.bot>1.45*size)
  if(flight.length<6||elapsed(flight)<.55||flight[0].t-turns.start>.26||turns.end-flight.at(-1).t>.28)continue
  const near=data.ribbon.filter(p=>p.gap<1.25&&p.length>=1.2&&p.span>1.05)
  const launch=near.filter(p=>p.t<g[0].t&&p.t>=g[0].t-1.12)
  const catchRows=near.filter(p=>p.t>g.at(-1).t&&p.t<g.at(-1).t+1.28)
  const highRelease=flight.length>=10&&launch.some(p=>p.span>=2.6&&p.height>p.width&&
   p.y<.36&&p.y-p.height/2<.13&&p.gap<1.15)
  if((launch.length<2&&!highRelease)||catchRows.length<2||!catchRows.some(p=>p.gap<.65)||elapsed(catchRows)<.09)continue
  const start=launch.at(-1).t,end=catchRows[0].t
  if(end-start>4.45||events.some(p=>p.t>=start&&p.t<end+.25&&
   (p.code.startsWith('drop')||['risk','step','fall','support'].includes(p.code))))continue
  if(output.length>=2||output.length&&start<=output.at(-1).end+.25)continue
  const anchor=flight[Math.floor(flight.length/2)]
  output.push({code:'risk',start,end,t:anchor.t,x:anchor.x/w,y:(anchor.b+anchor.a)/(2*h),
   metric:'비행 '+elapsed(flight).toFixed(2)+'초 / 기본 회전 2회',
   why:'리본이 높이 떠 있는 동안 상체 윤곽의 반복으로 두 바퀴를 추정했습니다. 앞뒤에 리본이 손 근처에서 움직입니다. 추가 회전과 받기 방식은 점수에서 제외했습니다.'})
 }
 return output
}

// A close camera can clip the flight completely. Only inspect a high
// border crossing around an inversion followed by two linked rolls.
export function overheadWindows(frames,duration){
 const times=new Set()
 for(let i=0;i<frames.length;i++){
  const f=frames[i]
  if(f.tilt<145||f.size<.065||f.conf<.25)continue
  const nearby=frames.filter(a=>a.t>f.t&&a.t<f.t+2.2)
  const low=nearby.find(a=>a.t-f.t>.49&&a.tilt>138)
  if(!low||!nearby.some(a=>a.t<low.t&&a.tilt<38&&a.conf>.36)||
     !nearby.some(a=>a.t>low.t+.35&&a.hips.y>.61&&a.tilt>=88))continue
  for(let j=Math.max(0,Math.floor(f.t*20)-5);j<Math.ceil(f.t*20)+82&&j/20<duration;j++){
   if(times.size>=210)break
   times.add(j/20)
  }
 }
 return times
}
export function overheadStroke(scan,buf,w,h,t){
 const parts=scan(buf,{hips:{x:.5,y:.36},size:.122},t)
 const up=parts.filter(p=>p.minY<=h*.048&&p.maxY-p.minY>=h*.119&&p.maxX-p.minX<1.45*(p.maxY-p.minY)&&
  p.x>.09*w&&p.x<.91*w&&p.changed>p.count*.4&&p.bright>p.count*.27)
 if(!up.length)return
 const a=up.sort((a,b)=>b.extent-a.extent)[0]
 return {t,x:a.x/w,bottom:a.maxY/h,top:a.minY/h}
}

export function validOverhead(rows,duration){
 return Array.isArray(rows)&&rows.length<=210&&rows.every((p,i)=>p&&
  [p.t,p.x,p.top,p.bottom].every(Number.isFinite)&&p.t>=0&&p.t<=duration&&
  (!i||p.t-rows[i-1].t>.048)&&p.x>=0&&p.x<=1&&p.top>=0&&p.top<=.05&&
  p.bottom-p.top>.115&&p.bottom<=1)
}

// Pair an upward exit with a return from above. Require visible control
// before and after, two linked inversions with no intervening steps, and
// matching carpet-level contours at each roll. A mere camera cut cannot
// establish height, rotation or retrieval.
export function rollFlights(data,events){
 const {frames,overhead,ripples,ribbon}=data
 if(!overhead?.length||!ripples?.length||!ribbon?.length)return []
 const groups=[]
 for(const p of overhead){
  const last=groups.at(-1)?.at(-1)
  if(!last||p.t-last.t>.22||Math.abs(p.x-last.x)>.18)groups.push([])
  groups.at(-1).push(p)
 }
 const result=[]
 for(let i=1;i<groups.length;i++){
  const up=groups[i-1],down=groups[i]
  if(up.length<3||down.length<2||elapsed(up)<.14||elapsed(down)<.045)continue
  const peak=up.reduce((a,b)=>a.bottom>b.bottom?a:b)
  const out=up.at(-1),back=down[0],end=down.at(-1).t
  if(peak.bottom<.59||peak.bottom-out.bottom<.27||out.t-peak.t<.08||
    back.t-out.t<1.55||back.t-out.t>3.65||down.at(-1).bottom<Math.min(...down.map(p=>p.bottom))+.033)continue
  const prior=ribbon.findLast(p=>p.t>=peak.t-.53&&p.t<=peak.t+.04&&p.span>2.1&&p.gap<.86&&
   Math.abs(p.x-peak.x)<.22)
  if(!prior)continue
  const start=prior.t
  const toss=frames.find(f=>Math.abs(f.t-start)<.16&&f.tilt>=140&&f.size>.065)
  const receive=frames.find(f=>f.t>=back.t-.3&&f.t<=end+.05&&f.conf>.4&&f.wrist&&
    f.wrist.y<f.shoulders.y-.51*f.size&&Math.abs(f.wrist.x-down.at(-1).x)*f.ratio<1.32*f.size)
  if(!toss||!receive||!ribbon.some(p=>p.t>=back.t-.08&&p.t<=end+.1&&p.gap<.72&&p.y<.34&&
    Math.abs(p.x-down.at(-1).x)<.16)||!ribbon.some(p=>p.t>end&&p.t<end+.74&&p.gap<.8&&p.span>1.55))continue
  const arc=frames.filter(f=>f.t>=out.t-.06&&f.t<back.t)
  const first=arc.find(f=>f.tilt<35&&f.conf>.38)
  const roll=first&&arc.find(f=>f.t>first.t&&f.tilt>=145&&f.shoulders.y>.67&&f.size>.07)
  const sit=roll&&arc.find(f=>f.t>roll.t&&f.tilt<39&&f.hips.y>.66&&f.conf>.42&&!f.anchor)
  const tuck=sit&&arc.find(f=>f.t>sit.t&&f.tilt>=100&&f.shoulders.y>.65&&!f.anchor)
  const exit=tuck&&arc.find(f=>f.t>tuck.t+.19&&f.tilt<37&&f.hips.y>.62&&f.conf>.38)
  if(!exit||tuck.t-roll.t>1.06||exit.t-roll.t>1.79||
    arc.some(f=>f.t>roll.t&&f.t<tuck.t&&f.anchor)||
    events.some(e=>e.t>=start-.1&&e.t<=end+.16&&
      (['risk','fall','support','step'].includes(e.code)||e.code.startsWith('drop'))))continue
  const below=ripples.filter(p=>p.t>=roll.t-.12&&p.t<=exit.t+.18&&p.base>=p.ground&&
    p.base-p.ground<1.26*p.size)
  const swing=f=>below.filter(p=>Math.abs(p.t-f.t)<.33&&p.base-p.top>p.size*1.25&&
    (p.x-p.tip)*f.ratio*Math.sign(tuck.shoulders.x-tuck.hips.x)>.32*p.size)
  if(swing(roll).length<2||swing(tuck).length<2||below.length<10||
    below.some((p,i)=>i&&Math.abs(p.ground-below[i-1].ground)>.075))continue
  const linked=data.cycle!=='2022'&&connectedRelease(frames,start,toss,first,roll,sit)
  result.push({code:'risk',t:roll.t,...roll.hips,start,end,...(linked?{linkedRoll:true}:{}),
   metric:linked?'던지며 1회 / 구르기 2회 / 높이 변화':'리본 비행 / 연속 구르기 2회',
   why:linked?'던지며 돌고 같은 발로 지지한 뒤 바닥 구르기 두 번을 이었습니다. 추가 회전과 높이 변화를 각각 0.100점으로 추정했습니다.':
    '화면 위로 사라진 리본을 다시 받기 전 두 차례 구르기가 이어졌습니다. 비행 높이는 화면 이탈 시간과 리본 방향으로 추정했습니다.'})
 }
 return result
}

// Individual R §4.8. A pre-rotation is extra only when the release
// happens during it. Require a continuous change of direction, the same
// support between rotations, then a transition from standing to floor.
export function connectedRelease(frames,t,toss,first,roll,sit){
 if(!first.anchor||first.t-t>.68||first.t<=t||roll.t-first.t>.59||
    sit.hips.y-first.hips.y<1.12*first.size||sit.anchor)return false
 const entry=frames.findLast(f=>f.t<toss.t&&f.t>=t-.62&&f.anchor&&f.tilt<37&&f.conf>.39)
 if(!entry)return false
 const path=frames.filter(f=>f.t>=entry.t&&f.t<=first.t&&f.size>=first.size*.54&&f.conf>=.22)
 if(path.length<5||path.some((f,i)=>i&&f.t-path[i-1].t>.315))return false
 const tilt=f=>(f.shoulders.x-f.hips.x)*f.ratio/f.size
 if(!path.some(f=>Math.abs(f.t-t)<=.115&&f.tilt>=152)||
    !path.some(a=>a.t<t&&a.tilt>=20&&a.tilt<=164&&Math.abs(tilt(a))>.31&&
      path.some(b=>b.t>t&&b.tilt>=36&&b.tilt<142&&tilt(a)*tilt(b)<-.15)))return false
 const standing=frames.filter(f=>f.t>=first.t&&f.t<roll.t&&f.anchor)
 if(standing.length<2||elapsed(standing)<.12||standing.some(f=>
   Math.abs(f.anchor.x-first.anchor.x)*f.ratio>.33*first.size||
   Math.abs(f.anchor.y-first.anchor.y)>.42*first.size))return false
 const foot=standing.map(f=>f.contacts?.filter(c=>c.id>=27)||[]).filter(a=>a.length)
 return foot.length>=2&&foot.every(a=>a.every(q=>q.id%2===foot[0][0].id%2))
}

export function studio(w,h){
 const previous=new Uint8Array(w*h*4),air=new Uint8Array(w*h)
 let previousT=-1,previousHorizon=0
 const gray=new Uint8Array(w*h),mask=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 function read(buf,t){
  if(t-previousT<.049)return
  let horizon=0,delta=0,dark=0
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
   if(gray[i]<75)dark++
  }
  if(!allowed||delta*9/(end*w)>15){previous.set(buf);return}
  // A thin ribbon can be less than a pixel wide against dark seating.
  // Only admit low-contrast ridges in a locked, predominantly dark shot.
  // Require an extended moving stroke and corroboration across frames.
  const dim=delta*9<2*end*w&&dark*9>.62*end*w
  const light=dim?30:69,colour=dim?14:32,change=dim?22:46,edge=dim?12:28
  air.fill(0)
  for(let y=2;y<end;y++)for(let x=4;x<w-4;x++){
   const i=y*w+x,j=4*i,r=buf[j],g=buf[j+1],b=buf[j+2]
   const hi=Math.max(r,g,b),c=hi-Math.min(r,g,b)
   if(hi<light||c<colour||Math.abs(r-previous[j])+Math.abs(g-previous[j+1])+Math.abs(b-previous[j+2])<change)continue
   const diff=k=>Math.abs(r-g-buf[j+k]+buf[j+k+1])+Math.abs(b-g-buf[j+k+2]+buf[j+k+1])
   if(diff(12)<edge||diff(-12)<edge)continue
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
export function validFlights(rows,duration,width,height,skyLimit=5){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false
 const [w,h]=dimensions(width,height)
 const ok=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 return Array.isArray(rows)&&rows.length<=460&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&(!i||p.t-rows[i-1].t>.048)&&
  ok(p.x,.12*w,.88*w)&&ok(p.horizon,.42*h,.84*h)&&ok(p.a,p.horizon,h)&&ok(p.b,p.a+1,h)&&
  ok(p.n,24,w*h*.0037)&&ok(p.dx,0,.22*h)&&ok(p.sky,0,skyLimit)&&ok(p.width,0,w)&&
  ok(p.mass,0,w*h)&&ok(p.above,0,w*h)&&ok(p.side,-w,w)&&
  (p.top==null&&p.bot==null&&p.tx==null||ok(p.top,0,p.horizon)&&ok(p.bot,p.top+1,p.horizon)&&ok(p.tx,0,w)))
}
// §4.8.1–2. Verify the additional inversion separately from the two
// airborne vertical rotations. Compare directions in body units across
// the cut to the wide camera. Never interpolate a joint through a cut.
export function invertedLaunch(frames,air,start,turns){
 const path=frames.filter(f=>f.t>=start-.58&&f.t<=turns.start+.015&&f.conf>=.29)
 const side=f=>(f.shoulders.x-f.hips.x)*f.ratio/f.size
 const apex=path.find(f=>Math.abs(f.t-start)<=.16&&f.tilt>=156&&
  f.wrist&&f.wrist.y>=f.hips.y+1.48*f.size)
 if(!apex||turns.start-apex.t>.99)return false
 const entry=path.findLast(f=>f.t<apex.t&&f.tilt<32&&f.anchor)
 const lean=entry&&path.find(f=>f.t>entry.t&&f.t<apex.t&&f.tilt>48&&
  f.tilt<132&&Math.abs(side(f))>.58)
 if(!lean||!path.some(f=>f.t>lean.t&&f.t<apex.t&&f.tilt>125))return false
 const after=path.filter(f=>f.t>apex.t)
 const hand=after.find(f=>f.t-apex.t<=.44&&f.tilt>100&&f.tilt<150&&
  side(f)*side(lean)<-.36&&f.wrist&&f.wrist.y>f.shoulders.y+.54*f.size)
 if(!hand||!after.some(f=>f.t>hand.t&&f.tilt>=40&&f.tilt<94&&side(f)*side(lean)<-.34))return false
 const stand=after.filter(f=>f.t<turns.start-.01&&f.tilt<28&&f.anchor)
 if(stand.length<2||stand[0].t-hand.t>.39||turns.start-stand[0].t>.26)return false
 if(stand.some(f=>Math.hypot((f.anchor.x-stand[0].anchor.x)*f.ratio,f.anchor.y-stand[0].anchor.y)>.65*f.size))return false
 // Require a moving high streak while the inversion finishes, and a
 // continuous silhouette up to the start of the vertical rotations.
 const head=air.filter(p=>p.t<=turns.start)
 if(head.length<6||head[0].t-apex.t>.22||head.some((p,i)=>i&&p.t-head[i-1].t>.105))return false
 const lift=head.filter(p=>p.t<hand.t+.06&&p.bot!=null&&p.a-p.top>2.6*(p.b-p.a)&&p.a-p.bot>1.5*(p.b-p.a))
 return lift.length>=3&&elapsed(lift)>=.14&&lift.some((p,i)=>i&&Math.abs(p.tx-lift[i-1].tx)>1)
}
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
  if(output.length&&start<=output.at(-1).end+.25)continue
  const anchor=flight[Math.floor(flight.length/2)]
  const axis=data.cycle!=='2022'&&invertedLaunch(data.frames||[],g,start,turns)
  output.push({code:'risk',start,end,t:anchor.t,x:anchor.x/w,y:(anchor.b+anchor.a)/(2*h),
   ...(axis?{axisRelease:true}:{}),
   metric:axis?'던지며 옆돌기 / 공중에서 2회 / 회전축 변화':'비행 '+elapsed(flight).toFixed(2)+'초 / 기본 회전 2회',
   why:axis?'던질 때 몸이 거꾸로 돌고 이어서 선 채 두 바퀴 돌았습니다. 추가 회전과 회전축 변화에 각 0.100점을 더했습니다.':'리본이 높이 떠 있는 동안 상체 윤곽의 반복으로 두 바퀴를 추정했습니다. 앞뒤에 리본이 손 근처에서 움직입니다. 추가 회전과 받기 방식은 점수에서 제외했습니다.'})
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

// Inspect the short interval after a long shot even if wrists were lost
// at the camera cut. A separate path covers leg-driven boomerangs.
export function strandWindows(frames,windows,duration){
 const times=new Set()
 const add=(a,b)=>{
  for(let i=Math.max(0,Math.floor(a*20));i<=Math.ceil(b*20)&&i/20<duration&&times.size<420;i++)times.add(i/20)
 }
 for(const g of windows){
  if(!g.length)continue
  add(g[0].t-.75,g[0].t+.1)
  add(g.at(-1).t-.1,g.at(-1).t+1.34)
 }
 for(const f of frames){
  if(f.tilt<108||f.conf<.33||!f.thighVisible||f.size<.055||!f.leg||f.leg.y>=f.hips.y-.6*f.size||
    !frames.some(a=>Math.abs(a.t-f.t)<.34&&a.tilt>110&&a.wrist&&a.wrist.y>a.hips.y+1.4*f.size)||
    !frames.some(a=>a.t>f.t&&a.t<=f.t+1.16&&a.tilt<32&&a.anchor))continue
  add(f.t-.47,f.t+2.48)
 }
 for(const f of frames){
  if(f.tilt<90||f.tilt>128||f.size<.078||!frames.some(a=>a.t>f.t&&a.t-f.t<.44&&
    a.anchor&&a.wrist&&a.wrist.y<a.hips.y-.92*a.size&&a.tilt>62))continue
  add(f.t-.83,f.t+1.71)
 }
 for(const f of frames)if(highKick(f,frames))add(f.t-.52,f.t+2.68)
 return times
}

// Detect moving ribbon strips on both sides of a reversal. Test whether
// a limb continues beside the moving top or across the lower endpoint.
// Retain geometry only, never frames or estimated score values.
export function readStrand(scan,buf,w,h,t){
 const list=scan(buf,{hips:{x:.5,y:.42},size:.122},t)
  .filter(p=>p.extent>.09*h&&p.x>.12*w&&p.x<.88*w&&p.bright>.25*p.count)
  .sort((a,b)=>b.extent-a.extent)
 if(!list.length)return
 const v=list.find(p=>p.maxY-p.minY>.155*h&&p.maxX-p.minX<.66*(p.maxY-p.minY))||list[0]
 const x=p=>(p.minX+p.maxX)/(2*w),a=x(v),bottom=v.maxY/h,top=v.minY/h
 const area=(cx,cy)=>{
  let n=0,m=0
  for(let y=Math.round((cy-.025)*h);y<=(cy+.025)*h;y++)
   for(let j=Math.round(cx*w-.03*h);j<=cx*w+.03*h;j++){
    if(y<0||y>=h||j<0||j>=w)continue
    const i=4*(j+y*w),r=buf[i],g=buf[i+1],b=buf[i+2]
    if(r>106&&g>65&&g<196&&r-g>10&&r-g<72&&g-b>2&&g-b<62&&r-b<110)n++
    m++
   }
  return m?Math.round(100*n/m):0
 }
 const dx=.061*h/w
 const limb=(x,y)=>Math.min(area(x-dx,y),area(x+dx,y))
 const trailing=list.find(p=>p!==v&&p.minY>h*.5&&p.maxY>h*.62&&Math.abs(x(p)-a)<.21)
 // Occlusion by a limb may split a single strand into two pieces.
 const aligned=trailing&&trailing.minY/h>=bottom&&trailing.minY/h-bottom<.063&&Math.abs(x(trailing)-a)<.058
 const base=aligned?trailing:v,baseY=base.maxY/h
 const grip=shinContact(buf,w,h,a)
 const cap=Array.from(v.pts).filter(k=>k/w<=v.minY+6)
 const u=cap.reduce((a,k)=>a+k%w,0)/cap.length/w
 const view=catchView(buf,w,h)
 return {t,...(view?{view}:{}),...(grip?{grip}:{}),x:a,top,bottom:baseY,width:(v.maxX-v.minX)/w,
  rise:Math.max(...[u-dx,u+dx,u-dx*.58,u+dx*.58].map(c=>area(c,top))),
  across:Math.max(limb(x(base),baseY-.032),limb(x(base),baseY-.062)),
  ...(trailing?{tailX:x(trailing),tailY:trailing.maxY/h}:{})}
}
export function validStrands(rows,duration){
 const pos=n=>Number.isFinite(n)&&n>=0&&n<=1
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100
 return Array.isArray(rows)&&rows.length<=420&&rows.every((q,i)=>q&&Number.isFinite(q.t)&&q.t>=0&&
  q.t<=duration&&(!i||q.t-rows[i-1].t>.048)&&pos(q.x)&&pos(q.top)&&pos(q.bottom)&&q.bottom>=q.top&&
  (q.view==null||validCatchView(q.view))&&
  (q.grip==null||pos(q.grip.x)&&pos(q.grip.y)&&Number.isInteger(q.grip.n)&&q.grip.n>=3&&q.grip.n<=576)&&
  pos(q.width)&&percent(q.rise)&&percent(q.across)&&
  (q.tailX==null&&q.tailY==null||pos(q.tailX)&&pos(q.tailY)))
}
const blocked=(events,a,b)=>events.some(e=>(e.start??e.t)<=b&&(e.end??e.t)>=a&&
 (e.code.startsWith('drop')||e.code.startsWith('da')||['risk','step','support','fall','catchHelp','catchBody'].includes(e.code)))
const contiguous=(rows,n,dt)=>rows.length>=n&&elapsed(rows)>=dt&&rows.every((p,i)=>!i||p.t-rows[i-1].t<.161)

// FIG §3.3.4, §5.6.3, §5.11. The release itself must provide both
// criteria (without hands and behind). The pull and catch only verify
// the base. An ordinary high throw drifting out of frame is insufficient.
export function legBoomerangs(data,events){
 const {strands,frames,ribbon}=data,out=[]
 if(!strands?.length||!ribbon?.length||data.cycle==='2022')return out
 for(const p of strands){
  if(p.top<.17||p.top>.47||p.bottom<.68||p.width>.10||p.rise<22)continue
  const f=frames.find(f=>Math.abs(f.t-p.t)<=.061&&f.tilt>=112&&f.thighVisible&&f.conf>=.36&&
   f.leg&&f.leg.y<f.hips.y-.74*f.size&&f.wrist&&f.wrist.y>f.hips.y+1.4*f.size)
  if(!f)continue
  const dir=Math.sign(f.hips.x-f.shoulders.x),behind=x=>(x-f.hips.x)*dir*f.ratio/f.size
  if(behind(p.x)<.44||behind(p.x)>1.55||behind(f.wrist.x)>-.22||
    Math.abs(f.leg.x-p.x)*f.ratio>1.4*f.size||f.leg.y-p.top<.38*f.size)continue
  const high=frames.filter(a=>a.t>=p.t-.1&&a.t<=p.t+.43&&a.thighVisible&&a.conf>=.36&&
   a.tilt>110&&a.leg&&a.leg.y<a.hips.y-.6*a.size&&(a.hips.x-a.shoulders.x)*dir*a.ratio>.38*a.size)
  if(high.length<3||elapsed(high)<.18)continue
  const rising=strands.filter(q=>q.t>=p.t&&q.t<=p.t+.34&&q.top<=p.top+.04&&q.width<.11&&q.bottom>.54&&
   Math.abs(q.x-p.x)*f.ratio<.72*f.size&&behind(q.x)>.28)
  if(!contiguous(rising,5,.19)||rising.filter(q=>q.rise>=20&&q.top>.15).length<2||
     !rising.some(q=>q.top<.05&&p.top-q.top>.19)||
     rising.some((q,i)=>i&&q.top-rising[i-1].top>.055))continue
  const line=strands.filter(q=>q.t>=p.t+.36&&q.t<=p.t+1.7&&q.top<.05&&q.width<.22&&
    q.bottom>.21&&Math.abs(q.x-p.x)<.18)
  if(!contiguous(line,13,.84))continue
  const reach=q=>ribbon.some(r=>Math.abs(q.t-r.t)<.08&&r.gap<.48&&Math.abs(r.x-q.x)<.09)
  const tip=line.filter(reach).sort((a,b)=>a.bottom-b.bottom)[0]
  if(!tip||!line.some(q=>q.t<tip.t-.22&&q.bottom-tip.bottom>.18)||
    !line.some(q=>q.t>tip.t+.19&&q.bottom-tip.bottom>.25&&reach(q)))continue
  const pull=strands.filter(q=>q.t>tip.t+.21&&q.t<tip.t+.97&&
   (Math.abs(q.tailX-q.x)>.065&&q.tailY>.64||
    q.top>.24&&q.bottom>.66&&q.width>.069&&reach(q)&&Math.abs(q.x-tip.x)>.04))
  if(pull.length<2)continue
  const caught=ribbon.filter(r=>r.t>=pull[0].t+.24&&r.t<=tip.t+1.65&&r.hand&&r.span>1.6&&r.gap<.62)
  const last=caught.find((r,i)=>i&&r.hand===caught[i-1].hand&&r.t-caught[i-1].t<=.21&&r.span>3&&
   Math.abs(r.x-tip.x)*f.ratio>.8*f.size)
  if(!last||blocked([...events,...out],p.t-.15,last.t))continue
  out.push({code:'daAirBoomerang',start:p.t-.1,end:last.t,t:p.t,x:p.x,y:p.top,radius:.115,
   metric:'발로 보내기 / 시야 밖 / 공중에서 당겨 받기',
   why:'몸 뒤에서 다리와 함께 리본이 솟았습니다. 손을 쓰지 않은 발 던지기로 추정했고, 리본 끝을 당긴 뒤 손 가까이 돌아오는 경로를 확인했습니다.'})
 }
 return out
}

// A single rotation during flight can invalidate a DA even if it is too
// short to score an R. Do not confuse an inversion at release with a
// later one. Require a return to the initial profile, not a single flicker.
function midFlightTurn(frames,g){
 const flight=frames.filter(f=>f.t>=g[0].t&&f.t<=g.at(-1).t&&f.conf>=.35)
 const standing=flight.find(f=>f.t>=g[0].t+.27&&f.tilt<35)
 if(!standing)return false
 const during=flight.filter(f=>f.t>=standing.t)
 const inverted=during.filter(f=>f.tilt>126)
 if(inverted.length>=2&&inverted.some((f,i)=>i&&f.t-inverted[i-1].t<.21)&&
    during.some(f=>f.t>inverted[0].t&&f.tilt<50))return true
 const visible=during.filter(f=>f.tilt<54&&Math.abs(f.facing)>.44)
 return visible.some((a,i)=>visible.some((b,j)=>j>i&&b.facing*a.facing<0&&
  b.t-a.t>=.14&&b.t-a.t<.65&&visible[j+1]?.t-b.t<.21&&visible[j+1].facing*b.facing>0&&
  visible.some(c=>c.t>visible[j+1].t&&c.t-b.t<.65&&c.facing*a.facing>0)))
}

// The wide shot must establish a high flight, a descent to the lower
// body and a stationary horizontal posture BEFORE the camera changes.
// Require matching evidence on the close-up. A strand merely reaching
// the floor never proves a catch.
export function floorCatches(data,events){
 const {strands,frames,flights}=data,out=[]
 if(!strands?.length||!flights?.length||data.cycle==='2022')return out
 const [w,h]=dimensions(data.w,data.h)
 for(const g of airWindows(flights,w,h,true)){
  const end=g.at(-1).t
  if(elapsed(g)<1.7||periodRun(g)||midFlightTurn(frames,g)||blocked([...events,...out],g[0].t-.56,end+1.04))continue
  const approach=g.filter(p=>p.t>end-.55&&p.bot!=null&&Math.abs(p.tx-p.x)<p.dx&&p.bot<p.a)
  if(approach.length<4||approach.at(-1).bot-approach[0].bot<h*.12||
   approach.some((q,i)=>i&&q.top<approach[i-1].top-h*.04))continue
  const low=g.filter(p=>p.t>end-.33&&p.dx>=1.48*(p.b-p.a))
  if(low.length<4||elapsed(low)<.16||Math.abs(low[0].x-low.at(-1).x)>.024*w)continue
  const descent=strands.filter(q=>q.t>end&&q.t<=end+.44&&q.top<.14&&q.bottom>.74&&q.width<.11&&q.across>=26)
  if(!contiguous(descent,3,.095))continue
  const hit=descent[0],x=hit.x
  if(descent.some(q=>Math.abs(q.x-x)>.046))continue
  const settled=strands.filter(q=>q.t>hit.t+.13&&q.t<hit.t+.95&&q.top>.66&&q.bottom>.73&&
   Math.abs(q.x-x)<.085&&q.width>.041&&q.width<.23)
  if(settled.length<3||elapsed(settled)<.16)continue
  const prone=frames.filter(f=>f.t>end&&f.t<=end+1.26&&f.conf>=.32&&Math.abs(f.tilt-90)<16&&
    f.hips.y>.68&&f.shoulders.y>.67&&f.wrist&&f.leg&&Math.abs(f.leg.y-f.hips.y)<.52*f.size&&
    (f.hips.x-f.leg.x)*(f.hips.x-f.shoulders.x)<0&&
    (x-f.leg.x)*(f.leg.x-f.hips.x)>0&&Math.abs(x-f.leg.x)*f.ratio<1.85*f.size&&
    Math.abs(f.wrist.x-x)*f.ratio>1.8*f.size)
  if(prone.length<3||elapsed(prone)<.18||prone[0].t-hit.t>.84)continue
  out.push({code:'daCatch',airReview:true,start:approach[0].t,t:hit.t,end:settled.at(-1).t,x,y:hit.bottom-.04,radius:.11,
   metric:'높은 던지기 / 바닥 자세 / 다리로 받기',
   why:'바닥에 누운 상태에서 리본이 손과 떨어진 종아리 근처에 멈췄습니다. 리본 비행 중 한 바퀴 돌았다면 이 받기를 제외하세요.'})
 }
 return out
}

export function kickWindows(frames,duration){
 const times=new Map()
 for(const f of frames){
  if(f.tilt<145||f.size<.075||f.conf<.25||!f.wrist||f.wrist.y<f.shoulders.y+.57*f.size||
   !frames.some(p=>p.t<f.t&&p.t>=f.t-.6&&p.conf>.4&&p.tilt<40&&p.anchor))continue
  for(let j=Math.max(0,Math.round(f.t*20)-9);j<=Math.round(f.t*20)+3&&j/20<duration&&times.size<208;j++){
   if((times.get(j/20)?.tilt??0)<f.tilt)times.set(j/20,f)
  }
 }
 return times
}
export function kickReader(w,h){
 const prev=new Uint8Array(w*h*4)
 let last=-1
 return (px,t,f)=>{
  const ready=t-last<.065
  last=t
  if(!ready){prev.set(px);return}
  const size=f.size*h,cx=f.hips.x*w,cy=f.hips.y*h
  const points=[]
  for(let x=Math.max(2,Math.floor(cx-size*3.4));x<Math.min(w-2,cx+size*3.4);x++)
   for(let y=Math.max(2,Math.floor(cy-3.4*size));y<Math.min(h-2,cy+1.25*size);y++){
    const i=4*(y*w+x)
    const dist=Math.hypot(x-cx,y-cy)
    if(dist<size*.8||dist>3.5*size)continue
    const off=4*Math.ceil(.16*size),lo=i-off,hi=i+off
    if(x<off/4||x>=w-off/4)continue
    // A coloured ridge must be new in the opponent channel and distinct
    // from the immediate left and right background. Keep dark strokes.
    const du=px[i]-px[i+1],dv=px[i+2]-px[i+1]
    let band=-1,weight=0
    for(let k=0;k<3;k++){
     const c=k===0?du:k===1?dv:-du
     if(c<=20||c<=weight)continue
     const a=k===0?0:k===1?2:1,b=k===2?0:1
     if(c-(prev[i+a]-prev[i+b])<14||c-(px[lo+a]-px[lo+b])<16||c-(px[hi+a]-px[hi+b])<16)continue
     if(!k&&dv<4&&du<74)continue
     band=k;weight=c
    }
    if(band>=0)points.push({x,y,band})
   }
  const rays=[]
  for(let deg=-117;deg<=117;deg+=3){
   const rad=deg*Math.PI/180,dx=Math.sin(rad),dy=-Math.cos(rad)
   let n=0,m=0,tip=0
   for(let j=5;j<=25;j++){
    let hits=0,change=0
    for(let q=-2;q<=2;q++){
     const x=Math.round(cx+size*(dx*j*.1+dy*q*.035)),y=Math.round(cy+size*(dy*j*.1-dx*q*.035))
     if(x<0||x>=w||y<0||y>=h)continue
     const i=4*(y*w+x),r=px[i],g=px[i+1],b=px[i+2]
     if(r<93||g<57||g>201||r-g<7||r-g>78||g-b<0||g-b>64||r-b>111)continue
     hits++
     if(Math.abs(r-prev[i])+Math.abs(g-prev[i+1])+Math.abs(b-prev[i+2])>66)change++
    }
    if(hits>=3){
     n++
     if(change>=2)m++
     if(n>=.63*(j-4)&&m>=.51*n)tip=j
    }
   }
   if(tip>=12)rays.push({deg,tip,n,m,dx,dy})
  }
  prev.set(px)
  const best=rays.sort((a,b)=>(b.m+b.n+b.tip)-(a.m+a.n+a.tip))[0]
  if(!best)return
  const {dx,dy,tip,deg}=best
  const row={t,at:f.t,deg,tip,bands:[]}
  for(let k=0;k<3;k++){
   const stroke=points.filter(p=>p.band===k&&Math.abs(p.x-cx)<size*2.5)
   // Search a corridor along the shin and foot. Blur can hide the toe.
   const near=stroke.filter(p=>{
    const along=((p.x-cx)*dx+(p.y-cy)*dy)/size
    return along>.85&&along<=2.55&&Math.abs((p.x-cx)*dy-(p.y-cy)*dx)<.72*size
   })
   const high=stroke.filter(p=>p.y<cy-size*1.54)
   const y=near.map(p=>p.y).sort((a,b)=>a-b)
   const n=near.length
   if(n<4&&high.length<8)continue
   row.bands.push({band:k,n,high:high.length,...(n?{x:near.reduce((a,p)=>a+p.x,0)/n/w,
    top:y[Math.floor(n*.08)]/h,bottom:y[Math.floor(n*.92)]/h}:{})})
  }
  return row
 }
}

// Evidence at the lower end of a descending ribbon. A strand stopping
// next to a shin is insufficient: require a narrow stripe between the
// legs, and a continuing visible support below it, against a clear floor.
export function shinContact(buf,w,h,x){
 const side=Math.max(4,Math.round(.033*h))
 const limb=(i)=>{
  const r=buf[i],g=buf[i+1],b=buf[i+2]
  return r>80&&g>48&&g<185&&r-g>8&&r-g<80&&g-b>0&&g-b<66&&r-b<108
 }
 const silk=i=>{
  const r=buf[i],g=buf[i+1],b=buf[i+2],high=Math.max(r,g,b)
  return high>74&&high-Math.min(r,g,b)>=.43*high&&(b-g>44||g-r>48||r-g>82)
 }
 let best
 for(let y=Math.round(h*.65);y<h*.85;y++){
  const L=Math.max(side+2,Math.round(x*w-h*.16)),R=Math.min(w-side-2,Math.round(x*w+h*.16))
  for(let j=L;j<R;j++){
   const i=4*(w*y+j)
   if(!silk(i))continue
   let k=j
   while(k<R&&silk(4*(w*y+k)))k++
   const width=k-j
   j=k-1
   if(width<2||width>side)continue
   let left=0,right=0
   for(let q=1;q<=side;q++){
    left+=limb(i-4*q)
    right+=limb(i+4*(width-1+q))
   }
   if(Math.min(left,right)<side*.29)continue
   const c=k-width/2
   let rows=0,carpet=0
   for(let q=y+1;q<Math.min(h,y+h*.087);q++){
    let n=0
    for(let a=Math.round(c-side);a<c+side;a++)n+=limb(4*(w*q+a))
    rows+=n>=side*.4
    const l=4*(w*q+Math.round(c-h*.137)),r=4*(w*q+Math.round(c+h*.137))
    if(c>h*.14&&c<w-h*.14&&buf[l+1]>178&&buf[r+1]>178)carpet++
   }
   if(rows<.062*h||carpet<.062*h)continue
   if(!best||Math.abs(best.x-c/w)<.025&&Math.abs(best.y-y/h)<.04){
    if(!best)best={x:c/w,y:y/h,n:0}
    best.n++
   }
  }
 }
 return best?.n>=3?best:undefined
}

export function validKicks(rows,duration){
 const ok=(x,l,h)=>Number.isFinite(x)&&x>=l&&x<=h
 const int=(x,l,h)=>Number.isInteger(x)&&ok(x,l,h)
 return Array.isArray(rows)&&rows.length<=208&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&
  (!i||p.t-rows[i-1].t>.048)&&ok(p.at,0,duration)&&Math.abs(p.t-p.at)<=.49&&
  int(p.deg,-117,117)&&int(p.tip,12,25)&&Array.isArray(p.bands)&&p.bands.length<=3&&
  p.bands.every((b,j)=>b&&int(b.band,0,2)&&(!j||b.band>p.bands[j-1].band)&&
   (b.alignment==null||int(b.alignment,-1000,1000))&&int(b.high,0,230400)&&int(b.n,0,230400)&&(!b.n||ok(b.x,0,1)&&ok(b.top,0,1)&&ok(b.bottom,b.top,1))))
}
// A throw needs an extended leg sweeping overhead and a strip of the
// same colour moving with the distal leg, then leaving it vertically.
// Exclude the dark region above the carpet after a change of shot.
function kickRelease(e,frames,kicks){
 if(!kicks?.length||!e.axisRelease&&!e.linkedRoll)return false
 const g=kicks.filter(p=>Math.abs(p.t-e.start)<.42)
 for(const a of g){
  if(Math.abs(a.deg)<64||Math.abs(a.deg)>110||a.tip<15)continue
  const f=frames.find(f=>Math.abs(f.t-a.at)<.001&&f.conf>=.25&&f.tilt>=145&&f.size>.075&&
    f.wrist&&f.wrist.y>f.shoulders.y+.57*f.size)
  if(!f||!frames.some(p=>p.t<a.t&&p.t>a.t-.44&&p.conf>.4&&p.tilt<75&&p.anchor&&
     (p.shoulders.x-p.hips.x)*Math.sign(a.deg)*p.ratio<-.26*p.size))continue
  const sweep=g.filter(p=>p.at===a.at&&p.t>=a.t&&p.t<=a.t+.24)
  const [first,b]=sweep
  if(first!==a||!b||b.t-a.t>.06||a.deg*b.deg<=0||Math.abs(b.deg)<23||
     Math.abs(a.deg-b.deg)<15||Math.abs(a.deg-b.deg)>54)continue
  const end=sweep.find(p=>p.t>b.t&&p.t-b.t<.115&&Math.abs(p.deg)<19&&p.tip>=16)
  if(!end||Math.abs(f.t-end.t)>.12||Math.abs(end.t-e.start)>.21)continue
  if(!frames.some(q=>Math.abs(q.t-b.t)<.061&&q.tilt>=139&&q.size>.072))continue
  for(const band of a.bands){
   const mid=b.bands.find(v=>v.band===band.band),last=end.bands.find(v=>v.band===band.band)
   if(band.n>=8&&mid?.n>=8&&last?.high>=60&&last.high>Math.max(band.high,mid.high)*1.6&&
      !last.n&&band.top-mid.top>.4*f.size&&band.top-mid.top<1.6*f.size&&
      (band.x-f.hips.x)*Math.sign(a.deg)*f.ratio>.75*f.size&&
      Math.abs(band.x-mid.x)*f.ratio<.54*f.size&&Math.abs(band.top-f.hips.y)<.62*f.size)return end
  }
 }
 return false
}
function shinCatch(e,frames,strands){
 if(!strands?.length)return false
 const approach=strands.filter(p=>p.t>=e.end-.95&&p.t<=e.end&&p.top<.05&&p.width<.075&&p.bottom>.59)
 if(!contiguous(approach,3,.095)||approach.at(-1).bottom-approach[0].bottom<.045||
  approach.some((p,i)=>i&&(p.bottom<=approach[i-1].bottom||Math.abs(p.x-approach[0].x)>.056)))return false
 const tail=approach.at(-1)
 const held=strands.filter(p=>p.t>tail.t&&p.t<tail.t+.57&&p.grip&&p.grip.y>=.69&&p.grip.n>=4)
 if(!contiguous(held,5,.19)||held[0].t-tail.t>.16||Math.abs(held[0].grip.x-tail.x)>.04||
    Math.abs(held[0].grip.y-tail.bottom)>.057||held.some((p,i)=>i&&(
     Math.abs(p.grip.x-held[i-1].grip.x)>.021||Math.abs(p.grip.y-held[i-1].grip.y)>.04)))return false
 const f=frames.find(f=>Math.abs(f.t-held.at(-1).t)<.21&&f.conf>.42&&f.size>.08&&f.tilt<33&&f.anchor&&f.wrist)
 const p=held.at(-1).grip
 return !!f&&Math.abs(f.anchor.x-p.x)*f.ratio<.63*f.size&&f.anchor.y-p.y>.45*f.size&&
  f.wrist.y<p.y-1.1*f.size&&f.hips.y<p.y-.9*f.size
}
export function refineRisks({frames,kicks,strands,cycle},events){
 if(cycle==='2022')return
 for(const e of events){
  if(e.code!=='risk'||e.footRelease||e.legCatch||events.some(p=>p.t>=e.start-.1&&p.t<=e.end+.19&&
    (p.code.startsWith('drop')||['catchBody','catchHelp','support','fall'].includes(p.code))))continue
  if(kickRelease(e,frames,kicks)){
   e.footRelease=true
   e.metric+=' / 발로 던짐'
   e.why='몸을 뒤집고 손으로 짚을 때 다리와 리본이 함께 솟았습니다. 손을 쓰지 않은 시야 밖 던지기로 추정했습니다.'
  }
  if(shinCatch(e,frames,strands)){
   e.legCatch=true
   e.metric+=' / 다리로 받음'
   e.why=(e.footRelease?'거꾸로 돌며 발로 던진 뒤 ':'')+'리본이 내려와 종아리 사이에 멈췄습니다. 손을 쓰지 않은 받기로 추정했습니다. 스틱이 다리에 고정됐는지 확인하세요.'
  }
 }
}

// §3.3.4 and §5.6.3. Isolate one complete pull of a taut ribbon
// during a free front balance. Require release and subsequent recovery
// separately. Neither the throw nor the catch contributes a criterion.
export function balanceBoomerangs({frames,strands,ribbon,cycle},events){
 const out=[]
 if(cycle==='2022'||!strands?.length||!ribbon?.length)return out
 for(const db of events){
  if(db.code!=='frontFree'||!(db.end-db.start>.36))continue
  const held=frames.filter(f=>f.t>=db.start&&f.t<=db.end&&f.tilt>=90&&f.tilt<=139&&
    f.size>.075&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio>.82*f.size)
  if(!contiguous(held,3,.19)||!held.some(f=>f.tilt>=100))continue
  const f=held.at(-1),dir=Math.sign(f.shoulders.x-f.hips.x)
  if(held.some(p=>Math.sign(p.shoulders.x-p.hips.x)!==dir))continue
  const line=strands.filter(q=>q.t>=db.start-.09&&q.t<db.end+1.7&&q.top<.05&&q.width<.21)
  const begin=line.find(p=>p.t<held[0].t&&p.bottom>f.hips.y+1.5*f.size)
  if(!begin||!strands.some(p=>p.t<begin.t&&p.t>=begin.t-.22&&p.top>.19&&p.bottom>.51&&
      Math.abs(p.x-begin.x)<.16)||!ribbon.some(p=>p.t>=begin.t-.41&&p.t<begin.t&&p.hand&&
      p.gap<.9&&p.span>1.6))continue
  // Project the lower endpoint onto the hip–shoulder segment. It
  // must stay below the chest on the bent torso while the tape tightens.
  const pull=line.filter(q=>{
   if(q.t<held[0].t||q.t>f.t||q.rise<20||q.width<.054)return false
   const p=held.reduce((a,b)=>Math.abs(q.t-a.t)<Math.abs(q.t-b.t)?a:b)
   const x=q.x+dir*q.width/2
   const dist=(x-p.hips.x)/(p.shoulders.x-p.hips.x)
   return dist>=-.2&&dist<=.82&&Math.abs(q.bottom-p.hips.y)<.78*p.size
  })
  if(!contiguous(pull,4,.14)||pull[0].bottom-pull.at(-1).bottom<.53*f.size||
     pull.some((p,i)=>i&&p.bottom>pull[i-1].bottom+.011))continue
  const a=pull[0],b=pull.at(-1)
  if(!f.wrist||f.wrist.y>=f.hips.y-f.size||Math.abs(f.wrist.x-b.x)*f.ratio>1.18*f.size)continue
  const outgoing=line.filter(p=>p.t>b.t&&p.t<b.t+.32&&p.bottom<b.bottom-.9*f.size)
  const back=line.filter(p=>p.t>b.t+.25&&p.t<b.t+.82&&p.bottom>f.hips.y-.65*f.size&&
    dir*(p.x-b.x)*f.ratio>f.size)
  if(!contiguous(outgoing,3,.09)||!contiguous(back,3,.09)||
    back.at(-1).bottom-back[0].bottom<.95*f.size)continue
  const path=strands.filter(p=>p.t>=back.at(-1).t+.18&&p.t<=b.t+1.52&&p.top>.21&&
    p.bottom>.61&&p.width>.04&&p.width<.2&&Math.abs(p.x-f.hips.x)<.12)
  if(!contiguous(path,5,.25)||!path.some(p=>p.bottom>.69))continue
  const wrist=frames.filter(q=>q.t>=path[0].t&&q.t<=path.at(-1).t+.17&&q.wrists?.length>=2&&
    q.conf>.45&&q.wrists.some(p=>p.y>q.hips.y-.42*q.size&&dir*(p.x-q.hips.x)*q.ratio<-q.size))
  if(!contiguous(wrist,2,.09)||!ribbon.some(q=>Math.abs(q.t-wrist.at(-1).t)<.15&&q.hand&&
    q.gap<1&&q.span>1.8&&Math.abs(q.x-f.hips.x)<.14)||blocked([...events,...out],begin.t-.15,wrist.at(-1).t))continue
  // The timestamp used for DA/DB matching is the action with both
  // criteria. Never split the same boomerang into a throw and a catch.
  out.push({code:'daAirBoomerang',t:b.t,start:a.t,end:b.t,x:b.x+dir*b.width/2,y:b.bottom,
   dbAt:db.t,radius:.115,metric:'프런트 밸런스 / 가슴 아래에서 당겨 받기',
   why:'상체를 뒤로 젖힌 균형 자세에서 리본 끝을 가슴 아래에서 당긴 것으로 추정했습니다. 당기는 손이 시야 밖에 있었는지와 스틱 회수를 확인하세요.'})
 }
 return out
}
// A leg-driven boomerang may span a change to a distant shot. Do not
// measure a distance across lenses. Re-establish scale and direction in
// each shot and require motion of the lower end before the stick returns.
function highKick(f,frames){
 return f.tilt>=78&&f.tilt<=124&&f.leg&&f.wrist&&f.size>=.08&&f.conf>.31&&
   f.hips.y-f.leg.y>.9*f.size&&f.wrist.y>f.hips.y+.62*f.size&&
   (f.leg.x-f.hips.x)*(f.wrist.x-f.hips.x)<0&&
   frames.some(p=>p.t>f.t&&p.t<f.t+.42&&p.size<f.size*.39&&p.hips.y>.6&&p.tilt>99)
}
export function kickBoomerangs({frames,strands,ribbon,cycle},events){
 const out=[]
 if(cycle==='2022'||!strands?.length||!ribbon?.length)return out
 for(const f of frames){
  if(!highKick(f,frames))continue
  const dir=Math.sign(f.hips.x-f.shoulders.x)
  const side=x=>(x-f.hips.x)*dir*f.ratio/f.size
  if(side(f.wrist.x)>-.8||side(f.leg.x)<.4)continue
  const sweep=frames.filter(q=>q.t>=f.t-.42&&q.t<f.t&&q.thighVisible&&q.anchor&&q.bend>=146&&
   q.conf>.37&&q.leg&&side(q.leg.x)>.48&&Math.abs(q.hips.y-f.hips.y)<.47*f.size)
  if(!contiguous(sweep,3,.18)||sweep[0].leg.y-f.leg.y<1.43*f.size||
     sweep.some((p,i)=>i&&p.leg.y>=sweep[i-1].leg.y))continue
  const release=strands.find(p=>Math.abs(p.t-f.t)<.056&&p.width<.09&&p.rise>=15&&p.top<f.leg.y-.44*f.size&&
    p.bottom>f.leg.y&&side(p.x)>1.34&&side(p.x)<2.6)
  if(!release||!ribbon.some(p=>Math.abs(p.t-f.t)<.09&&p.span>2.6&&p.gap<.54&&side(p.x)<-.12)||
    !strands.some(q=>q.t>release.t&&q.t<release.t+.21&&q.top<release.top&&q.bottom>f.hips.y+f.size&&
     q.bottom-q.top>3*f.size&&side(q.x)>.73))continue
  const far=frames.filter(p=>p.t>release.t&&p.t<release.t+1.8&&p.hips.y>.61&&p.size<f.size*.4)
  if(!contiguous(far,9,.94)||far[0].t-release.t>.36||!far.some(p=>p.tilt>=120)||
   far.some(p=>Math.abs(p.hips.x-far[0].hips.x)*p.ratio>1.6*p.size))continue
  const hand=far.find(p=>p.wrist&&p.tilt<46&&p.conf>.45&&p.hips.y-p.wrist.y>1.35*p.size)
  if(!hand)continue
  const pull=strands.filter(q=>Math.abs(q.t-hand.t)<.3&&q.width<.105&&
    Math.abs(q.x-hand.hips.x)*hand.ratio<2.6*hand.size&&q.bottom<hand.hips.y-hand.size)
  if(!contiguous(pull,3,.18)||pull.at(-1).bottom-pull[0].bottom<1.32*hand.size||
     !ribbon.some(p=>Math.abs(p.t-pull.at(-1).t)<.126&&p.span>2.65&&p.gap<1.5))continue
  const back=strands.filter(q=>q.t>far.at(-1).t&&q.t<far.at(-1).t+.72&&q.bottom>.7&&q.width>.059)
  if(!contiguous(back,6,.33)||back[0].t-far.at(-1).t>.22||back[0].top>.43||
    back.filter(q=>q.across>=16).length<4||back.at(-1).top-back[0].top<.12)continue
  const catchRows=ribbon.filter(q=>q.t>back.at(-1).t&&q.t<back.at(-1).t+.71&&q.gap<1&&q.span>2.4&&q.hand)
  if(!contiguous(catchRows,2,.09)||!catchRows.some(p=>p.gap<.41)||blocked([...events,...out],sweep[0].t,catchRows[0].t))continue
  out.push({code:'daAirBoomerang',t:release.t,x:release.x,y:release.top,start:sweep[0].t,end:catchRows[0].t,radius:.105,
   metric:'뒤로 차올리기 / 시야 밖 / 당겨 받기',
   why:'뒤로 올린 다리 쪽에서 리본이 솟고 반대쪽에 손이 보입니다. 손을 쓰지 않은 던지기로 추정했습니다. 화면 전환 전후 스틱의 궤적은 확인이 필요합니다.'})
 }
 return out
}



// Individual §4.8.1. A slowing last chainé can fall outside the
// constant-cadence run. Require two consecutive half turns with a
// broad–narrow–broad projection each, corroborated above the carpet
// and by the whole silhouette. A narrow leg crossing alone is insufficient.
function thirdChaine(track,poses,w,run){
 // Recover the measured boundary of turn two if the cadence
 // detector already followed a third turn. The mean period cannot
 // locate a particular return when the gymnast slows down.
 if(run.rotations>2){
  const prefix=periodRun(track.filter(p=>p.t<run.end-.24))
  if(!prefix||prefix.start!==run.start||prefix.end>=run.end)return
  return thirdChaine(track,poses,w,prefix)
 }
 const unit=track.map(p=>Math.max(p.b-p.a,2*Math.sqrt(p.n))).sort((a,b)=>a-b)[track.length>>1]
 const period=(run.end-run.start)/run.rotations
 if(run.rotations<2||period<.32||period>.87)return
 const tail=track.filter(p=>p.t>=run.start+2*period-.001&&p.t<=run.start+3.56*period)
 if(tail.length<9)return
 const a=tail[0]
 const hasValley=(u,v)=>tail.some(p=>p.t-u.t>.064&&v.t-p.t>.064&&
  Math.min(u.width,v.width)-p.width>=.145*unit&&
  Math.min(u.mass,v.mass)-p.mass>=.78*unit&&
  Math.min(u.above,v.above)-p.above>=.5*unit)
 for(const b of tail){
  const half=b.t-a.t
  if(half<.16||half>.43||half<.34*period||half>.83*period||!hasValley(a,b))continue
  for(const c of tail){
   const next=c.t-b.t
   if(next<.16||next>.43||Math.abs(next-half)>.29*half||
     c.t-a.t<.72*period||c.t-a.t>1.56*period||!hasValley(b,c))continue
   const last=tail.filter(p=>p.t<=c.t)
   if(last.length<9||last.some((p,i)=>!p.width||p.dx>.67*unit||p.b-p.a<.53*unit||
      p.b-p.a>1.38*unit||i&&(p.t-last[i-1].t>.106||Math.abs(last[i-1].x-p.x)>.42*unit||
      Math.abs(last[i-1].horizon-p.horizon)>.14*unit)))continue
   const flight=last.filter(p=>p.top!=null&&p.bot<p.a-1.55*unit&&p.top<p.a-2.6*unit)
   if(flight.length<last.length*.75||flight.at(-1).t<c.t-.075||flight[0].t>a.t+.075)continue
   const upright=poses.filter(f=>f.t>=a.t-.001&&f.t<=c.t+.001&&f.conf>=.3)
   if(upright.length<4||upright[0].t>a.t+.12||upright.at(-1).t<c.t-.12||
     upright.some((f,i)=>f.tilt>23||!f.hips||i&&f.t-upright[i-1].t>.21||
      !last.some(p=>Math.abs(p.t-f.t)<.07&&Math.abs(f.hips.x*w-p.x)<.43*unit)))continue
   return c.t
  }
 }
}
export function refineBody(data,events){
 if(data.cycle==='2022'||!data.flights?.length||!data.frames?.length||!data.w||!data.h)return
 const scale=Math.min(1,480/Math.max(data.w,data.h)),w=Math.round(data.w*scale),h=Math.round(data.h*scale)
 for(const g of airWindows(data.flights,w,h,true)){
  const run=periodRun(g)
  if(!run)continue
  const e=events.find(e=>e.code==='risk'&&!e.manual&&!e.axisRelease&&!e.linkedRoll&&
   !e.footRelease&&!e.legCatch&&!e.extraTurn&&e.start<=g[0].t&&e.end>=g.at(-1).t&&
   e.t>=run.start&&e.t<=run.end)
  if(!e||events.some(p=>p.t>=e.start-.1&&p.t<=e.end+.19&&
    (p.code.startsWith('drop')||['step','fall','support','catchBody','catchHelp'].includes(p.code))))continue
  const end=thirdChaine(g,data.frames,w,run)
  if(end==null)continue
  e.extraTurn=true
  e.metric='높은 던지기 / 비행 중 3회전'
  e.why='리본이 공중에 있는 동안 상체 윤곽이 넓어졌다 좁아지는 변화가 두 번 더 이어졌습니다. 세 번째 회전을 추정해 0.100점을 더했습니다.'
 }
}

// Measure the actual release/apex before looking at the music. A hand
// or hip acceleration a few frames away can be part of the same action.
export function ribbonAccents(data,events,hits){
 if(data.cycle==='2022')return hits
 const peaks=[]
 for(const e of events){
  if(e.manual||!Number.isFinite(e.start)||!Number.isFinite(e.end))continue
  let t,label
  if(e.code==='turningSplit'&&e.backbend&&e.t>e.start&&e.t<e.end){
   t=e.t;label='회전 도약 정점'
  }else if(e.code==='risk'&&e.footRelease&&data.frames?.length){
   const release=kickRelease(e,data.frames,data.kicks)
   if(!release)continue
   t=release.t;label='발로 던지기'
  }else continue
  if(!peaks.some(p=>Math.abs(p.t-t)<.24))peaks.push({t,x:e.x,y:e.y,conf:.68,label,strength:2,silhouette:true})
 }
 return hits.filter(p=>!peaks.some(q=>Math.abs(q.t-p.t)<.24)).concat(peaks).sort((a,b)=>a.t-b.t)
}

// Store only the alignment of the silk with the head / shoulder axis.
// Raw head coordinates stay local and are never needed on JSON replay.
export function kickProjections(kicks,frames){
 if(!kicks?.length)return kicks
 // Two overlapping scans may describe the same decoded frame. Keep one
 // complete observation. Never synthesize a second time or combine bands.
 const at=new Map()
 const support=q=>q.bands.reduce((total,b)=>total+b.n,0)
 for(const p of kicks){
  const prior=at.get(p.t)
  if(!prior||support(p)>support(prior)||support(p)===support(prior)&&p.tip>prior.tip)at.set(p.t,p)
 }
 return [...at.values()].map(p=>{
  const f=frames.find(q=>Math.abs(p.at-q.t)<.001)
  if(!f?.head||!(f.head.visibility>=.35)||f.tilt<143)return p
  const {head}=f,dx=(head.x-f.shoulders.x)*f.ratio,dy=head.y-f.shoulders.y
  const n=Math.hypot(dx,dy)
  if(!(n>.16*f.size))return p
  return {...p,bands:p.bands.map(b=>{
   if(!b.n)return b
   const vx=(b.x-head.x)*f.ratio,vy=b.top-head.y,r=Math.hypot(vx,vy)
   if(!(r>2.12*f.size))return b
   return {...b,alignment:Math.round(1000*(dx*vx+dy*vy)/(n*r))}
  })}
 })
}

// §4.6 vertical group 2. A turn can begin still standing and finish
// seated. Track alternating side and broad projections through the
// change in height. Never use a lying catch alone to infer a rotation.
function seatedChain(g,frames,w){
 const body=g.map(p=>Math.max(p.b-p.a,2*Math.sqrt(p.n))).sort((a,b)=>a-b)[g.length>>1]
 const poses=frames.filter(f=>f.t>=g[0].t&&f.t<=g.at(-1).t&&f.conf>=.25)
 const stand=poses.filter(f=>f.tilt<26&&f.anchor&&f.anchor.y-f.hips.y>1.02*f.size)
 if(stand.length<2)return
 const start=stand.find((f,i)=>stand[i+2]?.t-f.t<.36)
 if(!start)return
 const low=poses.filter(f=>f.t>start.t&&f.tilt<48&&!f.anchor&&
   f.hips.y>start.hips.y+.84*start.size&&f.hips.y>=start.anchor.y-.49*start.size)
 if(low.length<5||low[0].t-start.t>.76)return
 const val=p=>p.mass
 const crests=g.filter((p,i)=>i&&i+1<g.length&&p.width>=.45*body&&
  val(p)>=val(g[i-1])&&val(p)>val(g[i+1]))
 const valley=(a,b)=>g.some(p=>p.t>a.t+.079&&p.t<b.t-.079&&
   p.width<=Math.min(a.width,b.width)-.145*body&&
   p.mass<=Math.min(a.mass,b.mass)-1.06*body)
 const check=ph=>{
  if(ph.length===5){
   const [a,b,c,d,e]=ph
   if(b.t>=low[0].t||c.t<low[0].t-.16||d.t<low[0].t+.15||
      Math.abs((c.t-a.t)-(e.t-c.t))>.21||!low.some(f=>Math.abs(e.t-f.t)<.115))return
   const path=g.filter(p=>p.t>=a.t&&p.t<=e.t)
   if(path.length<19||path.some((p,i)=>i&&(p.t-path[i-1].t>.09||
     Math.abs(p.x-path[i-1].x)>.53*body||Math.abs(p.b-path[i-1].b)>.34*body)))return
   const dir=Math.sign(e.x-a.x)
   if(Math.abs(e.x-a.x)<body*.78||ph.some((p,i)=>i&&(p.x-ph[i-1].x)*dir<body*.15))return
   const people=poses.filter(f=>f.t>=a.t&&f.t<=e.t)
   if(people.length<8||people.some((f,i)=>f.tilt>58||i&&f.t-people[i-1].t>.26||
    !path.some(p=>Math.abs(p.t-f.t)<.073&&Math.abs(f.hips.x*w-p.x)<.46*body)))return
   const high=g.filter(p=>p.top!=null&&p.a-p.top>2.6*body&&p.a-p.bot>1.55*body)
   if(!high.some(p=>p.t<=a.t&&a.t-p.t<.33)||!high.some(p=>p.t>=e.t&&p.t-e.t<.3)||
     high.filter(p=>p.t>=c.t&&p.t<=e.t).length<5)return
   return ph
  }
  const prev=ph.at(-1)
  for(const p of crests){
   if(!prev?Math.abs(p.t-start.t)>.23:p.t-prev.t<.24||p.t-prev.t>.46||!valley(prev,p))continue
   const match=check([...ph,p])
   if(match)return match
  }
 }
 return check([])
}
export function refineFloor(data,events){
 if(data.cycle==='2022'||!data.flights?.length||!data.frames?.length||!data.w||!data.h)return
 const scale=Math.min(1,480/Math.max(data.w,data.h)),w=Math.round(data.w*scale),h=Math.round(data.h*scale)
 for(const g of airWindows(data.flights,w,h,true)){
  const e=events.find(e=>e.code==='daCatch'&&e.airReview===true&&!e.manual&&e.t>=g.at(-1).t&&e.t<=g.at(-1).t+.45)
  if(!e||events.some(p=>p!==e&&p.t>=g[0].t-.6&&p.t<=e.end+.13&&
   (p.code.startsWith('drop')||['risk','step','fall','support','catchBody','catchHelp'].includes(p.code))))continue
  const turns=seatedChain(g,data.frames,w)
  if(!turns)continue
  const prior=data.ribbon?.findLast(p=>p.t<g[0].t&&p.t>g[0].t-.66&&p.gap<.8)
  if(!prior)continue
  const launch=seatedLaunch(data,g,turns)
  delete e.airReview
  e.code='risk';e.start=prior.t;e.seated=true;e.legCatch=true
  e.metric='선 자세에서 바닥으로 / 두 바퀴 / 다리로 받기'
  e.why='리본이 떠 있는 동안 선 자세에서 무릎을 거쳐 바닥에서 도는 두 바퀴를 추정했습니다. 다리로 받은 동작은 수구난도와 중복 계산하지 않습니다. 던질 때의 회전 종류와 스틱 고정을 확인하세요.'
  if(launch){
   e.seatedRelease=true
   e.start=launch.t
   if(launch.behind)e.footRelease=true
   e.metric='거꾸로 돌며 발로 던지기 / 바닥까지 두 바퀴 / 다리로 받기'
   e.why='다리와 리본이 함께 솟고 한 발로 착지한 뒤, 무릎을 거쳐 두 바퀴를 돈 것으로 추정했습니다. '+(launch.behind?'얼굴 반대편으로 던진 것으로 보입니다. ':'')+'던질 때 회전 종류가 앞선 동작과 달랐는지와 스틱을 잡았는지 확인하세요.'
  }
 }
}
// One uninterrupted inverted throw before a pair of seated turns.
// Use body coordinates on each side of the camera cut. Do not connect
// positions from different lens scales. Only the landing foot is
// followed into the first turn.
function seatedLaunch({kicks,frames},g,turns){
 if(!kicks?.length)return
 const start=turns[0].t,wide=g[0].t
 const shoulder=f=>(f.shoulders.x-f.hips.x)*f.ratio/f.size
 const up=frames.filter(f=>f.t>=wide-.43&&f.t<wide&&f.size>=.075&&
  f.tilt>=143&&f.conf>=.28&&f.wrist&&f.wrist.y>=f.shoulders.y+.61*f.size)
 for(const f of up){
  const entry=frames.findLast(a=>a.t>=f.t-.42&&a.t<f.t&&a.anchor&&a.conf>=.36&&a.tilt<42)
  const lean=entry&&frames.find(a=>a.t>entry.t&&a.t<f.t&&a.anchor&&a.tilt>55&&
    a.tilt<132&&a.conf>.33&&Math.abs(shoulder(a))>.65)
  if(!lean||shoulder(f)*shoulder(lean)<.17)continue
  const path=frames.filter(a=>a.t>=wide&&a.t<=start+.22&&a.conf>=.3&&a.size<f.size*.55)
  const back=path.filter(a=>a.tilt>=134&&shoulder(a)*shoulder(lean)<-.25)
  if(back.length<2||back.at(-1).t-back[0].t>.28||back[0].t-f.t>.67)continue
  const exit=path.find(a=>a.t>back.at(-1).t&&a.tilt>=44&&a.tilt<118&&
   shoulder(a)*shoulder(lean)<-.55)
  if(!exit||exit.t>start||start-exit.t>.24)continue
  const feet=path.filter(q=>q.t>exit.t&&q.tilt<43&&q.contacts?.length)
  if(feet.length<2||feet[0].t>start+.065||feet.at(-1).t-feet[0].t<.085||
   !path.some(q=>q.t>=start&&q.tilt<20&&q.anchor))continue
  const foot=feet[0].contacts[0]
  if(foot.id<27||feet.some(q=>q.contacts.some(p=>p.id!==foot.id||
    Math.abs(foot.x-p.x)*q.ratio>.43*q.size||Math.abs(foot.y-p.y)>.54*q.size)))continue
  const air=g.filter(p=>p.t<=start&&p.top!=null&&p.a-p.top>2.6*(p.b-p.a)&&
    p.a-p.bot>1.5*(p.b-p.a))
  if(air.length<4||air[0].t-f.t>.4||air.at(-1).t<start-.22||
    !air.some(p=>p.top<air[0].top-1.65*(air[0].b-air[0].a)))continue
  const sweep=kicks.filter(p=>Math.abs(p.at-f.t)<.01&&Math.abs(p.t-f.t)<.16)
  for(const a of sweep){
   if(Math.abs(a.deg)<62||Math.abs(a.deg)>112||a.tip<15||a.deg*shoulder(lean)>=0)continue
   const b=sweep.find(q=>q.t>a.t&&q.t<a.t+.069&&q.tip>=15&&q.deg*a.deg>0&&
    Math.abs(q.deg)<58&&Math.abs(a.deg-q.deg)>22&&Math.abs(a.deg-q.deg)<68)
   if(!b)continue
   const side=p=>(p.x-f.hips.x)*Math.sign(a.deg)*f.ratio/f.size
   for(const first of a.bands){
    const next=b.bands.find(v=>v.band===first.band)
    if(first.n<18||!(next?.n>=18)||next.high<10||next.high<=first.high||
     side(first)<1.08||side(first)>2.55||Math.abs(side(first)-side(next))>.64||
     Math.abs(first.top-f.hips.y)>.66*f.size||first.top-next.top<1.11*f.size||
     next.bottom>=f.hips.y-.76*f.size)continue
    const behind=Number.isFinite(next.alignment)&&next.alignment< -900
    return {t:a.t,behind}
   }
  }
 }
}

// A last turn may continue through the catch, even though the wide
// camera view ends earlier. Measure both the legs against the carpet
// and the arms against a dark background. Abstain if the view is busy.
export function catchView(buf,w,h){
 const lo=Math.round(.12*w),hi=w-lo
 const total=(x,y)=>{const i=(y*w+x)*4;return buf[i]+buf[i+1]+buf[i+2]}
 let floor
 for(let y=Math.floor(h*.46);y<h*.81;y++){
  let bright=0
  for(let x=lo;x<hi;x+=3)if(total(x,y)>440)bright++
  if(bright>(hi-lo)*.22){floor=y;break}
 }
 if(!floor)return
 const y=floor+Math.round(.07*h)
 let left=w,right=0,n=0
 for(let i=lo;i<hi;i++)if(total(i,y)<464){left=Math.min(i,left);right=i;n++}
 const span=right-left+1,center=Math.round((right+left)/2)
 if(n<h*.023||n>h*.12||span>.27*h||center<h*.41||center>w-.41*h)return
 const measure=(x1,x2,y1,y2,skin)=>{
  let count=0
  for(let j=Math.max(0,floor+Math.round(y1*h));j<floor+y2*h;j++)
   for(let i=center+Math.round(x1*h);i<center+x2*h;i++){
    const k=(j*w+i)*4,r=buf[k],g=buf[k+1],b=buf[k+2]
    if(skin===2?Math.max(r,g,b)-Math.min(r,g,b)>74:skin?r>80&&g>45&&g<202&&r-g>8&&r-g<82&&g-b>-4&&g-b<66:
      r+g+b>104&&r+g+b<610&&Math.max(r,g,b)-Math.min(r,g,b)<86)count++
   }
  return count
 }
 return {x:center/w,y:floor/h,legs:span/h,
  left:measure(-.36,-.135,-.31,-.13,false),right:measure(.135,.36,-.31,-.13,false),
  back:measure(-.08,.08,-.275,-.135,true),lift:measure(-.13,.13,-.42,-.305,true),
  fall:measure(-.067,.067,-.515,-.377,2),torso:measure(-.14,.14,-.285,-.13,false)}
}
export function validCatchView(v){
 return !!v&&[v.x,v.y,v.legs].every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&
  ['left','right','back','lift','fall','torso'].every(k=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<=480*480)
}

// FIG individual §§4.8.1, 4.8.4. Require both outer half-turns:
// front to rear before a complete three-turn run and rear to front
// with the catch. A new turn initiated after retrieval is excluded.
export function refineFourth(data,events){
 if(data.cycle==='2022'||data.type!=='리본'||!data.strands?.length||!data.frames?.length||
    !data.flights?.length||!(data.w>0&&data.h>0))return
 const h=Math.round(data.h*Math.min(1,480/Math.max(data.w,data.h))),area=h*h
 for(const e of events){
  if(e.code!=='risk'||e.manual||!e.extraTurn||e.catchTurn||e.axisRelease||e.linkedRoll||e.legCatch||e.footRelease)continue
  const g=data.flights.filter(p=>p.t>=e.start&&p.t<=e.end)
  if(g.length<20||g.some((p,i)=>i&&(p.t-g[i-1].t>.11||Math.abs(p.horizon-g[i-1].horizon)>.025*h)))continue
  const a=g[0].t,b=g.at(-1).t
  const entry=data.frames.filter(f=>f.t>=e.start&&f.t>=a-.55&&f.t<a&&f.tilt<16&&f.conf>.5&&f.anchor)
  const front=entry.filter(f=>f.facing<-.46)
  const side=entry.filter(f=>f.t>front.at(-1)?.t&&Math.abs(f.profileSide)===1&&Math.abs(f.facing)<.26)
  if(front.length<2||side.length<2||a-side.at(-1).t>.18||side.at(-1).t-front.at(-1).t>.29||
    !data.frames.some(f=>f.t>a&&f.t<=a+.33&&f.facing<-.55&&f.conf>.48&&f.tilt<19))continue
  const run=data.strands.filter(p=>p.t>b&&p.t<b+.72&&p.t<=e.end&&validCatchView(p.view))
    .map(p=>({...p.view,t:p.t}))
  if(run.length<9||run[0].t>b+.115||run.some((p,i)=>i&&(p.t-run[i-1].t>.106||
    Math.abs(p.x-run[i-1].x)>.045||Math.abs(p.y-run[i-1].y)>.02)))continue
  const rear=run.filter(p=>p.t<b+.21&&p.legs>.102&&p.back>.006*area&&p.fall<.00015*area)
  if(rear.length<2)continue
  const first=rear[0],toward=first.left<first.right?'right':'left',away=toward==='left'?'right':'left'
  if(first[away]<.0015*area||first.lift<.00054*area)continue
  const narrow=run.filter(p=>p.t>rear.at(-1).t&&p.t<b+.4&&p.legs<first.legs*.5&&
    p.torso<first.torso*.87&&p.back<first.back*.7&&p[away]<first[away]*.55&&p.fall<.00024*area)
  if(narrow.length<2||!narrow.some(p=>p.lift>.00064*area))continue
  const sideEnd=narrow.at(-1).t
  const catching=run.find(p=>p.t>sideEnd&&p.t<=sideEnd+.17&&p.fall>.00048*area&&
    p.legs>.067&&p[toward]>first[toward]+area*.0015&&p.torso>narrow[0].torso*1.14)
  if(!catching)continue
  const finish=run.filter(p=>p.t>catching.t&&p.t<=catching.t+.26&&p.legs>=first.legs*.85&&
    p.back<.4*first.back&&p.fall>Math.max(.0012*area,catching.fall*1.22)&&p.lift<.0003*area)
  if(finish.length<2||!data.ribbon?.some(p=>p.t>finish.at(-1).t&&p.t<=finish.at(-1).t+.59&&p.span>1.6&&p.gap<.8)||
    events.some(p=>p.t>=e.start&&p.t<=e.end+.12&&(p.code.startsWith('drop')||
      ['support','fall','step','catchBody','catchHelp'].includes(p.code))))continue
  e.catchTurn=true
  e.metric='높은 던지기 / 비행 중 3회전 / 받으며 4회전 완성 추정'
  e.why='연속 세 바퀴 전후에 정면에서 옆으로 도는 모습과, 받는 동안 다리가 모였다 벌어지며 상체 방향이 바뀌는 모습이 이어졌습니다. 화면 전환 전후의 회전과 실제 스틱 접촉 시점을 확인하세요.'
 }
}

// Follow the moving leg on each side of its single support, through a
// close-up following the long shot. Texture on the two sides of the
// torso must also change. Do not join absolute coordinates across cuts.
export function legView(px,w,h,t){
 const step=Math.max(1,Math.round(h/100)),lo=Math.floor(w*.155),hi=w-lo
 const sample=(x,y,mode)=>{
  const i=(y*w+x)*4,r=px[i],g=px[i+1],b=px[i+2]
  if(mode===0)return r+g+b>510
  const skin=r-g>12&&g>=b&&r>68&&r+g+b<538
  return mode===1?skin:mode===2?r+g+b<500:mode===3?skin:r+g+b<260
 }
 let y
 for(let j=Math.floor(h*.4);j<.71*h;j++){
  let n=0
  for(let x=0;x<w;x+=step)if(sample(x,j,0))n++
  if(n*step>w*.65){y=j;break}
 }
 if(!y)return
 function row(dy,mode=1,from=lo,to=hi){
  const a=[]
  for(let x=from;x<to;x++)if(sample(x,y+Math.round(dy*h),mode))a.push(x)
  return a
 }
 const base=row(.24)
 if(base.length<.013*h||base.length>.095*h||base.at(-1)-base[0]>.35*h)return
 const x=base[base.length>>1]
 if(x<.36*h||x>w-.36*h)return
 const scan=(d,mode)=>row(d,mode,x-Math.round(.265*h),x+Math.round(.265*h))
 const hips=scan(.011,2)
 if(hips.length<.04*h||hips.length>.23*h)return
 const center=hips[hips.length>>1]
 const mid=scan(.158,1),knee=scan(.097,1)
 if(mid.length<.02*h||knee.length<.033*h||Math.abs(x-center)>.16*h)return
 const part=(dy,mode)=>{
  let n=0,c=0
  for(let j=Math.round(h*(dy-.027));j<Math.round(h*(dy+.027));j++)
   for(let i=center-Math.floor(.05*h);i<=center+Math.floor(.05*h);i++){
    if(sample(i,y+j,mode))n++
    c++
   }
  return Math.round(100*n/c)
 }
 return {t,y:y/h,x:center/w,anchor:x/w,foot:base.length/h,reach:(base.at(-1)-base[0])/h,
  bias:(knee[0]+knee.at(-1)-2*x)/h,swing:(mid[0]+mid.at(-1)-2*x)/h,
  width:(mid.at(-1)-mid[0])/h,torso:part(-.1,3),cloth:part(-.1,4),neck:part(-.16,3)}
}

export function validLegViews(rows,duration){
 const unit=x=>Number.isFinite(x)&&x>=0&&x<=1
 return Array.isArray(rows)&&rows.length<=420&&rows.every((q,i)=>q&&Number.isFinite(q.t)&&q.t>=0&&q.t<=duration&&
  (!i||q.t-rows[i-1].t>.048)&&[q.x,q.y,q.anchor,q.foot,q.reach,q.width].every(unit)&&
  unit(Math.abs(q.bias))&&unit(Math.abs(q.swing))&&[q.torso,q.cloth,q.neck].every(n=>Number.isInteger(n)&&n>=0&&n<=100))
}

// Individual §4.8.3. A step between the basic rotations and the late
// rotation is permissible. Require motion before retrieval, a leg sweep
// across a single support and a persistent reversal of the torso profile.
export function crossesSupport(rows,grip,ratio){
 if(rows.length<9||rows.at(-1).t-rows[0].t<.44||rows.some((p,i)=>i&&
    (p.t-rows[i-1].t>.106||Math.abs(p.y-rows[0].y)>.025||Math.abs(p.x-rows[i-1].x)*ratio>.067)))return false
 const faces=rows.filter(p=>p.foot<.033&&p.reach<.037&&p.width<.059&&p.neck>=35&&p.torso<=14&&p.cloth>=75)
 if(faces.length<3||faces.at(-1).t-faces[0].t>.32||faces.at(-1).t-faces[0].t<.095||
   faces.some((p,i)=>i&&p.t-faces[i-1].t>.06))return false
 const a=faces[0],b=faces.at(-1)
 const start=rows.filter(p=>p.t<a.t&&p.reach>.07&&p.width>.073&&p.neck<a.neck-15)
 if(start.length<2||start[1].t-start[0].t>.115)return false
 const spread=rows.find(p=>p.t<a.t&&p.t>=a.t-.16&&p.foot<.039&&p.reach<.048&&Math.abs(p.bias)>.12&&p.width>.077)
 if(!spread||spread.t<=start[0].t)return false
 const cross=rows.find(p=>p.t>b.t&&p.t<=b.t+.125&&p.foot<.039&&p.reach<.048&&p.width>.096&&
  Math.abs(p.swing)>.084&&p.swing*spread.bias<0&&Math.abs(p.anchor-b.anchor)*ratio<.049)
 if(!cross||cross.t>=grip.t||grip.t-cross.t>.47)return false
 const end=rows.filter(p=>p.t>cross.t&&p.t<=grip.t+.025&&p.t-cross.t<.34&&p.torso>b.torso+23&&
    p.cloth<b.cloth-15&&Math.abs(p.anchor-grip.x)*ratio<.091)
 return end.length>=3&&end.at(-1).t-end[0].t>=.095&&end.some(p=>p.reach>.047&&p.foot>.031)&&
  end.some(p=>p.neck>70)&&end.at(-1).t>=grip.t-.13
}
export function closeTurns(d,events){
 if(d.cycle==='2022'||!d.legViews?.length||!d.strands?.length||!d.flights?.length||!d.frames?.length)return
 const [w,h]=dimensions(d.w,d.h)
 for(const e of events){
  if(e.code!=='risk'||e.manual||!e.legCatch||!e.axisRelease||e.closeTurn||e.seated||e.extraTurn)continue
  const g=airWindows(d.flights,w,h,true).find(g=>g[0].t>=e.start&&g.at(-1).t<e.end&&e.t>=g[0].t&&e.t<=g.at(-1).t)
  if(!g)continue
  const run=periodRun(g),cut=g.at(-1).t,ratio=w/h
  if(!run||run.rotations!==2||cut-run.end>.44||run.end>cut+.04||
     events.some(p=>p.t>=e.start&&p.t<=e.end+.12&&(p.code.startsWith('drop')||['support','step','fall','catchHelp','catchBody'].includes(p.code))))continue
  const wide=d.frames.filter(f=>f.t>=run.end-.22&&f.t<=cut&&f.conf>.37&&f.anchor&&f.tilt<16&&f.size<.073)
  if(wide.length<4||wide.at(-1).t<cut-.12||!wide.some(p=>p.wide>=45)||
    !wide.some(p=>p.wide<24&&p.t>wide[0].t+.18))continue
  const held=d.strands.find(p=>p.t>cut&&p.t<=e.end&&p.grip)
  if(!held||held.t-cut<.42||held.t-cut>1.08)continue
  const rows=d.legViews.filter(q=>q.t>cut&&q.t<=held.t+.025)
  if(!rows.length||rows[0].t>cut+.115||!crossesSupport(rows,{t:held.t,x:held.grip.x},ratio))continue
  e.closeTurn=true
  e.metric=e.metric.replace('공중에서 2회','비행 중 2회 / 받으며 1회')
  e.why='두 바퀴를 돈 뒤 다리가 지지발 양쪽을 지나고 상체가 정면에서 뒷면으로 돌아 다리로 받았습니다. 추가 한 바퀴로 추정했습니다. 카메라 전환 앞뒤가 이어지는지 확인하세요.'
 }
}

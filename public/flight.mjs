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
 const cap=Array.from(v.pts).filter(k=>k/w<=v.minY+6)
 const u=cap.reduce((a,k)=>a+k%w,0)/cap.length/w
 return {t,x:a,top,bottom:baseY,width:(v.maxX-v.minX)/w,
  rise:Math.max(...[u-dx,u+dx,u-dx*.58,u+dx*.58].map(c=>area(c,top))),
  across:Math.max(limb(x(base),baseY-.032),limb(x(base),baseY-.062)),
  ...(trailing?{tailX:x(trailing),tailY:trailing.maxY/h}:{})}
}
export function validStrands(rows,duration){
 const pos=n=>Number.isFinite(n)&&n>=0&&n<=1
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100
 return Array.isArray(rows)&&rows.length<=420&&rows.every((q,i)=>q&&Number.isFinite(q.t)&&q.t>=0&&
  q.t<=duration&&(!i||q.t-rows[i-1].t>.048)&&pos(q.x)&&pos(q.top)&&pos(q.bottom)&&q.bottom>=q.top&&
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

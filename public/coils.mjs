// A roll can hide both wrists and reverse the pose landmarks. Around a
// low, folded pose, inspect the carpet, moving leg and adjacent ribbon
// separately. Keep only normalized geometry. Insufficient contrast is a miss.
const median=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]
export function rollWindows(frames,duration){
 const groups=[]
 for(const p of frames){
  if(p.tilt<65||p.hips.y<.575||p.shoulders.y<=.54||p.conf<.24)continue
  if(!groups.length||p.t-groups.at(-1).at(-1).t>.56)groups.push([])
  groups.at(-1).push(p)
 }
 const times=new Set()
 for(const g of groups){
  if(g.length<3||g.at(-1).t-g[0].t<.38)continue
  for(let i=Math.max(0,Math.floor(g[0].t*20)-15);i<=Math.ceil(g.at(-1).t*20)+12&&i/20<duration;i++){
   if(times.size>=440)break
   times.add(i/20)
  }
 }
 return [...times]
}

export function floorReader(w,h){
 const tones=new Uint8Array(w*h),color=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 return (buf,t,frames)=>{
  const views=frames.filter(f=>Math.abs(f.t-t)<.48&&f.conf>.24&&f.size*h>=14)
  if(views.length<2)return
  const s=median(views.map(f=>f.size))*h,cx=median(views.map(f=>f.hips.x))*w,cy=median(views.map(f=>f.hips.y))*h
  if(cy<h*.49||s<16||s>h*.235)return
  const left=Math.max(1,Math.floor(cx-s*3.6)),right=Math.min(w-2,Math.ceil(cx+s*3.6))
  const top=Math.max(1,Math.floor(cy-3.15*s)),bottom=Math.min(h-2,Math.round(cy+s*1.6))
  let ground=0
  tones.fill(0);color.fill(0)
  for(let y=bottom;y>=top;y--){
   let light=0
   for(let x=left;x<=right;x++){
    const n=y*w+x,j=4*n,r=buf[j],g=buf[j+1],b=buf[j+2]
    const max=Math.max(r,g,b),range=max-Math.min(r,g,b)
    if(g>130&&r>145&&b>92&&range<105)light++
    if(max>=119&&range>88)color[n]=1
    if(r>=91&&g>=55&&r-g>13&&r-g<73&&g-b>5&&g-b<57&&r-b<104&&g<168)tones[n]=1
   }
   if(light>.5*(right-left)&&y>cy-1.3*s)ground=y
  }
  if(!ground||ground>cy+.92*s)return
  let best,weight=0
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const seed=y*w+x
   if(!tones[seed])continue
   let n=1,lo=x,hi=x,base=y
   queue[0]=seed;tones[seed]=0
   for(let k=0;k<n;k++){
    const p=queue[k],a=p%w,b=(p-a)/w
    if(a<lo)lo=a
    if(a>hi)hi=a
    if(b>base)base=b
    for(let j=p-w;j<=p+w;j+=w)for(let l=j-1;l<=j+1;l++)if(tones[l]){
     queue[n++]=l;tones[l]=0
    }
   }
   if(base<ground-.23*s||base>ground+1.74*s||hi-lo<.26*s||n<.11*s*s||
      Math.abs((lo+hi)/2-cx)>2.55*s||base-y<.62*s||base-y>3.75*s)continue
   const merit=n/(1+.32*Math.abs((lo+hi)/2-cx)/s)
   if(merit<weight)continue
   let upper=0,un=0,lower=0,ln=0
   for(let k=0;k<n;k++){
    const p=queue[k],a=p%w,b=(p-a)/w
    if(b<y+.24*(base-y)){upper+=a;un++}
    if(b>base-.24*(base-y)){lower+=a;ln++}
   }
   if(un<5||ln<5)continue
   weight=merit
   best={t,size:s/h,top:y/h,base:base/h,x:lower/ln/w,tip:upper/un/w,ground:ground/h}
  }
  if(!best)return
  // Count separated stripe crossings in parallel rows. Suppress solid
  // patches and large empty gaps, then retain only the densest cluster.
  let stripes=0,full=0,core=[]
  for(let y=Math.max(top,Math.floor(best.base*h-1.53*s));y<=Math.min(bottom,best.base*h-.25*s);y++){
   const row=[]
   let last=-100,first=last
   const push=()=>{if(last-first>=1&&last-first<.35*s)row.push((first+last)/2)}
   for(let x=left;x<=right;x++)if(color[y*w+x]){
    if(x-last>Math.max(2,.08*s)){push();first=x}
    last=x
   }
   push()
   let start=0
   for(let i=0;i<row.length;i++){
    if(i&&row[i]-row[i-1]>.98*s)start=i
    while(row[i]-row[start]>2.75*s)start++
    const count=i-start+1
    if(count<4||row[i]-row[start]<.82*s)continue
    stripes=Math.max(stripes,count)
    if(count>=4){full++;core.push([y,row[start],row[i]]);break}
   }
  }
  if(core.length){
   const [y,a,b]=core[Math.floor(core.length/2)]
   best.left=a/w;best.right=b/w;best.y=y/h
  }
  return {...best,stripes,full}
 }
}
export function validRipples(rows,duration){
 const ok=(n,lo=0,hi=1)=>Number.isFinite(n)&&n>=lo&&n<=hi
 return Array.isArray(rows)&&rows.length<=440&&rows.every((p,i)=>p&&ok(p.t,0,duration)&&
  (!i||p.t-rows[i-1].t>.048)&&ok(p.x)&&ok(p.tip)&&ok(p.size,.01,.24)&&ok(p.ground)&&
  ok(p.top)&&ok(p.base,p.top,1)&&Number.isInteger(p.stripes)&&Number.isInteger(p.full)&&
  ok(p.full,0,480)&&(p.full?ok(p.left)&&ok(p.right,p.left,1)&&ok(p.y)&&ok(p.stripes,4,120):
   p.stripes===0&&p.left==null&&p.right==null&&p.y==null))
}

// A single frame with four crossings does not establish a spiral. Look
// for a continuous moving pattern, a low support and a complete roll
// from an upright trunk through inversion and out on the other side.
export function rollSpirals(rows,frames,events){
 if(!rows?.length||!frames.length)return []
 const groups=[],ratio=frames[0].ratio
 const mid=p=>(p.left+p.right)/2
 const side=p=>Math.sign(mid(p)-p.x)
 const angle=p=>(p.tip-p.x)*ratio/p.size
 const tall=p=>(p.base-p.top)/p.size
 for(const p of rows){
  if(p.stripes<4||p.full<7||tall(p)<1.43||p.base<p.ground-.05*p.size||
     Math.abs(mid(p)-p.x)*ratio>2.45*p.size||p.y>p.base||p.y<p.base-1.65*p.size)continue
  const last=groups.at(-1)?.at(-1)
  if(!last||p.t-last.t>.12||Math.abs(last.ground-p.ground)>.04||
     Math.abs(mid(last)-mid(p))*ratio>.86*p.size||side(last)!==side(p))groups.push([])
  groups.at(-1).push(p)
 }
 const out=[]
 for(const g of groups){
  const a=g[0],b=g.at(-1),start=a.t,end=b.t
  if(g.length<7||end-start<.33||end-start>1.34||g.filter(p=>p.full>=11).length<4||
     Math.abs(mid(b)-mid(a))*ratio<.32*a.size||!g.some(p=>tall(p)>2.12)||
     !g.some(p=>Math.abs((mid(p)-p.x)-(mid(a)-a.x))*ratio>.17*a.size))continue
  const dir=Math.sign(a.x-b.x)
  if((a.x-b.x)*ratio*dir<.44*a.size||g.filter(p=>angle(p)*dir>.34).length<2||
     !g.some(p=>Math.abs(angle(p))<.24&&tall(p)>1.78))continue
  const exit=rows.filter(p=>p.t>end&&p.t<=end+.58&&Math.abs(p.ground-a.ground)<.046&&
    Math.abs(p.x-b.x)*ratio<1.36*a.size&&angle(p)*dir<-.42&&tall(p)<1.74)
  if(exit.length<3||exit.at(-1).t-exit[0].t<.096)continue
  const low=f=>f.hips.y>=a.ground-.5*a.size&&f.conf>=.25
  const before=frames.filter(f=>f.t>=start-.78&&f.t<start&&low(f)&&f.tilt<48&&
   (f.hips.x-f.shoulders.x)*dir*ratio>.12*f.size)
  const roll=frames.filter(f=>f.t>=start&&f.t<=end+.16&&low(f)&&f.tilt>=72&&f.tilt<=139&&
   f.shoulders.y>a.ground-.45*a.size)
  const after=frames.filter(f=>f.t>end&&f.t<=end+1.13&&f.tilt<50&&f.conf>=.28)
  if(before.length<2||roll.length<2||after.length<2||
     events.some(e=>e.t>=start-.22&&e.t<=end+.48&&
      (e.code.startsWith('drop')||['risk','fall','support','pencheTurn','daSpiral','daSnake'].includes(e.code))))continue
  const peak=g.reduce((a,b)=>a.full>=b.full?a:b)
  out.push({code:'daSpiral',start,end,t:peak.t,x:mid(peak),y:peak.y,
   radius:Math.min(.28,Math.max(.065,(peak.right-peak.left)*.76)),
   metric:'바닥 구르기 / 반복 윤곽 '+g.length+'프레임',
   why:'등을 대고 다리가 머리 위를 지나 반대쪽으로 넘어가는 동안 리본 무늬가 이어져 나선과 바닥 회전으로 추정했습니다.'})
 }
 return out
}

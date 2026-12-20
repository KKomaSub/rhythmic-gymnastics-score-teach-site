// Second view of an athlete-centred 144×144 image. Use neighbouring pixels
// on BOTH sides of a limb. A straight edge or a one-pixel string cannot
// supply a whole leg. The origin is free to move a few pixels when a hip
// tracker follows a bent torso instead of the anatomical pelvis.
const rays=[]
for(let slope=-32;slope<=32;slope+=4){
 const line=[]
 for(let d=10;d<=43;d+=3)line.push(Math.round(slope*d/40)*576)
 rays.push({slope,line})
}
const colourDistance=(im,i,j)=>Math.abs(im[i]-im[j])+Math.abs(im[i+1]-im[j+1])+Math.abs(im[i+2]-im[j+2])
// If the floor and the wall meet behind the athlete, contrast above
// and below a thigh is asymmetric. Measure row background using three
// distant patches instead. Only keep a segment with thickness and no
// more than two missing samples in succession.
function limb(im,side){
 const markers=new Uint8Array(12*104)
 for(let j=0;j<12;j++)for(let y=0;y<104;y++){
  const i=4*(144*(20+y)+72+side*(10+j*3))
  if(!im[i+3])continue
  let w=0
  for(const x of [4,15,128,139]){
   const b=4*(144*(20+y)+x)
   if(im[b+3]&&colourDistance(im,i,b)>62)w++
  }
  if(w<3)continue
  if(Math.min(colourDistance(im,i,i+1152),colourDistance(im,i,i-1152))>92)continue
  markers[j*104+y]=1
 }
 let best=0,angle=0,root=0
 for(let y=-8;y<=8;y+=4)for(const {slope,line} of rays){
  let inside=0,outside=0,hits=0,weight=0,gap=0
  for(let j=0;j<line.length;j++){
   const at=52+y+line[j]/576+104*j,w=j<5?10:8
   if(!markers[at]||markers[at-w]&&markers[at+w]){
    if(++gap>2)break
    continue
   }
   const i=41760+y*576+side*(10+j*3)*4+line[j]
   const contrast=Math.min(colourDistance(im,i,i-w*576),colourDistance(im,i,i+w*576))
   if(j<5)inside++
   if(j>7)outside++
   gap=0;hits++;weight+=Math.min(120,contrast)/20+2*(2-markers[at-w]-markers[at+w])
  }
  if(inside<3||outside<2||hits<8)continue
  const v=Math.round(hits*9+weight-Math.abs(y)/2)
  if(v>best){best=v;root=y;angle=slope}
 }
 return [best,angle,root]
}
// Look for a very narrow moving rim on both sides of the body. Do not
// infer that a ring passes through a body part from the rim alone.
function wire(im,side){
 let best=0,loc=0,tilt=0
 for(let slope=-8;slope<=8;slope+=2)for(let y=-26;y<=32;y+=2){
  let hits=0,score=0,far=0
  for(let x=12;x<=60;x+=3){
   const i=41760+side*x*4+576*(y+Math.round(slope*(x-30)/40))
   if(!im[i+3]||!im[i-2301]||!im[i+2307])continue
   const mid=im[i]+im[i+1]+im[i+2]
   const background=Math.max(im[i-2304]+im[i-2303]+im[i-2302],im[i+2304]+im[i+2305]+im[i+2306])
   const v=mid-background
   if(v>84&&colourDistance(im,i-2304,i+2304)<140){
    hits++;score+=Math.min(260,v);if(x>=39)far++
   }
  }
  const q=Math.round(hits*8+score/30)
  if(hits>=6&&far>=2&&q>best){best=q;loc=y;tilt=slope}
 }
 return [best,loc,tilt]
}
export function contourProfile(img,type){
 const result=[...limb(img,-1),...limb(img,1)]
 if(type==='후프')result.push(...wire(img,-1),...wire(img,1))
 return result
}
export function validProfile(p,type){
 return Array.isArray(p)&&p.length===(type==='후프'?12:6)&&p.every((v,i)=>Number.isInteger(v)&&
   (i%3===0?v>=0&&v<=(i<6?230:284):i<6?v%4===0&&Math.abs(v)<=(i%3===1?32:8):
    v%2===0&&(i%3===1?v>=-26&&v<=32:Math.abs(v)<=8)))
}
const around=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const duration=list=>list.length?list.at(-1).t-list[0].t:0
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
const spread=a=>a.length?Math.max(...a)-Math.min(...a):0
const contact=(e,a,b)=>a<=(e.end??e.t)&&b>=(e.start??e.t)
const unsafe=e=>/^(support|fall|risk|step|drop\w+|handReview|catch[23])$/.test(e.code)
function runs(g,dt){
 const out=[]
 for(const p of g){
  if(!out.length||p.t-out.at(-1).at(-1).t>dt+1e-6)out.push([])
  out.at(-1).push(p)
 }
 return out
}
const body=(e,rules)=>rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구'
const sizeOK=(g,s)=>g.every((p,k)=>p.s>=.54*s&&p.s<=1.55*s&&
 (!k||p.t-g[k-1].t<=.11&&Math.abs(p.x-g[k-1].x)<.62*s&&Math.abs(p.y-g[k-1].y)<.85*s))
function worked(d,a,b,s){
 const seq=((d.type==='리본'?d.ribbon:d.type==='볼'?d.balls:d.apparatus)||[]).filter(around(a-.105,b+.12)).filter(p=>{
  if(d.type==='리본')return p.span>1.8&&p.length>=2&&p.gap<3.6
  if(d.type==='곤봉')return p.score>=350&&Math.hypot(p.bx,p.by)<3.6
  return d.type==='후프'?p.r>0&&p.count>=30:p.quality>=22&&Math.hypot(p.bx,p.by)<3.4
 })
 if(seq.length<2||duration(seq)<.085||!seq.some(around(a-.01,b+.01)))return false
 if(d.type==='리본')return seq.some(p=>p.gap<1.9||p.hand&&p.hand!==0)&&
  spread(seq.map(p=>p.height))+spread(seq.map(p=>p.width))>.48*s
 return Math.hypot(spread(seq.map(p=>p.bx)),spread(seq.map(p=>p.by)))>.68
}
// Detect a rapid jeté even when both ankle labels disappear against the
// floor line. No increase for back bend without direct contact evidence.
// Each flight supplies its own take-off, airborne extension, changing
// direction, return to support and concurrent apparatus action.
export function flightShapes(d,events,table){
 const {frames:f,actionView:rows}=d,found=[]
 if(!rows?.length||!f?.length||d.cycle==='2022')return []
 const feet=f.filter(p=>p.conf>=.38&&p.anchor&&p.tilt<45)
 for(let j=1;j<feet.length;j++){
  const a=feet[j-1],b=feet[j],start=a.t,end=b.t,dt=end-start
  if(dt<.28||dt>.68||Math.abs(a.size/b.size-1)>.56)continue
  if(events.some(e=>contact(e,start-.05,end+.05)&&(unsafe(e)||body(e,table))))continue
  const g=f.filter(around(start+.001,end-.001))
  if(g.length<4||g.some(p=>p.tilt>58||p.anchor&&p.conf>=.38))continue
  const s=(a.size+b.size)/2,h=Math.min(...g.map(p=>p.hips.y))
  if(h>Math.min(a.hips.y,b.hips.y)-.07*s||Math.max(a.hips.y,b.hips.y)-h<.24*s||
    Math.abs(a.hips.x-b.hips.x)*a.ratio>2.2*s||!worked(d,start,end,s))continue
  const clip=rows.filter(around(start-.025,end+.025)).filter(p=>p.cross&&p.profile)
  if(clip.length<6||!sizeOK(clip,s))continue
  const air=clip.filter(p=>p.cross[3]===0&&p.t>start&&p.t<end)
  if(air.length<4||duration(air)<.14)continue
  const prior=f.filter(around(start-.24,start+.012)).filter(p=>p.anchor&&p.tilt<36&&Math.abs(p.facing)>.29)
  if(prior.length<2)continue
  const dir=Math.sign(prior.at(-1).facing)
  const shift=f.filter(around(end-.01,end+.235)).filter(p=>p.anchor&&p.tilt<36&&p.facing*dir<-.23)
  const wide=g.filter(p=>p.wide>=160)
  const dual=air.filter(({profile:v})=>v[0]>=136&&v[3]>=136&&v[1]+v[4]<=12)
  const extended=dual.some(p=>Math.abs(p.profile[1]+p.profile[4])<=12)
  const peak=wide.length?wide.reduce((p,q)=>p.wide>q.wide?p:q):null
  const sweep=[0,3].some(k=>{
   const part=air.filter(p=>p.profile[k]>=145)
   return part.length>=3&&part.some(p=>p.profile[k+1]>=4&&part.some(q=>q.t>p.t+.075&&q.profile[k+1]<=-8&&
    p.profile[k+1]-q.profile[k+1]>=20))
  })
  if(!extended&&!sweep||!peak&&dual.length<2||!shift.length&&!extended)continue
  if(!peak&&(!g.some(p=>p.wide>=139)||!extended))continue
  const p=peak||dual[0]
  const turn=shift.length&&prior.every(p=>dir*p.facing>0)&&
    g.some(p=>Math.abs(p.facing)<.22)&&g.some(p=>p.tilt>14)
  found.push({code:turn?'turningSplit':'split',flight:true,start,end,t:p.t,x:p.hips?.x??p.x,y:p.hips?.y??p.y,
   metric:'비행 '+dt.toFixed(2)+'초 / '+(peak?'다리 '+Math.round(peak.wide)+'°':'양쪽 다리 윤곽 '+dual.length+'장'),
   why:'이륙과 착지 사이에 지지 다리가 사라지고 다리가 반대 방향으로 뻗었습니다. 수구 이동과 '+
     (turn?'착지 후 어깨 방향 반전을 함께 확인했습니다.':'다리 윤곽을 대조했습니다.')+' 공중 자세와 등 젖히기 접촉을 확인하세요.'})
 }
 return found
}

// With a foreshortened hoop, the rim tracker may lose the ellipse
// completely. Follow alternating sides of its long, thin highlight and
// confirm each reversal with an independently measured body silhouette.
// This is evidence for apparatus work during DB. A rim is NOT a DA.
export function axisSequence(d,events,table){
 if(d.cycle==='2022'||d.type!=='후프'||!d.actionView?.length||!d.frames?.length)return []
 const result=[]
 const upright=d.actionView.filter(p=>p.profile?.length===12&&p.cross&&p.cross[0]>=150)
 for(const group of runs(upright,.51)){
  const stem=group.filter(p=>p.cross[3]>=120)
  if(!stem.length)continue
  const g=group.filter(around(stem[0].t-.15,stem.at(-1).t+.15))
  if(duration(g)<1.48||duration(g)>5.6||g.length<19)continue
  const start=g[0].t,end=g.at(-1).t,s=median(g.map(q=>q.s))
  if(events.some(e=>contact(e,start-.12,end+.12)&&(unsafe(e)||body(e,table))))continue
  const legs=g.filter(p=>p.cross[3]>=120&&Math.abs(p.cross[1]+p.cross[4])<=24)
  const near=d.frames.filter(around(start-.1,end+.1))
  if(legs.length<10||duration(legs)<1.33||spread(g.map(p=>p.y))>2*s||
    spread(g.map(p=>p.x))*d.w/d.h>2.5*s||near.filter(p=>p.tilt>=83).length<7||
    near.filter(p=>p.height>.38).length<3||!near.some(p=>p.wide>=160&&p.height>.44))continue
  const rows=d.actionView.filter(around(start,end)).filter(p=>p.cross&&p.profile?.length===12)
  let seq=[]
  for(const p of rows){
   const a=p.profile[6],b=p.profile[9]
   if(Math.max(a,b)<106||Math.abs(a-b)<62)continue
   const side=a>b?-1:1
   if(Math.abs(p.profile[side<0?7:10])>23)continue
   if(seq.at(-1)?.side!==side)seq.push({side,t:p.t,g:[]})
   seq.at(-1).g.push(p)
  }
  const phases=seq.filter(q=>q.g.length>=2&&g.some(p=>p.t>=q.t-.21&&p.t<=q.g.at(-1).t+.21)&&
   rows.some(p=>p.t>=q.t-.1&&p.t<=q.g.at(-1).t+.1&&(p.cross[13]-p.cross[12])*q.side>14))
  const turns=[]
  for(const q of phases){
   if(turns.length&&q.side===turns.at(-1).side){
    if(q.t-turns.at(-1).t>.5)turns[turns.length-1]=q
    continue
   }
   if(turns.length&&q.t-turns.at(-1).t<.16)continue
   if(turns.length&&q.t-turns.at(-1).g.at(-1).t>.75){
    if(turns.length>=5)break
    turns.length=0
   }
   turns.push(q)
  }
  if(turns.length<5||duration(turns)<1.1)continue
  const block=rows.filter(around(turns[0].t,turns.at(-1).g.at(-1).t))
  if(!block.length||block.some((p,j)=>j&&(p.t-block[j-1].t>.31||
    Math.abs(p.x-block[j-1].x)*d.w/d.h>1.4*s||Math.abs(p.y-block[j-1].y)>1.4*s)))continue
  const visible=near.filter(around(block[0].t-.1,block.at(-1).t+.1))
  if(!visible.some(p=>p.wide>=160&&p.height>.44)||visible.filter(p=>p.tilt>=83).length<7)continue
  const rotations=Math.floor((turns.length-1)/2),p=block[block.length>>1]
  result.push({code:'pencheTurn',start:block[0].t,end:block.at(-1).t,x:p.x,y:p.y,t:p.t,rotations,
   metric:'팡셰 '+rotations+'회전 / 위아래 다리 '+legs.length+'장 / 후프 좌우 전환 '+(turns.length-1)+'회',
   why:'위아래 다리의 윤곽이 유지되는 동안 상체와 후프 테두리가 같은 방향으로 돌아온 구간을 셌습니다. 다리 각도와 지지발을 확인하세요. 후프 회전 자체에는 별도 수구난도를 부여하지 않았습니다.'})
 }
 return result
}

// Select an independent pose pass without reading an event list. A frame
// with many confident landmarks in the ordinary view gets no extra vote.
export function secondLook(frames,duration){
 const times=new Set(),pool=[]
 let k=0
 for(let n=0;n<duration*10-.05;n++){
  const t=n/10
  while(frames[k+1]&&Math.abs(frames[k+1].t-t)<Math.abs(frames[k].t-t))k++
  const f=frames[k]
  if(!f||Math.abs(f.t-t)>.11||f.size<.038)continue
  const near=frames.slice(Math.max(0,k-8),k+9).filter(around(t-.31,t+.31))
  const flex=near.some(p=>p.tilt>=68||p.wide>=152&&p.height>.2)
  if(!flex)continue
  const value=Number(f.tilt>55)+Number(f.tilt>=88)+Number(!(f.wrists?.length>=2))+
    Number(f.wide==null||f.wide<65)+Number(!f.anchor)+Number(near.some(p=>p.wide>=145))
  if(value>=3||f.wide>=150&&f.height>.3)pool.push({t,value})
 }
 // Keep adjacent samples together. Restrict cost even in a long clip.
 for(const p of pool.sort((a,b)=>b.value-a.value)){
  if(times.size>=Math.min(160,Math.ceil(duration*1.6)))break
  for(const q of pool)if(Math.abs(q.t-p.t)<=.205)times.add(q.t)
 }
 return times
}
export function validAngles(v){
 return Array.isArray(v)&&v.length<=3&&v.every(a=>Array.isArray(a)&&a.length===25&&
   a.every((x,j)=>Number.isInteger(x)&&(j===0?x>=29&&x<=100:Math.abs(x)<=86||x===99))&&
   a.every((x,j)=>j%2!==1||(x===99)===(a[j+1]===99)))
}
export async function alternateAngles(engine,ctx,img,t){
 ctx.putImageData(new ImageData(new Uint8ClampedArray(img.buffer,img.byteOffset,img.length),144,144),0,0)
 const options=await engine.rotated(ctx.canvas,t,{size:1/6,hips:{x:.5,y:.5}})
 const rows=[]
 for(const {f,joints} of options){
  const points=joints.map(p=>p&&p.every(v=>v>=-.095&&v<=1.095)?p.map(v=>Math.round((v-.5)*144)):[99,99])
  const a=[Math.round(f.conf*100),...points.flat()]
  if(validAngles([a]))rows.push(a)
 }
 return rows
}

// Coordinates in these views are measured pixels relative to the crop
// centre, not interpolated joints. A missing pair is (99, 99).
function readBody(a){
 const xy=j=>a[1+2*j]===99?undefined:{x:a[1+2*j],y:a[2+2*j]}
 const centre=j=>{
  const p=xy(j),q=xy(j+1)
  return p&&q?{x:(p.x+q.x)/2,y:(p.y+q.y)/2}:p||q
 }
 const chest=centre(0),hips=centre(6)
 if(!chest||!hips)return
 const s=Math.hypot(chest.x-hips.x,chest.y-hips.y)
 if(s<13||s>38||Math.hypot(hips.x,hips.y)>19)return
 const pair=j=>[xy(j),xy(j+1)].filter(Boolean)
 return {chest,hips,s,confidence:a[0],wrists:pair(4),knees:pair(8),feet:pair(10),elbows:pair(2)}
}
const poses=p=>(p.views||[]).map(readBody).filter(Boolean)
export function supportedReturn(data,shape){
 // A turned-over skeleton can resemble a new upright pose, especially
 // when a zoom changes. Use a measured leg sweep, not time extrapolation,
 // to bridge a short gap in the middle of a one-handed cartwheel.
 const {dir,start,end,t,pivot,entry,finish}=shape
 if(!shape.incomplete||shape.left.length<2||shape.right.length<2||pivot.tilt<158||
    end-start>1.92||!data.raised?.length||!data.actionView?.length||
    entry.tilt>30||finish.tilt>30||entry.conf<.33||finish.conf<.33||
    data.frames.some(f=>f.t>t-.1&&f.t<end-.15&&f.tilt<45&&f.conf>=.38))return false
 const g=data.actionView.filter(around(start,end))
 const contact=g.flatMap(p=>{
  const a=poses(p).filter(q=>q.confidence>=30&&q.chest.y-q.hips.y>12&&
   q.wrists.some(w=>w.y>=38&&w.y>q.chest.y+10))
  return a.length?[{...p,a}]:[]
 })
 const head=contact.filter(p=>p.t<=t+.06&&p.a.some(b=>(b.chest.x-b.hips.x)*dir>4))
 const tail=contact.filter(p=>p.t>t+.1&&p.a.some(b=>(b.chest.x-b.hips.x)*dir< -9))
 if(!head.length||tail.length<2||duration(tail)<.14)return false
 const before=head.at(-1),after=tail[0]
 if(after.t-before.t>.71||!before.a.some(b=>b.feet.some(w=>w.y< -26))||
    !after.a.some(b=>b.feet.some(w=>w.y>32)&&b.knees.some(k=>(k.x-b.hips.x)*dir>18&&k.y<b.hips.y))||
    !g.some(p=>p.t>after.t&&p.t<=end+.001&&poses(p).some(b=>b.feet.some(w=>w.y>=45)))||
    !data.frames.some(f=>f.t>=end&&f.t<=end+.26&&f.tilt<30&&f.anchor&&f.conf>=.4))return false
 const r=entry.ratio
 const support=p=>p.a.flatMap(b=>b.wrists.filter(w=>w.y>=38).map(w=>p.x+w.x*p.s/24/r))
 if(!support(before).some(x=>support(after).some(y=>Math.abs(x-y)*r<1.35*before.s)))return false
 const middle=data.raised.filter(around(before.t+.035,after.t-.035)).filter(p=>p.strength>=13&&
   Math.abs(p.x-before.x)*r<.88*before.s&&Math.abs(p.y-before.y)<.85*before.s&&
   p.size>=.56*before.s&&p.size<=1.4*before.s)
 if(middle.length<2||duration(middle)<.04||!middle.some(p=>middle.some(q=>q.t>p.t&&q.t-p.t<=.15&&
     (q.top-p.top)*dir>=.22&&Math.abs(q.x-p.x)*r<.6*before.s)))return false
 const evidence=[...middle,...g.filter(around(before.t,after.t)).filter(p=>p.profile&&p.cross&&
    (Math.max(p.profile[0],p.profile[3])>=110||Math.max(p.cross[0],p.cross[3])>=115))].sort((a,b)=>a.t-b.t)
 return evidence.length>=7&&evidence[0].t<=before.t+.06&&evidence.at(-1).t>=after.t-.06&&
  evidence.every((p,j)=>!j||p.t-evidence[j-1].t<.155)
}

// Recover the inside of a fast turn. At 10 Hz the only unobstructed
// image of the back can lie between the two ordinary pose samples.
export function rimWindows(track){
 const times=new Set()
 const ring=track.filter(v=>v.r>0&&v.count>=26&&Math.abs(v.bx)>.45&&Math.abs(v.bx)<2.2)
 for(let i=0;i<ring.length;i++){
  const a=ring[i]
  if(a.by<.16||a.by>2||a.gap>.33)continue
  for(const b of ring.slice(i+1)){
   if(b.t-a.t>.57)break
   if(b.t-a.t<.13||a.bx*b.bx>=0||b.by>-.22||Math.abs(b.size/a.size-1)>.48)continue
   const c=ring.find(v=>v.t>b.t+.13&&v.t<b.t+.56&&v.bx*a.bx>0&&v.by<-.19&&v.gap<.5)
   if(!c||Math.abs(a.x-c.x)*a.ratio>1.2*a.size)continue
   for(let n=Math.round(20*a.t)-2;n<=Math.round(20*c.t)+5&&times.size<100;n++)if(n>=0)times.add(n/20)
   break
  }
 }
 return times
}
export async function turnImage(engine,ctx,img,t){
 ctx.putImageData(new ImageData(new Uint8ClampedArray(img.buffer,img.byteOffset,img.length),144,144),0,0)
 const v=await engine.squareView(ctx.canvas,t)
 if(!v)return []
 const dots=v.joints.map(p=>p&&p.every(q=>q>=0&&q<=1)?p.map(q=>Math.round((q-.5)*144)):[99,99])
 const a=[Math.round(v.f.conf*100),...dots.flat()]
 return validAngles([a])?[a]:[]
}
export function rollWindows(track){
 const times=new Set()
 const arm=track.filter(v=>v.quality>=21&&Math.abs(v.bx)>.7&&Math.abs(v.bx)<2.3&&v.by<-.75&&v.by>-2.15)
 for(let k=1;k<arm.length-1;k++){
  const a=arm[k],z=arm[k+1]
  if(z.t-a.t<.48||z.t-a.t>1.8||a.bx*z.bx<=0||a.t-arm[k-1].t>.25||
     !(arm[k+2]?.t<=z.t+.24)||Math.abs(a.by-z.by)>.54)continue
  for(let n=Math.ceil(20*a.t)-8;n<=Math.floor(20*z.t)+6&&times.size<115;n++)if(n>=0)times.add(n/20)
 }
 return times
}

// Compare signed shoulder AND hip widths on either side of an edge-on
// pose. Keep consecutive observations, not a count of arbitrary sign
// changes. A single identification swap cannot make a revolution.
export function turnDuring(rows,start,end){
 const g=[]
 for(const p of rows.filter(around(start,end))){
  const a=p.sweep?.[0],pose=a&&readBody(a)
  if(!pose||pose.chest.y>pose.hips.y-14||[1,3,13,15].some(k=>a[k]===99))continue
  const arm=a[3]-a[1],hip=a[15]-a[13]
  const sign=Math.abs(arm)>=6&&Math.abs(hip)>=4&&arm*hip>0?Math.sign(arm):0
  g.push({t:p.t,x:p.x,y:p.y,s:p.s,sign,edge:Math.abs(arm)<=5&&Math.abs(hip)<=5,
   foot:pose.feet.some(f=>f.y>27),pose})
 }
 if(g.length<10||duration(g)<.48||g.some((p,j)=>j&&(p.t-g[j-1].t>.211||
    Math.abs(p.s/g[j-1].s-1)>.45||Math.hypot((p.x-g[j-1].x)*1.8,p.y-g[j-1].y)>1.2*p.s)))return false
 const first=g.find(p=>p.sign&&p.t<=start+.22)
 if(!first)return false
 const same=g.filter(p=>p.sign===first.sign)
 const early=same.filter(p=>p.t<=first.t+.14),late=same.filter(p=>p.t>=end-.18)
 if(early.length<2||late.length<2||!early.some(p=>p.foot)||!late.some(p=>p.foot))return false
 const a=early.at(-1),b=late[0],mid=g.filter(p=>p.t>a.t&&p.t<b.t)
 // Keep only repeated opposite orientations. A lone relabelling
 // after a clear profile is neither a new rotation nor a held back.
 const back=runs(mid.filter(p=>p.sign===-first.sign),.111).filter(g=>g.length>=2).flat()
 if(back.length<4||duration(back)<.17||mid.filter(p=>p.sign===first.sign).length>1||
    !back.some(p=>p.foot)||!mid.some(p=>p.edge&&p.t<back[0].t)||
    !mid.some(p=>p.edge&&p.t>back.at(-1).t))return false
 return b.t-a.t>.38&&b.t-a.t<1.8
}

// Track a low ring that travels to the other side of a rising thigh
// and then passes the trunk. No credit for a visible rim by itself.
export function liftedPass(d){
 const out=[],track=d.apparatus||[]
 const g=d.actionView?.filter(p=>p.sweep?.length).map(p=>({...p,a:readBody(p.sweep[0])})).filter(p=>p.a)||[]
 for(const part of runs(g,.12)){
  if(part.length<11||duration(part)<.53)continue
  const rings=track.filter(around(part[0].t,part.at(-1).t)).filter(p=>p.r>0&&p.count>=30&&p.gap<.25)
  const start=rings.find(p=>p.by>.35&&p.inside>=1&&p.inMask>0)
  if(!start)continue
  const s=-Math.sign(start.bx)
  const up=rings.find(p=>p.t>start.t+.1&&p.t<start.t+.58&&p.bx*s>.71&&p.by<-.45)
  const exit=up&&rings.find(p=>p.t>up.t+.14&&p.t<up.t+.59&&p.bx*s<-.72&&p.by<-.26&&p.hands>=1)
  if(!exit)continue
  const lifted=part.filter(around(up.t-.05,exit.t+.06)).filter(p=>p.a.knees.some(k=>k.x*s>13&&k.y<=8))
  const under=lifted.filter(p=>p.a.wrists.some(w=>w.x*s>8&&p.a.knees.some(k=>k.x*s>14&&Math.abs(k.x-w.x)<19&&w.y>k.y+6)))
  const segment=part.filter(around(start.t-.05,exit.t+.25))
  if(!under.length||lifted.length<3||duration(lifted)<.14||
     !lifted.some(p=>p.a.feet.some(v=>v.x*s>24&&v.y<3))||
     !part.some(p=>p.t<up.t&&p.a.feet.some(v=>v.x*s< -8&&v.y>32))||
     !part.some(p=>p.t>exit.t&&p.a.feet.some(v=>v.x*s>13&&v.y>28))||
     !lifted.some(p=>p.a.wrists.some(v=>v.x*s< -18)&&p.a.wrists.some(v=>v.y< -14)))continue
  const extended=passageTurn(d,start.t,exit.t)
  const active=extended||turnDuring(segment,segment[0].t,segment.at(-1).t)
  out.push({start:start.t,t:up.t,end:exit.t,x:up.x,y:up.y,radius:up.r,code:'daHoop',
   ...(active?{}:{evidenceStatus:'unresolved'}),samples:segment.length,criteria:['underLeg','rotation360'],
   metric:'다리 아래 통과 / 관절 '+segment.length+'장 / '+(active?'회전 복귀':'회전 확인 필요'),
   why:extended?'무릎 밑 손목과 다리에서 몸통으로 통과하는 후프가 보입니다. 상체 윤곽이 한쪽 옆면에서 반대 옆면을 거쳐 처음 방향으로 돌아왔습니다. 통과 뒤 이어지는 회전까지 확인하세요.':active?'발에서 몸통 높이로 옮겨 가는 후프와 들어 올린 다리 아래의 손을 추적했습니다. 어깨와 골반이 반대 방향을 거쳐 돌아왔습니다. 두 신체 부위의 통과를 확인하세요.':
     '다리 아래의 손과 몸통으로 이동한 후프가 보입니다. 어깨와 골반이 한 바퀴 도는지 확인하기 어려워 보류했습니다.'})
 }
 return out
}

// Consolidate a previously qualified penché. During a fast rotation the
// automatic shoulder may jump to the hip. A half-turn needs at least two
// distinct instants of the same profile and an independent view. Never
// add counts from different cameras or different portions of a turn.
export function completeTurns(d,events){
 if(d.cycle==='2022'||!d.actionView?.length)return
 for(const e of events){
  if(e.code!=='pencheTurn'||!(e.rotations>=1)||!(e.end-e.start>1.2)||e.components||
    e.airReview||e.evidenceStatus==='unresolved'||events.some(q=>unsafe(q)&&contact(q,e.start,e.end)))continue
  const g=d.actionView.filter(around(e.start,e.end)).filter(p=>p.cross)
  const frames=d.frames.filter(around(e.start,e.end))
  if(g.length<19||!frames.length||g.some((p,k)=>k&&(p.t-g[k-1].t>.165||
    Math.abs(p.x-g[k-1].x)*frames[0].ratio>1.38*p.s||Math.abs(p.y-g[k-1].y)>1.26*p.s)))continue
  const axis=g.filter(p=>p.cross[0]>=116&&p.cross[3]>=116&&Math.abs(p.cross[1]+p.cross[4])<=25)
  if(axis.length<10||duration(axis)<1.07)continue
  const phases=[]
  for(const f of frames){
   if(f.conf<.24||f.tilt<74||f.tilt>148)continue
   const x=(f.shoulders.x-f.hips.x)*f.ratio/f.size
   if(Math.abs(x)<.54)continue
   const dir=Math.sign(x),p=g.find(p=>Math.abs(p.t-f.t)<.026)
   if(!p||!axis.some(q=>Math.abs(q.t-f.t)<.184))continue
   const alt=poses(p).some(b=>b.confidence>=36&&(b.chest.x-b.hips.x)*dir>13&&b.chest.y>b.hips.y-6)
   if(!alt&&(p.cross[13]-p.cross[12])*dir<17)continue
   if(phases.at(-1)?.dir!==dir)phases.push({dir,t:f.t,rows:[]})
   phases.at(-1).rows.push({t:f.t,alt})
  }
  const chain=[]
  for(const p of phases){
   if(!p.rows.some(q=>q.alt)||duration(p.rows)<.065||duration(p.rows)>.55)continue
   if(chain.length&&(chain.at(-1).dir===p.dir||p.t-chain.at(-1).t<.165||
     p.t-chain.at(-1).t>.71||p.t-chain.at(-1).rows.at(-1).t>.51))break
   chain.push(p)
  }
  const n=Math.floor((chain.length-1)/2)
  if(n<=e.rotations||n>10)continue
  const last=chain[2*n].rows.at(-1).t,first=chain[0].t
  const valid=chain.slice(0,n*2).every((p,j)=>axis.some(around(p.t-.105,chain[j+1].t+.105)))
  if(!valid||!worked(d,first,last,median(g.map(p=>p.s))))continue
  e.rotations=n
  e.metric='팡셰 '+n+'회전 / 어깨와 골반 방향 전환 '+(2*n)+'회'
  e.why='세로로 뻗은 두 다리의 윤곽과 다른 각도에서 찾은 어깨를 대조했습니다. 상체가 반대편을 거쳐 처음 방향으로 돌아온 횟수만 셌습니다. 지지발과 모양 유지를 확인하세요.'
 }
}

// A camera at the side of the floor may lose both ankles during a
// turning leap. Require a moving, two-sided hoop, not one broad edge.
// Leg A rises, both legs extend along one axis, then leg B rises as
// the athlete turns. Require distinct support before and after flight.
export function sweepLeaps(d,events,table){
 if(d.type!=='후프'||d.cycle==='2022'||!d.actionView?.length||!d.frames?.length)return []
 const result=[]
 for(const p of d.actionView){
  const v=p.profile
  if(!(v?.[0]>=148&&v[3]>=148&&Math.abs(v[1]+v[4])<=12&&Math.abs(v[1]-v[4])>=28))continue
  const g=d.actionView.filter(around(p.t-.25,p.t+.23)).filter(q=>q.profile&&q.rim)
  if(g.length<8||g.some((q,j)=>Math.abs(q.s/p.s-1)>.31||j&&q.t-g[j-1].t>.11))continue
  const k=v[1]<v[4]?0:3,h=3-k
  const up=g.filter(q=>q.t<=p.t&&q.profile[k]>=135)
  const back=g.filter(q=>q.t>=p.t&&q.profile[h]>=135)
  if(up.length<4||back.length<3||duration(up)<.14||duration(back)<.094||
    up[0].profile[k+1]-v[k+1]<26||v[h+1]-back.at(-1).profile[h+1]<12||
    [up,back].some((a,j)=>a.some((q,i)=>i&&q.profile[(j?h:k)+1]>a[i-1].profile[(j?h:k)+1]+4)))continue
  const rim=g.filter(q=>q.rim[0]?.[5]>=3&&q.rim[0][2]>=15&&q.rim[0][2]<=33)
  if(rim.length<3||duration(rim)<.095||!rim.some(q=>q.t>=p.t&&q.rim[0][5]>=6)||
    !rim.some(q=>q.t<=p.t+.01)||spread(rim.map(q=>q.rim[0][0]))<10||
    rim.some((q,j)=>j&&(q.t-rim[j-1].t>.112||Math.abs(q.rim[0][0]-rim[j-1].rim[0][0])>17)))continue
  const frames=d.frames.filter(around(p.t-.4,p.t+.69))
  const steady=frames.filter(f=>f.conf>=.38&&f.tilt<40&&f.anchor&&f.anchor.y-f.hips.y>1.2*p.s&&Math.abs(f.size/p.s-1)<.46)
  const take=steady.filter(f=>f.t<p.t&&p.t-f.t<=.32&&Math.abs(f.facing)>.28)
  const a=take.at(-1),b=steady.find(f=>f.t>p.t+.2)
  if(take.length<3||!b||p.t-a.t>.16||b.t-a.t>.69||b.t-a.t<.29||
    Math.abs(b.hips.x-a.hips.x)*a.ratio>3.2*p.s||Math.abs(a.anchor.y-b.anchor.y)>.73*p.s||
    !take.every(f=>Math.sign(f.facing)===Math.sign(a.facing))||b.facing*a.facing>-.09)continue
  const air=frames.filter(around(a.t+.001,b.t-.001))
  if(air.length<2||!air.some(f=>Math.abs(f.facing)<.22)||air.some(f=>f.anchor&&f.conf>=.38||f.tilt>90)||
    !air.some(f=>f.hips.y<Math.min(a.hips.y,b.hips.y)-.19*p.s)||
    !take.some(f=>f.hips.y>p.y+.26*p.s))continue
  if([...events,...result].some(e=>contact(e,a.t-.06,b.t+.06)&&(body(e,table)||unsafe(e)||e.code==='risk')))continue
  result.push({code:'turningSplit',flight:true,t:p.t,x:p.x,y:p.y,start:a.t,end:b.t,
   metric:'다리 교차 '+(up.length+back.length-1)+'장 / 후프 양쪽 테두리 '+rim.length+'장',
   why:'지지발이 떠 있는 동안 두 다리가 반대 방향으로 펴지고 후프가 움직였습니다. 착지 전후 어깨 방향이 바뀌었습니다. 등 젖히기나 후프 통과는 추가하지 않았습니다.'})
 }
 return result
}

// Local contrast near the top of a torso-centred crop. Retain only
// population counts and relative centroids. This cue is intentionally
// unavailable on weak contrast, occlusion or a clipped image. It cannot
// establish a turn without a separate change in torso and leg direction.
export function upperContrast(img){
 const bins=new Uint16Array(51),body=[],edge=[]
 for(let v=-44;v< -26;v++)for(let u=-25;u<=25;u++){
  const k=4*((72+v)*144+72+u)
  if(!img[k+3])return []
  const r=img[k],g=img[k+1],b=img[k+2]
  if(r>b+22&&r>g+12&&r>=55)edge.push([u,v])
  if(r>b+2&&r>g&&Math.max(r,g,b)<95){body.push([u,v]);bins[u+25]++}
 }
 let center=0,best=0
 for(let j=-18;j<=18;j++){
  let w=-Math.abs(j)/2
  for(let k=j+20;k<=j+30;k++)w+=bins[k]
  if(w>best){center=j;best=w}
 }
 const a=body.filter(p=>Math.abs(p[0]-center)<=6),b=edge.filter(p=>Math.abs(p[0]-center)<=9)
 if(a.length<16||a.length>177||b.length>237)return []
 const avg=(a,j)=>a.reduce((n,p)=>n+p[j],0)/a.length
 const delta=j=>b.length?Math.round(10*(avg(b,j)-avg(a,j))):0
 return [center,a.length,b.length,delta(0),delta(1)]
}
export function passageTurn(d,start,end){
 if(end-start<.29||end-start>1.38)return
 const clip=d.actionView.filter(around(start-.29,end+.78))
 const poses=d.frames?.filter(around(start-.22,end+.68))
 if(!poses||poses.length<10||poses.some((p,i)=>p.tilt>46||p.conf<.3||
   i&&(p.t-poses[i-1].t>.18||Math.abs(p.facing)>.24&&Math.abs(poses[i-1].facing)>.24&&Math.abs(p.size/poses[i-1].size-1)>.42)))return
 const visible=clip.filter(p=>p.upper?.length===5&&p.upper[1]>=19)
 const front=p=>p.upper[2]>=55&&Math.abs(p.upper[3])<=22&&p.upper[4]>0&&Math.abs(p.upper[0])<=8
 const side=(p,sign)=>p.upper[1]>=35&&p.upper[2]>=36&&sign*p.upper[3]>=34
 const run=g=>g.some((p,j)=>j&&p.t-g[j-1].t<.076)
 for(const mid of visible.filter(around(start+.09,end+.18))){
  if(mid.upper[1]<55||mid.upper[2]>.24*mid.upper[1])continue
  const left=visible.filter(around(mid.t-.38,mid.t-.035)),right=visible.filter(around(mid.t+.035,mid.t+.36))
  const dir=[-1,1].find(v=>run(left.filter(p=>side(p,v)))&&run(right.filter(p=>side(p,-v))))
  if(!dir||!left.some(p=>side(p,dir)&&p.t>=mid.t-.13)||!right.some(p=>side(p,-dir)&&p.t<=mid.t+.13))continue
  const a=visible.filter(around(start-.29,Math.min(start+.025,mid.t-.27))).filter(front)
  const b=visible.filter(around(Math.max(end,mid.t+.31),end+.78)).filter(front)
  if(!run(a)||!run(b))continue
  const first=a[0],last=b.at(-1)
  const g=clip.filter(around(first.t,last.t))
  if(last.t-first.t>1.86||g.some((p,i)=>i&&(p.t-g[i-1].t>.106||Math.abs(p.s/g[i-1].s-1)>.23||
       Math.hypot((p.x-g[i-1].x)*d.w/d.h,p.y-g[i-1].y)>.78*p.s)))continue
  const initial=poses.filter(around(first.t-.05,start+.12)).filter(f=>Math.abs(f.facing)>.55)
  const final=poses.filter(around(last.t-.18,last.t+.04)).filter(f=>Math.abs(f.facing)>.55)
  const edge=poses.filter(around(mid.t-.27,mid.t+.13)).filter(f=>Math.abs(f.facing)<.23)
  if(initial.length<2||final.length<2||edge.length<2||
    !initial.some(f=>f.anchor)||!final.some(f=>f.anchor)||
    [...initial,...final].some(p=>p.facing*initial[0].facing<=0))continue
  return {start:first.t,end:last.t,samples:g.length}
 }
}

import {features} from './core.mjs?v=261220e'
const cdn='https://cdn.jsdelivr.net/npm/'
const coco=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28]
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
async function blaze(){
 const pkg=cdn+'@mediapipe/tasks-vision@0.10.22-rc.20250304'
 const {FilesetResolver,PoseLandmarker}=await import(pkg+'/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(pkg+'/wasm')
 const pose=await PoseLandmarker.createFromOptions(files,{baseOptions:{delegate:'GPU',modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'},runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.30,minPosePresenceConfidence:.34})
 return {name:'BlazePose',run:c=>pose.detect(c).landmarks[0],close:()=>pose.close()}
}
async function tensor(detail=true){
 const worker=new Worker('/inference.mjs?v=261220e')
 let serial=Promise.resolve()
 const send=data=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('분석 모델 응답 시간 초과')),45000)
  worker.onmessage=({data})=>{if(data.warning){console.warn("WASM",data.warning);return}clearTimeout(timer);if(data.error)reject(Error(data.error));else resolve(data)}
  worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message||'모델 초기화 실패'))}
  worker.postMessage(data,data.rgba?[data.rgba.buffer]:[])
 })
 const ask=data=>{
  const job=serial.then(()=>send(data))
  serial=job.catch(()=>{})
  return job
 }
 try{
  const {name}=await ask({detail})
  return {name,close:()=>worker.terminate(),async run(c,retry=false){
   const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   return (await ask({rgba,retry,w:c.width,h:c.height})).points
  }}
 }catch(err){worker.terminate();throw err}
}
let cached,quality
async function engine(precision){
 const gl=canvas(2,2).getContext('webgl2')
 if(gl){
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  if(precision==='fine'){
   try{return await blaze()}catch(e){console.warn('BlazePose',e.message)}
  }
 }
 try{return await tensor(precision!=='fast')}catch(err){
  if(!gl||precision==='fine')throw err
  return blaze()
 }
}
// Find compact movement clusters after compensating for a small camera pan.
export function movement(prev,gray,w,h){
 if(!prev)return
 let offset=0,best=Infinity
 for(let dy=-3;dy<=3;dy++)for(let dx=-4;dx<=4;dx++){
  const d=dx+dy*w
  let cost=Math.abs(dx)+Math.abs(dy)
  for(let y=5;y<h-5;y+=4)for(let x=5;x<w-5;x+=4){
   const i=x+y*w;cost+=Math.min(32,Math.abs(gray[i]-prev[i+d]))
  }
  if(cost<best){best=cost;offset=d}
 }
 const stride=w+1,sum=new Float32Array(stride*(h+1))
 let total=0
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   const i=y*w+x,j=(y+1)*stride+x+1
   if(y>3&&x>4&&x<w-5&&y<h-4){
    const v=Math.max(0,Math.min(82,Math.abs(gray[i]-prev[i+offset])-19))
    row+=v;total+=v
   }
   sum[j]=sum[j-stride]+row
  }
 }
 if(total<155||total>10*w*h)return
 let peak=0,point
 const r=Math.round(Math.min(w,h)*.105)
 for(let y=r;y<h-r;y+=2)for(let x=r;x<w-r;x+=2){
  const a=(y-r)*stride+x-r,b=a+2*r*stride
  const mass=sum[b+2*r]-sum[b]-sum[a+2*r]+sum[a]
  const score=mass*(1-.7*Math.abs(x/w-.5)-.45*Math.abs(y/h-.59))
  if(score>peak){peak=score;point={x:x/w,y:y/h,strength:score/total,energy:score}}
 }
 return point?.strength>.045?point:undefined
}
// An alternate crop may see the foot hidden in the original crop. Match
// torso and leg identities first, never borrow coordinates from other times.
export function combineViews(a,b,ratio){
 if(!a||!b)return a||b
 if(a.f.t!==b.f.t)return a
 const gap=(p,q)=>p&&q?Math.hypot((p.x-q.x)*ratio,p.y-q.y)/a.f.size:Infinity
 if(Math.abs(b.f.size/a.f.size-1)>.27||gap(a.f.hips,b.f.hips)>.32||gap(a.f.shoulders,b.f.shoulders)>.37)return a
 const weight=v=>v.f.conf+.04*[25,26,27,28].filter(i=>v.p[i]?.visibility>=.42).length+.03*Number(!!v.f.line?.tip)
 const [primary,other]=weight(b)>weight(a)?[b,a]:[a,b]
 const p=primary.p.slice()
 let changed=false
 for(const i of [13,14,25,26,15,16,27,28]){
  const v=other.p[i],old=p[i]
  if(!(v?.visibility>=.50)||(old?.visibility||0)>=.42||v.visibility<(old?.visibility||0)+.12)continue
  const parent=i-2
  if(!(p[parent]?.visibility>=.36&&other.p[parent]?.visibility>=.36)||gap(p[parent],other.p[parent])>.29)continue
  const opposite=parent%2?parent+1:parent-1
  if(gap(p[opposite],other.p[parent])+.10<gap(p[parent],other.p[parent]))continue
  const limb=gap(v,p[parent])
  if(limb<.22||limb>(i>=25?1.66:1.13))continue
  if(old?.visibility>=.30&&gap(old,v)>.6)continue
  p[i]=v;changed=true
 }
 if(!changed)return primary
 const f=features(p,ratio,a.f.t)
 return f?{p,f}:primary
}
// A global retry can see a spectator more clearly than the athlete.
// Compare displacement to torso length and elapsed time before switching.
export function jumpedTrack(last,f,ratio){
 const dt=f.t-last.t
 return dt>0&&dt<=.95&&Math.hypot((f.hips.x-last.hips.x)*ratio,f.hips.y-last.hips.y)>
  last.size*(1.9+dt*4.5)
}
// Target a second, differently oriented crop at a *measured* instant.
// Never splice neighbouring timestamps together or change the tracked subject.
export function preferDetail(a,b,ratio,flight=false){
 if(!a||!b||a.f.t!==b.f.t)return a
 const f=a.f,g=b.f
 const move=(p,q)=>Math.hypot((p.x-q.x)*ratio,p.y-q.y)/f.size
 if(!g.reliable||g.conf<.42||g.conf<f.conf-.14||g.bend<130||f.reliable||
    Math.abs(g.size/f.size-1)>.43||move(f.hips,g.hips)>.61||move(f.shoulders,g.shoulders)>.78||
    Math.abs(g.tilt-f.tilt)>29||f.line?.tip&&!g.line?.tip||f.shape&&!g.shape)return a
 if(flight){
  if(g.anchor||g.feet>g.hips.y+.92*g.size||g.wide<122||g.extension<116)return a
 }else{
  if(!g.anchor||!f.anchor||move(g.anchor,f.anchor)>.38||g.wide<123||f.wide>145&&Math.abs(g.wide-f.wide)>26)return a
 }
 return b
}

// A stationary bystander can be highly confident in every frame. Require
// multiple observations off the old track before breaking continuity.
export function subjectLock(ratio){
 let stillAt,other,last,seen=0
 const delta=(a,b)=>Math.hypot((a.hips.x-b.hips.x)*ratio,a.hips.y-b.hips.y)/a.size
 const neutral=f=>f.tilt<23&&!(f.wide>47)&&!(f.height>-.32)&&!(f.reach>.33)&&!f.form&&!f.floor
 return {
  search(f){
   if(!neutral(f)||last&&(f.t-last.t>.3||Math.abs(f.tilt-last.tilt)>13||
    Math.abs(f.facing-last.facing)>1.12||delta(f,last)>.7)){
    stillAt=undefined;seen=0;other=undefined
   }
   last=f
   if(!neutral(f))return false
   stillAt??=f.t
   return f.t-stillAt>.56&&f.size<.14&&(f.hips.y<.43||f.hips.y<.57&&Math.abs(f.hips.x-.5)>.31)
  },
  challenge(f,g,motion){
   if(!g||g.conf<.37||g.size<.65*f.size||g.size>f.size*2.8||g.hips.y<f.hips.y+.088||
     g.hips.y>.94||delta(f,g)<2.25||f.t-stillAt<=.56||stillAt==null)return false
   const moving=motion?.strength>.12&&motion.energy>240&&
    Math.hypot((g.hips.x-motion.x)*ratio,g.hips.y-motion.y)<g.size*2.16
   if(!other||g.t-other.t>.5||g.t<=other.t||delta(g,other)>1.88)seen=0
   other=g
   if(moving||!neutral(g))seen++
   if(seen<2)return false
   stillAt=other=last=undefined;seen=0
   return true
  }
 }
}

export async function tracker(w,h,precision){
 const ratio=w/h,edge=Math.max(w,h)
 const dim=precision==='fast'?144:192
 const tiny=canvas(Math.round(w/edge*dim),Math.round(h/edge*dim)),tc=tiny.getContext('2d',{willReadFrequently:true})
 const crop=canvas(384,384),ctx=crop.getContext('2d',{willReadFrequently:true})
 let model,prev,box,misses=0,index=0,lastSeen,orientation=0
 const fine=precision==='fine'
 let previous
 const lock=subjectLock(ratio)
 if(cached&&quality!==precision){cached.then(m=>m.close()).catch(()=>{});cached=null}
 quality=precision
 try{model=await(cached??=engine(precision))}catch(e){cached=null;console.warn('Pose',e.message)}
 function square(x,y,side){
  side=Math.min(edge,Math.max(side,Math.min(w,h)*.19))
  return {x:w<side?(w-side)/2:clamp(x-side/2,0,w-side),y:h<side?(h-side)/2:clamp(y-side/2,0,h-side),side}
 }
 const full=square(w/2,h/2,edge)
 async function infer(src,b,t,rotation=0,retry=false){
  const sn=Math.sin(rotation),cs=Math.cos(rotation)
  if(rotation){
   ctx.save()
   ctx.translate(192,192);ctx.rotate(rotation);ctx.translate(-192,-192)
  }
  ctx.fillStyle='#161616';ctx.fillRect(0,0,crop.width,crop.height)
  if(retry&&'filter' in ctx)ctx.filter='contrast(135%) saturate(125%)'
  ctx.drawImage(src,0,0,src.videoWidth||src.width,src.videoHeight||src.height,-b.x*384/b.side,-b.y*384/b.side,w*384/b.side,h*384/b.side)
  if(retry&&'filter' in ctx)ctx.filter='none'
  if(rotation)ctx.restore()
  const raw=await model.run(crop,retry)
  if(!raw)return
  const p=raw.map(k=>k&&({
   x:((.5+cs*(k.x-.5)+sn*(k.y-.5))*b.side+b.x)/w,
   y:((.5-sn*(k.x-.5)+cs*(k.y-.5))*b.side+b.y)/h,visibility:k.visibility
  }))
  const f=features(p,ratio,t)
  if(!f)return
  return {p,f}
 }
 return {
  get name(){return model?.name||'움직임만 분석'},
  center(f){
   box=square(f.hips.x*w,f.hips.y*h,f.size*h*5.8)
   prev=null;misses=0;previous=null;lastSeen=null;orientation=0
  },
  async follow(src,t,near,prior){
   if(!model)return
   const dt=near.t-t,u=prior&&prior.t>near.t?Math.min(1.4,dt/(prior.t-near.t)):0
   const size=prior?.size?(near.size+prior.size)/2:near.size
   const limit=size*.94
   const predict=(k,edge)=>near.hips[k]+(u?clamp(u*(near.hips[k]-prior.hips[k]),-limit/edge,limit/edge):0)
   for(const zoom of [5.5,4.45,6.7]){
    let v
    try{v=await infer(src,square(predict('x',ratio)*w,predict('y',1)*h,size*h*zoom),t,0,zoom<5)}catch{return}
    if(!v)continue
    const f=v.f
    if(f.conf<.285||Math.abs(f.size/size-1)>.48||
       Math.hypot((f.hips.x-near.hips.x)*ratio,f.hips.y-near.hips.y)>size*(1.05+dt*5))continue
    return {f,joints:coco.slice(5).map(i=>v.p[i]?.visibility>=.32?[v.p[i].x,v.p[i].y]:null)}
   }
  },
  // Independent single-image pass. Never feed a post-cut wrist back
  // into the primary pose tracker. Try a closer view after a wide shot.
  async reacquire(src,t,prev){
   if(!model)return
   const near=prev&&t-prev.t<=.16
   const b=near?square(prev.x*w,prev.y*h,prev.s*h*6.1):square(w/2,h/2,h)
   let v=await infer(src,b,t)
   if(!v||v.f.conf<.34||v.f.size<.045){
    const alt=await infer(src,near?square(w/2,h/2,h):full,t,0,true)
    if(alt&&(!v||alt.f.conf>v.f.conf))v=alt
   }
   if(!v||v.f.conf<.30)return
   const f=v.f
   if(f.size<.10&&f.size>.024){
    const more=await infer(src,square(f.hips.x*w,f.hips.y*h,f.size*h*6),t,0,true)
    if(more&&more.f.conf>=f.conf&&Math.hypot((more.f.hips.x-f.hips.x)*ratio,more.f.hips.y-f.hips.y)<f.size*.84)v=more
   }
   return {f:v.f,joints:coco.slice(5).map(i=>v.p[i]?.visibility>=.31?[v.p[i].x,v.p[i].y]:null)}
  },
  async squareView(src,t){
   if(!model)return
   const v=await infer(src,full,t,0,true)
   if(!v||v.f.conf<.31)return
   return {f:v.f,joints:coco.slice(5).map(i=>v.p[i]?.visibility>=.32?[v.p[i].x,v.p[i].y]:null)}
  },
  async rotated(src,t,seed){
   if(!model)return []
   const box=square(seed.hips.x*w,seed.hips.y*h,seed.size*h*5.9)
   const out=[]
   for(const a of [Math.PI/2,-Math.PI/2,Math.PI]){
    const v=await infer(src,box,t,a)
    if(!v)continue
    const f=v.f
    if(f.conf<.29||Math.abs(f.size/seed.size-1)>.57||
       Math.hypot((f.hips.x-seed.hips.x)*ratio,f.hips.y-seed.hips.y)>1.34*seed.size)continue
    out.push({f,joints:coco.slice(5).map(i=>v.p[i]?.visibility>=.32?[v.p[i].x,v.p[i].y]:null)})
   }
   return out
  },
  async inclined(src,t,seed){
   if(!model)return
   const s=seed.size*h,x=seed.hips.x*w,y=seed.hips.y*h
   const side=seed.shoulders.x>seed.hips.x?-1:1
   const align=-Math.atan2(seed.shoulders.y-seed.hips.y,(seed.shoulders.x-seed.hips.x)*ratio)-Math.PI/2
   let best,quality=-1
   // Prefer a complete, supported chain over a high-confidence view
   // of only the torso. Never copy a joint from the neighbouring frame.
   for(const [angle,zoom] of [[align,5.5],[side*Math.PI/2,6.3],[0,5.8],[-side*Math.PI/2,5]]){
    const v=await infer(src,square(x,y,s*zoom),t,angle)
    const f=v?.f
    if(!f?.thighVisible||!(f.wide>112)||f.conf<.35||Math.abs(f.tilt-seed.tilt)>32||
     Math.abs(f.size/seed.size-1)>.45||Math.hypot((f.hips.x-seed.hips.x)*ratio,f.hips.y-seed.hips.y)>.78*seed.size)continue
    const q=f.conf+(f.anchor?.visibility||0)*.25+(f.reliable ? .4 : 0)
    if(q>quality){best=v;quality=q}
    if(f.reliable&&f.anchor)break
   }
   if(best)return {f:best.f,joints:coco.slice(5).map(i=>best.p[i]?.visibility>=.32?[best.p[i].x,best.p[i].y]:null)}
  },
  async recover(src,t,a,b){
   if(!model)return
   const mix=(t-a.t)/(b.t-a.t),lerp=(v,w)=>v+(w-v)*mix
   // Only interpolate the search area. The joints must come from this image.
   const cx=lerp(a.hips.x,b.hips.x),cy=lerp(a.hips.y,b.hips.y),size=lerp(a.size,b.size)
   const box=square(cx*w,cy*h,size*h*6.1)
   const near=mix<.5?a:b
   const side=near.shoulders.x>near.hips.x?-Math.PI/2:Math.PI/2
   let best
   try{
    for(const angle of [side,-side,0]){
     const v=await infer(src,box,t,angle,angle===0)
     if(!v)continue
     const f=v.f
     if(f.conf<.31||Math.abs(f.size/size-1)>.47||angle&&f.tilt<51||
       Math.hypot((f.hips.x-cx)*ratio,f.hips.y-cy)>size*1.75)continue
     if(!best||f.conf>best.f.conf)best=v
     if(best.f.conf>.5)break
    }
   }catch(err){console.warn('Recovery',err.message)}
   if(best)return {f:best.f,joints:coco.slice(5).map(i=>best.p[i]?.visibility>=.32?[best.p[i].x,best.p[i].y]:null)}
  },
  async frame(src,t,probe){
   tc.drawImage(src,0,0,tiny.width,tiny.height)
   const data=tc.getImageData(0,0,tiny.width,tiny.height).data,gray=new Uint8Array(data.length/4)
   for(let i=0;i<gray.length;i++)gray[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])>>2
   const motion=movement(prev,gray,tiny.width,tiny.height);prev=gray;index++
   if(!model)return {motion}
   const focus=motion&&square(motion.x*w,motion.y*h,Math.min(w,h)*.61)
   let found
   try{
    const first=box||((focus&&motion.strength>.23&&index%3)?focus:full)
    // A prone gymnast may be invisible to an upright-only pass. Keep a
    // short-lived search window anchored to the last credible athlete.
    const recent=lastSeen&&t>lastSeen.t&&t-lastSeen.t<=1.25
    if(orientation&&recent&&index%4!==0){
     found=await infer(src,first,t,orientation)
     if(!found||found.f.tilt<50||found.f.conf<.34){found=null;orientation=0}
    }
    if(!found)found=await infer(src,first,t)
    const close=previous&&t>previous.t&&t-previous.t<.32
    const jumpScore=a=>close?Math.hypot((a.hips.x-previous.hips.x)*ratio,a.hips.y-previous.hips.y)/previous.size:0
    const drift=found&&jumpScore(found.f)>2.25
    const hard=found&&(found.f.wide>82||found.f.height>-.16||found.f.tilt>47)
    const missingLeg=found&&found.f.wide==null&&found.f.size<.11&&found.f.conf<.49
    const incomplete=missingLeg||hard&&!found.f.reliable&&(fine||index%2===0)
    if(!found||found.f.conf<.39||!box&&found.f.size*h<edge*.09||drift||incomplete){
     const alt=drift?square(previous.hips.x*w,previous.hips.y*h,previous.size*h*6.9):
      found?square(found.f.hips.x*w,found.f.hips.y*h,found.f.size*h*(incomplete?4.95:5.6))
      :first===full?(focus||square(w/2,h*.64,Math.min(w,h)*.83)):full
     if(precision!=='fast'||!found&&index%2===0){
      const other=await infer(src,alt,t,0,!found||incomplete)
      if(other&&(!found||drift&&jumpScore(other.f)<1.35&&other.f.conf>.38))found=other
      else if(other&&found){
       const far=Math.hypot((found.f.hips.x-other.f.hips.x)*ratio,found.f.hips.y-other.f.hips.y)>found.f.size*.32
       if(!far)found=combineViews(found,other,ratio)
       else if(other.f.conf>found.f.conf+.08&&jumpScore(other.f)<1.5&&!hard)found=other
      }
      if(found&&recent&&jumpedTrack(lastSeen,found.f,ratio))found=null
      if(!found&&recent&&misses<=8){
       // Retry at the last athlete position before a global background hit
       // can overwrite the tracking window.
       found=await infer(src,square(lastSeen.hips.x*w,lastSeen.hips.y*h,lastSeen.size*h*5.25),t,0,true)
      }
      if(!found&&motion&&first!==focus&&motion.strength>.14){
       found=await infer(src,square(motion.x*w,motion.y*h,Math.min(w,h)*.43),t)
      }
     }
    }
    if(found&&recent&&jumpedTrack(lastSeen,found.f,ratio))found=null
    if(!found&&precision!=='fast'&&recent&&lastSeen.conf>=.3&&
      (lastSeen.tilt>=42||lastSeen.height>-.36||lastSeen.floor||misses>=1)){
     const shift=motion&&motion.strength>.13&&Math.hypot((motion.x-lastSeen.hips.x)*ratio,motion.y-lastSeen.hips.y)<lastSeen.size*2
     const x=shift?(motion.x+lastSeen.hips.x)/2:lastSeen.hips.x
     const y=shift?(motion.y+lastSeen.hips.y)/2:lastSeen.hips.y
     const search=square(x*w,y*h,lastSeen.size*h*6.35)
     const sign=lastSeen.shoulders.x>lastSeen.hips.x?-1:1
     const angle=lastSeen.tilt>135&&misses%2===0?Math.PI:sign*(misses%2?-1:1)*Math.PI/2
     const rotated=await infer(src,search,t,angle,misses%3!==0)
     const g=rotated?.f
     if(g&&g.conf>=.34&&g.tilt>=51&&Math.abs(g.size/lastSeen.size-1)<.45&&
       Math.hypot((g.hips.x-x)*ratio,g.hips.y-y)<lastSeen.size*1.44){
      found=rotated;orientation=angle
     }
    }
    if(found&&!probe&&precision!=='fast'){
     const f=found.f,stale=lock.search(f)
     if(stale&&index%2===0){
      const lower=motion&&motion.strength>.12&&motion.y>f.hips.y+.055
      const x=lower?motion.x:[.5,.27,.73][index/2%3],y=lower?motion.y:.62
      const alt=await infer(src,square(x*w,y*h,Math.min(w,h)*(lower?.56:.74)),t)
      if(lock.challenge(f,alt?.f,motion)){
       found=alt;orientation=0;previous=box=lastSeen=null
      }
     }else if(!stale&&f.size<.14&&(f.hips.y<.43||f.hips.y<.55&&Math.abs(f.hips.x-.5)>.32)){
      const other=await infer(src,square(w*.5,h*.70,Math.min(w,h)*.8),t)
      if(other&&(!recent||!jumpedTrack(lastSeen,other.f,ratio))&&other.f.hips.y>f.hips.y+.1&&other.f.size>f.size*.85&&other.f.conf>.34)found=other
     }
    }
    // A horizontal torso can occlude the raised leg in the ordinary crop.
    // Rotate into the model's upright frame, then map landmarks back before comparing.
    if(found&&precision!=='fast'&&found.f.tilt>=53&&found.f.tilt<=121&&
        (found.f.wide>96||found.f.height>.32||!found.f.feet&&found.f.tilt>=68)&&(!found.f.line?.tip||!found.f.line.base)){
     const a=found.f,rotation=-Math.sign(a.shoulders.x-a.hips.x)*Math.PI/2
     const alt=await infer(src,square(a.hips.x*w,a.hips.y*h,a.size*h*5.35),t,rotation)
     if(alt&&(alt.f.wide>=120||alt.f.floor&&!a.floor)&&alt.f.tilt>52&&alt.f.tilt<123&&
        Math.hypot((alt.f.hips.x-a.hips.x)*ratio,alt.f.hips.y-a.hips.y)<a.size*.74&&
        (!a.line?.tip||alt.f.line?.tip&&alt.f.line?.base&&alt.f.conf>=a.conf-.08)&&
        (alt.f.line?.tip||alt.f.floor&&!a.floor&&alt.f.conf>=a.conf-.03||alt.f.conf>a.conf+.045))found=alt
    }
    // A modest turn of the input separates overlapping legs in a second
    // sample of the same pixels. Limit this to planned detail shots.
    if(found&&probe&&!found.f.reliable&&found.f.tilt<52&&found.f.conf>=.29&&
       (probe==='air'||found.f.anchor&&found.f.wide>115)){
     const a=found.f
     const angle=(a.shoulders.x>a.hips.x?-1:1)*(probe==='air'?.64:.36)
     const alt=await infer(src,square(a.hips.x*w,a.hips.y*h,a.size*h*6.4),t,angle)
     found=preferDetail(found,alt,ratio,probe==='air')
    }
   }catch(e){
    console.warn('Pose inference',e.message)
    const gpu=model.name==='BlazePose'||model.name.includes('Thunder')
    model.close();cached=null;model=null
    if(gpu)try{model=await(cached=tensor(false));found=await infer(src,full,t)}catch{cached=null;model=null}
   }
   if(!found&&model?.name==='BlazePose'&&misses>=4){
    try{
     const backup=await tensor()
     model.close();model=backup;cached=Promise.resolve(backup)
     found=await infer(src,focus||full,t)
    }catch{misses=0}
   }
   if(!found){if(++misses>=2){box=null;previous=null}return {motion}}
   const {f,p}=found
   if(f.conf>=.30)lastSeen=f
   if(f.tilt<50)orientation=0
   previous=f
   misses=0
   const cx=f.hips.x*w,cy=f.hips.y*h
   const drift=box?clamp(cx-(box.x+box.side/2),-.25*f.size*h,.25*f.size*h):0
   const next=clamp(f.size*h*5.8,(box?.side||0)*.74,edge)
   box=square(cx+drift,cy,next)
   return {f,motion,joints:coco.slice(5).map(i=>p[i]?.visibility>=.32?[p[i].x,p[i].y]:null)}
  }
 }
}

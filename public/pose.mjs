import {features} from './core.mjs?v=261217g'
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
async function tensor(){
 const worker=new Worker('/inference.mjs?v=3')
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
  const {name}=await ask({})
  return {name,close:()=>worker.terminate(),async run(c){
   const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   return (await ask({rgba,w:c.width,h:c.height})).points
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
 try{return await tensor()}catch(err){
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
export async function tracker(w,h,precision){
 const ratio=w/h,edge=Math.max(w,h)
 const tiny=canvas(Math.round(w/edge*144),Math.round(h/edge*144)),tc=tiny.getContext('2d',{willReadFrequently:true})
 const crop=canvas(384,384),ctx=crop.getContext('2d',{willReadFrequently:true})
 let model,prev,box,misses=0,index=0
 const fine=precision==='fine'
 if(cached&&quality!==fine){cached.then(m=>m.close()).catch(()=>{});cached=null}
 quality=fine
 try{model=await(cached??=engine(precision))}catch(e){cached=null;console.warn('Pose',e.message)}
 function square(x,y,side){
  side=Math.min(edge,Math.max(side,Math.min(w,h)*.28))
  return {x:w<side?(w-side)/2:clamp(x-side/2,0,w-side),y:h<side?(h-side)/2:clamp(y-side/2,0,h-side),side}
 }
 const full=square(w/2,h/2,edge)
 async function infer(src,b,t,rotation=0){
  const sn=Math.sin(rotation),cs=Math.cos(rotation)
  if(rotation){
   ctx.save()
   ctx.translate(192,192);ctx.rotate(rotation);ctx.translate(-192,-192)
  }
  ctx.fillStyle='#161616';ctx.fillRect(0,0,crop.width,crop.height)
  ctx.drawImage(src,0,0,src.width,src.height,-b.x*384/b.side,-b.y*384/b.side,w*384/b.side,h*384/b.side)
  if(rotation)ctx.restore()
  const raw=await model.run(crop)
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
   prev=null;misses=0
  },
  async frame(src,t){
   tc.drawImage(src,0,0,tiny.width,tiny.height)
   const data=tc.getImageData(0,0,tiny.width,tiny.height).data,gray=new Uint8Array(data.length/4)
   for(let i=0;i<gray.length;i++)gray[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])>>2
   const motion=movement(prev,gray,tiny.width,tiny.height);prev=gray;index++
   if(!model)return {motion}
   const focus=motion&&square(motion.x*w,motion.y*h,Math.min(w,h)*.61)
   let found
   try{
    const first=box||((focus&&motion.strength>.23&&index%3)?focus:full)
    found=await infer(src,first,t)
    if(!found||found.f.conf<.39||!box&&found.f.size*h<edge*.09){
     const alt=found?square(found.f.hips.x*w,found.f.hips.y*h,found.f.size*h*5.6)
      :first===full?(focus||square(w/2,h*.64,Math.min(w,h)*.83)):full
     if(precision!=='fast'||!found&&index%2===0){
      const other=await infer(src,alt,t)
      if(other&&(!found||other.f.conf>found.f.conf))found=other
     }
    }
    // Check the competing lower-centre crop when tracking has drifted to the stands.
    if(found&&precision!=='fast'&&found.f.size<.14&&
       (found.f.hips.y<.43||found.f.hips.y<.55&&Math.abs(found.f.hips.x-.5)>.32)){
     const other=await infer(src,square(w*.5,h*.70,Math.min(w,h)*.8),t)
     if(other&&other.f.hips.y>found.f.hips.y+.1&&other.f.size>found.f.size*.85&&other.f.conf>.34)found=other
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
   }catch(e){
    console.warn('Pose inference',e.message)
    const gpu=model.name==='BlazePose'
    model.close();cached=null;model=null
    if(gpu)try{model=await(cached=tensor());found=await infer(src,full,t)}catch{cached=null;model=null}
   }
   if(!found&&model?.name==='BlazePose'&&misses>=4){
    try{
     const backup=await tensor()
     model.close();model=backup;cached=Promise.resolve(backup)
     found=await infer(src,focus||full,t)
    }catch{misses=0}
   }
   if(!found){if(++misses>=2)box=null;return {motion}}
   const {f,p}=found
   misses=0
   const cx=f.hips.x*w,cy=f.hips.y*h
   const drift=box?clamp(cx-(box.x+box.side/2),-.25*f.size*h,.25*f.size*h):0
   const next=clamp(f.size*h*5.8,(box?.side||0)*.74,edge)
   box=square(cx+drift,cy,next)
   return {f,motion,joints:coco.slice(5).map(i=>p[i]?.visibility>=.32?[p[i].x,p[i].y]:null)}
  }
 }
}

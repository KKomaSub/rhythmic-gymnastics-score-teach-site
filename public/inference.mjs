// Classic worker. Only a fixed model and 384px RGBA crops cross this boundary.
const cdn='https://cdn.jsdelivr.net/npm/'
const coco=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28]
const script=path=>importScripts(cdn+path)
async function tensor(detail,secondary=false){
 const wasm='@tensorflow/tfjs-backend-wasm@4.22.0/dist/'
 if(!self.tf)await script('@tensorflow/tfjs@4.22.0/dist/tf.es2017.min.js')
 const tf=self.tf
 if(!secondary){
  try{
   if(!tf.wasm?.setWasmPaths)await script(wasm+'tf-backend-wasm.es2017.js')
   tf.wasm.setWasmPaths(cdn+wasm,true)
   if(!await tf.setBackend('wasm')||tf.getBackend()!=='wasm')throw Error('WASM unavailable')
  }catch(e){self.postMessage({warning:e.message});await tf.setBackend('cpu')}
 }
 await tf.ready()
 const points=values=>{
  const out=[]
  coco.forEach((k,i)=>out[k]={y:values[3*i],x:values[3*i+1],visibility:values[3*i+2]})
  return out
 }
 const variants=[
  ['Thunder','https://cdn.jsdelivr.net/gh/vladmandic/human-models@bc66dc53bac03c96d35a7e6daaf717e72f3985f5/models/movenet-thunder.json',256],
  ['Lightning',cdn+'@vladmandic/human@3.3.5/models/movenet-lightning.json',192]
 ]
 for(const [variant,url,size] of variants.slice(detail?0:1)){
 let net
 try{
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),detail&&size===256?17000:15000)
  try{net=await tf.loadGraphModel(url,{requestInit:{signal:controller.signal}})}finally{clearTimeout(timer)}
  const dim=net.inputs[0].shape[1]>0?net.inputs[0].shape[1]:size
  const run=c=>tf.tidy(()=>{
   const input=tf.image.resizeBilinear(tf.browser.fromPixels(c),[dim,dim]).cast(net.inputs[0].dtype).expandDims(0)
   const result=net.predict(input),data=(Array.isArray(result)?result[0]:result).dataSync()
   if(data.length!==51)throw Error('MoveNet output')
   return points(data)
  })
  run(new ImageData(dim,dim))
  return {name:'MoveNet '+variant+' '+tf.getBackend().toUpperCase(),run,close:()=>net.dispose()}
 }catch(e){net?.dispose();console.warn('MoveNet',e.message)}
 }
 if(secondary)return null
 if(!self.posenet)await script('@tensorflow-models/posenet@2.2.2/dist/posenet.min.js')
 const model=await self.posenet.load({architecture:'MobileNetV1',outputStride:16,inputResolution:257,multiplier:.75,quantBytes:4})
 return {name:'PoseNet '+tf.getBackend().toUpperCase(),async run(c){
  const estimate=()=>model.estimateSinglePose(c,{flipHorizontal:false})
  const pose=await estimate().catch(async err=>{if(tf.getBackend()==='cpu')throw err;await tf.setBackend('cpu');return estimate()})
  return points(pose.keypoints.flatMap(k=>[k.position.y/c.height,k.position.x/c.width,k.score]))
 },close:()=>model.dispose()}
}

let model,backup
self.onmessage=async({data})=>{
 try{
  if(!data.rgba){
   model=await tensor(data.detail)
   postMessage({name:model.name})
  }else{
   let active=model
   if(data.retry&&model.name.includes('Thunder')){
    // A second detector can recover compact floor poses that Thunder rejects.
    // Share the same WASM backend, download once and keep failure nonfatal.
    backup??=tensor(false,true).catch(()=>null)
    active=await backup||model
   }
   const image=new ImageData(data.rgba,data.w,data.h)
   let points
   try{points=await active.run(image)}catch(err){
    if(active===model)throw err
    backup=Promise.resolve(null)
    points=await model.run(image)
   }
   postMessage({points})
  }
 }catch(err){postMessage({error:err.message})}
}

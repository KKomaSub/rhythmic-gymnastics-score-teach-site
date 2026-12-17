// Dedicated classic worker. Read local media on demand without a network upload.
self.onmessage=async({data:file})=>{
 let last=''
 try{
  const url='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.js'
  importScripts(url)
  const wasmURL=url.replace(/\.js$/,'.wasm')
  const ff=await self.createFFmpegCore({mainScriptUrlOrBlob:url+'#'+btoa(JSON.stringify({wasmURL}))})
  ff.setLogger(({message})=>{if(/error|failed|invalid|unknown|not found|unsupported|unable/i.test(message))last=message.slice(-170)})
  ff.setProgress(({progress})=>{if(progress>=0&&progress<=1)postMessage({progress})})
  ff.FS.mkdir('/media')
  if(ff.FS.filesystems.WORKERFS)ff.FS.mount(ff.FS.filesystems.WORKERFS,{blobs:[{name:'source',data:file}]},'/media')
  else ff.FS.writeFile('/media/source',new Uint8Array(await file.arrayBuffer()))
  const run=audio=>ff.exec('-y','-i','/media/source','-map','0:v:0',
   '-vf',"fps=30,scale='min(1440,iw)':'min(1440,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,format=yuv420p",
   '-c:v','libvpx','-deadline','realtime','-cpu-used','8','-b:v','3800k',
   ...audio,'/view.webm')
  run(['-map','0:a:0?','-c:a','libvorbis','-b:a','80k'])
  if(ff.ret){
   postMessage({warning:last||'Audio conversion failed'})
   ff.reset()
   run(['-an'])
   if(ff.ret)throw Error('decoder')
  }
  const bytes=ff.FS.readFile('/view.webm')
  postMessage({bytes},[bytes.buffer])
 }catch(err){console.warn('Converter',err.message);postMessage({error:true,details:last||err.message})}
}


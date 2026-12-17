// Store a 20 ms energy envelope only. Decoded audio is discarded chunk by chunk.
export function envelope(duration){
 const sum=new Float32Array(Math.ceil(duration*50)+1),n=new Uint32Array(sum.length)
 let last=0
 return {
  add(data,rate,t){
   for(let i=0;i<data.length;i++){
    const j=Math.floor((t+i/rate)*50),v=data[i],d=v-last
    last=v
    if(j<0||j>=sum.length)continue
    sum[j]+=v*v+4*d*d;n[j]++
   }
  },
  read:()=>sum.map((v,i)=>n[i]?Math.sqrt(v/n[i]):0)
 }
}
const middle=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]||0
export function accents(signal){
 const rises=[],out=[]
 for(let i=6;i<signal.length-2;i++){
  const prev=middle([...signal.slice(i-6,i)]),peak=Math.max(signal[i],signal[i+1])
  const strength=Math.log((.003+peak)/(.003+prev))
  if(peak>.006&&strength>.28&&signal[i]>=prev*1.14)rises.push({t:i/50,strength})
 }
 for(const a of rises){
  if(!out.length||a.t-out.at(-1).t>.18)out.push(a)
  else if(a.strength>out.at(-1).strength)out[out.length-1]=a
 }
 return out
}
export async function audioTrack(file,duration,signal){
 if(!file||duration>600||!window.AudioDecoder)return []
 let input
 try{
  const {Input,BlobSource,ALL_FORMATS,AudioBufferSink}=await import('https://cdn.jsdelivr.net/npm/mediabunny@1.25.0/+esm')
  input=new Input({source:new BlobSource(file),formats:ALL_FORMATS})
  const track=await input.getPrimaryAudioTrack()
  if(!track||!await track.canDecode())return []
  const meter=envelope(duration)
  for await(const {buffer,timestamp} of new AudioBufferSink(track).buffers()){
   signal.throwIfAborted()
   meter.add(buffer.getChannelData(0),buffer.sampleRate,timestamp)
  }
  return accents(meter.read())
 }catch(e){signal.throwIfAborted();console.warn('Music analysis',e.message);return []}
 finally{input?.dispose?.()}
}
// Local extrema of the same joint on both sides of a peak. Do not bridge
// dropped frames, jump cuts, or switching to the other wrist.
export function bodyAccents(frames){
 const rows=frames.filter(a=>a?.shoulders&&a.conf>.38),hits=[]
 for(const [i,f] of rows.entries()){
  const near=rows.slice(Math.max(0,i-10),i+11).filter(a=>Math.abs(f.t-a.t)<.39&&
   Math.abs(a.size/f.size-1)<.32&&Math.hypot((a.hips.x-f.hips.x)*f.ratio,a.hips.y-f.hips.y)<1.28*f.size)
  const left=near.filter(a=>f.t-a.t>.12),right=near.filter(a=>a.t-f.t>.12)
  if(!left.length||!right.length)continue
  const peak=(read,min)=>{
   const x=read(f)
   return !near.some(a=>read(a)>x)&&left.some(a=>read(a)<x-min)&&right.some(a=>read(a)<x-min)
  }
  const arm=f.wrist&&f.reach>.64&&peak(a=>a.wrist?a.reach:NaN,.42)
  const leg=f.thighVisible&&f.wide>69&&peak(a=>a.wide,30)
  const bend=f.tilt>47&&f.tilt<143&&peak(a=>a.tilt,29)
  if(!arm&&!leg&&!bend||hits.length&&f.t-hits.at(-1).t<.36)continue
  const p=arm?f.wrist:leg?f.leg:f.shoulders
  if(p)hits.push({t:f.t,x:p.x,y:p.y,conf:f.conf})
 }
 return hits
}
export function rhythmEvents(hits,beats){
 const out=[]
 if(beats.length<8)return out
 const near=[]
 // Require a locally regular run of actual transients on both sides.
 for(let i=1;i<beats.length-2;i++){
  const a=beats[i-1],b=beats[i],c=beats[i+1],d=beats[i+2],period=c.t-b.t
  if(period<.36||period>.91||Math.abs((b.t-a.t)-period)>.08||Math.abs((d.t-c.t)-period)>.08)continue
  const hit=hits.find(h=>h.t>=b.t&&h.t<c.t)
  if(!hit)continue
  const offset=hit.t-b.t<period/2?hit.t-b.t:hit.t-c.t
  if(Math.abs(offset)<.14||Math.abs(offset)>.42*period)continue
  near.push({...hit,offset,period})
 }
 for(const h of near){
  if(out.length&&h.t-out.at(-1).t<2.5)continue
  const repeated=near.filter(a=>Math.abs(a.t-h.t)<5&&Math.abs(a.period-h.period)<.09&&Math.abs(a.offset-h.offset)<.062)
  const strong=repeated.length>=3&&repeated.every(a=>a.conf>=.5)&&Math.abs(h.offset)>=.17
  const delta=Math.abs(h.offset).toFixed(2)+'초 '+(h.offset>0?'늦음':'빠름')
  out.push({t:h.t,x:h.x,y:h.y,code:strong?'rhythm':'rhythmReview',metric:'음악 강세보다 '+delta,
   why:'동작 정점이 음악 강세보다 '+delta+'. 엇박 안무인지 확인하세요.'})
 }
 return out
}

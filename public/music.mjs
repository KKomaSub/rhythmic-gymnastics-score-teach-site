// Retain 20 ms energy envelopes, not decoded audio. Isolate bass pulses that
// can be masked by commentary or sustained higher notes in the main signal.
function channelEnvelope(duration){
 const full=new Float32Array(Math.ceil(duration*50)+1),low=new Float32Array(full.length),n=new Uint32Array(full.length)
 let last=0,bass=0,pole=0
 const rms=band=>band.map((v,i)=>n[i]?Math.sqrt(v/n[i]):0)
 return {
  add(data,rate,t){
   const mix=1-Math.exp(-2*Math.PI*100/rate)
   for(let i=0;i<data.length;i++){
    const j=Math.floor((t+i/rate)*50+1e-8),v=data[i],d=v-last
    last=v
    pole+=mix*(v-pole);bass+=mix*(pole-bass)
    if(j<0||j>=full.length)continue
    full[j]+=v*v+4*d*d;low[j]+=bass*bass;n[j]++
   }
  },
  read:()=>({full:rms(full),low:rms(low)})
 }
}
export function envelope(duration){
 const first=channelEnvelope(duration)
 let second
 return {
  add(data,rate,t,right){
   first.add(data,rate,t)
   if(right)(second??=channelEnvelope(duration)).add(right,rate,t)
  },
  read(){
   const left=first.read()
   if(!second)return left
   // Combine the channels after measuring energy. A silent left channel
   // or opposite stereo phases should not erase a musical accent.
   const right=second.read()
   for(const band of ['full','low']){
    const a=left[band],b=right[band]
    for(let i=0;i<a.length;i++)a[i]=Math.max(a[i],b[i])
   }
   return left
  }
 }
}
const middle=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]||0
function onsets(signal){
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
// Match a shared onset only once. Keep its original time in each band so
// unrelated clicks and bass notes cannot manufacture a regular pulse.
export function accents(signal){
 if(!signal.full)return onsets(signal)
 const full=onsets(signal.full),low=onsets(signal.low),extra=[]
 let i=0
 for(const b of low){
  while(i<full.length&&full[i].t<b.t-.08)i++
  if(i<full.length&&Math.abs(b.t-full[i].t)<=.08)full[i].low=b
  else extra.push({t:b.t,low:b,lowOnly:true})
 }
 return full.concat(extra).sort((a,b)=>a.t-b.t)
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
   meter.add(buffer.getChannelData(0),buffer.sampleRate,timestamp,buffer.numberOfChannels>1?buffer.getChannelData(1):null)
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
  const near=rows.slice(Math.max(0,i-12),i+13).filter(a=>{
   if(Math.abs(f.t-a.t)>=.39)return false
   const move=Math.hypot((a.hips.x-f.hips.x)*f.ratio,a.hips.y-f.hips.y)/f.size
   // In an inclined turn the torso can briefly foreshorten around fixed hips.
   return move<1.28&&Math.abs(a.size/f.size-1)<.32||
    move<.6&&Math.max(a.tilt,f.tilt)>55&&Math.min(a.size,f.size)>.6*Math.max(a.size,f.size)
  })
  const left=near.filter(a=>f.t-a.t>.12),right=near.filter(a=>a.t-f.t>.12)
  if(!left.length||!right.length)continue
  const peak=(read,min)=>{
   const x=read(f)
   return !near.some(a=>read(a)>x)&&left.some(a=>read(a)<x-min)&&right.some(a=>read(a)<x-min)
  }
  if(!near.some(a=>a.t<f.t&&f.t-a.t<.24)||!near.some(a=>a.t>f.t&&a.t-f.t<.24))continue
  const arm=f.wristSide&&f.wrist&&f.reach>.64&&peak(a=>a.wrist&&(!a.wristSide||a.wristSide===f.wristSide)?a.reach:NaN,.42)
  const uncertain=arm&&![left,right].every(side=>side.some(a=>a.wristSide===f.wristSide))
  const leg=f.thighVisible&&f.wide>69&&peak(a=>a.wide,30)
  const lift=f.leg?.visibility>.5&&f.wide>105&&f.height>.5&&peak(a=>a.height,.63)
  const bend=f.tilt>47&&f.tilt<143&&peak(a=>a.tilt,29)
  if(!arm&&!leg&&!lift&&!bend||hits.length&&f.t-hits.at(-1).t<.36)continue
  const p=arm?f.wrist:leg||lift?f.leg:f.shoulders
  if(p)hits.push({t:f.t,x:p.x,y:p.y,conf:f.conf,uncertain})
 }
 return hits
}
// Confirm a local pulse from four real onsets. Quieter subdivisions can
// coexist with the pulse, but cannot be the basis of an automatic penalty.
function localPulse(hit,beats){
 const t=hit.t,near=beats.filter(b=>Math.abs(t-b.t)<=1.93)
 const intensity=b=>b.strength??1
 let best
 for(const [i,b] of near.entries()){
  if(t<b.t||t-b.t>.91)continue
  for(let j=i+1;j<near.length;j++){
   const c=near[j],period=c.t-b.t
   if(period>.91)break
   if(t>=c.t||period<.36)continue
   const match=target=>near.findIndex(a=>Math.abs(a.t-target)<=Math.min(.08,.15*period))
   const l=match(b.t-period),r=match(c.t+period)
   if(l<0||r<0)continue
   const a=near[l],d=near[r],left=b.t-a.t,right=d.t-c.t
   const strong=(intensity(a)+intensity(b)+intensity(c)+intensity(d))/4
   const divided=r-l>3
   const centre=near.slice(i+1,j)
   if(divided&&near.slice(l+1,r).some(k=>k!==b&&k!==c&&intensity(k)>strong*.92))continue
   const quality=strong/(1+3*(Math.abs(left-period)+Math.abs(right-period)))*(divided?.85:1)
   if(best&&quality<=best.quality)continue
   const offset=t-b.t<period/2?t-b.t:t-c.t
   best={...hit,period,offset,divided,quality,alternate:centre.some(k=>Math.abs(t-k.t)<.14)}
  }
 }
 return best
}
export function rhythmAnalysis(hits,beats){
 const events=[],report={events,compared:0,aligned:0}
 if(beats.length<8)return report
 const near=[],full=beats.filter(b=>!b.lowOnly),low=beats.map(b=>b.low).filter(Boolean)
 for(const hit of hits){
  const primary=full.length>=8&&localPulse(hit,full)
  const bass=low.length>=8&&localPulse(hit,low)
  const h=primary||bass
  if(!h)continue
  report.compared++
  if([primary,bass].some(x=>x&&Math.abs(x.offset)<.14)){report.aligned++;continue}
  if(!primary||bass&&Math.abs(primary.offset-bass.offset)>.08)h.divided=true
  h.bassOnly=!primary
  if(Math.abs(h.offset)>.42*h.period||h.alternate)continue
  near.push(h)
 }
 // Treat a run of similar offsets as one scene. Multiple nearby peaks
 // of the same gesture and ambiguous subdivisions cannot confirm a fault.
 const used=new Set()
 for(const h of near){
  if(used.has(h)||events.length&&h.t-events.at(-1).t<2.5)continue
  const repeated=[]
  for(const a of near){
   if(a.t<h.t||a.t-h.t>=5||used.has(a)||Math.abs(a.period-h.period)>=.09||Math.abs(a.offset-h.offset)>=.062)continue
   if(repeated.length&&a.t-repeated.at(-1).t<.8*h.period)continue
   repeated.push(a)
  }
  const strong=repeated.length>=3&&repeated.every(a=>!a.divided&&!a.uncertain&&a.conf>=.5)&&Math.abs(h.offset)>=.17
  if(strong)for(const a of repeated)used.add(a)
  const delta=Math.abs(h.offset).toFixed(2)+'초 '+(h.offset>0?'늦음':'빠름')
  const metric=(h.bassOnly?'저음':'음악')+' 강세보다 '+delta
  events.push({t:h.t,x:h.x,y:h.y,code:strong?'rhythm':'rhythmReview',metric,
   why:'동작 정점이 '+metric+'. 엇박 안무인지 확인하세요.'})
 }
 return report
}
export function rhythmEvents(hits,beats){return rhythmAnalysis(hits,beats).events}

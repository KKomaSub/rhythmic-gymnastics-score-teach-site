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
// Relative loudness every tenth of a second. Keep no audio samples.
export function levels({full}){
 const values=[]
 for(let i=0;i+4<full.length;i+=5){
  let energy=0
  for(let k=0;k<5;k++)energy+=full[i+k]**2
  values.push(Math.round(10*Math.log10(.00000001+energy/5)))
 }
 return values
}
export async function audioTrack(file,duration,signal){
 if(!file||duration>600)return []
 // AudioDecoder may not support this container even when the browser
 // plays it. Keep the whole-file fallback small on mobile devices.
 const fallback=async()=>{
  if(!window.OfflineAudioContext||file.size>64*1024*1024||duration>210)return []
  try{
   signal.throwIfAborted()
   const context=new OfflineAudioContext(2,1,16000)
   const raw=await file.arrayBuffer()
   signal.throwIfAborted()
   const buffer=await context.decodeAudioData(raw)
   signal.throwIfAborted()
   if(Math.abs(buffer.duration-duration)>.3)return []
   const meter=envelope(duration)
   meter.add(buffer.getChannelData(0),buffer.sampleRate,0,buffer.numberOfChannels>1?buffer.getChannelData(1):null)
   const signalData=meter.read(),beats=accents(signalData)
   beats.stop=musicStop(signalData)
   beats.breaks=musicBreaks(signalData)
   beats.levels=levels(signalData)
   return beats
  }catch{signal.throwIfAborted();return []}
 }
 if(!window.AudioDecoder)return fallback()
 let input
 try{
  const {Input,BlobSource,ALL_FORMATS,AudioBufferSink}=await import('https://cdn.jsdelivr.net/npm/mediabunny@1.25.0/+esm')
  input=new Input({source:new BlobSource(file),formats:ALL_FORMATS})
  const track=await input.getPrimaryAudioTrack()
  if(!track)return []
  if(!await track.canDecode())return fallback()
  const meter=envelope(duration)
  for await(const {buffer,timestamp} of new AudioBufferSink(track).buffers()){
   signal.throwIfAborted()
   meter.add(buffer.getChannelData(0),buffer.sampleRate,timestamp,buffer.numberOfChannels>1?buffer.getChannelData(1):null)
  }
  const signalData=meter.read(),beats=accents(signalData)
  beats.stop=musicStop(signalData)
  beats.breaks=musicBreaks(signalData)
  beats.levels=levels(signalData)
  return beats
 }catch(e){signal.throwIfAborted();console.warn('Music analysis',e.message);return fallback()}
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
// Add clear reversals and a landing after a measured jump. Loose wrist
// tracks, split poses with missing ankles and a single dip cannot mark time.
export function motionBeats(frames,events){
 const hits=bodyAccents(frames)
 const rows=frames.filter(f=>f?.hips&&f.shoulders&&f.size>0&&f.conf>=.47)
 const accept=(a,p,source,uncertain=false)=>{
  if(!p||hits.some(h=>Math.abs(h.t-a.t)<.32))return
  hits.push({t:a.t,x:p.x,y:p.y,conf:a.conf,source,uncertain})
 }
 for(const e of events){
  if(!['split','stag'].includes(e.code)||!e.flight)continue
  const land=rows.find(f=>f.t>=e.end-.025&&f.t<e.end+.12&&f.anchor&&f.reliable)
  if(land&&rows.some(f=>f.t>land.t&&f.t-land.t<.2&&f.anchor&&f.tilt<55))accept(land,land.anchor,'landing')
 }
 for(const [i,f] of rows.entries()){
  if(!f.wrist||!f.wristSide||f.tilt>42||f.wrist.visibility<.48)continue
  const near=rows.slice(Math.max(i-10,0),i+11).filter(a=>Math.abs(f.t-a.t)<.32&&a.tilt<45&&
    a.wristSide===f.wristSide&&a.wrist?.visibility>.42&&Math.abs(f.size/a.size-1)<.26&&
    Math.hypot((f.hips.x-a.hips.x)*f.ratio,f.hips.y-a.hips.y)<1.6*f.size)
  if(near.length<5||near.some((a,j)=>j&&a.t-near[j-1].t>.155))continue
  const side=sign=>near.filter(a=>(a.t-f.t)*sign>=.075)
  const left=side(-1),right=side(1)
  if(left.length<2||right.length<2)continue
  const x=a=>(a.wrist.x-a.shoulders.x)*a.ratio/a.size
  const extreme=(read,min)=>near.every(a=>read(a)<=read(f))&&
    [left,right].every(group=>group.every(a=>read(a)<read(f)-.09)&&group.some(a=>read(a)<read(f)-min))
  const sweep=Math.abs(x(f))>1.02&&extreme(a=>x(a)*Math.sign(x(f)),.58)
  const down=f.reach<-.6&&extreme(a=>-a.reach,.6)
  if(sweep||down)accept(f,f.wrist,sweep?'sweep':'down',f.conf<.57)
 }
 return hits.sort((a,b)=>a.t-b.t)
}
// A steady pulse can be obscured by a single quiet beat. Use a longer
// sequence for comparison only, never as the sole evidence for a penalty.
function pulseAcrossGap(hit,beats){
 const span=beats.filter(b=>Math.abs(b.t-hit.t)<2.85)
 let best
 for(const [i,a] of span.entries()){
  if(a.t>hit.t||hit.t-a.t>.86)continue
  for(const b of span.slice(i+1)){
   const period=b.t-a.t
   if(period>.86)break
   if(period<.33||b.t<=hit.t)continue
   let num=0,error=0
   for(const n of [-2,-1,1,2]){
    const t=(n<0?a.t:b.t)+n*period
    const delta=Math.min(...span.map(c=>Math.abs(c.t-t)))
    if(delta<Math.min(.055,period*.11)){num++;error+=delta}
   }
   if(num<3||best&&error>=best.error)continue
   const offset=hit.t-a.t<period/2?hit.t-a.t:hit.t-b.t
   best={...hit,error,offset,period,divided:true,uncertain:true,
    alternate:span.some(p=>p.t>a.t&&p.t<b.t&&Math.abs(p.t-hit.t)<.15)}
  }
 }
 return best
}
// Only a distinct transition to sustained silence can establish the end.
// Applause, commentary, fades, or a file ending on the last note are ambiguous.
export function musicStop(signal){
 const rows=signal.full
 if(!rows||rows.length<300)return
 const peak=middle([...rows].sort((a,b)=>a-b).slice(Math.floor(.8*rows.length)))
 if(peak<.012)return
 const quiet=Math.max(.0008,.033*peak),end=rows.findLastIndex(v=>v>quiet)
 if(end<160||rows.length-1-end<45)return
 const before=rows.slice(end-30,end+1)
 if(before.filter(v=>v>peak*.32).length<13||!before.slice(-5).some(v=>v>peak*.19))return
 return (end+1)/50
}
export function endTiming(ending,stop,beats,duration){
 if(!(ending?.weight>=2.3)||!Number.isFinite(stop)||duration-stop<.9||ending.t<60)return
 const delta=ending.t-stop
 if(Math.abs(delta)<.56||Math.abs(delta)>2.4||beats.filter(b=>b.t>=stop-3&&b.t<stop).length<4)return
 const metric='음악보다 '+Math.abs(delta).toFixed(2)+'초 '+(delta>0?'늦음':'빠름')
 return {code:'endMusic',t:ending.t,x:ending.x,y:ending.y,metric,why:'마지막 정지 자세와 음악이 끝나는 시점이 다릅니다.'}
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
  const h=primary||bass||pulseAcrossGap(hit,full)
  if(!h)continue
  report.compared++
  if([primary,bass,h].some(x=>x&&Math.abs(x.offset)<.14)){report.aligned++;continue}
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

// A fade followed by applause may identify a nearby musical break. Unlike
// a clean ending followed by silence, this can never establish an A fault.
export function musicBreaks({full}){
 const marks=[]
 if(!full||full.length<160)return marks
 for(let i=85;i+40<full.length;i+=2){
  if(marks.length&&i/50-marks.at(-1)<1.6)continue
  const before=middle([...full.slice(i-75,i-5)])
  if(before<.03||middle([...full.slice(i-12,i)])<.54*before)continue
  const quiet=full.slice(i,i+40)
  if(middle([...quiet])>.27*before||quiet.filter(x=>x>.48*before).length>4||
     middle([...quiet.slice(-14)])>.19*before)continue
  marks.push(i/50)
 }
 return marks
}

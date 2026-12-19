// Offline benchmark only. This module must never be imported by public/.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {replayMeasurements} from '../public/analyze.mjs'
import {scorecard} from '../public/score.mjs'
const equipment=['후프','볼','곤봉','리본']
const median=a=>[...a].sort((a,b)=>a-b)[a.length>>1]
const quantile=(a,q)=>[...a].sort((x,y)=>x-y)[Math.floor(q*(a.length-1))]
const wrists=f=>f.wrists?.length?f.wrists:f.wrist?.visibility>=.32&&f.wristId?
 [{id:f.wristId,dx:(f.wrist.x-f.shoulders.x)*f.ratio/f.size,dy:(f.wrist.y-f.shoulders.y)/f.size}]:[]
const nearby=(x,y)=>Math.abs(x.size/y.size-1)<.42&&Math.abs(x.hips.x-y.hips.x)*x.ratio<1.5*x.size&&
 Math.abs(x.hips.y-y.hips.y)<x.size
const count=(frames,accept,gap=.4,min=2)=>{
 let prev=-1,start=-1,n=0,total=0
 for(const f of frames)if(accept(f)){
  if(f.t-prev>gap){n=0;start=f.t}
  if(n<min)n++
  if(n===min&&f.t-start>=.075){n++;total++}
  prev=f.t
 }
 return total
}
function features(d,music,card){
 if(!d?.frames?.length||d.cycle==='2022'||!(d.fps>=8)||d.precision==='fast'||!card?.has||
   !equipment.includes(d.type)||!d.onsets?.length||!d.levels?.length||!(music?.compared>=12))return
 const from=Math.max(card.from||0,music.from||0),to=Math.min(d.duration,card.to??Infinity,music.to??Infinity)
 if(!(to-from>=74&&to-from<=99))return
 const within=f=>f.t>=from&&f.t<=to
 // Sample at most once per 100 ms. Local slow-motion refinement should not
 // give a balance five times the influence it has in standard mode.
 const keep=new Map()
 for(const f of d.frames)if(within(f)&&f.size>.018&&f.size<.36&&f.conf>=.28){
  const k=Math.round(f.t*10)
  const prev=keep.get(k)
  if(!prev||Math.abs(k*.1-f.t)<Math.abs(k*.1-prev.t))keep.set(k,f)
 }
 const frames=[...keep.values()],n=frames.length
 if(n<(to-from)*4.4||new Set(frames.map(f=>Math.floor((f.t-from)/5))).size<14)return
 const trace=(d.type==='리본'?d.ribbon:d.type==='볼'?d.balls:d.apparatus)||[]
 const track=trace.filter(within).filter(p=>Number.isFinite(p.x+p.y))
 const traceCoverage=new Set(track.map(p=>Math.floor((p.t-from)/5))).size/Math.ceil((to-from)/5)
 if(track.length<30||traceCoverage<.6)return
 const speed=[],arm=[],leg=[],open=[],lean=[],technique=[]
 for(const [i,f] of frames.entries()){
  const p=frames[i-1]
  if(f.wide>60&&Number.isFinite(f.wide))open.push(f.wide)
  if(f.supportAngle>125&&f.wide>80)leg.push(f.supportAngle)
  if(!p||f.t-p.t>.16||f.t-p.t<.05||!nearby(f,p))continue
  const dt=f.t-p.t
  const pitch=Math.abs(f.tilt-p.tilt)
  const angle=Number.isFinite(f.wide+p.wide)?Math.abs(f.wide-p.wide):0
  const a=Math.min(4,(pitch+angle*.4)/(120*dt))
  speed.push(a)
  if(f.tilt>60&&p.tilt>60)lean.push(Math.min(pitch,45))
  const dist=[]
  for(const w of wrists(f)){
   const y=wrists(p).find(v=>v.id===w.id)
   if(y)dist.push(Math.min(15,Math.hypot(w.dx-y.dx,w.dy-y.dy)/dt))
  }
  if(dist.length)arm.push(Math.max(...dist))
 }
 for(const [i,p] of track.entries()){
  const a=track[i-1],dt=p.t-a?.t
  if(!a||dt<.04||dt>.22)continue
  if(Number.isFinite(p.bx+p.by+a.bx+a.by))technique.push(Math.min(18,Math.hypot(p.bx-a.bx,p.by-a.by)/dt))
  else if(d.type==='리본'&&a.span>0&&p.span>0)technique.push(Math.min(18,Math.abs(p.span-a.span)/dt))
 }
 if(speed.length<225||arm.length<80||open.length<35||technique.length<12||
    quantile(speed,.8)<.25||quantile(arm,.85)<1.2||quantile(technique,.8)<.8)return
 const extended=count(frames,f=>f.wide>120&&f.height>0,.65)
 const bent=count(frames,f=>f.tilt>=90,.62)
 const lift=count(frames,f=>wrists(f).some(w=>w.dy<-.56),.46)
 const high=count(frames,f=>f.tilt>55&&f.height>.35||f.wide>=142,.56)
 if(bent+extended<5||lift<3||high<2)return


 const v={extended,bent,lift,high,body:card.result.body/1000,handling:card.result.app/1000,
  tempo:quantile(speed,.8),variation:quantile(speed,.9)-quantile(speed,.25),
  arm:quantile(arm,.75),steadiness:median(lean),range:quantile(open,.88),
  knee:leg.length>=9?quantile(leg,.25):null,
  travel:quantile(technique,.65),accent:music.aligned/music.compared,
  artistic:card.result.a/1000,execution:card.result.e/1000,
  simultaneous:count(frames,f=>f.tilt>62&&wrists(f).some(w=>w.dy<-.42),.6),
  inversion:frames.filter(f=>f.tilt>106).length/n,opening:frames.filter(f=>f.wide>124).length/n}
 for(const [i,t] of equipment.entries())v['kind'+i]=Number(t===d.type)
 if(!Object.values(v).every(Number.isFinite))return
 return {v,traceCoverage}
}
const manifest=process.argv[2]
if(!manifest)throw Error('node tools/features.mjs train.json')
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const list=read(manifest)
const output=list.map(({file,athleteId,routineId,expected})=>{
 const row={athleteId,routineId,expected}
 try{
  const raw=read(resolve(dirname(manifest),file))
  const m=raw.measurements||raw
  const {events,music,range}=replayMeasurements(m)
  const card=scorecard(events,undefined,range)
  const extra=features(m,music,card)
  return extra?{...row,...extra,p:card.result.p/1000}:{...row,error:'insufficient observations'}
 }catch(e){return {...row,error:e.message}}
})
console.log(JSON.stringify(output,null,2))

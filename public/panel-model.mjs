// This optional estimator is for senior international apparatus qualifiers
// and finalists only. It is deliberately separate from the scene ledger.
// No media identifier, competition, clock time, file name or target score
// is an input. Video features are aggregated in body-relative coordinates.
const model={"body":{"center":[0.047619048,0.166666667,0.452380952,0.333333333,2.073809524,8.642857143,9.452380952,5.714285714,144.489095762,1.432173961],"scale":[0.212958855,0.372677996,0.497727261,0.471404521,1.673043922,3.591136102,3.216048899,2.839229559,20.945319429,0.152366263],"weight":[0.023652783,-0.102498958,0.069989451,-0.009580464,0.003180311,-0.004653733,0.000398505,0.015665832,0.011048572,-0.00648031],"intercept":8.616666667},"app":{"center":[0.047619048,0.166666667,0.452380952,0.333333333,0.202380952,8.590777827,3.023809524,19.452380952,5.543268541],"scale":[0.212958855,0.372677996,0.497727261,0.471404521,0.654467466,2.175198277,2.143518416,4.446520207,0.656671704],"weight":[0.015255256,-0.005039287,0.018526706,-0.026418569,0.014774947,0.011683626,-0.022147578,-0.000236349,0.001501386],"intercept":4.133333333},"a":{"center":[0.746623666,1.904429503,5.543268541,9.785714286,144.489095762],"scale":[0.061242944,0.18422564,0.656671704,0.133757828,20.945319429],"weight":[-0.00605939,0.003875672,0.018287146,0.042620716,-0.025990457],"intercept":8.111904762},"e":{"center":[160.913481686,8.597319042,144.489095762,9.604761905,0.746623666],"scale":[6.72640939,3.250259249,20.945319429,0.306246385,0.061242944],"weight":[0.019069099,0.013116366,-0.012673368,0.010212993,-0.018398512],"intercept":8.073809524},"summary":{"samples":15,"groups":7,"cv":{"body":0.253333333,"app":0.26,"d":0.46,"a":0.22,"e":0.29,"p":0.003333333,"total":0.72}}}
const equipment=['후프','볼','곤봉','리본']
const median=a=>[...a].sort((a,b)=>a-b)[a.length>>1]
const quantile=(a,q)=>[...a].sort((x,y)=>x-y)[Math.floor(q*(a.length-1))]
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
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
const severe=new Set(['drop0','drop1','drop2','dropSpare','dropOut','dropEnd','fall','support'])
export function describePanel(d,music,card){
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
 if(track.length<30||new Set(track.map(p=>Math.floor((p.t-from)/5))).size<6)return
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
 const serious=card.entries.e.filter(e=>severe.has(e.code)).reduce((a,e)=>a+Math.abs(card.taken.get(e)),0)/1000
 if(serious>=1||card.result.e<7000||card.result.a<7000)return
 const v={extended,bent,lift,high,body:card.result.body/1000,handling:card.result.app/1000,
  tempo:quantile(speed,.8),variation:quantile(speed,.9)-quantile(speed,.25),
  arm:quantile(arm,.75),steadiness:median(lean)||0,range:quantile(open,.88),
  knee:leg.length>=9?quantile(leg,.25):160,
  travel:quantile(technique,.65),accent:music.aligned/music.compared,
  artistic:card.result.a/1000,execution:card.result.e/1000+serious,
  simultaneous:count(frames,f=>f.tilt>62&&wrists(f).some(w=>w.dy<-.42),.6),
  inversion:frames.filter(f=>f.tilt>106).length/n,opening:frames.filter(f=>f.wide>124).length/n}
 for(const [i,t] of equipment.entries())v['kind'+i]=Number(t===d.type)
 if(!Object.values(v).every(Number.isFinite))return
 return {v,serious,n,from,to}
}

// Use a deliberately small set of shared predictors in each component.
const kind=equipment.map((_,i)=>'kind'+i)
export const columns={
 body:[...kind,'body','high','bent','extended','range','tempo'],
 app:[...kind,'handling','travel','simultaneous','lift','arm'],
 a:['accent','variation','arm','artistic','range'],
 e:['knee','steadiness','range','execution','accent']
}
export function inferPanel(features,card,fit=model){
 if(!features||!fit||!card?.has)return
 const values={}
 for(const [k,names] of Object.entries(columns)){
  const p=fit[k]
  const raw=names.reduce((y,name,j)=>y+p.weight[j]*clamp((features.v[name]-p.center[j])/p.scale[j],-2.8,2.8),p.intercept)
  if(!Number.isFinite(raw))return
  const isD=k==='body'||k==='app',unit=isD?100:50
  const points=Math.round(1000*(raw-(k==='e'?features.serious:0))/unit)*unit
  values[k]=isD?Math.max(card.result[k],points):clamp(points,0,card.result[k])
 }
 const {body,app,a,e}=values,d=body+app,p=card.result.p
 return {body,app,d,a,e,p,total:Math.max(0,d+a+e-p)}
}
export function estimatePanel(d,music,card){
 return inferPanel(describePanel(d,music,card),card)
}
export const trainingSummary=()=>model?.summary

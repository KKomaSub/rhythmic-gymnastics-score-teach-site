import {test} from 'node:test'
import assert from 'node:assert/strict'
import {airWindows,periodRun,ribbonFlights,validFlights,validOverhead,rollFlights} from './public/flight.mjs'
import {validLegs,movingTurns,contourBalances,supportedSpirals} from './public/ribbon.mjs'
import {rollSpirals,validRipples} from './public/coils.mjs'
import {ribbonLeaps,validAirLegs} from './public/leap.mjs'
import {rules} from './public/core.mjs'
import {difficultyBreakdown,scorecard} from './public/score.mjs'
import {replayMeasurements} from './public/analyze.mjs'

const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const pose=t=>({t,ratio:16/9,hips:{x:.5,y:.5},shoulders:{x:.52,y:.4},size:.1,conf:.65,tilt:15})
const sweep=(t,x=.53)=>({t,x,y:.54,hand:16,gap:.3,span:2.6,length:3,width:.13,height:.14,
 peak:4,rings:3,repeat:2})
const flight=make(31,i=>({t:1+i/20,x:182+i,a:174,b:198,horizon:160,n:120,sky:1,dx:9,
 top:64,bot:96,tx:190+i,width:[4,10,15,10][i%4],mass:[32,77,125,77][i%4],side:0,above:0}))
const data={w:1280,h:720,frames:[pose(.2)],fps:10,type:'리본',duration:5,flights:flight,
 ribbon:[.5,.7,2.65,2.89].map(t=>sweep(t))}

test('airborne contour requires coherent changes, a launch and a recovery',()=>{
 assert.equal(validFlights(flight,5,1280,720),true)
 assert.equal(airWindows(flight,480,270,true).length,1)
 assert.ok(periodRun(flight).rotations>=2)
 assert.equal(ribbonFlights(data,[]).length,1)
 assert.equal(ribbonFlights({...data,ribbon:data.ribbon.slice(0,2)},[]).length,0)
 assert.equal(ribbonFlights({...data,ribbon:data.ribbon.slice(2)},[]).length,0)
 assert.equal(ribbonFlights(data,[{code:'drop0',t:2.7}]).length,0)
 for(const change of [p=>({...p,width:7}),p=>({...p,mass:81}),p=>({...p,sky:5}),
   p=>({...p,bot:167,top:146}),p=>({...p,horizon:p.t<1.73?160:130})]){
  assert.equal(ribbonFlights({...data,flights:flight.map(change)},[]).length,0)
 }
})

test('replay rejects non-physical data and ignores any exported score',()=>{
 for(const [key,entry] of [['flights',{...flight[0],mass:Infinity}],['overhead',{t:2,x:.5,top:.9,bottom:.4}],
   ['raised',{t:.2,x:.5,y:.5,free:14,bands:{x:2}}],['ripples',{t:.2,full:-4}],
   ['airLegs',{t:.7,left:450,right:-50}]]){
  assert.throws(()=>replayMeasurements({...data,[key]:[entry]}),/JSON/)
 }
 assert.ok(!validFlights([...flight,flight[0]],6,1280,720))
 assert.ok(!validOverhead(Array(211).fill({}),5))
 const clean={...data,frames:make(35,i=>pose(i/10)),flights:[],ribbon:[]}
 const r=replayMeasurements({...clean,summary:{body:5000,app:5000,total:29800}})
 assert.deepEqual(r.events,replayMeasurements(clean).events)
})

test('a moving camera still needs alternating legs and shoulders and active ribbon',()=>{
 const raised=make(31,i=>{
  const v=Math.cos(i*Math.PI/5)
  return {t:1+i/20,x:.43+i*.001-v*.018,y:.5,size:.1,top:v*.36,base:0,strength:26,free:12}
 })
 const frames=raised.map(p=>({...pose(p.t),tilt:132,wide:166,thighVisible:true,
  shoulders:{x:.5+p.top*.09,y:.6}}))
 const trace=frames.map((f,i)=>({...sweep(f.t,.4+.006*i),f,size:f.size}))
 const go=(r=raised,f=frames,t=trace,e=[])=>movingTurns(r,f,t,e)
 assert.ok(validLegs(raised,5))
 assert.equal(go()[0]?.rotations,3)
 assert.equal(go(raised.map(p=>({...p,top:.3}))).length,0)
 assert.equal(go(raised,frames.map(p=>({...p,shoulders:{x:.55,y:.55}}))).length,0)
 assert.equal(go(raised,frames,[]).length,0)
 assert.equal(go(raised,frames,trace,[{code:'pencheTurn',t:1.5}]).length,0)
 assert.equal(go(raised,frames,trace,[{code:'fall',t:2.1}]).length,0)
})

test('body ledger includes R once and excludes repeated DB and invalid DA',()=>{
 const seq=[{code:'sideHold',t:1,start:.9,end:1.2},{code:'sideHold',t:4,start:3.9,end:4.3},
  {code:'daSpiral',t:1.1,start:1,end:1.2,dbAt:1},{code:'daSnake',t:4.15,start:4,end:4.2,dbAt:4},
  {code:'risk',t:7,start:6,end:8},{code:'daThrow',t:6.4,start:6.1,end:6.6}]
 const s=scorecard(seq)
 assert.deepEqual(difficultyBreakdown(s),{db:{count:1,value:600},risk:{count:1,value:200},da:{count:1,value:300}})
 assert.equal(s.result.d,1100)
 assert.equal(s.result.total,21100)
})

test('a brief split balance requires a stop, active apparatus and stable support',()=>{
 const frames=make(9,i=>({...pose(1+i/10),anchor:{x:.523,y:.745},tilt:i>1&&i<7?79:21,
  shoulders:{x:.57,y:.49},wide:165,thighVisible:true,facing:-.5}))
 const lifted=make(12,i=>({t:1.15+i/20,x:.5,y:.5,size:.1,free:13,top:-.11,base:.16,strength:29}))
 const trace=frames.map((f,i)=>({...sweep(f.t,.46+i*.012),f,size:.1}))
 const assess=(g=lifted,f=frames,p=trace)=>contourBalances(g,f,p,[]).map(e=>e.code)
 assert.deepEqual(assess(),['sideHold','brief'])
 assert.deepEqual(assess(lifted.map(p=>({...p,free:4}))),[])
 assert.deepEqual(assess(lifted.map((p,i)=>({...p,top:i%2?.21:-.21}))),[])
 assert.deepEqual(assess(lifted,frames.map(f=>({...f,anchor:undefined}))),[])
 assert.deepEqual(assess(lifted,frames,[]),[])
})

test('the support-side pattern requires a second criterion and the same working hand',()=>{
 const db={code:'sideHold',t:1.2,start:1,end:1.5}
 const bands=make(10,i=>({t:1+i/20,size:.1,x:.5,y:.5,bands:{x:.57,y:.54+i*.006,peak:4,repeat:3,rings:6,dir:1}}))
 const frames=make(9,i=>({...pose(.8+i/10),shoulders:{x:i<2?.51:.55,y:.44},
  profileSide:-1,tilt:i<2?15:80,wrists:[{id:16,x:.59,y:.55}]}))
 const trace=frames.map(f=>({...sweep(f.t,.58),f,size:.1,wrist:f.wrists[0]}))
 const run=(f=frames,t=trace)=>supportedSpirals(bands,f,t,[db])
 const da=run()
 assert.equal(da[0].dbAt,db.t)
 assert.equal(scorecard([db,...da]).result.app,300)
 assert.equal(scorecard(da).result.app,0)
 assert.equal(run(frames,trace.filter(a=>a.t>=1)).length,0)
 assert.equal(run(frames.map(p=>({...p,wrists:[{id:15,x:.59,y:.52}]}))).length,0)
 assert.equal(run(frames,trace.map(p=>({...p,wrist:{x:.4}}))).length,0)
})

test('a floor roll needs both a sustained moving coil and a completed inversion',()=>{
 const swings=make(14,i=>({t:1+i/20,size:.12,x:.52-i*.006,tip:.52-i*.006+(i<3?.04:i<9?0:-.04),
  ground:.7,base:.77,top:i<9?.49:.61,
  ...(i<9?{full:15,stripes:5,left:.53-i*.01,right:.64-i*.01,y:.7}:{full:0,stripes:0})}))
 const frames=make(15,i=>({...pose(.6+i/10),tilt:i>=5&&i<=8?90:21,hips:{x:.5,y:.77},
  shoulders:{x:.47,y:i>=5&&i<=8?.75:.66}}))
 assert.ok(validRipples(swings,3))
 const go=(g=swings,f=frames)=>rollSpirals(g,f,[])
 assert.equal(go().length,1)
 assert.equal(go(swings.map(p=>({...p,stripes:2}))).length,0)
 assert.equal(go(swings.map(p=>({...p,tip:p.x}))).length,0)
 assert.equal(go(swings,frames.filter(p=>p.t<1.4)).length,0)
 assert.equal(go(swings.map(p=>({...p,left:.55,right:.65}))).length,0)
})

test('an airborne split has matching rays on two frames, floor clearance and moving ribbon',()=>{
 const frames=[{...pose(1),anchor:{x:.49,y:.79},wide:92},
   {...pose(1.5),anchor:{x:.54,y:.79},hips:{x:.55,y:.51},wide:69}]
 const airLegs=make(2,i=>({t:(36+i)/30,x:.52,y:.43,left:12+i*3,right:-6,n:35,edges:24,ends:13,thick:25,gap:12,band:64}))
 const raw={frames,w:1280,h:720,ribbon:[sweep(.95,.4),sweep(1.51,.62)],airLegs}
 assert.ok(validAirLegs(airLegs,2))
 assert.equal(ribbonLeaps(raw,[]).length,1)
 assert.equal(ribbonLeaps({...raw,airLegs:airLegs.slice(0,1)},[]).length,0)
 assert.equal(ribbonLeaps({...raw,airLegs:airLegs.map(p=>({...p,gap:0}))},[]).length,0)
 assert.equal(ribbonLeaps({...raw,ribbon:[]},[]).length,0)
 assert.equal(ribbonLeaps(raw,[{code:'split',t:1.25}]).length,0)
})

test('an overhead exit must return, with two completed rolls, no steps and a controlled catch',()=>{
 const f=(t,tilt,hy=.56,dx=.035)=>({...pose(t),tilt,hips:{x:.5,y:hy},shoulders:{x:.5+dx,y:hy+(tilt>90?.1:-.1)}})
 const foot=p=>({...p,anchor:{x:.49,y:.84},contacts:[{x:.49,y:.84,id:27}]})
 const frames=[foot(f(.7,22)),f(.9,135),f(1,170),f(1.22,86,.56,-.04),
  foot(f(1.4,22,.56,-.02)),foot(f(1.6,35)),f(1.8,162,.64),f(2.1,15,.79),
  f(2.5,118,.7),f(2.85,19,.77),{...f(3.45,18),wrist:{x:.5,y:.1}}]
 const overhead=[1,1.05,1.15,1.3,3.5,3.6].map((t,i)=>({t,x:.5,top:.025,bottom:[.56,.74,.49,.32,.22,.32][i]}))
 const ripples=make(24,i=>({t:1.7+i/20,x:.5,tip:.44,base:.88,top:.63,size:.1,ground:.8}))
 const ribbon=[sweep(1),{...sweep(3.52),y:.19},sweep(3.9)]
 const raw={overhead,ripples,frames,ribbon}
 const result=rollFlights(raw,[])
 assert.equal(result.length,1)
 assert.equal(result[0].linkedRoll,true)
 assert.equal(scorecard(result).result.body,400)
 assert.equal(scorecard(result,undefined,{cycle:'2022'}).result.body,200)
 const changed=frames.map(p=>p.t===1.6?{...p,anchor:{x:.6,y:.81}}:p)
 assert.equal(scorecard(rollFlights({...raw,frames:changed},[])).result.body,200)
 assert.equal(rollFlights({...raw,frames:frames.filter(p=>p.t!==2.5)},[]).length,0)
 assert.equal(rollFlights({...raw,overhead:overhead.slice(0,4)},[]).length,0)
 assert.equal(rollFlights({...raw,ripples:[]},[]).length,0)
 assert.equal(rollFlights(raw,[{code:'step',t:2}]).length,0)
})

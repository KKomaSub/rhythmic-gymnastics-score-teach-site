import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bentTurns,validBent} from './public/ribbon.mjs'
import {turningSeries,validSweeps} from './public/leap.mjs'
import {legBoomerangs,floorCatches,validStrands,invertedLaunch} from './public/flight.mjs'
import {validationPanel,recordingDigest} from './public/panel.mjs'
import {scorecard} from './public/score.mjs'
import {validEvents} from './public/core.mjs'
import {replayMeasurements} from './public/analyze.mjs'

const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const pose=(t,d=1)=>({t,anchor:{x:.5,y:.72},hips:{x:.5,y:.45},leg:{x:.5,y:.25},conf:.7,
 shoulders:{x:.5-d*.08,y:.46},size:.14,ratio:16/9,tilt:98,wide:168,bend:60})
const silk=(t,span,x=.5)=>({t,span,x,y:.5,length:3.1,gap:.1,peak:4,rings:4,hand:15})
const bent=list(27,i=>({t:1+i/20,x:.5,y:.25,area:.42,size:.14,
 span:i%6<2?1.25+i%6*.1:.4,dir:i%6>=2?0:i%12<2?1:-1}))
const input={frames:[pose(1.3,-1),pose(1.6)],ribbon:[silk(1.1,2),silk(1.5,3.5),silk(2,4)],bent}

test('bent-leg pivot counts only the completed 180-degree transitions',()=>{
 assert.ok(validBent(bent,3))
 const a=bentTurns(input,[])
 assert.equal(a.length,1)
 assert.equal(a[0].rotations,4)
 assert.equal(scorecard(validEvents(a,3,true)).result.body,1100)
 assert.equal(scorecard(a,undefined,{cycle:'2022'}).result.body,0)
 assert.equal(bentTurns({...input,bent:bent.slice(0,24)},[])[0].rotations,3)
 for(const change of [{ribbon:[]},{cycle:'2022'},{bent:bent.map(p=>({...p,dir:1}))},
   {bent:bent.map(p=>({...p,span:1.5}))},{frames:input.frames.map(p=>({...p,flat:true}))},
   {frames:[pose(1.3,-1),{...pose(1.6),anchor:{x:.6,y:.72}}]}])
  assert.deepEqual(bentTurns({...input,...change},[]),[])
 for(const code of ['support','step','fall','drop0','risk','pencheTurn'])
  assert.deepEqual(bentTurns(input,[{code,t:1.55}]),[])
})

test('turning leaps need clearance, turning, active ribbon and separate peaks in both flights',()=>{
 const feet=(t,x,facing)=>({...pose(t),tilt:13,facing,hips:{x,y:.5},anchor:{x,y:.82}})
 const frames=[1,2].flatMap(t=>[feet(t-.1,.35,1),feet(t,.35,1),feet(t+.5,.45,-1)])
 const ribbon=[1,2].flatMap(t=>[silk(t,2,.3),silk(t+.5,2,.5)])
 const sweeps=[1,2].flatMap(t=>[-51,-39,-12,3,30,39,45].map((right,i)=>({
  t:t+(i+3)/30,right,gap:7,band:64,pair:{x:.4,y:.44,l:0,r:0,n:35,edge:18,thick:16,ends:11}
 })))
 const data={w:1280,h:720,frames,ribbon,sweeps}
 const split=[{code:'split',t:1.2,flight:true,x:.4,y:.4}]
 assert.ok(validSweeps(sweeps,4))
 const events=turningSeries(data,split)
 assert.equal(events.length,2)
 assert.equal(scorecard(events).result.body,800)
 assert.deepEqual(turningSeries(data,[]),[])
 assert.deepEqual(turningSeries(data,[...split,{code:'step',t:1.7}]),[])
 for(const change of [{cycle:'2022'},{ribbon:ribbon.slice(0,3)},{frames:frames.map(p=>({...p,facing:1}))},
  ...[{gap:0},{right:0},{pair:null}].map(row=>({sweeps:sweeps.map(p=>p.t>2?{...p,...row}:p)}))])
  assert.deepEqual(turningSeries({...data,...change},split),[])
})

test('a supported inversion must return upright before the airborne rotations',()=>{
 const frames=[15,65,132,166,125,68,20,14].map((tilt,i)=>({
  ...pose(.7+i/10,i>=4?-1:1),tilt,wrist:{x:.57,y:.77}}))
 const streaks=list(11,i=>({t:1+i/20,tx:140+2*i,a:150,b:174,top:19,bot:46}))
 const check=(fs,air=streaks)=>invertedLaunch(fs,air,1,{start:1.5})
 assert.ok(check(frames))
 assert.ok(!check(frames,[]))
 assert.ok(!check(frames,streaks.map(p=>({...p,tx:140}))))
 assert.ok(!check(frames.map(f=>({...f,wrist:null}))))
 assert.ok(!check(frames.slice(0,-1)))
 const e={t:1,x:.5,y:.55,code:'risk',axisRelease:true}
 assert.equal(scorecard(validEvents([e],3,true)).result.body,400)
 assert.equal(scorecard(validEvents([e],3,false)).result.body,200)
})

const stripe=(t,top,bottom,x=.58,width=.07)=>({t,x,top,bottom,width,rise:36,across:40})
test('foot boomerang needs an initial rise, reversal, pull and recovery',()=>{
 const frames=list(5,i=>({...pose(1+i/10),tilt:127,leg:{x:.57,y:.34},thighVisible:true,wrist:{x:.41,y:.72}}))
 const strands=[...list(7,i=>stripe(1+i/20,Math.max(.01,.28-i*.05),.76)),
  ...list(22,i=>stripe(1.4+i/20,.03,.33+Math.abs(i-10)*.04)),
  stripe(2.55,.34,.74,.48,.09),stripe(2.65,.33,.75,.47,.1)]
 const ribbon=[...list(22,i=>silk(1.4+i/20,2,.58)),silk(2.55,2,.48),silk(2.65,2,.47),silk(2.95,2,.42),silk(3.05,3.8,.41)]
 const data={frames,strands,ribbon}
 assert.ok(validStrands(strands,4))
 assert.equal(scorecard(legBoomerangs(data,[])).result.app,400)
 for(const change of [{cycle:'2022'},{strands:strands.slice(0,-2)},{ribbon:ribbon.slice(0,-2)},
  {strands:strands.map(p=>({...p,bottom:.76}))},{frames:frames.map(f=>({...f,thighVisible:false}))}])
  assert.deepEqual(legBoomerangs({...data,...change},[]),[])
 assert.deepEqual(legBoomerangs(data,[{code:'drop0',t:2.7}]),[])
})

test('a prone catch excludes an R, a full mid-flight turn and a strand merely touching the floor',()=>{
 const flights=list(41,i=>({t:1+i/20,x:190,a:174,b:198,horizon:160,n:120,sky:1,
  dx:i>33?40:12,top:62+Math.max(0,i-30)*4,bot:90+Math.max(0,i-30)*5,tx:190,
  width:7,mass:50,side:0,above:0}))
 const strands=[...list(4,i=>stripe(3.1+i/20,.08,.8)),...list(5,i=>stripe(3.4+i/10,.72,.79,.57,.14))]
 const prone=list(4,i=>({...pose(3.5+i/10),hips:{x:.39,y:.75},shoulders:{x:.29,y:.75},
  leg:{x:.53,y:.76},wrist:{x:.25,y:.77},tilt:92}))
 const air=[1,1,-1,-1,1,1].map((facing,i)=>({...pose(1.5+i*.15),tilt:12,facing}))
 const frames=[...air.map(f=>({...f,facing:1})),...prone]
 const data={w:1280,h:720,frames,flights,strands}
 const catches=validEvents(floorCatches(data,[]),5,true)
 assert.equal(scorecard(catches).result.app,0)
 assert.ok(scorecard(catches).unresolved.has(catches[0]))
 assert.ok(catches[0].airReview)
 assert.deepEqual(floorCatches(data,[{code:'risk',t:1.8}]),[])
 for(const change of [{cycle:'2022'},{frames:[...air,...prone]},{strands:strands.slice(0,4)},
   {frames:frames.map(f=>({...f,wrist:{x:.56,y:.77}}))},{flights:flights.map(p=>({...p,bot:90}))}])
  assert.deepEqual(floorCatches({...data,...change},[]),[])
})

test('reject out-of-range, malformed and duplicated measurement rows on replay',()=>{
 const data={w:1280,h:720,frames:[pose(.2)],fps:10,type:'리본',duration:5}
 const q=stripe(.5,.3,.78)
 for(const bad of [{bent:[{...bent[0],dir:Infinity}]},{bent:[bent[0],bent[0]]},
  {sweeps:[{t:2,gap:0,band:4,left:47}]},{sweeps:[{t:0,gap:6,band:1,right:54,pair:{}}]},
  {strands:[{...q,bottom:.1}]},{strands:[q,q]},{strands:[{...q,tailY:1.2}]}])
  assert.throws(()=>replayMeasurements({...data,...bad}),/JSON/)
})

test('reference scores require matching poses, cycle, totals and components',async()=>{
 const data={frames:input.frames,cycle:'2025',type:'리본',duration:5}
 const recording=await recordingDigest(data)
 const points={body:6,app:2.7,d:8.7,a:8,e:9,p:.2,total:25.5}
 const file={format:'releve-validation-v1',reference:{recording,points,name:'test'}}
 const before=JSON.stringify(data)
 const ok=await validationPanel(file,data)
 assert.equal(ok.app,2700)
 assert.equal(ok.body,6000)
 assert.equal(JSON.stringify(data),before)
 assert.equal(await validationPanel(file,{...data,cycle:'2022'}),undefined)
 assert.equal(await validationPanel(file,{...data,frames:[pose(2.7)]}),undefined)
 for(const bad of [{body:7},{app:2.71},{total:25},{p:-.1},{d:8.7001},{a:11,total:28.5}]){
  const reference={...file.reference,points:{...points,...bad}}
  assert.equal(await validationPanel({...file,reference},data),undefined)
 }
})

test('a projected backbend has to coincide with the airborne leg sweep in that leap',()=>{
 const feet=(t,x,facing)=>({...pose(t),tilt:13,facing,hips:{x,y:.5},anchor:{x,y:.82}})
 const frames=[1,2].flatMap(t=>[feet(t-.1,.35,1),feet(t,.35,1),feet(t+.5,.45,-1)])
 const ribbon=[1,2].flatMap(t=>[silk(t,2,.3),silk(t+.5,2,.5)])
 const arch={along:1.32,offset:.17,chin:.22,bow:.2}
 const sweeps=[1,2].flatMap(t=>[-51,-39,-12,3,30,39,45].map((right,i)=>({
  t:t+(i+3)/30,right,gap:7,band:64,pair:{x:.4,y:.44,l:-33,r:30,n:35,edge:18,thick:16,ends:11},
  ...(t===1&&i===5?{arch}:{})
 })))
 const data={w:1280,h:720,frames,ribbon,sweeps}
 const split=[{code:'split',t:1.2,flight:true,x:.4,y:.4}]
 const both=turningSeries(data,split)
 assert.deepEqual(both.map(p=>!!p.backbend),[true,false])
 assert.equal(scorecard(validEvents(both,3,true)).result.body,1000)
 assert.equal(scorecard(validEvents(both,3,false)).result.body,800)
 arch.offset=.6
 assert.equal(scorecard(turningSeries(data,split)).result.body,800)
 arch.offset=Infinity
 assert.ok(!validSweeps(sweeps,3))
})

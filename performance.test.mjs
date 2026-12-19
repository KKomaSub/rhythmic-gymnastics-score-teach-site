import test from 'node:test'
import assert from 'node:assert/strict'
import {sustainedHoop} from './public/analyze.mjs'
import {lightLevel,gapAccents,lateExecution,floorRolls,directionalAccents,contourBounces} from './public/performance.mjs'
import {balanceCoils,validCoils,validDistant,distantBoomerangs} from './public/coils.mjs'
import {clubRecoveries} from './public/apparatus-view.mjs'
import {scorecard} from './public/score.mjs'

const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const pose=t=>({t,ratio:1,size:.1,conf:.8,hips:{x:.45,y:.5},shoulders:{x:.55,y:.5},
 tilt:90,height:.9,wide:170,leg:{x:.55,y:.52,visibility:.8},anchor:{x:.45,y:.72,visibility:.85}})
const balance=()=>({code:'sideHold',start:.1,end:.7,t:.4})
const rings=()=>seq(60,i=>({t:i/8,x:.5+.1*Math.sin(i*.5),y:.61,bx:Math.sin(i*.5),by:.4,
 r:.08,size:.1,count:36,ratio:1.6,gap:.09}))

test('moving hoop stays visible when a second tracker follows the costume',()=>{
 const dots=seq(40,()=>({held:true,quality:28}))
 assert(sustainedHoop(rings(),dots))
 for(const change of [{bx:1},{x:.41},{gap:.5},{r:.016},{count:29}]){
  assert.equal(sustainedHoop(rings().map(p=>({...p,...change})),dots),false)
 }
 assert.equal(sustainedHoop(rings().slice(0,17),dots),false)
 assert.equal(sustainedHoop(rings(),Array(400).fill(dots[0])),false)
})
test('constant image geometry with synthetic time and scale changes remains a hoop',()=>{
 const q=rings().map(p=>({...p,t:p.t+1.7,x:.97-.75*p.x,bx:-p.bx,size:.75*p.size,r:.75*p.r}))
 assert(sustainedHoop(q))
})

const held=()=>seq(9,i=>{
 const f=pose(i/10)
 if(!i||i===8)return {...f,tilt:19,height:0,wide:35}
 return {...f,plant:{side:'왼쪽',angle:153,point:{x:.47,y:.61,visibility:.77}}}
})
test('support leg is assessed separately from duration with at most one charge per fault',()=>{
 const es=[balance()],d={frames:held()}
 lateExecution(d,es);lateExecution(d,es)
 assert.deepEqual(es.map(e=>e.code),['sideHold','brief','supportKnee'])
 assert.equal(scorecard(es).result.e,9600)
})
test('missing exit, cropped entrance, unstable leg and loss do not imply new charges',()=>{
 for(const frames of [held().slice(1),held().slice(0,-1)]){
  const es=[balance()];lateExecution({frames},es)
  assert(!es.some(e=>e.code==='brief'))
 }
 const poses=held();poses[4].plant.side='오른쪽'
 const es=[balance()];lateExecution({frames:poses},es)
 assert(!es.some(e=>e.code==='supportKnee'))
 for(const code of ['fall','support','drop0']){
  const es=[balance(),{code,t:.5}];lateExecution({frames:held()},es)
  assert.equal(es.length,2)
 }
 const old=[balance()];lateExecution({frames:held(),cycle:'2022'},old)
 assert.equal(old.length,1)
})
test('gap in both audio bands is different from a weak bass hit or silence',()=>{
 const marks=[1,2,3,4,5,6,7].map(t=>({t,on:t!==4,delta:t===4?.3:.02,conf:.8,
   strength:2.2,strong:true,x:.25,y:.45,label:'팔 올리기'}))
 const beats=[2,2.5,3,3.65,4.3,5,5.55,6].map(t=>({t,strength:.8}))
 const frames=seq(11,i=>pose(3.5+i/10))
 const d={marks,frames,beats,levels:Array(90).fill(-19),events:[]}
 assert.deepEqual(gapAccents(d).map(e=>e.t),[4])
 for(const p of [{claimed:[{t:4.3}]},{events:[{t:3.75,code:'drop0'}]},{levels:Array(90).fill(-60)},
  {beats:[]},{frames:frames.slice(5)},{beats:beats.map((b,i)=>i?b:{...b,low:{strength:.48,t:4.01}})}]){
  assert.equal(gapAccents({...d,...p}).length,0)
 }
})
test('lower wrist accent is stable across reflection and never assembled from opposite hands',()=>{
 const arm=seq(9,i=>({...pose(i/10),facing:.5,wrists:[{x:.47,y:.51,id:16,dx:1-.33*Math.abs(i-4),dy:0}]}))
 const hits=directionalAccents(arm,[])
 assert.equal(hits.length,1)
 assert.equal(hits[0].t,.4)
 assert.equal(directionalAccents(arm,hits).length,0)
 for(const [i,f] of arm.entries())if(i>4)f.wrists[0].id=15
 assert.equal(directionalAccents(arm,[]).length,0)
})

function roll(dir,shift){
 const frames=seq(9,i=>({...pose(i/10),proneView:true,height:.1,wide:9,anchor:null,
   hips:{x:.48+shift*i,y:.6},shoulders:{x:.48+.1*dir+shift*i,y:.6},
   wrists:[{x:.48+.2*dir+shift*i,y:.6}]}))
 const balls=frames.map((f,i)=>({t:f.t,x:f.hips.x+dir*.026*i,y:.57,r:.024,quality:21}))
 return {type:'볼',frames,balls}
}
test('prone two-segment roll follows the body even in a pan or flipped image',()=>{
 for(const dir of [1,-1])for(const shift of [0,.007,-.013]){
  const d=roll(dir,shift),es=[]
  floorRolls(d,es);floorRolls(d,es)
  assert.deepEqual(es.map(e=>e.code),['daRoll'])
  assert.equal(scorecard(es).result.app,300)
 }
})
test('no roll credit for a cut, moving camera alone, short path, or overlap with R',()=>{
 for(const tweak of [
  d=>d.balls.splice(4,3),d=>d.frames.forEach(f=>f.proneView=false),
  d=>d.balls.forEach((p,i)=>p.x=d.frames[i].hips.x),
  d=>d.balls.forEach(p=>p.both=true),d=>d.balls.pop(),d=>d.type='곤봉',
  d=>d.frames.forEach(f=>f.wrists=[]),d=>d.frames.forEach(f=>delete f.wide),d=>d.cycle='2022']){
  const d=roll(1,.012),es=[];tweak(d);floorRolls(d,es);assert.equal(es.length,0)
 }
 for(const code of ['risk','drop0','daCatch']){
  const es=[{code,t:.4}];floorRolls(roll(1,0),es);assert.equal(es.length,1)
 }
})

const coils=()=>({type:'리본',frames:seq(9,i=>({...pose(i/10),tilt:3,bend:55,
 shoulders:{x:.45,y:.4},wrist:{x:.389,y:.51},wristId:16})),
 coils:seq(9,i=>({t:i/10,x:.455+.006*i,y:.68,lines:9,bands:5,span:.076+.006*i}))})
const passe=()=>({code:'passe',start:0,end:.8,t:.4})
test('spiral needs repeated ridges, a supported passé and the same hand behind the body',()=>{
 const es=[passe()],d=coils()
 assert(validCoils(d.coils,3))
 balanceCoils(d,es);balanceCoils(d,es)
 assert.equal(es[1].code,'daSpiral')
 assert.equal(scorecard(es).result.app,300)
 for(const change of [d=>d.frames[3].wristId=15,d=>d.frames.forEach(f=>f.wrist.x=.53),
   d=>d.frames.forEach(f=>f.anchor=null),d=>d.coils.forEach(p=>p.span=.12),
   d=>d.coils.splice(3,3),d=>d.frames.forEach(f=>delete f.wristId),d=>d.type='후프']){
  const d=coils(),es=[passe()];change(d);balanceCoils(d,es);assert.equal(es.length,1)
 }
})
test('screen out duplicated, unordered and invalid ribbon observations',()=>{
 const d=coils()
 assert(!validCoils([...d.coils,d.coils.at(-1)],2))
 assert(!validCoils([{...d.coils[0],x:NaN}],2))
 const q={t:1,x:.4,y:.6,s:.06,legs:[{dir:1,angle:74,n:15}]}
 assert(validDistant([q],3))
 assert(!validDistant([q,q],3))
 assert(!validDistant([{...q,air:{top:.5,base:.21,far:.6,n:17}}],3))
 assert.equal(distantBoomerangs({...d,farRibbon:seq(70,i=>({...q,t:i/20}))},[]).length,0)
})

test('a visible bounce without a proved second criterion is pending, never a free 0.2',()=>{
 const frames=held().map(f=>({...f,wrist:{x:.49,y:.60}}))
 const disks=[.47,.54,.59,.66,.696,.654,.621,.595,.56,.544,.54].map((y,i)=>({t:.1+i*.05,x:.49,y,r:.024,q:34}))
 const d={type:'볼',frames,objectView:{disks}},es=[balance()]
 contourBounces(d,es);contourBounces(d,es)
 assert.deepEqual(es.map(e=>e.code),['sideHold','bounceReview'])
 assert.equal(scorecard(es).result.app,0)
 for(const g of [disks.slice(0,7),disks.map(p=>({...p,y:p.y-.18}))]){
  const other=[balance()];contourBounces({...d,objectView:{disks:g}},other)
  assert.equal(other.length,1)
 }
})
function clubs(){
 const angles=[.63,.30,-.28,-.5,-.14,.24,.1,-.1,0,0,0,0,0,0,0,0]
 const rods=angles.map((angle,i)=>({t:i/20,dx:Math.cos(angle),dy:Math.sin(angle),x:.55-.01*Math.min(i,6),y:.59,q:34,len:.085}))
 const frames=seq(12,i=>({...pose(i/10),anchor:null,tilt:i<8?85:25,
  wrist:i===8?{x:.49,y:.59}:{x:.28,y:.4}}))
 return {type:'곤봉',objectView:{rods},frames,apparatus:[{score:437,t:.22}]}
}
test('club recovery needs repeated rebound, rest, reach and lift without travel',()=>{
 const es=[];clubRecoveries(clubs(),es);clubRecoveries(clubs(),es)
 assert.deepEqual(es.map(e=>e.code),['drop0'])
 for(const tweak of [d=>d.objectView.rods.forEach(p=>{p.dx=1;p.dy=0}),
  d=>d.frames.splice(8),d=>d.frames[8].hips.x=.68,d=>d.apparatus=[],d=>d.type='볼']){
  const d=clubs(),es=[];tweak(d);clubRecoveries(d,es);assert.equal(es.length,0)
 }
})

test('overall light estimate is robust to isolated highlights',()=>{
 const image=new Uint8Array(100*100*4).fill(174)
 image[4*(100*5+5)+1]=255
 assert.equal(lightLevel(image,100,100),174)
 for(let j=1;j<image.length;j+=4)image[j]*=.9
 assert.equal(lightLevel(image,100,100),156)
})

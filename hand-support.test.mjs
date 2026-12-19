import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rotationSupports,reviewTiming} from './public/judging.mjs'
import {validEvents,observations,rules} from './public/core.mjs'
import {scorecard} from './public/score.mjs'
import {sceneLists,feedback,confirmations} from './public/review.mjs'
import {recordingDigest,validationPanel} from './public/panel.mjs'
import {compare} from './validate-scores.mjs'

const turn={code:'pencheTurn',t:1.5,start:1,end:2.2,x:.47,y:.54,rotations:2}
function samples(id=15){
 const side=id===15?'왼쪽':'오른쪽',dir=id===15?1:-1
 const x=.5+.023*dir,foot={id:27,x:.5,y:.73}
 return Array.from({length:23},(_,i)=>{
  const f={t:1+i/10,conf:.75,ratio:1.7,size:.1,hips:{x:.5,y:.55},shoulders:{x:.5+.07*dir*(i%9>4?1:-1),y:.57},
   tilt:103,wide:167,contacts:[{...foot}],wrists:[{x:x+.02*dir,y:.57,id}]}
  if(i===12||i===13){
   const hand={id,x,y:.72}
   Object.assign(f,{contacts:[hand],wrists:[hand],wrist:{...hand,visibility:.85},elbowAngle:110+i-12,wristSide:side})
  }else if(i>13)Object.assign(f,{wide:19,tilt:11,shoulders:{x:.5,y:.45}})
  return f
 })
}
for(const id of [15,16])test('stationary wrist at the end of a turn invalidates all rotations, including an earlier complete cycle '+id,()=>{
 const frames=samples(id),tracked=rotationSupports(frames,[turn])
 assert.equal(tracked.length,1)
 const [support]=validEvents(tracked,5,true)
 assert.equal(support.code,'support')
 assert.equal(support.side,id===15?'왼쪽':'오른쪽')
 assert.equal(support.t,turn.end)
 assert.equal(support.end,2.3)
 assert.ok(support.radius>0&&support.metric.includes('2프레임'))
 assert.equal(feedback(support).part,'손목과 손')
 const da={code:'daAxis',dbAt:turn.t,t:1.35,start:1.3,end:1.5}
 const slip={code:'slide',t:1.04},step={code:'step',t:1.75}
 const ledger=scorecard([turn,da,slip,step,support])
 assert.equal(ledger.result.e,9500)
 assert.equal(ledger.result.d,0)
 assert.equal(ledger.taken.size,1)
 assert.match(ledger.skipped.get(turn),/균형/)
 assert.ok(scorecard([turn,{...support,t:2.25}]).result.body>0)
 assert.equal(scorecard([turn,support,{...support,code:'fall'}]).result.e,9300)
 assert.equal(rotationSupports(frames,[turn,support]).length,0)
 const pending={...turn,code:'pencheSpin'}
 const review=list=>sceneLists(list,scorecard(list),e=>!!confirmations[e.code]).pending
 assert.deepEqual(review([pending,support,slip]),[])
 assert.equal(scorecard([pending,support,slip]).result.e,9500)
 assert.deepEqual(review([pending]),[pending])
})
test('floor transitions, a single contact, inversion, moving hand or continuing an illusion cannot prove a support',()=>{
 for(const change of [
  g=>g[12].contacts=[],g=>g[13].contacts=[],
  g=>g[13].contacts[0].x+=.04,
  g=>g[14].tilt=162,
  g=>g[14].hips.y+=.11,
  g=>g.forEach(f=>{if(f.t>2.3)f.tilt=90}),
  g=>g.forEach(f=>{if(f.t>2.3)f.contacts=[]}),
  g=>g.forEach(f=>{for(const c of f.contacts)if(c.id===15)c.y-=.05})
 ]){
  const g=samples()
  change(g)
  assert.deepEqual(rotationSupports(g,[turn]),[],String(change))
 }
 assert.deepEqual(rotationSupports(samples(),[{...turn,code:'cartwheel'}]),[])
 const resumed=samples()
 Object.assign(resumed[16],{tilt:97,wide:175})
 assert.deepEqual(rotationSupports(resumed,[{...turn,end:2.8}]),[])
})
test('an obstructed wrist, a missing downswing or a hand controlling the rim prompts review with no automatic penalty',()=>{
 const rim={t:2.2,hands:1,r:.075,x:.523,y:.645}
 for(const change of [g=>{delete g[12].elbowAngle},g=>g.forEach(a=>delete a.wrists),()=>[rim]]){
  const g=samples(),gear=change(g)||[]
  const [e]=rotationSupports(g,[turn],gear)
  assert.equal(e?.code,'handReview')
  assert.equal(scorecard([e,turn]).result.e,10000)
  assert.ok(observations[e.code]&&confirmations[e.code].every(([c])=>rules[c]))
 }
})
test('time shift and camera resizing preserve a support',()=>{
 for(const shift of [0,3.31,17,83.05]){
  const g=samples().map(f=>({...f,t:f.t+shift}))
  for(const f of g){
   const points=new Set([f.hips,f.shoulders,f.wrist,...f.wrists,...f.contacts].filter(Boolean))
   for(const p of points){p.x=p.x*.65+.05;p.y=p.y*.65+.1}
   f.size*=.65
  }
  const hits=rotationSupports(g,[{...turn,t:turn.t+shift,start:turn.start+shift,end:turn.end+shift}])
  assert.equal(hits.length,1)
  assert.equal(hits[0].code,'support')
  assert.equal(hits[0].t,turn.end+shift)
 }
})
test('timing uncertainties keep the scene for review, without silently aligning it or suppressing distinct misses',()=>{
 const e={code:'rhythm',t:3,action:'팔 올리기'},mark={t:3,nearestStrong:.32}
 const decide=(beats,m=mark,fps=10)=>reviewTiming(e,m,beats,fps).code
 assert.equal(decide([{t:2.93,strength:.33}]),'rhythmReview')
 assert.equal(decide([{t:2.68,strength:.7,low:{t:3.08,strength:.45}}]),'rhythmReview')
 assert.equal(decide([{t:2.68,strength:.7,low:{t:3.08,strength:.03}}]),'rhythm')
 assert.equal(decide([{t:2.8,strength:1}]),'rhythm')
 assert.equal(decide([{t:2.87,strength:.32}]),'rhythm')
 assert.equal(decide([]),'rhythm')
 const gap={...mark,nearestStrong:.17},hit=[{t:3.17,strength:1}]
 assert.equal(decide(hit,gap,10),'rhythmReview')
 assert.equal(decide(hit,gap,30),'rhythm')
 assert.equal(decide(hit,gap,1),'rhythmReview')
 assert.equal(decide(hit,{...mark,t:3.01,nearestStrong:.1}),'rhythm')
 assert.equal(e.code,'rhythm')
})
test('matching a total does not certify missing component scores',async()=>{
 const data={frames:samples(),duration:4,type:'후프'}
 const recording=await recordingDigest(data)
 const ref={scope:'total',name:'연습',points:{total:20.35},recording}
 const check=(patch={},record=data)=>validationPanel({format:'releve-validation-v1',reference:{...ref,...patch}},record)
 assert.deepEqual(await check(),{name:'연습',total:20350,totalOnly:true})
 for(const points of [{total:-1},{total:'20.35'},{total:20.3531},{total:20.35,body:0},{}])assert.equal(await check({points}),undefined)
 assert.equal(await check({scope:null}),undefined)
 assert.equal(await check({},{...data,type:'볼'}),undefined)
 const r=compare([{type:'후프',values:{body:1000,app:250,d:1250,a:9900,e:9200,p:0,total:20350}}],[ref.points])
 assert.equal(r.rows[0].totalMatch,true)
 assert.equal(r.rows[0].exact,null)
 assert.equal(r.rows[0].missing.length,6)
 assert.equal(r.allExact,false)
})

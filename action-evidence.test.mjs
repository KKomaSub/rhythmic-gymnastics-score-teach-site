import test from 'node:test'
import assert from 'node:assert/strict'
import {validEvents,reconcile,needsEvidence,rules} from './public/core.mjs'
import {scorecard,panelTotal} from './public/score.mjs'
import {sceneLists} from './public/review.mjs'
import {actionEvents,validActions,measureCrop,clubPairs} from './public/actions.mjs'
import {lateExecution} from './public/performance.mjs'
import {compare,checkIndependent,predict} from './validate-scores.mjs'
const at=(code,t=1,props={})=>({code,t,x:.5,y:.5,...props})
test('unresolved DA and R survive replay without displacing attempts or masking real events',()=>{
 for(const [code,n,key] of [['daHoop',15,'app'],['risk',4,'body']]){
  const real=Array.from({length:n},(_,i)=>at(code,i*3+4))
  for(const extra of [{airReview:true},{evidenceStatus:'unresolved'}]){
   const [q]=validEvents([at(code,1,extra)],100,true)
   assert.ok(needsEvidence(q))
   assert.equal(validEvents([q],100)[0].evidenceStatus,'unresolved')
   const card=scorecard([q,...real])
   assert.equal(card.entries[key].length,n)
   assert.equal(card.taken.has(q),false)
   assert.ok(card.taken.has(real.at(-1)))
   assert.deepEqual(sceneLists([q,...real],card,()=>false).pending,[q])
   assert.equal(reconcile([q,at(code)]).events.length,2)
   assert.equal(scorecard([q,at(code)]).entries[key].length,1)
   assert.equal(scorecard([{...q,manual:true}]).entries[key].length,1)
  }
 }
})
test('keep missing, pending, invalidated and credited apparatus scores distinct',()=>{
 const e=at('daCatch',3)
 assert.equal(scorecard([at('passe')]).detection.app,'undetected')
 const review=scorecard([{...e,airReview:true}])
 assert.equal(review.detection.app,'pending')
 assert.equal(review.has,false)
 assert.equal(review.result.total,0)
 assert.equal(scorecard([e,at('drop0',3)]).detection.app,'rejected')
 assert.equal(scorecard([e]).detection.app,'counted')
 assert.equal(scorecard([at('risk',3,{evidenceStatus:'unresolved'}),e]).entries.app.length,1)
})
test('a stored proof has a bounded schema and cannot import points or overrule air review',()=>{
 const evidence={base:'daRoll',criteria:['outsideVisualField','validDB'],baseVerified:true,trajectoryVerified:true,samples:7}
 const e=at('daRoll',1,{dbAt:1,evidenceStatus:'confirmed',evidence:{...evidence,points:9000}})
 assert.deepEqual(validEvents([e],3,true)[0].evidence,evidence)
 assert.equal(validEvents([e],3)[0].evidence,undefined)
 assert.equal(validEvents([{...e,airReview:true}],3,true)[0].evidenceStatus,'unresolved')
 for(const criteria of [['validDB','validDB'],['invented','validDB'],['validDB']]){
  assert.equal(validEvents([{...e,evidence:{...evidence,criteria}}],3,true)[0].evidence,undefined)
 }
})
test('pair assignment follows two coloured clubs across a crossing and rejects one or still spots',()=>{
 const seq=Array.from({length:7},(_,k)=>{
  const a=[-12+4*k,-16,94,8,222,24,20],b=[12-4*k,-25,86,8,213,35,19]
  return {x:.44,y:.45,t:k*.05,s:.1,ratio:1.6,spots:k%2?[b,a]:[a,b]}
 })
 const pairs=clubPairs(seq)
 assert.equal(pairs.length,1)
 assert.equal(pairs[0].at(-1).a[0],12)
 assert.equal(pairs[0].at(-1).b[0],-12)
 assert.equal(clubPairs(seq.map(p=>({...p,spots:p.spots.slice(0,1)}))).length,0)
 assert.equal(clubPairs(seq.map(p=>({...p,spots:seq[0].spots}))).length,0)
 assert.equal(clubPairs(seq.filter((_,i)=>i!==3&&i!==4)).length,0)
})
test('blank crops and empty poses cannot create points, coordinates have a fixed format',()=>{
 const img=new Uint8ClampedArray(144*144*4).fill(255)
 for(const type of ['후프','리본','볼','곤봉']){
  const p=measureCrop(img,{t:.25,x:.4,y:.6,s:.12},type)
  assert.ok(validActions([p],type,1))
  for(const props of [{score:5},{t:.23},{x:1.01},{evidenceStatus:'confirmed'}])
   assert.equal(validActions([{...p,...props}],type,1),false)
  assert.equal(validActions([p,p],type,1),false)
  assert.deepEqual(actionEvents({type,frames:[],actionView:[p]},[],rules),[])
 }
})
test('short upright hold needs visible entry, exit and fixed support, deducted once',()=>{
 const frames=Array.from({length:8},(_,i)=>({t:i/10,size:.1,ratio:1.5,conf:.8,hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},
  anchor:{x:.5,y:.7},tilt:12,wide:i===0||i===7?45:172,height:i===0||i===7?0:.85}))
 const run=frames=>{
  const events=[at('uprightFree',.3,{start:.1,end:.6})]
  lateExecution({frames},events);lateExecution({frames},events)
  return events.filter(e=>e.code==='brief').length
 }
 assert.equal(run(frames),1)
 assert.equal(run(frames.slice(1)),0)
 assert.equal(run(frames.slice(0,-1)),0)
 assert.equal(run(frames.map(f=>({...f,anchor:null}))),0)
})
test('validation reports missing predictions, zero contributions and offsetting mistakes',()=>{
 const truth={body:8,app:4,d:12,a:8,e:8,p:0,total:28}
 const values=panelTotal({body:8500,app:4300,a:7500,e:7700,p:0})
 const result=compare([{values},{values:null}],[truth,truth])
 assert.equal(result.complete,0)
 assert.equal(result.stats.total.exactRate,.5)
 assert.equal(result.stats.total.coverage,.5)
 assert.equal(result.stats.body.missing,1)
 assert.equal(result.stats.body.rmse,.5)
 assert.equal(result.stats.body.bias,.5)
 const d=compare([{values:{app:0},detection:{app:'undetected'}}],[{app:0}])
 assert.equal(d.stats.app.noDetection,1)
 assert.equal(d.stats.app.observedCoverage,0)
 assert.equal(d.stats.app.exactRate,0)
 assert.throws(()=>predict({}, {estimate:true}))
})
test('a declared holdout may not share athletes, competitions, performances or duplicate edits',()=>{
 const one={athleteId:'A',competitionId:'cup',routineId:'first'}
 const other={athleteId:'B',competitionId:'next',routineId:'second'}
 checkIndependent([one],[other])
 for(const k in other)assert.throws(()=>checkIndependent([{...one,[k]:' '+other[k].toUpperCase()+' '}],[other]))
 assert.throws(()=>checkIndependent([one,one],[other]))
 assert.throws(()=>checkIndependent([{}],[other]))
})
import {inspectTurns,splitAccents} from './public/sequence.mjs'
test('shoulder changes are reviewed, never a substitute for completed turns',()=>{
 const candidate=at('fouetteSpin',1.2,{start:0,end:2})
 const frames=Array.from({length:21},(_,k)=>({t:k*.1,size:.08,conf:.52,ratio:1.6,tilt:5,
  hips:{x:.5,y:.5},facing:k%6<3?.55:-.55,anchor:{x:.5,y:.67},swing:1,stretched:k%6===0,wide:93}))
 inspectTurns(frames,[candidate])
 assert.match(candidate.metric,/어깨 방향 복귀/)
 assert.equal(scorecard([candidate]).has,false)
 const clipped=at('fouetteSpin',1.2,{start:0,end:2})
 inspectTurns(frames.filter((_,i)=>i%6<3),[clipped])
 assert.equal(clipped.metric,undefined)
})
test('linked body accent requires both sides and cannot create a penalty without audio',()=>{
 const frames=Array.from({length:7},(_,k)=>({t:k*.1,size:.1,conf:.72,ratio:1.55,hips:{x:.5,y:.5},
  leg:{x:.62,y:.55,visibility:.85},wide:174-14*Math.abs(k-3),tilt:85-13*Math.abs(k-3)}))
 const peaks=splitAccents(frames)
 assert.equal(peaks.length,1)
 assert.equal(peaks[0].code,undefined)
 assert.deepEqual(splitAccents(frames,peaks),[])
 assert.deepEqual(splitAccents(frames.map(a=>({...a,tilt:80}))),[])
 assert.deepEqual(splitAccents(frames.slice(0,5)),[])
})
import {alignScenes,evaluateScenes} from './tools/scene-metrics.mjs'
test('scene metrics require actual labels and assign each detection at most once',()=>{
 const label=[{code:'daRoll',t:2,value:.3},{code:'daRoll',t:2.4,value:.3}]
 const pred=[{code:'daRoll',t:2.31,value:.3},{code:'daRoll',t:2.41,value:.2},
  {code:'daRoll',t:2.44,value:.3},{code:'daCatch',t:2.46,value:.3}]
 const r=alignScenes(label,pred)
 assert.deepEqual([r.tp,r.fp,r.fn,r.duplicates,r.amountN,r.amountOK],[2,2,0,1,2,1])
 assert.deepEqual(evaluateScenes([{}],()=>assert.fail()).panels,{})
 assert.equal(alignScenes(label.slice(0,1),pred.slice(0,1),.1).tp,0)
})

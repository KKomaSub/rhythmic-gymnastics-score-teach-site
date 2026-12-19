import test from 'node:test'
import assert from 'node:assert/strict'
import {crossSection,validCross,formErrors,shoulderCycles,kineticEvents} from './public/kinematics.mjs'
import {traverse,validActions,measureCrop,linkedActions} from './public/actions.mjs'
import {accentIsolation} from './public/judging.mjs'
import {rules,rotationRule,validEvents} from './public/core.mjs'
import {scorecard} from './public/score.mjs'

const pt={x:.5,y:.5}
const pose=t=>({t,hips:pt,shoulders:{x:.6,y:.51},size:.1,ratio:1,conf:.72,tilt:96,
 height:1,wide:175,anchor:{x:.5,y:.7},facing:.5})
const crop=t=>({t,...pt,s:.1,cross:[150,4,0,153,0,0,0,0,0,135,4,0,10,90]})
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i/10))
const db={...pt,t:.4,start:0,end:.8,code:'sideHold'}
test('cross sections preserve blank frames and reject malformed observations in every apparatus',()=>{
 const blank=new Uint8ClampedArray(144*144*4)
 assert.ok(validCross(crossSection(blank)))
 assert.equal(crossSection(blank).some(Boolean),false)
 for(const type of ['후프','곤봉','볼','리본']){
  const q=measureCrop(blank,crop(0),type)
  assert.ok(validActions([q],type,1))
  for(const value of [[1],null,true,[999,...q.cross.slice(1)],q.cross.map((x,j)=>j===1?3:x)]){
   assert.equal(validActions([{...q,cross:value}],type,1),false)
  }
  const {cross,...old}=q
  assert.ok(validActions([old],type,1))
  assert.equal(validActions([1],type,1),false)
  const m={type,frames:series(6,pose),actionView:[old]}
  assert.deepEqual(kineticEvents(m,[],rules),[])
  assert.deepEqual(linkedActions(m,[],rules),[])
 }
})
test('one supported tilt is counted once, independent of extra pose samples',()=>{
 const d={frames:series(9,pose),actionView:series(9,crop)}
 const errors=formErrors(d,[db])
 assert.equal(errors.filter(p=>p.code==='torsoSmall').length,1)
 assert.equal(errors.filter(p=>p.code==='balanceSmall').length,1)
 assert.deepEqual(formErrors(d,[db,...errors]),[])
 assert.deepEqual(formErrors(d,[db,{t:.3,code:'support'}]),[])
 assert.deepEqual(formErrors({...d,cycle:'2022'},[db]),[])
 assert.deepEqual(formErrors({...d,frames:d.frames.map(p=>({...p,anchor:undefined}))},[db]),[])
 assert.deepEqual(formErrors({...d,actionView:[crop(.2),crop(.3)]},[db]),[])
 assert.deepEqual(formErrors({...d,frames:d.frames.map(f=>({...f,wide:180,tilt:90}))},[db]),[])
})
test('an extended leg must agree across thigh, ankle and silhouette before a fouetté fault',()=>{
 const db={code:'fouettePasse',...pt,t:.5,start:0,end:1,rotations:2}
 const frames=series(11,t=>({...pose(t),tilt:4,wide:84,leg:{x:.6,y:.51},swing:1,elevation:-6}))
 const d={frames,actionView:series(11,crop)}
 assert.deepEqual(formErrors(d,[db]).map(e=>e.code),['legLow'])
 assert.deepEqual(formErrors(d,[db,{code:'legLower',t:.53}]),[])
 for(const elevation of [undefined,16,-44]){
  assert.deepEqual(formErrors({...d,frames:frames.map(f=>({...f,elevation}))},[db]),[])
 }
})
test('a cut, a single shoulder reversal, or an unobserved stance cannot complete a turn',()=>{
 const g=series(9,t=>({...pose(t),tilt:0,facing:t<.3||t>.5?.6:-.6}))
 assert.equal(shoulderCycles(g).length,1)
 assert.deepEqual(shoulderCycles(g.slice(0,6)),[])
 assert.deepEqual(shoulderCycles(g.map(p=>({...p,anchor:undefined}))),[])
 assert.deepEqual(shoulderCycles(g.map(p=>({...p,t:p.t<.4?p.t:p.t+1}))),[])
 assert.deepEqual(traverse(g),[])
})
test('rotation units differ between assisted horizontal and upright forms and older cycles',()=>{
 for(const [code,n,value] of [['sideSplitTurn',1,4],['sideSplitTurn',3,8],['splitPivotHeld',2,5],['splitPivotFree',3,9],['pencheTurn',3,7]]){
  assert.equal(rotationRule({code,rotations:n})[2],value)
 }
 assert.equal(rotationRule({code:'sideSplitTurn',rotations:3},undefined,'2022')[2],0)
})
test('a musical subdivision, a camera discontinuity or a technical fault blocks an isolated charge',()=>{
 const h={...pt,t:5,conf:.73,label:'팔 올리기',strength:2}
 const args={marks:[{...h,t:3,on:true,nearest:.05},{...h,t:4,on:true,nearest:.05},h,{...h,t:6,on:true,nearest:.05}],
  beats:series(20,t=>({t:1.25+5*t,strength:2})),levels:Array(100).fill(-21),fps:10,frames:series(80,pose)}
 assert.equal(accentIsolation(args).length,1)
 assert.deepEqual(accentIsolation({...args,beats:[...args.beats,{t:5,low:{t:5,strength:.6}}]}),[])
 assert.deepEqual(accentIsolation({...args,claimed:[{code:'rhythm',t:5.5}]}),[])
 assert.deepEqual(accentIsolation({...args,events:[{code:'drop0',t:5}]}),[])
 assert.deepEqual(accentIsolation({...args,frames:args.frames.filter(f=>f.t!==5)}),[])
})
test('a partially seen base is reviewable without taking a DB slot or generating DA',()=>{
 for(const code of ['daSnake','daClub','daCatchRebound','daRoll']){
  const [e]=validEvents([{code,...pt,t:.4,start:.2,end:.6,dbAt:.4,evidenceStatus:'unresolved'}],3,true)
  const confirmed={...e,code:'daRoll',evidenceStatus:'confirmed'}
  const c=scorecard([e,db,confirmed])
  assert.ok(c.unresolved.has(e))
  assert.equal(c.result.app,300)
  assert.equal(c.entries.app.length,1)
  assert.equal(scorecard([db,e]).result.app,0)
 }
})

import {trackWindows} from './public/score.mjs'
test('apparatus coverage counts distinct observations, empty gaps and full bins only',()=>{
 const points=[0,.1,.3,.51,.51,2.51,2.61,4.2].map(t=>({t}))
 for(const type of ['볼','곤봉','리본','후프']){
  const key=type==='볼'?'balls':type==='리본'?'ribbon':'apparatus'
  const m={type,[key]:points,duration:4.4}
  assert.deepEqual(trackWindows(m,0,4),{n:8,observed:2,gaps:[{start:1,end:2.5,seconds:1.5}]})
  assert.equal(trackWindows(m,.5,2.8).observed,0)
  assert.equal(trackWindows(m,1,1.4),undefined)
 }
 assert.equal(trackWindows(),undefined)
})

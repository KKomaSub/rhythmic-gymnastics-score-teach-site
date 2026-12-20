import test from 'node:test'
import assert from 'node:assert/strict'
import {actionRepairPlan,needsActionUpdate} from './public/analyze.mjs'
import {actionWindows} from './public/actions.mjs'

const frames=Array.from({length:12},(_,j)=>({t:j/10,size:.1,conf:.9,
 hips:{x:.42+j*.003,y:.5},ratio:1.6}))
function routine(type='곤봉'){
 const duration=1.2
 const plan=actionWindows(frames,type,duration)
 const actionView=plan.map(p=>({...p,profile:[],column:[],calf:[],bands:Array(12).fill(0),jersey:[7,3],rim:[],upper:[],reflect:[],braced:[]}))
 return {duration,frames,plan,actionView,type}
}
test('a missing middle timestamp is recovered without recalculating adjacent measurements',()=>{
 for(const type of ['곤봉','볼','리본','후프']){
  const m=routine(type)
  assert.ok(m.plan.length>=12)
  assert.equal(needsActionUpdate(m,type),false)
  m.actionView.splice(7,1)
  assert.ok(needsActionUpdate(m,type))
  const {plan,kept}=actionRepairPlan(m.plan,m.actionView,type)
  assert.deepEqual(plan,[m.plan[7]])
  assert.equal(kept.length,m.plan.length-1)
  assert.ok(kept.every((q,j)=>q===m.actionView[j]))
 }
})
test('mixed measurement versions reload only missing fields or displaced crops',()=>{
 const m=routine('볼')
 delete m.actionView[1].jersey
 assert.equal(needsActionUpdate(m,'볼'),false)
 delete m.actionView[4].braced
 delete m.actionView[8].calf
 m.actionView[12].x+=.01
 assert.ok(needsActionUpdate(m,'볼'))
 assert.deepEqual(actionRepairPlan(m.plan,m.actionView,'볼').plan,[m.plan[4],m.plan[8],m.plan[12]])
 assert.equal(needsActionUpdate({...m,cycle:'2022'},'볼'),false)
})
test('a complete remeasurement is scheduled for a stream with no usable crop metadata',()=>{
 const m=routine()
 for(const p of m.actionView)delete p.jersey
 assert.equal(needsActionUpdate(m,m.type),true)
 for(const views of [m.actionView,[],undefined]){
  const {plan,kept}=actionRepairPlan(m.plan,views,m.type)
  assert.deepEqual(plan,m.plan)
  assert.equal(kept.length,0)
 }
})
test('reload leg bands only for the older crops',()=>{
 const m=routine('곤봉')
 delete m.actionView[5].bands
 assert.ok(needsActionUpdate(m,m.type))
 assert.deepEqual(actionRepairPlan(m.plan,m.actionView,m.type).plan,[m.plan[5]])
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crossesSupport,validLegViews,legView} from './public/flight.mjs'
import {validEvents,rotationRule} from './public/core.mjs'

function views(at,sign){
 const base={y:.53,x:.51,anchor:.50,foot:.05,reach:.115,bias:0,swing:.02,width:.095,torso:14,cloth:65,neck:26}
 const one={foot:.023,reach:.024}
 const front={...one,width:.028,neck:61,torso:6,cloth:88}
 const rear={neck:84,torso:40,cloth:48}
 const profile=[{},{},{},{...one,bias:sign*.18},front,front,front,
  {...one,swing:-sign*.12,width:.153},rear,rear,rear,rear]
 return profile.map((p,i)=>({...base,...p,t:at+i*.05}))
}
test('a second broad stance alone is not a new revolution',()=>{
 for(const t of [0,22.23,73.1])for(const s of [1,-1]){
  const rows=views(t,s),grip={t:t+.56,x:.5}
  assert.ok(validLegViews(rows,t+1))
  assert.ok(crossesSupport(rows,grip,1.7))
  assert.ok(!crossesSupport(rows,{...grip,t:t+.32},1.7))
  assert.ok(!crossesSupport(rows,{...grip,x:.8},1.7))
  for(const change of [{bias:0},{swing:s*.20},{reach:.14},{neck:36},{torso:39},{cloth:45}]){
   assert.ok(!crossesSupport(rows.map(p=>({...p,...change})),grip,1.7))
  }
  assert.ok(!crossesSupport(rows.filter((p,i)=>i<4||i>6),grip,1.7))
  assert.ok(!validLegViews([...rows,rows.at(-1)],t+1))
  assert.ok(!validLegViews([{...rows[0],torso:101}],t+1))
 }
 const buf=new Uint8Array(320*180*4)
 for(const v of [0,177,255])assert.equal(legView(buf.fill(v),320,180,3),undefined)
})
test('late extra turn requires a prior cross-axis release and leg catch',()=>{
 const e={code:'risk',t:3,x:.44,y:.6,start:2,end:4,axisRelease:true,legCatch:true,footRelease:true,closeTurn:true}
 const score=(changes,local=true,cycle)=>rotationRule(validEvents([{...e,...changes}],6,local)[0],undefined,cycle)[2]
 assert.equal(score({}),8)
 assert.equal(score({closeTurn:false}),7)
 assert.equal(score({legCatch:false}),6)
 assert.equal(score({axisRelease:false}),3)
 assert.equal(score({},false),2)
 assert.equal(score({},true,'2022'),2)
})

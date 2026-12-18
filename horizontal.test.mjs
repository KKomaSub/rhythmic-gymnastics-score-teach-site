import assert from 'node:assert/strict'
import {test} from 'node:test'
import {refineHorizontal} from './public/ribbon.mjs'
const spin={code:'fouettePair',start:1,end:5,t:3,rotations:5}
const sequence=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function data(degrees){
 const supports=sequence(81,i=>({t:1+i*.05,extent:.88*Math.cos(i*Math.PI/8),leg:.32,sole:.135,floor:.84,x:.48,y:.46}))
 const frames=sequence(degrees.length,i=>{
  const swing=i%2===0?1:-1,dev=degrees[i]
  return {t:2.6+i*.4,hips:{x:.48,y:.46},leg:{x:.48+swing*.09,y:.46+.16*Math.tan(dev*Math.PI/180),visibility:.83},
   ratio:16/9,anchor:{x:.48,y:.80,visibility:.78},supportSide:'왼쪽',stretched:true,reliable:true,thighVisible:true,
   tilt:7,conf:.67,swing,bend:172,supportAngle:172,elevation:-dev,extension:90-dev,wide:89-dev}
 })
 return {frames,supports,type:'리본'}
}
function result(d,other=[]){
 const rows=[spin,...other]
 refineHorizontal(d,rows)
 refineHorizontal(d,rows)
 return rows.slice(other.length+1).map(e=>e.code)
}
test('straight-leg fouetté counts one confirmed dip per DB using both sides',()=>{
 assert.deepEqual(result(data([7,8,6,9])),['legLow'])
 assert.deepEqual(result(data([11,13,14,12])),['legLower'])
 assert.deepEqual(result(data([15,16,8,8])),['legLow'])
 assert.deepEqual(result(data([8,8,8,9]),[{code:'legLower',t:2.3}]),[])
 assert.deepEqual(result(data([8,8,8,9]),[{code:'drop0',t:3}]),[])
 assert.deepEqual(result(data([8,8,8,9]),[{code:'legLow',t:6}]),['legLow'])
})
test('ignores first revolution, jitter, one-sided or isolated dips and conflicting limb geometry',()=>{
 assert.deepEqual(result(data([0,1,2,3,18])),[])
 assert.deepEqual(result(data([8,-8,8,-8,8,-8])),[])
 const first=data([8,8,8,8]); first.frames[0].t=1
 assert.deepEqual(result(first),[])
 for(const change of [{bend:145},{reliable:false},{elevation:-3},{extension:90},{wide:92},{swing:-1},{supportSide:'오른쪽'}]){
  const d=data([7,8,6,9]);Object.assign(d.frames[0],change)
  assert.deepEqual(result(d),[])
 }
})
test('requires adjacent silhouettes and sustained narrow support; excludes other cycles/apparatus',()=>{
 const d=data([8,8,8,8])
 for(const change of [{extent:.2},{extent:-.9},{sole:.31},{floor:.74},{x:.7}]){
  const q=data([8,8,8,8]);Object.assign(q.supports[33],change)
  assert.deepEqual(result(q),[])
 }
 for(const change of [{cycle:'2022'},{type:'후프'},{supports:[]},{frames:[]}])assert.deepEqual(result({...d,...change}),[])
})

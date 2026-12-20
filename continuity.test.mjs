import test from 'node:test'
import assert from 'node:assert/strict'
import {measureCrop,validActions} from './public/actions.mjs'
import {needsActionUpdate} from './public/analyze.mjs'
import {openAccents,repeatedOpenings} from './public/performance.mjs'
import {jersey,viewCycles,validJersey,runningConflict,recoveredCycles} from './public/air-turns.mjs'
import {armRays,reboundArcs,dorsalRebounds,flightBalance} from './public/return-arc.mjs'
import {validColumn} from './public/columns.mjs'
import {validRimGeometry} from './public/continuity.mjs'

const image=new Uint8ClampedArray(144*144*4).fill(255)
const pos={t:1,x:.5,y:.45,s:.08}
test('all four crop types reload and older crops request additional observations only when appropriate',()=>{
 for(const type of ['볼','곤봉','리본','후프']){
  const p=measureCrop(image,pos,type)
  assert.ok(validActions([p],type,2),type)
  assert.equal(needsActionUpdate({actionView:[p]},type),false)
  assert.ok(validColumn(p.column))
  if(type==='후프'){
   assert.ok(validRimGeometry(p.rim))
   const bad=structuredClone(p)
   bad.rim[2][0]=[45,4]
   assert.equal(validActions([bad],type,2),false)
  }
  const bad=structuredClone(p)
  bad.column[0]=Infinity
  assert.equal(validActions([bad],type,2),false)
  delete p.column
  delete p.rim
  delete p.jersey
  assert.ok(validActions([p],type,2))
  assert.ok(needsActionUpdate({actionView:[p]},type))
  assert.equal(needsActionUpdate({cycle:'2022',actionView:[p]},type),false)
 }
})
test('reject dangling or repeated arm-ray indices and cross-apparatus descriptors',()=>{
 const p={...pos,disks:[[0,-24,5,66,255,45,20]],glints:[]}
 const q=[0,-16,-35,10,18,-32,10]
 assert.ok(validActions([{...p,arms:[q]}],'볼',5))
 for(const arms of [[q,q],[[1,...q.slice(1)]],[[0,0,-80,6,8,-9,7]]])
  assert.equal(validActions([{...p,arms}],'볼',5),false)
 assert.deepEqual(armRays(image,p.disks),[])
 const h=measureCrop(image,pos,'후프')
 assert.equal(validActions([{...h,jersey:jersey(image)}],'후프',5),false)
 assert.equal(validJersey([1,2,3]),false)
 assert.equal(jersey(new Uint8Array(image.length)),undefined)
})
const turn=Array.from({length:17},(_,i)=>{
 const x=50*Math.cos(Math.PI*i/4),y=45*Math.sin(Math.PI*i/4)
 return {t:i*.05,jersey:[135+x,y,0,135+y,0,x,135+x,y,0].map(Math.round)}
})
test('full and opposing views must recur without a cut for two complete cycles',()=>{
 assert.equal(viewCycles(turn)?.step,8)
 assert.equal(viewCycles(turn.slice(0,12)),undefined)
 assert.equal(viewCycles(turn.map(p=>({...p,jersey:turn[0].jersey}))),undefined)
 assert.equal(viewCycles(turn.filter((_,i)=>i!==8)),undefined)
 assert.equal(viewCycles(turn.map((q,i)=>i===6?{...q,jersey:null}:q)),undefined)
 const part=Array.from({length:14},()=>({reach:.75,tilt:8,wide:60}))
 const rows=Array.from({length:28},(_,j)=>({t:j*.05,jersey:turn[0].jersey}))
 assert.ok(runningConflict(part,rows))
 assert.equal(runningConflict(part,[]),false)
 assert.deepEqual(recoveredCycles({type:'볼',cycle:'2022'},[],[],{}),[])
})
test('neither a pose nor a single apparatus observation completes a compound difficulty',()=>{
 const d={type:'볼',frames:[],balls:[],objectView:{disks:[]}}
 assert.deepEqual(dorsalRebounds(d,[],[],[]),[])
 assert.deepEqual(reboundArcs(d,[],[],()=>true,[]),[])
 assert.deepEqual(flightBalance(d,[],[],[],{}),[])
 assert.deepEqual(openAccents({fps:8,marks:[{label:'다리 벌리기'}]}),[])
 assert.deepEqual(repeatedOpenings({actionView:[pos],frames:[]},[{code:'fouettePair',rotations:2}]),[])
})
test('edge-on rim centre can extend beyond its scan origin on a diagonal',()=>{
 const p=measureCrop(image,pos,'후프')
 // Up to 24 row steps with an initial offset of 39, slope 0.7.
 for(const x of [-56,56,57]){
  p.rim[1]=[x,-67,Math.sign(x)*7,10,2]
  assert.equal(validActions([p],'후프',3),Math.abs(x)<=56)
 }
})
import {kickProjections,validKicks} from './public/flight.mjs'
test('duplicate ribbon timestamps contribute one whole observation, even on a second projection pass',()=>{
 const a={t:1,at:1,deg:3,tip:16,bands:[{band:1,n:0,high:8}]}
 const b={...a,tip:22,deg:-18,bands:[{band:2,n:0,high:23}]}
 for(const list of [[a,b],[b,a]]){
  const saved=kickProjections(list,[])
  assert.deepEqual(saved,[b])
  assert.ok(validKicks(saved,2))
  assert.deepEqual(kickProjections(saved,[]),saved)
  assert.equal(validKicks(list,2),false)
 }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {refineDA,validRotationPatterns,rotationPattern} from './public/ribbon.mjs'
const waveFixture=down=>{
 const code=down?'pencheTurn':'fouettePair'
 const event={code,start:.5,end:2.7,t:1.2,x:.5,y:.5,rotations:3}
 const frames=[{ratio:1.6}],rotationPatterns=[],ribbon=[],supports=[],raised=[]
 for(let i=0;i<26;i++){
  const t=1+i/20
  const sign=Math.floor(i/7)%2?1:-1
  const crest=i%4===2
  rotationPatterns.push({t,x:.5,y:.51,size:.15,down,span:1.5,fold:.75,
    strong:crest?.3:.035,dense:1.1,left:sign===1?2.1:.8,right:sign===1?.91:2.3,outer:1.1*sign,
    hands:[{x:-sign*.37,y:down?.07:-1.75}]})
  raised.push({t,x:.5,y:.52,top:sign*.36,free:14,strength:21})
  supports.push({t,x:.5,y:.51,extent:sign*.85})
  if(i%2===0)ribbon.push({t,x:.5+sign*.11,y:.47,gap:.23,span:2.6,peak:4,repeat:3,rings:4})
 }
 return {data:{frames,rotationPatterns,ribbon,supports,raised},event}
}
test('moving ribbon folds require a linked pivot and an alternating rear hand throughout the sequence',()=>{
 for(const down of [false,true]){
  const {data,event}=waveFixture(down)
  const compute=(patch={},events=[event])=>{
   const d={...data,...patch}
   refineDA(d,events)
   refineDA(d,events)
   return events.filter(e=>e.code==='daSnake')
  }
  const placed=compute()
  assert.equal(placed.length,1)
  assert.equal(placed[0].dbAt,event.t)
  assert.ok(placed[0].start>=event.start&&placed[0].end<=event.end)
  assert.deepEqual(compute({},[]),[])
  assert.deepEqual(compute({cycle:'2022'}),[])
  assert.deepEqual(compute({ribbon:[]}),[])
  assert.deepEqual(compute({raised:[],supports:[]}),[])
  for(const code of ['drop0','step','risk','daSpiral','daCatch'])
   assert.deepEqual(compute({},[event,{code,t:1.45}]),[])
  for(const mutate of [
   q=>({...q,hands:[]}),
   q=>({...q,hands:q.hands.map(p=>({...p,x:-p.x}))}),
   q=>({...q,strong:.4}),
   q=>({...q,outer:0}),
   q=>({...q,right:0}),
   (q,i)=>i%8<4?{...q,left:1.61,right:.76}:{...q,left:.86,right:3.21},
   q=>({...q,down:!down})
  ])assert.deepEqual(compute({rotationPatterns:data.rotationPatterns.map(mutate)}),[])
  assert.deepEqual(compute({rotationPatterns:data.rotationPatterns.slice(0,14)}),[])
 }
})
test('rotation patterns reject bad geometry, missing pose and duplicate rows',()=>{
 const {data}=waveFixture(true),rows=data.rotationPatterns
 assert.ok(validRotationPatterns(rows,4))
 assert.ok(!validRotationPatterns([...rows,...rows],4))
 assert.ok(!validRotationPatterns(rows,.5))
 for(const patch of [{strong:1.6},{size:NaN},{hands:[{x:0,y:NaN}]},{left:Infinity},{outer:-5}]){
  assert.ok(!validRotationPatterns([{...rows[0],...patch}],3))
 }
 const w=320,h=180,buf=new Uint8Array(w*h*4)
 assert.equal(rotationPattern(buf,w,h,1,[]),undefined)
 const f={tilt:127,size:.14,hips:{x:.48,y:.56},conf:.54}
 assert.equal(rotationPattern(buf,w,h,1,[{...f,t:.9},{...f,t:1}]),undefined)
})

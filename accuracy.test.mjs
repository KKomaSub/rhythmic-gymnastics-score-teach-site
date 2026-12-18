import assert from 'node:assert/strict'
import {test} from 'node:test'
import {discrepancies,panelTotal} from './public/score.mjs'
import {compare} from './validate-scores.mjs'
import {ribbonAccents,kickProjections} from './public/flight.mjs'
import {attacks,phraseMarks,phrasingFaults,heldFloorFinish} from './public/judging.mjs'
import {validEvents,rotationRule} from './public/core.mjs'
test('equal total can mask differences in both difficulty and artistic deductions',()=>{
 const values=panelTotal({body:6300,app:3400,a:8200,e:8100,p:0})
 const ref=panelTotal({body:6500,app:3500,a:8000,e:8050,p:50})
 assert.equal(ref.total,values.total)
 const r=compare([{values}],[Object.fromEntries(Object.entries(ref).map(([k,v])=>[k,v/1000]))]).rows[0]
 assert.equal(r.exact,false)
 assert.deepEqual(r.mismatch,{excess:.3,shortfall:.3,cancelled:.3,absolute:.6,indivisible:['e']})
 assert.equal(discrepancies(values,{total:values.total}),undefined)
 assert.equal(discrepancies(values,values).absolute,0)
})
test('an extra catch rotation requires an independently resolved preceding turn',()=>{
 const e={code:'risk',x:.31,y:.47,t:2,extraTurn:true,catchTurn:true}
 const points=(override={},local=true)=>rotationRule(validEvents([{...e,...override}],4,local)[0])[2]
 assert.equal(points(),4)
 assert.equal(points({},false),2)
 assert.equal(points({extraTurn:false}),2)
 assert.equal(points({legCatch:true}),3)
 assert.equal(rotationRule(e,undefined,'2022')[2],2)
})
test('measured ribbon apex replaces a nearby acceleration without aligning it to a beat',()=>{
 const db={code:'turningSplit',t:2.1,x:.5,y:.6,start:1.8,end:2.4,backbend:true}
 const original=[{t:2},{t:3.5}]
 assert.deepEqual(ribbonAccents({},[db],original).map(p=>p.t),[2.1,3.5])
 assert.deepEqual(ribbonAccents({},[{...db,manual:true}],original),original)
 assert.deepEqual(ribbonAccents({cycle:'2022'},[db],original),original)
 assert.deepEqual(ribbonAccents({},[{...db,backbend:false}],original),original)
})
test('strong bass can explain motion without voting twice in the tempo grid',()=>{
 const times=[1.01,1.69,2.13,2.56,3.01,3.54,4.02,4.46]
 const notes=strength=>attacks(times.map(t=>({t,strength:1,...(t===2.56?{low:{t:2.64,strength}}:{})})))
 assert.equal(notes(1.2).length,times.length)
 const at=strength=>phraseMarks([{t:2.72}],notes(strength))[0]
 assert.equal(at(1.2).on,true)
 assert.ok(at(1.2).nearest<.09)
 assert.ok(at(.23).nearest>.14)
})
test('an isolated visible action requires local pulse coverage and at least one corroborating beat',()=>{
 const a={t:5,x:.2,y:.4,conf:.68,on:false,strong:true,pulse:{period:.53,offset:.24,cover:.77,beats:7},
  silhouette:true,nearest:.25,delta:.25,gap:.55}
 const test=(p,others=[{t:4.5,on:true}])=>phrasingFaults([{...a,...p},...others],[],[]).length
 assert.equal(test({}),1)
 assert.equal(test({silhouette:false}),0)
 assert.equal(test({nearest:.09}),0)
 assert.equal(test({},[]),0)
})
test('a cut or a moving finish cannot authorize a whole-exercise inference',()=>{
 const frames=Array.from({length:8},(_,i)=>({t:89+i*.1,hips:{x:.41,y:.8},size:.15,ratio:1.7,conf:.65,tilt:90}))
 const d={type:'리본',duration:89.8,frames},end={t:89,until:89.7,weight:2}
 assert.equal(heldFloorFinish(d,end),true)
 assert.equal(heldFloorFinish({...d,duration:91},end),false)
 assert.equal(heldFloorFinish({...d,frames:frames.slice(1)},end),false)
 assert.equal(heldFloorFinish({...d,cycle:'2022'},end),false)
 frames[4].anchor={x:.41,y:.9}
 assert.equal(heldFloorFinish(d,end),false)
})
test('relative throw alignment survives replay without raw head coordinates',()=>{
 const data=[{t:1,at:1,bands:[{x:.8,top:.5,n:18}]}]
 const frames=[{t:1,head:{x:.4,y:.5,visibility:.8},size:.1,ratio:1,tilt:150,shoulders:{x:.5,y:.5}}]
 const projected=kickProjections(data,frames)
 assert.equal(projected[0].bands[0].alignment,-1000)
 assert.deepEqual(projected,kickProjections(projected,[]))
 assert.equal(JSON.stringify(projected).includes('head'),false)
 assert.equal(data[0].bands[0].alignment,undefined)
})

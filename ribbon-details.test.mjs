import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rotationRule,validEvents} from './public/core.mjs'
import {scorecard} from './public/score.mjs'
import {kickBoomerangs,balanceBoomerangs,refineRisks,validKicks,validStrands,kickWindows,kickReader,shinContact} from './public/flight.mjs'
import {refineFouettes,validSupports,ribbonPasses} from './public/ribbon.mjs'
import {compare} from './validate-scores.mjs'
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const e={t:4,x:.4,y:.5,start:1,end:7,code:'risk',axisRelease:true,metric:'R'}
const frame={size:.12,ratio:1.5,hips:{x:.5,y:.5},shoulders:{x:.51,y:.62},conf:.6,tilt:164,
 wrist:{x:.55,y:.78}}
const frames=[{...frame,t:.7,anchor:{x:.58,y:.78},tilt:32,shoulders:{x:.55,y:.43}},
 {...frame,t:.95},{...frame,t:1},{...frame,t:7,tilt:16,anchor:{x:.49,y:.83},wrist:{x:.5,y:.26}}]
const kicks=[-87,-45,0].map((deg,i)=>({t:.9+i*.05,at:1,tip:19,deg,
 bands:[{band:2,n:i===2?0:17,high:i===2?110:11,x:.38,top:.54-.085*i,bottom:.57-.085*i}]}))
const strands=[...list(3,i=>({t:6.45+i*.05,x:.5,top:.02,width:.035,bottom:.635+i*.036,rise:8,across:0})),
 ...list(7,i=>({t:6.65+i*.05,x:.51,top:.3,width:.09,bottom:.81,rise:11,across:4,grip:{x:.48,y:.72,n:5}}))]
function risk(input={},extra=[],event=e){
 const a={...event},all=[a,...extra]
 refineRisks({frames,kicks,strands,...input},all)
 return a
}
test('release and catch are independent and do not stack axis and level',()=>{
 assert.ok(validKicks(kicks,8)&&validStrands(strands,8))
 const a=risk()
 assert.equal(a.footRelease,true)
 assert.equal(a.legCatch,true)
 assert.equal(rotationRule(a)[2],7)
 assert.equal(rotationRule({...a,linkedRoll:true})[2],7)
 assert.equal(rotationRule(a,rotationRule(a))[2],7)
 assert.equal(scorecard(validEvents([a],9,true)).result.body,700)
 assert.equal(scorecard(validEvents([a],9,false)).result.body,200)
 assert.equal(rotationRule(risk({cycle:'2022'}),undefined,'2022')[2],2)
 assert.equal(rotationRule(risk({kicks:[]}))[2],5)
 assert.equal(rotationRule(risk({strands:[]}))[2],6)
 assert.equal(rotationRule(risk({},[{t:6.9,code:'drop0'}]))[2],4)
})
test('an inversion without a co-moving strip or a supported arm earns no foot bonus',()=>{
 for(const change of [{frames:frames.map(f=>({...f,wrist:null}))},{kicks:kicks.slice(0,2)},
   {kicks:kicks.map(p=>({...p,bands:p.bands.map(q=>({...q,top:.5}))}))},
   {kicks:kicks.map(p=>({...p,bands:p.bands.map(q=>({...q,high:4}))}))}]){
  assert.equal(risk(change).footRelease,undefined)
 }
 assert.ok(kickWindows(frames,8).size>0)
 const read=kickReader(240,135),px=new Uint8Array(240*135*4)
 assert.equal(read(px,.95,frame),undefined)
 assert.equal(read(px,1,frame),undefined)
 assert.equal(shinContact(px,240,135,.51),undefined)
 assert.equal(risk({strands:strands.slice(1)}).legCatch,undefined)
 assert.equal(risk({strands:strands.map(p=>({...p,grip:null}))}).legCatch,undefined)
 assert.equal(risk({frames:frames.slice(0,-1)}).legCatch,undefined)
})
test('malformed or duplicate motion measurements cannot be replayed as evidence',()=>{
 assert.ok(!validKicks([...kicks,...kicks],8))
 assert.ok(!validKicks([{...kicks[0],bands:[{band:1,n:500000,high:0}]}],8))
 assert.ok(!validStrands([{...strands[0],grip:{x:NaN,y:.7,n:6}}],8))
 assert.ok(!validSupports([{t:2,x:.5,y:.4,leg:.25,extent:1.35}],4))
})
test('a sustained bent knee, raised before and lowered after, is needed for passé',()=>{
 const wrist={x:.43,y:.5,id:15}
 const pose={...frame,tilt:7,anchor:{x:.5,y:.78},leg:{x:.57,y:.5},height:0,thighVisible:true,
  wrists:[wrist],wrist,bend:56,supportAngle:175,supportKnee:{x:.5,y:.65},swing:1}
 const low={...pose,leg:{x:.52,y:.67},height:-1}
 const frames=[{...low,t:.9},...list(7,i=>({...pose,t:1+i/10})),{...low,t:1.7}]
 const ribbon=list(7,i=>({t:1+i/10,gap:.25,x:.52,y:.7,hand:15,span:1.7+i*.26,repeat:4,rings:5,peak:5}))
 const find=(v={},es=[])=>ribbonPasses({frames,ribbon,...v},es).map(q=>q.code)
 assert.deepEqual(find(),['passe','brief','daSpiral'])
 assert.deepEqual(find({frames:frames.map(f=>({...f,wrist:{x:.6,y:.5}}))}),['passe','brief'])
 assert.deepEqual(find({frames:frames.map(f=>({...f,anchor:null}))}),[])
 assert.deepEqual(find({ribbon:ribbon.slice(0,2)}),[])
 assert.deepEqual(find({cycle:'2022'}),[])
 assert.deepEqual(find({},[{t:1.2,code:'step'}]),[])
})
test('count full revolutions, reject invalid components and interrupted chains',()=>{
 const pivot={...e,code:'fouettePair',rotations:8,end:7.6}
 const frames=list(71,i=>({t:1+i/10,tilt:0,ratio:1.5,conf:.8,anchor:{x:.4,y:.8},
  stretched:true,swing:Math.cos(i*Math.PI/3)>0?1:-1,plant:{angle:173}}))
 const supports=list(135,i=>({t:1+i/20,x:.48,y:.46,leg:.29,extent:[.85,.72,0,0,0,0,-.85,-.72,0,0,0,0][i%12],
  sole:i%12===4?.24:.13,floor:.75}))
 const ribbon=list(7,i=>({t:1+i/10,gap:.4,span:2+i*.31}))
 assert.ok(validSupports(supports,9))
 const count=(s=supports,extra=[])=>{
  const a={...pivot}
  refineFouettes({frames,ribbon,supports:s},[a,...extra])
  return a
 }
 const a=count()
 assert.equal(a.rotations,11)
 assert.equal(rotationRule(a)[2],12)
 assert.equal(rotationRule(a,rotationRule(a))[2],12)
 assert.equal(validEvents([a],9,true)[0].rotations,11)
 assert.equal(validEvents([{...a,components:[8,3]}],9,true)[0].rotations,undefined)
 assert.equal(count(supports.map(p=>({...p,extent:Math.abs(p.extent)}))).rotations,8)
 assert.equal(count(supports,[{t:3,code:'step'}]).rotations,8)
})
test('equal totals cannot conceal DB and DA errors or missing reference values',()=>{
 const expected={body:3,app:2,d:5,a:8,e:7,p:.1,total:19.9}
 const values=Object.fromEntries(Object.entries(expected).map(([k,n])=>[k,n*1000]))
 const check=(target,v=values)=>compare([{values:v}],[target])
 assert.ok(check(expected).allExact)
 const wrong=check({...expected,body:3.1,app:1.9})
 assert.equal(wrong.rows[0].error.total,0)
 assert.equal(wrong.allExact,false)
 assert.deepEqual(wrong.rows[0].different,['body','app'])
 assert.equal(check({total:expected.total}).rows[0].exact,null)
 assert.equal(check(expected,null).allExact,false)
})

const strip=(t,top,bottom,x=.47,width=.1)=>({t,top,bottom,x,width,rise:34,across:45})
const silk=(t,x)=>({x,t,span:3.6,hand:15,gap:.2})
test('a cross-camera kick needs the lift, the far-shot pull and a controlled return',()=>{
 const f={...frame,size:.15,hips:{x:.5,y:.55},shoulders:{x:.4,y:.57},wrist:{x:.38,y:.69},t:1,
  tilt:97,leg:{x:.56,y:.38}}
 const sweep=list(3,i=>({...f,thighVisible:true,anchor:{x:.46,y:.8},t:.7+i*.1,bend:170,
   leg:{x:.62,y:.73-i*.08}}))
 const far=list(13,i=>({...f,size:.035,t:1.2+i*.1,hips:{x:.6,y:.8},tilt:i>6?35:130,
  wrist:{x:.59,y:.74}}))
 const frames=[...sweep,f,...far],ribbon=[silk(1,.45),silk(2.1,.58),silk(3.1,.49),silk(3.2,.48)]
 const strands=[strip(1,.19,.42,.68,.07),strip(1.15,.1,.83,.63),
  ...list(3,i=>strip(1.9+i*.1,.54,.62+.039*i,.58,.08)),
  ...list(8,i=>strip(2.5+i*.05,.35+i*.03,.78,.64,.12))]
 const read=(args={},events=[])=>kickBoomerangs({frames,ribbon,strands,...args},events)
 assert.equal(read()[0]?.code,'daAirBoomerang')
 assert.equal(read({frames:[...sweep,f]}).length,0)
 assert.equal(read({ribbon:ribbon.slice(0,-2)}).length,0)
 assert.equal(read({strands:strands.slice(1)}).length,0)
 assert.equal(read({},[{code:'risk',t:1.5}]).length,0)
 assert.equal(read({cycle:'2022'}).length,0)
})
test('a balance boomerang needs a complete pull below the chest, then a return',()=>{
 const db={code:'frontFree',t:1.5,start:1,end:1.6,x:.5,y:.46}
 const frames=[...list(4,i=>({...frame,t:1.3+i*.1,tilt:105,hips:{x:.46,y:.46},shoulders:{x:.54,y:.48},wrist:{x:.51,y:.27}})),
  ...[2.7,2.8].map(t=>({...frame,t,wrists:[{x:.36,y:.48},{x:.63,y:.35}]}))]
 const ribbon=[silk(1.05,.49),silk(2.8,.5)]
 const strands=[strip(1.04,.3,.64),strip(1.1,.03,.74),
  ...list(4,i=>strip(1.45+i*.05,.02,.52-i*.03,.46)),
  ...list(4,i=>strip(1.65+i*.05,.02,.25)),
  ...list(4,i=>strip(1.95+i*.05,.02,.4+i*.05,.56)),
  ...list(7,i=>strip(2.4+i*.05,.4,.73))]
 const read=(args={},events=[db])=>balanceBoomerangs({frames,ribbon,strands,...args},events)
 assert.equal(read()[0]?.dbAt,db.t)
 assert.equal(scorecard([db,...read()]).result.app,400)
 assert.equal(scorecard(read()).result.app,0)
 assert.equal(read({frames:frames.map(f=>({...f,tilt:68}))}).length,0)
 assert.equal(read({strands:strands.filter(p=>p.t<2.3)}).length,0)
 assert.equal(read({strands:strands.map(p=>({...p,x:.62}))}).length,0)
 assert.equal(read({},[db,{t:2.2,code:'drop0'}]).length,0)
})

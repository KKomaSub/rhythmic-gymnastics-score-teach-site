import test from 'node:test'
import assert from 'node:assert/strict'
import {forwardBalances,shinRotation,legBands,validBands} from './public/basics.mjs'
import {rotationRule,rules,validEvents} from './public/core.mjs'
import {kneeCycles} from './public/kinematics.mjs'
import {validReturns,changingEnds,clubContact,returnTimes} from './public/return-view.mjs'
import {passageTurn,upperContrast} from './public/phases.mjs'
import {clubAccents} from './public/performance.mjs'

const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
function example(dir=1,bend=147,seconds=.6){
 const frames=list(Math.round(seconds*10)+1,i=>({
  t:1+i/10,size:.1,ratio:1.6,tilt:3,conf:.81,anchor:{x:.45,y:.71},
  hips:{x:.45,y:.5},supportSide:'왼쪽',wide:96,rightBend:bend,supportAngle:164,
  reliable:true,elevation:4,leg:{x:.45+dir*.07,y:.49},profileSide:dir
 }))
 const left=frames[0],right=frames.at(-1)
 const down=p=>({...p,wide:21,elevation:-40})
 frames.unshift({...down(left),t:.9})
 frames.push({...down(right),t:right.t+.1})
 const balls=list(Math.round(seconds*10)+1,i=>({t:1+i/10,quality:26,bx:dir*.65,by:-.21*i,
  held:true,under:i===1,hand:i<3?4:5}))
 const d={type:'볼',frames,balls,w:1600,h:1000}
 const rows=list(Math.round(seconds*20)+1,i=>({t:1+i/20,bands:[10,70,-1,11,55,0,10,70,-1,11,55,0]}))
 return {rows,d}
}
const decide=({rows,d},events=[])=>forwardBalances(d,rows,events,rules).map(q=>q.code)
test('bent and extended balances, either direction, and strict short-hold bounds',()=>{
 for(const dir of [-1,1]){
  assert.deepEqual(decide(example(dir)),['forwardBent','brief'])
  assert.deepEqual(decide(example(dir,172)),['forwardStraight','brief'])
  assert.deepEqual(decide(example(dir,172,1.2)),['forwardStraight'])
  const clip=example(dir)
  clip.d.frames.pop()
  assert.deepEqual(decide(clip),['forwardBent'])
 }
})
test('a hand switch is technical handling but cannot alone earn a DA',()=>{
 const m=example()
 for(const q of m.d.balls)q.hand=4
 assert.deepEqual(decide(m),['levelReview'])
 assert.ok(!decide(example()).some(code=>/^da/.test(code)))
})
test('missing evidence, linked loss, unstable foot, older cycle and repeated DB prevent double credit',()=>{
 for(const change of [m=>m.rows.splice(2),m=>m.d.frames[3].anchor.x+=.1,
   m=>m.d.cycle='2022',m=>m.d.frames[4].tilt=83]){
  const m=example()
  change(m)
  assert.deepEqual(decide(m),[])
 }
 for(const code of ['drop0','support','risk','passe'])assert.deepEqual(decide(example(),[{code,t:1.3}]),[])
})
test('empty, clipped and malformed crops cannot supply valid outlines',()=>{
 const blank=new Uint8Array(144*144*4)
 assert.ok(validBands(legBands(blank)))
 assert.deepEqual(upperContrast(blank),[])
 assert.ok(!validBands([2,8,0]))
 assert.ok(!validBands([16,48,0,6,22,0,10,70,0,14,68,3]))
 assert.ok(!validBands([8,23,0,6,22,0,10,70,0,14,68,3]))
})
test('free club turn needs a complete sweep, coloured track and a DB containing it',()=>{
 const p=list(6,j=>({t:2+j*.08,u:26,v:-15,h:{dx:Math.cos(j*1.32),dy:Math.sin(j*1.32),x:.5,y:.5}}))
 const seq=list(9,j=>({t:2+j*.05,spots:[[27+j,-12-j,75,2,0,230,70]],hands:[{u:20,v:3}]}))
 const action={path:p,seq,a:p[0],b:p.at(-1)},db={t:2.2,start:2,end:2.5}
 const turn=shinRotation(action,1,db)
 assert.equal(turn.code,'daShin')
 assert.deepEqual(turn.evidence.criteria,['underLeg','validDB'])
 assert.equal(shinRotation(action,1,{...db,end:2.25}),undefined)
 assert.equal(shinRotation({...action,seq:seq.slice(0,3)},1,db),undefined)
 assert.equal(shinRotation({...action,path:p.slice(1)},1,db),undefined)
})
test('a partial or static knee excursion does not create complete rotations',()=>{
 const rows=list(42,j=>({t:j/20,bands:[0,0,0,0,0,0,0,0],cross:Array(14).fill(0)}))
 for(const p of rows)p.cross[6]=170
 assert.ok(kneeCycles(rows).length<=1)
 for(let j=0;j<rows.length;j++){
  const v=rows[j].cross
  v[6]=j%10<5?170:0;v[9]=v[6]?0:170
 }
 assert.equal(kneeCycles(rows).length,9)
 assert.ok(kneeCycles(rows.slice(0,9)).length<3)
})
test('more than ten passé turns require measured components with the correct sum',()=>{
 const save=parts=>validEvents([{code:'fouettePasse',rotations:11,components:parts,t:4,x:.5,y:.5}],10,true)[0]
 assert.equal(rotationRule(save([3,2,2,2,2]))[2],11)
 assert.equal(save([3,2,2,2,1]).rotations,undefined)
 assert.equal(save(Array(11).fill(1)).rotations,undefined)
 assert.equal(save([11]).rotations,undefined)
})
test('return stream constrains observations and does not accept scores or repeated frames',()=>{
 const p={t:1,x:.5,y:.5,s:.07,hands:[[12,-26]],tilt:45,disks:[[3,1,5,70,50,180,70]]}
 assert.ok(validReturns([p],'볼',2))
 for(const a of [[p,p],[{...p,value:400}],[{...p,t:.222}],[{...p,hands:[[0,80]]}],[{...p,disks:[[0,0,7,80,0,0,0]]}]]){
  assert.ok(!validReturns(a,'볼',2))
 }
 assert.ok(!validReturns([p],'곤봉',2))
 assert.deepEqual(returnTimes({type:'후프'}),[])
})
test('static coloured signs and two arms with no descending club give no catch',()=>{
 const im=new Uint8Array(120*80*4).fill(172)
 assert.deepEqual(changingEnds(im,im,120,80,{x:.4,y:.5,s:.15}),[])
 assert.equal(clubContact(list(6,j=>({t:j/20,x:.5,y:.5,s:.05,hands:[[1,-43],[-14,-16]],moves:[],spots:[]})),1.6),undefined)
})
test('a head movement without a matching torso change cannot finish a hoop turn',()=>{
 const d={w:1280,h:720,frames:list(17,i=>({t:i/10,tilt:15,conf:.6,size:.1,facing:.72,anchor:{}})),
 actionView:list(33,i=>({t:i/20,s:.1,x:.5,y:.5,upper:[0,75,i===16?6:77,i<12||i>22?0:i<16?-56:56,42]}))}
 assert.equal(passageTurn(d,.32,.8),undefined)
})
test('quiet or unmeasured apparatus motion cannot promote a rhythm review',()=>{
 const faults=[{code:'rhythmReview',action:'팔 올리기',t:1}]
 clubAccents({type:'곤봉',actionView:[],apparatus:[]},faults,[],[],[])
 assert.equal(faults[0].code,'rhythmReview')
})

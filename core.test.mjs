import test from 'node:test'
import assert from 'node:assert/strict'
import {validEvents,detect,features,angle,score,youtube,rules} from './public/core.mjs'
import {latest} from './official.mjs'
test('YouTube input only accepts known hosts and valid ids',()=>{
 for(const id of ['_pa2SnBznGQ','MFHGKY4LxFQ','fjtlg24Fsd0','tD4j4IeAZU8']){
  for(const u of ['https://youtu.be/'+id+'?si=xx','https://www.youtube.com/watch?v='+id,'https://m.youtube.com/shorts/'+id])
   assert.equal(youtube(u),id)
 }
 for(const s of ['https://youtube.com.bad.test/watch?v=_pa2SnBznGQ','hello','https://www.youtube.com/watch?v=bad'])assert.equal(youtube(s),undefined)
})
test('out of range, fabricated and duplicate events never score',()=>{
 const e={code:'knee',t:4,x:.6,y:.4}
 assert.deepEqual(validEvents([e,{...e,t:4.3},{...e,t:6},{...e,x:4},{...e,code:'constructor'},null],5),[{...e,why:''}])
 assert.equal(score(rules.drop1[2]),'−0.70')
 assert.equal(score(rules.risk[2]),'+0.20')
})
test('low visibility and foreshortening',()=>{
 assert.equal(features(null,1,0),undefined)
 assert.equal(angle({x:0,y:0},{x:1,y:0},{x:1,y:1}),90)
 assert.equal(features(Array(33).fill({x:.3,y:.4,visibility:.1}),1,0),undefined)
})
const f={t:1,extension:172,weak:27,leftBend:172,rightBend:174,wide:176,flat:true,size:.2,hips:{x:.4,y:.4},feet:.45,bend:172,knee:{x:.62,y:.33},leg:{x:.4,y:.25},base:{x:.4,y:.9}}
const ground={...f,wide:30,feet:.85,hips:{x:.4,y:.59}}
test('split needs takeoff and landing on both sides',()=>{
 assert.deepEqual(detect([f]),[])
 const seq=[{...ground,t:.6},f,{...f,t:1.06,wide:161},{...ground,t:1.4}]
 assert.equal(detect(seq)[0].code,'split')
 seq[1]={...f,bend:146}
 assert.ok(!detect(seq).some(e=>e.code==='knee'))
 seq[2].leftBend=149
 const e=detect(seq)[0]
 assert.equal(e.code,'knee');assert.equal(e.x,.62)
})
test('balance hold threshold and recovery after occlusion',()=>{
 const seq=Array.from({length:11},(_,i)=>({...f,t:i/8,shape:'balance',flat:false}))
 assert.equal(detect(seq)[0].code,'balance')
 assert.equal(detect(seq.slice(0,6))[0].code,'brief')
 assert.deepEqual(detect([seq[0],null,seq[2]]),[])
})
test('only active English individual code on verified official host',()=>{
 const list=['en_1.1 - RG Code of Points 2025-2028 - valid from 1st April 2025.pdf','en_1.1 - RG Code of Points 2025-2028 - valid from 1st January 2027.pdf','en_1.1 - RG Code of Points 2025-2028 (mark-up).pdf'].map(x=>'<a href="/rules/'+encodeURI(x)+'">').join('')
 assert.equal(latest(list,new Date('2026-12-16')).changed,false)
 assert.equal(latest(list,new Date('2027-04-01')).changed,true)
 assert.equal(latest(list.replaceAll('/rules/','https://other.test/'),new Date('2027-04-01')),undefined)
})

import {observations} from './public/core.mjs'
import {movement} from './public/pose.mjs'
const pose=()=>{
 const points=[]
 for(const [i,x,y] of [[11,.47,.4],[12,.53,.4],[13,.42,.44],[14,.6,.45],[15,.39,.5],[16,.61,.48],[23,.48,.55],[24,.52,.55],[25,.48,.68],[26,.52,.68],[27,.48,.8],[28,.52,.8]])points[i]={x,y,visibility:.85}
 return points
}
test('small bodies with a hidden ankle are tracked but not used for scoring',()=>{
 const p=pose();p[27].visibility=.05
 const f=features(p.map(v=>({...v,x:v.x*.25,y:v.y*.25})),1,0)
 assert.ok(f?.size<.055);assert.ok(!f?.shape);assert.equal(f.feet,undefined)
 assert.deepEqual(detect(Array.from({length:18},(_,i)=>({...f,t:i/9}))),[])
})
test('inverted posture gives one review scene without adding any points',()=>{
 const p=pose().map(v=>({...v,y:1-v.y}))
 const e=detect(Array.from({length:12},(_,i)=>features(p,1,i/9)))
 assert.equal(e.length,1);assert.equal(e[0].code,'inverted')
 assert.deepEqual(validEvents(e,10),[])
 assert.equal(observations[e[0].code][2],0)
 assert.ok(Object.values(observations).every(r=>r[2]===0))
})
test('partial occlusion does not split a sustained balance, a cut does',()=>{
 const seq=Array.from({length:12},(_,i)=>({...f,t:i/9,shape:'balance',flat:false}))
 seq[4]=null
 assert.equal(detect(seq)[0].code,'balance')
 seq[5]=null;seq[6]=null
 assert.ok(!detect(seq).some(e=>e.code==='balance'))
})
test('rotation requires repeated direction changes and a stable base',()=>{
 const seq=Array.from({length:12},(_,i)=>({...f,t:i/9,shape:'passe',flat:false,facing:i>2&&i<7?-.55:.55}))
 assert.equal(detect(seq)[0].code,'turn')
 assert.deepEqual(detect(seq.map((a,i)=>({...a,base:{x:i/11,y:.9}}))),[])
})
test('motion localizer skips blank frames and full scene changes',()=>{
 const a=new Uint8Array(144*80),b=a.slice()
 assert.equal(movement(a,b,144,80),undefined)
 assert.equal(movement(a,b.fill(220),144,80),undefined)
 b.fill(0)
 for(let y=47;y<60;y++)for(let x=41;x<50;x++)b[y*144+x]=200
 const p=movement(a,b,144,80)
 assert.ok(p&&Math.abs(p.x-.32)<.08&&Math.abs(p.y-.66)<.08)
})
test('splits need corroboration and consistent projected angles',()=>{
 const seq=[{...ground,t:.6},{...f,wide:165},{...f,t:1.06,wide:161},{...ground,t:1.4}]
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitMedium'])
 seq[1].wide=171
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitSmall'])
 seq[1].wide=179
 assert.deepEqual(detect(seq).map(e=>e.code),['split'])
 seq.splice(2,1)
 assert.deepEqual(detect(seq),[])
})

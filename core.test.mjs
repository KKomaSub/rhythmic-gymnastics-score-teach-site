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
const f={t:1,wide:176,flat:true,size:.2,hips:{x:.4,y:.4},feet:.45,bend:172,knee:{x:.62,y:.33},leg:{x:.4,y:.25},base:{x:.4,y:.9}}
const ground={...f,wide:30,feet:.85,hips:{x:.4,y:.59}}
test('split needs takeoff and landing on both sides',()=>{
 assert.deepEqual(detect([f]),[])
 const seq=[{...ground,t:.6},f,{...ground,t:1.4}]
 assert.equal(detect(seq)[0].code,'split')
 seq[1]={...f,bend:146}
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

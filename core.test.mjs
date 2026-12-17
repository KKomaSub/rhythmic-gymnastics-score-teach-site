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
 const drift=detect(seq.map((a,i)=>({...a,base:{x:i/11,y:.9}})))
 assert.deepEqual(drift.map(e=>e.code),['axisReview'])
 assert.equal(observations.axisReview[2],0)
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

import {hoop,club,overlapsHead} from './public/apparatus.mjs'
test('ring rim matching rejects a solid disc and empty floor',()=>{
 const a=new Uint8Array(240*240).fill(180),hands=[{x:91,y:121}]
 assert.equal(hoop(a,240,240,30,hands),undefined)
 for(let i=0;i<a.length;i++)if(Math.hypot(i%240-120,Math.floor(i/240)-120)<=30)a[i]=42
 assert.equal(hoop(a,240,240,30,hands),undefined)
 for(let i=0;i<a.length;i++)if(Math.hypot(i%240-120,Math.floor(i/240)-120)<28)a[i]=180
 const p=hoop(a,240,240,30,hands)
 assert.ok(p&&Math.abs(p.r-29)<4&&Math.hypot(p.x-120,p.y-120)<4)
})
test('club shaft must be near a hand and point away from the elbow',()=>{
 const a=new Uint8Array(240*240).fill(100),hands=[{x:100,y:100,elbow:{x:80,y:100}}]
 for(let i=76;i<100;i++)a[24000+i]=24
 assert.equal(club(a,240,240,30,hands),undefined)
 for(let i=100;i<126;i++)a[24000+i]=24
 const p=club(a,240,240,30,hands)
 assert.ok(p&&p.dx>.95)
 assert.equal(observations.clubTrace[2]+observations.hoopTrace[2],0)
})

test('reject circular clutter around the face during side bends',()=>{
 const shoulders={x:100,y:90},hips={x:64,y:90}
 assert.equal(overlapsHead({x:116,y:90},25,null,shoulders,hips),true)
 assert.equal(overlapsHead({x:120,y:70},25,{x:117,y:69},shoulders,hips),true)
 assert.equal(overlapsHead({x:165,y:70},25,{x:117,y:69},shoulders,hips),false)
})

import {feedback,sections} from './public/review.mjs'
test('a stationary lateral extension is assessed at the hip, knee and supporting foot',()=>{
 const p=pose()
 p[26]={x:.65,y:.55,visibility:.94}
 p[28]={x:.79,y:.55,visibility:.94}
 const seq=Array.from({length:14},(_,i)=>features(p,1,i/10))
 assert.equal(seq[0].shape,'horizontal')
 assert.ok(detect(seq).some(e=>e.code==='horizontal'))
 const s=detect(seq.slice(0,8))
 assert.deepEqual(s.map(e=>e.code),['horizontal','brief'])
 assert.ok(s[1].metric.includes('0.70초'))
 assert.ok(!detect(seq.slice(0,3)).some(e=>rules[e.code]))
 assert.ok(!detect(seq.map(a=>({...a,facing:.05}))).some(e=>rules[e.code]))
})
test('persistent supporting knee flexion and short passe differ from isolated error',()=>{
 const seq=Array.from({length:8},(_,i)=>({...f,t:i/10,shape:'passe',flat:false,reliable:true,supportKnee:f.knee,supportSide:'왼쪽',supportAngle:i<5?148:171}))
 const list=detect(seq)
 assert.deepEqual(list.map(e=>e.code),['supportKnee','passe','brief'])
 assert.equal(list[0].side,'왼쪽')
 assert.ok(!detect(seq.map((a,i)=>({...a,supportAngle:i?171:148}))).some(e=>e.code==='supportKnee'))
})
test('elbow asymmetry must persist during a pair of extended arms',()=>{
 const seq=Array.from({length:7},(_,i)=>({...features(pose(),1,i/9),arm:{min:139+Math.abs(i-3),max:173,up:true,point:{x:.6,y:.4},side:'오른쪽'}}))
 assert.deepEqual(detect(seq).map(e=>e.code),['elbow'])
 assert.ok(!detect(seq.slice(0,2)).length)
})
test('split more than 20 degrees short requires repeated evidence and excludes credit',()=>{
 const seq=[{...ground,t:.6},{...f,wide:153,extension:151},{...f,t:1.06,wide:148,extension:150},{...ground,t:1.4}]
 assert.deepEqual(detect(seq).map(e=>e.code),['splitLarge'])
})
test('breakdowns count a jump once, retain both signed candidates and give coaching for each code',()=>{
 const entries=[{t:1,code:'split'},{t:1,code:'splitSmall'},{t:4,code:'elbow'}]
 const g=sections(entries,'action',e=>rules[e.code]).find(g=>g.key==='스플릿 립')
 assert.deepEqual([g.scenes.size,g.gain,g.loss],[1,3,-1])
 for(const code of Object.keys({...rules,...observations})){
  const f=feedback({code})
  assert.ok(f.part&&f.action&&f.tip&&!f.tip.includes('·'))
 }
})

import {groupSummary} from './public/review.mjs'
test('horizontal torso split requires stable support and tracks contact separately',()=>{
 const p=pose()
 for(const [i,x,y] of [[11,.62,.53],[12,.66,.57],[15,.76,.5],[16,.61,.32],[25,.48,.42],[26,.52,.68],[27,.48,.27],[28,.52,.82]])p[i]={x,y,visibility:.89}
 const run=()=>Array.from({length:12},(_,i)=>features(p,1,i/10))
 assert.deepEqual(detect(run()).map(e=>e.code),['sideHold'])
 const tilted=run().map(f=>({...f,tilt:74}))
 assert.deepEqual(detect(tilted).map(e=>e.code),['sideHold','torsoMedium'])
 tilted[2].tilt=92
 assert.ok(!detect(tilted.map((f,i)=>i<9?{...f,tilt:90}:f)).some(e=>e.code.startsWith('torso')))
 p[16].x=.48;p[16].y=.28
 assert.deepEqual(detect(run()).map(e=>e.code),['sideHelp'])
 p[28].visibility=.1
 assert.deepEqual(detect(run()).map(e=>e.code),['sideReview'])
 assert.ok(!detect(run().slice(0,3)).some(e=>rules[e.code]))
})
test('two different degrees of the same fault share a count and measure range',()=>{
 const list=['split','splitSmall','split','splitMedium'].map((code,i)=>({code,t:i<2?1:3,metric:i<2?'다리 174° / 기준 180°':'다리 168° / 기준 180°'}))
 const read=e=>rules[e.code]
 const [g]=sections(list,'action',read)
 assert.equal(groupSummary(g,read).title,'스플릿 각도 부족 2회')
 assert.equal(groupSummary(g,read).range,'다리 168°~174°')
})
test('bracket a foreshortened split before estimating execution loss',()=>{
 const a={...f,wide:169,extension:151}
 const seq=[{...ground,t:.5},{...f,t:.95,wide:156},a,{...ground,t:1.4}]
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitReview'])
 assert.equal(observations.splitReview[2],0)
 seq.splice(3,0,{...f,t:1.05,wide:162})
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitMedium'])
})
test('large sustained trunk deviation with a planted foot disallows automatic difficulty',()=>{
 const line={upper:f.leg,base:f.base,tip:true,gap:.9,dir:1}
 const seq=Array.from({length:11},(_,i)=>({...f,t:i/9,shoulders:f.knee,ratio:1,wide:175,tilt:66,line,flat:false}))
 assert.deepEqual(detect(seq).map(e=>e.code),['sideReview','torsoLarge'])
 assert.ok(!detect(seq.map(a=>({...a,line:{...line,base:null}}))).some(e=>rules[e.code]))
})
test('clear femurs can corroborate a jump even when adjacent ankle visibility drops',()=>{
 const weak={...f,thighVisible:true,reliable:false,wide:166,tilt:6}
 const seq=[{...ground,t:.6},{...weak,t:.93},{...f,wide:154,t:.96},{...f,wide:169,extension:151},{...weak,t:1.04},{...weak,t:1.07},{...ground,t:1.35}]
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitMedium'])
 seq[4].wide=179
 assert.deepEqual(detect(seq).map(e=>e.code),['split','splitReview'])
})

import {normalizeName} from './public/review.mjs'
test('recognizable skill names for previous and new records preserve scoring',()=>{
 assert.equal(feedback({code:'sideHelp',action:'상체 수평 스플릿'}).action,'사이드 밸런스')
 assert.equal(feedback({code:'splitMedium',action:'스플릿 도약'}).action,'스플릿 립')
 assert.equal(normalizeName('사이드 발란스'),'사이드 밸런스')
 const saved=validEvents([{code:'knee',x:.4,y:.6,t:2,skill:'아라베스크'}],5)
 assert.equal(feedback(saved[0]).action,'아라베스크')
 assert.equal(rules[saved[0].code][2],-1)
 assert.equal(validEvents([{...saved[0],skill:'unknown'}],5)[0].skill,undefined)
})
function withPoints(list){
 const p=pose()
 for(const [k,x,y] of list)p[k]={x,y,visibility:.92}
 return p
}
test('supine leg-height change is provisional, not a score or a generic tilt',()=>{
 const leg=(delta,t)=>features(withPoints([[11,.65,.57],[12,.65,.53],[25,.44,.44],[26,.38,.53],[27,.41,.42-delta],[28,.31,.42+delta]]),1,t)
 const list=[.07,.06,.01,-.05,-.06].map((v,i)=>leg(v,i/9))
 const events=detect(list)
 assert.equal(events[0].code,'lyingCross')
 assert.equal(observations[events[0].code][2],0)
 assert.equal(detect(list.slice(0,3))[0].code,'floorLeg')
 assert.equal(detect(list.slice(0,1)).length,0)
})
test('floor split, arabesque and attitude use different foot and knee geometries',()=>{
 const motion=p=>detect(Array.from({length:6},(_,i)=>features(p,1,i/9)))
 const split=withPoints([[25,.36,.55],[26,.64,.55],[27,.22,.55],[28,.78,.55]])
 assert.equal(motion(split)[0].code,'floorSplit')
 const p=withPoints([[11,.58,.43],[12,.62,.43],[25,.35,.55],[27,.22,.55]])
 assert.equal(motion(p)[0].code,'arabesque')
 p[27].x=.32;p[27].y=.43
 assert.equal(motion(p)[0].code,'attitude')
})
test('unsupported side extension, deep forward hinge and a passing kick stay distinct',()=>{
 const p=withPoints([[25,.44,.42],[27,.42,.28]])
 const run=()=>detect(Array.from({length:5},(_,i)=>features(p,1,i/9)))
 assert.equal(run()[0].code,'highSide')
 p[11].x=.6;p[12].x=.65;p[11].y=.64;p[12].y=.64
 assert.equal(run()[0].code,'penche')
 assert.ok(!detect([features(p,1,0)]).length)
})

import {scorecard} from './public/score.mjs'
import {rotationSequences} from './public/core.mjs'
test('scoreboard sums panels once, including an explicit zero penalty',()=>{
 const {result,unknown}=scorecard([],undefined,{body:6700,app:3400,a:7300,e:7100,p:0})
 assert.deepEqual(result,{body:6700,app:3400,d:10100,a:7300,e:7100,p:0,total:24500})
 assert.deepEqual(unknown,[])
})
test('automatic points go into exactly one panel and manual entries replace it',()=>{
 const list=['split','daHoop','rhythm','knee','lineOut','passReview'].map((code,t)=>({code,t}))
 assert.deepEqual(scorecard(list).result,{body:300,app:200,d:500,a:9900,e:9900,p:300,total:20000})
 const trimmed=scorecard(list,undefined,{from:1,to:3,e:8125})
 assert.deepEqual(trimmed.result,{body:0,app:200,d:200,a:9900,e:8125,p:0,total:18225})
 assert.deepEqual(trimmed.unknown,['body','p'])
 assert.equal(scorecard([{code:'passReview',t:4}]).result.total,null)
 assert.equal(scorecard(list,undefined,{from:8}).result.total,null)
})
test('exclude repeated DB, select eight highest, count four risks and first fifteen DA',()=>{
 const names=['passe','passe','balance','turn','split','horizontal','pencheTurn','fouettePair','sideHold','splitPivotHeld',...Array(5).fill('risk'),...Array(15).fill('daHoop'),'daMill']
 const list=names.map((code,i)=>({code,t:i*4}))
 const s=scorecard(list)
 assert.equal(s.entries.body.length,12)
 assert.equal(s.result.body,3500)
 assert.equal(s.result.app,3000)
 assert.equal(s.skipped.size,4)
})
test('repeated leg sweeps need shoulder reversals, extension and a planted foot',()=>{
 const seq=Array.from({length:36},(_,i)=>({...f,t:i/10,shoulders:f.knee,anchor:f.base,tilt:5,ratio:1,conf:.82,swing:i%8<4?-1:1,facing:i%8<4?.51:-.51,stretched:true,wide:87}))
 assert.deepEqual(rotationSequences(seq).map(a=>a.code),['fouettePair'])
 for(const patch of [{swing:1},{facing:.6},{stretched:false},{anchor:null}])assert.deepEqual(rotationSequences(seq.map(a=>({...a,...patch}))),[])
})
test('time penalties require an explicit exercise interval and replace per-second events',()=>{
 const row=[{code:'knee',t:15},{code:'lineOut',t:20},{code:'timeFault',t:25}]
 assert.equal(scorecard(row).result.p,350)
 for(const [length,p] of [[74,350],[75,300],[90.99,300],[91,350],[92,400]]){
  const s=scorecard(row,undefined,{from:2.32,to:2.32+length,timing:true})
  assert.equal(s.result.p,p)
  assert.equal(s.result.total,19900-p)
 }
 assert.equal(scorecard(row,undefined,{from:0,to:92,timing:true,p:0}).result.p,0)
 assert.equal(scorecard([],undefined,{from:0,to:90,timing:true}).result.total,null)
})
test('sustained split deductions need agreement across both leg measurements',()=>{
 const line={upper:f.leg,base:f.base,tip:true,gap:.95,dir:1}
 const seq=Array.from({length:11},(_,i)=>({...f,t:i/9,shoulders:f.knee,ratio:1,wide:167,extension:166,tilt:90,line,reliable:true,flat:false,supportSide:'오른쪽'}))
 assert.deepEqual(detect(seq).map(e=>e.code),['sideHold','balanceMedium'])
 assert.deepEqual(detect(seq.map(a=>({...a,extension:144}))).map(e=>e.code),['sideHold'])
 assert.deepEqual(detect(seq.map(a=>({...a,bend:151}))).map(e=>e.code),['sideHold','balanceMedium','knee'])
})
test('only a pause between moving poses is reviewable, never an automatic artistry fault',()=>{
 const seq=Array.from({length:100},(_,i)=>({...f,flat:false,t:i/10,ratio:1,wide:28,height:-.8,posture:[[i>=40&&i<=53?0:1,0]]}))
 const list=detect(seq)
 assert.deepEqual(list.map(e=>e.code),['flowReview'])
 assert.equal(scorecard(list).result.total,null)
 assert.equal(detect(seq.slice(40)).length,0)
})
test('occluded split uses upright endpoints for a time bound, never for difficulty credit',()=>{
 const line={upper:f.leg,base:f.base,tip:true,gap:.95,dir:1}
 const frames=Array.from({length:9},(_,i)=>({...f,t:i/10,tilt:i===0||i===8?35:80,wide:i===5||i===6?172:undefined,flat:false,shoulders:f.knee,ratio:1,line:i===5||i===6?line:null}))
 assert.deepEqual(detect(frames).map(e=>e.code),['inclineReview','brief'])
 assert.deepEqual(detect(frames.slice(1)).map(e=>e.code),['inclineReview'])
 assert.ok(!detect(frames.map(a=>({...a,line:null}))).some(e=>rules[e.code]))
})
import {reviewImpact} from './public/score.mjs'
import {confirmations} from './public/review.mjs'
test('one review can have several mutually exclusive impacts without changing the original',()=>{
 const event={t:3,code:'passReview'},list=[event]
 const calc=input=>reviewImpact(list,event,undefined,input,confirmations.passReview).map(a=>a.delta)
 assert.deepEqual(calc({}),[200,-300])
 assert.deepEqual(calc({app:3400}),[0,-300])
 assert.deepEqual(calc({from:5}),[0,0])
 assert.equal(scorecard(list).result.total,null)
})
test('a short split may have a measured duration limit even if contact remains uncertain',()=>{
 const line={upper:f.leg,base:f.base,tip:true,gap:null,dir:1}
 const seq=Array.from({length:5},(_,i)=>({...f,t:1+i/9,ratio:1,shoulders:f.knee,tilt:85,line,flat:false}))
 const edge=t=>({...seq[0],line:null,t,tilt:36,wide:25})
 assert.deepEqual(detect([edge(.88),...seq,edge(1.64)]).map(e=>e.code),['sideReview','brief'])
 assert.deepEqual(detect([edge(.88),...seq]).map(e=>e.code),['sideReview'])
})

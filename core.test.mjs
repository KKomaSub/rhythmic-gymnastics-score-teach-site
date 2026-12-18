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

import {scorecard,panelTotal} from './public/score.mjs'
import {rotationSequences} from './public/core.mjs'
test('scoreboard sums panels once, including an explicit zero penalty',()=>{
 const result=panelTotal({body:6700,app:3400,a:7300,e:7100,p:0})
 assert.deepEqual(result,{body:6700,app:3400,d:10100,a:7300,e:7100,p:0,total:24500})
})
test('automatic points go into one panel and old inputs cannot replace them',()=>{
 const list=['split','daHoop','rhythm','knee','lineOut','passReview'].map((code,t)=>({code,t}))
 assert.deepEqual(scorecard(list).result,{body:300,app:200,d:500,a:9900,e:9900,p:300,total:20000})
 const trimmed=scorecard(list,undefined,{from:1,to:3,e:8125})
 assert.deepEqual(trimmed.result,{body:0,app:200,d:200,a:9900,e:9900,p:0,total:20000})
 assert.deepEqual(trimmed.result,scorecard(list,undefined,{from:1,to:3}).result)
 assert.equal(trimmed.taken.size,3)
 assert.equal(scorecard([{code:'passReview',t:4}]).result.total,0)
 assert.equal(scorecard(list,undefined,{from:8}).result.total,0)
})
test('exclude repeated DB, select eight highest, count four risks and first fifteen DA',()=>{
 const names=['passe','passe','balance','turn','split','horizontal','pencheTurn','fouettePair','sideHold','splitPivotHeld',...Array(5).fill('risk'),...Array(15).fill('daHoop'),'daMill']
 const list=names.map((code,i)=>({code,t:i*4}))
 const s=scorecard(list)
 assert.equal(s.entries.body.length,12)
 assert.equal(s.result.body,3400) // Two horizontal fouetté turns are 0.20 + 0.10.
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
  assert.equal(scorecard(row,undefined,{body:0,app:0,a:10000,from:2.32,to:2.32+length,timing:true}).result.total,19900-p)
 }
 assert.equal(scorecard(row,undefined,{from:0,to:92,timing:true,p:0}).result.p,400)
 assert.equal(scorecard([],undefined,{from:0,to:90,timing:true}).result.total,0)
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
 assert.equal(scorecard(list).result.total,0)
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
 assert.deepEqual(calc({app:3400}),[200,-300])
 assert.deepEqual(calc({from:5}),[0,0])
 assert.equal(scorecard(list).result.total,0)
})
test('a short split may have a measured duration limit even if contact remains uncertain',()=>{
 const line={upper:f.leg,base:f.base,tip:true,gap:null,dir:1}
 const seq=Array.from({length:5},(_,i)=>({...f,t:1+i/9,ratio:1,shoulders:f.knee,tilt:85,line,flat:false}))
 const edge=t=>({...seq[0],line:null,t,tilt:36,wide:25})
 assert.deepEqual(detect([edge(.88),...seq,edge(1.64)]).map(e=>e.code),['sideReview','brief'])
 assert.deepEqual(detect([edge(.88),...seq]).map(e=>e.code),['sideReview'])
})

import {reconcile,sceneGroups} from './public/core.mjs'
test('one apparatus loss, one shape deviation and one knee correction per action',()=>{
 const rows=[['drop0',3],['drop2',3.8],['splitSmall',5],['splitMedium',5.18],['knee',5.1],['supportKnee',5.21],['split',5.12],['split',5.22],['daHoop',5.14]].map(([code,t])=>({t,code,x:.4,y:.4}))
 const s=scorecard(rows)
 assert.deepEqual(s.result,{body:300,app:200,d:500,a:10000,e:9300,p:0,total:19800})
 assert.equal(scorecard(rows,undefined,{a:10000}).result.total,19800)
 assert.equal(s.skipped.size,4)
 const kept=validEvents(rows,20)
 assert.equal(kept.length,5)
 assert.equal(sceneGroups(kept).length,2)
 assert.deepEqual(scorecard(kept).result,s.result)
 assert.deepEqual(reconcile(kept).events,kept)
})
test('manual correction wins over the earlier automatic severity and supersedes its review',()=>{
 const list=[{t:2,code:'torsoSmall'},{t:2.32,code:'torsoMedium',manual:true},{t:2.18,code:'sideReview'},{t:2.2,code:'sideHold'}]
 assert.deepEqual(reconcile(list).events.map(a=>a.code),['sideHold','torsoMedium'])
 assert.equal(scorecard(list).net,300)
 assert.equal(scorecard(list,undefined,{a:10000,app:0}).result.total,20300)
 const g=sections(list,'action',e=>rules[e.code]||observations[e.code])
 assert.equal(g.reduce((n,a)=>n+a.loss,0),-3)
})
test('one sustained rotation or balance has only one credit per overlapping interval',()=>{
 const list=[{t:5,code:'pencheSpin',start:4,end:7},{t:6.5,code:'pencheTurn',start:5.5,end:8},{t:9,code:'brief',start:8.6,end:11},{t:10.5,code:'brief',start:9.5,end:11.4}]
 assert.deepEqual(reconcile(list).events.map(a=>a.code),['pencheTurn','brief'])
 assert.equal(scorecard(list).net,200)
 assert.equal(scorecard(list,undefined,{a:10000,app:0}).result.total,20200)
})
test('two flights with a real landing survive even 0.65 s apart',()=>{
 const seq=[{...ground,t:.7},f,{...f,t:1.04,wide:160},{...ground,t:1.33},{...f,t:1.65},{...f,t:1.7,wide:158},{...ground,t:1.92}]
 const events=detect(seq)
 assert.deepEqual(events.map(e=>e.code),['split','split'])
 assert.equal(scorecard(events).result.body,600)
})
test('both knees in one action share one deduction while feet, arms and apparatus stay independent',()=>{
 const list=['knee','knee','foot','elbow','split','daHoop'].map((code,i)=>({t:2,code,side:i?'오른쪽':'왼쪽'}))
 const s=scorecard(list)
 assert.equal(s.taken.size,5)
 assert.equal(s.skipped.size,1)
 assert.equal(s.net,200)
 assert.equal(scorecard(list,undefined,{a:10000}).result.total,20200)
 assert.equal(sceneGroups(list).length,1)
})
test('late scoring survives a dense timeline',()=>{
 const list=Array.from({length:255},(_,i)=>({code:'reach',x:.5,y:.5,t:i}))
 list.push({code:'passe',t:260,x:.5,y:.4})
 assert.equal(validEvents(list,270,true).at(-1).code,'passe')
})

import {detailTargets} from './public/analyze.mjs'
import {equipmentEvents} from './public/apparatus.mjs'

test('an oblique airborne split needs two agreeing flanks and a visible takeoff and landing',()=>{
 const peak={...f,tilt:8,flat:false,thighVisible:true,reliable:true,wide:174,extension:173,feet:.49}
 const before={...peak,t:.95,feet:.43,reliable:false,conf:.53,wide:168,extension:164}
 const after={...before,t:1.05,feet:.62}
 const seq=[{...ground,t:.72},before,peak,after,{...ground,t:1.32}]
 const graded=rows=>detect(rows).filter(e=>rules[e.code]).map(e=>e.code)
 assert.deepEqual(graded(seq),['split','splitSmall'])
 for(const i of [0,1,2,3,4])assert.deepEqual(graded(seq.filter((_,j)=>i!==j)),[])
 assert.deepEqual(graded(seq.map(a=>({...a,anchor:f.base}))),[])
})

test('a supported passé survives intermittent ankle occlusion but walking does not score',()=>{
 const rows=Array.from({length:8},(_,i)=>({...f,t:i/9,ratio:1,anchor:f.base,tilt:4,wide:78,height:-.12,
  supportAngle:171,supportSide:'오른쪽',bend:i%2?undefined:43,extension:i%2?undefined:9,flat:false,reliable:i===0}))
 assert.deepEqual(detect(rows).map(e=>e.code),['passe'])
 assert.ok(!detect(rows.map((a,i)=>({...a,anchor:{x:.2+i*.07,y:.9}}))).some(e=>rules[e.code]))
 assert.deepEqual(detect(rows.map(a=>({...a,reliable:false}))).map(a=>a.code),['passeForm'])
 assert.equal(detect(rows.slice(0,4)).length,0)
})

test('opposite supported penché shapes need repeated direction changes and a return',()=>{
 const rows=Array.from({length:14},(_,i)=>{
  const dir=Math.floor(i/4)%2?-1:1,peak=i===1||i===5
  return {...f,t:i/10,conf:.75,ratio:1,tilt:112,shoulders:{x:f.hips.x+dir*.18,y:.47},height:1.1,
   anchor:peak?f.base:undefined,wide:peak?172:undefined,form:peak?'penche':'',flat:false}
 })
 assert.deepEqual(rotationSequences(rows).map(a=>a.code),['pencheTurn'])
 assert.equal(rotationSequences(rows.map(a=>({...a,shoulders:f.knee}))).length,0)
 assert.ok(!rotationSequences(rows.slice(0,8)).some(a=>rules[a.code]))
})

test('turning splits do not earn credit from one change of direction',()=>{
 const rows=Array.from({length:6},(_,i)=>({...f,t:i/10,tilt:75,conf:.65,ratio:1,shoulders:f.knee,
  line:{dir:i<3?1:-1,tip:true,base:f.base,upper:f.leg},anchor:f.base,flat:false}))
 assert.deepEqual(detect(rows).map(e=>e.code),['inclineTurn'])
 assert.equal(scorecard(detect(rows)).result.total,0)
 assert.equal(rotationSequences(rows.map(a=>({...a,line:{...a.line,base:null}}))).length,0)
})

test('reaching down requires visible recovery and remains unscored until confirmed',()=>{
 const rows=Array.from({length:11},(_,i)=>({...f,t:i/10,shoulders:f.knee,wide:15,tilt:i>3&&i<7?103:20,
  ratio:1,reach:-1.1,wrist:{x:.3,y:.86},anchor:f.base,flat:false}))
 const review=detect(rows).filter(e=>e.code==='dropReview')
 assert.equal(review.length,1)
 assert.equal(scorecard(review).result.total,0)
 assert.deepEqual(reviewImpact(review,review[0],undefined,{},confirmations.dropReview).map(i=>i.delta),[-500,-700,-1000])
 assert.ok(!detect(rows.slice(0,7)).some(e=>e.code==='dropReview'))
 assert.ok(!detect(rows.map(a=>({...a,tilt:Math.max(135,a.tilt)}))).some(e=>e.code==='dropReview'))
})

test('one moving shaft, no direction reversal or hand swap, is reviewable once',()=>{
 const path=[0,1.4,2.8,4.2].map((a,i)=>({t:.1*i,x:.25+.06*i,y:.6,dx:Math.cos(a),dy:Math.sin(a),hand:4,ratio:1,size:.2,r:0,score:550}))
 assert.deepEqual(equipmentEvents(path).map(e=>e.code),['circleReview'])
 assert.ok(!equipmentEvents(path.map((a,i)=>({...a,hand:i%2}))).some(e=>e.code==='circleReview'))
 const shake=[path[0],path[1],{...path[2],dx:1,dy:0}]
 assert.ok(!equipmentEvents(shake).some(e=>e.code==='circleReview'))
})

test('an occluded leg gets a bounded second pass, clear footage and planned jumps do not',()=>{
 const seq=Array.from({length:9},(_,i)=>({...f,t:i/9,conf:.7,tilt:79,anchor:f.base,ratio:1,
  line:{base:f.base,tip:i===4}}))
 assert.equal(detailTargets(seq,9).length,1)
 assert.equal(detailTargets(seq,9,[seq[4]]).length,0)
 assert.equal(detailTargets(seq.map(a=>({...a,line:{...a.line,tip:true}})),9).length,0)
})

test('same observation by reference and overlapping alternate balance names cannot count twice',()=>{
 const e={t:2,start:1,end:2.7,code:'sideHelp'}
 assert.equal(scorecard([e,e]).result.body,400)
 assert.equal(scorecard([e,{t:2.6,start:1.4,end:2.9,code:'horizontal'}]).taken.size,1)
 assert.deepEqual(reconcile([{...e,code:'split',flight:true},{...e,code:'splitLarge',t:2.52,flight:true}]).events.map(a=>a.code),['splitLarge'])
})

import {rotationRule} from './public/core.mjs'
import {endingCue,fallTracker} from './public/apparatus.mjs'
import {rhythmEvents,envelope,accents} from './public/music.mjs'
test('reported 125 second hoop recording always has numeric panels and a total',()=>{
 const rows=['split','knee','brief'].map((code,i)=>({code,t:i*5+20}))
 const pending=Array.from({length:11},(_,i)=>({code:'passReview',t:35+i*6}))
 const previous={a:4200,body:9100,e:700,app:1300,actual:17100,p:200,judged:{a:5000},series:'legacy'}
 const c=scorecard([...rows,...pending],undefined,previous)
 assert.deepEqual(c.result,{body:300,app:0,d:300,a:10000,e:9600,p:0,total:19900})
 assert.equal(c.net,-100)
 assert.equal(c.taken.size,3)
 assert.deepEqual(scorecard(rows).result,c.result)
})
test('loss at the end has one E deduction. Separate boundary, fall and music penalties survive',()=>{
 const events=['dropEnd','drop1','dropOut','catch3','catchBody','lineOut','fall','endMusic','endMusic'].map((code,i)=>({code,t:89+i*.05}))
 const s=scorecard(events)
 assert.equal(s.result.e,8300)
 assert.equal(s.result.p,300)
 assert.equal(s.result.a,9700)
 assert.deepEqual([...s.taken.keys()].map(a=>a.code),['dropEnd','lineOut','fall','endMusic'])
 assert.equal(s.result.total,17700)
 assert.equal(scorecard([{code:'dropFinalReview',t:2}]).result.total,0)
 assert.equal(scorecard([{code:'dropLoose',t:2}]).result.total,0)
 assert.equal(scorecard([{code:'dropEnd',t:89}],undefined,{to:88}).result.total,0)
 assert.equal(scorecard([{code:'dropEnd',t:89},{code:'drop0',t:70}]).result.e,8500)
 assert.deepEqual(['drop0','drop1','drop2','dropEnd','dropOut','dropSpare'].map(code=>scorecard([{code,t:2}]).result.e),[9500,9300,9000,9000,9000,9000])
})
test('loss invalidates a DB inside the interval, not a previous completed rotation',()=>{
 const spin={code:'pencheTurn',t:2,start:1,end:3,rotations:2}
 assert.equal(scorecard([spin,{code:'dropEnd',t:2.77}]).result.d,0)
 assert.equal(scorecard([spin,{code:'dropEnd',t:3.2}]).result.d,600)
 const fo={code:'fouettePair',rotations:5,t:1}
 assert.equal(scorecard([fo],e=>rotationRule(e)).result.body,600)
 assert.equal(scorecard([{...fo,rotations:2}]).result.body,300)
 assert.equal(scorecard([{...fo,rotations:700}]).result.body,300)
})
test('floor roll, detached hoop and held hoop are different observations',()=>{
 const row=(x,y,i,gap,ground)=>({x,y,t:i*.2,bx:x*10,by:y*10,r:.1,ratio:1,size:.1,inside:0,score:48,free:gap>.52,gap,ground})
 const fall=[row(.4,.45,0,.12,-1.1),row(.42,.51,1,.59,-.5),row(.44,.56,2,.85,0)]
 assert.deepEqual(equipmentEvents(fall).map(a=>a.code),['dropLoose'])
 assert.ok(!equipmentEvents(fall.map(a=>({...a,free:false}))).some(a=>a.code==='dropLoose'))
 assert.ok(!equipmentEvents(fall.slice(0,2)).some(a=>a.code==='dropLoose'))
 const roll=[.3,.37,.44].map((x,i)=>row(x,.7,i,.22,.04))
 assert.deepEqual(equipmentEvents(roll).map(a=>a.code),['floorRollReview'])
 assert.deepEqual(equipmentEvents(roll.map(e=>({...e,x:.3}))),[])
})
test('local ball feature crosses the wrist gap and approaches the floor, not just a vanishing hand',()=>{
 function testMotion(ys,missing=false){
  const tracker=fallTracker('볼')
  for(const [i,y] of ys.entries()){
   const gray=new Uint8Array(160*160).fill(210)
   for(let a=0;a<160;a++)for(let b=0;b<160;b++)if(Math.hypot(a-66,b-y)<=6)gray[a+b*160]=25
   const hands=[{x:60,y:60},{x:125,y:60}]
   tracker.read(gray,160,30,missing?hands.slice(0,1):hands,100,[],{t:i*.11,size:30/160,ratio:1},p=>({sx:p.x/160,sy:p.y/160}))
  }
  return tracker.events
 }
 assert.deepEqual(testMotion([60,73,93]).map(a=>a.code),['dropPath'])
 assert.deepEqual(testMotion([60,60,60]),[])
 assert.deepEqual(testMotion([60,73,93],true),[])
 assert.deepEqual(testMotion([60,73,220]),[])
})
test('end suggestion follows a moving sequence, never changes time penalties',()=>{
 const rows=Array.from({length:24},(_,i)=>({t:80+i*.1,hips:{x:.5,y:.4},shoulders:{x:.5,y:.3},size:.1,ratio:1,conf:.7,wide:i<8?95:12,tilt:10}))
 assert.equal(endingCue(rows,86).t,80.8)
 assert.equal(endingCue(rows.slice(8),86),undefined)
})
test('timing needs regular music, several offsets to score and no half-beat penalty',()=>{
 const beats=Array.from({length:12},(_,i)=>({t:.5*i}))
 const hits=[1,1.5,2].map(t=>({t:t+.18,x:.5,y:.4,conf:.66}))
 assert.deepEqual(rhythmEvents(hits.slice(0,1),beats).map(a=>a.code),['rhythmReview'])
 assert.deepEqual(rhythmEvents(hits,beats).map(a=>a.code),['rhythm'])
 assert.deepEqual(rhythmEvents(hits.map(a=>({...a,t:a.t+.07})),beats),[])
 assert.deepEqual(rhythmEvents(hits,[]),[])
 const e=envelope(6)
 e.add(new Float32Array(6000),1000,0)
 assert.deepEqual(accents(e.read()),[])
})

test('an exposed high ankle can link to knee and foot evidence but cannot alone award a balance',()=>{
 const rows=Array.from({length:9},(_,i)=>({
  t:i/10,hips:f.hips,size:f.size,ratio:1,tilt:75,conf:.45,shoulders:f.knee,leg:f.leg,height:.94,
  anchor:i===3?f.base:null,wide:i===4?169:undefined,line:i===4?{dir:1,upper:f.leg,tip:true}:null
 }))
 assert.deepEqual(detect(rows).map(e=>e.code),['inclineReview'])
 for(const s of [rows.map(a=>({...a,anchor:null})),rows.map(a=>({...a,height:.11})),rows.slice(0,5)])
  assert.ok(!detect(s).some(e=>e.code==='inclineReview'||rules[e.code]))
 const supported=rows.map((a,i)=>({...a,height:i===4?.94:-.9,anchor:f.base,wide:i===2?152:a.wide,extension:170}))
 assert.deepEqual(detect(supported).map(e=>e.code),['inclineReview'])
})
test('a closed ring is not an ordinary bent knee and obscured hands need review',()=>{
 const p=withPoints([[0,.68,.51],[11,.62,.53],[12,.66,.57],[15,.7,.79],[16,.78,.34],[25,.48,.4],[27,.65,.51]])
 const run=()=>detect(Array.from({length:12},(_,i)=>features(p,1,i/10))).map(e=>e.code)
 assert.deepEqual(run(),['ringFree'])
 p[16].visibility=.1
 assert.deepEqual(run(),['inclineReview'])
 p[0].visibility=.1
 assert.ok(!run().includes('ringFree'))
})
test('an upright split must show both hands clearly to infer no assistance',()=>{
 const p=withPoints([[15,.3,.52],[16,.68,.52],[25,.48,.42],[27,.48,.27]])
 const run=()=>detect(Array.from({length:12},(_,i)=>features(p,1,i/10))).map(e=>e.code)
 assert.deepEqual(run(),['uprightFree'])
 p[16].visibility=.12
 assert.ok(!run().includes('uprightFree'))
})
test('cartwheel through a hidden ankle requires a crossing and several supported views',()=>{
 const rows=[48,107,145,161,174,158,126,103,35].map((tilt,i)=>({
  t:i/10,tilt,hips:f.hips,shoulders:{x:i<4?.56:.24,y:.52},ratio:1,size:.2,conf:.55,wrist:f.base,
  reach:-.95,wide:i===4?170:undefined,leg:f.leg
 }))
 assert.deepEqual(detect(rows).map(e=>e.code),['cartwheel'])
 assert.ok(!detect(rows.map(a=>({...a,reach:0}))).some(e=>e.code==='cartwheel'))
 assert.ok(!detect(rows.map(a=>({...a,shoulders:f.knee}))).some(e=>e.code==='cartwheel'))
})

import {bodyAccents,rhythmAnalysis} from './public/music.mjs'
test('bass obscured by a louder tone on the right channel is review only',()=>{
 const rate=16000,meter=envelope(6)
 const data=Float32Array.from({length:rate*6},(_,i)=>{
  const t=i/rate
  return .25*Math.sin(t*2*Math.PI*1500)+(t%.5<.12?.06*Math.sin(t*2*Math.PI*60):0)
 })
 for(let i=0;i<data.length;i+=1024){
  const part=data.subarray(i,i+1024)
  meter.add(new Float32Array(part.length),rate,i/rate,part)
 }
 const beats=accents(meter.read())
 assert.equal(beats.length,11)
 const hits=[1.5,2,2.5].map(t=>({t:t+.2,x:.5,y:.4,conf:.8}))
 const r=rhythmAnalysis(hits,beats)
 assert.equal(r.compared,3)
 assert.deepEqual(r.events.map(e=>e.code),['rhythmReview'])
 assert.equal(rhythmAnalysis(hits.map(a=>({...a,t:a.t-.2})),beats).aligned,3)
})
test('a rhythmic run is scored once and extra clicks never create automatic deductions',()=>{
 const beats=Array.from({length:16},(_,i)=>({t:.5*i,strength:1}))
 const hits=beats.slice(2,10).map(a=>({t:a.t+.18,x:.5,y:.4,conf:.8}))
 assert.deepEqual(rhythmEvents(hits,beats).map(e=>e.code),['rhythm'])
 assert.deepEqual(rhythmEvents([hits[0],hits[0],hits[0]],beats).map(e=>e.code),['rhythmReview'])
 const extra=beats.flatMap(b=>[b,{t:b.t+.3,strength:.4}])
 assert.deepEqual(rhythmEvents(hits,extra),[])
 const pulses=beats.flatMap((b,i)=>i%3?[b]:[b,{t:b.t+.33,strength:.4}])
 assert.ok(rhythmEvents(hits,pulses).every(e=>e.code!=='rhythm'))
})
test('an arm peak needs consistent wrist identity and continuous frames',()=>{
 const rows=[.1,.2,.5,1,.5,.2,.1].map((reach,i)=>({
  t:i*.1,hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},size:.1,ratio:1,tilt:0,
  wrist:{x:.6,y:.4-reach*.1},wristSide:'오른쪽',reach,conf:.74
 }))
 assert.equal(bodyAccents(rows).length,1)
 assert.deepEqual(bodyAccents(rows.map((r,i)=>i<3?{...r,wristSide:'왼쪽'}:r)),[])
 assert.deepEqual(bodyAccents([rows[0],rows[3],rows[6]]),[])
})

import {clubPair,autoEquipmentEvents} from './public/apparatus.mjs'
test('track each club even with unequal contrast, reject lines extending across the scene',()=>{
 const image=new Uint8Array(240*240).fill(184)
 const hands=[{x:74,y:120,index:4,elbow:{x:95,y:120}},{x:161,y:120,index:5,elbow:{x:141,y:120}}]
 for(let i=0;i<27;i++){image[120*240+74-i]=120;image[120*240+161+i]=158}
 const pair=clubPair(image,240,240,30,hands)
 assert.deepEqual(pair.map(p=>p.hand),[4,5])
 assert.ok(pair[0].dx<-.95&&pair[1].dx>.95)
 image.fill(184)
 image.fill(100,120*240,121*240)
 assert.deepEqual(clubPair(image,240,240,30,hands),[])
})
test('same-hand arc survives horizontal travel while an isolated pair of round signs cannot hide repeated club evidence',()=>{
 const path=[-90,-180,-248].map((degrees,i)=>{
  const angle=degrees*Math.PI/180
  return {t:[0,.33,.56][i],x:[.76,.59,.48][i],y:[.38,.33,.47][i],bx:[1.3,-.3,-1][i],by:[-1.6,-2.1,-.8][i],
   dx:Math.cos(angle),dy:Math.sin(angle),hand:4,ratio:1,size:.1,r:0,score:530}
 })
 assert.deepEqual(equipmentEvents(path).map(e=>e.code),['circleReview'])
 assert.ok(!equipmentEvents(path.map((p,i)=>({...p,t:i*.65}))).some(e=>e.code==='circleReview'))
 assert.ok(!equipmentEvents(path.map((p,i)=>({...p,bx:i===1?7:p.bx}))).some(e=>e.code==='circleReview'))
 const signs=[1,4].flatMap(t=>[0,1].map(i=>({t:t+i*.2,x:.2+.04*i,y:.4,bx:.5*i,by:.1,size:.1,r:.1,ratio:1,inside:0,gap:.1,score:42})))
 const tripled=[0,3,6].flatMap(t=>path.map(p=>({...p,t:p.t+t})))
 assert.deepEqual(autoEquipmentEvents([...tripled,...signs].sort((a,b)=>a.t-b.t)).map(e=>e.code),Array(3).fill('circleReview'))
})
test('high frame rate hoop release traces through multiple free frames, never scores an unseen landing',()=>{
 const fall=[0,.25,.54,.74,1].map((k,i)=>({x:.4,y:.45+.11*k,t:89+i*.10,bx:1,by:1.1*k,r:.1,ratio:1,size:.1,inside:0,score:48,
  free:i>=2,gap:.12+.8*k,ground:k-1}))
 const hits=equipmentEvents(fall)
 assert.deepEqual(hits.map(e=>e.code),['dropLoose'])
 assert.equal(hits[0].start,89)
 assert.ok(!equipmentEvents(fall.slice(0,3)).some(e=>e.code==='dropLoose'))
 assert.ok(!equipmentEvents(fall.map((p,i)=>({...p,inside:i===2?2:0}))).some(e=>e.code==='dropLoose'))
 assert.ok(!equipmentEvents(fall.map(p=>({...p,free:false}))).some(e=>e.code==='dropLoose'))
})
test('a distant high-contrast circle cannot hide a partially visible hoop at the hand',()=>{
 const image=new Uint8Array(240*240).fill(180)
 for(let x=0;x<240;x++)for(let y=0;y<240;y++){
  if(Math.abs(Math.hypot(x-54,y-120)-30)<1.5)image[x+y*240]=15
  if(Math.abs(Math.hypot(x-184,y-120)-30)<1.1&&y>94)image[x+y*240]=115
 }
 const match=hoop(image,240,240,30,[{x:154,y:120}])
 assert.ok(match&&Math.abs(match.x-184)<3)
})
test('one occluded wrist during a descent preserves the track but never proves impact',()=>{
 function track(missing){
  const tracker=fallTracker('볼')
  for(const [i,y] of [60,70,81,93].entries()){
   const image=new Uint8Array(160*160).fill(210)
   for(let a=60;a<=72;a++)for(let b=y-6;b<=y+6;b++)if(Math.hypot(a-66,b-y)<=6)image[a+b*160]=25
   const hands=[{x:60,y:60},{x:125,y:60}]
   tracker.read(image,160,30,missing.includes(i)?hands.slice(0,1):hands,100,[],{t:i*.10,size:30/160,ratio:1},p=>({sx:p.x/160,sy:p.y/160}))
  }
  return tracker.events.map(e=>e.code)
 }
 assert.deepEqual(track([2]),['dropPath'])
 assert.deepEqual(track([1,2]),[])
 assert.deepEqual(track([3]),[])
})

import {sampleSize,recoveryTargets,jumpTargets,routineWindow,bridgeTargets,reviewJumps,checkedScenes} from './public/analyze.mjs'
import {combineViews} from './public/pose.mjs'
test('preserve high-resolution pixels in both orientations without upscaling',()=>{
 assert.deepEqual(sampleSize(1920,1080,'auto'),{w:1920,h:1080})
 assert.deepEqual(sampleSize(1216,1920,'auto'),{w:1216,h:1920})
 assert.deepEqual(sampleSize(2160,3840,'fine'),{w:1440,h:2560})
 assert.deepEqual(sampleSize(640,360,'auto'),{w:640,h:360})
 assert.deepEqual(sampleSize(1920,1080,'fast'),{w:960,h:540})
})
test('merge distinct confident endpoints only for the same athlete and sample',()=>{
 const view=(p,t=1)=>({p,f:features(p,1,t)})
 const left=pose(),right=pose()
 left[27].visibility=.08;right[28].visibility=.14
 const a=view(left),b=view(right)
 assert.ok(combineViews(a,b,1).f.reliable)
 assert.equal(combineViews(a,view(right,2),1),a)
 const offset=right.map(p=>({...p,x:p.x+.24}))
 assert.equal(combineViews(a,view(offset),1),a)
 const bad=pose();bad[27].x=.01;bad[28].visibility=.14
 assert.equal(combineViews(a,view(bad),1).p[27].visibility,.08)
})
test('tracking gaps re-open pixels only when both sides support the same subject',()=>{
 const a={...features(pose(),1,0),tilt:60},b={...a,t:.3}
 assert.equal(recoveryTargets([a,null,null,b],10).length,1)
 assert.deepEqual(recoveryTargets([a,null,null,b],10,[a]),[])
 assert.deepEqual(recoveryTargets([a,null,null,{...b,size:.3}],10),[])
 const rows=[a,...Array(28).fill(null),{...b,t:2.9}]
 assert.ok(bridgeTargets(rows,10).length>=6)
 assert.deepEqual(bridgeTargets([...rows.slice(0,-1),{...b,t:2.9,size:.4}],10),[])
 assert.deepEqual(bridgeTargets(rows.slice(0,-1),10),[])
})
test('obscured leap apex can be recovered from vertical motion and does not earn automatic credit',()=>{
 const a={...features(pose(),1,0),t:0,feet:.82,anchor:{x:.5,y:.82}}
 const rising=t=>({...a,t,anchor:null,feet:null,wide:null,hips:{x:.5,y:.44}})
 const rows=[a,rising(.1),rising(.2),null,rising(.4),{...a,t:.5}]
 assert.equal(jumpTargets(rows,10).length,1)
 const list=reviewJumps([],rows,10)
 assert.equal(list[0].code,'jumpReview')
 assert.equal(scorecard(list).taken.size,0)
 assert.deepEqual(reviewJumps([{code:'split',t:.25}],rows,10),[])
 assert.deepEqual(jumpTargets(rows.slice(1),10),[])
})
test('two projected legs can confirm a slanted airborne position near landing',()=>{
 const peak={...f,tilt:5,conf:.65,flat:false,thighVisible:true,reliable:true,wide:173,extension:174,bend:173,feet:f.hips.y+.70*f.size}
 const after={...peak,t:1.04,wide:160,extension:151,bend:160,feet:f.hips.y+1.21*f.size}
 const seq=[{...ground,t:.72},peak,after,{...ground,t:1.32}]
 assert.ok(detect(seq).some(e=>e.code==='split'))
 assert.ok(!detect(seq.map(g=>({...g,anchor:f.base}))).some(e=>e.code==='split'))
 assert.ok(!detect(seq.filter(g=>g!==peak)).some(e=>e.code==='split'))
})
test('an automatic window excludes replay while leaving the time penalty disabled',()=>{
 const seq=Array.from({length:1200},(_,i)=>({t:i/10,conf:.54,wide:18,tilt:4})).filter(f=>f.t<20||f.t>=26)
 const cue={t:115.6,weight:4}
 const window=routineWindow(seq,cue,203)
 assert.equal(window.from,26)
 assert.ok(window.to>115.6&&window.to<117)
 const c=scorecard([{t:28,code:'split'},{t:128,code:'turn'}],undefined,window)
 assert.equal(c.result.body,300)
 assert.equal(c.timeCost,0)
 assert.equal(routineWindow(seq,{...cue,weight:1},203),undefined)
 assert.equal(routineWindow(seq,cue,116),undefined)
})
test('empty, entirely pending or trimmed records have no unsupported 20 points',()=>{
 for(const events of [[],[{code:'dropFinalReview',t:44}],[{code:'motion',t:1}],[{code:'knee',t:99}]]){
  const c=scorecard(events,undefined,{to:80})
  assert.equal(c.has,false)
  assert.deepEqual(c.result,{body:0,app:0,d:0,a:0,e:0,p:0,total:0})
 }
})
test('a single confirmed loss scores once without any other panel input',()=>{
 const c=scorecard([{code:'dropEnd',t:89},{code:'dropEnd',t:89.1}])
 assert.deepEqual(c.result,{body:0,app:0,d:0,a:10000,e:9000,p:0,total:19000})
 assert.equal(c.taken.size,1)
})
test('whole-exercise artistry alternatives are exclusive and missing-element limits apply',()=>{
 const rows=['characterSome','characterFew','bodySome','bodyFew','faceFew','faceFew','danceMissing','danceMissing','danceMissing','dynamicMissing','dynamicMissing','dynamicMissing','continuity','continuity'].map((code,i)=>({code,t:i*4}))
 const c=scorecard(rows)
 assert.equal(c.entries.a.length,8)
 assert.equal(c.result.a,7000)
 assert.equal(c.skipped.size,6)
})
test('AI requires separate apparatus criteria and cannot assess music from silent stills',()=>{
 const e={x:.5,y:.5,t:2,code:'daHoop',why:'후프 안쪽을 통과함'}
 assert.equal(checkedScenes([{...e,criteria:['팔 아래','팔 아래']}],true)[0].code,'passReview')
 assert.equal(checkedScenes([{...e,criteria:['다리 아래','시야 밖']}],true)[0].code,'daHoop')
 assert.deepEqual(checkedScenes([{...e,code:'endMusic'}],false),[])
 assert.equal(checkedScenes([{...e,code:'fouettePair',rotations:4}],true)[0].rotations,4)
 assert.deepEqual(checkedScenes([{...e,code:'__proto__'},null],true),[])
})

import {jumpedTrack} from './public/pose.mjs'
test('the global search may not switch to the stands within a tenth of a second',()=>{
 const a={t:2.1,size:.05,hips:{x:.48,y:.71}}
 assert.ok(jumpedTrack(a,{t:2.2,hips:{x:.91,y:.35}},.633))
 assert.ok(!jumpedTrack(a,{t:2.2,hips:{x:.44,y:.69}},.633))
 assert.ok(!jumpedTrack(a,{t:3.5,hips:{x:.91,y:.35}},.633))
})
test('a sub-second horizontal split requires a fixed support and both transitions',()=>{
 const line={base:f.base,upper:f.leg,tip:true,dir:1,gap:1}
 const rows=[0,.04,.08,.12,.20,.28].map(d=>({...f,t:1+d,ratio:1,conf:.6,wide:174,tilt:69,shoulders:f.knee,line}))
 const transition=t=>({...f,t,tilt:28,wide:75,ratio:1,shoulders:f.knee,conf:.61})
 const scored=seq=>detect(seq).filter(e=>rules[e.code]).map(e=>e.code)
 assert.deepEqual(scored([transition(.86),...rows,transition(1.43)]),['brief'])
 assert.deepEqual(scored([transition(.86),...rows]),[])
 assert.deepEqual(scored([transition(.4),...rows,transition(1.81)]),[])
})
test('known bonuses and deductions can lead to either side of 20 without bias from the judged sheet',()=>{
 for(const [a,e,total] of [[6900,7200,17100],[8750,8650,20400],[9300,9300,21600]]){
  const c=panelTotal({body:1900,app:1100,a,e,p:0})
  assert.equal(c.total,total)
 }
})

import {executionChecks} from './public/core.mjs'
import {hoopDifficulty,ringEvidence,finishLoss} from './public/apparatus.mjs'
import {endTiming,musicStop,motionBeats} from './public/music.mjs'
import {assessRecording} from './public/analyze.mjs'
import {preferDetail} from './public/pose.mjs'
const highHold=()=>Array.from({length:9},(_,i)=>{
 const frame={...f,t:i/10+1,size:.1,ratio:1,hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},
  leg:{x:.53,y:.42,visibility:.7},wrist:{x:.54,y:.32},reach:1.2,anchor:{x:.49,y:.67},base:{x:.49,y:.67},
  flat:false,height:.84,tilt:6,conf:.61,thighVisible:true,wide:i===0||i===8?154:166,shape:'',
  supportSide:'왼쪽',bend:169,extension:i===0||i===8?157:168,supportAngle:172,reliable:true}
 if(i===4)frame.posture=[[.5,-1.9],[.41,-1.77],[0,.8],[.3,-.8],[-.1,1.7],[.4,-1.8]]
 if(i>0&&i<8&&i!==4)for(const k of ['extension','supportAngle','supportSide','bend','base','feet','reliable'])delete frame[k]
 return frame
})
test('a planted upright balance survives ankle occlusion with independent shape and duration checks',()=>{
 const held=highHold()
 const e=detect(held)
 assert.deepEqual(e.map(a=>a.code),['balance','balanceMedium','brief'])
 assert.equal(scorecard(e).net,-300)
 assert.deepEqual(assessRecording({frames:held,fps:10}).events,e)
 assert.equal(detect(held.slice(0,-1)).some(a=>a.code==='brief'),false)
 const long=held.map(f=>({...f,t:f.t*1.4}))
 assert.ok(detect(long).some(a=>a.code==='balance'))
 assert.ok(!detect(long).some(a=>a.code==='brief'))
 assert.ok(!detect(held.map(a=>({...a,posture:null}))).some(a=>rules[a.code]))
 assert.ok(!detect(held.map((a,i)=>({...a,anchor:{x:.41+.018*i,y:.67}}))).some(a=>rules[a.code]))
 assert.ok(!detect(held.filter(a=>a.t<1.4||a.t>1.7)).some(a=>rules[a.code]))
})
test('split series can begin with a diagonal, partially occluded leap only with both ground contacts',()=>{
 const peak={...f,t:1,wide:169,extension:149,bend:151,conf:.66,reliable:true,thighVisible:true,tilt:6,flat:true}
 const a={...ground,t:.7,anchor:f.base},b={...ground,t:1.31,anchor:f.base}
 const inside={...peak,t:1.03,wide:164,extension:undefined,bend:undefined,flat:false,reliable:false}
 const last={...peak,t:1.07,wide:166,extension:152,bend:164,flat:false}
 const first=[a,peak,inside,last,b]
 const list=detect([...first,{...f,t:1.78},{...f,t:1.83,wide:162},{...b,t:2.1}])
 assert.deepEqual(list.map(e=>e.code),['split','splitMedium','split'])
 for(const missing of [a,b,inside,peak,last])assert.ok(!detect(first.filter(a=>a!==missing)).some(e=>rules[e.code]))
 assert.ok(!detect(first.map(a=>({...a,anchor:f.base}))).some(e=>rules[e.code]))
})
test('one segment penalty per action, even on both sides, but two distinct flights are independent',()=>{
 const rows=[{t:1,code:'knee',start:.7,end:1.28,flight:true,side:'왼쪽'},
  {t:1.08,code:'knee',start:.7,end:1.28,flight:true,side:'오른쪽'},
  {t:1.61,code:'knee',start:1.31,end:1.9,flight:true,side:'왼쪽'}]
 assert.equal(scorecard(rows).result.e,9800)
})
test('a pivot can have visible execution evidence without inventing a complete turn',()=>{
 const e={t:1.3,start:1,end:2,code:'pencheSpin'}
 const a={...highHold()[4],t:1.3,tilt:108,wide:164,extension:176}
 const b={...a,t:1.4,wide:163,reliable:false,extension:null}
 const checks=rows=>executionChecks(rows,[e])
 assert.deepEqual(checks([a,b]).map(a=>a.code),['pivotMedium'])
 assert.equal(scorecard([e,...checks([a,b])]).result.d,0)
 assert.deepEqual(checks([a]),[])
 assert.deepEqual(checks([a,{...b,wide:178}]),[])
 assert.deepEqual(checks([a,{...b,thighVisible:false}]),[])
})
test('lateral elbow correction survives one occlusion but needs corroboration by both arms',()=>{
 const seq=Array.from({length:7},(_,i)=>({...features(pose(),1,i/10),conf:.7,wristSide:'오른쪽',
  elbowAngle:143,reach:.12,arm:[1,5].includes(i)?{min:143,max:179,up:false,side:'오른쪽',point:{x:.4,y:.5,visibility:.8}}:null}))
 assert.deepEqual(executionChecks(seq,[]).map(a=>a.code),['elbow'])
 assert.deepEqual(executionChecks(seq.slice(0,-2),[]),[])
 assert.deepEqual(executionChecks(seq.map((a,i)=>i===3?{...a,elbowAngle:180}:a),[]),[])
})
test('toe deductions need measured toe and heel on the same extended leg',()=>{
 const e={code:'split',flight:true,t:1,start:.72,end:1.3}
 const row={...f,conf:.7,ratio:1,reliable:true,foot:{side:'왼쪽',point:f.base,angle:119}}
 const checks=rows=>executionChecks(rows,[e]).map(a=>a.code)
 assert.deepEqual(checks([row,{...row,t:1.07}]),['foot'])
 assert.deepEqual(checks([row,{...row,t:1.07,foot:null}]),[])
 assert.deepEqual(checks([row,{...row,t:1.07,anchor:f.base}]),[])
 assert.equal(features(pose(),1,0).foot,undefined)
})
test('a hoop needs two distinct segments, a valid DB and an independent second criterion',()=>{
 const path=[0,1,2].map(i=>({x:.4+.06*i,y:.35,r:.1,ratio:1,size:.1,bx:.6*i,by:0,t:.9+.1*i,
  count:36,free:true,gap:.72,inMask:[0,1,5][i],outMask:[5,4,0][i]}))
 const db={code:'split',flight:true,t:1,start:.8,end:1.2,x:.5,y:.4}
 const da=hoopDifficulty(path,[db])
 assert.equal(da.length,1)
 const events=validEvents([db,...da],2,true)
 assert.equal(scorecard(events).result.d,500)
 assert.equal(scorecard(events.filter(e=>e.code==='daHoop')).result.d,0)
 assert.equal(scorecard([...events,{code:'drop0',t:1.12}]).result.d,0)
 assert.deepEqual(hoopDifficulty(path,[]),[])
 assert.deepEqual(hoopDifficulty(path.map(p=>({...p,inMask:p.inMask&1})),[db]),[])
 assert.deepEqual(hoopDifficulty(path.map(p=>({...p,free:false})),[db]),[])
 assert.deepEqual(hoopDifficulty(path.map(p=>({...p,inMask:undefined})),[db]),[])
 assert.equal(hoopDifficulty(path.map(p=>({...p,free:false,under:true,gap:.14})),[db]).length,1)
 const blank=ringEvidence({x:0,y:0,r:1},Array(12).fill(null),null)
 assert.ok(!blank.under&&!blank.inMask&&!blank.outMask&&!blank.clear)
})
test('hoop at the end needs a sustained, free and detached rim after the fall',()=>{
 const loss={t:80,code:'dropLoose'},end={t:80.2,weight:2.42}
 const path=Array.from({length:12},(_,i)=>({t:80+i/10,x:.42,y:.76,r:.07,ratio:1.5,ground:.05,free:true,clear:true,count:36}))
 assert.ok(finishLoss(loss,path,end,84))
 for(const key of ['free','clear'])assert.ok(!finishLoss(loss,path.map((a,i)=>i===6?{...a,[key]:false}:a),end,84))
 assert.ok(!finishLoss(loss,path.slice(0,6),end,84))
 assert.ok(!finishLoss(loss,path.map((p,i)=>({...p,x:p.x+i*.03})),end,84))
 assert.ok(!finishLoss({...loss,code:'floorRollReview'},path,end,84))
})
test('end of music requires a sustained silence and a separate, confident stop',()=>{
 const full=new Float32Array(4101).fill(.28)
 full.fill(0,4000)
 const end=musicStop({full}),beats=[77.5,78,78.5,79,79.5].map(t=>({t}))
 assert.equal(end,80)
 const pose={x:.5,y:.3,t:79.2,weight:2.6}
 assert.equal(endTiming(pose,end,beats,82).code,'endMusic')
 assert.equal(endTiming({...pose,t:79.9},end,beats,82),undefined)
 assert.equal(endTiming({...pose,weight:1},end,beats,82),undefined)
 full.fill(.09,4090)
 assert.equal(musicStop({full}),undefined)
})
test('one continuous arm sweep is a musical accent and multiple hits cannot be made from a single landing',()=>{
 const frames=[.42,.62,.96,1.37,.9,.65,.34].map((x,i)=>({t:i/10,ratio:1,size:.1,conf:.72,tilt:4,
  shoulders:{x:.4,y:.3},hips:{x:.4,y:.4},wrist:{x:.4+.1*x,y:.28,visibility:.8},wristSide:'왼쪽',reach:.2}))
 assert.equal(motionBeats(frames,[]).length,1)
 assert.equal(motionBeats(frames.slice(2,5),[]).length,0)
})
test('a second crop cannot move the gymnast or reuse another timestamp',()=>{
 const a={f:{...f,ratio:1,shoulders:{x:.4,y:.2},tilt:8,reliable:false,conf:.48}}
 const b={f:{...a.f,reliable:true,conf:.6}}
 assert.equal(preferDetail(a,b,1,true),b)
 for(const bad of [{t:5},{anchor:f.base},{hips:{x:.9,y:.5}},{tilt:85},{bend:100}]){
  assert.equal(preferDetail(a,{f:{...b.f,...bad}},1,true),a)
 }
})
test('a short gap at the apex is reread only when both hips visibly rise above ground',()=>{
 const frame=t=>({...features(pose(),1,t),t,reach:.3,wide:12,tilt:5,height:-.7})
 const left=frame(.1),right=frame(.4)
 const grounded=t=>({...frame(t),hips:{x:left.hips.x,y:left.hips.y+left.size*.4}})
 const seq=[grounded(0),left,null,null,right,grounded(.5)]
 const targets=recoveryTargets(seq,10)
 assert.equal(targets.length,1)
 assert.equal(targets[0].flight,true)
 assert.equal(targets[0].t,.25)
 assert.equal(recoveryTargets(seq.slice(1),10).length,0)
 assert.equal(recoveryTargets([frame(0),left,null,null,right,frame(.5)],10).length,0)
 assert.equal(detect(seq).some(e=>rules[e.code]),false)
})
test('a saved summary alone cannot add a music penalty, and sparse timing never means automatic faults',()=>{
 const seq=highHold()
 const music={beats:250,compared:5,aligned:0,hits:17}
 const replay=assessRecording({frames:seq,music})
 assert.deepEqual(replay.music,music)
 assert.equal(scorecard(replay.events).result.a,10000)
 const onsets=Array.from({length:10},(_,i)=>[i/2,1,null,null])
 const r=assessRecording({frames:seq,onsets,music})
 assert.equal(r.music.beats,10)
 assert.equal(scorecard(r.events).result.a,10000)
})
test('a sudden change of camera scale cannot prove a pivot error',()=>{
 const a={...highHold()[4],t:1.4,tilt:111,wide:169}
 const b={...a,t:1.5,size:a.size*2}
 assert.deepEqual(executionChecks([a,b],[{code:'pencheSpin',t:1.4,start:1,end:2}]),[])
})
test('a fully reconstructed hold supersedes an apparent short hold over a visible fragment',()=>{
 const sample=highHold()[4]
 const rows=Array.from({length:13},(_,i)=>({...sample,t:1+i/10,shape:i>=2&&i<=8?'balance':''}))
 const events=detect(rows)
 assert.equal(events.filter(e=>e.code==='balance').length,1)
 assert.equal(events.filter(e=>e.code==='brief').length,0)
 assert.ok(events.some(e=>e.code==='balanceMedium'))
})

import {executionTargets,replayMeasurements} from './public/analyze.mjs'
import {sceneLists} from './public/review.mjs'
test('remaining E, E deductions and A deductions are distinct even with many reviews',()=>{
 const faults=[{code:'elbow',t:10},{code:'rhythm',t:13},{code:'lineOut',t:56}]
 const noise=Array.from({length:99},(_,i)=>({code:'hoopTrace',t:1.1*i}))
 const s=scorecard([...noise,...faults])
 assert.equal(s.result.e,9900)
 assert.deepEqual(s.deductions,{e:100,a:100})
 assert.equal(s.result.p,300)
 assert.equal(s.result.total,19500)
 assert.deepEqual(scorecard(noise).deductions,{e:0,a:0})
 assert.deepEqual(scorecard(faults,undefined,{from:12,to:20}).deductions,{a:100,e:0})
})
test('one continuous elbow fault is a single observation across frame rates and long holds',()=>{
 const frame={...features(pose(),1,0),arm:{min:143,max:173,up:true,point:{x:.6,y:.4},side:'오른쪽'}}
 for(const fps of [5,10,18,30]){
  const rows=Array.from({length:fps*8},(_,i)=>({...frame,t:i/fps}))
  const events=detect(rows)
  assert.equal(events.filter(e=>e.code==='elbow').length,1)
  assert.equal(scorecard(events).deductions.e,100)
  assert.equal(detect(rows.slice(0,Math.ceil(.12*fps))).filter(e=>e.code==='elbow').length,0)
  const separate=rows.map(f=>f.t>2&&f.t<3?{...f,arm:{...f.arm,min:178}}:f)
  assert.equal(detect(separate).filter(e=>e.code==='elbow').length,2)
 }
})
test('group repeated knee and foot faults by one-leg element without erasing independent faults',()=>{
 const pivot={code:'turn',t:4,start:2,end:7}
 const repeated=Array.from({length:99},(_,i)=>({code:i%2?'supportKnee':'knee',t:2+i*.05}))
 const separate=[{code:'foot',t:2.2},{code:'foot',t:5.7},{code:'dropEnd',t:80}]
 const s=scorecard([pivot,...repeated,...separate])
 assert.equal(s.entries.e.length,3)
 assert.equal(s.deductions.e,1200)
 const b={code:'passe',t:7.5,start:7.1,end:8.1}
 assert.equal(scorecard([pivot,b,{code:'knee',t:6.85},{code:'supportKnee',t:7.3}]).entries.e.length,2)
})
test('a single occluded ankle cannot hide or independently establish persistent support knee flexion',()=>{
 const rows=highHold().map(f=>({...f,plant:{side:'왼쪽',point:f.knee,angle:148}}))
 const e={code:'balance',t:1.4,start:1,end:1.8}
 const knees=rows=>executionChecks(rows,[e]).filter(a=>a.code==='supportKnee')
 assert.equal(knees(rows).length,1)
 assert.equal(knees(rows.map((a,i)=>i===3?a:{...a,plant:null})).length,0)
 assert.equal(knees(rows.map((a,i)=>i===4?{...a,plant:{...a.plant,angle:176}}:a)).length,0)
 assert.equal(knees(rows.map((a,i)=>({...a,anchor:{x:.2+i*.1,y:.5}}))).length,0)
 assert.equal(executionChecks(rows,[e,{code:'knee',t:1.3}]).length,0)
})
test('request extra pixels only on a plausible, sparse joint track',()=>{
 const rows=highHold().map((a,i)=>({...a,plant:[3,4].includes(i)?{angle:147,point:a.knee,side:'오른쪽'}:undefined}))
 const shots=executionTargets(rows,10)
 assert.equal(shots.length,1)
 assert.equal(executionTargets(rows,10,shots).length,0)
 assert.equal(executionTargets(highHold(),10).length,0)
 assert.equal(executionTargets(rows.map(a=>({...a,conf:.18})),10).length,0)
})
test('hoop review needs one continuous directional crossing, never two disconnected rings',()=>{
 const path=[0,1,3,4,4].map((inside,i)=>({t:1+i/10,x:.2+.05*i,y:.5,r:.1,size:.1,ratio:1,
  bx:1.8-i*.55,by:0,gap:.1,score:40+i,inside}))
 const crossing=a=>equipmentEvents(a).filter(e=>e.code==='passReview')
 assert.equal(crossing(path).length,1)
 assert.equal(crossing(path.slice(0,3)).length,0)
 assert.equal(crossing(path.map((a,i)=>({...a,t:i<2?a.t:a.t+.31}))).length,0)
 assert.equal(crossing(path.map((a,i)=>({...a,inside:i===2?4:0}))).length,0)
 assert.equal(crossing(path.map(a=>({...a,inMask:1}))).length,0)
 assert.equal(crossing(path.map((a,i)=>({...a,inMask:i>1?3:0}))).length,1)
 assert.equal(scorecard(crossing(path)).taken.size,0)
})
test('weak shoulder swaps cannot propose a split turn or displace a measured balance',()=>{
 const rows=Array.from({length:13},(_,i)=>({...highHold()[4],t:i/10,wide:149,shape:'',reliable:false,thighVisible:false,
   facing:Math.floor(i/3)%2?.67:-.67}))
 assert.ok(!rotationSequences(rows).some(e=>e.code==='splitSpin'))
 assert.ok(rotationSequences(rows.map(f=>({...f,wide:166,thighVisible:true}))).some(e=>e.code==='splitSpin'))
})
test('only scoring decisions are on the main timeline and traces are never a review queue',()=>{
 const legacy=Array.from({length:12},(_,i)=>({code:'passReview',radius:.08,t:i*1.7,why:'검토'}))
 const events=[...legacy,{code:'balance',t:23},{code:'knee',t:23},{code:'lift',t:32},{code:'hoopTrace',t:37},
   {code:'passReview',start:40,end:40.5,radius:.09,t:40.5},{code:'dropFinalReview',t:79},{code:'dropFinalReview',t:115}]
 const lists=sceneLists(events,scorecard(events,undefined,{to:95}),e=>!!confirmations[e.code])
 assert.equal(sceneGroups(lists.scored).length,1)
 assert.deepEqual(lists.pending.map(e=>e.code),['passReview','dropFinalReview'])
 assert.deepEqual(lists.observed.map(e=>e.code),['lift'])
})
test('local JSON replay recomputes from raw frames and ignores stored totals and event injection',()=>{
 const d={fps:10,frames:highHold(),events:[{code:'dropEnd',t:1}],points:{e:100},result:{e:9900}}
 const result=replayMeasurements(d)
 assert.deepEqual(result.events,assessRecording(d).events)
 assert.equal(scorecard(result.events).deductions.e,600)
 assert.equal(result.readings.length,d.frames.length)
 assert.throws(()=>replayMeasurements({events:d.events}))
 assert.throws(()=>replayMeasurements({...d,frames:d.frames.slice().reverse()}))
 assert.throws(()=>replayMeasurements({...d,falls:d.events}))
})
import {visibleLegs} from './public/score.mjs'
test('leg visibility is a frame count restricted to the chosen interval',()=>{
 const rows=[{t:1,reliable:true},null,{t:2},{t:3,reliable:false},{t:4,reliable:true}]
 assert.deepEqual(visibleLegs(rows,2,4),{seen:3,clear:1})
 assert.equal(visibleLegs(rows,5,6),undefined)
 assert.equal(visibleLegs(undefined),undefined)
})
test('the visible supporting chain remains measurable with the opposite ankle behind the head',()=>{
 const p=pose()
 p[26]={x:.55,y:.415,visibility:.92}
 p[28].visibility=.05
 p[25]={x:.52,y:.68,visibility:.94}
 const a=features(p,1,.5)
 assert.equal(a.plant.side,'왼쪽')
 assert.ok(a.plant.angle>138&&a.plant.angle<155)
 assert.equal(a.feet,undefined)
 p[25].visibility=.28
 assert.equal(features(p,1,.6).plant,undefined)
})

import {locateFloor,boundaryEvents,validFloor} from './public/floor.mjs'
import {carpetLoss,carpetRim,resolveLoss} from './public/apparatus.mjs'
function borderData(xs,gear=false){
 const edge=[.8,.14,.8,.93]
 const floor=xs.map((_,i)=>({t:i/10,lines:[{edge,side:1,width:.007}]}))
 const frames=xs.map((x,i)=>({t:i/10,size:.12,tilt:5,conf:.7,ratio:1,hips:{x:x-.04,y:.56},shoulders:{x:x-.04,y:.44},
  contacts:[{x,y:.78,id:27}]}))
 const apparatus=gear?xs.map((x,i)=>({t:i/10,ratio:1,r:.11,size:.12,x,y:.67,ground:0,count:35})):[]
 return {floor,frames,apparatus,duration:xs.length/10,fps:10,type:'후프'}
}
test('finite tape detection on a mat, including a tilted narrow boundary, excludes empty carpet and decoration',()=>{
 const w=480,h=270,img=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++)img.set([196,187,177,255],i*4)
 const stripe=(from,to)=>{for(let x=from;x<to;x++)for(let j=0;j<2;j++)
  img.set([175,90,105,255],4*((Math.round(.14*x+195)+j)*w+x))}
 stripe(21,45)
 assert.equal(locateFloor(img,w,h).length,0)
 stripe(80,390)
 const lines=locateFloor(img,w,h)
 assert.ok(validFloor([{t:0,lines}]))
 assert.equal(lines.length,1)
 const [a,b,c,d]=lines[0].edge
 assert.ok(Math.abs((d-b)*h/((c-a)*w)-.14)<.012&&Math.abs(a*w-80)<6&&Math.abs(c*w-390)<6)
 assert.ok(!validFloor([{t:0,lines:[{edge:[0,0,1,2],width:.01,side:1}]}]))
})
test('line out needs a re-entry before another charge and rejects tape contact, a single excursion, cuts and exits',()=>{
 const row=[.66,.69,.7,.73,.764,.8,.84,.85,.848,.85]
 assert.equal(boundaryEvents(borderData(row)).events.length,1)
 assert.equal(boundaryEvents(borderData([...row,...row])).events.length,2)
 assert.equal(boundaryEvents(borderData(row),{t:.51}).events.length,0)
 assert.equal(boundaryEvents(borderData(row),null,{from:.5}).events.length,0)
 assert.equal(boundaryEvents(borderData(row.map(x=>Math.min(x,.807)))).events.length,0)
 assert.equal(boundaryEvents(borderData(row.slice(0,7))).events.length,0)
 const cut=borderData(row)
 cut.floor=cut.floor.filter(f=>f.t<.32||f.t>.72)
 assert.equal(boundaryEvents(cut).events.length,0)
 const high=borderData(row)
 for(const f of high.frames)if(f.t>.5){f.flat=true;f.wide=167}
 assert.equal(boundaryEvents(high).events.length,0)
})
test('simultaneous, independent body and hoop line calls both reach P, never from the hoop in flight',()=>{
 const d=borderData([.55,.57,.65,.7,.77,.8,.845,.851,.85,.86],true)
 const a=replayMeasurements(d),lines=a.events.filter(e=>e.code==='lineOut')
 assert.deepEqual(lines.map(e=>e.lineSubject).sort(),['body','gear'])
 assert.ok(lines.every(e=>e.edge.length===4))
 assert.equal(scorecard(a.events).result.p,600)
 assert.equal(scorecard([...a.events,...lines]).result.p,600)
 assert.equal(scorecard(a.events).result.e,10000)
 for(const p of d.apparatus)p.ground=-1
 assert.equal(scorecard(replayMeasurements(d).events).result.p,300)
 assert.throws(()=>replayMeasurements({...d,frames:[{...d.frames[0],contacts:'bad'}]}))
 assert.throws(()=>replayMeasurements({...d,floor:[{t:1,lines:[{}]}]}))
})
test('a pan moving the line and athlete together never becomes a line crossing',()=>{
 const data=borderData([.68,.7,.74,.766,.79,.81,.84,.86,.87,.88])
 data.floor.forEach((r,i)=>{const x=data.frames[i].contacts[0].x+.09;r.lines[0].edge=[x,.1,x,.93]})
 assert.deepEqual(boundaryEvents(data).events,[])
})
test('carpet hoop geometry requires a closed, unobstructed rim',()=>{
 const zone=new Uint8Array(240*240).fill(197)
 for(let i=0;i<zone.length;i++){
  const x=i%240-158,y=Math.floor(i/240)-101
  if(Math.abs(Math.hypot(x/32,y/15)-1)<.053)zone[i]=49
 }
 const e=carpetRim(zone,240,240,30)
 assert.ok(e&&Math.abs(e.x-158)<4&&Math.abs(e.ry-15)<3)
 zone.fill(195)
 assert.equal(carpetRim(zone,240,240,30),undefined)
})
test('a floor pose can stop the routine before a salute, a detached hoop counts just once',()=>{
 const frames=Array.from({length:50},(_,i)=>({...f,t:84+i/10,conf:.7,wide:27,tilt:i<8?153:10,
  reliable:true,height:-.41,bend:172,extension:8,hips:{x:.4,y:.66-i*.002},shoulders:{x:.4,y:.56-i*.002},
  ratio:1.5,size:.1,flat:false}))
 const rims=Array.from({length:12},(_,i)=>({t:84.9+i/10,x:.54,y:.55,r:.098,ratio:1.5,
  aspect:.4+i%2*.13,slope:i%2*.12,count:43,free:true,held:false}))
 const end=endingCue(frames,96)
 assert.ok(end.floor&&end.t<86)
 const a=carpetLoss(rims,end,96)
 assert.equal(a.code,'dropEnd')
 assert.equal(carpetLoss(rims.map(p=>({...p,aspect:.4,slope:0})),end,96),undefined)
 assert.equal(carpetLoss(rims.map(p=>({...p,held:true})),end,96),undefined)
 assert.equal(carpetLoss(rims.slice(0,3),end,96),undefined)
 assert.equal(carpetLoss(rims,{...end,t:87},96),undefined)
 const res=assessRecording({duration:96,frames,type:'후프',rims,apparatus:[]})
 assert.equal(res.finish.item,'dropEnd')
 assert.equal(res.events.filter(e=>e.code==='dropEnd').length,1)
 assert.ok(!res.events.some(e=>e.code==='dropFinalReview'))
 assert.equal(scorecard(res.events).deductions.e,1000)
})
test('a confirmed apparatus loss may become a recovery, out of bounds or no retrieval, never from a brief bounce',()=>{
 const path=Array.from({length:12},(_,i)=>({t:80+i/10,x:.65,y:.69,r:.02,size:.1,ratio:1,grounded:true,free:true,held:false}))
 const frames=path.map(p=>({...p,anchor:{x:.5,y:.72,visibility:.9},conf:.7,hips:{x:.5,y:.55}}))
 const e={t:80,x:.65,y:.69,code:'dropPath',trail:path},end={t:80.2,weight:2.7}
 assert.equal(resolveLoss(e,[],frames,end,82,[]).code,'dropEnd')
 assert.equal(resolveLoss(e,[],frames,end,82,[{lineSubject:'gear',t:80.1}]).code,'dropOut')
 assert.equal(resolveLoss({...e,trail:path.slice(0,2)},[],frames,end,82,[]),undefined)
 const recovered=path.map((p,i)=>i>=4?{...p,free:false,held:true,grounded:false,y:.64}:p)
 assert.equal(resolveLoss({...e,trail:recovered},[],frames,{t:81,weight:2.7},82,[]).code,'drop0')
 assert.equal(resolveLoss({...e,trail:recovered},[],frames,end,82,[]),undefined)
})

import {terminalCatch,replacementAfterLoss} from './public/apparatus.mjs'
import {musicBreaks} from './public/music.mjs'
test('ending catch needs a visible slip or body rebound before control, not hand count alone',()=>{
 const end={t:81,weight:2.5}
 const track=[.35,.39,.44,.48,.47,.47].map((y,i)=>({x:.45,y,t:80+.1*i,r:.10,ratio:1,size:.1,by:(y-.52)*10,
  count:35,inside:0,ground:-1,hands:[0,0,1,0,3,3][i],free:[0,1,3].includes(i),gap:i===3?.73:.16}))
 assert.equal(terminalCatch(track,end).code,'catchHelp')
 assert.equal(terminalCatch(track.map(p=>({...p,free:false})),end),undefined)
 assert.equal(terminalCatch(track.slice(1),end),undefined)
 const rebound=track.map((p,i)=>i===2?{...p,inMask:1,inside:2,hands:0}:i===3?{...p,y:.408,by:-1.12}:p)
 assert.equal(terminalCatch(rebound,end).code,'catchBody')
 assert.equal(terminalCatch(rebound,{...end,weight:1.7}),undefined)
})
test('replacement requires sustained evidence of two separate hoops in use after a loss',()=>{
 const loss={code:'dropLoose',t:81,x:.36,y:.51,radius:.1}
 const rims=Array.from({length:7},(_,i)=>({t:81+i/10,x:.36,y:.51,r:.1,count:40,ratio:1.7,free:true}))
 const held=rims.map((p,i)=>({...p,y:.31,x:.71,gap:.1,ground:-1,free:false,bx:.2*i,by:0}))
 assert.equal(replacementAfterLoss(loss,rims,held,{t:82,weight:2.5}).code,'dropSpare')
 assert.equal(replacementAfterLoss(loss,rims,held.slice(2,4),{t:82,weight:2.5}),undefined)
 assert.equal(replacementAfterLoss(loss,rims,rims,{t:82,weight:2.5}),undefined)
})
test('music breaks under ambient noise are informational and cannot add an artistry fault',()=>{
 const full=new Float32Array(580).fill(.32)
 full.fill(.033,400,450)
 const breaks=musicBreaks({full})
 assert.equal(breaks.length,1)
 assert.ok(Math.abs(breaks[0]-8)<.15)
 assert.equal(musicStop({full}),undefined)
 assert.equal(endTiming({t:8,weight:3},undefined,[],12),undefined)
})
test('a weak short arm review cannot displace a longer, validated elbow extension at dense sampling rates',()=>{
 const seq=Array.from({length:13},(_,i)=>({...features(pose(),1,i*.05),conf:.78,wristSide:'오른쪽',elbowAngle:143,reach:.12,
  arm:[3,8,9].includes(i)?{min:143,max:179,up:false,side:'오른쪽',point:{x:.4,y:.5,visibility:.86}}:null}))
 assert.deepEqual(reconcile(executionChecks(seq,[])).events.map(e=>e.code),['elbow'])
})
test('a momentary shoulder swap between matching planted views does not erase the balance',()=>{
 const rows=highHold().map(r=>({...r,facing:.47}))
 const miss={...rows[4],t:1.45,facing:-.59,wide:7,height:-.3,reliable:false}
 const result=detect([...rows.slice(0,5),miss,...rows.slice(5)])
 assert.deepEqual(result.map(e=>e.code),['balance','balanceMedium','brief'])
 assert.ok(!detect([...rows.slice(0,5),{...miss,reliable:true},...rows.slice(5)]).some(e=>e.code==='balance'))
})
test('an occluded turn into the last floor pose still uses measured torso angles, and excludes later activity',()=>{
 const frames=Array.from({length:32},(_,i)=>({...f,t:88+i/10,conf:.74,wide:i<6?undefined:30,tilt:i<6?147:14,
  reliable:true,height:-.42,bend:170,extension:8,hips:{x:.4,y:.62-i*.002},shoulders:{x:.4,y:.52-i*.002},ratio:1.5,size:.1}))
 assert.ok(endingCue(frames,96)?.floor)
 assert.ok(!endingCue(frames.map((p,i)=>i<6?{...p,tilt:21}:p),96)?.floor)
})
test('external analysis must locate an observed ground contact before the last movement for a line penalty',()=>{
 const row={code:'lineOut',lineSubject:'body',grounded:true,t:80,x:.85,y:.75,edge:[.82,.22,.82,.87],why:'오른발의 경계선 밖 접촉'}
 assert.equal(checkedScenes([row,{...row,lineSubject:'gear'}],true,81).length,2)
 assert.equal(checkedScenes([row],true,79).length,0)
 assert.equal(checkedScenes([{...row,grounded:false}],true,81).length,0)
 assert.equal(checkedScenes([{...row,edge:undefined}],true,81).length,0)
})

import {axisProfile,axisDifficulty,hoopBases,smallHoopThrows,ballBounce,clubBases,gestures,attacks,phraseMarks,
 phrasingFaults,musicWindow,artistry,transitions,danceCapacity,contrasts} from './public/judging.mjs'
import {behindArm} from './public/apparatus.mjs'
import {levels} from './public/music.mjs'
const flatRows=()=>Array.from({length:9},(_,i)=>({t:i/10,size:.1,conf:.7,ratio:1,wide:8,tilt:86,height:0,bend:172,
 hips:{x:.55,y:.64},shoulders:{x:.45,y:.63},wrist:{x:.5,y:i>=3&&i<=5?.642:.58,visibility:.72},reliable:true}))
const baseRing=(t,x=.55)=>({t,x,y:.54,r:.09,ratio:1,size:.1,count:40,bx:(x-.55)/.1,by:-1})
const sampleDB={code:'balance',t:.49,start:.05,end:1.4,x:.51,y:.5}
test('a supported hoop spin needs two narrow phases, a free waist contact and sustained floor evidence',()=>{
 const frames=flatRows(),rings=[.2,.4,.6].map(t=>({...baseRing(t),gap:t===.4?.55:.1}))
 const axis=Array.from({length:19},(_,i)=>({t:.1+i/30,cx:.1,width:i===6||i===12?.41:i===9?1.8:1.44,rows:25}))
 const scores=(fr=frames,r=rings,raw=axis)=>axisDifficulty(fr,r,raw)
 const credit=scores()
 assert.equal(credit.length,1)
 assert.equal(scorecard(validEvents(credit,1,true)).result.app,300)
 assert.equal(scores(frames,rings,axis.map(p=>({...p,width:1.52}))).length,0)
 assert.equal(scores(frames,rings,axis.filter((_,i)=>i!==6)).length,0)
 assert.equal(scores(frames,rings.map(q=>({...q,hands:1}))).length,0)
 assert.equal(scores(frames.map(f=>({...f,tilt:43}))).length,0)
 assert.equal(scores(frames,[]).length,0)
 assert.equal(axisProfile(new Uint8Array(12000).fill(138)),undefined)
})
test('a floor roll requires a complete release and recapture, and cannot reuse a lost DB',()=>{
 const rings=Array.from({length:7},(_,i)=>({...baseRing(.2+i*.1,.2+i*.04),inside:0,ground:.02,free:i>0&&i<6,gap:i&&i<6?.66:.1}))
 const credit=hoopBases([],rings,[sampleDB],rules)
 assert.equal(credit[0]?.code,'daFloorRoll')
 const clean=validEvents([sampleDB,...credit],2,true)
 assert.equal(scorecard(clean).result.app,200)
 assert.equal(scorecard([...clean,{code:'drop0',t:.7}]).result.app,0)
 assert.equal(scorecard(clean.filter(e=>e.code!=='balance')).result.app,0)
 assert.deepEqual(hoopBases([],rings.map(p=>({...p,ground:-.66})),[sampleDB],rules),[])
 assert.deepEqual(hoopBases([],rings,[],rules),[])
})
test('a prone or supine pass requires two large segments and a second criterion',()=>{
 const rings=Array.from({length:5},(_,i)=>({...baseRing(.2+i*.1,.4+i*.04),gap:.16,under:true,inMask:i===0?0:i<4?1:5,outMask:i===0?5:0}))
 assert.equal(hoopBases(flatRows(),rings,[],rules)[0]?.code,'daHoop')
 assert.deepEqual(hoopBases(flatRows(),rings.map(p=>({...p,under:false})),[],rules),[])
 assert.deepEqual(hoopBases(flatRows(),rings.map(p=>({...p,inMask:1})),[],rules),[])
})
test('small hoop throw uses the same release or catch, both ends and a witnessed apex',()=>{
 const rings=[0,0,-1,-1.7,-2,-1.7,-1,0,0].map((h,i)=>({...baseRing(.15+i*.1),by:h,y:.55+h*.1,
  hands:i<2||i>6?1:0,clear:true,free:i>=2&&i<=6,gap:i<2||i>6?.16:.7,under:i<2}))
 const find=path=>smallHoopThrows(path,[sampleDB],rules)
 assert.equal(find(rings)[0]?.code,'daSmall')
 assert.deepEqual(find(rings.slice(0,7)),[])
 assert.deepEqual(find(rings.map((p,i)=>({...p,under:i===1||i===7}))),[])
 assert.deepEqual(find(rings.filter((_,i)=>i!==4)),[])
})
test('a pair of club circles needs both identified wrists, full arcs and supporting conditions',()=>{
 const pair=Array.from({length:9},(_,i)=>[4,5].map(hand=>{
  const dx=Math.cos(Math.PI*i/4),dy=Math.sin(Math.PI*i/4),s=hand===4?-1:1
  return {t:.2+i/10,hand,dx,dy,score:440,under:true,count:0,ratio:1,size:.1,
   bx:s+.6*dx,by:.6*dy,x:.5+s*.1+.06*dx,y:.5+.06*dy}
 })).flat()
 const score=tracks=>clubBases([],tracks,[sampleDB],rules)
 assert.equal(score(pair)[0]?.code,'daClub')
 assert.deepEqual(score(pair.filter(q=>q.hand===5)),[])
 assert.deepEqual(score(pair.slice(0,-2)),[])
 assert.deepEqual(score(pair.map(p=>({...p,under:false}))),[])
 assert.equal(behindArm({head:null},{},[],20),false)
})
test('a ball must return to control at knee height, separate from loss and rebound observations',()=>{
 const trail=[.7,.66,.61,.57,.56].map((y,i)=>({...baseRing(.4+i*.1),r:.021,y,grounded:i===0,held:i>2,free:i<2}))
 const e={code:'dropPath',t:.4,start:.12,origin:{x:.55,y:.54},behind:true,trail}
 const frames=[{t:.7,conf:.64,anchor:{y:.715},supportKnee:{y:.615}}]
 assert.equal(ballBounce(e,frames,[sampleDB],rules)?.code,'daBounce')
 assert.equal(ballBounce({...e,behind:false},frames,[sampleDB],rules),undefined)
 assert.equal(ballBounce({...e,trail:trail.slice(0,4)},frames,[sampleDB],rules),undefined)
 assert.equal(ballBounce(e,frames,[],rules),undefined)
})
test('one overlapping DA cannot be counted twice or be credited as part of R',()=>{
 const a={...sampleDB,code:'daAxis'},pass={...sampleDB,code:'daHoop',t:.81}
 assert.equal(scorecard([a,pass]).result.app,300)
 assert.equal(scorecard([a,{...sampleDB,code:'risk'}]).result.app,0)
 assert.equal(scorecard([a,{...pass,t:2,start:1.6,end:2.2}]).result.app,500)
})
const regularMusic=Array.from({length:36},(_,i)=>({t:i*.5,strength:i%3?1:2}))
test('isolated unaccented gesture, intentional regular syncopation, silence and lost apparatus are distinct',()=>{
 const notes=attacks(regularMusic)
 const isolated=Array.from({length:12},(_,i)=>({t:2+i+(i===4?.2:0),x:.5,y:.4,conf:.72,label:'팔 뻗기'}))
 const marks=phraseMarks(isolated,notes)
 const cues=phrasingFaults(marks,[],undefined)
 assert.equal(cues.length,1)
 assert.equal(cues[0].t,6.2)
 assert.equal(cues[0].code,'rhythm')
 assert.deepEqual(phrasingFaults(marks,[{code:'drop1',t:6.1}],undefined),[])
 assert.deepEqual(phrasingFaults(marks,[],Array(180).fill(-75)),[])
 assert.deepEqual(phrasingFaults(phraseMarks(isolated.map((p,i)=>({...p,t:i+2.25})),notes),[]),[])
 assert.deepEqual(phraseMarks(isolated,[]),[])
})
test('an arm reversal survives translation but never bridges a cut or one missing side',()=>{
 const arm=Array.from({length:7},(_,k)=>({...flatRows()[0],t:k*.1,tilt:4,wide:14,height:-.8,
  wrist:{x:.45,y:.52+.036*Math.abs(k-3),visibility:.9},wristSide:'왼쪽',reach:1.1-.36*Math.abs(k-3)}))
 assert.equal(gestures(arm,[],[]).length,1)
 assert.deepEqual(gestures(arm.slice(3),[],[]),[])
 assert.deepEqual(gestures(arm.map((p,i)=>i<3?p:{...p,t:p.t+1}),[],[]),[])
 assert.deepEqual(gestures(arm.map((p,i)=>i<3?p:{...p,wristSide:'오른쪽'}),[],[]),[])
})
test('entrance noise is not the soundtrack and the level trace contains no raw audio',()=>{
 const signal={full:new Float32Array(5000).fill(.14)}
 signal.full.fill(.0001,0,500);signal.full.fill(.6,70,93)
 const db=levels(signal)
 assert.equal(db.length,1000)
 assert.deepEqual(musicWindow({from:0,to:98},{t:97,weight:3},db,100),{from:10,to:97,found:true})
 assert.equal(musicWindow(undefined,{t:97,weight:3},db.map(()=>-21),100).found,false)
 assert.equal(musicWindow(undefined,null,db,20).found,false)
})
test('only prolonged non-musical transitions surrounded by movement count',()=>{
 const seq=Array.from({length:50},(_,i)=>{
  const t=i/10+.17,wait=i>=14&&i<=32
  return {t,size:.1,ratio:1,conf:.77,wide:19,tilt:6,height:-.8,reach:wait?0:1,
   hips:{x:.46,y:.6},shoulders:{x:.46,y:.5},anchor:{x:.46,y:.79},wrist:{x:.53,y:wait?.5:.4,visibility:.9}}
 })
 const linked=(tracks=[],events=[],audio=regularMusic)=>transitions(seq,tracks,events,attacks(audio),undefined,{from:0,to:6})
 assert.equal(linked().faults[0]?.code,'connection')
 assert.deepEqual(linked([],[],[]).faults,[])
 assert.deepEqual(linked([],[{code:'balance',t:2}]).faults,[])
 assert.deepEqual(linked([baseRing(1.8),baseRing(2.4,.7)]).faults,[])
})
test('dance capacity uses disjoint windows and never equates invisible feet with a missing step',()=>{
 const possible=(seconds,events=[])=>danceCapacity([],events,[],{from:0,to:seconds},rules).possible
 assert.equal(possible(15.99),1)
 assert.equal(possible(16),2)
 assert.equal(possible(16,[{code:'passe',t:4}]),2)
 assert.equal(possible(16,[{code:'split',t:5}]),1)
 assert.equal(possible(16,[{code:'daAxis',t:4},{code:'fall',t:11}]),0)
 const penalty={code:'danceMissing',t:45,routineStart:10,routineEnd:92,x:.5,y:.5}
 const list=validEvents([penalty,{...sampleDB,t:24}],110,true)
 assert.equal(scorecard(list).result.a,9700)
 assert.equal(scorecard(list,undefined,{from:14,to:70}).result.a,10000)
})
test('composition deductions require a complete measured routine, never just a score or a short extract',()=>{
 const frames=Array.from({length:900},(_,i)=>({...flatRows()[0],t:i/10,tilt:3,height:-.9,wide:30,conf:.7}))
 const notes=Array.from({length:180},(_,i)=>({t:i*.5,strength:1}))
 const hits=notes.filter((_,i)=>i%3===1).map(p=>({...p,conf:.68,x:.5,y:.5}))
 const events=Array.from({length:15},(_,i)=>({...sampleDB,t:i*6+3,start:i*6+2,end:i*6+4}))
 const recording={frames,duration:99,levels:Array(990).fill(-17)}
 const result=end=>artistry(recording,events,notes,hits,undefined,end,rules)
 assert.deepEqual(result(null).faults,[])
 const r=result({t:90,weight:3})
 assert.equal(r.faults.filter(e=>e.code==='danceMissing').length,2)
 assert.equal(r.faults.some(e=>e.code==='dynamicMissing'),false)
 const steady=contrasts(frames,frames,notes,hits,recording.levels,{from:0,to:90})
 assert.deepEqual(steady,{possible:0,clear:true})
 assert.equal(artistry({...recording,apparatus:frames},events,notes,hits,undefined,{t:90,weight:3},rules).faults.filter(e=>e.code==='dynamicMissing').length,2)
})
test('a short interruption cannot masquerade as a four second loss of continuity',()=>{
 const seq=flatRows()
 const result=end=>artistry({frames:seq,duration:18},[{code:'drop2',t:7,end,x:.4,y:.5}],regularMusic,[],undefined,null,rules)
 assert.deepEqual(result(10.99).faults,[])
 assert.equal(result(11).faults[0]?.code,'continuity')
})
test('reject malformed acoustic and rim samples before replay',()=>{
 const clip={duration:1,fps:10,frames:flatRows(),type:'후프'}
 for(const extra of [{axis:[{t:.2,width:8,cx:.2,rows:24}]},{levels:Array(60).fill(-13)},{onsets:[[.4,1],[.2,2]]},{onsets:[[.2,'loud']]}])
  assert.throws(()=>replayMeasurements({...clip,...extra}))
})
test('music faults remain on the same gesture after a leader is added',()=>{
 const times=offset=>{
  const attacksAt=attacks(regularMusic.map(m=>({...m,t:offset+m.t})))
  const hits=Array.from({length:12},(_,i)=>({t:offset+2+i+(i===5?.2:0),x:.5,y:.3,conf:.68}))
  const marks=phraseMarks(hits,attacksAt)
  return phrasingFaults(marks,[],undefined).map(p=>Math.round((p.t-offset)*100))
 }
 assert.deepEqual(times(0),[720])
 assert.deepEqual(times(40.8),times(0))
})
test('beat tips distinguish a late leg movement from an early arm cue',()=>{
 const late=feedback({code:'rhythm',metric:'강세보다 0.24초 늦음',action:'다리 벌리기'})
 const early=feedback({code:'rhythm',metric:'강세보다 0.23초 빠름',action:'팔 올리기'})
 assert.equal(late.part,'골반과 다리')
 assert.match(late.tip,/앞당겨/)
 assert.equal(early.part,'어깨와 팔')
 assert.match(early.tip,/늦춰/)
})

import {soleProfile,supportValue} from './public/analyze.mjs'
import {missedAccents,travellingBeats} from './public/judging.mjs'
import {hoopAdjustments} from './public/apparatus.mjs'

test('heel contact requires an ankle, a broad sole and a visible free floor beneath it',()=>{
 const patch=(width=20,slope=0,ankle=true)=>{
  const pixels=new Uint8Array(64*48).fill(199)
  for(let y=4;y<37;y++)for(let x=0;x<64;x++){
   const d=y-Math.round(slope*(x-27))
   if((ankle&&x>=29&&x<=35&&y<30)||(x>=27&&x<27+width&&d>=26&&d<=30))pixels[y*64+x]=78
  }
  return soleProfile(pixels)
 }
 assert.deepEqual(patch(),{width:20,rise:0,dir:1})
 assert.equal(patch(9),undefined)
 assert.equal(patch(20,.35),undefined)
 assert.equal(patch(20,0,false),undefined)
 assert.equal(patch(32),undefined)
 assert.equal(soleProfile(new Uint8Array(64*48).fill(45)),undefined)
})
test('a flat balancing foot changes DB only once, never E or the next balance',()=>{
 const frames=highHold(),db=detect(frames).find(p=>p.code==='balance')
 const sample=frames.map(({t})=>({t,width:18,rise:1,dir:-1}))
 const flat=supportValue(db,frames,sample)
 assert.equal(flat.flatFoot,true)
 assert.equal(scorecard([flat]).result.body,200)
 const full=validEvents([flat],2,true)
 assert.equal(scorecard(full,e=>rotationRule(e)).result.body,200)
 assert.equal(scorecard(full).deductions.e,0)
 assert.equal(scorecard([db]).result.body,300)
 assert.equal(validEvents([flat],2)[0].flatFoot,undefined)
 assert.equal(supportValue(db,frames,sample.slice(0,2)),db)
 assert.equal(supportValue(db,frames.map(f=>({...f,heelLift:.24})),sample),db)
 assert.equal(supportValue(db,frames.map(f=>({...f,heelLift:.02}))).flatFoot,true)
 assert.equal(supportValue({...db,code:'split'},frames,sample).flatFoot,undefined)
 assert.equal(supportValue(db,frames.map((f,i)=>({...f,anchor:{x:.1*i,y:.67}})),sample),db)
})
test('bad sole profiles, duplicated wrists and invalid final sound times cannot enter a replay',()=>{
 const frames=highHold()
 for(const extra of [{soles:[{t:1,width:800,rise:1,dir:1}]},{soles:[{t:1},{t:1.01}]},
  {stop:5},{frames:frames.map(f=>({...f,wrists:[{x:.3,y:.2,dx:0,dy:1,id:15},{x:.32,y:.22,dx:0,dy:1,id:15}]}))}])
  assert.throws(()=>replayMeasurements({duration:2,fps:10,frames,...extra}))
})
test('recoveries exclude additional handling faults but keep separate balance, artistic and line calls',()=>{
 const rows=[{code:'drop2',start:1,t:2,end:6.2},{code:'elbow',t:1.2},{code:'knee',t:3},
  {code:'hoopPlane',t:3.1},{code:'step',t:3.2},{code:'lineOut',t:3.3},{code:'connection',t:3.4},
  {code:'rhythm',t:3.5},{code:'continuity',t:2,start:2,end:6.2},
  {code:'daHoop',t:4},{code:'split',t:4.2},{code:'foot',t:6.3}]
 const c=scorecard(rows)
 assert.deepEqual(c.entries.a.map(e=>e.code),['continuity'])
 assert.deepEqual(c.entries.e.map(e=>e.code),['elbow','drop2','step','foot'])
 assert.equal(c.result.d,0)
 assert.equal(c.result.p,300)
 const short=scorecard([{code:'drop1',t:2,end:4},{code:'rhythm',t:3},{code:'knee',t:3},{code:'knee',t:4.5}])
 assert.equal(short.result.a,9900)
 assert.equal(short.result.e,9200)
})
test('one rotating DB takes one balance fault and the higher trajectory error wins',()=>{
 const spin={code:'turn',t:3,start:1,end:5}
 const trouble=[{code:'slide',t:1.4},{code:'sway',t:2.3},{code:'step',t:4.1}]
 const caught=[{code:'catch1',start:1,t:1.2,end:2,metric:'길게 관찰'},{code:'catch2',t:3.4}]
 const c=scorecard([spin,...trouble,...caught,{code:'heel',t:4.2}])
 assert.deepEqual(c.entries.e.map(e=>e.code),['catch2','step','heel'])
 assert.equal(scorecard([spin,...trouble,{code:'slide',t:5.8}]).result.e,9600)
 assert.equal(scorecard([{code:'fall',t:1.25},{code:'sway',t:1}]).result.e,9300)
 assert.equal(scorecard([{code:'step',t:1.5},{code:'sway',t:1,manual:true}]).result.e,9900)
})
test('a difficulty starting outside the carpet or extending past definite music end is ineligible',()=>{
 const line={code:'lineOut',t:4.1,start:4,end:4.4,lineSubject:'body',edge:[.3,.3,.8,.3]}
 const db={code:'split',t:4.5,start:4.2,end:4.7}
 assert.equal(scorecard([line,db]).result.body,0)
 assert.equal(scorecard([line,{...db,start:3.85}]).result.body,300)
 assert.equal(scorecard([{...line,lineSubject:'gear'},db]).result.body,300)
 assert.equal(scorecard([{...db,afterMusic:true}]).result.body,0)
 assert.equal(scorecard([{...db,code:'daHoop',afterMusic:true}]).result.app,0)
 assert.equal(scorecard([{...db,afterMusic:true},{code:'knee',t:4.5}]).result.e,9900)
})
test('chronological DA and R limits include attempts invalidated by losses',()=>{
 const list=(code,n)=>Array.from({length:n},(_,i)=>({code,t:i*3+1}))
 const lost={code:'drop0',t:1}
 assert.equal(scorecard([...list('daHoop',16),lost]).entries.app.length,14)
 assert.equal(scorecard([...list('risk',5),lost]).entries.body.length,3)
 assert.equal(scorecard([...list('daHoop',15),{code:'passReview',t:.2}]).entries.app.length,15)
 const split={code:'split',t:1}
 assert.equal(scorecard([split,{code:'split',t:2.7}]).result.body,600)
 assert.equal(scorecard([split,{code:'turn',t:1.9},{code:'split',t:2.7}]).result.body,400)
})
test('sustained asymmetry needs a full frontal balance, never a single twist or missing hip',()=>{
 const g=highHold().map(a=>({...a,facing:.62,obliquity:-19}))
 const db={code:'balance',t:1.4,start:1,end:1.8}
 const count=seq=>executionChecks(seq,[db]).filter(e=>e.code==='shoulderLevel').length
 assert.equal(count(g),1)
 assert.equal(count(g.map((a,i)=>({...a,obliquity:i===4?-24:0}))),0)
 assert.equal(count(g.map((a,i)=>({...a,facing:i%2?.6:-.6}))),0)
 assert.equal(count(highHold()),0)
})
test('a small but repeated bend requires the same fixed foot and a visibly displaced knee',()=>{
 const g=highHold().map(a=>({...a,anchor:{...a.anchor,visibility:.81},
  plant:{point:{x:.511,y:.583,visibility:.83},angle:162,side:'오른쪽'}}))
 const db={code:'balance',t:1.4,start:1,end:1.8}
 const count=seq=>executionChecks(seq,[db]).filter(e=>e.code==='supportKnee').length
 assert.equal(count(g),1)
 assert.equal(count(g.map(a=>({...a,plant:{...a.plant,point:{x:.495,y:.58,visibility:.8}}}))),0)
 assert.equal(count(g.map(a=>({...a,anchor:{...a.anchor,visibility:.45}}))),0)
 assert.equal(count(g.slice(0,5)),0)
})
test('the working wrist can reverse below the raised hand, cuts and label swaps do not mark time',()=>{
 const rows=Array.from({length:9},(_,i)=>({t:i/10,conf:.7,tilt:1,ratio:1,size:.1,
  facing:.5,hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},
  wrists:[{id:15,dx:0,dy:-1.5,x:.45,y:.2},{id:16,dx:1.4-.27*Math.abs(i-4),dy:.1,x:.65,y:.41}]}))
 assert.deepEqual(travellingBeats(rows).map(p=>p.t),[.4])
 assert.equal(travellingBeats(rows.map((a,i)=>i<4?a:{...a,t:a.t+2})).length,0)
 assert.equal(travellingBeats(rows.map((a,i)=>i<4?a:{...a,wrists:a.wrists.slice(0,1)})).length,0)
})
test('ignored accents need evidence in two bands, a continuous movement and a visible apparatus',()=>{
 const notes=regularMusic.map(p=>p.t===6?{...p,strength:4,low:{t:6,strength:3}}:p)
 const seq=Array.from({length:7},(_,i)=>({t:5.7+i/10,hips:{x:.4+.016*i,y:.55},
  shoulders:{x:.4+.016*i,y:.45},conf:.7,ratio:1,size:.1,facing:.6,
  tilt:5,anchor:{x:.4,y:.74},height:-.6,thighVisible:true,wide:23,
  wrists:[{id:15,dx:.4,dy:.65},{id:16,dx:-.3,dy:.67}]}))
 const gear=seq.map(p=>({t:p.t,r:.08,bx:.4,by:-.34,count:35,gap:.02}))
 const marks=[4,5,7,8].map(t=>({t,on:true,conf:.7}))
 const run=(f=seq,tr=gear,m=notes,h=marks)=>missedAccents(f,tr,[],m,attacks(m),h,marks,Array(180).fill(-22))
 assert.equal(run().length,1)
 assert.deepEqual(run(seq,[]),[])
 assert.deepEqual(run(seq,gear,regularMusic),[])
 assert.deepEqual(run(seq,gear,notes,[...marks,{t:6.1}]),[])
 assert.deepEqual(run(seq.map(f=>({...f,hips:{x:.5,y:.5}}))),[])
 assert.deepEqual(run(seq.filter((f,i)=>i!==3)),[])
})
test('a hoop adjustment needs travel reversal, transfer of support, a reach and control',()=>{
 const hand=t=>({t,conf:.68,tilt:163,contacts:[{id:15}]})
 const lead=[hand(.1),hand(.2)]
 const path=[.46,.45,.44,.43,.42,.4,.4,.41,.43,.45,.47,.49,.51,.53,.55,.56,.57,.57,.57]
 const flight=path.map((x,i)=>({t:.6+i/10,hips:{x,y:.6},size:.08,ratio:1,conf:.7,tilt:12,
  reach:i===13?1:i===12?.65:-.6,wrist:{x:x+.04,y:.44,visibility:.7},
  anchor:{x:x+(i<10?-.035:.03),y:.72,visibility:.9},
  contacts:i===9?[{id:27,x:x-.04},{id:28,x:x+.10}]:[]}))
 const rings=[2.1,2.2,2.3].map(t=>({x:.56,y:.59,count:35,hands:1,gap:.05,free:false,ground:-.6,r:.08,ratio:1,t}))
 const find=(rows=flight,tr=rings)=>hoopAdjustments([...lead,...rows],tr)
 assert.equal(find()[0]?.code,'catch1')
 assert.deepEqual(find(flight,rings.slice(0,2)),[])
 assert.deepEqual(find(flight,rings.map(a=>({...a,free:true}))),[])
 assert.deepEqual(find(flight.map(p=>({...p,contacts:[]}))),[])
 assert.deepEqual(find(flight.map(p=>({...p,anchor:{...p.anchor,x:p.hips.x+.02}}))),[])
 assert.deepEqual(find(flight.map((p,i)=>i<=5?{...p,hips:{...p.hips,x:.4}}:p)),[])
 assert.deepEqual(find(flight.map(a=>({...a,reach:0}))),[])
 assert.deepEqual(hoopAdjustments(flight,rings),[])
})

import {subjectLock} from './public/pose.mjs'
import {subjectChanges,confirmEnding,refineLeaps,splitProfile} from './public/analyze.mjs'
import {discs,selectBall,ballActions,bodyRolls,validBalls,airborneAt} from './public/ball.mjs'
test('reacquire the moving floor subject without switching to a single background detection',()=>{
 const f=t=>({t,hips:{x:.13,y:.27},size:.048,conf:.7,tilt:5,wide:22,facing:.4})
 const g=t=>({...f(t),hips:{x:.4,y:.62},wide:83})
 const look=subjectLock(1.7),moving={x:.41,y:.63,strength:.44,energy:700}
 for(let i=0;i<8;i++)look.search(f(i/10))
 assert.equal(look.search(f(.8)),true)
 assert.equal(look.challenge(f(.8),g(.8),moving),false)
 assert.equal(look.challenge(f(.9),{...g(.9),conf:.17},moving),false)
 assert.equal(look.challenge(f(1),g(1),moving),true)
 const still=Array.from({length:33},(_,i)=>f(i/10)),next=Array.from({length:17},(_,i)=>g(3.3+i/10))
 assert.deepEqual(subjectChanges([...still,...next]),[next[0]])
 assert.equal(subjectChanges([...still,next[0]]).length,0)
 assert.equal(subjectChanges([...still.map(p=>({...p,wide:90})),...next]).length,0)
})
test('end cue requires further motion, shape and a release of the pose near a break',()=>{
 const cue={t:81,until:82.3,weight:2.65}
 const f=Array.from({length:57},(_,i)=>({t:81+i*.1,conf:.7,hips:{x:.4,y:.6},ratio:1.5,size:.08,
  facing:Math.floor(i/3)%2?.55:-.55,tilt:i===30?48:i>=28&&i<33?44:8}))
 const sound={breaks:[84.03],duration:92}
 assert.equal(confirmEnding(cue,f,sound).t,84)
 assert.equal(confirmEnding(cue,f.map(p=>({...p,facing:.55})),sound),cue)
 assert.equal(confirmEnding(cue,f,{duration:92}),cue)
 assert.equal(confirmEnding(cue,f.filter(p=>p.t<84.3),sound),cue)
})
test('geometric split refinement requires consecutive original frames, independent of the pose sample',()=>{
 const e={code:'split',t:3,x:.4,y:.48,start:2.68,end:3.42,flight:true}
 const list=[e,{...e,code:'knee'},{...e,code:'splitMedium'}]
 const profiles=[.067,.1,.133].map(t=>({t:t+3,at:3,x:.41,y:.5,bend:169,opening:189,arch:true}))
 assert.deepEqual(refineLeaps(list,[profiles[0]]),list)
 const refined=refineLeaps(list,profiles)
 assert.deepEqual(refined.map(e=>e.code).sort(),['leapArch','split'])
 assert.equal(e.t,3)
 assert.equal(scorecard(refined).deductions.e,500)
 assert.deepEqual(refineLeaps(list,profiles.map(p=>({...p,arch:false}))).map(a=>a.code),['split'])
 assert.equal(splitProfile(new Uint8Array(192*144).fill(215),1),undefined)
 const gray=new Uint8Array(192*144).fill(210)
 for(let x=38;x<=154;x++)for(let y=75;y<=84;y++)gray[x+192*y]=75
 for(const dir of [-1,1]){
  const shape=splitProfile(gray,dir)
  assert.equal(shape.opening,180)
  assert.equal(shape.bend,180)
  assert.equal(shape.arch,false)
 }
})
test('a coloured disk is distinguishable from a line or a featureless mat',()=>{
 const a=new Uint8ClampedArray(80*80*4).fill(200)
 assert.equal(discs(a,80,80,30).length,0)
 for(let y=0;y<80;y++)for(let x=0;x<80;x++)if(Math.hypot(x-44,y-38)<=8||x<6){
  a.set([40,70,164,255],(y*80+x)*4)
 }
 const found=discs(a,80,80,30)
 assert.ok(found.some(p=>Math.hypot(p.x-44,p.y-38)<2))
 assert.ok(!found.some(p=>p.x<10))
})
const diskPoint=(t,extra={})=>({t,x:.52,y:.55,bx:.7,by:0,r:.021,ratio:1,size:.08,hand:4,held:false,free:false,
 both:false,behind:false,front:false,under:false,forearm:false,quality:27,ground:null,gap:1,support:0,...extra})
test('ball identity needs moving hand contacts and a separate free path for automatic selection',()=>{
 const groups=Array.from({length:100},(_,i)=>[diskPoint(i/10,{x:.5+.05*Math.sin(i/2),
  bx:2*Math.sin(i/4),by:.3,held:true,gap:.24,u:-15,v:42,light:109})])
 assert.equal(selectBall(groups,true).length,0)
 assert.ok(selectBall(groups,false).length>80)
 const path=groups.map((g,i)=>i>=92&&i<=96?[{...g[0],held:false,free:true,gap:4,by:-3-i*.01,
  y:.4-.043*(i-92)}]:g)
 assert.ok(selectBall(path,true).length>80)
 assert.equal(selectBall(groups.slice(0,2)).length,0)
})
test('ball replay validates timestamps, radius, control and flags',()=>{
 const ball=diskPoint(.45)
 assert.equal(validBalls([ball],5),true)
 assert.equal(validBalls([ball,ball],5),false)
 for(const patch of [{r:0},{quality:60},{x:NaN},{held:true,free:true},{hand:9},{support:9},{ground:Infinity},{t:7}])
  assert.equal(validBalls([{...ball,...patch}],5),false)
})
test('visible flight excludes a simultaneous shadow on the floor without granting a catch',()=>{
 const path=[0,1,2,3].map(i=>diskPoint(3+i*.1,{by:-4,y:.2+i*.05}))
 assert.equal(airborneAt(path,3.1),true)
 assert.equal(airborneAt(path,5),false)
 assert.equal(airborneAt(path.map(p=>({...p,y:.4})),3.1),false)
 assert.equal(ballActions(path,[],[],rules).events.length,0)
})
test('an uninterrupted roll needs floor, back and support evidence with either camera orientation',()=>{
 function scene(sign){
  const frames=[],path=[]
  for(let i=0;i<=14;i++){
   const t=4+i/10
   frames.push({t,ratio:1,conf:.6,size:.1,hips:{x:.5,y:.6},shoulders:{x:.5+sign*.1,y:.6},
    floor:true,proneView:true,tilt:91})
   path.push(diskPoint(t,{x:.5+sign*(i*.02-.12),y:.563,size:.1,support:4}))
  }
  return {frames,path}
 }
 for(const sign of [-1,1]){
  const {frames,path}=scene(sign)
  const marks=bodyRolls(path,frames)
  assert.equal(marks.length,1)
  assert.equal(scorecard(marks).result.app,300)
  assert.equal(bodyRolls(path.map(p=>({...p,held:true})),frames).length,0)
  assert.equal(bodyRolls(path.map(p=>({...p,support:0})),frames).length,0)
  assert.equal(bodyRolls(path,frames.map(p=>({...p,proneView:false}))).length,0)
  assert.equal(bodyRolls(path.filter((_,i)=>i<5||i>10),frames).length,0)
  assert.equal(bodyRolls(path,frames.map(p=>({...p,tilt:20}))).length,0)
 }
})
test('isolated spikes in quiet introductions cannot move a music boundary earlier',()=>{
 const levels=Array.from({length:1050},(_,i)=>i===89||i>=107?-12:-40)
 assert.equal(musicWindow({from:0,to:101},{t:100,weight:3},levels,105).from,10.7)
})
test('inclined turns use independent support observations from both directions and count the knee once',()=>{
 const spin={code:'pencheSpin',start:1,end:3,t:2}
 const views=[1.3,1.8,2.5].map((t,i)=>({t,tilt:110,wide:154,height:1,ratio:1,size:.1,conf:.7,
  hips:{x:.45,y:.51},shoulders:{x:i===1?.55:.35,y:.54},supportSide:'왼쪽',supportAngle:153,
  anchor:{x:.46,y:.67},supportKnee:{x:.47,y:.58}}))
 const errors=rows=>executionChecks(rows,[spin]).filter(p=>p.code==='supportKnee')
 assert.equal(errors(views).length,1)
 assert.equal(errors(views.map(p=>({...p,shoulders:views[0].shoulders}))).length,0)
 assert.equal(errors(views.slice(1)).length,0)
 assert.equal(errors([...views.slice(0,2),{...views[2],size:.05}]).length,0)
})
import {flightAccents} from './public/ball.mjs'
test('a partial hand track may mark a musical flight but cannot infer difficulty or a two-hand catch',()=>{
 const path=Array.from({length:11},(_,i)=>{
  const u=i/10,h=4*u*(1-u)*.3
  return diskPoint(3+u,{x:.34+u*.12,y:.52-h,by:-1-h/.08,held:i===0||i===10,gap:i&&i<10?1:.3})
 })
 assert.equal(flightAccents(path).length,1)
 assert.equal(ballActions(path,[],[],rules).events.length,0)
 assert.equal(flightAccents(path.filter((_,i)=>i<4||i>6)).length,0)
 assert.equal(flightAccents(path.map((p,i)=>i===4?{...p,x:.9}:p)).length,0)
})
test('a fully observed throw needs two criteria at the same end, with one small-throw credit',()=>{
 const path=Array.from({length:13},(_,i)=>{
  const u=Math.max(0,Math.min(1,(i-1)/10)),h=4*u*(1-u)*.28,held=i<=1||i>=11
  return diskPoint(3+i*.1,{y:.57-h,by:-.8-h/.08,held,free:!held,gap:held?.27:1,behind:held,under:held})
 })
 const run=p=>ballActions(p,[],[],rules)
 const r=run(path)
 assert.equal(r.arcs.length,1)
 assert.deepEqual(r.events.map(e=>e.code),['daSmall'])
 assert.equal(run(path.map((p,i)=>({...p,behind:i<2,under:i>10}))).events.length,0)
 const caught=run(path.map((p,i)=>({...p,front:i>10,both:i>10,behind:false,under:false})))
 assert.deepEqual(caught.events.map(e=>e.code),['ballHands'])
 assert.equal(run(path.filter((_,i)=>i!==12)).events.length,0)
})
test('a bounce and a last drop cannot both be awarded for the same descent',()=>{
 const points=(values,drop)=>values.map((height,i)=>{
  const held=i<2||!drop&&i>=7
  return diskPoint(88+.1*i,{y:.4+.08*height,by:height,ground:height-1.8,gap:held?.27:.95,
   held,free:!held,front:held,behind:false})
 })
 const bounce=points([.2,.2,.75,1.28,1.8,1.32,.9,.5,.5],false)
 const result=ballActions(bounce,[],[],rules)
 assert.equal(result.losses.length,0)
 assert.equal(result.impacts.length,1)
 const dropped=points([.2,.2,.75,1.28,...Array(16).fill(1.8)],true)
 const loss=ballActions(dropped,[],[],rules).losses
 assert.equal(loss.length,1)
 const settled=resolveLoss(loss[0],[],[],{t:88.7,weight:2.7},92,[])
 assert.equal(settled.code,'dropEnd')
 assert.equal(scorecard([settled,{...settled,t:settled.t+.02}]).deductions.e,1000)
})
test('forearm contact needs sustained movement and cannot be inferred from one blurred hand',()=>{
 const run=path=>ballActions(path,[],[],rules).events
 const g=Array.from({length:8},(_,i)=>diskPoint(12+i*.1,{gap:.24,forearm:true,held:true,bx:.2+i*.14}))
 assert.deepEqual(run(g).map(p=>p.code),['ballGrip'])
 assert.equal(run(g.slice(0,3)).length,0)
 assert.equal(run(g.map(p=>({...p,bx:.5}))).length,0)
})
import {controlledElsewhere,highDescents} from './public/ball.mjs'
test('the observed descent can interrupt a dance sequence without claiming a release',()=>{
 const g=[.02,.14,.29,.48,.75].map((y,i)=>diskPoint(12+.11*i,{y,by:(y-.82)/.08,
  held:i===4,gap:i===4?.26:1,free:i!==4}))
 const [arc]=highDescents(g)
 assert.ok(arc?.high)
 assert.equal(arc.end,g.at(-1).t)
 assert.equal(highDescents(g.slice(1)).length,0)
 assert.equal(highDescents(g.slice(0,-1)).length,0)
 assert.equal(ballActions(g,[],[],rules).events.length,0)
})
test('a separate stationary disk needs timestamp, support and elevation to reject a floor shadow',()=>{
 const shadow={code:'dropPath',t:90,x:.5,y:.8}
 const points=[-.2,-.1,0,.1,.2].map(dt=>diskPoint(90+dt,{ground:-1.2,by:-1.5,support:5}))
 assert.ok(controlledElsewhere(points,shadow))
 assert.equal(controlledElsewhere(points.map(p=>({...p,ground:0})),shadow),false)
 assert.equal(controlledElsewhere(points.map(p=>({...p,support:0})),shadow),false)
 assert.equal(controlledElsewhere(points,{...shadow,y:.55}),false)
})

import {openCycles,openContours,openingDecisions} from './public/analyze.mjs'
function pivotCase(dir=1,degrees=[0,0,0]){
 const frames=[],views=[]
 for(let j=0;j<=32;j++){
  const i=j%10,open=i===0
  const f={t:2+j/10,tilt:5,conf:.7,ratio:1,size:.1,hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},
   anchor:{x:.51,y:.68},leg:{x:.5+dir*(open?.08:.03),y:.5},wide:open?90:74,height:0,
   facing:dir*(i<=3||i>8?.65:-.65),reliable:true,shape:open?'':'passe',swing:open?dir:undefined,
   heelLift:open?.03:.19,plant:{angle:open?142:170}}
  frames.push(f)
  if(!open||!j)continue
  for(let k=0;k<2;k++)views.push({x:.5+dir*.14,y:.51,t:f.t+k/30,at:f.t,n:34,ends:8,angle:degrees[j/10-1]})
 }
 return {frames,views}
}
test('a folded leg during successive rotations needs a stable axis and both views',()=>{
 const {frames}=pivotCase()
 assert.deepEqual(openCycles(frames).map(s=>s.beats.length),[4])
 assert.equal(openCycles(frames.map(f=>({...f,facing:.65}))).length,0)
 assert.equal(openCycles(frames.map(f=>({...f,anchor:{x:f.t*.1,y:.7}}))).length,0)
 assert.equal(openCycles(frames.filter(f=>f.t<3.2||f.t>3.8)).length,0)
 assert.equal(openCycles(frames.map(f=>({...f,tilt:59}))).length,0)
})
test('no bonus for shoulder travel, a hidden heel, or a late or dependent DA',()=>{
 const {frames,views}=pivotCase()
 const early={code:'daSmall',t:2.54,start:2.3,end:2.7}
 const analyze=(seq,events)=>openingDecisions(seq,views,events).map(e=>e.code)
 assert.deepEqual(analyze(frames,[]),['fouetteOpen'])
 assert.deepEqual(analyze(frames,[{...early,t:4.3,start:4.2,end:4.5}]),['fouetteOpen'])
 assert.deepEqual(analyze(frames,[{...early,dbAt:3}]),['fouetteOpen'])
 assert.deepEqual(analyze(frames.map(f=>({...f,heelLift:undefined})),[early]),['fouetteOpen'])
 const earned=openingDecisions(frames,views,[early])
 assert.equal(earned[0].rotations,3)
 assert.equal(scorecard([...earned,early]).result.body,300)
 assert.equal(scorecard([...earned,early,{t:6,code:'fouettePair',rotations:4}]).result.body,300)
 assert.equal(scorecard([...earned,early,{t:3.25,code:'drop1'}]).result.body,0)
})
test('the same low opening is one deduction, with confirmation across different turns',()=>{
 for(const dir of [-1,1]){
  const {frames,views}=pivotCase(dir,[24,23,5])
  const marks=openingDecisions(frames,views)
  assert.deepEqual(marks.map(e=>e.code),['fouetteOpen','legLower'])
  assert.equal(scorecard(marks).deductions.e,300)
  assert.deepEqual(openingDecisions(frames,views.filter((_,i)=>i%2===0)),[])
  assert.equal(openingDecisions(frames,views.map(p=>({...p,at:3}))).length,0)
  assert.equal(openingDecisions(frames,views.map(p=>({...p,angle:p.at===3?26:0}))).length,1)
  assert.equal(openingDecisions(frames,views.map(p=>({...p,angle:31})))[1].code,'legLarge')
  assert.equal(openingDecisions(frames,views.map(p=>({...p,angle:14})))[1].code,'legLow')
  assert.equal(openingDecisions(frames,views,[{t:3.7,code:'turn'}]).length,0)
 }
})
test('a horizontal opening cannot be displaced by a later lowering or camera cut',()=>{
 const {frames,views}=pivotCase(1,[0,0,0])
 const later=views.map(p=>({...p,t:p.t+.11,angle:24}))
 assert.deepEqual(openingDecisions(frames,[...views,...later]).map(e=>e.code),['fouetteOpen'])
 const mat=Array.from({length:10},(_,i)=>{
  const pixels=new Uint8Array(112*92).fill(180)
  for(let x=0;x<112;x++)for(let y=0;y<4;y++)pixels[112*(y+25+Math.floor(.34*x))+x]=35
  return {t:i/30,x:16,y:28,pixels}
 })
 assert.equal(openContours(mat).length,0)
 for(const s of mat.slice(4,6))for(let x=28;x<73;x++)for(let y=-3;y<=3;y++)
  s.pixels[112*(28+y+Math.round((x-16)*.33))+x]=85
 const openings=openContours(mat)
 assert.equal(openings.length,2)
 assert.ok(openings.every(p=>Math.abs(p.angle-18)<=3))
 mat[4].pixels.fill(8);mat[5].pixels.fill(8)
 assert.equal(openContours(mat).length,0)
})
test('one rotation uses the strongest repeated position fault even if the other has a longer span',()=>{
 const events=[{t:2,start:1,end:5,code:'fouettePasse',rotations:3},
  {t:1.65,code:'legLow',start:1.1,end:2.25,metric:'height'},{t:4.8,code:'legLower'}]
 assert.equal(scorecard(events).deductions.e,300)
 assert.equal(scorecard(events.slice().reverse()).deductions.e,300)
 assert.equal(scorecard([...events,{t:5.8,code:'legLow'}]).deductions.e,400)
})
test('unrelated and malformed contour samples never produce a rotation',()=>{
 const {frames,views}=pivotCase()
 const data={frames,fps:10,duration:6,openings:[{...views[0],t:1.1}]}
 assert.throws(()=>replayMeasurements(data))
 for(const patch of [{at:null},{angle:120},{ends:0},{n:-1},{x:25}])
  assert.throws(()=>replayMeasurements({...data,openings:[{...views[0],...patch}]}))
})

import {linkedFlights,linkedActions,deflectedLosses,flightTurns} from './public/ball.mjs'
import {stagDecisions,verticalDecisions} from './public/analyze.mjs'
import {unmarkedChanges,kneeBeats} from './public/judging.mjs'

function testFlight(missing=true){
 const path=[]
 for(let i=-1;i<=17;i++){
  if(missing&&i>=5&&i<=11)continue
  const u=Math.max(0,Math.min(1,i/16)),h=4*u*(1-u)*10.5,held=i<=0||i>=16
  path.push(diskPoint(1+i*.1,{x:.4+.1*u,y:.74-.07*h,bx:.1,by:-.6-h,
   r:.016,size:.07,held,gap:held?.3:2,free:!held,behind:i>=16,under:i>=16}))
 }
 return path
}
function twoTurns(){
 return Array.from({length:9},(_,i)=>({t:1.1+i*.15,tilt:0,conf:.7,
  facing:[.7,0,-.7,0][i%4],profileSide:[0,1,0,-1][i%4],
  anchor:{x:.4,y:.75},hips:{x:.4,y:.55},ratio:1,size:.08}))
}
test('a gap at the apex preserves both visible ends without fabricating a catch or a height',()=>{
 const path=testFlight()
 assert.ok(validBalls(path,3))
 const [flight]=linkedFlights(path)
 assert.equal(flight.start,1)
 assert.equal(flight.end,2.6)
 assert.ok(flight.samples.every(p=>path.includes(p)))
 assert.equal(flight.high,false)
 const run=g=>linkedActions(g,[],[],rules).out.map(e=>e.code)
 assert.deepEqual(run(path),[])
 const high=testFlight(false)
 assert.deepEqual(run(high),['daCatch'])
 assert.deepEqual(run(high.slice(0,-1)),[])
 assert.deepEqual(run(high.map(q=>({...q,under:false}))),[])
 assert.deepEqual(linkedFlights(path.filter(p=>p.t<2)),[])
 assert.deepEqual(linkedFlights(high.map(p=>p.t===1.8?{...p,held:true,gap:.2,free:false}:p)),[])
})
test('count distinct profiles in one direction in flight and prevent simultaneous DA and R',()=>{
 const g=twoTurns(),arc={start:1,end:2.6}
 assert.equal(flightTurns(g,arc),2)
 assert.equal(flightTurns(g.map(f=>({...f,profileSide:-f.profileSide,facing:-f.facing})),arc),2)
 assert.equal(flightTurns(g.map(f=>({...f,profileSide:Math.abs(f.profileSide)})),arc),0)
 assert.equal(flightTurns(g.filter((_,i)=>i!==4),arc),0)
 assert.equal(flightTurns(g.map((f,i)=>i===4?{...f,facing:-.7}:f),arc),0)
 const high=testFlight(false),codes=(frames,events=[])=>ballActions(high,frames,events,rules).events.map(e=>e.code)
 assert.deepEqual(codes(g),['risk'])
 assert.deepEqual(codes(g,[{code:'fall',t:2}]),[])
 assert.deepEqual(codes(g.slice(0,5)),[])
 assert.deepEqual(codes([]),['daCatch'])
})
test('a continuous trunk rebound requires arm clearance and a controlled second reception',()=>{
 const path=testFlight(false).slice(0,-1),b=path.at(-1)
 Object.assign(b,{held:false,gap:1.2,ground:-1.5,support:4,clearArms:true,bx:.5,by:-.26,behind:false,under:false})
 for(const [i,dy] of [.07,.12,.09,.04,.02].entries()){
  path.push({...b,t:b.t+.1*(i+1),y:b.y-dy,by:b.by-dy/b.size,held:i>=3,gap:i>=3?.3:1.3,clearArms:false,support:0})
 }
 const g=[{t:b.t,conf:.8,hips:{x:.5,y:.5},shoulders:{x:.57,y:.5},tilt:90,size:.07,ratio:1}]
 const run=p=>linkedActions(p,g,[],rules).out
 assert.deepEqual(run(path).map(p=>p.code),['daCatchRebound'])
 assert.equal(scorecard(run(path)).result.app,400)
 assert.deepEqual(run(path.slice(0,-1)),[])
 assert.deepEqual(run(path.map(p=>({...p,clearArms:false}))),[])
 assert.equal(validBalls(path.map(p=>({...p,clearArms:true})),4),false)
})
test('a deflection, two bounces and travel to recover cost once, intentional contact does not',()=>{
 const positions=[[-.1,-2,-2.8],[0,-1.2,-1.1],[-.8,-1.65,-1.4],[-1.35,-1.7,-1.35],
  [-1.8,-1.35,-1],[-2.3,-.9,-.6],[-2.8,-.3,-.2],[-2.9,-.95,-.8],[-3.1,-1.3,-.9],
  [-3.2,-1.7,-.7],[-2.7,-1.53,-.2],[-2.4,-1.18,.6],[-2,-1.4,.4],[-1.6,-1.92,0],[-1.35,-2.1,-.4]]
 const path=positions.map(([bx,y,by],i)=>diskPoint(1+i*.1,{x:.6+.05*bx,y:.55+.05*y,
  size:.05,r:.012,bx,by,held:i>=13,gap:i>=13?.3:1.6,free:i>=2&&i<=11,ground:i===11?0:null}))
 const g=path.map(({t},i)=>{
  const y=.55-.05*Math.max(0,(i-6)/6)
  return {t,conf:.7,hips:{x:.6,y},feet:y+.03,tilt:5+Math.max(0,i-6)*6}
 })
 const loss=deflectedLosses(path,g)
 assert.deepEqual(loss.map(p=>p.code),['drop1'])
 const c=scorecard([...loss,{t:1.6,code:'daCatch'},{t:1.6,code:'catch1'}])
 assert.equal(c.result.e,9300)
 assert.equal(c.result.app,0)
 assert.deepEqual(deflectedLosses(path.map((p,i)=>i===8?{...p,held:true,gap:.1,free:false}:p),g),[])
 assert.deepEqual(deflectedLosses(path.map(p=>({...p,ground:null})),g),[])
 assert.deepEqual(deflectedLosses(path,g.map(f=>({...f,tilt:9}))),[])
 assert.deepEqual(deflectedLosses(path.slice(0,-1),g),[])
})
test('a stag needs a pair of matching outlines, an airborne shape and concurrent handling for DB',()=>{
 const frames=Array.from({length:5},(_,i)=>({t:.9+i/10,anchor:i===0||i===4?{x:.5,y:.7}:null,conf:.7,tilt:7,size:.09}))
 const profiles=[1.1,1.14].map((t,i)=>({at:1.1,t,opening:171-i*3,dir:1,returned:12,straight:36,x:.55,y:.5}))
 const balls=[.95,1.04,1.14,1.24,1.34,1.44,1.54].map((t,i)=>diskPoint(t,{
  held:i<2||i>=5,gap:i<2||i>=5?.2:2,free:i>=2&&i<5,y:[.63,.55,.42,.3,.36,.46,.5][i]}))
 const run=(views=profiles,points=balls,body=frames)=>stagDecisions([{t:1.1,code:'jumpReview'}],views,body,points)
 assert.deepEqual(run().map(e=>e.code),['stag','splitSmall'])
 assert.deepEqual(run(profiles.map(p=>({...p,opening:180}))).map(e=>e.code),['stag'])
 assert.equal(scorecard(run()).result.body,200)
 assert.equal(scorecard(run(profiles,[])).result.body,0)
 assert.equal(scorecard(run(profiles,balls.slice(0,5))).result.body,0)
 assert.deepEqual(run(profiles.slice(1)).map(e=>e.code),['jumpReview'])
 assert.deepEqual(run(profiles,balls,frames.slice(1)).map(e=>e.code),['jumpReview'])
 const short=profiles.map(p=>({...p,opening:165}))
 assert.deepEqual(run(short,[]).map(e=>e.code),['splitMedium'])
 assert.equal(scorecard(run(short)).result.e,9700)
 assert.equal(scorecard(run(short.map(p=>({...p,opening:148})))).result.body,0)
 assert.equal(danceCapacity([],run(short,[]),[],{from:0,to:16},rules).possible,1)
})
test('an occluded ankle cannot by itself cause a short balance deduction',()=>{
 const frames=Array.from({length:7},(_,i)=>({t:1+i/10,ratio:1,size:.08,tilt:4,conf:.7,
  anchor:{x:.5,y:.75,visibility:.8},hips:{x:.5,y:.55},leg:{x:i===3?.501:.55},
  height:i===0||i===6?.05:.85,wide:i===2?157:60,thighVisible:i!==3}))
 const profiles=[1.24,1.29,1.34,1.39].map(t=>({t,at:1.2,angle:10,n:52,ends:12,edges:14,x:.52,y:.5}))
 const run=(g=frames,v=profiles,e=[])=>verticalDecisions(g,v,e)
 assert.deepEqual(run().map(p=>p.code),['brief'])
 assert.equal(run()[0].metric,'고정 시간 최대 0.60초')
 assert.deepEqual(run(frames,profiles.slice(1)),[])
 assert.deepEqual(run(frames,profiles,[{code:'brief',t:1.3}]),[])
 assert.deepEqual(run(frames.slice(0,-1)),[])
 assert.deepEqual(run(frames.map((f,i)=>i===3?{...f,anchor:{x:.535,y:.75,visibility:.7}}:f)),[])
 assert.deepEqual(run(frames,profiles.map(p=>({...p,edges:3}))),[])
})
test('musical contrast needs sustained audio change and clear, unchanged body and apparatus movement',()=>{
 const frames=Array.from({length:71},(_,i)=>({t:i/10,ratio:1,size:.1,conf:.7,
  hips:{x:.5,y:.5},shoulders:{x:.5,y:.4},tilt:i%2?8:5,wide:i%2?24:12,facing:.3}))
 const notes=frames.filter((_,i)=>i%4===0)
 const tracks=frames.map(f=>diskPoint(f.t,{held:true,gap:.2,bx:.1,by:-.3}))
 const levels=frames.map((_,i)=>i<35?-20:-10)
 const run=(audio=levels,g=frames,gear=tracks,hits=[])=>unmarkedChanges(g,gear,[],notes,hits,audio,{from:0,to:7})
 assert.equal(run().length,1)
 assert.equal(scorecard(run()).result.a,9900)
 assert.deepEqual(run(levels.map(()=>-15)),[])
 assert.deepEqual(run(levels,frames,[]),[])
 assert.deepEqual(run(levels,frames,tracks,notes),[])
 assert.deepEqual(run(levels,frames.map((f,i)=>i<35?f:{...f,wide:i%2?85:15})),[])
 assert.deepEqual(run(levels,frames.filter(f=>f.t<3||f.t>4)),[])
})
test('knee accents require flexion and recovery with a consistent supporting leg',()=>{
 const frames=[177,174,167,153,139,155,171,176,178].map((supportAngle,i)=>({
  t:i/10,conf:.68,ratio:1,size:.09,tilt:9,anchor:{x:.5,y:.7},thighVisible:true,
  hips:{x:.5,y:.5},facing:.7,supportAngle}))
 assert.equal(kneeBeats(frames).length,1)
 assert.deepEqual(kneeBeats(frames.map(f=>({...f,supportAngle:170}))),[])
 assert.deepEqual(kneeBeats(frames.slice(0,6)),[])
 assert.deepEqual(kneeBeats(frames.map(f=>({...f,anchor:null}))),[])
})

import {floorCoverage} from './public/floor.mjs'
import {supportedLifts} from './public/ball.mjs'
test('use the centre and all four projected zones only on complete, fixed views of the mat',()=>{
 const lines=[[.2,.2,.8,.2],[.8,.2,.9,.8],[.9,.8,.1,.8],[.1,.8,.2,.2]].map(edge=>({edge,side:1,width:.004}))
 const floor=Array.from({length:401},(_,i)=>({t:i/5,lines}))
 const window={from:0,to:80}
 const route=[[.25,.25],[.75,.25],[.82,.73],[.19,.7],[.5,.48]]
 const frames=Array.from({length:801},(_,i)=>{
  const [x,y]=route[Math.min(4,Math.floor(i/160))]
  return {t:i/10,conf:.7,ratio:1.6,size:.06,contacts:[{id:27,x,y}]}
 })
 assert.equal(floorCoverage(frames,floor,window),undefined)
 const miss=frames.map(f=>f.t>=31.99&&f.t<48?{...f,contacts:[{id:28,x:.51,y:.6}]}:f)
 const e=floorCoverage(miss,floor,window)
 assert.equal(e.code,'floorUse')
 assert.match(e.why,/아래쪽 오른편/)
 const events=validEvents([e],81,true)
 assert.equal(scorecard(events).result.a,9700)
 assert.equal(scorecard([...events,{code:"split",t:8}],undefined,{from:.1,to:80}).result.a,10000)
 assert.equal(floorCoverage(miss,floor.slice(0,300),window),undefined)
 assert.equal(floorCoverage(miss.filter(f=>f.t<31||f.t>35),floor,window),undefined)
 assert.equal(floorCoverage(miss,floor.map(p=>({...p,lines:lines.slice(0,3)})),window),undefined)
 const reversed=floor.map(r=>({...r,lines:r.lines.map(l=>({...l,side:-1,edge:l.edge.map((x,i)=>i%2?x:1-x)}))}))
 assert.match(floorCoverage(miss.map(f=>({...f,contacts:f.contacts.map(p=>({...p,x:1-p.x}))})),reversed,window).why,/아래쪽 왼편/)
})
test('two different apparatus bases wholly inside one DB occupy a single credit',()=>{
 const pose={t:5,code:'balance',start:3.9,end:6.9}
 const first={code:'daThrow',t:4.1,start:4,end:4.2}
 const second={code:'daCatch',t:5.9,start:5.8,end:6}
 assert.equal(scorecard([pose,first,second]).result.app,200)
 assert.equal(scorecard([pose,first,{...second,dbAt:5}]).result.app,200)
 assert.equal(scorecard([{...pose,end:5.4},first,second]).result.app,500)
 assert.equal(scorecard([first,second]).result.app,500)
})
test('a supported lift with hidden knees stays observable without inventing a difficulty',()=>{
 const g=Array.from({length:11},(_,i)=>diskPoint(2+i/10,{r:.018,size:.07,ground:i>=9?-3:-1.7,
  bx:.16,by:i>=9?-1.64:-.61,y:.5-Math.max(0,i-7)*.029,support:4,held:i>=4&&i<=7,gap:i>=4&&i<=7?.2:1.1}))
 const frames=g.map(p=>({t:p.t,conf:.62,anchor:{x:.5,y:.66}}))
 const events=supportedLifts(g,frames)
 assert.deepEqual(events.map(p=>p.code),['ballLift'])
 assert.equal(scorecard(events).has,false)
 assert.deepEqual(supportedLifts(g.slice(0,8),frames),[])
 assert.deepEqual(supportedLifts(g.map(p=>({...p,support:0})),frames),[])
 assert.deepEqual(supportedLifts(g,[]),[])
})
test('fast release from the forearm must occur in the air, match the measured ascent and end in a catch',()=>{
 const views=[2.1,2.14].map(t=>({t,at:2.1,returned:13,straight:35,dir:1,opening:164,x:.48,y:.6}))
 views[0].launch=[1.967,2,2.033].map((t,i)=>({t,x:.52,y:.54-.036*i,r:.021}))
 const frames=[1.967,2,2.033,2.1,2.16,2.24].map((t,i)=>({t,anchor:i===0||i===5?{x:.5,y:.65}:null,
  tilt:12,conf:.7,size:.08,ratio:1,shoulders:{x:.47,y:i===0?.54:.504},
  wrists:[{x:.56,y:i===0?.54:.504}]}))
 const balls=[.426,.34,.29,.345,.49,.53].map((y,i)=>diskPoint(2.07+i/10,{y,held:i>=4,free:i<4,gap:i<4?1.5:.3}))
 const run=(path=balls,g=frames,profiles=views)=>scorecard(stagDecisions([{t:2.1,code:'jumpReview'}],profiles,g,path))
 assert.equal(run().result.body,200)
 assert.equal(run().result.e,9700)
 assert.equal(run(balls.slice(0,-1)).result.body,0)
 assert.equal(run(balls.map(p=>({...p,x:.73}))).result.body,0)
 assert.equal(run(balls.map((p,i)=>i===3?{...p,ground:0}:p)).result.body,0)
 assert.equal(run(balls,frames.map(f=>({...f,wrists:[]}))).result.body,0)
 assert.equal(run(balls,frames.map((f,i)=>i===1?{...f,anchor:{x:.5,y:.7}}:f)).result.body,0)
})

import {shortPasses,inclinedReturn} from './public/core.mjs'
import {rotationExit,resolveTurns,needsVertical} from './public/analyze.mjs'
import {leapBounces} from './public/ball.mjs'

function foldedHold(){
 const at=(x,y)=>({x,y,visibility:.84})
 const mid={ratio:1,size:.09,tilt:4,conf:.7,facing:.12,hips:at(.5,.53),shoulders:at(.5,.44),
  anchor:at(.492,.69),leg:at(.574,.547),thighVisible:true,shape:'passe',height:-.19,wide:82,
  bend:52,extension:14,reliable:true,swing:1,supportSide:'왼쪽',supportAngle:173}
 const down={...mid,wide:15,bend:153,shape:'',height:-.8,swing:undefined,leg:at(.51,.59)}
 const middle={...mid,reliable:false,shape:'',supportSide:undefined,supportAngle:undefined,plant:{angle:160,side:'왼쪽'}}
 return [down,mid,middle,mid,down].map((p,i)=>({...p,t:2+i*.1}))
}
test('passé uses two full views, a supported knee plateau and both bounds, independent of DB',()=>{
 const f=foldedHold(),v=shortPasses(f)
 assert.deepEqual(v.map(a=>a.code),['brief'])
 const checks=executionChecks(f,v)
 assert.deepEqual(checks.map(a=>a.code),['passeLow'])
 assert.equal(scorecard([...v,...v,...checks,...checks]).result.e,9600)
 assert.deepEqual(executionChecks(f.map(a=>({...a,wide:90,height:0})),v),[])
 assert.deepEqual(shortPasses(f,v),[])
 for(const i of [0,1,2,3,4])assert.deepEqual(shortPasses(f.filter((a,j)=>j!==i)),[])
 assert.deepEqual(shortPasses(f.map((a,i)=>({...a,anchor:{...a.anchor,x:.4+i*.031}}))),[])
 assert.deepEqual(shortPasses(f.map((a,i)=>i===2?{...a,plant:null}:a)),[])
 assert.deepEqual(shortPasses(f,[{code:'turn',t:2.2}]),[])
 assert.deepEqual(shortPasses(f.map((a,i)=>i===4?{...a,t:3}:a)),[])
})
test('a frontal leg crossing the torso requires original contours at the measured apex',()=>{
 const frames=Array.from({length:9},(_,i)=>({t:1+i/10,conf:.65,size:.1,ratio:1,tilt:5,hips:{x:.5,y:.5},
  anchor:{x:.5,y:.65,visibility:.8},leg:{x:i===6?.56:.51,y:.5},reliable:true,thighVisible:true,bend:160,
  contacts:i===0||i===8?[{id:27,x:.47,y:.66},{id:28,x:.52,y:.67}]:[{id:27,x:.47,y:.66}],
  extension:4,wide:i===4?168:i===6?102:5,height:i===4?.92:i===6?.2:-.73}))
 const views=[1.33,1.375,1.42,1.465].map(t=>({t,at:1.4,angle:8,n:52,ends:13,edges:21,x:.5,y:.5}))
 assert.equal(needsVertical({frames,vertical:[]}),true)
 assert.equal(needsVertical({frames,vertical:views}),false)
 assert.equal(verticalDecisions(frames,views)[0].code,'brief')
 assert.deepEqual(verticalDecisions(frames,[]),[])
 assert.deepEqual(verticalDecisions(frames,views.map(p=>({...p,t:p.t+.13}))),[])
 assert.deepEqual(verticalDecisions(frames,views.map(p=>({...p,edges:5}))),[])
 assert.deepEqual(verticalDecisions(frames.map(f=>({...f,contacts:f.contacts.slice(0,1)})),views),[])
})
test('end of rotation requires lowering and both feet, then leaves only available time for dance',()=>{
 const frames=[0,1,2,3].map(i=>({t:1+i/10,conf:.6,tilt:8,size:.09,ratio:1,
  hips:{x:.5,y:.5},anchor:{x:.5,y:.65},height:-i*.27,wide:72-i*20,
  contacts:i<2?[]:[{x:.5,y:.65,id:27},{x:.521,y:.652,id:28}]}))
 assert.equal(rotationExit(frames,frames[0]),1.2)
 assert.equal(rotationExit(frames.slice(0,3),frames[0]),1)
 assert.equal(rotationExit(frames.map(a=>({...a,contacts:[]})),frames[0]),1)
 const move={code:'fouetteOpen',start:0,end:1.2,t:.4}
 const capacity=danceCapacity([], [{...move,end:2}],[{start:9.9,end:10.7}],{from:0,to:19},rules)
 assert.equal(capacity.possible,1)
 assert.equal(capacity.shortfalls[0].seconds,7.9)
})
test('a ball can hit the carpet while the gymnast is airborne, never infer it from the airborne ankle',()=>{
 const frames=[1,1.4].map(t=>({t,conf:.75,tilt:3,anchor:{y:.75},hips:{y:.57},size:.1}))
 const events=[{t:1.2,start:1,end:1.4,code:'split',flight:true}]
 const path=[.56,.55,.63,.72,.65,.59,.54,.54].map((y,i)=>({t:.9+i/10,x:.47,y,r:.03,
  size:.1,ratio:1,quality:26,held:i<2||i>5,free:i>=2&&i<=5,ground:.9}))
 const run=(p=path,g=frames,a=events)=>leapBounces(p,g,a)
 assert.equal(run().length,1)
 assert.equal(run()[0].impact,path[3])
 assert.deepEqual(run(path.slice(0,-1)),[])
 assert.deepEqual(run(path,frames.slice(1)),[])
 assert.deepEqual(run(path.map(q=>({...q,y:q.y-.15}))),[])
 assert.deepEqual(run(path,frames,[...events,{code:'drop0',t:1.3}]),[])
 assert.deepEqual(run(path.map(q=>({...q,free:false}))),[])
})
test('a mirrored inclined cycle requires stable support, a return and independent handling for credit',()=>{
 for(const sign of [1,-1]){
  const frames=Array.from({length:11},(_,i)=>{
   const dir=sign*(i>=3&&i<=7?-1:1)
   if(i===2||i===7)return {t:i/10,conf:.63,ratio:1,tilt:i===2?39:155,
    size:.06,shoulders:{x:.51,y:i===2?.45:.55},hips:{x:.5,y:.5}}
   return {t:i/10,conf:.6,ratio:1,tilt:108,shoulders:{x:.5+dir*.09,y:.54},hips:{x:.5,y:.5},
    leg:{visibility:.8},anchor:{x:.5,y:.65,visibility:.7},height:.9,wide:166,bend:162,
    reliable:true,thighVisible:true,extension:172,size:.1}
  })
  assert.equal(inclinedReturn(frames).count,1)
  assert.equal(inclinedReturn(frames.map((a,i)=>i===7?{...a,shoulders:frames[2].shoulders}:a)),undefined)
  assert.equal(inclinedReturn(frames.slice(0,8)),undefined)
  assert.equal(inclinedReturn(frames.map(a=>({...a,anchor:null}))),undefined)
  const e={code:'pencheSpin',start:0,end:1,t:.5,x:.5,y:.5}
  resolveTurns([e],frames,[])
  assert.equal(e.code,'pencheSpin')
  const da={t:.4,start:.3,end:.6,code:'daRoll'}
  resolveTurns([e,{...da,dbAt:e.t}],frames,[])
  assert.equal(e.code,'pencheSpin')
  resolveTurns([e,da,{code:'fall',t:.5}],frames,[])
  assert.equal(e.code,'pencheSpin')
  resolveTurns([e,da],frames,[])
  assert.equal(e.code,'pencheTurn')
  assert.equal(e.rotations,1)
 }
})
test('a musical dip needs a large movement accent, no subdivision and sound on both sides',()=>{
 const levels=Array(100).fill(-11)
 levels.fill(-29,48,53)
 const m={t:5,x:.4,y:.4,conf:.7,strength:2.2,nearest:.3,delta:.27,strong:true,gap:.68,
  pulse:{period:.53,offset:.15,beats:9,cover:.88}}
 const run=(h=m,db=levels)=>phrasingFaults([{on:true,t:4},h,{on:true,t:6}],[],db)
 assert.equal(run().length,1)
 assert.deepEqual(run({...m,nearest:.04}),[])
 assert.deepEqual(run({...m,strength:1.02}),[])
 assert.deepEqual(run(m,levels.slice().fill(-64,48,53)),[])
})
import {checkBallLeaps} from './public/analyze.mjs'
import {compare} from './validate-scores.mjs'

test('only a measured small throw enveloping the complete leap invalidates isolated DB, not execution',()=>{
 const f={t:2,start:1.8,end:2.2,flight:true,code:'split'}
 const run=arc=>{
  const rows=[{...f},{...f,code:'splitSmall'}]
  checkBallLeaps(rows,{arcs:[arc],impacts:[]})
  return scorecard(rows).result
 }
 const arc={small:true,freeFrom:1.71,freeTo:2.31}
 assert.equal(run(arc).body,0)
 assert.equal(run(arc).e,9900)
 assert.equal(run({...arc,small:false}).body,300)
 assert.equal(run({...arc,freeTo:2.12}).body,300)
 assert.equal(run({...arc,freeFrom:1.9}).body,300)
})
test('blind evaluation keeps unknown references and unscored videos out of the averages',()=>{
 const values={total:15500,body:400,app:800,d:1200,a:7600,e:6700,p:0}
 const report=compare([{values},{values},{values:null}],[{total:15.5,a:7.4,e:6.9},{total:15.1},{total:14}])
 assert.equal(report.unscored,1)
 assert.equal(report.stats.total.mae,.2)
 assert.equal(report.stats.total.exact,1)
 assert.equal(report.stats.e.n,1)
 assert.equal(report.stats.a.mae,.2)
 assert.equal(report.stats.e.mae,.2)
 assert.equal(report.stats.app,undefined)
 assert.throws(()=>compare([{values}],[{body:1,app:1,d:3}]))
})

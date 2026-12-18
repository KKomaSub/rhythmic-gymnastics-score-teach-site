import {test} from 'node:test'
import assert from 'node:assert/strict'
import {isRibbon,ribbonActions,ribbonReader,validRibbon,recoverView} from './public/ribbon.mjs'
import {rules,validEvents} from './public/core.mjs'
import {scorecard} from './public/score.mjs'
import {replayMeasurements} from './public/analyze.mjs'

const point=(t,i=0)=>({t,x:.342+.016*i,y:.486,width:.18,height:.12,span:2.1,length:2.4,hand:15,gap:.24,peak:5,repeat:3,rings:4})
const pose=t=>({t,ratio:1.5,size:.11,conf:.81,tilt:10,hips:{x:.5,y:.6},shoulders:{x:.5,y:.49},
 profileSide:1,wrists:[{id:15,x:.418,y:.515,dx:-1.12,dy:.22}]})
const db={code:'balance',start:.6,t:1.2,end:1.8,x:.55,y:.46}
const rows=[1,1.1,1.2,1.3].map(point)
const frames=rows.map(p=>pose(p.t))
const run=(trace=rows,samples=frames,events=[db])=>ribbonActions(trace,samples,events,rules).events

const ring=t=>({...pose(t),hips:{x:.5,y:.5},shoulders:{x:.428,y:.52},leg:{x:.506,y:.34,visibility:.8},
 anchor:{x:.51,y:.72,visibility:.7},wide:168,height:1.4,tilt:103,thighVisible:true,conf:.62,bend:60,
 supportAngle:167,ringAngle:15,wrist:{x:.57,y:.55,visibility:.6},wrists:[]})

test('a stable ring with repeated coils counts once and only with evidence of the second criterion',()=>{
 const trace=Array.from({length:5},(_,i)=>({...point(1+i/10,i),x:.62+i*.009,y:.67}))
 const samples=trace.map(p=>ring(p.t))
 const judge=(diff={},a=trace)=>run(a,samples.map(p=>({...p,...diff})),[]).filter(e=>rules[e.code]?.[2]>0)
 const events=judge()
 assert.deepEqual(events.map(e=>e.code),['ringFree','daSpiral'])
 assert.equal(events[1].dbAt,events[0].t)
 assert.equal(scorecard(events).result.app,300)
 for(const diff of [{anchor:null},{ringAngle:undefined},{contacts:[{id:15,y:.72}]},{wrist:null}]){
  assert.equal(judge(diff).length,0)
 }
 assert.deepEqual(judge({},trace.map(p=>({...p,x:1-p.x}))).map(e=>e.code),['ringFree'])
 assert.equal(judge({},trace.slice(0,2)).length,0)
})

test('rotated view must stay near the tracked athlete and cannot replace reliable direct observations',()=>{
 const original={...ring(3),conf:.2}
 const candidate={f:ring(3)}
 assert.equal(recoverView([candidate],original).f.t,3)
 assert.equal(recoverView([candidate],{...ring(3),reliable:true}),undefined)
 assert.equal(recoverView([candidate],{...original,hips:{x:.09,y:.08}}),undefined)
 assert.equal(recoverView([{f:{...ring(3),tilt:12}}],original),undefined)
})

test('only multiple separated bands with a moving wrist and two criteria credit one ribbon DA',()=>{
 const events=validEvents([db,...run()],3,true)
 const a=events.find(e=>e.code==='daSpiral')
 assert.equal(a.dbAt,db.t)
 assert.equal(scorecard(events).result.app,300)
 assert.equal(scorecard([a]).result.app,0)
 assert.equal(run(rows.slice(0,1)).length,0)
 assert.equal(run(rows.map(p=>({...p,peak:1}))).length,0)
 assert.equal(run(rows.map(p=>({...p,x:.36}))).length,0)
 assert.equal(run(rows,frames,[])[0].code,'ribbonPattern')
 assert.equal(run(rows,frames.map(f=>({...f,profileSide:-1})))[0].code,'ribbonPattern')
 assert.equal(run(rows.map(p=>({...p,peak:4})))[0].code,'daSnake')
 assert.equal(run(rows,frames.map(f=>({...f,t:f.t+2}))).length,0)
 assert.ok(run(rows,frames.map((f,i)=>({...f,size:i%2?.21:.09}))).every(e=>e.code==='ribbonPattern'))
})

test('automatic detection rejects incidental edges, straight marks and sparse isolated matches',()=>{
 const trace=Array.from({length:70},(_,i)=>point(i*.1,i%3))
 assert.equal(isRibbon(trace,10),true)
 assert.equal(isRibbon(trace.map(p=>({...p,peak:2})),10),false)
 assert.equal(isRibbon(trace.slice(0,6),60),false)
 assert.equal(isRibbon(trace.map(p=>({...p,gap:2.3})),10),false)
})

test('ribbon measurements cannot inject scores, events or malformed geometry',()=>{
 const data={type:'리본',duration:3,fps:10,cycle:'2022',frames,ribbon:rows,summary:{result:{total:99999}},events:[db]}
 const result=replayMeasurements(data)
 assert.equal(result.range.cycle,'2022')
 assert.equal(scorecard(result.events).result.app,0)
 assert.ok(validRibbon(result.measurements.ribbon,3))
 for(const invalid of [{peak:Infinity},{t:3.1},{x:.02},{hand:55},{height:-.1},{repeat:1.5},{gap:-1}]){
  assert.throws(()=>replayMeasurements({...data,ribbon:[{...rows[0],...invalid}]}))
 }
 assert.throws(()=>replayMeasurements({...data,ribbon:[rows[0],rows[0]]}))
})

test('historical individual limits only apply to selected recordings',()=>{
 const old={cycle:'2022'}
 const list=['split','stag','horizontal','passe','backHeld','turn','pencheTurn','balance','splitPivotHeld']
  .map((code,i)=>({code,t:i*4}))
 const events=[...list,...Array.from({length:6},(_,i)=>({t:40+i*4,code:'risk'})),
  ...Array.from({length:21},(_,i)=>({t:70+i*3,code:'daSnake'}))]
 const a=scorecard(events),b=scorecard(events,undefined,old)
 assert.deepEqual([a.entries.body.length,a.entries.app.length],[12,15])
 assert.deepEqual([b.entries.body.length,b.entries.app.length],[14,20])
 assert.equal(scorecard(events,undefined,{cycle:'2030'}).result.total,a.result.total)
 const q=[{code:'fouettePair',rotations:4,t:12}]
 assert.equal(scorecard(q).result.body,500)
 assert.equal(scorecard(q,undefined,old).result.body,800)
})

test('a solid block or repeated static image cannot sustain ribbon motion',()=>{
 const a=ribbonReader(240,160),p=new Uint8Array(240*160*4).fill(225)
 for(let x=54;x<100;x++)for(let y=48;y<80;y++)p.set([190,10,150,255],(x+y*240)*4)
 for(let i=0;i<10;i++)a.read(p,pose(i*.1),i*.1)
 assert.ok(a.trace.length<=1)
 assert.ok(!isRibbon(a.trace,1))
})

import {checkStrip} from './public/panel.mjs'
test('validate both orderings of the two labels, reject a combined all-around score and a bad sum',()=>{
 const values=[13200,7800,8050,300],total=28750
 assert.equal(checkStrip(values,'EA',total).a,8050)
 assert.equal(checkStrip(values,'AE',total).a,7800)
 assert.equal(checkStrip(values,'EE',total),undefined)
 assert.equal(checkStrip(values,'EA',total*4),undefined)
 assert.equal(checkStrip(values,'EA',total+10),undefined)
})

import {airborneSplits} from './public/analyze.mjs'
test('signed oversplit requires airborne evidence, both knees and a grounded return',()=>{
 const ground=t=>({...pose(t),hips:{x:.5,y:.66},anchor:{x:.51,y:.89}})
 const high=t=>({...pose(t),bend:170,extension:152,wide:154,feet:.57,reliable:true,
   leg:{x:.43,y:.57},supportKnee:{x:.57,y:.57}})
 const clip=[ground(.75),high(1),high(1.07),ground(1.31)]
 const events=[{code:'split',t:1},{code:'splitMedium',t:1.08},{code:'foot',t:1.08}]
 const result=airborneSplits(events,clip)
 assert.deepEqual(result.map(e=>e.code),['split','foot'])
 assert.equal(airborneSplits(events,clip.slice(0,-1)).length,3)
 assert.equal(airborneSplits([],clip.slice(1)).length,0)
 const narrow=clip.map(f=>f.leg?{...f,supportKnee:{x:.42,y:.55}}:f)
 assert.equal(airborneSplits([],narrow).length,0)
 assert.equal(airborneSplits([],clip.map(f=>({...f,feet:.8}))).length,0)
})

import {opticalReturns,validPivots,pivotWindow} from './public/ribbon.mjs'
test('penché requires recurring profiles, a changing ribbon sweep on each return, and uninterrupted support',()=>{
 const timeline=Array.from({length:21},(_,i)=>{
  const dir=Math.cos(Math.PI*i/3)
  return {t:1+i/10,size:.12,x:.5+.034*dir,y:.5,base:.01,top:-.21*dir,
   strength:19,by:.65+.5*Math.sin(Math.PI*i/3),span:1.9}
 })
 const frames=timeline.map(p=>({...ring(p.t),ringAngle:undefined,bend:166,conf:.6}))
 const candidate={code:'pencheSpin',x:.5,y:.5,t:2,start:1.4,end:2.6}
 const resolve=(rows,events=[candidate])=>opticalReturns(rows,frames,events)
 assert.equal(validPivots(timeline,4),true)
 const turns=resolve(timeline)
 assert.equal(turns.length,1)
 assert.equal(turns[0].rotations,3)
 const calc=cycle=>scorecard(validEvents([...turns,candidate],4,true),undefined,{cycle})
 assert.equal(calc('2022').result.body,600)
 assert.equal(calc().result.body,700)
 assert.equal(resolve(timeline.map(p=>({...p,by:1}))).length,0)
 assert.equal(resolve(timeline.map(p=>({...p,top:0}))).length,0)
 assert.equal(resolve(timeline.map(p=>({...p,x:.5}))).length,0)
 assert.equal(resolve(timeline,[candidate,{t:2,code:'fall'}]).length,0)
 assert.equal(resolve(timeline,[]).length,0)
 assert.equal(validPivots([...timeline,timeline.at(-1)],4),false)
 assert.throws(()=>replayMeasurements({type:'리본',duration:4,fps:10,frames,ribbon:rows,pivots:[{...timeline[0],top:2}]}))
 const read=pivotWindow(candidate,frames,320,180)
 assert.equal(read(new Uint8Array(320*180*4).fill(230),1),undefined)
})

import {lastFloorPose} from './public/analyze.mjs'
test('a low floor finish is a navigation cue and cannot become a timed deduction',()=>{
 const late=Array.from({length:10},(_,i)=>({...ring(5+i*.1),anchor:null,conf:.35}))
 assert.equal(lastFloorPose(late,6),5.9)
 assert.equal(lastFloorPose(late,7),undefined)
 assert.equal(lastFloorPose(late.map(f=>({...f,tilt:8})),6),undefined)
 assert.equal(lastFloorPose(late.map(f=>({...f,anchor:{x:.51,y:.84}})),6),undefined)
 const r=replayMeasurements({duration:6,frames:late,fps:10,type:'리본'})
 assert.equal(r.finish.floorAt,5.9)
 assert.equal(r.finish.pose,false)
 assert.equal(scorecard(r.events,undefined,r.range).timeCost,0)
})

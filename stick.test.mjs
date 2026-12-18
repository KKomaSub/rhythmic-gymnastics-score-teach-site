import {test} from 'node:test'
import assert from 'node:assert/strict'
import {refineOpening} from './public/ribbon.mjs'

const rollData=()=>{
 const frames=Array.from({length:14},(_,i)=>({
  t:1+i/10,size:.15,ratio:1.75,conf:.69,tilt:5,
  facing:i<3||i>11?-.53:i>=5&&i<10?.52:0,
  profileSide:i===3?1:i===11?-1:undefined,
  shoulders:{x:.5,y:.35},hips:{x:.5,y:.5},anchor:{x:.47,y:.83}
 }))
 const hands=[{id:15,x:.58,y:.47},{id:16,x:.42,y:.22}]
 frames[1].wrists=hands;frames[11].wrists=[hands[0]];frames[12].wrists=hands
 const ribbon=[.28,.29,.31,.34,.36,.39,.43,.48].map((y,i)=>({
  t:frames[i+4].t,x:.51,y,span:4.8,width:.39,height:.16,gap:.32,peak:1,rings:1,
  hand:i===7?15:i<2?16:0
 }))
 return {frames,ribbon,type:'리본'}
}
test('arm and back roll needs a closed turn, descending orbit and a hand behind the body',()=>{
 const data=rollData(),events=[]
 refineOpening(data,events)
 assert.equal(events.length,1)
 assert.equal(events[0].code,'daRoll')
 assert.equal(events[0].t,2.1)
 refineOpening(data,events)
 assert.equal(events.length,1)
 for(const alter of [
  d=>d.type='볼',d=>d.cycle='2022',
  d=>d.frames.forEach(p=>p.facing=-.55),
  d=>d.frames[11].profileSide=1,
  d=>d.frames[11].wrists[0].x=.4,
  d=>d.frames[1].wrists[1].y=.42,
  d=>d.frames[12].wrists=[],
  d=>d.ribbon.forEach(p=>p.hand=15),
  d=>d.ribbon.forEach(p=>p.y=.33),
  d=>d.ribbon[5].y=.24,
  d=>d.ribbon[4].height=.75,
  d=>d.ribbon.splice(3,3),
 ]){
  const d=rollData(),v=[]
  alter(d);refineOpening(d,v)
  assert.equal(v.length,0,alter.toString())
 }
})
test('an interrupted roll or a handling sequence already counted does not earn a DA',()=>{
 for(const code of ['daCatch','risk','drop0','support','step','fall','fouettePair']){
  const events=[{code,t:1.7}]
  refineOpening(rollData(),events)
  assert.equal(events.length,1)
 }
})

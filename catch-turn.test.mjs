import {test} from 'node:test'
import assert from 'node:assert/strict'
import {refineFourth,catchView,validCatchView} from './public/flight.mjs'

function makeFourth(){
 const frames=[-.4,-.3,-.2,-.1,.2].map((dt,i)=>({
  t:4+dt,anchor:{x:.41,y:.8},conf:.75,tilt:3,...(i===2||i===3?
    {facing:.07,profileSide:-1}:{facing:-.66})}))
 const flights=Array.from({length:31},(_,i)=>({t:4+i/20,horizon:190}))
 const strands=Array.from({length:11},(_,i)=>{
  const view={x:.51,y:.54,legs:.165,back:712,torso:1350,left:270,right:325,lift:119,fall:0}
  if(i>=4)Object.assign(view,{legs:.051,back:328,torso:840,left:58})
  if(i>=6)Object.assign(view,{legs:.111,right:629,torso:1195,fall:54})
  if(i>=8)Object.assign(view,{legs:.155,back:132,lift:6,fall:165})
  return {t:5.55+i/20,view}
 })
 return {frames,flights,strands,w:1280,h:720,type:'리본',ribbon:[{t:6.4,gap:.15,span:3}]}
}
test('both half turns with the second in progress before the catch',()=>{
 const data=makeFourth()
 const e={t:4.5,start:3.5,end:6.4,code:'risk',extraTurn:true}
 const events=[{...e}]
 refineFourth(data,events)
 refineFourth(data,events)
 assert.equal(events.length,1)
 assert.equal(events[0].catchTurn,true)
 for(const change of [
  (d,v)=>delete v[0].extraTurn,
  (d,v)=>v[0].manual=true,
  (d,v)=>v.push({code:'drop0',t:5.9}),
  d=>d.cycle='2022',d=>d.ribbon=[],d=>d.flights=[],
  d=>d.frames=d.frames.slice(2),
  d=>d.frames.forEach(f=>delete f.profileSide),
  d=>d.strands.forEach(p=>p.view.legs=.144),
  d=>d.strands.forEach(p=>p.view.back=666),
  d=>d.strands.forEach(p=>p.view.lift=0),
  d=>d.strands.forEach(p=>p.view.fall=0),
  d=>d.strands.forEach(p=>p.view.fall=128),
  d=>d.strands.splice(2,5),d=>d.strands[5].view.x=.9,
  d=>d.strands.forEach(p=>delete p.view)
 ]){
  const d=makeFourth(),v=[{...e}]
  change(d,v)
  refineFourth(d,v)
  assert.equal(v[0].catchTurn,undefined,change.toString())
 }
})
test('catch view rejects empty frames and malformed evidence',()=>{
 const pixels=new Uint8Array(480*270*4)
 assert.equal(catchView(pixels,480,270),undefined)
 assert.equal(catchView(pixels.fill(255),480,270),undefined)
 assert.equal(validCatchView({}),false)
 assert.equal(validCatchView({...makeFourth().strands[0].view,legs:NaN}),false)
})

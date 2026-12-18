import {test} from 'node:test'
import assert from 'node:assert/strict'
import {supineSpirals} from './public/ribbon.mjs'

function supineView(side=1){
 const point=(x,y)=>({x:.5+side*x,y,visibility:.69})
 const pose=(t,x,y,tilt)=>({t,conf:.53,ratio:1.8,size:.14,tilt,hips:point(x,y),
   shoulders:point(x-.068,.76),leg:point(x,y-.15),wrist:point(x+.016,y+.032)})
 const frames=[pose(1,-.07,.72,101),pose(1.2,-.055,.7,114),pose(1.4,-.04,.68,125),
   pose(1.5,-.025,.68,128),pose(1.6,-.02,.68,126)]
 const coil=(t,x)=>({t,...point(x,.70),width:.16,height:.15,span:2.2,gap:.46,peak:5,repeat:4,rings:9})
 const ribbon=[coil(1,.12),{...coil(1.2,.05),peak:0,rings:0},coil(1.4,.075)]
 const edge=(t,x)=>({t,...point(-.07,.68),top:.46,base:.74,tip:.5-side*.06,ground:.76,
   full:12,stripes:4,left:.5+side*x-.08,right:.5+side*x+.08})
 const ripples=[edge(.95,.11),edge(1,.12),edge(1.6,.085)]
 return {type:'리본',frames,ribbon,ripples}
}
test('supine ribbon spiral requires shoulder support, moving folds and posterior wrist',()=>{
 for(const side of [1,-1]){
  const run=(edit=()=>{},events=[])=>{
   const d=supineView(side)
   edit(d)
   supineSpirals(d,events)
   supineSpirals(d,events)
   return events.filter(e=>e.code==='daSpiral').length
  }
  assert.equal(run(),1)
  for(const edit of [
   d=>d.frames[1].wrist=null,d=>d.frames[2].wrist.x=d.frames[2].shoulders.x,
   d=>d.frames[0].leg=null,d=>d.frames[0].anchor={y:.8},
   d=>d.frames[3].shoulders.y=.48,d=>d.ripples.pop(),
   d=>d.ripples.forEach(p=>p.full=2),d=>d.ribbon[2].peak=3,
   d=>d.ribbon[2].height=.29,d=>d.ribbon[0].x=d.ribbon[2].x,
   d=>d.type='후프',d=>d.cycle='2022'
  ])assert.equal(run(edit),0,String(edit))
  for(const code of ['daRoll','drop0','fall','risk','support'])
   assert.equal(run(undefined,[{t:1.3,code}]),0)
 }
})

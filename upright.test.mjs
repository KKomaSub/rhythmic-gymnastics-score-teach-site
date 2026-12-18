import {test} from 'node:test'
import assert from 'node:assert/strict'
import {backTurns} from './public/ribbon.mjs'
function rearView(waves,dir){
 const frames=[]
 for(let j=0;j<=10;j++){
  const t=(j+10)/10,side=j<5?dir:-dir
  const p={t,ratio:1.7,conf:.6,size:.15,tilt:5,anchor:{y:.76},
    facing:[-.7,-.45,-.27,.1,.26,.51,.3,.11,-.27,-.47,-.73][j],
    hips:{x:.5,y:.46},shoulders:{x:.5+.012*side,y:.31}}
  if(j===2||j===7)p.profileSide=side
  if(j===1||j===7)p.wrist={x:.5-.04*side,y:.42}
  frames.push(p)
 }
 const point=(t,dx,width,height,peak=5)=>({t,x:.5+dir*dx,y:.53,width,height,peak,rings:8,repeat:5,span:2.4,gap:.6})
 const ribbon=waves?[point(1,.07,.11,.35),point(1.4,-.08,.12,.28,2),
   point(1.6,-.07,.14,.2,1),point(1.9,.06,.28,.22)]:
   [point(1.1,.1,.15,.17),point(1.3,.06,.17,.21),point(1.6,-.01,.21,.24)]
 return {frames,ribbon,type:'리본'}
}
test('upright figures need a full turn, posterior hands and travelling folded contours',()=>{
 for(const waves of [true,false])for(const dir of [1,-1]){
  const score=(edit=()=>{},events=[])=>{
   const data=rearView(waves,dir)
   edit(data)
   backTurns(data,events)
   backTurns(data,events)
   return events.filter(p=>['daSnake','daSpiral'].includes(p.code)).map(p=>p.code)
  }
  assert.deepEqual(score(),[waves?'daSnake':'daSpiral'])
  for(const edit of [
    d=>d.frames[7].profileSide=dir,d=>d.frames[5].facing=.03,
    d=>d.frames[1].wrist=null,d=>d.frames[7].wrist.x=.5,
    d=>d.ribbon.forEach(p=>p.x=.49),d=>d.ribbon.forEach(p=>p.peak=3),
    d=>d.frames.at(-1).facing=0,d=>d.type='볼',d=>d.cycle='2022'
  ])assert.deepEqual(score(edit),[],String(edit))
  for(const code of ['daRoll','raffaeli','support','risk','drop0'])
   assert.deepEqual(score(undefined,[{code,t:1.51}]),[])
 }
})

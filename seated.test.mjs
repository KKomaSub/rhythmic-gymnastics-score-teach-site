import {kickProjections,refineFloor} from './public/flight.mjs'
import assert from 'node:assert/strict'

// A long shot with two vertical rotations, passing from standing to
// seated. A trial without the launch data tests the base independently.
function sequence(t=5){
 const flights=[],frames=[],kicks=[],ribbon=[{t:t-.3,gap:.3}]
 const pose=(s,tilt,dx,x=.5,y=.72,size=.04)=>({t:t+s,tilt,size,conf:.65,ratio:16/9,
   hips:{x,y},shoulders:{x:x+dx*size*9/16,y:y-size*Math.cos(tilt*Math.PI/180)}})
 frames.push({...pose(-.44,18,-.2,.45,.6,.13),anchor:{x:.4,y:.85}},
  {...pose(-.32,71,-.9,.45,.6,.13),anchor:{x:.4,y:.85}},
  {...pose(-.2,150,-.5,.45,.6,.13),wrist:{x:.42,y:.89},head:{x:.39,y:.75,visibility:.7}},
  pose(.2,152,.5),pose(.3,134,.66),pose(.5,78,.96))
 kicks.push({t:t-.2,at:t-.2,deg:90,tip:18,bands:[{band:1,x:.58,top:.585,bottom:.64,n:36,high:0}]},
  {t:t-.15,at:t-.2,deg:50,tip:19,bands:[{band:1,x:.56,top:.32,bottom:.39,n:42,high:25}]})
 for(let i=0;i<=50;i++){
  const s=i/20,x=260-i
  const projected=(1+Math.cos((i-12)*Math.PI*2/7))/2
  const top=Math.max(52,132-i*10)
  flights.push({t:t+s,x,top,bot:top+15,tx:x+4,sky:0,horizon:190,
    a:192,b:210,n:81,dx:11,side:0,width:Math.round(5+8*projected),
    mass:Math.round(41+67*projected),above:0})
  if(i>=12&&i%2===0){
   const seated=i>=26
   const f=pose(s,i===12?35:12,0,x/480,seated?.778:.72)
   if(!seated)f.anchor={x:x/480,y:.78}
   if(i<=16)f.contacts=[{x:.51,y:.78,id:27}]
   frames.push(f)
  }
 }
 return {w:480,h:270,frames,flights,kicks,ribbon}
}
function verify(d,want,fields={},others=[]){
 d={...d,kicks:kickProjections(d.kicks,d.frames)}
 const end=d.flights.at(-1).t
 const e={code:'daCatch',airReview:true,start:end-.4,t:end+.1,end:end+.72,...fields}
 refineFloor(d,[e,...others])
 const prior=JSON.stringify(e)
 refineFloor(d,[e,...others])
 assert.equal(JSON.stringify(e),prior)
 assert.equal(e.seated?(e.seatedRelease?(e.footRelease?'behind':'launch'):'base'):'none',want)
 if(want!=='none'){
  assert.equal(e.code,'risk')
  assert.equal(e.legCatch,true)
  assert.equal(e.airReview,undefined)
 }
}
import {test} from 'node:test'
for(const t of [3,43.5,93.25])test('seated turns with throw and foot catch at '+t,()=>{
 const d=sequence(t)
 verify(d,'behind')
 verify({...d,kicks:[]},'base')
 verify({...d,frames:d.frames.map(f=>({...f,head:null}))},'launch')
 verify({...d,frames:d.frames.map(f=>({...f,contacts:[]}))},'base')
 verify({...d,kicks:d.kicks.map(p=>({...p,bands:[]}))},'base')
 verify({...d,frames:d.frames.map(f=>({...f,anchor:null}))},'none')
 verify({...d,frames:d.frames.map(f=>({...f,hips:{...f.hips,y:.72}}))},'none')
 verify({...d,flights:d.flights.map(p=>({...p,width:7}))},'none')
 verify({...d,flights:d.flights.map(p=>({...p,mass:43}))},'none')
 verify({...d,flights:d.flights.map(p=>({...p,x:241}))},'none')
 verify({...d,flights:d.flights.map(p=>({...p,top:null,bot:null}))},'none')
 verify({...d,cycle:'2022'},'none')
 verify(d,'none',{manual:true})
 verify(d,'none',{airReview:false})
 verify(d,'none',{},[{code:'step',t:t+1}])
})

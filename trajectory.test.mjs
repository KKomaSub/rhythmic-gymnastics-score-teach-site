import test from 'node:test'
import assert from 'node:assert/strict'
import {distantRings,validRimView} from './public/rim-view.mjs'
import {descendingHoop,leapThrough} from './public/continuity.mjs'
import {heldSlope,sweepAccents} from './public/performance.mjs'

test('distant ring requires opposing gradients, not a bright horizontal line',()=>{
 const w=120,h=110,px=new Uint8ClampedArray(w*h*4)
 const f={size:9/h,hips:{x:.5,y:.8}}
 const draw=(x,y)=>px.fill(219,(w*y+x)*4,(w*y+x)*4+3)
 for(let x=0;x<w;x++)draw(x,48)
 assert.deepEqual(distantRings(px,w,h,f),[])
 for(let y=20;y<40;y++)for(let x=49;x<72;x++)
  if(Math.abs(Math.hypot((x-60)/9,(y-30)/6)-1)<.12)draw(x,y)
 assert.ok(distantRings(px,w,h,f).some(([x,y,r])=>Math.abs(x-60)<3&&Math.abs(y-30)<3&&r>=7))
})

const db={start:1,t:1.05,end:1.58,x:.53,y:.75,code:'turningSplit',flight:true}
function descent(){
 const rings=Array.from({length:18},(_,j)=>({t:.1+j*.05,
  rings:[[234-2*j,Math.round(60+1.7*j+.20*j*j),9,6,20,1000]]}))
 const d={type:'후프',w:400,h:240,frames:[],rimView:{rings,legs:[],lines:[],arcs:[],distant:[],rollEdges:[],sweeps:[],sky:[]}}
 const rows=Array.from({length:11},(_,j)=>({
  t:1+j*.05,x:.53,y:.75,s:10/240,profile:[135,0,0,135],
  rim:[j<=3?[-16+5*j,-43,19,9,8,6]:[],j===7?[-8,-42,3,11,2]:[],[]],
  strips:Array.from({length:4},(_,k)=>Array.from({length:11},(_,v)=>j===4&&!k&&v<5?[12+v*3]:[]))
 }))
 return {d,rows,rings}
}

test('weak negative contrasts survive replay but cannot prove a flight',()=>{
 const {rings,d}=descent()
 for(const p of rings)p.rings[0][5]=-46
 assert.equal(validRimView(d.rimView,2,400,240),true)
 assert.deepEqual(descendingHoop(rings,db,400,240,10),[])
 rings[0].rings[0][5]=-47
 assert.equal(validRimView(d.rimView,2,400,240),false)
})

test('a fixed ellipse or a linear pan is not evidence of a descending hoop',()=>{
 const {rings}=descent()
 assert.ok(descendingHoop(rings,db,400,240,10).length>=12)
 for(const [i,p] of rings.entries())p.rings[0][1]=60+i*5
 assert.deepEqual(descendingHoop(rings,db,400,240,10),[])
 for(const p of rings)p.rings=rings[0].rings
 assert.deepEqual(descendingHoop(rings,db,400,240,10),[])
})

test('catch and passage make one linked difficulty, never two',()=>{
 const {rows,d}=descent()
 const a=leapThrough(d,rows,[db],[])
 assert.equal(a.length,1)
 assert.equal(a[0].code,'daCatchPass')
 assert.equal(a[0].dbAt,db.t)
 assert.deepEqual(a[0].criteria,['validDB'])
 for(const code of ['fall','drop1','daCatch','risk','support'])
  assert.deepEqual(leapThrough(d,rows,[db],[{t:1.28,code}]),[])
 assert.deepEqual(leapThrough(d,rows,[],[]),[])
 assert.deepEqual(leapThrough({...d,cycle:'2022'},rows,[db],[]),[])
 assert.deepEqual(leapThrough({...d,type:'볼'},rows,[db],[]),[])
})

test('an arc and a leap cannot substitute for any of the three observed rim positions',()=>{
 for(const i of [0,1,2]){
  const {rows,d}=descent()
  for(const q of rows)if(i===2)q.strips=q.strips.map(a=>a.map(()=>[]))
  else q.rim[i]=[]
  assert.deepEqual(leapThrough(d,rows,[db],[]),[])
 }
})

test('a sustained torso inclination needs an anchored foot, leg contour and stable camera',()=>{
 const frames=Array.from({length:7},(_,i)=>({t:i*.05,anchor:{x:.5,y:.74},hips:{x:.5,y:.5},
  shoulders:{x:.6,y:.515},size:.1,ratio:1,wide:169,height:.4,conf:.84,tilt:98}))
 const d={actionView:frames.map(f=>({t:f.t,cross:[120,0,0,113]}))}
 const check=(part=frames,m=d)=>heldSlope(m,{code:'sideHold',start:0,end:.3},part)
 assert.equal(check().code,'torsoSmall')
 assert.equal(check(frames.map(f=>({...f,tilt:103}))).code,'torsoMedium')
 assert.equal(check(frames,{actionView:[]}),undefined)
 for(const change of [{tilt:90},{tilt:80},{anchor:{x:.6,y:.7}},{hips:{x:.5,y:.33}}])
  assert.equal(check(frames.map((f,i)=>i===3?{...f,...change}:f)),undefined)
 assert.equal(check(frames.slice(0,3)),undefined)
})

test('no rhythm deduction from an isolated arm motion or an audible subdivision',()=>{
 const marks=[3,4,6,7].map(t=>({t,on:true,delta:0}))
 marks.push({t:5,x:.5,y:.4,strong:true,conf:.9,delta:.25,label:'팔 뻗기',pulse:{offset:.25,cover:.8,period:.5,beats:7}})
 const frames=Array.from({length:5},(_,i)=>({t:4.8+i/10,size:.13,ratio:1,hips:{x:.5,y:.5},tilt:12,wrists:[{id:15,dx:(i-2)/3}]}))
 const beats=Array.from({length:8},(_,i)=>({t:3.25+i*.5,strength:1}))
 const a={fps:10,frames,beats,levels:Array(120).fill(-18),marks}
 assert.equal(sweepAccents(a).length,1)
 for(const patch of [{beats:[]},{marks:marks.slice(-1)},{claimed:[{t:5}]},{events:[{code:'fall',t:4.8}]},
  {beats:[...beats,{t:5.01,strength:.6}]},{frames:frames.map(f=>({...f,wrists:[]}))}])
  assert.deepEqual(sweepAccents({...a,...patch}),[])
})

import {calfProfile,validCalf,foldedPivot,distinguishPivots} from './public/kinematics.mjs'
function legImage(direction){
 const img=new Uint8ClampedArray(144*144*4).fill(255)
 for(let y=0;y<144;y++)for(let x=0;x<144;x++){
  const stem=Math.abs(x-72)<6&&y>38&&y<72
  const arm=Math.abs(y-42)<4&&(x-72)*direction>=0&&(x-72)*direction<=30&&direction
  if(stem||arm)img.fill(70,4*(y*144+x),4*(y*144+x)+3)
 }
 return img
}

test('a bent limb gives a signed corner, a straight axis does not',()=>{
 assert.deepEqual(calfProfile(legImage(0)),[])
 for(const dir of [-1,1]){
  const c=calfProfile(legImage(dir))
  assert.equal(c[0],dir)
  assert.ok(validCalf(c))
  for(const corrupt of [[0,...c.slice(1)],[...c,1],c.slice(0,-1),[...c.slice(0,-1),1000]])
   assert.equal(validCalf(corrupt),false)
 }
})

function sequence(mirror=1,scale=1){
 const d={type:'곤봉',actionView:[],frames:[],apparatus:[]}
 const size=.09*scale
 for(let k=0;k<=33;k++){
  const t=k*.05,phase=Math.floor(k/6),visible=k%6<3
  const sign=(phase%2?1:-1)*mirror
  const cross=[0,0,0,145,0,0,0,0,0,0,0,0,60+33*sign,60-33*sign]
  d.actionView.push({t,x:.5,y:.5,s:size,cross,column:[0,0,0,0,72],calf:visible?[sign,0,-31,0,12,6,199]:[]})
  d.frames.push({t,size,ratio:1,anchor:{x:.5,y:.66},conf:.7,tilt:89,thighVisible:true,
   wide:173,height:1.19,hips:{x:.5,y:.5},shoulders:{x:.5-sign*size,y:.5},
   wrists:[{x:.5-sign*.1,y:.38},{x:.5-sign*.08,y:.62}]})
  d.apparatus.push({t,score:460,bx:sign,by:1,dx:sign,dy:0})
 }
 return d
}
const pivot={code:'pencheTurn',t:.7,start:0,end:1.65,rotations:2}

test('folded pivot replaces the provisional pivot once under camera zoom or mirroring',()=>{
 for(const mirror of [1,-1])for(const scale of [.67,1.24]){
  const d=sequence(mirror,scale),events=[{...pivot}]
  distinguishPivots(d,events)
  distinguishPivots(d,events)
  assert.equal(events.length,1)
  assert.equal(events[0].code,'raffaeli')
  assert.equal(events[0].rotations,5)
 }
})

test('a camera discontinuity, a hidden hand, misaligned shape or missing gear prevents reclassification',()=>{
 for(const mutation of [
  d=>d.actionView[14].x=.8,
  d=>d.frames.forEach(f=>delete f.wrists),
  d=>d.frames.forEach(f=>f.tilt=43),
  d=>d.frames.forEach(f=>delete f.anchor),
  d=>d.actionView.forEach(p=>p.calf=[]),
  d=>d.actionView.forEach(p=>p.cross.fill(0,12)),
  d=>d.apparatus=[],
  d=>d.cycle='2022'
 ]){
  const d=sequence()
  mutation(d)
  assert.equal(foldedPivot(d,pivot),undefined)
 }
 for(const other of [{code:'support',t:.6},{code:'daSmall',t:.5,dbAt:pivot.t}]){
  const a=[{...pivot},other]
  distinguishPivots(sequence(),a)
  assert.deepEqual(a[0],pivot)
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {trappedBall,validOutlines,floorOutline} from './public/reception.mjs'
import {highThrowIntervals} from './public/apparatus-view.mjs'

const path=()=>{
 const g=Array.from({length:37},(_,i)=>{
  const t=.1+i/20
  return {t,x:.5,y:.1+.56*(t-1)**2,q:960}
 })
 return {g,peak:1,k:.56,height:.1,top:g[18]}
}
function fixture(){
 const before=Array.from({length:19},(_,i)=>({t:.1+i/10,conf:.6,tilt:47,size:.04,hips:{x:.5,y:.7}}))
 const after=Array.from({length:5},(_,i)=>({t:2.35+i/10,conf:.5,tilt:91,size:.09,hips:{x:.5,y:.74},
  shoulders:{x:.59,y:.74},wrists:[{x:.66,y:.72}]}))
 const outlines=Array.from({length:11},(_,i)=>({t:1.95+i/20,x:.36,y:.8,width:.28,
  slices:[i<3?75:40,36,36,32,30,31,32,39,53,48,38,40,37,28,26,20],
  dots:i<3?[]:[[21,22,5,36]]}))
 const tracks=after.map(f=>({f,t:f.t,u:-21,v:0,quality:82,hands:[{u:31,v:-3}]}))
 return [{frames:[...before,...after],w:480,h:480,type:'볼',objectView:{outlines,sky:path().g}},[path()],5,tracks,[]]
}
test('a new angle needs a leg closure, a stable patch and independent reacquisition',()=>{
 const data=fixture()
 assert.equal(validOutlines(data[0].objectView.outlines,4),true)
 const [e]=trappedBall(...data)
 assert.equal(e.code,'daCatch')
 assert.deepEqual(e.criteria,['withoutHands','outsideVisualField'])
 assert.equal(e.t,2.1)
 for(const corrupt of [
  a=>a[1][0].g.splice(0,23),
  a=>a[2]=12,
  a=>a[0].objectView.outlines.forEach(q=>q.slices[0]=39),
  a=>a[0].objectView.outlines.splice(6,2),
  a=>a[0].frames.push({t:2.1,size:.087,wrists:[{x:e.x,y:e.y}]}),
  a=>a[3][0].hands.push({u:-20,v:1}),
  a=>a[4].push({code:'risk',t:1}),
  a=>a[4].push({code:'drop0',t:2.25}),
  a=>a[0].cycle='2022',
  a=>a[0].type='곤봉'
 ]){
  const a=fixture()
  corrupt(a)
  assert.deepEqual(trappedBall(...a),[],String(corrupt))
 }
})
test('a blank carpet, duplicate outline or damaged colour observation cannot certify a trap',()=>{
 const buf=new Uint8ClampedArray(240*200*4).fill(240)
 assert.equal(floorOutline(buf,240,200,.2),undefined)
 const [p]=fixture()[0].objectView.outlines.slice(-1)
 for(const value of [[p,p],[{...p,slices:[18]}],[{...p,dots:[[15,14,25,10]]}],[null],[{...p,t:NaN}]]){
  assert.equal(validOutlines(value,4),false)
 }
})
test('a visible high arc interrupts a step sequence without conferring DA',()=>{
 const [m]=fixture()
 const result=highThrowIntervals(m)
 assert.equal(result.length,1)
 assert.deepEqual(Object.keys(result[0]).sort(),['end','high','start','t'])
 assert.deepEqual(highThrowIntervals({...m,frames:m.frames.map(p=>({...p,size:.09}))}),[])
 assert.deepEqual(highThrowIntervals({...m,objectView:{sky:path().g.filter(p=>p.t<1)}}),[])
 assert.deepEqual(highThrowIntervals({...m,cycle:'2022'}),[])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {dorsalRolls,bracedArms,validActions,measureCrop,reflections,recliningRolls} from './public/actions.mjs'
import {needsActionUpdate} from './public/analyze.mjs'
import {projectedTurns,cartwheelFlight} from './public/rim-view.mjs'
import {splitDuration} from './public/performance.mjs'
import {floorClosure} from './public/judging.mjs'

const image=fn=>{
 const data=new Uint8ClampedArray(144*144*4)
 for(let y=0;y<144;y++)for(let x=0;x<144;x++)data.set([...fn(x-72,y-72),255],(y*144+x)*4)
 return data
}
test('the four-sector rim test rejects mat lines and accepts a glossy disk',()=>{
 const pale=[245,236,234],dark=[90,39,34]
 assert.deepEqual(reflections(image((x,y)=>y>=0?dark:pale)),[])
 const data=image((x,y)=>Math.hypot(x,y)>8||Math.hypot(x+1,y+4)<2?pale:dark)
 assert.ok(reflections(data).some(([u,v,r])=>Math.hypot(u,v)<=2&&Math.abs(r-8)<=1))
})
test('old ball crops are readable and request new pixels only when not already sampled',()=>{
 const p=measureCrop(image(()=>[255,255,255]),{x:.5,y:.5,t:1,s:.1},'볼')
 const update=()=>needsActionUpdate({actionView:[p]},'볼')
 assert.deepEqual(p.reflect,[])
 assert.equal(update(),false)
 delete p.reflect
 assert.ok(validActions([p],'볼',2))
 assert.ok(update())
 p.reflect=[[0,1,9,124,255,30,0]]
 p.mat=[5,21,0,6,21,-1]
 assert.ok(validActions([p],'볼',2))
 p.mat[2]=-5
 assert.ok(!validActions([p],'볼',2))
 p.mat[2]=0
 p.reflect[0][2]=80
 assert.ok(!validActions([p],'볼',2))
})
const roll=dir=>[[0,-17],[0,-16],[0,-14],[0,-10],[2,-6],[6,-2],[10,3],[16,6],[20,8],[24,8],[28,8],[32,8],[38,8]].map(([u,v],i)=>({
 t:1+i*.05,f:{tilt:165,conf:.9},shoulder:{v:24},hands:[],s:.1,x:.5,y:.5,ratio:1.78,
 reflect:[[dir*u,v,9,116,100,80,46]],mat:[8,21,0,8,21,0]
}))
test('a single continuous unassisted trunk-to-arm roll scores once on either side',()=>{
 for(const sign of [1,-1]){
  const events=recliningRolls(roll(sign))
  assert.equal(events.length,1)
  assert.equal(events[0].code,'daRoll')
  assert.deepEqual(events[0].criteria,['floorPosition','withoutHands'])
 }
})
test('hand contact, mismatched depth, missing arm, loss in the middle or unchanging disk are rejected',()=>{
 for(const mutate of [
  g=>g[8].hands.push({u:18,v:7}),g=>g[5].s=.17,
  g=>g.forEach(p=>delete p.mat),g=>g.splice(4,3),g=>g.slice(5,7).forEach(p=>delete p.reflect),
  g=>g.forEach(p=>p.reflect=g[0].reflect),g=>g.forEach(p=>p.f.anchor={x:.5})
 ]){
  const g=roll(1)
  mutate(g)
  assert.deepEqual(recliningRolls(g),[])
 }
})
const track=()=>Array.from({length:21},(_,i)=>({t:i/20,x:240,a:110,b:140,width:i%4===2?15:7,mass:i%4===2?135:75}))
const pose=()=>track().map(({t},i)=>({t,tilt:6,anchor:true,conf:.8,hips:{x:.5},facing:Math.floor(i/4)%2?.6:-.6}))
test('two full returns in a distant view require continuous, synchronous changes of area and facing',()=>{
 const tr=track(),frames=pose()
 assert.equal(projectedTurns(tr,frames,480)?.peak.t,.5)
 assert.equal(projectedTurns(tr.slice(1,-2),frames,480),undefined)
 assert.equal(projectedTurns(tr.map(p=>({...p,mass:120})),frames,480),undefined)
 assert.equal(projectedTurns(tr,frames.map(p=>({...p,facing:.8})),480),undefined)
 assert.equal(projectedTurns(tr.filter(p=>p.t!==.45),frames,480),undefined)
 assert.equal(projectedTurns(tr,frames,640),undefined)
 assert.deepEqual(cartwheelFlight({type:'후프',frames,rimView:{distant:tr,sky:[]}},[]),[])
})
test('a cut on a prone finish cannot establish dance composition and incomplete entry cannot establish short balance',()=>{
 const f=pose()
 assert.equal(floorClosure(f,{found:true,from:0,to:90},{type:'곤봉',duration:90,breaks:[89.8]}),false)
 assert.equal(splitDuration({frames:f,actionView:track()},{code:'sideHold',start:.15,end:.75}),undefined)
})

test('separate forearm contours are required on both sides of the torso',()=>{
 const mat=image((x,y)=>y>6&&Math.abs(Math.abs(x)-30)<5?[117,80,55]:[220,220,222])
 assert.deepEqual(bracedArms(mat),[10,10])
 const p=measureCrop(mat,{t:0,x:.5,y:.4,s:.09},'볼')
 assert.ok(validActions([p],'볼',1))
 p.braced=[3,12]
 assert.ok(!validActions([p],'볼',1))
})
const backPath=dir=>[[0,-22],[0,-24],[0,-25],[0,-25],[0,-23],[2,-18],[3,-12],[5,-9],[8,-7],[10,-9],[12,-16],[14,-23],[16,-30],[18,-34],[20,-36]].map(([u,v],k)=>({
 t:k/20,s:.08,x:.5,y:.5,ratio:1.6,
 shoulder:{u:dir*(k<9?5:10),v:k<9?21:-26},hands:k<14?[]:[{u:-42,v:18},{u:42,v:18}],
 braced:k<10?[6,8]:[0,0],f:{conf:.9,tilt:k<9?150:25,leg:{y:.25}},
 reflect:[[dir*u,v,10,103,19,111,96]]
}))
test('a roll on the back requires a continuous rise to the shoulder and a release from the bent leg',()=>{
 for(const sign of [-1,1]){
  const events=dorsalRolls(backPath(sign))
  assert.equal(events.length,1)
  assert.deepEqual(events[0].criteria,['outsideVisualField','withoutHands'])
 }
 for(const breakTrack of [
  a=>a.forEach(q=>q.braced=[3,10]),a=>a.forEach(q=>delete q.f.leg),
  a=>a.forEach(q=>q.hands=[]),a=>a.slice(6,11).forEach(q=>q.reflect[0][5]=222),
  a=>a[14].hands[0]={u:20,v:-36},a=>a.splice(6,1)
 ]){
  const path=backPath(1)
  breakTrack(path)
  assert.equal(dorsalRolls(path).length,0)
 }
})

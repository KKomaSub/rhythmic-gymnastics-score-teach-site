import test from 'node:test'
import assert from 'node:assert/strict'
import {flightShapes,contourProfile,validProfile,validAngles,secondLook,axisSequence} from './public/phases.mjs'
import {measureCrop,validActions,floorClubs} from './public/actions.mjs'
import {exchangeAccents} from './public/performance.mjs'
import {formErrors} from './public/kinematics.mjs'
import {rules} from './public/core.mjs'
import {scorecard} from './public/score.mjs'
const point={x:.5,y:.5}
const shot=(code,t,width=.4)=>({code,t,...point,start:t-width,end:t+width})
const range=(n,fn)=>Array.from({length:n},(_,k)=>fn(k))

test('a valid DB outside the best eight remains a DA criterion, once only',()=>{
 const db=['sideHold','frontFree','deepFront','backFree','splitPivotFree','raffaeli','pencheTurn','turningSplit','split'].map((code,i)=>shot(code,2+i*4,1.3))
 const da={...shot('daSmall',33.45,.14),dbAt:34}
 const da2={...shot('daRoll',34.5,.15),dbAt:34}
 const c=scorecard([...db,da,da2])
 assert.equal(c.entries.body.length,8)
 assert.ok(!c.taken.has(db.at(-1)))
 assert.ok(c.taken.has(da))
 assert.equal(c.result.app,200)
 assert.ok(!c.taken.has(da2))
 const foul=scorecard([...db,da,shot('support',34.5,.1)])
 assert.equal(foul.taken.has(da),false)
 const repeated=scorecard([shot('split',8),db.at(-1),da])
 assert.equal(repeated.taken.has(da),false)
})
test('independent criteria inside a repeated DB and two readings of one base do not add credit',()=>{
 const a=shot('daTransfer',6,.2)
 assert.equal(scorecard([shot('sideHold',2),shot('sideHold',6),a]).taken.has(a),false)
 assert.equal(scorecard([a,shot('daPush',6.1,.2)]).entries.app.length,1)
})
test('reject fabricated or partial alternate joint pairs and impossible profiles',()=>{
 const img=new Uint8ClampedArray(144*144*4)
 const row=measureCrop(img,{...point,s:.15,t:1},'후프')
 assert.ok(validProfile(row.profile,'후프'))
 assert.deepEqual(contourProfile(img,'리본'),Array(6).fill(0))
 assert.ok(!validProfile([150,-1,0,150,0,0],'볼'))
 assert.ok(!validProfile(row.profile,'볼'))
 const a=[70,...Array(24).fill(0)]
 assert.ok(validAngles([a]))
 assert.ok(validActions([{...row,views:[a]}],'후프',4))
 for(const v of [[a,a,a,a],[a.slice(0,17)],[[70,99,...a.slice(2)]],[[70,Infinity,...a.slice(2)]]])
  assert.ok(!validActions([{...row,views:v}],'후프',4))
 const rows=range(2000,j=>({t:j/10,tilt:104,size:.13}))
 assert.ok(secondLook(rows,200).size<=165)
 assert.equal(secondLook(rows.map(f=>({...f,tilt:0})),200).size,0)
})
function leap(){
 const frames=range(9,j=>({t:j/10,tilt:23,ratio:1,size:.1,conf:.8,hips:{x:.5,y:j>2&&j<7?.42:.5},
   anchor:j<=2||j>=7?point:null,wide:j===4?175:120,facing:j<4?.5:j>5?-.5:0}))
 const actionView=range(11,k=>({t:.2+k/20,s:.1,x:.5,y:.46,cross:[0,0,0,0],profile:[155,4,0,165,-4,0]}))
 const balls=[{t:.28,quality:30,bx:-1,by:1},{t:.5,quality:33,bx:.4,by:1}]
 return {frames,actionView,balls,type:'볼'}
}
test('flight requires correlated apparatus motion and two sides of a split between foot contacts',()=>{
 const d=leap()
 assert.equal(flightShapes(d,[],rules)[0]?.code,'turningSplit')
 assert.deepEqual(flightShapes({...d,balls:[]},[],rules),[])
 assert.deepEqual(flightShapes(d,[shot('support',.45,.07)],rules),[])
 assert.deepEqual(flightShapes(d,[shot('split',.4)],rules),[])
 assert.deepEqual(flightShapes({...d,cycle:'2022'},[],rules),[])
 d.frames[4].anchor=point
 assert.deepEqual(flightShapes(d,[],rules),[])
})
test('no flight from occlusions, a moving edge or a stationary hoop',()=>{
 const d=leap()
 d.actionView.forEach(p=>p.profile.fill(0))
 assert.deepEqual(flightShapes(d,[],rules),[])
 assert.deepEqual(axisSequence({...d,type:'후프'},[],rules),[])
})
test('two club heads must separate after leaving the folded legs',()=>{
 const rows=range(18,i=>{
  const x=-32+3*i,y=Math.max(-25,8-i*5)
  const spots=[[x,y,135,2,240,35,54]]
  if(i>=14)spots.push([x+8,y,62,2,240,35,54])
  const hands=i>13?[{u:x,v:y},{u:x+8,v:y}]:[{u:-28,v:6},{u:-30,v:8}]
  return {...point,s:.13,t:i*.05,ratio:1.7,f:{tilt:95,height:.7,wide:17},shoulder:{u:24},hands,spots}
 })
 assert.equal(floorClubs(rows)[0]?.code,'daTwinSmall')
 assert.deepEqual(floorClubs(rows.map(p=>({...p,spots:p.spots.slice(0,1)}))),[])
 assert.deepEqual(floorClubs(rows.map(p=>({...p,f:{...p.f,anchor:point}}))),[])
})
test('the same arm accent must be visible in both hands and separated from both frequency bands',()=>{
 const marks=[{t:1,on:true,delta:.03,conf:.7},{t:4,label:'팔 내리기',on:false,conf:.8,delta:.25,strong:true,pulse:{period:.8,offset:.25,cover:.8,beats:6}},{t:6,on:true,delta:0,conf:.8}]
 const beats=[{t:3.75,strength:1},{t:4.55,strength:1}]
 const frames=range(7,j=>({t:3.7+j/10,conf:.8,size:.14,hips:point,ratio:1.7,
  wrists:[15,16].map(id=>({id,...point,dx:id===15?.2:-.1,dy:1.4-Math.abs(3-j)*.3}))}))
 const m={marks,beats,frames,levels:Array(80).fill(-20),fps:10}
 assert.equal(exchangeAccents(m)[0]?.code,'rhythm')
 assert.deepEqual(exchangeAccents({...m,claimed:[{t:4}]}),[])
 assert.deepEqual(exchangeAccents({...m,beats:[...beats,{low:{t:4.02,strength:.8}}]}),[])
 assert.deepEqual(exchangeAccents({...m,frames:frames.filter(f=>Math.abs(4-f.t)>.09)}),[])
 assert.deepEqual(exchangeAccents({...m,marks:[marks[1]]}),[])
})
test('a sloping entrance is not a torso error when the stable form reaches horizontal',()=>{
 const frames=range(8,j=>({t:.1+j/10,conf:.8,tilt:60+5*Math.min(j,6),hips:point,
  shoulders:{x:.61,y:.5},size:.1,ratio:1,height:1,wide:179,anchor:{x:.5,y:.7}}))
 const actionView=frames.map(p=>({...point,t:p.t,s:.1,cross:[170,0,0,165,0,0]}))
 const db=shot('sideHold',.45,.45)
 const d={frames,actionView}
 assert.deepEqual(formErrors(d,[db]),[])
 frames.forEach((f,i)=>f.tilt=[60,67,77,78,76,76,77,74][i])
 assert.equal(formErrors(d,[db])[0]?.code,'torsoMedium')
 assert.deepEqual(formErrors(d,[db,shot('torsoSmall',.45)]),[])
})

import {turnDuring,supportedReturn,completeTurns,liftedPass} from './public/phases.mjs'
const front=(v=1)=>[65,-8*v,-24,8*v,-24,-17,-24,17,-24,-31,-25,31,-25,-5*v,0,5*v,0,-5,21,5,21,-5,43,5,43]
test('the far side and both profiles are needed before a neck roll can use a turn',()=>{
 const g=[1,1,1,0,-1,-1,-1,-1,-1,-1,-1,0,1,1,1].map((v,k)=>({t:k/20,...point,s:.13,sweep:[front(v)]}))
 assert.equal(turnDuring(g,0,.7),true)
 assert.equal(turnDuring(g.slice(0,-4),0,.7),false)
 assert.equal(turnDuring(g.filter(p=>p.t!==.15),0,.7),false)
 assert.equal(turnDuring(g.map(p=>({...p,sweep:[front(p.t===.3?-1:1)]})),0,.7),false)
 const wrong=g.map(p=>({...p,sweep:[p.sweep[0].map((a,k)=>k===13?-5:k===15?5:a)]}))
 assert.equal(turnDuring(wrong,0,.7),false)
 assert.equal(turnDuring(g.map(p=>({...p,sweep:[]})),0,.7),false)
})
test('a zoom through a one-hand cartwheel needs crossed legs and support on both sides',()=>{
 const inverted=side=>[62,side*16,22,side*14,23,0,26,0,28,side*12,48,99,99,1,1,-2,0,24,-13,2,20,24,-37,-4,49]
 const actionView=range(15,k=>({t:.5+k/20,...point,s:.12,cross:[180,0,0,170],profile:[149,0,0,0,0,0],
  views:k===2?[inverted(1)]:k===10||k===13?[inverted(-1)]:[]}))
 const end=1.45
 const d={frames:[{t:end,tilt:14,anchor:point,conf:.71}],actionView,
  raised:[{...point,t:.8,top:-.2,size:.13,strength:18},{...point,t:.85,top:.2,size:.12,strength:18}]}
 const g={t:.6,start:0,end,dir:1,incomplete:true,pivot:{tilt:166},entry:{ratio:1.78,conf:.6,tilt:13},
  finish:{conf:.7,tilt:20},left:[{},{}],right:[{},{}]}
 assert.equal(supportedReturn(d,g),true)
 assert.equal(supportedReturn({...d,raised:[]},g),false)
 assert.equal(supportedReturn({...d,frames:[]},g),false)
 assert.equal(supportedReturn({...d,actionView:actionView.slice(0,11)},g),false)
 assert.equal(supportedReturn({...d,frames:[...d.frames,{t:.85,conf:.7,tilt:14}]},g),false)
 assert.equal(supportedReturn(d,{...g,dir:-1}),false)
})
test('two directions of a single frame do not count as two rotations, and a rim is insufficient for passage',()=>{
 const db={...shot('pencheTurn',1,1),rotations:1}
 const rows=range(39,k=>({t:(k+1)/20,...point,s:.1,views:[front(),front(-1)],cross:[175,0,0,170]}))
 const d={type:'후프',actionView:rows,frames:[{t:1,ratio:1,tilt:106,hips:point,shoulders:{x:.6,y:.5},size:.1,conf:.7}],
   apparatus:rows.map(p=>({...p,bx:1,by:0,r:.2,count:35}))}
 completeTurns(d,[db])
 assert.equal(db.rotations,1)
 assert.deepEqual(liftedPass(d),[])
})

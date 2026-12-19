import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clubSweeps,rotatingClubs,highPaths,validApparatusView,projectionSeries,refineApparatus} from './public/apparatus-view.mjs'
import {likelyClubs} from './public/analyze.mjs'
import {validEvents} from './public/core.mjs'
import {scorecard} from './public/score.mjs'
const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const view=()=>({sweeps:[],legs:[],bent:[],supports:[],sky:[],distant:[],disks:[],returns:[]})
const valid=v=>validApparatusView(v,12,1280,720)
const arc=make(35,i=>({x:.45+i/600,y:.14+.54*((i-17)/20)**2,t:i/20,q:155}))
test('one complete high throw produces one path even with multiple fits',()=>{
 const paths=highPaths(arc,16/9)
 assert.equal(paths.length,1)
 assert(Math.abs(paths[0].peak-.85)<.02)
})
test('fixed lights, one-sided paths and horizontally discontinuous tracks fail',()=>{
 for(const v of [arc.map(p=>({...p,y:.23})),arc.slice(0,18),arc.map(p=>({...p,x:p.t>.85?.94:p.x}))])
  assert.equal(highPaths(v,16/9).length,0)
})
test('limit image measurements to finite, ordered samples in range',()=>{
 const disk={t:.25,x:.5,y:.5,r:.02,q:20}
 const v={...view(),sky:arc,disks:[disk]}
 assert(valid(v))
 for(const z of [{x:2},{y:NaN},{q:20.3},{t:.11},{t:12.05},{r:0}]){
  assert(!valid({...v,disks:[{...disk,...z}]}))
 }
 assert(!valid({...v,sky:arc.toReversed()}))
 assert(!valid({...v,disks:Array(5).fill(disk)}))
 assert(!valid({...v,returns:[{t:.2,line:22,dots:[]}]}))
 assert(!valid({...v,sky:Array(11).fill(arc[0])}))
})
const club=(i,hand=4)=>{
 const phase=Math.PI*i/4+(hand===5?Math.PI:0)
 const dx=Math.cos(phase),dy=Math.sin(phase),bx=(hand===4?-1:1)+.6*dx,by=.6*dy
 return {t:i/10+1,dx,dy,x:.5+.05*bx,y:.5+.1*by,bx,by,size:.1,hand,ratio:2,r:0,score:450,under:true}
}
test('a sweep must cover 360 degrees without a reversal or a long gap',()=>{
 const a=make(9,i=>club(i))
 assert.equal(clubSweeps(a).length,1)
 assert.equal(clubSweeps(a.slice(0,-1)).length,0)
 assert.equal(clubSweeps(a.map((p,i)=>i<5?p:club(8-i))).length,0)
 assert.equal(clubSweeps(a.map((p,i)=>({...p,t:p.t+(i>4?1:0)}))).length,0)
})
const db={code:'fouettePair',start:.7,end:4,t:2,rotations:5,x:.5,y:.5}
const frames=make(9,i=>({t:1+i/10,size:.1,ratio:2,wide:90,conf:.7,tilt:5,hips:{x:.5,y:.5},
 leg:{x:.55,y:.5,visibility:.6},wrist:{y:.54}}))
const shafts=make(9,i=>[club(i),club(i,5)]).flat()
test('two simultaneous circles, under the working leg, only once on a DB',()=>{
 const events=[db]
 for(let k=0;k<2;k++)rotatingClubs({apparatus:shafts,frames},events)
 assert.equal(events.length,2)
 const clean=validEvents(events,10,true)
 assert.equal(clean.find(e=>e.code==='daClub').dbAt,db.t)
 assert.equal(scorecard(clean).result.app,200)
 assert.equal(scorecard(clean.filter(e=>e.code==='daClub')).result.app,0)
})
test('a single hand, two copies of one shaft, or no under-leg support never qualify',()=>{
 for(const rows of [shafts.filter(p=>p.hand===4),shafts.map(p=>club(Math.round((p.t-1)*10))),shafts.map(p=>({...p,under:false})),
   shafts.map(p=>({...p,dx:1,dy:0}))]){
  const events=[db];rotatingClubs({apparatus:rows,frames},events);assert.equal(events.length,1)
 }
})
test('persistent rims beat background shafts, isolated rims do not conceal paired clubs',()=>{
 const arms=make(70,i=>[club(i),club(i,5)]).flat()
 const rims=make(8,i=>({r:.12,t:i*.83+.9,x:.4,y:.4,size:.1,ratio:2,score:400,count:34}))
 const order=(a,b)=>a.t-b.t
 assert(likelyClubs([...arms,...rims].sort(order)))
 assert(!likelyClubs([...arms,...rims.map((p,i)=>({...p,t:i*.12+.9}))].sort(order)))
 assert(!likelyClubs([...arms.filter(a=>a.hand===5),...rims].sort(order)))
})
test('the torso must narrow in both width and mass to count a change of direction',()=>{
 const rows=make(25,i=>({t:i*.05,width:i%4===0?12:7,mass:i%4===0?96:58}))
 assert.equal(projectionSeries(rows).length,7)
 assert(projectionSeries(rows.map(p=>({...p,mass:65}))).length<2)
 assert(projectionSeries(rows.map(p=>({...p,width:12}))).length<2)
})
test('no body or apparatus points from an isolated arc without a gymnast or the wrong cycle',()=>{
 for(const data of [{frames:[],type:'곤봉'},{frames:[{}],type:'리본'},{frames:[{}],type:'볼',cycle:'2022'}]){
  const events=[];refineApparatus({...data,objectView:{...view(),sky:arc}},events)
  assert.deepEqual(events,[])
 }
})

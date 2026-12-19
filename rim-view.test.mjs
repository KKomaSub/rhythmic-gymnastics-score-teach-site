import test from 'node:test'
import assert from 'node:assert/strict'
import {rimPlan,rimReader,validRimView,matRotations,hoopTurns} from './public/rim-view.mjs'
import {readResultsTable} from './public/panel.mjs'

const input='| **난도 합계 (D Score)** | **11.500** | DB + DA |\n예술 점수 (A Score)\t8.250\n실시 점수 (E Score) 8.500\n벌점 (Penalty) | 0.000 | 12.123\n최종 총점 (Total) | 28.250'
test('a comparison without splits leaves both difficulty components unknown',()=>{
 assert.deepEqual(readResultsTable(input),{d:11500,a:8250,e:8500,p:0,total:28250,name:'직접 입력한 점수표',pasted:true})
 assert.equal(readResultsTable(input+'\n신체 난도 (DB) 7.500\n수구 난도 (DA) 4,000').app,4000)
})
test('reject ambiguous duplicates, missing parts, inconsistent arithmetic and overlong input',()=>{
 for(const table of [input+'\nDB 8',input+'\nDA 3\nDB 7',input+'\nD 11.500',
   input.replace('28.250','28.200'),input.replace('8.500','9.500'),input+' '.repeat(16000)])
  assert.equal(readResultsTable(table),undefined)
})
const sample=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function floor(){
 const frames=sample(11,i=>({t:i/10,ratio:1,hips:{x:.5,y:.66},shoulders:{x:.6,y:.66},tilt:90,size:.1,conf:.7,
   wrist:{visibility:.7,y:i<3||i>7?.55:.7}}))
 const arcs=sample(5,i=>{
  const w=i%2?.018:.085,b={n:14,l:.5-w,r:.5+w,top:.5,bottom:.56}
  return {t:(i+3)/10,x:.5,y:.66,size:.1,hi:b,mid:b}
 })
 return {frames,rimView:{arcs},apparatus:[{t:.21,x:.5,count:39,r:.105}]}
}
test('two open-to-edge transitions with ring and wrist recovery count only once',()=>{
 const data=floor()
 assert.deepEqual(matRotations(data,[]).map(e=>e.code),['daAxis'])
 for(const code of ['daAxis','support','fall','drop3','risk'])assert.equal(matRotations(data,[{t:.5,code}]).length,0)
})
test('an occluded ring, static band, missing ring track or raised hand cannot substitute for an edge',()=>{
 for(const edit of [d=>d.rimView.arcs.splice(1,1),d=>d.rimView.arcs.splice(3,1),d=>d.apparatus=[],
  d=>d.frames[5].wrist.y=.5,d=>d.rimView.arcs.forEach(p=>p.hi=p.mid=d.rimView.arcs[0].hi)]){
  const d=floor();edit(d);assert.deepEqual(matRotations(d,[]),[])
 }
})
function turn(){
 const legs=sample(33,i=>{
  const dir=Math.round(i/8)%2?-1:1
  return {t:i/20,top:dir*(i%8?.1:.31),x:.5-dir*.025,y:.45,size:.1,base:0,strength:20,free:12}
 })
 const frames=legs.map(p=>({t:p.t,tilt:123,conf:.6,wide:166,ratio:1,hips:{x:p.x,y:p.y}}))
 const lines=legs.map(p=>({t:p.t,x:p.x-Math.sign(p.top)*.13,y:.5,len:.14,hits:25,dir:1,slope:0}))
 return {frames,rimView:{legs,lines}}
}
test('two penché turns require a return, a moving leg and corroborating rim',()=>{
 const d=turn()
 assert.deepEqual(hoopTurns(d,[]).map(e=>e.rotations),[2])
 assert.deepEqual(hoopTurns(d,[{code:'risk',t:.7}]),[])
 for(const edit of [a=>a.rimView.lines=[],a=>a.rimView.legs.pop(),a=>a.rimView.lines.forEach(l=>l.x=.5),
  a=>a.rimView.legs.forEach(l=>l.x=.5),a=>a.frames.forEach(f=>f.wide=73)]){
  const a=turn();edit(a);assert.deepEqual(hoopTurns(a,[]),[])
 }
})
test('processing windows are bounded and a blank image provides no ring evidence',()=>{
 const frames=sample(2000,i=>({...floor().frames[0],t:i/10,wide:165}))
 const plan=rimPlan(frames,270,200)
 assert.ok(plan.times.length>0&&plan.times.length<=1420&&plan.times.every((t,i,a)=>t>=0&&t<200&&(!i||t>a[i-1])))
 const r=rimReader(frames.slice(0,10),480,270,plan)
 r.read(new Uint8ClampedArray(480*270*4),0)
 assert.deepEqual(r.view.lines,[])
 assert.ok(validRimView(r.view,200,1920,1080))
 const line=turn().rimView.lines[0]
 for(const lines of [[line,line],[{...line,x:2}],[{...line,t:NaN}],[{...line,hits:1}],[{...line,shadow:{}}]]){
  assert.equal(!!validRimView({...r.view,lines},200,1920,1080),false)
 }
})
test('a later visible hoop with a missing release and wrist is a review only',()=>{
 const d=floor()
 for(const f of d.frames)if(f.t>=.3&&f.t<=.7)delete f.wrist
 d.apparatus=[.8,.9].map(t=>({t,count:35,x:.51,gap:.2,r:.1}))
 assert.deepEqual(matRotations(d,[]).map(e=>e.code),['hoopAxisReview'])
 assert.deepEqual(matRotations(d,[{code:'support',t:.3}]),[])
 d.rimView.arcs.splice(1,1)
 assert.deepEqual(matRotations(d,[]),[])
})
test('a single clear thigh pair also needs repeated straight legs and all five rim matches',()=>{
 const d=turn()
 for(const p of d.frames)delete p.wide
 Object.assign(d.frames[8],{wide:172,thighVisible:true})
 for(const [i,l] of d.rimView.legs.entries()){
  l.strength=22;l.free=13
  if(i%8===1||i%8===7)l.top=Math.sign(l.top)*.22
 }
 assert.deepEqual(hoopTurns(d,[]).map(e=>e.rotations),[2])
 const noRim=structuredClone(d)
 noRim.rimView.lines=noRim.rimView.lines.filter(p=>Math.abs(p.t-.8)>.15)
 assert.deepEqual(hoopTurns(noRim,[]),[])
 const noCalf=structuredClone(d)
 noCalf.rimView.legs.forEach(p=>p.free=9)
 assert.deepEqual(hoopTurns(noCalf,[]),[])
 d.frames[8].thighVisible=false
 assert.deepEqual(hoopTurns(d,[]),[])
})
test('keep scanning a contiguous inverted pose when knee landmarks disappear',()=>{
 const frames=sample(20,i=>({t:i/10,hips:{x:.45,y:.49},size:.12,ratio:1.78,conf:.6,
    tilt:i<5?90:i<8?20:145}))
 const extended=rimPlan(frames,270,2)
 assert.ok(extended.legs.has(1.5))
 for(const f of frames.slice(8))f.hips.x=.86
 assert.ok(!rimPlan(frames,270,2).legs.has(1.5))
})

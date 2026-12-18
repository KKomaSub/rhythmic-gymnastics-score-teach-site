import {test} from 'node:test'
import assert from 'node:assert/strict'
import {refineExecution,slideReader,validSlides} from './public/ribbon.mjs'
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const basic={type:'리본',w:1280,h:720}
const heading=i=>Math.cos(Math.PI*i/6)
const raised=list(49,i=>({t:2+i*.05,top:.4*heading(i),y:.49,free:14,strength:24}))
const spin={t:3.1,start:2,end:4.4,rotations:4,code:'pencheTurn'}
function makeData(drift){
 const slides=list(49,i=>{
  const d=drift*i+.012*heading(i)
  return {t:2+i*.05,x:.41+d,ankle:.416+d+.002*heading(i),y:.8,pan:.001,trim:.001}
 })
 return {...basic,raised,slides}
}
function judge(data,event=spin,others=[]){
 const a=[event,...others]
 const n=a.length
 refineExecution(data,a)
 refineExecution(data,a)
 return a.slice(n).map(p=>p.code)
}
test('rotation sliding requires matching camera compensation at the ankle and foot on both profiles',()=>{
 const moving=makeData(.00155),stationary=makeData(.001)
 assert.equal(validSlides(moving.slides,8),true)
 assert.deepEqual(judge(moving),['slide'])
 assert.deepEqual(judge(stationary),[])
 assert.deepEqual(judge(moving,{...spin,rotations:undefined}),[])
 assert.deepEqual(judge({...moving,cycle:'2022'}),[])
 assert.deepEqual(judge({...moving,type:'후프'}),[])
 assert.deepEqual(judge(moving,spin,[{code:'step',t:3.6}]),[])
 assert.deepEqual(judge({...moving,raised:raised.filter(p=>p.top>0)}),[])
 assert.deepEqual(judge({...moving,slides:moving.slides.map((p,i)=>({...p,ankle:stationary.slides[i].ankle}))}),[])
 assert.deepEqual(judge({...moving,slides:moving.slides.map(p=>({...p,trim:.00155}))}),[])
 assert.deepEqual(judge({...moving,slides:moving.slides.filter((p,i)=>i!==25)}),[])
 assert.deepEqual(judge({...moving,slides:moving.slides.map((p,i)=>i===16?{t:p.t}:p)}),[])
})
test('untextured frames and invalid slide measurements cannot establish movement',()=>{
 const reader=slideReader(240,135),px=new Uint8Array(240*135*4)
 assert.deepEqual(reader(px,1),{t:1})
 assert.deepEqual(reader(px,1.05,{x:.5,y:.47,size:.13}),{t:1.05})
 const q=makeData(.001).slides[0]
 for(const p of [{ankle:null},{trim:NaN},{pan:.09},{x:1.1},{y:.4},{t:10}])
  assert.equal(validSlides([{...q,...p}],8),false)
 assert.equal(validSlides([q,q],8),false)
})
test('side balance trunk angle uses the most favourable observed pose separately from duration',()=>{
 const e={t:1.5,start:1.2,end:1.7,code:'sideHold'}
 const frames=list(4,i=>({t:1.27+i*.1,conf:.6,tilt:[73,78,77,74][i],size:.14,ratio:1.77,
  anchor:{x:.47,y:.79},hips:{x:.45,y:.45},shoulders:{x:.53,y:.42}}))
 const raised=frames.map(({t})=>({t,strength:24,free:14}))
 const data={...basic,frames,raised}
 assert.deepEqual(judge(data,e,[{t:1.5,code:'brief'}]),['torsoMedium'])
 assert.deepEqual(judge({...data,frames:frames.map(p=>({...p,tilt:p.tilt+4}))},e),['torsoSmall'])
 assert.deepEqual(judge({...data,frames:frames.map(p=>({...p,tilt:88}))},e),[])
 assert.deepEqual(judge({...data,raised:[]},e),[])
 assert.deepEqual(judge({...data,frames:frames.map((p,i)=>i===1?{...p,anchor:{x:.7,y:.75}}:p)},e),[])
 assert.deepEqual(judge(data,{...e,code:'frontFree'}),[])
 assert.deepEqual(judge(data,e,[{t:1.5,code:'torsoSmall'}]),[])
})
test('static background blocks recover horizontal displacement separately from support position',()=>{
 const w=320,h=180,p={x:.5,y:.46,size:.13},reader=slideReader(w,h)
 function pic(offset,shift){
  const pixels=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const gray=y>103?225:Math.floor(128+116*Math.sin((x-offset)*1.54+y*7.85+(x-offset)*y*.036))
   const leg=y>=107&&y<=145&&Math.abs(x-160-shift)<4
   pixels.set(leg?[154,122,87,255]:[gray,gray,gray,255],4*(w*y+x))
  }
  return pixels
 }
 const start=reader(pic(0,0),1,p)
 const end=reader(pic(3,5),1.05,p)
 assert.equal(validSlides([start,end],3),true)
 assert.equal(start.x,.5)
 for(const method of ['pan','trim'])assert.ok(Math.abs(end[method]*w-3)<.2)
 for(const point of ['x','ankle'])assert.ok(Math.abs((end[point]-start[point]-end.pan)*w-2)<.2)
})

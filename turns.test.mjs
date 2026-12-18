import {periodRun} from './public/flight.mjs'
import {refineBody} from './public/flight.mjs'
import assert from 'node:assert/strict'

// Two regular turns followed by a slower turn. Half turns alternate
// between frontal and rear views: two width maxima per full turn.
function example(t=2,k=1){
 const flights=[],frames=[]
 for(let j=0;j<=34;j++){
  const s=j*.05,at=t+s,x=k*(170+j)
  const turns=j<=20?j/10:2+(j-20)/14
  const broad=(Math.cos(4*Math.PI*turns)+1)/2
  flights.push({t:at,x,horizon:k*190,a:k*192,b:k*210,n:81*k*k,dx:k*6,sky:0,
   width:Math.round(k*(6+7*broad)),mass:Math.round(k*k*(72+43*broad)),above:Math.round(k*k*(27+31*broad)),
   top:k*48,bot:k*90,tx:x+3*k,side:0})
  if(j%2===0)frames.push({t:at,conf:.75,hips:{x:x/(480*k),y:.72},tilt:6})
 }
 return {w:480*k,h:270*k,flights,frames}
}
const risk=d=>({code:'risk',start:d.flights[0].t-.42,t:d.flights[10].t,end:d.flights.at(-1).t+.55})
function verify(d,expected,fields={},other=[]){
 const e=Object.assign(risk(d),fields)
 refineBody(d,[e,...other])
 assert.equal(!!e.extraTurn,expected)
 const prior=JSON.stringify(e)
 refineBody(d,[e,...other])
 assert.equal(JSON.stringify(e),prior)
}
import {test} from 'node:test'
for(const start of [1,12.05,95.2])test('extra turn with deceleration at '+start,()=>{
 const d=example(start)
 const run=periodRun(d.flights)

 assert.equal(run?.rotations,3)
 // A lower contrast final turn can still be verified using the
 // region above the carpet when the initial cadence tracker stops.
 const slowed={...d,flights:d.flights.map((p,j)=>{
  if(j<=20)return p
  const phase=(1+Math.cos((j-20)*Math.PI*2/7))/2
  return {...p,width:Math.round(6+3*phase),mass:Math.round(76+19*phase)}
 })}
 assert.equal(periodRun(slowed.flights)?.rotations,2)
 verify(slowed,true)
 verify({...slowed,flights:slowed.flights.map(p=>({...p,above:20}))},false)
 verify(d,true)
 verify({...d,cycle:'2022'},false)
 for(const key of ['manual','axisRelease','linkedRoll','legCatch','footRelease'])verify(d,false,{[key]:true})
 verify(d,false,{},[{t:start+.5,code:'drop0'}])
 verify({...d,frames:[]},false)
 verify({...d,frames:d.frames.map(p=>({...p,tilt:74}))},false)
 verify({...d,flights:d.flights.slice(0,27)},false)
 verify({...d,flights:d.flights.map(p=>({...p,above:20}))},false)
 verify({...d,flights:d.flights.map((p,i)=>i>21?{...p,top:null,bot:null,tx:null}:p)},false)
})

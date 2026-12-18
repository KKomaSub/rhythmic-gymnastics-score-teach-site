import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seekSample} from './public/analyze.mjs'
function player(){
 const p=new EventTarget()
 p.duration=18
 p.readyState=4
 p.position=0
 p.requestVideoFrameCallback=cb=>{p.show=cb;return 42}
 p.cancelVideoFrameCallback=id=>{p.cancelled=id}
 Object.defineProperty(p,'currentTime',{get(){return p.position},set(t){
  p.position=t
  queueMicrotask(()=>{p.dispatchEvent(new Event('seeked'));if(p.show&&!p.hidden)setTimeout(()=>{p.drawn=true;p.show()},6)})
 }})
 return p
}
test('the fallback waits for the requested image after seeked',async()=>{
 const p=player(),signal=new AbortController().signal
 await seekSample(p,1,signal)
 assert.ok(p.drawn)
 assert.ok(p.currentTime>1&&p.currentTime<1.002)
 assert.equal(p.cancelled,42)
})
test('a missing presentation callback cannot block analysis and a near-end seek stays inside',async()=>{
 const p=player(),signal=new AbortController().signal
 p.hidden=true
 await seekSample(p,17.999,signal)
 assert.equal(p.currentTime,17.999)
 assert.equal(p.cancelled,42)
 delete p.requestVideoFrameCallback
 await seekSample(p,0,signal)
 assert.equal(p.currentTime,0)
})
test('an aborted capture does not start another seek',async()=>{
 const p=player(),controller=new AbortController()
 controller.abort()
 await assert.rejects(seekSample(p,3,controller.signal),{name:'AbortError'})
 assert.equal(p.currentTime,0)
})

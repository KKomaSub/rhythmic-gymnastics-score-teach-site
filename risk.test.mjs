import {validEvents,rotationRule} from './public/core.mjs'
import assert from 'node:assert/strict'
const event={code:'risk',x:.45,y:.53,t:7,start:5,end:8}
for(const [flags,expected] of [
 [{},2],[{extraTurn:true},3],[{seated:true},2],[{seated:true,legCatch:true},4],
 [{seated:true,legCatch:true,seatedRelease:true},6],
 [{seated:true,legCatch:true,seatedRelease:true,footRelease:true},7],
 [{extraTurn:true,seated:true,legCatch:true,footRelease:true},3],
 [{seated:true,legCatch:true,footRelease:true},4]
]){
 const source={...event,...flags}
 const [local]=validEvents([source],10,true)
 assert.equal(rotationRule(local)[2],expected)
 assert.equal(rotationRule(local,undefined,'2022')[2],2)
 const [external]=validEvents([source],10,false)
 assert.equal(rotationRule(external)[2],2)
}

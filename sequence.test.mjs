import test from 'node:test'
import assert from 'node:assert/strict'
import {secondaryActions,contourSkills,kneeSequence,broadcastWindow,isolatedTiming,pairedAccents}from'./public/sequence.mjs'
import {rules,validEvents}from'./public/core.mjs'
import {scorecard}from'./public/score.mjs'
import {describePanel,columns,inferPanel}from'./public/panel-model.mjs'
const point={x:.45,y:.43}
const db={...point,code:'sideHold',start:0,end:1.2,t:.6}
const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const f=i=>({t:i/10,hips:{x:.5,y:.48},shoulders:{x:.42,y:.46},tilt:79,wide:174,conf:.82,size:.1,ratio:1.7,
 height:.8,anchor:{x:.5,y:.72,visibility:.8},supportAngle:155,supportSide:'왼쪽',plant:{side:'왼쪽'},
 supportKnee:{x:.515,y:.61,visibility:.9},wrist:{x:.4,y:.6},wrists:[{id:15,x:.4,y:.6,dx:-.5,dy:1}]})
test('stable knee deflection is charged once, duplicates and momentary foreshortening are suppressed',()=>{
 const d={frames:make(9,f)}
 assert.deepEqual(kneeSequence(d,[db,db]).map(x=>x.code),['supportKnee'])
 assert.deepEqual(kneeSequence(d,[db,{...db,code:'knee'}]),[])
 assert.deepEqual(kneeSequence({...d,cycle:'2022'},[db]),[])
 assert.deepEqual(kneeSequence({frames:d.frames.slice(0,2)},[db]),[])
 assert.equal(kneeSequence({frames:d.frames.map(f=>({...f,supportAngle:161}))},[db])[0].code,'kneeReview')
})
test('independent contour and moving implement can corroborate a body skill, never duplicate it',()=>{
 const d={type:'곤봉',frames:make(9,f),objectView:{legs:make(12,i=>({t:i*.05,x:.5,y:.48,size:.1,base:.05,top:.05,strength:19,free:12}))},
  apparatus:make(5,i=>({t:i/10,x:.1+i*.02,y:.4,score:470}))}
 assert.equal(contourSkills(d,[],rules)[0].code,'sideHold')
 assert.deepEqual(contourSkills({...d,apparatus:[]},[],rules),[])
 assert.deepEqual(contourSkills(d,[db],rules),[])
 assert.deepEqual(contourSkills({...d,frames:d.frames.map(p=>({...p,anchor:null}))},[],rules),[])
})
test('ball throw needs two concurrent criteria at one end of an intact flight',()=>{
 const balls=[.6,.6,.49,.46,.49,.6,.6].map((y,i)=>({x:.4+i*.025,y,r:.02,t:i/10,size:.1,ratio:1.7,
  gap:i>=2&&i<=4?.9:0,held:i<2||i>4,free:i>=2&&i<=4,quality:40,behind:i<2,under:i>4}))
 const d={type:'볼',frames:make(9,f),balls}
 assert.equal(secondaryActions(d,[],rules)[0].code,'ballArcReview')
 const result=secondaryActions(d,[db],rules)
 assert.equal(result[0].code,'daSmall')
 assert.equal(result[0].dbAt,db.t)
 assert.equal(scorecard(validEvents(result,2,true)).result.app,0)
 assert.equal(scorecard(validEvents([db,...result],2,true)).result.app,200)
 assert.deepEqual(secondaryActions(d,[db,{...db,code:'risk'}],rules),[])
 balls[3].quality=0
 assert.deepEqual(secondaryActions(d,[db],rules),[])
})
test('ribbon folds and body credit without an observable second criterion are review-only',()=>{
 const d={type:'리본',frames:make(9,f),ribbon:make(4,i=>({...point,t:i*.1,peak:5,rings:4,repeat:3,span:3,gap:.2}))}
 const result=secondaryActions(d,[db],rules)
 assert.equal(result[0].code,'coilReview')
 assert.equal(scorecard([db,...result]).result.app,0)
 assert.deepEqual(secondaryActions(d,[db,{...db,code:'daRoll'}],rules),[])
})
test('broadcast crop ignores introduction and exit without creating a time deduction',()=>{
 const d={duration:153,levels:[0],frames:make(904,i=>({...f(i),t:36+i/10}))}
 const range=broadcastWindow(d,null,null,()=>({found:true,from:36}))
 assert.ok(range.from>32&&range.from<=36&&range.to>=126&&range.to<=132)
 assert.equal(scorecard([{...db,t:73}],undefined,range).result.p,0)
 assert.equal(broadcastWindow({...d,frames:make(1530,f)},null,null,()=>({})),null)
 assert.equal(broadcastWindow({...d,frames:[]},null,null,()=>({})),null)
})
test('two-hand accent requires two independently observed hands and is not counted twice',()=>{
 const a=make(5,i=>({...f(i),wrists:[15,16].map(id=>({id,x:.5,y:.5,dx:0,dy:Math.abs(2-i)*.45}))}))
 assert.equal(pairedAccents(a).length,1)
 assert.deepEqual(pairedAccents(a,[{t:.2}]),[])
 assert.deepEqual(pairedAccents(a.map(p=>({...p,wrists:p.wrists.slice(1)}))),[])
})
test('a silent passage, a bass onset, recovery or an existing fault must veto a rhythm charge',()=>{
 const marks=[3,4,5,6].map(t=>({...point,t,label:'상체',conf:.7,on:t!==5,delta:t===5?.25:0,strong:true}))
 const beats=make(12,i=>({t:2.25+i*.5,strength:1}))
 const data={marks,beats,events:[],levels:Array(100).fill(-23),claimed:[],fps:10,frames:make(94,f)}
 assert.equal(isolatedTiming(data)[0].code,'rhythm')
 for(const patch of [{beats:[...beats,{t:5,low:{strength:1,t:5}}]},{levels:Array(100).fill(-65)},
  {events:[{t:5,code:'drop1'}]},{claimed:[{t:5,code:'rhythm'}]}])assert.deepEqual(isolatedTiming({...data,...patch}),[])
})
test('insufficient motion, single still frame, early cycle and a short segment have no international estimate',()=>{
 const card=scorecard([db]),music={compared:52,aligned:30}
 const d={type:'볼',fps:10,duration:90,frames:make(900,f),levels:[1],onsets:[[1,1]],balls:make(900,f)}
 for(const q of [{},{cycle:'2022'},{duration:25},{precision:'fast'},{frames:[f(1)]},{onsets:[]}])assert.equal(describePanel({...d,...q},music,card),undefined)
})
test('experimental estimate cannot overwrite ledger, consumes a serious loss once and keeps penalties',()=>{
 const card=scorecard([db,{...point,code:'support',t:3},{...point,code:'lineOut',t:4}])
 const orig=structuredClone(card.result),v={},model={}
 for(const [k,names] of Object.entries(columns)){
  for(const name of names)v[name]=0
  model[k]={intercept:k==='app'?3.93:8.27,weight:names.map(()=>0),center:names.map(()=>0),scale:names.map(()=>1)}
 }
 const y=inferPanel({v,serious:.5},card,model)
 assert.deepEqual(card.result,orig)
 assert.equal(y.e,7750)
 assert.equal(y.p,orig.p)
 assert.equal(y.total,y.body+y.app+y.a+y.e-y.p)
 assert.equal(y.app,3900)
})

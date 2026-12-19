// Optional offline evaluation. A label array means exhaustive annotation
// for this panel. An absent panel is unlabelled. It is never a negative.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {replayMeasurements} from '../public/analyze.mjs'
import {scorecard,component} from '../public/score.mjs'
import {rules} from '../public/core.mjs'

const panels=['body','app','a','e','p']
const ratio=(a,b)=>b?a/b:null
// Sorted per rule, maximal one-to-one match, then minimum time error.
// A penalty or a repeated detection may only explain one reference.
export function alignScenes(truth,found,tolerance=.35){
 if(!(Number.isFinite(tolerance)&&tolerance>=0))throw Error('invalid tolerance')
 const matched=[],unmatched=[],missed=[]
 for(const code of new Set([...truth,...found].map(q=>q.code))){
  const take=list=>list.filter(q=>q.code===code).sort((a,b)=>a.t-b.t)
  const a=take(truth),b=take(found)
  const dp=Array.from({length:a.length+1},()=>Array(b.length+1))
  for(let i=0;i<=a.length;i++)for(let j=0;j<=b.length;j++){
   const opts=[]
   if(i)opts.push({...dp[i-1][j],op:1})
   if(j)opts.push({...dp[i][j-1],op:2})
   if(i&&j){
    const gap=Math.abs(a[i-1].t-b[j-1].t),d=dp[i-1][j-1]
    if(gap<=tolerance+1e-9)opts.push({hits:d.hits+1,cost:d.cost+gap,op:3})
   }
   dp[i][j]=opts.sort((x,y)=>y.hits-x.hits||x.cost-y.cost)[0]||{cost:0,hits:0}
  }
  let i=a.length,j=b.length
  while(i||j){
   const op=dp[i][j].op
   if(op===1)missed.push(a[--i])
   else if(op===2)unmatched.push(b[--j])
   else matched.push([a[--i],b[--j]])
  }
 }
 const duplicates=unmatched.filter(p=>truth.some(q=>q.code===p.code&&Math.abs(p.t-q.t)<=tolerance+1e-9))
 const amounts=matched.filter(([a])=>Number.isFinite(a.value))
 const turns=matched.filter(([a])=>Number.isInteger(a.rotations))
 return {tp:matched.length,fp:unmatched.length,fn:missed.length,duplicates:duplicates.length,
  amountN:amounts.length,amountOK:amounts.filter(([a,b])=>a.value===b.value).length,
  rotationN:turns.length,rotationOK:turns.filter(([a,b])=>a.rotations===b.rotations).length}
}
export function evaluateScenes(manifest,load,tolerance=.35){
 const report={}
 for(const r of manifest){
  if(!r.annotations)continue
  const m=load(r.file)
  const replay=replayMeasurements(m.measurements||m)
  const c=scorecard(replay.events,undefined,replay.range)
  for(const [k,labels] of Object.entries(r.annotations)){
   if(!panels.includes(k)||!Array.isArray(labels)||labels.length>500||
      labels.some(e=>!Number.isFinite(e.t)||e.t<0||e.t>replay.duration||
        !Object.hasOwn(rules,e.code)||component(e,rules[e.code])!==k||
        e.value!=null&&!Number.isFinite(e.value)||e.rotations!=null&&!Number.isInteger(e.rotations)))
    throw Error('invalid scene annotation for '+r.file+' '+k)
   const found=c.entries[k].map(e=>({code:e.code,t:e.t,value:c.taken.get(e)/1000,rotations:e.rotations}))
   const stats=report[k]??={annotated:0}
   stats.annotated++
   for(const [key,n] of Object.entries(alignScenes(labels,found,tolerance)))stats[key]=(stats[key]||0)+n
  }
 }
 for(const v of Object.values(report)){
  v.precision=ratio(v.tp,v.tp+v.fp)
  v.recall=ratio(v.tp,v.tp+v.fn)
  v.f1=ratio(2*v.tp,2*v.tp+v.fp+v.fn)
  v.duplicateRate=ratio(v.duplicates,v.tp+v.fp)
  v.amountAccuracy=ratio(v.amountOK,v.amountN)
  v.rotationAccuracy=ratio(v.rotationOK,v.rotationN)
 }
 return {required:manifest.length,tolerance,panels:report}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const read=file=>JSON.parse(readFileSync(file,'utf8')),file=process.argv[2]
 const report=evaluateScenes(read(file),path=>read(resolve(dirname(file),path)))
 console.log(JSON.stringify(report,null,2))
 if(!Object.keys(report.panels).length)process.exitCode=1
}

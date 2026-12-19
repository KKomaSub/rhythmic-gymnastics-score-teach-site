// Offline validation only. No files from this command are served by the site.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {replayMeasurements} from './public/analyze.mjs'
import {scorecard,discrepancies} from './public/score.mjs'

const panels=['body','app','d','a','e','p','total']
export function predict(raw,options={}){
 if(options.estimate)throw Error('참고 추정 모드는 제거되었습니다. 장면별 채점만 지원합니다.')
 const {summary,score,events,truth,result,...input}=raw.measurements||raw
 const r=replayMeasurements(input)
 const card=scorecard(r.events,undefined,r.range)
 const values=card.has?card.result:null
 return {type:r.type,values:values??null,detection:card.detection,pending:card.unresolved.size}
}
function official(expected){
 const values={}
 for(const key of panels){
  const n=expected?.[key]
  if(n==null)continue
  if(!Number.isFinite(n)||n<0||Math.abs(n*1000-Math.round(n*1000))>1e-7)
   throw Error('실제 점수 형식 오류 '+key)
  values[key]=Math.round(n*1000)
 }
 if(!Object.keys(values).length)throw Error('비교할 실제 점수가 없습니다.')
 const {body,app,d,a,e,p,total}=values
 if(body!=null&&app!=null&&d!=null&&body+app!==d)throw Error('실제 난도 합계 불일치')
 if([d,a,e,p,total].every(Number.isFinite)&&d+a+e-p!==total)throw Error('실제 총점 불일치')
 return values
}
export function checkIndependent(test,training){
 if(![test,training].every(m=>Array.isArray(m)&&m.length))throw Error('비어 있는 검증 목록')
 const norm=(m,k)=>{
  const id=m?.[k]
  if(typeof id!=='string'||!id.trim())throw Error('검증 식별자가 없습니다. '+k)
  return id.trim().normalize('NFKC').toLowerCase()
 }
 for(const k of ['athleteId','competitionId','routineId']){
  const seen=new Set(training.map(m=>norm(m,k)))
  for(const m of test)if(seen.has(norm(m,k)))throw Error('개발 자료와 검증 자료 중복 '+k)
 }
 if(new Set(test.map(m=>norm(m,'routineId'))).size!==test.length)throw Error('같은 연기 중복')
}
export function compare(predictions,expected,manifest=[]){
 if(!predictions.length||predictions.length!==expected.length)throw Error('비교할 경기 수를 확인하세요.')
 const rows=predictions.map(({type,values,detection,pending,failure},i)=>{
  const truth=official(expected[i]),error={}
  if(values)for(const k in truth)if(Number.isFinite(values[k]))error[k]=(values[k]-truth[k])/1000
  const missing=panels.filter(k=>!Number.isFinite(error[k]))
  const different=panels.filter(k=>Number.isFinite(error[k])&&error[k]!==0)
  const uncertain=k=>['pending','undetected'].includes(detection?.[k])
  const exact=missing.length||uncertain('body')||uncertain('app')||pending?null:!different.length
  const detail=discrepancies(values,truth)
  const mismatch=detail&&Object.fromEntries(Object.entries(detail).map(([k,v])=>[k,typeof v==='number'?v/1000:v]))
  const totalMatch=Number.isFinite(error.total)?error.total===0:null
  return {index:i+1,type,detection,pending,failure,exact,totalMatch,missing,different,...(mismatch?{mismatch}:{}),score:values&&Object.fromEntries(panels.map(k=>[k,values[k]/1000])),error}
 })
 const stats={}
 for(const key of panels){
  const eligible=rows.filter((r,i)=>Number.isFinite(expected[i]?.[key]))
  const required=eligible.length
  if(!required)continue
  // A missed DA remains a zero contribution in ledger MAE. Missing scores
  // remain in the denominator of every success rate, even on parse errors.
  const valid=eligible.filter(r=>Number.isFinite(r.error[key]))
  const known=valid.filter(r=>!['pending','undetected'].includes(r.detection?.[key]))
  const diffs=valid.map(r=>r.error[key]),n=diffs.length
  const exact=known.filter(r=>r.error[key]===0).length
  const mean=f=>n?diffs.reduce((a,v)=>a+f(v),0)/n:null
  const byAthlete=new Map()
  for(const r of valid){
   const id=manifest[r.index-1]?.athleteId
   if(!id)continue
   if(!byAthlete.has(id))byAthlete.set(id,[])
   byAthlete.get(id).push(Math.abs(r.error[key]))
  }
  const macroMAE=byAthlete.size&&valid.every(r=>manifest[r.index-1]?.athleteId)?
   [...byAthlete.values()].reduce((s,v)=>s+v.reduce((a,x)=>a+x,0)/v.length,0)/byAthlete.size:null
  stats[key]={required,n,scored:n,missing:required-n,coverage:n/required,
   noDetection:n-known.length,observedCoverage:known.length/required,
   exact,exactRate:exact/required,mae:mean(Math.abs),macroMAE,bias:mean(v=>v),
   rmse:n?Math.sqrt(mean(v=>v*v)):null,max:n?Math.max(...diffs.map(Math.abs)):null,
   within01Rate:known.filter(r=>Math.abs(r.error[key])<=.1000001).length/required}
 }
 const complete=rows.filter(r=>r.exact===true).length
 const unscored=rows.filter(r=>!r.score).length
 return {count:rows.length,allExact:complete===rows.length,complete,completeRate:complete/rows.length,
  unscored,coverage:1-unscored/rows.length,stats,rows}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const path=process.argv[2]
 if(!path)throw Error('node validate-scores.mjs manifest.json [--require-exact] [--require-total] [--against development.json]')
 const read=p=>JSON.parse(readFileSync(p,'utf8'))
 const manifest=read(path)
 const at=process.argv.indexOf('--against')
 if(at>=0)checkIndependent(manifest,read(process.argv[at+1]))
 if(process.argv.includes('--estimate'))throw Error('회귀 참고 점수는 지원하지 않습니다.')
 const paths=manifest.map(m=>resolve(dirname(path),m.file))
 if(new Set(paths).size!==paths.length)throw Error('중복 측정 파일')
 const predictions=paths.map(p=>{
  try{return predict(read(p))}
  catch(error){return {values:null,failure:error.message}}
 })
 const report=compare(predictions,manifest.map(m=>m.expected),manifest)
 report.identityChecked=at>=0
 if(predictions.some(r=>r.failure))process.exitCode=1
 console.log(JSON.stringify(report,null,2))
 if(process.argv.includes('--require-exact')&&!report.allExact)process.exitCode=1
 if(process.argv.includes('--require-total')&&report.rows.some(r=>r.totalMatch!==true))process.exitCode=1
}

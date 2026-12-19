// Offline validation only. No files from this command are served by the site.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {replayMeasurements} from './public/analyze.mjs'
import {scorecard,discrepancies} from './public/score.mjs'

const panels=['body','app','d','a','e','p','total']
import {estimatePanel} from './public/panel-model.mjs'
export function predict(raw,options={}){
 const {summary,score,events,truth,result,...input}=raw.measurements||raw
 const r=replayMeasurements(input)
 const card=scorecard(r.events,undefined,r.range)
 const values=options.estimate?estimatePanel(input,r.music,card):card.has?card.result:null
 return {type:r.type,values:values??null}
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
export function compare(predictions,expected){
 if(!predictions.length||predictions.length!==expected.length)throw Error('비교할 경기 수를 확인하세요.')
 const rows=predictions.map(({type,values},i)=>{
  const truth=official(expected[i]),error={}
  if(values)for(const k in truth)error[k]=(values[k]-truth[k])/1000
  const missing=panels.filter(k=>!Number.isFinite(error[k]))
  const different=panels.filter(k=>Number.isFinite(error[k])&&error[k]!==0)
  const exact=missing.length?null:!different.length
  const detail=discrepancies(values,truth)
  const mismatch=detail&&Object.fromEntries(Object.entries(detail).map(([k,v])=>[k,typeof v==='number'?v/1000:v]))
  const totalMatch=Number.isFinite(error.total)?error.total===0:null
  return {index:i+1,type,exact,totalMatch,missing,different,...(mismatch?{mismatch}:{}),score:values&&Object.fromEntries(panels.map(k=>[k,values[k]/1000])),error}
 })
 const stats={}
 for(const key of panels){
  const diffs=rows.map(r=>r.error[key]).filter(Number.isFinite)
  if(!diffs.length)continue
  stats[key]={n:diffs.length,exact:diffs.filter(n=>n===0).length,
   mae:diffs.reduce((a,v)=>a+Math.abs(v),0)/diffs.length,max:Math.max(...diffs.map(Math.abs))}
 }
 return {count:rows.length,allExact:rows.every(r=>r.exact===true),unscored:rows.filter(r=>!r.score).length,stats,rows}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const path=process.argv[2]
 if(!path)throw Error('node validate-scores.mjs manifest.json [--require-exact] [--require-total]')
 const read=p=>JSON.parse(readFileSync(p,'utf8'))
 const manifest=read(path)
 const paths=manifest.map(m=>resolve(dirname(path),m.file))
 if(new Set(paths).size!==paths.length)throw Error('중복 측정 파일')
 const predictions=paths.map(p=>predict(read(p),{estimate:process.argv.includes('--estimate')}))
 const report=compare(predictions,manifest.map(m=>m.expected))
 console.log(JSON.stringify(report,null,2))
 if(process.argv.includes('--require-exact')&&!report.allExact)process.exitCode=1
 if(process.argv.includes('--require-total')&&report.rows.some(r=>r.totalMatch!==true))process.exitCode=1
}

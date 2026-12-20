// Account for every priced event *before* comparing with any target.
// Observation-only prompts do not assert that a base was recognised.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {replayMeasurements} from '../public/analyze.mjs'
import {rules,observations} from '../public/core.mjs'
import {scorecard,component} from '../public/score.mjs'

const keys=['body','app','a','e','p']
const record=()=>Object.fromEntries(keys.map(k=>[k,{detected:0,counted:0,held:0,rejected:0,outside:0,reasons:{}}]))
export function auditEvents(events,range){
 const card=scorecard(events,undefined,range)
 const panels=record(),decisions=[]
 for(const item of events){
  const rule=rules[item.code]||observations[item.code],k=component(item,rule)
  if(!k)continue
  const bucket=panels[k]
  const outside=item.t<card.from||item.t>card.to
  const state=outside?'outside':card.taken.has(item)?'counted':card.unresolved.has(item)?'held':'rejected'
  const reason=outside?'구간 밖':card.skipped.get(item)
  if(state!=='counted'&&!reason)throw Error('판정 사유가 없습니다. '+item.code)
  if(!outside)bucket.detected++
  bucket[state]++
  if(reason&&!outside)bucket.reasons[reason]=(bucket.reasons[reason]||0)+1
  decisions.push({k,state,code:item.code,name:rule[1],t:+item.t.toFixed(3),reason})
 }
 return {panels,decisions}
}

export function auditFiles(path){
 const read=f=>JSON.parse(readFileSync(f,'utf8'))
 const summary=record()
 const rows=read(path).map(({file})=>{
  const input=read(resolve(dirname(path),file))
  const {events,range}=replayMeasurements(input.measurements||input)
  const row=auditEvents(events,range)
  for(const k of keys){
   const target=summary[k]
   for(const [name,value] of Object.entries(row.panels[k])){
    if(name==='reasons'){
     for(const [reason,n] of Object.entries(value))target.reasons[reason]=(target.reasons[reason]||0)+n
    }else target[name]+=value
   }
  }
  return {file,...row}
 })
 return {summary,rows}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('node tools/ledger-audit.mjs manifest.json')
 console.log(JSON.stringify(auditFiles(process.argv[2]),null,1))
}

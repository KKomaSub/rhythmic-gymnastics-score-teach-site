import {losses,rotationRule,rules,observations,clock,reconcile} from './core.mjs?v=261217h'

const fields={body:'신체난도',app:'수구난도',a:'예술',e:'실시',p:'벌점'}
const abbr={body:'Body',app:'App',d:'D',a:'A',e:'E',p:'P'}
const parts=Object.keys(fields)
const fmt=n=>(n/1000).toFixed(3)
const limits={a:10000,e:10000,app:60000,body:100000,p:100000}
const unit=(n,k)=>Number.isFinite(n)&&n>=0&&n<=limits[k]
export function component(e,r){
 if(!r?.[2])return null
 if(r[2]>0)return r[0]==='수구'?'app':'body'
 return r[0]==='예술'?'a':r[0]==='벌점'?'p':'e'
}
export function scorecard(events,lookup=e=>rules[e.code]||observations[e.code],input={}){
 // Thousandths keep panel averages and manual values exact.
 const base={body:0,app:0,a:10000,e:10000,p:0},taken=new Map(),skipped=new Map()
 const entries={body:[],app:[],a:[],e:[],p:[]},prior=new Map(),counts=new Map()
 const from=input.from??0,to=input.to??Infinity
 const timed=input.timing===true&&from>=0&&Number.isFinite(to)&&to>from
 const seconds=timed?Math.round((to-from)*1000)/1000:null
 const timeCost=timed?Math.floor(Math.max(0,75-seconds,seconds-90))*50:0
 base.p=timeCost
 const {events:ordered,duplicates}=reconcile(events.filter(e=>e.t>=from&&e.t<=to))
 for(const e of duplicates.keys())if(component(e,lookup(e)))skipped.set(e,'같은 장면 중복')
 const lost=ordered.filter(e=>losses.includes(e.code))
 const body=[],risk=[]
 for(const e of ordered){
  const r=rotationRule(e,lookup(e)),key=component(e,r)
  if(!key)continue
  if(timed&&e.code==='timeFault'){skipped.set(e,'구간으로 계산');continue}
  // A miss overrides the trajectory/catch of that attempt only. Independent
  // balance errors and a separately verified line penalty still apply.
  const during=f=>f.t>=(e.start??e.t)&&f.t<=(e.end??e.t)
  if(e.code.startsWith('catch')&&lost.some(f=>during(f)||e.t>=f.start&&e.t<=f.end||Math.abs(f.t-e.t)<.42)){
   skipped.set(e,'같은 수구 놓침에 포함');continue
  }
  if((key==='body'||key==='app')&&ordered.some(f=>(losses.includes(f.code)||['support','fall'].includes(f.code))&&during(f))){
   skipped.set(e,'난도 중 수구 또는 균형 상실');continue
  }
  if(e.code==='connection'&&lost.some(d=>Math.abs(d.t-e.t)<.42)){
   skipped.set(e,'수구 놓침으로 인한 정지');continue
  }
  const val=Math.round(r[2]*100)
  const box=({frontHeld:'frontFree',backHeld:'backFree',ringFree:'backFree',uprightFree:'balance',sideHelp:'sideHold',splitPivotHeld:'splitPivotFree'})[e.code]||e.code
  const prev=prior.get(box)
  if(key==='body'&&e.code!=='risk'&&prev&&(!['점프','회전'].includes(r[0])||e.t-prev.t>2.5||e.code==='fouettePair'||e.code==='pencheTurn')){
   skipped.set(e,'반복 난도');continue
  }
  prior.set(box,e)
  if(key==='body'){(e.code==='risk'?risk:body).push({e,val});continue}
  if(key==='app'&&entries.app.length>=15){skipped.set(e,'수구난도 한도');continue}
  const count=counts.get(e.code)||0
  if((e.code==='rhythm'||e.code==='connection')&&count>=20){skipped.set(e,'항목별 감점 한도');continue}
  if(['danceMissing','dynamicMissing'].includes(e.code)&&count>=2){skipped.set(e,'구성 요소 2개 한도');continue}
  counts.set(e.code,count+1)
  taken.set(e,val);entries[key].push(e)
  base[key]+=key==='p'?-val:val
 }
 for(const [group,limit] of [[body.sort((a,b)=>b.val-a.val),8],[risk,4]]){
  for(const [i,{e,val}] of group.entries()){
   if(i>=limit){skipped.set(e,'인정 개수 초과');continue}
   entries.body.push(e);base.body+=val;taken.set(e,val)
  }
 }
 base.a=Math.max(0,base.a);base.e=Math.max(0,base.e)
 const result={...base},unknown=[],manual=[]
 for(const k of parts){
  if(unit(input[k],k)){result[k]=input[k];manual.push(k)}
  else if(!entries[k].length&&!(k==='p'&&timed))unknown.push(k)
 }
 result.d=result.body+result.app
 const has=taken.size>0||manual.some(k=>k!=='p')
 // The two 10-point starting values belong to the deduction ledger only.
 // They are not evidence that an unassessed panel awarded full marks.
 const net=result.d+(result.a-10000)+(result.e-10000)-result.p
 const missing=unknown.filter(k=>k!=='p')
 result.total=has&&!missing.length?Math.max(0,20000+net):null
 const judged=judgeComparison(input.judged,result,unknown)
 const actual=Number.isInteger(input.actual)&&input.actual>=0&&input.actual<=200000?input.actual:judged.total
 const gap=result.total!=null&&actual!=null?result.total-actual:null
 return {actual,gap,missing,net,judged,result,base,seconds,timeCost,entries,taken,unknown,manual,skipped,from,to,has}
}
// The comparison sheet must never override an automatic score. All values
// are integer thousandths. Preserve a literal zero and distinguish a blank.
export function judgeComparison(values={},result={},unknown=[]){
 const scores={},difference={}
 for(const k of parts)if(Number.isInteger(values?.[k])&&unit(values[k],k))scores[k]=values[k]
 if(scores.body!=null&&scores.app!=null)scores.d=scores.body+scores.app
 if(scores.d!=null&&scores.a!=null&&scores.e!=null&&scores.p!=null){
  scores.total=Math.max(0,scores.d+scores.a+scores.e-scores.p)
 }
 for(const k of Object.keys(scores)){
  if(unknown.includes(k)||result[k]==null||k==='d'&&unknown.some(v=>v==='body'||v==='app'))continue
  difference[k]=result[k]-scores[k]
 }
 return {scores,difference,total:scores.total??null}
}
// Evaluate alternatives separately. One review event may have mutually exclusive outcomes.
export function reviewImpact(events,event,lookup,input,choices){
 const original=scorecard(events,lookup,input)
 const reference=Math.max(-20000,original.net)
 const alternatives=choices.map(([code])=>{
  const changed=events.map(e=>e===event?{...e,code}:e)
  const value=scorecard(changed,lookup,input).net
  return {code,delta:Math.max(-20000,value)-reference}
 })
 return alternatives
}
export function gapText({actual,gap,projected}){
 if(actual==null)return ''
 const lead='실제 '+fmt(actual)
 if(gap==null)return lead+' / 최종 점수 산출 보류'
 return lead+' / '+(projected!=null?'기록 기반 예상 점수':'예상 점수')+(gap===0?'와 일치':'가 '+fmt(Math.abs(gap))+'점 '+(gap>0?'높음':'낮음'))
}
// Optional within-program calibration. Each judged performance contributes
// one residual. The current recording, even if re-imported, never trains itself.
const median=values=>{
 const v=[...values].sort((a,b)=>a-b),mid=Math.floor(v.length/2)
 return v.length%2?v[mid]:Math.round((v[mid]+v[mid-1])/2)
}
export function forecast(state,history,calc){
 const key=state.points?.series?.trim()
 const source=s=>s.id?'yt-'+s.id:s.size?'file-'+s.size+'-'+Math.round(s.duration*10):''
 const eligible=(s,c)=>s.finished&&source(s)&&s.points?.series?.trim()===key&&s.apparatus===state.apparatus&&
  s.edition===state.edition&&s.source===state.source&&s.pipeline===state.pipeline&&
  !c.manual.length&&c.taken.size>=3&&c.entries.body.length+c.entries.app.length>0&&
  c.entries.a.length+c.entries.e.length>0&&
  Math.min(c.to,s.duration)-c.from>=60&&Math.min(c.to,s.duration)-c.from<=125&&
  Math.max(...[...c.taken.keys()].map(e=>e.t))-Math.min(...[...c.taken.keys()].map(e=>e.t))>=25
 if(!key||!state.pipeline||!calc.missing.length||!eligible(state,calc))return calc
 const offsets=[],used=new Set([source(state)])
 for(const other of history){
  if(other.uid===state.uid||used.has(source(other))||other.points?.series!==key||!Array.isArray(other.events))continue
  const c=scorecard(other.events,e=>other.table?.[e.code]||rules[e.code]||observations[e.code],other.points)
  if(!eligible(other,c)||!c.actual)continue
  used.add(source(other))
  offsets.push(c.actual-c.net)
 }
 if(offsets.length<3)return {...calc,samples:offsets.length}
 const estimated=median(offsets)+calc.net
 // Leave one out so the training error is not mistaken for evaluation accuracy.
 const error=Math.round(offsets.reduce((sum,v,i)=>sum+Math.abs(v-median(offsets.filter((_,j)=>i!==j))),0)/offsets.length)
 if(estimated<0||estimated>200000||error>3000)return {...calc,unstable:true}
 return {...calc,projected:estimated,samples:offsets.length,error,gap:calc.actual==null?null:estimated-calc.actual}
}
const missingText=c=>'미평가 '+c.missing.map(k=>fields[k]).join(', ')
const penaltyText=c=>c.unknown.includes('p')?' / 벌점은 확인된 내역만 반영':''
const historyText=c=>c.projected!=null?'같은 연기 '+c.samples+'건 / 교차검증 평균 오차 '+fmt(c.error)+'점':c.unstable?'기록별 오차가 커 예측 보류':c.samples!=null?'비교 가능 기록 '+c.samples+' / 3건':''
const deduction=c=>20000-c.result.a-c.result.e+c.result.p
const q=id=>document.getElementById(id)
const build=(tag,content,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=content;return el}
export function showScore(state,lookup,save,go,checks=()=>[],render=()=>showScore(state,lookup,save,go),history=[]){
 const pendingRows=calc=>state.events.filter(e=>e.t>=calc.from&&e.t<=calc.to&&!lookup(e)[2]&&checks(e).length)
 const compute=input=>forecast({...state,points:input},history,scorecard(state.events,lookup,input))
 const s=compute(state.points)
 const box=q('board'),dialog=q('scoreSheet')
 const demo=state.kind==='demo'
 box.hidden=!state.events.length&&!s.has&&!state.finished
 if(box.hidden)return
 const missing=s.missing.length>0
 const total=s.result.total??s.projected
 q('totalTxt').textContent=demo?'예시 가감점':s.projected!=null?'기록 기반 예상':!missing?'예상 최종 점수':s.has?'확인한 가감점':'예상 최종 점수'
 q('totalVal').textContent=total!=null?fmt(total):s.has?(s.net>0?'+':'')+fmt(s.net):'—'
 q('scoreGap').textContent=gapText(s)
 q('scoreGap').hidden=s.actual==null
 const band=q('components');band.replaceChildren()
 for(const k of ['body','app','d','a','e','p']){
  const cell=build('div','','component')
  const label=build('span',fields[k]||'난도')
  label.append(build('small',abbr[k]))
  const pending=s.unknown.includes(k)||k==='d'&&(s.unknown.includes('body')||s.unknown.includes('app'))
  cell.append(label,build('b',pending?'—':fmt(s.result[k])))
  if(s.manual.includes(k))cell.classList.add('entered')
  band.append(cell)
 }
 q('boardHint').textContent=demo?'예시 장면 4개 기준':missing?[(s.projected!=null?historyText(s):'최종 점수 보류'),missingText(s)].join(' / '):'난도 + 예술 + 실시 − 벌점'+penaltyText(s)
 const waiting=pendingRows(s).length
 if(waiting)q('boardHint').textContent+='  /  검토 대기 '+waiting+'건'
 if(s.skipped.size)q('boardHint').textContent+='  /  '+s.skipped.size+'건 제외'
 if(s.from>0||s.to<Infinity)q('boardHint').textContent+=(s.to===state.autoRange?.to&&s.from===state.autoRange.from?' / 자동 구간 ':' / 구간 ')+clock(s.from)+' ~ '+clock(Math.min(state.duration,s.to))
 q('scoreEdit').onclick=()=>{
  const form=q('scoreForm'),list=q('scoreFields'),details=q('scoreEvidence')
  list.replaceChildren();details.replaceChildren()
  for(const k of parts){
   const label=build('label',fields[k]+' '+abbr[k],'field')
   const input=document.createElement('input')
   input.name=k;input.type='number';input.step='.001';input.min='0';input.max=String(limits[k]/1000);input.inputMode='decimal'
   input.placeholder=s.entries[k].length?fmt(s.base[k]):'미평가'
   if(s.manual.includes(k))input.value=fmt(s.result[k])
   label.append(input);list.append(label)
  }
  const refs=q('judgeFields')
  refs.replaceChildren()
  for(const k of parts){
   const label=build('label',fields[k]+' '+abbr[k],'field')
   const field=document.createElement('input')
   field.name='ref_'+k;field.type='number';field.step='.001';field.min='0';field.max=String(limits[k]/1000)
   field.inputMode='decimal';field.placeholder='심판 점수'
   if(s.judged.scores[k]!=null)field.value=fmt(s.judged.scores[k])
   label.append(field,build('small','','refGap'));refs.append(label)
  }
  form.elements.actual.value=state.points?.actual==null?'':fmt(state.points.actual)
  q('judgeBox').open=Object.keys(s.judged.scores).length>0
  form.elements.series.value=state.points?.series||''
  q('seriesBox').hidden=demo||!state.pipeline
  const time=q('scoreRange')
  time.hidden=demo
  const toggle=q('toggleRange')
  toggle.hidden=!state.autoRange
  if(state.autoRange){
   const isAuto=()=>form.elements.to.valueAsNumber===state.autoRange.to
   const caption=()=>toggle.textContent=isAuto()?'영상 전체 보기':'추천 구간 사용'
   toggle.onclick=()=>{
    const use=!isAuto()
    for(const k of ['from','to'])form.elements[k].value=use?state.autoRange[k]:''
    timing.checked=false
    refresh()
   }
   toggle.update=caption
  }else toggle.update=null
  const timing=form.elements.timing||{checked:false}
  timing.checked=!!state.points?.timing&&!demo
  for(const k of ['from','to']){
   const el=form.elements[k];el.max=state.duration;el.value=state.points?.[k]??''
   el.placeholder=k==='from'?'0':String(+state.duration.toFixed(2))
  }
  function read(){
   const next={}
   if(form.elements.series.value.trim())next.series=form.elements.series.value.trim()
   for(const k of [...parts,'from','to']){
    const el=form.elements[k]
    if(el.value!=='')next[k]=parts.includes(k)?Math.round(el.valueAsNumber*1000):el.valueAsNumber
   }
   const judged={}
   for(const k of parts){
    const el=form.elements['ref_'+k]
    if(el.value!=='')judged[k]=Math.round(el.valueAsNumber*1000)
   }
   if(Object.keys(judged).length)next.judged=judged
   if(form.elements.actual.value!=='')next.actual=Math.round(form.elements.actual.valueAsNumber*1000)
   if(!demo&&timing.checked)next.timing=true
   return next
  }
  function refresh(){
   toggle.update?.()
   const input=read()
   form.elements.to.setCustomValidity((input.from??0)>=(input.to??state.duration)?'종료 시각을 시작 시각보다 늦게 지정하세요.':'')
   form.elements.to.required=!!input.timing
   const calc=compute(input),v=calc.result
   q('historyScore').textContent=historyText(calc)||(input.series?'같은 수구와 분석 방식으로 충분히 채점된 기록이 필요합니다.':'')
   const {scores,difference,total}=calc.judged
   refs.querySelectorAll('.refGap').forEach((cell,i)=>{
    const d=difference[parts[i]]
    cell.textContent=d==null?'—':(d>0?'+':'')+fmt(d)
   })
   const refD=scores.d==null?'':' / D '+fmt(scores.d)
   q('judgeResult').textContent='차이 = 분석값 − 심판 점수'+refD+(total==null?'':' / 심판 합계 '+fmt(total))+
    (total!=null&&input.actual!=null&&input.actual!==total?' / 입력한 실제 총점과 다릅니다.':'')
   q('difference').textContent=gapText(calc)
   if(q('timeInfo'))q('timeInfo').textContent=!input.timing?'':calc.seconds==null?'첫 동작부터 마지막 정지까지 종료 시각을 입력하세요.':calc.seconds+'초 / 기준 75~90초 / 시간 벌점 '+fmt(calc.timeCost)+(calc.manual.includes('p')?' (입력한 벌점 우선)':'')
   q('scorePreview').textContent=v.total!=null?'D '+fmt(v.d)+' + A '+fmt(v.a)+' + E '+fmt(v.e)+' − P '+fmt(v.p)+' = '+fmt(v.total)+penaltyText(calc):
    (calc.projected!=null?'기록 기반 예상 '+fmt(calc.projected):calc.has?'난도 +'+fmt(v.d)+' / 감점 −'+fmt(deduction(calc)):'최종 점수 보류')+' / '+missingText(calc)
   for(const k of parts)form.elements[k].placeholder=!calc.unknown.includes(k)?fmt(calc.base[k]):'미평가'
   details.replaceChildren()
   for(const k of parts){
    const rows=calc.entries[k]
    if(!rows.length)continue
    const section=build('details','','scoreRows')
    section.append(build('summary',fields[k]+'  '+rows.length+'건'+(calc.manual.includes(k)?'  직접 입력 사용':'')))
    for(const e of rows.slice().sort((a,b)=>a.t-b.t)){
     const b=build('button',clock(e.t)+'  '+lookup(e)[1]+'  '+(lookup(e)[2]>0?'+':'−')+fmt(Math.abs(calc.taken.get(e))))
     b.type='button';b.onclick=()=>{dialog.close();go(e)};section.append(b)
    }
    details.append(section)
   }
   const pending=pendingRows(calc)
   if(pending.length){
    const section=build('details','','scoreRows')
    section.append(build('summary','검토 대기 '+pending.length+'건  (합계 제외)'))
    section.append(build('small','한 장면씩 인정했을 때의 점수 변화'))
    for(const e of pending){
     const diffs=reviewImpact(state.events,e,lookup,input,checks(e)).map(a=>a.delta)
     const values=[...new Set(diffs)].sort((a,b)=>a-b).map(n=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n)))
     const b=build('button',clock(e.t)+'  '+lookup(e)[1]+'  '+values.join(' / '))
     b.type='button';b.onclick=()=>{dialog.close();go(e)};section.append(b)
    }
    details.append(section)
   }
   for(const [e,why] of calc.skipped){
    const b=build('button',clock(e.t)+'  '+lookup(e)[1]+'  '+why,'skipRow')
    b.type='button';b.onclick=()=>{dialog.close();go(e)};details.append(b)
   }
  }
  form.oninput=refresh
  q('scoreReset').onclick=()=>{timing.checked=false;form.elements.series.value='';for(const k of [...parts,'from','to'])form.elements[k].value='';refresh()}
  form.onsubmit=ev=>{ev.preventDefault();state.points=read();dialog.close();save();render()}
  refresh();dialog.showModal();dialog.scrollTop=0
 }
}

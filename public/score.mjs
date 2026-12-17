import {losses,rotationRule,rules,observations,clock,reconcile} from './core.mjs?v=261217g'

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
  const box=({frontHeld:'frontFree',sideHelp:'sideHold',splitPivotHeld:'splitPivotFree'})[e.code]||e.code
  const prev=prior.get(box)
  if(key==='body'&&e.code!=='risk'&&prev&&(!['점프','회전'].includes(r[0])||e.t-prev.t>2.5||e.code==='fouettePair'||e.code==='pencheTurn')){
   skipped.set(e,'반복 난도');continue
  }
  prior.set(box,e)
  if(key==='body'){(e.code==='risk'?risk:body).push({e,val});continue}
  if(key==='app'&&entries.app.length>=15){skipped.set(e,'수구난도 한도');continue}
  const count=counts.get(e.code)||0
  if((e.code==='rhythm'||e.code==='connection')&&count>=20){skipped.set(e,'항목별 감점 한도');continue}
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
 result.total=has?Math.max(0,result.d+result.a+result.e-result.p):null
 const actual=Number.isInteger(input.actual)&&input.actual>=0&&input.actual<=200000?input.actual:null
 const gap=has&&actual!=null?result.total-actual:null
 return {actual,gap,result,base,seconds,timeCost,entries,taken,unknown,manual,skipped,from,to,has}
}
// Evaluate alternatives separately. One review event may have mutually exclusive outcomes.
export function reviewImpact(events,event,lookup,input,choices){
 const original=scorecard(events,lookup,input)
 const reference=original.result.total??(20000-original.result.p)
 const alternatives=choices.map(([code])=>{
  const changed=events.map(e=>e===event?{...e,code}:e)
  const value=scorecard(changed,lookup,input).result.total
  return {code,delta:(value??reference)-reference}
 })
 return alternatives
}
export function gapText({actual,gap,unknown}){
 if(actual==null)return ''
 const lead='실제 '+fmt(actual)
 if(gap==null)return lead+' / 비교할 자료 부족'
 return lead+' / '+(unknown.length?'가정 합계':'예상 점수')+(gap===0?'와 일치':'가 '+fmt(Math.abs(gap))+'점 '+(gap>0?'높음':'낮음'))
}
const q=id=>document.getElementById(id)
const build=(tag,content,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=content;return el}
export function showScore(state,lookup,save,go,checks=()=>[],render=()=>showScore(state,lookup,save,go)){
 const pendingRows=calc=>state.events.filter(e=>e.t>=calc.from&&e.t<=calc.to&&!lookup(e)[2]&&checks(e).length)
 const s=scorecard(state.events,lookup,state.points)
 const box=q('board'),dialog=q('scoreSheet')
 const demo=state.kind==='demo'
 box.hidden=!state.events.length&&!s.has&&!state.finished
 if(box.hidden)return
 const missing=s.unknown.length>0
 const total=s.has?fmt(s.result.total):'—'
 q('totalTxt').textContent=demo?'예시 점수':!s.has?'예상 최종 점수':missing?'조건부 예상 점수':'예상 최종 점수'
 q('totalVal').textContent=total
 q('scoreGap').textContent=gapText(s)
 q('scoreGap').hidden=s.actual==null
 const band=q('components');band.replaceChildren()
 for(const k of ['body','app','d','a','e','p']){
  const cell=build('div','','component')
  const label=build('span',fields[k]||'난도')
  label.append(build('small',abbr[k]))
  const pending=s.unknown.includes(k)||k==='d'&&s.unknown.includes('body')&&s.unknown.includes('app')
  cell.append(label,build('b',pending?'—':fmt(s.result[k])))
  if(s.manual.includes(k))cell.classList.add('entered')
  band.append(cell)
 }
 q('boardHint').textContent=!s.has?'채점 자료 부족':missing?'미평가 가정값  '+s.unknown.map(k=>abbr[k]+' '+s.result[k]/1000).join(' / '):'난도 + 예술 + 실시 − 벌점'
 const waiting=pendingRows(s).length
 if(waiting)q('boardHint').textContent+='  /  검토 대기 '+waiting+'건'
 if(s.skipped.size)q('boardHint').textContent+='  /  '+s.skipped.size+'건 제외'
 if(s.from>0||s.to<Infinity)q('boardHint').textContent+='  '+clock(s.from)+' ~ '+clock(Math.min(state.duration,s.to))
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
  form.elements.actual.value=s.actual==null?'':fmt(s.actual)
  const time=q('scoreRange')
  time.hidden=demo
  const timing=form.elements.timing||{checked:false}
  timing.checked=!!state.points?.timing&&!demo
  for(const k of ['from','to']){
   const el=form.elements[k];el.max=state.duration;el.value=state.points?.[k]??''
   el.placeholder=k==='from'?'0':String(+state.duration.toFixed(2))
  }
  function read(){
   const next={}
   for(const k of [...parts,'from','to']){
    const el=form.elements[k]
    if(el.value!=='')next[k]=parts.includes(k)?Math.round(el.valueAsNumber*1000):el.valueAsNumber
   }
   if(form.elements.actual.value!=='')next.actual=Math.round(form.elements.actual.valueAsNumber*1000)
   if(!demo&&timing.checked)next.timing=true
   return next
  }
  function refresh(){
   const input=read()
   form.elements.to.setCustomValidity((input.from??0)>=(input.to??state.duration)?'종료 시각을 시작 시각보다 늦게 지정하세요.':'')
   form.elements.to.required=!!input.timing
   const calc=scorecard(state.events,lookup,input),v=calc.result
   q('difference').textContent=gapText(calc)
   if(q('timeInfo'))q('timeInfo').textContent=!input.timing?'':calc.seconds==null?'첫 동작부터 마지막 정지까지 종료 시각을 입력하세요.':calc.seconds+'초 / 기준 75~90초 / 시간 벌점 '+fmt(calc.timeCost)+(calc.manual.includes('p')?' (입력한 벌점 우선)':'')
   q('scorePreview').textContent=calc.has?'D '+fmt(v.d)+' + A '+fmt(v.a)+' + E '+fmt(v.e)+' − P '+fmt(v.p)+' = '+fmt(v.total):'점수 입력 또는 장면 확인'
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
  q('scoreReset').onclick=()=>{timing.checked=false;for(const k of [...parts,'from','to'])form.elements[k].value='';refresh()}
  form.onsubmit=ev=>{ev.preventDefault();state.points=read();dialog.close();save();render()}
  refresh();dialog.showModal();dialog.scrollTop=0
 }
}

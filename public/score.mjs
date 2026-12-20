import {confirmations} from './review.mjs?v=261220e'
import {scoreImage,validationPanel,readResultsTable,readRankings} from './panel.mjs?v=261220e'
import {losses,rotationRule,rules,observations,clock,reconcile,needsEvidence} from './core.mjs?v=261220e'

const fields={body:'신체난도',app:'수구난도',a:'예술',e:'실시',p:'벌점'}
const abbr={body:'Body',app:'App',d:'D',a:'A',e:'E',p:'P'}
const fmt=n=>(n/1000).toFixed(3)
// Keep one arithmetic path for the board, the breakdown and saved analyses.
// Values are thousandths throughout. P is a positive amount to subtract.
export function panelTotal({body,app,a,e,p}){
 const d=body+app
 return {body,app,d,a,e,p,total:Math.max(0,d+a+e-p)}
}
// Do not count D or TOTAL twice when measuring disagreements. An
// overestimate of P decreases the net score, unlike the other components.
export function discrepancies(measured,reference){
 const keys=['body','app','a','e','p']
 if(!keys.every(k=>Number.isInteger(measured?.[k])&&Number.isInteger(reference?.[k])))return
 let excess=0,shortfall=0
 for(const k of keys){
  const delta=(measured[k]-reference[k])*(k==='p'?-1:1)
  if(delta>0)excess+=delta
  else shortfall-=delta
 }
 return {excess,shortfall,cancelled:Math.min(excess,shortfall),absolute:excess+shortfall,
  indivisible:['a','e'].filter(k=>reference[k]%100!==0)}
}
export function component(e,r){
 if(!r?.[2])return null
 if(r[2]>0)return r[0]==='수구'?'app':'body'
 return r[0]==='예술'?'a':r[0]==='벌점'?'p':'e'
}
export function scorecard(events,lookup=e=>rules[e.code]||observations[e.code],input={}){
 // The 2022–24 individual code counts the best nine DB and the first
 // five R and twenty DA. Only an explicit cycle selects historical caps.
 const limits=input?.cycle==='2022'?{db:9,r:5,da:20}:{db:8,r:4,da:15}
 const base={body:0,app:0,a:10000,e:10000,p:0},taken=new Map(),skipped=new Map()
 const entries={body:[],app:[],a:[],e:[],p:[]},prior=new Map(),counts=new Map()
 const from=input?.from??0,to=input?.to??Infinity
 const timed=input?.timing===true&&from>=0&&Number.isFinite(to)&&to>from
 const seconds=timed?Math.round((to-from)*1000)/1000:null
 const timeCost=timed?Math.floor(Math.max(0,75-seconds,seconds-90))*50:0
 base.p=timeCost
 const scoped=events.filter(e=>e.t>=from&&e.t<=to)
 const unresolved=new Set(scoped.filter(needsEvidence))
 for(const e of unresolved)skipped.set(e,'추가 영상 증거 필요')
 const {events:ordered,duplicates}=reconcile(scoped.filter(e=>!unresolved.has(e)))
 for(const e of duplicates.keys())if(component(e,lookup(e)))skipped.set(e,'같은 장면 중복')
 const lost=ordered.filter(e=>losses.includes(e.code))
 // Only a confirmed retrieval interval is evidence of an interruption.
 // start may refer to the launch. Recovery begins at the actual loss.
 const recoveries=lost.filter(e=>['drop0','drop1','drop2','dropSpare','dropOut'].includes(e.code)&&
   Number.isFinite(e.end)&&e.end>e.t)
 const overlaps=(a,b)=>Math.max(a.start??a.t,b.start??b.t)<=Math.min(a.end??a.t,b.end??b.t)
 const halted=ordered.filter(e=>e.code==='support'||e.code==='fall'||/^catch[23]$/.test(e.code))
 const outside=events.filter(e=>e.code==='lineOut'&&e.lineSubject==='body'&&e.edge?.length===4&&
  Number.isFinite(e.start)&&e.start<=e.t&&e.end>=e.t)
 const body=[],risk=[],apparatus=[],repeated=[]
 let lastBody,daCount=0,rCount=0
 for(const e of ordered){
  const r=rotationRule(e,lookup(e),input?.cycle),key=component(e,r)
  if(!key)continue
  if(timed&&e.code==='timeFault'){skipped.set(e,'구간으로 계산');continue}
  // A miss overrides the trajectory/catch of that attempt only. Independent
  // balance errors and a separately verified line penalty still apply.
  const during=f=>f.t>=(e.start??e.t)&&f.t<=(e.end??e.t)
  if((e.code.startsWith('catch')||e.code==='ballHands')&&lost.some(f=>overlaps(f,e)||Math.abs(f.t-e.t)<.42)){
   skipped.set(e,'같은 수구 놓침에 포함');continue
  }
  const recovery=recoveries.find(d=>e.t>=d.t&&e.t<d.end)
  // DA and R are evaluated in chronological order, including attempts
  // rejected for execution. Do not consume a slot for another reading
  // of the same base or a DA that belongs to an R.
  if(key==='app'&&ordered.some(r=>r.code==='risk'&&overlaps(e,r))){
   skipped.set(e,'회전이 있는 던지기에 포함');continue
  }
  if(key==='app'&&apparatus.some(({e:d})=>overlaps(e,d)&&trackedBase(d)&&trackedBase(e))){
   skipped.set(e,'같은 수구 동작');continue
  }
  if(key==='app'&&++daCount>limits.da){skipped.set(e,'수구난도 한도');continue}
  if(e.code==='risk'&&++rCount>limits.r){skipped.set(e,'인정 개수 초과');continue}
  if(key==='body'||key==='app'){
   if(e.afterMusic){skipped.set(e,'음악 종료 후 난도');continue}
   if(Number.isFinite(e.start)&&outside.some(d=>d.start<=e.start&&e.start<=d.end)){
    skipped.set(e,'경기장 밖에서 시작한 난도');continue
   }
  }
  if((key==='body'||key==='app')&&(recoveries.some(d=>d.t<=(e.end??e.t)&&d.end>(e.start??e.t))||
     ordered.some(f=>(losses.includes(f.code)||['support','fall'].includes(f.code))&&during(f)))){
   skipped.set(e,'난도 중 수구 또는 균형 상실');continue
  }
  // FIG E 2.4.3 and A 7.2.3, 10.3. Preserve a distinct loss of
  // balance, a new loss and line penalties. A brief loss still has rhythm.
  if(recovery&&key==='e'&&!losses.includes(e.code)&&!['sway','step','support','fall'].includes(e.code)){
   skipped.set(e,'수구 회수 중 실시 감점 제외');continue
  }
  if(e.code==='rhythm'&&recovery&&recovery.end-recovery.t>=4){
   skipped.set(e,'4초 이상 연기 중단에 포함');continue
  }
  if(e.code==='connection'&&(recovery||lost.some(d=>Math.abs(d.t-e.t)<.42)||halted.some(d=>overlaps(d,e)))){
   skipped.set(e,'기술 실수로 인한 정지');continue
  }
  if(['danceMissing','dynamicMissing','floorUse'].includes(e.code)&&(from>e.routineStart||to<e.routineEnd)){
   skipped.set(e,'전체 연기에서만 적용');continue
  }
  const val=Math.round(r[2]*100)
  const box=({fouettePasse:'fouettePair',frontHeld:'frontFree',backHeld:'backFree',ringFree:'backFree',uprightFree:'balance',sideHelp:'sideHold',splitPivotHeld:'splitPivotFree'})[e.code]||e.code
  const prev=prior.get(box)
  if(key==='body'&&e.code!=='risk'&&prev&&(lastBody!==prev||!['점프','회전'].includes(r[0])||e.t-prev.t>2.5||box==='fouettePair'||['pencheTurn','raffaeli'].includes(e.code))){
   repeated.push(e);skipped.set(e,'반복 난도');continue
  }
  prior.set(box,e)
  if(key==='body'){lastBody=e;(e.code==='risk'?risk:body).push({e,val});continue}
  if(key==='app'){apparatus.push({e,val});continue}
  const count=counts.get(e.code)||0
  if((e.code==='rhythm'||e.code==='connection')&&count>=20){skipped.set(e,'항목별 감점 한도');continue}
  if(['danceMissing','dynamicMissing'].includes(e.code)&&count>=2){skipped.set(e,'구성 요소 2개 한도');continue}
  counts.set(e.code,count+1)
  taken.set(e,val);entries[key].push(e)
  base[key]+=key==='p'?-val:val
 }
 for(const [group,limit] of [[body.sort((a,b)=>b.val-a.val),limits.db],[risk,limits.r]]){
  for(const [i,{e,val}] of group.entries()){
   if(i>=limit){skipped.set(e,'인정 개수 초과');continue}
   entries.body.push(e);base.body+=val;taken.set(e,val)
  }
 }
 function trackedBase(e){return /^da[A-Z]/.test(e.code)}
 const used=new Set()
 for(const {e,val} of apparatus){
  // One DA per body difficulty, including when an independent pair of
  // apparatus criteria made the DB criterion unnecessary.
  const required=Number.isFinite(e.dbAt)
  // FIG §§2.3.1, 5.4.3, 5.4.5. Selecting the eight highest
  // values affects DB arithmetic only. A lower-ranked valid DB still
  // qualifies as a criterion. A repeated or failed DB does not.
  const within=a=>e.start>=a.start&&e.end<=a.end
  const parent=(input?.cycle==='2022'?entries.body:body.map(item=>item.e)).find(a=>
    a.code!=='risk'&&(!required||a.t===e.dbAt)&&within(a))
  if(input?.cycle!=='2022'&&repeated.some(within)){
   skipped.set(e,'반복 신체난도 중 수구난도');continue
  }
  if(required&&!parent||parent&&used.has(parent)){
   skipped.set(e,'연결된 신체난도 미인정 또는 중복');continue
  }
  if(parent)used.add(parent)
  entries.app.push(e);base.app+=val;taken.set(e,val)
 }
 // Keep the actual deductions separate from the remaining panel scores.
 // This also handles an empty result without reporting a ten-point loss.
 const deductions={a:10000-base.a,e:10000-base.e}
 base.a=Math.max(0,base.a);base.e=Math.max(0,base.e)
 const has=taken.size>0
 // No scoring evidence at all is an empty ledger, not a 20-point performance.
 // We still retain the deduction base for the effect of each review decision.
 const result=panelTotal(has?base:{...base,a:0,e:0})
 const net=base.body+base.app+base.a+base.e-20000-base.p
 const detection={}
 for(const k of ['body','app']){
  const matches=e=>component(e,lookup(e))===k
  detection[k]=entries[k].length?'counted':[...unresolved].some(matches)?'pending':
    ordered.some(matches)?'rejected':'undetected'
 }
 return {net,result,base,deductions,seconds,timeCost,entries,taken,skipped,unresolved,detection,from,to,has}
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
const q=id=>document.getElementById(id)
const build=(tag,content,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=content;return el}
const panelOrder=['body','app','d','a','e','p']
// An observation count, not a prediction of judging accuracy. Only count
// frames inside the selected interval, including requested detail frames.
export function visibleLegs(frames,from=0,to=Infinity){
 let clear=0,seen=0
 for(const f of frames||[]){
  if(!f||f.t<from||f.t>to)continue
  seen++
  if(f.reliable===true)clear++
 }
 return seen?{clear,seen}:undefined
}
// Split the accepted ledger only after exclusions, limits and repeats.
// R belongs to Body, never a second credit on top of D.
export function difficultyBreakdown(s){
 const db={count:0,value:0},risk={count:0,value:0},da={count:0,value:0}
 for(const e of s.entries.body){
  const part=e.code==='risk'?risk:db
  part.count++;part.value+=s.taken.get(e)
 }
 for(const e of s.entries.app){da.count++;da.value+=s.taken.get(e)}
 return {db,risk,da}
}
// Coverage of the primary apparatus track only. Independent close-up
// contour passes can still score within its gaps. Never turn the number
// of samples, or their absence, into a difficulty or a deduction.
export function trackWindows(m,from=0,to=Infinity){
 const points=m?.type==='볼'?m.balls:m?.type==='리본'?m.ribbon:m?.apparatus
 const stop=Math.min(m?.duration,to)
 if(!Array.isArray(points)||!Number.isFinite(from)||!Number.isFinite(stop)||stop<=from||stop-from>1800)return
 const n=Math.floor(2*(stop-from)+1e-6)
 if(!n)return
 const bins=Array.from({length:n},()=>new Set())
 for(const p of points)if(Number.isFinite(p.t))bins[Math.floor((p.t-from)*2+1e-7)]?.add(p.t)
 const gaps=[]
 for(let i=0;i<n;i++){
  if(bins[i].size)continue
  const first=i
  while(i+1<n&&!bins[i+1].size)i++
  const start=from+first/2,end=from+(i+1)/2
  if(end-start>=1.5)gaps.push({start,end,seconds:end-start})
 }
 return {n,observed:bins.filter(b=>b.size>=2).length,gaps:gaps.sort((a,b)=>b.seconds-a.seconds)}
}
function panelText(s,k){
 const state=s.detection[k]
 return state==='undetected'?'미검출':state==='pending'?'검토 중':fmt(s.result[k])
}
function evidence(s,lookup,go,dialog,pending,music,coverage,state,seek){
 const v=s.result,details=q('scoreEvidence')
 q('scorePreview').textContent=s.has?
  'D '+fmt(v.d)+' + A '+fmt(v.a)+' + E '+fmt(v.e)+' − P '+fmt(v.p)+' = '+fmt(v.total):
  '채점 가능한 장면이 없어 합계를 0점으로 표시합니다.'
 const n=s.entries
 const {db,risk,da}=difficultyBreakdown(s)
 const summary=['신체 DB '+db.count+'건','회전 던지기 R '+risk.count+'건','수구 DA '+da.count+'건']
 if(n.p.length||s.timeCost)summary.push('벌점 '+fmt(v.p))
 q('scoreCounts').textContent=summary.join(' / ')
 if(music?.hits){
  const audio=music.compared?'음악과 동작 '+music.compared+'건 대조':'음악 대조 자료 부족'
  const region=Number.isFinite(music.from)?'  '+clock(Math.round(music.from))+' ~ '+clock(Math.round(music.to)):''
  q('scoreCounts').append(build('small',audio+region))
  const seen=music.observed
  if(seen){
   const count=n=>Number.isInteger(n)?n+' / 2':'자료 부족'
   const info=['8초 연속 동작 후보 '+count(seen.dance),'강약 변화 후보 '+count(seen.changes)]
   if(!seen.whole)info.push('전체 구성 판정 보류')
   else if(!seen.contrasts)info.push('강약 변화 부족 판정 보류')
   q('scoreCounts').append(build('small',info.join('  ·  ')))
  }
 }
 if(coverage)q('scoreCounts').append(build('small','양다리 관절 확인 '+coverage.clear.toLocaleString('ko-KR')+' / '+coverage.seen.toLocaleString('ko-KR')+'프레임'))
 details.replaceChildren()
 function scene(e,label){
  const b=build('button','','scoreScene')
  b.type='button'
  const rhythm=e.code==='rhythm'&&e.action
  const text=build('span',rhythm?e.action+' 박자':e.action==='사슴 도약'&&e.code.startsWith('split')?'사슴 도약 벌림 부족':
   e.code==='brief'&&e.action==='파세 균형'?'파세 유지 시간 부족':lookup(e)[1])
  if(e.metric&&(['수구','예술'].includes(lookup(e)[0])||
   ['sideSplitTurn','splitPivotHeld','splitPivotFree','fouettePasse','frontHeld','backFree','pivotSmall','pivotMedium','balanceSmall','balanceMedium','torsoSmall','drop0','support','brief','slide','legLow','legLower','torsoMedium','passe','fouettePair','passeLow','passeLower','pencheTurn','raffaeli','supportKnee','split','turningSplit','stag','risk','sideHold','frontFree','forwardBent','forwardStraight','daShin'].includes(e.code)))
   text.append(build('small',e.metric))
  if(e.evidence?.trajectoryVerified&&e.evidence.baseVerified&&!e.manual){
   const names={outsideVisualField:'시야 밖',withoutHands:'손 미사용',rotation360:'360° 회전',floorPosition:'바닥 자세',validDB:'인정 신체난도',underLeg:'다리 아래'}
   text.append(build('small','궤적 '+e.evidence.samples+'장  /  '+e.evidence.criteria.map(k=>names[k]||k).join(' + ')))
  }
  if(e.code==='turningSplit'&&e.backbend&&s.taken.has(e))
   text.append(build('small','상체 젖히기 추정 +0.200점'))
  if(e.code==='support'&&!e.manual&&e.action==='회전 중 손 짚기'&&s.taken.has(e)){
   const without=scorecard(state.events.filter(f=>f!==e),lookup,state.points).result
   text.append(build('small','회전 난도 제외. 안무상 접촉일 때 총점 '+fmt(without.total)+'점'))
  }
  if(e.code==='risk'&&s.taken.has(e)&&(e.footRelease||e.legCatch))
   text.append(build('small',[e.footRelease?'시야 밖에서 손 없이 던지기 +0.200점':e.seatedRelease?'손 없이 던지기 +0.100점':'',
    e.legCatch?'손 없이 받기 +0.100점':''].filter(Boolean).join(' / ')))
  if(e.code==='risk'&&e.closeTurn&&s.taken.has(e))
   text.append(build('small','받으며 추가 회전 추정 +0.100점'))
  if(e.code==='risk'&&e.seated&&s.taken.has(e)){
   text.append(build('small','높이 변화 +0.100점 / 받기는 수구난도에서 제외'))
  }
  if(e.code==='risk'&&e.extraTurn&&s.taken.has(e))
   text.append(build('small',e.catchTurn?'추가 회전 2회 추정 +0.200점':'추가 회전 1회 추정 +0.100점'))
  if(s.unresolved.has(e))text.append(build('small',e.why||'추가 영상 증거 필요'))
  const at=Math.round(e.t*10)
  b.append(build('time',clock(at/10)+'.'+at%10),text,build('b',label))
  b.onclick=()=>{dialog.close();go(e)}
  return b
 }
 for(const k of panelOrder){
  const rows=s.entries[k]||[]
  const count=rows.length
  const hint=k==='d'?'Body '+panelText(s,'body')+' / App '+panelText(s,'app'):
   !s.has?'집계 내역 없음':
   k==='a'||k==='e'?count?'10.000 − '+fmt(s.deductions[k])+(s.deductions[k]>10000?' (최저 0점)':''):'감점 미검출, 시작점 적용':
   k==='p'?(count||s.timeCost?'벌점 합계':'벌점 미검출'):
   !count?(s.detection[k]==='rejected'?'인정된 난도 없음':s.detection[k]==='pending'?'검토 후 판정':'인정 난도 미검출'):k==='body'?'DB '+fmt(db.value)+' + R '+fmt(risk.value):'DA '+da.count+'건'
  const container=build(count?'details':'div','','scoreRows')
  container.dataset.panel=k
  const heading=build(count?'summary':'div','','scoreRowTitle')
  heading.append(build('span',abbr[k]+'  '+(fields[k]||'난도')),build('small',hint),build('b',panelText(s,k)))
  container.append(heading)
  if(k==='app'&&state.measurements){
   container.append(build('small','다리 아래 전달 등 기본 수구 기술은 신체난도의 근거가 될 수 있습니다. 수구난도는 해당 기술의 추가 기준이 확인된 경우에만 합산합니다.'))
   const w=trackWindows(state.measurements,s.from,s.to)
   if(w){
    container.append(build('small','0.5초 구간 '+w.n+'개 중 '+w.observed+'개에서 기본 수구 추적기가 두 시점 이상을 기록했습니다. 추가 윤곽 분석은 별도로 적용합니다.'))
    const top=w.gaps.slice(0,3)
    if(top.length){
     const gapList=build('details','','trackGaps')
     gapList.append(build('summary','기본 추적 기록이 없는 긴 구간 '+top.length+'곳'))
     for(const {start,end,seconds} of top){
      const canSeek=typeof seek==='function'&&state.kind!=='data'
      const stamp=t=>clock(Math.floor(t))+'.'+Math.floor(t*10+1e-6)%10
      const link=build(canSeek?'button':'small',stamp(start)+' ~ '+stamp(end)+'  /  '+seconds.toFixed(1)+'초')
      if(canSeek){link.type='button';link.onclick=()=>{dialog.close();seek(start)}}
      gapList.append(link)
     }
     container.append(gapList)
    }
   }
  }
  if(k==='a'&&state.measurements&&!rows.some(e=>/^(character|face|body)/.test(e.code)))
   container.append(build('small','표정과 신체 표현, 동작의 개성은 별도 확인이 필요합니다.'))
  if(k==='a'){
   const uncertain=pending.filter(e=>e.code==='rhythmReview')
   if(uncertain.length){
    const decided=scorecard(state.events.map(e=>uncertain.includes(e)?{...e,code:'rhythm'}:e),lookup,state.points)
    container.append(build('small','박자 검토 '+uncertain.length+'건. 모두 감점으로 확인하면 총점 '+fmt(decided.result.total)+'점'))
   }
  }
  for(const e of rows.slice().sort((a,b)=>a.t-b.t)){
   const amount=s.taken.get(e)
   container.append(scene(e,(amount>0?'+':'−')+fmt(Math.abs(amount))))
  }
  if(k==='p'&&s.timeCost)container.append(build('small','시간 벌점 '+fmt(s.timeCost)))
  details.append(container)
 }
 const addExtras=(label,rows)=>{
  if(!rows.length)return
  const section=build('details','','scoreRows extraRows')
  section.append(build('summary',label+' '+rows.length+'건'),...rows)
  details.append(section)
 }
 const queue={app:[],a:[],e:[],body:[],other:[]}
 for(const e of pending){
  if(s.unresolved.has(e))continue
  const choices=(confirmations[e.code]||[]).map(([code])=>component({code},rules[code])).filter(Boolean)
  const key=['app','a','body','e'].find(k=>choices.includes(k))||'other'
  queue[key].push(e)
 }
 for(const [k,label] of Object.entries({app:'수구난도 검토',a:'예술 감점 검토',e:'실시 감점 검토',body:'신체난도 검토',other:'기타 검토'})){
  addExtras(label,queue[k].sort((a,b)=>a.t-b.t).map(e=>scene(e,'합계 제외')))
 }
 addExtras('추가 영상 증거 필요',[...s.unresolved].map(e=>scene(e,'합계 제외')))
 addExtras('제외된 판정',[...s.skipped].filter(([e])=>!s.unresolved.has(e)).map(([e,why])=>scene(e,why)))
}
// Comparison values are never persisted, and never become scoring events.
const references=new WeakMap()
function compareImage(state,s){
 const block=q('compare'),pick=q('pickPanel'),file=q('panelFile'),view=q('comparison')
 block.hidden=state.kind==='demo'||!s.has
 block.open=references.has(state)
 const display=()=>{
  view.replaceChildren()
  const other=references.get(state)
  if(!other)return
  const split=Number.isInteger(other.body)&&Number.isInteger(other.app)
  if(split||other.totalOnly||other.pasted){
   view.append(build('p',other.name))
   const from=state.autoRange?.from??0,to=state.autoRange?.to??state.duration
   if(Math.abs(s.from-from)>.001||Math.abs(Math.min(s.to,state.duration)-to)>.001){
    view.append(build('p',state.autoRange?.to?'자동으로 찾은 연기 구간을 선택하면 비교할 수 있습니다.':'영상 전체를 선택하면 검증 파일과 비교할 수 있습니다.'))
    return
   }
  }
  const result=s.result
  const diff=k=>fmt(Math.abs(result[k]-other[k]))
  const partial=!s.has||s.unresolved.size||['body','app'].some(k=>['pending','undetected'].includes(s.detection[k]))
  const verified=!partial&&split&&['body','app','d','a','e','p','total'].every(k=>result[k]===other[k])
  const status=build('p',other.totalOnly?'총점 절대 오차 '+diff('total')+'점. 항목별 기준점수가 없어 개별 오차는 확인할 수 없습니다.':
   !split?'난도 절대 오차 '+diff('d')+'점 / 총점 '+diff('total')+'점. 신체와 수구의 개별 점수가 없습니다.':
   verified?'7개 항목의 점수가 모두 일치합니다. 동작별 판정은 별도 확인이 필요합니다.':
   '절대 오차  신체 '+diff('body')+' / 수구 '+diff('app')+' / 총점 '+diff('total'))
  status.dataset.exact=verified?'yes':split?'no':'unknown'
  status.dataset.totalMatch=result.total===other.total?'yes':'no'
  view.append(status)
  if(partial)view.append(build('p','미검출 또는 검토 중인 난도는 장면 합계에 포함하지 않았습니다. 차이는 현재 합산액 기준입니다.'))
  if(Number.isInteger(other.d)){
   const {db,risk,da}=difficultyBreakdown(s)
   view.append(build('p','신체 '+fmt(db.value)+' + 회전 던지기 '+fmt(risk.value)+' + 수구 '+fmt(da.value)+' = 난도 '+fmt(result.d)))
   if(other.d!==result.d)view.append(build('p','추정 난도가 입력 점수보다 '+diff('d')+'점 '+(result.d<other.d?'낮습니다.':'높습니다.')))
  }
  const detail=discrepancies(result,other)
  if(detail?.cancelled>0)
   view.append(build('p','항목별로 높게 나온 점수 '+fmt(detail.excess)+'점과 낮게 나온 점수 '+fmt(detail.shortfall)+'점 중 '+fmt(detail.cancelled)+'점이 서로 상쇄됐습니다.'))
  if(detail?.indivisible.length)
   view.append(build('p',detail.indivisible.map(k=>fields[k]).join(' 및 ')+' 기준점수에는 0.1점 미만의 단위가 있습니다. 현재 영상 분석은 한 목록의 감점을 0.1점 단위로 합산합니다.'))
  const table=build('table','')
  const head=table.createTHead().insertRow()
  for(const text of ['항목','장면 합계',other.totalOnly?'기준 총점':'점수표','추정 차이'])head.append(build('th',text))
  const body=table.createTBody()
  for(const [k,label] of [...(split?[['body','신체'],['app','수구']]:[]),['d','난도'],['a','예술'],['e','실시'],['p','벌점'],['total','합계']]){
   if(!Number.isInteger(other[k]))continue
   const row=body.insertRow(),delta=s.result[k]-other[k]
   row.append(build('th',label),build('td',panelText(s,k)),build('td',fmt(other[k])),
    build('td',(delta>0?'+':'')+fmt(delta),delta?'different':''))
  }
  const intro=view.querySelector('[data-exact]')
  if(intro)intro.after(table)
  else view.append(table)

 }
 display()
 const picker=q('rankChoice')
 const clearChoice=()=>{picker.hidden=true;picker.replaceChildren();picker.onchange=null}
 clearChoice()
 const pasted=q('pastePanel'),apply=q('usePanel'),reset=q('resetPanel')
 pasted.value=''
 let request=0
 pasted.oninput=()=>{request++;pick.disabled=false;clearChoice();references.delete(state);view.replaceChildren()}
 apply.onclick=()=>{
  request++;pick.disabled=false
  clearChoice()
  const rows=readRankings(pasted.value)
  if(rows.length>1){
   references.delete(state)
   view.textContent='점수표에서 지금 본 경기를 선택하세요. 인식한 행 '+rows.length+'개'
   picker.hidden=false
   picker.add(new Option('선수와 점수 선택',''))
   rows.forEach((r,i)=>picker.add(new Option(r.name+'  '+fmt(r.total),String(i))))
   picker.onchange=()=>{
    references.delete(state)
    if(picker.value!=='')references.set(state,rows[Number(picker.value)])
    display()
   }
   return
  }
  const panel=rows[0]||readResultsTable(pasted.value)
  if(!panel){
   references.delete(state)
   view.textContent='D, A, E, P, 총점과 합계를 확인하세요. DB와 DA는 두 항목을 함께 입력하세요.'
   return
  }
  references.set(state,panel);display()
 }
 reset.onclick=()=>{
  request++;clearChoice();pick.disabled=false;references.delete(state);pasted.value='';view.replaceChildren()
 }
 pick.disabled=false
 pick.onclick=()=>{file.value='';file.click()}
 const select=async()=>{
  const image=file.files[0]
  if(!image)return
  const id=++request
  clearChoice()
  pick.disabled=true;view.textContent='점수표 읽는 중'
  let panel
  const json=/[.]json$/i.test(image.name)||image.type==='application/json'
  try{
   if(!json)panel=await scoreImage(image)
   else if(image.size<=1024*1024)panel=await validationPanel(JSON.parse(await image.text()),state.measurements)
  }catch{}
  if(file.onchange!==select||id!==request)return
  pick.disabled=false;file.value=''
  if(panel){references.set(state,panel);display()}
  else{
   references.delete(state)
   view.textContent=json?'측정값이나 점수 합계가 일치하지 않습니다. 같은 분석의 검증 파일을 선택하세요.':'점수와 합계를 확인하지 못했습니다. 글자가 선명한 화면을 선택하세요.'
  }
 }
 file.onchange=select
}
function rangeControls(state,lookup,save,render,dialog){
 const section=q('scoreRange'),form=q('scoreForm')
 section.hidden=state.kind==='demo'
 section.open=false
 if(section.hidden)return
 const {from,to,timing}=form.elements
 from.max=to.max=state.duration
 from.placeholder='0'
 to.placeholder=String(+state.duration.toFixed(2))
 const toggle=q('toggleRange')
 function set(points={}){
  from.value=points.from??''
  to.value=points.to??''
  timing.checked=!!points.timing
  refresh()
 }
 function read(){
  const next=state.points?.cycle==='2022'?{cycle:'2022'}:{}
  if(from.value!=='')next.from=from.valueAsNumber
  if(to.value!=='')next.to=to.valueAsNumber
  if(timing.checked)next.timing=true
  return next
 }
 function refresh(){
  const values=read()
  to.setCustomValidity((values.from??0)>=(values.to??state.duration)?'종료 시각을 시작 시각보다 늦게 지정하세요.':'')
  to.required=timing.checked
  const useAuto=state.autoRange&&from.value===''&&to.value===''
  toggle.textContent=useAuto?'추천 구간':'영상 전체'
  toggle.onclick=()=>set(useAuto?state.autoRange:{})
  const c=scorecard(state.events,lookup,values)
  q('timeInfo').textContent=!timing.checked?'':c.seconds==null?'종료 시각을 지정하세요.':c.seconds+'초 / 시간 벌점 '+fmt(c.timeCost)
 }
 form.oninput=refresh
 form.onsubmit=ev=>{
  ev.preventDefault()
  // Preserve older saved metadata without using its panel overrides.
  const {from,to,timing,...rest}=state.points||{}
  state.points={...rest,...read()}
  dialog.close();save();render()
 }
 set(state.points)
}
export function showScore(state,lookup,save,go,render,s,pending,seek){
 const box=q('board'),dialog=q('scoreSheet')
 box.hidden=!state.events.length&&!state.finished
 if(box.hidden)return
 const demo=state.kind==='demo'
 q('panelCosts').hidden=!s.has
 for(const k of ['a','e']){
  const el=q(k==='e'?'costE':'costA'),cost=s.deductions[k]
  el.textContent=(cost?'−':'')+fmt(cost)
  el.classList.toggle('cost',cost>0)
 }
 const band=q('components')
 band.replaceChildren()
 for(const k of panelOrder){
  const cell=build('button','','component panel-'+k)
  cell.type='button'
  cell.setAttribute('aria-haspopup','dialog')
  cell.setAttribute('aria-label',(fields[k]||'난도')+' '+panelText(s,k)+' 내역')
  cell.onclick=()=>openPanel(k)
  const label=build('span',abbr[k])
  label.append(build('small',fields[k]||'난도'))
  cell.append(label,build('b',panelText(s,k)))
  band.append(cell)
 }
 const duration=Math.min(state.duration,s.to)-s.from
 const saved=state.legCount
 const coverage=visibleLegs(state.measurements?.frames,s.from,s.to)||
  (saved&&saved.from===s.from&&saved.to===Math.min(state.duration,s.to)?saved:undefined)
 const sparse=!demo&&s.has&&duration>=45&&s.entries.e.length<2
 const lowVisibility=!demo&&s.has&&duration>=45&&coverage&&coverage.clear*2<coverage.seen
 const incomplete=!demo&&s.has&&duration>=45&&!s.entries.app.length
 const {db,da}=difficultyBreakdown(s)
 const fewBody=!demo&&s.has&&duration>=45&&db.count<2
 const limited=['리본','후프','볼','곤봉'].includes(state.measurements?.type||state.apparatus)&&!demo&&s.has&&duration>=45&&
  (da.count<3||db.count<4)
 const airReview=s.unresolved.size>0
 const segment=!demo&&s.has&&duration>0&&duration<45
 const composition=!demo&&s.has&&duration>=45&&state.measurements&&
  (!state.music?.observed?.whole||!state.music.observed.contrasts)
 const partial=sparse||lowVisibility||incomplete||fewBody||limited||airReview||composition
 q('totalTxt').textContent=demo?'예시':!s.has?'집계 없음':segment?'구간 추정':partial?'부분 합계':'장면 합계'
 q('totalVal').textContent=fmt(s.result.total)
 const notes=[]
 if(!s.has)notes.push('채점 가능한 장면 미검출')
 else if(!demo){
  if(segment)notes.push('선택 구간의 난도 '+fmt(s.result.d)+'점')
  if(airReview)notes.push('난도 '+s.unresolved.size+'건 검토 중, 합계 제외')
  if(fewBody)notes.push('신체 DB '+db.count+'건 검출')
  if(s.entries.a.length)notes.push('예술 감점 '+s.entries.a.length+'건')
  if(composition)notes.push('예술 구성 일부 보류')
  if(sparse)notes.push('실시 감점 '+s.entries.e.length+'건 검출, 누락 가능')
  else if(s.entries.e.length)notes.push('실시 감점 '+s.entries.e.length+'건')
  if(lowVisibility&&!sparse)notes.push('다리 인식 제한')
  if(incomplete)notes.push(s.detection.app==='rejected'?'수구난도 인정 없음':s.detection.app==='pending'?'수구난도 보류':'수구난도 미검출')
  else if(limited)notes.push(da.count<3?'수구난도 '+da.count+'건 검출, 누락 가능':'난도 일부만 인식')
  const start=['a','e'].filter(k=>!s.entries[k].length&&!(sparse&&k==='e')).map(k=>fields[k])
  if(start.length)notes.push(start.join(', ')+' 감점 미검출')
 }
 if(s.from>0||s.to<Infinity)notes.push((state.autoRange?.broadcast&&!state.points?.timing?'중계 구간 추정  ':'')+clock(s.from)+' ~ '+clock(Math.min(state.duration,s.to)))
 q('boardHint').textContent=notes.join(' / ')
 q('boardHint').hidden=!notes.length
 function openPanel(key){
  evidence(s,lookup,go,dialog,pending,state.music,coverage,state,seek)
  compareImage(state,s)
  rangeControls(state,lookup,save,render,dialog)
  const panels=key==='d'?['body','app']:[key]
  dialog.showModal();dialog.scrollTop=0
  if(!key)return
  const rows=Array.from(q('scoreEvidence').children).filter(row=>panels.includes(row.dataset.panel))
  for(const row of rows)if(row.tagName==='DETAILS')row.open=true
  rows[0]?.querySelector('summary')?.focus({preventScroll:true})
  if(rows[0])dialog.scrollTop=Math.max(0,rows[0].getBoundingClientRect().top-dialog.getBoundingClientRect().top-dialog.querySelector('.dh').offsetHeight)
 }
 q('scoreEdit').onclick=()=>openPanel()
}

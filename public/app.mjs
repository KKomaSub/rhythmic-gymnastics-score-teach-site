import {showScore,scorecard,visibleLegs} from './score.mjs?v=261220a'
import {feedback,openReview,confirmations,normalizeName,sceneLists} from './review.mjs?v=261220a'
import {needsEvidence,losses,rotationBase,rotationRule,skillNames,observations,rules,score,clock,pdf,youtube,validEvents,reconcile,sceneGroups} from './core.mjs?v=261220a'
import {local,gemini,revised,canvas,ready,seek,seekSample,replayMeasurements,supplement,openCycles,needsVertical} from './analyze.mjs?v=261220a'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const make=(tag,cls='',label='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=label;return e}
const paths={
 plus:'M12 5v14M5 12h14',x:'M6 6l12 12M6 18L18 6',out:'M14 4h6v6M20 4L10 14M10 5H5v14h14v-5',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 upload:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',play:'M6 4L20 12 6 20Z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 volume:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9v6h4l5 4V5L7 9zM16 10l5 5m0-5-5 5',
 focus:'M3 8V4h5M16 4h5v4M3 16v4h5M16 20h5v-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 full:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',
 filter:'M3 7h4m4 0h10M7 5h4v4H7zM3 17h10m4 0h4m-8-2h4v4h-4z',time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2'
}
function icon(el,k){el.querySelector('svg')?.remove();el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>')}
all('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
all('.dh button').forEach(el=>el.onclick=()=>el.closest('dialog').close())
function link(name,href){let a=make('a','',name);a.href=href;a.target='_blank';a.rel='noopener';return a}
const player=$('#player'),movie=$('#movie'),gallery=$('#gallery'),list=$('#events'),input=$('#input'),body=$('#body')
let state,current,tab=0,time=0,running=false,visible=true,speed=1,yt,ytReady,job,mediaUrl,startStamp,apiInfo,ruleSet=rules,edition='FIG 2025–2028',source=pdf
const positions=['0 0','100% 0','0 100%','100% 100%']
function sample(){
 return {kind:'demo',duration:16,title:'리본 연기 분석',events:[
  {t:2,x:.635,y:.703,code:'knee',pic:0,why:'스플릿 립에서 뒷다리 무릎이 굽었습니다.'},
  {t:6,x:.633,y:.29,code:'balance',pic:1,why:'다리를 옆으로 180° 들어 1초간 유지합니다.'},
  {t:10,x:.786,y:.789,code:'ribbon',pic:2,why:'리본 물결의 높이가 일정하지 않습니다.'},
  {t:14,x:.617,y:.49,code:'turn',pic:3,why:'파세 자세를 유지하며 한 바퀴 회전합니다.'}
 ]}
}
function rule(e){
 const r=rotationRule(e,state.table?.[e.code]||rules[e.code]||observations[e.code],state.points?.cycle)
 if(e.code==='lineOut'&&e.lineSubject&&e.action)return [r[0],e.action,...r.slice(2)]
 if(!r[2]&&e.skill)return [r[0],e.skill,0,r[3]]
 if(!e.flatFoot&&['sideHelp','sideHold','balance','horizontal'].includes(e.code))return [r[0],rules[e.code][1],...r.slice(2)]
 return r
}
const skillOf=e=>feedback(e).action.replace(/ 후보$/,'')
function categoryMatch(e){
 const category=$('#category').value
 return !category||(category.startsWith('skill:')?category.slice(6)===skillOf(e):category===rule(e)[0])
}
function setupSkills(events){
 const cat=$('#category'),selected=cat.value,group=$('#bySkill')
 const names=[...new Set(events.map(skillOf))].sort((a,b)=>a.localeCompare(b,'ko'))
 group.replaceChildren(...names.map(s=>new Option(s,'skill:'+s)))
 cat.value=selected
 if(cat.selectedIndex===-1)cat.value=''
}
for(const s of skillNames)$('#skills').append(new Option(s,s))
let lastGuide
function showReadings(e){
 const box=$('#samples'),rows=$('#sampleRows')
 rows.replaceChildren()
 const items=state.readings?.filter(a=>Math.abs(a.t-e.t)<=.85)||[]
 box.hidden=!items.length
 if(!items.length||!box.open)return
 const fmt=x=>Number.isFinite(x)?Math.round(x)+'°':'–'
 const keys=['시점','다리 벌림','상체 기울기','왼 무릎','오른 무릎','팔꿈치']
 const line=items.some(a=>a.foot||a.top)
 if(line)keys.push('발 위치')
 const header=make('div','sampleRow')
 for(const k of keys)header.append(make('b','',k))
 rows.append(header)
 for(const a of items){
  const b=make('button','sampleRow'+(Math.abs(a.t-e.t)<.01?' peak':''))
  const cells=[clock(a.t)+'.'+String(Math.floor(a.t*100)%100).padStart(2,'0'),fmt(a.wide),fmt(a.tilt),fmt(a.left),fmt(a.right),(a.side?.[0]||'')+fmt(a.arm)]
  if(line)cells.push(a.top&&a.foot?(a.gap==null?'양발':a.gap<.44?'손 근접':a.gap>.68?'손 분리':'양발'):a.foot?'지지발':a.top?'위쪽 발':'–')
  for(const s of cells)b.append(make('span','',s))
  b.onclick=()=>{pause();jump(a.t)}
  rows.append(b)
 }
}
$('#samples').querySelector('summary').insertAdjacentHTML('afterend','<button type="button" id="saveData">전체 측정값 저장 (JSON)</button>')
$('#saveData').onclick=()=>{
 if(!state.measurements)return
 const card=scorecard(state.events,rule,state.points)
 const summary={version:'261220a',result:card.result,deductions:card.deductions,units:'0.001',
  detection:card.detection,unresolved:[...card.unresolved].map(({t,code,start,end})=>({t,code,start,end,evidenceStatus:'unresolved'})),
  entries:[...card.taken].map(([e,value])=>({t:e.t,code:e.code,start:e.start,end:e.end,value,manual:!!e.manual,
   evidenceStatus:e.evidenceStatus,evidence:e.evidence}))}
 const data=JSON.stringify({...state.measurements,summary},(key,x)=>key==='head'?undefined:typeof x==='number'?Number(x.toFixed(6)):x)
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
 const a=make('a');a.href=url;a.download='releve-'+state.uid+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('#samples').ontoggle=()=>{if(current)showReadings(current)}
// Frame inspection uses the attached local file. A denser set of seek
// positions can show the same source frame twice. Never turn a crop count
// into points, or erase the original candidate when a decode fails.
let inspection
function reviewFrames(e,box){
 const start=make('button','','구간 정밀 검토')
 const strip=make('div','detailStrip'),msg=make('span','')
 box.append(start,msg,strip)
 start.onclick=async()=>{
  inspection?.abort()
  const controller=inspection=new AbortController(),signal=controller.signal
  start.disabled=true
  strip.replaceChildren()
  const v=make('video')
  v.muted=true;v.playsInline=true
  try{
   const loaded=ready(v,'loadeddata',signal)
   v.src=mediaUrl;await loaded
   const lo=Math.max(0,e.t-1.1,Math.min(e.start??e.t,e.t-.45)-.1)
   const hi=Math.min(v.duration-.002,e.t+.8,Math.max(e.end??e.t,e.t+.3)+.1)
   const h=v.videoHeight,w=v.videoWidth
   const span=Math.min(w,h,Math.max(.42*h,(e.radius||0)*h*4))
   const x=Math.max(0,Math.min(w-span,e.x*w-span/2)),y=Math.max(0,Math.min(h-span,e.y*h-span/2))
   let n=0
   for(let k=Math.ceil(lo*30);k<=Math.floor(hi*30);k++){
    const t=k/30
    await seekSample(v,t,signal)
    signal.throwIfAborted()
    if(lastGuide!==e)return
    const frame=canvas(184,184),btn=make('button','')
    frame.getContext('2d').drawImage(v,x,y,span,span,0,0,184,184)
    btn.append(frame,t.toFixed(3)+'초')
    btn.onclick=()=>{pause();jump(t)}
    strip.append(btn)
    msg.textContent='원본 확인 중 '+(++n)
   }
   msg.textContent='1/30초 간격 / 같은 프레임이 반복될 수 있습니다. 판정 보류'
  }catch{
   if(!signal.aborted)msg.textContent='원본을 다시 연결해 주세요.'
  }finally{
   v.removeAttribute('src');v.load()
   start.disabled=false
  }
 }
}
function guide(e){
 if(e===lastGuide)return
 inspection?.abort()
 lastGuide=e
 $('#guide').hidden=!e
 if(!e)return
 const f=feedback(e),r=rule(e)
 const meta=$('#coachMeta')
 meta.replaceChildren(make('strong','',clock(e.t)),make('b','',(e.side?e.side+' ':'')+f.part),make('span','',f.action))
 if(f.metric)meta.append(make('span','measure',f.metric))
 if(e.evidence?.samples)meta.append(make('span','measure','궤적 관측 '+e.evidence.samples+'회'))
 $('#advice').textContent=f.tip
 const verify=$('#verify')
 verify.replaceChildren()
 const actions=tab===3&&state.kind!=='data'?checks(e):[]
 for(const [code,text] of actions){
  const btn=make('button','',text+' '+score(rule({code})[2]))
  btn.onclick=()=>manual(e,code)
  verify.append(btn)
 }
 if((e.code==='handReview'||e.code==='support'&&!e.manual)&&state.kind!=='data'){
  const ok=make('button','','안무상 접촉으로 정정')
  ok.onclick=()=>{state.events=state.events.filter(a=>a!==e);state.edited=true;changeFilter();save()}
  verify.append(ok)
 }
 if(e.code==='drop0'&&!e.manual&&e.action==='곤봉 제자리 회수'&&state.kind!=='data'){
  const ok=make('button','','안무상 내려놓기로 정정')
  ok.onclick=()=>{state.events=state.events.filter(a=>a!==e);state.edited=true;changeFilter();save()}
  verify.append(ok)
 }
 if(actions.length&&['dropPath','dropLoose','dropFinalReview','dropReview'].includes(e.code)){
  const ok=make('button','','놓침 아님')
  ok.onclick=()=>{state.events=state.events.filter(a=>a!==e);state.edited=true;changeFilter();save()}
  verify.append(ok)
 }
 if(verify.childElementCount)verify.prepend(make('span','','확인 후 기록'))
 if(needsEvidence(e)){
  if(state.kind==='file'&&mediaUrl){
   reviewFrames(e,verify)
   const confirm=make('button','','수동 판정 열기')
   confirm.onclick=()=>manual(e,e.code)
   verify.append(confirm)
  }else verify.append(make('span','','판정 보류 / 원본을 연결하면 구간을 확대할 수 있습니다.'))
 }
 showReadings(e)
}
function checks(e){
 if(e.code==='dropFinalReview')return []
 return (confirmations[e.code]||[]).filter(([code])=>Object.hasOwn(state.table||rules,code))
}
function report(mode){
 pause()
 const {card,scored,pending,observed}=views()
 const visible=tab===3?pending:tab===4?observed.filter(e=>!card.skipped.has(e)):scored
 if(!visible.length){status('선택한 연기 구간에 평가할 장면이 없습니다.');return}
 openReview(visible,mode,rule,e=>{
  openScene(e,false)
  const row=Array.from(list.children).find(item=>item.members?.includes(e))
  if(row)list.scrollTop=row.offsetTop-list.firstChild.offsetTop
  const thumb=Array.from(gallery.children).find(item=>item.members?.includes(e))
  if(thumb)gallery.scrollLeft=thumb.offsetLeft-gallery.firstChild.offsetLeft
  if(player.getBoundingClientRect().top<0)player.scrollIntoView({block:'start'})
 })
}
$('#byPart').onclick=()=>report('part')
$('#byAction').onclick=()=>report('action')
function status(msg='',action,fn){
 const box=$('#status');box.hidden=!msg;box.textContent=msg
 if(action){let b=make('button','',action);b.onclick=fn;box.append(b)}
}
function progress(s,v){$('#progress').hidden=false;$('#progress span').textContent=s+(v!=null?' '+Math.floor(v*100)+'%':'');if(v==null)$('progress').removeAttribute('value');else $('progress').value=v}
function stop(){job?.abort();job=null;$('#progress').hidden=true}
$('#stop').onclick=()=>{stop();pause();status('분석을 중지했습니다.','다시 열기',openInput)}
function setRunning(b){running=b;icon($('#play'),b?'pause':'play');$('#play').ariaLabel=b?'일시 정지':'재생';startStamp=performance.now()}
function pause(){movie.pause();yt?.pauseVideo?.();setRunning(false)}
function jump(t){
 t=Math.min(state.duration,Math.max(0,t))
 if(state.kind==='file'&&Number.isFinite(movie.duration))movie.currentTime=t
 if(state.kind==='yt')yt?.seekTo?.(t,true)
 paint(t)
}
function select(e,scroll=true){
 if(!e)return
 pause();current=e;jump(e.t)
 if(state.kind==='yt')$('#external').href=watch(state.id)+'&t='+Math.floor(e.t)+'s'
 if(scroll&&player.getBoundingClientRect().bottom<60)player.scrollIntoView({behavior:'smooth',block:'start'})
}
const bones=[[0,1],[0,2],[2,4],[1,3],[3,5],[0,6],[1,7],[6,7],[6,8],[8,10],[7,9],[9,11]]
function trace(t,rx,ry){
 const c=$('#skeleton'),frames=state.skeleton
 c.hidden=true
 if(!visible||state.kind!=='file'||!frames?.length)return
 let a=0,b=frames.length
 while(a<b){const m=(a+b)>>1;if(frames[m].t<t)a=m+1;else b=m}
 const prev=frames[a-1],next=frames[a]
 const near=!next||prev&&t-prev.t<next.t-t?prev:next
 if(!near||Math.abs(t-near.t)>.14)return
 const span=next&&prev?next.t-prev.t:Infinity
 const points=near.joints.map((p,i)=>{
  if(!p)return
  const l=prev?.joints[i],r=next?.joints[i]
  if(l&&r&&span>0&&span<.23&&Math.hypot(l[0]-r[0],l[1]-r[1])<.18)p=l.map((v,k)=>v+(r[k]-v)*(t-prev.t)/span)
  return [(.5+(p[0]-.5)*rx)*1280,(.5+(p[1]-.5)*ry)*720]
 })
 c.hidden=false
 const ctx=c.getContext('2d')
 ctx.clearRect(0,0,1280,720);ctx.lineCap='round'
 ctx.beginPath()
 for(const [i,j] of bones)if(points[i]&&points[j]){ctx.moveTo(...points[i]);ctx.lineTo(...points[j])}
 ctx.lineWidth=4;ctx.strokeStyle='#10214677';ctx.stroke()
 ctx.lineWidth=2;ctx.strokeStyle='#5dffea';ctx.stroke()
 ctx.fillStyle='#fff'
 for(const p of points)if(p){ctx.beginPath();ctx.arc(...p,3,0,Math.PI*2);ctx.fill()}
}
function paint(t){
 time=t;$('#now').textContent=clock(t);$('#scrub').value=t;$('#fill').style.width=100*t/state.duration+'%'
 const demo=state.kind==='demo',isYT=state.kind==='yt'
 if(demo)$('#demo').style.setProperty('--pos',positions[Math.min(3,Math.floor(t/4))])
 const media=$('#media'),r=movie.videoWidth/movie.videoHeight/(media.clientWidth/media.clientHeight)
 const rx=Math.min(1,r),ry=Math.min(1,1/r)
 trace(t,rx,ry)
 const available=visibleEvents
 const e=available.find(a=>a===current&&Math.abs(t-a.t)<(demo?1.99:.12))||available.reduce((n,a)=>Math.abs(a.t-t)<(n?Math.abs(n.t-t):demo?2.01:.56)?a:n,null)
 if(e)current=e
 guide(e||current)
 for(const item of sceneControls)item.classList.toggle('current',!!current&&(item.event===current||item.members?.includes(current)))
 $('#focus').hidden=!e||isYT||!visible;$('#map').hidden=$('#mapLabel').hidden=!isYT||!e||!visible
 const edge=state.kind==='file'&&e?.code==='lineOut'&&e.edge
 $('#boundary').style.display=edge&&visible?'block':'none'
 if(edge)for(const [i,k] of ['x1','y1','x2','y2'].entries())
  $('#boundary line').setAttribute(k,(.5+(edge[i]-.5)*(i%2?ry:rx))*(i%2?720:1280))
 if(!e||!visible||state.kind==='data')return
 const [group,name,n]=rule(e),tag=$('#tag')
 let x=e.x,y=e.y
 if(state.kind==='file'){
  x=.5+(x-.5)*rx;y=.5+(y-.5)*ry
 }
 const mark=isYT?$('#map span'):$('#ring')
 if(!isYT)mark.style.width=e.radius?Math.max(14,2*e.radius*ry*media.clientHeight)+'px':''
 mark.style.left=x*100+'%';mark.style.top=y*100+'%'
 $('#mapLabel').textContent=name
 $('#focus').style.setProperty('--color',n<0?'#f52c52':n?'#008f77':'#477dea')
 tag.textContent=(e.skill&&n>0?e.skill:name)+(needsEvidence(e)?'  검토 중':n?'  '+score(n):'')
 tag.style.left=Math.min(81,Math.max(19,x*100+(x>.66?-16:16)))+'%'
 tag.style.top=Math.min(70,Math.max(10,y*100+(y>.34?-16:16)))+'%'
}
let sceneControls=[],scenes=[],visibleEvents=[]
function views(){
 const card=scorecard(state.events,rule,state.points)
 return {card,...sceneLists(state.events,card,e=>checks(e).length>0)}
}
function openScene(e,scroll=true){
 const {scored,pending}=views()
 tab=scored.includes(e)?0:pending.includes(e)?3:4
 $('#category').value='';current=e;render();select(e,scroll)
}
function scope({scored,pending,observed}){
 if(tab===3)return pending
 if(tab===4)return observed
 if(!tab)return scored
 return scored.filter(e=>tab===1?rule(e)[2]<0:rule(e)[2]>0)
}
function endPanel(card){
 const block=$('#ending'),finish=state.finish
 block.hidden=!finish||state.kind==='demo'||state.duration<=1
 if(block.hidden)return
 const list=$('#endResult'),time=$('#endTime'),media=state.kind!=='data'
 const at=finish.at,entries=[...card.taken.keys()]
 const end=entries.find(e=>(losses.includes(e.code)||e.code.startsWith('catch'))&&Math.abs(e.t-at)<2.45)
 const lines=entries.filter(e=>e.code==='lineOut')
 const music=entries.find(e=>e.code==='endMusic')
 const floor=!finish.pose&&Number.isFinite(finish.floorAt)
 time.textContent=finish.pose?clock(at):floor?'바닥 자세 '+clock(finish.floorAt):'종료 시점 불명확'
 time.disabled=!media||!finish.pose&&!floor
 time.onclick=()=>{pause();if(end)openScene(end);else jump(floor?finish.floorAt:at)}
 list.replaceChildren()
 const row=(label,detail,e)=>{
  const wrap=make('div'),value=make(e&&media?'button':'b',e?'fault':'',detail)
  if(e&&media)value.onclick=()=>openScene(e)
  wrap.append(make('span','',label),value);list.append(wrap)
 }
 const change=e=>score(card.taken.get(e)/100)
 row('마지막 수구',end?rule(end)[1]+' '+change(end):finish.item==='held'?'제어 유지':'추적 근거 부족',end)
 row('음악 종료',music?'불일치 '+change(music):finish.timing==='match'?'동작과 일치':finish.timing==='near'?'정지 무렵 음량 감소':'종료음 불명확',music)
 row('전체 라인 아웃',lines.length?lines.length+'회 '+score(lines.reduce((v,e)=>v+card.taken.get(e),0)/100):
   finish.lineSamples?'감지된 이탈 없음':state.measurements&&!state.measurements.floor?'경계선 기록 없음':'경계선 불명확',lines[0])
}
function render(initial=false){
 const sets=views(),{card,scored,pending,observed}=sets
 endPanel(card)
 if(initial===true||tab===3&&!pending.length||tab===4&&!observed.length)
  tab=scored.length?0:pending.length?3:observed.length?4:0
 const items=scope(sets)
 setupSkills(items)
 showScore(state,rule,save,openScene,render,card,pending,t=>{pause();current=null;jump(t)})
 $('#scoreEdit').onpointerdown=pause
 $('#pending').hidden=!pending.length
 $('#pending').textContent='검토'+(pending.length?' '+sceneGroups(pending).length:'')
 $('#observed').hidden=!observed.length
 $('#totals').hidden=tab>=3
 const events=items.filter(categoryMatch)
 if(!events.includes(current))current=events[0]
 $('#coach').hidden=!events.length
 lastGuide=null
 visibleEvents=events;list.replaceChildren();gallery.replaceChildren();$('#marks').replaceChildren()
 scenes=sceneGroups(events);sceneControls=[]
 $('#count').textContent=scenes.length
 $('#end').textContent=clock(state.duration);$('#scrub').max=state.duration
 $('#filter span').textContent=$('#category').value.replace(/^skill:/,'')||'종류'
 all('#tabs button').forEach((b,i)=>{b.classList.toggle('on',tab===i);b.setAttribute('aria-pressed',tab===i)})
 let minus=0,plus=0
 for(const members of scenes){
  const box=make('div',members.length>1?'scene paired':'scene')
  box.members=members
  list.append(box)
  const lead=members.find(e=>card.taken.has(e))||members[0]
  for(const e of members){
  const [group,name,n,why]=rule(e),pos=n>0
  const included=card.taken.has(e)
  if(included){const amount=card.taken.get(e);if(pos)plus+=amount;else minus+=amount}
  const b=make('button','event'+(pos?' positive':n?'':' neutral')),meta=make('span','meta'),tm=make('time','',clock(e.t)+(state.kind!=='demo'?'.'+String(Math.floor(e.t*100)%100).padStart(2,'0'):''))
  icon(tm,'time')
  const skill=skillOf(e)
  if(e===members[0])meta.append(tm,skill&&!name.includes(skill)?skill:group)
  else meta.append(group)
  b.append(meta,make('b','',name),make('strong',pos?'plus':n?'minus':'neutral',needsEvidence(e)?'검토 중':n?(included?score(n):'제외'):tab===3?'검토':'동작'),make('small','',e.why||why))
  b.title=why;b.onclick=()=>select(e);b.event=e;box.append(b);sceneControls.push(b)
  if(e!==lead)continue
  const m=make('b',pos?'positive':n?'':'neutral');m.style.left=e.t/state.duration*100+'%';$('#marks').append(m)
  const thumb=make('button','thumb');thumb.event=e;thumb.members=members;thumb.title=members.map(a=>rule(a)[1]).join(' / ');thumb.onclick=b.onclick;sceneControls.push(thumb)
  if(state.kind==='demo'){thumb.classList.add('still');thumb.style.setProperty('--pos',positions[e.pic??Math.min(3,Math.floor(e.t/4))])}
  else if(e.image){let img=make('img');img.src=e.image;img.alt='';thumb.append(img)}
  else{thumb.append(make('small','',name))}
  thumb.append(make('em',pos?'pos':n?'':'neutral'),make('span','',clock(e.t)));gallery.append(thumb)
  }
 }
 if(!['data','demo'].includes(state.kind)&&events.length){
  const review=make('button','review','선택 장면 수정')
  review.onclick=()=>{if(current&&events.includes(current))manual(current);else manual(events[0])}
  list.append(review)
 }
 if(!events.length)list.append(make('p','empty',state.events.length?'이 종류의 장면이 없습니다.':'기록된 장면이 없습니다.'))
 $('#totals .minus').textContent=score(minus/100);$('#totals .plus').textContent=score(plus/100)
 $('#prev').disabled=$('#next').disabled=!events.length
 paint(time)
}
function changeFilter(){current=null;render();select(visibleEvents[0],false)}
all('#tabs button').forEach((el,i)=>el.onclick=()=>{tab=i;$('#category').value='';changeFilter()})
$('#category').onchange=changeFilter
function move(d){
 const n=(scenes.findIndex(m=>m.includes(current))+d+scenes.length)%scenes.length
 if(!scenes[n])return
 select(gallery.children[n].event,false)
 gallery.scrollTo({left:gallery.children[n].offsetLeft-gallery.firstChild.offsetLeft,behavior:'smooth'})
 list.scrollTo({top:list.children[n].offsetTop-list.firstChild.offsetTop,behavior:'smooth'})
}
$('#next').onclick=()=>move(1);$('#prev').onclick=()=>move(-1)
$('#show').onclick=()=>{visible=!visible;$('#show').setAttribute('aria-pressed',visible);paint(time)}
$('#show').ariaLabel='하이라이트 표시'
$('#scrub').oninput=e=>jump(+e.target.value)
$('#play').onclick=async()=>{
 if(state.kind==='data')return
 if(running)return pause()
 if(time>=state.duration-.03)jump(0)
 if(state.kind==='file'){try{await movie.play()}catch{status('이 기기에서 재생할 수 없는 형식입니다.')}return}
 if(state.kind==='yt'){if(yt?.playVideo)yt.playVideo();else status('YouTube 연결을 기다리거나 아래 원본 링크를 이용하세요.');return}
 setRunning(true)
}
movie.onclick=$('#demo').onclick=()=>$('#play').click()
movie.onplay=()=>setRunning(true);movie.onpause=()=>{if(state.kind==='file')setRunning(false)}
movie.ontimeupdate=()=>{if(state.kind==='file'&&!movie.seeking)paint(movie.currentTime)}
$('#sound').onclick=()=>{movie.muted=!movie.muted;icon($('#sound'),movie.muted?'mute':'volume')}
$('#speed').onclick=()=>{
 speed=({1:.75,'.75':.5,'0.75':.5,'0.5':.25,'0.25':1.5,'1.5':1})[speed]||1
 movie.playbackRate=speed;yt?.setPlaybackRate?.(speed);$('#speed').textContent=speed+'×'
}
$('#full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen()
 if(player.classList.contains('expanded'))return player.classList.remove('expanded')
 try{await player.requestFullscreen()}catch{player.classList.add('expanded')}
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')player.classList.remove('expanded')
 if($('dialog[open]')||e.target!==document.body)return
 if(e.key===' '){e.preventDefault();$('#play').click()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')jump(time+(e.key==='ArrowRight'?1:-1))
})
setInterval(()=>{
 if(!running)return
 const now=performance.now()
 if(state.kind==='file')paint(movie.currentTime)
 else if(state.kind==='demo'){paint(Math.min(16,time+(now-startStamp)*speed/1000));if(time===16)pause()}
 else if(state.kind==='yt'&&yt?.getCurrentTime)paint(yt.getCurrentTime())
 startStamp=now
},80)
window.addEventListener('resize',()=>{if(state)paint(time)})
function reset(s){
 if(s.table&&s.edition==='FIG 2025–2028')s.table={...rules,...s.table}
 s.events=reconcile(s.events).events
 $('#media').classList.remove('portrait')
 stop();pause();yt?.destroy?.();yt=null
 if(mediaUrl)URL.revokeObjectURL(mediaUrl)
 mediaUrl=null;movie.removeAttribute('src');movie.load()
 state=s;tab=0;time=0;current=null;speed=1;visible=true;$('#show').setAttribute('aria-pressed',true)
 $('#category').value='';$('#speed').textContent='1×';status()
 $('#title').textContent=s.title.replace(/[·•]/g,' ');$('#badge').textContent=({demo:'예시',yt:'YouTube',file:'파일',data:'측정값'})[s.kind]
 player.hidden=$('#add').hidden=s.kind==='data'
 $('#sample').hidden=$('#demo').hidden=s.kind!=='demo';$('#movie').hidden=$('#sound').hidden=s.kind!=='file'
 $('#embed').hidden=$('#ytTools').hidden=s.kind!=='yt';player.classList.toggle('youtube',s.kind==='yt')
 $('#version').lastChild.textContent=s.edition||'FIG 2025–2028'
 $('#note').textContent=s.kind==='demo'?'교육용 예시 이미지 4장':(s.mode||'')+'  /  예상값이며 수구 기술과 인정 조건을 확인하세요.'
 render(true);paint(current?.t||0)
}
const watch=id=>'https://www.youtube.com/watch?v='+id
async function embed(s){
 $('#external').href=watch(s.id)
 const root=make('div');$('#embed').replaceChildren(root)
 if(!window.YT?.Player){
  ytReady??=new Promise((ok,no)=>{
   window.onYouTubeIframeAPIReady=ok
   const script=make('script');script.src='https://www.youtube.com/iframe_api';script.onerror=no;document.head.append(script)
  })
  await ytReady
 }
 if(state!==s)return
 const fail=()=>{if(state===s)status('YouTube 재생이 제한됩니다. 장면 선택 후 아래 링크로 이동하세요.')}
 await new Promise((ok,no)=>{
  yt=new YT.Player(root,{videoId:s.id,width:'100%',height:'100%',playerVars:{playsinline:1,origin:location.origin},events:{
   onReady:()=>{if(state!==s)return;const d=yt.getDuration();if(d>0){s.duration=d;s.events=s.events.filter(e=>e.t<=d)}
    s.title=yt.getVideoData()?.title||s.title;$('#title').textContent=s.title.replace(/[·•]/g,' ');render();if(current)select(current,false);ok()},
   onStateChange:e=>{if(state!==s)return
    setRunning(e.data===1)
    if(e.data===2||e.data===0)paint(yt.getCurrentTime())
    if(e.data===3)setTimeout(()=>{if(state===s&&yt?.getPlayerState?.()===3&&!job)status('재생이 지연되면 아래 원본 링크를 이용하세요.')},12000)
   },onError:()=>{fail();no(Error('YouTube 재생 제한'))}
  }})
 })
}
function read(){try{return JSON.parse(localStorage.getItem('releve1')||'[]')}catch{return []}}
function save(){
 if(['demo','data'].includes(state.kind))return
 const from=state.points?.from??0,to=Math.min(state.duration,state.points?.to??state.duration)
 const count=visibleLegs(state.measurements?.frames,from,to)
 const legCount=count?{from,to,...count}:state.legCount
 const entry={...state,legCount,measurements:undefined,skeleton:undefined,readings:undefined,events:state.events.map(({image,...e})=>e)}
 try{localStorage.setItem('releve1',JSON.stringify([entry,...read().filter(a=>a.uid!==entry.uid)].slice(0,15)))}catch{status('기기 저장 공간이 부족합니다.')}
}
async function thumbs(s){
 if(!s.events.length||s.kind!=='file'||state!==s)return
 const v=make('video');v.muted=true
 try{
  const loading=ready(v,'loadeddata');v.src=mediaUrl;await loading
  const c=canvas(240,135),ctx=c.getContext('2d'),scale=Math.min(240/v.videoWidth,135/v.videoHeight)
  const {scored,pending,observed}=views()
  for(const group of [scored,pending,observed].flatMap(sceneGroups).slice(0,80)){
   const e=group[0]
   if(s!==state)return
   await seek(v,e.t)
   ctx.drawImage(v,(240-v.videoWidth*scale)/2,(135-v.videoHeight*scale)/2,v.videoWidth*scale,v.videoHeight*scale)
   e.image=c.toDataURL('image/jpeg',.8)
   for(const item of group)item.image=e.image
   const b=Array.from(gallery.children).find(b=>group.includes(b.event))
   if(b){b.querySelector('img')?.remove();const im=make('img');im.src=e.image;im.alt='';b.prepend(im);b.querySelector('small')?.remove()}
  }
 }catch{}finally{v.removeAttribute('src');v.load()}
}
function finish(s,result){
 if(state!==s)return
 s.finished=true
 const measured=Number.isInteger(result.total)
 const checked=measured||result.validated===true
 s.events=validEvents(result.events,s.duration,checked).filter(e=>Object.hasOwn(s.table,e.code)||checked&&Object.hasOwn(observations,e.code))
 if(result.finish?.at>0&&result.finish.at<=s.duration)s.finish=result.finish
 if(measured){
  s.music=result.music
  s.ending=result.ending
  if(result.range){s.autoRange=result.range;s.points={...s.points,...s.autoRange}}
  s.measurements=result.measurements
  s.skeleton=result.skeleton
  s.readings=result.readings
  s.mode=result.engine+'  /  자세 인식 '+result.visible+' / '+result.total+'프레임'+(s.music?.beats>=8?'  /  음악 강세 '+s.music.beats+'개'+(s.music.compared?' / 박자 대조 '+s.music.compared+'건':''):'')
  $('#note').textContent=s.mode+'  /  점수는 추정값입니다.'
 }
 if(['볼','리본','줄','곤봉','후프'].includes(result.apparatus)){
  if(s.apparatus==='자동')s.apparatus=result.apparatus
  if(s.kind==='file')$('#title').textContent=s.title=s.apparatus+' 연기 분석'
 }
 $('#category').value='';current=null;render(true);select(visibleEvents[0],false);save();thumbs(s)
 if(result.visible===0)status(result.engine==='움직임만 분석'?'자세 모델을 불러오지 못했습니다.':'선수를 구분하지 못했습니다.'+(s.events.length?' 움직임만 표시합니다.':''),'다시 열기',openInput)
 else if(!s.events.length)status('확실한 장면을 찾지 못했습니다. 감점이 없다는 뜻은 아닙니다.','장면 기록',manual)
 else status()
}
function analyze(s,fn){
 stop();job=new AbortController();const {signal}=job
 progress('영상 준비 중');status()
 fn(signal).then(result=>{if(!signal.aborted)finish(s,result)}).catch(err=>{
  if(!signal.aborted)status(err.message.includes('fetch')||err.message.includes('import')?'모델 또는 서비스에 연결할 수 없습니다. 네트워크를 확인하세요.':err.message,'다시 열기',openInput)
 }).finally(()=>{if(job?.signal===signal)stop()})
}
async function transcode(file,signal){
 const worker=new Worker('/convert.mjs?v=3')
 try{
  return await new Promise((resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
   const fail=()=>reject(Error('이 기기에서 영상을 변환하지 못했습니다. H.264 MP4 파일로 시도하세요.'))
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(data.warning){console.warn('Audio',data.warning);return}
    if(data.error){console.warn('Conversion',data.details);return fail()}
    if(data.bytes)return resolve(new Blob([data.bytes],{type:'video/webm'}))
    progress('기기에서 영상 변환 중',data.progress)
   }
   worker.postMessage(file)
  })
 }finally{worker.terminate()}
}
// Reuse the converted preview only while its original File is still selected.
const previews=new WeakMap()
async function fileLoad(s,file,converted=false){
 if(!converted&&previews.has(file))return fileLoad(s,previews.get(file),true)
 mediaUrl=URL.createObjectURL(file)
 try{
  const loaded=ready(movie,'loadeddata');movie.src=mediaUrl;await loaded
  if(!movie.videoWidth)throw Error('비디오 코덱을 지원하지 않습니다.')
 }catch(err){
  if(state!==s||converted)throw err
  URL.revokeObjectURL(mediaUrl)
  const control=job=new AbortController()
  progress('기기에서 영상 변환 준비 중')
  try{
   const blob=await transcode(file,control.signal)
   if(state===s&&!control.signal.aborted){
    const playable=await fileLoad(s,blob,true)
    if(playable)previews.set(file,blob)
    return playable
   }
  }finally{if(job===control)stop()}
  return
 }
 $('#media').classList.toggle('portrait',movie.videoHeight>movie.videoWidth)
 if(s!==state)return
 if(!Number.isFinite(movie.duration)||!movie.duration)throw Error('재생 시간을 확인할 수 없습니다.')
 s.duration=movie.duration;render();if(current)select(current,false);return file
}
function share(s){
 status('공유 창에서 현재 탭을 선택하세요.','탭 공유 시작',async()=>{
  if(!navigator.mediaDevices?.getDisplayMedia)return status('PC Chrome에서 탭 공유를 사용하세요.')
  try{
   player.scrollIntoView({block:'center'})
   const stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},preferCurrentTab:true,audio:false})
   if(state!==s||stream.getVideoTracks()[0].getSettings().displaySurface!=='browser'){stream.getTracks().forEach(t=>t.stop());return share(s)}
   analyze(s,signal=>local({stream,cycle:s.cycle,apparatus:s.apparatus,signal,progress,player:yt,rect:()=>$('#media').getBoundingClientRect()}))
  }catch{share(s)}
 })
}

let online=false
function openInput(){pause();$('#error').textContent='';input.showModal()}
$('#upload').onclick=openInput;$('#home').onclick=()=>window.scrollTo({top:0,behavior:'smooth'})
function mode(){
 if(!online&&/\.json$/i.test($('#file').files[0]?.name||''))return 'data'
 return $(online?'#method':'#fileMode').value
}
function options(){
 $('#fileMode').closest('label').hidden=$('#apparatus').closest('label').hidden=mode()==='data'
 $('#cycleField').hidden=!['pose','tab'].includes(mode())
 $('#quality').hidden=mode()!=='pose';$('#files').hidden=online;$('#links').hidden=!online
 $('#url').disabled=!online;$('#keyBox').hidden=mode()!=='gem';$('#tip').hidden=mode()!=='tab'
 $('#sendType').textContent=online?'공개 링크':'선택한 영상의 장면 이미지'
 $('#submit').textContent=mode()==='data'?'측정값 다시 분석':['watch','tab'].includes(mode())?'영상 열기':'분석 시작'
 $('#error').textContent=''
 all('.choices button').forEach((el,i)=>el.classList.toggle('on',!!i===online))
}
all('.choices button').forEach((el,i)=>el.onclick=()=>{online=!!i;options()})
$('#url').oninput=()=>$('#apparatus').value='자동'
$('#method').onchange=$('#fileMode').onchange=options
$('#file').onchange=()=>{$('#filename').textContent=$('#file').files[0]?.name||'동영상 선택';options()}
input.onclose=()=>$('#key').value=''
;['_pa2SnBznGQ','MFHGKY4LxFQ','fjtlg24Fsd0','tD4j4IeAZU8'].forEach((id,i)=>{
 const name=['곤봉','리본','후프','볼'][i],b=make('button','',name);b.type='button';b.onclick=()=>{$('#url').value=watch(id);$('#apparatus').value=name};$('.examples').append(b)
})
async function openMeasurements(file){
 const submit=$('#submit')
 submit.disabled=true
 try{
  if(file.size>48*1024*1024)throw Error()
  const result=replayMeasurements(JSON.parse(await file.text()))
  if(!input.open||file!==$('#file').files[0]||mode()!=='data')return
  const {type,duration,events,range,music,ending,finish,readings,measurements}=result
  const name=type==='자동'?'':type+' '
  const s={title:name+'연기 분석',kind:'data',pipeline:'measurements',uid:Date.now(),apparatus:type,
   duration,events,points:range,autoRange:range,music,ending,finish,readings,measurements,finished:true,
   table:rules,cycle:range?.cycle,edition:range?.cycle==='2022'?'FIG 2022–2024 난도':'FIG 2025–2028',source:pdf,mode:'저장한 측정값 재분석'}
  input.close();reset(s);select(current,false)
  const link=message=>status(message,'원본 영상 연결',()=>{
   const pick=$('#reopen');pick.value=''
   pick.onchange=async()=>{
    const original=pick.files[0],target=current
    if(!original||state!==s)return
    try{
     const v=await fileLoad(s,original)
     if(state!==s||!v)return
     if(s.duration<measurements.frames.at(-1).t-.25||
       measurements.w&&measurements.h&&Math.abs(movie.videoWidth/movie.videoHeight-measurements.w/measurements.h)>.08)
      throw Error()
     s.kind='file';s.fileName=original.name;s.size=original.size
     player.hidden=$('#movie').hidden=$('#sound').hidden=$('#add').hidden=false
     $('#badge').textContent='파일';status();render();select(target,false);save();thumbs(s)
     if((!measurements.actionView?.some(p=>p.profile)&&measurements.cycle!=='2022'&&['볼','곤봉','후프','리본'].includes(type)||!measurements.floor||(!measurements.openings&&openCycles(measurements.frames).length)||!measurements.profiles||!measurements.stags||needsVertical(measurements)||!measurements.soles||type==='리본'&&(!measurements.ribbon||!measurements.pivots||!measurements.flights||!measurements.raised||!measurements.farRibbon||!measurements.coils||!measurements.ripples||!measurements.airLegs||!measurements.sweeps||!measurements.kicks||!measurements.slides||!measurements.legViews||!measurements.rotationPatterns||!measurements.supports||!measurements.bent||!measurements.strands||!measurements.overhead)||type==='볼'&&!measurements.balls||(!measurements.objectView||type==='볼'&&!measurements.objectView.outlines||type==='곤봉'&&!measurements.objectView.rods)&&['볼','곤봉'].includes(type)&&measurements.cycle!=='2022'||!measurements.rimView?.rollEdges&&type==='후프'||!measurements.axis&&['후프','자동'].includes(type))&&movie.videoWidth>=480){
      const control=job=new AbortController(),{signal}=control
      progress('수구와 경계선 분석 중')
      try{
       const fresh=await supplement(v,mediaUrl,measurements,signal,(m,f)=>typeof m==='string'?progress(m,f):progress('수구와 경계선 분석 중',m))
       if(signal.aborted||state!==s||!fresh)return
       const kept=s.events.filter(e=>e.manual)
       s.events=reconcile([...fresh.events,...kept]).events
       if(JSON.stringify(s.points)===JSON.stringify(s.autoRange))s.points=fresh.range
       s.autoRange=fresh.range;s.finish=fresh.finish;s.measurements=fresh.measurements;s.music=fresh.music
       current=s.events.find(e=>e.t===current?.t&&e.code===current.code)
       render(true);save();thumbs(s)
      }catch{
       if(state===s&&!signal.aborted)status('원본을 더 분석할 수 없어 저장한 측정값을 표시합니다.')
      }finally{if(job===control)stop()}
     }
    }catch{
     if(state!==s)return
     s.duration=duration
     if(mediaUrl)URL.revokeObjectURL(mediaUrl)
     mediaUrl=null;movie.removeAttribute('src');movie.load();render()
     link('측정할 때 사용한 원본 영상을 선택하세요.')
    }
   }
   pick.click()
  })
  link('측정값 재분석 완료')
 }catch{
  $('#error').textContent='Relevé에서 저장한 전체 측정값 JSON을 선택하세요.'
 }finally{submit.disabled=false}
}
$('#start').onsubmit=async event=>{
 event.preventDefault()
 const apparatus=$('#apparatus').value,file=$('#file').files[0],id=online?youtube($('#url').value.trim()):null,key=$('#key').value.trim(),method=mode()
 if(online?!id:!file)return $('#error').textContent=online?'YouTube 주소를 확인하세요.':'파일을 선택하세요.'
 if(method==='data')return openMeasurements(file)
 if(method==='gem'&&!key)return $('#error').textContent='개인 Gemini API 키를 입력하세요.'
 const s={apparatus,pipeline:method==='watch'?null:method==='pose'?'pose-13-'+$('#precision').value:method,kind:online?'yt':'file',title:apparatus==='자동'?(id?'YouTube 연기 분석':file.name.replace(/\.[^.]+$/,'')):apparatus+' 연기 분석',id,events:[],uid:Date.now(),duration:1,fileName:file?.name,size:file?.size,table:ruleSet,edition,source,mode:({gem:'Gemini 분석',pose:'기기 자세 분석',tab:'탭 자세 분석',watch:'직접 기록'})[method]}
 if(['pose','tab'].includes(method)&&$('#cycle').value==='2022'){
  s.cycle='2022';s.edition='FIG 2022–2024 난도';s.table=rules;s.source=pdf
 }
 let sourceFile=file
 const precision=$('#precision').value
 input.close();reset(s)
 if(id){
  embed(s).then(()=>{if(s===state&&method==='tab')share(s)}).catch(()=>{if(s===state)status('YouTube 재생을 확인하세요. 아래 원본 링크로도 이동할 수 있습니다.')})
 }else{
  try{sourceFile=await fileLoad(s,file);if(!sourceFile)return}catch(e){if(s===state&&e.name!=='AbortError')status(e.message,'다시 열기',openInput);return}
 }
 if(state!==s)return
 if(method==='gem')analyze(s,signal=>gemini({key,id,apparatus,signal,progress,url:mediaUrl}).then(result=>{
  if(id&&s.duration===1)s.duration=Math.max(90,...result.events.map(e=>e.t+2))
  return result
 }))
 else if(method==='pose')analyze(s,signal=>local({cycle:s.cycle,url:mediaUrl,file:sourceFile,apparatus,precision,signal,progress}))
 else if(method==='watch')status('원하는 시각에서 장면을 기록하세요.','장면 기록',manual)
}
function info(name){pause();body.replaceChildren();$('#info h2').textContent=name;if(!$('#info').open)$('#info').showModal()}
function history(){
 info('분석 기록')
 const entries=read()
 if(!entries.length)body.append(make('p','','이 기기에 저장한 기록이 없습니다.'))
 for(const s of entries){
  let row=make('div','historyrow'),b=make('button','',s.title),del=make('button','','삭제')
  const ref=scorecard(s.events,e=>s.table?.[e.code]||rules[e.code]||observations[e.code],s.points)
  b.append(make('small','',[new Date(s.uid).toLocaleDateString('ko-KR'),sceneGroups([...ref.taken.keys()]).length+'개 채점 장면',ref.has?'예상 TOTAL '+(ref.result.total/1000).toFixed(3):'집계 없음 TOTAL 0.000'].join(' / ')))
  b.onclick=async()=>{
   if(s.id){$('#info').close();reset(s);embed(s).catch(()=>status('YouTube 재생을 확인하세요.'));return}
   const f=$('#reopen');f.value='';f.onchange=async()=>{
    const file=f.files[0];if(!file)return
    if(file.name!==s.fileName||file.size!==s.size){b.querySelector('small').textContent='원본 파일을 선택하세요. '+s.fileName;return}
    $('#info').close();reset(s);try{if(await fileLoad(s,file))thumbs(s)}catch(e){if(state===s&&e.name!=='AbortError')status(e.message)}
   };f.click()
  }
  del.onclick=()=>{localStorage.setItem('releve1',JSON.stringify(read().filter(a=>a.uid!==s.uid)));history()}
  row.append(b,del);body.append(row)
 }
 let back=make('button','primary wide','예시 장면 보기');back.onclick=()=>{$('#info').close();reset(sample())};body.append(back)
}
$('#history').onclick=history
const check=fetch('/api/rules').then(r=>r.json()).then(r=>{
 apiInfo=r
 if(r.changed){
  $('#rules').textContent='새 규정 확인'
  try{
   const saved=JSON.parse(localStorage.getItem('releve-revision'))
   if(saved?.url===r.url){ruleSet=saved.table;edition='FIG 선택 규정';source=r.url}
  }catch{}
 }
}).catch(()=>{})
async function ruleInfo(){
 info('채점 규정')
 $('#info').scrollTop=0
 body.append(make('h2','',state.edition||'FIG 2025–2028'),make('p','','개인전 기준입니다. 가산점은 인정 가능한 난도 값입니다.'))
 if(state.cycle==='2022'){
  body.append(link('FIG 2022–2024 원문','https://www.gymnastics.sport/publicdir/rules/files/en_2022-2024%20RG%20Code%20of%20Points.pdf'),
   make('p','','신체난도 9개, 회전 던지기 5개, 수구난도 20개까지 반영합니다. 공통 동작과 감점은 현행 분석 기준을 사용합니다.'))
 }
 body.append(link('FIG 공식 목록','https://www.gymnastics.sport/site/rules/index.php'))
 const note=make('p','','규정 확인 중');body.append(note)
 const block=make('div');body.append(block)
 for(let [group,name,n,why,page] of Object.values(state.table||rules)){
  const row=make('div','historyrow')
  const desc=make('div','',name)
  desc.append(make('small','',why),link('규정 '+page+'쪽',(state.source||pdf)+'#page='+page))
  row.append(desc,make('b',n<0?'minus':'plus',score(n)));body.append(row)
 }
 await check
 note.textContent=apiInfo?.date?(apiInfo.changed?'새 규정 확인 필요':'2025년 4월 시행본')+' / 목록 확인 '+apiInfo.date:'2025년 4월 시행본 / 실시간 확인 불가'
 if(apiInfo?.changed){
  const key=make('input');key.type='password';key.placeholder='개인 Gemini API 키';$('#info').addEventListener('close',()=>key.value='',{once:true})
  const b=make('button','primary wide','개정판 대조')
  block.append(link('새 문서 열기',apiInfo.url),make('p','','Google에 공식 문서를 보내 기존 항목과 대조합니다. API 사용료가 발생할 수 있습니다.'),key,b)
  b.onclick=async()=>{
   if(!key.value)return
   b.disabled=true
   try{
    const rows=await revised(key.value);key.value=''
    if(!rows.length)throw Error('대응 항목이 없습니다.')
    const next={}
    for(const a of rows){
     const r=rules[a.code];next[a.code]=[...r.slice(0,2),Math.round(a.points*20)/2,r[3],a.page]
    }
    block.replaceChildren(link('원문 대조',apiInfo.url),make('p','','확인한 항목만 다음 분석에 적용하세요.'))
    for(const [code,r] of Object.entries(next)){
     const label=make('label','historyrow',r[1]+' '+score(r[2])+' ('+r[4]+'쪽)'),cb=make('input')
     cb.type='checkbox';cb.style.width='auto';cb.value=code;label.append(cb);block.append(label)
    }
    const apply=make('button','primary wide','선택한 규정 적용')
    apply.onclick=()=>{
     const codes=Array.from(block.querySelectorAll(':checked')).map(c=>c.value)
     if(!codes.length)return
     ruleSet=Object.fromEntries(codes.map(k=>[k,next[k]]));source=apiInfo.url;edition='FIG 선택 규정'
     try{localStorage.setItem('releve-revision',JSON.stringify({url:source,table:ruleSet}))}catch{}
     $('#info').close();openInput()
    }
    block.append(apply)
   }catch(e){note.textContent=e.message;b.disabled=false}
  }
 }
}
$('#rules').onclick=$('#version').onclick=ruleInfo
let xy
let editing
function manual(target,suggestion){
 editing=state.events.includes(target)?target:null
 if(editing)select(editing,false)
 $('#manual h2').textContent=editing?'장면 수정':'장면 기록'
 $('#remove').hidden=!editing
 pause();$('#sec').value=Math.min(+time.toFixed(2),Math.floor(state.duration*100)/100).toFixed(2);$('#sec').max=state.duration
 const pick=$('#pick');pick.style.backgroundImage=''
 if(state.kind==='demo'){pick.style.backgroundImage='url(/releve.webp)';pick.style.backgroundSize='200% 200%';pick.style.backgroundPosition=positions[Math.min(3,Math.floor(time/4))]}
 else if(state.kind==='file'&&movie.readyState>=2){
  const c=canvas(480,480*movie.videoHeight/movie.videoWidth);c.getContext('2d').drawImage(movie,0,0,c.width,c.height)
  pick.style.backgroundImage='url('+c.toDataURL()+')';pick.style.backgroundSize='contain';pick.style.backgroundPosition='center';pick.style.aspectRatio=movie.videoWidth+'/'+movie.videoHeight
 }else pick.style.aspectRatio='16/9'
 if(state.kind==='demo')pick.style.aspectRatio='16/9'
 const dot=$('#pick span')
 function pos(x,y){xy={x,y};dot.style.left=x*100+'%';dot.style.top=y*100+'%'}
 pos(editing?.x??.5,editing?.y??.5)
 pick.onclick=e=>{const r=pick.getBoundingClientRect();pos((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height)}
 const picker=$('#code');picker.replaceChildren()
 const field=$('#skillName')
 field.value=editing?.skill||''
 field.placeholder=editing?skillOf(editing):'동작 선택 또는 직접 입력'
 picker.add(new Option('동작만 기록','named'))
 if(editing&&editing.code!=='named'&&Object.hasOwn(observations,editing.code))picker.add(new Option(rule(editing)[1],editing.code))
 for(const [k,r] of Object.entries(state.table||rules))picker.add(new Option(r[1]+'  '+score(r[2]),k))
 if(suggestion||editing)picker.value=suggestion||editing.code
 const rotations=$('#rotations')
 const explain=()=>{
  const key=picker.value,base=rotationBase[key],r=rule({...(key===editing?.code?editing:{}),code:key,rotations:+rotations.value,manual:true})
  $('#reason').textContent=base?r[1]+'  '+score(r[2])+' / '+(key==='fouettePair'?'처음 10개 지지 구간에서 완성한 바퀴 수를 입력하세요.':'완전히 마친 회전만 셉니다.'):r[3]
 }
 picker.onchange=()=>{
  const base=rotationBase[picker.value]
  rotations.disabled=$('#rotationField').hidden=!base
  $('#rotationField').firstChild.textContent=picker.value==='raffaeli'?'완성한 180° 회전 수':'완성한 회전 수'
  rotations.min=base||1
  rotations.max=picker.value==='fouettePair'&&state.points?.cycle!=='2022'?20:10
  rotations.value=(editing?.code===picker.value&&editing.rotations)||base||1
  explain()
 }
 rotations.oninput=explain;picker.onchange()
 $('#manual').showModal()
}
$('#add').onclick=manual
$('#remove').onclick=()=>{
 if(!editing)return
 state.events=state.events.filter(e=>e!==editing);state.edited=true
 $('#manual').close();changeFilter();save()
}
$('#record').onsubmit=e=>{
 e.preventDefault()
 const entry={...xy,manual:true,t:+$('#sec').value,code:$('#code').value}
 const skill=normalizeName($('#skillName').value.replace(/[·•]/g,' ').replace(/\s+/g,' ').trim())
 if(skill)entry.skill=skill
 if(Object.hasOwn(rotationBase,entry.code))entry.rotations=+$('#rotations').value
 if(entry.code==='named'&&!skill){$('#skillName').focus();return}
 if(editing){
  if(Math.abs(entry.t-editing.t)<.01&&(editing.code===entry.code||checks(editing).some(([k])=>k===entry.code))){
   for(const k of ['metric','action','side','radius','start','end','flight'])if(editing[k]!=null)entry[k]=editing[k]
   if(entry.code===editing.code){
    for(const k of ['dbAt','backbend','axisRelease','linkedRoll','legCatch','footRelease','flatFoot','airReview'])
     if(editing[k]!=null)entry[k]=editing[k]
    if(entry.rotations===editing.rotations&&editing.components)entry.components=editing.components.slice()
   }
   if(entry.rotations&&entry.rotations!==editing.rotations)entry.metric=(entry.code==='raffaeli'?entry.rotations*180+'°':entry.rotations+'회전')+' / 직접 확인'
   entry.t=editing.t
  }
  if(skill&&entry.t===editing.t)for(const other of state.events){
   if(other!==editing&&other.t===editing.t&&skillOf(other)===skillOf(editing))other.skill=skill
  }
 }
 const merged=reconcile([entry,...state.events.filter(e=>e!==editing)])
 const chosen=merged.duplicates.get(entry)||entry
 if(merged.events.includes(entry)){state.events=merged.events;state.edited=true}
 openScene(chosen);save();status(merged.duplicates.size?'같은 장면의 중복 판정은 한 번만 반영합니다.':'');$('#manual').close();thumbs(state)
}
options();reset(sample())

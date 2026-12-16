// Values in tenths of a point. The detector and AI choose a rule, never a score.
export const rules={
 knee:['신체','무릎 굽힘',-1,'곧게 펴야 하는 다리의 무릎이 굽었습니다.',121],
 foot:['신체','발끝 이완',-1,'발끝이 다리의 연장선을 따라 펴지지 않았습니다.',121],
 split:['점프','스플릿 립',3,'공중에서 다리를 180°로 벌리고 수구 기술을 수행하면 인정됩니다.',78],
 landing:['점프','무거운 착지',-1,'착지 충격을 부드럽게 흡수하지 못했습니다.',121],
 balance:['밸런스','다리 잡고 옆 균형',3,'발끝으로 서서 다리를 옆으로 180° 들어 1초 유지하고 수구 기술을 수행하면 인정됩니다.',89],
 passe:['밸런스','파세 밸런스',1,'허벅지를 수평으로 든 파세를 발끝으로 1초 유지하고 수구 기술을 수행하면 인정됩니다.',88],
 brief:['밸런스','유지 시간 부족',-3,'고정해야 하는 균형 자세를 1초 미만으로 유지했습니다.',121],
 sway:['신체','중심 흔들림',-1,'이동 없이 추가 동작으로 균형을 되찾았습니다.',121],
 step:['신체','균형 회복 스텝',-3,'중심을 잃어 한 걸음 이동하며 균형을 되찾았습니다.',121],
 support:['신체','손으로 지지',-5,'균형을 잃고 손이나 수구로 몸을 지탱했습니다.',121],
 fall:['신체','넘어짐',-7,'중심을 완전히 잃고 바닥에 넘어졌습니다.',121],
 turn:['회전','파세 피벗',1,'발꿈치를 들고 파세 자세로 360° 회전하며 수구 기술을 수행하면 인정됩니다.',98],
 heel:['회전','발꿈치 닿음',-1,'피벗 도중 의도치 않게 발꿈치가 바닥에 닿았습니다.',121],
 slide:['회전','회전 중 미끄러짐',-1,'회전 축이 되는 발이 바닥에서 미끄러졌습니다.',121],
 risk:['회전','높이 던지고 두 바퀴 회전',2,'키의 두 배보다 높이 던져 비행 중 연속 360° 회전 두 번을 마치고 받으면 기본값이 인정됩니다.',43],
 hoopPlane:['수구','후프 회전면 흔들림',-1,'후프를 돌릴 때 회전면이 흔들렸습니다.',122],
 hoopArm:['수구','후프가 아래팔에 닿음',-1,'던진 후프를 받을 때 아래팔에 닿았습니다.',122],
 hoopFoot:['수구','후프에 발 걸림',-3,'후프를 통과할 때 발이 걸렸습니다.',122],
 ballRoll:['수구','볼 구르기 중 튀어 오름',-1,'몸 위로 굴리던 볼이 튀어 올랐습니다.',122],
 ballHands:['수구','볼을 양손으로 받음',-1,'시야 안에서 볼을 양손으로 받았습니다.',122],
 ballGrip:['수구','볼을 움켜쥠',-1,'손가락으로 볼을 누르거나 아래팔에 고정했습니다.',122],
 clubsSync:['수구','곤봉 회전 불일치',-1,'던지고 받는 동안 두 곤봉의 회전이 어긋났습니다.',122],
 clubsPlane:['수구','곤봉 운동면 이탈',-1,'비대칭 동작에서 곤봉의 운동면이 흐트러졌습니다.',122],
 clubsMill:['수구','곤봉 풍차 돌리기 오류',-1,'풍차 돌리기에서 두 팔 간격이 지나치게 벌어졌습니다.',122],
 ribbon:['수구','리본 모양 불균형',-1,'리본 물결의 높이와 폭이 일정하지 않습니다.',123],
 tail:['수구','리본 끝 끌림',-1,'무늬를 만드는 동안 리본 끝이 의도치 않게 바닥에 남았습니다. (1m 이하)',123],
 drag:['수구','리본 끌림',-3,'리본이 의도치 않게 1m 넘게 바닥에 남았습니다.',123],
 wrap:['수구','리본 감김',-3,'리본이 몸이나 스틱에 감겼지만 연기는 이어졌습니다.',123],
 catch1:['수구','받기 위치 조정',-1,'궤도가 벗어나 위치를 조정하거나 한두 걸음 옮겨 받았습니다.',123],
 catch2:['수구','받기 중 이동',-3,'수구를 받기 위해 서너 걸음 이동했습니다.',123],
 catch3:['수구','받기 중 큰 이동',-5,'수구를 받기 위해 다섯 걸음 이상 이동했습니다.',123],
 drop0:['수구','제자리 수구 회수',-5,'수구를 놓친 뒤 이동 없이 되찾았습니다.',123],
 drop1:['수구','수구 놓침',-7,'수구를 놓친 뒤 한두 걸음 이동해 되찾았습니다.',123],
 drop2:['수구','수구 놓침 후 이동',-10,'수구를 놓친 뒤 세 걸음 이상 이동해 되찾았습니다.',123]
}
export const pdf='https://www.gymnastics.sport/publicdir/rules/files/en_1.1%20-%20RG%20Code%20of%20Points%202025-2028%20%28mark-up%29%20-%20valid%20from%201st%20April%202025.pdf'
export function youtube(s){
 try{
  const u=new URL(s), h=u.hostname.replace(/^(www\.|m\.|music\.)/,'')
  if(!['http:','https:'].includes(u.protocol))return
  const id=h==='youtu.be'?u.pathname.slice(1).split('/')[0]:h==='youtube.com'?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]:null
  if(typeof id==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(id))return id
 }catch{}
}
export function validEvents(list,length){
 if(!Array.isArray(list))return []
 return list.filter(e=>e&&Object.hasOwn(rules,e.code)&&typeof e.code==='string'&&Number.isFinite(e.t)&&e.t>=0&&e.t<=length&&[e.x,e.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
 .map(({code,t,x,y,why})=>({code,t,x,y,why:typeof why==='string'?why.replace(/[·•]/g,' ').slice(0,92):''})).sort((a,b)=>a.t-b.t)
 .filter((e,i,a)=>!a.slice(0,i).some(f=>f.code===e.code&&e.t-f.t<.75)).slice(0,180)
}
export const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
export const score=n=>(n<0?'−':n>0?'+':'')+(Math.abs(n)/10).toFixed(2)
export function angle(a,b,c){
 const x=Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-b.y,c.x-b.x)
 return Math.acos(Math.cos(x))*180/Math.PI
}
export function features(p,ratio,t){
 if(!p||[11,12,23,24,25,26,27,28].some(i=>!p[i]||p[i].visibility<.55||p[i].x<0||p[i].x>1||p[i].y<0||p[i].y>1))return
 const q=p.map(v=>({x:v.x*ratio,y:v.y})),mid=i=>({x:(q[i].x+q[i+1].x)/2,y:(q[i].y+q[i+1].y)/2})
 const hips=mid(23),shoulders=mid(11),size=Math.hypot(hips.x-shoulders.x,hips.y-shoulders.y)
 if(size<.055||hips.y-shoulders.y<size*.4)return
 const low=q[27].y>q[28].y?27:28,high=55-low,leg=i=>angle(q[i-4],q[i-2],q[i])
 const wide=angle(q[25],hips,q[26]),l=leg(low),h=leg(high),weak=l<h?low:high
 const flat=Math.abs(q[27].y-q[28].y)<size*.82
 const held=l>155&&Math.abs(q[low].x-hips.x)<size*.58
 const raised=held&&wide>153&&h>150&&q[high].y<shoulders.y&&[15,16].some(i=>p[i].visibility>.45&&Math.hypot(q[i].x-q[high].x,q[i].y-q[high].y)<size*.65)
 const passe=held&&Math.abs(q[high-2].y-hips.y)<.27*size&&h<85&&Math.hypot(q[high].x-q[low-2].x,q[high].y-q[low-2].y)<size*.5
 return {t,hips:{x:hips.x/ratio,y:hips.y},feet:Math.max(q[27].y,q[28].y),size,wide,flat,bend:Math.min(l,h),knee:p[weak-2],leg:p[high-2],base:p[low],shape:raised?'balance':passe?'passe':''}
}
// Find peaks and sustained positions, ignoring cuts, entrances and isolated detections.
export function detect(frames){
 let events=[],hold=[]
 const add=(f,code,point,why)=>events.push({t:f.t,code,x:point.x,y:point.y,why})
 function close(){
  if(hold.length>=3){
   const mid=hold[Math.floor(hold.length/2)],duration=hold.at(-1).t-hold[0].t
   const stable=hold.every(f=>Math.hypot(f.base.x-mid.base.x,f.base.y-mid.base.y)<mid.size*.4)
   if(stable&&duration>=1)add(mid,mid.shape,mid.leg,'약 '+duration.toFixed(1)+'초 유지했습니다. 발꿈치와 수구 기술을 확인하세요.')
   else if(stable&&duration>=.45&&duration<.86&&mid.shape==='balance')add(mid,'brief',mid.leg,'고정 구간이 약 '+duration.toFixed(1)+'초로 보입니다. 1초 유지가 필요합니다.')
  }
  hold=[]
 }
 for(let i=0;i<frames.length;i++){
  const f=frames[i]
  if(!f?.shape||hold.length&&(f.t-hold.at(-1).t>.32||f.shape!==hold[0].shape))close()
  if(!f)continue
  if(f.shape)hold.push(f)
  if(!f.flat||f.wide<145||f.bend<125)continue
  const near=frames.slice(Math.max(0,i-6),i+7).filter(a=>a&&Math.abs(a.t-f.t)<.85&&Math.abs(a.size/f.size-1)<.38&&Math.abs(a.hips.x-f.hips.x)<f.size*2)
  const ground=a=>a.feet>f.feet+f.size*.52&&a.hips.y>f.hips.y+.09*f.size
  if(!near.some(a=>a.t<f.t&&ground(a))||!near.some(a=>a.t>f.t&&ground(a))||near.some(a=>a.flat&&a.wide>f.wide))continue
  if(f.bend<157)add(f,'knee',f.knee,'공중에서 무릎 각도가 약 '+Math.round(f.bend)+'°입니다. 펴는 동작인지 확인하세요.')
  if(f.wide>=169&&f.bend>=160)add(f,'split',f.hips,'도약 시 다리 각도가 약 '+Math.round(f.wide)+'°입니다. 180° 형태와 수구 기술을 확인하세요.')
 }
 close()
 return validEvents(events,Infinity)
}

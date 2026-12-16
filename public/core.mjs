// Values in tenths of a point. The detector and AI choose a rule, never a score.
export const rules={
 torsoSmall:['밸런스','상체 수평 편차',-1,'수평이 필요한 자세에서 상체의 작은 편차가 보입니다.',121],
 torsoLarge:['밸런스','상체 수평 편차',-5,'수평이 필요한 자세에서 상체 편차가 20°를 넘으면 해당 형태의 난도를 인정하기 어렵습니다.',121],
 torsoMedium:['밸런스','상체 수평 편차',-3,'수평이 필요한 자세에서 상체의 중간 편차가 보입니다.',121],
 sideHold:['밸런스','사이드 밸런스 무보조',6,'발꿈치를 들고 손으로 다리를 잡지 않은 채 옆 스플릿과 수평 상체를 유지하며 수구 기술을 수행하는 난도입니다.',89],
 sideHelp:['밸런스','사이드 밸런스 보조',4,'발꿈치를 들고 손으로 다리를 잡은 채 옆 스플릿과 수평 상체를 유지하며 수구 기술을 수행하는 난도입니다.',89],
 elbow:['신체','팔꿈치 굽힘',-1,'곧게 뻗는 동작에서 팔꿈치가 굽은 경우입니다.',121],
 supportKnee:['신체','지지 무릎 굽힘',-1,'지지 다리를 펴는 균형 자세에서 무릎이 굽은 경우입니다.',121],
 horizontal:['밸런스','수평 밸런스',2,'발끝으로 서서 다리를 옆이나 뒤로 수평으로 펴고 수구 기술을 함께 수행하는 자세입니다.',88],
 splitLarge:['점프','스플릿 형태 부족',-5,'스플릿의 각도 편차가 20°를 넘으면 해당 난도는 인정되지 않습니다.',72],
 knee:['신체','무릎 굽힘',-1,'곧게 펴야 하는 다리의 무릎이 굽었습니다.',121],
 foot:['신체','발끝 이완',-1,'발끝이 다리의 연장선을 따라 펴지지 않았습니다.',121],
 splitSmall:['점프','스플릿 각도 부족',-1,'스플릿에서 180°까지 10° 이내로 부족할 때의 감점입니다.',72],
 splitMedium:['점프','스플릿 각도 부족',-3,'스플릿에서 180°까지 11°에서 20° 부족할 때의 감점입니다.',72],
 split:['점프','스플릿 립',3,'공중에서 다리를 180°로 벌리고 수구 기술을 수행하면 인정됩니다.',78],
 landing:['점프','무거운 착지',-1,'착지 충격을 부드럽게 흡수하지 못했습니다.',121],
 balance:['밸런스','사이드 밸런스 다리 잡기',3,'발끝으로 서서 다리를 옆으로 180° 들어 1초 유지하고 수구 기술을 수행하면 인정됩니다.',89],
 passe:['밸런스','파세 밸런스',1,'허벅지를 수평으로 든 파세를 발끝으로 1초 유지하고 수구 기술을 수행하면 인정됩니다.',88],
 brief:['밸런스','유지 시간 부족',-3,'고정이 필요한 균형 자세를 1초 미만 유지한 경우입니다.',121],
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
export const skillNames=['사이드 밸런스','누워엇자','파세 밸런스','파세 피벗','스플릿 립','아라베스크','아티튀드','팡셰','링 밸런스','프런트 밸런스','사이드 스케일','바닥 스플릿','카트휠','팡셰 피벗','포에테 피벗','시저스 립','코사크 점프','링 점프','일루전','데벨로페','샤세']
export const observations={
 named:['신체','동작 기록',0,'동작 이름과 위치만 기록합니다.'],
 lyingCross:['신체','누워엇자 후보',0,'누운 자세에서 다리 위치가 교차하는지 확인하세요.'],
 floorLeg:['신체','누워 다리 들기',0,'누운 자세에서 골반과 다리의 움직임을 확인하세요.'],
 floorSplit:['신체','바닥 스플릿',0,'바닥에 뻗은 양쪽 다리의 선을 확인하세요.'],
 penche:['밸런스','팡셰 후보',0,'상체를 숙이고 뒷다리를 높이 든 자세입니다.'],
 arabesque:['밸런스','아라베스크 후보',0,'상체와 반대 방향으로 뻗은 다리의 높이를 확인하세요.'],
 attitude:['밸런스','아티튀드 후보',0,'뒤로 굽힌 다리와 골반의 높이를 확인하세요.'],
 highSide:['밸런스','사이드 밸런스 후보',0,'지지발과 옆으로 든 다리를 확인하세요.'],
 passeForm:['밸런스','파세 후보',0,'무릎과 지지발을 확인하세요.'],
 cartwheel:['신체','카트휠 후보',0,'손 지지와 다리가 넘어가는 순서를 확인하세요.'],
 splitReview:['점프','스플릿 각도 재확인',0,'허벅지와 발목의 측정값이 달라 원본에서 다리 각도를 확인해야 합니다.'],
 sideReview:['밸런스','사이드 밸런스 후보',0,'다리를 잡았는지, 발꿈치가 들렸는지 확인하세요.'],
 levelReview:['밸런스','수평 다리 확인',0,'다리의 방향과 고정 시간을 확인하세요.'],
 axisReview:['회전','회전축 이동',0,'회전 중 지지발 위치를 확인하세요.'],
 armReview:['신체','팔 선 확인',0,'두 팔의 펴짐을 비교하세요.'],
 hoopTrace:['수구','후프 위치 후보',0,'원형 윤곽이 후프인지 확인하세요.'],
 clubTrace:['수구','곤봉 방향 후보',0,'손목 근처의 방향 변화를 확인하세요.'],
 spread:['신체','다리 벌리기',0,'다리 사이 각도를 확인하세요.'],
 lift:['밸런스','다리 들기',0,'지지 다리와 높이를 확인하세요.'],
 inverted:['신체','거꾸로 선 자세',0,'어깨와 골반의 높이가 바뀝니다.'],
 tilt:['신체','상체 기울이기',0,'상체의 기울기를 확인하세요.'],
 air:['점프','도약 구간',0,'도약 전후 바닥 높이를 확인하세요.'],
 pivot:['회전','몸 방향 전환',0,'어깨 방향이 바뀌었습니다.'],
 reach:['신체','팔 뻗기',0,'손목 위치를 확인하세요.'],
 motion:['움직임','움직임 변화',0,'움직임이 큰 영역입니다.']
}
export function validEvents(list,length,local=false){
 if(!Array.isArray(list))return []
 return list.filter(e=>e&&(Object.hasOwn(rules,e.code)||local&&Object.hasOwn(observations,e.code))&&typeof e.code==='string'&&Number.isFinite(e.t)&&e.t>=0&&e.t<=length&&[e.x,e.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
 .map(({code,t,x,y,why,radius,action,side,metric,skill})=>({code,t,x,y,
  ...(skillNames.includes(skill)?{skill}:{}),
  ...(local&&typeof action==='string'&&action.length<=24?{action}:{}),
  ...(local&&['왼쪽','오른쪽'].includes(side)?{side}:{}),
  ...(local&&typeof metric==='string'&&metric.length<=58?{metric}:{}),...(local&&code==='hoopTrace'&&radius>0&&radius<.5?{radius}:{}),why:typeof why==='string'?why.replace(/[·•]/g,' ').slice(0,92):''})).sort((a,b)=>a.t-b.t)
 .filter((e,i,a)=>!a.slice(0,i).some(f=>f.code===e.code&&e.t-f.t<.75)).slice(0,180)
}
export const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
export const score=n=>(n<0?'−':n>0?'+':'')+(Math.abs(n)/10).toFixed(2)
export function angle(a,b,c){
 const x=Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-b.y,c.x-b.x)
 return Math.acos(Math.cos(x))*180/Math.PI
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function features(p,ratio,t){
 if(!p)return
 const ok=(i,min=.25)=>p[i]?.visibility>=min&&p[i].x>=0&&p[i].x<=1&&p[i].y>=0&&p[i].y<=1
 const q=p.map(v=>v&&({x:v.x*ratio,y:v.y})),mid=i=>{
  if(!ok(i))return ok(i+1)?q[i+1]:null
  if(!ok(i+1))return q[i]
  return {x:(q[i].x+q[i+1].x)/2,y:(q[i].y+q[i+1].y)/2}
 }
 const hips=mid(23),shoulders=mid(11)
 if(!hips||!shoulders)return
 const size=dist(hips,shoulders),body=[11,12,13,14,15,16,23,24,25,26,27,28].filter(i=>ok(i))
 if(size<.018||size>.74||body.length<5||body.filter(i=>ok(i,.4)).length<3)return
 const conf=body.reduce((s,i)=>s+p[i].visibility,0)/12
 const tilt=angle({x:hips.x,y:hips.y-1},hips,shoulders)
 const facing=ok(11,.38)&&ok(12,.38)?(q[12].x-q[11].x)/size:0
 const arms=[15,16].filter(i=>ok(i,.35)&&dist(q[i],shoulders)<size*2.1)
 const wrist=arms.sort((a,b)=>q[a].y-q[b].y)[0]
 const out={t,size,ratio,head:ok(0,.3)?p[0]:null,hips:{x:hips.x/ratio,y:hips.y},shoulders:{x:shoulders.x/ratio,y:shoulders.y},tilt,conf,facing,wrist:p[wrist],reach:wrist?(shoulders.y-q[wrist].y)/size:0}
 if(wrist&&[wrist,wrist-2,wrist-4].every(i=>ok(i,.4))){
  out.elbowAngle=angle(q[wrist-4],q[wrist-2],q[wrist])
  out.wristSide=wrist===15?'왼쪽':'오른쪽'
 }
 if([11,12,13,14,15,16].every(i=>ok(i,.46))){
  const elbow=i=>angle(q[i-2],q[i],q[i+2])
  const left=elbow(13),right=elbow(14),weak=left<right?13:14
  const extended=i=>dist(q[i],q[i+4])>size*.89&&dist(q[i],q[i+4])<size*1.92
  const lateral=Math.abs(q[15].y-q[16].y)<size*.36&&Math.abs(q[15].x-q[16].x)>2.05*size
  const up=Math.max(q[15].y,q[16].y)<shoulders.y-.78*size
  if(extended(11)&&extended(12)&&tilt<28&&(lateral||up)){
   out.arm={point:p[weak],side:weak===13?'왼쪽':'오른쪽',min:Math.min(left,right),max:Math.max(left,right),up}
  }
 }
 const knees=[25,26].filter(i=>ok(i,.32)&&dist(q[i],hips)<size*1.8&&dist(q[i],hips)>size*.22)
 if(!knees.length)return out
 const raisedKnee=knees.sort((a,b)=>q[a].y-q[b].y)[0]
 out.leg=p[raisedKnee];out.height=(hips.y-q[raisedKnee].y)/size
 if(knees.length<2)return out
 out.wide=angle(q[25],hips,q[26])
 out.thighVisible=[23,24,25,26].every(i=>ok(i,.42))
 // Track the vertical split from the femurs even when the top ankle is briefly hidden.
 if(tilt>=58&&tilt<=112&&out.wide>=139&&q[raisedKnee].y<hips.y-.31*size&&q[51-raisedKnee].y>hips.y+.31*size){
  const top=raisedKnee+2,low=55-top
  const foot=ok(low,.3)&&q[low].y>hips.y+size*1.09&&Math.abs(q[low].x-hips.x)<.9*size
  const tip=ok(top,.3)&&q[top].y<hips.y-1.08*size
  const hands=[15,16].filter(i=>ok(i,.29)&&dist(q[i],shoulders)<size*2.35)
  const gap=tip&&hands.length===2?Math.min(...hands.map(i=>dist(q[i],q[top])))/size:null
  out.line={upper:p[raisedKnee],base:foot?p[low]:null,tip,gap,dir:Math.sign(shoulders.x-hips.x)}
 }
 if(![27,28].every(i=>ok(i,.32)&&ok(i-4)&&dist(q[i],q[i-2])<size*1.75&&dist(q[i],q[i-2])>size*.2))return out
 // Separate floor work from standing tilts using ankle depth, torso angle and knee motion.
 if(out.thighVisible&&tilt>62&&tilt<120&&Math.max(q[27].y,q[28].y)<hips.y+.57*size&&
    Math.max(q[25].y,q[26].y)<hips.y+.51*size&&Math.abs(shoulders.x-hips.x)>.79*size){
  const h1=(hips.y-q[27].y)/size,h2=(hips.y-q[28].y)/size
  if(Math.max(h1,h2)>.37&&out.wide<135)out.floor={diff:h1-h2,point:p[h1>h2?27:28],height:Math.max(h1,h2),direction:Math.sign(shoulders.x-hips.x)}
 }
 const low=q[27].y>q[28].y?27:28,high=55-low,leg=i=>angle(q[i-4],q[i-2],q[i])
 const l=leg(low),h=leg(high),weak=l<h?low:high
 const flat=Math.abs(q[27].y-q[28].y)<size*.82
 const standing=tilt<43&&Math.abs(q[low].x-hips.x)<size*.6&&q[low].y>hips.y+size*1.16
 const held=standing&&l>=137
 const raised=held&&out.wide>153&&h>150&&q[high].y<shoulders.y&&arms.some(i=>dist(q[i],q[high])<size*.65)
 const passe=held&&Math.abs(q[high-2].y-hips.y)<.31*size&&h<85&&dist(q[high],q[low-2])<size*.55
 const elevation=Math.atan2(hips.y-q[high].y,Math.abs(q[high].x-hips.x))*180/Math.PI
 const level=held&&tilt<29&&Math.abs(elevation)<17&&Math.abs(q[high-2].y-hips.y)<size*.39&&h>=151&&Math.abs(q[high].x-hips.x)>size*1.17
 const extension=angle(q[27],hips,q[28])
 const reliable=[23,24,25,26,27,28].every(i=>ok(i,.42))
 if(reliable){
  const back=(q[high-2].x-hips.x)*(shoulders.x-hips.x)<0&&Math.abs(q[high-2].x-hips.x)>size*.45
  const planted=q[low].y>hips.y+size*1.12&&Math.abs(q[low].x-hips.x)<size*.75&&l>=140
  const flatSplit=out.wide>=147&&extension>=143&&Math.min(h,l)>140&&Math.max(Math.abs(q[27].y-hips.y),Math.abs(q[28].y-hips.y))<size*.46&&tilt<52
  const rear=planted&&back&&tilt>=20&&tilt<66&&Math.abs(q[high-2].y-hips.y)<.44*size
  if(flatSplit)out.form='floorSplit'
  else if(planted&&tilt>=101&&tilt<=151&&out.wide>142&&h>=142&&q[high].y<hips.y-size*1.12)out.form='penche'
  else if(rear&&h>150&&Math.abs(elevation)<24)out.form='arabesque'
  else if(rear&&h>=55&&h<=132&&q[high].y<q[high-2].y-.26*size)out.form='attitude'
  else if(passe)out.form='passeForm'
  else if(held&&out.wide>131&&h>=140&&q[high].y<shoulders.y+.22*size&&Math.abs(facing)>.29)out.form='highSide'
  if(tilt>123&&out.wide>75&&Math.min(q[27].y,q[28].y)<hips.y-.65*size&&arms.some(i=>q[i].y>shoulders.y+.56*size))out.form='cartwheel'
 }
 return {...out,extension,weak,elevation,supportAngle:l,supportKnee:p[low-2],supportSide:low===27?'왼쪽':'오른쪽',leftBend:leg(27),rightBend:leg(28),feet:q[low].y,flat,bend:Math.min(l,h),knee:p[weak-2],leg:p[high-2],base:p[low],reliable,shape:reliable?(raised?'balance':passe?'passe':level?'horizontal':''):''}
}
const same=(a,b)=>a&&b&&Math.abs(a.size/b.size-1)<.43&&Math.abs(a.hips.x-b.hips.x)*(b.ratio||1)<b.size*2.35&&Math.abs(a.hips.y-b.hips.y)<b.size*1.6
function turns(group){
 let dir=0,count=0,last=-1
 for(const f of group){
  if(!(Math.abs(f.facing)>.32))continue
  const d=Math.sign(f.facing)
  if(dir!==d&&f.t-last>.13){if(dir)count++;dir=d;last=f.t}
 }
 return count
}
export function detect(frames){
 const events=[],candidates=[]
 let hold=[]
 const add=(f,code,point,why,extra={})=>events.push({t:f.t,code,x:point.x,y:point.y,why,...extra})
 const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
 const label={balance:'다리 잡고 균형',passe:'파세 균형',horizontal:'수평 다리 균형'}
 function close(){
  if(hold.length>=3){
   const mid=hold[Math.floor(hold.length/2)],duration=hold.at(-1).t-hold[0].t
   const shift=f=>Math.hypot((f.base.x-mid.base.x)*(mid.ratio||1),f.base.y-mid.base.y)/mid.size
   const stable=hold.filter(f=>shift(f)<.42).length>=hold.length*.84
   const flips=turns(hold),action=label[mid.shape],seconds=duration.toFixed(2)+'초'
   const metric='고정 '+seconds+' / 기준 1초'
   const short=duration>=.42&&duration<.91&&hold.length>=4
   const bent=hold.filter(f=>f.supportAngle<157&&f.supportSide===mid.supportSide)
   const level=mid.shape==='horizontal'
   const certain=!level||hold.filter(f=>Math.abs(f.elevation)<=12&&Math.abs(f.facing)>.32).length>=hold.length*.65
   if(flips>=2&&mid.shape==='passe'&&duration>=.55&&hold.length>=5){
    if(stable)add(mid,'turn',mid.base,'어깨 방향이 두 번 바뀌었습니다. 360° 회전과 발꿈치를 확인하세요.',{action:'파세 피벗'})
    else add(mid,'axisReview',mid.base,'어깨 방향이 바뀌는 동안 지지발 위치도 움직였습니다.',{action:'파세 피벗'})
   }else if(!flips&&stable){
    if(certain&&(duration>=1||short&&duration>=.55&&hold.length>=5&&hold.every(a=>a.reliable))){
     add(mid,mid.shape,mid.leg,seconds+' 고정했습니다. '+(level?'옆이나 뒤로 든 자세인지, ':'')+'발꿈치와 수구 기술을 확인하세요.',{action,metric})
    }else if(level&&duration>=.32)add(mid,'levelReview',mid.leg,'다리와 수평선의 차이 약 '+Math.round(Math.abs(mid.elevation))+'°',{action,metric})
    if(short&&certain)add(mid,'brief',mid.leg,'관찰된 고정 시간은 '+seconds+'입니다. 1초까지 '+(1-duration).toFixed(2)+'초 남았습니다.',{action,metric})
    if(duration>=.42&&bent.length>=3&&bent.length>=hold.length*.56){
     const f=bent[Math.floor(bent.length/2)],n=Math.round(median(bent.map(a=>a.supportAngle)))
     add(f,'supportKnee',f.supportKnee,f.supportSide+' 지지 무릎이 약 '+n+'°로 굽은 상태가 이어졌습니다.',{action,side:f.supportSide,metric:'지지 무릎 '+n+'° / 고정 '+seconds})
    }
   }
  }
  hold=[]
 }
 const seq=frames.filter(Boolean)
 // Avoid interpreting a cartwheel, a kick or a single swapped joint as a held balance.
 let line=[]
 function checkLine(){
  if(line.length<4)return
  const duration=line.at(-1).t-line[0].t
  if(duration<.36)return
  if(line.filter(a=>a.form==='penche').length>=line.length*.55)return
  const mid=line[Math.floor(line.length/2)],feet=line.filter(f=>f.line.base),total=line.length
  const peak=line.filter(f=>f.wide>=160)
  const shape=peak.length>=3?peak:line
  const width=median(shape.map(f=>f.wide)),tilt=median(shape.map(f=>f.tilt))
  const tipCount=line.filter(f=>f.line.tip).length
  const x=median(feet.map(f=>f.line.base.x)),y=median(feet.map(f=>f.line.base.y))
  const fixed=feet.filter(f=>Math.hypot((f.line.base.x-x)*f.ratio,f.line.base.y-y)<mid.size*.48).length
  const held=total>=5&&duration>=.54&&width>=160&&Math.abs(90-tilt)<=20&&fixed>=Math.max(3,total*.55)&&tipCount>=total*.45
  const free=line.filter(f=>f.line.gap!=null&&f.line.gap>.68).length
  const helped=line.filter(f=>f.line.gap!=null&&f.line.gap<.44).length
  const code=held&&free>=Math.max(3,total*.45)&&!helped?'sideHold':held&&helped>=Math.max(3,total*.5)?'sideHelp':'sideReview'
  const metric='다리 '+Math.round(width)+'° / 수평 편차 '+Math.round(Math.abs(90-tilt))+'° / 관찰 '+duration.toFixed(2)+'초'
  const extra={action:'상체 수평 스플릿',metric}
  add(mid,code,mid.line.upper,code==='sideReview'?'상체를 기울인 스플릿입니다. 지지발과 손 위치를 확인하세요.':(code==='sideHelp'?'손이 발목에 가깝습니다. ':'손과 발목이 떨어져 있습니다. ')+'옆으로 든 다리와 발꿈치, 수구 기술을 확인하세요.',extra)
  const dev=Math.round(Math.abs(90-tilt))
  const large=dev>20&&dev<=30&&fixed>=total*.7&&tipCount>=3&&peak.length>=5&&
    peak.filter(f=>Math.abs(f.tilt-90)>20).length>=Math.ceil(peak.length*.6)
  // The two shoulder/hip centres determine trunk deviation independently of wrist occlusion.
  if(duration>=.55&&peak.length>=3&&tipCount>=1&&fixed>=3&&dev>=6&&(dev<=20||large)&&
     peak.filter(f=>Math.abs(f.tilt-tilt)<=5&&Math.abs(f.tilt-90)>=5).length>=Math.ceil(peak.length*.75)){
   add(mid,large?'torsoLarge':dev<=10?'torsoSmall':'torsoMedium',mid.shoulders,'수평 자세라면 화면상 약 '+dev+'° 차이가 납니다. 카메라 기울기를 확인하세요.',{...extra,metric:'상체 수평 편차 '+dev+'° / 다리 '+Math.round(width)+'°'})
  }
  if(held&&duration<.88&&line[0].t>.25&&seq.at(-1).t-line.at(-1).t>.25&&total>=5&&line.every(f=>f.conf>.43)){
   const edges=seq.filter(f=>Math.min(Math.abs(f.t-line[0].t),Math.abs(f.t-line.at(-1).t))<.2&&f.wide<139)
   if(edges.some(f=>f.t<line[0].t)&&edges.some(f=>f.t>line.at(-1).t))add(mid,'brief',mid.shoulders,'상체와 다리가 함께 고정된 구간은 '+duration.toFixed(2)+'초입니다.',extra)
  }
 }
 for(const f of seq){
  if(!f.line)continue
  const last=line.at(-1)
  if(last&&(f.t-last.t>.31||!same(f,last)||last.line.dir!==f.line.dir)){
   checkLine();line=[]
  }
  line.push(f)
 }
 checkLine()
 for(let i=0;i<seq.length;i++){
  const f=seq[i]
  if(hold.length&&(f.t-hold.at(-1).t>.31||f.shape&&f.shape!==hold[0].shape||!same(f,hold.at(-1))||f.shape&&f.supportSide!==hold[0].supportSide))close()
  if(f.shape)hold.push(f)
  const near=seq.slice(Math.max(0,i-18),i+19).filter(a=>Math.abs(a.t-f.t)<.82&&same(a,f))
  const ground=a=>a.feet>f.feet+f.size*.52&&a.hips.y>f.hips.y+.09*f.size
  const jump=f.flat&&f.reliable!==false&&near.some(a=>a.t<f.t&&ground(a))&&near.some(a=>a.t>f.t&&ground(a))&&!(f.tilt>65)
  const spread=a=>Math.min(a.wide,a.extension+12)
  const flight=near.filter(a=>a.flat&&a.reliable!==false&&a.bend>=125&&Math.abs(a.t-f.t)<.29&&!(a.tilt>65))
  if(jump&&f.wide>=145&&f.bend>=125&&!flight.some(a=>spread(a)>spread(f))){
   const adjacent=flight.filter(a=>a!==f&&Math.abs(f.t-a.t)<.16&&a.wide>=128)
   const bent=adjacent.some(a=>(f.weak===27?a.leftBend:a.rightBend)<160)
   const side=f.weak===27?'왼쪽':'오른쪽',action='스플릿 도약'
   if(f.bend<157&&bent)add(f,'knee',f.knee,'공중에서 '+side+' 무릎 각도가 약 '+Math.round(f.bend)+'°입니다.',{action,side,metric:'무릎 '+Math.round(f.bend)+'°'})
   const angle=Math.round(f.wide)
   const confirmed=adjacent.some(a=>a.wide>=145&&a.bend>=137)&&f.extension>=143
   if(confirmed&&angle<160&&angle>=145&&f.bend>=158&&Math.abs(f.wide-f.extension)<10&&adjacent.some(a=>a.bend>=150&&Math.abs(a.wide-f.wide)<9)){
    add(f,'splitLarge',f.leg,'스플릿을 시도했다면 다리 각도 약 '+angle+'°로 인정 범위를 벗어납니다.',{action,metric:'다리 '+angle+'° / 기준 180°'})
   }
   if(confirmed&&angle>=160&&f.bend>=145){
    add(f,'split',f.hips,'공중에서 다리 각도 약 '+angle+'°입니다. 수구 기술을 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
    const consistent=adjacent.filter(a=>a.wide>=145&&a.bend>=137&&a.wide<=f.wide+6)
    // With a foreshortened shin, require independent thigh measurements on both sides of the peak.
    const repeated=consistent.filter(a=>Math.abs(a.wide-f.wide)<18&&a.bend>=150)
    const thighs=near.filter(a=>a.thighVisible&&Math.abs(f.t-a.t)<.112&&a!==f&&a.tilt<45&&a.wide>=150&&a.wide<=175&&Math.abs(a.wide-f.wide)<18)
    const bracket=series=>series.some(a=>a.t<f.t)&&series.some(a=>a.t>f.t)
    const covered=bracket(repeated)||thighs.length>=3&&bracket(thighs)&&!near.some(a=>Math.abs(a.t-f.t)<.112&&a.thighVisible&&a.wide>175)
    if(angle<=175&&(consistent.length&&Math.abs(f.wide-f.extension)<=15||covered)){
     add(f,angle>=170?'splitSmall':'splitMedium',f.leg,'화면에서 180°보다 약 '+(180-angle)+'° 부족합니다. 촬영 각도를 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
    }else if(angle<=175){
     add(f,'splitReview',f.leg,'허벅지 각도 약 '+angle+'°입니다. 발목과 허벅지의 측정 차이를 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
    }
   }
  }
  if(!f.shoulders||near.length<3)continue
  const peers=near.filter(a=>Math.abs(f.t-a.t)<.33&&a!==f)
  if(f.arm&&f.arm.min>=125&&f.arm.min<153&&f.arm.max>164){
   const corroborated=peers.filter(a=>a.arm&&a.arm.side===f.arm.side&&a.arm.up===f.arm.up&&a.arm.min>=120&&a.arm.min<157&&a.arm.max>158)
   if(corroborated.length>=2&&corroborated.some(a=>a.t<f.t)&&corroborated.some(a=>a.t>f.t)&&!corroborated.some(a=>a.arm.min<f.arm.min)){
    const penalty=corroborated.length>=3&&f.arm.min<149&&f.conf>.52
    const why=f.arm.side+' 팔꿈치 '+Math.round(f.arm.min)+'°, 반대쪽 '+Math.round(f.arm.max)+'°입니다. 양팔을 펴는 안무인지 확인하세요.'
    if(!events.some(e=>['elbow','armReview'].includes(e.code)&&Math.abs(e.t-f.t)<1.6))
     add(f,penalty?'elbow':'armReview',f.arm.point,why,{side:f.arm.side,action:'팔 뻗기',metric:'팔꿈치 '+Math.round(f.arm.min)+'° / '+Math.round(f.arm.max)+'°'})
   }
  }
  const offer=(code,p,weight,why)=>{
   const metric=['spread','air','floorSplit','penche','highSide','cartwheel','lyingCross','floorLeg'].includes(code)?'다리 '+Math.round(f.wide)+'°':
    ['tilt','inverted'].includes(code)?'상체 기울기 '+Math.round(f.tilt)+'°':
    code==='attitude'||code==='passeForm'?'든 무릎 '+Math.round(f.supportSide==='왼쪽'?f.rightBend:f.leftBend)+'°':
    code==='arabesque'?'다리와 수평선 차이 '+Math.round(Math.abs(f.elevation))+'°':
    code==='reach'&&Number.isFinite(f.elbowAngle)?f.wristSide+' 팔꿈치 '+Math.round(f.elbowAngle)+'°':
    code==='pivot'?'어깨 방향 전환 '+turns(near)+'회':
    code==='lift'&&Number.isFinite(f.elevation)?'다리와 수평선 차이 '+Math.round(Math.abs(f.elevation))+'°':''
   candidates.push({code,t:f.t,x:p.x,y:p.y,weight:weight+f.conf*.6,why,metric})
  }
  if(f.floor){
   const floor=near.filter(a=>a.floor&&a.floor.direction===f.floor.direction&&Math.abs(a.t-f.t)<.62)
   const swing=sign=>floor.filter(a=>sign*a.floor.diff>.24)
   const left=swing(1),right=swing(-1)
   const crossed=left.length>=2&&right.length>=2&&floor.some(a=>Math.abs(a.floor.diff)<.38)&&
    Math.max(...floor.map(a=>a.wide))>22
   if(floor.length>=3&&floor.at(-1).t-floor[0].t>=.2){
    const code=crossed?'lyingCross':'floorLeg'
    offer(code,f.floor.point,(crossed?11:8)+Math.min(2,f.floor.height)*.2,crossed?'누운 자세에서 양발 높이가 바뀌었습니다. 동작명을 확인하세요.':'상체를 눕힌 채 다리를 들어 올렸습니다.')
   }
  }
  if(f.form){
   const matches=near.filter(a=>a.form===f.form&&Math.abs(a.t-f.t)<.42&&
     (f.form==='cartwheel'||f.form==='floorSplit'&&Math.hypot((a.hips.x-f.hips.x)*f.ratio,a.hips.y-f.hips.y)<.34*f.size||f.form!=='floorSplit'&&(a.supportSide===f.supportSide&&Math.hypot((a.base.x-f.base.x)*f.ratio,a.base.y-f.base.y)<.53*f.size)))
   const span=matches.at(-1)?.t-matches[0]?.t
   if(f.form==='cartwheel'&&matches.length>=2&&near.some(a=>a.t<f.t&&a.tilt<100)&&near.some(a=>a.t>f.t&&a.tilt<100))
    offer(f.form,f.hips,9,'손을 짚은 채 다리가 머리 위로 넘어갔는지 확인하세요.')
   else if(f.form!=='cartwheel'&&matches.length>=3&&span>=(f.form==='floorSplit'?.4:.21)&&!(f.form==='floorSplit'&&jump)){
    offer(f.form,f.form==='floorSplit'?f.hips:f.leg,8+span,observations[f.form][3])
   }
  }
  if(f.tilt>123&&peers.some(a=>a.tilt>100))offer('inverted',f.hips,6+f.tilt/180,'골반이 어깨보다 높아졌습니다.')
  else if(jump&&f.wide>60&&f.bend>105&&peers.some(a=>a.wide>45))offer('air',f.hips,5+f.wide/180,'두 발이 올라갔다가 내려왔습니다. 다리 각도 약 '+Math.round(f.wide)+'°')
  else if(f.wide>94&&peers.some(a=>a.wide>64))offer('spread',f.leg,4+f.wide/100,'허벅지 사이 각도 약 '+Math.round(f.wide)+'°')
  else if(f.tilt>58&&peers.some(a=>a.tilt>44))offer('tilt',f.shoulders,3+f.tilt/120,'상체 기울기 약 '+Math.round(f.tilt)+'°')
  else if(f.height>-.14&&peers.some(a=>a.height>-.3))offer('lift',f.leg,3+f.height,'무릎이 골반 높이까지 올라왔습니다.')
  else if(Math.abs(f.facing)>.4&&peers.filter(a=>a.facing*f.facing>.1).length&&near.filter(a=>a.t<f.t&&a.facing*f.facing<-.16).length>=2)offer('pivot',f.shoulders,2+Math.abs(f.facing),'왼쪽과 오른쪽 어깨의 위치가 바뀌었습니다.')
  else if(f.reach>.72&&peers.some(a=>a.reach>.52)&&near.some(a=>a.wrist&&a.reach<.38))offer('reach',f.wrist,1+f.reach,'손목이 어깨 위로 올라왔습니다.')
 }
 close()
 for(const c of candidates.sort((a,b)=>b.weight-a.weight)){
  if(!events.some(a=>Math.abs(a.t-c.t)<(a.code===c.code?2.3:1.05)))events.push(c)
 }
 return validEvents(events,Infinity,true)
}

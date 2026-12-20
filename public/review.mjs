import {rules,observations,score,clock,reconcile,sceneGroups} from './core.mjs?v=261220e'

const recover=[['drop0','제자리 회수'],['drop1','1~2걸음'],['drop2','3걸음 이상']]
const backChoices=[['backHeld','뒤 보조'],['backFree','뒤 무보조'],['ringFree','링 무보조']]
export const confirmations={
 jumpReview:[['split','스플릿 립'],['knee','무릎 굽힘'],['landing','무거운 착지']],
 flightReview:[['daThrow','높은 던지기'],['daCatch','높은 던지기 후 받기'],['daSmall','작은 던지기'],['risk','비행 중 2회전'],['catch1','받기 위치 조정'],['catchHelp','불안정한 받기']],
 dropFinalReview:[['dropEnd','끝까지 미회수'],...recover,['dropOut','장외 놓침'],['catchHelp','불안정한 받기'],['catchBody','몸에 닿음']],
 dropPath:[...recover,['dropEnd','종료 시 미회수'],['dropOut','장외 놓침']],
 dropLoose:[...recover,['dropEnd','종료 시 미회수'],['dropOut','장외 놓침'],['daFloorRoll','구르기 기준 2개 충족']],
 rhythmReview:[['rhythm','강세 불일치']],
 kneeReview:[['supportKnee','지지 무릎 굽힘']],
 coilReview:[['daSpiral','나선과 기준 충족'],['daSnake','물결과 기준 충족'],['ribbon','무늬 불균형']],
 rimReview:[['daHoop','통과와 기준 충족'],['daRoll','큰 구르기와 기준 충족']],
 ballArcReview:[['daSmall','같은 순간에 두 기준 충족']],
 bounceReview:[['daBounce','두 기준 확인']],
 hoopAxisReview:[['daAxis','손 분리와 축 회전 확인']],
 floorRollReview:[['daFloorRoll','기준 2개 충족']],
 dropReview:recover,
 inclineTurn:[['splitPivotHeld','스플릿 보조 1회전'],['splitPivotFree','스플릿 무보조 1회전']],
 inclineReview:[['frontFree','앞 무보조'],['frontHeld','앞 보조'],['sideHold','옆 무보조'],['sideHelp','옆 보조'],...backChoices],
 splitSpin:[['splitPivotHeld','다리 잡고 1회전'],['splitPivotFree','무보조 1회전']],
 handReview:[['support','손 지지'],['fall','넘어짐']],
 pencheSpin:[['pencheTurn','무보조 1회전']],
 fouetteSpin:[['fouettePair','수평 포에테 2회']],
 passReview:[['daHoop','통과 난도'],['hoopFoot','발 걸림']],
 circleReview:[['daClub','작은 원'],['daMill','풍차'],['clubsMill','손목 간격 오류']],
 flowReview:[['connection','연결 단절']],
 highSide:[['balance','다리 잡기'],['uprightFree','다리를 잡지 않음']],
 passeForm:[['passe','파세 유지']],
 arabesque:[['horizontal','뒤로 수평 유지']],
 splitReview:[['splitSmall','10° 이내 부족'],['splitMedium','11~20° 부족']],
 sideReview:[['sideHelp','다리를 잡음'],['sideHold','잡지 않음'],...backChoices],
 levelReview:[['horizontal','옆이나 뒤로 수평 유지'],['forwardBent','앞다리 굽힘'],['forwardStraight','앞다리 폄']],
 axisReview:[['slide','미끄러짐']],
 armReview:[['elbow','팔꿈치 굽힘']]
}
// A single partition serves the board, timeline, review tab and coaching.
// Traces still live in the measurement export but cannot prompt a decision.
export function sceneLists(events,card,canReview){
 const scored=[],pending=[],observed=[]
 for(const e of events){
  if(e.t<card.from||e.t>card.to)continue
  if(card.taken.has(e)){scored.push(e);continue}
  if(card.unresolved?.has(e)){pending.push(e);continue}
  if(card.skipped.has(e)){observed.push(e);continue}
  if(e.manual){observed.push(e);continue}
  if(e.code==='hoopTrace'||e.code==='clubTrace')continue
  // Older device analyses saved an outline plus one joint overlap with
  // no time span. A video-model observation can instead have written evidence.
  if(e.code==='passReview'&&!(e.end-e.start>=.23)&&(e.radius||!e.why))continue
  if(e.code==='sideReview'&&events.some(a=>a.code==='torsoLarge'&&a.t===e.t))continue
  if(['pencheSpin','splitSpin','inclineTurn'].includes(e.code)&&events.some(a=>
   ['support','fall'].includes(a.code)&&card.taken.has(a)&&a.t>=e.start&&a.t<=e.end)){observed.push(e);continue}
  if(canReview(e))pending.push(e)
  else observed.push(e)
 }
 return {scored,pending,observed}
}
const coaching={
 forwardBent:['지지발과 무릎','앞다리 굽힌 밸런스','허벅지가 수평에 가깝게 고정되어 있는 동안 다리 밑에서 수구가 옮겨졌는지 확인하세요.'],
 forwardStraight:['지지발과 무릎','앞다리 편 밸런스','무릎을 편 채 지지발이 고정된 시간과 수구 기술이 겹치는지 확인하세요.'],
 daShin:['다리와 곤봉','다리 주위 자유 회전','다리 밑 손이 곤봉을 놓은 뒤 축이 한 바퀴 돌아와 다시 잡혔는지 확인하세요.'],
 jumpReview:['골반과 다리','도약 후보','두 발이 바닥을 떠난 순간과 정점의 무릎, 다리 벌림을 확인하세요.'],
 hoopAxisReview:['손과 후프','몸 위 후프 회전','손을 떼고 바닥 자세에서 몸 위 후프가 한 바퀴 이상 도는지 확인하세요.'],
 flightReview:['손목과 수구','던지기와 받기','손에서 놓은 순간부터 받기까지 높이, 이동 걸음과 두 가지 난도 기준을 확인하세요.'],
 backHeld:['몸통과 중심','백 스플릿 밸런스','다리를 뒤로 잡고 상체가 수평일 때 지지발을 고정하세요.'],
 backFree:['몸통과 중심','백 스플릿 밸런스','손으로 잡지 않고 뒷다리를 높인 동안 골반과 어깨를 안정시키세요.'],
 ringFree:['몸통과 중심','링 밸런스','지지 무릎을 펴고 뒷다리의 링 모양과 상체 수평을 유지하세요.'],
 uprightFree:['골반과 다리','직립 스플릿 밸런스','상체를 세우고 다리를 잡지 않은 채 높이와 균형을 유지하세요.'],
 bounceReview:['볼과 손','바운드 확인','볼이 매트에서 올라오는 높이와 조작하는 팔의 위치를 함께 보세요.'],
 rhythmReview:['전신','음악 강세 확인','음악을 들으며 동작의 정점과 박자를 비교하세요. 의도적인 엇박일 수 있습니다.'],
 pivotSmall:['골반과 다리','스플릿 회전','회전축을 유지하면서 처음과 마지막 다리 벌림을 비교하세요.'],
 pivotMedium:['골반과 다리','스플릿 회전','회전 전부터 지지 다리와 든 다리를 펴고 높이를 유지하세요.'],
 legLow:['골반과 다리','포에테 피벗','첫 회전 이후에도 다리를 펼 때마다 발목을 골반 높이까지 올리세요.'],
 fouetteOpen:['골반과 다리','포에테 피벗','다리를 여는 순간마다 발목이 골반 높이에 오는지 확인하세요.'],
 fouettePasse:['골반과 다리','파세 포에테 피벗','회전 중 파세를 유지하고 다리를 여는 순간 무릎과 발끝을 펴세요.'],
 legLarge:['골반과 다리','포에테 피벗','지지발을 딛는 순간 다리를 수평까지 펴고 다음 회전에서 같은 높이를 유지하세요.'],
 legLower:['골반과 다리','포에테 피벗','지지발을 딛고 다시 돌 때 골반이 기울거나 든 다리가 내려가는지 확인하세요.'],
 inclineTurn:['골반과 다리','다리를 든 회전','자세를 갖춘 순간부터 다리가 내려가기 전까지 지지발을 중심으로 몇 바퀴를 마쳤는지 확인하세요.'],
 inclineReview:['골반과 다리','수평 스플릿 후보','다리 방향과 손의 보조 여부, 상체 수평과 지지발을 확인하세요.'],
 frontFree:['몸통과 중심','프런트 밸런스','다리를 앞으로 들어 발끝과 골반, 지지발의 선을 유지하세요.'],
 frontHeld:['몸통과 중심','프런트 밸런스','다리를 잡을 때 상체가 따라 올라가지 않는지 확인하세요.'],
 leapArch:['등과 허리','스플릿 도약','도약 정점에서 다리 벌림과 상체를 젖히는 시점이 일치하는지 확인하세요.'],
 splitSpin:['골반과 다리','스플릿 피벗 후보','다리를 높이 든 순간부터 한 바퀴를 마칠 때까지 지지발과 무릎을 확인하세요.'],
 splitPivotFree:['골반과 다리','스플릿 피벗','손을 쓰지 않고 다리 각도를 유지하며 회전을 마치는지 확인하세요.'],
 splitPivotHeld:['골반과 다리','스플릿 피벗','다리를 잡은 팔이 회전 중에 몸을 옆으로 끌어당기는지 확인하세요.'],
 pencheSpin:['몸통과 중심','팡셰 피벗 후보','상체가 수평 아래로 내려갈 때 지지발이 밀리거나 뒷다리가 낮아지는지 확인하세요.'],
 pencheTurn:['몸통과 중심','팡셰 피벗','첫 회전과 마지막 회전에서 뒷다리 높이와 지지발 위치를 비교하세요.'],
 fouetteSpin:['발목과 발끝','포에테 피벗 후보','발꿈치를 딛고 다시 올라설 때마다 뻗은 다리가 같은 높이로 돌아오는지 확인하세요.'],
 fouettePair:['발목과 발끝','포에테 피벗','지지발을 딛는 위치와 다리를 펴는 타이밍을 첫 회전과 비교하세요.'],
 flowReview:['전신','동작 연결','준비 동작이 길어지는지 음악의 강세와 비교하세요.'],
 floorUse:['전신','경기장 활용','매트 중앙과 네 모서리 쪽을 지나도록 동선을 고르게 나눠 보세요.'],
 ballLift:['수구','볼 받치고 들어 올리기','지지발을 고정하고 볼을 놓치지 않도록 손으로 부드럽게 이어 받으세요.'],
 danceMissing:['전신','댄스 스텝','발을 바꿔가며 이동하는 스텝을 두 종류 이상 섞어 8초씩 두 구간을 구성해 보세요.'],
 dynamicMissing:['전신','강약 변화와 효과','음악의 강약이 바뀌는 지점에 동작 크기와 속도를 함께 바꿔 보세요.'],
 introLong:['전신','시작 자세','음악이 시작되면 4초가 지나기 전에 첫 동작을 시작해 보세요.'],
 continuity:['전신','연기 흐름','수구를 회수한 뒤 음악에 맞춰 이어갈 동작을 미리 정해 두세요.'],
 connection:['전신','동작 연결','앞 동작의 마무리가 다음 동작의 준비로 이어지도록 연결해 보세요.'],
 rhythm:['전신','음악과 동작','강박과 도약 정점이나 수구를 받는 시점을 비교하세요.'],
 lineOut:['발목과 발끝','경계선 이탈','마지막 스텝과 수구가 바닥에 닿는 지점을 확인하세요.'],
 named:['전신','동작 기록','자세가 완성되는 순간과 수구를 다루는 시점을 비교하세요.'],
 lyingCross:['골반과 다리','누워엇자 후보','양발의 높이가 바뀔 때 무릎과 발끝까지 선이 이어지는지 확인하세요.'],
 floorLeg:['골반과 다리','누워 다리 들기','다리를 올리고 내릴 때 골반이 한쪽으로 쏠리는지 확인하세요.'],
 floorSplit:['골반과 다리','바닥 스플릿','골반과 양 무릎 방향을 비교하고 양쪽 발끝까지 선을 이어 보세요.'],
 penche:['몸통과 중심','팡셰 후보','상체를 숙일 때 지지 무릎이 접히거나 골반이 옆으로 열리는지 확인하세요.'],
 arabesque:['골반과 다리','아라베스크 후보','뒷다리를 뻗으며 무릎과 발목의 높이를 나란히 맞춰 보세요.'],
 attitude:['골반과 다리','아티튀드 후보','뒤로 든 무릎이 내려가지 않도록 골반과 무릎 높이를 비교하세요.'],
 highSide:['골반과 다리','사이드 밸런스 후보','다리를 옆으로 든 뒤 지지 무릎을 펴고 골반의 흔들림을 확인하세요.'],
 passeForm:['무릎','파세 후보','든 발을 지지 무릎 가까이 두고 허벅지가 수평인지 확인하세요.'],
 cartwheel:['어깨와 팔','카트휠 후보','두 손을 짚고 떼는 순서와 다리가 머리 위로 넘어가는 선을 확인하세요.'],
 torsoSmall:['몸통과 중심','상체 수평 스플릿','다리를 가장 높이 들었을 때 어깨가 골반보다 높거나 낮은지 옆에서 확인하세요.'],
 torsoLarge:['몸통과 중심','상체 수평 스플릿','촬영 각도를 먼저 확인하세요. 수평이 목표라면 다리를 든 동안 어깨와 골반 높이를 맞춰 보세요.'],
 torsoMedium:['몸통과 중심','상체 수평 스플릿','다리를 올리며 어깨와 골반의 높이를 맞춘 뒤, 그 선을 유지하며 수구를 움직여 보세요.'],
 balanceSmall:['골반과 다리','사이드 밸런스','고정한 순간에 골반과 두 무릎이 한 선에 있는지 확인하세요.'],
 balanceMedium:['골반과 다리','사이드 밸런스','다리를 올릴 때와 고정할 때의 각도를 비교하고 지지 다리의 무릎을 확인하세요.'],
 sideHold:['몸통과 중심','상체 수평 스플릿','다리를 잡지 않고 유지한 동안 어깨와 골반이 수평을 이루는지 확인하세요.'],
 sideHelp:['몸통과 중심','상체 수평 스플릿','다리를 잡은 뒤 어깨와 골반의 높이를 맞추고 수구 동작 중에도 지지발을 고정하세요.'],
 sideReview:['몸통과 중심','상체 수평 스플릿','다리를 옆으로 들고 상체가 수평이 된 시점부터 1초간 유지했는지 확인하세요.'],
 knee:['무릎','스플릿 도약','도약 정점에서 허벅지부터 발목까지 한 선이 되는지 옆에서 확인하세요.'],
 supportKnee:['무릎','균형 잡기','다리를 들기 전에 지지발 위에 골반을 두고, 고정하는 동안 무릎 각도를 유지하세요.'],
 elbow:['팔꿈치','팔 뻗기','양팔을 펴는 안무라면 팔꿈치가 손목보다 먼저 접히지 않게 끝까지 뻗어 보세요.'],
 shoulderLevel:['어깨와 팔','직립 균형','다리를 들어 올릴 때 어깨가 한쪽으로 올라가지 않게 골반선과 나란히 맞춰 보세요.'],
 armReview:['팔꿈치','팔 뻗기','같은 높이로 뻗는 안무인지 확인하고, 양쪽 팔꿈치가 펴지는 시점을 맞춰 보세요.'],
 foot:['발목과 발끝','발끝 처리','다리를 뻗을 때 발목부터 발끝까지 이어지는 선을 확인하세요.'],
 landing:['발목과 발끝','착지','착지할 때 발끝에서 발바닥으로 무게를 옮기며 무릎을 부드럽게 굽혀 보세요.'],
 balance:['골반과 다리','다리 잡고 균형','다리를 잡은 뒤 상체와 골반이 멈춘 시점부터 한 박자 더 유지하세요.'],
 horizontal:['골반과 다리','수평 다리 균형','올린 다리의 무릎과 발목을 골반 높이에 맞추고 수구 동작 중에도 유지하세요.'],
 levelReview:['골반과 다리','수평 다리 균형','발목이 골반 높이에 온 뒤 상체가 흔들리지 않는지 확인하세요.'],
 passe:['골반과 다리','파세 균형','든 무릎을 골반 높이로 맞춘 뒤 지지발과 상체가 함께 멈추는지 확인하세요.'],
 brief:['몸통과 중심','균형 잡기','준비 동작을 빼고 자세가 완성된 순간부터 1초를 센 뒤 다음 동작으로 넘어가세요.'],
 sway:['몸통과 중심','균형 회복','지지발 위로 중심을 옮긴 다음 팔과 다리를 펼쳐 보세요.'],
 step:['발목과 발끝','균형 회복','이동을 마치고 지지발이 안정된 다음 수구 동작을 시작해 보세요.'],
 handReview:['손목과 손','회전 중 손 짚기','안무에 포함된 손 짚기와 균형을 잃어 체중을 실은 경우를 구분하세요.'],
 support:['손목과 손','균형 회복','손을 짚기 직전에 중심이 지지발 밖으로 벗어나는지 확인하세요. 안무에 포함된 접촉이면 이 감점을 지우세요.'],
 fall:['몸통과 중심','균형 회복','넘어지기 직전 지지발 위치와 몸통의 이동 방향을 비교하세요.'],
 turn:['발목과 발끝','파세 피벗','회전 시작과 끝에서 지지발 위치와 발꿈치 높이를 비교하세요.'],
 heel:['발목과 발끝','피벗','회전이 끝나기 전에 발꿈치가 먼저 내려가는지 확인하세요.'],
 slide:['발목과 발끝','피벗','바닥의 한 점을 기준으로 회전 전후 지지발이 움직인 거리를 확인하세요.'],
 axisReview:['발목과 발끝','파세 피벗','카메라 이동을 제외하고 지지발이 바닥의 같은 지점에 남는지 확인하세요.'],
 risk:['몸통과 중심','던지기와 회전','수구가 손을 떠난 순간부터 다시 잡기까지 완성한 회전 수를 세어 보세요.'],
 spread:['골반과 다리','다리 벌리기','최대 각도에서 양쪽 다리가 함께 펴지는지 확인하세요.'],
 lift:['골반과 다리','다리 들기','무릎을 들 때 반대쪽 골반이 따라 올라가는지 확인하세요.'],
 tilt:['몸통과 중심','상체 기울이기','기울이기 전후에 골반이 옆으로 밀리거나 중심이 급히 바뀌는지 확인하세요.'],
 inverted:['어깨와 팔','거꾸로 선 자세','어깨와 골반이 지지점 위를 지날 때 팔의 선이 유지되는지 확인하세요.'],
 air:['골반과 다리','도약','가장 높이 뜬 순간에 다리 모양이 완성되는지 확인하세요.'],
 pivot:['어깨와 팔','방향 전환','어깨와 골반이 같은 시점에 방향을 바꾸는지 확인하세요.'],
 reach:['어깨와 팔','팔 뻗기','손목을 올릴 때 어깨가 귀 쪽으로 따라 올라가는지 확인하세요.'],
 motion:['전신','장면 확인','선수가 화면 중앙에 크게 보이는 구간에서 정밀 분석을 시도하세요.']
}
const apparatus={
 hoop:'후프 테두리의 기울기와 손목이 움직이는 방향을 비교하세요.',
 ball:'공이 손을 떠나고 다시 닿는 순간까지 손바닥과 공의 간격을 확인하세요.',
 club:'양손의 높이와 두 곤봉이 방향을 바꾸는 시점을 비교하세요.',
 ribbon:'손목의 움직임을 일정하게 유지하고 리본 끝까지 무늬가 이어지는지 확인하세요.',
 catch:'던진 직후의 위치와 받는 위치를 비교하고 추가로 움직인 걸음을 세어 보세요.',
 drop:'수구가 손에서 벗어난 순간부터 회수까지 이동한 걸음을 확인하세요.'
}
const aliases=new Map([['상체 수평 스플릿','사이드 밸런스'],['다리 잡고 균형','사이드 밸런스'],['사이드 발란스','사이드 밸런스'],['사이드발란스','사이드 밸런스'],['파세 균형','파세 밸런스'],['수평 다리 균형','수평 밸런스'],['스플릿 도약','스플릿 립']])
export function normalizeName(s){return aliases.get(s)||s}
export function feedback(e){
 const {code}=e,rule=rules[code]||observations[code]
 let [part,action,tip]=coaching[code]||[]
 if(code==='stag'||e.action==='사슴 도약'){
  part='골반과 다리';action='사슴 도약'
  tip='앞발을 허벅지 가까이 접고 도약 정점에서 뒷다리를 길게 펴세요.'
 }else if(['split','splitReview','splitSmall','splitMedium','splitLarge'].includes(code)){
  part='골반과 다리';action='스플릿 도약'
  tip=code==='splitReview'?'정점 앞뒤의 다리 각도를 비교하고 양 무릎과 발목이 모두 보이는 장면에서 확인하세요.':code==='split'?'정점에서 양쪽 무릎을 편 채 수구 기술까지 함께 완성했는지 확인하세요.':
   '도약 정점에서 앞다리와 뒷다리가 동시에 가장 멀리 뻗도록 타이밍을 맞춰 보세요.'
 }else if(rule[0]==='수구'&&(code.startsWith('da')||['passReview','circleReview','floorRollReview'].includes(code))){
  part='손목과 수구';action=rule[1];tip=code==='passReview'?'후프 안으로 두 신체 부분이 지나가는지, 발이 테두리에 걸리는지 확인하세요.':code==='circleReview'?'두 손목의 간격과 원의 크기, 교차 시점을 비교하세요.':rule[3]
 }else if(rule[0]==='수구'&&code!=='flightReview'){
  part='손목과 수구'
  const key=Object.keys(apparatus).find(k=>code.startsWith(k))||'ribbon'
  action=({hoop:'후프 조작',club:'곤봉 조작',ball:'볼 조작',ribbon:'리본 조작',catch:'수구 받기',drop:'수구 회수'})[key]
  tip=apparatus[key]
  if(code==='ballHands')tip='시야 안에서 받는 볼은 한 손으로 속도를 흡수하고 반대 손이 닿는 시점을 확인하세요.'
  if(code==='ballGrip')tip='손목을 조절해 손바닥 위에서 볼을 받치고 아래팔과 볼 사이에 간격을 유지하세요.'
  if(code==='daRoll')tip='한 신체 부위에서 다음 부위로 넘어갈 때 공이 튀거나 멈추지 않도록 연결하세요.'
 }
 if(['dropFinalReview','dropEnd','dropLoose'].includes(code)){
  action=code==='dropLoose'?'후프 이탈 확인':'마지막 수구 처리'
  tip='수구가 바닥에 닿는 순간과 회수 여부를 확인하세요. 의도한 연출이나 즉시 제어한 받기는 놓침에서 제외합니다.'
 }
 if(code==='lineOut'&&e.lineSubject){
  part=e.lineSubject==='gear'?'수구':e.action?.startsWith('손')?'손목과 손':'발목과 발끝'
  tip=e.lineSubject==='gear'?'던지기 방향을 매트 안쪽으로 맞추고 받는 지점을 앞당겨 보세요.':'경계선에 도달하기 전 마지막 이동 폭을 줄여 보세요.'
 }
 if(code==='rhythm'&&e.action){
  const label=e.action
  part=/후프|곤봉|볼 /.test(label)?'손목과 수구':/팔/.test(label)?'어깨와 팔':
   /다리|무릎/.test(label)?'골반과 다리':/상체/.test(label)?'몸통과 중심':'전신'
  const direction=e.metric?.endsWith('늦음')?'앞당겨':e.metric?.endsWith('빠름')?'늦춰':'맞춰'
  tip='음악의 강세를 들으며 '+label+' 시점을 조금 '+direction+' 보세요. 의도한 엇박이면 유지하세요.'
  if(label==='음악 강세')tip='이동 중 강박에 맞춰 팔이나 수구가 방향을 바꾸는 시점을 확인하세요.'
 }
 if(code==='balance'&&e.flatFoot)tip='지지발 뒤꿈치가 바닥에 닿았습니다. 발끝 지지와 발바닥 지지는 난도 값이 다릅니다.'
 if(code==='passeLow'||code==='passeLower'){
  part='골반과 다리'
  action='파세 밸런스'
  tip='골반을 수평으로 두고 든 무릎이 골반 높이에 왔을 때 자세를 고정하세요.'
 }
 if(code==='dropEnd')tip='마지막 자세에서 수구가 멈출 때까지 손이나 몸으로 제어하세요.'
 if(code==='sideReview'&&!e.skill)action='사이드 밸런스 후보'
 if(e.skill&&rule[2]===0){
  const match=Object.values(coaching).find(a=>normalizeName(a[1]).replace(/ 후보$/,'')===e.skill)
  if(match)[part,,tip]=match
  else if(e.skill!==normalizeName(action))tip=coaching.named[2]
 }
 const name=e.skill||(code==='sideReview'?action:e.action||action||rule[1])
 return {part:part||'전신',action:normalizeName(name),tip:tip||rule[3],metric:e.metric||''}
}
export function sections(events,mode,lookup){
 const groups=new Map()
 for(const members of sceneGroups(reconcile(events).events))for(const e of members){
  const key=feedback(e)[mode].replace(/ 후보$/,'')
  if(!groups.has(key))groups.set(key,{key,events:[],loss:0,gain:0,scenes:new Set()})
  const g=groups.get(key),points=lookup(e)[2]
  g.events.push(e);g.scenes.add(members[0].t)
  if(points<0)g.loss+=points
  else g.gain+=points
 }
 return [...groups.values()].sort((a,b)=>a.loss-b.loss||b.gain-a.gain||b.scenes.size-a.scenes.size)
}
const el=(tag,cls,label='')=>{const v=document.createElement(tag);v.className=cls;v.textContent=label;return v}
export function groupSummary(g,lookup){
 const faults=g.events.filter(e=>lookup(e)[2]<0)
 const priority=(faults.length?faults:g.events).slice().sort((a,b)=>faults.length?lookup(a)[2]-lookup(b)[2]:lookup(b)[2]-lookup(a)[2])[0]
 const f=feedback(priority)
 const count=new Set(faults.filter(e=>lookup(e)[1]===lookup(priority)[1]).map(e=>e.t)).size
 const title=count?lookup(priority)[1]+' '+count+'회':g.gain?'반영 난도 '+g.events.filter(e=>lookup(e)[2]>0).length+'회':'확인할 동작'
 const values=new Map()
 for(const e of g.events){
  if(feedback(e).action!==f.action)continue
  const m=e.metric?.match(/^(다리|상체 기울기|상체 수평 편차|지지 무릎|무릎|고정|팔꿈치|다리와 수평선 차이) (\d+(?:\.\d+)?)(°|초)/)
  if(!m)continue
  if(!values.has(m[1]))values.set(m[1],{unit:m[3],samples:new Map()})
  values.get(m[1]).samples.set(e.t,+m[2])
 }
 const ranges=[]
 for(const [name,{unit,samples}] of values){
  if(samples.size<2)continue
  const lo=Math.min(...samples.values()),hi=Math.max(...samples.values())
  ranges.push(name+' '+lo+unit+(lo===hi?'':'~'+hi+unit))
 }
 return {priority,title,tip:f.tip,range:ranges.join(' / ')}
}
export function openReview(events,mode,lookup,go){
 const dialog=document.querySelector('#report'),container=dialog.querySelector('#evaluations')
 function show(key){
  const groups=sections(events,key,lookup)
  container.replaceChildren()
  for(const b of dialog.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===key)
  for(const [i,g] of groups.entries()){
   const item=el('details','evaluation'),head=el('summary','evalHead')
   item.open=i===0
   head.append(el('b','',g.key),el('span','sceneNum',g.scenes.size+'장면'))
   const points=el('span','evalPoints')
   if(g.loss)points.append(el('span','minus',score(g.loss)))
   if(g.gain)points.append(el('span','plus',score(g.gain)))
   head.append(points)
   const {title,tip,range}=groupSummary(g,lookup)
   const cue=el('div','cue')
   cue.append(el('b','',title))
   if(range)cue.append(el('span','metricRange',range))
   cue.append(el('p','',tip))
   item.append(head,cue)
   for(const e of g.events){
    const b=el('button','evalRow'),r=lookup(e),f=feedback(e)
    const copy=el('span','evalText'),caption=(e.side?e.side+' ':'')+(e.skill&&!r[2]?e.skill:r[1])
    copy.append(el('b','',caption),el('small','',f.metric||e.why||r[3]))
    b.append(el('time','',clock(e.t)),copy,el('strong',r[2]<0?'minus':r[2]?'plus':'check',r[2]?score(r[2]):'보기'))
    b.onclick=()=>{dialog.close();go(e)}
    item.append(b)
   }
   container.append(item)
  }
  container.scrollTop=0
 }
 for(const b of dialog.querySelectorAll('[data-view]'))b.onclick=()=>show(b.dataset.view)
 show(mode);dialog.showModal()
}

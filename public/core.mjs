// Values in tenths of a point. The detector and AI choose a rule, never a score.
export const rules={
 sideSplitTurn:['회전','보조 사이드 스플릿 피벗',4,'다리를 잡고 옆으로 스플릿을 하며 상체를 수평으로 기울입니다. 기본 180°는 0.400점이고 추가 180°마다 0.200점입니다.',99],
 splitPivotFree:['회전','스플릿 피벗 무보조',5,'앞이나 옆으로 다리를 잡지 않고 스플릿을 유지한 채 발꿈치를 들어 360° 회전하고 수구 기술을 수행합니다.',98],
 splitPivotHeld:['회전','스플릿 피벗 보조',3,'앞이나 옆으로 다리를 잡고 스플릿을 유지한 채 발꿈치를 들어 360° 회전하고 수구 기술을 수행합니다.',98],
 raffaeli:['회전','라파엘리 피벗',5,'상체를 옆으로 수평에 가깝게 기울이고 굽힌 다리를 잡지 않은 채 회전합니다. 기본 180°에 0.500점, 추가 180°마다 0.200점입니다.',99],
 pencheTurn:['회전','팡셰 피벗',5,'뒷다리를 잡지 않고 스플릿을 유지하며 상체가 수평 또는 그 아래일 때 360° 회전하고 수구 기술을 수행합니다.',99],
 pivotSmall:['회전','회전 중 스플릿 각도 부족',-1,'회전 자세에서 다리 벌림이 180°보다 10° 이내로 부족합니다.',91],
 pivotMedium:['회전','회전 중 스플릿 각도 부족',-3,'회전 자세에서 다리 벌림이 180°보다 11~20° 부족합니다.',91],
 fouettePasse:['회전','파세 포에테 피벗 2회',2,'다리를 접고 발꿈치를 들어 회전한 후 다리를 수평으로 엽니다. 처음 두 구간 안에서 수구 기술을 수행합니다.',97],
 legLarge:['회전','회전 중 다리 수평 편차',-5,'포에테에서 다리를 펼 때 수평에서 20°를 넘게 벗어났습니다.',97],
 legLow:['회전','회전 중 다리 수평 편차',-1,'포에테에서 뻗은 다리가 수평에서 10° 이내로 벗어났습니다.',97],
 legLower:['회전','회전 중 다리 수평 편차',-3,'포에테에서 뻗은 다리가 수평에서 11~20° 벗어났습니다.',97],
 fouettePair:['회전','포에테 피벗 2회',3,'앞이나 옆으로 다리를 수평으로 뻗은 같은 자세에서 발꿈치를 딛고 연결한 360° 회전 2회입니다. 첫 두 회전 안에 수구 기술을 확인하세요.',101],
 daAxis:['수구','몸 위 후프 축 회전 난도',3,'바닥 자세를 유지하면서 손에서 놓은 후프가 몸 위에서 자체 축을 중심으로 회전합니다.',65],
 daThrow:['수구','높은 던지기 난도',2,'수구를 서 있는 키의 두 배보다 높게 던지고 해당 수구의 기준 두 가지를 충족합니다.',65],
 daCatchPass:['수구','높은 던지기 후 후프 받기와 통과',4,'높은 던지기 받기와 두 신체 부위 이상의 후프 통과에 하나의 신체난도 기준을 공통으로 적용합니다.',61],
 daCatchRebound:['수구','높은 던지기 후 몸통 반동',4,'높은 던지기 받기와 신체 반동을 끊김 없이 연결하고 두 동작에 같은 기준을 적용합니다.',66],
 daCatch:['수구','높은 던지기 후 받기 난도',3,'높게 던진 수구를 받는 동안 유효한 기준 두 가지를 확인하세요.',65],
 daSmall:['수구','작은 던지기와 받기 난도',2,'작은 던지기와 받기에 적용되는 기준 두 가지를 확인하세요.',65],
 daTransfer:['수구','손을 쓰지 않는 전달 난도',2,'손을 쓰지 않고 다른 신체 부위로 수구를 전달하며 별도 기준을 충족합니다.',65],
 daPush:['수구','신체로 수구 튕기기 난도',2,'손과 팔을 제외한 신체 부위로 밀거나 튕기고 추가 기준 두 가지를 확인하세요.',65],
 daSpinThrow:['수구','후프 축 회전 던지기 난도',3,'높이 던진 후프가 비행 중 축 회전을 하며 기준 두 가지가 확인됩니다.',65],
 daOrbit:['수구','신체 주위 후프 회전 난도',2,'손과 곧게 편 팔을 제외한 부위 주위로 한 바퀴 이상 돌리며 기준 두 가지를 충족합니다.',65],
 daFloorSpin:['수구','후프 바닥 축 회전 난도',2,'후프가 바닥에서 한 바퀴 이상 축 회전하며 기준 두 가지를 충족합니다.',65],
 daSlide:['수구','후프 또는 곤봉 미끄러뜨리기 난도',2,'두 개 이상의 큰 신체 부위를 따라 미끄러뜨리며 기준 두 가지를 충족합니다.',65],
 daBounce:['수구','볼 바운드 난도',2,'바닥에서 무릎 이상으로 한 번 또는 작게 연속 세 번 이상 튕기며 두 기준을 충족합니다.',66],
 daBallRebound:['수구','볼 바닥 반동 후 회수 난도',3,'높은 던지기 후 바닥에서 튀어 오른 볼을 손이나 팔 없이 바로 회수하며 두 기준을 충족합니다.',66],
 daTwinThrow:['수구','두 곤봉 높은 던지기 난도',3,'결합하지 않은 두 곤봉을 높이 던지고 두 기준을 확인하세요.',67],
 daTwinSmall:['수구','두 곤봉 작은 던지기 난도',3,'결합하지 않은 두 곤봉의 작은 던지기와 받기에서 두 기준을 확인하세요.',67],
 daSpiral:['수구','리본 나선 난도',3,'리본의 연속 나선과 유효한 기준 두 가지를 확인하세요.',68],
 daSnake:['수구','리본 물결 난도',3,'리본의 물결 모양과 유효한 기준 두 가지를 확인하세요.',68],
 daAirBoomerang:['수구','리본 공중 부메랑 난도',4,'리본을 공중으로 보낸 뒤 당겨 회수하는 과정과 두 기준을 확인하세요.',68],
 daFloorBoomerang:['수구','리본 바닥 부메랑 난도',3,'리본을 바닥으로 보내거나 바닥을 따라 당겨 회수하며 두 기준을 충족합니다.',68],
 daFloorRoll:['수구','후프 바닥 구르기 난도',2,'후프를 바닥에 굴리면서 인정되는 별도의 기준 두 가지를 수행합니다.',65],
 daHoop:['수구','후프 통과 난도',2,'신체의 큰 두 부분 이상이 후프를 통과하고 유효한 기준 두 가지를 충족해야 합니다.',65],
 daShin:['수구','다리 주위 곤봉 자유 회전',2,'곤봉 한 개 이상이 신체 일부를 중심으로 자유롭게 회전하고 이 기술에 해당하는 두 가지 기준을 충족합니다.',67],
 daClub:['수구','곤봉 작은 원 난도',2,'두 곤봉으로 작은 원을 그리면서 유효한 기준 두 가지를 충족해야 합니다.',67],
 daMill:['수구','곤봉 풍차 난도',3,'곤봉 풍차의 원 횟수와 손목 교차, 난도 기준 두 가지를 확인하세요.',67],
 daRoll:['수구','수구 큰 구르기 난도',3,'신체의 큰 두 부분 이상을 따라 수구를 굴리고 유효한 기준 두 가지를 충족해야 합니다.',64],
 daBall:['수구','볼 한 손 받기 난도',3,'높이 던진 볼을 한 손으로 받고 유효한 기준 두 가지를 충족해야 합니다.',66],
 daRibbon:['수구','리본 에샤페 난도',2,'스틱을 놓아 회전시킨 뒤 다시 잡고 유효한 기준 두 가지를 충족해야 합니다.',68],
 characterMost:['예술','동작의 개성이 대부분에서만 드러남',-3,'주제와 개성, 신체 부위와 동작의 다양성이 연기 대부분에서 확인됩니다.',114],
 characterSome:['예술','동작의 개성이 일부에만 드러남',-6,'음악과 세부 표현이 어우러지고 적어도 네 구간에 개성이 보입니다.',114],
 characterFew:['예술','동작의 개성 부족',-10,'개성이 드러나는 구간이 네 곳 미만입니다.',114],
 bodySome:['예술','신체 표현이 일부에만 드러남',-3,'신체 전체로 표현한 구간이 두 곳 이상이고 표현이 없는 순간은 네 번 미만입니다.',114],
 bodyFew:['예술','신체 표현 부족',-6,'충분한 전신 표현이 두 구간 미만이거나 표현이 없는 순간이 네 번 이상입니다.',114],
 faceFew:['예술','표정 표현 부족',-3,'표정 표현이 두 구간 미만이거나 무표정 또는 집중한 표정이 네 번 이상입니다.',114],
 dynamicMissing:['예술','강약 변화와 효과 부족',-3,'필요한 강약 변화 또는 효과 두 개 중 한 개가 부족합니다.',114],
 floorUse:['예술','경기장 활용 부족',-3,'연기 전체에서 경기장 공간을 충분히 활용하지 못했습니다.',112],
 continuity:['예술','연기 흐름 중단',-6,'큰 기술 실수로 연기 흐름이 4초 이상 끊겼습니다.',115],
 introLong:['예술','음악 전주 초과',-3,'동작 전 음악 전주가 4초 이상입니다.',115],
 musicNorm:['예술','음악 규정 위반',-3,'사용한 음악이 경기 음악 규정을 충족하지 않습니다.',115],
 rhythm:['예술','음악과 동작 불일치',-1,'동작이 음악의 강세나 구절, 템포에서 분리되었습니다.',111],
 connection:['예술','동작 연결 단절',-1,'두 동작 사이에 동작의 흐름을 끊는 불필요한 준비나 정지가 있습니다.',111],
 danceMissing:['예술','댄스 스텝 조합 부족',-3,'연기 전체에서 필요한 댄스 스텝 조합이 한 번 부족합니다.',109],
 lineOut:['벌점','라인 아웃',-3,'선수나 수구가 경계선 밖 바닥에 닿았습니다.',11],
 timeFault:['벌점','시간 초과 또는 미달 1초',-.5,'연기 시간이 75~90초에서 벗어난 온전한 1초마다 적용합니다.',7],
 deepFront:['밸런스','프런트 스플릿 밸런스 상체 깊이 젖히기',6,'앞 스플릿을 유지하며 상체를 수평 아래로 젖히고 수구 기술을 수행합니다.',88],
 frontFree:['밸런스','프런트 밸런스 무보조',6,'앞으로 올린 다리를 잡지 않고 스플릿과 뒤로 기울인 수평 상체를 유지하며 수구 기술을 수행합니다.',88],
 frontHeld:['밸런스','프런트 밸런스 보조',4,'앞으로 올린 다리를 잡고 스플릿과 뒤로 기울인 수평 상체를 유지하며 수구 기술을 수행합니다.',88],
 uprightFree:['밸런스','직립 스플릿 밸런스 무보조',5,'발꿈치를 들고 상체를 세운 채 다리를 앞이나 옆으로 180° 올립니다. 손으로 잡지 않고 자세와 수구 기술을 유지합니다.',89],
 backHeld:['밸런스','백 스플릿 밸런스 보조',4,'상체를 앞으로 수평까지 기울이고 뒤로 올린 다리를 잡은 채 스플릿과 수구 기술을 유지합니다.',89],
 backFree:['밸런스','백 스플릿 밸런스 무보조',6,'뒤로 올린 다리를 잡지 않고 스플릿을 유지합니다. 상체를 앞으로 수평 또는 그 아래로 숙이며 수구 기술을 수행합니다.',89],
 ringFree:['밸런스','링 밸런스 무보조',6,'상체 수평과 스플릿을 유지하고 손으로 잡지 않은 뒷다리가 머리에 닿도록 구부린 채 수구 기술을 수행합니다.',89],
 balanceSmall:['밸런스','스플릿 각도 부족',-1,'균형을 잡은 동안 다리 벌림이 180°에서 10° 이내로 부족합니다.',121],
 balanceMedium:['밸런스','스플릿 각도 부족',-3,'균형을 잡은 동안 다리 벌림이 180°에서 11~20° 부족합니다.',121],
 torsoSmall:['밸런스','상체 수평 편차',-1,'수평이 필요한 자세에서 상체의 작은 편차가 보입니다.',121],
 torsoLarge:['밸런스','상체 수평 편차',-5,'수평이 필요한 자세에서 상체 편차가 20°를 넘으면 해당 형태의 난도를 인정하기 어렵습니다.',121],
 torsoMedium:['밸런스','상체 수평 편차',-3,'수평이 필요한 자세에서 상체의 중간 편차가 보입니다.',121],
 sideHold:['밸런스','사이드 밸런스 무보조',6,'발꿈치를 들고 손으로 다리를 잡지 않은 채 옆 스플릿과 수평 상체를 유지하며 수구 기술을 수행하는 난도입니다.',89],
 sideHelp:['밸런스','사이드 밸런스 보조',4,'발꿈치를 들고 손으로 다리를 잡은 채 옆 스플릿과 수평 상체를 유지하며 수구 기술을 수행하는 난도입니다.',89],
 elbow:['신체','팔꿈치 굽힘',-1,'곧게 뻗는 동작에서 팔꿈치가 굽은 경우입니다.',121],
 shoulderLevel:['신체','어깨와 골반 비대칭',-1,'직립 난도에서 양쪽 어깨와 골반이 평행하게 유지되지 않았습니다.',121],
 supportKnee:['신체','지지 무릎 굽힘',-1,'지지 다리를 펴는 균형 자세에서 무릎이 굽은 경우입니다.',121],
 forwardBent:['밸런스','앞다리 굽힌 밸런스',1,'한 발로 서서 든 허벅지를 앞으로 수평 이상 올리고 무릎을 약 30° 굽혀 고정합니다. 수구 기술과 지지발을 확인하세요.',88],
 forwardStraight:['밸런스','앞다리 편 밸런스',2,'한 발로 서서 편 다리를 앞으로 수평 이상 올려 고정하고 수구 기술을 수행합니다.',88],
 horizontal:['밸런스','수평 밸런스',2,'발끝으로 서서 다리를 옆이나 뒤로 수평으로 펴고 수구 기술을 함께 수행하는 자세입니다.',88],
 leapArch:['점프','도약 중 뒤로 젖히기 부족',-5,'상체 뒤로 젖히기에서 머리와 다리의 간격이 20°를 넘으면 기본 도약만 인정할 수 있습니다.',72],
 splitLarge:['점프','스플릿 형태 부족',-5,'스플릿의 각도 편차가 20°를 넘으면 해당 난도는 인정되지 않습니다.',72],
 knee:['신체','무릎 굽힘',-1,'곧게 펴야 하는 다리의 무릎이 굽었습니다.',121],
 foot:['신체','발끝 이완',-1,'발끝이 다리의 연장선을 따라 펴지지 않았습니다.',121],
 splitSmall:['점프','스플릿 각도 부족',-1,'스플릿에서 180°까지 10° 이내로 부족할 때의 감점입니다.',72],
 splitMedium:['점프','스플릿 각도 부족',-3,'스플릿에서 180°까지 11°에서 20° 부족할 때의 감점입니다.',72],
 stag:['점프','사슴 도약',2,'공중에서 앞 무릎을 깊이 접고 뒷다리를 뻗어 앞 허벅지와 뒷다리를 180°로 벌립니다.',80],
 turningSplit:['점프','회전 스플릿 립',4,'회전하며 180° 스플릿을 만들고 각 도약에서 수구 기술을 수행합니다. 같은 도약이 이어지면 각 비행을 따로 평가합니다.',81],
 split:['점프','스플릿 립',3,'공중에서 다리를 180°로 벌리고 수구 기술을 수행하면 인정됩니다.',78],
 landing:['점프','무거운 착지',-1,'착지 충격을 부드럽게 흡수하지 못했습니다.',121],
 balance:['밸런스','사이드 밸런스 다리 잡기',3,'발끝으로 서서 다리를 옆으로 180° 들어 1초 유지하고 수구 기술을 수행하면 인정됩니다.',89],
 passe:['밸런스','파세 밸런스',1,'발끝으로 서서 파세 자세를 고정하고 수구 기술을 수행합니다. 고정이 확인되지만 1초 미만이면 실시에서 0.300점을 뺍니다.',88],
 passeLow:['밸런스','파세 허벅지 수평 편차',-1,'고정한 허벅지가 수평보다 10° 이내로 낮습니다.',121],
 passeLower:['밸런스','파세 허벅지 수평 편차',-3,'고정한 허벅지가 수평보다 11~20° 낮습니다.',121],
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
 catchHelp:['수구','불안정한 받기',-1,'놓치지 않으려고 의도하지 않은 다른 손이나 추가 동작으로 받았습니다.',123],
 catchBody:['수구','받을 때 몸에 닿음',-3,'받는 과정에서 수구가 의도하지 않게 몸에 닿았습니다.',123],
 endMusic:['예술','마지막 동작과 음악 불일치',-3,'음악보다 먼저 또는 늦게 끝내거나 명확한 정지 없이 퇴장했습니다.',115],
 dropEnd:['수구','종료 시 수구 미회수',-10,'마지막 동작에서 수구를 놓치고 회수하지 않은 채 연기를 마쳤습니다.',123],
 dropOut:['수구','경기장 밖으로 수구 놓침',-10,'경기장 밖으로 수구를 놓쳤습니다.',123],
 dropSpare:['수구','수구 놓침 후 예비 수구 사용',-10,'놓친 수구가 경기장 안에 있는데 예비 수구를 사용했습니다.',123],
 drop0:['수구','제자리 수구 회수',-5,'수구를 놓친 뒤 이동 없이 되찾았습니다.',123],
 drop1:['수구','수구 놓침',-7,'수구를 놓친 뒤 한두 걸음 이동해 되찾았습니다.',123],
 drop2:['수구','수구 놓침 후 이동',-10,'수구를 놓친 뒤 세 걸음 이상 이동해 되찾았습니다.',123]
}
// FIG 12.2.5 and 12.11. Count full turns inside one DB, not separate DBs.
export const rotationBase={sideSplitTurn:1,splitPivotHeld:1,splitPivotFree:1,fouettePasse:2,fouettePair:2,pencheTurn:1,raffaeli:1,turn:1}
export const standingBalance=code=>rules[code]?.[0]==='밸런스'&&rules[code][2]>0
// §12.11 limits components, not revolutions. More than ten rotations
// require supporting segments or a count explicitly reviewed by the user.
function componentTurns(code,rotations,parts){
 return ['fouettePair','fouettePasse'].includes(code)&&Array.isArray(parts)&&parts.length>=1&&parts.length<=10&&
  parts.every(n=>Number.isInteger(n)&&n>=1&&n<=3)&&parts.reduce((a,n)=>a+n,0)===rotations
}
export function rotationRule(e,r=rules[e.code]||observations[e.code],cycle){
 if(e.code==='turningSplit'&&e.backbend===true&&cycle!=='2022'){
  return ['점프','회전 스플릿 립과 상체 젖히기',6,'도약 중 스플릿과 뒤로 젖힌 상체가 동시에 보여야 합니다. 머리와 다리의 접촉을 확인하세요.',81]
 }
 if(e.code==='risk'&&cycle!=='2022'&&e.seated===true&&e.legCatch===true&&!e.axisRelease&&!e.linkedRoll&&!e.extraTurn){
  const launch=e.seatedRelease===true,behind=launch&&e.footRelease===true
  const detail=['기본 두 바퀴 0.200점','높이 변화 0.100점','손 없이 받기 0.100점']
  if(launch)detail.push('추가 회전 0.100점','손 없이 던지기 0.100점')
  if(behind)detail.push('시야 밖 던지기 0.100점')
  return ['회전',launch?'발로 던지고 바닥까지 두 바퀴 회전':'바닥까지 두 바퀴 회전',4+(launch?2:0)+(behind?1:0),detail.join(', '),53]
 }
 if(e.code==='risk'&&e.extraTurn===true&&cycle!=='2022'&&!e.axisRelease&&!e.linkedRoll&&!e.footRelease&&!e.legCatch){
  if(e.catchTurn===true)return ['회전','높이 던지고 받으며 네 바퀴 회전',4,'기본 두 바퀴 0.200점, 비행 중 추가 회전 0.100점, 받으며 완성한 회전 0.100점입니다.',51]
  return ['회전','높이 던지고 세 바퀴 회전',3,'비행 중 기본 두 바퀴 0.200점, 추가 한 바퀴 0.100점입니다.',51]
 }
 if(e.code==='risk'&&cycle!=='2022'&&(e.legCatch===true||e.footRelease===true&&(e.axisRelease===true||e.linkedRoll===true))){
  const axis=e.axisRelease===true,more=axis||e.linkedRoll===true,foot=more&&e.footRelease===true
  const late=axis&&e.legCatch===true&&e.closeTurn===true
  const label=late?'옆돌기로 던지고 받으며 세 바퀴 회전':axis?'옆돌기로 던지고 두 바퀴 회전':more?'던지며 회전과 연속 구르기':rules.risk[1]
  const detail=['기본 0.200점']
  if(more)detail.push('추가 회전 0.100점',axis?'회전축 변화 0.100점':'높이 변화 0.100점')
  if(late)detail.push('받으며 추가 회전 0.100점')
  if(foot)detail.push('손 없이 던지기 0.100점','시야 밖 던지기 0.100점')
  if(e.legCatch===true)detail.push('손 없이 받기 0.100점')
  const tenths=2+(late?1:0)+(more?2:0)+(foot?2:0)+(e.legCatch===true?1:0)
  return ['회전',label,tenths,detail.join(', '),53]
 }
 if(e.code==='risk'&&e.axisRelease===true&&cycle!=='2022'){
  return ['회전','옆돌기로 던지고 두 바퀴 회전',4,'기본 두 바퀴 0.200점, 던지면서 추가 회전 0.100점, 회전축 변화 0.100점입니다.',51]
 }
 if(e.code==='risk'&&e.linkedRoll===true&&cycle!=='2022'){
  return ['회전','던지며 회전과 연속 구르기',4,'기본 두 바퀴 0.200점, 던지면서 추가 회전 0.100점, 높이 변화 0.100점입니다.',51]
 }
 if(e.flatFoot===true&&standingBalance(e.code)){
  if(r.flatAdjusted)return r
  const name=e.code==='balance'?'사이드 밸런스':r[1]
  const result=[r[0],name+' (발바닥 지지)',Math.max(0,r[2]-1),'발바닥 전체를 댄 밸런스는 난도에서 0.100점을 뺍니다.',84]
  Object.defineProperty(result,'flatAdjusted',{value:true})
  return result
 }
 if(!Object.hasOwn(rotationBase,e.code))return r
 const min=rotationBase[e.code]
 const extended=cycle!=='2022'&&(e.code==='fouettePair'&&e.manual===true||componentTurns(e.code,e.rotations,e.components))
 const count=Number.isInteger(e.rotations)&&e.rotations>=min&&e.rotations<=(extended?20:10)?e.rotations:min
 if(e.code==='raffaeli'||e.code==='sideSplitTurn'){
  const [,name,base,why,page]=rules[e.code]
  return ['회전',name+' '+count*180+'°',cycle==='2022'?0:base+2*(count-1),cycle==='2022'?'이 회전은 2025년 규정에서만 계산합니다.':why,page]
 }
 const label=rules[e.code][1].replace(/ 2회$/,'')+' '+count+'회'
 if(r[1]===label&&r.rotationAdjusted)return r
 // Reopen older local records with the corrected two-turn base.
 const base=e.code==='fouettePair'&&r[2]===4&&r[4]===101?3:r[2]
 // 2022–24 §12.5 differentiates horizontal fouettés, passé and
 // additional rotations on a flat foot. Never infer relevé from the count.
 const old=cycle==='2022'
 const value=old&&e.code==='fouettePair'?count*2:
  old&&e.code==='pencheTurn'?4+count-min:base+(!old&&['splitPivotHeld','splitPivotFree'].includes(e.code)?2:1)*(count-min)
 const result=old&&e.code==='pencheTurn'?
  [r[0],'팡셰 회전 '+count+'회',value,'발꿈치 높이가 불확실해 발바닥 지지로 추정합니다. 첫 회전 0.400점, 추가 회전당 0.100점입니다.',100]:
  [r[0],label,value,r[3],r[4]]
 Object.defineProperty(result,'rotationAdjusted',{value:true})
 return result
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
export const skillNames=['사이드 밸런스','누워엇자','파세 밸런스','파세 피벗','스플릿 립','아라베스크','아티튀드','팡셰','링 밸런스','프런트 밸런스','사이드 스케일','바닥 스플릿','카트휠','팡셰 피벗','스플릿 피벗','포에테 피벗','시저스 립','코사크 점프','링 점프','일루전','데벨로페','샤세']
export const losses=['drop0','drop1','drop2','dropEnd','dropOut','dropSpare']
export const observations={
 ribbonPattern:['수구','리본 반복 무늬',0,'손목이 만든 고리나 물결을 확인합니다.'],
 ballLift:['수구','볼 받치고 들어 올리기',0,'상체 가까이 유지한 볼을 손으로 들어 올렸습니다.'],
 jumpReview:['점프','도약 정점 확인',0,'도약 전후와 공중 자세를 확인하세요.'],
 flightReview:['수구','던지기와 받기 확인',0,'수구의 비행과 받기 위치를 확인하세요.'],
 dropPath:['수구','수구 낙하 확인',0,'손에서 바닥 쪽으로 이동한 물체가 수구인지 확인하세요.'],
 dropLoose:['수구','후프 이탈 확인',0,'손에서 멀어진 후프가 바닥 쪽으로 내려왔습니다. 의도적인 굴리기인지 확인하세요.'],
 dropFinalReview:['수구','마지막 수구 확인',0,'마지막 동작에서 수구가 몸에서 벗어난 뒤 다시 잡았는지 확인하세요.'],
 rhythmReview:['예술','음악 강세 확인',0,'원곡의 강세와 동작 정점을 비교하세요.'],
 kneeReview:['신체','지지 무릎 각도 확인',0,'지지 다리의 무릎이 실제로 굽었는지 확인하세요.'],
 coilReview:['수구','리본 무늬와 손 위치',0,'신체난도와 동시에 수행한 무늬의 수와 손의 위치를 확인하세요.'],
 rimReview:['수구','후프 통과와 구르기',0,'후프 테두리 위치와 두 번째 조건을 확인하세요.'],
 ballArcReview:['수구','볼 작은 던지기',0,'던지거나 받는 한쪽에서 두 조건이 동시에 보이는지 확인하세요.'],
 bounceReview:['수구','볼 바운드 기준 확인',0,'볼이 무릎 높이 이상 튀었습니다. 같은 동작에 유효 기준 두 개가 있어야 합니다.'],
 hoopAxisReview:['수구','몸 위 후프 축 회전 확인',0,'바닥 자세에서 후프가 손과 분리되어 몸 위에서 한 바퀴 도는지 확인하세요.'],
 floorRollReview:['수구','후프 바닥 구르기 확인',0,'후프가 바닥에서 이동한 구간을 확인하세요.'],
 dropReview:['수구','수구 회수 확인',0,'몸을 숙여 손이 바닥에 닿았습니다. 의도한 동작인지 확인하세요.'],
 inclineTurn:['회전','다리를 든 회전 확인',0,'다리를 높이 올린 채 방향이 바뀌었습니다. 회전 각도와 손 위치를 확인하세요.'],
 inclineReview:['밸런스','수평 스플릿 확인',0,'다리를 들어 상체를 기울였습니다. 다리 방향과 고정 시간을 확인하세요.'],
 splitSpin:['회전','스플릿 피벗 후보',0,'다리 높이와 발꿈치, 손 위치를 확인하세요.'],
 handReview:['신체','회전 중 손 지지 확인',0,'손을 바닥에 짚고 균형을 회복했는지 확인하세요.'],
 pencheSpin:['회전','팡셰 피벗 후보',0,'상체를 숙이고 뒷다리를 높이 든 채 회전합니다.'],
 fouetteOpen:['회전','포에테 피벗 다리 열기',0,'지지발과 상체의 방향, 다리 높이를 연속 회전 구간에서 비교합니다.'],
 fouetteSpin:['회전','포에테 피벗 후보',0,'수평으로 든 다리와 상체가 반복해서 방향을 바꿉니다.'],
 passReview:['수구','후프 통과 후보',0,'후프 통과와 난도 기준을 확인하세요.'],
 circleReview:['수구','곤봉 회전 후보',0,'두 곤봉의 원과 손목 교차를 확인하세요.'],
 flowReview:['예술','동작 연결 확인',0,'의도한 정지인지 흐름이 끊긴 것인지 확인하세요.'],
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
// Codes in the same row describe alternatives for one decision, not cumulative points.
const alternatives=[
 ['characterMost','characterSome','characterFew'],['bodySome','bodyFew'],
 ['split','turningSplit','stag','jumpReview'],['daThrow','daSpinThrow','daTwinThrow','flightReview'],['daSmall','daTwinSmall'],['daCatch','daBall','daBallRebound','daCatchRebound','daCatchPass'],['daAirBoomerang','daFloorBoomerang'],
 ['daBounce','bounceReview'],['rhythm','rhythmReview'],['daFloorRoll','floorRollReview'],['legLow','legLower','legLarge'],['pivotSmall','pivotMedium'],['splitSmall','splitMedium','splitLarge','splitReview'],
 ['torsoSmall','torsoMedium','torsoLarge'],
 ['balanceSmall','balanceMedium'],
 ['passeLow','passeLower'],
 ['knee','supportKnee'],['armReview','elbow'],['slide','axisReview'],
 ['sway','step','support','fall','handReview'],[...losses,'dropPath','dropReview','dropLoose','dropFinalReview'],['catch1','catch2','catch3'],['catchHelp','catchBody'],
 ['daSpiral','daSnake','coilReview','ribbonPattern'],['tail','drag'],['connection','flowReview'],
 ['daClub','daMill','circleReview'],['daHoop','passReview','rimReview'],
 ['balance','uprightFree','sideHold','sideHelp','frontHeld','frontFree','deepFront','backHeld','backFree','ringFree','sideReview','inclineReview','highSide'],
 ['horizontal','levelReview','arabesque','forwardBent','forwardStraight'],['passe','passeForm'],
 ['fouetteSpin','fouettePair','fouettePasse','fouetteOpen'],['pencheSpin','pencheTurn','raffaeli'],
 ['splitSpin','splitPivotHeld','splitPivotFree','sideSplitTurn','inclineTurn']
]
const family=new Map(alternatives.flatMap(row=>row.map(code=>[code,row[0]])))
const decision=e=>family.get(e.code)||e.code
const bounded=e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.start<=e.t&&e.end>=e.t
const category=e=>(rules[e.code]||observations[e.code])?.[0]
const points=e=>rules[e.code]?.[2]||0
const bodyCredit=e=>points(e)>0&&category(e)!=='수구'&&e.code!=='risk'
function conflicts(a,b){
 const key=decision(a),dt=Math.abs(a.t-b.t)
 if(key==='lineOut'&&a.lineSubject&&b.lineSubject&&a.lineSubject!==b.lineSubject)return false
 if(key!==decision(b)){
  // Different body shapes inferred from one frame compete. Apparatus and execution are independent.
  if(!bodyCredit(a)||!bodyCredit(b))return false
  const oneHold=bounded(a)&&bounded(b)&&['밸런스','회전'].includes(category(a))&&['밸런스','회전'].includes(category(b))&&
    Math.min(a.end,b.end)-Math.max(a.start,b.start)>.45*Math.min(a.end-a.start,b.end-b.start)
  if(!oneHold&&dt>.26)return false
 }
 if(a.code==='named'&&a.skill!==b.skill)return false
 if(bounded(a)&&bounded(b)){
  const overlap=Math.min(a.end,b.end)-Math.max(a.start,b.start)
  // FIG E 2.1.1 counts both sides of one segment as one fault per element.
  if(overlap>0||dt<.12)return true
  // A grounded frame separates two distinct jumps even in a rapid series.
  if(a.flight&&b.flight)return false
  if(overlap>=-.34&&['balance','horizontal','passe','brief','knee','torsoSmall','armReview','fouetteSpin','pencheSpin'].includes(key))return true
 }else if(bounded(a)&&b.t>=a.start&&b.t<=a.end||bounded(b)&&a.t>=b.start&&a.t<=b.end)return true
 const gap=['endMusic','characterMost','bodySome','faceFew','floorUse','continuity','introLong','musicNorm'].includes(key)?Infinity:key==='timeFault'?.25:key==='lineOut'||key==='rhythm'||key==='connection'?.42:
  ['drop0','sway','tail','torsoSmall','balanceSmall','brief','balance','fouetteSpin','pencheSpin'].includes(key)?1.25:
  ['split','splitSmall','daHoop','daClub','knee','armReview','catch1','turn','splitSpin'].includes(key)?.96:.75
 return dt<gap
}
function priority(e){
 const span=bounded(e)?Math.min(3,e.end-e.start):0
 // For mutually exclusive trajectory and balance faults the greatest
 // penalty wins, even if the weaker observation covers more frames.
 const gravity=['sway','catch1','catchHelp','legLow','pivotSmall'].includes(decision(e))?Math.max(0,-points(e)):0
 return (e.manual?100:0)+(points(e)?10:0)+(e.code==='dropEnd'?6:0)+gravity*5+span+(e.metric?1:0)+(e.why?.length? .1:0)
}
export function needsEvidence(e){
 return !e.manual&&(e.airReview===true||e.evidenceStatus==='unresolved')&&points(e)>0
}
const criteria=new Set(['outsideVisualField','withoutHands','rotation360','floorPosition','validDB','underLeg'])
function observationProof(code,e){
 if(!e||e.base!==code||e.baseVerified!==true||e.trajectoryVerified!==true||
  !Number.isInteger(e.samples)||e.samples<2||e.samples>2400||!Array.isArray(e.criteria)||
  (e.criteria.length!==2&&!(e.criteria.length===1&&(code==='daCatchRebound'&&e.criteria[0]==='withoutHands'||
   code==='daCatchPass'&&e.criteria[0]==='validDB')))||e.criteria[0]===e.criteria[1]||!e.criteria.every(v=>criteria.has(v)))return {}
 return {evidence:{base:code,baseVerified:true,trajectoryVerified:true,samples:e.samples,criteria:[...e.criteria]}}
}
export function reconcile(list){
 // A tentative reading must not suppress an observed action or group
 // independent execution faults. Keep it available for replay.
 if(list.some(needsEvidence)){
  const pending=reconcileResolved(list.filter(needsEvidence))
  const sure=reconcileResolved(list.filter(e=>!needsEvidence(e)))
  return {events:[...sure.events,...pending.events].sort((a,b)=>a.t-b.t),
   duplicates:new Map([...sure.duplicates,...pending.duplicates])}
 }
 return reconcileResolved(list)
}
function reconcileResolved(list){
 const byTime=(a,b)=>a.t-b.t
 const kept=[],duplicates=new Map()
 // Two separated observations of the same segment in a single long
 // one-leg element still count once (individual E 2.1.1.3). Do not
 // merge across separate DBs, flight phases or acrobatic elements.
 const holds=list.filter(a=>bounded(a)&&(bodyCredit(a)||['pencheSpin','splitSpin','inclineTurn'].includes(a.code)))
 const owner=new Map()
 for(const e of list){
  if(points(e)>=0||!(category(e)==='수구'&&!losses.includes(e.code)||
    ['knee','foot','armReview','shoulderLevel','sway','slide','heel','legLow','pivotSmall'].includes(decision(e))))continue
  const parent=holds.filter(a=>a.start<=e.t&&a.end>=e.t&&(!e.flight||a.flight))
  if(parent.length===1)owner.set(e,parent[0])
 }
 // Anchor a cluster on the strongest observation so a chain cannot swallow a later action.
 for(const e of [...new Set(list)].sort((a,b)=>priority(b)-priority(a)||byTime(a,b))){
  const hit=kept.find(a=>{
   if(owner.has(e)&&owner.has(a)){
    const x=owner.get(a),y=owner.get(e)
    // E 2.1.7. One rotation can have a slide or a balance loss.
    if(x===y&&category(x)==='회전'&&['sway','slide'].includes(decision(e))&&
       ['sway','slide'].includes(decision(a)))return true
    if(decision(a)!==decision(e))return conflicts(a,e)
    if(x===y)return true
    if(x.end<=y.start||y.end<=x.start)return false
   }
   return conflicts(a,e)
  })
  if(hit)duplicates.set(e,hit)
  else kept.push(e)
 }
 const rows=kept.sort(byTime).filter(e=>{
  if(!['split','splitSmall','splitMedium','sideHold','sideHelp','frontHeld','frontFree','deepFront','backHeld','backFree','ringFree','inclineReview'].includes(e.code))return true
  const invalid=kept.find(a=>a.code===(e.code.startsWith('split')?'splitLarge':'torsoLarge')&&
   (Math.abs(e.t-a.t)<.38||bounded(a)&&bounded(e)&&Math.min(a.end,e.end)>Math.max(a.start,e.start)))
  if(invalid)duplicates.set(e,invalid)
  return !invalid
 })
 // Preserve the original order of independent decisions sharing an instant.
 const selected=new Set(rows)
 return {events:[...new Set(list)].filter(e=>selected.has(e)).sort(byTime),duplicates}
}
export function sceneGroups(events){
 const scenes=[]
 for(const e of [...events].sort((a,b)=>a.t-b.t)){
  const group=scenes.at(-1),first=group?.[0]
  if(first&&(e.t-first.t<=.18||bounded(e)&&bounded(first)&&e.start===first.start&&e.end===first.end)&&
    !(first.flight&&e.flight&&first.end<e.start))group.push(e)
  else scenes.push([e])
 }
 return scenes
}
export function validEvents(list,length,local=false){
 if(!Array.isArray(list))return []
 const clean=list.filter(e=>e&&(Object.hasOwn(rules,e.code)||local&&Object.hasOwn(observations,e.code))&&typeof e.code==='string'&&Number.isFinite(e.t)&&e.t>=0&&e.t<=length&&[e.x,e.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
 .map(({code,t,x,y,why,radius,action,side,metric,skill,start,end,flight,rotations,dbAt,edge,lineSubject,routineStart,routineEnd,flatFoot,afterMusic,linkedRoll,axisRelease,airReview,evidenceStatus,evidence,components,footRelease,legCatch,closeTurn,extraTurn,catchTurn,seated,seatedRelease,backbend})=>({code,t,x,y,
  ...(local&&code==='turningSplit'&&flight&&backbend===true?{backbend:true}:{}),
  ...(airReview===true?{airReview:true}:{}),
  ...(airReview===true||evidenceStatus==='unresolved'?{evidenceStatus:'unresolved'}:
   local&&evidenceStatus==='confirmed'&&observationProof(code,evidence).evidence?
    {evidenceStatus:'confirmed',...observationProof(code,evidence)}:{}),
  ...(local&&code==='risk'&&closeTurn===true&&legCatch===true&&axisRelease===true&&!seated&&!extraTurn?{closeTurn:true}:{}),
  ...(local&&code==='risk'&&legCatch===true?{legCatch:true}:{}),
  ...(local&&code==='risk'&&seated===true&&legCatch===true&&!axisRelease&&!linkedRoll&&!extraTurn?
    {seated:true,...(seatedRelease===true?{seatedRelease:true,...(footRelease===true?{footRelease:true}:{})}:{})}:{}),
  ...(local&&code==='risk'&&extraTurn===true&&!axisRelease&&!linkedRoll&&!legCatch&&!footRelease?{extraTurn:true,...(catchTurn===true?{catchTurn:true}:{})}:{}),
  ...(local&&code==='risk'&&footRelease===true&&(axisRelease===true||linkedRoll===true)?{footRelease:true}:{}),
  ...(local&&code==='risk'&&axisRelease===true?{axisRelease:true}:{}),
  ...(local&&code==='risk'&&axisRelease!==true&&linkedRoll===true?{linkedRoll:true}:{}),
  ...(local&&afterMusic===true&&rules[code]?.[2]>0?{afterMusic:true}:{}),
  ...(local&&flatFoot===true&&standingBalance(code)?{flatFoot:true}:{}),
  ...(local&&['danceMissing','dynamicMissing','floorUse'].includes(code)&&Number.isFinite(routineStart)&&Number.isFinite(routineEnd)&&
     routineStart>=0&&routineStart<=t&&routineEnd>=t&&routineEnd<=length?{routineStart,routineEnd}:{}),
  ...(local&&code==='lineOut'&&['body','gear'].includes(lineSubject)&&Array.isArray(edge)&&edge.length===4&&
    edge.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?{lineSubject,edge}:{}),
  ...(local&&['daAirBoomerang','daSpiral','daSnake','daRibbon','daHoop','daFloorRoll','daClub','daShin','daMill','daTwinSmall','daTwinThrow','daSmall','daBounce','daCatch','daCatchRebound','daCatchPass','daThrow','daRoll'].includes(code)&&Number.isFinite(dbAt)&&dbAt>=0&&dbAt<=length?{dbAt}:{}),
  ...(local&&Object.hasOwn(rotationBase,code)&&Number.isInteger(rotations)&&rotations>=rotationBase[code]&&
    (rotations<=10||rotations<=20&&componentTurns(code,rotations,components))?{rotations,
     ...(componentTurns(code,rotations,components)?{components:components.slice()}:{} )}:{}),
  ...(local&&Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&start<=t&&t<=end&&end<=length&&end-start<=20?{start,end,...(flight?{flight:true}:{})}:{}),
  ...(skillNames.includes(skill)?{skill}:{}),
  ...(local&&typeof action==='string'&&action.length<=24?{action}:{}),
  ...(local&&['왼쪽','오른쪽'].includes(side)?{side}:{}),
  ...(local&&typeof metric==='string'&&metric.length<=58?{metric}:{}),...(local&&['support','handReview','daAirBoomerang','daFloorBoomerang','daSpiral','daSnake','daRibbon','ribbonPattern','ribbon','tail','drag','hoopTrace','passReview','daHoop','daAxis','daClub','daShin','daMill','daTwinSmall','daSmall','daBounce','daRoll','daCatch','daThrow','daCatchRebound','daCatchPass','ballLift','ballHands','ballGrip','ballRoll','daFloorRoll','floorRollReview','dropLoose',...losses,'catch1','catch2','catch3','catchHelp','catchBody','dropFinalReview'].includes(code)&&radius>0&&radius<.5?{radius}:{}),why:typeof why==='string'?why.replace(/[·•]/g,' ').slice(0,92):''})).sort((a,b)=>a.t-b.t)
 const {events}=reconcile(clean)
 // Retain late scoring decisions even if many earlier poses were only observations.
 if(events.length<=240)return events
 return events.sort((a,b)=>Number(!!points(b)||b.code.startsWith('drop'))-Number(!!points(a)||a.code.startsWith('drop'))).slice(0,240).sort((a,b)=>a.t-b.t)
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
 const side=ok(0,.48)&&ok(11,.38)&&ok(12,.38)&&Math.abs(facing)<.31&&(q[0].x-shoulders.x)/size
 const arms=[15,16].filter(i=>ok(i,.35)&&dist(q[i],shoulders)<size*2.1)
 const wrist=arms.sort((a,b)=>q[a].y-q[b].y)[0]
 const out={t,size,ratio,head:ok(0,.3)?p[0]:null,hips:{x:hips.x/ratio,y:hips.y},shoulders:{x:shoulders.x/ratio,y:shoulders.y},tilt,conf,facing,wrist:p[wrist],reach:wrist?(shoulders.y-q[wrist].y)/size:0}
 // Elbow confidence is independent of the observed wrist identity.
 if(wrist)out.wristId=wrist
 if(Math.abs(side)>.21&&Math.abs(side)<.82&&tilt<38)out.profileSide=Math.sign(side)
 // Retain each measured arm separately. The upper wrist can alternate on
 // consecutive frames, so a maximum of the two heights is not an arm path.
 for(const i of arms)if(ok(i,.46)&&ok(i-4,.48)&&ok(i-2,.4)){
  const reach=dist(q[i],q[i-4])/size
  if(reach<.42||reach>1.88)continue
  out.wrists??=[]
  out.wrists.push({id:i,x:p[i].x,y:p[i].y,dx:(q[i].x-q[i-4].x)/size,dy:(q[i].y-q[i-4].y)/size})
 }
 // Compare two lines in the same image to cancel camera roll. Do not
 // estimate the slope of a foreshortened or swapped hip line.
 if(tilt<24&&Math.abs(facing)>.45&&[11,12,23,24].every(i=>ok(i,.54))&&
    (q[24].x-q[23].x)*Math.sign(facing)>size*.29){
  const slope=i=>Math.atan((q[i+1].y-q[i].y)/(q[i+1].x-q[i].x))*180/Math.PI
  if(Math.abs(slope(11))<39&&Math.abs(slope(23))<27)
   out.obliquity=slope(11)-slope(23)
 }
 // Store only plausible contacts. A high free foot cannot trigger a line call.
 const contacts=[]
 for(const i of [27,28]){
  if(!ok(i,.49)||!ok(i-2,.41)||q[i].y<hips.y+size*.94||q[i].y<q[i-2].y+.27*size||
    dist(q[i],q[i-2])>size*1.68||Math.abs(q[i].x-hips.x)>size*1.5)continue
  const sole=[i+2,i+4].filter(k=>ok(k,.54)&&dist(q[k],q[i])<.6*size&&q[k].y>=q[i].y-.04*size)
  for(const k of sole.length?sole:[i])contacts.push({x:p[k].x,y:p[k].y,id:k})
 }
 for(const i of arms)if(tilt>=62&&ok(i,.55)&&ok(i-2,.42)&&q[i].y>hips.y+.38*size&&q[i].y>q[i-2].y+.23*size)
  contacts.push({x:p[i].x,y:p[i].y,id:i})
 if(contacts.length)out.contacts=contacts.filter(p=>!contacts.some(q=>q.y>p.y+size*.24))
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
 if([15,16,25,26,27,28].every(i=>ok(i,.4))&&tilt<32&&conf>.5){
  out.posture=[15,16,25,26,27,28].map(i=>[(q[i].x-hips.x)/size,(q[i].y-hips.y)/size])
 }
 const knees=[25,26].filter(i=>ok(i,.32)&&dist(q[i],hips)<size*1.8&&dist(q[i],hips)>size*.22)
 if(!knees.length)return out
 const raisedKnee=knees.sort((a,b)=>q[a].y-q[b].y)[0]
 out.leg=p[raisedKnee];out.height=(hips.y-q[raisedKnee].y)/size
 const offset=(q[raisedKnee].x-hips.x)/size
 if(tilt<38&&out.height>-.53&&out.height<.35&&Math.abs(offset)>.48&&ok(raisedKnee,.38)){
  out.swing=Math.sign(offset)
  const ankle=raisedKnee+2
  if(ok(ankle,.31)&&Math.abs(q[ankle].y-hips.y)<.61*size&&Math.abs(q[ankle].x-hips.x)>1.06*size)out.stretched=true
 }
 const anchor=[27,28].find(i=>ok(i,.32)&&q[i].y>hips.y+size*1.06&&Math.abs(q[i].x-hips.x)<.8*size)
 if(anchor&&ok(anchor+2,.62)&&ok(anchor+4,.62)&&dist(q[anchor+2],q[anchor+4])>.28*size&&
    dist(q[anchor+2],q[anchor+4])<.74*size&&dist(q[anchor],q[anchor+2])<.32*size)
  out.heelLift=(q[anchor+4].y-q[anchor+2].y)/size
 if(anchor){
  out.anchor=p[anchor]
  // A missing free ankle says nothing about the visible support knee.
  // Retain a separate measurement only for a reliable hip-knee-ankle chain.
  if(raisedKnee!==anchor-2&&[anchor-4,anchor-2,anchor].every(i=>ok(i,.52))&&
     dist(q[anchor-2],q[anchor])>.45*size&&dist(q[anchor-2],q[anchor])<1.55*size&&
     q[anchor-2].y>hips.y+.37*size&&q[anchor].y>q[anchor-2].y+.34*size){
   out.plant={angle:angle(q[anchor-4],q[anchor-2],q[anchor]),side:anchor===27?'왼쪽':'오른쪽',point:p[anchor-2]}
  }
 }
 if(knees.length<2)return out
 out.wide=angle(q[25],hips,q[26])
 out.thighVisible=[23,24,25,26].every(i=>ok(i,.42))
 // Track the vertical split from the femurs even when the top ankle is briefly hidden.
 if(tilt>=58&&tilt<=112&&out.wide>=139&&q[raisedKnee].y<hips.y-.31*size&&q[51-raisedKnee].y>hips.y+.31*size){
  const top=raisedKnee+2,low=55-top
  const foot=ok(low,.3)&&q[low].y>hips.y+size*1.09&&Math.abs(q[low].x-hips.x)<.9*size
  const tip=ok(top,.3)&&q[top].y<hips.y-1.08*size
  const hands=[15,16].filter(i=>ok(i,.29)&&dist(q[i],shoulders)<size*2.35)
  // A closed ring bends the free knee intentionally. In this shape the
  // raised ankle is beside the head, not vertically above the knee.
  const ring=[0,top,raisedKnee,raisedKnee-2].every(i=>ok(i,.45))&&
   dist(q[0],q[top])<.53*size&&q[top].y>q[raisedKnee].y+.2*size&&angle(q[raisedKnee-2],q[raisedKnee],q[top])<110
  const gap=(tip||ring)&&hands.length===2?Math.min(...hands.map(i=>dist(q[i],q[top])))/size:null
  out.line={upper:p[raisedKnee],base:foot?p[low]:null,tip,gap,dir:Math.sign(shoulders.x-hips.x)}
  if(ring)out.line.ring=true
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
 // MoveNet ends at the ankle. Do not infer toe position on that model.
 if([high-2,high,high+2,high+4].every(i=>ok(i,.6))){
  const toe=q[high+4],heel=q[high+2],len=dist(heel,toe)/size
  if(len>.24&&len<.72&&dist(q[high],toe)>size*.18&&dist(q[high],heel)<size*.29)
   out.foot={angle:angle(q[high-2],q[high],toe),side:high===27?'왼쪽':'오른쪽',point:p[high+4]}
 }
 const flat=Math.abs(q[27].y-q[28].y)<size*.82
 const standing=tilt<43&&Math.abs(q[low].x-hips.x)<size*.6&&q[low].y>hips.y+size*1.16
 const held=standing&&l>=137
 const raised=held&&out.wide>153&&h>150&&q[high].y<shoulders.y
 const supported=raised&&arms.some(i=>dist(q[i],q[high])<size*.65)
 const passe=held&&Math.abs(q[high-2].y-hips.y)<.31*size&&h<85&&dist(q[high],q[low-2])<size*.55
 const elevation=Math.atan2(hips.y-q[high].y,Math.abs(q[high].x-hips.x))*180/Math.PI
 const level=held&&tilt<29&&Math.abs(elevation)<17&&Math.abs(q[high-2].y-hips.y)<size*.39&&h>=151&&Math.abs(q[high].x-hips.x)>size*1.17
 const extension=angle(q[27],hips,q[28])
 const reliable=[23,24,25,26,27,28].every(i=>ok(i,.42))
 const unassisted=raised&&tilt<24&&out.wide>=160&&extension>=155&&arms.length===2&&
  arms.every(i=>ok(i,.45)&&dist(q[i],q[high])>size*.92&&dist(q[i],q[high-2])>size*.65)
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
 return {...out,extension,weak,elevation,supportAngle:l,supportKnee:p[low-2],supportSide:low===27?'왼쪽':'오른쪽',leftBend:leg(27),rightBend:leg(28),feet:q[low].y,flat,bend:Math.min(l,h),knee:p[weak-2],leg:p[high-2],base:p[low],reliable,shape:reliable?(supported?'balance':unassisted?'uprightFree':passe?'passe':level?'horizontal':''):''}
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
// When the free leg crosses the camera axis, two knees can project to
// the same point. Require opposite extended views over the SAME planted
// foot, followed by a return. A sign change alone can be a half-turn.
export function inclinedReturn(frames){
 const sides=[]
 for(const f of frames){
  if(!f.shoulders||!f.hips||!f.size||!(f.conf>=.36))continue
  const dx=(f.shoulders.x-f.hips.x)*f.ratio/f.size
  if(f.tilt<85||f.tilt>146||Math.abs(dx)<.64||!(f.height>=.58&&f.leg?.visibility>=.38))continue
  const dir=Math.sign(dx)
  if(sides.at(-1)?.dir!==dir)sides.push({dir,rows:[]})
  sides.at(-1).rows.push(f)
 }
 const cycles=[]
 const view=f=>f.thighVisible&&f.wide>=143&&f.tilt>=88&&f.tilt<=136
 const foot=f=>view(f)&&f.reliable&&f.anchor?.visibility>=.47&&f.bend>=150&&
  f.extension>=160&&f.anchor.y>f.hips.y+f.size*1.08
 for(let i=2;i<sides.length;i++){
  const phases=sides.slice(i-2,i+1).map(a=>a.rows)
  if(phases.some(g=>g.length<2||g.at(-1).t-g[0].t<.064||
     g.some((f,j)=>j&&f.t-g[j-1].t>.25)||!g.some(view)))continue
  const [left,centre,right]=phases
  const a=left.find(foot),b=centre.find(foot),c=right.find(view)
  if(!a||!b||!c||Math.max(a.wide,b.wide)<160||!centre.some(q=>view(q)&&q!==b&&q.wide>=150)||
    b.t-a.t<.24||c.t-b.t<.24||c.t-a.t>1.75||Math.abs(b.t-a.t-(c.t-b.t))>.35)continue
  const within=frames.filter(f=>f.hips&&f.shoulders&&f.t>=a.t&&f.t<=c.t)
  // A half turn followed by unwinding crosses the same projection twice.
  // At the two crossings the shoulders should pass on opposite sides of
  // the hip line, with the torso foreshortened at both crossings.
  const crossing=(p,q)=>within.filter(f=>f.t>p.t&&f.t<q.t&&f.conf>=.27&&
   f.size<Math.max(p.size,q.size)*.82&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio<.46*a.size&&
   Math.abs(f.shoulders.y-f.hips.y)>.4*f.size)
  if(!crossing(a,b).some(u=>crossing(b,c).some(v=>
   (u.shoulders.y-u.hips.y)*(v.shoulders.y-v.hips.y)<0)))continue
  const close=(p,q)=>Math.hypot((p.x-q.x)*a.ratio,p.y-q.y)/a.size
  if(close(a.anchor,b.anchor)>.48||within.some((f,j)=>
    j&&f.t-within[j-1].t>.23||f.conf>=.42&&(
     f.tilt<56&&f.size>.66*a.size||f.floor||close(f.hips,a.hips)>1.15||
     foot(f)&&close(f.anchor,a.anchor)>.53||
     f.contacts?.some(p=>p.id<17&&Math.abs(p.y-a.anchor.y)<.2*a.size))))continue
  if(!cycles.length||cycles.at(-1).i===i-2)cycles.push({i,start:a.t,end:c.t})
 }
 if(!cycles.length)return
 return {start:cycles[0].start,end:cycles.at(-1).end,count:Math.min(10,cycles.length)}
}
// Track changing projections through short joint occlusions. Single direction changes do not count as turns.
export function rotationSequences(seq){
 const spans=[]
 const collect=(accept,gap,visit,continuous=same)=>{
  let group=[]
  for(const f of seq){
   if(!f?.shoulders||!accept(f))continue
   const a=group.at(-1)
   if(a&&(f.t-a.t>gap||!continuous(f,a)||f.t-group[0].t>16)){
    visit(group);group=[]
   }
   group.push(f)
  }
  if(group.length)visit(group)
 }
 const changes=(rows,read)=>{
  let last=-1,d=0,count=0
  for(const f of rows){
   const v=read(f)
   if(!v||v===d||f.t-last<.16)continue
   if(d)count++
   d=v;last=f.t
  }
  return count
 }
 const add=(code,rows,key,why,rotations)=>{
  const start=rows[0].t,end=rows.at(-1).t
  const at=rows.reduce((a,b)=>key(b)>key(a)?b:a)
  const p=code.startsWith('penche')?at.hips:at.leg||at.hips
  spans.push({start,end,t:at.t,x:p.x,y:p.y,code,why,...(rotations?{rotations}:{}),metric:(rotations?rotations+'회전 / ':'')+'관찰 '+(end-start).toFixed(2)+'초 / '+rows.length+'프레임'})
 }
 const centred=rows=>{
  const f=rows[Math.floor(rows.length/2)]
  return rows.filter(a=>Math.hypot((a.hips.x-f.hips.x)*f.ratio,a.hips.y-f.hips.y)<f.size*1.12).length>=rows.length*.68
 }
 const windowOf=rows=>seq.filter(a=>a.t>=rows[0].t&&a.t<=rows.at(-1).t&&a.shoulders)
 collect(f=>f.swing,.82,rows=>{
  if(rows.length<6||rows.at(-1).t-rows[0].t<1.35||!centred(rows))return
  const flips=changes(rows,f=>f.swing),extended=rows.filter(a=>a.stretched)
  if(flips<3||extended.length<3||rows.filter(f=>f.anchor).length<3)return
  const full=windowOf(rows)
  if(turns(full)<2||full.filter(f=>f.tilt>52).length>full.length*.2)return
  const clear=flips>=5&&turns(full)>=4&&extended.length>=7&&rows.filter(f=>f.anchor).length>=7&&full.at(-1).t-full[0].t>2
  const count=Math.min(10,Math.floor(flips/2),Math.floor(extended.length/2),Math.floor((rows.at(-1).t-rows[0].t)/.34))
  add(clear?'fouettePair':'fouetteSpin',rows,f=>(f.stretched?1:0)+f.conf-.04*Math.abs(f.t-rows[Math.floor(rows.length/2)].t),'다리 방향 전환 '+flips+'회. 같은 자세와 수구 기술을 확인하세요.',clear?count:undefined)
 })
 collect(f=>f.tilt>=61&&f.tilt<178&&(f.height>.25||f.wide>110||f.line||f.form==='penche'||f.anchor),.8,rows=>{
  if(rows.length<4||rows.at(-1).t-rows[0].t<.83||!centred(rows))return
  const high=rows.filter(f=>f.wide>123||f.height>.68)
  const full=windowOf(rows)
  if(high.length<2||!high.some(f=>f.wide>=140)||full.filter(f=>f.anchor).length<2)return
  const switches=changes(full,f=>f.tilt>=62&&f.tilt<152?Math.sign(f.shoulders.x-f.hips.x):0)
  if(switches<2||!full.some(f=>f.tilt>94))return
  const peaks=high.filter(f=>f.wide>=160&&f.tilt>=86)
  const repeated=peaks.some(a=>a.bend>=150&&peaks.some(b=>b.bend>=150&&b.t-a.t>.28&&b.t-a.t<1.3))
  // The far ankle can disappear behind the trunk on each half-turn. Look for
  // two opposite, supported split views and a return to the original direction.
  const opposite=peaks.filter(a=>a.anchor&&a.form==='penche'&&a.bend>=150&&a.extension>=158)
  const returning=opposite.some(a=>opposite.some(b=>{
   const direction=f=>Math.sign(f.shoulders.x-f.hips.x)
   if(b.t-a.t<.28||b.t-a.t>1.3||direction(a)===direction(b))return false
   const foot=Math.hypot((a.anchor.x-b.anchor.x)*a.ratio,a.anchor.y-b.anchor.y)
   return foot<a.size*.65&&full.some(c=>c.t-b.t>.22&&c.t-b.t<1.15&&c.tilt>=90&&c.tilt<150&&direction(a)===direction(c))
  }))
  const resolved=opposite.length&&peaks.length>=3&&peaks.at(-1).t-peaks[0].t>=1.15&&
   peaks.every(a=>a.thighVisible||a.leg?.visibility>=.55)&&peaks.filter(a=>a.anchor).length>=2&&
   full.filter(a=>a.anchor).length>=4&&full.filter(a=>a.tilt>=80).length>=full.length*.85&&
   peaks.some(a=>Math.sign(a.shoulders.x-a.hips.x)!==Math.sign(peaks[0].shoulders.x-peaks[0].hips.x))
  const clear=resolved||switches>=3&&(full.filter(f=>f.anchor).length>=5&&(peaks.length>=3||repeated&&high.length>=4&&rows.length>=10)||
    returning&&rows.length>=10&&full.filter(a=>a.tilt>=80).length>=full.length*.8)
  const halfTurns=changes(full,f=>f.tilt>82&&f.tilt<165&&f.conf>=.35?Math.sign(f.shoulders.x-f.hips.x):0)
  const count=Math.max(1,Math.min(10,Math.floor(halfTurns/2),peaks.length,Math.floor((rows.at(-1).t-rows[0].t)/.55)))
  add(clear?'pencheTurn':'pencheSpin',rows,f=>(f.wide||0)/180+f.conf*.45+(f.anchor? .25:0),'몸통 방향과 뒷다리 높이를 추적했습니다. 손 지지와 수구 기술을 확인하세요.',clear?count:undefined)
 },(a,b)=>{
  if(same(a,b))return true
  // Perspective foreshortens the torso during a turn. Keep the track only
  // across a short gap with the same hip centre and comparable scale.
  const scale=Math.max(a.size,b.size)
  return a.t-b.t<=.48&&Math.min(a.size,b.size)>.46*scale&&
   Math.hypot((a.hips.x-b.hips.x)*a.ratio,a.hips.y-b.hips.y)<scale*1.08
 })
 collect(f=>f.tilt<37&&(f.wide>125||f.height>.47||f.anchor&&f.wide==null),.38,rows=>{
  if(rows.length<5||rows.at(-1).t-rows[0].t<.58||!centred(rows))return
  const high=rows.filter(a=>a.wide>129||a.height>.6)
  if(!high.some(a=>a.wide>=130)||rows.filter(a=>a.anchor).length<3||turns(windowOf(rows))<2)return
  // A shoulder reversal alone is common during a step. Two separate
  // views of the raised leg must agree before offering a pivot.
  const supported=high.filter(a=>a.conf>=.42&&a.wide>=140&&(a.thighVisible||a.reliable)&&a.anchor)
  if(supported.length<2||supported.at(-1).t-supported[0].t<.09||!supported.some(a=>a.wide>=153))return
  add('splitSpin',rows,a=>(a.wide||0)/180+a.conf*.2,'다리를 높이 든 채 몸 방향이 바뀌었습니다. 스플릿 유지와 한 바퀴 완성을 확인하세요.')
 })
 // In a turning split the ankles may vanish in the end-on view.
 collect(f=>f.line?.base&&f.line.tip&&f.tilt<90&&f.wide>=148,.46,rows=>{
  const start=rows[0].t,end=rows.at(-1).t
  if(rows.length<3||end-start<.4||end-start>2.3||!centred(rows)||spans.some(e=>e.end>=start&&e.start<=end))return
  const high=rows.filter(a=>a.wide>=160&&a.extension>=150&&a.bend>=145)
  if(high.length<3||!high.some(a=>a.line.dir!==high[0].line.dir))return
  const base=high[0].line.base
  if(high.some(a=>Math.hypot((base.x-a.line.base.x)*a.ratio,base.y-a.line.base.y)>a.size*.58))return
  add('inclineTurn',rows,f=>f.wide/180+f.conf,'방향 전환 전후에 다리 벌림이 보입니다. 한 바퀴 완성과 손 지지를 확인하세요.')
 })
 return spans
}
// A raised leg can hide its own ankle or the supporting leg. Rebuild a
// hold from the *observed* high knees, hand/ankle contact and planted foot.
// A hidden ankle by itself supplies neither a credit nor a deduction.
function uprightHolds(seq){
 const out=[]
 let rows=[]
 const median=ns=>ns.sort((a,b)=>a-b)[Math.floor(ns.length/2)]
 const high=f=>f.anchor&&f.leg&&f.conf>=.39&&f.tilt<29&&f.wide>=147&&f.height>.57
 const finish=()=>{
  if(rows.length<5)return
  const first=rows[0],last=rows.at(-1),duration=last.t-first.t
  if(duration<.53||duration>5||turns(rows)||rows.some(f=>f.line||f.shape==='passe'))return
  const mid=rows[Math.floor(rows.length/2)],scale=median(rows.map(a=>a.size))
  const delta=(a,b)=>Math.hypot((a.x-b.x)*mid.ratio,a.y-b.y)/scale
  const peaks=rows.filter(a=>a.wide>=160&&a.height>.68&&a.thighVisible&&a.leg.visibility>=.4)
  if(peaks.length<3||peaks.at(-1).t-peaks[0].t<.23||
    rows.some(a=>delta(mid.anchor,a.anchor)>.35||delta(mid.hips,a.hips)>.42))return
  const clear=rows.filter(a=>a.supportAngle>=145&&a.bend>=145&&a.extension>=150&&a.base&&
    delta(a.base,a.anchor)<.24&&a.thighVisible)
  if(clear.length<2||!clear.some(a=>a.reliable)||clear.some(a=>a.supportSide!==clear[0].supportSide)||
    clear.at(-1).t-clear[0].t<.25||!clear.some(a=>a.wide>=160&&a.extension>=160))return
  const contact=clear.filter(a=>{
   // When one arm is hidden, the paired posture array is absent. The
   // independent balance signal still requires a measured hand/ankle
   // contact and a planted, straight leg at this exact instant.
   if(!a.posture||a.posture.length!==6)return a.shape==='balance'&&a.reliable&&a.plant?.angle>=150&&
    a.wrist?.visibility>=.42&&a.reach>1&&a.height>.75&&a.extension>=160&&a.bend>=150
   const top=a.posture[a.supportSide==='왼쪽'?5:4]
   return top[1]<-1.05&&a.posture.slice(0,2).some(([x,y])=>Math.hypot(x-top[0],y-top[1])<.44)
  })
  // One simultaneous wrist/ankle observation needs corroboration from
  // several distinct views of the same raised, straight leg.
  const reach=rows.filter(a=>a.wrist&&a.reach>.72&&Math.abs(a.wrist.x-a.leg.x)*a.ratio<.65*scale)
  if(!contact.length||reach.length<4||reach.length<rows.length*.65)return
  const span=seq.filter(a=>a.t>=first.t&&a.t<=last.t)
  // Reject a one-frame identity swap at an occlusion. The adjacent views
  // must agree on direction and bracket the bad frame within 140 ms.
  const facing=span.filter((a,i)=>{
   if(a.reliable||!(a.wide<100)||Math.abs(a.facing)<=.32)return true
   const seen=f=>Math.abs(f.facing)>=.28&&f.wide>=147
   const b=span.slice(0,i).findLast(seen),c=span.slice(i+1).find(seen)
   return !b||!c||c.t-b.t>.14||b.facing*c.facing<=0||a.facing*b.facing>=0
  })
  if(turns(facing)||span.some(a=>a.tilt>42||a.anchor&&delta(mid.anchor,a.anchor)>.48||
    a.wide<100&&a.extension>30&&a.reliable))return
  const f=contact[Math.floor(contact.length/2)],angle=Math.round(median(peaks.map(a=>a.wide)))
  const add=(code,why,metric)=>out.push({code,why,metric,t:f.t,start:first.t,end:last.t,x:f.leg.x,y:f.leg.y,action:'사이드 밸런스'})
  add('balance','지지발이 고정되고 손과 든 발목이 만납니다. 수구 기술을 확인하세요.',
   '관찰 '+duration.toFixed(2)+'초 / 다리 '+angle+'°')
  if(peaks.every(a=>a.wide<176&&Math.abs(a.wide-angle)<9)&&
     clear.some(a=>a.wide>=160&&Math.abs(Math.round(a.extension)-Math.round(a.wide))<=10)&&!clear.some(a=>a.extension>=177))
   add(angle>=170?'balanceSmall':'balanceMedium','고정 중 다리 벌림이 화면상 약 '+angle+'°입니다.','다리 '+angle+'° / 기준 180°')
  // Bound both transitions with *visible* views. The length of the
  // detected run is only a lower bound and cannot prove a short hold.
  const below=a=>a.anchor&&a.reliable&&a.wide<160&&a.extension<170&&a.tilt<35&&
   delta(mid.anchor,a.anchor)<.4&&delta(mid.hips,a.hips)<.55
  const before=seq.findLast(a=>a.t<=first.t&&a.t<peaks[0].t&&below(a))
  const after=seq.find(a=>a.t>=last.t&&a.t>peaks.at(-1).t&&below(a))
  if(before&&after&&after.t-before.t<.999&&after.t>=last.t&&before.t<=first.t){
   // Two ankles projected onto the same point can be one duplicated
   // landmark. Check that an occlusion does not conceal a longer hold.
   const continued=seq.some(a=>a.t>after.t&&a.t<after.t+.33&&a.t-first.t>=.99&&
    a.height>.57&&a.reach>.72&&a.anchor&&delta(mid.anchor,a.anchor)<.35)
   if(!continued)add('brief','고정 자세가 1초보다 짧게 관찰됐습니다.','고정 관찰 '+duration.toFixed(2)+'초')
  }
 }
 for(const f of seq){
  if(!high(f))continue
  const prev=rows.at(-1)
  if(prev&&(f.t-prev.t>.34||!same(prev,f))){finish();rows=[]}
  rows.push(f)
 }
 finish()
 return out
}

// Segment faults may be visible even if the apparatus or the number of
// turns is unresolved. Work only within one observed shape at a time.
export function executionChecks(seq,events){
 const out=[]
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
 const separated=(a,span)=>a.length>=2&&a.at(-1).t-a[0].t>=span
 const sameView=(a,b)=>same(a,b)&&a.t-b.t<.27
 const markers=events.filter(e=>bounded(e)&&(bodyCredit(e)||e.code==='brief'&&e.action==='파세 균형'||
  ['pencheSpin','splitSpin','inclineTurn','sideReview','inclineReview','levelReview'].includes(e.code)))
 for(const scene of markers){
  const {start,end,code,flight}=scene
  const rows=seq.filter(f=>f?.t>=start&&f.t<=end&&f.conf>=.36)
  const action=scene.action||rules[code]?.[1]||(['pencheSpin','splitSpin'].includes(code)?'스플릿 회전':observations[code]?.[1])
  const put=(f,key,p,why,metric,side)=>{
   if(!p||[...events,...out].some(e=>decision(e)===decision({code:key})&&e.t>=start&&e.t<=end&&
     !(flight&&e.flight&&(e.start>=end||e.end<=start))))return
   out.push({code:key,t:f.t,x:p.x,y:p.y,why,metric,action,side,start,end,flight})
  }
  const inclined=['pencheSpin','pencheTurn','inclineTurn'].includes(code)
  const pivot=inclined||['splitSpin','splitPivotFree','splitPivotHeld'].includes(code)
  // FIG 10.2 and E 2.1.3: duration and the shape are distinct. Require
  // agreement with the supporting thigh, as a tilted camera can rotate
  // the image horizontal. Use the most favourable well-seen frame.
  if(code==='passe'||code==='brief'&&scene.action==='파세 균형'){
   const hold=rows.filter(f=>f.shape==='passe'&&f.reliable&&f.thighVisible&&
    f.leg?.visibility>=.56&&f.anchor?.visibility>=.5&&f.supportAngle>=158&&
    Math.abs(f.leg.x-f.hips.x)*f.ratio>=.62*f.size&&f.tilt<=15)
   if(hold.length>=2&&separated(hold,.09)&&hold.every(f=>f.supportSide===hold[0].supportSide&&
      f.swing===hold[0].swing&&Math.hypot((f.anchor.x-hold[0].anchor.x)*f.ratio,f.anchor.y-hold[0].anchor.y)<.2*f.size)){
    const deviation=f=>Math.min(90-f.wide,Math.atan2(f.leg.y-f.hips.y,Math.abs(f.leg.x-f.hips.x)*f.ratio)*180/Math.PI)
    const f=hold.reduce((a,b)=>deviation(a)<deviation(b)?a:b)
    const degrees=Math.round(deviation(f))
   if(degrees>=5&&degrees<=20&&hold.every(g=>deviation(g)<=degrees+8)&&
       !rows.some(g=>g.thighVisible&&g.wide>=86&&g.height>-.18))
     put(f,degrees>10?'passeLower':'passeLow',f.leg,
      '지지 다리와 화면 수평선을 기준으로 비교해도 든 무릎이 골반보다 낮습니다.',
      '허벅지 수평 편차 약 '+degrees+'°')
   }
  }
  if(['balance','uprightFree','passe','horizontal'].includes(code)&&end-start>=.5){
   const front=rows.filter(a=>Number.isFinite(a.obliquity)&&a.anchor&&a.tilt<16&&a.conf>=.55&&
    a.thighVisible&&a.t>start+.035&&a.t<end-.035)
   const delta=median(front.map(a=>a.obliquity))
   const held=front.filter(a=>Math.abs(a.obliquity-delta)<6&&Math.abs(a.obliquity)>=13)
   if(Math.abs(delta)>=16&&held.length>=4&&held.length>=.78*front.length&&separated(held,.32)&&
      held.every((a,i)=>a.facing*held[0].facing>0&&(!i||sameView(a,held[i-1])))){
    const f=held[held.length>>1]
    put(f,'shoulderLevel',f.shoulders,'직립 자세에서 어깨선과 골반선의 기울기 차이가 이어졌습니다.',
     '어깨와 골반 '+Math.round(Math.abs(delta))+'° / '+held.length+'프레임')
   }
  }
  // The raised ankle can be obscured throughout an otherwise well-seen hold.
  // Require a steady support, a raised thigh, a persistent flexion on the
  // same side and a clear time span. Exclude entry/exit and intentional pliés.
  if(!flight&&end-start>=.4&&(pivot||category(scene)==='밸런스')){
   const leg=rows.filter(a=>a.plant&&a.anchor&&a.thighVisible&&a.conf>=.47&&
    (a.wide>=143&&a.height>=.45||code==='passe'&&a.shape==='passe'||code==='horizontal'&&a.shape==='horizontal')&&
    !a.floor&&a.tilt<141&&a.t>=start+.04&&a.t<=end-.04)
   const bent=leg.filter(a=>a.plant.angle>=138&&a.plant.angle<155)
   // For a subtler bend demand a second, independent check: the knee
   // stays to one side of the hip-to-ankle line while the foot is fixed.
   // Only check a high upright split, not a plié or a rotating leg.
   if(['balance','uprightFree'].includes(code)){
    const fixed=rows.filter(a=>a.thighVisible&&a.conf>=.47&&a.plant?.point?.visibility>=.71&&
     a.anchor?.visibility>=.7&&a.wide>=157&&a.height>.78&&a.tilt<13)
    const knee=fixed.filter(a=>a.plant.angle>=148&&a.plant.angle<166)
    const f=knee[knee.length>>1]
    const offset=a=>{
     const {point:p}=a.plant
     const s=(p.y-a.hips.y)/(a.anchor.y-a.hips.y)
     return (p.x-(a.hips.x+s*(a.anchor.x-a.hips.x)))*a.ratio/a.size
    }
    if(knee.length>=5&&knee.length>=.72*fixed.length&&separated(knee,.28)&&
      knee.every((a,i)=>a.plant.side===f.plant.side&&Math.abs(a.plant.angle-f.plant.angle)<9&&
       (!i||sameView(a,knee[i-1]))&&offset(a)*Math.sign(offset(f))>.09&&
       Math.hypot((a.anchor.x-f.anchor.x)*f.ratio,a.anchor.y-f.anchor.y)<.16*f.size)){
     const angle=Math.round(median(knee.map(a=>a.plant.angle)))
     if(angle<=163)put(f,'supportKnee',f.plant.point,f.plant.side+' 지지발이 고정된 채 무릎이 굽어 있습니다.',
      '지지 무릎 '+angle+'° / '+knee.length+'프레임',f.plant.side)
    }
   }
   if(bent.length>=4&&separated(bent,.28)&&bent.length>=.78*leg.length){
    const f=bent[Math.floor(bent.length/2)],side=f.plant.side
    const angle=Math.round(median(bent.map(a=>a.plant.angle)))
    const steady=leg.every((a,i)=>a.plant.side===side&&a.plant.angle<168&&
     (!i||sameView(a,leg[i-1]))&&Math.hypot((a.anchor.x-f.anchor.x)*f.ratio,a.anchor.y-f.anchor.y)<.29*f.size)
    if(steady&&bent.every(a=>Math.abs(a.plant.angle-angle)<9))
     put(f,'supportKnee',f.plant.point,side+' 지지 무릎의 굽힘이 이어집니다.','지지 무릎 '+angle+'° / '+bent.length+'프레임',side)
   }
  }
  if(pivot){
   // In profile the leg may project to less than its true height. Take
   // the strongest repeated view, never a low point during entry or exit.
   const raised=rows.filter(a=>a.thighVisible&&a.wide>=140&&a.height>.55&&a.leg?.visibility>.45&&
     (inclined?a.tilt>69&&a.tilt<152:a.tilt<32)&&!a.line?.ring)
   const clear=raised.filter(a=>a.reliable&&a.anchor&&a.bend>=147&&a.extension>140)
   const high=Math.max(...raised.map(a=>a.wide))
   const best=raised.filter(a=>high-a.wide<=6)
   const anchor=clear.find(a=>best.includes(a)&&Math.abs(a.wide-a.extension)<=15&&a.conf>.46)
   const pair=anchor&&best.some(a=>a!==anchor&&Math.abs(a.t-anchor.t)>=.06&&Math.abs(a.t-anchor.t)<.24&&
    same(a,anchor)&&Math.abs(a.tilt-anchor.tilt)<15)
   if(pair&&high<=175&&high>=160&&!rows.some(a=>a.wide>=176&&a.thighVisible)){
    const angle=Math.round(high)
    put(anchor,angle>=170?'pivotSmall':'pivotMedium',anchor.leg,'회전 중 두 장면 이상에서 다리 벌림이 약 '+angle+'°입니다.',
     '회전 중 다리 '+angle+'° / 기준 180°')
   }
   // The raised ankle is often occluded in profile. The supporting leg
   // has its own hip, knee and ankle chain, independent of that ankle.
   if(inclined&&end-start>.75){
    const views=rows.filter(f=>f.supportKnee&&f.anchor&&f.supportSide&&f.conf>=.46&&
     f.tilt>76&&f.tilt<148&&f.wide>140&&f.height>.55&&f.supportAngle>=125&&
     f.anchor.y-f.hips.y>f.size&&Math.abs(f.shoulders.x-f.hips.x)*f.ratio>f.size*.52)
    const bent=views.filter(f=>f.supportAngle<157)
    const independent=[]
    for(const f of bent)if(!independent.length||f.t-independent.at(-1).t>=.13)independent.push(f)
    if(independent.length>=3&&bent.length>=views.length*.7&&separated(independent,.52)&&
       new Set(independent.map(f=>Math.sign(f.shoulders.x-f.hips.x))).size===2){
     const f=independent[independent.length>>1],side=f.supportSide
     const consistent=independent.every(g=>g.supportSide===side&&Math.abs(g.size/f.size-1)<.33&&
      Math.hypot((g.anchor.x-f.anchor.x)*f.ratio,g.anchor.y-f.anchor.y)<.53*f.size)
     if(consistent)put(f,'supportKnee',f.supportKnee,'회전 중 몸통이 서로 다른 방향을 향할 때에도 지지 무릎이 반복해서 굽었습니다.',
      '지지 무릎 '+Math.round(median(independent.map(a=>a.supportAngle)))+'° / '+independent.length+'장면',side)
    }
   }
   const support=clear.filter(a=>a.supportKnee&&a.supportAngle<=156&&a.supportAngle>=138)
   if(support.length>=3&&separated(support,.18)&&support.length>=.62*clear.length&&support.every(a=>a.supportSide===support[0].supportSide)){
    const f=support[Math.floor(support.length/2)],angle=Math.round(median(support.map(a=>a.supportAngle)))
    put(f,'supportKnee',f.supportKnee,'회전 중 '+f.supportSide+' 지지 무릎이 굽은 상태가 이어집니다.','지지 무릎 '+angle+'°',f.supportSide)
   }
  }
  // A straight free leg in a jump or balance may have an unpointed foot.
  // Only models with actual heel/toe landmarks can produce this signal.
  if(['split','balance','uprightFree','sideHold','sideHelp','horizontal','pencheTurn','splitPivotHeld','splitPivotFree'].includes(code)){
   for(const side of ['왼쪽','오른쪽']){
    const visible=rows.filter(a=>a.foot?.side===side&&a.foot.angle>84&&a.foot.angle<141&&
     a.bend>=145&&a.reliable&&(flight?!a.anchor&&a.wide>=143&&Math.abs(a.t-scene.t)<.15:
      a.supportSide!==side&&a.anchor&&a.wide>=(code==='horizontal'?72:146)))
    if(!separated(visible,flight?.04:.19)||visible.length<(flight?2:3)||
     !visible.every((a,i)=>!i||sameView(a,visible[i-1])))continue
    const f=visible[Math.floor(visible.length/2)],angle=Math.round(median(visible.map(a=>a.foot.angle)))
    put(f,'foot',f.foot.point,side+' 발끝과 정강이가 일직선으로 펴지지 않은 모습이 이어집니다.','발목 각도 '+angle+'°',side)
   }
  }
 }
 // Group a continuous extension before picking a representative frame.
 // A fixed cooldown used to produce a new penalty every 1.6 seconds and
 // several frames of a fast arm sweep were enough at high sample rates.
 let extension=[]
 const finishArms=()=>{
  const rows=extension
  extension=[]
  if(rows.length<3||!separated(rows,.19))return
  const strong=rows.filter(f=>f.arm.min>=125&&f.arm.min<150&&f.arm.max>164&&f.conf>.52)
  if(strong.length<2||strong.length<rows.length*.55||!separated(strong,.12))return
  const angle=Math.round(median(strong.map(a=>a.arm.min)))
  const f=strong[Math.floor(strong.length/2)],arm=f.arm
  const start=rows[0].t,end=rows.at(-1).t
  const confirmed=rows.length>=4&&strong.length>=3&&end-start>=.26&&angle<150
  out.push({code:confirmed?'elbow':'armReview',t:f.t,start,end,x:arm.point.x,y:arm.point.y,side:arm.side,
   metric:'팔꿈치 '+angle+'° / '+rows.length+'프레임',action:'팔 뻗기',
   why:arm.side+' 팔꿈치가 약 '+angle+'°로 굽은 상태가 이어집니다. 양팔을 펴는 동작인지 확인하세요.'})
 }
 for(const f of seq){
  const last=extension.at(-1),a=f.arm
  if(last&&(!sameView(f,last)||a&&(a.side!==last.arm.side||a.up!==last.arm.up||a.min>=157||a.min<120||a.max<158)||
    !a&&(f.tilt>32||f.wristSide===last.arm.side&&f.elbowAngle>163)))finishArms()
  if(a&&a.min>=120&&a.min<157&&a.max>=158&&f.conf>.42)extension.push(f)
 }
 finishArms()
 // A hidden opposite wrist interrupts the paired-arm feature. Link two
 // clear, matching lateral extensions only with a continuous elbow trace.
 for(let i=0;i<seq.length;i++){
  const a=seq[i]
  const wide=f=>f.arm&&!f.arm.up&&f.arm.max>=165&&f.arm.min>=124&&f.arm.min<151&&f.conf>.54&&f.arm.point?.visibility>=.55
  if(!wide(a)||[...events,...out].some(e=>e.code==='elbow'&&a.t>=(e.start??e.t)-.23&&a.t<=(e.end??e.t)+.23))continue
  const b=seq.slice(i+1,i+12).find(f=>f.t-a.t>=.21&&f.t-a.t<=.55&&wide(f)&&f.arm.side===a.arm.side&&same(f,a))
  if(!b)continue
  const zone=seq.slice(Math.max(0,i-8),i+20).filter(f=>f.t>=a.t-.23&&f.t<=b.t+.23)
  if(zone.some(f=>f.t>=a.t&&f.t<=b.t&&(f.tilt>32||f.wristSide===a.arm.side&&f.elbowAngle>163)))continue
  const held=zone.filter(f=>same(f,a)&&f.tilt<24&&f.conf>.52&&f.wristSide===a.arm.side&&
   Math.abs(f.reach)<.4&&f.elbowAngle>=122&&f.elbowAngle<154)
  if(held.length<4||!separated(held,.32)||!held.every((f,j)=>!j||sameView(f,held[j-1])))continue
  const angle=Math.round(median(held.map(f=>f.elbowAngle)))
  const start=Math.min(a.t,held[0].t),end=Math.max(b.t,held.at(-1).t)
  const prev=out.find(e=>e.code==='elbow'&&e.side===a.arm.side&&e.end>=start&&e.start<=end)
  if(prev){prev.end=Math.max(prev.end,end);continue}
  out.push({t:a.t,start,end,x:a.arm.point.x,y:a.arm.point.y,
   code:'elbow',side:a.arm.side,action:'팔 뻗기',metric:'팔꿈치 '+angle+'° / '+held.length+'프레임',
   why:'양팔을 옆으로 뻗는 동안 '+a.arm.side+' 팔꿈치만 약 '+angle+'°로 굽은 모습이 이어집니다.'})
 }
 return out
}

// A fixed passé can be shorter than the general hold detector's window.
// Bound the *maximum* possible hold by two measured lowered positions. A
// missing ankle is allowed between full views, never a missing support.
export function shortPasses(seq,events=[]){
 const out=[]
 const fixed=f=>f.shape==='passe'&&f.reliable&&f.supportSide&&f.supportAngle>=156&&f.bend<=84&&f.leg
 const outside=f=>f.anchor&&f.conf>=.36&&f.tilt<28&&f.height<-.48&&f.wide<46&&f.bend>105
 for(const [i,a] of seq.entries()){
  if(!fixed(a)||!a.anchor||!a.swing)continue
  const matches=f=>f.anchor&&f.thighVisible&&f.leg?.visibility>=.48&&f.anchor.visibility>=.45&&
   f.conf>=.35&&f.tilt<19&&f.wide>=64&&f.wide<=106&&f.height>=-.32&&f.height<=.23&&
   f.swing===a.swing&&(f.supportSide??f.plant?.side)===a.supportSide&&
   (f.supportAngle??f.plant?.angle)>=152&&Math.abs(f.size/a.size-1)<.22&&
   Math.hypot((f.anchor.x-a.anchor.x)*a.ratio,f.anchor.y-a.anchor.y)<.18*a.size&&
   Math.hypot((f.hips.x-a.hips.x)*a.ratio,f.hips.y-a.hips.y)<.25*a.size
  const group=[]
  for(let j=i;j<seq.length&&seq[j].t-a.t<1;j++){
   const f=seq[j]
   if(!matches(f)||j>i&&f.t-seq[j-1].t>.155)break
   group.push(f)
  }
  const clear=group.filter(fixed),b=group.at(-1)
  if(clear.length<2||b.t-a.t<.095||clear.at(-1).t-a.t<.095||turns(group)||
    Math.max(...group.map(f=>f.height))-Math.min(...group.map(f=>f.height))>.18||
    Math.max(...group.map(f=>f.wide))-Math.min(...group.map(f=>f.wide))>20)continue
  const before=seq.findLast(f=>f.t<a.t&&outside(f)),after=seq.find(f=>f.t>b.t&&outside(f))
  if(!before||!after||after.t-before.t>=.999||!same(before,a)||!same(after,b))continue
  const full=seq.filter(f=>f.t>=before.t&&f.t<=after.t)
  if(full.some((f,j)=>j&&f.t-full[j-1].t>.19||f.tilt>28||f.wide>115)||
     [...events,...out].some(e=>['turn','brief','axisReview','fouetteOpen','fouetteSpin','fouettePair','fouettePasse','split','stag'].includes(e.code)&&
       (e.start??e.t)<after.t+.18&&(e.end??e.t)>before.t-.18))continue
  const f=group[group.length>>1],upper=(after.t-before.t).toFixed(2)+'초'
  out.push({code:'brief',action:'파세 균형',t:f.t,x:f.leg.x,y:f.leg.y,start:a.t,end:b.t,
   metric:'파세 최대 '+upper+' / 기준 1초',
   why:'지지발과 든 무릎이 고정됐지만 다리를 올리기 전부터 내린 뒤까지도 '+upper+'입니다.'})
 }
 return out
}

export function detect(frames){
 const events=[],candidates=[]
 let hold=[]
 let interval={}
 const add=(f,code,point,why,extra={})=>events.push({t:f.t,code,x:point.x,y:point.y,why,...interval,...extra})
 const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
 const label={balance:'다리 잡고 균형',uprightFree:'직립 스플릿 밸런스',passe:'파세 균형',horizontal:'수평 다리 균형'}
 function splitErrors(rows,mid,action){
  const clear=rows.filter(a=>a.reliable&&a.supportSide===mid.supportSide&&a.wide>=155&&a.extension>142)
  if(clear.length<4||clear.length<rows.length*.55||clear.at(-1).t-clear[0].t<.34)return
  const held=clear.filter(a=>a.wide>=160&&a.wide<=175&&Math.abs(a.extension-a.wide)<11)
  const angle=Math.round(median(held.map(a=>a.wide)))
  if(held.length>=4&&held.length>=clear.length*.75&&!clear.some(a=>a.wide>=178)&&held.filter(a=>Math.abs(a.wide-angle)<6).length>=held.length*.8){
   const f=held[Math.floor(held.length/2)]
   add(f,angle>=170?'balanceSmall':'balanceMedium',f.leg,'고정 중 화면상 다리 벌림이 약 '+angle+'°입니다. 촬영 각도를 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
  }
  const bent=clear.filter(a=>a.weak&&a.bend>=128&&a.bend<156&&a.knee)
  if(bent.length>=3&&bent.length>=clear.length*.65&&bent.every(a=>a.weak===bent[0].weak)){
   const f=bent[Math.floor(bent.length/2)],n=Math.round(median(bent.map(a=>a.bend))),side=f.weak===27?'왼쪽':'오른쪽'
   if(side!==f.supportSide||mid.line)add(f,side===f.supportSide?'supportKnee':'knee',f.knee,side+' 무릎이 약 '+n+'°로 굽은 상태가 이어집니다.',{action,side,metric:'무릎 '+n+'°'})
  }
 }
 function close(){
  if(hold.length>=3){
   interval={start:hold[0].t,end:hold.at(-1).t}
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
    if(stable)add(mid,'turn',mid.base,'어깨 방향이 '+flips+'번 바뀌었습니다. 완성한 회전 수와 발꿈치를 확인하세요.',{action:'파세 피벗',rotations:Math.min(10,Math.floor(flips/2))})
    else add(mid,'axisReview',mid.base,'어깨 방향이 바뀌는 동안 지지발 위치도 움직였습니다.',{action:'파세 피벗'})
   }else if(!flips&&stable){
    if(certain&&(duration>=1||short&&duration>=.55&&hold.length>=5&&hold.every(a=>a.reliable))){
     if(mid.shape==='balance'||mid.shape==='uprightFree')splitErrors(hold,mid,action)
     add(mid,mid.shape,mid.leg,seconds+' 고정했습니다. '+(level?'옆이나 뒤로 든 자세인지, ':'')+'발꿈치와 수구 기술을 확인하세요.',{action,metric})
    }else if(level&&duration>=.32)add(mid,'levelReview',mid.leg,'다리와 수평선의 차이 약 '+Math.round(Math.abs(mid.elevation))+'°',{action,metric})
    if(short&&certain&&(mid.shape!=='uprightFree'||duration>=.55&&hold.length>=5))
     add(mid,'brief',mid.leg,'관찰된 고정 시간은 '+seconds+'입니다. 1초까지 '+(1-duration).toFixed(2)+'초 남았습니다.',{action,metric})
    if(duration>=.42&&bent.length>=3&&bent.length>=hold.length*.56){
     const f=bent[Math.floor(bent.length/2)],n=Math.round(median(bent.map(a=>a.supportAngle)))
     add(f,'supportKnee',f.supportKnee,f.supportSide+' 지지 무릎이 약 '+n+'°로 굽은 상태가 이어졌습니다.',{action,side:f.supportSide,metric:'지지 무릎 '+n+'° / 고정 '+seconds})
    }
   }
  }
  hold=[];interval={}
 }
 const seq=frames.filter(Boolean)
 // Avoid interpreting a cartwheel, a kick or a single swapped joint as a held balance.
 let line=[]
 function checkLine(){
  if(line.length<4)return
  const duration=line.at(-1).t-line[0].t
  const shortView=duration<.36
  if(shortView&&(duration<.245||line.length<5||line.filter(a=>a.line.tip&&a.line.base&&a.wide>=160&&a.conf>=.43).length<4))return
  if(line.filter(a=>a.form==='penche').length>=line.length*.55)return
  const mid=line[Math.floor(line.length/2)],feet=line.filter(f=>f.line.base),total=line.length
  const peak=line.filter(f=>f.wide>=160)
  const shape=peak.length>=3?peak:line
  const width=median(shape.map(f=>f.wide)),tilt=median(shape.map(f=>f.tilt))
  const bent=line.filter(f=>f.line.ring)
  const ring=bent.length>=3&&bent.length>=total*.55
  const tipCount=line.filter(f=>ring?f.line.ring:f.line.tip).length
  const x=median(feet.map(f=>f.line.base.x)),y=median(feet.map(f=>f.line.base.y))
  const fixed=feet.filter(f=>Math.hypot((f.line.base.x-x)*f.ratio,f.line.base.y-y)<mid.size*.48).length
  if(shortView){
   const outside=f=>same(f,mid)&&(f.tilt<52||f.thighVisible&&f.wide<125)
   const before=seq.findLast(a=>a.t<line[0].t&&outside(a)),after=seq.find(a=>a.t>line.at(-1).t&&outside(a))
   if(!before||!after||after.t-before.t>=1||fixed<4||Math.abs(90-tilt)>24||
      line.filter(a=>Math.abs(a.tilt-tilt)<8).length<total*.75)return
   const span={start:line[0].t,end:line.at(-1).t,action:'수평 스플릿'}
   const seconds=(after.t-before.t).toFixed(2)
   add(mid,'inclineReview',mid.line.upper,'상체를 기울이고 다리를 벌렸습니다. 방향과 손의 보조를 확인하세요.',span)
   add(mid,'brief',mid.shoulders,'자세에 들어가기 전부터 풀린 뒤까지 '+seconds+'초입니다.',{...span,metric:'고정 가능 시간 '+seconds+'초 미만'})
   return
  }
  const held=total>=5&&duration>=.54&&width>=160&&Math.abs(90-tilt)<=20&&fixed>=Math.max(3,total*.55)&&tipCount>=total*.45
  const free=line.filter(f=>f.line.gap!=null&&f.line.gap>.68).length
  const helped=line.filter(f=>f.line.gap!=null&&f.line.gap<.44).length
  const ringSupported=bent.filter(a=>a.line.gap>.68&&a.reliable&&a.line.base&&a.wide>=160&&a.supportAngle>=150)
  const code=ring?held&&!helped&&ringSupported.length>=Math.max(4,total*.65)?'ringFree':'inclineReview':
   held&&free>=Math.max(3,total*.45)&&!helped?'sideHold':held&&helped>=Math.max(3,total*.5)?'sideHelp':'sideReview'
  const metric='다리 '+Math.round(width)+'° / 수평 편차 '+Math.round(Math.abs(90-tilt))+'° / 관찰 '+duration.toFixed(2)+'초'
  interval={start:line[0].t,end:line.at(-1).t}
  const extra={action:ring?'링 밸런스':'상체 수평 스플릿',metric}
  const at=ring?bent[Math.floor(bent.length/2)]:mid
  add(at,code,at.line.upper,ring?'뒷다리가 굽고 발목이 머리에 가깝습니다. 머리 접촉과 손 보조, 수구 기술을 확인하세요.':
   code==='sideReview'?'상체를 기울인 스플릿입니다. 지지발과 손 위치를 확인하세요.':(code==='sideHelp'?'손이 발목에 가깝습니다. ':'손과 발목이 떨어져 있습니다. ')+'옆으로 든 다리와 발꿈치, 수구 기술을 확인하세요.',extra)
  if(held&&!ring)splitErrors(shape,mid,extra.action)
  const dev=Math.round(Math.abs(90-tilt))
  const large=dev>20&&dev<=30&&fixed>=total*.7&&tipCount>=3&&peak.length>=5&&
    peak.filter(f=>Math.abs(f.tilt-90)>20).length>=Math.ceil(peak.length*.6)
  // The two shoulder/hip centres determine trunk deviation independently of wrist occlusion.
  if(duration>=.55&&peak.length>=3&&tipCount>=1&&fixed>=3&&dev>=6&&(dev<=20||large)&&
     peak.filter(f=>Math.abs(f.tilt-tilt)<=5&&Math.abs(f.tilt-90)>=5).length>=Math.ceil(peak.length*(large ? .66 : .75))){
   add(mid,large?'torsoLarge':dev<=10?'torsoSmall':'torsoMedium',mid.shoulders,'수평 자세라면 화면상 약 '+dev+'° 차이가 납니다. 카메라 기울기를 확인하세요.',{...extra,metric:'상체 수평 편차 '+dev+'° / 다리 '+Math.round(width)+'°'})
  }
  if(!held&&!large&&duration<.88&&dev<=20&&peak.length>=3&&fixed>=3&&tipCount>=2&&width>=160){
   const outside=f=>same(f,mid)&&(f.tilt<52||f.thighVisible&&f.wide<125)
   const before=seq.findLast(a=>a.t<line[0].t&&outside(a)),after=seq.find(a=>a.t>line.at(-1).t&&outside(a))
   if(before&&after&&after.t-before.t<.999&&line[0].t-before.t<.3&&after.t-line.at(-1).t<.3)
    add(mid,'brief',mid.shoulders,'고정 자세 전후를 포함해 '+(after.t-before.t).toFixed(2)+'초입니다. 지지발과 유지 시간을 확인하세요.',extra)
  }
  if(held&&duration<.88&&line[0].t>.25&&seq.at(-1).t-line.at(-1).t>.25&&total>=5&&line.every(f=>f.conf>.43)){
   const edges=seq.filter(f=>Math.min(Math.abs(f.t-line[0].t),Math.abs(f.t-line.at(-1).t))<.2&&f.wide<139)
   if(edges.some(f=>f.t<line[0].t)&&edges.some(f=>f.t>line.at(-1).t))add(mid,'brief',mid.shoulders,'상체와 다리가 함께 고정된 구간은 '+duration.toFixed(2)+'초입니다.',extra)
  }
  interval={}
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
  const ground=a=>!a.form?.startsWith('floor')&&a.feet-a.hips.y>.86*a.size&&a.feet>f.feet+f.size*.52&&a.hips.y>f.hips.y+.09*f.size
  const spread=a=>Math.min(a.wide,a.extension+12)
  const aloft=(a,depth=.82)=>!a.anchor&&a.feet<a.hips.y+depth*a.size&&a.tilt<35&&a.bend>=150&&
   a.extension>=148&&a.wide>=150&&Math.abs(a.wide-a.extension)<13
  const tilted=aloft(f)&&f.reliable&&f.thighVisible
  // The hips may be above both feet but one leg projects diagonally.
  // Require independent thigh observations, two complete airborne views
  // and visible ground on each side before accepting an angled split.
  const diagonal=a=>a.thighVisible&&a.reliable&&!a.anchor&&a.conf>=.5&&a.tilt<29&&a.wide>=160&&
    a.extension>=148&&a.bend>=150&&a.feet<a.hips.y+.55*a.size&&Math.abs(a.wide-a.extension)<22
  const legs=diagonal(f)?near.filter(a=>a.thighVisible&&a.conf>=.49&&a.tilt<32&&!a.anchor&&
    Math.abs(a.t-f.t)<.135&&a.wide>=155&&Math.abs(a.wide-f.wide)<10):[]
  const paired=legs.length>=3&&legs.some(a=>a!==f&&diagonal(a)&&Math.abs(f.t-a.t)>=.04)&&
    legs.some(a=>Math.abs(a.extension-a.wide)<=15)&&
    [1,-1].every(sign=>near.some(a=>ground(a)&&a.anchor&&a.hips.y>f.hips.y+.22*f.size&&(a.t-f.t)*sign>0))
  const jump=(f.flat||tilted||paired)&&f.reliable!==false&&near.some(a=>a.t<f.t&&ground(a))&&near.some(a=>a.t>f.t&&ground(a))&&!(f.tilt>65)
  // A neighbouring view just before landing may show the foot lower.
  // This can corroborate a clear apex but cannot establish flight by itself.
  const flight=near.filter(a=>(a.flat||aloft(a)||paired&&diagonal(a)||tilted&&Math.abs(f.t-a.t)<.08&&aloft(a,1.24)&&a.wide>=156&&a.conf>.48)&&a.reliable!==false&&a.bend>=125&&Math.abs(a.t-f.t)<.29&&!(a.tilt>65))
  if(jump&&f.wide>=145&&f.bend>=125&&!flight.some(a=>spread(a)>spread(f))){
   const launch=near.findLast(a=>a.t<f.t&&ground(a)),land=near.find(a=>a.t>f.t&&ground(a))
   interval={start:launch.t,end:land.t,flight:true}
   const adjacent=flight.filter(a=>a!==f&&Math.abs(f.t-a.t)<.16&&a.wide>=128)
   // A strong apex can be bracketed by two weaker views. Neither weak
   // view alone can confer difficulty or trigger a knee correction.
   const flanks=tilted?near.filter(a=>a!==f&&a.reliable===false&&a.conf>.39&&aloft(a,1.2)&&
    Math.abs(f.t-a.t)<.13&&Math.abs(a.wide-f.wide)<14):[]
   const bracketed=flanks.some(a=>aloft(a))&&flanks.some(a=>a.t<f.t)&&flanks.some(a=>a.t>f.t)
   const bent=adjacent.some(a=>(f.weak===27?a.leftBend:a.rightBend)<160)
   const side=f.weak===27?'왼쪽':'오른쪽',action='스플릿 도약'
   if(f.bend<157&&bent)add(f,'knee',f.knee,'공중에서 '+side+' 무릎 각도가 약 '+Math.round(f.bend)+'°입니다.',{action,side,metric:'무릎 '+Math.round(f.bend)+'°'})
   const angle=Math.round(f.wide)
   const confirmed=(bracketed||adjacent.some(a=>a.wide>=145&&a.bend>=137))&&f.extension>=143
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
    const covered=paired&&legs.every(a=>a.wide<=175)||bracketed||bracket(repeated)||thighs.length>=3&&bracket(thighs)&&!near.some(a=>Math.abs(a.t-f.t)<.112&&a.thighVisible&&a.wide>175)
    if(angle<=175&&(consistent.length&&Math.abs(f.wide-f.extension)<=15||covered)){
     add(f,angle>=170?'splitSmall':'splitMedium',f.leg,'화면에서 180°보다 약 '+(180-angle)+'° 부족합니다. 촬영 각도를 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
    }else if(angle<=175){
     add(f,'splitReview',f.leg,'허벅지 각도 약 '+angle+'°입니다. 발목과 허벅지의 측정 차이를 확인하세요.',{action,metric:'다리 '+angle+'° / 기준 180°'})
    }
   }
  }
  interval={}
  if(!f.shoulders||near.length<3)continue
  const peers=near.filter(a=>Math.abs(f.t-a.t)<.33&&a!==f)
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
  // At a cartwheel's apex one ankle often disappears behind the trunk.
  // Require the shoulders to pass across the hips, repeated wrist support,
  // and an independently visible split before naming the inversion.
  if(f.tilt>=134&&f.wide>=125&&f.reach<-.55&&f.wrist&&f.conf>=.38){
   const zone=near.filter(a=>a.shoulders&&a.conf>=.31)
   const entry=zone.findLast(a=>a.t<f.t&&a.tilt<110),exit=zone.find(a=>a.t>f.t&&a.tilt<110)
   if(entry&&exit&&(entry.shoulders.x-entry.hips.x)*(exit.shoulders.x-exit.hips.x)<0){
    const span=zone.filter(a=>a.t>=entry.t&&a.t<=exit.t)
    const support=span.filter(a=>a.tilt>=127&&a.wrist&&a.reach<-.55)
    if(support.length>=3&&support.at(-1).t-support[0].t>=.17&&support.some(a=>a.tilt>=154)&&
       span.every((a,i)=>!i||a.t-span[i-1].t<=.27))
     offer('cartwheel',f.hips,10+f.wide/180,'손목이 아래에 있는 동안 골반 위로 다리가 넘어갑니다. 손 지지 순서를 확인하세요.')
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
 // If the free ankle crosses the standing leg, bridge the missing joint
 // with continuous knee-height and support observations in body coordinates.
 let folded=[]
 function finishPasse(){
  if(folded.length<3)return
  const start=folded[0].t,end=folded.at(-1).t
  if(end-start<.21||turns(folded)||events.some(e=>e.t>=start-.22&&e.t<=end+.22&&['turn','passe','axisReview'].includes(e.code)))return
  const seen=folded.filter(a=>a.bend<82&&a.extension<29&&a.supportAngle>=138&&a.leg)
  if(seen.length<3||seen.at(-1).t-seen[0].t<.21||!seen.every(a=>a.supportSide===seen[0].supportSide)){
   const weak=folded.filter(a=>a.bend<82&&a.extension<38&&a.supportAngle>=135&&a.leg)
   if(seen.length&&weak.length>=2&&weak.at(-1).t-weak[0].t>=.45&&folded.length>=6&&
     weak.every(a=>a.supportSide===weak[0].supportSide)&&folded.every(a=>a.conf>=.32&&a.tilt<18)){
    const at=folded[Math.floor(folded.length/2)]
    if(at.leg)add(at,'passeForm',at.leg,'든 무릎과 지지발은 이어지지만 중간에 발목이 가려졌습니다.',{start,end,action:'파세 균형'})
   }
   return
  }
  const mid=seen[Math.floor(seen.length/2)]
  const offsets=folded.map(a=>(a.anchor.x-a.hips.x)*a.ratio/a.size)
  if(Math.max(...offsets)-Math.min(...offsets)>.86)return
  const stable=folded.length>=5&&end-start>=.54&&seen.at(-1).t-seen[0].t>=.27&&
   seen.filter(a=>a.supportAngle>=156&&a.extension<25).length>=3&&seen.some(a=>a.reliable)&&
   folded.filter(a=>Math.abs(a.height)<.29).length>=folded.length*.75&&
   folded.every(a=>a.extension==null||a.extension<30)&&Math.abs(median(offsets))<.3
  const metric='파세 '+(end-start).toFixed(2)+'초 / 무릎 '+Math.round(median(seen.map(a=>a.bend)))+'°'
  add(mid,stable?'passe':'passeForm',mid.leg,'든 무릎과 지지발 위치가 이어집니다. 발꿈치와 수구 동작을 확인하세요.',{start,end,metric,action:'파세 균형'})
  const outside=a=>a.wide<48&&a.bend>105&&a.anchor&&same(a,mid)
  const before=seq.findLast(a=>a.t<start&&outside(a)),after=seq.find(a=>a.t>end&&outside(a))
  if(stable&&before&&after&&after.t-before.t<.999&&!events.some(e=>e.code==='brief'&&e.t>=start&&e.t<=end))
   add(mid,'brief',mid.leg,'진입 전부터 해제 후까지 '+(after.t-before.t).toFixed(2)+'초입니다.',{start,end,metric,action:'파세 균형'})
 }
 for(const f of seq){
  const last=folded.at(-1)
  if(last&&(f.t-last.t>.24||!same(last,f)||f.tilt>=35||f.wide<44||f.extension>40)){
   finishPasse();folded=[]
  }
  if(f.anchor&&f.tilt<24&&f.wide>=53&&f.wide<112&&Math.abs(f.height)<.38)folded.push(f)
 }
 finishPasse()
 events.push(...shortPasses(seq,events))
 for(const held of uprightHolds(seq)){
  const overlaps=e=>e.t>=held.start-.2&&e.t<=held.end+.2
  if(held.code==='balance'){
   // Use the entire hold rather than a short, visible fragment. Keep
   // independent joint errors, but replace the fragment's duration ruling.
   const conflict=events.some(e=>overlaps(e)&&bodyCredit(e)&&e.code!=='balance')
   if(conflict)continue
   for(let j=events.length-1;j>=0;j--){
    const e=events[j]
    if(overlaps(e)&&e.action==='다리 잡고 균형'&&['balance','brief'].includes(e.code)&&
       e.start>=held.start-.05&&e.end<=held.end+.05)events.splice(j,1)
   }
  }else if(events.some(e=>overlaps(e)&&bodyCredit(e)&&e.code!=='balance'))continue
  if(!events.some(e=>overlaps(e)&&decision(e)===decision(held)))events.push(held)
 }
 for(const spin of rotationSequences(seq)){
  const within=e=>e.t>=spin.start-.16&&e.t<=spin.end+.16
  if(events.some(e=>within(e)&&['turn','split','passe'].includes(e.code)))continue
  // A possible spin must not erase a measured hold or a knee fault.
  if(!bodyCredit(spin)){
   if(!events.some(e=>within(e)&&bodyCredit(e)))events.push(spin)
   continue
  }
  for(let j=events.length-1;j>=0;j--){
   if(within(events[j])&&(['balanceSmall','balanceMedium'].includes(events[j].code)||['supportKnee','knee'].includes(events[j].code)&&events[j].action!=='스플릿 도약')){events.splice(j,1);continue}
   if(within(events[j])&&['sideHold','sideHelp','ringFree','sideReview','inclineReview','torsoSmall','torsoMedium','torsoLarge','brief','horizontal','levelReview','balance','uprightFree'].includes(events[j].code))events.splice(j,1)
  }
  events.push(spin)
  if(spin.code==='fouettePair'){
   // Ignore the first component, foreshortened legs and a single low extension.
   const open=seq.filter(a=>a.t>spin.start+(spin.end-spin.start)/spin.rotations&&a.t<=spin.end&&
    a.reliable&&a.stretched&&a.anchor&&a.bend>=150&&a.tilt<22&&Math.abs(a.elevation)<21)
   const low=open.filter(a=>a.elevation< -6)
   if(low.length>=4&&low.length>=open.length*.7&&low.at(-1).t-low[0].t>.75&&low.some(a=>a.swing!==low[0].swing)){
    const dev=Math.round(median(low.map(a=>-a.elevation)))
    const at=low.reduce((a,b)=>Math.abs(a.elevation+dev)<Math.abs(b.elevation+dev)?a:b)
    if(at.leg)add(at,dev<=10?'legLow':'legLower',at.leg,'다리를 뻗은 순간 수평보다 약 '+dev+'° 낮은 모습이 반복됩니다. 촬영 각도를 확인하세요.',{start:spin.start,end:spin.end,metric:'수평 편차 '+dev+'°',action:'포에테 피벗'})
   }
  }
 }
 // Reaching for the floor could be deliberate. Require a deep dip and
 // a return to standing, and never infer an apparatus loss from posture alone.
 const pickup=f=>f.anchor&&f.wrist&&f.tilt>=87&&f.tilt<=119&&f.wide<46&&f.reach<-.68&&
  Math.abs(f.wrist.y-f.anchor.y)<f.size*.45
 for(const [i,f] of seq.entries()){
  if(!pickup(f)||events.some(e=>Math.abs(e.t-f.t)<1.1))continue
  const near=seq.slice(Math.max(0,i-20),i+21).filter(a=>Math.abs(f.t-a.t)<.86&&same(a,f))
  const hands=near.filter(a=>pickup(a)&&Math.abs(a.t-f.t)<.3)
  if(hands.length<2||hands.at(-1).t-hands[0].t<.08||near.some(a=>a.tilt>132||a.wide>103))continue
  const upright=a=>a.anchor&&a.tilt<35
  const before=near.findLast(a=>a.t<hands[0].t&&upright(a)),after=near.find(a=>a.t>hands.at(-1).t&&upright(a))
  if(!before||!after)continue
  const mid=hands.reduce((a,b)=>Math.abs(a.wrist.y-a.anchor.y)<Math.abs(b.wrist.y-b.anchor.y)?a:b)
  add(mid,'dropReview',mid.wrist,'손이 바닥 가까이 내려갔다가 올라왔습니다. 수구를 놓쳤는지 확인하세요.',{start:before.t,end:after.t})
 }
 // A pause can be choreography. Require movement on both sides and leave it unscored.
 const quiet=f=>f.posture&&!f.shape&&f.wide<54&&f.height<-.45
 const delta=(a,b)=>Math.max(...a.posture.map(([x,y],i)=>Math.hypot(x-b.posture[i][0],y-b.posture[i][1])))
 let still=[]
 function checkPause(){
  if(still.length<5)return
  const a=still[0],b=still.at(-1),mid=still[Math.floor(still.length/2)]
  if(b.t-a.t<.87||b.t-a.t>4||a.t-seq[0].t<3||seq.at(-1).t-b.t<3)return
  const moved=(p,d)=>seq.some(f=>f.posture&&same(f,p)&&(f.t-p.t)*d>0&&(f.t-p.t)*d<.6&&delta(f,p)>.55)
  if(moved(a,-1)&&moved(b,1)&&!events.some(e=>Math.abs(e.t-mid.t)<1))
   add(mid,'flowReview',mid.hips,'두 동작 사이에서 멈췄습니다. 음악에 맞춘 정지인지 확인하세요.',{metric:'정지 '+(b.t-a.t).toFixed(2)+'초'})
 }
 for(const f of seq){
  const a=still[0]
  if(a&&(!quiet(f)||f.t-still.at(-1).t>.26||!same(a,f)||delta(f,a)>.25||Math.hypot((f.hips.x-a.hips.x)*f.ratio,f.hips.y-a.hips.y)>a.size*.25)){
   checkPause();still=[]
  }
  if(quiet(f))still.push(f)
 }
 // An elevated foot may overlap the face. Track the trunk through the gap.
 for(const [i,f] of seq.entries()){
  if(!f.shoulders||f.tilt<60||f.tilt>106||events.some(e=>Math.abs(f.t-e.t)<1.1||f.t>=e.start&&f.t<=e.end))continue
  const dir=Math.sign(f.shoulders.x-f.hips.x)
  const zone=seq.slice(Math.max(0,i-28),i+29).filter(a=>same(a,f)&&Math.abs(a.t-f.t)<1.25)
  const outside=a=>a.tilt<58||a.thighVisible&&a.anchor&&a.wide<120&&a.bend>=145
  const near=zone.filter(a=>!outside(a)&&a.tilt<=109&&Math.sign(a.shoulders.x-a.hips.x)===dir&&Math.abs(a.t-f.t)<.65)
  if(near.length<4||near.some((a,j)=>j&&a.t-near[j-1].t>.26))continue
  const start=near[0].t,end=near.at(-1).t
  if(end-start<.38||near.filter(a=>Math.abs(a.tilt-f.tilt)<12).length<near.length*.6)continue
  const high=near.filter(a=>a.line?.base&&a.wide>=150)
  const split=high.length>=2&&high.some(a=>a.line.tip)&&high.some(a=>a.wide>=160)
  const rise=zone.filter(a=>a.t<start&&a.t>start-.5&&a.tilt<56&&a.anchor&&a.wide>=83&&a.bend>=146)
  const lower=zone.filter(a=>a.t>end&&a.t<end+.5&&a.tilt<56&&a.anchor&&a.wide>=40)
  if(!split&&!(rise.some(a=>a.wide>=125)&&rise.length>=2&&lower.length&&near.length>=5))continue
  const peak=split?high.reduce((a,b)=>a.wide>b.wide?a:b):near[Math.floor(near.length/2)]
  if(events.some(e=>Math.abs(peak.t-e.t)<1.1))continue
  const metric='상체 기울임 '+(end-start).toFixed(2)+'초 / 다리 일부 가림'
  interval={start,end}
  add(peak,'inclineReview',peak.shoulders,'상체를 기울인 동안 다리가 가려졌습니다. 스플릿 방향과 손 지지를 확인하세요.',{metric})
  // The shoulder and hip centres stay visible even if one ankle is hidden.
  const uprightBase=near.filter(a=>a.anchor&&a.conf>=.43&&Math.abs(a.tilt-90)<=20)
  if(split&&end-start>=.52&&uprightBase.length>=5&&uprightBase.length>=near.length*.8){
   const tilt=median(uprightBase.map(a=>a.tilt)),dev=Math.round(Math.abs(90-tilt))
   const consistent=uprightBase.filter(a=>Math.abs(a.tilt-tilt)<6&&Math.abs(a.tilt-90)>5&&
    Math.hypot((a.anchor.x-high[0].line.base.x)*a.ratio,a.anchor.y-high[0].line.base.y)<a.size*.45)
   if(dev>=6&&consistent.length>=Math.ceil(uprightBase.length*.8))
    add(peak,dev<=10?'torsoSmall':'torsoMedium',peak.shoulders,'수평 자세에서 상체 편차가 약 '+dev+'° 이어졌습니다. 촬영 각도를 확인하세요.',{metric:'상체 수평 편차 '+dev+'°',action:'수평 스플릿'})
  }
  // Bound duration only with visible entry and exit, never mere disappearance.
  const before=zone.findLast(a=>a.t<start&&outside(a)),after=zone.find(a=>a.t>end&&outside(a))
  if(split&&before&&after&&after.t-before.t<.999&&near.length>=5&&near.some(a=>a.tilt>=72)&&
     Math.hypot((high[0].line.base.x-high.at(-1).line.base.x)*f.ratio,high[0].line.base.y-high.at(-1).line.base.y)<f.size*.4)
   add(peak,'brief',peak.shoulders,'자세 진입 전부터 해제 후까지 '+(after.t-before.t).toFixed(2)+'초입니다. 고정 시간을 확인하세요.',{action:'수평 스플릿',metric})
  interval={}
 }
 // A leg in line with the face may be visible only at the entry or exit.
 // Connect a real split to nearby knee and supporting-foot measurements.
 // They identify a review scene only, never the value or the hold duration.
 for(const [i,f] of seq.entries()){
  if(!f.line?.tip||f.wide<158||f.tilt<60||f.tilt>103||!(f.conf>=.34)||!f.shoulders||
     events.some(e=>Math.abs(e.t-f.t)<1.1||f.t>=e.start-.25&&f.t<=e.end+.25))continue
  const zone=seq.slice(Math.max(0,i-32),i+33).filter(a=>a.shoulders&&Math.abs(a.t-f.t)<.83&&
   Math.abs(a.tilt-f.tilt)<17&&a.tilt>=58&&Math.sign(a.shoulders.x-a.hips.x)===f.line.dir&&same(a,f)&&
   Math.hypot((a.hips.x-f.hips.x)*f.ratio,a.hips.y-f.hips.y)<f.size*.68)
  const adjacent=(a,b)=>a.t-b.t<=.25&&!(a.thighVisible&&a.wide<110)&&!(b.thighVisible&&b.wide<110)
  let lo=zone.indexOf(f),hi=lo
  if(lo<0)continue
  while(lo>0&&adjacent(zone[lo],zone[lo-1]))lo--
  while(hi+1<zone.length&&adjacent(zone[hi+1],zone[hi]))hi++
  const rows=zone.slice(lo,hi+1),start=rows[0].t,end=rows.at(-1).t
  if(rows.length<5||end-start<.42)continue
  const high=rows.filter(a=>a.height>=.62&&a.leg&&a.conf>=.29)
  const legs=rows.filter(a=>a.wide>=148&&a.anchor&&a.extension>=150)
  const fixed=rows.filter(a=>a.anchor&&f.anchor&&Math.hypot((a.anchor.x-f.anchor.x)*f.ratio,a.anchor.y-f.anchor.y)<.45*f.size)
  const continuous=high.length>=4&&high.at(-1).t-high[0].t>=.3&&high.some(a=>a.anchor)
  const supported=legs.length>=2&&legs.at(-1).t-legs[0].t>=.14&&fixed.length>=4&&fixed.at(-1).t-fixed[0].t>=.35
  if(!continuous&&!supported)continue
  const metric='다리 '+Math.round(f.wide)+'° / 상체 관찰 '+(end-start).toFixed(2)+'초'
  add(f,'inclineReview',f.line.upper,continuous?'높이 든 무릎이 이어지지만 발목이 가려집니다. 다리 방향과 링 자세, 손 보조를 확인하세요.':
   '지지발이 고정된 상태에서 다리 벌림이 보입니다. 손 보조와 스플릿 유지 시간을 확인하세요.',{start,end,metric})
 }
 events.push(...executionChecks(seq,events))
 for(const c of candidates.sort((a,b)=>b.weight-a.weight)){
  if(!events.some(a=>a.start!=null&&c.t>=a.start-.28&&c.t<=a.end+.28||Math.abs(a.t-c.t)<(a.code===c.code?2.3:1.05)))events.push(c)
 }
 return validEvents(events,Infinity,true)
}

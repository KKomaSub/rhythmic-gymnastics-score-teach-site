// Inspect the two arm outlines at shoulder-height ball reversals.
// Collect short, thin rays leading away from the shoulders, on either
// side of the athlete. Ignore the sphere itself and sharp sign edges.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
export function armRays(img,disks){
 const out=[]
 for(const [j,[x,y,r,q]] of disks.entries()){
  if(Math.abs(x)>24||y> -19||y< -40||q<48)continue
  const rays=[]
  const value=(u,v)=>{
   const k=4*((72+v)*144+(72+u))
   return img[k+3]?(img[k]+2*img[k+1]+img[k+2])/4:-1
  }
  for(const sign of [-1,1]){
   for(let origin=-9;origin<=9;origin+=2)for(let elev=3;elev<=13;elev++){
    const c=Math.cos(elev*.1)*sign,s=-Math.sin(elev*.1)
    let hits=0,score=0,miss=0,last
    for(let k=5;k<=30;k++){
     const u=Math.round(x+origin+c*k),v=Math.round(y+9+s*k)
     if(Math.abs(u)>64||v< -65)break
     if((u-x)**2+(v-y)**2<=(r+1)**2)continue
     const z=value(u,v),w=Math.round(-s*4),h=Math.round(c*4)
     const a=value(u-w,v-h),b=value(u+w,v+h)
     const contrast=Math.min(Math.abs(z-a),Math.abs(z-b))
     if(a<0||b<0||z<25||z>194||contrast<16||(z-a)*(z-b)<=0){
      if(++miss>6)break
      continue
     }
     miss=0;hits++
     score+=Math.min(68,contrast)
     if(k<15||v>y-4||hits<7||Math.hypot(u-x,v-y)<r+4)continue
     last={u,v,score:Math.round(score/10+hits),hits,k,sign,origin}
    }
    if(last)rays.push(last)
   }
  }
  rays.sort((a,b)=>b.score-a.score)
  let pair
  for(const p of rays){
   const z=rays.find(z=>z!==p&&Math.hypot(z.u-p.u,z.v-p.v)>=12&&Math.abs(z.origin-p.origin)>=6&&
    Math.sign(z.origin-p.origin)===Math.sign(z.u-p.u)&&Math.abs(z.v-p.v)<15&&z.k>=16&&p.k>=16)
   if(!z||pair&&z.score+p.score<=pair.score)continue
   pair={score:p.score+z.score,a:p.u<z.u?p:z,b:p.u<z.u?z:p}
  }
  if(pair)out.push([j,...[pair.a,pair.b].flatMap(p=>[p.u,p.v,p.hits])])
 }
 return out
}
const during=(lo,hi)=>p=>p.t>=lo-1e-6&&p.t<=hi+1e-6
const elapsed=g=>g.length?g.at(-1).t-g[0].t:0
const spread=a=>Math.max(...a)-Math.min(...a)
const gap=(p,q,r)=>Math.hypot((p.x-q.x)*r,p.y-q.y)
function observe(p,ball){
 const [u,v]=ball
 return {x:p.x+u*p.s/(24*p.ratio),y:p.y+v*p.s/24,t:p.t}
}
// Compound DA. A high catch + a continuous second base may share ONE
// criterion. Do not reuse the rebound as another DA or count a bounce
// that could be a hand save. Check the raw flight, both arm silhouettes,
// the outgoing flight and the return to the athlete independently.
export function reboundArcs(d,rows,arcs,matching,events){
 const out=[]
 if(!d.balls?.length||d.cycle==='2022')return out
 for(const {g,top} of arcs){
  if(g.length<20||elapsed(g)<1.12)continue
  const a=g[0],z=g.at(-1)
  if(events.some(e=>/^(risk|daCatch|daBall|daThrow|drop|catch|fall|support|step|handReview)/.test(e.code)&&
    (e.start??e.t)<=z.t+.76&&(e.end??e.t)>=a.t-.2))continue
  const part=d.frames.filter(during(a.t,z.t))
  if(part.length<10||part.some((f,j)=>f.tilt>51||j&&f.t-part[j-1].t>.232))continue
  const signs=part.filter(f=>Math.abs(f.facing)>.34).map(p=>Math.sign(p.facing))
  if(signs.length<4||signs.filter((v,j)=>j&&v!==signs[j-1]).length>=2)continue
  const band=rows.filter(during(z.t-.04,z.t+.98))
  const path=[]
  for(const p of band){
   const j=p.disks.findIndex(q=>matching(q)&&q[3]>=48&&q[1]<-12)
   if(j<0)continue
   const q=p.disks[j]
   path.push({...observe(p,q),p,q,arms:p.arms?.find(v=>v[0]===j)})
  }
  for(let j=1;j<path.length-7;j++){
   const prior=path[j-1],b=path[j],next=path[j+1]
   const {p,q,arms}=b,s=p.s,r=p.ratio
   if(!arms||b.t-z.t>.34||b.t-z.t<.076||b.y-top.y<8*s||Math.abs(b.x-z.x)*r>1.11*s||
     Math.abs(b.t-p.f.t)>.065||p.f.conf<.34||!p.f.anchor||gap(b,p.f.shoulders,r)>.66*s||
     b.y>=p.f.shoulders.y||b.y<p.f.shoulders.y-.65*s||Math.abs(q[0]-p.shoulder.u)>9||
     Math.min(arms[3],arms[6])<7||Math.abs(arms[1]-arms[4])<11||
     Math.min(dist(q,arms.slice(1,3)),dist(q,arms.slice(4,6)))<q[2]+5||
     b.t-prior.t>.065||next.t-b.t>.065||b.y-prior.y<.34*s||b.y-next.y<.14*s||
     Math.abs(prior.x-b.x)*r>.32*s||Math.abs(next.x-b.x)*r>.32*s)continue
   const contact=d.balls.filter(during(z.t-.04,b.t+.15))
   if(contact.length<3||!contact.some(q=>q.clearArms&&q.free&&q.t<b.t)||
     contact.some(q=>q.held||q.forearm||q.gap<.58||q.quality<19)||
     !contact.some(q=>q.hand!=null&&Math.abs(q.t-b.t)<=.08&&q.gap>.75&&gap(q,b,r)<.52*s))continue
   const arc=path.slice(j).filter(during(b.t,b.t+.69))
   if(arc.length<10||elapsed(arc)<.42||arc.some((q,k)=>Math.abs(q.p.s/s-1)>.33||
     k&&(q.t-arc[k-1].t>.108||gap(q,arc[k-1],r)>.62*s)))continue
   const apex=arc.reduce((p,q)=>p.y<=q.y?p:q)
   if(apex.t-b.t<.14||arc.at(-1).t-apex.t<.095||b.y-apex.y<.54*s||arc.at(-1).y-apex.y<.19*s||
     arc.some((q,j)=>j&&(q.y-arc[j-1].y)*Math.sign(apex.t-q.t)>.18*s))continue
   const catchEnd=d.balls.find(q=>q.t>apex.t&&q.t<b.t+1.23&&q.held&&q.quality>=22&&q.gap<.39&&
    gap(q,arc.at(-1),r)<1.36*s)
   if(!catchEnd)continue
   out.push({code:'daCatchRebound',start:b.t,end:next.t,t:b.t,x:b.x,y:b.y,radius:.22*s,
    criteria:['withoutHands'],samples:g.length+arc.length+1,
    metric:'높은 궤적 '+g.length+'장 / 양팔 분리 / 재상승과 회수',
    why:'가슴 높이에서 볼이 두 팔 끝과 떨어진 채 바로 튀어 올라 다시 잡혔습니다. 높은 받기와 반동을 한 건으로 계산했습니다. 팔 안쪽에 먼저 닿았는지 확인하세요.'})
   break
  }
 }
 return out
}

// Isolated split during a high ball flight. The flight is handling ONCE,
// never a reason to add a throw DA. Require a measured release and
// recovery, a stationary support, a sustained shape and its two edges.
export function flightBalance(d,rows,arcs,events,rules){
 if(d.cycle==='2022'||d.type!=='볼'||!d.balls?.length||!d.frames?.length)return []
 for(const {g,top} of arcs){
  const a=g[0],z=g.at(-1)
  if(g.length<22||elapsed(g)<1.25||events.some(e=>
    (e.start??e.t)<=z.t+.27&&(e.end??e.t)>=a.t-.26&&
    (rules[e.code]?.[2]>0&&rules[e.code][0]!=='수구'||/^(risk|drop|fall|support|handReview|catch[23])/.test(e.code))))continue
  const shapes=d.frames.filter(during(a.t,z.t-.12)).filter(f=>f.conf>=.3&&f.tilt<30&&
    f.anchor&&f.height>.58&&f.wide>=160&&f.anchor.y-f.hips.y>1.3*f.size)
  if(shapes.length<4||elapsed(shapes)<.29||elapsed(shapes)>2.2||
    !shapes.some(f=>f.shape==='balance')||!shapes.some(f=>f.wide>=170)||
    shapes.some((p,i)=>i&&p.t-shapes[i-1].t>.145))continue
  const s=mid(shapes.map(p=>p.size)),p=shapes[shapes.length>>1],r=p.ratio
  if(p.hips.y-top.y<8.2*s||Math.abs(a.x-p.hips.x)*r>1.35*s||
    spread(shapes.map(f=>f.anchor.x))*r>.45*s||spread(shapes.map(f=>f.anchor.y))>.38*s||
    spread(shapes.map(f=>f.hips.x))*r>.6*s||!shapes.some(q=>q.supportAngle>163))continue
  const start=shapes[0].t,end=shapes.at(-1).t
  const proof=rows.filter(during(start,end)).filter(q=>q.column?.[0]>=22&&q.column[4]>=29&&
    q.column[3]>=19&&q.column[7]>=19&&Math.abs(q.column[5]-q.column[1])<=6)
  if(proof.length<6||elapsed(proof)<.26||proof.some((q,j)=>j&&q.t-proof[j-1].t>.12))continue
  const before=d.frames.findLast(f=>f.t<start&&f.t>=start-.5&&f.anchor&&f.conf>=.43&&f.wide<141)
  const after=d.frames.find(f=>f.t>end&&f.t<=Math.min(end+.51,z.t-.06)&&f.anchor&&f.conf>=.38&&f.wide<141)
  if(!before||!after||!d.balls.some(q=>during(a.t-.38,a.t+.04)(q)&&q.held&&q.quality>=21)||
    !d.balls.some(q=>during(z.t-.04,z.t+.1)(q)&&q.quality>=23&&gap(q,z,r)<.62*s)||
    !d.balls.some(q=>during(z.t,z.t+1.22)(q)&&q.held&&q.quality>=22)||
    events.some(e=>/^drop|^fall/.test(e.code)&&during(z.t-.1,z.t+1.45)(e)))continue
  const out=[{code:'balance',t:p.t,start,end,x:p.hips.x,y:p.hips.y,
   metric:'높은 비행 '+g.length+'장 / 세로 다리 '+proof.length+'장 / 지지발 고정',
   why:'높은 던지기 아래에서 다리를 잡은 스플릿 자세를 유지했습니다. 던지기와 회수, 지지발을 대조했습니다. 비행 중 단독 난도는 한 번만 반영합니다.'}]
  if(after.t-before.t<.999&&!events.some(e=>e.code==='brief'&&during(start-.2,end+.2)(e))){
   out.push({code:'brief',start,end,t:p.t,x:p.hips.x,y:p.hips.y,action:'사이드 밸런스',
    metric:'진입 전부터 이탈 후까지 '+(after.t-before.t).toFixed(2)+'초',
    why:'다리를 올리기 전과 내린 뒤를 포함해도 고정이 1초보다 짧았습니다.'})
  }
  return out
 }
 return []
}

// A side view of a rebound off the upper back differs from a frontal
// chest rebound. Require a descending object in the stabilised crop,
// 3 separate full-frame disk measurements on the reversal, a second
// upward path in the crop, and a supported bend with a trailing wrist.
// Do not interpolate a trajectory through a change of camera.
export function dorsalRebounds(d,rows,arcs,events){
 if(d.type!=='볼'||d.cycle==='2022'||!d.objectView?.disks?.length)return []
 const out=[]
 for(const {g,top} of arcs){
  const z=g.at(-1),a=g[0]
  if(g.length<21||elapsed(g)<1.25||g.some((v,j)=>j&&v.t-g[j-1].t>.215)||
    events.some(e=>/^(risk|daCatch|daBall|daThrow|drop|catch|fall|handReview|support|step)/.test(e.code)&&
      (e.start??e.t)<=z.t+1.6&&(e.end??e.t)>=a.t-.18))continue
  const nearby=rows.filter(during(z.t-.11,z.t+.64))
  for(const p of nearby){
   const {f,t,s,ratio:r}=p
   if(t-z.t<.07||t-z.t>.39||Math.abs(f.t-t)>.026||f.tilt<64||f.tilt>94||
     !f.anchor||!f.wrist||f.conf<.32||f.hips.y-top.y<9*s||
     Math.abs(f.hips.x-z.x)*r>1.44*s||Math.abs(p.shoulder.u)<17)continue
   const sign=Math.sign(p.shoulder.u)
   const bend=d.frames.filter(during(t-.245,t+.15))
   if(bend.length<4||bend[0].tilt>55||f.tilt-bend[0].tilt<17||
     bend.some((q,j)=>!q.anchor||!q.wrist||Math.abs(q.size/s-1)>.28||q.conf<.31||
       sign*(q.hips.x-q.wrist.x)*r<.34*s||gap(q.wrist,q.shoulders,r)<1.23*s||
       j&&q.t-bend[j-1].t>.124)||!bend.at(-1).wrists?.length||bend.at(-1).t-t<.075)continue
   const trace=d.objectView.disks.filter(during(t-.015,t+.122)).filter(q=>
    q.q>=27&&q.r>=.15*s&&q.r<=.39*s&&Math.abs(q.x-p.x)*r<=.92*s&&
    (q.x-p.x)*sign>0&&q.y<f.shoulders.y&&q.y>f.hips.y-1.7*s)
   if(trace.length!==3||trace[0].t>t+.015||elapsed(trace)<.088||
      trace.some((q,j)=>j&&(trace[j-1].y-q.y<.14*s||gap(trace[j-1],q,r)>.81*s))||
      gap(trace[0],f.shoulders,r)>.76*s||gap(trace[0],f.wrist,r)<1.06*s||
      Math.abs(trace[0].x-z.x)*r>.98*s||trace[0].y-z.y<2.2*s)continue
   const dark=nearby.flatMap(q=>q.disks.filter(([u,v,radius,w,R,G,B])=>w>=54&&v<-29&&
    radius>=4&&radius<=9&&Math.max(R,G,B)<157&&Math.max(R,G,B)-Math.min(R,G,B)<52)
    .map(ball=>({...observe(q,ball),ball})))
   const incoming=dark.find(q=>q.t<t-.06&&q.t>=t-.17&&trace[0].y-q.y>1.15*s&&
    Math.abs(q.x-z.x)*r<.95*s&&gap(q,trace[0],r)<3*s)
   const tail=dark.filter(q=>q.t>=t+.08&&q.t<t+.23&&Math.abs(q.x-trace[0].x)*r<.58*s)
   if(!incoming||tail.length<2||elapsed(tail)<.04||tail.at(-1).y>tail[0].y-.32*s||
      gap(tail[0],trace.at(-1),r)>.59*s||trace[0].y-tail.at(-1).y<1.25*s)continue
   const end=tail.at(-1).t
   if(nearby.filter(during(incoming.t,end)).some((q,j,h)=>Math.abs(q.s/s-1)>.32||
      j&&(q.t-h[j-1].t>.073||gap(q,h[j-1],r)>.45*s)))continue
   const later=d.frames.filter(during(end+.05,end+1.35))
   if(!later.some(f=>f.conf>=.48&&f.wrist&&f.anchor)||later.some(f=>f.tilt>116))continue
   out.push({code:'daCatchRebound',t,x:trace[0].x,y:trace[0].y,start:t-.15,end,
    criteria:['withoutHands'],samples:g.length+1+trace.length+tail.length,
    metric:'높은 궤적 '+g.length+'장 / 등 위 반동 / 두 영상 크기로 확인',
    why:'볼이 상체 뒤로 내려와 등 위에서 방향을 바꾸고 다시 올라갔습니다. 손목은 뒤로 뻗어 있었습니다. 높은 받기와 반동을 한 건으로 계산했습니다. 가려진 반대쪽 팔의 접촉은 확인하세요.'})
   break
  }
 }
 return out
}

// Profile view: the hands sweep forward on the same side of the chest.
// The ordinary detector's "held" flag is a 2-D distance to a projected
// wrist. At a collision, use visible outline ends and a new localisation
// instead. A measured hand at the reversal still vetoes this path.
export function chestReturn(d,fall,rise,path){
 const p=fall.at(-1),s=p.s,r=p.ratio
 if(!d.returnView?.length||!p.arms?.length||!p.f.anchor||p.f.conf<.35||
   p.f.tilt<43||p.f.tilt>104||Math.abs(p.f.t-p.t)>.055||
   Math.abs(p.u-p.shoulder.u)>9||p.v>=p.shoulder.v-5||p.v<p.shoulder.v-16||
   Math.abs(p.u)<9||p.quality<60||fall.at(-2).t<p.t-.107||rise[1].t>p.t+.065)return false
 const at=q=>observe(q,[q.u,q.v])
 const hit=at(p),up=at(rise[1]),down=at(fall.at(-2)),sgn=Math.sign(p.u)
 if(hit.y-up.y<.106*s||hit.y-down.y<.39*s||Math.abs(up.x-hit.x)*r>.33*s||
    Math.abs(down.x-hit.x)*r>.41*s||p.hands.some(h=>Math.hypot(h.u-p.u,h.v-p.v)<12))return false
 const ball=p.disks.find(a=>a[0]===p.u&&a[1]===p.v)
 if(!ball||!p.arms.some(([i,x,y,n,u,v,m])=>{
  // Either ray can be the nearer arm. Both must originate near the
  // upper trunk and extend away from the ball, past the turning point.
  const origin=p.disks[i]
  return origin&&Math.abs(origin[0]-p.u)<=14&&Math.abs(origin[1]-p.v)<=7&&
   n>=9&&m>=9&&Math.abs(x-u)>=13&&[[x,y],[u,v]].every(([a,b])=>
    (p.u-a)*sgn>6&&b<=p.v-6&&Math.hypot(a-p.u,b-p.v)>=ball[2]+9)
 }))return false
 const unique=d.returnView.filter(during(p.t-.12,p.t+.52)).flatMap(q=>{
  const a=path.find(v=>Math.abs(q.t-v.t)<.017)
  if(!a||Math.abs(q.s/s-1)>.24)return []
  const disk=q.disks.find(b=>b[3]>=58&&gap(at(a),observe({...q,ratio:r},b),r)<.21*s&&
    Math.abs((ball[4]-ball[5])-(b[4]-b[5]))+Math.abs((ball[6]-ball[5])-(b[6]-b[5]))<125)
  return disk?[{...q,disk}]:[]
 })
 const centre=unique.find(q=>Math.abs(q.t-p.t)<.017)
 if(!centre||centre.hands.some(h=>dist(h,centre.disk)<centre.disk[2]+6)||
   !unique.some(q=>q.t<p.t-.035&&q.disk[1]<centre.disk[1]-9)||
   !unique.some(q=>q.t>p.t+.03&&q.t<p.t+.077&&q.disk[1]<centre.disk[1]-2)||
   unique.length<7||elapsed(unique)<.42)return false
 const arc=path.filter(during(p.t,p.t+.55)).map(at)
 if(arc.length<8||arc.some((a,i)=>i&&(a.t-arc[i-1].t>.106||gap(a,arc[i-1],r)>.54*s)))return false
 const peak=arc.reduce((a,b)=>a.y<b.y?a:b)
 if(peak.t-p.t<.14||hit.y-peak.y<.51*s||arc.at(-1).y-peak.y<.14*s)return false
 const contacts=d.balls.filter(during(p.t-.05,p.t+.11))
 if(!contacts.length||contacts.some(q=>q.forearm||q.both))return false
 const free=d.balls.filter(during(p.t+.12,peak.t+.17)).filter(q=>q.free&&q.clearArms&&q.quality>=19&&
  arc.some(a=>Math.abs(a.t-q.t)<.035&&gap(q,a,r)<.42*s))
 const caught=d.balls.filter(during(peak.t+.11,peak.t+.78)).filter(q=>q.held&&q.gap<.39&&q.quality>=20&&
   gap(q,arc.at(-1),r)<1.33*s)
 return free.length>=2&&caught.length>=2&&caught[1].t-caught[0].t<=.16
}

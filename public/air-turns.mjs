// Compact appearance descriptor for a distant athlete. Mean chroma
// differences are less affected by zoom and exposure than raw texture.
// Compare regions on the torso only; use an independent mat silhouette
// and the pose track before treating recurrence as a turn.
export function jersey(img){
 const out=[]
 for(const [y0,y1] of [[47,55],[53,64],[62,71]]){
  let r=0,g=0,b=0,n=0
  for(let y=y0;y<y1;y++)for(let x=68;x<77;x++){
   const k=(144*y+x)*4
   if(!img[k+3])continue
   r+=img[k];g+=img[k+1];b+=img[k+2];n++
  }
  if(n<(y1-y0)*8)return
  out.push(Math.round((r+2*g+b)/(4*n)),Math.round((g-r)/n),Math.round((g-b)/n))
 }
 return out
}
export function validJersey(p){
 return Array.isArray(p)&&p.length===9&&p.every((v,i)=>Number.isInteger(v)&&v>=(i%3?-255:0)&&v<=255)
}
function similarity(a,b){
 let err=0
 for(let j=0;j<a.length;j++)err+=Math.min(52,Math.abs(a[j]-b[j]))*(j%3?1:.45)
 return err
}
// Require the front-back contrast to recur on BOTH revolutions, with
// 3 or more observations of each facing and two full intervening cycles.
export function viewCycles(rows){
 let best
 for(let i=0;i+12<rows.length;i++)for(let step=6;step<=12;step++){
  const half=Math.round(step/2)
  const seq=rows.slice(i,i+step*2+1)
  if(seq.length!==step*2+1||seq.some((p,j)=>!p.jersey||j&&Math.abs(p.t-seq[j-1].t-.05)>.012))continue
  const a=seq.map(p=>p.jersey)
  const full=[],back=[]
  for(let j=0;j<=step;j++){
   full.push(similarity(a[j],a[j+step]))
   back.push(similarity(a[j],a[j+half]))
   back.push(similarity(a[j+half],a[j+step]))
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
  const score=mean(back)/Math.max(10,mean(full))
  const opposite=Math.min(...[0,step].flatMap(k=>[similarity(a[k],a[k+half]),similarity(a[k+half],a[k+step])]))
  const drift=Math.max(full[0],full[half],full.at(-1),similarity(a[0],a.at(-1)))
  if(score<1.35||opposite<27||opposite<1.04*drift||mean(back)<28)continue
  if(!best||score>best.score)best={start:seq[0].t,end:seq.at(-1).t,step,score}
 }
 return best
}
const within=(a,b)=>p=>p.t>=a-1e-6&&p.t<=b+1e-6
const median=a=>[...a].sort((p,q)=>p-q)[a.length>>1]
const gap=(a,b,r)=>Math.hypot((a.x-b.x)*r,a.y-b.y)
// Alternating the legs while running towards the camera can swap the
// left/right labels repeatedly without the upper body actually turning.
export function runningConflict(part,rows){
 const up=part.filter(f=>f.reach>.48&&f.tilt<22)
 if(up.length<part.length*.68||up.filter(f=>f.wide>36).length<3)return false
 const samples=rows.filter(q=>q.jersey)
 return samples.length>=19&&samples.length>=rows.length*.88&&!viewCycles(rows)
}
function ballControl(d,a,z,s,r,rows){
 const track=d.balls?.filter(p=>p.quality>=18&&p.size>s*.61&&p.size<1.6*s)
 if(!track?.length)return
 const rising=track.filter(within(a.t-.15,a.t+.45))
 const down=track.filter(within(z.t-.44,z.t+.23))
 if(rising.length<4||down.length<4||rising[0].y-rising.at(-1).y<3*s||
   down.at(-1).y-down[0].y<3*s||Math.abs(down.at(-1).x-z.x)*r>1.8*s||
   !track.some(p=>p.held&&p.t<a.t&&a.t-p.t<.72&&Math.abs(p.x-a.x)*r<2.2*s))return
 for(const [path,dir] of [[rising,-1],[down,1]]){
  if(path.some((p,i)=>i&&(p.t-path[i-1].t>.16||dir*(p.y-path[i-1].y)<-.35*s||
    Math.abs(p.x-path[i-1].x)*r>1.55*s)))return
 }
 // Confirm that the descending ball slows at the torso, remains in a
 // narrow area, and moves with the receiver. A gap at the catch, even
 // with a subsequent floor recovery, stays available for review only.
 const q=down.at(-1),last=down.at(-2)
 if(q.by< -1.4||q.by>.52||q.y-last.y>1.07*s||last.by>-.72)return
 const local=rows.filter(within(q.t-.17,q.t+.32))
 const contact=local.filter(p=>p.disks.some(([u,v,radius,w])=>w>=50&&radius>=4&&radius<=9&&Math.abs(u)<=12&&v>=-32&&v<=2))
 const arm=d.frames.find(f=>f.t>q.t&&f.t<q.t+.45&&f.wrist&&gap(f.wrist,q,r)<.85*s)
 if(contact.length>=3&&contact[0].t<q.t&&contact.at(-1).t>q.t+.09&&arm)return arm.t
}
export function recoveredCycles(d,paths,events,rules){
 if(!['곤봉','볼'].includes(d.type)||d.cycle==='2022')return []
 const out=[],r=d.w/d.h
 for(const {g,top,peak} of paths){
  const a=g[0],z=g.at(-1)
  if(g.length<23||z.t-a.t<1.32||Math.min(peak-a.t,z.t-peak)<.48||
    g.some((p,j)=>j&&p.t-g[j-1].t>.23))continue
  const part=d.frames.filter(within(a.t-.02,z.t+.02))
  const rows=d.actionView.filter(within(a.t,z.t))
  const c=viewCycles(rows)
  if(!c||part.length<11||c.start>peak+.12||c.end<peak-.12)continue
  const s=median(part.map(f=>f.size)),y=median(part.map(f=>f.hips.y))
  if(s>.085||y-top.y<9.25*s||Math.abs(a.x-part[0].hips.x)*r>3.8*s||
    Math.abs(z.x-part.at(-1).hips.x)*r>2.75*s)continue
  if([...events,...out].some(e=>(e.start??e.t)<=z.t+.5&&(e.end??e.t)>=a.t-.18&&
   (rules[e.code]?.[2]>0||/^(risk|flightReview|catch|drop|step|support|fall|handReview)/.test(e.code))))continue
  const body=part.filter(within(c.start-.05,c.end+.05))
  if(body.length<6||body.some((p,j)=>p.tilt>31||Math.abs(p.size/s-1)>.43||
    j&&(p.t-body[j-1].t>.215||gap(p.hips,body[j-1].hips,r)>1.35*s))||
    body.filter(f=>f.anchor&&f.anchor.y-f.hips.y>.92*s).length<body.length*.68)continue
  const narrow=body.filter(p=>Math.abs(p.facing)<.24)
  const broad=body.filter(p=>Math.abs(p.facing)>.37)
  if(narrow.length<2||broad.length<2||broad.at(-1).t-broad[0].t<.47*c.step*.05)continue
  const contact=d.type==='볼'&&ballControl(d,a,z,s,r,rows.concat(d.actionView.filter(q=>q.t>z.t&&q.t<=z.t+.7)))
  const metric='높은 궤적 '+g.length+'장 / 상체 방향 두 주기 '+(c.end-c.start).toFixed(2)+'초'
  const event={start:a.t,t:top.t,x:top.x,y:top.y,end:contact||z.t,metric}
  const prior=[...events,...out].filter(e=>e.code==='risk'&&!e.seated&&!e.linkedRoll&&!e.axisRelease)
  if(contact&&!prior.length){
   out.push({...event,code:'risk',why:'높은 볼의 상승과 하강 사이에서 상체 앞뒤의 색 변화가 두 번 반복됐습니다. 어깨 폭과 지지발, 감속한 볼과 손목의 위치를 대조했습니다. 회전 완성과 손 접촉 시점을 확인하세요.'})
  }else out.push({...event,code:'flightReview',why:contact?'앞선 회전과 기술이 다른지 확인하세요.':'공중에서 두 회전의 단서가 있습니다. 수구가 손에 돌아오는 구간이 불분명해 점수를 보류했습니다.'})
 }
 return out
}

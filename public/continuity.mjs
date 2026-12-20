// Athlete-centred 144px crops. All lengths below are in 1/24 torso
// units. Estimate opposite sides of a hoop separately. A single edge or
// a missing detection never proves that a rotating hoop turned edge-on.
const range=a=>Math.max(...a)-Math.min(...a)
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
export function rimGeometry(px){
 const g=new Int16Array(144*58)
 for(let k=0;k<g.length;k++){
  const j=k*4
  g[k]=px[j+3]?(px[j]+2*px[j+1]+px[j+2])>>2:-1
 }
 const rows=[]
 for(let y=5;y<55;y+=2){
  const row=[]
  for(let x=5;x<139;x++){
   const k=144*y+x,a=g[k]
   if(a<0||g[k-4]<0||g[k+4]<0)continue
   const p=a-g[k-4],q=a-g[k+4]
   if(p*q<310||Math.min(Math.abs(p),Math.abs(q))<12||Math.abs(p-q)>Math.abs(p+q)*.65)continue
   if(p>0?a<g[k-1]||a<=g[k+1]:a>g[k-1]||a>=g[k+1])continue
   row.push(x-72)
  }
  rows.push(row.length<=11?row:[])
 }
 // Opposite chords must converge towards the crown. Fit the centre and
 // radius from chord intersections and test their support in other rows.
 const pairs=[]
 for(let j=0;j<rows.length;j++){
  const row=rows[j]
  for(const x of row)for(const z of row)if(z-x>=14&&z-x<=81)
   pairs.push({x,z,y:2*j-67,c:(x+z)/2,r:(z-x)/2})
 }
 let circle=[],best=0,trials=0
 const seen=new Set()
 for(let j=0;j<pairs.length&&trials<180;j++)for(let k=j+1;k<pairs.length;k++){
  const a=pairs[j],b=pairs[k]
  if(b.y-a.y<8||Math.abs(a.c-b.c)>4)continue
  const y=Math.round((a.y+b.y+(b.r*b.r-a.r*a.r)/(b.y-a.y))/2),x=Math.round((a.c+b.c)/2)
  const r=Math.round(Math.hypot(a.r,y-a.y))
  if(r<15||r>40||y< -69||y> -12||Math.abs(y+r)>23)continue
  const hash=((x+72)*80-y)*44+r
  if(seen.has(hash))continue
  seen.add(hash);trials++
  let l=0,h=0,both=0,error=0,first=99,last=-99
  for(let n=0;n<rows.length;n++){
   const dy=2*n-67-y,rr=r*r-dy*dy
   if(rr<30)continue
   const d=Math.sqrt(rr)
   let west=8,east=8
   for(const u of rows[n]){
    west=Math.min(west,Math.abs(u-x+d))
    east=Math.min(east,Math.abs(u-x-d))
   }
   if(west<=2.8){l++;error+=west}
   if(east<=2.8){h++;error+=east}
   if(west<=2.8&&east<=2.8){both++;first=Math.min(first,n);last=n}
  }
  if(both<3||last-first<4||Math.min(l,h)<4||l+h<13)continue
  const quality=(l+h)+2*both-.36*error
  if(quality>best){circle=[x,y,r,l,h,both];best=quality}
 }
 let blade=[],needle=0
 // Return a narrow projection only if the shaft is visible across a
 // significant part of the projected diameter and the sides are clear.
 for(let j=0;j<14;j++)for(const x of rows[j]){
  if(Math.abs(x)>39)continue
  for(let q=-7;q<=7;q++){
   let hit=0,wide=0,last=0
   for(let k=j;k<rows.length;k++){
    const u=x+(k-j)*q*.2
    let centre=false,flank=false
    for(let z of rows[k]){
     const r=Math.abs(z-u)
     if(r<2.9)centre=true
     if(r>=10&&r<=24)flank=true
    }
    if(centre){hit++;last=k}
    if(flank)wide++
   }
   const score=hit-.6*wide
   if(hit>=9&&last-j>=10&&score>needle){
    needle=score;blade=[Math.round(x+(last-j)*q*.1),2*j-67,q,hit,wide]
   }
  }
 }
 // One side disappears against some backgrounds. Store the two
 // intersecting upper arcs for checking motion through foreshortening.
 const arch=[]
 for(let j=1;j<rows.length;j+=2){
  const band=rows.slice(j-1,j+2).flat().sort((x,y)=>x-y)
  const coherent=band.filter(x=>band.some(y=>Math.abs(x-y)<=2&&x!==y)||band.indexOf(x)!==band.lastIndexOf(x))
  arch.push(coherent.length>=2?[coherent[0],coherent.at(-1)]:[])
 }
 return [circle,blade,arch]
}
const tuple=(a,limits)=>Array.isArray(a)&&a.length===limits.length&&a.every((v,i)=>Number.isInteger(v)&&v>=limits[i][0]&&v<=limits[i][1])
export function validRimGeometry(v){
 return Array.isArray(v)&&v.length===3&&Array.isArray(v[0])&&Array.isArray(v[1])&&
  (!v[0].length||tuple(v[0],[[-67,66],[-69,-12],[15,40],[4,25],[4,25],[3,25]])&&v[0][5]<=Math.min(v[0][3],v[0][4]))&&
  (!v[1].length||tuple(v[1],[[-56,56],[-67,-41],[-7,7],[9,25],[0,25]]))&&
  Array.isArray(v[2])&&v[2].length===12&&v[2].every(q=>Array.isArray(q)&&
  (!q.length||tuple(q,[[-67,66],[-67,66]])&&q[0]<=q[1]))
}
const within=(start,end)=>p=>p.t>=start-.00001&&p.t<=end+.00001
const length=g=>g.at(-1).t-g[0].t
const abs=Math.abs
function connected(points,gap){
 const result=[]
 for(const p of points){
  const a=result.at(-1)?.at(-1)
  if(!a||p.t-a.t>gap||p.s/a.s>1.25||p.s/a.s<.8||abs(p.x-a.x)*p.ratio>.87*p.s||abs(p.y-a.y)>.61*p.s)result.push([])
  result.at(-1).push(p)
 }
 return result
}
const ringAt=(p,c)=>({x:p.x+c[0]*p.s/24/p.ratio,y:p.y+c[1]*p.s/24,radius:c[2]*p.s/24})
const location=(g,p)=>({t:p.t,start:g[0].t,end:g.at(-1).t,samples:g.length})
const resting=p=>p.rim&&p.f.conf>=.24&&!p.f.anchor&&p.f.hips.y>.48&&
 abs(p.f.tilt-90)<37&&abs(p.shoulder.u)>14&&abs(p.shoulder.v)<17
function onMat(g){
 return new Set(g.map(p=>p.f.t)).size>=4&&range(g.map(p=>p.y))<med(g.map(p=>p.s))*.5&&
  range(g.map(p=>p.x))*g[0].ratio<med(g.map(p=>p.s))*1.1&&
  g.every(p=>p.shoulder.u*g[0].shoulder.u>0)&&g.some(p=>p.f.leg&&abs(p.f.leg.y-p.y)<p.s*.67)
}
function spin(g){
 const edge=g.filter(({rim:[,[x,y,s,n,w]]})=>n>=11&&w<=5&&y<=-41&&abs(x)<23)
 for(const a of edge)for(const b of edge){
  const dt=b.t-a.t
  if(dt<.13||dt>.31||abs(b.rim[1][0]-a.rim[1][0])>12)continue
  const z=edge.find(p=>abs(p.t-b.t-dt)<.06&&p.t-b.t>.13&&abs(p.rim[1][0]-a.rim[1][0])<13)
  if(!z)continue
  const seq=g.filter(within(a.t,z.t))
  if(seq.length<7||!onMat(seq)||!seq.some(p=>p.f.leg&&p.f.leg.y<p.y-.15*p.s))continue
  const peak=(l,r)=>seq.find(p=>{
   if(p.t<l.t+.036||p.t>r.t-.036)return false
   const [x,y,radius,u,v,n]=p.rim[0]
   return n>=8&&Math.min(u,v)>=9&&radius>=17&&radius<=31&&abs(x-l.rim[1][0])<12&&
    x*p.shoulder.u>=0&&abs(x)<20&&abs(y+radius)<9
  })
  const left=peak(a,b),right=peak(b,z)
  if(!left&&!right)continue
  const p=left||right,[x,y,r]=p.rim[0]
  // Require the second opening even when the lower rim blends into the
  // costume. Check a chord over the same centre and of comparable size.
  const second=left?seq.filter(within(b.t+.04,z.t-.04)):seq.filter(within(a.t+.04,b.t-.04))
  if(!second.some(q=>q.rim[2].some(([l,h],i)=>i>=4&&i<=9&&h-l>=1.3*r&&h-l<2.35*r&&abs((h+l)/2-x)<10)))continue
  if(!g.some(q=>within(a.t-.4,a.t-.08)(q)&&q.rim[0][5]>=7&&abs(q.rim[0][0]-x)<22)||
     !g.some(q=>within(z.t+.05,z.t+.34)(q)&&q.rim[0][5]>=8&&abs(q.rim[0][0]-x)<22))continue
  // The release shifts from an elevated grip to the torso. Reject a
  // tracked hand following the pivot, or a static ring at the same height.
  const approach=g.filter(within(a.t-.48,a.t-.1)).some(q=>{
   const [u,v,w,,,count]=q.rim[0]
   return count>=8&&abs(u-x)>7&&v+w< -4
  })
  if(!approach||seq.some(q=>q.hands.some(h=>abs(h.u-x)<10&&h.v<8))||
    !seq.some(q=>q.f.tilt>=101)||range(seq.map(q=>q.f.hips.x))*p.ratio<.13*p.s)continue
  const pos=ringAt(p,p.rim[0])
  return {code:'daAxis',...location(seq,p),...pos,criteria:['withoutHands','floorPosition'],
   metric:'후프 축 회전 / 옆면 3회 / 바닥 자세',
   why:'누운 자세에서 테두리가 좁아졌다 펴지는 두 주기와 회전축이 손 높이에서 몸통으로 내려오는 경로를 확인했습니다. 손 접촉 여부를 확인하세요.'}
 }
}
function backRoll(g){
 const arcs=g.filter(p=>p.rim[0][5]>=6&&p.rim[0][1]<-23)
 for(const path of connected(arcs,.083)){
  if(path.length<5||!onMat(path)||length(path)<.198)continue
  const a=path[0],z=path.at(-1),sign=Math.sign(a.shoulder.u)
  const d=path.map(p=>p.rim[0][0]*sign),r=path.map(p=>p.rim[0][2])
  if(d[0]<33||d.at(-1)>1||range(d)<42||range(r)>.32*med(r)||
   !d.some(x=>x>=15&&x<=29)||d.some((x,i)=>i&&(d[i-1]-x<2||d[i-1]-x>21))||
   path.filter(p=>p.rim[0][5]>=10).length<4)continue
  const height=path.map(p=>p.rim[0][1]+p.rim[0][2]-p.shoulder.v)
  if(height.some(h=>h< -20||h>9)||!height.some(h=>abs(h)<6)||
    !path.some(p=>p.f.tilt<80)||!path.some(p=>abs(p.f.facing)>.44)||
    !g.some(p=>within(a.t-.4,a.t-.04)(p)&&p.f.tilt<77)||
    !g.some(p=>within(z.t+.04,z.t+.3)(p)&&p.hands.some(q=>q.u*sign>38&&q.v>0)))continue
  const p=path.find(q=>abs(q.rim[0][0])<14)
  if(!p)continue
  return {code:'daRoll',...location(path,p),...ringAt(p,p.rim[0]),criteria:['floorPosition','outsideVisualField'],
   metric:'엎드린 자세 / 팔에서 등 뒤로 / 테두리 '+path.length+'장',
   why:'엎드린 채 뻗은 팔 쪽에서 등 뒤로 후프 중심이 이동했습니다. 테두리와 어깨의 간격 및 반대쪽으로 이어진 이동을 확인했습니다.'}
 }
}
export function groundedHoop(rows){
 const out=[]
 for(const g of connected(rows.filter(resting),.118)){
  if(g.length<8)continue
  for(const e of [spin(g),backRoll(g)])if(e&&!out.some(a=>e.start<a.end+.38))out.push(e)
 }
 return out
}

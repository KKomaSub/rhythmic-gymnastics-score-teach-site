// Optional broadcast score comparison. This module never writes analysis
// events. The detectors, replay and scoring functions never read the panel.
function components(w,h,mask){
 const boxes=[],stack=new Int32Array(w*h)
 for(let i=0;i<mask.length;i++){
  if(mask[i]!==1)continue
  let left=w,top=h,right=0,bottom=0,n=1,count=0
  stack[0]=i;mask[i]=2
  while(n){
   const k=stack[--n],x=k%w,y=(k-x)/w
   left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);count++
   if(!x||x===w-1||!y||y===h-1)continue
   for(let p=k-w;p<=k+w;p+=w)for(let j=p-1;j<=p+1;j++)if(mask[j]===1){
    stack[n++]=j;mask[j]=2
   }
  }
  if(count>=2&&bottom-top<170&&right-left<180)boxes.push({left,top,right,bottom,w:right-left+1,h:bottom-top+1,count})
 }
 return boxes
}
function glyph(mask,stride,b){
 const a=new Float32Array(12*18)
 // Average inside each cell so scaling does not change stroke weights.
 for(let y=0;y<54;y++)for(let x=0;x<36;x++){
  const row=b.top+Math.floor((y+.5)*b.h/54),col=b.left+Math.floor((x+.5)*b.w/36)
  if(mask[row*stride+col])a[Math.floor(y/3)*12+Math.floor(x/3)]+=1/9
 }
 return a
}
let templates
function typefaces(){
 const list=[],canvas=document.createElement('canvas')
 canvas.width=canvas.height=80
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 for(const face of ['sans-serif','Arial','system-ui','monospace'])for(const weight of [400,700]){
  ctx.font=weight+' 56px '+face
  for(const symbol of '0123456789AE'){
   ctx.clearRect(0,0,80,80)
   ctx.fillText(symbol,10,60)
   const data=ctx.getImageData(0,0,80,80).data
   const mask=Uint8Array.from({length:6400},(_,i)=>+(data[i*4+3]>118))
   const b=components(80,80,mask).sort((a,b)=>b.count-a.count)[0]
   if(b)list.push({symbol,ratio:b.w/b.h,ink:glyph(mask,80,b)})
  }
 }
 return list
}
function read(mask,w,b,letters=false){
 templates??=typefaces()
 const ink=glyph(mask,w,b)
 let min=1,match=''
 for(const ref of templates){
  if(letters!==('AE'.includes(ref.symbol)))continue
  let error=0
  for(let i=0;i<ink.length;i++)error+=Math.abs(ink[i]-ref.ink[i])
  error=error/ink.length+.09*Math.abs(b.w/b.h-ref.ratio)
  if(error<min){min=error;match=ref.symbol}
 }
 return min<(letters ? .25 : .31)?match:''
}
function decimalRows(w,h,grey,level){
 const mask=new Uint8Array(grey.length)
 for(let i=0;i<mask.length;i++)mask[i]=+(grey[i]>=level)
 const boxes=components(w,h,mask).filter(b=>b.w<=b.h*1.6)
 if(boxes.length>32000)return []
 const digits=boxes.filter(b=>b.h>=10&&b.w>=.2*b.h&&b.w<=.96*b.h&&b.count>.14*b.w*b.h)
 if(digits.length>1800)return []
 const out=[]
 for(const first of digits){
  const size=first.h
  const line=digits.filter(b=>Math.abs(b.top-first.top)<size*.21&&Math.abs(b.bottom-first.bottom)<size*.18&&
   b.left>first.left-size&&b.left<first.left+size*5.8).sort((a,b)=>a.left-b.left)
  if(line[0]!==first||line.length<3)continue
  const g=[first]
  for(const b of line.slice(1)){
   if(b.left-g.at(-1).right>size*.76||b.left<=g.at(-1).right)break
   g.push(b)
  }
  if(g.length<3||g.length>5)continue
  const dot=g.findIndex((b,i)=>i>0&&boxes.some(p=>p.left>g[i-1].right&&p.right<b.left&&
    Math.abs(p.bottom-first.bottom)<size*.17&&p.h<size*.32&&p.h>size*.055&&p.w<size*.36))
  if(dot<1||dot>2||g.length-dot<2||g.length-dot>3)continue
  const parts=g.map(b=>read(mask,w,b))
  if(parts.includes(''))continue
  parts.splice(dot,0,'.')
  out.push({...first,right:g.at(-1).right,value:Math.round(Number(parts.join(''))*1000)})
 }
 return out
}
// The two middle labels must be distinguished by their first letters.
// Do not silently swap artistry and execution when a broadcast changes order.
function heading(w,h,grey,left,b){
 const x0=Math.max(0,left),y0=Math.max(0,Math.floor(b.top-b.h*.17))
 const width=b.left-x0,bottom=Math.min(h,b.bottom+Math.ceil(b.h*.17))
 if(width<=0)return
 const mask=new Uint8Array(width*(bottom-y0))
 for(let y=y0;y<bottom;y++)for(let x=x0;x<b.left;x++)mask[(y-y0)*width+x-x0]=+(grey[y*w+x]<113)
 const char=components(width,bottom-y0,mask).filter(p=>p.h>b.h*.65&&p.h<b.h*1.21&&p.w>=p.h*.15&&p.w<=p.h*1.12).sort((a,b)=>a.left-b.left)[0]
 return char&&read(mask,width,char,true)
}
export function checkStrip([d,left,right,p],order,total){
 if(!['AE','EA'].includes(order)||![d,left,right,p,total].every(v=>Number.isInteger(v)&&v>=0)||
   d<=0||d>35000||left>10000||right>10000||p>10000||total!==d+left+right-p)return
 return {d,a:order==='AE'?left:right,e:order==='AE'?right:left,p,total}
}
export function readPanel(data,w,h){
 const grey=new Uint8Array(w*h)
 for(let i=0;i<grey.length;i++)grey[i]=(data[i*4]*3+data[i*4+1]*6+data[i*4+2])/10
 const hits=new Map()
 for(const level of [158,179,136,196]){
  const numbers=decimalRows(w,h,grey,level)
  for(const first of numbers){
   const line=numbers.filter(b=>Math.abs(b.bottom-first.bottom)<first.h*.35&&Math.abs(b.h/first.h-1)<.25).sort((a,b)=>a.left-b.left)
   if(line.length!==4||line[0]!==first)continue
   const order=[1,2].map(i=>heading(w,h,grey,line[i-1].right+1,line[i])).join('')
   for(const b of numbers){
    if(b.top<first.bottom||b.top>first.bottom+first.h*3||Math.abs(b.right-line[3].right)>first.h*3)continue
    const panel=checkStrip(line.map(p=>p.value),order,b.value)
    if(panel)hits.set(JSON.stringify(panel),panel)
   }
  }
 }
 if(hits.size===1)return [...hits.values()][0]
}
export async function scoreImage(file){
 const pic=await createImageBitmap(file)
 try{
  const c=document.createElement('canvas'),s=Math.min(1,2400/Math.max(pic.width,pic.height))
  const w=c.width=Math.round(pic.width*s),h=c.height=Math.round(pic.height*s)
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(pic,0,0,w,h)
  return readPanel(ctx.getImageData(0,0,w,h).data,w,h)
 }finally{pic.close()}
}

// Bind an optional validation file to this measurement set. Keep reference
// values independent of the scoring functions and any edited events.
// This digest prevents mixing up files, it does not certify the issuer.
export async function recordingDigest(data){
 if(!data?.frames?.length||!globalThis.crypto?.subtle)return
 const canonical=JSON.stringify([data.cycle||'2025',data.type,data.duration,
  data.frames.map(f=>[f.t,f.hips.x,f.hips.y,f.shoulders.x,f.shoulders.y])],
  (_,x)=>typeof x==='number'?Number(x.toFixed(6)):x)
 const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical))
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
export async function validationPanel(input,data){
 if(input?.format!=='releve-validation-v1'||!input?.reference||!data?.frames?.length)return
 const {recording,points,name}=input.reference
 if(typeof recording!=='string'||!points||typeof name!=='string'||name.length>96||!name.trim())return
 // A total-only reference must opt in explicitly. Never infer component
 // values from the predicted split, or accept a damaged full reference.
 const limited=input.reference.scope==='total'
 if(limited&&(Object.keys(points).length!==1||!Object.hasOwn(points,'total')))return
 const values={}
 for(const key of limited?['total']:['body','app','d','a','e','p','total']){
  const value=points[key]
  if(!Number.isFinite(value)||value<0||value>55||Math.abs(value*1000-Math.round(value*1000))>1e-6)return
  values[key]=Math.round(value*1000)
 }
 const {body,app,d,a,e,p,total}=values
 if(!limited&&(body+app!==d||!checkStrip([d,a,e,p],'AE',total)))return
 if(recording!==await recordingDigest(data))return
 return {...values,name,...(limited?{totalOnly:true}:{})}
}

// Read only the labelled value column of a pasted results table. Neither
// remarks nor expressions in the third column are used to infer scores.
export function readResultsTable(text){
 if(typeof text!=='string'||text.length>16000)return
 const aliases={
  body:['db','body','신체난도','신체난도db','신체난이도','difficultybody'],
  app:['da','app','수구난도','수구난도da','수구난이도','difficultyapparatus'],
  d:['d','dscore','난도','난도합계','난도합계dscore','난도dscore','difficulty'],
  a:['a','ascore','예술','예술점수','예술점수ascore','artistry'],
  e:['e','escore','실시','실시점수','실시점수escore','execution'],
  p:['p','penalty','벌점','벌점penalty','penalties'],
  total:['total','최종총점','최종총점total','총점','총점total','finalscore']
 }
 const v={}
 for(const line of text.normalize('NFKC').split(/\r?\n/)){
  const raw=line.replace(/[*_`]/g,'').trim().replace(/^\|/,'').trim()
  const parts=raw.split(/\s*(?:\||\t|[:：])\s*|\s+(?=\d)/)
  const label=parts[0].toLowerCase().replace(/[\s()]/g,'')
  const key=Object.keys(aliases).find(k=>aliases[k].includes(label))
  if(!key)continue
  const number=parts[1]?.trim().replace(/\s*점$/,'')
  if(!/^\d{1,2}([.,]\d{1,3})?$/.test(number)||key in v)return
  v[key]=Math.round(Number(number.replace(',','.'))*1000)
 }
 const split='body' in v||'app' in v
 if(split&&(!Number.isInteger(v.body)||!Number.isInteger(v.app)||v.body+v.app!==v.d))return
 if(!checkStrip([v.d,v.a,v.e,v.p],'AE',v.total))return
 return {...v,name:'직접 입력한 점수표',pasted:true}
}

// Horizontal results are matched by an explicit selection. Never zip rows
// to a list of files. A missing athlete would shift all later comparisons.
export function readRankings(text){
 if(typeof text!=='string'||text.length>16000)return []
 const result=[]
 const number=s=>/^\d{1,2}([.,]\d{1,3})?$/.test(s)?Math.round(+s.replace(',','.')*1000):NaN
 let columns
 for(const line of text.normalize('NFKC').split(/\r?\n/)){
  const cells=line.replace(/[*_`]/g,'').trim().replace(/^\||\|$/g,'').split(/[|\t]/).map(s=>s.trim())
  while(cells.length&&!cells.at(-1))cells.pop()
  if(cells.length<3)continue
  const keys=cells.map(s=>s.toLowerCase().replace(/\s/g,''))
  if(/순위|rank/.test(keys[0])){
   columns=keys.slice(2).join('/')
   continue
  }
  const [place,athlete,...scores]=cells
  if(!/^\d{1,3}\s*위?$/.test(place)||!athlete||athlete.length>80)continue
  let body,app,d,a,e,p,total
  if(scores.length===1){
   if(columns&&!/^총점\(db\/da\/a\/e\)$/.test(columns))continue
   const parts=scores[0].match(/^([\d.,]+)\s*점?\s*\(\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*\)$/)
   if(!parts)continue
   ;[total,body,app,a,e]=parts.slice(1).map(number)
   d=body+app
   // The compact form gives no penalty. Only accept a balanced zero.
   p=0
  }else{
   if(scores.length!==7||!/^db\/da\/d\/a\/e\/(pen|p|penalty|벌점)\/(총점|total)$/.test(columns))continue
   ;[body,app,d,a,e,p,total]=scores.map((s,i)=>number(i===5?s.replace(/^[-−]\s*/,''):s))
  }
  if(body+app!==d||!checkStrip([d,a,e,p],'AE',total))continue
  const name=place.replace(/\s*위$/,'')+'위 '+athlete
  result.push({body,app,d,a,e,p,total,name,pasted:true})
 }
 return result
}

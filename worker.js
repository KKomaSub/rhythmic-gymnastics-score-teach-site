import basics from './basics.txt'
import returnView from './return-view.txt'
import airTurns from './air-turns.txt'
import returnArc from './return-arc.txt'
import continuity from './continuity.txt'
import columns from './columns.txt'
import phases from './phases.txt'
import kinematics from './kinematics.txt'
import reception from './reception.txt'
import actions from './actions.txt'
import sequence from './sequence.txt'
import objectView from './apparatus-view.txt'
import performanceView from './performance.txt'
import wide from './wide.txt'
import rimView from './rim-view.txt'
import leap from './leap.txt'
import coils from './coils.txt'
import flight from './flight.txt'
import panel from './panel.txt'
import ribbon from './ribbon.txt'
import ball from './ball.txt'
import judging from './judging.txt'
import floor from './floor.txt'
import music from './music.txt'
import score from './score.txt'
import review from './review.txt'
import apparatus from './apparatus.txt'
import inference from './inference.txt'
import pose from './pose.txt'
import convert from './convert.txt'
import html from './index.txt'
import css from './style.txt'
import core from './core.txt'
import app from './app.txt'
import analyze from './analyze.txt'
import logo from './logo.txt'
import picture from './releve.bin'
import {latest} from './official.mjs'

const assets=new Map([
 ['/',[html,'text/html']],['/style.css',[css,'text/css']],['/logo.svg',[logo,'image/svg+xml']],['/releve.webp',[picture,'image/webp']],
 ...Object.entries({basics,'return-view':returnView,sequence,actions,phases,'air-turns':airTurns,'return-arc':returnArc,continuity,columns,kinematics,reception,performance:performanceView,wide,'apparatus-view':objectView,'rim-view':rimView,leap,coils,flight,panel,ribbon,ball,app,core,analyze,pose,convert,inference,apparatus,review,score,music,floor,judging}).map(([k,v])=>['/'+k+'.mjs',[v,'text/javascript']])
])
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube.com; img-src 'self' data:; media-src 'self' blob:; connect-src 'self' https://cdn.jsdelivr.net https://storage.googleapis.com https://generativelanguage.googleapis.com https://www.youtube.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"}
async function official(request,ctx){
 const cache=caches.default,key=new Request(new URL('/api/rules',request.url))
 const cached=await cache.match(key)
 if(cached)return cached.json()
 const r=await fetch('https://www.gymnastics.sport/site/rules/index.php',{signal:AbortSignal.timeout(9500)})
 if(!r.ok)throw Error('official list')
 const info=latest(await r.text(),new Date())
 if(!info)throw Error('no current rules')
 ctx.waitUntil(cache.put(key,Response.json(info,{headers:{'Cache-Control':'public,max-age=86400'}})))
 return info
}
export default {async fetch(request,env,ctx){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
 const path=new URL(request.url).pathname
 if(path==='/api/rules'||path==='/api/code'){
  try{
   const info=await official(request,ctx)
   if(path==='/api/rules')return Response.json(info,{headers})
   if(!info.changed)return new Response(null,{status:404})
   const pdf=await fetch(info.url,{redirect:'error'})
   if(!pdf.ok||!pdf.headers.get('content-type')?.includes('pdf'))throw Error('no pdf')
   return new Response(pdf.body,{headers:{...headers,'Content-Type':'application/pdf'}})
  }catch{return Response.json({unavailable:true},{status:503,headers})}
 }
 const item=assets.get(path)
 if(!item)return new Response(null,{status:404})
 return new Response(request.method==='HEAD'?null:item[0],{headers:{...headers,'Content-Type':item[1]+(item[1].startsWith('text/')?'; charset=utf-8':''),'Cache-Control':path.endsWith('webp')?'public,max-age=86400':'no-store'}})
}}

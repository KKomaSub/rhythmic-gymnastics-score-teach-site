import {readFile} from 'node:fs/promises'
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:token}=process.env
if(!account||!token)throw Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for your Workers account.')
const form=new FormData()
const metadata={main_module:'worker.js',compatibility_date:'2026-05-01',observability:{enabled:true,traces:{enabled:true}}}
form.append('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}))
for(const file of ['worker.js','official.mjs','public/index.html','public/style.css','public/logo.svg','public/core.mjs','public/analyze.mjs','public/app.mjs','public/pose.mjs','public/inference.mjs','public/apparatus.mjs','public/ball.mjs','public/ribbon.mjs','public/rim-view.mjs','public/apparatus-view.mjs','public/wide.mjs','public/performance.mjs','public/leap.mjs','public/flight.mjs','public/coils.mjs','public/sequence.mjs','public/actions.mjs','public/phases.mjs','public/columns.mjs','public/continuity.mjs','public/basics.mjs','public/return-view.mjs','public/air-turns.mjs','public/return-arc.mjs','public/kinematics.mjs','public/reception.mjs','public/panel.mjs','public/review.mjs','public/score.mjs','public/music.mjs','public/floor.mjs','public/judging.mjs','public/convert.mjs','public/releve.webp']){
 const image=file.endsWith('.webp'),text=file.startsWith('public/')
 const dest=image?'releve.bin':text?file.split('/')[1].split('.')[0]+'.txt':file
 const type=image?'application/octet-stream':text?'text/plain':'application/javascript+module'
 form.append(dest,new Blob([await readFile(new URL(file,import.meta.url))],{type}),dest)
}
const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/workers/scripts/releve-rg',{method:'PUT',headers:{Authorization:'Bearer '+token},body:form})
const data=await res.json()
if(!data.success)throw Error(JSON.stringify(data.errors))
console.log(data.result.id,data.result.modified_on)

// Create a portable, file-input-only build without a server or a service worker.
// ESBuild performs the module bundling. Inference still loads its public model from the CDN.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const dir=fileURLToPath(new URL('public/',import.meta.url))
const read=p=>readFileSync(join(dir,p),'utf8')
const data=(name,mime)=>'data:'+mime+';base64,'+readFileSync(join(dir,name)).toString('base64')
const webp=data('releve.webp','image/webp')
const worker=name=>'URL.createObjectURL(new Blob(['+JSON.stringify(read(name))+"],{type:'text/javascript'}))"
const single=(s,pattern,code)=>{
 if(!s.match(pattern))throw Error('Portable build is out of date: '+pattern)
 return s.replace(pattern,()=>code)
}
let js=execFileSync(process.env.ESBUILD||'esbuild',['app.mjs','--bundle','--format=iife','--target=es2022','--charset=utf8','--log-level=warning'],{cwd:dir,encoding:'utf8',maxBuffer:12*1024*1024})
for(const name of ['convert','inference']){
 const file=name+'.mjs'
 js=single(js,new RegExp('new Worker\\("/'+name+'\\.mjs\\?v=[0-9a-z]+"\\)'), 'new Worker('+worker(file)+')')
}
js=single(js,/fetch\("\/api\/rules"\)/,'Promise.resolve(new Response("{}"))')
js=js.replaceAll('/releve.webp',webp)
let html=read('index.html').replace('class="brand" href="/"','class="brand" href="#"')
 .replaceAll('/logo.svg',data('logo.svg','image/svg+xml'))
 .replace('<div class="choices">','<div class="choices" style="display:none">')
 .replace('<option value="gem">Gemini 수구와 자세 분석</option>','')
 .replace('<form id="start">','<form id="start"><small>기기에서 분석합니다. 새 영상을 분석하려면 모델을 불러올 인터넷 연결이 필요합니다.</small>')
html=single(html,/<link rel="stylesheet" [^>]*>/,'<style>'+read('style.css').replaceAll('/releve.webp',webp)+'</style>')
html=single(html,/<script type="module" src="\/app.mjs[^>]*><\/script>/,'')
html=single(html,/<\/body>/,'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body>')
writeFileSync(process.argv[2]||'Releve.html',html)

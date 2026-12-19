import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

test('the Worker publishes every browser module with its original source and MIME type',async()=>{
 const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
 const manifest=read('deploy.mjs')
 const code=read('worker.js')
  .replace(/import (\w+) from '\.\/(.+?)\.txt'/g,(_,name,key)=>'const '+name+'='+JSON.stringify(key))
  .replace("import picture from './releve.bin'","const picture=null")
  .replace("import {latest} from './official.mjs'","const latest=null")
 const {default:worker}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code))
 for(const file of readdirSync(new URL('public/',import.meta.url)).filter(k=>k.endsWith('.mjs'))){
  assert.ok(manifest.includes("'public/"+file+"'"),file)
  const result=await worker.fetch(new Request('https://test.invalid/'+file+'?v=next'))
  assert.equal(result.status,200,file)
  assert.match(result.headers.get('Content-Type'),/javascript/)
  assert.equal(await result.text(),file.slice(0,-4))
 }
})

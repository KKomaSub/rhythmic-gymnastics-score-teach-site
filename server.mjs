import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',css:'text/css',mjs:'text/javascript',webp:'image/webp',svg:'image/svg+xml'}
createServer(async(req,res)=>{
 const filename=req.url==='/'?'index.html':req.url.slice(1).split('?')[0]
 if(filename==='api/rules')return res.end('{}')
 try{
  if(!/^[\w.-]+$/.test(filename))throw Error()
  const data=await readFile(new URL('./public/'+filename,import.meta.url))
  res.setHeader('content-type',types[filename.split('.').pop()]);res.end(data)
 }catch{res.writeHead(404);res.end()}
}).listen(8181,'127.0.0.1')

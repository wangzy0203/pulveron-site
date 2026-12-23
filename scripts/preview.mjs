import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../dist/',import.meta.url))
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',txt:'text/plain; charset=utf-8',xml:'application/xml',pdf:'application/pdf',ico:'image/x-icon',webp:'image/webp',jpg:'image/jpeg',png:'image/png'}
createServer(async(req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
    let path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
    if(path.endsWith('/')) path+='index.html'
    const target=resolve(root,'.'+path)
    if(!target.startsWith(root)||path.includes('/.')||/\.php$/i.test(target))return res.writeHead(403).end()
    const bytes=await readFile(target)
    res.writeHead(200,{'Content-Type':types[extname(path).slice(1)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes)
  } catch {res.writeHead(404,{'Content-Type':types.html}).end(await readFile(root+'404.html'))}
}).listen(Number(process.env.PORT||4173),'127.0.0.1',function(){ console.log('http://127.0.0.1:'+this.address().port) })

import {cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {dims,factoryMedia,origin,pages,pdf,sha,src} from '../src/content.mjs'
import {render} from '../src/shell.mjs'
import {home,products,detail,auxiliary} from '../src/equipment.mjs'
import {solutionsPage,about,cases,resources,article,contact,privacy,lost} from '../src/pages.mjs'

const root = fileURLToPath(src)
assert.deepEqual(readdirSync(join(root,'public/api/.logs')),['.htaccess'])
const dist = fileURLToPath(new URL(process.argv.includes('--candidate')?'../.work/dist/':'../dist/',src))
for(const [file,digest] of Object.entries({
  'llms.txt':'c7cec595b55da127decef9b442c44ed1f4168e6f53b4979f8d30dcc6c2c383b1',
  'llms-full.txt':'a5345c4bc16260d593ad78ef33521e7437fbbe1ab41aadc199008aa9ec44e0d1',
  [pdf]:'e983d4343b14586ffba538b139c68a605490239eb92934578915484315472fad'
})) assert.equal(sha(readFileSync(join(root,'public',file))),digest,file)
function webpSize(buf) {
  assert.equal(buf.toString('ascii',8,12),'WEBP')
  switch(buf.toString('ascii',12,16)) {
    case 'VP8X': return [buf.readUIntLE(24,3)+1,buf.readUIntLE(27,3)+1]
    case 'VP8 ': return [buf.readUInt16LE(26)&16383,buf.readUInt16LE(28)&16383]
    case 'VP8L': return [(buf.readUInt32LE(21)&16383)+1,((buf.readUInt32LE(21)>>>14)&16383)+1]
    default: throw Error('Invalid image')
  }
}
assert.equal(new Set(Object.values(factoryMedia)).size,39)
assert.equal(Object.values(factoryMedia).filter(x=>x.startsWith('cred')).length,23)
for(const [key,size] of Object.entries(dims)) {
  const buf=readFileSync(join(root,'assets',key+'.webp'))
  assert.deepEqual(webpSize(buf),size,key)
  if(key.startsWith('cred'))assert(size[0]<=128,'Thumbnail size exceeded')
}
const templates=[home,products,detail,detail,detail,detail,auxiliary,solutionsPage,about,cases,resources,article,article,article,contact,privacy,lost]
const html=pages.map(({path},i)=>{
  const page=render(i+1,templates[i](i+1))
  assert(!/undefined|<h1>.*?<h1>|\p{Script=Han}|\p{Extended_Pictographic}|\{context\}/u.test(page.replaceAll('©','')),path)
  return page
})
// The release date belongs to the locked content, not the build host's clock.
const sitemap=pages.filter(p=>p.type).map(p=>`  <url><loc>${origin}${p.path}</loc><lastmod>2026-12-23</lastmod></url>`).join('\n')
// Prepare a complete release on the same filesystem. The preview server always
// sees complete files, and new assets are available before pages refer to them.
const stage=mkdtempSync(join(root,'..','.build-'))
try {
  cpSync(join(root,'public'),stage,{recursive:true})
  cpSync(join(root,'assets'),join(stage,'assets'),{recursive:true})
  for(const [i,{path}] of pages.entries()) {
    const route=join(stage,path)
    if(path.endsWith('/'))mkdirSync(route,{recursive:true})
    writeFileSync(path.endsWith('/')?join(route,'index.html'):route,html[i])
  }
  writeFileSync(join(stage,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap}
</urlset>
`)
  const files=readdirSync(stage,{recursive:true}).filter(f=>statSync(join(stage,f)).isFile())
  files.sort((a,b)=>Number(a.endsWith('.html'))-Number(b.endsWith('.html')))
  for(const file of files) {
    const ready=join(stage,file), target=join(dist,file)
    if(existsSync(target)&&readFileSync(ready).equals(readFileSync(target)))continue
    mkdirSync(dirname(target),{recursive:true})
    renameSync(ready,target)
  }
} finally {
  rmSync(stage,{recursive:true,force:true})
}
console.log('dist/',html.length,'HTML')

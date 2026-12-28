import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

export const src = new URL('./', import.meta.url)
export const data = name => readFileSync(new URL('data/'+name, src),'utf8')
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
function locked(name, hash) {
  const file = data(name)
  assert.equal(sha(file),hash,name)
  return JSON.parse(file)
}

const content = locked('fields.json','3e57676886d08c29add0b42f864dcd192f45f771f5c776867cf603055cf39939')
const factory = locked('factory.json','e6b0b9da09bdbe8df2229cb52405ce974809df02c1ed1ae5492dd752fd42196c')
export const {pages,ui} = locked('pages.json','ab14146d657921f52ddb93c4623150284f368b92036474085927a759e4ae1e30')
export const formCopy = locked('form4.json','49b5bb27ca6ec1761f79d52cccae4b72ed16449602e03c5ec43ce918f0c92cf0')
export const factoryMedia = JSON.parse(data('factory-media.json'))
export const factoryLine = n => factory.prose[n]
export const factoryRow = n => factory.rows[n]
export const factoryValues = n => factory.fields[n]
export const values = n => content.fields[n]
export const after = n => content.prose[n]
export const tableRows = n => content.tables[n]
export function val(n,i=0) {
  const s=values(n)[i]
  assert(s,'Missing locked value at '+n+':'+i)
  return s
}
export const range = (n,count,fn) => Array.from({length:count},(_,i)=>fn(n+i,i))
export const pairs = (n,skip=0) => {
  const a=values(n).slice(skip)
  return a.flatMap((v,i)=>i%2?[]:[[v,a[i+1]]])
}
export const origin=val(3), legal=val(5,1), [email,phone,address]=values(6), pdf=val(55,3)
export const wa=val(458,2), nav=pairs(8)
export const faq=range(379,6,(_,i)=>[val(379+i*2),val(380+i*2)])
export const models=[96,144,187,220,253].map((n,i)=>({
  tag:val(n),name:['rm','um','vm','vmx','aux'][i],
  query:i<4?val(n+6,1):'/contact/?model='+encodeURIComponent(val(n))
}))
export const solutions=[294,297,300,303].map((n,i)=>({
  tag:val(n),equipment:after(n+1),focus:after(n+2),
  query:'/contact/?solution='+encodeURIComponent(val(n)),picture:['field3','field5','field7','field8'][i]
}))
for(const {path,h1,title,description,type} of pages) {
  assert(h1 && title && title.length<=60 && (path==='/404.html'||(description.length>=70&&description.length<=165&&type)))
}
assert.equal(Object.keys(ui).length,19)
for(const rows of Object.values(content.tables)) {
  assert(rows.length>1 && rows.every(row=>row.length===rows[0].length))
}
assert.equal(new Set(pages.map(p=>p.path)).size,17)
export const dims=JSON.parse(data('dimensions.json'))
export const [arrow,download,chat,envelope]=JSON.parse(data('icons.json'))
export const e = x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const v = (n,i=0)=>e(val(n,i))
export const greeting = tag=>wa+'?text='+encodeURIComponent(tag?ui.specific.replace('{context}',tag):ui.general)

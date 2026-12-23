import {val,v,values,range,pairs,after,data,tableRows,models,pages,pdf,arrow,e} from './content.mjs'
import {image,action,link,contactLinks,intro} from './shell.mjs'
import {homeFactory} from './factory.mjs'

export const head=(title,para)=>`<div class="heading"><h2>${v(title)}</h2>${para?`<p>${v(para)}</p>`:''}</div>`
export const section=(html,cls='',id='')=>`<section class="block ${cls}" ${id?`id="${id}"`:''}><div class="wrap">${html}</div></section>`
const actions=(n)=>`<div class="actions">${pairs(n).map(([s,url],i)=>action(s,url||pdf,!!i)).join('')}</div>`
const pictures=['vm','rm','um','aux']
function feature(n,i) {
  const [title,desc,...links]=values(n)
  return `<article class="series-card reveal">${image(pictures[i],title)}
  <div><h3>${e(title)}</h3><p>${e(desc)}</p><div class="actions">${pairs(n,2).map(([s,u])=>action(s,u,true)).join('')}</div></div></article>`
}
export const photo=(name,caption,alt=caption)=>`<figure class="reveal"><div class="photo">${image(name,alt,{priority:name==='shop1'})}</div><figcaption>${e(caption)}</figcaption></figure>`
export function home() {
  return `<section class="hero">
${image('hero',val(35),{priority:true,extra:'class="subject"'})}
<div class="lead enter"><h1>${v(29).replace(/^(Dry Grinding )(.+ )(Tonnage\.)$/,'<span>$1</span>$2<em>$3</em>')}</h1>
<p>${v(30)}</p>${actions(31)}</div></section>
${section(head(33,34)+`<div class="series">${range(35,4,feature).join('')}</div>`,'graphite')}
${section(head(40,41)+`<div class="gallery">${[1,3,7].map((id,i)=>photo('field'+id,val(43+i),val(347+id))).join('')}</div>${actions(46)}`,'stone')}
${homeFactory()}`
}
export function table(n,title) {
  const [headers,...rows]=tableRows(n)
  return `<div class="spec" tabindex="0" role="region" aria-label="${v(title)}"><table>
  <thead><tr>${headers.map(h=>`<th scope="col">${e(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(cells=>`<tr><th scope="row">${e(cells[0])}</th>${cells.slice(1).map((s,i)=>`<td data-label="${e(headers[i+1])}">${e(s)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`
}
const specs=(n,note,cls='white')=>section(head(n)+table(n+2,n)+(note?`<p class="note">${v(note)}</p>`:''),cls)
export function products() {
  const items=range(68,5,(n,i)=>{
    const [title,spec,para,url]=values(n)
    return `<a class="item reveal" href="${url}"><div class="product-art">${image(models[i].name,title,{priority:i===0})}</div><div>
    <h2>${e(title)}</h2><strong>${e(spec)}</strong><p>${e(para)}</p></div>${arrow}</a>`
  })
  return intro(2,val(66))+section(`<div class="items">${items.join('')}</div>`,'stone')+specs(74,83)+section(head(85,86)+actions(87),'dark')
}
export function highlights(n) {
  return `<div class="highlights">${range(n,4,l=>`<div class="reveal"><h3>${v(l)}</h3><p>${e(after(l))}</p></div>`).join('')}</div>`
}
const series=[
  {brow:98,title:104,table:117,note:126,more:128},
  {brow:146,title:152,table:159,more:169,final:178,pic:'track'},
  {brow:189,title:195,table:202,note:211,pic:'roller'},
  {brow:222,title:228,table:235,note:244,pic:'sleeves'}
]
export function detail(n) {
  const {brow:b,title:t,table:s,note,more,final,pic}=series[n-3]
  const {name,tag,query}=models[n-3]
  const matte=name==='vmx'?`<svg aria-hidden="true" width="0" height="0"><defs><filter id="matte" color-interpolation-filters="sRGB"><feColorMatrix type="luminanceToAlpha"/><feComponentTransfer><feFuncA type="linear" slope="-5" intercept="4.72"/></feComponentTransfer><feComposite in="SourceGraphic" operator="in"/></filter></defs></svg>`:''
  const stage=`<div class="machine ${name}">${matte}${image(name,val(b+1),{priority:true})}</div>`
  const metrics=`<div class="metrics">${values(b+3).map(x=>`<span>${e(x)}</span>`).join('')}</div>`
  const top=intro(n,val(b+2),stage,`<p class="brow">${v(b)}</p>`,'data-product').replace('</p></div><div class="machine',`</p>${contactLinks(tag,query,val(b+4),val(b+4,2))}</div><div class="machine`).replace('</div></section>',metrics+'</div></section>')
  const design=pic?`<div class="engineering"><div><h2>${v(t)}</h2>${highlights(t+2)}</div><div class="photo reveal">${image(pic,n===6?after(232).split(' and ')[0]:n===5?after(197).split(' rather')[0]:val(154))}</div></div>`:head(t)+highlights(t+2)
  const gallery=n===3?section(head(111)+`<div class="gallery">${range(113,3,(l,i)=>photo('mill'+(1+i),val(l))).join('')}</div>`,'white'):''
  return top+section(design,'stone')+gallery+specs(s,note,n===3?'stone':'white')+(more?specs(more,final,n===3?'white':'stone'):'')+moreLinks(n)
}
export function moreLinks(n) {
  const context=models[n-3]
  return section(`<div class="endlinks">${action(val(19,3),pdf,true)}${action(val(17,9),context?.query||'/contact/')}</div>`,'dark closing')
}
export function auxiliary() {
  const {tag,query}=models[4]
  const top=intro(7,val(256),`<div class="machine">${image('aux',val(268),{priority:true})}</div>`).replace('</p></div><div class="machine',`</p>${contactLinks(tag,query)}</div><div class="machine`)
  const icons=data('process.svg').match(/<g transform="translate[\s\S]*?<\/g>/g)
  const small=i=>`<svg aria-hidden="true" viewBox="0 0 90 100" class="stage" fill="#C4CBD2" stroke="#1E2226" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${icons[i].replace(/translate\(.*?\)/,'translate(10 3)')}${i===5?'':'<path d="M45 80v16m-5-5 5 5 5-5" stroke="#A8582A" fill="none"/>'}</svg>`
  const flow=`<figure class="flow" aria-label="${v(279)}">${data('process.svg').replace('<svg ','<svg role="img" aria-label="'+v(279)+'" ')}
  <figcaption>${values(280).map((s,i)=>`<span>${small(i)}<b>${e(s)}</b></span>`).join('')}</figcaption></figure>`
  return top+section(`<div class="aux-pair"><div><h2>${v(258)}</h2><p>${v(259)}</p></div>${image('classifier',val(258))}</div>`+table(261,258),'stone')+
    section(head(268,269)+table(271,268),'white')+
    section(head(279)+flow+`<ul class="integration">${values(281).map(s=>`<li>${e(s)}</li>`).join('')}</ul><div class="assembly reveal">${image('plant',val(253))}${image('control',val(281))}</div>`,'stone')+moreLinks(7)
}

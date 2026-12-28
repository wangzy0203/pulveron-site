import {val,v,tableRows,formCopy as copy,origin,range,pairs,after,data,models,solutions,pages,pdf,arrow,e,ui,faq,email,phone,address,greeting} from './content.mjs'
import {image,action,link,contactLinks,intro,mail,tel} from './shell.mjs'
import {head,section} from './equipment.mjs'
export {about} from './factory.mjs'

export function solutionsPage() {
  return intro(8,val(292))+solutions.map(({tag,equipment,focus,query,picture},i)=>
    section(`<article class="solution" data-context="${e(tag)}" data-location="solution"><div class="photo reveal">${image(picture,val([350,352,354,355][i]),{priority:!i})}</div>
    <div><h2>${e(tag)}</h2><strong>Recommended Equipment: ${e(equipment)}</strong><p>Focus: ${e(focus)}</p>${contactLinks(tag,query)}</div></article>`,i%2?'white':'stone','solution-'+(i+1))).join('')
}
export function cases() {
  const list=range(348,8,(n,i)=>`<article class="installation reveal"><div class="photo">${image('field'+(i+1),val(n),{priority:!i})}</div>
  <strong>${v(n,1)}</strong><h2>${v(n)}</h2><p>${e(after(n))}</p></article>`).join('')
  const shipping=range(1,4,i=>`<div class="photo reveal">${image('ship'+i,[val(357),'Heavy Export Logistics','Container Loading','Site Rigging'][i-1])}</div>`).join('')
  return intro(10,val(346))+section(`<div class="cases">${list}</div>`,'stone')+section(head(357,358)+`<div class="shipping">${shipping}</div>`,'white')
}
export function resources() {
  const book=`<div class="book">${image('cover',val(371),{priority:true})}<div><h2>${v(371)}</h2><p>${v(372)}</p>${action(val(373,1),pdf)}</div></div>`
  const guides=range(375,3,(n,i)=>`<a href="${v(n,1)}" class="guide reveal"><div class="photo">${image(['roller','track','field6'][i],val(n))}</div><h2>${v(n)}${arrow}</h2></a>`).join('')
  const questions=faq.map(([q,a],i)=>`<div class="faq"><h3><button type="button" aria-controls="faq-${i}" aria-expanded="false">${e(q)}<i aria-hidden="true"></i></button></h3>
  <div id="faq-${i}" class="answer"><div><p>${e(a)}</p></div></div></div>`).join('')
  return intro(11,val(369))+section(book,'stone')+section(`<div class="gallery">${guides}</div>`,'white')+
  section(`<div class="questions"><h2>Frequently Asked Questions</h2><div>${questions}</div></div>`,'stone','faq')
}
function prose(start,count,policy=false) {
  return range(start,count,n=>{
    let body=e(after(n))
    if(policy)body=body.replace(email,mail()).replace(e(phone),tel())
    return `<section><h2>${v(n)}</h2><p>${body}</p></section>`
  }).join('')
}
export function article(n) {
  const start=[402,418,433][n-12]
  const matrix=n===12?`<section><h2>${v(406)}</h2><div class="decision">${range(68,4,l=>`<a href="${v(l,3)}"><strong>${v(l)}</strong><span>${v(l,1)}</span>${arrow}</a>`).join('')}</div>${action(val(17,9),'/contact/')}</section>`:''
  const pic=['roller','track','field6'][n-12]
  const related=[12,13,14].filter(k=>k!==n).map(k=>link(val(363+k),pages[k-1].path,'',arrow)).join('')
  return intro(n,val(start-2))+section(`<article class="reading"><div>${prose(start,4)}${matrix}</div><aside><div class="photo">${image(pic,val(363+n),{priority:true})}</div>${link(val(8,8),'/resources/','brow')}${related}${link(val(19,3),pdf,'',arrow)}</aside></article>`,'white')
}
export function privacy() {
  return intro(16,val(472))+section(`<article class="reading policy"><div>${prose(474,5,true)}</div></article>`,'white')
}
export function lost() {
  return `<section class="dark lost"><div class="wrap enter"><strong>404</strong><h1>${v(486)}</h1><p>${v(487)}</p><div class="actions">${pairs(488).map(([s,url],i)=>action(s,url,i>0)).join('')}</div></div></section>`
}
function form() {
  const mask='data-clarity-mask="true"'
  const contexts=[...models,...solutions].map(({tag,query},i)=>{
    const [key,name]=[...new URLSearchParams(query.split('?')[1])][0]
    const aliases=i<4?[name.split(' ')[0],name.slice(name.indexOf(' ')+1)]:i===4?['PV-AC','PV-DC']:[]
    for (const table of [[119],[161],[204],[237],[261,271]][i]||[]) {
      aliases.push(...tableRows(table).slice(1).map(row=>row[0]))
    }
    return {key,name,tag,aliases,path:i<models.length?pages[i+2].path:'',wa:greeting(tag)}
  })
  const states=['validation_error','fast_submit_retry','rate_limit_error','fallback_error','success_message']
  const status=key=>e(copy[key]).replace(email,mail()).replace(phone,link(phone,greeting()))
  return `<form action="/api/inquiry.php" method="post" novalidate id="inquiry" data-location="form" ${mask} data-contexts="${e(JSON.stringify(contexts))}">
  <div hidden aria-hidden="true"><input type="text" name="website" autocomplete="off" tabindex="-1" ${mask}></div>
  <input type="hidden" name="page_url" value="${origin}/contact/" ${mask}>
  <input type="hidden" name="page_lang" value="en" ${mask}>
  <input type="hidden" name="inferred_product" ${mask}>
  <input type="hidden" name="form_loaded_at" ${mask}>
  <div class="fields">
    <label class="wide">${e(copy.name_label)}<input type="text" name="name" autocomplete="name" maxlength="254" placeholder="${e(copy.name_placeholder)}" ${mask}></label>
    <label>${e(copy.email_label)}<input type="email" name="email" autocomplete="email" maxlength="254" aria-describedby="contact-hint" aria-errormessage="inquiry-status" placeholder="${e(copy.email_placeholder)}" ${mask}></label>
    <label>${e(copy.whatsapp_label)}<input type="tel" name="whatsapp" autocomplete="tel" maxlength="64" aria-describedby="contact-hint" aria-errormessage="inquiry-status" placeholder="${e(copy.whatsapp_placeholder)}" ${mask}></label>
    <p class="wide" id="contact-hint">${e(copy.contact_hint)}</p>
    <label class="wide">${e(copy.message_label)}<textarea name="message" rows="4" maxlength="4000" placeholder="${e(copy.message_placeholder)}" ${mask}></textarea></label>
  </div>
  <button class="button" type="submit" ${mask}><span data-sending="${e(copy.submitting_button)}">${e(copy.submit_button)}</span>${arrow}</button>
  <div id="inquiry-status" role="status" aria-live="polite" aria-atomic="true">${states.map(key=>`<p hidden data-state="${key}">${status(key)}</p>`).join('')}</div>
  <p class="notice">${e(copy.privacy_note)}</p></form>`
}
export function contact() {
  const list=range(449,5,n=>`<li><strong>${v(n)}</strong><p>${e(after(n))}</p></li>`).join('')
  const codes=[ui.qrWeb,ui.qrChat].map((label,i)=>`<figure>${data('qr'+i+'.svg').replace('<svg ',`<svg role="img" aria-label="${e(label)}" `)}<figcaption>${v(458,2*i+1)}</figcaption></figure>`).join('')
  const channels=`<div class="direct" data-location="direct"><dl><dt>${v(455)}</dt><dd>${mail()}</dd><dt>${link('WhatsApp',greeting())} / Tel</dt><dd>${tel()}</dd><dt>${v(457)}</dt><dd>${e(address)}</dd></dl><div class="codes">${codes}</div></div>`
  return intro(15,val(447))+section(`<div class="contact"><div><ol>${list}</ol>${channels}</div>${form()}</div>`,'stone')
}

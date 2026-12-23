import {data,pages, nav, ui, e, v, val, values, pairs, origin, legal, address, phone, email, pdf, faq, dims, arrow, download, chat, envelope, greeting, models, solutions} from './content.mjs'

export function image(name,alt,{priority=false,extra=''}={}) {
  const [width,height]=dims[name]
  if(!alt) throw Error('alt: '+name)
  return `<img src="/assets/${name}.webp" width="${width}" height="${height}" alt="${e(alt)}" ${priority?'fetchpriority="high"':'loading="lazy" decoding="async"'} ${extra}>`
}
const brand=`<a class="brand" href="/">${data('../assets/pulveron.svg').replace('<svg ','<svg role="img" aria-label="PULVERON" ')}</a>`
const orgID=origin+'/#organization', siteID=origin+'/#website', share=origin+'/assets/og-pulveron.jpg'
const logo=origin+'/apple-touch-icon.png'
const crumbs=p=>{
  const parent=nav.find(([,url])=>p.path.startsWith(url)&&p.path!==url)
  return [['PULVERON','/'],...(parent?[parent]:[]),[nav.find(([,url])=>p.path===url)?.[0]||p.h1,p.path]]
}
function schema(p) {
  if (p.type==='Organization') return [
    {'@type':'Organization','@id':orgID,name:'PULVERON',legalName:legal,url:origin,email,telephone:phone,
      logo,address:{'@type':'PostalAddress',addressLocality:'Xingyang, Zhengzhou',addressRegion:'Henan',addressCountry:'CN'}},
    {'@type':'WebSite','@id':siteID,name:'PULVERON',url:origin,publisher:{'@id':orgID},inLanguage:'en'}]
  const url=origin+p.path, id=url+'#breadcrumb'
  const breadcrumb={'@type':'BreadcrumbList','@id':id,itemListElement:crumbs(p).map(([name,link],i)=>({'@type':'ListItem',position:i+1,name,item:origin+link}))}
  const entity={'@type':p.type,url,name:p.h1,description:p.description,inLanguage:'en',isPartOf:{'@id':siteID}}
  if(p.type==='Article') Object.assign(entity,{headline:p.h1,author:{'@type':'Organization',name:val(400).split(' · ')[0]},
    publisher:{'@type':'Organization','@id':orgID,name:'PULVERON',logo},
    datePublished:'2026-12-23',dateModified:'2026-12-23',mainEntityOfPage:url,image:share})
  else entity.breadcrumb={'@id':id}
  if(p.type==='FAQPage') entity.mainEntity=faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))
  return [breadcrumb,entity]
}
function seo(p) {
  if(!p.type)return `<meta name="robots" content="${v(485)}">`
  const url=origin+p.path
  const og={type:p.type==='Article'?'article':'website',site_name:'PULVERON',title:p.title,description:p.description,url,locale:'en_US',
    image:share,'image:type':'image/jpeg','image:width':1200,'image:height':630,'image:alt':val(29)}
  const twitter={card:'summary_large_image',title:p.title,description:p.description,image:share,'image:alt':val(29)}
  return `<meta name="description" content="${e(p.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" type="text/plain" href="/llms.txt">
${Object.entries(og).map(([k,s])=>`<meta property="og:${k}" content="${e(s)}">`).join('\n')}
${Object.entries(twitter).map(([k,s])=>`<meta name="twitter:${k}" content="${e(s)}">`).join('\n')}
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':schema(p)}).replaceAll('<','\\u003c')}</script>`
}
export function link(label,url,style='',icon='',extra='') {
  const isDownload=url===pdf, isChat=url.startsWith('https://wa.me/')
  const event=isChat?'whatsapp_click':url.startsWith('/contact/')?'inquiry_entry_click':isDownload?'catalogue_download':url.startsWith('mailto:')?'email_inquiry_click':url.startsWith('tel:')?'phone_click':''
  return `<a href="${e(url)}"${style?` class="${style}"`:''}${event?` data-event="${event}"`:''}${isDownload?' download':''}${isChat?' target="_blank" rel="noopener noreferrer"':''} ${extra}>${e(label)}${icon}</a>`
}
export const action=(label,url,quiet=false)=>link(label,url,quiet?'text-link':'button',url===pdf?download:arrow)
export const contactLinks=(tag,query,primary=val(10,1),secondary=val(10))=>`<div class="actions">${action(primary,query)}${link(secondary,greeting(tag),'text-link',chat)}</div>`
export const mail=()=>link(email,'mailto:'+email)
export const tel=()=>link(phone,'tel:'+phone.replaceAll(' ',''))
function header(p,query) {
  const links=nav.map(([label,url])=>link(label,url==='/contact/'?query:url,'','',p.path===url?'aria-current="page"':p.path.startsWith(url)?'aria-current="location"':'')).join('')
  return `<a href="#main" class="skip">${ui.skip}</a>
<header class="mast" data-location="header">${brand}<nav aria-label="${ui.primary}">${links}</nav>
<button class="toggle" type="button" aria-controls="drawer" aria-haspopup="dialog" aria-expanded="false" aria-label="${ui.open}"><i></i><i></i></button></header>
<dialog id="drawer" data-location="drawer" aria-label="${ui.mobile}">
<div class="drawer-head">${brand}<button type="button" class="dismiss" aria-label="${ui.close}" autofocus><i></i><i></i></button></div>
<nav aria-label="${ui.mobile}">${links}</nav></dialog>`
}
function footer(query,tag) {
  const group=n=>`<div><strong>${v(n)}</strong>${pairs(n,1).map(([s,url])=>link(s,url==='/contact/'?query:url)).join('')}</div>`
  return `<footer data-location="footer"><div class="wrap">
<div class="signature">${brand}<p>${v(14)}</p></div>
<div class="foot-cols">${group(16)}${group(17)}
<div><strong>${v(18)}</strong>${mail()}<span>${link('WhatsApp',greeting(tag))} / Tel: ${tel()}</span><span>${e(address)}</span></div></div>
<div class="legal"><small>${v(19)}</small>${link(val(19,1),val(19,2))}${link(val(19,3),pdf,'',download)}</div></div></footer>`
}
function rail(tag,query) {
  return `<aside class="connect" aria-label="${ui.rail}" data-location="rail">
${link(val(10),greeting(tag),'',chat)}${link(val(10,1),query,'',envelope)}</aside>`
}
export function render(n,content) {
  const p=pages[n-1],context=n===8?solutions[0]:models[n-3]
  const {query='/contact/',tag=''}=context||{}
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1E2226">
<title>${e(p.title)}</title>
${seo(p)}
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/site.css">${n===1||n===9?'\n<link rel="stylesheet" href="/assets/factory.css">':''}${n===9?'\n<script defer src="/assets/factory.js"></script>':''}
<script>if('IntersectionObserver' in window) document.documentElement.classList.add('motion')</script>
<script src="/assets/analytics-config.js" defer></script>
<script src="/assets/site.js" defer></script>
</head>
<body class="${n===1?'home':'inside'}" data-path="${p.path}" data-context="${e(tag)}">
${header(p,query)}
<main id="main" tabindex="-1">${content}</main>
${footer(query,tag)}
${rail(tag,query)}
</body></html>\n`
}
export function intro(n,lead,extra='',pre='',attrs='') {
  const page=pages[n-1],trail=crumbs(page).slice(0,-1)
  return `<section class="intro dark" ${attrs}><div class="wrap">
<nav class="crumbs" aria-label="${ui.crumb}">${trail.map(([s,u])=>link(s,u)).join('')}<span aria-current="page">${e(nav.find(([,u])=>u===page.path)?.[0]||({3:'PV-RM',4:'PV-UM',5:'PV-VM',6:'PV-VMX',7:val(38,2)})[n]||page.title.split(' | ')[0])}</span></nav>
<div class="intro-grid${extra?' split':''}"><div class="enter">${pre}<h1>${e(page.h1)}</h1><p>${e(lead)}</p></div>${extra}</div>
</div></section>`
}

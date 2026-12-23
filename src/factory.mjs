import {factoryLine as line,factoryValues as values,factoryRow,range,e,ui,pdf,greeting,chat} from './content.mjs'
import {image,action,link} from './shell.mjs'

// Only the hash-checked expansion supplies page text, including captions and alt text.
const copy = n => e(values(n)[0])
const pairs = n => values(n).flatMap((s,i,a)=>i%2 ? [] : [[s,a[i+1]]])
const after = n => e(line(n))
const section = (id,theme,body) => `<section id="${id}" class="factory block ${theme}"><div class="wrap">${body}</div></section>`
const heading = (n,lead) => `<div class="heading"><h2>${copy(n)}</h2>${lead?`<p>${copy(lead)}</p>`:''}</div>`

function metrics(start) {
  return `<dl class="plant-stats">${range(start,6,n=>{
    const [stat,label]=values(n)
    const number=e(stat).replace(/ (.+)$/, ' <small>$1</small>')
    return `<div><dt>${e(label)}</dt><dd>${number}</dd></div>`
  }).join('')}</dl>`
}

function gallery(start,count,layout) {
  return `<div class="plant-photos ${layout}">${range(start,count,n=>{
    const [label,id]=values(n)
    const priority=layout==='campuses' && id==='campus-front'
    return `<figure class="reveal"><div class="photo">${image(id,label,{priority})}</div><figcaption>${e(label)}</figcaption></figure>`
  }).join('')}</div>`
}

function features(start,count,kind) {
  return `<div class="plant-features ${kind}">${range(start,count,n=>{
    const title=copy(n).replace(/^((?:W|QC-)\d\d ·) /,'<span>$1</span> ')
    return `<article><h3>${title}</h3><p>${after(n)}</p></article>`
  }).join('')}</div>`
}

export function homeFactory() {
  const links=pairs(29).map(([label,url],i)=>action(label,url,i>0)).join('')
  return section('factory','dark',heading(10,11)+metrics(13)+gallery(20,4,'showcase')+
    features(25,4,'support-grid')+`<div class="actions">${links}</div>`)
}

function heritage() {
  const intro=`<div class="plant-intro enter"><div><p class="brow">${copy(41)}</p><h1>${copy(42)}</h1></div>
    <div><p>${e(line(44))}</p><p>${e(line(46))}</p></div></div>`
  const history=`<div class="plant-history"><h2>${copy(57)}</h2><ol>${range(58,5,n=>{
    const [year,title]=values(n)
    return `<li><span>${e(year)}</span><h3>${e(title)}</h3><p>${after(n)}</p></li>`
  }).join('')}</ol></div>`
  return section('heritage','dark',intro+metrics(48)+gallery(55,2,'campuses')+history)
}

function manufacturing() {
  return section('manufacturing','stone',heading(65,66)+features(68,6,'stages')+
    gallery(75,5,'workshop')+gallery(80,6,'machining'))
}

const emphasis = text => e(text).replace(/^([^:]+:)/,'<strong>$1</strong>')
function quality() {
  const progress=`<ol class="plant-progress">${values(96).map(s=>`<li>${emphasis(s)}</li>`).join('')}</ol>`
  return section('qc','graphite',heading(88,89)+features(91,4,'gates')+progress+
    `<p class="inspection">${emphasis(values(98)[0])}</p>`)
}

function credentials() {
  function group(title,kind,records) {
    const note=title===103?`<p class="scope">${emphasis(values(104)[0])}</p>`:`<p>${copy(title+1)}</p>`
    const items=records.map(([label,id])=>`<figure>${image(id,label,{extra:'draggable="false"'})}<figcaption>${e(label)}</figcaption></figure>`)
    return `<article class="archive ${kind}"><div><h3>${copy(title)}</h3>${note}</div><div class="records">${items.join('')}</div></article>`
  }
  return section('credentials','white',heading(101,102)+group(103,'iso',pairs(105))+
    group(106,'patents',range(109,8,n=>values(n)))+group(117,'credit',pairs(119))+group(120,'honors',pairs(122)))
}

function service() {
  const row=n=>factoryRow(n).map(e)
  const table=`<h3 id="parts-heading">${copy(142)}</h3>
    <div class="parts" tabindex="0" role="region" aria-labelledby="parts-heading"><table>
    <thead><tr>${row(144).map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
    <tbody>${range(146,3,n=>{
      const [name,parts,air]=row(n)
      return `<tr><th scope="row">${name}</th><td>${parts}</td><td>${air}</td></tr>`
    }).join('')}</tbody></table></div>`
  const [inquiry,url,whatsapp,catalog]=values(152)
  const cta=`<div class="plant-tour"><h2>${copy(151)}</h2><div class="actions">${action(inquiry,url)}${link(whatsapp,greeting(),'text-link',chat)}${action(catalog,pdf,true)}</div></div>`
  return section('service','dark',heading(136)+features(138,4,'commitments')+table+cta)
}

export function about() {
  const links=pairs(38).map(([s,url],i)=>link(s,url,'','',i?'':'aria-current="location"')).join('')
  const nav=`<nav aria-label="${e(ui.anchors)}" class="plant-nav dark"><div>${links}</div></nav>`
  const logistics=section('logistics','stone',heading(125)+features(127,3,'packing')+gallery(131,3,'dispatch'))
  return nav+heritage()+manufacturing()+quality()+credentials()+logistics+service()
}

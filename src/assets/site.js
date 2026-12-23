(() => {
  'use strict'
  const all = (selector, base = document) => Array.from(base.querySelectorAll(selector))
  const one = (selector, base = document) => base.querySelector(selector)
  const production = window.location.hostname === 'pulveron.com' && location.protocol === 'https:'
  const body = document.body
  const drawer = one('#drawer'), trigger = one('.toggle')
  let lastTrigger
  function closeMenu() {
    if (!drawer.open) return
    drawer.close()
    document.documentElement.classList.remove('locked')
    trigger.setAttribute('aria-expanded','false')
    lastTrigger.focus({preventScroll:true})
  }
  trigger.addEventListener('click', () => {
    if (drawer.open) return closeMenu()
    lastTrigger = trigger
    trigger.setAttribute('aria-expanded','true')
    document.documentElement.classList.add('locked')
    drawer.showModal()
  })
  drawer.addEventListener('cancel',event => {event.preventDefault(); closeMenu()})
  drawer.addEventListener('click',event => {
    if (event.target.closest('button,a') || event.clientX < drawer.getBoundingClientRect().left) closeMenu()
  })
  matchMedia('(min-width: 961px)').addEventListener('change',closeMenu)
  all('.faq button').forEach(button => {
    const panel = document.getElementById(button.getAttribute('aria-controls'))
    panel.inert = true
    button.addEventListener('click', () => {
      const expand = button.getAttribute('aria-expanded') !== 'true'
      button.setAttribute('aria-expanded',String(expand))
      panel.inert = !expand
    })
  })
  if ('IntersectionObserver' in window) {
    const once = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) if (isIntersecting) {
        target.classList.add('shown')
        once.unobserve(target)
      }
    },{rootMargin:'0px 0px 65px 0px'})
    all('.reveal').forEach(node => once.observe(node))
  }

  const entries = all('a[data-event]').filter(a => !a.closest('.solution'))
  function setContext(tag, wa, inquiry) {
    body.dataset.context = tag
    for (const a of entries) {
      if (a.dataset.event === 'whatsapp_click') a.href = wa
      if (a.dataset.event === 'inquiry_entry_click') a.href = inquiry
    }
  }
  const sections = all('.solution')
  if (sections.length) {
    let queued = false
    const update = () => {
      queued = false
      const active = sections.findLast(s => s.getBoundingClientRect().top <= innerHeight*.5) || sections[0]
      if (body.dataset.context !== active.dataset.context) {
        setContext(active.dataset.context,one('[data-event="whatsapp_click"]',active).href,one('[data-event="inquiry_entry_click"]',active).href)
      }
    }
    function schedule() {
      if (!queued) requestAnimationFrame(update)
      queued = true
    }
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    update()
  }

  const form=one('#inquiry')
  if (form) {
    const fields=form.elements, select=fields.equipment, hint=one('#prefill')
    const categories=new Map(Array.from(select.options,option=>[option,option.value]))
    const original=one('.connect a').href
    const params=new URLSearchParams(location.search)
    // Only approved options may become a context or a tracking label.
    const match=Array.from(select.options).find(o => {
      const value=params.get(o.dataset.param)
      return value && (o.value===value || o.dataset.tag===value)
    })
    function setSelection() {
      const o=select.selectedOptions[0]
      setContext(o.dataset.tag||'',o.dataset.wa||original,'#inquiry')
      hint.hidden=o!==match
      hint.textContent=hint.hidden?'':hint.dataset.prefix+o.value+hint.dataset.suffix
    }
    if (match) {
      if (params.get(match.dataset.param)===match.dataset.tag) match.value=match.textContent=match.dataset.tag
      select.value=match.value
    }
    setSelection()
    select.addEventListener('change',setSelection)
    const submit=one('[type=submit]',form)
    const feedback=state=>{
      all('[data-state]',form).forEach(el => {el.hidden=el.dataset.state!==state})
      if (state && state!=='sending') one('[role=status]',form).scrollIntoView({block:'nearest'})
    }
    form.addEventListener('input',event => {
      event.target.removeAttribute('aria-invalid')
      if (!submit.disabled) feedback('')
    })
    form.addEventListener('submit',async event=>{
      event.preventDefault()
      if (submit.disabled) return
      const required=all('[required]',form)
      const missing=required.filter(f=>!f.value.trim())
      const invalid=missing.length ? missing : fields.email.validity.valid ? [] : [fields.email]
      required.forEach(f=>f.setAttribute('aria-invalid',String(invalid.includes(f))))
      if (invalid.length) {
        feedback(missing.length?'missing':'emailInvalid')
        invalid[0].focus()
        return
      }
      if (!production) return feedback('failed')
      submit.disabled=true
      feedback('sending')
      const equipmentSeries=categories.get(select.selectedOptions[0]) || 'general'
      try {
        const response=await fetch(form.action, {method:'POST',body:new FormData(form),headers:{Accept:'application/json'},
          mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(15000)})
        const data=!response.redirected && response.status===200 && await response.json()
        if (!data || data.ok!==true || data.success!==true) return feedback('failed')
      } catch {
        return feedback('failed')
      } finally {
        submit.disabled=false
      }
      feedback('sent')
      if (typeof window.gtag==='function') {
        window.gtag('event','generate_lead',{event_category:'inquiry',equipment_series:equipmentSeries})
      }
    })
  }

  if (!production) return
  const {GA4_MEASUREMENT_ID:ga,CLARITY_PROJECT_ID:clarity}=window.PULVERON_ANALYTICS || {}
  const enableGA=typeof ga==='string' && /^G-[A-Z0-9]{10}$/.test(ga)
  const enableClarity=typeof clarity==='string' && /^[a-z0-9]{8,16}$/.test(clarity)
  if (!enableGA && !enableClarity) return
  function load(src) {
    const script=document.createElement('script')
    script.async=true
    script.src=src
    document.head.appendChild(script)
  }
  const path=body.dataset.path
  if (enableGA) {
    window.dataLayer=window.dataLayer||[]
    window.gtag=function(){window.dataLayer.push(arguments)}
    window.gtag('js',new Date())
    window.gtag('config',ga,{allow_google_signals:false,allow_ad_personalization_signals:false})
    load('https://www.googletagmanager.com/gtag/js?id='+ga)
  }
  if (enableClarity) {
    window.clarity=function(){(window.clarity.q=window.clarity.q||[]).push(arguments)}
    load('https://www.clarity.ms/tag/'+clarity)
  }
  const clicks=new Set(['whatsapp_click','inquiry_entry_click','email_inquiry_click','catalogue_download','phone_click'])
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[data-event]')
    if (!a || !clicks.has(a.dataset.event)) return
    const name=a.dataset.event
    const info={page_path:path,entry:a.closest('[data-location]')?.dataset.location||'main',
      context_label:a.closest('[data-context]')?.dataset.context||''}
    if (enableGA) window.gtag('event',name,info)
    if (enableClarity) window.clarity('event',name)
  },true)
})()

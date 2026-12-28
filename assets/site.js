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
    const fields=form.elements
    fields.form_loaded_at.value=Date.now()
    fields.page_url.value=one('link[rel=canonical]').href
    fields.page_lang.value=document.documentElement.lang

    // Never send a raw URL parameter or form field to analytics or WhatsApp.
    const contexts=JSON.parse(form.dataset.contexts)
    const params=new URLSearchParams(location.search)
    let context, product=''
    for (const key of ['equipment','model','solution']) {
      const value=params.get(key)?.trim()
      if (!value) continue
      const kind=key==='solution'?'solution':'model'
      context=contexts.find(c=>c.key===kind && [c.name,c.tag,...c.aliases].some(s=>s.toLowerCase()===value.toLowerCase()))
      if (context) {
        product=value
        break
      }
    }
    if (!context) {
      const previous=document.referrer ? new URL(document.referrer) : null
      context=contexts.find(c=>c.tag===body.dataset.context ||
        (c.path && previous?.origin===location.origin && c.path===previous.pathname))
      product=context?.name || ''
    }
    fields.inferred_product.value=product
    setContext(context?.tag||'',context?.wa||one('.connect a').href,'#inquiry')
    const equipmentSeries=context?.name || 'general'
    const submit=one('[type=submit]',form)
    const label=one('[data-sending]',submit), idle=label.textContent
    const contacts=[fields.email,fields.whatsapp]
    const feedback=state=>{
      all('[data-state]',form).forEach(el => {el.hidden=el.dataset.state!==state})
      if (state) one('[role=status]',form).scrollIntoView({block:'nearest'})
    }
    form.addEventListener('input',event => {
      if (contacts.includes(event.target)) contacts.forEach(f=>f.removeAttribute('aria-invalid'))
      if (!submit.disabled) feedback('')
    })
    form.addEventListener('submit',async event=>{
      event.preventDefault()
      if (submit.disabled) return
      const email=fields.email.value.trim(), phone=fields.whatsapp.value.trim()
      const invalid=[]
      if (!email && !phone) invalid.push(...contacts)
      if (email && (!fields.email.validity.valid || !/@[^@]+\.[^@]+$/.test(email) ||
          email.split('@')[0].length>64 || /^\.|\.@|\.\./.test(email))) invalid.push(fields.email)
      if (phone && (!/^\+?[0-9 ().-]+$/.test(phone) || phone.replace(/\D/g,'').length<6)) invalid.push(fields.whatsapp)
      contacts.forEach(f=>f.setAttribute('aria-invalid',String(invalid.includes(f))))
      if (invalid.length) {
        feedback('validation_error')
        return invalid[0].focus()
      }
      if (!production) return feedback('fallback_error')
      const payload=new FormData(form)
      submit.disabled=true
      label.textContent=label.dataset.sending
      feedback('')
      try {
        const response=await fetch(form.action, {method:'POST',body:payload,headers:{Accept:'application/json'},
          mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(15000)})
        if (response.redirected) return feedback('fallback_error')
        if (response.status===429) return feedback('rate_limit_error')
        const data=await response.json()
        if (response.status===422) {
          if (data?.error!=='fast_submit_retry') return feedback('validation_error')
          if (Number.isSafeInteger(data.retry_from_ms)) fields.form_loaded_at.value=data.retry_from_ms
          return feedback('fast_submit_retry')
        }
        if (response.status!==200 || data?.ok!==true) return feedback('fallback_error')
      } catch {
        return feedback('fallback_error')
      } finally {
        submit.disabled=false
        label.textContent=idle
      }
      feedback('success_message')
      if (!payload.get('website') && typeof window.gtag==='function') {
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
    const config={allow_google_signals:false,allow_ad_personalization_signals:false}
    if (form) {
      config.page_location=one('link[rel=canonical]').href
      config.page_referrer=document.referrer ? new URL(document.referrer).origin : ''
    }
    window.gtag('config',ga,config)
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

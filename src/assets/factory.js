(() => {
  const nav = document.querySelector('.plant-nav')
  const strip = nav.firstElementChild
  const links = [...strip.querySelectorAll('a')]
  const sections = links.map(link => document.getElementById(link.hash.slice(1)))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let current, queued = false

  // Keep the active anchor visible without scrolling the page or moving focus.
  function update() {
    queued = false
    const boundary = nav.offsetHeight + 32
    const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= boundary)
    const active = links[Math.max(0,index)]
    if (current === active) return
    strip.querySelector('[aria-current]')?.removeAttribute('aria-current')
    current = active
    current.setAttribute('aria-current','location')
    if (strip.scrollWidth <= strip.clientWidth) return
    const left = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2
    strip.scrollTo({left,behavior:reduced.matches?'instant':'smooth'})
  }
  function schedule() {
    if (!queued) requestAnimationFrame(update)
    queued = true
  }
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',()=>{current = null; schedule()})
  update()

  // The comparison has a pinned first column. Expose the remaining scroll range
  // even on touch screens that hide the native scrollbar when it is idle.
  const parts = document.querySelector('.parts')
  function position() {
    const extent = parts.scrollWidth - parts.clientWidth
    parts.style.setProperty('--position', (extent ? 100 * parts.scrollLeft / extent : 0) + '%')
  }
  function measure() {
    parts.style.setProperty('--overflow', parts.scrollWidth > parts.clientWidth ? 1 : 0)
    parts.style.setProperty('--thumb', 100 * parts.clientWidth / parts.scrollWidth + '%')
    position()
  }
  parts.addEventListener('scroll',position,{passive:true})
  window.addEventListener('resize',measure)
  measure()
})()

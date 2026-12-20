// Keep native touch scrolling and pinch zoom. Tablets that send a pen or
// mouse drag over the scenery need a fallback when the browser doesn't pan.
export function setupInput(main: HTMLElement, floors: HTMLElement[], follow: (floor: HTMLElement) => void) {
  let drag: { id: number; y: number; scroll: number } | undefined
  let settleTimer = 0
  let swipe = false
  let touching = false
  let startScroll = 0

  function settle() {
    if (!swipe || touching || drag || document.querySelector('dialog[open]')) return
    swipe = false
    if (Math.abs(scrollY - startScroll) < 5) return
    if (!document.documentElement.classList.contains('moving') || (visualViewport?.scale ?? 1) > 1)
      return
    // If a swipe stopped in the gap between titles, reveal the nearer room.
    const next = floors.find((floor) => floor.offsetTop > scrollY)
    if (!next) return
    const remaining = next.offsetTop - scrollY
    if (remaining < innerHeight * 0.17 || remaining > innerHeight * 0.83) return
    const target = remaining > innerHeight / 2 ? floors[floors.indexOf(next) - 1] : next
    // A tall project list may extend beyond the viewport. Keep its lower
    // edge in view when settling back onto that landing.
    if (target !== next && target.offsetHeight > innerHeight + 1)
      window.scrollTo({ top: next.offsetTop - innerHeight })
    else follow(target)
  }

  function scheduleSettle() {
    clearTimeout(settleTimer)
    if (swipe) settleTimer = window.setTimeout(settle, 160)
  }
  window.addEventListener('scroll', scheduleSettle, { passive: true })
  const reset = () => {
    swipe = false
    drag = undefined
    touching = false
  }
  window.addEventListener('wheel', reset, { passive: true })
  window.addEventListener('keydown', reset)
  window.addEventListener('blur', reset)
  main.addEventListener(
    'touchstart',
    (event) => {
      startScroll = scrollY
      touching = true
      swipe = event.touches.length === 1
    },
    { passive: true },
  )
  function endTouch(event: TouchEvent) {
    touching = event.touches.length > 0
    scheduleSettle()
  }
  main.addEventListener('touchend', endTouch, { passive: true })
  main.addEventListener('touchcancel', endTouch, { passive: true })

  main.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return
    const target = event.target as Element
    if (target.closest('a,button') || (event.pointerType === 'mouse' && target.closest('.copy'))) return
    startScroll = scrollY
    drag = { id: event.pointerId, y: event.clientY, scroll: scrollY }
    main.setPointerCapture(event.pointerId)
  })
  main.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return
    const dy = drag.y - event.clientY
    if (!swipe && Math.abs(dy) < 5) return
    swipe = true
    window.scrollTo({ top: drag.scroll + dy, behavior: 'instant' })
  })
  function release(event: PointerEvent) {
    if (event.pointerId !== drag?.id) return
    drag = undefined
    scheduleSettle()
  }
  main.addEventListener('pointerup', release)
  main.addEventListener('pointercancel', release)
  main.addEventListener('lostpointercapture', release)
}

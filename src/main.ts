/// <reference types="vite/client" />
import { showDemos } from './features'
import { setupInput } from './input'

const root = document.documentElement
const floors = Array.from(document.querySelectorAll<HTMLElement>('main section'))
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const directory = get<HTMLDialogElement>('directory')
const next = get<HTMLAnchorElement>('next')
const motion = get('motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const { connection } = navigator as Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string; downlink?: number }
}
let lite =
  !!connection?.saveData ||
  ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') ||
  (connection?.downlink ?? Infinity) < 1.5
let paused = reduced.matches
root.classList.toggle('lite', lite)
// Read the build-time floor plan from the page so WebGL doesn't have to
// download the portfolio content a second time in its script.
const views = floors.map(el => ({
  scene: el.dataset.scene!,
  room: el.dataset.room!,
  image: el.querySelector<HTMLImageElement>('picture > img')!,
}))

function sceneURL(i: number, size: string) {
  return import.meta.env.BASE_URL + 'scenes/' + views[i].scene + '-' + size
}
function needsDetail() {
  // In portrait the scene fills the height and the sides are cropped.
  return !lite && Math.max(innerWidth, innerHeight * 16 / 9) * devicePixelRatio > 960
}
function requestScene(i: number) {
  const img = views[i]?.image
  if (!img || img.hasAttribute('src')) return
  img.src = sceneURL(i, needsDetail() ? '1672.avif' : '960.webp')
}
let refining = false
function refineExterior() {
  const img = views[0].image
  if (refining || current !== 0 || !img.complete || !img.naturalWidth || !needsDetail()) return
  // The small poster gets the first frame and the 3D module gets priority.
  // Keep the old texture on screen until its replacement decodes.
  refining = true
  img.fetchPriority = 'low'
  img.src = sceneURL(0, '1672.avif')
}
let current = -1
views.forEach(({ image: img }, i) => {
  const reveal = () => {
    img.classList.add('loaded')
    if (i === 0 && paused) refineExterior()
  }
  if (img.complete && img.naturalWidth) reveal()
  img.addEventListener('load', reveal)
  img.addEventListener('error', () => {
    if (img.src.endsWith('.avif')) img.src = sceneURL(i, '1672.webp')
    else if (img.src.endsWith('1672.webp')) img.src = sceneURL(i, '960.webp')
    else img.classList.remove('loaded')
  })
})

// Skip intermediate downloads during a long native anchor scroll. Resume
// normal loading on arrival or when the visitor interrupts the scroll.
let destination = -1
let travelTimer = 0
let flight = 0
function interruptFlight() {
  cancelAnimationFrame(flight)
  flight = 0
}
// Give each turn of the stairs time to be seen on a single tap. Drive the
// real scroll offset so a wheel, drag or swipe takes over at the same point.
function followFlight(target: HTMLElement, hash?: string) {
  interruptFlight()
  const start = scrollY
  const distance = target.offsetTop - start
  const duration = Math.max(700, Math.min(3100, 2900 * Math.abs(distance) / innerHeight))
  const began = performance.now()
  function advance(now: number) {
    const t = Math.min(1, Math.max(0, (now - began) / duration))
    const u = t < 0.15 ? t * t / 0.3 : t > 0.85 ? 0.85 - (1 - t) ** 2 / 0.3 : t - 0.075
    window.scrollTo({ top: start + distance * u / 0.85, behavior: 'instant' })
    if (t < 1) flight = requestAnimationFrame(advance)
    else {
      flight = 0
      if (hash) {
        if (location.hash !== hash) history.pushState(null, '', hash)
        target.focus({ preventScroll: true })
      }
    }
  }
  flight = requestAnimationFrame(advance)
}
for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'popstate']) {
  window.addEventListener(type, interruptFlight, { passive: true })
}
function endTravel() {
  if (destination < 0) return
  destination = -1
  clearTimeout(travelTimer)
  schedule()
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
  const target = document.getElementById(link.hash.slice(1))?.closest('section')
  endTravel()
  if (!target) return
  const i = floors.indexOf(target)
  interruptFlight()
  if (!paused && i >= 0 && link.hash === '#' + target.id && Math.abs(i - position) <= 1.01) {
    event.preventDefault()
    requestScene(i)
    followFlight(target, link.hash)
    return
  }
  if (i < 0 || Math.abs(i - current) <= 1) return
  destination = i
  requestScene(i)
  travelTimer = window.setTimeout(endTravel, 2000)
})
for (const type of ['pointerdown', 'wheel', 'keydown', 'scrollend']) {
  window.addEventListener(type, endTravel, { passive: true })
}

root.classList.add('js')
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZoneName: 'short',
})
function localTime() {
  document.querySelector('time')!.textContent = clock.format(new Date())
}
localTime()
setInterval(localTime, 15000)

function active(i: number) {
  current = i
  get('floor').textContent = '0' + i
  next.href = '#' + floors[(i + 1) % floors.length].id
  next.lastElementChild!.textContent =
    i === 0 ? 'Explore research' : i === 8 ? 'Back to ground' : 'Next floor'
  next.classList.toggle('back', i === 8)
  links.forEach((a, j) => {
    if (i === j) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}

const levels = directory.querySelectorAll<HTMLElement>('.level')
const links = directory.querySelectorAll<HTMLAnchorElement>('a')
function highlight(i: number) {
  levels.forEach((level, j) => {
    level.classList.toggle('selected', j === i)
    links[j].classList.toggle('selected', j === i)
  })
}
// The miniature is a larger pointer target for the same keyboard-accessible links.
levels.forEach((level, i) => {
  level.addEventListener('pointerenter', () => highlight(i))
  level.addEventListener('click', () => links[i].click())
})
links.forEach((link, i) => {
  link.addEventListener('pointerenter', () => highlight(i))
  link.addEventListener('focus', () => highlight(i))
})
directory.addEventListener('pointerleave', () => highlight(current))
document.querySelectorAll('[data-index]').forEach((btn) =>
  btn.addEventListener('click', () => {
    highlight(current)
    directory.showModal()
  }),
)
function dismissOnClick(dialog: HTMLDialogElement) {
  dialog.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-close],a') || e.target === dialog) dialog.close()
  })
}
dismissOnClick(directory)

if (showDemos) {
  const demo = get<HTMLDialogElement>('demo')
  dismissOnClick(demo)
  const sample = get('sample')
  const projects = [...document.querySelectorAll<HTMLButtonElement>('section [data-demo]')]
  const titles = projects.map((button) => button.closest('section')!.querySelector('h2')!.textContent!)
  let selected = 0
  async function showDemo(index: number) {
    selected = (index + projects.length) % projects.length
    const id = projects[selected].dataset.demo!
    get('demo-title').textContent = titles[selected]
    get('demo-count').textContent = `Sample demo · 0${selected + 1} / 0${projects.length}`
    get('next-demo').querySelector('span')!.textContent = titles[(selected + 1) % projects.length]
    const host = document.createElement('div')
    sample.replaceChildren(host)
    host.setAttribute('role', 'status')
    host.textContent = 'Loading demo…'
    if (!demo.open) demo.showModal()
    demo.scrollTop = 0
    try {
      const { demos } = await import('./demos')
      if (!host.isConnected || !demo.open) return
      host.removeAttribute('role')
      host.replaceChildren()
      demos[id](host)
    } catch {
      host.textContent = 'Demo unavailable. Check your connection and reopen it.'
      return
    }
    if (id === 'midnight') host.querySelector('button')!.focus({ preventScroll: true })
  }
  get('next-demo').onclick = () => showDemo(selected + 1)
  get('prev-demo').onclick = () => showDemo(selected - 1)
  demo.addEventListener('close', () => sample.replaceChildren())
  document.querySelectorAll<HTMLButtonElement>('[data-demo]').forEach((button) => {
    button.onclick = () => {
      if (directory.open) directory.close()
      showDemo(projects.findIndex((project) => project.dataset.demo === button.dataset.demo))
    }
  })
}

let position = 0
let frame = 0
let tower: ReturnType<typeof import('./tower').createTower> | undefined
let upgradeStarted = false
let rendererFailed = false
let immersive = false
const copies = floors.map((el) => el.querySelector<HTMLElement>('.copy')!)
function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update)
}
function showStage(visible: boolean) {
  if (visible === immersive) return
  immersive = visible
  if (visible) refineExterior()
  const splash = get('splash')
  if (visible && !splash.hidden && !splash.classList.contains('opening')) {
    splash.classList.add('opening')
    // The exit runs only after the first successful render. Always release
    // the overlay, including when CSS animations are disabled or interrupted.
    setTimeout(() => { splash.hidden = true }, 850)
  }
  if (!visible && !paused) movePosters()
  root.classList.toggle('immersive', visible)
}
// The same scroll position drives either renderer. Keep the lightweight
// camera running until all textures needed for this frame are on the GPU.
const pictures = views.map(({ image }) => image.parentElement!)
const clamp = (value: number) => Math.min(1, Math.max(0, value))
function smooth(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}
const ascent = get('ascent')
const altitude = get('altitude')
const roomName = get('room-name')
const levelName = get('level-name')
function wayfinding() {
  const level = Math.floor(position)
  const t = position - level
  const height = 4 * (level + smooth((t - 0.3) / 0.4))
  const opacity = level ? smooth((t - 0.1) / 0.13) * smooth((0.92 - t) / 0.12) : 0
  ascent.style.opacity = String(opacity)
  get('stage').style.setProperty('--travel', String(opacity))
  if (!opacity) return
  altitude.textContent = height.toFixed(1).padStart(4, '0') + ' M'
  ascent.style.setProperty('--ticks', (height % 1) * 50 + 'px')
  const title = views[level + 1].room
  if (roomName.textContent !== title) {
    levelName.textContent = 'Floor 0' + (level + 1)
    roomName.textContent = title
  }
  const reveal = smooth((t - 0.42) / 0.13) * smooth((0.77 - t) / 0.08)
  ascent.style.setProperty('--reveal', String(reveal))
}
function movePosters() {
  const index = Math.floor(position)
  const fraction = position - index
  const lift = smooth((fraction - 0.2) / 0.6)
  get('stage').style.setProperty('--lift', String(index ? lift : 0))
  pictures.forEach((picture, i) => {
    const active = i === index || (i === index + 1 && fraction > 0)
    picture.classList.toggle('in-frame', active)
    if (!active) return
    if (index === 0) {
      const zoom = i ? 1.12 : 1 + Math.min(fraction, 0.64) ** 2 * 3
      picture.style.transform = `scale(${zoom})`
      if (i) {
        const edge = (1 - smooth((fraction - 0.23) / 0.47)) * 100
        picture.style.clipPath = `inset(${edge * 0.68}% ${edge * 0.18}% ${edge * 0.32}% ${edge * 0.82}%)`
      }
    } else {
      // A cutaway lift for browsers without WebGL. Both rooms move as a
      // single stack, separated by a solid illuminated floor.
      const delta = lift - (i - index)
      picture.style.clipPath = ''
      picture.style.transform = `translateY(${delta * 125}%) scale(1.12)`
    }
  })
}
function update() {
  frame = 0
  const index = Math.max(
    0,
    floors.findLastIndex((el) => el.offsetTop <= scrollY + 1),
  )
  const el = floors[index]
  const fraction = Math.max(0, 1 - (el.offsetTop + el.offsetHeight - scrollY) / innerHeight)
  position = Math.min(8, index + fraction)
  // Limit fetches to the visible floor and the one being entered.
  if (destination < 0) {
    requestScene(index)
    if (fraction > 0) requestScene(index + 1)
  } else if (Math.abs(position - destination) < 0.01) endTravel()
  if (Math.round(position) !== current) active(Math.round(position))
  if (paused || immersive || rendererFailed) refineExterior()
  root.style.setProperty('--progress', String(position / 8))
  const shade = Math.min(1, (position - 0.17) / 0.17, (7.93 - position) / 0.075)
  get('stage').style.setProperty('--shade', String(Math.max(0, shade)))
  root.classList.toggle('approaching', position > 0.07)
  root.classList.toggle('roof', position >= 7.88)
  root.classList.toggle('workshop', views[current].scene === 'workshop')
  root.classList.toggle('research', floors[current].id === 'research')
  root.classList.toggle('inside', position > 0.265 && position < 7.88)
  // Long directory jumps take the express lift. Playing every stair turn
  // in one native anchor scroll would spin the camera several times.
  tower?.(position, !paused && destination < 0)
  if (paused) return
  wayfinding()
  if (!immersive) movePosters()
  copies.forEach((copy, i) => {
    const distance = Math.abs(position - i)
    const visible = smooth(((i === 8 ? 0.13 : i ? 0.22 : 0.24) - distance) / 0.125)
    copy.style.opacity = String(visible)
    copy.style.pointerEvents = visible > 0.2 ? 'auto' : 'none'
    copy.style.translate = visible ? `0 ${(position - i) * innerHeight * 0.81}px` : ''
  })
}
function fallback() {
  rendererFailed = true
  get('splash').hidden = true
  refineExterior()
  tower?.(position, false)
  tower = undefined
  showStage(false)
}

async function enhance() {
  if (upgradeStarted || paused || connection?.saveData) return
  upgradeStarted = true
  // Give the current floor first use of the connection. A slow response
  // changes the image budget, never the visitor's motion preference.
  const first = views[current].image
  await first.decode().catch(() => {})
  if (performance.now() > 2500) {
    lite = true
    root.classList.add('lite')
  }
  if (paused) {
    upgradeStarted = false
    return
  }
  try {
    const { createTower } = await import('./tower')
    if (paused) {
      upgradeStarted = false
      return
    }
    tower = createTower(get('stage'), views, showStage, fallback)
    schedule()
  } catch {
    fallback()
  }
}

function setMotion(stop: boolean) {
  paused = stop
  root.classList.toggle('still', paused)
  root.classList.toggle('moving', !paused)
  motion.setAttribute('aria-label', paused ? 'Enable motion' : 'Pause motion')
  motion.title = motion.getAttribute('aria-label')!
  if (paused) {
    get('splash').hidden = true
    interruptFlight()
  }
  if (frame) cancelAnimationFrame(frame)
  update()
  if (!paused) void enhance()
}
motion.onclick = () => setMotion(!paused)
reduced.onchange = () => setMotion(reduced.matches)
setupInput(document.querySelector('main')!, floors, followFlight)
window.addEventListener('scroll', schedule, { passive: true })
window.addEventListener('resize', schedule)
document.addEventListener('visibilitychange', schedule)
new ResizeObserver(() => {
  // Article deep links should land with the room title visible if it fits.
  const workshop = get('everything')
  workshop.querySelectorAll('article').forEach((item) => {
    item.style.scrollMarginTop = Math.min(item.offsetTop, innerHeight * 0.67) + 'px'
  })
  schedule()
}).observe(document.body)
document.addEventListener('focusin', (e) => {
  const target = e.target as HTMLElement
  const section = target.closest('section')
  if (
    !paused &&
    section &&
    target !== section &&
    (section !== floors[current] || Math.abs(position - current) > 0.18)
  ) {
    section.scrollIntoView({ behavior: 'instant' })
  }
})
setMotion(paused)

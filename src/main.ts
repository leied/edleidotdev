/// <reference types="vite/client" />
import { setupInput } from './input'

const root = document.documentElement
const floors = Array.from(document.querySelectorAll<HTMLElement>('main section'))
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const directory = get<HTMLDialogElement>('directory')
const demo = get<HTMLDialogElement>('demo')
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
const images = floors.map((el) => el.querySelector<HTMLImageElement>('picture > img')!)

function requestScene(i: number) {
  const img = images[i]
  if (!img || img.hasAttribute('src')) return
  const width = lite || innerWidth <= 760 ? 960 : 1672
  img.src = import.meta.env.BASE_URL + 'scenes/' + floors[i].dataset.scene + '-' + width + '.webp'
}
for (const img of images) {
  const reveal = () => img.classList.add('loaded')
  if (img.complete && img.naturalWidth) reveal()
  img.addEventListener('load', reveal)
  img.addEventListener('error', () => img.classList.remove('loaded'))
}
let current = -1

// Skip intermediate downloads during a long native anchor scroll. Resume
// normal loading on arrival or when the visitor interrupts the scroll.
let destination = -1
let travelTimer = 0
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
    i === 0 ? 'Scroll to enter' : i === 8 ? 'Back to ground' : 'Next floor'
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
for (const dialog of [demo, directory]) {
  dialog.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-close],a') || e.target === dialog) dialog.close()
  })
}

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

let position = 0
let frame = 0
let tower: ReturnType<typeof import('./tower').createTower> | undefined
let upgradeStarted = false
let immersive = false
const copies = floors.map((el) => el.querySelector<HTMLElement>('.copy')!)
function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update)
}
function showStage(visible: boolean) {
  if (visible === immersive) return
  immersive = visible
  if (!visible && !paused) movePosters()
  root.classList.toggle('immersive', visible)
}
// The same scroll position drives either renderer. Keep the lightweight
// camera running until all textures needed for this frame are on the GPU.
const pictures = images.map((img) => img.parentElement!)
const clamp = (value: number) => Math.min(1, Math.max(0, value))
function movePosters() {
  const index = Math.floor(position)
  const fraction = position - index
  pictures.forEach((picture, i) => {
    const active = i === index || (i === index + 1 && fraction > 0)
    picture.classList.toggle('in-frame', active)
    if (!active) return
    const delta = position - i
    const tilt = delta * 5
    const zoom = i === 0 ? 1 + Math.min(fraction, 0.64) ** 2 * 3 : 1.12 - 0.1 * Math.abs(delta)
    picture.style.transform = `perspective(110vh) translateY(${delta * 7}%) rotateX(${tilt}deg) scale(${zoom})`
    picture.style.opacity = String(i === index ? 1 : clamp((fraction - 0.32) / 0.32))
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
  root.style.setProperty('--progress', String(position / 8))
  const shade = Math.min(1, (position - 0.17) / 0.17, (7.78 - position) / 0.2)
  get('stage').style.setProperty('--shade', String(Math.max(0, shade)))
  root.classList.toggle('approaching', position > 0.07)
  root.classList.toggle('roof', position >= 7.63)
  root.classList.toggle('workshop', current === 6)
  root.classList.toggle('inside', position > 0.265 && position < 7.63)
  tower?.(position, !paused)
  if (paused) return
  if (!immersive) movePosters()
  copies.forEach((copy, i) => {
    const distance = Math.abs(position - i)
    const visible = Math.min(1, Math.max(0, ((i === 0 ? 0.24 : 0.36) - distance) / (i === 0 ? 0.13 : 0.18)))
    copy.style.opacity = String(visible)
    copy.style.pointerEvents = visible > 0.2 ? 'auto' : 'none'
    copy.style.translate = visible ? `0 ${(position - i) * innerHeight * 0.81}px` : ''
  })
}
function fallback() {
  tower?.(position, false)
  tower = undefined
  showStage(false)
}

async function enhance() {
  if (upgradeStarted || paused || connection?.saveData) return
  upgradeStarted = true
  // Give the current floor first use of the connection. A slow response
  // changes the image budget, never the visitor's motion preference.
  const first = images[current]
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
    tower = createTower(get('stage'), images, showStage, fallback)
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
  if (paused) tower?.(position, false)
  if (frame) cancelAnimationFrame(frame)
  update()
  if (!paused) void enhance()
}
motion.onclick = () => setMotion(!paused)
reduced.onchange = () => setMotion(reduced.matches)
setupInput(document.querySelector('main')!, floors)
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

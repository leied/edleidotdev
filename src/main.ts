/// <reference types="vite/client" />
import { demos } from './demos'

const root = document.documentElement
const floors = Array.from(document.querySelectorAll<HTMLElement>('main section'))
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const directory = get<HTMLDialogElement>('directory')
const demo = get<HTMLDialogElement>('demo')
const next = get<HTMLAnchorElement>('next')
const motion = get('motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const dataSaver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
let paused = reduced.matches || !!dataSaver
let current = -1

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
function showDemo(index: number) {
  selected = (index + projects.length) % projects.length
  const id = projects[selected].dataset.demo!
  get('demo-title').textContent = titles[selected]
  get('demo-count').textContent = `Sample demo · 0${selected + 1} / 0${projects.length}`
  get('next-demo').querySelector('span')!.textContent = titles[(selected + 1) % projects.length]
  const host = document.createElement('div')
  sample.replaceChildren(host)
  demos[id](host)
  if (!demo.open) demo.showModal()
  demo.scrollTop = 0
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
let loading = false
let immersive = false
const copies = floors.map((el) => el.querySelector<HTMLElement>('.copy')!)
function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update)
}
function showStage(visible: boolean) {
  if (visible === immersive) return
  immersive = visible
  root.classList.toggle('immersive', visible)
  schedule()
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
  if (Math.round(position) !== current) active(Math.round(position))
  root.style.setProperty('--progress', String(position / 8))
  const shade = Math.min(1, (position - 0.17) / 0.17, (7.65 - position) / 0.15)
  get('stage').style.setProperty('--shade', String(Math.max(0, shade)))
  root.classList.toggle('approaching', position > 0.07)
  root.classList.toggle('roof', position >= 7.5)
  root.classList.toggle('workshop', current === 6)
  root.classList.toggle('inside', position > 0.265 && position < 7.5)
  tower?.(position, !paused)
  if (!immersive) return
  copies.forEach((copy, i) => {
    const distance = Math.abs(position - i)
    const visible = Math.min(1, Math.max(0, ((i === 0 ? 0.24 : 0.36) - distance) / (i === 0 ? 0.13 : 0.18)))
    copy.style.opacity = String(visible)
    copy.style.pointerEvents = visible > 0.2 ? 'auto' : 'none'
    copy.style.translate = visible ? `0 ${(position - i) * innerHeight * 0.81}px` : ''
  })
}
function fallback() {
  setMotion(true)
  motion.hidden = true
}
async function setMotion(stop: boolean) {
  paused = stop || motion.hidden
  root.classList.toggle('still', paused)
  motion.setAttribute('aria-label', paused ? 'Enable motion' : 'Pause motion')
  motion.title = motion.getAttribute('aria-label')!
  if (paused) tower?.(position, false)
  else if (!tower && !loading) {
    loading = true
    try {
      const { createTower } = await import('./tower')
      tower = createTower(
        get('stage'),
        floors.map((el) => el.querySelector('img')!),
        showStage,
        fallback,
      )
    } catch {
      fallback()
    }
  }
  schedule()
}
motion.onclick = () => setMotion(!paused)
reduced.onchange = () => setMotion(reduced.matches)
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
    immersive &&
    section &&
    target !== section &&
    (section !== floors[current] || Math.abs(position - current) > 0.18)
  ) {
    section.scrollIntoView({ behavior: 'instant' })
  }
})
schedule()
void setMotion(paused)

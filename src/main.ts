const root = document.documentElement
const floors = Array.from(document.querySelectorAll<HTMLElement>('main section'))
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const directory = get<HTMLDialogElement>('directory')
const demo = get<HTMLDialogElement>('demo')
const next = get<HTMLAnchorElement>('next')
const motion = get('motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const dataSaver = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData
let paused = reduced.matches || !!dataSaver
let current = -1

root.classList.add('js')
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short',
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
  next.lastElementChild!.textContent = i === 0 ? 'Scroll to enter' : i === 8 ? 'Back to ground' : 'Next floor'
  next.classList.toggle('back', i === 8)
  directory.querySelectorAll('a').forEach((a,j) => {
    if (i === j) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}

document.querySelectorAll('[data-index]').forEach(btn=>btn.addEventListener('click',()=>directory.showModal()))
for (const dialog of [demo, directory]) {
  dialog.addEventListener('click',e=>{
    if ((e.target as Element).closest('[data-close],a') || e.target === dialog) dialog.close()
  })
}

let closeDemo: (()=>void) | undefined
demo.addEventListener('close',()=>{
  closeDemo?.()
  get('sample').replaceChildren()
})
document.querySelectorAll<HTMLButtonElement>('[data-demo]').forEach(btn=>btn.onclick=async()=>{
  const { openDemo } = await import('./demos')
  closeDemo = openDemo(btn.dataset.demo!,get('sample'),get('demo-title'),paused)
  demo.showModal()
})

type View = { draw: (position:number, time:number)=>void, dispose: ()=>void }
let view: View | undefined
let loading = false
let position = 0
let frame = 0
let lastDraw = 0
function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update)
}
function update(time: number) {
  frame = 0
  const index = Math.max(0, floors.findLastIndex(el=>el.offsetTop <= scrollY+1))
  const el = floors[index]
  const fraction = Math.max(0, (scrollY - el.offsetTop) / el.offsetHeight)
  position = Math.min(8,index + fraction)
  if (Math.round(position) !== current) active(Math.round(position))
  root.style.setProperty('--progress',String(position / 8))
  root.classList.toggle('inside',position > .24 && position < 7.57)
  if (view && !paused) {
    lastDraw = time
    view.draw(position, time / 1000)
  }
}
function idle(time: number) {
  if (!view || paused) return
  if (!document.hidden && !demo.open && !directory.open && time - lastDraw > 45) schedule()
  requestAnimationFrame(idle)
}
async function setMotion(stop: boolean) {
  paused = stop
  root.classList.toggle('still',paused)
  motion.setAttribute('aria-label',paused ? 'Enable motion' : 'Pause motion')
  motion.title = motion.getAttribute('aria-label')!
  if (paused) {
    view?.dispose()
    view = undefined
    root.classList.remove('immersive')
  } else if (!loading && !view) {
    loading = true
    try {
      const { createTower } = await import('./tower')
      if (!paused) {
        view = createTower(get('stage'),floors,schedule,()=>setMotion(true))
        requestAnimationFrame(idle)
      }
    } catch {
      motion.hidden = true
    } finally {
      loading = false
    }
  }
  schedule()
}
motion.onclick = ()=>setMotion(!paused)
reduced.onchange=()=>setMotion(reduced.matches)
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',schedule)
document.addEventListener('visibilitychange',schedule)
new ResizeObserver(schedule).observe(document.body)
schedule()
void setMotion(paused)

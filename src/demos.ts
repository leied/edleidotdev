import './demos.css'

type Sample = (host: HTMLElement) => void

function drawing(host: HTMLElement) {
  const floors = [
    { x: 184, y: 161, color: '#ef8c57' },
    { x: 224, y: 111, color: '#95bbba' },
    { x: 181, y: 61, color: '#ffcd73' },
  ]
  host.innerHTML = `
    <div class="draft">
      <div class="sample-tools"><button aria-pressed="true">Allow edits</button><button>Reset</button></div>
      <svg viewBox="0 0 400 260" aria-label="Tower sketch" role="group">
        <ellipse cx="206" cy="213" rx="108" ry="24" fill="#36342b12"/>
        ${floors
          .map(
            ({ color }, i) => `
          <g class="unit" role="button" tabindex="0" aria-label="Move floor ${i + 1} with arrow keys, Enter to reset" stroke="#2c2b27" stroke-linejoin="round" stroke-width="2.1">
            <path fill="${color}" d="M-82 0 16-33 82-9-15 24Z"/>
            <path fill="${color}" d="M-82 0-15 24 82-9V21L-15 54-82 30Z"/>
            <path fill="#34281435" d="M-82 0-15 24V54L-82 30Z"/>
            <path fill="#333b3d" d="M-6 30 74 3V14L-6 41Z"/>
            <path d="M10 25v11m16-16v11m16-17v11m16-16v11" stroke="#fff7de"/>
            <path d="M-74 13l48 17m-48-10 48 17" fill="none"/>
          </g>`,
          )
          .join('')}
      </svg>
      <div class="hint" role="status"></div>
    </div>`
  const [toggle, reset] = host.querySelectorAll('button')
  const units = host.querySelectorAll<SVGGElement>('.unit')
  const positions = floors.map(({ x, y }) => ({ x, y }))
  let editing = true
  function move(i: number, x: number, y: number) {
    const p = positions[i]
    p.x = Math.max(85, Math.min(315, x))
    p.y = Math.max(36, Math.min(203, y))
    units[i].setAttribute('transform', `translate(${p.x} ${p.y})`)
  }
  function render() {
    toggle.setAttribute('aria-pressed', String(editing))
    host.querySelector('.hint')!.textContent = editing ? 'Drag a floor or use the arrow keys.' : 'View only'
    units.forEach((unit) => {
      unit.tabIndex = editing ? 0 : -1
      unit.setAttribute('aria-disabled', String(!editing))
    })
    reset.disabled = !editing
  }
  toggle.onclick = () => {
    editing = !editing
    render()
  }
  reset.onclick = () => floors.forEach(({ x, y }, i) => move(i, x, y))
  units.forEach((unit, i) => {
    const p = positions[i]
    move(i, p.x, p.y)
    // Invert the SVG viewport transform so dragging also works on phones.
    const point = (e: PointerEvent) =>
      new DOMPoint(e.clientX, e.clientY).matrixTransform(unit.ownerSVGElement!.getScreenCTM()!.inverse())
    unit.onpointerdown = (e) => {
      if (!editing || !e.isPrimary || e.button !== 0) return
      const start = point(e)
      const dx = start.x - p.x,
        dy = start.y - p.y
      unit.setPointerCapture(e.pointerId)
      unit.onpointermove = (event) => {
        if (!editing || !unit.hasPointerCapture(event.pointerId)) return
        const cursor = point(event)
        move(i, cursor.x - dx, cursor.y - dy)
      }
    }
    unit.onkeydown = (e) => {
      if (!editing) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        move(i, floors[i].x, floors[i].y)
        return
      }
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      move(
        i,
        p.x + (e.key === 'ArrowRight' ? 8 : e.key === 'ArrowLeft' ? -8 : 0),
        p.y + (e.key === 'ArrowDown' ? 8 : e.key === 'ArrowUp' ? -8 : 0),
      )
    }
  })
  render()
}

function reader(host: HTMLElement) {
  const papers = [
    ['Fog in the Cascades', 'Cloud droplets collect on needles and fall to the forest floor.'],
    ['Water in the canopy', 'Needle shape affects how much moisture a tree collects.'],
    ['Mapping fog belts', 'Ridge elevation changes how often trees sit inside clouds.'],
  ]
  host.innerHTML = `
    <div class="papers">
      <div class="network" role="group" aria-label="Follow a citation">
        <svg viewBox="0 0 400 168" preserveAspectRatio="none" aria-hidden="true">
          <path d="M80 110 Q110 48 200 48 T320 110 Q200 165 80 110Z" fill="none" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.5"/>
        </svg>
        ${papers.map(([name], i) => `<button aria-label="Paper ${i + 1}, ${name}">0${i + 1}</button>`).join('')}
      </div>
      <div class="paper-copy" aria-live="polite"><h3></h3><p></p></div>
      <div class="citations">Related papers ${papers.map((_, i) => `<button>[${i + 1}]</button>`).join('')}</div>
    </div>`
  const nodes = host.querySelectorAll<HTMLButtonElement>('.network button')
  const refs = host.querySelectorAll<HTMLButtonElement>('.citations button')
  function select(i: number) {
    const [title, excerpt] = papers[i]
    host.querySelector('h3')!.textContent = title
    host.querySelector('p')!.textContent = excerpt
    nodes.forEach((node, j) => {
      node.setAttribute('aria-pressed', String(i === j))
      refs[j].hidden = i === j
    })
  }
  nodes.forEach((node, i) => {
    node.onclick = () => select(i)
    refs[i].onclick = () => {
      select(i)
      node.focus({ preventScroll: true })
    }
  })
  select(0)
}

function review(host: HTMLElement) {
  host.innerHTML = `
    <div class="review">
      <div class="source"><span class="mono">Course notes</span><p>A cloud at ground level is called fog.</p></div>
      <div class="question" aria-live="polite"></div>
      <div class="choices"></div>
    </div>`
  const question = host.querySelector('.question')!
  const choices = host.querySelector('.choices')!
  function show(stage: 'draft' | 'revised' | 'approved') {
    const draft = stage === 'draft'
    const approved = stage === 'approved'
    question.innerHTML = `
      <span class="mono">${draft ? 'Draft 01' : approved ? 'Approved' : 'Revision 02'}</span>
      <h3>${draft ? 'How high is a typical fog bank?' : 'What do we call a cloud at ground level?'}</h3>
      <p class="${draft ? 'warning' : 'pass'}">${draft ? 'Answer missing from source' : '✓ Supported answer · Fog'}</p>`
    const action = document.createElement('button')
    action.textContent = draft ? 'Request revision' : approved ? 'Start over' : 'Approve'
    action.onclick = () => show(draft ? 'revised' : approved ? 'draft' : 'approved')
    choices.replaceChildren(action)
    if (host.closest('dialog')?.open) action.focus({ preventScroll: true })
  }
  show('draft')
}

function daily(host: HTMLElement) {
  const frame = document.createElement('iframe')
  frame.src = import.meta.env.BASE_URL + 'daily-demo.html'
  frame.title = 'Sample Obsidian daily note'
  host.append(frame)
}

function midnight(host: HTMLElement) {
  const links = [
    ['P', 'Papers', 'archypapers.edlei.dev'],
    ['D', 'Draw', 'embedidraw.edlei.dev'],
    ['G', 'GitHub', 'github.com/leied'],
  ]
  host.innerHTML = `
    <div class="night">
      <div class="mono">index.html</div>
      <h3>Midnight</h3>
      ${links.map(([key, name]) => `<button><span>${name}</span><kbd>${key}</kbd></button>`).join('')}
      <div class="destination" role="status">Tap a link or press its key.</div>
    </div>`
  const buttons = host.querySelectorAll<HTMLButtonElement>('button')
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
      button.focus({ preventScroll: true })
      host.querySelector('.destination')!.textContent = '↗ ' + links[i][2]
    }
  })
  host.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const i = links.findIndex(([key]) => key === e.key.toUpperCase())
    if (i >= 0) buttons[i].click()
  }
}

export const demos: Record<string, Sample> = {
  embedidraw: drawing,
  'advanced-paper-reader': reader,
  qgen: review,
  dailycalsync: daily,
  midnight,
}

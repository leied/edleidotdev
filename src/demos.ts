import './demos.css'
import dailyNote from './daily-demo.html?raw'

type Sample = (host: HTMLElement) => void

function drawing(host: HTMLElement) {
  const floors = [
    { x: 184, y: 161, color: '#ef8c57' },
    { x: 224, y: 111, color: '#95bbba' },
    { x: 181, y: 61, color: '#ffcd73' },
  ]
  host.innerHTML = `
    <div class="draft">
      <div class="sample-tools">
        <button aria-pressed="true" aria-label="Allow edits">Edit</button>
        <button aria-pressed="false" aria-label="Draw over floors">Pen</button>
        <button>Undo</button><button>Reset</button>
      </div>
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
        <g class="ink" stroke="#2456b1" stroke-linecap="round" fill="none" pointer-events="none"></g>
      </svg>
      <div class="hint" role="status"></div>
    </div>`
  const [toggle, pen, undo, reset] = host.querySelectorAll('button')
  const board = host.querySelector('svg')!
  const ink = board.querySelector<SVGGElement>('.ink')!
  const history: (() => void)[] = []
  let drawOver = false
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
    toggle.textContent = editing ? 'Edit' : 'Locked'
    pen.setAttribute('aria-pressed', String(drawOver))
    board.classList.toggle('editable', editing)
    board.classList.toggle('pen', drawOver)
    host.querySelector('.hint')!.textContent = !editing
      ? 'View only'
      : drawOver
        ? 'Draw anywhere on the sketch.'
        : 'Drag a floor or draw in the space around it.'
    units.forEach((unit) => {
      unit.tabIndex = editing ? 0 : -1
      unit.setAttribute('aria-disabled', String(!editing))
    })
    reset.disabled = pen.disabled = !editing
    undo.disabled = !editing || !history.length
  }
  function remember(change: () => void) {
    history.push(change)
    undo.disabled = false
  }
  toggle.onclick = () => {
    finish()
    editing = !editing
    render()
  }
  pen.onclick = () => {
    drawOver = !drawOver
    render()
  }
  undo.onclick = () => {
    finish()
    history.pop()?.()
    render()
  }
  reset.onclick = () => {
    finish()
    floors.forEach(({ x, y }, i) => move(i, x, y))
    ink.replaceChildren()
    history.length = 0
    render()
  }

  // Hold a single pointer for a whole gesture. A pen takes precedence over
  // an accidental first touch, and subsequent palm contacts are ignored.
  let active: { id: number; type: string; sample: (event: PointerEvent) => void } | undefined
  function finish(event?: PointerEvent) {
    if (!active || (event && active.id !== event.pointerId)) return
    const { id } = active
    active = undefined
    if (board.hasPointerCapture(id)) board.releasePointerCapture(id)
  }
  board.onpointerdown = (event) => {
    if (!editing || !event.isPrimary || event.button !== 0) return
    if (active) {
      if (event.pointerType !== 'pen' || active.type !== 'touch') return
      finish()
      history.pop()?.()
    }
    event.preventDefault()
    board.setPointerCapture(event.pointerId)
    const inverse = board.getScreenCTM()!.inverse()
    const point = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
    const start = point(event)
    const unit = (event.target as Element).closest('.unit')
    const i = Array.from(units).findIndex((el) => el === unit)
    let sample: (event: PointerEvent) => void
    if (!drawOver && i >= 0) {
      const { x, y } = positions[i]
      remember(() => move(i, x, y))
      sample = (e) => {
        const p = point(e)
        move(i, x + p.x - start.x, y + p.y - start.y)
      }
    } else {
      const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      ink.append(stroke)
      remember(() => stroke.remove())
      let last = start
      let path: SVGPathElement
      let width = 0
      // Bound the amount of SVG data reparsed per sample on long strokes.
      let segments = 0
      sample = (e) => {
        const p = point(e)
        const size = e.pointerType === 'pen' ? 1 + Math.round(e.pressure * 8) / 2 : 3
        if (size !== width || segments >= 48) {
          segments = 0
          width = size
          path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('stroke-width', String(width))
          path.setAttribute('d', 'M' + last.x + ' ' + last.y)
          stroke.append(path)
        }
        path.setAttribute('d', path.getAttribute('d') + 'L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1))
        segments++
        last = p
      }
      sample(event)
    }
    active = { id: event.pointerId, type: event.pointerType, sample }
  }
  board.onpointermove = (e) => {
    if (e.pointerId !== active?.id) return
    const points = e.getCoalescedEvents?.()
    if (points?.length) points.forEach(active.sample)
    else active.sample(e)
  }
  board.onpointerup = board.onpointercancel = board.onlostpointercapture = finish
  units.forEach((unit, i) => {
    const p = positions[i]
    move(i, p.x, p.y)
    unit.onkeydown = (e) => {
      if (!editing || !['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
        return
      const { x, y } = p
      remember(() => move(i, x, y))
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        move(i, floors[i].x, floors[i].y)
        return
      }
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
  frame.srcdoc = dailyNote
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

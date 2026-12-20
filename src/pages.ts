import { showDemos, showResume } from './features'
import { profile as me, featured, projects, other, floors, scenes, research, type Project } from './content'

const paths = {
  upRight: 'M5 19 19 5M6 5h13v13',
  right: 'M3 12h18m-7-7 7 7-7 7',
  down: 'M12 3v18m-8-8 8 8 8-8',
  menu: 'M2 8h20M2 16h20',
  close: 'M5 5l14 14M5 19 19 5',
  layers: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4v16l13-8z',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
}
function icon(key: keyof typeof paths) {
  return `<svg class="icon ${key}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
const arrow = icon('upRight')
const links = (p: Project) => p.links.map(([text,href]) => `<a href="${href}" aria-label="${p.name} — ${text}">${text}${arrow}</a>`).join('')
const contact = `<a href="mailto:${me.email}">${me.email}${arrow}</a><a href="${me.github}">GitHub${arrow}</a>`
const resumeLink = (base: string) => showResume ? `<a href="${base}resume/">Résumé ${arrow}</a>` : ''
const researchList = `<ul class="questions">${research.map(({ title, url }) =>
  `<li>${url ? `<a href="${url}">${title} ${arrow}</a>` : title}</li>`
).join('')}</ul>`
const demoLink = (id: string, label: string, style: string) => showDemos
  ? `<button class="${style} js-only" data-demo="${id}" aria-haspopup="dialog">${icon('play')}${label}</button>`
  : ''

function copy(i: number, base: string) {
  const floor = floors[i]
  if (!i) return `
    <div class="location mono">${icon('pin')}${me.location}<span></span><time></time></div>
    <h1>${me.name}<b aria-hidden="true">.</b></h1>
    <p class="role">${me.focus}</p>`

  const label = `<div class="eyebrow mono"><span>0${i}</span> / ${floor.room}</div>`
  if (floor.id === 'research') return `${label}<h2>Research</h2>
    <p>Usable security, privacy, human–computer interaction, and AI.</p>
    ${researchList}
    <div class="links"><a href="mailto:${me.email}">Discuss research ${arrow}</a></div>`
  if ('summary' in floor) {
    const actions = demoLink(floor.id, 'Demo', 'demo-button') + links(floor)
    return `${label}<h2>${floor.name}</h2><p>${floor.summary}</p>
      ${actions ? `<div class="links">${actions}</div>` : ''}`
  }
  if (floor.id === 'everything') return `${label}<h2>${floor.name}</h2><div class="archive">${other.map(item => `
    <article id="${item.id}"><div><h3>${item.name}</h3>${links(item)}</div><p>${item.summary}</p></article>`).join('')}</div>`
  return `${label}<h2>About me</h2><p>University of Washington undergrad building tools for reading and learning.</p>${me.mission ? `<p>${me.mission}</p>` : ''}
    <div class="links">${contact}${resumeLink(base)}</div>`
}

export function portfolio(base: string, previews: string[]) {
  return `<a href="#research" class="skip">Skip to research</a>
    <div id="stage" aria-hidden="true"><div class="landing"></div></div>
    <div id="ascent" aria-hidden="true">
      <div class="gauge mono"><span id="altitude"></span></div>
      <div class="arrival"><span class="mono" id="level-name"></span><strong id="room-name"></strong></div>
    </div>
    <header>
      <a class="brand" href="#top" aria-label="Edward L home"><span></span>edlei.dev</a>
      <nav aria-label="Main"><a href="#research">Research</a><a href="#${featured[0].id}">Projects</a>${demoLink(featured[0].id, 'Demos', 'demo-nav-link')}<a href="#about">About</a>${resumeLink(base)}</nav>
      <a class="contact" href="mailto:${me.email}">Get in touch ${arrow}</a>
      <button class="mobile-menu js-only" aria-label="Open navigation" data-index>${icon('menu')}</button>
    </header>
    <main>${scenes.map((scene,i)=>`
      <section id="${floors[i].id}" data-scene="${scene}" data-room="${floors[i].room}" tabindex="-1">
        <picture aria-hidden="true" style="--preview:url('${previews[i]}')">
          ${i ? `<img alt="" decoding="async">
          <noscript><img alt="" src="/scenes/${scene}-960.webp" loading="lazy"></noscript>`
          : '<img alt="" src="/scenes/exterior-960.webp" fetchpriority="high">'}
        </picture>
        <div class="copy">${copy(i, base)}</div>
        ${i===0?`<a id="entry" href="#research" aria-label="Enter the research floor"><span>Research ${arrow}</span></a>`:''}
      </section>`).join('')}</main>
    <footer>
      <a id="next" href="#research"><span class="circle">${icon('down')}</span><span>Explore research</span></a>
      <div class="tools js-only">
        <button data-index class="index" aria-label="Floor index" title="Floor index">${icon('layers')}<span class="mono" id="floor">00</span><span class="track"><span></span></span><span class="mono">08</span></button>
        <button class="circle" id="motion" aria-label="Pause motion">${icon('pause')}${icon('play')}</button>
      </div>
    </footer>
    <dialog id="directory" aria-labelledby="floor-title">
      <div class="model" aria-hidden="true">
        ${scenes.map((scene,i)=>`<span class="level" style="--floor:${i};--photo:url('/scenes/${scene}-960.webp')">
          <span class="block"><i></i></span></span>`).join('')}
      </div>
      <div class="directory-list">
      <div class="dialog-top"><h2 id="floor-title">Floor index</h2><button aria-label="Close" data-close>${icon('close')}</button></div>
      ${floors.map(({id,name},i)=>`<a href="#${id}"><small class="mono">0${i}</small>${name}${arrow}</a>`).join('')}
      ${demoLink(featured[0].id, 'Project demos', 'demo-index')}
      ${resumeLink(base)}
      </div>
    </dialog>
    ${showDemos ? `<dialog id="demo" aria-labelledby="demo-title">
      <div class="dialog-top"><div><div class="mono" id="demo-count"></div><h2 id="demo-title" aria-live="polite"></h2></div>
        <button aria-label="Close demo" data-close>${icon('close')}</button></div>
      <div id="sample"></div>
      <div class="demo-nav">
        <button id="prev-demo" aria-label="Previous demo">${icon('right')}</button>
        <button id="next-demo"><span></span>${icon('right')}</button>
      </div>
    </dialog>` : ''}`
}

export function resume(base: string) {
  return `<main><a href="${base}">← Portfolio</a>
    <h1>${me.name}</h1><strong>${me.role} · ${me.location}</strong>
    <div class="links">${contact}</div><p>${me.bio}</p>
    <h2>Research interests</h2>${researchList}
    <h2>Skills</h2><p>${me.skills.join(' · ')}</p>
    <h2>Selected projects</h2>
    ${projects.map(p=>`<article><h3>${p.name}</h3>${links(p)}<p>${p.description}</p></article>`).join('')}
    </main>`
}

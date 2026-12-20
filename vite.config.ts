import { defineConfig } from 'vite'
import sharp from 'sharp'
import { profile, projects, scenes, interests, research } from './src/content'
import { showResume } from './src/features'
import { portfolio, resume } from './src/pages'

const url = new URL(process.env.SITE_URL || 'https://edlei.dev/')
if (!url.pathname.endsWith('/')) url.pathname += '/'
const base = url.pathname
// Tiny stills travel inside the HTML, so even a deep link has scenery before
// any additional request finishes. Generate them once per build/dev session.
const previews = Promise.all(scenes.map(async (scene, i) => {
  const data = await sharp(`public/scenes/${scene}-960.webp`)
    .resize(i ? 48 : 240)
    .webp({ quality: i ? 24 : 42 })
    .toBuffer()
  return 'data:image/webp;base64,' + data.toString('base64')
}))
const { name, role, email, github, bio, skills, focus, mission } = profile
const canonical = url.href
const summary = [bio, mission].filter(Boolean).join(' ')
const person = {
  '@type': 'Person',
  '@id': canonical + '#person',
  name,
  jobTitle: role,
  url: canonical,
  email,
  sameAs: [github],
  knowsAbout: [...interests, ...skills],
  description: bio,
  homeLocation: { '@type': 'Place', name: profile.location },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Washington' },
  mainEntityOfPage: { '@id': canonical },
}
const vocabulary = 'https://schema.org'
const llms = [
  `# ${name} — ${focus}`,
  `> ${summary}`,
  `## [Research](${url}#research)`,
  research.map(({ title, url }) => url ? `- [${title}](${url})` : `- ${title}`).join('\n'),
  [showResume && `[Résumé](${url}resume/)`, `[GitHub](${github})`, email].filter(Boolean).join(' · '),
  '## Projects',
  projects
    .map(
      (p) =>
        `- [${p.name}](${url}#${p.id}) — ${p.description} ${p.links.map(([text, href]) => `[${text}](${href})`).join(' ')}`,
    )
    .join('\n'),
  '## Profile',
  `- [Person (JSON-LD)](${url}person.jsonld)\n- [Portfolio](${url})`,
].join('\n\n')
const pages = showResume ? ['', 'resume/'] : ['']
const files = {
  'llms.txt': llms,
  'person.jsonld': JSON.stringify({ '@context': vocabulary, ...person }, null, 2) + '\n',
  'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((path) => `<url><loc>${url}${path}</loc></url>`).join('')}</urlset>`,
}
const schema = {
  '@context': vocabulary,
  '@graph': [
    { '@type': 'ProfilePage', '@id': canonical, url: canonical, mainEntity: { '@id': person['@id'] } },
    person,
    ...projects.map((p) => ({
      '@type': 'CreativeWork',
      name: p.name,
      url: canonical + '#' + p.id,
      description: p.description,
      creator: { '@id': person['@id'] },
    })),
  ],
}

export default defineConfig({
  base,
  appType: 'mpa',
  build: { rollupOptions: { input: pages.map(path => path + 'index.html') } },
  plugins: [
    {
      name: 'portfolio',
      transformIndexHtml: {
        order: 'pre',
        async handler(html, context) {
          const cv = context.path.includes('/resume/')
          if (cv && !showResume) return ''
          const title = `${name} — ${focus}${cv ? ' | Résumé' : ''}`
          return html
            .replace(
              '<!-- metadata -->',
              `
        <title>${title}</title>
        <meta name="description" content="${bio}">
        <link rel="canonical" href="${canonical}${cv ? 'resume/' : ''}">
        <link rel="describedby" type="application/ld+json" href="${base}person.jsonld">
        <link rel="alternate" type="text/plain" title="Portfolio for LLMs" href="${base}llms.txt">
        <meta property="og:title" content="${title}">
        <meta property="og:image" content="${canonical}scenes/exterior-1672.webp">
        <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
      `,
            )
            .replace('<!-- tower -->', cv ? resume(base) : portfolio(base, await previews))
        },
      },
      generateBundle() {
        for (const [fileName, source] of Object.entries(files))
          this.emitFile({ type: 'asset', fileName, source })
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const requestPath = req.url?.split('?')[0] || ''
          const path = requestPath.slice(
            requestPath.startsWith(base) ? base.length : 1,
          ) as keyof typeof files
          if (!showResume && /^resume(?:\/|$)/i.test(path)) {
            res.statusCode = 404
            res.end()
            return
          }
          if (!Object.hasOwn(files, path)) return next()
          res.setHeader(
            'Content-Type',
            path.endsWith('.jsonld')
              ? 'application/ld+json'
              : path.endsWith('xml')
                ? 'application/xml'
                : 'text/plain; charset=utf-8',
          )
          res.end(files[path])
        })
      },
    },
    {
      // Include the small base stylesheet in the first HTML response. Vite has
      // already rewritten font and image URLs for the deployment path.
      name: 'inline-portfolio-css',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html, { bundle }) {
          return html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (tag, href: string) => {
            const css = bundle?.[href.slice(base.length)]
            return css?.type === 'asset' ? `<style>${css.source}</style>` : tag
          })
        },
      },
    },
  ],
})

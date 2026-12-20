import { defineConfig } from 'vite'
import { profile, projects } from './src/content'
import { portfolio, resume } from './src/pages'

const url = new URL(process.env.SITE_URL || 'https://edlei.dev/')
if (!url.pathname.endsWith('/')) url.pathname += '/'
const base = url.pathname
const { name, role, email, github, bio, skills, research, mission } = profile
const canonical = url.href
const summary = [bio, mission, research].filter(Boolean).join(' ')
const llms = [
  `# ${name} — ${role}`, `> ${summary}`, skills.join(', '),
  `[Résumé](${url}resume/) · [GitHub](${github}) · ${email}`, '## Projects',
  projects.map(p => `- [${p.name}](${url}#${p.id}) — ${p.description} ${p.links.map(([text, href]) => `[${text}](${href})`).join(' ')}`).join('\n'),
].join('\n\n')
const files = {
  'llms.txt': llms,
  'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['','resume/'].map(path => `<url><loc>${url}${path}</loc></url>`).join('')}</urlset>`,
}
const person = { '@type': 'Person', '@id': canonical + '#person', name, jobTitle: role, email, url: canonical, sameAs: [github], knowsAbout: skills, description: bio }
const schema = { '@context': 'https://schema.org', '@graph': [person, ...projects.map(p => ({
  '@type': 'CreativeWork', name: p.name, url: canonical + '#' + p.id,
  description: p.description, creator: { '@id': person['@id'] },
}))] }

export default defineConfig({
  base,
  build: { rollupOptions: { input: ['index.html', 'resume/index.html'] } },
  plugins: [{
    name: 'portfolio',
    transformIndexHtml: { order: 'pre', handler(html, context) {
      const cv = context.path.includes('/resume/')
      const title = `${name} — ${role}${cv ? ' | Résumé' : ''}`
      return html.replace('<!-- metadata -->', `
        <title>${title}</title>
        <meta name="description" content="${bio}">
        <link rel="canonical" href="${canonical}${cv ? 'resume/' : ''}">
        <meta property="og:title" content="${title}">
        <meta property="og:image" content="${canonical}scenes/exterior-1672.webp">
        <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
      `).replace('<!-- tower -->', cv ? resume(base) : portfolio(base))
    }},
    generateBundle() {
      for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.slice(base.length) as keyof typeof files
        if (!Object.hasOwn(files, path)) return next()
        res.setHeader('Content-Type', path.endsWith('xml') ? 'application/xml' : 'text/plain; charset=utf-8')
        res.end(files[path])
      })
    },
  }],
})

// Run against an existing production or subpath build with node --test.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'

const read = (name) => readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8')
const home = read('index.html')
const { '@context': vocabulary, ...person } = JSON.parse(read('person.jsonld'))
const base = new URL(person.url).pathname
const graph = (html) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']

test('the standalone profile matches the homepage', () => {
  assert.equal(vocabulary, 'https://schema.org')
  assert.equal(person['@type'], 'Person')
  const entities = graph(home)
  assert.deepEqual(entities.find((item) => item['@type'] === 'Person'), person)
  assert.equal(entities.find((item) => item['@type'] === 'ProfilePage').mainEntity['@id'], person['@id'])
  for (const file of ['llms.txt', 'person.jsonld']) assert.ok(home.includes(`href="${base}${file}"`))
})

test('research leads the portfolio and the text export', () => {
  const sections = [...home.matchAll(/<section id="([^"]+)" data-scene="([^"]+)"/g)]
  assert.deepEqual(sections.slice(0, 3).map(m => m.slice(1)), [
    ['top', 'exterior'], ['research', 'research'], ['advanced-paper-reader', 'library'],
  ])
  for (const id of ['entry', 'next']) assert.ok(home.includes(`id="${id}" href="#research"`))
  const text = read('llms.txt')
  assert.ok(text.includes(person.url + '#research'))
  assert.ok(text.indexOf('#research') < text.indexOf('## Projects'))
})

test('unpublished demos and résumé stay out of the build and discovery files', () => {
  for (const file of ['index.html', 'llms.txt', 'sitemap.xml', 'person.jsonld'])
    assert.doesNotMatch(read(file), /résumé|resume\/|data-demo|id="demo"|daily-demo/i)
  assert.ok(!existsSync(new URL('../dist/resume', import.meta.url)))
  assert.ok(!existsSync(new URL('../dist/daily-demo.html', import.meta.url)))
  const files = readdirSync(new URL('../dist/', import.meta.url), { recursive: true })
  assert.ok(!files.some(file => /demos-.*\.(css|js)$|\.pdf$/i.test(file)))
})

test('splash starts hidden and the color opt-out is in the initial head', () => {
  assert.match(home, /<div id="splash" hidden>/)
  assert.match(home, /<head>[^]*?<meta name="darkreader-lock">[^]*?<\/head>/)
})

test('projects and discovery links are available without running JavaScript', () => {
  const text = read('llms.txt')
  assert.ok(read('robots.txt').includes('Sitemap: ' + person.url + 'sitemap.xml'))
  assert.ok(read('sitemap.xml').includes(`<loc>${person.url}</loc>`))
  assert.ok(text.includes(person.url + 'person.jsonld'))
  const works = graph(home).filter((item) => item['@type'] === 'CreativeWork')
  const main = home.match(/<main>(.*?)<\/main>/s)[1]
  assert.ok(works.length > 0)
  for (const work of works) {
    assert.equal(work.creator['@id'], person['@id'])
    assert.ok(main.includes('id="' + new URL(work.url).hash.slice(1) + '"'))
    assert.ok(main.includes(work.name))
    assert.ok(text.includes(work.url))
  }
})

test('only the small exterior image is requested by initial markup', () => {
  const markup = home.replace(/<noscript>.*?<\/noscript>/gs, '')
  assert.match(markup, /<style>/)
  assert.doesNotMatch(markup, /<link rel="stylesheet"|<(?:link|script)[^>]+assets\/(?:tower|demos)-/)
  const posters = [...markup.matchAll(/<img [^>]*src="([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(posters, [base + 'scenes/exterior-960.webp'])
})

test('each floor has a usable first frame in the initial HTML', async () => {
  const floors = [...home.matchAll(/<section [^>]*data-scene="([^"]+)"[^>]*>(.+?)<\/section>/gs)]
  assert.equal(floors.length, 9)
  for (const [, name, markup] of floors) {
    const encoded = markup.match(/--preview:url\(['"]?data:image\/webp;base64,([\w+/=]+)/)?.[1]
    assert.ok(encoded, name)
    const preview = await sharp(Buffer.from(encoded, 'base64')).metadata()
    assert.equal(preview.format, 'webp')
    assert.ok(preview.width >= (name === 'exterior' ? 200 : 40))
  }
  assert.ok(gzipSync(home).length < 16 * 1024, 'keep first paint under 16 KiB gzipped')
})

test('all rooms have native-resolution art and both WebP fallbacks', async () => {
  const floors = [...home.matchAll(/<section [^>]*data-scene="([^"]+)" data-room="([^"]+)"/g)]
  assert.equal(floors.length, 9)
  for (const [, scene] of floors) {
    for (const suffix of ['1672.avif', '1672.webp', '960.webp']) {
      const file = readFileSync(new URL(`../dist/scenes/${scene}-${suffix}`, import.meta.url))
      const metadata = await sharp(file).metadata()
      assert.equal(metadata.width, parseInt(suffix, 10), scene)
      if (suffix.endsWith('.avif')) {
        assert.equal(metadata.height, 941, scene)
        assert.ok(file.length < 220 * 1024, scene)
      }
    }
  }
})

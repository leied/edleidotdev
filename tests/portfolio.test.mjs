// Run against an existing production or subpath build with node --test.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'

const read = (name) => readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8')
const home = read('index.html')
const { '@context': vocabulary, ...person } = JSON.parse(read('person.jsonld'))
const base = new URL(person.url).pathname
const graph = (html) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']

test('the standalone profile matches both HTML documents', () => {
  assert.equal(vocabulary, 'https://schema.org')
  assert.equal(person['@type'], 'Person')
  for (const html of [home, read('resume/index.html')]) {
    const entities = graph(html)
    assert.deepEqual(
      entities.find((item) => item['@type'] === 'Person'),
      person,
    )
    assert.equal(entities.find((item) => item['@type'] === 'ProfilePage').mainEntity['@id'], person['@id'])
    for (const file of ['llms.txt', 'person.jsonld']) assert.ok(html.includes(`href="${base}${file}"`))
  }
})

test('projects and discovery links are available without running JavaScript', () => {
  const text = read('llms.txt')
  assert.ok(read('robots.txt').includes('Sitemap: ' + person.url + 'sitemap.xml'))
  assert.ok(read('sitemap.xml').includes(person.url + 'resume/'))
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

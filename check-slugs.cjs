const fs = require('node:fs')
const assert = require('node:assert/strict')
const lock = require('./slug-lock.json')
function verify(index, pages, redirects) {
  const paths = new Set(index.map(item => item.path))
  assert.equal(paths.size, index.length, 'Duplicate URL')
  for (const path of lock.paths) assert(paths.has(path), 'Missing URL ' + path)
  for (const [from,to] of Object.entries(lock.redirects))
    assert.equal(redirects[from], to, 'Changed redirect ' + from)
  for (const [from,to] of Object.entries(redirects))
    assert(!paths.has(from) && paths.has(to), 'Invalid redirect ' + from)
  const listed = new Set()
  const locations = file => [...fs.readFileSync('public/' + file,'utf8').matchAll(/<loc>\s*(https:\/\/peptidesskin\.com\/[^<]+)<\/loc>/g)].map(m=>decodeURI(new URL(m[1].trim()).pathname))
  for (const file of locations('sitemap.xml'))
    for (const path of locations(file.slice(1))) listed.add(path)
  for (const path of paths) {
    assert.equal(pages[path]?.path,path,'Page mismatch ' + path)
    if (/^\/(products|collections|pages|blogs)\//.test(path))
      assert(listed.has(path), 'Public URL missing from sitemap ' + path)
  }
}
module.exports = verify
if (require.main === module) verify(require('./data/index.json'),require('./data/pages.json'),require('./data/redirects.json'))

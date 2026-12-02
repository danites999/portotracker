import fs from 'fs'
import path from 'path'

const root = process.cwd()
const i18nSrc = fs.readFileSync(path.join(root, 'lib/i18n.ts'), 'utf8')
const kunci = new Set()

for (const m of i18nSrc.matchAll(/(?:['"]([^'"\\]+)['"]|([A-Za-z0-9_/-]+))\s*:/g)) {
  kunci.add(m[1] || m[2])
}

function kumpulFile(dir) {
  let hasil = []
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) hasil = hasil.concat(kumpulFile(full))
    else if (/\.(ts|tsx)$/.test(ent.name) && ent.name !== 'i18n.ts') hasil.push(full)
  }
  return hasil
}

const hilang = []
for (const file of [...kumpulFile(path.join(root, 'app')), ...kumpulFile(path.join(root, 'lib'))]) {
  const isi = fs.readFileSync(file, 'utf8')
  for (const m of isi.matchAll(/\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g)) {
    const teks = m[2].replace(/\\'/g, "'").replace(/\\"/g, '"')
    if (teks !== 'id-ID' && !kunci.has(teks)) {
      hilang.push(`${path.relative(root, file)}: "${teks}"`)
    }
  }
}

if (hilang.length) {
  console.error('Kunci terjemahan belum ada di lib/i18n.ts:\n' + Array.from(new Set(hilang)).join('\n'))
  process.exit(1)
}
console.log('Semua kunci terjemahan t(...) lengkap.')

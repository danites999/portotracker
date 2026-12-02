#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const I18N_PATH = path.join(ROOT, 'lib', 'i18n.ts')
const TARGET_DIRS = ['app', 'lib']

if (!fs.existsSync(I18N_PATH)) {
  console.error('File lib/i18n.ts tidak ditemukan.')
  process.exit(1)
}

const i18nSrc = fs.readFileSync(I18N_PATH, 'utf8')

// Ekstrak seluruh kunci objek kamus dari lib/i18n.ts
const dictKeys = new Set()
const duplicates = []
const entryRegex = /^\s*(?:'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)")\s*:/gm
let m
while ((m = entryRegex.exec(i18nSrc)) !== null) {
  const rawKey = m[1] !== undefined ? m[1].replace(/\\'/g, "'") : m[2].replace(/\\"/g, '"')
  if (dictKeys.has(rawKey)) {
    duplicates.push(rawKey)
  }
  dictKeys.add(rawKey)
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name) && full !== I18N_PATH) out.push(full)
  }
  return out
}

const files = TARGET_DIRS.flatMap(d => walk(path.join(ROOT, d)))
const missing = []

// Cocokkan pemanggilan t('...') atau t("...")
const callRegex = /\bt\(\s*(?:'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)")\s*\)/g

for (const file of files) {
  const rel = path.relative(ROOT, file)
  const content = fs.readFileSync(file, 'utf8')
  const lines = content.split('\n')

  lines.forEach((line, idx) => {
    callRegex.lastIndex = 0
    let match
    while ((match = callRegex.exec(line)) !== null) {
      const key = match[1] !== undefined ? match[1].replace(/\\'/g, "'") : match[2].replace(/\\"/g, '"')
      if (!key) continue
      if (!dictKeys.has(key)) {
        missing.push({ file: rel, line: idx + 1, key })
      }
    }
  })
}

if (duplicates.length > 0) {
  console.warn(`Peringatan: ditemukan ${duplicates.length} kunci ganda di lib/i18n.ts:`)
  for (const k of Array.from(new Set(duplicates))) {
    console.warn(`  - "${k}"`)
  }
}

if (missing.length > 0) {
  console.error(`\nGagal: ditemukan ${missing.length} kunci t('...') yang belum terdaftar di lib/i18n.ts:\n`)
  for (const item of missing) {
    console.error(`  ${item.file}:${item.line} -> "${item.key}"`)
  }
  console.error('\nTambahkan kunci di atas ke objek kamus `en` di lib/i18n.ts sebelum commit.')
  process.exit(1)
}

console.log(`OK: ${dictKeys.size} kunci kamus terverifikasi di ${files.length} berkas tanpa terjemahan yang hilang.`)

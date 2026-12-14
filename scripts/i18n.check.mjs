// Kiểm tra tính đồng bộ bản dịch vi/en: key thiếu, giá trị rỗng, lệch placeholder và chuỗi tUi() chưa có bản dịch.
// Chạy: npm run i18n:check
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'src')
const I18N = path.join(SRC, 'i18n')

// Các cặp file dịch theo key (vi ↔ en) cần khớp nhau hoàn toàn
const PAIRS = [['vi.json', 'en.json']]

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(I18N, file), 'utf8'))
const flatten = (obj, prefix = '', out = {}) => {
  for (const [key, value] of Object.entries(obj || {})) {
    const next = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, next, out)
    else out[next] = value
  }
  return out
}
const placeholders = (text) => [...String(text).matchAll(/\{\{\s*(\w+)[^}]*\}\}/g)].map((m) => m[1]).sort().join(',')

const errors = []
const warnings = []

for (const [vi, en] of PAIRS) {
  const viMap = flatten(readJson(vi))
  const enMap = flatten(readJson(en))
  for (const key of Object.keys(viMap)) if (!(key in enMap)) errors.push(`${en}: thiếu key "${key}"`)
  for (const key of Object.keys(enMap)) if (!(key in viMap)) errors.push(`${vi}: thiếu key "${key}"`)
  for (const [file, map] of [[vi, viMap], [en, enMap]]) {
    for (const [key, value] of Object.entries(map)) if (value === '' || value == null) errors.push(`${file}: giá trị rỗng "${key}"`)
  }
  for (const key of Object.keys(viMap)) {
    if (key in enMap && placeholders(viMap[key]) !== placeholders(enMap[key])) errors.push(`${vi}/${en}: lệch placeholder ở "${key}"`)
  }
}

// Văn bản giao diện dùng câu tiếng Việt làm key: mọi tUi('...') phải có bản dịch trong ui.en.json
const uiEn = readJson('ui.en.json')
for (const [key, value] of Object.entries(uiEn)) {
  if (typeof value !== 'string' || !value.trim()) errors.push(`ui.en.json: bản dịch rỗng "${key}"`)
  else if (placeholders(key) !== placeholders(value)) errors.push(`ui.en.json: lệch placeholder ở "${key}"`)
}
const files = []
;(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) files.push(full)
  }
})(SRC)
const unescape = (raw) => raw.replace(/\\(.)/g, (_, c) => ({ n: '\n', r: '\r', t: '\t' })[c] ?? c)
const used = new Set()
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8')
  for (const match of source.matchAll(/\btUi\(\s*'((?:\\.|[^'\\])*)'/g)) {
    const key = unescape(match[1])
    used.add(key)
    if (!(key in uiEn)) errors.push(`${path.relative(ROOT, file)}: tUi("${key.slice(0, 80)}") chưa có trong ui.en.json`)
  }
}
const unused = Object.keys(uiEn).filter((key) => !used.has(key))
if (unused.length) warnings.push(`ui.en.json: ${unused.length} bản dịch không còn được dùng (không xóa tự động)`)

for (const warning of warnings) console.warn(`⚠ ${warning}`)
if (errors.length) {
  for (const error of errors) console.error(`✖ ${error}`)
  console.error(`\n${errors.length} lỗi i18n`)
  process.exit(1)
}
console.log(`✔ i18n OK — ${PAIRS.length} cặp file vi/en, ${used.size} chuỗi tUi() đều có bản dịch`)

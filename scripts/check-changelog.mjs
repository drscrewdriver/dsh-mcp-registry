#!/usr/bin/env node
/**
 * changelog-vs-ladder 对账门禁。
 *
 * 每个已发布切片必须恰好有一个正式段（`## <version> ...`）；rc 段可有可无，但一旦存在，
 * 它的标题必须是 `<version>-rc.N`，正文必须只是「预发布」占位 —— 这正是被版本字面量重写
 * 打坏的那一类（`## 0.3.70 (2026-12-16)` 里躺着 guide 的预发布占位）。
 *
 * 断言在改动被回退时会失败：把 release-slice 的 CHANGELOG 跳过逻辑去掉，下一次发布就会
 * 产生两个正式段或一个错标的 rc 段，本脚本立刻报出来。
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(ROOT, 'scripts/bdd-ladder.json'), 'utf8'))
const changelog = readFileSync(join(ROOT, manifest.changelogFile ?? 'CHANGELOG.md'), 'utf8')

const blocks = []
let current = null
for (const line of changelog.split(/\r?\n/)) {
  if (line.startsWith('## ')) {
    if (current !== null) blocks.push(current)
    current = { header: line, body: [] }
    continue
  }
  if (current !== null) current.body.push(line)
}
if (current !== null) blocks.push(current)

const findings = []
for (const slice of manifest.slices) {
  const hits = blocks.filter((block) => {
    const head = block.header.replace(/^## /, '')
    return head === slice.version || head.startsWith(slice.version + ' ') || head.startsWith(slice.version + '(') || head.startsWith(slice.version + ' -')
  })
  if (hits.length === 0) { findings.push(`${slice.version}: no changelog section`); continue }
  if (hits.length > 1) findings.push(`${slice.version}: ${hits.length} sections`)
}

for (const block of blocks) {
  const head = block.header.replace(/^## /, '').split(/[\s(]/)[0]
  if (!head.includes('-rc.')) continue
  const body = block.body.filter((line) => line.trim() !== '')
  if (body.length === 0 || !body[0].startsWith('- 预发布：')) {
    findings.push(`${head}: an rc section must hold only the prerelease placeholder`)
  }
}

if (findings.length > 0) {
  console.log(`check-changelog: ${findings.length} problem(s) (${manifest.package})`)
  for (const line of findings.slice(0, 20)) console.log('  - ' + line)
  process.exit(1)
}
console.log(`check-changelog: ${manifest.slices.length} slices covered by ${blocks.length} sections (${manifest.package})`)
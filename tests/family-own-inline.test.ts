/**
 * 家族节接管 own 卡内联直挂的源码结构钉（2026-11-02 own-tab 批量修复）。
 *
 * FamilySection 为 tab-switch 型（tablist + activeId + 单 tabpanel），与接管注册同在
 * client/index.ts；用源码结构钉把「own 卡作首 tab 内联直挂 + 账本去重」钉死，
 * 谁把「靠账本“含自己的”」（= 空白缺陷）接回来这里立刻红。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const SRC = readFileSync(new URL('../src/client/index.ts', import.meta.url), 'utf8')

describe('mcp-registry 家族接管 own 卡内联直挂（tab-switch）', () => {
  it('FamilySection 把 own 作首行内联、own id 已在账本则去重', () => {
    expect(SRC).toMatch(/contributors\.filter\(c => c\.id !== ownId\)/)
    expect(SRC).toMatch(/effective === ownId && renderOwn/)
  })

  it('接管 inject 面提供 ownId/ownLabel + renderOwn(SettingsCard, 延迟解析的 scope getter)', () => {
    expect(SRC).toMatch(/ownId: ID,/)
    // A getter, not a captured value: `configForms` can arm after this render.
    expect(SRC).toMatch(/renderOwn: function \(\): any \{ return React\.createElement\(SettingsCard, \{ scope: function \(\): any \{ return configScopeLive\(ctx\) \} \}\)/)
  })

  it('own tab 标签用 famTitle（MCP 注册表），不得复用节标题 familyTitle（起子插件设置）', () => {
    // 2026-12-20 bug：接管注册曾写 ownLabel: t('familyTitle')，own tab 顶着节名
    // 「起子插件设置」，设置面看起来像贴错卡。节名只许出现在 settings.section 的 label。
    expect(SRC).toMatch(/ownLabel: t\('famTitle'\)/)
    const claim = SRC.slice(SRC.indexOf("name: 'settings.section'"))
    expect(claim).not.toMatch(/ownLabel: t\('familyTitle'\)/)
  })
})

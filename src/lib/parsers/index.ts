/**
 * 导入入口：一段文本里可能混着好几种导出（西占 / 印占 / 紫微 / 七政四余 / 八字……），
 * 先按「【Xxx Export For AI】」标记切开，再分别交给各自的解析器。
 * 某一段解析出错只记在 issues 里，不影响其它段。
 */
import { parseBazi, type BaziExport } from './bazi'
import type { ParseIssue } from './common'
import { parseVedic, type VedicChart } from './vedic'
import { parseWestern, type WesternChart } from './western'
import { parseZhengyu, type ZhengyuChart } from './zhengyu'
import { parseZwds, type ZwdsExport } from './zwds'

export type { ParseIssue } from './common'

export type ExportKind = 'zwds' | 'bazi' | 'western' | 'vedic' | 'zhengyu'

export const KIND_LABEL: Record<ExportKind, string> = {
  bazi: '八字',
  zwds: '紫微斗数',
  western: '西洋占星',
  vedic: '印度占星',
  zhengyu: '七政四余',
}

const MARKER_KIND: Record<string, ExportKind> = {
  zwds: 'zwds', ziwei: 'zwds', bazi: 'bazi', western: 'western', vedic: 'vedic', zhengyu: 'zhengyu', qizheng: 'zhengyu',
}

export interface ExportSegment {
  /** 已识别的种类；没识别的为 null，并带上原标记名 */
  kind: ExportKind | null
  marker: string
  text: string
}

const MARKER = /【\s*([A-Za-z]+)\s+Export\s+For\s+AI\s*】/g
const HEAD = /^\s*===.*===\s*$/

/** 切分。每段从标记前面那行「=== … ===」开始（如果有）。 */
export function splitExports(text: string): ExportSegment[] {
  const t = text.replace(/\r\n?/g, '\n')
  const marks = [...t.matchAll(MARKER)]
  if (!marks.length) {
    const kind = guessKind(t)
    return t.trim() ? [{ kind, marker: kind ?? '', text: t }] : []
  }
  const starts = marks.map((m) => {
    const lineStart = t.lastIndexOf('\n', m.index! - 1) + 1
    // 标记独占一行：看上一行是不是标题
    const prevEnd = lineStart - 1
    if (prevEnd > 0) {
      const prevStart = t.lastIndexOf('\n', prevEnd - 1) + 1
      const prev = t.slice(prevStart, prevEnd)
      if (HEAD.test(prev)) return prevStart
      // 前面粘着别的字的标题，如「随手写的话=== 导言 ===」
      const tail = /===[^=\n]*===\s*$/.exec(prev)
      if (tail) return prevStart + tail.index
    }
    // 标题和标记在同一行，或前面粘着别的字：从标题「===」处开始
    const lineHead = t.slice(lineStart, m.index!)
    const eq = lineHead.lastIndexOf('===')
    if (eq >= 0) {
      const open = lineHead.lastIndexOf('===', eq - 1)
      return lineStart + (open >= 0 ? open : eq)
    }
    return m.index!
  })
  return marks.map((m, i) => {
    const name = m[1].toLowerCase()
    return {
      kind: MARKER_KIND[name] ?? null,
      marker: m[1],
      text: t.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : t.length),
    }
  })
}

/** 没有标记时按内容猜 */
export function guessKind(t: string): ExportKind | null {
  if (/五行局|命主|十二宫[·・]/.test(t)) return 'zwds'
  if (/Vimsottari|Nakshatra|分盘 D1/.test(t)) return 'vedic'
  if (/本命\s*·\s*行星|宫制/.test(t)) return 'western'
  if (/命度|化曜|七政/.test(t)) return 'zhengyu'
  if (/年柱|大运/.test(t)) return 'bazi'
  return null
}

export interface ImportResult {
  zwds?: ZwdsExport
  bazi?: BaziExport
  western?: WesternChart
  vedic?: VedicChart
  zhengyu?: ZhengyuChart
  /** 每种的原文，存起来以后可以重新解析 */
  raw: Partial<Record<ExportKind, string>>
  /** 每种解析出的问题；unknown 放没认出的段 */
  issues: { kind: ExportKind | 'unknown'; issue: ParseIssue }[]
  found: ExportKind[]
}

export function parseExport(kind: ExportKind, text: string) {
  switch (kind) {
    case 'zwds': return parseZwds(text)
    case 'bazi': return parseBazi(text)
    case 'western': return parseWestern(text)
    case 'vedic': return parseVedic(text)
    case 'zhengyu': return parseZhengyu(text)
  }
}

export function importText(text: string): ImportResult {
  const out: ImportResult = { raw: {}, issues: [], found: [] }
  for (const seg of splitExports(text)) {
    if (!seg.kind) {
      out.issues.push({ kind: 'unknown', issue: { section: seg.marker || '整段文本', message: '认不出这是哪种盘，已跳过' } })
      continue
    }
    if (out.found.includes(seg.kind)) {
      out.issues.push({ kind: seg.kind, issue: { section: KIND_LABEL[seg.kind], message: '出现了两次，只用了第一份' } })
      continue
    }
    out.found.push(seg.kind)
    out.raw[seg.kind] = seg.text
    try {
      const r = parseExport(seg.kind, seg.text)
      ;(out as unknown as Record<string, unknown>)[seg.kind] = r.data
      for (const issue of r.issues) out.issues.push({ kind: seg.kind, issue })
    } catch (e) {
      out.issues.push({ kind: seg.kind, issue: { section: '整份', message: e instanceof Error ? e.message : String(e) } })
    }
  }
  return out
}

/** 从导入结果里取出生信息（建新档案时用） */
export function birthFromImport(r: ImportResult) {
  const srcs = [r.bazi, r.zwds, r.western, r.vedic, r.zhengyu].filter(Boolean) as { birth?: { date: string; time: string }; lng?: number; lat?: number; gender?: 'female' | 'male' }[]
  const birth = srcs.find((s) => s.birth)?.birth
  const gender = srcs.find((s) => s.gender)?.gender
  const geo = srcs.find((s) => s.lng !== undefined && s.lat !== undefined)
  return { birth, gender, lng: geo?.lng, lat: geo?.lat }
}

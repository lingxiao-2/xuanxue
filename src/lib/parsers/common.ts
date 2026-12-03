/** 解析器公共工具：按「=== 标题 ===」切段、读「键: 值」、记录出错的段 */

export interface ParseIssue {
  /** 哪一段出了问题，如「本命 · 行星」 */
  section: string
  message: string
}

export interface ParseResult<T> {
  data: T
  issues: ParseIssue[]
}

export type Sections = Map<string, string[]>

const HEAD = /^\s*===\s*(.+?)\s*===\s*$/

/** 切段。没有标题的开头部分放在 ''。同名段只保留第一次出现（印占里 KP 表会出现两次）。 */
export function splitSections(text: string): Sections {
  const out: Sections = new Map()
  let cur: string[] = []
  out.set('', cur)
  for (const raw of text.split(/\r?\n/)) {
    const m = HEAD.exec(raw)
    if (m) {
      const name = m[1]
      if (out.has(name)) {
        cur = [] // 重复段：丢弃
      } else {
        cur = []
        out.set(name, cur)
      }
      continue
    }
    cur.push(raw)
  }
  return out
}

/** 读段里形如「键: 值」「键：值」的行 */
export function kv(lines: string[] | undefined): Record<string, string> {
  const o: Record<string, string> = {}
  for (const l of lines ?? []) {
    const m = /^\s*([^:：]+?)\s*[:：]\s*(.*?)\s*$/.exec(l)
    if (m && !(m[1] in o)) o[m[1]] = m[2]
  }
  return o
}

/** 「13°17'」→ 13.283 */
export function parseDeg(s: string): number {
  const m = /(-?\d+(?:\.\d+)?)°\s*(\d+(?:\.\d+)?)?'?/.exec(s)
  if (!m) return NaN
  return Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0)
}

/** 「117.769997, 35.908901」→ 经度、纬度 */
export function parseLngLat(s: string | undefined): { lng: number; lat: number } | undefined {
  if (!s) return undefined
  const m = /(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)/.exec(s)
  if (!m) return undefined
  return { lng: Number(m[1]), lat: Number(m[2]) }
}

export interface BirthStamp {
  date: string
  time: string
}

/** 「2006-03-04 08:13:00」→ { date, time: '08:13' } */
export function parseStamp(s: string | undefined): BirthStamp | undefined {
  if (!s) return undefined
  const m = /(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/.exec(s)
  if (!m) return undefined
  const p2 = (x: string) => x.padStart(2, '0')
  return { date: `${m[1]}-${p2(m[2])}-${p2(m[3])}`, time: `${p2(m[4])}:${m[5]}` }
}

/**
 * 解析一段：段不存在或抛错都记一条 issue，返回 fallback，不让整个导入失败。
 * required=false 的段缺失时不报。
 */
export function section<T>(
  secs: Sections,
  name: string | RegExp,
  issues: ParseIssue[],
  fn: (lines: string[], name: string) => T,
  fallback: T,
  required = true,
): T {
  let key: string | undefined
  if (typeof name === 'string') key = secs.has(name) ? name : undefined
  else key = [...secs.keys()].find((k) => name.test(k))
  const label = typeof name === 'string' ? name : key ?? String(name.source)
  if (key === undefined) {
    if (required) issues.push({ section: label, message: '没找到这一段' })
    return fallback
  }
  try {
    return fn(secs.get(key)!, key)
  } catch (e) {
    issues.push({ section: label, message: e instanceof Error ? e.message : String(e) })
    return fallback
  }
}

/** 列表行「- xxx」「  - xxx」去掉前缀；不是列表行返回 null */
export function bullet(l: string): string | null {
  const m = /^\s*-\s+(.*?)\s*$/.exec(l)
  return m ? m[1] : null
}

/** 段落里一行都没解析出来时抛错，交给 section() 记录 */
export function nonEmpty<T>(arr: T[], what: string): T[] {
  if (!arr.length) throw new Error(`没读到${what}`)
  return arr
}

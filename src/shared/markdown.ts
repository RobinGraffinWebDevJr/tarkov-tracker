/** Le peu de Markdown dont le guide d'utilisation a besoin, découpé en blocs */
export type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; text: string }

const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim())

const ITEM = /^\s*(?:[-*]|\d+\.)\s+/
const STARTS = /^(#{1,6}\s|```|\s*\||\s*(?:[-*]|\d+\.)\s)/

export function parseMarkdown(text: string): Block[] {
  const lines = text.split(/\r?\n/)
  const out: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (!line.trim()) i++
    else if (heading) {
      out.push({ kind: 'heading', level: heading[1].length, text: heading[2] })
      i++
    } else if (line.startsWith('```')) {
      const body: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i])
      i++
      out.push({ kind: 'code', text: body.join('\n') })
    } else if (line.trim().startsWith('|')) {
      const table: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) table.push(lines[i++])
      const rows = table.filter((l) => !/^[\s|:-]+$/.test(l)).map(cells)
      out.push({ kind: 'table', head: rows[0] ?? [], rows: rows.slice(1) })
    } else if (ITEM.test(line)) {
      const items: string[] = []
      while (i < lines.length && lines[i].trim()) {
        if (ITEM.test(lines[i])) items.push(lines[i].replace(ITEM, ''))
        else if (/^\s/.test(lines[i])) items[items.length - 1] += ` ${lines[i].trim()}`
        else break
        i++
      }
      out.push({ kind: 'list', ordered: /^\s*\d/.test(line), items })
    } else {
      const body = [line.trim()]
      for (i++; i < lines.length && lines[i].trim() && !STARTS.test(lines[i]); i++)
        body.push(lines[i].trim())
      out.push({ kind: 'paragraph', text: body.join(' ') })
    }
  }
  return out
}

export type Inline = {
  kind: 'text' | 'bold' | 'italic' | 'code' | 'link'
  text: string
  href?: string
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|(?<!\w)_(.+?)_(?!\w)/g
  let last = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) })
    if (m[1]) out.push({ kind: 'bold', text: m[1] })
    else if (m[2]) out.push({ kind: 'code', text: m[2] })
    else if (m[3]) out.push({ kind: 'link', text: m[3], href: m[4] })
    else out.push({ kind: 'italic', text: m[5] })
    last = re.lastIndex
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

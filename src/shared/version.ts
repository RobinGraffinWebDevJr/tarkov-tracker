interface Parsed {
  nums: number[]
  pre: string[]
}

/** « v0.2.0-beta.1+build5 » → [0,2,0] et pré-version [beta,1] ; segments illisibles = 0 */
function parse(v: string): Parsed {
  const [core, ...rest] = v.trim().replace(/^v/i, '').split('+')[0].split('-')
  const pre = rest.join('-')
  return {
    nums: core.split('.').map((n) => (/^\d+$/.test(n) ? Number(n) : 0)),
    pre: pre ? pre.split('.') : []
  }
}

/** Ordre des identifiants de pré-version (règles de semver) : chiffres < texte */
function comparePre(a: string[], b: string[]): number {
  // Une version finale est plus récente que sa pré-version
  if (a.length === 0 || b.length === 0) return a.length === b.length ? 0 : a.length === 0 ? 1 : -1
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i]
    const y = b[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    const nx = /^\d+$/.test(x)
    const ny = /^\d+$/.test(y)
    if (nx && ny) {
      if (Number(x) !== Number(y)) return Number(x) - Number(y)
    } else if (nx !== ny) return nx ? -1 : 1
    else if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

/** Compare « 0.1.10 » et « 0.1.2 » numériquement ; « 0.2.0-beta.1 » précède « 0.2.0 ». */
export function isNewer(latest: string, current: string): boolean {
  const a = parse(latest)
  const b = parse(current)
  for (let i = 0; i < Math.max(a.nums.length, b.nums.length); i++) {
    const d = (a.nums[i] ?? 0) - (b.nums[i] ?? 0)
    if (d !== 0) return d > 0
  }
  return comparePre(a.pre, b.pre) > 0
}

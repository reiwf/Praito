export type Dict = Record<string, unknown>

/** Resolve a dotted key against a dictionary and interpolate {{vars}}. Falls back to the key. */
export function translate(dict: Dict, key: string, vars?: Record<string, string | number>): string {
  const val = key.split('.').reduce<unknown>((o, k) => (o == null ? o : (o as Dict)[k]), dict)
  let s = typeof val === 'string' ? val : key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{{${k}}}`, String(v))
  return s
}

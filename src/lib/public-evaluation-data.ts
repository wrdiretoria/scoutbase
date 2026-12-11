// Public discovery and share payloads must never contain an athlete's evaluation.
const privateFields = new Set(['ovr', 'scout_score', 'notaGeral', 'mediaOvr', 'atributos', 'cardStats'])

export function redactPublicEvaluation<T>(value: T): T {
  if (Array.isArray(value)) return value.map(redactPublicEvaluation) as T
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
    privateFields.has(key) ? null : redactPublicEvaluation(item),
  ])) as T
}

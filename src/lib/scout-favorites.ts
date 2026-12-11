export function isFavoriteId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export function favoriteIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter(isFavoriteId).map(id => id.toLowerCase()))].slice(0, 1000) : []
}

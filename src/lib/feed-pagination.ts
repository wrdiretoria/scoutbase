import { Buffer } from 'node:buffer'
import type { SupabaseClient } from '@supabase/supabase-js'

export type FeedRow = { id: string; author_id: string; author_type: string; type: string; body: string; media_url: string | null; opportunity_id: string | null; created_at: string }
type Position = Pick<FeedRow, 'id' | 'created_at'>
type Cursor = { v: 1; scope: string; user: string; after?: Position; network?: Position; discovery?: Position; networkDone?: boolean; discoveryDone?: boolean }
const fields = 'id, author_id, author_type, type, body, media_url, opportunity_id, created_at'
export const scopes = ['recent', 'following', 'for-you', 'atleta', 'treinador', 'clube', 'scout', 'highlights']
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/
export function decodeFeedCursor(raw: string | null, scope: string, user: string): Cursor {
  if (!raw) return { v: 1, scope, user }
  try {
    if (raw.length > 2500 || !/^[A-Za-z0-9_-]+$/.test(raw)) throw new Error()
    const value = JSON.parse(Buffer.from(raw, 'base64url').toString()) as Cursor
    if (value.v !== 1 || value.scope !== scope || value.user !== user) throw new Error()
    for (const point of [value.after, value.network, value.discovery]) {
      if (point && (!uuid.test(point.id) || !timestamp.test(point.created_at) || !Number.isFinite(Date.parse(point.created_at)))) throw new Error()
    }
    for (const done of [value.networkDone, value.discoveryDone]) if (done !== undefined && typeof done !== 'boolean') throw new Error()
    return value
  } catch { throw new Error('Cursor inválido') }
}
export function encodeFeedCursor(value: Cursor) { return Buffer.from(JSON.stringify(value)).toString('base64url') }
const position = (row: FeedRow | undefined) => row ? { id: row.id, created_at: row.created_at } : undefined

async function withExistingAuthors(admin: SupabaseClient, rows: FeedRow[]) {
  if (!rows.length) return rows
  const { data, error } = await admin.from('profiles').select('id').in('id', [...new Set(rows.map(row => row.author_id))])
  if (error) throw error
  const existing = new Set((data ?? []).map(profile => profile.id as string))
  return rows.filter(row => existing.has(row.author_id))
}

async function followingIds(admin: SupabaseClient, user: string) {
  const ids: string[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.from('follows').select('followee_id').eq('follower_id', user).range(offset, offset + 999)
    if (error) throw error
    ids.push(...(data ?? []).map(row => String(row.followee_id)).filter(id => uuid.test(id) && id !== user))
    if (!data || data.length < 1000) return [...new Set(ids)]
  }
}

export async function readFeedPage(admin: SupabaseClient, user: string, scope: string, limit: number, rawCursor: string | null, offset = 0) {
  const cursor = decodeFeedCursor(rawCursor, scope, user)
  const follows = scope === 'following' || scope === 'for-you' ? await followingIds(admin, user) : []
  async function read(after?: Position, pool?: 'network' | 'discovery') {
    const valid: FeedRow[] = []
    let scanned = after
    let first = true
    while (valid.length < limit + 1) {
    let query = admin.from('feed_posts').select(fields).order('created_at', { ascending: false }).order('id', { ascending: false })
    if (scope === 'following' || pool === 'network') {
      if (follows.length === 0) return [] as FeedRow[]
      query = query.in('author_id', follows)
    }
    if (pool === 'discovery') query = query.not('author_id', 'in', `(${[user, ...follows].join(',')})`)
    if (['atleta', 'treinador', 'clube', 'scout'].includes(scope)) query = query.eq('author_type', scope)
    if (scanned) query = query.or(`created_at.lt.${scanned.created_at},and(created_at.eq.${scanned.created_at},id.lt.${scanned.id})`)
    const { data, error } = first && !rawCursor && offset > 0 && scope === 'recent' ? await query.range(offset, offset + limit) : await query.limit(limit + 1)
    if (error) throw error
    const batch = (data ?? []) as FeedRow[]
    valid.push(...await withExistingAuthors(admin, batch))
    if (batch.length < limit + 1) break
    scanned = position(batch.at(-1))
    first = false
    }
    return valid
  }
  if (scope !== 'for-you') {
    const data = await read(cursor.after)
    const rows = data.slice(0, limit)
    const hasMore = data.length > limit
    return { rows, hasMore, nextCursor: hasMore ? encodeFeedCursor({ ...cursor, after: position(rows.at(-1)) }) : null, followingCount: follows.length }
  }
  const [network, discovery] = await Promise.all([
    cursor.networkDone ? [] : read(cursor.network, 'network'),
    cursor.discoveryDone ? [] : read(cursor.discovery, 'discovery'),
  ])
  let networkCount = Math.min(Math.ceil(limit * .4), network.length)
  const discoveryCount = Math.min(limit - networkCount, discovery.length)
  networkCount = Math.min(network.length, limit - discoveryCount)
  const selectedNetwork = network.slice(0, networkCount)
  const selectedDiscovery = discovery.slice(0, discoveryCount)
  const rows: FeedRow[] = []
  while (selectedNetwork.length || selectedDiscovery.length) {
    if (selectedNetwork.length) rows.push(selectedNetwork.shift()!)
    rows.push(...selectedDiscovery.splice(0, 2))
  }
  const next = { ...cursor, network: position(network[networkCount - 1]) ?? cursor.network, discovery: position(discovery[discoveryCount - 1]) ?? cursor.discovery, networkDone: network.length <= networkCount, discoveryDone: discovery.length <= discoveryCount }
  const hasMore = !next.networkDone || !next.discoveryDone
  return { rows, hasMore, nextCursor: hasMore ? encodeFeedCursor(next) : null, followingCount: follows.length }
}

export function startOfBrazilDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (type: string) => parts.find(part => part.type === type)!.value
  return `${get('year')}-${get('month')}-${get('day')}T00:00:00-03:00`
}

export async function readDailyHighlights(admin: SupabaseClient) {
  // A bounded daily selection keeps this surface cheap; it is not a global ranking.
  const { data, error } = await admin.from('feed_posts').select(fields).gte('created_at', startOfBrazilDay()).lte('created_at', new Date().toISOString()).not('media_url', 'is', null).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(90)
  if (error) throw error
  const authors = new Set<string>()
  return (await withExistingAuthors(admin, (data ?? []) as FeedRow[])).filter(row => {
    if (authors.has(row.author_id) || !row.media_url || !/^https?:\/\//i.test(row.media_url) || !/\.(avif|gif|jpe?g|png|webp)(\?.*)?$/i.test(row.media_url)) return false
    authors.add(row.author_id)
    return true
  }).slice(0, 3)
}

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

export async function GET() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
  const { data, count, error } = await supabase.from('feed_reactions')
    .select('post_id, created_at, feed_posts!inner(author_id, body)', { count: 'exact' })
    .eq('feed_posts.author_id', user.id).order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: 'Não foi possível carregar as curtidas.' }, { status: 503 })
  const posts = new Map<string, { id: string; body: string; count: number }>()
  for (const reaction of data ?? []) {
    const post = (Array.isArray(reaction.feed_posts) ? reaction.feed_posts[0] : reaction.feed_posts) as { body?: string } | null
    const item = posts.get(reaction.post_id) ?? { id: reaction.post_id, body: post?.body ?? 'Publicação', count: 0 }
    item.count++
    posts.set(item.id, item)
  }
  return NextResponse.json({ total: count ?? 0, latestAt: data?.[0]?.created_at ?? null, posts: [...posts.values()] }, { headers: { 'Cache-Control': 'private, no-store' } })
}

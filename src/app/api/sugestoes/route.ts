import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { checkRateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const roles = new Set(['atleta', 'responsavel', 'treinador', 'scout', 'clube', 'escolinha', 'outro'])

function clean(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : ''
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null) as {
      role?: unknown
      city?: unknown
      message?: unknown
    } | null
    const role = clean(body?.role, 30)
    const city = clean(body?.city, 80)
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 1000) : ''
    if (!roles.has(role)) return NextResponse.json({ error: 'Escolha quem você é no MeuCraque.' }, { status: 400 })
    if (message.length < 8) return NextResponse.json({ error: 'Conte um pouco mais da sua sugestão.' }, { status: 400 })

    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    const ipHash = createHash('sha256').update(forwarded).digest('hex')
    const allowed = await checkRateLimit(`sugestao:${ipHash}`, 5, 60 * 60 * 1000)
    if (!allowed) return NextResponse.json({ error: 'Você já enviou várias sugestões. Tente novamente mais tarde.' }, { status: 429 })

    const client = await createServerClient()
    const { data: { user } } = await client.auth.getUser()
    const admin = createAdminClient()
    const { error } = await admin.from('sugestoes_melhorias').insert({
      user_id: user?.id ?? null,
      role,
      city: city || null,
      message,
      status: 'nova',
    })
    if (error) {
      console.error('[sugestoes] insert', error.code)
      return NextResponse.json({ error: 'Não foi possível enviar agora. Tente novamente.' }, { status: 503 })
    }
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    console.error('[sugestoes] unexpected', error)
    return NextResponse.json({ error: 'Não foi possível enviar agora. Tente novamente.' }, { status: 503 })
  }
}

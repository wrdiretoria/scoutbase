/**
 * GET /api/network-stats/[id]
 * Estatísticas de rede de um perfil: conexões aceitas, seguidores e recomendações
 * recebidas (públicas), mais visualizações de perfil nos últimos 30 dias — essa
 * última só é retornada quando quem pede é o próprio dono do perfil.
 * Resposta: { connections, followers, recommendations, viewsLast30Days }
 */
import { NextResponse } from 'next/server'
import { createServerClient, createPublicAdminClient } from '@/lib/supabase'
import { getNetworkStats } from '@/lib/network-stats'
import { canViewProfileViewers } from '@/lib/entitlements'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    if (!id) return NextResponse.json({ error: 'ID ausente.' }, { status: 400 })

    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    const admin = createPublicAdminClient()
    const stats = await getNetworkStats(admin, id, user?.id ?? null)

    // Gate do Atleta Pro: mesmo sendo o dono, só vê o número com o plano ativo.
    if (user?.id === id && stats.viewsLast30Days !== null) {
      const pode = await canViewProfileViewers(admin, id).catch(() => false)
      if (!pode) stats.viewsLast30Days = null
    }

    return NextResponse.json(stats)
  } catch (err) {
    console.error('[network-stats/id] unexpected', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

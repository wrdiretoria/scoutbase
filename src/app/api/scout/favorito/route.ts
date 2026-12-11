/**
 * /api/scout/favorito
 *
 * POST { atletaId: string } → toggle favorito (adiciona ou remove)
 * GET  → lista { favoritos: string[] } do scout logado
 *
 * Zero-schema: salva em user_metadata.favoritos do scout (array de auth UUIDs).
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase'
import { sendEmail, emailScoutFavoritou } from '@/lib/email'
import { favoriteIds, isFavoriteId } from '@/lib/scout-favorites'

// ── GET ── lista os favoritos do scout atual ──────────────────────────────────
export async function GET() {
  try {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ favoritos: [], autenticado: false })

    const ids = favoriteIds(user.user_metadata?.favoritos)
    if (!ids.length) return NextResponse.json({ favoritos: [], autenticado: true }, { headers: { 'Cache-Control': 'private, no-store' } })
    const { data, error } = await createAdminClient().from('profiles').select('id').in('id', ids)
    if (error) throw error
    const existing = new Set((data ?? []).map(p => p.id))
    return NextResponse.json({ favoritos: ids.filter(id => existing.has(id)), autenticado: true }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return NextResponse.json({ error: 'Falha ao carregar favoritos' }, { status: 500 })
  }
}

// ── POST ── toggle favorito ────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

    const body = await req.json().catch(() => null)
    const rawId = body?.atletaId
    const favoritado = body?.favoritado
    if (!isFavoriteId(rawId) || (favoritado !== undefined && typeof favoritado !== 'boolean')) {
      return NextResponse.json({ error: 'Informe um ID de atleta válido.' }, { status: 400 })
    }
    const atletaId = rawId.toLowerCase()

    const admin = createAdminClient()
    const { data: profile, error: profileError } = await admin.from('profiles').select('id').eq('id', atletaId).maybeSingle()
    if (profileError) return NextResponse.json({ error: 'Não foi possível conferir o atleta.' }, { status: 503 })
    if (!profile) return NextResponse.json({ error: 'Atleta não encontrado.' }, { status: 404 })
    const { data: target, error: targetError } = await admin.auth.admin.getUserById(atletaId)
    if (targetError) return NextResponse.json({ error: 'Não foi possível conferir o atleta.' }, { status: 503 })
    if (!target.user || target.user.user_metadata?.tipo !== 'atleta') return NextResponse.json({ error: 'Este perfil não é de atleta.' }, { status: 404 })

    const stored = favoriteIds(user.user_metadata?.favoritos)
    const valid = stored.length ? await admin.from('profiles').select('id').in('id', stored) : { data: [], error: null }
    if (valid.error) return NextResponse.json({ error: 'Falha ao carregar favoritos.' }, { status: 503 })
    const existing = new Set((valid.data ?? []).map(p => p.id))
    const favoritos = stored.filter(id => existing.has(id))
    const jaFavoritado = favoritos.includes(atletaId)

    if (favoritado === jaFavoritado) return NextResponse.json({ ok: true, favoritado, totalFavs: favoritos.length })

    const novosFavoritos = jaFavoritado
      ? favoritos.filter(id => id !== atletaId)
      : [...favoritos, atletaId]

    // 1. Salva favoritos do scout
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { favoritos: novosFavoritos },
    })

    if (error) return NextResponse.json({ error: 'Falha ao salvar favoritos' }, { status: 500 })

    // 2. Atualiza favorito_count no user_metadata do atleta (social proof)
    try {
      const atletaUser = target.user
      if (atletaUser) {
        const atual = (atletaUser.user_metadata?.favorito_count as number | null) ?? 0
        const novo  = Math.max(0, jaFavoritado ? atual - 1 : atual + 1)
        await admin.auth.admin.updateUserById(atletaId, {
          user_metadata: { favorito_count: novo },
        })
      }
    } catch { /* silencia — não bloqueia a resposta */ }

    // 3. Email para o atleta quando é favoritado (apenas ao adicionar, não ao remover)
    if (!jaFavoritado) {
      try {
        const atletaUser = target.user
        if (atletaUser?.email) {
          const atletaMeta = atletaUser.user_metadata as { nome?: string }
          const scoutMeta  = user.user_metadata as { nome?: string }
          const html = emailScoutFavoritou({
            atletaNome: atletaMeta.nome ?? 'Atleta',
            scoutNome:  scoutMeta.nome  ?? 'Um scout',
            atletaId,
          })
          await sendEmail({
            to:      atletaUser.email,
            subject: `⭐ Um scout salvou seu perfil no Meu Craque!`,
            html,
          })
        }
      } catch { /* email nunca bloqueia */ }
    }

    return NextResponse.json({
      ok:         true,
      favoritado: !jaFavoritado,
      totalFavs:  novosFavoritos.length,
    })
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

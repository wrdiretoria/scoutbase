import { createAdminClient, createServerClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { erroIdadeCadastroAtleta } from '@/lib/categoria'

export async function POST(req: Request) {
  try {
    // Apenas o próprio atleta pode editar seu currículo
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

    const { userId, bio, altura, peso, peDominante, clubeAtual } = await req.json() as {
      userId?: string
      bio?: string
      altura?: number | null
      peso?: number | null
      peDominante?: string
      clubeAtual?: string
    }

    if (!userId) {
      return NextResponse.json({ error: 'userId ausente.' }, { status: 400 })
    }

    // Garante que só edita o próprio perfil
    if (userId !== user.id) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const admin = createAdminClient()

    const { data: profileData, error: profileError } = await admin
      .from('profiles')
      .select('data_nascimento')
      .eq('id', userId)
      .maybeSingle()
    if (profileError) return NextResponse.json({ error: 'Não foi possível consultar seu perfil. Tente novamente.' }, { status: 503 })
    if (!profileData) return NextResponse.json({ error: 'Perfil não encontrado.' }, { status: 404 })
    const ageError = erroIdadeCadastroAtleta(profileData.data_nascimento)
    if (ageError) return NextResponse.json({ error: ageError }, { status: 400 })

    const patch: Record<string, unknown> = {}
    if (bio         !== undefined) patch.bio          = bio         || null
    if (altura      !== undefined) patch.altura        = altura      || null
    if (peso        !== undefined) patch.peso          = peso        || null
    if (peDominante !== undefined) patch.pe_dominante  = peDominante || null
    if (clubeAtual  !== undefined) patch.clube_atual   = clubeAtual  || null

    const { error } = await admin
      .from('profiles')
      .update(patch)
      .eq('id', userId)

    if (error) {
      console.error('[atleta/salvar-curriculo] db error:', error.code, error.message)
      return NextResponse.json(
        { error: `Erro ao salvar currículo. (${error.code})` },
        { status: 500 }
      )
    }

    try {
      const { error: activityError } = await admin.from('feed_posts').insert({ author_id: userId, author_type: 'atleta', type: 'update', body: 'Atualizou o perfil de atleta.' })
      if (activityError) console.error('[atleta/salvar-curriculo] activity', activityError.code)
    } catch { /* Status não pode derrubar o salvamento do perfil. */ }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[atleta/salvar-curriculo] unexpected', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

/**
 * GET /api/convite/listar
 * Treinador busca suas solicitações de avaliação pendentes.
 * Retorna array de { atletaId, atletaNome, atletaMcId, ts }
 */
import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { isVerifiedTrainer } from '@/lib/trainer-access'

export async function GET() {
  try {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    if (!await isVerifiedTrainer(user.id)) {
      return NextResponse.json({ code: 'TRAINER_APPROVAL_REQUIRED', error: 'Sua conta precisa de aprovação para receber e responder convites de avaliação.' }, { status: 403 })
    }

    type Solicitacao = { atletaId: string; atletaNome: string; atletaMcId: string; ts: string }
    const solicitacoes: Solicitacao[] =
      (user.user_metadata?.solicitacoes as Solicitacao[]) ?? []

    return NextResponse.json({ solicitacoes })
  } catch (err) {
    console.error('[convite/listar]', err)
    return NextResponse.json({ error: 'Erro ao buscar solicitações.' }, { status: 500 })
  }
}



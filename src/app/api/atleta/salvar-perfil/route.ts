import { createAdminClient, createServerClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { erroIdadeCadastroAtleta } from '@/lib/categoria'

async function gerarAthleteId(admin: ReturnType<typeof createAdminClient>): Promise<string> {
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const num = Math.floor(Math.random() * 100000).toString().padStart(5, '0')
    const id = `MC-${num}`
    const { data } = await admin.from('profiles').select('id').eq('athlete_id', id).maybeSingle()
    if (!data) return id
  }
  return `MC-${Date.now().toString().slice(-5)}`
}

export async function POST(req: Request) {
  try {
    const {data:{user}}=await (await createServerClient()).auth.getUser()
    if(!user)return NextResponse.json({error:'Não autenticado.'},{status:401})
    const { userId, dataNascimento, nome, escolaId, athleteId: preGeneratedId, recoveryEmail, avatarUrl } = await req.json() as {
      userId?: string
      dataNascimento?: string
      nome?: string
      escolaId?: string
      athleteId?: string
      recoveryEmail?: string | null
      avatarUrl?: string | null
    }

    if (!userId) {
      return NextResponse.json({ error: 'Dados ausentes.' }, { status: 400 })
    }
    if(userId!==user.id)return NextResponse.json({error:'Acesso negado.'},{status:403})
    // Data de nascimento obrigatória e válida — sem ela o atleta fica sem categoria
    const erroNasc = erroIdadeCadastroAtleta(dataNascimento)
    if (erroNasc || !dataNascimento) {
      return NextResponse.json({ error: erroNasc ?? 'Informe sua data de nascimento.' }, { status: 400 })
    }


    const admin = createAdminClient()

    // Usa o ID pré-gerado se vier do cadastro, senão busca ou gera um novo
    const { data: existente } = await admin
      .from('profiles')
      .select('athlete_id')
      .eq('id', userId)
      .maybeSingle()

    const athleteId = existente?.athlete_id ?? preGeneratedId ?? await gerarAthleteId(admin)

    // email interno gerado a partir do athleteId (ex: mc-00123@meucraque.app)
    const internalEmail = `${athleteId.toLowerCase()}@meucraque.app`

    const { error } = await admin
      .from('profiles')
      .upsert(
        {
          id:               userId,
          email:            internalEmail,
          data_nascimento:  dataNascimento,
          athlete_id:       athleteId,
          ...(nome          && { nome }),
          ...(escolaId      && { escola_id: escolaId }),
          ...(recoveryEmail && { recovery_email: recoveryEmail }),
          ...(avatarUrl     && { avatar_url: avatarUrl }),
        },
        { onConflict: 'id' }
      )

    if (error) {
      console.error('[atleta/salvar-perfil]', error)
      return NextResponse.json({ error: 'Erro ao salvar o perfil.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, athleteId })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[atleta/salvar-perfil] unexpected', err)
    return NextResponse.json({ error: 'Erro interno. Tente novamente.' }, { status: 500 })
  }
}

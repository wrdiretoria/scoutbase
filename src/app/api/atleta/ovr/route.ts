import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { fetchOvrSingle } from '@/lib/ovr'

/**
 * GET /api/atleta/ovr?athleteId=MC-XXXXX
 * Retorna a nota somente para o atleta dono, com sessão válida.
 */
export async function GET(req: NextRequest) {
  const { data: { user } } = await (await createServerClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const athleteId = req.nextUrl.searchParams.get('athleteId')
  const admin = createAdminClient()
  const { data: profile, error } = await admin.from('profiles').select('athlete_id').eq('id', user.id).maybeSingle()
  if (error) return NextResponse.json({ error: 'Não foi possível carregar sua nota.' }, { status: 503 })
  if (!profile?.athlete_id?.startsWith('MC-') || (athleteId && athleteId !== profile.athlete_id)) {
    return NextResponse.json({ error: 'A nota é privada do atleta.' }, { status: 403 })
  }
  const ovr = await fetchOvrSingle(admin, profile.athlete_id)
  return NextResponse.json({ ovr }, { headers: { 'Cache-Control': 'private, no-store' } })
}

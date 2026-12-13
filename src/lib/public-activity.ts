import { redactPublicEvaluation } from '@/lib/public-evaluation-data'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase'


// ── Tipos exportados (usados pelo componente LiveFeed) ─────────────────────────

export type FeedEvent = {
  id:            string
  atletaId:      string        // UUID do atleta → /jogador/:atletaId
  mcId:          string | null // MC-XXXXX para exibição
  tipo:          'join' | 'avaliacao'
  nome:          string
  posicao:       string
  cidade:        string
  ovr:           number | null
  atributos:     { vel: number | null; tec: number | null; dri: number | null; fis: number | null; tat: number | null; pos: number | null } | null
  treinadorNome: string | null
  fotos:         string[]
  ts:            string        // ISO 8601
}

// ── Handler ────────────────────────────────────────────────────────────────────

async function readPublicActivity(cursor:string|null,limit:number,days:number|null) {
  const since = days === null ? null : new Date(Date.now() - days * 86400000).toISOString()
  const fetchN = limit + 5   // busca extra para calcular hasMore

  const admin  = createAdminClient()
  const events: FeedEvent[] = []

  try {

    // ── 0. OVR composto real (perfil + avaliação) keyed por UUID ────────────

    // ── 1. Avaliações (fonte principal dos eventos) ───────────────────────────
    let avsQ = admin
      .from('avaliacoes')
      .select('id, aluno_id, professor_id, created_at')
      .not('scout_score', 'is', null)
      .order('created_at', { ascending: false })
      .limit(fetchN)
    if (since) avsQ = avsQ.gte('created_at', since)
    if (cursor) avsQ = avsQ.lt('created_at', cursor)

    const { data: avs, error: avsErr } = await avsQ
    if (avsErr) throw avsErr

    // ── 2. Cadastros recentes (profiles com athlete_id, ordenados por data) ──
    let profQ = admin
      .from('profiles')
      .select('id, nome, fotos, avatar_url, athlete_id, criado_em')
      .like('athlete_id', 'MC-%')
      .order('criado_em', { ascending: false })
      .limit(fetchN)
    if (since) profQ = profQ.gte('criado_em', since)
    if (cursor) profQ = profQ.lt('criado_em', cursor)

    const { data: profiles, error: profErr } = await profQ
    if (profErr) throw profErr

    // ── 3. Nomes e fotos dos atletas / treinadores nas avaliações ────────────
    const userIds = new Set<string>()
    for (const av of avs ?? []) {
      userIds.add(av.aluno_id    as string)
      userIds.add(av.professor_id as string)
    }

    const extraMap = new Map<string, { nome: string; fotos: string[]; mcId: string | null }>()

    if (userIds.size > 0) {
      const { data: extra, error: extraErr } = await admin
        .from('profiles')
        .select('id, nome, fotos, avatar_url, athlete_id')
        .in('id', [...userIds])
      if (extraErr) throw extraErr

      for (const p of extra ?? []) {
        const raw       = (p.fotos      as (string | null)[] | null) ?? []
        const fotosArr  = raw.filter((f): f is string => !!f)
        const avatarUrl = (p.avatar_url as string | null) ?? null
        extraMap.set(p.id as string, {
          nome:  (p.nome       as string | null) ?? 'Atleta',
          fotos: fotosArr.length > 0 ? fotosArr : (avatarUrl ? [avatarUrl] : []),
          mcId:  (p.athlete_id as string | null) ?? null,
        })
      }
    }

    // ── 4. Monta eventos de cadastro (join) ───────────────────────────────────
    // Filtra apenas atletas válidos (com tipo='atleta' em auth.users)
    for (const p of (profiles ?? []).filter(p => typeof p.athlete_id === 'string' && p.athlete_id.startsWith('MC-') && p.criado_em)) {
      const aid = (p.athlete_id as string | null) ?? null

      const raw       = (p.fotos      as (string | null)[] | null) ?? []
      const fotosArr  = raw.filter((f): f is string => !!f)
      const avatarUrl = (p.avatar_url as string | null) ?? null
      events.push({
        id:            `join-${p.id as string}`,
        atletaId:      p.id as string,
        mcId:          aid?.startsWith('MC-') ? aid : null,
        tipo:          'join',
        nome:          (p.nome as string | null) ?? 'Atleta',
        posicao:       '',
        cidade:        '',
        ovr:           null,
        atributos:     null,
        treinadorNome: null,
        fotos:         fotosArr.length > 0 ? fotosArr : (avatarUrl ? [avatarUrl] : []),
        // Somente uma data real de cadastro pode originar uma novidade.
        ts: p.criado_em as string,
      })
    }

    // ── 5. Monta eventos de avaliação ─────────────────────────────────────────
    // Filtra apenas atletas válidos (com tipo='atleta' em auth.users)
    for (const av of (avs ?? []).filter(av => extraMap.get(av.aluno_id as string)?.mcId?.startsWith('MC-'))) {
      const atleta    = extraMap.get(av.aluno_id    as string)
      const treinador = extraMap.get(av.professor_id as string)
      events.push({
        id:            `av-${av.id as string}`,
        atletaId:      av.aluno_id as string,
        mcId:          atleta?.mcId ?? null,
        tipo:          'avaliacao',
        nome:          atleta?.nome  ?? 'Atleta',
        posicao:       '',
        cidade:        '',
        ovr:           null,
        atributos:     null,
        treinadorNome: treinador?.nome ?? null,
        fotos:         atleta?.fotos  ?? [],
        ts:            av.created_at  as string,
      })
    }

  } catch {
    // Loga no Vercel Functions para diagnóstico — não bloqueia resposta
    console.error('[livefeed] unavailable')
    return { events:[] as FeedEvent[], hasMore:false, unavailable:true }
  }

  const valid = events.filter(event => Number.isFinite(Date.parse(event.ts)) && Date.parse(event.ts) <= Date.now())
  valid.sort((a,b) => Date.parse(b.ts)-Date.parse(a.ts))
  const visible = days === null ? valid : valid.filter((event,index) => valid.findIndex(other=>other.atletaId===event.atletaId)===index)
  return {events:visible.slice(0,limit),hasMore:visible.length>limit,unavailable:false}
}
const cachedActivity=unstable_cache(readPublicActivity,['public-activity-private-scores-v4'],{revalidate:60})
export async function getPublicActivity({cursor=null,limit=8,days=30}:{cursor?:string|null;limit?:number;days?:number|null}={}) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const result = await Promise.race([
      cachedActivity(cursor,Math.min(Math.max(Math.floor(limit)||8,1),30),days),
      new Promise<never>((_,reject) => { timer=setTimeout(()=>reject(new Error('Activity timeout')),8000) }),
    ])
    return redactPublicEvaluation(result)
  } catch { return {events:[] as FeedEvent[],hasMore:false,unavailable:true} }
  finally { if(timer) clearTimeout(timer) }
}

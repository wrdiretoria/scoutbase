'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import CommunityIcon from './CommunityIcon'

type Autor = { id: string; nome: string | null; avatarUrl: string | null }
type Oportunidade = { id: string; title: string; position: string | null; category: string | null; city: string | null }

type FeedPost = {
  id: string
  author_id: string
  author_type: string
  type: 'update' | 'achievement' | 'opportunity' | 'recommendation_share'
  body: string
  media_url: string | null
  opportunity_id: string | null
  created_at: string
  author: Autor | null
  opportunity: Oportunidade | null
  reactionCount: number
  commentCount: number
  reactedByMe: boolean
}

type PublicEvent = {
  id: string
  atletaId: string
  tipo: 'join' | 'avaliacao'
  nome: string
  posicao: string
  cidade: string
  fotos: string[]
  ts: string
}

const LIMIT = 10

function iniciais(nome: string | null) {
  if (!nome) return '?'
  return nome.split(' ').slice(0, 2).map(n => n[0] ?? '').join('').toUpperCase()
}

function dataRelativa(dateStr: string) {
  const dias = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000)
  if (dias <= 0) {
    const horas = Math.floor((Date.now() - new Date(dateStr).getTime()) / 3_600_000)
    if (horas < 1) return 'agora'
    return `${horas}h atrás`
  }
  if (dias === 1) return 'Ontem'
  if (dias < 7) return `${dias}d atrás`
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

function urlSegura(value: string | null): value is string {
  if (!value) return false
  try {
    const protocol = new URL(value).protocol
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

const AUTOR_LABEL: Record<string, string> = {
  atleta: 'Atleta', treinador: 'Treinador', scout: 'Scout', clube: 'Clube', pais: 'Responsável',
}

function Avatar({ autor, size = 38 }: { autor: Autor | null; size?: number }) {
  if (autor?.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={autor.avatarUrl}
        alt={autor.nome ?? ''}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
      />
    )
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: 'linear-gradient(135deg,#15803d,#4ade80)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 900, color: 'white',
    }}>
      {iniciais(autor?.nome ?? null)}
    </div>
  )
}

function Composer({ onPosted, currentUser, mediaHref }: { onPosted: (post: FeedPost) => void; currentUser: Autor | null; mediaHref?: string }) {
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!currentUser) {
    return (
      <div className="feedHomeComposer feedHomeComposerGuest">
        <div className="feedHomeComposerTop">
          <div className="feedHomeGuestAvatar" aria-hidden="true">MC</div>
          <Link href="/login?next=%2Ffeed" className="feedHomeComposerTextarea feedHomeComposerPrompt">
            No que você está pensando?
          </Link>
        </div>
        <div className="feedHomeComposerFooter">
          <span className="feedHomeGuestHint">Entre para participar do feed</span>
          <Link href="/login?next=%2Ffeed" className="feedHomePublishButton">Entrar</Link>
        </div>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim() || sending) return
    setSending(true)
    setErro(null)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      })
      const data = await res.json() as { post?: FeedPost; error?: string }
      if (!res.ok || !data.post) {
        setErro(data.error ?? 'Não foi possível publicar.')
        return
      }
      onPosted(data.post)
      setBody('')
    } catch {
      setErro('Erro de conexão. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form id="feed-composer" className="feedHomeComposer" onSubmit={handleSubmit}>
      <div className="feedHomeComposerTop">
        <Avatar autor={currentUser} size={42} />
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder="No que você está pensando?"
          rows={1}
          aria-label="Escreva uma publicação"
          className="feedHomeComposerTextarea"
        />
      </div>
      {erro && (
        <p style={{ margin: 0, fontSize: '11px', color: '#f87171', padding: '6px 10px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
          {erro}
        </p>
      )}
      <div className="feedHomeComposerFooter">
        {mediaHref ? <Link href={mediaHref} className="feedHomeMediaShortcut"><CommunityIcon name={mediaHref === '/perfil' ? 'user' : 'video'} size={18}/>{mediaHref === '/perfil' ? 'Atualizar meu perfil' : 'Adicionar vídeos por link'}</Link> : (
        <div className="feedHomeComposerTools" aria-label="Outras opções de publicação">
          <button type="button" disabled title="Publicação de imagem ainda não disponível" aria-label="Adicionar foto">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>Foto</span>
          </button>
          <button type="button" disabled title="Publicação de vídeo ainda não disponível" aria-label="Adicionar vídeo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></svg><span>Vídeo</span>
          </button>
          <button type="button" disabled title="Publicação de evento ainda não disponível" aria-label="Adicionar evento">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"/></svg><span>Evento</span>
          </button>
        </div>
        )}
        <button className="feedHomePublishButton" type="submit" disabled={sending || !body.trim()}>
          {sending ? 'Publicando…' : 'Publicar'}
        </button>
      </div>
    </form>
  )
}

function PostCard({ post, onToggleLike, cardStyle, enhanced = false }: {
  post: FeedPost
  onToggleLike: (id: string, liked: boolean, reactionCount: number) => void
  cardStyle: CSSProperties
  enhanced?: boolean
}) {
  const [sendingLike, setSendingLike] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleLike() {
    if (sendingLike) return
    setSendingLike(true)
    try {
      const res = await fetch(`/api/feed/${post.id}/like`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json() as { liked: boolean; reactionCount: number }
        onToggleLike(post.id, data.liked, data.reactionCount)
      }
      else setFeedback('Não foi possível curtir. Tente novamente.')
    } catch { setFeedback('Não foi possível curtir. Confira sua conexão.') } finally { setSendingLike(false) }
  }

  const profilePath = post.author_type === 'atleta' ? '/jogador/'
    : post.author_type === 'treinador' ? '/treinador/'
    : post.author_type === 'clube' ? '/clube/' : null
  const profileUrl = profilePath ? profilePath + encodeURIComponent(post.author_id) : null
  const profileUpdate = /^(Atualizou|Agora faz parte|Recebeu uma nova avaliação)/i.test(post.body.trim())
  const mediaUrl = urlSegura(post.media_url) ? post.media_url : null
  const mediaIsImage = !!mediaUrl && /\.(avif|gif|jpe?g|png|webp)(\?.*)?$/i.test(mediaUrl)

  return (
    <article id={`post-${post.id}`} className="feedHomePost" style={cardStyle}>
      <div className="feedHomePostHeader">
        {profileUrl ? <Link href={profileUrl} aria-label={`Ver perfil de ${post.author?.nome ?? 'participante'}`} style={{ display: 'flex', flexShrink: 0 }}>
          <Avatar autor={post.author} size={46} />
        </Link> : <Avatar autor={post.author} size={46} />}
        <div className="feedHomePostIdentity">
          <strong>{profileUrl ? <Link href={profileUrl} style={{ color: 'inherit', textDecoration: 'none' }}>{post.author?.nome ?? 'Participante'}</Link> : (post.author?.nome ?? 'Participante')}</strong>
          <span>{AUTOR_LABEL[post.author_type] ?? 'Comunidade'} · {dataRelativa(post.created_at)}</span>
        </div>
        <span className="feedHomePostType" aria-hidden="true">•••</span>
      </div>

      <div className={mediaUrl ? 'feedHomePostContent hasMedia' : 'feedHomePostContent'}>
        <div className="feedHomePostText">
          {post.type === 'opportunity' && post.opportunity ? (
            <div className="feedHomeOpportunity">
              <p className="feedHomeOpportunityTitle"><span aria-hidden="true">📣 </span>{post.opportunity.title}</p>
              <p className="feedHomeOpportunityDetails">
                {[post.opportunity.position, post.opportunity.category, post.opportunity.city].filter(Boolean).join(' · ')}
              </p>
              {post.body && <p className="feedHomePostBody">{post.body}</p>}
            </div>
          ) : (
            <p className="feedHomePostBody">{post.body}</p>
          )}
        </div>

        {mediaUrl && (
          <a className="feedHomeMedia" href={mediaUrl} target="_blank" rel="noreferrer">
            {mediaIsImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mediaUrl} alt="Mídia da publicação" loading="lazy" decoding="async" />
            ) : (
              <><span aria-hidden="true">▶</span><span>Abrir mídia da publicação</span><span aria-hidden="true">↗</span></>
            )}
          </a>
        )}
      </div>

      {enhanced ? <div className="feedHomePostActions">
        <button type="button" onClick={handleLike} disabled={sendingLike} aria-pressed={post.reactedByMe} aria-label={post.reactedByMe ? 'Remover curtida' : 'Curtir publicação'}><CommunityIcon name="heart" size={22}/>{post.reactionCount > 0 ? post.reactionCount : 'Curtir'}</button>
        <button type="button" aria-label="Compartilhar publicação e perfil" onClick={async () => {
          const url = new URL(profileUrl || '/', window.location.origin).toString()
          const text = [post.body, mediaUrl].filter(Boolean).join('\n')
          try {
            if (navigator.share) await navigator.share({ title: post.author?.nome || 'MeuCraque', text, url })
            else { await navigator.clipboard.writeText([text, url].join('\n')); setFeedback('Publicação copiada para compartilhar.') }
          } catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) setFeedback('Não foi possível compartilhar. Tente novamente.') }
        }}><CommunityIcon name="share" size={21}/><span>Enviar</span></button>
        {profileUrl && <Link href={profileUrl} className="feedHomeProfileAction">{profileUpdate ? 'Ver atualização' : 'Ver perfil'} <span aria-hidden="true">›</span></Link>}
      </div> : <>
      <div className="feedHomePostActions">
        <button
          onClick={handleLike}
          disabled={sendingLike}
          style={{
            display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none',
            color: post.reactedByMe ? '#b3f737' : 'rgba(255,255,255,0.45)',
            fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: '4px 0',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          ♡ {post.reactionCount > 0 ? post.reactionCount : ''} Curtir
        </button>
        {profileUrl && <Link href={profileUrl} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: '#b3f737', fontWeight: 700, textDecoration: 'none' }}>
          {profileUpdate ? 'Ver perfil atualizado' : 'Ver perfil'} <span aria-hidden="true" style={{ marginLeft: 6 }}>›</span>
        </Link>}
      </div>

      </>}
      {enhanced && feedback && <p role="status" className="feedHomeFeedback">{feedback}</p>}

    </article>
  )
}

function AuthenticatedFeedCenter({ cardStyle, currentUser, enhanced = false, mediaHref }: { cardStyle: CSSProperties; currentUser: Autor; enhanced?: boolean; mediaHref?: string }) {
  const [posts, setPosts] = useState<FeedPost[] | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('recent')
  const [following, setFollowing] = useState<string[] | null>(null)
  const [followingError, setFollowingError] = useState(false)
  const [followingAttempt, setFollowingAttempt] = useState(0)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(false)
  const offsetRef = useRef(0)
  const hasMoreRef = useRef(true)

  useEffect(() => {
    if (filter !== 'following') return
    const controller = new AbortController()
    setFollowingError(false)
    setFollowing(null)
    fetch('/api/seguir', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Falha ao buscar perfis seguidos')
        const data = await response.json() as { seguindo?: unknown }
        if (!Array.isArray(data.seguindo) || data.seguindo.some(id => typeof id !== 'string')) throw new Error('Resposta inválida')
        if (!controller.signal.aborted) setFollowing(data.seguindo)
      })
      .catch(() => { if (!controller.signal.aborted) setFollowingError(true) })
    return () => controller.abort()
  }, [filter, followingAttempt])

  const carregarMais = useCallback(async () => {
    if (loadingRef.current || !hasMoreRef.current) return
    loadingRef.current = true
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/feed?offset=${offsetRef.current}&limit=${LIMIT}`)
      if (!response.ok) throw new Error('Falha no feed')
      const data = await response.json() as { posts?: FeedPost[]; hasMore?: boolean }
      if (!Array.isArray(data.posts)) throw new Error('Resposta inválida')
      const incoming = data.posts
      setPosts(previous => {
        const byId = new Map((previous ?? []).map(post => [post.id, post]))
        for (const post of incoming) if (!byId.has(post.id)) byId.set(post.id, post)
        return [...byId.values()]
      })
      offsetRef.current += LIMIT
      hasMoreRef.current = data.hasMore === true
      setHasMore(hasMoreRef.current)
    } catch { setError('Não foi possível carregar as publicações. Tente novamente.') }
    finally { loadingRef.current = false; setLoading(false) }
  }, [])

  useEffect(() => { void carregarMais() }, [carregarMais])
  useEffect(() => {
    const node = sentinelRef.current
    if (!node || error || posts === null || !hasMore || filter !== 'recent') return
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) void carregarMais()
    }, { rootMargin: '200px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [carregarMais, error, posts, hasMore, filter])

  function handleToggleLike(id: string, liked: boolean, reactionCount: number) {
    setPosts(previous => previous?.map(post => post.id === id ? { ...post, reactedByMe: liked, reactionCount } : post) ?? previous)
  }
  function handlePosted(post: FeedPost) {
    setPosts(previous => [post, ...(previous ?? []).filter(item => item.id !== post.id)])
  }
  const followingReady = filter !== 'following' || following !== null
  const followedIds = new Set(following ?? [])
  const visiblePosts = (posts ?? []).filter(post => filter === 'recent' || (filter === 'following' ? followedIds.has(post.author_id) : post.author_type === filter))
  const highlights = [...(posts ?? [])]
    .filter(post => urlSegura(post.media_url) && /\.(avif|gif|jpe?g|png|webp)(\?.*)?$/i.test(post.media_url))
    .sort((left,right) => right.reactionCount - left.reactionCount || Date.parse(right.created_at) - Date.parse(left.created_at))
    .slice(0, 3)

  return <div className="feedHomeStream">
    {enhanced && <section id="destaques" className="feedHomeDiscovery" aria-label="Destaques da comunidade">
      <div className="feedHomeSectionHeading"><h2>Em destaque <span aria-hidden="true">⚡</span></h2><Link href="/ranking">Explorar atletas</Link></div>
      {highlights.length > 0 ? <div className="feedHomeHighlights">{highlights.map(post => {
        const href = post.author_type === 'treinador' ? '/treinador/' + post.author_id : post.author_type === 'atleta' ? '/jogador/' + post.author_id : '#post-' + post.id
        return <Link href={href} className="feedHomeHighlight" key={post.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.media_url!} alt={post.author?.nome || 'Publicação da comunidade'} loading="lazy" decoding="async"/>
          <strong>{post.author?.nome || 'Comunidade'}</strong><span>{post.reactionCount > 0 ? post.reactionCount + (post.reactionCount === 1 ? ' curtida' : ' curtidas') : AUTOR_LABEL[post.author_type] || 'Novo na comunidade'}</span>
        </Link>
      })}</div> : <div className="feedHomeDiscoveryEmpty"><CommunityIcon name="video" size={25}/><p>{posts === null ? 'Carregando os destaques da comunidade…' : 'Seu próximo lance começa no seu perfil.'}</p><Link href={mediaHref || '/perfil'}>Mostrar meu trabalho <span aria-hidden="true">›</span></Link></div>}
    </section>}
    {enhanced && <div className="feedHomeFilters" role="group" aria-label="Filtrar publicações carregadas">{[
      ['recent','Recentes'], ['following','Seguindo'], ['atleta','Atletas'], ['treinador','Treinadores'], ['clube','Clubes'], ['scout','Scouts'],
    ].map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div>}
    <Composer onPosted={handlePosted} currentUser={currentUser} mediaHref={enhanced ? mediaHref : undefined}/>
    {posts === null && !error && (enhanced ? <div role="status" aria-label="Carregando publicações" className="feedHomeSkeleton" aria-live="polite"><span/><span/><span/><span/></div> : <p className="feedHomeLoading">Carregando feed…</p>)}
    {filter === 'following' && !followingReady && !followingError && <p className="feedHomeLoading" role="status">Buscando quem você segue…</p>}
    {filter === 'following' && followingError && <div className="feedHomeError" role="alert">Não foi possível carregar quem você segue.<button type="button" onClick={()=>setFollowingAttempt(value=>value+1)}>Tentar novamente</button></div>}
    {posts !== null && followingReady && visiblePosts.length === 0 && <div className="feedHomeEmpty"><p>{filter === 'following' ? following?.length === 0 ? 'Siga atletas e profissionais para acompanhar suas publicações aqui.' : hasMore ? 'Ainda não há publicações de quem você segue entre as carregadas.' : 'Quem você segue ainda não tem publicações neste feed.' : posts.length === 0 ? 'A comunidade ainda não publicou nada. Que tal ser o primeiro?' : 'Nenhuma publicação dessa categoria entre as carregadas.'}</p>{filter === 'following' && following?.length === 0 ? <Link href="/ranking">Encontrar pessoas para seguir</Link> : hasMore && <button type="button" disabled={loading} onClick={()=>void carregarMais()}>{loading ? 'Buscando…' : 'Buscar nas próximas publicações'}</button>}</div>}
    {visiblePosts.map(post=><PostCard key={post.id} post={post} onToggleLike={handleToggleLike} cardStyle={cardStyle} enhanced={enhanced}/>)}
    <div ref={sentinelRef} style={{ height:1 }}/>
    {error && <div className="feedHomeError" role="alert">{error}<button type="button" onClick={()=>void carregarMais()} disabled={loading}>Tentar novamente</button></div>}
    {loading && posts !== null && posts.length > 0 && <p className="feedHomeLoading">Carregando mais publicações…</p>}
    {!loading && hasMore && posts !== null && filter !== 'recent' && visiblePosts.length > 0 && <div className="feedHomeEmpty"><button type="button" onClick={()=>void carregarMais()}>Carregar mais publicações</button></div>}
    {!hasMore && followingReady && visiblePosts.length > 0 && <p className="feedHomeEnd">Você viu todas as publicações carregadas.</p>}
  </div>
}

function PublicActivityFeed() {
  const [events, setEvents] = useState<PublicEvent[] | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/landing/livefeed?limit=8')
      .then(response => response.ok ? response.json() as Promise<{ events?: PublicEvent[] }> : Promise.reject())
      .then(data => { if (active) setEvents(data.events ?? []) })
      .catch(() => { if (active) setEvents([]) })
    return () => { active = false }
  }, [])

  if (events === null) return <p className="feedHomeLoading">Carregando novidades públicas…</p>
  if (events.length === 0) {
    return (
      <div className="feedHomeEmpty">
        <p>As novidades públicas aparecerão aqui.</p>
        <div className="feedHomeExploreLinks">
          <Link href="/ranking">Explorar atletas</Link>
          <Link href="/treinadores">Conhecer treinadores</Link>
          <Link href="/vagas">Ver oportunidades</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="feedHomeStream">
      {events.map(event => {
        const avatar = event.fotos.find(photo => urlSegura(photo)) ?? null
        const athlete = { id: event.atletaId, nome: event.nome, avatarUrl: avatar }
        const details = [event.posicao, event.cidade].filter(Boolean).join(' · ')
        return (
          <article className="feedHomePost feedHomePublicPost" key={event.id}>
            <div className="feedHomePostHeader">
              <Link href={`/jogador/${event.atletaId}`} aria-label={`Ver perfil de ${event.nome}`} style={{ display: 'flex', flexShrink: 0 }}><Avatar autor={athlete} size={46} /></Link>
              <div className="feedHomePostIdentity">
                <strong><Link href={`/jogador/${event.atletaId}`} style={{ color: 'inherit', textDecoration: 'none' }}>{event.nome}</Link></strong>
                <span>Atleta · {dataRelativa(event.ts)}</span>
              </div>
              <span className="feedHomePostType" aria-hidden="true">•••</span>
            </div>
            <div className="feedHomePostContent hasMedia">
              <div className="feedHomePostText">
                <p className="feedHomePostBody">
                  {event.tipo === 'avaliacao' ? 'Recebeu uma nova avaliação esportiva.' : 'Agora faz parte do MeuCraque.'}
                </p>
                {details && <p className="feedHomeOpportunityDetails">{details}</p>}
              </div>
              {avatar && (
                <Link className="feedHomeMedia" href={`/jogador/${event.atletaId}`} aria-label={`Ver perfil público de ${event.nome}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={avatar} alt={`Foto pública de ${event.nome}`} />
                </Link>
              )}
            </div>
            <div className="feedHomePostActions">
              <Link href={`/jogador/${event.atletaId}`}>Ver perfil público <span aria-hidden="true">›</span></Link>
              <Link href="/login?next=%2Ffeed">Entre para se conectar</Link>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default function FeedCenter({ cardStyle, currentUser, enhanced = false, mediaHref }: { cardStyle: CSSProperties; currentUser: Autor | null; enhanced?: boolean; mediaHref?: string }) {
  if (!currentUser) {
    return (
      <div className="feedHomeStream">
        <Composer onPosted={() => undefined} currentUser={null} />
        <PublicActivityFeed />
      </div>
    )
  }

  return <AuthenticatedFeedCenter cardStyle={cardStyle} currentUser={currentUser} enhanced={enhanced} mediaHref={mediaHref} />
}


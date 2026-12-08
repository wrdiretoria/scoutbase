'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

type Likes = { total: number; latestAt: string | null; posts: { id: string; body: string; count: number }[] }
type Visits = { total: number; semana: number; mes: number }
const card = { background: 'var(--mc-surface)', border: '1px solid #304239', borderRadius: 14, padding: '9px 4px', textAlign: 'center' as const, textDecoration: 'none', color: 'white', minHeight: 74, cursor: 'pointer', fontFamily: 'inherit' }

export default function ActivityCards({ ownerId, visits, likesTotal }: { ownerId: string; visits: Visits; likesTotal: number | null }) {
  const [likes, setLikes] = useState<Likes | null>(null)
  const [messages, setMessages] = useState<number | null>(null)
  const [seenVisits, setSeenVisits] = useState(visits.total)
  const [seenLike, setSeenLike] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<'visitas' | 'curtidas' | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const visitKey = `meucraque:visitas-lidas:${ownerId}`
  const likeKey = `meucraque:curtidas-lidas:${ownerId}`

  useEffect(() => {
    function sync() {
      try { setSeenVisits(Number(localStorage.getItem(visitKey)) || 0); setSeenLike(localStorage.getItem(likeKey)) } catch { /* avisos continuam disponíveis nesta página */ }
    }
    const controller = new AbortController()
    sync()
    fetch('/api/atleta/curtidas', { signal: controller.signal, cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error(); return response.json() })
      .then(data => { if (!controller.signal.aborted) setLikes(data) })
      .catch(() => { if (!controller.signal.aborted) setError('Não foi possível carregar os detalhes das curtidas. Tente abrir o perfil novamente.') })
    Promise.all([
      fetch('/api/conversations', { signal: controller.signal, cache: 'no-store' }).then(async response => { if (!response.ok) throw new Error(); return response.json() }),
      fetch('/api/conexoes', { signal: controller.signal, cache: 'no-store' }).then(async response => { if (!response.ok) throw new Error(); return response.json() }),
    ]).then(([inbox, connections]) => { if (!controller.signal.aborted) setMessages(inbox.conversations.filter((item: { unread: boolean }) => item.unread).length + connections.pendentesRecebidas.length) }).catch(() => { /* link de mensagens permite repetir a consulta na caixa de entrada */ })
    window.addEventListener('meucraque:atividade-lida', sync)
    window.addEventListener('storage', sync)
    return () => { controller.abort(); window.removeEventListener('meucraque:atividade-lida', sync); window.removeEventListener('storage', sync) }
  }, [visitKey, likeKey])

  function show(kind: 'visitas' | 'curtidas') {
    setOpen(kind)
    if (kind === 'visitas') {
      setSeenVisits(visits.total)
      try { localStorage.setItem(visitKey, String(visits.total)) } catch { /* leitura vale nesta página */ }
    } else if (likes) {
      setSeenLike(likes.latestAt)
      try { localStorage.setItem(likeKey, likes.latestAt ?? '') } catch { /* leitura vale nesta página */ }
    }
    window.dispatchEvent(new Event('meucraque:atividade-lida'))
    dialog.current?.showModal()
  }

  function contents(value: string, label: string, sub: string, unread: boolean, color: string) {
    return <><span style={{ display: 'block', color, fontWeight: 900, fontSize: 17 }}>{value}{unread && <span aria-label="Novas atividades" style={{ fontSize: 10, marginLeft: 4 }}>●</span>}</span><span style={{ display: 'block', fontWeight: 700, fontSize: 9, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</span><span style={{ display: 'block', fontSize: 9, color: '#aebdb4', marginTop: 2 }}>{sub}</span></>
  }

  return <>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, marginBottom: 12 }}>
      <button type="button" onClick={() => show('visitas')} style={card}>{contents(visits.total.toLocaleString('pt-BR'), 'Visualizações', 'no perfil', visits.total > seenVisits, '#60a5fa')}</button>
      <button type="button" onClick={() => show('curtidas')} style={card}>{contents((likes?.total ?? likesTotal)?.toLocaleString('pt-BR') ?? '—', 'Curtidas', 'nas publicações', !!likes?.latestAt && likes.latestAt !== seenLike, '#b3f737')}</button>
      <Link href="/mensagens" style={card}>{contents(messages?.toLocaleString('pt-BR') ?? '→', 'Mensagem', 'Caixa de entrada', !!messages, '#b3f737')}</Link>
    </div>
    <dialog ref={dialog} aria-label={open === 'visitas' ? 'Visitas ao seu perfil' : 'Curtidas nas publicações'} onClose={() => setOpen(null)} onClick={event => { if (event.target === dialog.current) dialog.current.close() }} style={{ width: 'min(360px,calc(100vw - 32px))', maxHeight: '80dvh', padding: 20, border: '1px solid #385346', borderRadius: 18, background: 'var(--mc-surface)', color: 'white' }}>
      <button type="button" aria-label="Fechar atividades" onClick={() => dialog.current?.close()} style={{ float: 'right', minWidth: 44, minHeight: 44, color: 'white', background: 'transparent', border: '1px solid #405247', borderRadius: 10 }}>×</button>
      <h2 style={{ fontSize: 20 }}>{open === 'visitas' ? 'Visitas ao seu perfil' : 'Curtidas nas publicações'}</h2>
      {open === 'visitas' ? <><p>{visits.total} no total</p><p>{visits.semana} nos últimos 7 dias · {visits.mes} nos últimos 30 dias</p><p style={{ color: '#aebdb4' }}>O total permanece registrado depois que você lê o aviso.</p></> : <>
        <p>{likes?.total ?? likesTotal ?? '—'} curtidas no total</p>
        {error ? <p role="alert">{error}</p> : !likes ? <p>Carregando curtidas…</p> : likes.posts.length === 0 ? <p>Suas publicações ainda não receberam curtidas.</p> : <><p style={{ color: '#aebdb4' }}>Publicações nas 50 curtidas mais recentes:</p><ul style={{ paddingLeft: 20 }}>{likes.posts.map(post => <li key={post.id} style={{ marginBottom: 14, overflowWrap: 'anywhere' }}><p>{post.body.slice(0,180)}</p><span>{post.count} nessa seleção</span></li>)}</ul><Link href="/feed" style={{ color: 'var(--mc-accent)' }}>Ver publicações</Link></>}
      </>}
    </dialog>
  </>
}

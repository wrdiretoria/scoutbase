'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type Request = { id: string; requester_id: string; perfil: { nome: string | null; href: string | null } | null }

export default function ConnectionRequests() {
  const [requests, setRequests] = useState<Request[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/conexoes', { signal: controller.signal, cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error(); return response.json() })
      .then(data => { if (!controller.signal.aborted) setRequests(data.pendentesRecebidas ?? []) })
      .catch(() => { if (!controller.signal.aborted) setError('Não foi possível carregar os pedidos de conexão.') })
    return () => controller.abort()
  }, [attempt])

  async function respond(id: string, acao: 'aceitar' | 'recusar') {
    setBusy(id)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/conexoes/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Não foi possível responder ao pedido.')
      setRequests(previous => previous?.filter(request => request.id !== id) ?? [])
      setNotice(acao === 'aceitar' ? 'Conexão aceita. Vocês já podem conversar.' : 'Solicitação recusada.')
    } catch (error) { setError(error instanceof Error ? error.message : 'Falha de conexão. Tente novamente.') }
    finally { setBusy(null) }
  }

  return <section aria-label="Pedidos de conexão" style={{ marginBottom: 20 }}>
    <h2 style={{ fontSize: 18 }}>Pedidos de conexão{requests?.length ? ` (${requests.length})` : ''}</h2>
    {notice && <p role="status">{notice}</p>}
    {error && <div role="alert"><p>{error}</p><button type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }} style={{ minHeight: 44 }}>Tentar novamente</button></div>}
    {requests === null && !error && <p>Carregando pedidos…</p>}
    {requests?.length === 0 && <p style={{ color: '#aebdb4', fontSize: 13 }}>Nenhum pedido pendente.</p>}
    {requests?.map(request => <article key={request.id} style={{ border: '1px solid #385346', borderRadius: 14, padding: 14, marginBottom: 10 }}>
      {request.perfil?.href ? <Link href={request.perfil.href} style={{ color: 'white', fontWeight: 700 }}>{request.perfil.nome ?? 'Participante'}</Link> : <strong>{request.perfil?.nome ?? 'Participante'}</strong>}
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button type="button" disabled={busy !== null} onClick={() => void respond(request.id, 'aceitar')} className="mc-primary-action" style={{ minHeight: 44, flex: 1, borderRadius: 10 }}>Aceitar</button>
        <button type="button" disabled={busy !== null} onClick={() => void respond(request.id, 'recusar')} style={{ minHeight: 44, flex: 1, border: '1px solid #405247', borderRadius: 10, color: 'white', background: 'transparent' }}>Recusar</button>
      </div>
    </article>)}
  </section>
}

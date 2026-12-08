'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Status = 'checking' | 'none' | 'pending_out' | 'pending_in' | 'accepted' | 'declined'

type ConexaoResumo = { id: string; requester_id: string; addressee_id: string }
type ConexoesResposta = {
  aceitas: ConexaoResumo[]
  pendentesRecebidas: ConexaoResumo[]
  pendentesEnviadas: ConexaoResumo[]
  recusadas?: ConexaoResumo[]
}

function encontrarStatus(data: ConexoesResposta, subjectId: string): Status {
  if (data.aceitas.some(c => c.requester_id === subjectId || c.addressee_id === subjectId)) return 'accepted'
  if (data.pendentesEnviadas.some(c => c.addressee_id === subjectId)) return 'pending_out'
  if (data.pendentesRecebidas.some(c => c.requester_id === subjectId)) return 'pending_in'
  if (data.recusadas?.some(c => c.requester_id === subjectId || c.addressee_id === subjectId)) return 'declined'
  return 'none'
}

const LABEL: Record<Status, string> = {
  checking:     'Conectar',
  none:         'Conectar',
  pending_out:  'Solicitação enviada',
  pending_in:   'Solicitação pendente',
  accepted:     'Conectado ✓',
  declined: 'Solicitação recusada',
}

export default function ConectarButton({ subjectId }: { subjectId: string }) {
  const router = useRouter()
  const [status, setStatus]   = useState<Status>('checking')
  const [anon, setAnon]       = useState(false)
  const [sending, setSending] = useState(false)
  const [erro, setErro]       = useState<string | null>(null)
  const [receivedId, setReceivedId] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true
    fetch('/api/conexoes')
      .then(async res => {
        if (!ativo) return
        if (res.status === 401) { setAnon(true); setStatus('none'); return }
        const data = await res.json() as ConexoesResposta
        if (!res.ok) throw new Error('Não foi possível carregar as conexões.')
        setReceivedId(data.pendentesRecebidas.find(c => c.requester_id === subjectId)?.id ?? null)
        setStatus(encontrarStatus(data, subjectId))
      })
      .catch(() => { if (ativo) setStatus('none') })
    return () => { ativo = false }
  }, [subjectId])

  async function respond(acao: 'aceitar' | 'recusar') {
    if (!receivedId || sending) return
    setSending(true)
    setErro(null)
    try {
      const res = await fetch(`/api/conexoes/${receivedId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Não foi possível responder à conexão.')
      setStatus(acao === 'aceitar' ? 'accepted' : 'declined')
      setReceivedId(null)
      router.refresh()
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Falha de conexão. Tente novamente.')
    } finally { setSending(false) }
  }

  async function handleClick() {
    if (status !== 'none' || sending) return
    if (anon) { router.push('/login'); return }

    setSending(true)
    setErro(null)
    try {
      const res = await fetch('/api/conexoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresseeId: subjectId }),
      })
      if (res.status === 401) { router.push('/login'); return }
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string }
        setErro(body.error ?? 'Não foi possível enviar a solicitação.')
        // Ressincroniza — pode já existir uma conexão que não víamos ainda
        const check = await fetch('/api/conexoes')
        if (check.ok) setStatus(encontrarStatus(await check.json() as ConexoesResposta, subjectId))
        return
      }
      setStatus('pending_out')
    } catch {
      setErro('Erro de conexão. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  const habilitado = status === 'none' && !sending

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {status === 'pending_in' ? <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button type="button" disabled={sending} className="mc-primary-action" style={{ minHeight: 44, flex: 1, borderRadius: 12 }} onClick={() => void respond('aceitar')}>{sending ? 'Salvando…' : 'Aceitar conexão'}</button>
        <button type="button" disabled={sending} style={{ minHeight: 44, flex: 1, border: '1px solid #405247', borderRadius: 12, background: 'transparent', color: 'white' }} onClick={() => void respond('recusar')}>Recusar conexão</button>
      </div> :
      <button
        onClick={handleClick}
        disabled={!habilitado}
        style={{
          flex: 1, width: '100%', padding: '13px', borderRadius: '12px', border: 'none',
          background: habilitado
            ? 'linear-gradient(160deg,#166534 0%,#b3f737 100%)'
            : 'rgba(255,255,255,0.06)',
          color: habilitado ? 'white' : 'rgba(255,255,255,0.4)',
          fontWeight: 800, fontSize: '13px',
          cursor: habilitado ? 'pointer' : 'default',
          fontFamily: 'system-ui, sans-serif',
          boxShadow: habilitado ? '0 4px 18px rgba(34,197,94,0.28)' : 'none',
          transition: 'filter .15s, transform .1s',
        }}
      >
        {sending ? 'Enviando…' : LABEL[status]}
      </button>
      }
      {erro && (
        <p style={{
          margin: 0, fontSize: '11px', color: '#f87171', padding: '6px 10px',
          borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
        }}>
          {erro}
        </p>
      )}
    </div>
  )
}

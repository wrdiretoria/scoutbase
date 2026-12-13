'use client'

import { useState } from 'react'

const roles = [
  ['atleta', 'Atleta'],
  ['responsavel', 'Responsável'],
  ['treinador', 'Treinador'],
  ['scout', 'Scout'],
  ['clube', 'Clube'],
  ['escolinha', 'Escolinha'],
  ['outro', 'Outro'],
] as const

export default function SuggestionBox() {
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState('atleta')
  const [city, setCity] = useState('')
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state === 'sending') return
    setState('sending')
    setError('')
    try {
      const response = await fetch('/api/sugestoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, city, message }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || 'Não foi possível enviar agora.')
      setState('sent')
      setMessage('')
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'Não foi possível enviar agora.')
    }
  }

  return (
    <section aria-label="Sugestões de melhoria" style={{ margin: '20px 4px', color: '#6d8094', fontSize: 12 }}>
      <strong style={{ color: 'var(--mc-text, #fff)', fontSize: 13 }}>O que falta no MeuCraque?</strong>{' '}
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        style={{ border: 0, background: 'none', color: 'var(--mc-accent, #b3f737)', font: 'inherit', fontWeight: 800, cursor: 'pointer', padding: 0 }}
      >
        Sugerir melhoria
      </button>
      {open && (
        <form onSubmit={submit} style={{ display: 'grid', gap: 10, marginTop: 12, maxWidth: 420 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            Sou
            <select value={role} onChange={event => setRole(event.target.value)} style={{ minHeight: 40, borderRadius: 10, padding: '0 10px' }}>
              {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Cidade/UF (opcional)
            <input value={city} maxLength={80} onChange={event => setCity(event.target.value)} placeholder="Ex.: Recife/PE" style={{ minHeight: 40, borderRadius: 10, padding: '0 10px' }} />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Sua sugestão
            <textarea
              value={message}
              required
              minLength={8}
              maxLength={1000}
              rows={4}
              onChange={event => setMessage(event.target.value)}
              placeholder="Conte o que ajudaria você no MeuCraque. Não coloque telefone, CPF ou dados de criança."
              style={{ borderRadius: 10, padding: 10, font: 'inherit' }}
            />
          </label>
          <button type="submit" disabled={state === 'sending'} style={{ minHeight: 42, border: 0, borderRadius: 10, background: 'var(--mc-accent, #b3f737)', color: '#081008', font: 'inherit', fontWeight: 900, cursor: 'pointer' }}>
            {state === 'sending' ? 'Enviando…' : 'Enviar sugestão'}
          </button>
          {state === 'sent' && <p role="status" style={{ margin: 0 }}>Recebido. Obrigado! Lemos as sugestões toda semana.</p>}
          {state === 'error' && <p role="alert" style={{ margin: 0 }}>{error}</p>}
        </form>
      )}
    </section>
  )
}

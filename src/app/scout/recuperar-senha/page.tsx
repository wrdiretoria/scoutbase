'use client'
import { useState, type FormEvent } from 'react'
import Link from 'next/link'

export default function ScoutRecoveryPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/scout/recuperar-senha', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível enviar o link.')
      setSent(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Confira sua conexão e tente novamente.') }
    finally { setBusy(false) }
  }
  return <main style={{ minHeight: '100dvh', padding: 24, background: 'var(--mc-canvas)', color: 'white', display: 'grid', placeItems: 'center' }}>
    <section style={{ width: '100%', maxWidth: 360 }}>
      <Link href="/" style={{ color: 'var(--mc-accent)', fontWeight: 800 }}>⚽ MEUCRAQUE.com</Link>
      <h1>Recuperar acesso de scout</h1>
      {sent ? <p role="status">Se o e-mail corresponder a uma conta de scout, você receberá um link para criar uma nova senha. Confira também a pasta de spam.</p> : <form onSubmit={submit} style={{ display: 'grid', gap: 16 }}>
        <label htmlFor="scout-recovery-email">E-mail da sua conta</label>
        <input id="scout-recovery-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: 14, borderRadius: 12, border: '1px solid #385346', background: 'var(--mc-surface)', color: 'white', fontSize: 16 }} />
        <button disabled={busy} className="mc-primary-action" style={{ minHeight: 48, borderRadius: 12 }}>{busy ? 'Enviando…' : 'Enviar link de recuperação'}</button>
      </form>}
      {error && <p role="alert">{error}</p>}
      <p><Link href="/scout/entrar" style={{ color: 'var(--mc-accent)' }}>Voltar para o login</Link></p>
    </section>
  </main>
}

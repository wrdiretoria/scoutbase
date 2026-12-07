'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

type Area = 'atleta' | 'treinador' | 'clube'

function storyReturn() {
  const story = new URLSearchParams(window.location.search).get('story')
  return story && /^(?:signup|curriculum)-[0-9a-f-]{36}$/i.test(story) ? `/?story=${encodeURIComponent(story)}` : null
}

function accountHome(tipo: unknown) {
  if (tipo === 'clube') return '/clube/perfil'
  if (tipo === 'treinador' || tipo === 'escola') return '/treinador/dashboard'
  if (tipo === 'scout') return '/scout/dashboard'
  return '/atleta/perfil'
}

export default function LoginPage() {
  const router = useRouter()
  const [area, setArea] = useState<Area>('atleta')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)

  // Se já tem sessão ativa, redireciona
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('area') === 'clube') setArea('clube')
    const supabase = createClient()
    // Timeout de segurança: se getSession travar (ex: Safari ITP), libera o form em 3s
    const timeout = setTimeout(() => setChecking(false), 3000)
    supabase.auth.getSession().then(({ data: { session } }) => {
      clearTimeout(timeout)
      if (session) {
        const tipo = (session.user.user_metadata as { tipo?: string })?.tipo ?? ''
        router.replace(storyReturn() ?? accountHome(tipo))
      } else {
        setChecking(false)
      }
    }).catch(() => { clearTimeout(timeout); setChecking(false) })
  }, [router])

  // Ao trocar área, limpa os campos
  function handleArea(a: Area) {
    setArea(a)
    setIdentifier('')
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
    if (area === 'clube') {
      try {
        const { data, error } = await createClient().auth.signInWithPassword({ email: identifier.trim(), password })
        if (error || !data.user) throw new Error('E-mail ou senha incorretos.')
        window.location.replace(storyReturn() ?? accountHome(data.user.user_metadata?.tipo))
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Não foi possível entrar.')
        setLoading(false)
      }
      return
    }

    if (area === 'atleta') {
      const raw = identifier.trim()
      const isEmail = raw.includes('@')

      if (isEmail) {
        const supabase = createClient()
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({ email: raw, password })
        if (signInErr || !data.user) {
          setError('Email ou senha incorretos.')
          setLoading(false)
          return
        }
        router.push(storyReturn() ?? accountHome(data.user.user_metadata?.tipo))
        return
      }

      const digitos = raw.toUpperCase().replace(/\D/g, '').padStart(5, '0')
      const athleteId = `MC-${digitos}`
      const res = await fetch('/api/auth/signin-por-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athleteId, password }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string }
        setError(body.error === 'Credenciais incorretas.' ? 'Senha incorreta.' : 'ID não encontrado. Verifique e tente novamente.')
        setLoading(false)
        return
      }
      router.push(storyReturn() ?? '/atleta/perfil')
      return
    }

    // Treinador — login por ID (TR-XXXXX) ou email
    const raw = identifier.trim()
    const isId = !raw.includes('@')

    if (isId) {
      const digitos = raw.toUpperCase().replace(/\D/g, '').padStart(5, '0')
      const athleteId = `TR-${digitos}`
      const res = await fetch('/api/auth/signin-por-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athleteId, password }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string }
        setError(body.error === 'Credenciais incorretas.' ? 'Senha incorreta.' : 'ID não encontrado. Verifique e tente novamente.')
        setLoading(false)
        return
      }
      router.push(storyReturn() ?? '/treinador/dashboard')
      return
    }

    const supabase = createClient()
    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: raw,
      password,
    })
    if (signInErr || !data.user) {
      setError('Email ou senha incorretos.')
      setLoading(false)
      return
    }
    const tipo = (data.user.user_metadata as { tipo?: string })?.tipo ?? ''
    router.push(storyReturn() ?? accountHome(tipo))
    } catch {
      setError('Não foi possível entrar. Confira sua conexão e tente novamente.')
      setLoading(false)
    }
  }

  if (checking) return (
    <main className="mc-screen" style={{
      background: 'var(--mc-canvas)', minHeight: '100dvh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'inherit',
    }}>
      <div style={{ textAlign: 'center' }}>
        <Link href="/" aria-label="MeuCraque, início" style={{ fontSize: '18px', fontWeight: 800, color: 'white', marginBottom: '32px' }} className="inline-block no-underline text-inherit">
          ⚽ <span style={{ color: 'var(--mc-accent)' }}>MEUCRAQUE</span><span style={{ color: 'white' }}>.com</span>
        </Link>
        <div style={{
          width: '36px', height: '36px', margin: '0 auto',
          border: '3px solid rgba(0,255,136,0.15)',
          borderTopColor: 'var(--mc-accent)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </main>
  )

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '14px 16px', borderRadius: '12px', boxSizing: 'border-box',
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
    color: 'white', fontSize: '16px', fontFamily: 'inherit',
    transition: 'border-color .2s, box-shadow .2s',
  }

  return (
    <main className="mc-screen" style={{
      background: 'var(--mc-canvas)', minHeight: '100dvh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
      paddingTop: 'max(24px, env(safe-area-inset-top))',
      paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      fontFamily: 'inherit',
    }}>
      <style>{`
        .mc-screen input:focus { border-color:var(--mc-accent); }
        button:active { transform:scale(.97); opacity:.88; transition:transform .08s,opacity .08s; }
      `}</style>

      <div style={{ width: '100%', maxWidth: '420px', padding: 'clamp(14px, 5vw, 28px)', background: 'var(--mc-surface)', border: '1px solid var(--mc-line)', borderRadius: 20 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <Link href="/" style={{ fontSize: '20px', fontWeight: 800, color: 'white', textDecoration: 'none' }}>
            ⚽ <span style={{ color: 'var(--mc-accent)' }}>MEUCRAQUE</span><span style={{ color: 'white' }}>.com</span>
          </Link>
        </div>

        {/* Acessos por tipo de conta */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', background: 'rgba(255,255,255,0.05)',
          borderRadius: '12px', padding: '4px', marginBottom: '28px',
          border: '1px solid rgba(255,255,255,0.08)',
        }}>
          {(['atleta', 'treinador', 'clube'] as Area[]).map(a => (
            <button
              key={a}
              type="button" aria-pressed={area === a}
              onClick={() => handleArea(a)}
              style={{
                minHeight: 44, padding: '8px 2px', borderRadius: '9px', border: 'none',
                cursor: 'pointer', fontFamily: 'inherit',
                fontSize: '12px', fontWeight: 700,
                background: area === a ? '#304332' : 'transparent',
                color: area === a ? 'var(--mc-text)' : 'var(--mc-muted)',
                transition: 'all .2s',
              }}
            >
              {a === 'atleta' ? '⚡ Atleta' : a === 'treinador' ? '👨‍🏫 Treinador' : '🏟️ Instituição'}
            </button>
          ))}
          <Link href="/scout/entrar" style={{
            display: 'grid', placeItems: 'center', minHeight: 44, padding: '8px 2px',
            borderRadius: '9px', fontSize: '12px', fontWeight: 700,
            color: 'var(--mc-muted)', textDecoration: 'none', textAlign: 'center',
          }}>
            <span><span aria-hidden="true">🔍 </span>Scout</span>
          </Link>
        </div>

        {/* Título */}
        <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(24px, 7vw, 32px)', fontWeight: 900, color: 'white', letterSpacing: '-0.02em' }}>
          Bem-vindo de volta
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: '14px', color: 'var(--mc-muted)' }}>
          {area === 'clube' ? 'Entre com o e-mail e a senha da instituição.' : 'Entre com seu ID ou email e senha.'}
        </p>

        {/* Formulário */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

          <div>
            <label htmlFor="login-identificador" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--mc-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
              {area === 'clube' ? 'E-mail' : 'ID ou e-mail'}
            </label>
            <input
              key={area}
              id="login-identificador" autoComplete="username"
              type={area === 'clube' ? 'email' : 'text'}
              required
              autoFocus
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder={area === 'clube' ? 'instituicao@exemplo.com' : area === 'atleta' ? 'ID (ex: 16138) ou email' : 'ID (ex: 01) ou email'}
              style={{
                ...inputStyle,
                ...(area === 'atleta' ? { textTransform: 'uppercase', letterSpacing: '0.06em' } : {}),
              }}
            />
            {area === 'atleta' && (
              <p style={{ margin: '6px 0 0', fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>
                <Link href="/atleta/recuperar-id" style={{ color: 'var(--mc-muted)', textDecoration: 'none' }}>
                  Esqueceu o ID?
                </Link>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-senha" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--mc-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Senha
            </label>
            <input
              id="login-senha" autoComplete="current-password" type="password" required value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Sua senha" style={inputStyle}
            />
            <p style={{ margin: '6px 0 0', fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>
              <Link
                href={area === 'clube' ? '/clube/recuperar-senha' : area === 'atleta' ? '/atleta/recuperar-senha' : '/treinador/recuperar-senha'}
                style={{ color: 'var(--mc-muted)', textDecoration: 'none' }}
              >
                Esqueceu a senha?
              </Link>
            </p>
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: '10px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
              fontSize: '13px', color: '#f87171',
            }}>
              {error}
            </div>
          )}

          <button
            type="submit" className="mc-primary-action" disabled={loading}
            style={{
              marginTop: '4px', padding: '16px', borderRadius: '14px', border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              
              fontSize: '16px', opacity: loading ? 0.6 : 1,
              minHeight: '52px',
              transition: 'opacity .15s',
            }}
          >
            {loading ? 'Entrando…' : 'Entrar →'}
          </button>
        </form>

        {/* Divisor */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '24px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
          <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.2)', fontWeight: 600 }}>NÃO TEM CONTA?</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        </div>

        {/* Criar conta */}
        <Link
          href={area === 'clube' ? '/clube/cadastro' : area === 'atleta' ? '/atleta/cadastro' : '/treinador/cadastro'}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '15px', borderRadius: '14px',
            border: '1.5px solid rgba(255,255,255,0.12)',
            background: 'rgba(255,255,255,0.03)',
            color: 'rgba(255,255,255,0.7)', fontSize: '15px', fontWeight: 700,
            textDecoration: 'none', textAlign: 'center',
            transition: 'border-color .2s, background .2s',
          }}
        >
          Criar conta {area === 'clube' ? 'institucional' : area === 'atleta' ? 'de atleta' : 'de treinador'} →
        </Link>

      </div>
    </main>
  )
}

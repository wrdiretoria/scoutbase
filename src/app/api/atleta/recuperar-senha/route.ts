import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import { checkRateLimit } from '@/lib/rate-limit'
import { SERVER_BASE_URL } from '@/lib/base-url'

export async function POST(req: NextRequest) {
  let stage = 'request'
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    if (!await checkRateLimit(`recovery:ip:${ip}`, 5)) return NextResponse.json({ error: 'Muitas tentativas. Tente novamente mais tarde.' }, { status: 429 })
    const body = await req.json()
    // A senha nunca é alterada por esta rota. É necessário validar um link recebido por e-mail.
    if (body.novaSenha !== undefined) return NextResponse.json({ error: 'Solicite um link de recuperação para criar sua nova senha.' }, { status: 400 })
    if (typeof body.athleteId !== 'string') return NextResponse.json({ error: 'Informe seu ID.' }, { status: 400 })
    const raw = body.athleteId.trim().toUpperCase()
    if (!/^(?:(?:MC|TR)-)?\d{1,5}$/.test(raw)) return NextResponse.json({ error: 'ID inválido.' }, { status: 400 })
    const id = `${raw.startsWith('TR-') ? 'TR' : 'MC'}-${raw.replace(/\D/g, '').padStart(5, '0')}`
    if (!await checkRateLimit(`recovery:id:${id}`, 3)) return NextResponse.json({ error: 'Aguarde antes de solicitar outro link.' }, { status: 429 })
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return NextResponse.json({ error: 'O envio de recuperação está temporariamente indisponível. Tente novamente mais tarde.' }, { status: 503 })
    stage = 'profile'
    const admin = createAdminClient()
    const { data: profile, error } = await admin.from('profiles').select('id,email,recovery_email').eq('athlete_id', id).maybeSingle()
    if (error) throw error
    const generic = () => NextResponse.json({ ok: true })
    if (!profile) return generic()
    stage = 'auth'
    const { data: auth, error: authError } = await admin.auth.admin.getUserById(profile.id)
    if (authError) throw authError
    const email = auth.user?.email
    const destination = profile.recovery_email || email
    if (!email || !destination || /@meucraque\.app$/i.test(destination)) return generic()
    // O endereço enviado pelo visitante nunca é usado como destinatário.
    if (typeof body.recoveryEmail === 'string' && body.recoveryEmail.trim().toLowerCase() !== destination.toLowerCase()) return generic()
    stage = 'link'
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'recovery', email })
    if (linkError || !link.properties?.hashed_token) throw new Error('Recovery link unavailable')
    const recoveryUrl = new URL('/atleta/nova-senha', SERVER_BASE_URL)
    recoveryUrl.hash = new URLSearchParams({ token_hash: link.properties.hashed_token }).toString()
    stage = 'delivery'
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: destination, subject: 'Recupere seu acesso ao MeuCraque', html: `<p>Você solicitou a recuperação do acesso ao MeuCraque.</p><p><a href="${recoveryUrl.href}">Criar uma nova senha</a></p><p>Este link expira e só pode ser usado uma vez. Se não solicitou, ignore este e-mail.</p>` }),
    })
    if (!sent.ok) {
      const failure = await sent.json().catch(() => ({})) as { message?: string }
      // Log categories only: provider messages can contain recipient addresses.
      const reason = /testing emails|verify a domain|domain.*not verified/i.test(failure.message ?? '')
        ? 'sender_domain_not_verified' : sent.status === 429 ? 'provider_rate_limit' : 'provider_rejected'
      console.error('[recovery] delivery failed', { status: sent.status, reason })
      throw new Error('Email delivery failed')
    }
    return generic()
  } catch {
    console.error('[recovery] request failed', { stage })
    return NextResponse.json({ error: 'Não foi possível enviar o link de recuperação. Tente novamente.' }, { status: 503 })
  }
}


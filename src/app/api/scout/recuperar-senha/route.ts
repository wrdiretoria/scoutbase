import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase'
import { checkRateLimit } from '@/lib/rate-limit'
import { SERVER_BASE_URL } from '@/lib/base-url'
import { findAuthUserByEmail } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 })
    }
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const key = createHash('sha256').update(email).digest('hex')
    if (!await checkRateLimit(`scout-recovery:ip:${ip}`, 5) || !await checkRateLimit(`scout-recovery:email:${key}`, 3)) {
      return NextResponse.json({ error: 'Aguarde antes de solicitar outro link.' }, { status: 429 })
    }
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Delivery unavailable')
    const admin = createAdminClient()
    const generic = () => NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    const user = await findAuthUserByEmail(admin, email)
    if (!user || user.user_metadata?.tipo !== 'scout' || !user.email || user.email.toLowerCase() !== email) return generic()
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'recovery', email: user.email })
    if (linkError || !link.properties?.hashed_token) throw new Error('Recovery unavailable')
    const base = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}` : SERVER_BASE_URL
    const url = new URL('/scout/nova-senha', base)
    url.hash = new URLSearchParams({ token_hash: link.properties.hashed_token }).toString()
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: user.email, subject: 'Recupere seu acesso ao MeuCraque', html: `<p>Você solicitou a recuperação da sua conta de scout no MeuCraque.</p><p><a href="${url.href}">Criar uma nova senha</a></p><p>O link expira e só pode ser usado uma vez. Se não solicitou, ignore este e-mail.</p>` }),
    })
    if (!sent.ok) throw new Error('Delivery failed')
    return generic()
  } catch {
    console.error('[scout-recovery] request failed')
    return NextResponse.json({ error: 'Não foi possível enviar o link. Tente novamente mais tarde.' }, { status: 503 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

  const formData = await req.formData()
  const file  = formData.get('file')  as File | null
  const rawSlot = formData.get('slot')
  const slot = typeof rawSlot === 'string' && /^[0-4]$/.test(rawSlot) ? Number(rawSlot) : -1

  if (!file)                        return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 })
  if (![0, 1, 2, 3, 4].includes(slot))    return NextResponse.json({ error: 'Slot inválido.' },          { status: 400 })

  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: 'Arquivo muito grande. Máximo 8 MB.' }, { status: 400 })

  const bytes  = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  // Valida magic bytes — file.type vem do cliente e pode ser mentiroso
  const magic = buffer.subarray(0, 12)
  const isJpeg = magic[0] === 0xFF && magic[1] === 0xD8 && magic[2] === 0xFF
  const isPng  = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4E && magic[3] === 0x47
  const isWebp = magic[0] === 0x52 && magic[1] === 0x49 && magic[2] === 0x46 && magic[3] === 0x46
                && magic[8] === 0x57 && magic[9] === 0x45 && magic[10] === 0x42 && magic[11] === 0x50
  const isGif  = magic[0] === 0x47 && magic[1] === 0x49 && magic[2] === 0x46

  if (!isJpeg && !isPng && !isWebp && !isGif) {
    return NextResponse.json({ error: 'Formato inválido. Envie JPEG, PNG, WebP ou GIF.' }, { status: 400 })
  }

  const contentType = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/gif'
  const ext         = isJpeg ? 'jpg'        : isPng ? 'png'        : isWebp ? 'webp'        : 'gif'

  const admin = createAdminClient()
  const path  = `galeria/${user.id}/${slot}.${ext}`

  const { error: upErr } = await admin.storage
    .from('avatars')
    .upload(path, buffer, { contentType, upsert: true })

  if (upErr) {
    console.error('[upload-galeria] storage error:', upErr.message)
    return NextResponse.json({ error: 'Erro ao salvar imagem.' }, { status: 500 })
  }

  const { data: { publicUrl } } = admin.storage.from('avatars').getPublicUrl(path)
  const urlComCache = `${publicUrl}?t=${Date.now()}`

  // Lê fotos atuais e atualiza o slot
  const { data: profile, error: readError } = await admin
    .from('profiles')
    .select('fotos')
    .eq('id', user.id)
    .single()

  if (readError || !profile) return NextResponse.json({ error: 'Não foi possível consultar suas fotos. Tente novamente.' }, { status: 503 })

  const fotosAtual: (string | null)[] = Array.isArray((profile as { fotos?: unknown })?.fotos)
    ? ((profile as { fotos: (string | null)[] }).fotos)
    : [null, null, null, null, null]

  const novas: (string | null)[] = [0,1,2,3,4].map(i => fotosAtual[i] ?? null)
  novas[slot] = urlComCache

  const { data: saved, error: saveError } = await admin.from('profiles').update({ fotos: novas }).eq('id', user.id).select('id').maybeSingle()
  if (saveError || !saved) return NextResponse.json({ error: 'A imagem foi enviada, mas não foi possível adicioná-la ao perfil. Tente novamente.' }, { status: 503 })

  try {
    const { error: activityError } = await admin.from('feed_posts').insert({ author_id: user.id, author_type: 'atleta', type: 'update', body: 'Adicionou uma nova foto ao perfil.' })
    if (activityError) console.error('[upload-galeria] activity', activityError.code)
  } catch { /* Status não pode derrubar o envio da foto. */ }

  return NextResponse.json({ ok: true, url: urlComCache })
}

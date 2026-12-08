'use client'

import VisitNotifications from '../../feed/VisitNotifications'
import ActivityCards from './ActivityCards'
import { highlightSkills } from '@/lib/highlight-skills'

import { useEffect, useState, Suspense, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import AthletePortrait from '@/components/AthletePortrait'
import AtletaBottomNav from '@/components/AtletaBottomNav'
import {
  VARIANTES, BLOCO_PERFIL as Q_BPERF,
  type VarianteKey, type QuestionDef,
} from '@/lib/questionnaire'
import { generateStoryCard, storyParaArquivo, compartilharStory, podeCompartilharArquivo } from '@/lib/storyCard'
import {
  atributosDaAvaliacao, notaDaAvaliacao, ovrDasAvaliacoes, perfilCompleto,
  COLUNAS_NOTA, type AvaliacaoNota,
} from '@/lib/escala'
import { posAbrev, getInitials, calcularCategoria, calcularIdade } from '@/lib/cardUtils'
import { erroDataNascimento } from '@/lib/categoria'

// ─────────────────────────────────────────────────────────────────────────────

async function compressImage(file: File, maxPx = 900, quality = 0.82): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const ratio = Math.min(maxPx / img.width, maxPx / img.height, 1)
      const w = Math.round(img.width * ratio)
      const h = Math.round(img.height * ratio)
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob(blob => resolve(blob ?? file), 'image/jpeg', quality)
    }
    img.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(file) }
    img.src = objectUrl
  })
}

// calcularCategoria, getInitials, posAbrev, calcularIdade → importados de @/lib/cardUtils


function notaColor(n: number): string {
  if (n >= 80) return '#b3f737'
  if (n >= 60) return '#b3f737'
  if (n >= 40) return '#eab308'
  if (n >= 20) return '#f59e0b'
  return '#ef4444'
}

function formatarData(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

// ── Attribute Bar (read-only, animated) ───────────────────────────────────────

function AtributoBar({ icon, label, value }: { icon: string; label: string; value: number }) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 500)
    return () => clearTimeout(t)
  }, [value])
  const cor = notaColor(value)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '14px', lineHeight: 1 }}>{icon}</span>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            {label}
          </span>
        </div>
        <span style={{ fontSize: '17px', fontWeight: 900, color: cor, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 12px ${cor}66` }}>
          {value}
        </span>
      </div>
      <div style={{ height: '5px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: '3px',
          background: `linear-gradient(90deg,${cor}99,${cor})`,
          width: `${width}%`,
          transition: 'width 1s cubic-bezier(.22,1,.36,1)',
          boxShadow: `0 0 8px ${cor}55`,
        }} />
      </div>
    </div>
  )
}

// ── Types ─────────────────────────────────────────────────────────────────────

type AtletaMeta = { nome: string; posicao: string; cidade: string; bairro?: string; pais: string; tipo: string }

type Curriculo = {
  bio: string; altura: string; peso: string; peDominante: string; clubeAtual: string
  telefone: string; publicarTelefone: boolean; instagramContato: string; clubesAnteriores: string; campeonatos: string; titulos: string
  premiacoes: string
}

type Avaliacao = {
  velocidade:    number   // 1-10 legado
  visao_jogo:    number   // 1-10 legado
  forca:         number   // 1-10 legado
  finalizacao:   number   // 1-10 legado
  posicionamento: number  // 1-10 legado
  tecnica:       number   // 1-10 legado
  scout_score:   number   // 0-100
  observacao:    string | null
  created_at:    string
  professor_id:  string
  // Novo: 20 respostas JSON + variante (pode ser null em avaliações antigas)
  respostas:     (Record<string, number> & { variante?: string }) | null
  variante?: string | null
}

// ── Highlights ────────────────────────────────────────────────────────────────

type Plataforma = 'youtube' | 'tiktok' | 'instagram' | 'vimeo'

type Highlight = {
  id:            string
  url:           string
  plataforma:    Plataforma
  titulo:        string | null
  thumbnail_url: string | null
  video_id:      string
  created_at:    string
}

type ParsedVideo = { plataforma: Plataforma; videoId: string; thumbnail: string }

function parseVideoUrl(raw: string): ParsedVideo | null {
  const url = raw.trim()
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if (yt) return { plataforma: 'youtube', videoId: yt[1], thumbnail: `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg` }
  const vi = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vi) return { plataforma: 'vimeo', videoId: vi[1], thumbnail: '' }
  const tt = url.match(/tiktok\.com\/@[\w.]+\/video\/(\d+)/)
  if (tt) return { plataforma: 'tiktok', videoId: tt[1], thumbnail: '' }
  const ig = url.match(/instagram\.com\/(?:reel|p|tv)\/([a-zA-Z0-9_-]+)/)
  if (ig) return { plataforma: 'instagram', videoId: ig[1], thumbnail: '' }
  return null
}

function getEmbedUrl(plataforma: Plataforma, videoId: string): string {
  switch (plataforma) {
    case 'youtube':   return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`
    case 'vimeo':     return `https://player.vimeo.com/video/${videoId}?autoplay=1`
    case 'tiktok':    return `https://www.tiktok.com/embed/v2/${videoId}`
    case 'instagram': return `https://www.instagram.com/p/${videoId}/embed/`
  }
}

function getPlatformInfo(p: Plataforma): { label: string; bg: string } {
  return {
    youtube:   { label: 'YouTube',   bg: '#FF0000' },
    tiktok:    { label: 'TikTok',    bg: '#010101' },
    instagram: { label: 'Instagram', bg: '#E1306C' },
    vim:'1px solid rgba(255,255,255,0.15)', borderRadius:'10px', padding:'10px 14px', color: editPosicao ? 'white' : 'rgba(255,255,255,0.35)', fontSize:'14px', outline:'none' }}
                  >
                    <option value="">Selecionar posição</option>
                    {['Goleiro','Lateral Direito','Lateral Esquerdo','Zagueiro','Volante','Meia','Meia-Atacante','Ponta Direita','Ponta Esquerda','Atacante','Centro-Avante'].map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                {/* Cidade */}
                <div style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
                  <label style={{ fontSize:'10px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>Cidade</label>
                  <input
                    value={editCidade} onChange={e => setEditCidade(e.target.value)}
                    placeholder="Ex: São Paulo"
                    style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:'10px', padding:'10px 14px', color:'white', fontSize:'14px', outline:'none' }}
                  />
                </div>
                {/* Bairro (opcional) — ranking por bairro */}
                <div style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
                  <label style={{ fontSize:'10px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>Bairro <span style={{ opacity:0.6, fontWeight:400, textTransform:'none' }}>(opcional)</span></label>
                  <input
                    value={editBairro} onChange={e => setEditBairro(e.target.value)}
                    maxLength={60} placeholder="Ex: Jacarepaguá"
                    style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:'10px', padding:'10px 14px', color:'white', fontSize:'14px', outline:'none' }}
                  />
                </div>
                {/* País */}
                <div style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
                  <label style={{ fontSize:'10px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>País</label>
                  <input
                    value={editPais} onChange={e => setEditPais(e.target.value)}
                    placeholder="Ex: Brasil"
                    style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:'10px', padding:'10px 14px', color:'white', fontSize:'14px', outline:'none' }}
                  />
                </div>
                {/* Data de nascimento — preenchível quando ausente ou inválida (define a categoria) */}
                <div style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
                  <label style={{ fontSize:'10px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>Data de nascimento</label>
                  {dataNasc && categoria ? (
                    <p style={{ margin:0, fontSize:'13px', color:'rgba(255,255,255,0.6)', lineHeight:1.5 }}>
                      {dataNasc.slice(8, 10)}/{dataNasc.slice(5, 7)}/{dataNasc.slice(0, 4)} · {categoria}
                      <span style={{ display:'block', fontSize:'11px', color:'rgba(255,255,255,0.3)' }}>
                        Para corrigir, fale com o suporte.
                      </span>
                    </p>
                  ) : (
                    <>
                      <input
                        type="date" value={editDataNasc} onChange={e => setEditDataNasc(e.target.value)}
                        min="1900-01-01" max={new Date().toISOString().slice(0, 10)}
                        style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(250,204,21,0.45)', borderRadius:'10px', padding:'10px 14px', color:'white', fontSize:'14px', outline:'none', colorScheme:'dark' }}
                      />
                      <span style={{ fontSize:'11px', color:'rgba(250,204,21,0.75)' }}>
                        Sem ela você não aparece nos filtros de categoria do ranking.
                      </span>
                    </>
                  )}
                </div>
                {erroId && (
                  <p style={{ margin:0, fontSize:'12px', color:'#f87171' }}>{erroId}</p>
                )}
                {/* Ações */}
                <div style={{ display:'flex', gap:'8px', marginTop:'2px' }}>
                  <button type="submit" disabled={savingId}
                    style={{ flex:1, padding:'11px', borderRadius:'10px', cursor:'pointer', fontWeight:800, fontSize:'13px',
                      background: savedId ? 'rgba(34,197,94,0.2)' : '#b3f737',
                      color: savedId ? '#b3f737' : 'black',
                      border: savedId ? '1px solid rgba(34,197,94,0.4)' : 'none',
                    }}>
                    {savedId ? '✓ Salvo!' : savingId ? 'Salvando…' : 'Salvar'}
                  </button>
                  <button type="button" onClick={() => setEditingId(false)}
                    style={{ padding:'11px 16px', borderRadius:'10px', border:'1px solid rgba(255,255,255,0.12)', background:'transparent', color:'rgba(255,255,255,0.5)', cursor:'pointer', fontSize:'13px', fontWeight:600 }}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ marginBottom:'16px' }}>
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'8px' }}>
                  <div>
                    <h1 style={{ margin:'0 0 4px', fontSize:'20px', fontWeight:800 }}>{meta.nome}</h1>
                    <p style={{ margin:0, fontSize:'13px', color:'#c4d0c9' }}>
                      {meta.posicao}{meta.bairro ? ` · ${meta.bairro}` : ''}{meta.cidade ? ` · ${meta.cidade}` : ''}{meta.pais ? ` · ${meta.pais}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => { setEditNome(meta.nome); setEditPosicao(meta.posicao); setEditCidade(meta.cidade); setEditBairro(meta.bairro ?? ''); setEditPais(meta.pais ?? ''); setEditingId(true) }}
                    style={{ flexShrink:0, marginTop:'2px', padding:'6px 12px', borderRadius:'8px', border:'1px solid rgba(255,255,255,0.12)', background:'rgba(255,255,255,0.05)', color:'rgba(255,255,255,0.5)', cursor:'pointer', fontSize:'12px', fontWeight:600 }}>
                    ✏️ Editar
                  </button>
                </div>
              </div>
            )}

            {/* OVR — avaliação oficial */}
            {ovrTotal !== null ? (
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:'10px', fontWeight:700, letterSpacing:'0.10em', color:'rgba(255,255,255,0.35)', textTransform:'uppercase' }}>
                  OVR oficial
                </span>
                <span style={{ fontSize:'20px', fontWeight:900, color: 'var(--mc-accent)', fontVariantNumeric:'tabular-nums', textShadow:'0 0 12px rgba(0,255,136,0.5)' }}>
                  {ovrTotal}<span style={{ fontSize:'9px', fontWeight:600, color:'rgba(255,255,255,0.25)', marginLeft:'2px' }}>/100</span>
                </span>
              </div>
            ) : null}

            {/* Perfil completo — barra separada, não entra no OVR */}
            <div style={{ marginTop:'14px', paddingTop:'12px', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:'6px' }}>
                <span style={{ fontSize:'10px', fontWeight:700, letterSpacing:'0.10em', color:'rgba(255,255,255,0.35)', textTransform:'uppercase' }}>
                  Perfil {perfil.pct}% completo
                </span>
                {perfil.pct === 100 && (
                  <span style={{ fontSize:'10px', fontWeight:800, color: 'var(--mc-accent)' }}>✓ Completo</span>
                )}
              </div>
              <div style={{ height:'5px', background:'rgba(255,255,255,0.07)', borderRadius:'3px', overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${perfil.pct}%`, background:'linear-gradient(90deg,#00c853,#b3f737)', borderRadius:'3px', transition:'width .4s ease' }} />
              </div>
              {perfil.faltando.length > 0 && (
                <p style={{ margin:'8px 0 0', fontSize:'10px', color:'rgba(255,255,255,0.35)', lineHeight:1.6 }}>
                  Falta: {perfil.faltando.map(f => `${f.item} (+${f.pts}%)`).join(' · ')}
                </p>
              )}
            </div>

            {/* ── ID no rodapé do card ── */}
            {athleteId && (
              <div style={{
                borderTop: '1px solid rgba(0,255,136,0.08)',
                padding: '10px 20px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: '11px', fontWeight: 900, color: 'rgba(0,255,136,0.6)', letterSpacing: '0.12em' }}>
                  ID: {athleteId.replace('MC-', '')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════
            HIGHLIGHTS — vídeos via link
        ══════════════════════════════════════════ */}
        <div id="highlights" style={{ marginBottom:'24px', scrollMarginTop: 80 }}>

          <h2 style={{ margin:'0 0 4px', fontSize:20 }}>Meus vídeos</h2>
          <p style={{ margin:'0 0 12px', color:'var(--mc-muted)', fontSize:13 }}>
            Cole um link do YouTube, TikTok, Instagram ou Vimeo em cada habilidade que quiser mostrar.
          </p>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 172px), 1fr))', gap:10, marginBottom:16 }}>
            {highlightSkills.map((skill, index) => {
              const video = highlights.find(item => item.titulo === skill)
              const inputId = `highlight-skill-${index}`
              return (
                <form key={skill} id={`highlight-task-${index}`} onSubmit={event => {
                  event.preventDefault()
                  const url = new FormData(event.currentTarget).get('url')
                  if (typeof url === 'string') void saveSkillVideo(skill, url.trim())
                }} style={{ scrollMarginTop:80, display:'flex', flexDirection:'column', gap:8, padding:12, borderRadius:14, border:'1px solid #304239', background:'var(--mc-surface)' }}>
                  <label htmlFor={inputId} style={{ fontSize:13, fontWeight:800, flex:1 }}>{skill}</label>
                  <input key={video?.url ?? ''} id={inputId} name="url" type="url" required
                    defaultValue={video?.url ?? ''} placeholder="Cole o link do vídeo"
                    className="hl-add-input" style={{ minWidth:0, width:'100%', boxSizing:'border-box', fontSize:16 }}
                  />
                  <button type="submit" disabled={savingSkill !== null || deletingHlId !== null} style={{
                    minHeight:40, borderRadius:9, border:'1px solid #526458', background:'transparent',
                    color:'var(--mc-accent)', fontWeight:800, cursor:'pointer',
                  }}>
                    {savingSkill === skill ? 'Salvando…' : video ? 'Atualizar link' : 'Salvar link'}
                  </button>
                  {skillStatus?.skill === skill && (
                    <p role={skillStatus.failed ? 'alert' : 'status'} style={{ margin:0, fontSize:12, color:skillStatus.failed ? '#f87171' : 'var(--mc-accent)' }}>
                      {skillStatus.message}
                    </p>
                  )}
                </form>
              )
            })}
          </div>

          {/* Cards de highlights */}
          {highlights.length > 0 && (
            <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
              {highlights.map(hl => {
                const thumb = getThumbnail(hl)
                const platform = getPlatformInfo(hl.plataforma)
                const isPlaying = playingHlId === hl.id
                const isDeleting = deletingHlId === hl.id

                return (
                  <div key={hl.id} className="hl-card" style={{
                    borderRadius:'16px', overflow:'hidden',
                    background: 'var(--mc-surface)', border:'1px solid rgba(255,255,255,0.08)',
                  }}>
                    {/* Thumbnail / embed area — 16:9 */}
                    <div style={{ position:'relative', aspectRatio:'16/9', background:'#0a120e', cursor:'pointer' }}
                      onClick={() => {
                        if (hl.plataforma === 'instagram' || hl.plataforma === 'tiktok') {
                          window.open(hl.url, '_blank')
                        } else {
                          !isPlaying && setPlayingHlId(hl.id)
                        }
                      }}
                    >
                      {isPlaying && hl.plataforma !== 'instagram' && hl.plataforma !== 'tiktok' ? (
                        <iframe
                          src={getEmbedUrl(hl.plataforma, hl.video_id)}
                          style={{ width:'100%', height:'100%', border:'none' }}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <>
                          {thumb ? (
                            <img src={thumb} alt={hl.titulo ?? platform.label} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                          ) : (
                            <div style={{
                              width:'100%', height:'100%',
                              background:`linear-gradient(135deg,${platform.bg}22,rgba(0,0,0,0.6))`,
                              display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:'6px',
                            }}>
                              <div style={{
                                width:'42px', height:'42px', borderRadius:'50%',
                                background: platform.bg,
                                display:'flex', alignItems:'center', justifyContent:'center',
                                fontSize:'20px',
                              }}>
                                ▶
                              </div>
                              <span style={{ fontSize:'12px', fontWeight:700, color:'rgba(255,255,255,0.5)' }}>{platform.label}</span>
                            </div>
                          )}
                          {/* Play overlay */}
                          <div style={{
                            position:'absolute', inset:0,
                            display:'flex', alignItems:'center', justifyContent:'center',
                            background:'rgba(0,0,0,0.25)',
                          }}>
                            <div style={{
                              width:'48px', height:'48px', borderRadius:'50%',
                              background:'rgba(0,0,0,0.65)', backdropFilter:'blur(6px)',
                              display:'flex', alignItems:'center', justifyContent:'center',
                              border:'1.5px solid rgba(255,255,255,0.25)',
                            }}>
                              <span style={{ fontSize:'18px', marginLeft:'3px' }}>▶</span>
                            </div>
                          </div>
                          {/* Platform badge */}
                          <div style={{
                            position:'absolute', top:'8px', left:'8px',
                            padding:'3px 8px', borderRadius:'100px',
                            background: platform.bg,
                          }}>
                            <span style={{ fontSize:'9px', fontWeight:800, color:'white', letterSpacing:'0.05em' }}>{platform.label}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Footer */}
                    <div style={{ padding:'10px 12px', display:'flex', alignItems:'center', gap:'10px' }}>
                      <p style={{ margin:0, flex:1, fontSize:'12px', fontWeight:600, color:'rgba(255,255,255,0.5)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                        {hl.titulo ?? platform.label}
                      </p>
                      <a href={hl.url} target="_blank" rel="noreferrer"
                        style={{ fontSize:'13px', color:'rgba(255,255,255,0.22)', textDecoration:'none', flexShrink:0 }}
                        title="Abrir original"
                      >
                        ↗
                      </a>
                      <button
                        className="hl-del-btn"
                        onClick={() => handleDeleteHL(hl.id)}
                        disabled={isDeleting}
                        title="Remover highlight"
                      >
                        {isDeleting ? '…' : '✕'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Empty state */}

        </div>

        {/* ══════════════════════════════════════════
            GALERIA — fotos para o painel da landing
        ══════════════════════════════════════════ */}
        <div id="fotos-acao" style={{ marginBottom:'24px', scrollMarginTop:80 }}>

          {/* Header */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
            <div>
              <p style={{ margin:'0 0 2px', fontSize:'12px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>
                Fotos de ação
              </p>
              <p style={{ margin:0, fontSize:'11px', color:'rgba(255,255,255,0.2)' }}>
                Aparecem no feed ao vivo da página inicial
              </p>
            </div>
            <div style={{
              display:'flex', alignItems:'center', gap:'5px',
              background:'rgba(0,255,136,0.08)', border:'1px solid rgba(0,255,136,0.20)',
              borderRadius:'8px', padding:'4px 10px',
            }}>
              <div style={{ width:'5px', height:'5px', borderRadius:'50%', background: 'var(--mc-accent)', boxShadow:'0 0 5px #b3f737' }} />
              <span style={{ fontSize:'9px', fontWeight:800, color:'rgba(0,255,136,0.8)', letterSpacing:'0.12em', textTransform:'uppercase' }}>Ao vivo</span>
            </div>
          </div>

          {/* ── Banner de urgência ── */}
          {(() => {
            const count = galeriaFotos.filter(Boolean).length
            const pct   = Math.round((count / 5) * 100)
            return (
              <div style={{
                borderRadius:'18px', marginBottom:'14px', padding:'18px 16px 16px',
                background:'linear-gradient(160deg, #071a0e 0%, #030d06 100%)',
                border:'1px solid rgba(34,197,94,0.28)',
                boxShadow:'0 0 24px rgba(34,197,94,0.10), inset 0 1px 0 rgba(34,197,94,0.08)',
                position:'relative', overflow:'hidden',
              }}>
                {/* Brilho decorativo de fundo */}
                <div style={{
                  position:'absolute', top:'-30px', right:'-20px',
                  width:'120px', height:'120px', borderRadius:'50%',
                  background:'radial-gradient(circle, rgba(34,197,94,0.12) 0%, transparent 70%)',
                  pointerEvents:'none',
                }} />

                {/* Linha 1: ícone + título */}
                <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'6px' }}>
                  <span style={{ fontSize:'26px', lineHeight:1 }}>📸</span>
                  <p style={{ margin:0, fontSize:'15px', fontWeight:900, color:'#b3f737', letterSpacing:'-0.01em' }}>
                    Fotos valem pontos!
                  </p>
                </div>

                {/* Linha 2: subtexto */}
                <p style={{ margin:'0 0 14px', fontSize:'12px', color:'rgba(255,255,255,0.6)', lineHeight:1.65, paddingLeft:'36px' }}>
                  Mais fotos aumentam sua visibilidade. Com 3 fotos você aparece no{' '}
                  <span style={{ color:'rgba(34,197,94,0.85)', fontWeight:700 }}>feed ao vivo</span>{' '}
                  da home e fica visível para scouts.
                </p>

                {/* Barra de progresso */}
                <div style={{ paddingLeft:'36px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
                    <span style={{ fontSize:'10px', fontWeight:700, color:'rgba(255,255,255,0.35)', letterSpacing:'0.08em', textTransform:'uppercase' }}>
                      Progresso
                    </span>
                    <span style={{ fontSize:'12px', fontWeight:800, color: count >= 3 ? '#b3f737' : 'rgba(255,255,255,0.5)' }}>
                      {count} / 5 fotos
                    </span>
                  </div>
                  <div style={{ height:'5px', borderRadius:'4px', background:'rgba(255,255,255,0.08)', overflow:'hidden' }}>
                    <div style={{
                      height:'100%', borderRadius:'4px',
                      width: `${pct}%`,
                      background: count >= 3
                        ? 'linear-gradient(90deg, #16a34a, #b3f737)'
                        : 'linear-gradient(90deg, #15803d, #4ade80)',
                      transition:'width 0.5s ease',
                      boxShadow: count > 0 ? '0 0 8px rgba(34,197,94,0.5)' : 'none',
                    }} />
                  </div>
                  {count < 3 && (
                    <p style={{ margin:'6px 0 0', fontSize:'10px', color:'rgba(34,197,94,0.6)', fontWeight:600 }}>
                      {count === 0
                        ? 'Adicione a primeira foto e suba no ranking!'
                        : `Falta${3 - count > 1 ? 'm' : ''} ${3 - count} foto${3 - count > 1 ? 's' : ''} para aparecer no feed ao vivo`}
                    </p>
                  )}
                  {count >= 3 && (
                    <p style={{ margin:'6px 0 0', fontSize:'10px', color:'#b3f737', fontWeight:700 }}>
                      ✓ Você já aparece no feed ao vivo!
                    </p>
                  )}
                </div>
              </div>
            )
          })()}

          {/* 5 slots — 3 colunas na primeira linha + 2 na segunda */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px' }}>
            {[0,1,2,3,4].map(slot => {
              const url       = galeriaFotos[slot]
              const uploading = uploadingSlot === slot
              return (
                <div key={slot} style={{ position:'relative', aspectRatio:'3/4', borderRadius:'12px', overflow:'hidden' }}>
                  {url ? (
                    /* Foto preenchida */
                    <>
                      <img
                        src={url} alt={`Foto ${slot+1}`}
                        style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}
                      />
                      {/* Overlay hover com botões */}
                      <label
                        htmlFor={`galeria-input-${slot}`}
                        style={{
                          position:'absolute', inset:0,
                          background:'rgba(0,0,0,0.0)',
                          display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                          gap:'8px', cursor:'pointer',
                          transition:'background 0.2s',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background='rgba(0,0,0,0.55)')}
                        onMouseLeave={e => (e.currentTarget.style.background='rgba(0,0,0,0.0)')}
                      >
                        <span style={{ fontSize:'18px', opacity:0.9 }}>🔄</span>
                        <span style={{ fontSize:'10px', color:'white', fontWeight:700, opacity:0.85 }}>Trocar</span>
                      </label>
                      {/* Botão deletar */}
                      <button
                        onClick={e => { e.stopPropagation(); handleGaleriaDelete(slot) }}
                        style={{
                          position:'absolute', top:'6px', right:'6px',
                          width:'24px', height:'24px', borderRadius:'50%',
                          background:'rgba(0,0,0,0.7)', border:'1px solid rgba(255,255,255,0.2)',
                          color:'white', fontSize:'12px', cursor:'pointer',
                          display:'flex', alignItems:'center', justifyContent:'center',
                          zIndex:2,
                        }}
                      >✕</button>
                    </>
                  ) : (
                    /* Slot vazio */
                    <label
                      htmlFor={`galeria-input-${slot}`}
                      style={{
                        position:'absolute', inset:0,
                        background:'rgba(255,255,255,0.02)',
                        border:'2px dashed rgba(34,197,94,0.22)',
                        borderRadius:'12px',
                        display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                        gap:'4px', cursor: uploading ? 'wait' : 'pointer',
                        transition:'border-color 0.2s, background 0.2s',
                      }}
                    >
                      {uploading ? (
                        <>
                          <span style={{ fontSize:'20px' }}>⏳</span>
                          <span style={{ fontSize:'10px', color:'rgba(0,255,136,0.6)', fontWeight:700 }}>Enviando…</span>
                        </>
                      ) : (
                        <>
                          <span style={{ fontSize:'22px', color:'rgba(34,197,94,0.45)', lineHeight:1 }}>＋</span>
                          <span style={{ fontSize:'9px', color:'rgba(255,255,255,0.25)', fontWeight:600, letterSpacing:'0.02em' }}>
                            Foto {slot + 1}
                          </span>
                          <span style={{ fontSize:'9px', color:'rgba(255,255,255,0.3)', fontWeight:700, letterSpacing:'0.04em' }}>
                            + Foto
                          </span>
                        </>
                      )}
                    </label>
                  )}
                  {/* Input oculto */}
                  <input
                    id={`galeria-input-${slot}`}
                    ref={galeriaRefs[slot]}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    style={{ position:'absolute', width:'1px', height:'1px', opacity:0, pointerEvents:'none' }}
                    onChange={e => handleGaleriaChange(slot, e)}
                  />
                </div>
              )
            })}
          </div>

          <p style={{ margin:'8px 0 0', fontSize:'10.5px', color:'rgba(255,255,255,0.18)', lineHeight:1.5 }}>
            Fotos de treino, jogos ou ação · até 5 fotos · ciclam automaticamente no feed da home.
          </p>
        </div>


        <nav className="profile-quick-actions" aria-label="Atalhos do meu perfil">
          <a href="#curriculo">Editar currículo</a>
          <a href="#highlights">Meus vídeos</a>
          {uid && <Link href={`/jogador/${uid}`}>Ver perfil público</Link>}
        </nav>
        {/* ── Ações ── */}
        <div id="compartilhar" style={{ scrollMarginTop: 80, display:'flex', flexDirection:'column', gap:'10px', marginBottom:16 }}>
          <button
            className="share-btn profile-link-share"
            onClick={async () => {
              const cardUrl = uid ? `${window.location.origin}/jogador/${uid}` : window.location.origin
              try {
                if (navigator.share) {
                  await navigator.share({ title:`${meta.nome} · MeuCraque`, text:`Veja meu perfil e meus lances no MeuCraque.`, url:cardUrl })
                } else {
                  await navigator.clipboard.writeText(cardUrl)
                  alert('Link copiado!')
                }
              } catch (err) {
                // AbortError = usuário fechou o share — normal, não faz nada
                if (err instanceof Error && err.name !== 'AbortError') {
                  try {
                    await navigator.clipboard.writeText(cardUrl)
                    alert('Link copiado!')
                  } catch { /* sem permissão de clipboard */ }
                }
              }
            }}
          >
            <span style={{ fontSize:'20px', flexShrink:0 }}>📲</span>
            <div style={{ flex:1, textAlign:'left' }}>
              <span style={{ display:'block', fontSize:'14px', fontWeight:700 }}>Compartilhar meu perfil</span>
              <span style={{ display:'block', fontSize:'12px', color:'#c4d0c9', marginTop:'2px' }}>
                Copie ou envie o link dos seus lances
              </span>
            </div>
            <span style={{ fontSize:'16px', color:'rgba(0,255,136,0.5)', flexShrink:0 }}>↗</span>
          </button>

          {/* Card para Instagram/Story */}
          {uid && athleteId && (
            <button
              className="action-btn profile-card-share mc-primary-action"
              style={{ gap:'12px', opacity: sharingCard ? 0.6 : 1 }}
              disabled={sharingCard}
              onClick={async () => {
                setSharingCard(true)
                try {
                  let imgSrc = ''
                  if (avatarUrl) {
                    try {
                      const r = await fetch(avatarUrl)
                      const b = await r.blob()
                      imgSrc = await new Promise<string>((res, rej) => {
                        const rd = new FileReader()
                        rd.onload = () => res(rd.result as string)
                        rd.onerror = rej
                        rd.readAsDataURL(b)
                      })
                    } catch { imgSrc = avatarUrl }
                  }
                  // Card sem arte externa — OVR (lib/escala) e categoria (lib/categoria) pelos helpers únicos
                  const tempCanvas = document.createElement('canvas')
                  await generateStoryCard(tempCanvas, {
                    nome:          meta.nome,
                    pos:           posAbrev(meta.posicao ?? ''),
                    posicao:       meta.posicao ?? '',
                    ovr:           ovrTotal,
                    hasEvaluation: avaliacao !== null,
                    categoria:     dataNasc ? (calcularCategoria(dataNasc) || null) : null,
                    fotoUrl:       imgSrc || null,
                    initials:      getInitials(meta.nome ?? ''),
                    athleteId:     athleteId || null,
                    cidade:        meta.cidade || null,
                    idade:         dataNasc ? calcularIdade(dataNasc) : null,
                    profileUrl:    `https://www.meucraque.com/jogador/${uid}`,
                    pais:          meta.pais || null,
                    statPac:       atrsLegado?.vel ?? null,
                    statSho:       atrsLegado?.tec ?? null,
                    statPas:       atrsLegado?.dri ?? null,
                    statDri:       atrsLegado?.fis ?? null,
                    statDef:       atrsLegado?.tat ?? null,
                    statPhy:       atrsLegado?.pos ?? null,
                  })
                  setCardFile(await storyParaArquivo(tempCanvas, `${meta.nome.replace(/\s+/g,'_')}_MeuCraque_card.png`))
                  setCardModal(tempCanvas.toDataURL('image/png'))
                } catch {
                  alert('Erro ao gerar o card. Tente novamente.')
                } finally {
                  setSharingCard(false)
                }
              }}
            >
              <span style={{ fontSize:'20px', flexShrink:0 }}>{sharingCard ? '⏳' : '📸'}</span>
              <div style={{ flex:1, textAlign:'left' }}>
                <span style={{ display:'block', fontSize:'14px', fontWeight:700 }}>
                  {sharingCard ? 'Gerando…' : 'Compartilhar meu card'}
                </span>
                <span style={{ display:'block', fontSize:'11px', color:'rgba(255,255,255,0.42)', marginTop:'1px' }}>
                  {sharingCard ? 'Aguarde um segundo' : 'Card para Instagram / WhatsApp'}
                </span>
              </div>
              {!sharingCard && <span style={{ fontSize:'16px', color:'rgba(0,255,136,0.5)', flexShrink:0 }}>↗</span>}
            </button>
          )}
        </div>

        {/* ── ID do Atleta ── */}
        {athleteId && (
          <div style={{
            background:'rgba(0,255,136,0.05)', border:'1.5px solid rgba(0,255,136,0.25)',
            borderRadius:'16px', padding:'16px 20px', marginBottom:'16px',
            display:'flex', alignItems:'center', justifyContent:'space-between',
          }}>
            <div>
              <p style={{ margin:'0 0 2px', fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', color:'rgba(0,255,136,0.7)', textTransform:'uppercase' }}>
                Seu ID de Atleta
              </p>
              <p style={{ margin:0, fontSize:'26px', fontWeight:900, color: 'var(--mc-accent)', letterSpacing:'0.06em', lineHeight:1 }}>
                {athleteId.replace('MC-', '')}
              </p>
            </div>
            <div style={{ textAlign:'right' }}>
              <p style={{ margin:0, fontSize:'10px', color:'rgba(255,200,0,0.7)', fontWeight:700 }}>⚠️ Guarde</p>
              <p style={{ margin:0, fontSize:'10px', color:'rgba(255,255,255,0.3)' }}>usado no login</p>
            </div>
          </div>
        )}

        {/* ── Visitas desta semana + comparação ── */}
        {(() => {
          const { semana, mes, mediaSemana } = visitasStats
          const ratio = mediaSemana > 0 ? semana / mediaSemana : 0
          let msg = ''
          let msgColor = 'rgba(255,255,255,0.3)'
          if (semana === 0) {
            msg = 'Nenhuma visita esta semana — compartilhe seu perfil!'
            msgColor = 'rgba(255,255,255,0.28)'
          } else if (ratio >= 2) {
            msg = `🔥 ${Math.round(ratio)}× mais visitas que a média esta semana!`
            msgColor = '#b3f737'
          } else if (ratio > 1) {
            msg = `📈 Acima da média esta semana (${semana} vs ${mediaSemana})`
            msgColor = '#b3f737'
          } else if (mediaSemana > 0) {
            msg = `${semana} visita${semana !== 1 ? 's' : ''} esta semana · média da plataforma: ${mediaSemana}`
            msgColor = 'rgba(255,255,255,0.35)'
          } else {
            msg = `${semana} visita${semana !== 1 ? 's' : ''} esta semana`
            msgColor = '#60a5fa'
          }
          return (
            <div style={{
              display:'flex', alignItems:'center', justifyContent:'space-between',
              padding:'11px 14px', borderRadius:'12px', marginBottom:'24px',
              background:'rgba(96,165,250,0.05)', border:'1px solid rgba(96,165,250,0.12)',
            }}>
              <p style={{ margin:0, fontSize:'11px', color: msgColor, fontWeight:600, flex:1 }}>{msg}</p>
              <div style={{ textAlign:'right', flexShrink:0, marginLeft:'12px' }}>
                <p style={{ margin:0, fontSize:'18px', fontWeight:900, color:'#60a5fa', lineHeight:1 }}>
                  {semana}
                </p>
                <p style={{ margin:0, fontSize:'9px', color:'rgba(255,255,255,0.3)', letterSpacing:'0.06em', textTransform:'uppercase' }}>
                  esta semana
                </p>
              </div>
              <div style={{ textAlign:'right', flexShrink:0, marginLeft:'16px', paddingLeft:'16px', borderLeft:'1px solid rgba(255,255,255,0.07)' }}>
                <p style={{ margin:0, fontSize:'18px', fontWeight:900, color:'rgba(96,165,250,0.6)', lineHeight:1 }}>
                  {mes}
                </p>
                <p style={{ margin:0, fontSize:'9px', color:'rgba(255,255,255,0.3)', letterSpacing:'0.06em', textTransform:'uppercase' }}>
                  este mês
                </p>
              </div>
            </div>
          )
        })()}

        {/* ── Última Avaliação — resumo compacto ── */}
        {avaliacao && (
          <div style={{
            display:'flex', alignItems:'center', gap:'14px',
            padding:'13px 16px', marginBottom:'10px',
            background:'rgba(0,255,136,0.06)',
            border:'1px solid rgba(0,255,136,0.2)',
            borderRadius:'16px',
            animation:'revealUp .5s ease forwards',
          }}>
            <div style={{
              width:'38px', height:'38px', borderRadius:'50%', flexShrink:0,
              background: 'var(--mc-accent)',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'16px', fontWeight:900, color:'#020d04',
              boxShadow:'0 0 14px rgba(0,255,136,0.4)',
            }}>
              ✓
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ margin:'0 0 2px', fontSize:'10px', fontWeight:800, color: 'var(--mc-accent)', letterSpacing:'0.10em', textTransform:'uppercase' }}>
                Última avaliação oficial
              </p>
              <p style={{ margin:0, fontSize:'12px', color:'rgba(255,255,255,0.42)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                {treinadorNome || 'Treinador'} · {new Date(avaliacao.created_at).toLocaleDateString('pt-BR', { day:'numeric', month:'short', year:'numeric' })}
              </p>
            </div>
            <div style={{ flexShrink:0, textAlign:'center' }}>
              <span style={{
                display:'block', fontSize:'26px', fontWeight:900, lineHeight:1,
                letterSpacing:'-0.03em', fontVariantNumeric:'tabular-nums',
                color: notaColor(notaUltima),
                textShadow:`0 0 16px ${notaColor(notaUltima)}55`,
              }}>
                {notaUltima}
              </span>
              <span style={{ fontSize:'8px', fontWeight:700, color:'rgba(255,255,255,0.28)', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                nota
              </span>
            </div>
          </div>
        )}

        {/* ── Promoção — destaque na busca (só aparece após primeira avaliação) ── */}
        {avaliacao && <Link href="/atleta/promover" className="traj-btn" style={{ marginBottom:'12px', display:'flex', borderColor:'rgba(34,197,94,0.25)', background:'rgba(34,197,94,0.04)' }}>
          <div style={{
            width:'40px', height:'40px', borderRadius:'12px', flexShrink:0,
            background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.3)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px',
          }}>
            🚀
          </div>
          <div style={{ flex:1 }}>
            <p style={{ margin:'0 0 2px', fontSize:'13px', fontWeight:700, color:'#b3f737' }}>
              Aparecer em destaque
            </p>
            <p style={{ margin:0, fontSize:'11px', color:'rgba(255,255,255,0.35)' }}>
              Topo da busca de scouts · R$ 9,90 · 30 dias
            </p>
          </div>
          <span style={{ color:'rgba(34,197,94,0.4)', fontSize:'18px', flexShrink:0, alignSelf:'center' }}>›</span>
        </Link>}

        {/* ── Ver Trajetória ── */}
        <Link href="/atleta/historico" className="traj-btn" style={{ marginBottom:'24px', display:'flex' }}>
          <div style={{
            width:'40px', height:'40px', borderRadius:'12px', flexShrink:0,
            background:'rgba(0,255,136,0.08)', border:'1px solid rgba(0,255,136,0.18)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px',
          }}>
            📈
          </div>
          <div style={{ flex:1 }}>
            <p style={{ margin:'0 0 2px', fontSize:'13px', fontWeight:700, color:'rgba(255,255,255,0.8)' }}>
              Ver minha trajetória
            </p>
            <p style={{ margin:0, fontSize:'11px', color:'rgba(255,255,255,0.28)' }}>
              {avaliacao ? 'Evolução do OVR · atributos · histórico' : 'Linha do tempo da sua carreira'}
            </p>
          </div>
          <span style={{ color:'rgba(255,255,255,0.2)', fontSize:'18px', flexShrink:0, alignSelf:'center' }}>›</span>
        </Link>

        {/* ══════════════════════════════════════════════════════
            AVALIAÇÃO OFICIAL — aparece só se houver avaliação
        ══════════════════════════════════════════════════════ */}
        {avaliacao && (
          <div className="avaliacao-card" style={{ marginBottom:'24px' }}>

            {/* Cabeçalho do card */}
            <div style={{
              borderRadius:'20px 20px 0 0', padding:'16px 20px',
              background:'rgba(0,255,136,0.07)',
              border:'1px solid rgba(0,255,136,0.22)',
              borderBottom:'none',
              display:'flex', alignItems:'center', justifyContent:'space-between',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{
                  width:'32px', height:'32px', borderRadius:'50%',
                  background: 'var(--mc-accent)', display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'16px', color:'#020d04', fontWeight:900,
                  boxShadow:'0 0 16px rgba(0,255,136,0.5)',
                }}>
                  ✓
                </div>
                <div>
                  <p style={{ margin:0, fontSize:'11px', fontWeight:800, letterSpacing:'0.12em', color: 'var(--mc-accent)', textTransform:'uppercase' }}>
                    Avaliação oficial
                  </p>
                  <p style={{ margin:0, fontSize:'11px', color:'rgba(255,255,255,0.35)' }}>
                    {formatarData(avaliacao.created_at)}
                  </p>
                </div>
              </div>
              <div style={{ textAlign:'right' }}>
                <span style={{ fontSize:'10px', fontWeight:700, letterSpacing:'0.08em', color:'rgba(255,255,255,0.3)', textTransform:'uppercase', display:'block' }}>
                  Nota
                </span>
                <span style={{
                  fontSize:'26px', fontWeight:900, fontVariantNumeric:'tabular-nums',
                  color: notaColor(notaUltima),
                  textShadow:`0 0 20px ${notaColor(notaUltima)}55`,
                }}>
                  {notaUltima}
                </span>
              </div>
            </div>

            {/* Corpo — atributos desbloqueados */}
            <div style={{
              background: 'var(--mc-surface)',
              border:'1px solid rgba(0,255,136,0.22)',
              borderTop:'1px solid rgba(0,255,136,0.10)',
              padding:'20px',
              display:'flex', flexDirection:'column', gap:'16px',
            }}>

              <p style={{ margin:0, fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', color:'rgba(255,255,255,0.28)', textTransform:'uppercase' }}>
                {avaliacao.respostas ? '20 atributos avaliados' : 'Atributos técnicos desbloqueados'}
              </p>

              {avaliacao.respostas ? (
                // ── Novo formato: 20 atributos ──────────────────────
                <AvaliacaoDetalhada respostas={avaliacao.respostas} varianteSalva={avaliacao.variante} />
              ) : (
                // ── Formato legado: 6 atributos ─────────────────────
                <div style={{ display:'flex', flexDirection:'column', gap:'13px' }}>
                  <AtributoBar icon="⚡" label="Velocidade"    value={atrsLegado?.vel ?? 0} />
                  <AtributoBar icon="👁" label="Visão de Jogo" value={atrsLegado?.tat ?? 0} />
                  <AtributoBar icon="💪" label="Força Física"  value={atrsLegado?.fis ?? 0} />
                  <AtributoBar icon="🎯" label="Finalização"   value={atrsLegado?.dri ?? 0} />
                  <AtributoBar icon="🧠" label="Int. Tática"   value={atrsLegado?.pos ?? 0} />
                  <AtributoBar icon="⚽" label="Técnica"       value={atrsLegado?.tec ?? 0} />
                </div>
              )}

              {/* Observação */}
              {avaliacao.observacao && (
                <>
                  <div style={{ height:'1px', background:'rgba(255,255,255,0.06)' }} />
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', color:'rgba(255,255,255,0.28)', textTransform:'uppercase' }}>
                      Observação do treinador
                    </p>
                    <p style={{
                      margin:0, fontSize:'14px', lineHeight:1.7,
                      color:'rgba(255,255,255,0.65)',
                      fontStyle:'italic',
                      borderLeft:'2px solid rgba(0,255,136,0.3)',
                      paddingLeft:'14px',
                    }}>
                      "{avaliacao.observacao}"
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Assinatura */}
            <div style={{
              borderRadius:'0 0 20px 20px', padding:'14px 20px',
              background:'rgba(0,255,136,0.03)',
              border:'1px solid rgba(0,255,136,0.22)',
              borderTop:'1px solid rgba(0,255,136,0.08)',
              display:'flex', alignItems:'center', justifyContent:'space-between',
            }}>
              <div>
                <p style={{ margin:'0 0 2px', fontSize:'10px', fontWeight:600, color:'rgba(255,255,255,0.25)' }}>
                  Avaliado por
                </p>
                <p style={{ margin:0, fontSize:'14px', fontWeight:800, color:'rgba(255,255,255,0.7)' }}>
                  {treinadorNome || 'Treinador'}
                </p>
              </div>
              <div style={{
                padding:'5px 12px', borderRadius:'100px',
                background:'rgba(0,255,136,0.08)', border:'1px solid rgba(0,255,136,0.2)',
                display:'flex', alignItems:'center', gap:'6px',
              }}>
                <div style={{ width:'5px', height:'5px', borderRadius:'50%', background: 'var(--mc-accent)', animation:'dotPulse 2.2s ease-in-out infinite' }} />
                <span style={{ fontSize:'9px', fontWeight:800, letterSpacing:'0.12em', color:'rgba(0,255,136,0.8)', textTransform:'uppercase' }}>
                  Oficial
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── Próximo Passo — sua carreira continua ── */}
        {passosPrioritarios.length > 0 && (
          <div style={{ marginBottom:'24px', animation:'revealUp .5s ease forwards .12s', opacity:0 }}>
            <p style={{ margin:'0 0 12px', fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', color:'rgba(255,255,255,0.28)', textTransform:'uppercase' }}>
              Sua carreira continua
            </p>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
              {passosPrioritarios.map((s, i) => {
                const cardStyle: React.CSSProperties = {
                  background: i === 0 ? 'rgba(0,255,136,0.04)' : 'rgba(255,255,255,0.02)',
                  border:     i === 0 ? '1px solid rgba(0,255,136,0.15)' : '1px solid rgba(255,255,255,0.07)',
                  textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '14px',
                  padding: '14px 16px', borderRadius: '14px', cursor: 'pointer',
                }
                const inner = (
                  <>
                    <div style={{
                      width:'40px', height:'40px', borderRadius:'12px', flexShrink:0,
                      background: i === 0 ? 'rgba(0,255,136,0.1)'   : 'rgba(255,255,255,0.04)',
                      border:     i === 0 ? '1px solid rgba(0,255,136,0.22)' : '1px solid rgba(255,255,255,0.08)',
                      display:'flex', alignItems:'center', justifyContent:'center', fontSize:'18px',
                    }}>
                      {s.icon}
                    </div>
                    <div style={{ flex:1 }}>
                      <p style={{ margin:'0 0 2px', fontSize:'13px', fontWeight: i === 0 ? 700 : 600, color: i === 0 ? 'white' : 'rgba(255,255,255,0.5)' }}>
                        {s.titulo}
                      </p>
                      <p style={{ margin:0, fontSize:'11px', color:'rgba(255,255,255,0.28)', lineHeight:1.45 }}>
                        {s.sub}
                      </p>
                    </div>
                    <span style={{ fontSize:'16px', color:'rgba(0,255,136,0.5)', flexShrink:0 }}>›</span>
                  </>
                )
                // Card de foto → label nativo abre o seletor em qualquer browser/mobile
                if (s.href === '#foto') {
                  return (
                    <label key={i} htmlFor="foto-input" className="passo-item" style={cardStyle}>
                      {inner}
                    </label>
                  )
                }
                return (
                  <Link key={i} href={s.href} className="passo-item" style={cardStyle}>
                    {inner}
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            CURRÍCULO EDITÁVEL
        ══════════════════════════════════════════ */}
        <form id="curriculo" onSubmit={handleSave} style={{ scrollMarginTop: 24 }}>
          <div style={{ marginBottom:'8px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <p style={{ margin:0, fontSize:'12px', fontWeight:700, color:'rgba(255,255,255,0.4)', letterSpacing:'0.08em', textTransform:'uppercase' }}>
              Meu currículo
            </p>
            <Link
              href={uid ? `/jogador/${uid}` : '#'}
              target="_blank"
              style={{ fontSize:'12px', color:'#b3f737', textDecoration:'none', fontWeight:600 }}
            >
              Ver perfil público →
            </Link>
          </div>

          <div style={{
            background: 'var(--mc-surface)', border:'1px solid rgba(255,255,255,0.07)',
            borderRadius:'18px', padding:'22px 18px',
            display:'flex', flexDirection:'column', gap:'20px',
            marginBottom:'12px',
          }}>

            {/* Apresentação */}
            <div>
              <label style={labelStyle}>Apresentação</label>
              <textarea
                value={curriculo.bio}
                onChange={e => setCurriculo(c => ({ ...c, bio: e.target.value }))}
                placeholder="Conte quem você é como atleta. Seu estilo de jogo, pontos fortes, o que te move..."
                maxLength={280} rows={3}
                style={{ ...inputStyle, lineHeight:1.55 }}
              />
              <p style={{ margin:'5px 0 0', fontSize:'11px', color:'rgba(255,255,255,0.2)', textAlign:'right' }}>
                {curriculo.bio.length}/280
              </p>
            </div>

            {/* Clube atual */}
            <div>
              <label style={labelStyle}>Onde você treina ou joga agora?</label>
              <input
                type="text" value={curriculo.clubeAtual}
                onChange={e => setCurriculo(c => ({ ...c, clubeAtual: e.target.value }))}
                placeholder="Clube, escolinha, projeto ou nenhum lugar"
                style={inputStyle}
              />
              <p style={{ margin: '6px 0 0', fontSize: '11px', color: 'rgba(255,255,255,0.25)' }}>
                Ex: Escolinha do Zico, Projeto Gol de Letra, EC Flamengo Sub-15...
              </p>
            </div>

            {/* Dados físicos */}
            <div>
              <label style={labelStyle}>Dados físicos</label>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1.2fr', gap:'10px' }}>
                <div>
                  <input
                    type="number" value={curriculo.altura}
                    onChange={e => setCurriculo(c => ({ ...c, altura: e.target.value }))}
                    placeholder="Altura" min={100} max={230}
                    style={{ ...inputStyle, textAlign:'center' }}
                  />
                  <p style={{ margin:'4px 0 0', fontSize:'10px', color:'rgba(255,255,255,0.25)', textAlign:'center' }}>cm</p>
                </div>
                <div>
                  <input
                    type="number" value={curriculo.peso}
                    onChange={e => setCurriculo(c => ({ ...c, peso: e.target.value }))}
                    placeholder="Peso" min={10} max={150}
                    style={{ ...inputStyle, textAlign:'center' }}
                  />
                  <p style={{ margin:'4px 0 0', fontSize:'10px', color:'rgba(255,255,255,0.25)', textAlign:'center' }}>kg</p>
                </div>
                <div>
                  <select
                    value={curriculo.peDominante}
                    onChange={e => setCurriculo(c => ({ ...c, peDominante: e.target.value }))}
                    style={{ ...inputStyle, appearance:'none', cursor:'pointer', textAlign:'center' }}
                  >
                    <option value="">Pé</option>
                    <option value="Direito">Direito</option>
                    <option value="Esquerdo">Esquerdo</option>
                    <option value="Ambidestro">Ambidestro</option>
                  </select>
                  <p style={{ margin:'4px 0 0', fontSize:'10px', color:'rgba(255,255,255,0.25)', textAlign:'center' }}>dominante</p>
                </div>
              </div>
            </div>

            {/* ── Contato ── */}
            <div style={{ borderTop:'1px solid rgba(255,255,255,0.06)', paddingTop:'18px' }}>
              <label style={labelStyle}>📱 Telefone / WhatsApp</label>
              <input
                type="tel" value={curriculo.telefone}
                onChange={e => setCurriculo(c => ({ ...c, telefone: e.target.value }))}
                placeholder="(11) 99999-9999"
                style={inputStyle}
              />
              <label style={{ display:'flex', gap:8, alignItems:'center', marginTop:8, fontSize:13 }}>
                <input type="checkbox" checked={curriculo.publicarTelefone}
                  onChange={e => setCurriculo(c => ({ ...c, publicarTelefone: e.target.checked }))} />
                Exibir telefone no perfil público a partir dos 18 anos
              </label>
              <label style={{ display:'block', marginTop:12, fontSize:13 }}>
                Instagram para contato público a partir dos 18 anos
                <input type="text" value={curriculo.instagramContato} maxLength={31}
                  pattern="@?[a-zA-Z0-9._]{1,30}" placeholder="@seuusuario"
                  onChange={e => setCurriculo(c => ({ ...c, instagramContato: e.target.value }))} />
              </label>
            </div>

            {/* ── Clubes anteriores ── */}
            <div>
              <label style={labelStyle}>🏟 Clubes que já joguei</label>
              <textarea
                value={curriculo.clubesAnteriores}
                onChange={e => setCurriculo(c => ({ ...c, clubesAnteriores: e.target.value }))}
                placeholder="Ex: Flamengo Sub-15, Vasco Sub-17, América FC..."
                rows={2}
                style={{ ...inputStyle, lineHeight:1.55 }}
              />
            </div>

            {/* ── Campeonatos ── */}
            <div>
              <label style={labelStyle}>🏆 Campeonatos disputados</label>
              <textarea
                value={curriculo.campeonatos}
                onChange={e => setCurriculo(c => ({ ...c, campeonatos: e.target.value }))}
                placeholder="Ex: Campeonato Carioca Sub-15 2023, Copa do Brasil Sub-17..."
                rows={2}
                style={{ ...inputStyle, lineHeight:1.55 }}
              />
            </div>

            {/* ── Títulos ── */}
            <div>
              <label style={labelStyle}>🥇 Títulos conquistados</label>
              <textarea
                value={curriculo.titulos}
                onChange={e => setCurriculo(c => ({ ...c, titulos: e.target.value }))}
                placeholder="Ex: Campeão Estadual Sub-15 2023, Vice-campeão Copa São Paulo..."
                rows={2}
                style={{ ...inputStyle, lineHeight:1.55 }}
              />
            </div>

            {/* ── Premiações individuais ── */}
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'7px' }}>
                <label style={{ ...labelStyle, margin:0 }}>🏅 Premiações individuais</label>
                <span style={{
                  fontSize:'9px', fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase',
                  padding:'2px 8px', borderRadius:'20px',
                  background:'rgba(255,255,255,0.06)', color:'rgba(255,255,255,0.3)',
                  border:'1px solid rgba(255,255,255,0.1)',
                }}>
                  opcional
                </span>
              </div>
              <textarea
                value={curriculo.premiacoes}
                onChange={e => setCurriculo(c => ({ ...c, premiacoes: e.target.value }))}
                placeholder="Ex: Artilheiro do Estadual Sub-15 2023, Melhor Goleiro da Copa SP Sub-17..."
                rows={2}
                style={{ ...inputStyle, lineHeight:1.55 }}
              />
            </div>
          </div>

          {saveErr && (
            <p style={{ margin:'0 0 10px', padding:'10px 14px', borderRadius:'10px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', fontSize:'13px', color:'#f87171' }}>
              {saveErr}
            </p>
          )}
          <button
            type="submit" disabled={saving}
            style={{
              width:'100%', padding:'14px', borderRadius:'14px', border:'none',
              cursor:saving ? 'not-allowed' : 'pointer',
              background:saved ? '#16a34a' : '#b3f737',
              color:'black', fontWeight:800, fontSize:'15px',
              minHeight:'48px',
              opacity:saving ? 0.7 : 1, transition:'background 0.2s', marginBottom:'24px',
            }}
          >
            {saving ? 'Salvando…' : saved ? '✓ Salvo!' : 'Salvar currículo'}
          </button>
        </form>

        {/* ── Indicação ── */}
        {athleteId && <IndicacaoSection athleteId={athleteId} />}

        <div>
          <Link href="/ranking" className="action-btn" style={{ justifyContent:'center', textAlign:'center' }}>
            Ver ranking geral →
          </Link>
        </div>
      </div>
      <AtletaBottomNav />

      {/* ── Modal do card gerado ── */}
      {cardModal && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.97)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: '24px 20px',
            paddingTop: 'max(24px, env(safe-area-inset-top))',
            paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
          }}
        >
          <p style={{
            color: 'rgba(255,255,255,0.7)', marginBottom: '16px',
            textAlign: 'center', fontSize: '13px', fontWeight: 600,
            lineHeight: 1.5,
          }}>
            Seu card · pronto para compartilhar
          </p>

          <img
            src={cardModal}
            alt="Card compartilhável do atleta"
            style={{
              width: 'min(240px, 60vw, calc((100dvh - 260px) * 5 / 8))',
              aspectRatio: '5 / 8',
              borderRadius: '16px',
              boxShadow: '0 0 60px rgba(0,255,136,0.25), 0 20px 60px rgba(0,0,0,0.8)',
              display: 'block',
            }}
          />

          {/* Celular: Web Share API (Instagram/WhatsApp) · Desktop: baixa o PNG */}
          <button
            onClick={async () => {
              if (!cardFile) return
              await compartilharStory(
                cardFile,
                `Meu card no MeuCraque! ${meta.posicao ?? ''}`.trim(),
                `https://www.meucraque.com/jogador/${uid}`,
              )
            }}
            style={{
              marginTop: '20px',
              display: 'block', width: 'min(300px, 85vw)',
              padding: '16px', borderRadius: '14px', textAlign: 'center',
              background: 'linear-gradient(135deg,#00e87a,#b3f737)',
              color: '#020d04', fontWeight: 900, fontSize: '16px',
              border: 'none', cursor: 'pointer', 
            }}
          >
            {cardFile && podeCompartilharArquivo(cardFile) ? '📲 Compartilhar no Instagram / WhatsApp' : '⬇ Baixar card (PNG)'}
          </button>

          <button
            onClick={() => { setCardModal(''); setCardFile(null) }}
            style={{
              marginTop: '14px', background: 'none', border: 'none',
              color: 'rgba(255,255,255,0.3)', fontSize: '14px',
              cursor: 'pointer', 
              padding: '8px 24px',
            }}
          >
            Fechar
          </button>
        </div>
      )}

      {/* ── Banner questionário concluído ── */}
      {showQuestBanner && (
        <div style={{
          position: 'fixed', bottom: 88, left: '50%', transform: 'translateX(-50%)',
          zIndex: 999, width: 'calc(100% - 40px)', maxWidth: 380,
          background: 'linear-gradient(135deg,#00c864,#b3f737)',
          borderRadius: 16, padding: '14px 18px',
          display: 'flex', alignItems: 'center', gap: 12,
          boxShadow: '0 8px 32px rgba(0,255,136,0.4)',
          animation: 'fadeUp .3s ease forwards',
        }}>
          <span style={{ fontSize: 22, flexShrink: 0 }}>⚡</span>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 900, color: '#020d04' }}>
              Questionário concluído!
            </p>
            <p style={{ margin: 0, fontSize: 12, color: 'rgba(0,0,0,0.6)', fontWeight: 600 }}>
              Questionário salvo no seu perfil
            </p>
          </div>
        </div>
      )}
    </main>
  )
}

export default function AtletaPerfilPage() {
  return (
    <Suspense fallback={
      <main className="mc-screen" style={{ background:'#020d04', minHeight:'100dvh', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ width:40, height:40, borderRadius:'50%', border:'3px solid rgba(0,255,136,0.15)', borderTopColor: 'var(--mc-accent)', animation:'spin .8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </main>
    }>
      <AtletaPerfilContent />
    </Suspense>
  )
}

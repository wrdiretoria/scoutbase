'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'

type Talent = { atletaId: string; nome: string; posicao: string; cidade: string; fotos: string[]; ts: string; tipo: string }
export default function DiscoveryShelves({ city = '' }: { city?: string }) {
  const [talents, setTalents] = useState<Talent[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/landing/livefeed?limit=24', { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Falha na vitrine')
        const data = await response.json() as { events?: Talent[] }
        if (!Array.isArray(data.events)) throw new Error('Resposta inválida')
        const unique = new Map<string, Talent>()
        for (const item of [...data.events].sort((a,b)=>Date.parse(b.ts)-Date.parse(a.ts))) {
          if (!item.nome?.trim() || item.nome.trim() === 'Atleta' || !item.atletaId) continue
          if (!unique.has(item.atletaId)) unique.set(item.atletaId,item)
        }
        if (!controller.signal.aborted) setTalents([...unique.values()].slice(0,8))
      }).catch(()=>{if(!controller.signal.aborted){setTalents([]);setFailed(true)}})
    return ()=>controller.abort()
  }, [])
  function shelf(title: string, items: Talent[], href: string) {
    return <section className={styles.talentShelf} aria-label={title}>
      <div className={styles.shelfHeading}><h2>{title}</h2><Link href={href}>Ver todos <CommunityIcon name="arrow" size={15}/></Link></div>
      <div className={styles.talentRow}>{items.map(item=>{
        const photo = item.fotos?.find(url=>/^https?:\/\//i.test(url))
        return <Link className={styles.talentCard} href={'/jogador/'+item.atletaId} key={item.atletaId}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={item.nome} width={150} height={180} loading="lazy" decoding="async"/>
          ) : <span className={styles.talentInitial}>{item.nome.slice(0,1)}</span>}
          <div><strong>{item.nome}</strong><span>{item.posicao || 'Atleta'}</span>{item.cidade && <small>{item.cidade}</small>}</div>
        </Link>
      })}</div>
    </section>
  }
  const regional = city ? (talents??[]).filter(item=>item.cidade?.trim().toLocaleLowerCase('pt-BR')===city.trim().toLocaleLowerCase('pt-BR')) : []
  return <div className={styles.discoveryShelves}>
    {talents === null ? <section className={styles.talentShelf} aria-label="Carregando talentos"><div className={styles.shelfHeading}><h2>Talentos da comunidade</h2></div><div className={styles.talentSkeleton} role="status" aria-label="Carregando perfis"><span/><span/><span/></div></section>
      : talents.length > 0 ? shelf('Talentos da comunidade',talents,'/ranking') : <div className={styles.shelfInvitation}><CommunityIcon name="user"/><div><strong>{failed?'Explore os talentos do MeuCraque':'Seu talento merece ser visto.'}</strong><p>Conheça os perfis e mostre seu futebol.</p></div><Link href="/ranking" aria-label="Explorar atletas"><CommunityIcon name="arrow"/></Link></div>}
    {regional.length > 0 && shelf('Atletas da sua região',regional,'/ranking?q='+encodeURIComponent(city))}
    <div className={styles.discoveryEntry}><span><CommunityIcon name="target" size={26}/></span><div><strong>Seu próximo passo no futebol</strong><p>Descubra oportunidades e pessoas que fazem o jogo acontecer.</p></div><Link href="/vagas" aria-label="Ver oportunidades"><CommunityIcon name="arrow"/></Link></div>
  </div>
}

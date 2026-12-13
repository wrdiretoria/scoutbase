import Image from 'next/image'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase'
import { getFeaturedTalents, canOptimizePhoto } from '@/lib/featured-talents'
import styles from './VitrineInfinita.module.css'

type Opportunity = { id: string; title: string; category: string | null; city: string | null }

export default async function VitrineInfinita() {
  const [{ talents }, opportunitiesResult] = await Promise.all([
    getFeaturedTalents(),
    createAdminClient().from('opportunities').select('id,title,category,city').eq('status', 'open').order('created_at', { ascending: false }).limit(8),
  ])
  const opportunities = (opportunitiesResult.data ?? []) as Opportunity[]
  const cards: React.ReactNode[] = []

  talents.forEach((athlete, index) => {
    cards.push(
      <Link key={`athlete-${athlete.id}`} href={`/jogador/${athlete.id}`} className={`${styles.card} ${index % 3 === 0 ? styles.tall : ''}`}>
        <span className={styles.badge}>{index < 3 ? 'NOVO TALENTO' : 'ATLETA'}</span>
        <Image src={athlete.foto!} alt={athlete.nome} width={420} height={index % 3 === 0 ? 560 : 420} sizes="(max-width: 700px) 50vw, 320px" loading="lazy" unoptimized={!canOptimizePhoto(athlete.foto!)} />
        <span className={styles.body}><strong>{athlete.nome}</strong><small>{[athlete.categoria, athlete.posicao].filter(Boolean).join(' · ')}</small>{athlete.cidade && <small>{athlete.cidade}</small>}<em>Ver perfil →</em></span>
      </Link>,
    )
    const opportunity = opportunities[index]
    if (opportunity) {
      cards.push(
        <Link key={`opportunity-${opportunity.id}`} href={`/vagas#vaga-${opportunity.id}`} className={`${styles.card} ${styles.opportunity}`}>
          <span className={styles.badgeGold}>PENEIRA ABERTA</span>
          <span className={styles.icon}>🏆</span>
          <span className={styles.body}><strong>{opportunity.title}</strong><small>{[opportunity.category, opportunity.city].filter(Boolean).join(' · ')}</small><em>Ver oportunidade →</em></span>
        </Link>,
      )
    }
    if (index === 1) cards.push(<Link key="cta-scout" href="/scout/cadastro" className={`${styles.card} ${styles.cta}`}><span className={styles.badge}>SCOUT</span><span className={styles.icon}>🔭</span><span className={styles.body}><strong>Busque atletas grátis</strong><small>Filtre por categoria, posição e cidade.</small><em>Criar conta →</em></span></Link>)
    if (index === 3) cards.push(<Link key="cta-escolinha" href="/clube/cadastro" className={`${styles.card} ${styles.ctaAlt}`}><span className={styles.badge}>ESCOLINHA</span><span className={styles.icon}>👟</span><span className={styles.body}><strong>Cadastre sua turma</strong><small>Mostre seus talentos para o Brasil.</small><em>Começar →</em></span></Link>)
    if (index === 5) cards.push(<Link key="cta-atleta" href="/cadastro" className={`${styles.card} ${styles.cta}`}><span className={styles.badge}>GRÁTIS</span><span className={styles.icon}>⚽</span><span className={styles.body}><strong>Crie seu perfil</strong><small>Foto, posição, cidade e seus melhores lances.</small><em>Mostre seu jogo →</em></span></Link>)
  })

  if (!cards.length) {
    cards.push(<Link key="empty-athlete" href="/cadastro" className={`${styles.card} ${styles.cta}`}><span className={styles.badge}>COMECE AGORA</span><span className={styles.icon}>⚽</span><span className={styles.body}><strong>Seja um dos primeiros talentos</strong><small>Crie seu perfil grátis e apareça aqui.</small><em>Criar perfil →</em></span></Link>)
    cards.push(<Link key="empty-opportunity" href="/vagas" className={`${styles.card} ${styles.opportunity}`}><span className={styles.badgeGold}>OPORTUNIDADES</span><span className={styles.icon}>🏆</span><span className={styles.body}><strong>Peneiras e vagas</strong><small>Clubes e escolinhas verificadas anunciam aqui.</small><em>Ver vagas →</em></span></Link>)
  }

  return <section aria-label="Vitrine do futebol de base" className={styles.section}>
    <div className={styles.heading}><h2>Para você</h2><Link href="/ranking">Ver atletas →</Link></div>
    <div className={styles.masonry}>{cards}</div>
    <div className={styles.more}><Link href="/ranking">Carregar mais atletas</Link><Link href="/vagas">Ver peneiras</Link></div>
  </section>
}

'use client'
import { useState } from 'react'
import Link from 'next/link'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'
export default function OpportunitySpotlight({ mediaHref, trainer }: { mediaHref: string; trainer: boolean }) {
  const [slide, setSlide] = useState(0)
  const slides = [
    { kicker:'SEU PRÓXIMO PASSO', title:'Oportunidades no futebol', text:'Explore peneiras e vagas publicadas na comunidade.', action:'Ver oportunidades', href:'/vagas' },
    { kicker:trainer ? 'COMPARTILHE SUA EXPERIÊNCIA' : 'SEU FUTEBOL EM PRIMEIRO PLANO', title:trainer ? 'Mostre seu trabalho' : 'Mostre seu jogo', text:trainer ? 'Apresente sua metodologia e seus conteúdos no seu currículo.' : 'Reúna os links dos seus melhores lances em um só perfil.', action:trainer ? 'Atualizar currículo' : 'Adicionar meus lances', href:mediaHref },
  ]
  const current = slides[slide]
  return <section className={styles.spotlight} aria-label="Destaques do MeuCraque" aria-roledescription="carrossel">
    <div className={styles.spotlightPhoto} aria-hidden="true" />
    <div className={styles.spotlightCopy}><small>{current.kicker}</small><h1>{current.title}</h1><p>{current.text}</p>
      <Link href={current.href}>{current.action}<CommunityIcon name="arrow" size={19}/></Link>
    </div>
    <div className={styles.dots} aria-label="Escolher destaque">{slides.map((item,index)=><button type="button" key={item.href} onClick={()=>setSlide(index)} aria-label={item.title} aria-pressed={slide===index}><span /></button>)}</div>
  </section>
}

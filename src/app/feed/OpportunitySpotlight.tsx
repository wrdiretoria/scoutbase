'use client'
import { useState } from 'react'
import Link from 'next/link'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'
export default function OpportunitySpotlight({ mediaHref, trainer, athlete, guest=false }: { mediaHref: string; trainer: boolean; athlete: boolean; guest?:boolean }) {
  const [slide, setSlide] = useState(0)
  const slides = [
    ...(guest?[{kicker:'SEU FUTEBOL. SUA HISTÓRIA.',title:'Mostre seu jogo',text:'Sua identidade esportiva, seus melhores lances e novas conexões no futebol.',action:'Criar meu perfil',href:'/cadastro'}]:[]),
    { kicker:'SEU PRÓXIMO PASSO', title:'Oportunidades no futebol', text:'Explore peneiras e vagas publicadas na comunidade.', action:'Ver oportunidades', href:'/vagas' },
    { kicker:trainer ? 'COMPARTILHE SUA EXPERIÊNCIA' : athlete ? 'SEU FUTEBOL EM PRIMEIRO PLANO' : 'CONHEÇA A COMUNIDADE', title:trainer ? 'Mostre seu trabalho' : athlete ? 'Mostre seu jogo' : 'Encontre novos talentos', text:trainer ? 'Apresente sua metodologia e seus conteúdos no seu currículo.' : athlete ? 'Reúna os links dos seus melhores lances em um só perfil.' : 'Busque por categoria, posição e região e conheça o jogo de cada atleta.', action:trainer ? 'Atualizar currículo' : athlete ? 'Adicionar meus lances' : 'Explorar atletas', href:trainer || athlete ? mediaHref : '/ranking' },
  ]
  const current = slides[slide]
  return <section className={styles.spotlight} aria-label="Destaques do MeuCraque" aria-roledescription="carrossel">
    <link rel="preload" as="image" href="/_next/image?url=%2Fimages%2Fhero-player-faithful.png&w=1080&q=75"/>
    <div className={styles.spotlightPhoto} aria-hidden="true" />
    <span className={styles.illustrationLabel}>Imagem ilustrativa</span>
    <div className={styles.spotlightCopy}><small>{current.kicker}</small><h1>{current.title}</h1><p>{current.text}</p>
      <Link href={current.href}>{current.action}<CommunityIcon name="arrow" size={19}/></Link>
    </div>
    <div className={styles.dots} aria-label="Escolher destaque">{slides.map((item,index)=><button type="button" key={item.href} onClick={()=>setSlide(index)} aria-label={item.title} aria-pressed={slide===index}><span /></button>)}</div>
  </section>
}


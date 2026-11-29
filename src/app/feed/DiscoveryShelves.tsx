'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'
type Talent={id:string;nome:string;posicao:string;cidade:string;categoria:string|null;foto:string|null}
export default function DiscoveryShelves({city=''}:{city?:string}){
  const [talents,setTalents]=useState<Talent[]|null>(null)
  const [regional,setRegional]=useState<Talent[]>([])
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    const read=async(url:string)=>{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw new Error('Vitrine indisponível');const data=await response.json();if(!Array.isArray(data.talents))throw new Error('Resposta inválida');return data.talents as Talent[]}
    read('/api/landing/talents').then(data=>{if(!controller.signal.aborted)setTalents(data)}).catch(()=>{if(!controller.signal.aborted){setTalents([]);setFailed(true)}})
    if(city.trim())read('/api/landing/talents?city='+encodeURIComponent(city)).then(data=>{if(!controller.signal.aborted)setRegional(data)}).catch(()=>{})
    return()=>controller.abort()
  },[city])
  function shelf(title:string,items:Talent[],href:string){return <section className={styles.talentShelf} aria-label={title}>
    <div className={styles.shelfHeading}><h2>{title}</h2><Link href={href}>Ver todos <CommunityIcon name="arrow" size={15}/></Link></div>
    <div className={styles.talentRow}>{items.map(item=><Link className={styles.talentCard} href={'/jogador/'+item.id} key={item.id}>
      {item.foto&&/^https?:\/\//i.test(item.foto)?(
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.foto} alt={item.nome} width={150} height={180} loading="lazy" decoding="async"/>
      ):<span className={styles.talentInitial}>{item.nome.slice(0,1)}</span>}
      <div><strong>{item.nome}</strong><span>{[item.categoria,item.posicao].filter(Boolean).join(' · ')}</span>{item.cidade&&<small>{item.cidade}</small>}</div>
    </Link>)}</div>
  </section>}
  return <div className={styles.discoveryShelves}>
    {talents===null?<section aria-label="Carregando talentos"><div className={styles.shelfHeading}><h2>Novos talentos</h2></div><div className={styles.talentSkeleton} role="status" aria-label="Carregando perfis"><span/><span/><span/></div></section>:talents.length?shelf('Novos talentos',talents,'/ranking?ordem=novos'):<div className={styles.shelfInvitation}><CommunityIcon name="user"/><div><strong>{failed?'Explore os talentos do MeuCraque':'Seu talento merece ser visto.'}</strong><p>Conheça os perfis e mostre seu futebol.</p></div><Link href="/ranking" aria-label="Explorar atletas"><CommunityIcon name="arrow"/></Link></div>}
    {regional.length>0&&shelf('Atletas da sua região',regional,'/ranking?cidade='+encodeURIComponent(city))}
  </div>
}

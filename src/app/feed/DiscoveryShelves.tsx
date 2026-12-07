import Image from 'next/image'
import Link from 'next/link'
import { getFeaturedTalents, canOptimizePhoto, type FeaturedTalent } from '@/lib/featured-talents'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'

export default async function DiscoveryShelves({city=''}:{city?:string}){
  const [all,regional]=await Promise.all([getFeaturedTalents(),city.trim()?getFeaturedTalents(city):Promise.resolve(null)])
  function shelf(title:string,items:FeaturedTalent[],href:string){return <section className={styles.talentShelf} aria-label={title}>
    <div className={styles.shelfHeading}><h2>{title}</h2><Link href={href}>Ver todos <CommunityIcon name="arrow" size={15}/></Link></div>
    <div className={styles.talentRow}>{items.map(item=><Link prefetch={false} className={styles.talentCard} href={'/jogador/'+item.id} key={item.id}>
      <Image src={item.foto!} alt={item.nome} width={150} height={180} sizes="150px" loading="lazy" unoptimized={!canOptimizePhoto(item.foto!)}/>
      <div><strong>{item.nome}</strong><span>{[item.categoria,item.posicao].filter(Boolean).join(' · ')}</span>{item.cidade&&<small>{item.cidade}</small>}</div>
    </Link>)}</div>
  </section>}
  return <div className={styles.discoveryShelves}>
    {all.talents.length?shelf('Novos talentos',all.talents,'/ranking?ordem=novos'):<div className={styles.shelfInvitation}><CommunityIcon name="user"/><div><strong>{all.unavailable?'Explore os talentos do MeuCraque':'Seu talento merece ser visto.'}</strong><p>Adicione sua foto e complete seu perfil esportivo para apresentar seu jogo.</p></div><Link href="/ranking" aria-label="Explorar atletas"><CommunityIcon name="arrow"/></Link></div>}
    {!!regional?.talents.length&&shelf('Atletas da sua região',regional.talents,'/ranking?cidade='+encodeURIComponent(city))}
  </div>
}

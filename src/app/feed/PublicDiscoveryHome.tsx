import Link from 'next/link'
import FeedCenter from './FeedCenter'
import FeedStories from './FeedStories'
import DiscoveryShelves from './DiscoveryShelves'
import CommunityIcon from './CommunityIcon'
import OpportunitySpotlight from './OpportunitySpotlight'
import OpportunityShelf from './OpportunityShelf'
import PwaInstallBanner from '@/components/IosPwaPrompt'
import styles from './LoggedHome.module.css'

export default function PublicDiscoveryHome(){
  return <main className={styles.page}>
    <header className={styles.header}><div className={styles.headerInner}>
      <Link href="/" className={styles.brand} aria-label="MeuCraque, início">⚽ meu<strong>craque</strong></Link>
      <form action="/ranking" className={styles.search} role="search"><CommunityIcon name="search" size={20}/><input name="q" aria-label="Buscar participantes" placeholder="Atletas, posições ou ID"/><button>Buscar</button></form>
      <div className={styles.headerActions}><Link href="/ranking" className={styles.mobileSearch} aria-label="Buscar"><CommunityIcon name="search"/></Link><Link href="/login">Entrar</Link></div>
    </div></header>
    <div className={styles.layout}>
      <aside className={styles.leftRail}><nav className={styles.sideNav} aria-label="Descobrir no MeuCraque">
        <Link href="/ranking"><CommunityIcon name="user"/>Atletas</Link><Link href="/treinadores"><CommunityIcon name="trophy"/>Treinadores</Link><Link href="/scouts"><CommunityIcon name="scout"/>Scouts</Link><Link href="/vagas"><CommunityIcon name="club"/>Oportunidades</Link>
        <Link href="/cadastro" className={styles.publish}><CommunityIcon name="plus"/>Criar meu perfil</Link>
      </nav></aside>
      <div className={styles.center}>
        <PwaInstallBanner/>
        <OpportunitySpotlight mediaHref="/cadastro" trainer={false} athlete={false} guest/>
        <div className={styles.storyBand}><FeedStories compact user={null}/></div>
        <DiscoveryShelves/>
        <OpportunityShelf/>
        <h2 style={{fontSize:21}}>Acontecendo na comunidade</h2>
        <FeedCenter cardStyle={{}} currentUser={null}/>
      </div>
      <aside className={styles.rightRail}><section className={styles.railCard}><span className={styles.eyebrow}>MOSTRE SEU JOGO</span><h2>Seu futebol tem uma história.</h2><p>Organize seus lances, compartilhe seu perfil e conheça pessoas do futebol.</p><Link href="/cadastro" className={styles.railCta}>Criar meu perfil <CommunityIcon name="arrow"/></Link></section><footer className={styles.footer}><Link href="/termos">Termos de uso</Link><Link href="/demo?view=onze">Conhecer a demonstração</Link></footer></aside>
    </div>
    <nav className={styles.mobileDock} aria-label="Navegação principal"><Link href="/" aria-current="page"><CommunityIcon name="home"/>Home</Link><Link href="/ranking"><CommunityIcon name="search"/>Explorar</Link><Link href="/login?next=%2Fperfil"><CommunityIcon name="user"/>Perfil</Link></nav>
  </main>
}

import CommunityTotal from '@/components/CommunityTotal'
import { demoSquad } from '@/lib/demo-seed'
import Link from 'next/link'
import PublicActivityFeed from './PublicActivityFeed'
import FeedStories from './FeedStories'
import DiscoveryShelves from './DiscoveryShelves'
import CommunityIcon from './CommunityIcon'
import OpportunitySpotlight from './OpportunitySpotlight'
import OpportunityShelf from './OpportunityShelf'
import SuggestionBox from './SuggestionBox'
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
        <section aria-label="Demonstração com perfis fictícios" className={styles.railCard} style={{marginBottom:16}}><strong style={{color:'var(--mc-accent)',fontSize:12}}>DEMONSTRAÇÃO · PERFIS FICTÍCIOS</strong><h2 style={{fontSize:20,margin:'6px 0'}}>Veja como seu perfil pode ficar</h2><p style={{margin:'6px 0'}}>Explore exemplos de currículo e lances organizados. Estes perfis não são membros reais.</p><div style={{display:'flex',flexWrap:'wrap',gap:12}}>{demoSquad.slice(0,3).map(profile=><Link key={profile.id} href={'/demo/perfil/'+profile.id}>{profile.name} · {profile.position}</Link>)}</div><Link href="/demo?view=onze" className={styles.railCta}>Explorar demonstração →</Link><CommunityTotal/></section>
        <OpportunitySpotlight mediaHref="/cadastro" trainer={false} athlete={false} guest/>
        <div className={`${styles.storyBand} ${styles.publicStoryBand}`}><div className={styles.publicStoryArea}><FeedStories compact user={null}/></div><nav className={styles.quickCircles} aria-label="Descobrir na comunidade"><Link href="/ranking"><span><CommunityIcon name="user" size={27}/></span>Atletas</Link><Link href="/treinadores"><span><CommunityIcon name="trophy" size={27}/></span>Treinadores</Link><Link href="/scouts"><span><CommunityIcon name="scout" size={27}/></span>Scouts</Link><Link href="/vagas"><span><CommunityIcon name="club" size={27}/></span>Oportunidades</Link></nav></div>
        <DiscoveryShelves/>
        <OpportunityShelf/>
        <h2 style={{fontSize:21}}>Novidades da comunidade</h2>
        <PublicActivityFeed/>
        <section className={styles.railCard} aria-label="Como funciona o MeuCraque"><h2>Seu perfil, suas escolhas.</h2><p>Monte seu currículo esportivo, organize seus vídeos por link e compartilhe seu jogo. Para atletas menores de idade, o cadastro exige a declaração do responsável legal.</p><p>As mensagens internas exigem maioridade confirmada dos dois participantes.</p><Link href="/sobre" className={styles.railCta}>Conheça o MeuCraque e suas regras →</Link></section>
      </div>
      <aside className={styles.rightRail}><section className={styles.railCard}><span className={styles.eyebrow}>MOSTRE SEU JOGO</span><h2>Seu futebol tem uma história.</h2><p>Organize seus lances, compartilhe seu perfil e conheça pessoas do futebol.</p><Link href="/cadastro" className={styles.railCta}>Criar meu perfil <CommunityIcon name="arrow"/></Link></section><SuggestionBox/><footer className={styles.footer}><Link href="/sobre">Sobre o MeuCraque</Link><Link href="/termos">Termos e privacidade</Link><Link href="/demo?view=onze">Conhecer a demonstração</Link></footer></aside>
    </div>
    <nav className={styles.mobileDock} aria-label="Navegação principal"><Link href="/" aria-current="page"><CommunityIcon name="home"/>Home</Link><Link href="/ranking"><CommunityIcon name="search"/>Explorar</Link><Link href="/login?next=%2Fperfil"><CommunityIcon name="user"/>Perfil</Link></nav>
  </main>
}

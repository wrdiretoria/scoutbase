import Link from 'next/link'
import FeedCenter from './FeedCenter'
import FeedStories from './FeedStories'
import VisitNotifications from './VisitNotifications'
import QuickConnectButton from './QuickConnectButton'
import PwaInstallBanner from '@/components/IosPwaPrompt'
import CommunityIcon, { type CommunityIconName } from './CommunityIcon'
import OpportunitySpotlight from './OpportunitySpotlight'
import DiscoveryShelves from './DiscoveryShelves'
import OpportunityShelf from './OpportunityShelf'
import SuggestionBox from './SuggestionBox'
import styles from './LoggedHome.module.css'

type Props = { user: { id: string; nome: string; avatarUrl: string | null }; role: string | undefined; city?: string }
export default function LoggedHome({ user, role, city }: Props) {
  const athlete = role === 'atleta'
  const trainer = role === 'treinador'
  const journey = athlete ? '/atleta/evolucao' : trainer ? '/treinador/caminhada' : null
  const journeyLabel = trainer ? 'Minha caminhada' : 'Minha evolução'
  const mediaHref = athlete ? '/atleta/perfil#highlights' : trainer ? '/treinador/curriculo#redes' : '/perfil'
  const roleLabel = ({ atleta:'Atleta', treinador:'Treinador', scout:'Scout', clube:'Instituição' } as Record<string,string>)[role ?? ''] ?? 'Membro da comunidade'
  const items: { href:string; label:string; icon:CommunityIconName }[] = [{ href:'/', label:'Home', icon:'home' }, ...(journey ? [{ href:journey, label:journeyLabel, icon:'trend' as const }] : []), { href:'/perfil', label:'Perfil', icon:'user' }]
  const initials = user.nome.split(' ').slice(0,2).map(word=>word[0]??'').join('')
  return <main className={styles.page}>
    <header className={styles.header}><div className={styles.headerInner}>
      <Link href="/" className={styles.brand} aria-label="MeuCraque, Home"><span aria-hidden="true">⚽</span><span>meu<strong>craque</strong></span></Link>
      <form action="/ranking" className={styles.search} role="search"><CommunityIcon name="search" size={19}/><input name="q" aria-label="Buscar participantes por nome, posição ou ID" placeholder="Busque seu próximo talento"/><button aria-label="Buscar" type="submit">Buscar</button></form>
      <div className={styles.headerActions}><Link href="/ranking" className={styles.mobileSearch} aria-label="Buscar participantes"><CommunityIcon name="search" size={24}/></Link><VisitNotifications ownerId={user.id} icon={<CommunityIcon name="bell" size={25}/>}/><Link href="/mensagens" aria-label="Mensagens"><CommunityIcon name="message" size={25}/></Link></div>
    </div></header>
    <div className={styles.layout}>
      <aside className={styles.leftRail}>
        <Link href="/perfil" className={styles.identity}>{user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" width={68} height={68} decoding="async" />
        ) : <span className={styles.avatarFallback}>{initials}</span>}<strong>{user.nome}</strong><small>{roleLabel}</small><span className={styles.identityLink}>Ver meu perfil <CommunityIcon name="arrow" size={15}/></span></Link>
        <nav className={styles.sideNav} aria-label="Navegação principal">{items.map(item=><Link key={item.href} href={item.href} aria-current={item.href==='/'?'page':undefined}><CommunityIcon name={item.icon}/>{item.label}</Link>)}
          <div className={styles.navDivider}/><Link href="/ranking"><CommunityIcon name="search"/>Explorar atletas</Link><Link href="/vagas"><CommunityIcon name="target"/>Oportunidades</Link><Link href="/treinadores"><CommunityIcon name="trophy"/>Treinadores</Link><Link href="/scouts"><CommunityIcon name="scout"/>Scouts</Link>
          <Link href="#feed-composer" className={styles.publish}><CommunityIcon name="plus"/>Publicar</Link>
        </nav>
        <p className={styles.railSignature}>Seu futebol. Suas conexões.<br/>Seu próximo passo.</p>
      </aside>
      <div className={styles.center}>
        <PwaInstallBanner/>
        <OpportunitySpotlight mediaHref={mediaHref} trainer={trainer} athlete={athlete}/>
        <div className={styles.storyBand}><div className={styles.storyArea}><FeedStories compact user={{id:user.id,name:user.nome,avatarUrl:user.avatarUrl}}/></div>
          <nav className={styles.quickCircles} aria-label="Descobrir na comunidade">
            <Link href="/ranking"><span><CommunityIcon name="user" size={27}/></span>Atletas</Link>
            <Link href="/treinadores"><span><CommunityIcon name="trophy" size={27}/></span>Treinadores</Link>
            <Link href="/scouts"><span><CommunityIcon name="scout" size={27}/></span>Scouts</Link>
            <Link href="/vagas"><span><CommunityIcon name="club" size={27}/></span>Oportunidades</Link>
          </nav>
        </div>
        <DiscoveryShelves city={city}/>
        <OpportunityShelf/>
        <FeedCenter cardStyle={{}} currentUser={user} enhanced mediaHref={mediaHref}/>
      </div>
      <aside className={styles.rightRail}>
        <section className={styles.railCard}><span className={styles.eyebrow}>NOVAS POSSIBILIDADES</span><h2>O futebol se conecta aqui.</h2><p>Encontre pessoas, acompanhe o trabalho da comunidade e descubra seu próximo passo.</p><Link href="/vagas" className={styles.railCta}>Explorar oportunidades <CommunityIcon name="arrow" size={17}/></Link></section>
        <section className={styles.railCard}><div className={styles.sectionTitle}><h2>Quem está por aqui</h2><Link href="/ranking" aria-label="Explorar participantes"><CommunityIcon name="arrow" size={18}/></Link></div><QuickConnectButton/></section>
        {journey && <Link href={journey} className={styles.journey}><span className={styles.journeyIcon}><CommunityIcon name="trend" size={24}/></span><strong>{journeyLabel}</strong><p>Uma tarefa de cada vez.<br/>Veja seu próximo objetivo.</p><span>Continuar <CommunityIcon name="arrow" size={17}/></span></Link>}
        <SuggestionBox/><footer className={styles.footer}><Link href="/termos">Termos de uso</Link><span>© MeuCraque</span></footer>
      </aside>
    </div>
    <nav className={styles.mobileDock} aria-label="Navegação principal">{items.map(item=><Link key={item.href} href={item.href} aria-current={item.href==='/'?'page':undefined}><CommunityIcon name={item.icon} size={24}/><span>{item.label}</span></Link>)}</nav>
  </main>
}


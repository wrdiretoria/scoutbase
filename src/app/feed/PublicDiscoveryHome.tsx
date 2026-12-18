import Link from 'next/link'
import PublicActivityFeed from './PublicActivityFeed'
import FeedStories from './FeedStories'
import PublicFootballShelves from './PublicFootballShelves'
import CommunityIcon from './CommunityIcon'
import SuggestionBox from './SuggestionBox'
import PwaInstallBanner from '@/components/IosPwaPrompt'
import styles from './LoggedHome.module.css'

import './discovery.css'

const groups = [
  ['Atletas','atletas','user'], ['Treinadores','treinadores','trophy'],
  ['Scouts','scouts','scout'], ['Clubes','clubes','club'],
  ['Escolinhas','escolinhas','target'], ['Oportunidades','oportunidades','trend']
] as const

export default function PublicDiscoveryHome(){
  return <main className={styles.page} id="mcHome">
    <header><div className="wrap top">
      <Link href="/" className={styles.brand} aria-label="MeuCraque, início">⚽ meu<strong>craque</strong></Link>
      <form action="/ranking" role="search"><CommunityIcon name="search" size={19}/><input name="q" aria-label="Buscar participantes" placeholder="Atletas, posições ou ID"/><button aria-label="Buscar"><CommunityIcon name="arrow"/></button></form>
      <Link href="/login">Entrar</Link><Link className="cta" href="/cadastro">Criar perfil</Link>
    </div></header>
    <div className="wrap">
      <nav className="side" aria-label="Principal"><a href="/" aria-current="page"><CommunityIcon name="home"/>Início</a>{groups.map(([label,id,icon])=><a key={id} href={"#"+id}><CommunityIcon name={icon}/>{label}</a>)}<Link href="/ranking">Ranking</Link><a href="#comunidade">Comunidade</a><a href="#como">Como funciona</a><Link className="cta" href="/cadastro">+ Criar perfil grátis</Link></nav>
      <PwaInstallBanner/>
      <section className="hero">
        
        <h1>Mostre seu talento<br/>para o mundo<br/><em>do futebol</em></h1><ul><li>Crie seu perfil esportivo</li><li>Divulgue seus melhores lances</li><li>Encontre oportunidades</li></ul>
        <Link className="cta" href="/cadastro">Criar meu perfil grátis <CommunityIcon name="arrow" size={18}/></Link>
        <span>Imagem ilustrativa</span>
      </section>
      <nav id="explorar" aria-label="Categorias">{groups.map(([label,id,icon])=><a key={id} href={'#'+id}><CommunityIcon name={icon} size={26}/>{label}</a>)}</nav>
      <PublicFootballShelves/>
      <div className="community" id="comunidade">
        <div><h2>Comunidade</h2>
          <div className={styles.publicStoryArea}><FeedStories compact user={null}/></div>
          <PublicActivityFeed/>
        </div>
        <aside><section id="como"><h2>Como funciona</h2>
          <ol><li><b>Crie seu perfil</b>Escolha seu papel no futebol. Atletas menores de idade precisam da declaração do responsável legal.</li>
          <li><b>Mostre seu jogo</b>Organize seu currículo esportivo e adicione links dos seus melhores lances.</li>
          <li><b>Encontre oportunidades</b>Busque vagas por categoria e cidade. As mensagens internas exigem maioridade confirmada de ambos.</li></ol>
          <Link href="/cadastro" className="cta">Criar meu perfil grátis</Link>
        </section><SuggestionBox/></aside>
      </div>
      <footer><div>© {new Date().getFullYear()} MeuCraque</div>
        <div><b>Institucional</b><Link href="/sobre">Sobre o MeuCraque</Link><Link href="/termos">Termos e privacidade</Link></div>
        <div><b>Descobrir</b><Link href="/ranking">Ranking</Link><Link href="/vagas">Oportunidades</Link><Link href="/demo?view=onze">Exemplo de perfil</Link></div>
        <div><b>Minha conta</b><Link href="/cadastro">Criar perfil</Link><Link href="/login">Entrar</Link><Link href="/login?next=%2Fperfil">Meu perfil</Link></div>
      </footer>
    </div>
    <nav className={styles.mobileDock} aria-label="Navegação principal"><Link href="/" aria-current="page"><CommunityIcon name="home"/>Home</Link><Link href="/ranking"><CommunityIcon name="search"/>Explorar</Link><Link href="/login?next=%2Fperfil"><CommunityIcon name="user"/>Perfil</Link></nav>
  </main>
}

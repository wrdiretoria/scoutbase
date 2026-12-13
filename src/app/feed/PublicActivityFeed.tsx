import Image from 'next/image'
import Link from 'next/link'
import { getPublicActivity } from '@/lib/public-activity'
import { canOptimizePhoto } from '@/lib/featured-talents'

export default async function PublicActivityFeed(){
  const {events,unavailable}=await getPublicActivity({days:30,limit:8})
  return <section aria-label="Novidades públicas dos últimos 30 dias" className="feedHomeStream">
    <div className="feedHomeComposer feedHomeComposerGuest"><div className="feedHomeComposerTop"><div className="feedHomeGuestAvatar" aria-hidden="true">MC</div><Link href="/login?next=%2Ffeed" className="feedHomeComposerTextarea feedHomeComposerPrompt">Compartilhe seu futebol com a comunidade</Link></div><div className="feedHomeComposerFooter"><span className="feedHomeGuestHint">Entre para publicar e acompanhar</span><Link href="/login?next=%2Ffeed" className="feedHomePublishButton">Entrar</Link></div></div>
    <p className="feedHomeGuestHint">Cadastros e avaliações recentes. As datas correspondem à atividade real.</p>
    {events.length===0?<div className="feedHomeEmpty"><p>{unavailable?'Não foi possível carregar as novidades agora. Explore os perfis enquanto tentamos novamente.':'As primeiras novidades da comunidade estão a caminho. Enquanto isso, conheça os perfis e prepare o seu.'}</p><div className="feedHomeExploreLinks"><Link href="/ranking">Explorar atletas</Link><Link href="/treinadores">Conhecer treinadores</Link><Link href="/vagas">Ver oportunidades</Link></div></div>:events.map(event=>{
      const photo=event.fotos.find(value=>{try{return new URL(value).protocol==='https:'}catch{return false}})??null
      return <article className="feedHomePost feedHomePublicPost" key={event.id}>
        <div className="feedHomePostHeader"><div className="feedHomePostIdentity"><strong><Link prefetch={false} href={'/jogador/'+event.atletaId} style={{color:'inherit',textDecoration:'none'}}>{event.nome}</Link></strong><span>Atleta · <time dateTime={event.ts}>{new Date(event.ts).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'})}</time></span></div></div>
        <div className={photo?'feedHomePostContent hasMedia':'feedHomePostContent'}><div className="feedHomePostText"><p className="feedHomePostBody">{event.tipo==='avaliacao'?'Recebeu uma avaliação esportiva.':'Criou seu perfil no MeuCraque.'}</p></div>
        {photo&&<Link prefetch={false} className="feedHomeMedia" href={'/jogador/'+event.atletaId} aria-label={'Ver perfil público de '+event.nome}><Image src={photo} alt={'Foto pública de '+event.nome} width={560} height={420} sizes="(max-width: 700px) 90vw, 560px" loading="lazy" unoptimized={!canOptimizePhoto(photo)}/></Link>}</div>
        <div className="feedHomePostActions"><Link prefetch={false} href={'/jogador/'+event.atletaId}>Ver perfil público ›</Link><Link href="/login?next=%2Ffeed">Entre para se conectar</Link></div>
      </article>
    })}
  </section>
}

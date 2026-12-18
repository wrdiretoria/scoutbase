import Link from 'next/link'
import Image from 'next/image'
import { createAdminClient } from '@/lib/supabase'
import { listAllUsers } from '@/lib/auth'
import { isConfirmedTestAccount } from '@/lib/confirmed-test-accounts'
import { getFeaturedTalents, canOptimizePhoto } from '@/lib/featured-talents'
import CommunityIcon, { type CommunityIconName } from './CommunityIcon'

type Item = { name:string; detail:string; href:string; photo?:string|null }
function Shelf({id,title,icon,items,href,action}:{
  id:string; title:string; icon:CommunityIconName; items:Item[]; href:string; action:string
}){
  return <section className="shelf" id={id}>
    <div className="heading"><h2>{title}</h2><Link href={href}>{action} →</Link></div>
    {!items.length?<p className="empty"><CommunityIcon name={icon}/>{id==="oportunidades"?"Consulte as vagas por posição, categoria e cidade.":id==="clubes"?"Apresente seu clube à comunidade.":id==="escolinhas"?"Cadastre sua escola de futebol.":"Explore a lista completa de "+title.toLowerCase()+"."}</p>:<div className="row" tabIndex={0} role="region" aria-label={title}>
      {items.map((item,index)=><Link key={item.href+item.name+index} href={item.href} className={item.photo?'tile portrait':'tile'}>
        {item.photo?<Image src={item.photo} alt="" width={360} height={440} unoptimized={!canOptimizePhoto(item.photo)}/>:<CommunityIcon name={icon} size={28}/>}
        <strong>{item.name}</strong><span>{item.detail}</span>
      </Link>)}
      <Link className="tile last" href={href}><CommunityIcon name="arrow"/>{action}</Link>
    </div>}
  </section>
}

export default async function PublicFootballShelves(){
  const admin=createAdminClient()
  const [{talents},users,clubs,jobs]=await Promise.all([
    getFeaturedTalents(),listAllUsers(admin).catch(()=>[]),
    admin.from('institutional_profiles').select('owner_id,nome,kind,cidade').eq('verification_status','verified').order('nome').limit(60),
    admin.from('opportunities').select('id,title,category,city').eq('status','open').order('created_at',{ascending:false}).limit(12)
  ])
  const professionals=(role:string)=>users.filter(u=>!isConfirmedTestAccount(u.id) && u.user_metadata?.tipo===role && typeof u.user_metadata.nome==='string' && u.user_metadata.nome.trim())
    .slice(0,12).map(u=>({name:u.user_metadata.nome,detail:role==='scout'?'Scout':'Treinador',href:role==='scout'?'/scouts':'/treinador/'+u.id}))
  const institutions=(club:boolean)=>(clubs.data??[]).filter(c=>c.nome && !isConfirmedTestAccount(c.owner_id) && (c.kind==='clube')===club)
    .slice(0,12).map(c=>({name:c.nome,detail:c.cidade,href:'/clube/'+c.owner_id}))
  return <>
    <Shelf id="atletas" title="Destaques da vitrine" icon="user" href="/ranking" action="Ver atletas" items={talents.map(a=>({name:a.nome,detail:[a.posicao,a.categoria,a.cidade].filter(Boolean).join(' · '),photo:a.foto,href:'/jogador/'+a.id}))}/>
    <Shelf id="treinadores" title="Treinadores" icon="trophy" href="/treinadores" action="Ver treinadores" items={professionals('treinador')}/>
    <Shelf id="scouts" title="Scouts" icon="scout" href="/scouts" action="Ver scouts" items={professionals('scout')}/>
    <Shelf id="clubes" title="Clubes" icon="club" href="/clube/cadastro" action="Cadastrar clube" items={institutions(true)}/>
    <Shelf id="escolinhas" title="Escolinhas" icon="target" href="/clube/cadastro" action="Cadastrar escolinha" items={institutions(false)}/>
    <Shelf id="oportunidades" title="Oportunidades" icon="trend" href="/vagas" action="Ver vagas" items={(jobs.data??[]).map(j=>({name:j.title,detail:[j.category,j.city].filter(Boolean).join(' · '),href:'/vagas#vaga-'+j.id}))}/>
  </>
}

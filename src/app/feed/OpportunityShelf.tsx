import Link from 'next/link'
import { createPublicAdminClient } from '@/lib/supabase'
import CommunityIcon from './CommunityIcon'
import styles from './LoggedHome.module.css'

export default async function OpportunityShelf(){
  const {data,error}=await createPublicAdminClient().from('opportunities').select('id,title,category,city').eq('status','open').order('created_at',{ascending:false}).limit(6)
  if(error||!data?.length)return null
  return <section className={styles.talentShelf} style={{marginBottom:24}} aria-label="Oportunidades abertas">
    <div className={styles.shelfHeading}><h2>Oportunidades no futebol</h2><Link href="/vagas">Ver todas <CommunityIcon name="arrow" size={16}/></Link></div>
    <div className={styles.talentRow}>{data.map(item=><Link key={item.id} href={'/vagas#vaga-'+item.id} className={styles.opportunityTile}><CommunityIcon name="trophy" size={28}/><strong>{item.title}</strong><span>{[item.category,item.city].filter(Boolean).join(' · ')}</span><small>Ver oportunidade →</small></Link>)}</div>
  </section>
}

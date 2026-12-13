import Link from 'next/link'
import { getPublicAthletes } from '@/lib/public-athletes'
export default async function CommunityTotal({ count }: { count?: number }) {
 let total = count
 try { total ??= (await getPublicAthletes()).length } catch { return <p><Link href="/ranking">Conheça os atletas da comunidade</Link></p> }
 return <p data-community-athletes={total} style={{fontSize:13,color:'var(--mc-muted)',margin:'10px 0'}}><Link href="/ranking" style={{color:'inherit'}}>{total} atletas na comunidade real</Link></p>
}

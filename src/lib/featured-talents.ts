import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase'

export type FeaturedTalent = { id:string; nome:string; posicao:string; cidade:string; categoria:string|null; foto:string|null }
export function isFeaturedTalent(item:FeaturedTalent):boolean {
  if (!item.nome?.trim() || !item.posicao?.trim() || item.posicao === 'Atleta' || !item.categoria || !item.foto) return false
  try { return new URL(item.foto).protocol === 'https:' } catch { return false }
}
export function canOptimizePhoto(photo:string):boolean {
  try { return new URL(photo).hostname.endsWith('.supabase.co') } catch { return false }
}
const readFeatured = unstable_cache(async(city:string) => {
  const {data,error} = await createAdminClient().rpc('discovery_talents',{city_filter:city||null,result_limit:12})
  if(error) throw error
  return ((data??[]) as FeaturedTalent[]).filter(isFeaturedTalent)
},['featured-talents-with-photo-v1'],{revalidate:60})
export async function getFeaturedTalents(city=''):Promise<{talents:FeaturedTalent[];unavailable:boolean}> {
  try { return {talents:await readFeatured(city.trim().slice(0,120)),unavailable:false} }
  catch { return {talents:[],unavailable:true} }
}

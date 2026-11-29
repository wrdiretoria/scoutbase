/** Shared entry point: public discovery and the signed-in community feed. */
import { createAdminClient, createServerClient } from '@/lib/supabase'
import LoggedHome from './LoggedHome'
import PublicDiscoveryHome from './PublicDiscoveryHome'

export default async function FeedPage() {
  const {data:{user}}=await (await createServerClient()).auth.getUser()
  if(!user)return <PublicDiscoveryHome/>
  const {data:profile}=await createAdminClient().from('profiles').select('nome,avatar_url').eq('id',user.id).maybeSingle()
  return <LoggedHome user={{id:user.id,nome:profile?.nome??user.user_metadata?.nome??'Você',avatarUrl:profile?.avatar_url??null}} role={user.user_metadata?.tipo} city={typeof user.user_metadata?.cidade==='string'?user.user_metadata.cidade:''}/>
}

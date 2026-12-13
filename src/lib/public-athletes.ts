import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase'
import { listAllUsers } from '@/lib/auth'
import { isConfirmedTestAccount } from '@/lib/confirmed-test-accounts'
export const getPublicAthletes = unstable_cache(async () => {
 const admin = createAdminClient()
 const users = (await listAllUsers(admin)).filter(user => user.user_metadata?.tipo === 'atleta' && user.app_metadata?.is_test_account !== true && !isConfirmedTestAccount(user.id))
 return users
}, ['public-athletes-census-v2'], { revalidate: 60 })

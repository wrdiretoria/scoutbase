import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase'
import { listAllUsers } from '@/lib/auth'
import { isConfirmedTestAccount } from '@/lib/confirmed-test-accounts'
export const getPublicAthletes = unstable_cache(async () => {
 const admin = createAdminClient()
 const users = (await listAllUsers(admin)).filter(user => user.user_metadata?.tipo === 'atleta' && user.app_metadata?.is_test_account !== true && !isConfirmedTestAccount(user.id))
 if (!users.length) return []
 const { data, error } = await admin.from('profiles').select('id').in('id', users.map(user => user.id))
 if (error) throw error
 const existing = new Set((data ?? []).map(profile => profile.id))
 return users.filter(user => existing.has(user.id))
}, ['public-athletes-census-v1'], { revalidate: 60 })

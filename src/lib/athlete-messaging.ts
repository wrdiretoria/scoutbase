import { erroDataNascimento } from '@/lib/categoria'
import type { createAdminClient } from '@/lib/supabase'

export function atletaMaiorDeIdade(data: string | null | undefined, hoje = new Date()): boolean {
  const nascimento = data?.slice(0, 10)
  if (!nascimento || erroDataNascimento(nascimento, hoje)) return false
  const [ano, mes, dia] = nascimento.split('-').map(Number)
  return hoje >= new Date(ano + 18, mes - 1, dia)
}

export async function podeTrocarMensagens(admin: ReturnType<typeof createAdminClient>, ids: string[]) {
  const unique=[...new Set(ids)]
  if(!unique.length)return false
  const {data,error}=await admin.rpc('messaging_age_status',{user_ids:unique})
  if(error)throw error
  return data?.length===unique.length && data.every((row:{eligible:boolean})=>row.eligible)
}

export async function messagingAgeStatus(admin:ReturnType<typeof createAdminClient>,id:string):Promise<{has_birth_date:boolean;eligible:boolean}> {
  const {data,error}=await admin.rpc('messaging_age_status',{user_ids:[id]})
  if(error)throw error
  return data?.[0]??{has_birth_date:false,eligible:false}
}

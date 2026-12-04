import { NextResponse } from 'next/server'
import { createServerClient,createPublicAdminClient } from '@/lib/supabase'
import { readTrainerMetrics } from '@/lib/trainer-metrics'
export async function GET(){
  try{
    const {data:{user}}=await (await createServerClient()).auth.getUser()
    if(!user)return NextResponse.json({error:'Não autenticado.'},{status:401})
    return NextResponse.json(await readTrainerMetrics(createPublicAdminClient(),user.id),{headers:{'Cache-Control':'private, no-store'}})
  }catch{return NextResponse.json({error:'Não foi possível carregar as métricas.'},{status:503})}
}

import { NextResponse } from 'next/server'
import { createPublicAdminClient } from '@/lib/supabase'
export const revalidate=30

export async function GET(req:Request) {
  const city=(new URL(req.url).searchParams.get('city')||'').trim().slice(0,120)
  const {data,error}=await createPublicAdminClient().rpc('discovery_talents',{city_filter:city||null,result_limit:12})
  if(error)return NextResponse.json({error:'Não foi possível carregar os talentos.'},{status:503})
  return NextResponse.json({talents:data??[]},{headers:{'Cache-Control':'public, s-maxage=30, stale-while-revalidate=120'}})
}

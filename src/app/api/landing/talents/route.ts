import { NextResponse } from 'next/server'
import { getFeaturedTalents } from '@/lib/featured-talents'
export const revalidate=60
export async function GET(req:Request) {
  const city=(new URL(req.url).searchParams.get('city')||'').trim().slice(0,120)
  const result=await getFeaturedTalents(city)
  if(result.unavailable)return NextResponse.json({error:'Não foi possível carregar os talentos.'},{status:503})
  return NextResponse.json({talents:result.talents},{headers:{'Cache-Control':'public, s-maxage=60, stale-while-revalidate=120'}})
}

import { NextResponse } from 'next/server'
import { getPublicActivity } from '@/lib/public-activity'
export type { FeedEvent } from '@/lib/public-activity'
export const revalidate=60
export async function GET(req:Request) {
  const params=new URL(req.url).searchParams
  const cursor=params.get('cursor')
  if(cursor&&!Number.isFinite(Date.parse(cursor)))return NextResponse.json({error:'Cursor inválido.'},{status:400})
  const requested=Number(params.get('limit')||8)
  const limit=Number.isFinite(requested)?Math.min(Math.max(Math.floor(requested),1),30):8
  const result=await getPublicActivity({cursor,limit,days:params.get('recent')==='1'?30:null})
  if(result.unavailable)return NextResponse.json({error:'Não foi possível carregar as novidades.'},{status:503})
  return NextResponse.json({events:result.events,hasMore:result.hasMore},{headers:{'Cache-Control':'s-maxage=60, stale-while-revalidate=120'}})
}

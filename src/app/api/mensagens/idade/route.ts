import { NextResponse } from 'next/server'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { erroDataNascimento } from '@/lib/categoria'
import { messagingAgeStatus } from '@/lib/athlete-messaging'

export async function POST(req:Request) {
  try {
    const {data:{user}}=await (await createServerClient()).auth.getUser()
    if(!user)return NextResponse.json({error:'Não autenticado.'},{status:401})
    const {dataNascimento}=await req.json()
    const error=typeof dataNascimento==='string'?erroDataNascimento(dataNascimento):'Informe sua data de nascimento.'
    if(error)return NextResponse.json({error},{status:400})
    const admin=createAdminClient()
    const {error:saveError}=await admin.rpc('register_messaging_birth_date',{subject:user.id,birth_date:dataNascimento})
    if(saveError)return NextResponse.json({error:'Data já registrada ou inválida. Para corrigir, fale com o suporte.'},{status:409})
    return NextResponse.json(await messagingAgeStatus(admin,user.id),{headers:{'Cache-Control':'private, no-store'}})
  } catch{return NextResponse.json({error:'Não foi possível confirmar sua data. Tente novamente.'},{status:500})}
}

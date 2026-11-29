import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createAdminClient, createServerClient } from '@/lib/supabase'
import { messagingAgeStatus } from '@/lib/athlete-messaging'
import AgeForm from './AgeForm'

export default async function MessagingAgePage() {
  const { data: { user } } = await (await createServerClient()).auth.getUser()
  if (!user) redirect('/login?next=%2Fmensagens')
  const status = await messagingAgeStatus(createAdminClient(), user.id)
  if (status.eligible) redirect('/mensagens')
  return <main style={{ minHeight:'100vh',background:'var(--mc-canvas)',color:'var(--mc-text)',padding:'32px 20px' }}>
    <section style={{maxWidth:440,margin:'0 auto',padding:24,border:'1px solid var(--mc-border)',borderRadius:20,background:'var(--mc-surface)'}}>
      <Link href="/" style={{color:'var(--mc-accent)'}}>← Home</Link>
      <h1 style={{fontSize:26}}>Mensagens da comunidade</h1>
      <p style={{lineHeight:1.6}}>As conversas internas estão disponíveis apenas entre pessoas com 18 anos ou mais. Sua data de nascimento não aparece nas conversas.</p>
      {status.has_birth_date ? <p role="status">Sua conta ainda não tem idade para usar mensagens. Você pode continuar acompanhando a comunidade. Se a data cadastrada estiver incorreta, solicite uma correção ao suporte.</p> : <AgeForm/>}
    </section>
  </main>
}

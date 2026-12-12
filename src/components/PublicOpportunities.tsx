import CandidatarButton from '@/components/CandidatarButton'
export type PublicOpportunity = { id: string; title: string; position: string | null; category: string | null; city: string | null; description: string | null }
export default function PublicOpportunities({ opportunities }: { opportunities: PublicOpportunity[] }) {
 return <section aria-label="Vagas abertas" style={{ minWidth: 0 }}>
  <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 800 }}>💼 Vagas abertas</h2>
  {opportunities.length === 0 ? <div style={{ padding: 24, borderRadius: 16, textAlign: 'center', background: 'var(--mc-surface)', border: '1px solid rgba(255,255,255,0.07)' }}>
   <p style={{ margin: 0, fontSize: 13, color: 'var(--mc-muted)' }}>Nenhuma vaga aberta no momento.</p>
  </div> : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
   {opportunities.map(opportunity => <article key={opportunity.id} style={{ background: 'var(--mc-surface)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 16, overflowWrap: 'anywhere' }}>
    <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 800, color: 'white' }}>{opportunity.title}</h3>
    <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--mc-muted)' }}>{[opportunity.position, opportunity.category, opportunity.city].filter(Boolean).join(' · ') || 'Sem detalhes adicionais'}</p>
    {opportunity.description && <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--mc-muted)', lineHeight: 1.6 }}>{opportunity.description}</p>}
    <CandidatarButton opportunityId={opportunity.id} />
   </article>)}
  </div>}
 </section>
}

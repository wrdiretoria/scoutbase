// Server Component — tela de escolha de perfil
import Link from 'next/link'

export default function EscolhaPerfilPage() {
  return (
    <main style={{
      background: 'var(--mc-canvas)', minHeight: '100vh',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: 'inherit',
    }}>
      <style>{`
        .perfil-card {
          display: flex; flex-direction: column;
          align-items: flex-start; gap: 12px;
          width: 100%; max-width: 340px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 20px; padding: 28px 24px;
          text-decoration: none; color: white;
          transition: border-color 0.2s, transform 0.2s, background 0.2s;
          cursor: pointer;
        }
        .perfil-card:hover {
          border-color: rgba(34,197,94,0.4);
          background: rgba(34,197,94,0.05);
          transform: translateY(-3px);
        }
        .perfil-card.atleta { border-color: rgba(34,197,94,0.2); }
        .perfil-card.atleta:hover { border-color: rgba(34,197,94,0.6); }
      `}</style>

      {/* Logo */}
      <div style={{ marginBottom: '48px', textAlign: 'center' }}>
        <Link href="/" style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '-0.01em', textDecoration: 'none' }}>
          ⚽ <span style={{ color: 'var(--mc-accent)' }}>MEUCRAQUE</span><span style={{ color: 'white' }}>.com</span>
        </Link>
        <p style={{ marginTop: '8px', fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>
          Quem é você no jogo? O perfil do atleta é grátis.
        </p>
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '340px' }}>

        {/* Atleta */}
        <Link href="/atleta/cadastro" className="perfil-card atleta">
          <div style={{ fontSize: '32px' }}>⚽</div>
          <div>
            <p style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'white' }}>Sou atleta</p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>
              Criar meu perfil grátis, entrar no ranking e ser descoberto por scouts.
            </p>
          </div>
          <div style={{
            marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 700, color: '#b3f737',
          }}>
            Criar perfil grátis →
          </div>
        </Link>

        {/* Pai/responsável — sem conta própria */}
        <Link href="/atleta/cadastro" className="perfil-card atleta">
          <div style={{ fontSize: '32px' }}>👨‍👦</div>
          <div>
            <p style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'white' }}>Sou pai ou responsável</p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>
              Crie o perfil grátis do seu filho aqui. Você não precisa ter conta: o perfil é do atleta e seu contato entra só como segurança.
            </p>
          </div>
          <div style={{
            marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 700, color: '#b3f737',
          }}>
            Criar perfil do meu filho →
          </div>
        </Link>

        {/* Treinador */}
        <Link href="/treinador/cadastro" className="perfil-card">
          <div style={{ fontSize: '32px' }}>👨‍🏫</div>
          <div>
            <p style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'white' }}>Sou treinador</p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>
              Monte seu currículo, avalie atletas e seja encontrado por escolas.
            </p>
          </div>
          <div style={{
            marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.4)',
          }}>
            Criar meu perfil →
          </div>
        </Link>

        <Link href="/scout/cadastro" className="perfil-card">
          <div style={{fontSize:32}}>🔍</div><div><p style={{margin:0,fontSize:18,fontWeight:800}}>Sou scout</p><p style={{margin:'4px 0 0',fontSize:13,color:'var(--mc-muted)',lineHeight:1.5}}>Busque atletas, organize seus favoritos e acompanhe novos talentos. Cadastro gratuito.</p></div><span style={{color:'var(--mc-accent)',fontWeight:700}}>Criar conta de scout →</span>
        </Link>
        <Link href="/clube/cadastro" className="perfil-card">
          <div style={{ fontSize: 32 }}>🏟️</div>
          <div>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Clube ou Escolinha</p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--mc-muted)', lineHeight: 1.5 }}>Identifique a instituição e seu responsável. Escolinhas independentes podem se cadastrar sem CNPJ.</p>
          </div>
          <span style={{ color: '#69b8ff', fontWeight: 700 }}>Criar perfil institucional →</span>
        </Link>
      </div>

      {/* Já tem conta */}
      <p style={{ marginTop: '32px', fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>
        Já tem conta?{' '}
        <Link href="/login" style={{ color: '#b3f737', textDecoration: 'none', fontWeight: 600 }}>
          Entrar
        </Link>
      </p>
    </main>
  )
}
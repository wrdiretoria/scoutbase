'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AgeForm() {
  const router=useRouter()
  const [date,setDate]=useState('')
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  return <form onSubmit={async event=>{
    event.preventDefault();if(pending)return;setPending(true);setError('')
    try {
      const response=await fetch('/api/mensagens/idade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dataNascimento:date})})
      const data=await response.json()
      if(!response.ok)throw new Error(data.error||'Não foi possível salvar.')
      if(data.eligible)router.replace('/mensagens');else router.refresh()
    } catch(error){setError(error instanceof Error?error.message:'Confira sua conexão e tente novamente.')}
    finally{setPending(false)}
  }}>
    <label htmlFor="messaging-birth-date" style={{display:'block',fontWeight:700,marginBottom:8}}>Qual é sua data de nascimento?</label>
    <input id="messaging-birth-date" type="date" required min="1900-01-01" max={new Date().toLocaleDateString('en-CA')} value={date} onChange={event=>setDate(event.target.value)} style={{width:'100%',minWidth:0,minHeight:48,padding:12,borderRadius:10,colorScheme:'dark',background:'var(--mc-canvas)',border:'1px solid var(--mc-border)',color:'inherit'}}/>
    <p style={{fontSize:13,lineHeight:1.5}}>Confira a data antes de salvar. Depois, alterações precisam ser feitas pelo suporte.</p>
    {error&&<p role="alert">{error}</p>}
    <button disabled={pending} style={{width:'100%',minHeight:48,border:0,borderRadius:12,fontWeight:800,background:'var(--mc-accent)',color:'#07120c'}}>{pending?'Salvando…':'Continuar'}</button>
  </form>
}

'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
export default function LogoutButton(){const [busy,setBusy]=useState(false),[error,setError]=useState('');async function logout(){setBusy(true);setError('');try{const {error}=await createClient().auth.signOut();if(error)throw error;window.location.replace('/')}catch{setError('Não foi possível sair. Tente novamente.');setBusy(false)}}return <span><button type="button" onClick={()=>void logout()} disabled={busy} style={{background:'transparent',border:'1px solid #385346',borderRadius:10,color:'inherit',minHeight:44,padding:'8px 12px',cursor:'pointer'}}>{busy?'Saindo…':'Sair'}</button>{error&&<span role="alert" style={{display:'block',fontSize:12}}>{error}</span>}</span>}

type PaymentEnvironment={ [key:string]:string|undefined;VERCEL_ENV?:string;ASAAS_SANDBOX?:string;NEXT_PUBLIC_SUPABASE_URL?:string}
/** A Preview must never charge production or activate sandbox purchases in the live database. */
export function previewPaymentsAllowed(env:PaymentEnvironment):boolean {
  if(env.VERCEL_ENV!=='preview')return true
  if(env.ASAAS_SANDBOX!=='true')return false
  try{return new URL(env.NEXT_PUBLIC_SUPABASE_URL||'').hostname!=='gmlmmhdiuzumdjhnppha.supabase.co'}catch{return false}
}

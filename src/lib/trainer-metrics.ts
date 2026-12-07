import type { SupabaseClient } from '@supabase/supabase-js'
export type TrainerEvaluation={aluno_id:string;scout_score:number|null}
/** Existing public definition: completed evaluations; distinct athletes; score >=75. */
export function summarizeTrainerEvaluations(rows:TrainerEvaluation[]) {
  const completed=rows.filter(row=>typeof row.scout_score==='number'&&Number.isFinite(row.scout_score))
  return {avaliacoes:completed.length,atletas:new Set(completed.map(row=>row.aluno_id)).size,
    destaques:completed.filter(row=>row.scout_score!>=75).length,
    mediaOvr:completed.length?Math.round(completed.reduce((sum,row)=>sum+row.scout_score!,0)/completed.length):null}
}
export async function readTrainerMetrics(admin:SupabaseClient,id:string) {
  const rows:TrainerEvaluation[]=[]
  for(let offset=0;;offset+=1000){
    const {data,error}=await admin.from('avaliacoes').select('aluno_id,scout_score').eq('professor_id',id)
      .not('scout_score','is',null).order('id').range(offset,offset+999)
    if(error)throw error
    rows.push(...(data??[]))
    if(!data||data.length<1000)return summarizeTrainerEvaluations(rows)
  }
}

import DemoExperience from './DemoExperience'
export default async function DemoPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const search=await searchParams
  const value=(key:string)=>typeof search[key]==='string' ? search[key] as string : ''
  return <><div style={{padding:'8px 12px',background:'#0d1913',color:'#b9c9bd',fontSize:13}}>Exemplo fictício · não são membros reais · <a href="/" style={{color:'#35e07a',fontWeight:800}}>Voltar ao MeuCraque</a></div><DemoExperience view={value('view')} query={value('q')} category={value('category')} position={value('position')} region={value('region')}/></>
}

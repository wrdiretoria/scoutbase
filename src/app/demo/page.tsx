import DemoExperience from './DemoExperience'
export default async function DemoPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const search=await searchParams
  const value=(key:string)=>typeof search[key]==='string' ? search[key] as string : ''
  return <DemoExperience view={value('view')} query={value('q')} category={value('category')} position={value('position')} region={value('region')}/>
}

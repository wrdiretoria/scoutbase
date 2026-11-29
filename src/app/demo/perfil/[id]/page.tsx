import { notFound } from 'next/navigation'
import { demoProfileById } from '@/lib/demo-seed'
import DemoExperience from '../../DemoExperience'
export default async function DemoProfilePage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params
  if(!demoProfileById(id)) notFound()
  return <DemoExperience profileId={id}/>
}

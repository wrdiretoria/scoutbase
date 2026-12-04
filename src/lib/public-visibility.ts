/** Confirmed QA accounts: reserved email domain and audit history, 2026-11-29. */
export const CONFIRMED_TEST_ACCOUNT_IDS = [
  'a65a91b5-d929-423d-82c9-aff7425eaa54',
  '78b25906-3fed-4651-9709-93c3536e7ef6',
  'a2d8e886-3270-4a94-abe0-8ba2c661f86b',
] as const
const hidden = new Set<string>(CONFIRMED_TEST_ACCOUNT_IDS)
export function isPublicAccount(user:{id:string;app_metadata?:Record<string,unknown>}):boolean {
  return !hidden.has(user.id) && user.app_metadata?.is_test_account !== true
}
const sourceColumns:Record<string,string[]>={
  profiles:['id'],institutional_profiles:['owner_id'],feed_posts:['author_id'],
  feed_stories:['author_id'],avaliacoes:['professor_id','aluno_id'],
  feed_comments:['user_id'],feed_reactions:['user_id'],
  opportunities:['club_id'],recommendations:['author_id','subject_id'],
  'rpc/discovery_talents':['id'],
}
/** Filters origin queries before the database executes them. Private access and writes are unchanged. */
export function publicReadFetch(fetcher:typeof fetch):typeof fetch {
  return async(input,init)=>{
    const request=new Request(input,init)
    const url=new URL(request.url)
    const readRpc=request.method==='POST'&&url.pathname==='/rest/v1/rpc/discovery_talents'
    if(!['GET','HEAD'].includes(request.method)&&!readRpc)return fetcher(input,init)
    const authUser=url.pathname.match(/^\/auth\/v1\/admin\/users\/([^/]+)$/)
    if(authUser&&hidden.has(decodeURIComponent(authUser[1])))return Response.json({message:'User not found'},{status:404})
    if(url.pathname.startsWith('/rest/v1/')){
      const source=url.pathname.slice('/rest/v1/'.length)
      for(const column of sourceColumns[source]??[])url.searchParams.append(column,`not.in.(${CONFIRMED_TEST_ACCOUNT_IDS.join(',')})`)
    }
    const response=await fetcher(new Request(url,request))
    if(authUser&&response.ok){
      const data=await response.clone().json()
      if(!isPublicAccount(data.user??data))return Response.json({message:'User not found'},{status:404})
    }
    if(url.pathname==='/auth/v1/admin/users'&&response.ok){
      const data=await response.json()
      if(Array.isArray(data.users))data.users=data.users.filter(isPublicAccount)
      const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding')
      return Response.json(data,{status:response.status,headers})
    }
    return response
  }
}

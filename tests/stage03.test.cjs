const {readFileSync}=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const {test}=require('node:test'),assert=require('node:assert/strict')
function load(file,requires={}){const context={exports:{},Request,Response,Headers,URL,Date,Number,Set,process:{env:{}},console,require:n=>requires[n]??{}};vm.runInNewContext(ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);return context.exports}
const visibility=load('src/lib/public-visibility.ts')
const {displayTrainerId,profileIdCandidates}=load('src/lib/profile-id.ts')
const {summarizeTrainerEvaluations,readTrainerMetrics}=load('src/lib/trainer-metrics.ts')
const {previewPaymentsAllowed}=load('src/lib/payment-environment.ts')
test('confirmed QA accounts are excluded; similar real names are preserved',()=>{
 for(const id of visibility.CONFIRMED_TEST_ACCOUNT_IDS)assert.equal(visibility.isPublicAccount({id}),false)
 assert.equal(visibility.isPublicAccount({id:'real',user_metadata:{nome:'Scout Teste'}}),true)
 assert.equal(visibility.isPublicAccount({id:'future-test',app_metadata:{is_test_account:true}}),false)
})
test('origin queries and discovery RPC are filtered without losing existing conditions',async()=>{
 const requests=[];const client=visibility.publicReadFetch(async input=>{requests.push(input);return Response.json([])})
 await client('https://example.supabase.co/rest/v1/profiles?select=id&id=eq.real')
 assert.deepEqual(new URL(requests[0].url).searchParams.getAll('id'),['eq.real',`not.in.(${visibility.CONFIRMED_TEST_ACCOUNT_IDS.join(',')})`])
 await client('https://example.supabase.co/rest/v1/rpc/discovery_talents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_limit:12})})
 assert.ok(new URL(requests[1].url).searchParams.get('id').startsWith('not.in.'))
 assert.equal((await requests[1].json()).result_limit,12)
 await client('https://example.supabase.co/rest/v1/feed_posts?select=id',{method:'HEAD'})
 assert.ok(new URL(requests[2].url).searchParams.has('author_id'))
})
test('private writes are unchanged and direct public lookup of hidden users fails closed',async()=>{
 let calls=0;const client=visibility.publicReadFetch(async()=>{calls++;return Response.json({ok:true})})
 const hidden=await client('https://example.supabase.co/auth/v1/admin/users/'+visibility.CONFIRMED_TEST_ACCOUNT_IDS[0]);assert.equal(hidden.status,404);assert.equal(calls,0)
 await client('https://example.supabase.co/rest/v1/profiles',{method:'PATCH',body:'{}'});assert.equal(calls,1)
})
test('directory pagination is preserved after removing QA accounts',async()=>{
 const client=visibility.publicReadFetch(async()=>Response.json({users:[{id:'real'},{id:visibility.CONFIRMED_TEST_ACCOUNT_IDS[0]}],nextPage:2,total:4}))
 const data=await(await client('https://example.supabase.co/auth/v1/admin/users?page=1')).json()
 assert.equal(data.users.length,1);assert.equal(data.users[0].id,'real');assert.equal(data.nextPage,2)
})
test('trainer display follows the card rule; searches retain padded identifiers',()=>{
 for(const input of ['TR-00001','00001','01'])assert.equal(displayTrainerId(input),'01')
 assert.equal(displayTrainerId('TR-01234'),'1234');assert.equal(displayTrainerId(null),'—')
 assert.ok(profileIdCandidates(displayTrainerId('TR-00001')).includes('TR-00001'))
})
test('metrics distinguish athletes from evaluations and use the established 75-point threshold',()=>{
 const result=summarizeTrainerEvaluations([{aluno_id:'a',scout_score:75},{aluno_id:'a',scout_score:74},{aluno_id:'b',scout_score:70},{aluno_id:'c',scout_score:50},{aluno_id:'d',scout_score:48},{aluno_id:'incomplete',scout_score:null}])
 assert.equal(result.avaliacoes,5);assert.equal(result.atletas,4);assert.equal(result.destaques,1)
})
test('metrics include evaluations beyond the first page',async()=>{
 const rows=Array.from({length:1001},(_,i)=>({aluno_id:'a'+i,scout_score:80}))
 const admin={from(){return {select(){return this},eq(){return this},not(){return this},order(){return this},range(a,b){return Promise.resolve({data:rows.slice(a,b+1)})}}}}
 const result=await readTrainerMetrics(admin,'teacher');assert.equal(result.atletas,1001);assert.equal(result.destaques,1001)
})
test('preview payments require sandbox and a separate database',()=>{
 assert.equal(previewPaymentsAllowed({VERCEL_ENV:'production'}),true)
 assert.equal(previewPaymentsAllowed({VERCEL_ENV:'preview',ASAAS_SANDBOX:'false'}),false)
 assert.equal(previewPaymentsAllowed({VERCEL_ENV:'preview',ASAAS_SANDBOX:'true',NEXT_PUBLIC_SUPABASE_URL:'https://gmlmmhdiuzumdjhnppha.supabase.co'}),false)
 assert.equal(previewPaymentsAllowed({VERCEL_ENV:'preview',ASAAS_SANDBOX:'true',NEXT_PUBLIC_SUPABASE_URL:'https://test-project.supabase.co'}),true)
})
test('photo production manifest preserves the eleven existing identities and declares 55 unique local paths',()=>{
 const manifest=JSON.parse(readFileSync('public/demo-media/production-manifest.json'))
 assert.equal(manifest.profiles.length,11);assert.equal(manifest.profiles[0].name,'João Vítor Lima')
 const images=manifest.profiles.flatMap(p=>p.images);assert.equal(images.length,55);assert.equal(new Set(images.map(i=>i.url)).size,55)
 assert.ok(images.every(i=>i.url.startsWith('/demo-media/demo-atleta-')&&i.status==='not-produced'))
})

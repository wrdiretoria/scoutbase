const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const {test}=require('node:test'),assert=require('node:assert/strict')
function compile(path,requires,env={}){const context={exports:{},Request,Response,Headers,URL,Date,Promise,Set,Map,Buffer,process:{env},console:{log(){},error(){}},require:name=>requires[name]??require(name)};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);return context.exports}
function conversationApi({user='adult',birth=true,eligible=true,pairEligible=true}={}){
 let created=0
 const admin={rpc:async(_name,{user_ids})=>({data:user_ids.map(id=>({user_id:id,has_birth_date:birth,eligible:id==='other'?pairEligible:eligible}))}),from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:{id:'other'}})})}
 const age=compile('src/lib/athlete-messaging.ts',{'@/lib/categoria':{erroDataNascimento:()=>null}})
 const api=compile('src/app/api/conversations/route.ts',{'next/server':{NextResponse:Response},'@/lib/supabase':{createServerClient:async()=>({auth:{getUser:async()=>({data:{user:user?{id:user}:null}})}}),createAdminClient:()=>admin},'@/lib/athlete-messaging':age,'@/lib/conversations':{getOrCreateConversation:async()=>{created++;return 'conversation'}}})
 return {api,created:()=>created}
}
const request=()=>new Request('https://preview.example/api/conversations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({otherUserId:'other'})})
test('conversation API denies anonymous, missing-age, minor sender and minor recipient before creating data',async()=>{
 for(const [options,status,code] of [[{user:null},401],[{birth:false},403,'AGE_REQUIRED'],[{eligible:false},403],[{pairEligible:false},403]]){
  const {api,created}=conversationApi(options),response=await api.POST(request());assert.equal(response.status,status);if(code)assert.equal((await response.json()).code,code);assert.equal(created(),0)
 }
})
test('conversation API permits a pair of eligible adults',async()=>{
 const {api,created}=conversationApi(),response=await api.POST(request());assert.equal(response.status,200);assert.equal((await response.json()).conversationId,'conversation');assert.equal(created(),1)
})
test('direct messages API refuses outsiders before reading privileged history',async()=>{
 let privilegedReads=0
 const selection={select(){return this},eq(){return this},maybeSingle:async()=>({data:null})}
 const api=compile('src/app/api/conversations/[id]/messages/route.ts',{'next/server':{NextResponse:Response},'@/lib/supabase':{createServerClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'outsider'}}})},from:()=>selection}),createAdminClient:()=>({from(){privilegedReads++;throw Error('Must not read history')}})},'@/lib/athlete-messaging':{},'@/lib/entitlements':{}})
 const response=await api.GET(new Request('https://preview.example/api/conversations/id/messages'),{params:Promise.resolve({id:'conversation'})});assert.equal(response.status,403);assert.equal(privilegedReads,0)
})
test('institutional payment webhook activates only the club entitlement once in a mocked sandbox',async()=>{
 const id='00000000-0000-4000-8000-000000000001',processed=[];let grants=0,entity
 const admin={auth:{admin:{getUserById:async()=>({data:{user:{user_metadata:{tipo:'clube',pagamentos_processados:processed}}}}),updateUserById:async(_id,{user_metadata})=>{processed.splice(0,processed.length,...user_metadata.pagamentos_processados);return {}}}}}
 const products=compile('src/lib/produtos.ts',{})
 const api=compile('src/app/api/asaas/webhook/route.ts',{'next/server':{NextResponse:Response},'@/lib/supabase':{createAdminClient:()=>admin},'@/lib/produtos':products,'@/lib/payment-environment':{previewPaymentsAllowed:()=>true},'@/lib/entitlements':{upsertEntitlementPro:async(_admin,_id,type)=>{grants++;entity=type}}},{ASAAS_WEBHOOK_SECRET:'test-only-token'})
 const event=()=>new Request('https://preview.example/api/asaas/webhook',{method:'POST',headers:{'Content-Type':'application/json','asaas-access-token':'test-only-token'},body:JSON.stringify({id:'event-test',event:'PAYMENT_CONFIRMED',payment:{id:'pay_mock',customer:'cus_mock',value:149.9,externalReference:'plano:clube:'+id}})})
 assert.equal((await api.POST(event())).status,200);assert.equal((await api.POST(event())).status,200);assert.equal(grants,1);assert.equal(entity,'clube')
})
test('preview checkout and webhook stop before touching production-backed clients',async()=>{
 const fail=()=>{throw new Error('Production client must not be used')}
 const common={'next/server':{NextResponse:Response},'@/lib/supabase':{createServerClient:fail,createAdminClient:fail},'@/lib/payment-environment':{previewPaymentsAllowed:()=>false},'@/lib/asaas':{},'@/lib/produtos':{},'@/lib/entitlements':{}}
 for(const file of ['src/app/api/asaas/checkout/route.ts','src/app/api/asaas/webhook/route.ts']){
  const api=compile(file,common);assert.equal((await api.POST(new Request('https://preview.example/',{method:'POST'}))).status,503)
 }
})

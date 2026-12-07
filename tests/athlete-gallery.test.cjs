const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),{test}=require('node:test')
function route({user=true,readError=null,saveError=null,missingRow=false}={}){
 let uploads=0,saves=0
 const query={select(){return this},eq(){return this},single:async()=>({data:readError?null:{fotos:[]},error:readError}),update(){saves++;return{eq(){return{select(){return{maybeSingle:async()=>({data:missingRow?null:{id:'qa'},error:saveError})}}}}}}}
 const admin={from:()=>query,storage:{from:()=>({upload:async()=>{uploads++;return{error:null}},getPublicUrl:()=>({data:{publicUrl:'https://test.local/qa.png'}})})}}
 const ctx={exports:{},Buffer,Response,Date,console,require:n=>n==='next/server'?{NextResponse:Response}:n==='@/lib/supabase'?{createAdminClient:()=>admin,createServerClient:async()=>({auth:{getUser:async()=>({data:{user:user?{id:'qa'}:null}})}})}:require(n)}
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/api/atleta/upload-galeria/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,ctx)
 return{api:ctx.exports,uploads:()=>uploads,saves:()=>saves}
}
function req(slot='0'){const file={size:12,arrayBuffer:async()=>Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]).buffer};return{formData:async()=>({get:name=>name==='file'?file:slot})}}
test('gallery requires authentication and an explicit valid slot',async()=>{let x=route({user:false});assert.equal((await x.api.POST(req())).status,401);assert.equal(x.uploads(),0);for(const slot of [null,'','5','0.0','invalid']){x=route();assert.equal((await x.api.POST(req(slot))).status,400);assert.equal(x.uploads(),0)}})
test('gallery does not report success when profile read or save fails',async()=>{for(const options of [{readError:{}},{saveError:{}},{missingRow:true}]){const x=route(options);assert.equal((await x.api.POST(req())).status,503)}})
test('gallery confirms success only after linking the uploaded photo to the profile',async()=>{const x=route();const response=await x.api.POST(req('4'));assert.equal(response.status,200);assert.equal((await response.json()).ok,true);assert.equal(x.uploads(),1);assert.equal(x.saves(),1)})

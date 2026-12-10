const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,imports={}){const context={exports:{},Response,console,require:n=>imports[n]??require(n)};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,context);return context.exports;}
const {publicProfileHref}=load('src/lib/profile-id.ts');
test('coach signup opens coach profile; athlete registrations retain their route',()=>{
 assert.equal(publicProfileHref('coach','TR-00001'),'/treinador/coach');
 assert.equal(publicProfileHref('coach','tr-98332'),'/treinador/coach');
 assert.equal(publicProfileHref('athlete','MC-27883'),'/jogador/athlete');
 assert.equal(publicProfileHref('legacy','27883'),'/jogador/legacy');
 assert.equal(publicProfileHref('other',null),'/feed');
});
const {calcularProgressoTreinador:progress}=load('src/lib/trainer-profile-progress.ts');
const empty={temFoto:false,temEspec:false,temBio:false,temClubeAtual:false,temClubesAnt:false,temCert:false,temConquistas:false,temTelefone:false,temRedes:false};
test('empty professional profile has zero progress; complete profile has 100',()=>{
 assert.equal(progress(empty),0);assert.equal(progress(Object.fromEntries(Object.keys(empty).map(k=>[k,true]))),100);
});
test('adding a field increases progress without exceeding 100',()=>{const data={...empty};let previous=0;for(const key of Object.keys(data)){data[key]=true;const current=progress(data);assert.ok(current>previous&&current<=100);previous=current;}});
function invitations({user=true,approved=false,fail=false}={}){return load('src/app/api/convite/listar/route.ts',{
 'next/server':{NextResponse:Response},'@/lib/supabase':{createServerClient:async()=>({auth:{getUser:async()=>({data:{user:user?{id:'coach',user_metadata:{solicitacoes:[{atletaId:'test'}]}}:null}})}})},
 '@/lib/trainer-access':{isVerifiedTrainer:async()=>{if(fail)throw Error('offline');return approved}},
 });}
test('unapproved coach receives explicit approval requirement, not an empty invitation list',async()=>{const r=await invitations().GET();assert.equal(r.status,403);assert.equal((await r.json()).code,'TRAINER_APPROVAL_REQUIRED');});
test('approved coach can read own invitations',async()=>{const r=await invitations({approved:true}).GET();assert.equal(r.status,200);assert.equal((await r.json()).solicitacoes[0].atletaId,'test');});
test('invitation authentication and failure handling remain closed',async()=>{assert.equal((await invitations({user:false}).GET()).status,401);assert.equal((await invitations({fail:true}).GET()).status,500);});

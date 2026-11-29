const {readFileSync}=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const {test}=require('node:test'),assert=require('node:assert/strict')
function moduleAt(path,requireFn=require){const context={exports:{},require:requireFn,Date};vm.runInNewContext(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);return context.exports}
const {profileIdCandidates:ids}=moduleAt('src/lib/profile-id.ts')
const category=moduleAt('src/lib/categoria.ts')
const {atletaMaiorDeIdade:adult,podeTrocarMensagens:allowed,messagingAgeStatus:ageStatus}=moduleAt('src/lib/athlete-messaging.ts',()=>category)
test('ID lookup accepts short IDs, prefixes and full IDs without substring matching',()=>{
  for(const value of ['01','1','00001'])assert.deepEqual(Array.from(ids(value)),['00001','MC-00001','TR-00001'])
  assert.deepEqual(Array.from(ids('tr-01')),['TR-00001']);assert.deepEqual(Array.from(ids('MC27883')),['MC-27883'])
  for(const value of ['abc01','278830','01garbage','TR-','1,2'])assert.equal(ids(value).length,0)
})
test('adult age respects the birthday and rejects invalid or missing dates',()=>{
  const today=new Date(2026,10,29,12)
  assert.equal(adult('2008-11-29',today),true);assert.equal(adult('2008-11-30',today),false)
  for(const value of [null,'','2019-08-29','2008-02-31','2030-01-01'])assert.equal(adult(value,today),false)
})
test('messaging requires trusted eligibility for every user, independent of profile role',async()=>{
  const admin={rpc:async(_name,{user_ids})=>({data:user_ids.map(id=>({user_id:id,eligible:id!=='minor'}))})}
  assert.equal(await allowed(admin,['adult','adult2']),true)
  assert.equal(await allowed(admin,['adult','minor']),false)
  assert.equal(await allowed(admin,[]),false)
  assert.equal(await allowed({rpc:async()=>({data:[]})},['missing']),false)
  await assert.rejects(()=>allowed({rpc:async()=>({error:new Error('offline')})},['adult']))
})
test('unknown birth date fails closed',async()=>{
  const status=await ageStatus({rpc:async()=>({data:[]})},'unknown')
  assert.equal(status.eligible,false);assert.equal(status.has_birth_date,false)
})
test('eleven demonstration athletes cover eleven positions without real accounts',()=>{
  const {demoSquad}=moduleAt('src/lib/demo-seed.ts')
  assert.equal(demoSquad.length,11);assert.equal(new Set(demoSquad.map(p=>p.position)).size,11)
  assert.ok(demoSquad.every(p=>p.id.startsWith('demo-')&&p.role==='atleta'))
})

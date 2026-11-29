const {readFileSync,readdirSync}=require('node:fs')
const {join}=require('node:path')
const ts=require('typescript'),vm=require('node:vm')
const {test}=require('node:test'),assert=require('node:assert/strict')
const context={exports:{},Intl,Date,Array,Set}
vm.runInNewContext(ts.transpileModule(readFileSync('src/lib/demo-seed.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context)
const {demoProfiles:people,demoPosts:posts,demoOpportunities:opportunities,demoRecommendations:recommend,demoPhoto}=context.exports
test('isolated fixture has the requested population and unique identifiers',()=>{
  for(const [role,count] of [['atleta',60],['treinador',10],['scout',5],['projeto',5]])assert.equal(people.filter(person=>person.role===role).length,count)
  assert.equal(posts.length,150);assert.equal(new Set(people.map(person=>person.id)).size,80);assert.equal(new Set(posts.map(post=>post.id)).size,150)
  assert.ok(people.every(person=>person.id.startsWith('demo-')));assert.ok(posts.every(post=>people.some(person=>person.id===post.authorId)))
})
test('athlete categories, positions, genders and ages are coherent',()=>{
  const athletes=people.filter(person=>person.role==='atleta')
  assert.equal(new Set(athletes.map(person=>person.category)).size,5);assert.equal(new Set(athletes.map(person=>person.position)).size,11)
  assert.equal(athletes.filter(person=>person.gender==='Feminino').length,30)
  assert.ok(athletes.every(person=>person.age===Number(person.category.slice(4))-1&&person.age<18))
  for(const person of people){assert.equal(person.photos.length,5);assert.ok(!('phone'in person));assert.ok(!('email'in person));assert.ok(!('address'in person))}
})
test('no external or real photographs are substituted into fictitious profiles',()=>{
  assert.ok(people.every(person=>person.photos.every(photo=>photo===null)))
  assert.equal(demoPhoto({...people[0],photos:['https://example.com/real-child.jpg']}),null)
  assert.equal(demoPhoto({...people[0],photos:['/demo-media/approved-synthetic.jpg']}),'/demo-media/approved-synthetic.jpg')
})
test('recommendations offer new talent and region without a popularity score',()=>{
  const result=recommend('PE',[people[0].id]);assert.equal(result.length,60)
  assert.ok(result.slice(0,6).every(person=>person.state==='PE'));assert.ok(result.some(person=>person.id===people[0].id))
  assert.ok(result.every(person=>!('followers'in person)&&!('popularity'in person)))
})
test('opportunities reference only fictitious projects',()=>{
  assert.equal(opportunities.length,5);assert.ok(opportunities.every(item=>people.find(person=>person.id===item.projectId)?.role==='projeto'))
})
test('demo routes never import database clients or call production APIs',()=>{
  function check(dir){for(const item of readdirSync(dir,{withFileTypes:true})){const path=join(dir,item.name);if(item.isDirectory())check(path);else if(/\.tsx?$/.test(path)){const source=readFileSync(path,'utf8');assert.doesNotMatch(source,/supabase|createAdminClient|fetch\(|\/api\//,path)}}}
  check('src/app/demo')
})

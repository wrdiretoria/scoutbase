const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const { test } = require('node:test')
const assert = require('node:assert/strict')
const compiled = ts.transpileModule(readFileSync('src/lib/feed-pagination.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const context = { exports: {}, require, Intl, Date, Buffer, Set }
vm.runInNewContext(compiled, context)
const { readFeedPage, decodeFeedCursor, encodeFeedCursor, startOfBrazilDay, readDailyHighlights } = context.exports
const uid = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0')
const me = uid(1), followed = uid(2), stranger = uid(3)
const row = (n, author = stranger, type = 'atleta') => ({ id: uid(n + 100), author_id: author, author_type: type, created_at: new Date(Date.UTC(2026,10,29,12,0,n)).toISOString(), media_url: 'https://example.com/photo.jpg', body: 'publicação', type: 'update', opportunity_id: null })

// In-memory query boundary: tests exercise real pagination code against adversarial fixtures.
function database(posts, follows = [followed], failFollows = false, deletedAuthors = []) {
  return { from(table) {
    let records = table === 'profiles' ? [...new Set(posts.map(row => row.author_id))].filter(id => !deletedAuthors.includes(id)).map(id => ({ id })) : table === 'follows' ? follows.map(followee_id => ({ follower_id: me, followee_id })) : [...posts]
    let ordering = []
    const q = {
      select: () => q,
      eq: (key,value) => { records = records.filter(r=>r[key] === value); return q },
      in: (key,values) => { records = records.filter(r=>values.includes(r[key])); return q },
      not: (key,op,value) => { records = records.filter(r=>op === 'is' ? r[key] !== value : !value.slice(1,-1).split(',').includes(r[key])); return q },
      gte: (key,value) => { records = records.filter(r=>Date.parse(r[key]) >= Date.parse(value)); return q },
      lte: (key,value) => { records = records.filter(r=>Date.parse(r[key]) <= Date.parse(value)); return q },
      order: (key) => { ordering.push(key); return q },
      or: expression => {
        const match = expression.match(/^created_at\.lt\.(.+),and\(created_at\.eq\.(.+),id\.lt\.([a-f0-9-]+)\)$/)
        assert.ok(match, 'only validated timestamp and UUID enter the query')
        records = records.filter(r=>r.created_at < match[1] || r.created_at === match[2] && r.id < match[3]); return q
      },
      range: (from,to) => finish(from,to+1),
      limit: n => finish(0,n),
      then: (resolve,reject) => finish(0,records.length).then(resolve,reject),
    }
    function finish(from,to) {
      records.sort((a,b)=>{ for(const key of ordering) { if (a[key] !== b[key]) return a[key] > b[key] ? -1 : 1 } return 0 })
      return Promise.resolve({ data: records.slice(from,to), error: table === 'follows' && failFollows ? new Error('offline') : null })
    }
    return q
  } }
}
test('following searches beyond the first ten community posts', async()=>{
  const target = row(0,followed)
  const page = await readFeedPage(database([...Array.from({length:40},(_,i)=>row(i+1)), target]),me,'following',10,null)
  assert.equal(page.rows.length,1); assert.equal(page.rows[0].id,target.id); assert.equal(page.hasMore,false)
})

test('deleted authors are skipped across batches without hiding valid posts or breaking cursors',async()=>{
  const posts=[...Array.from({length:35},(_,i)=>row(i+20,stranger)),...Array.from({length:7},(_,i)=>row(i,followed))]
  const db=database(posts,[],false,[stranger]);let page=await readFeedPage(db,me,'recent',3,null)
  const ids=page.rows.map(r=>r.id)
  while(page.hasMore){page=await readFeedPage(db,me,'recent',3,page.nextCursor);ids.push(...page.rows.map(r=>r.id))}
  assert.equal(ids.length,7);assert.equal(new Set(ids).size,7)
  assert.ok(ids.every(id=>posts.find(row=>row.id===id).author_id===followed))
  assert.equal((await readFeedPage(database(posts,[],false,[stranger,followed]),me,'recent',3,null)).hasMore,false)
})
test('cursor with tied timestamps never repeats or skips rows when new posts arrive', async()=>{
  const posts = Array.from({length:24},(_,i)=>({...row(i),created_at:'2026-11-29T12:00:00.123456+00:00'}))
  const db = database(posts)
  let page = await readFeedPage(db,me,'recent',5,null)
  const ids = page.rows.map(r=>r.id)
  posts.push({...row(80),created_at:'2026-11-29T13:00:00.000000+00:00'})
  while(page.hasMore) { page = await readFeedPage(db,me,'recent',5,page.nextCursor); ids.push(...page.rows.map(r=>r.id)) }
  assert.equal(ids.length,24); assert.equal(new Set(ids).size,24)
})
test('for-you blends followed and new authors, paginates every eligible row exactly once',async()=>{
  const posts=[...Array.from({length:13},(_,i)=>row(i,followed)),...Array.from({length:29},(_,i)=>row(i+20)),row(90,me)]
  const db=database(posts); let page=await readFeedPage(db,me,'for-you',10,null)
  assert.equal(page.rows.filter(r=>r.author_id===followed).length,4)
  const ids=page.rows.map(r=>r.id)
  while(page.hasMore) { page=await readFeedPage(db,me,'for-you',10,page.nextCursor); ids.push(...page.rows.map(r=>r.id)) }
  assert.equal(ids.length,42); assert.equal(new Set(ids).size,42); assert.ok(!ids.includes(row(90,me).id))
})
test('following empty and following lookup failure never return global posts',async()=>{
  assert.equal((await readFeedPage(database([row(1)],[]),me,'following',10,null)).rows.length,0)
  await assert.rejects(readFeedPage(database([row(1)],[],true),me,'following',10,null))
})
test('category filter applies before pagination',async()=>{
  const page=await readFeedPage(database([...Array.from({length:30},(_,i)=>row(i)),row(0,followed,'treinador')]),me,'treinador',10,null)
  assert.equal(page.rows.length,1); assert.equal(page.rows[0].author_type,'treinador')
})
test('cursor rejects malformed input, a different scope/user, and query injection',()=>{
  for(const token of ['garbage',encodeFeedCursor({v:1,scope:'recent',user:me,after:{id:uid(12),created_at:'now),id.gt.0'}})]) assert.throws(()=>decodeFeedCursor(token,'recent',me))
  const token=encodeFeedCursor({v:1,scope:'following',user:me})
  assert.throws(()=>decodeFeedCursor(token,'recent',me)); assert.throws(()=>decodeFeedCursor(token,'following',stranger))
})
test('Brazil daily window rolls over at 03:00 UTC',()=>{
  assert.equal(startOfBrazilDay(new Date('2026-11-29T02:59:59Z')),'2026-11-28T00:00:00-03:00')
  assert.equal(startOfBrazilDay(new Date('2026-11-29T03:00:00Z')),'2026-11-29T00:00:00-03:00')
})
test('daily highlights include one photo per author, never yesterday or non-image links',async()=>{
  const now=new Date(); const fresh={...row(1),created_at:now.toISOString()}
  const old={...row(2,followed),created_at:new Date(now.getTime()-86400000*2).toISOString()}
  const link={...row(3,me),created_at:now.toISOString(),media_url:'https://youtube.com/watch?v=test'}
  const selected=await readDailyHighlights(database([fresh,{...fresh,id:uid(999)},old,link]))
  assert.equal(selected.length,1); assert.equal(selected[0].author_id,stranger)
})

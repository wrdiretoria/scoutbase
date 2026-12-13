const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const { test } = require('node:test')
const assert = require('node:assert/strict')

function load(file) {
  const ctx = { exports: {}, console, require }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, ctx)
  return ctx.exports
}

const { opportunityToStory } = load('src/lib/feed-stories.ts')
const now = Date.parse('2026-12-13T12:00:00Z')
const base = {
  id: 'opp-1', clubId: 'club-1', authorName: 'Clube Exemplo', avatarUrl: null,
  title: 'Peneira Sub-15', category: 'Sub-15', city: 'Rio de Janeiro',
  status: 'open', createdAt: '2026-12-13T10:00:00Z', institutionStatus: 'verified',
}

test('verified club opportunity becomes a home status with a CTA', () => {
  const story = opportunityToStory(base, now)
  assert.equal(story.id, 'opportunity-opp-1')
  assert.equal(story.badge, 'PENEIRA')
  assert.equal(story.href, '/vagas#vaga-opp-1')
  assert.equal(story.ctaLabel, 'Ver oportunidade')
  assert.match(story.caption, /Peneira Sub-15 · Sub-15 · Rio de Janeiro/)
})

test('pending institution, closed and expired opportunities do not become status', () => {
  assert.equal(opportunityToStory({ ...base, institutionStatus: 'pending' }, now), null)
  assert.equal(opportunityToStory({ ...base, status: 'closed' }, now), null)
  assert.equal(opportunityToStory({ ...base, createdAt: '2026-12-01T10:00:00Z' }, now), null)
})

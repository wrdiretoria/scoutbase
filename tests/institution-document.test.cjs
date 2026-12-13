const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const { test } = require('node:test')
const assert = require('node:assert/strict')

function load(file, deps = {}) {
  const ctx = { exports: {}, console, require: (name) => deps[name] ?? require(name) }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, ctx)
  return ctx.exports
}

const cnpj = load('src/lib/cnpj.ts')
const cpf = load('src/lib/cpf.ts')
const { readInstitution } = load('src/lib/institution.ts', { './cnpj': cnpj, './cpf': cpf })
const base = {
  nome: 'Escolinha Exemplo', cidade: 'Rio de Janeiro, RJ',
  responsavel_nome: 'Maria Responsável', responsavel_cargo: 'Coordenadora',
}

test('club requires CNPJ and never stores responsible CPF', () => {
  assert.throws(() => readInstitution({ ...base, kind: 'clube', responsavel_cpf: '529.982.247-25' }), /CNPJ do clube/)
  const data = readInstitution({ ...base, kind: 'clube', cnpj: '11.222.333/0001-81', responsavel_cpf: '529.982.247-25' })
  assert.equal(data.cnpj, '11222333000181')
  assert.equal(data.responsavel_cpf_hash, null)
  assert.equal(data.responsavel_cpf_last4, null)
})

test('school can register with responsible CPF without storing the full CPF', () => {
  const data = readInstitution({ ...base, kind: 'escolinha', responsavel_cpf: '529.982.247-25' })
  assert.equal(data.cnpj, null)
  assert.match(data.responsavel_cpf_hash, /^[0-9a-f]{64}$/)
  assert.equal(data.responsavel_cpf_last4, '4725')
  assert.equal(JSON.stringify(data).includes('52998224725'), false)
})

test('school still needs a valid CNPJ or CPF and can keep an existing CPF', () => {
  assert.throws(() => readInstitution({ ...base, kind: 'escolinha' }), /CNPJ da escolinha ou o CPF/)
  assert.throws(() => readInstitution({ ...base, kind: 'escolinha', responsavel_cpf: '111.111.111-11' }), /Confira o CPF/)
  const kept = readInstitution(
    { ...base, kind: 'escolinha' },
    { responsavel_cpf_hash: 'a'.repeat(64), responsavel_cpf_last4: '4725' },
  )
  assert.equal(kept.responsavel_cpf_hash, 'a'.repeat(64))
  assert.equal(kept.responsavel_cpf_last4, '4725')
})

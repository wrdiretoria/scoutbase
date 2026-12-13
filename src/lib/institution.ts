import { createHash } from 'crypto'
import { isValidCnpj, normalizeCnpj } from './cnpj'
import { isValidCpf } from './cpf'

export type Institution = {
  owner_id: string
  kind: 'clube' | 'escolinha'
  nome: string
  cnpj: string | null
  responsavel_cpf_last4?: string | null
  cidade: string
  responsavel_nome: string
  responsavel_cargo: string
  verification_status: 'pending' | 'verified'
}

type ExistingDocument = {
  responsavel_cpf_hash?: string | null
  responsavel_cpf_last4?: string | null
}

export function readInstitution(body: Record<string, unknown>, existing: ExistingDocument = {}) {
  const text = (key: string) => typeof body[key] === 'string' ? body[key].trim() : ''
  const kind = text('kind')
  if (kind !== 'clube' && kind !== 'escolinha') throw new Error('Escolha Clube ou Escolinha.')

  const cnpj = text('cnpj') ? normalizeCnpj(text('cnpj')) : null
  const cpfDigits = text('responsavel_cpf').replace(/\D/g, '')

  if (kind === 'clube' && cnpj === null) throw new Error('Informe o CNPJ do clube.')
  if (cnpj !== null && !isValidCnpj(cnpj)) throw new Error('Confira o CNPJ informado.')

  // Clube usa CNPJ. Escolinha pode usar CNPJ ou, sem CNPJ, o CPF do
  // responsável. O CPF completo nunca é gravado: só hash para unicidade e
  // os 4 últimos dígitos para a própria instituição reconhecer o cadastro.
  let responsavel_cpf_hash: string | null = null
  let responsavel_cpf_last4: string | null = null
  if (kind === 'escolinha' && cnpj === null) {
    if (cpfDigits) {
      if (!isValidCpf(cpfDigits)) throw new Error('Confira o CPF do responsável.')
      responsavel_cpf_hash = createHash('sha256').update(cpfDigits).digest('hex')
      responsavel_cpf_last4 = cpfDigits.slice(-4)
    } else if (existing.responsavel_cpf_hash) {
      responsavel_cpf_hash = existing.responsavel_cpf_hash
      responsavel_cpf_last4 = existing.responsavel_cpf_last4 ?? null
    } else {
      throw new Error('Informe o CNPJ da escolinha ou o CPF do responsável.')
    }
  }

  const data = {
    kind,
    nome: text('nome'),
    cnpj,
    responsavel_cpf_hash,
    responsavel_cpf_last4,
    cidade: text('cidade'),
    responsavel_nome: text('responsavel_nome'),
    responsavel_cargo: text('responsavel_cargo'),
  }
  for (const [key, label] of [
    ['nome', 'Nome da instituição'], ['cidade', 'Cidade'],
    ['responsavel_nome', 'Nome do responsável'], ['responsavel_cargo', 'Cargo do responsável'],
  ] as const) {
    if (data[key].length < 2 || data[key].length > 160) throw new Error(label + ' deve ter entre 2 e 160 caracteres.')
  }
  return data
}

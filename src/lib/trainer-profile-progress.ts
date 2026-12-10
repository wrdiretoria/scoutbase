export function calcularProgressoTreinador(dados: {
  temFoto: boolean; temEspec: boolean; temBio: boolean; temClubeAtual: boolean
  temClubesAnt: boolean; temCert: boolean; temConquistas: boolean
  temTelefone: boolean; temRedes: boolean
}): number {
  let pts = 0
  if (dados.temFoto)       pts += 20
  if (dados.temEspec)      pts += 10
  if (dados.temBio)        pts += 15
  if (dados.temClubeAtual) pts += 10
  if (dados.temClubesAnt)  pts += 10
  if (dados.temCert)       pts += 10
  if (dados.temConquistas) pts += 10
  if (dados.temTelefone)   pts += 5
  if (dados.temRedes)      pts += 10
  return pts
}


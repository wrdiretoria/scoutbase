/** Deterministic, disposable demonstration fixtures. Never import into a production API or database seed. */
export type DemoRole = 'atleta' | 'treinador' | 'scout' | 'projeto'
export type DemoProfile = { id: string; name: string; role: DemoRole; category: string; age: number; gender: 'Feminino' | 'Masculino'; position: string; city: string; state: string; bio: string; photos: (string | null)[]; strengths: string[] }
export type DemoPost = { id: string; authorId: string; body: string; likes: number; photoSlot: number }
export const demoCategories = ['Sub-9','Sub-11','Sub-13','Sub-15','Sub-17']
export const demoPositions = ['Goleiro','Lateral direito','Zagueiro direito','Zagueiro esquerdo','Lateral esquerdo','Volante','Meia central','Meia atacante','Ponta direita','Ponta esquerda','Centroavante']
export const demoRegions = [['Rio de Janeiro','RJ'],['São Paulo','SP'],['Belo Horizonte','MG'],['Salvador','BA'],['Recife','PE'],['Porto Alegre','RS']]
const boys = ['João Vítor','Miguel','Davi','Cauã','Pedro','Gabriel','Arthur','Lucas','Rafael','Samuel','Heitor','Bernardo','Matheus','Nicolas','Enzo','Daniel','Gustavo','André','Felipe','Henrique']
const girls = ['Rafaela','Alice','Ana Beatriz','Luiza','Maria Clara','Sofia','Helena','Yasmin','Laura','Isabela','Manuela','Valentina','Júlia','Letícia','Bianca','Lívia','Mariana','Camila','Vitória','Nicole']
const surnames = ['Lima','Souza','Oliveira','Santos','Almeida','Ferreira','Costa','Ribeiro','Carvalho','Mendes']
const skills = [['Passe curto','Visão de jogo','Movimentação'],['Velocidade','Drible','Mudança de direção'],['Marcação','Antecipação','Cobertura'],['Finalização','Posicionamento','Jogo coletivo'],['Domínio','Passe','Disciplina tática']]
const makeId = (role: string, index: number) => 'demo-' + role + '-' + String(index + 1).padStart(2,'0')
function profile(index: number, role: DemoRole): DemoProfile {
  const female = index % 2 === 1
  const name = (female ? girls : boys)[Math.floor(index / 2) % 20] + ' ' + surnames[Math.floor(index / 10) % 10]
  const region = demoRegions[Math.floor(index / 3) % demoRegions.length]
  const position = role === 'atleta' ? demoPositions[index % 11] : role === 'treinador' ? 'Treinador de formação' : role === 'scout' ? 'Observação de talentos' : 'Projeto esportivo'
  const strengths = position === 'Goleiro' ? ['Reflexos','Saída de bola','Posicionamento'] : skills[index % skills.length]
  return { id:makeId(role,index), name:role === 'projeto' ? ['Projeto Raízes','Escola Bola Livre','Projeto Campo Aberto','Escola Novo Jogo','Projeto União'][index] : name,
    role, category:role === 'atleta' ? demoCategories[index % 5] : 'Formação esportiva', age:role === 'atleta' ? 8 + (index % 5) * 2 : 28 + index,
    gender:female ? 'Feminino' : 'Masculino', position, city:region[0],state:region[1],photos:[null,null,null,null,null], strengths,
    bio:role === 'atleta' ? 'Gosto de jogar como ' + position.toLocaleLowerCase('pt-BR') + '. Estou desenvolvendo ' + strengths.slice(0,2).join(' e ').toLocaleLowerCase('pt-BR') + ' e aprendendo a cada treino com meu grupo.' : role === 'treinador' ? 'Trabalho com fundamentos, tomada de decisão e respeito ao ritmo de cada atleta. A formação vem antes do resultado.' : role === 'scout' ? 'Acompanho categorias de base e valorizo a evolução, o contexto e as características individuais de cada atleta.' : 'Projeto fictício de formação esportiva, convivência e desenvolvimento através do futebol. Nenhuma atividade ou inscrição real é oferecida nesta demonstração.' }
}
export const demoProfiles: DemoProfile[] = [
  ...Array.from({length:60},(_,i)=>profile(i,'atleta')),
  ...Array.from({length:10},(_,i)=>profile(i,'treinador')),
  ...Array.from({length:5},(_,i)=>profile(i,'scout')),
  ...Array.from({length:5},(_,i)=>profile(i,'projeto')),
]
const bodies = ['Treino de fundamentos: repetição e atenção aos detalhes.','Um dia de aprendizado com o grupo. Respeito e parceria dentro de campo.','Hoje o foco foi na tomada de decisão e no passe.','Mais um treino concluído. Cada pequeno avanço conta.','Preparação, dedicação e vontade de aprender.','Trabalhando o posicionamento e a leitura do jogo.']
export const demoPosts: DemoPost[] = Array.from({length:150},(_,i)=>{
  const author = demoProfiles[(i * 7) % demoProfiles.length]
  return {id:'demo-post-' + String(i+1).padStart(3,'0'),authorId:author.id,likes:(i * 31 + 17) % 280,photoSlot:1 + i % 4,
    body:author.position === 'Goleiro' ? 'Treino de goleiro: posicionamento, defesa e reposição de bola.' : author.role === 'projeto' ? 'Exemplo de treino coletivo: colaboração, fundamentos e formação através do futebol.' : bodies[i % bodies.length]}
})
export const demoOpportunities = Array.from({length:5},(_,i)=>({id:'demo-opportunity-'+(i+1),projectId:'demo-projeto-'+String(i+1).padStart(2,'0'),title:['Treino de integração','Vivência esportiva','Encontro de fundamentos','Treino de formação','Festival de futebol'][i],category:demoCategories[i],city:demoRegions[i][0],state:demoRegions[i][1]}))
export function demoProfileById(id: string) { return demoProfiles.find(profile=>profile.id===id) }
export function demoPhoto(profile: DemoProfile, slot = 0) { const value=profile.photos[slot]; return value?.startsWith('/demo-media/') ? value : null }
export function demoRecommendations(region: string, followed: string[] = []) {
  // Region + discovery rotation; no popularity score, so new profiles retain visibility.
  return demoProfiles.filter(profile=>profile.role==='atleta').sort((a,b)=>Number(b.state===region)-Number(a.state===region) || Number(!followed.includes(b.id))-Number(!followed.includes(a.id)) || a.id.localeCompare(b.id))
}

/** Eleven positions, all fictional and restricted to /demo. */
export const demoSquad=demoProfiles.filter(profile=>profile.role==='atleta').slice(0,11)

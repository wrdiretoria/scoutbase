import type { MetadataRoute } from 'next'
import { SERVER_BASE_URL } from '@/lib/base-url'
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/login','/demo','/mensagens','/atleta/perfil','/atleta/carta','/atleta/historico','/atleta/evolucao','/atleta/compartilhar','/atleta/questionario','/atleta/bem-vindo','/atleta/nova-senha','/treinador/dashboard','/treinador/avaliar','/treinador/curriculo','/treinador/perfil','/treinador/caminhada','/treinador/compartilhar','/treinador/nova-senha','/scout/dashboard','/scout/favoritos','/clube/perfil','/clube/vagas','/admin/','/financeiro/']},sitemap:new URL('/sitemap.xml',SERVER_BASE_URL).href}
}

import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs'

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: false },
  compress: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'img.youtube.com' },
    ],
    minimumCacheTTL: 604800,        // cache de imagens por 7 dias
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],  // reduz bundle do lucide
  },
  async redirects() {
    return [
      { source: '/instituicao/cadastro', destination: '/clube/cadastro', permanent: true },
      { source: '/atleta/carta', destination: '/atleta/perfil', permanent: false },
      { source: '/atleta/promover', destination: '/atleta/perfil', permanent: false },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/feed' }],
      afterFiles: [],
      fallback: [],
    }
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-DNS-Prefetch-Control',  value: 'on' },
          { key: 'X-Content-Type-Options',  value: 'nosniff' },
          { key: 'X-Frame-Options',         value: 'DENY' },
          { key: 'Referrer-Policy',         value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy',      value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "media-src 'self' blob: https://*.supabase.co",
              "font-src 'self' data:",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.asaas.com https://*.sentry.io",
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
      {
        // Cache CDN para APIs da landing
        source: '/api/landing/(.*)',
        headers: [{ key: 'Cache-Control', value: 's-maxage=30, stale-while-revalidate=120' }],
      },
    ]
  },
}

export default withSentryConfig(nextConfig, {
  org:     process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Não bloqueia o build se o Sentry não estiver configurado
  silent:              true,
  sourcemaps:          { deleteSourcemapsAfterUpload: true },
  disableLogger:       true,
  automaticVercelMonitors: false,
})

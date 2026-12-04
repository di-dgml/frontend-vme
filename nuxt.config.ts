// Aucune valeur secrète ici ni dans runtimeConfig.public.
export default defineNuxtConfig({
  compatibilityDate: '2026-11-13',
  modules: ['@nuxt/eslint'],
  devtools: { enabled: false },
  css: [
    '~/assets/fonts.css',
    '~/assets/basep7-theme.css',
    '~/assets/app.css',
    '~/assets/cbm-theme.css',
  ],
  components: [{ path: '~/components', pathPrefix: false }],
  // Pas de style en ligne : compatible avec la CSP stricte (server/plugins/csp.ts).
  features: { inlineStyles: false },
  // Valeurs privées (serveur Nuxt seulement), lues à l’exécution :
  // NUXT_API_ORIGIN (adresse de Laravel), NUXT_API_PROXY_KEY (clé partagée = VME_PROXY_SECRET),
  // NUXT_CLIENT_IP_HEADER (en-tête d’adresse réécrit par la plateforme, Vercel : x-vercel-forwarded-for).
  runtimeConfig: { apiOrigin: 'http://127.0.0.1:8280', apiProxyKey: '', clientIpHeader: '' },
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    },
    '/sw.js': { headers: { 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' } },
    '/manifest.webmanifest': { headers: { 'Content-Type': 'application/manifest+json' } },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'VME',
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icons/vme-192.png' },
        { rel: 'icon', type: 'image/png', href: '/icons/vme-192.png' },
      ],
      meta: [
        { name: 'theme-color', content: '#022e56' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },
  typescript: { strict: true },
})

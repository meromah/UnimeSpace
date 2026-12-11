// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    'nuxt-monaco-editor'
  ],

  ssr: true,

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      // Laravel API base URL. Routes are auto-prefixed with /api by Laravel 12.
      apiBase: process.env.NUXT_PUBLIC_API_BASE,
      appName: 'Unime Space',
      // Public address of this site, for absolute links (sitemap.xml).
      // Override with NUXT_PUBLIC_SITE_URL.
      siteUrl: 'https://unimespace.com'
    }
  },

  routeRules: {
    '/': { prerender: false },
    // Nearly every /boards/** page renders personalized state
    // (subscribed, youLiked, author-only edit buttons) baked into the HTML,
    // so caching them by URL alone would leak one user's view to everyone
    // else hitting the same URL within the cache window. Left as plain
    // per-request SSR instead — already fully server-rendered for SEO,
    // just not cached across different users/sessions.
    '/announcements': { swr: 60 },
    '/terms': { swr: 3600 },
    '/about': { swr: 3600 },
    // Descs were merged into boards (UnimeSpace#9): keep old links working.
    // Three were merged into a board with a different name.
    '/descs/Database_Mod_A/**': { redirect: { to: '/boards/Database_A/**', statusCode: 301 } },
    '/descs/Database_Mod_B/**': { redirect: { to: '/boards/Database_B/**', statusCode: 301 } },
    '/descs/Operating_Systems_A/**': { redirect: { to: '/boards/Operating_Systems/**', statusCode: 301 } },
    '/descs/**': { redirect: { to: '/boards/**', statusCode: 301 } },
    '/descs': { redirect: { to: '/boards', statusCode: 301 } }
  },

  compatibilityDate: '2026-06-30',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})

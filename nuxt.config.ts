// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    'nuxt-monaco-editor'
  ],

  devtools: {
    enabled: true
  },

  ssr: true,

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      // Laravel API base URL. Routes are auto-prefixed with /api by Laravel 12.
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:8000/api',
      appName: 'Unime Space'
    }
  },

  routeRules: {
    '/': { prerender: false },
    // Nearly every /boards/** and /descs/** page renders personalized state
    // (subscribed, youLiked, author-only edit buttons) baked into the HTML,
    // so caching them by URL alone would leak one user's view to everyone
    // else hitting the same URL within the cache window. Left as plain
    // per-request SSR instead — already fully server-rendered for SEO,
    // just not cached across different users/sessions.
    '/announcements': { swr: 60 },
    '/terms': { swr: 3600 }
  },

  compatibilityDate: '2026-06-30',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  monacoEditor: {
    optimizeMonacoDeps: true
  }
})

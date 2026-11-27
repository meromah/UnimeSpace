// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    'dayjs-nuxt',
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
    // Public read-only listing/detail pages: SSR'd fresh on every request for SEO,
    // not statically prerendered (content changes constantly).
    '/boards/**': { swr: 30 },
    '/descs/**': { swr: 30 },
    '/announcements': { swr: 60 },
    '/terms': { swr: 3600 },
    // Auth + account pages are fully dynamic/private, never cached.
    '/login': { swr: false },
    '/register': { swr: false },
    '/me/**': { ssr: true }
  },

  compatibilityDate: '2026-06-30',

  vite: {
    optimizeDeps: {
      // dayjs-nuxt imports the bare 'dayjs' specifier from a Nuxt-generated
      // virtual template, which Vite's dependency scanner doesn't crawl —
      // without forcing it in here, dev serves dayjs's raw CJS/UMD build
      // directly, which the browser can't import as an ES module at all
      // ("doesn't provide an export named 'default'"), breaking client JS
      // bootstrap entirely (no hydration, no interactivity anywhere).
      include: ['dayjs']
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  dayjs: {
    locales: ['en'],
    plugins: ['relativeTime', 'utc'],
    defaultLocale: 'en'
  },

  monacoEditor: {
    optimizeMonacoDeps: true
  }
})

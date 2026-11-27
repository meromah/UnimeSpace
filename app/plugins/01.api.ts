import { appendResponseHeader } from 'h3'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  // Captured once, synchronously, at plugin-init time — these composables
  // rely on Nuxt's per-request async context, which can be lost if called
  // later from inside a nested async callback like ofetch's onRequest hook.
  const event = import.meta.server ? useRequestEvent() : null
  const forwardedCookie = import.meta.server ? useRequestHeaders(['cookie']).cookie : undefined
  // Node's fetch doesn't send an Origin header the way a browser does, so
  // Sanctum's stateful-domain check (which keys off Origin/Referer) never
  // recognizes SSR-originated requests as "from the frontend" — meaning the
  // session/cookie auth path gets silently skipped on every SSR render
  // (hard refresh, direct URL load), even though client-side fetches work
  // fine since the browser sets Origin itself. Reconstruct it from the
  // current request's own URL so the API sees the same Origin it would from
  // a browser tab, whatever host/port the frontend actually runs on.
  const forwardedOrigin = import.meta.server ? useRequestURL().origin : undefined

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    credentials: 'include',
    onRequest({ options }) {
      // Laravel's `boolean` validation rule only accepts 1/0 (or real PHP
      // booleans), not the literal "true"/"false" strings a JS boolean
      // serializes to in a query string — coerce them here, once, for every
      // call site instead of remembering to do it per-request.
      if (options.query) {
        for (const key of Object.keys(options.query)) {
          const value = options.query[key]
          if (typeof value === 'boolean') {
            options.query[key] = value ? 1 : 0
          }
        }
      }

      // Server-side requests don't carry the browser's cookies automatically
      // since this is a cross-origin call from Nuxt's Node process to the API.
      if (import.meta.server) {
        options.headers.set('cookie', forwardedCookie ?? '')
        if (forwardedOrigin) {
          options.headers.set('origin', forwardedOrigin)
        }
      }
    },
    onResponse({ response }) {
      // Relay any Set-Cookie from the API (login/logout/register) back to the browser.
      if (import.meta.server && event) {
        const setCookie = response.headers.getSetCookie?.() ?? []
        for (const cookie of setCookie) {
          appendResponseHeader(event, 'set-cookie', cookie)
        }
      }
    }
  })

  return {
    provide: { api }
  }
})

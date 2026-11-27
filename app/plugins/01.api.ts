import { appendResponseHeader } from 'h3'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const event = import.meta.server ? useRequestEvent() : null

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
        const headers = useRequestHeaders(['cookie'])
        options.headers.set('cookie', headers.cookie ?? '')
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

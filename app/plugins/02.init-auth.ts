export default defineNuxtPlugin(async () => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.fetchMe()
    return
  }
  // Pages cached with `swr` (/announcements, /terms) are rendered once without
  // any visitor's cookies, so their payload always hydrates the store as
  // logged out. Re-check from the browser, which sends the real session cookie.
  if (import.meta.client && !auth.user) {
    await auth.fetchMe()
  }
})

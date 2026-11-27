export default defineNuxtRouteMiddleware(async () => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.fetchMe()
  }
  if (auth.isLoggedIn) {
    return navigateTo('/')
  }
})

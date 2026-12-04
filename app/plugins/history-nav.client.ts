// Flags back/forward (popstate) navigations so pages can restore what they
// showed before (the React app kept feeds in Redux for the same reason).
// The flag stays true until the new page has finished rendering: pages may
// await other data before they read it.
export default defineNuxtPlugin((nuxtApp) => {
  const isHistoryNav = useState('history-nav', () => false)

  window.addEventListener('popstate', () => {
    isHistoryNav.value = true
  })
  nuxtApp.hook('page:finish', () => {
    isHistoryNav.value = false
  })
})

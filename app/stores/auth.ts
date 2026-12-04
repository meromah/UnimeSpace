export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const initialized = ref(false)

  const isLoggedIn = computed(() => !!user.value)

  async function fetchMe() {
    const api = useApi()
    try {
      const res = await api<{ data: User }>('/me')
      user.value = res.data
    } catch {
      user.value = null
    } finally {
      initialized.value = true
    }
  }

  async function login(payload: { email: string, password: string }) {
    const api = useApi()
    await api('/auth/login', { method: 'POST', body: payload })
    await fetchMe()
  }

  async function sendRegistrationOtp(email: string) {
    const api = useApi()
    return api<{ message?: string }>('/auth/email-verification', { method: 'POST', body: { email } })
  }

  async function verifyRegistrationOtp(email: string, otp: string) {
    const api = useApi()
    await api('/auth/otp-verification', { method: 'POST', body: { email, otp } })
  }

  async function register(payload: {
    name: string
    username: string
    email: string
    password: string
    password_confirmation: string
  }) {
    const api = useApi()
    await api('/auth/register', { method: 'POST', body: payload })
    await fetchMe()
  }

  async function logout() {
    const api = useApi()
    try {
      await api('/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
    }
  }

  async function requestPasswordReset(email: string) {
    const api = useApi()
    return api<{ message?: string }>('/auth/reset-password/submit-email', { method: 'POST', body: { email } })
  }

  async function confirmPasswordReset(payload: {
    email: string
    otp: string
    new_password: string
    new_password_confirmation: string
  }) {
    const api = useApi()
    await api('/auth/reset-password/validate-otp', { method: 'POST', body: payload })
  }

  return {
    user,
    initialized,
    isLoggedIn,
    fetchMe,
    login,
    sendRegistrationOtp,
    verifyRegistrationOtp,
    register,
    logout,
    requestPasswordReset,
    confirmPasswordReset
  }
})

<script setup lang="ts">
// 1:1 port of pages/main/Login.jsx from the original React app.
definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Log in' })

const auth = useAuthStore()
const route = useRoute()
const { show: showToast } = useAppToast()

const email = ref('')
const password = ref('')
const isLoading = ref(false)
const isError = ref(false)
const showSuccessModal = ref(false)

// React sent users back to sessionStorage "last-visit"; this app passes the
// page to return to as ?redirect=. Only same-site paths are accepted.
const redirectPath = computed(() => {
  const target = route.query.redirect
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/'
})

async function handleSubmit() {
  isLoading.value = true
  isError.value = false
  try {
    await auth.login({ email: email.value, password: password.value })
    showSuccessModal.value = true
    email.value = ''
    password.value = ''
  } catch (error) {
    isError.value = true
    showToast(apiErrorMessage(error, 'Invalid credentials.'), 'error', 10000)
  } finally {
    isLoading.value = false
  }
}

const inputClass = 'px-2 pt-1 pb-1.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition'
</script>

<template>
  <main class="px-4 py-16 max-w-md mx-auto dark:bg-neutral-950">
    <AuthSuccessModal
      v-if="showSuccessModal"
      header="Welcome to UnimeSpace!"
      message="Your logged in to your account successfully. Redirecting..."
      :path="redirectPath"
      @close="showSuccessModal = false"
    />

    <header class="text-center mb-8">
      <h1 class="text-4xl font-black text-neutral-900 dark:text-neutral-100 mb-2">
        Welcome back
      </h1>
      <p class="text-neutral-700 dark:text-neutral-200">
        Sign in to post, not to spy — your info stays private.
      </p>
    </header>

    <form
      class="bg-white dark:bg-neutral-900 rounded-2xl p-6 sm:p-8 shadow"
      @submit.prevent="handleSubmit"
    >
      <div class="grid gap-4">
        <label class="flex flex-col gap-2">
          <span class="font-medium text-neutral-800 dark:text-neutral-100">Email</span>
          <input
            v-model="email"
            type="email"
            placeholder="you@example.com"
            autocomplete="username"
            :class="inputClass"
            required
          >
        </label>
        <div class="space-y-2">
          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-100">Password</span>
            <input
              v-model="password"
              type="password"
              placeholder="••••••••"
              autocomplete="current-password"
              :class="inputClass"
              required
            >
          </label>
          <p
            v-if="isError"
            class="flex items-center gap-2 text-neutral-700 dark:text-neutral-200 text-xs"
          >
            <span>Forgot your password?</span>
            <NuxtLink
              to="/reset-password"
              class="text-primary-blue underline dark:text-neutral-100 dark:font-semibold"
            >
              Reset
            </NuxtLink>
          </p>
        </div>
        <button
          type="submit"
          :disabled="isLoading"
          class="flex justify-center w-full py-2 px-4 rounded-lg bg-primary-blue text-white text-base font-medium text-center hover:bg-primary-blue/90 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 border border-primary-blue dark:border-neutral-100 transition-colors cursor-pointer"
        >
          <span>{{ isLoading ? 'Logging in...' : 'Log In' }}</span>
          <UIcon
            v-if="isLoading"
            name="i-lucide-loader-2"
            class="block size-6 animate-spin text-white dark:text-neutral-900 text-lg"
          />
        </button>
      </div>
    </form>

    <p class="flex items-center gap-2 justify-center text-center text-neutral-700 dark:text-neutral-200 text-sm mt-4">
      <span>New here?</span>
      <NuxtLink
        to="/register"
        class="text-primary-blue underline dark:text-neutral-100 dark:font-semibold"
      >
        Create an account
      </NuxtLink>
    </p>
  </main>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Sign up' })

const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const step = ref<'email' | 'otp' | 'details'>('email')
const loading = ref(false)
const email = ref('')

const fieldUi = {
  label: 'mb-1 block font-mono text-xs font-normal text-muted 2xl:text-sm',
  container: 'mt-1',
  error: 'mt-1 font-mono text-xs 2xl:text-sm',
  help: 'mt-1 font-mono text-xs text-muted 2xl:text-sm'
}

const inputUi = {
  base: 'rounded-none bg-transparent placeholder:text-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary 2xl:py-2 2xl:text-base'
}

// --- Step 1: email ---
const emailSchema = z.object({
  email: z.string().email('Enter a valid email address')
})
const emailState = reactive({ email: '' })

async function submitEmail(event: FormSubmitEvent<z.output<typeof emailSchema>>) {
  loading.value = true
  try {
    await auth.sendRegistrationOtp(event.data.email)
    email.value = event.data.email
    step.value = 'otp'
    toast.add({ title: 'Code sent', description: `Check ${email.value} for your verification code.`, color: 'success' })
  } catch (error) {
    toast.add({ title: 'Could not send code', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}

// --- Step 2: otp ---
const otpSchema = z.object({
  otp: z.string().length(6, 'Enter the 6-digit code')
})
const otpState = reactive({ otp: '' })

async function submitOtp(event: FormSubmitEvent<z.output<typeof otpSchema>>) {
  loading.value = true
  try {
    await auth.verifyRegistrationOtp(email.value, event.data.otp)
    step.value = 'details'
  } catch (error) {
    toast.add({ title: 'Verification failed', description: apiErrorMessage(error, 'Invalid or expired code.'), color: 'error' })
  } finally {
    loading.value = false
  }
}

// --- Step 3: account details ---
const usernameStatus = ref<'idle' | 'checking' | 'available' | 'taken'>('idle')

const detailsSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  username: z.string().regex(/^[a-z0-9_]+$/, 'Lowercase letters, numbers, and underscores only').min(3).max(20),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  password_confirmation: z.string()
}).refine(data => data.password === data.password_confirmation, {
  message: 'Passwords do not match',
  path: ['password_confirmation']
})
const detailsState = reactive({
  name: '',
  username: '',
  password: '',
  password_confirmation: ''
})

const checkUsername = useDebounceFn(async () => {
  if (!detailsState.username || !/^[a-z0-9_]{3,20}$/.test(detailsState.username)) {
    usernameStatus.value = 'idle'
    return
  }
  usernameStatus.value = 'checking'
  try {
    const res = await api<{ isAvailable: boolean }>('/users/isUsernameAvailable', { query: { value: detailsState.username } })
    usernameStatus.value = res.isAvailable ? 'available' : 'taken'
  } catch {
    usernameStatus.value = 'idle'
  }
}, 400)

watch(() => detailsState.username, checkUsername)

async function submitDetails(event: FormSubmitEvent<z.output<typeof detailsSchema>>) {
  loading.value = true
  try {
    await auth.register({ ...event.data, email: email.value })
    toast.add({ title: 'Welcome to Unime Space!', color: 'success' })
    await navigateTo('/')
  } catch (error) {
    toast.add({ title: 'Registration failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="w-full">
    <UButton
      to="/"
      icon="i-lucide-arrow-left"
      color="neutral"
      variant="link"
      size="sm"
      class="-ml-2 mb-5 rounded-none font-mono text-xs 2xl:text-sm"
    >
      Back to home
    </UButton>

    <h1 class="mb-1 font-serif text-2xl font-bold leading-tight tracking-tight text-highlighted 2xl:text-3xl">
      Create your account
    </h1>
    <p class="mb-5 text-sm text-muted 2xl:text-base">
      <template v-if="step === 'email'">
        Step 1 of 3 — verify your email.
      </template>
      <template v-else-if="step === 'otp'">
        Step 2 of 3 — enter the code we sent you.
      </template>
      <template v-else>
        Step 3 of 3 — set up your profile.
      </template>
    </p>

    <div class="mt-[18px] 2xl:mt-6">
      <fieldset class="min-w-0 border border-main px-3.5 pb-3 pt-2 dark:border-main-dark 2xl:px-5 2xl:pb-5 2xl:pt-3">
        <legend class="px-1.5 font-mono text-xs font-bold text-highlighted 2xl:text-sm">
          Create account
        </legend>

        <UForm
          v-if="step === 'email'"
          :schema="emailSchema"
          :state="emailState"
          @submit="submitEmail"
        >
          <UFormField
            label="Email address"
            name="email"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <UInput
              v-model="emailState.email"
              type="email"
              placeholder="you@example.com"
              autocomplete="email"
              size="sm"
              color="primary"
              class="w-full border border-main dark:border-main-dark"
              :ui="inputUi"
            />
          </UFormField>

          <div class="mt-1 flex flex-wrap items-center gap-2.5 2xl:gap-3">
            <UButton
              type="submit"
              color="neutral"
              size="sm"
              :loading="loading"
              class="rounded-none px-3.5 py-[7px] font-mono text-xs 2xl:px-4 2xl:py-2 2xl:text-sm"
            >
              Send verification code
            </UButton>
          </div>
        </UForm>

        <UForm
          v-else-if="step === 'otp'"
          :schema="otpSchema"
          :state="otpState"
          @submit="submitOtp"
        >
          <UFormField
            label="Verification code"
            name="otp"
            :help="`Sent to ${email}`"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <UInput
              v-model="otpState.otp"
              maxlength="6"
              placeholder="000000"
              autocomplete="one-time-code"
              size="sm"
              color="primary"
              class="w-full border border-main dark:border-main-dark"
              :ui="inputUi"
            />
          </UFormField>

          <div class="mt-1 flex flex-wrap items-center gap-2.5 2xl:gap-3">
            <UButton
              type="submit"
              color="neutral"
              size="sm"
              :loading="loading"
              class="rounded-none px-3.5 py-[7px] font-mono text-xs 2xl:px-4 2xl:py-2 2xl:text-sm"
            >
              Verify code
            </UButton>
            <UButton
              variant="link"
              color="neutral"
              size="sm"
              class="rounded-none font-mono text-xs 2xl:text-sm"
              @click="step = 'email'"
            >
              Use a different email
            </UButton>
          </div>
        </UForm>

        <UForm
          v-else
          :schema="detailsSchema"
          :state="detailsState"
          @submit="submitDetails"
        >
          <UFormField
            label="Name"
            name="name"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <UInput
              v-model="detailsState.name"
              placeholder="John Doe"
              autocomplete="name"
              size="sm"
              color="primary"
              class="w-full border border-main dark:border-main-dark"
              :ui="inputUi"
            />
          </UFormField>

          <UFormField
            label="Username"
            name="username"
            :help="usernameStatus === 'taken' ? 'This username is already taken' : usernameStatus === 'available' ? 'Username is available' : 'Lowercase letters, numbers, and underscores only'"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <UInput
              v-model="detailsState.username"
              placeholder="john_doe"
              autocomplete="username"
              size="sm"
              class="w-full border border-main dark:border-main-dark"
              :color="usernameStatus === 'taken' ? 'error' : usernameStatus === 'available' ? 'success' : 'primary'"
              :ui="inputUi"
            >
              <template #trailing>
                <UIcon
                  v-if="usernameStatus === 'checking'"
                  name="i-lucide-loader-circle"
                  class="animate-spin"
                />
                <UIcon
                  v-else-if="usernameStatus === 'available'"
                  name="i-lucide-check"
                  class="text-success"
                />
                <UIcon
                  v-else-if="usernameStatus === 'taken'"
                  name="i-lucide-x"
                  class="text-error"
                />
              </template>
            </UInput>
          </UFormField>

          <UFormField
            label="Password"
            name="password"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <PasswordInput
              v-model="detailsState.password"
              placeholder="At least 8 characters"
              autocomplete="new-password"
              class="w-full border border-main dark:border-main-dark"
              :ui="inputUi"
            />
          </UFormField>

          <UFormField
            label="Confirm password"
            name="password_confirmation"
            class="mb-3 2xl:mb-4"
            :ui="fieldUi"
          >
            <PasswordInput
              v-model="detailsState.password_confirmation"
              placeholder="Re-enter your password"
              autocomplete="new-password"
              class="w-full border border-main dark:border-main-dark"
              :ui="inputUi"
            />
          </UFormField>

          <div class="mt-1 flex flex-wrap items-center gap-2.5 2xl:gap-3">
            <UButton
              type="submit"
              color="neutral"
              size="sm"
              :loading="loading"
              class="rounded-none px-3.5 py-[7px] font-mono text-xs 2xl:px-4 2xl:py-2 2xl:text-sm"
            >
              Create account
            </UButton>
          </div>
        </UForm>

        <p class="mt-3.5 border-t border-border pt-3 font-mono text-xs text-muted dark:border-border-dark 2xl:mt-5 2xl:pt-4 2xl:text-sm">
          Already have an account?
          <NuxtLink
            to="/login"
            class="text-primary underline underline-offset-2 hover:text-primary/80"
          >
            Log in →
          </NuxtLink>
        </p>
      </fieldset>
    </div>
  </section>
</template>

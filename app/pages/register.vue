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
}).refine((data) => data.password === data.password_confirmation, {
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
  <UCard>
    <template #header>
      <h1 class="text-lg font-semibold">
        Create your account
      </h1>
      <p class="text-sm text-muted">
        <template v-if="step === 'email'">
          Step 1 of 3 — verify your email
        </template>
        <template v-else-if="step === 'otp'">
          Step 2 of 3 — enter the code we sent you
        </template>
        <template v-else>
          Step 3 of 3 — set up your profile
        </template>
      </p>
    </template>

    <UForm
      v-if="step === 'email'"
      :schema="emailSchema"
      :state="emailState"
      class="space-y-4"
      @submit="submitEmail"
    >
      <UFormField
        label="Email"
        name="email"
      >
        <UInput
          v-model="emailState.email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Send verification code
      </UButton>
    </UForm>

    <UForm
      v-else-if="step === 'otp'"
      :schema="otpSchema"
      :state="otpState"
      class="space-y-4"
      @submit="submitOtp"
    >
      <UFormField
        label="Verification code"
        name="otp"
        :help="`Sent to ${email}`"
      >
        <UInput
          v-model="otpState.otp"
          maxlength="6"
          placeholder="000000"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Verify code
      </UButton>
      <UButton
        variant="link"
        color="neutral"
        block
        @click="step = 'email'"
      >
        Use a different email
      </UButton>
    </UForm>

    <UForm
      v-else
      :schema="detailsSchema"
      :state="detailsState"
      class="space-y-4"
      @submit="submitDetails"
    >
      <UFormField
        label="Name"
        name="name"
      >
        <UInput
          v-model="detailsState.name"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Username"
        name="username"
        :help="usernameStatus === 'taken' ? 'This username is already taken' : usernameStatus === 'available' ? 'Username is available' : 'Lowercase letters, numbers, and underscores only'"
      >
        <UInput
          v-model="detailsState.username"
          placeholder="jane_doe"
          class="w-full"
          :color="usernameStatus === 'taken' ? 'error' : usernameStatus === 'available' ? 'success' : undefined"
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
      >
        <UInput
          v-model="detailsState.password"
          type="password"
          placeholder="At least 8 characters"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Confirm password"
        name="password_confirmation"
      >
        <UInput
          v-model="detailsState.password_confirmation"
          type="password"
          placeholder="Re-enter your password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Create account
      </UButton>
    </UForm>

    <template #footer>
      <p class="text-sm text-center text-muted">
        Already have an account?
        <ULink
          to="/login"
          class="text-primary font-medium"
        >
          Log in
        </ULink>
      </p>
    </template>
  </UCard>
</template>

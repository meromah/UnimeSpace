<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Reset your password' })

const auth = useAuthStore()
const toast = useToast()

const step = ref<'email' | 'reset'>('email')
const loading = ref(false)
const email = ref('')

const emailSchema = z.object({
  email: z.string().email('Enter a valid email address')
})
const emailState = reactive({ email: '' })

async function submitEmail(event: FormSubmitEvent<z.output<typeof emailSchema>>) {
  loading.value = true
  try {
    await auth.requestPasswordReset(event.data.email)
    email.value = event.data.email
    step.value = 'reset'
    toast.add({
      title: 'Check your inbox',
      description: 'If an account exists for that email, a reset code is on its way.',
      color: 'success'
    })
  } finally {
    loading.value = false
  }
}

const resetSchema = z.object({
  otp: z.string().length(6, 'Enter the 6-digit code'),
  new_password: z.string().min(8, 'Password must be at least 8 characters'),
  new_password_confirmation: z.string()
}).refine((data) => data.new_password === data.new_password_confirmation, {
  message: 'Passwords do not match',
  path: ['new_password_confirmation']
})
const resetState = reactive({
  otp: '',
  new_password: '',
  new_password_confirmation: ''
})

async function submitReset(event: FormSubmitEvent<z.output<typeof resetSchema>>) {
  loading.value = true
  try {
    await auth.confirmPasswordReset({ email: email.value, ...event.data })
    toast.add({ title: 'Password reset', description: 'You can now log in with your new password.', color: 'success' })
    await navigateTo('/login')
  } catch (error) {
    toast.add({ title: 'Reset failed', description: apiErrorMessage(error, 'That code is invalid or has expired.'), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <h1 class="text-lg font-semibold">
        Reset your password
      </h1>
      <p
        v-if="step === 'email'"
        class="text-sm text-muted"
      >
        Enter your email and we'll send you a reset code.
      </p>
      <p
        v-else
        class="text-sm text-muted"
      >
        Enter the code sent to {{ email }} and choose a new password.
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
          autocomplete="email"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Send reset code
      </UButton>
    </UForm>

    <UForm
      v-else
      :schema="resetSchema"
      :state="resetState"
      class="space-y-4"
      @submit="submitReset"
    >
      <UFormField
        label="Verification code"
        name="otp"
      >
        <UInput
          v-model="resetState.otp"
          maxlength="6"
          placeholder="000000"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="New password"
        name="new_password"
      >
        <UInput
          v-model="resetState.new_password"
          type="password"
          placeholder="At least 8 characters"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Confirm new password"
        name="new_password_confirmation"
      >
        <UInput
          v-model="resetState.new_password_confirmation"
          type="password"
          placeholder="Re-enter your new password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Reset password
      </UButton>
    </UForm>

    <template #footer>
      <p class="text-sm text-center text-muted">
        <ULink
          to="/login"
          class="text-primary font-medium"
        >
          Back to log in
        </ULink>
      </p>
    </template>
  </UCard>
</template>

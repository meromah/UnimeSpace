<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Log in' })

const auth = useAuthStore()
const toast = useToast()
const route = useRoute()
const loading = ref(false)

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters')
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  email: '',
  password: ''
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    await auth.login(event.data)
    const redirect = (route.query.redirect as string) || '/'
    await navigateTo(redirect)
  } catch (error) {
    toast.add({
      title: 'Log in failed',
      description: apiErrorMessage(error, 'Invalid credentials.'),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <h1 class="text-lg font-semibold">
        Welcome back
      </h1>
      <p class="text-sm text-muted">
        Log in to continue to Unime Space.
      </p>
    </template>

    <UForm
      :schema="schema"
      :state="state"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField
        label="Email"
        name="email"
      >
        <UInput
          v-model="state.email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Password"
        name="password"
      >
        <UInput
          v-model="state.password"
          type="password"
          placeholder="Enter your password"
          autocomplete="current-password"
          class="w-full"
        />
      </UFormField>

      <div class="flex justify-end">
        <UButton
          to="/forgot-password"
          variant="link"
          color="neutral"
          size="sm"
        >
          Forgot password?
        </UButton>
      </div>

      <UButton
        type="submit"
        block
        :loading="loading"
      >
        Log in
      </UButton>
    </UForm>

    <template #footer>
      <p class="text-sm text-center text-muted">
        Don't have an account?
        <ULink
          to="/register"
          class="text-primary font-medium"
        >
          Sign up
        </ULink>
      </p>
    </template>
  </UCard>
</template>

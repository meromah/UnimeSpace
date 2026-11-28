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
      Log in
    </h1>
    <p class="mb-5 text-sm text-muted 2xl:text-base">
      Sign in to keep your session active.
    </p>

    <div class="mt-[18px] 2xl:mt-6">
      <fieldset class="min-w-0 border border-main px-3.5 pb-3 pt-2 dark:border-main-dark 2xl:px-5 2xl:pb-5 2xl:pt-3">
        <legend class="px-1.5 font-mono text-xs font-bold text-highlighted 2xl:text-sm">
          Log in
        </legend>

        <UForm
          :schema="schema"
          :state="state"
          @submit="onSubmit"
        >
          <UFormField
            label="Email address"
            name="email"
            class="mb-3 2xl:mb-4"
            :ui="{
              label: 'mb-1 block font-mono text-xs font-normal text-muted 2xl:text-sm',
              container: 'mt-1',
              error: 'mt-1 font-mono text-xs 2xl:text-sm'
            }"
          >
            <UInput
              v-model="state.email"
              type="email"
              placeholder="you@example.com"
              autocomplete="email"
              size="sm"
              color="primary"
              class="w-full border border-main dark:border-main-dark"
              :ui="{ base: 'rounded-none bg-transparent placeholder:text-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary 2xl:py-2 2xl:text-base' }"
            />
          </UFormField>

          <UFormField
            label="Password"
            name="password"
            class="mb-3 2xl:mb-4"
            :ui="{
              label: 'mb-1 block font-mono text-xs font-normal text-muted 2xl:text-sm',
              container: 'mt-1',
              error: 'mt-1 font-mono text-xs 2xl:text-sm'
            }"
          >
            <UInput
              v-model="state.password"
              type="password"
              placeholder="••••••••"
              autocomplete="current-password"
              size="sm"
              color="primary"
              class="w-full border border-main dark:border-main-dark"
              :ui="{ base: 'rounded-none bg-transparent placeholder:text-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary 2xl:py-2 2xl:text-base' }"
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
              Log in
            </UButton>
            <NuxtLink
              to="/forgot-password"
              class="font-mono text-xs text-primary underline underline-offset-2 hover:text-primary/80 2xl:text-sm"
            >
              Forgot password?
            </NuxtLink>
          </div>
        </UForm>

        <p class="mt-3.5 border-t border-border pt-3 font-mono text-xs text-muted dark:border-border-dark 2xl:mt-5 2xl:pt-4 2xl:text-sm">
          New to Unime Space?
          <NuxtLink
            to="/register"
            class="text-primary underline underline-offset-2 hover:text-primary/80"
          >
            Create an account →
          </NuxtLink>
        </p>
      </fieldset>
    </div>
  </section>
</template>

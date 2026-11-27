<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({ title: 'Contact us' })

const api = useApi()
const toast = useToast()
const loading = ref(false)
const sent = ref(false)

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Enter a valid email address'),
  subject: z.string().min(1, 'Subject is required').max(255),
  body: z.string().min(1, 'Message is required').max(20000)
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  name: '',
  email: '',
  subject: '',
  body: ''
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    await api('/contacts', { method: 'POST', body: event.data })
    sent.value = true
  } catch (error) {
    toast.add({ title: 'Could not send message', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-lg">
    <h1 class="text-2xl font-bold mb-6">
      Contact us
    </h1>

    <UCard>
      <div
        v-if="sent"
        class="text-center py-6 space-y-2"
      >
        <UIcon
          name="i-lucide-check-circle"
          class="size-10 text-success mx-auto"
        />
        <p class="font-medium">
          Thanks for reaching out!
        </p>
        <p class="text-sm text-muted">
          We'll get back to you as soon as we can.
        </p>
      </div>

      <UForm
        v-else
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          label="Name"
          name="name"
        >
          <UInput
            v-model="state.name"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Email"
          name="email"
        >
          <UInput
            v-model="state.email"
            type="email"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Subject"
          name="subject"
        >
          <UInput
            v-model="state.subject"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Message"
          name="body"
        >
          <UTextarea
            v-model="state.body"
            :rows="5"
            class="w-full"
          />
        </UFormField>
        <UButton
          type="submit"
          block
          :loading="loading"
        >
          Send message
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

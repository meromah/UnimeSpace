<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Create a test' })

const route = useRoute()
const api = useApi()
const toast = useToast()
const loading = ref(false)

const name = route.params.name as string

const schema = z.object({
  title: z.string().min(1).max(255),
  // the API rejects a test without a description, even an empty one (UnimeSpaceApi#23)
  description: z.string().trim().min(1, 'A description is required').max(2000),
  duration: z.number().min(1).max(3600).optional()
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  title: '',
  description: '',
  duration: 600
})

const noDuration = ref(false)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const res = await api<{ data: Test }>(`/boards/${name}/tests`, {
      method: 'POST',
      body: {
        title: event.data.title,
        description: event.data.description,
        ...(noDuration.value ? {} : { duration: event.data.duration })
      }
    })
    toast.add({ title: 'Test created as a draft', description: 'Add questions before publishing.', color: 'success' })
    await navigateTo(`/boards/${name}/tests/${res.data.id}/edit`)
  } catch (error) {
    toast.add({ title: 'Could not create test', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-lg">
    <UCard>
      <template #header>
        <h1 class="text-lg font-semibold">
          Create a test
        </h1>
        <p class="text-sm text-muted">
          Starts as a draft — you'll add questions next, then publish when ready.
        </p>
      </template>

      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          label="Title"
          name="title"
        >
          <UInput
            v-model="state.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Description"
          name="description"
        >
          <UTextarea
            v-model="state.description"
            class="w-full"
            :rows="4"
          />
        </UFormField>

        <UFormField
          label="Time limit"
          name="duration"
        >
          <div class="flex items-center gap-3">
            <UInputNumber
              v-model="state.duration"
              :disabled="noDuration"
              :min="1"
              :max="3600"
              class="w-32"
            />
            <span class="text-sm text-muted">seconds</span>
            <UCheckbox
              v-model="noDuration"
              label="No time limit"
            />
          </div>
        </UFormField>

        <UButton
          type="submit"
          block
          :loading="loading"
        >
          Create test
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

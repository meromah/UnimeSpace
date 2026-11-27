<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Create a desc' })

const api = useApi()
const toast = useToast()
const loading = ref(false)
const nameStatus = ref<'idle' | 'checking' | 'available' | 'taken'>('idle')

const schema = z.object({
  name: z.string().regex(/^[A-Za-z0-9_]+$/, 'Letters, numbers, and underscores only').min(3).max(30),
  description: z.string().max(2000).optional()
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ name: '', description: '' })

const checkName = useDebounceFn(async () => {
  if (!state.name || !/^[A-Za-z0-9_]{3,30}$/.test(state.name)) {
    nameStatus.value = 'idle'
    return
  }
  nameStatus.value = 'checking'
  try {
    const res = await api<{ isAvailable: boolean }>('/descs/isNameAvailable', { query: { value: state.name } })
    nameStatus.value = res.isAvailable ? 'available' : 'taken'
  } catch {
    nameStatus.value = 'idle'
  }
}, 400)
watch(() => state.name, checkName)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const res = await api<{ data: Desc }>('/descs', {
      method: 'POST',
      body: { name: event.data.name, description: event.data.description ?? '' }
    })
    toast.add({ title: 'Desc created', color: 'success' })
    await navigateTo(`/descs/${res.data.name}`)
  } catch (error) {
    toast.add({ title: 'Could not create desc', description: apiErrorMessage(error), color: 'error' })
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
          Create a desc
        </h1>
        <p class="text-sm text-muted">
          A desc is a community for coding tests around a topic (e.g. "arrays", "graphs").
        </p>
      </template>

      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          label="Name"
          name="name"
          :help="nameStatus === 'taken' ? 'This name is already taken' : nameStatus === 'available' ? 'Available' : 'Letters, numbers, and underscores only'"
        >
          <UInput
            v-model="state.name"
            placeholder="graph_algorithms"
            class="w-full"
            :color="nameStatus === 'taken' ? 'error' : nameStatus === 'available' ? 'success' : undefined"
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

        <UButton
          type="submit"
          block
          :loading="loading"
        >
          Create desc
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

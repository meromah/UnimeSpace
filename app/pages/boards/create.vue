<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })
useSeoMeta({
  title: 'Create a board',
  description: 'Start a community around a topic, with posts and tests.'
})

const boards = useBoards()
const toast = useToast()
const loading = ref(false)
const nameStatus = ref<'idle' | 'checking' | 'available' | 'taken'>('idle')

const schema = z.object({
  name: z.string().regex(/^[A-Za-z0-9_]+$/, 'Letters, numbers, and underscores only').min(3).max(30),
  description: z.string().max(1000).optional()
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ name: '', description: '' })

const checkName = useDebounceFn(async () => {
  if (!state.name || state.name.length < 3) {
    nameStatus.value = 'idle'
    return
  }
  nameStatus.value = 'checking'
  try {
    const res = await boards.checkNameAvailability(state.name)
    nameStatus.value = res.isAvailable ? 'available' : 'taken'
  } catch {
    nameStatus.value = 'idle'
  }
}, 400)

watch(() => state.name, checkName)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const res = await boards.create(event.data)
    toast.add({ title: 'Board created', color: 'success' })
    await navigateTo(`/boards/${res.data.name}`)
  } catch (error) {
    toast.add({ title: 'Could not create board', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-xl">
    <UCard>
      <template #header>
        <h1 class="text-lg font-semibold">
          Create a board
        </h1>
        <p class="text-sm text-muted">
          A board is a community around a topic, where members share posts and take tests.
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
          :help="nameStatus === 'taken' ? 'This name is already taken' : 'Letters, numbers, and underscores only, 3-30 characters'"
        >
          <UInput
            v-model="state.name"
            placeholder="my_board"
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
            :rows="4"
            class="w-full"
            placeholder="What's this board about?"
          />
        </UFormField>

        <UButton
          type="submit"
          :loading="loading"
        >
          Create board
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

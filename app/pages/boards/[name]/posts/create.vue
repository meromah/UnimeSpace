<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const boardName = route.params.name as string
const posts = usePosts()
const toast = useToast()
const loading = ref(false)

useSeoMeta({ title: () => `New post in ${boardName}` })

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  body: z.string().max(20000).optional()
})
type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({ title: '', body: '' })

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const res = await posts.create(boardName, event.data)
    toast.add({ title: 'Post published', color: 'success' })
    await navigateTo(`/boards/${boardName}/posts/${res.data.id}`)
  } catch (error) {
    toast.add({ title: 'Could not publish post', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-2xl">
    <UCard>
      <template #header>
        <h1 class="text-lg font-semibold">
          New post in {{ boardName }}
        </h1>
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
          label="Body"
          name="body"
          help="Markdown is supported."
        >
          <UTextarea
            v-model="state.body"
            :rows="10"
            class="w-full"
          />
        </UFormField>
        <UButton
          type="submit"
          :loading="loading"
        >
          Publish
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const boardName = route.params.name as string
const postId = route.params.post as string

const posts = usePosts()
const auth = useAuthStore()
const toast = useToast()

const { data } = await useAsyncData(`post-edit-${boardName}-${postId}`, () => posts.show(boardName, postId))
if (!data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found' })
}
if (data.value.data.author_id !== auth.user?.id) {
  toast.add({ title: 'Only the post author can edit this post', color: 'warning' })
  await navigateTo(`/boards/${boardName}/posts/${postId}`)
}

useSeoMeta({ title: () => `Edit ${data.value?.data.title}` })

const schema = z.object({
  title: z.string().min(1).max(255),
  body: z.string().max(20000).optional()
})
type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({
  title: data.value.data.title,
  body: data.value.data.body ?? ''
})

const loading = ref(false)
async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    await posts.update(boardName, postId, event.data)
    toast.add({ title: 'Post updated', color: 'success' })
    await navigateTo(`/boards/${boardName}/posts/${postId}`)
  } catch (error) {
    toast.add({ title: 'Could not update post', description: apiErrorMessage(error), color: 'error' })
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
          Edit post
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
          Save changes
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const boardName = route.params.name as string
const boards = useBoards()
const auth = useAuthStore()
const toast = useToast()
const config = useRuntimeConfig()

const { data } = await useAsyncData(`board-edit-${boardName}`, () => boards.show(boardName))
if (!data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Board not found' })
}
if (data.value.data.author_id !== auth.user?.id) {
  toast.add({ title: 'Only the board author can edit this board', color: 'warning' })
  await navigateTo(`/boards/${boardName}`)
}

useSeoMeta({ title: () => `Edit ${boardName}` })

const board = ref(data.value.data)

const schema = z.object({
  name: z.string().regex(/^[A-Za-z0-9_]+$/).min(3).max(30),
  description: z.string().max(1000).optional()
})
type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({
  name: board.value.name,
  description: board.value.description ?? ''
})

const loading = ref(false)
const bannerInput = useTemplateRef<HTMLInputElement>('bannerInput')
const avatarInput = useTemplateRef<HTMLInputElement>('avatarInput')
async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const res = await boards.update(boardName, event.data)
    toast.add({ title: 'Board updated', color: 'success' })
    if (res.data.name !== boardName) {
      await navigateTo(`/boards/${res.data.name}/edit`)
    } else {
      board.value = res.data
    }
  } catch (error) {
    toast.add({ title: 'Could not update board', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loading.value = false
  }
}

const bannerUrl = computed(() => board.value.banner?.file_hash ? fileUrl(board.value.banner.file_hash, config.public.apiBase) : null)
const avatarUrl = computed(() => board.value.avatar?.file_hash ? fileUrl(board.value.avatar.file_hash, config.public.apiBase) : undefined)

const uploadingBanner = ref(false)
const uploadingAvatar = ref(false)

async function onBannerChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploadingBanner.value = true
  try {
    await boards.uploadBanner(boardName, file)
    const fresh = await boards.show(boardName)
    board.value = fresh.data
    toast.add({ title: 'Banner updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Could not upload banner', description: apiErrorMessage(error), color: 'error' })
  } finally {
    uploadingBanner.value = false
  }
}

async function onAvatarChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploadingAvatar.value = true
  try {
    await boards.uploadAvatar(boardName, file)
    const fresh = await boards.show(boardName)
    board.value = fresh.data
    toast.add({ title: 'Avatar updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Could not upload avatar', description: apiErrorMessage(error), color: 'error' })
  } finally {
    uploadingAvatar.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-xl space-y-6">
    <h1 class="text-2xl font-bold">
      Edit board
    </h1>

    <UCard>
      <template #header>
        <h2 class="font-semibold">
          Images
        </h2>
      </template>
      <div class="space-y-4">
        <div>
          <p class="text-sm text-muted mb-2">
            Banner
          </p>
          <div
            class="h-24 rounded-lg bg-elevated bg-cover bg-center mb-2"
            :style="bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : {}"
          />
          <UButton
            size="sm"
            variant="subtle"
            :loading="uploadingBanner"
            @click="bannerInput?.click()"
          >
            Upload banner
          </UButton>
          <input
            ref="bannerInput"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            class="hidden"
            @change="onBannerChange"
          >
        </div>
        <div>
          <p class="text-sm text-muted mb-2">
            Avatar
          </p>
          <UAvatar
            :src="avatarUrl"
            :alt="board.name"
            size="xl"
            class="mb-2"
          />
          <UButton
            size="sm"
            variant="subtle"
            :loading="uploadingAvatar"
            @click="avatarInput?.click()"
          >
            Upload avatar
          </UButton>
          <input
            ref="avatarInput"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            class="hidden"
            @change="onAvatarChange"
          >
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="font-semibold">
          Details
        </h2>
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
        >
          <UInput
            v-model="state.name"
            class="w-full"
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

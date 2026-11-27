<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const api = useApi()
const auth = useAuthStore()
const toast = useToast()
const config = useRuntimeConfig()

const name = ref(route.params.name as string)

const { data, refresh } = await useAsyncData(`desc-edit-${name.value}`, () =>
  api<{ data: Desc }>(`/descs/${name.value}`)
)

if (!data.value?.data) {
  throw createError({ statusCode: 404, statusMessage: 'Desc not found' })
}
if (auth.user?.id !== data.value.data.author_id) {
  throw createError({ statusCode: 403, statusMessage: 'Only the desc author can manage this page.' })
}

useSeoMeta({ title: () => `Manage ${data.value?.data?.name}` })

const schema = z.object({
  name: z.string().regex(/^[A-Za-z0-9_]+$/).min(3).max(30),
  description: z.string().max(2000).optional()
})
const state = reactive({
  name: data.value.data.name,
  description: data.value.data.description ?? ''
})
const saving = ref(false)

async function onSubmit(event: FormSubmitEvent<z.output<typeof schema>>) {
  saving.value = true
  try {
    await api(`/descs/${name.value}`, { method: 'PUT', body: event.data })
    toast.add({ title: 'Saved', color: 'success' })
    if (event.data.name !== name.value) {
      await navigateTo(`/descs/${event.data.name}/edit`)
      return
    }
    await refresh()
  } catch (error) {
    toast.add({ title: 'Could not save', description: apiErrorMessage(error), color: 'error' })
  } finally {
    saving.value = false
  }
}

const avatar = computed(() => {
  const hash = (data.value?.data?.avatar as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) ?? undefined : undefined
})
const banner = computed(() => {
  const hash = (data.value?.data?.banner as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) ?? undefined : undefined
})

const uploadingAvatar = ref(false)
const uploadingBanner = ref(false)

async function uploadImage(kind: 'avatar' | 'banner', file: File) {
  const formData = new FormData()
  formData.append('files[]', file)
  const loadingRef = kind === 'avatar' ? uploadingAvatar : uploadingBanner
  loadingRef.value = true
  try {
    await api(`/files/descs/${name.value}/${kind}`, { method: 'POST', body: formData })
    await refresh()
    toast.add({ title: `${kind === 'avatar' ? 'Avatar' : 'Banner'} updated`, color: 'success' })
  } catch (error) {
    toast.add({ title: 'Upload failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    loadingRef.value = false
  }
}

function onFilePicked(kind: 'avatar' | 'banner', event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) uploadImage(kind, file)
}

async function deleteDesc() {
  try {
    await api(`/descs/${name.value}`, { method: 'DELETE' })
    toast.add({ title: 'Desc deleted', color: 'success' })
    await navigateTo('/descs')
  } catch (error) {
    toast.add({ title: 'Could not delete desc', description: apiErrorMessage(error), color: 'error' })
  }
}
</script>

<template>
  <UContainer
    v-if="data?.data"
    class="py-8 max-w-lg space-y-6"
  >
    <h1 class="text-2xl font-bold">
      Manage {{ data.data.name }}
    </h1>

    <UCard>
      <template #header>
        Images
      </template>
      <div class="flex items-center gap-6">
        <div class="text-center">
          <UAvatar
            :src="avatar"
            icon="i-lucide-code-2"
            size="3xl"
          />
          <label class="block mt-2">
            <UButton
              as="span"
              size="xs"
              variant="subtle"
              :loading="uploadingAvatar"
            >
              Change avatar
            </UButton>
            <input
              type="file"
              accept="image/*"
              class="hidden"
              @change="onFilePicked('avatar', $event)"
            >
          </label>
        </div>
        <div class="flex-1 text-center">
          <div
            class="h-20 rounded-lg bg-elevated bg-cover bg-center"
            :style="banner ? `background-image:url(${banner})` : ''"
          />
          <label class="block mt-2">
            <UButton
              as="span"
              size="xs"
              variant="subtle"
              :loading="uploadingBanner"
            >
              Change banner
            </UButton>
            <input
              type="file"
              accept="image/*"
              class="hidden"
              @change="onFilePicked('banner', $event)"
            >
          </label>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        Details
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
            class="w-full"
            :rows="4"
          />
        </UFormField>
        <UButton
          type="submit"
          :loading="saving"
        >
          Save changes
        </UButton>
      </UForm>
    </UCard>

    <UCard :ui="{ root: 'border-error/50' }">
      <template #header>
        <span class="text-error font-medium">Danger zone</span>
      </template>
      <p class="text-sm text-muted mb-3">
        Deleting a desc removes it permanently, including its tests.
      </p>
      <UButton
        color="error"
        variant="subtle"
        @click="deleteDesc"
      >
        Delete this desc
      </UButton>
    </UCard>
  </UContainer>
</template>

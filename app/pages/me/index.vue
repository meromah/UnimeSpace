<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Account settings' })

const auth = useAuthStore()
const api = useApi()
const config = useRuntimeConfig()
const toast = useToast()

// Independent requests: run them at the same time (the server render waits for the slower one).
const [{ data: profileData, refresh: refreshProfile }, { data: enrollmentYears }] = await Promise.all([
  useAsyncData('me-profile', () =>
    api<{ data: UserProfile }>('/me/profile')
  ),
  useAsyncData('enrollment-years', () =>
    api<{ data: EnrollmentYear[] }>('/enrollment-year')
  )
])

const avatarUrl = computed(() =>
  fileUrl(auth.user?.avatar?.file_hash, config.public.apiBase)
)
const bannerUrl = computed(() =>
  fileUrl(auth.user?.banner?.file_hash, config.public.apiBase)
)

// --- Account (name/username) ---
const accountLoading = ref(false)
const accountSchema = z.object({
  name: z.string().min(1).max(255),
  username: z.string().regex(/^[a-z0-9_]+$/, 'Lowercase letters, numbers, and underscores only').min(3).max(20)
})
const accountState = reactive({
  name: auth.user?.name ?? '',
  username: auth.user?.username ?? ''
})

async function saveAccount(event: FormSubmitEvent<z.output<typeof accountSchema>>) {
  accountLoading.value = true
  try {
    await api('/me', { method: 'PUT', body: event.data })
    await auth.fetchMe()
    toast.add({ title: 'Account updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Update failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    accountLoading.value = false
  }
}

// --- Profile (bio/sex/birth date/enrollment year) ---
const profileLoading = ref(false)
const profileState = reactive({
  biography: profileData.value?.data?.biography ?? '',
  sex: profileData.value?.data?.sex ?? undefined,
  birth_date: profileData.value?.data?.birth_date ?? '',
  enrollment_year_id: profileData.value?.data?.enrollment_year_id ?? undefined
})

async function saveProfile() {
  profileLoading.value = true
  try {
    const body: Record<string, unknown> = {}
    if (profileState.biography) body.biography = profileState.biography
    if (profileState.sex) body.sex = profileState.sex
    if (profileState.birth_date) body.birth_date = profileState.birth_date
    if (profileState.enrollment_year_id) body.enrollment_year_id = profileState.enrollment_year_id

    await api('/me/profile', { method: 'PUT', body })
    await refreshProfile()
    toast.add({ title: 'Profile updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Update failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    profileLoading.value = false
  }
}

// --- Avatar / banner upload ---
const avatarUploading = ref(false)
const bannerUploading = ref(false)
const avatarInput = useTemplateRef<HTMLInputElement>('avatarInput')
const bannerInput = useTemplateRef<HTMLInputElement>('bannerInput')

async function onAvatarChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  avatarUploading.value = true
  try {
    const form = new FormData()
    form.append('files[]', file)
    await api('/files/me/avatar', { method: 'POST', body: form })
    await auth.fetchMe()
    toast.add({ title: 'Avatar updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Upload failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    avatarUploading.value = false
  }
}

async function onBannerChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  bannerUploading.value = true
  try {
    const form = new FormData()
    form.append('files[]', file)
    await api('/files/me/banner', { method: 'POST', body: form })
    await auth.fetchMe()
    toast.add({ title: 'Banner updated', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Upload failed', description: apiErrorMessage(error), color: 'error' })
  } finally {
    bannerUploading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-2xl space-y-6">
    <h1 class="text-2xl font-bold">
      Account settings
    </h1>

    <UCard>
      <template #header>
        <h2 class="font-semibold">
          Profile picture & banner
        </h2>
      </template>
      <div class="flex flex-col sm:flex-row gap-6">
        <div class="flex flex-col items-center gap-2">
          <UAvatar
            :src="avatarUrl ?? undefined"
            :alt="auth.user?.name"
            size="3xl"
          />
          <label>
            <UButton
              size="xs"
              variant="soft"
              :loading="avatarUploading"
              @click="avatarInput?.click()"
            >
              Change avatar
            </UButton>
            <input
              ref="avatarInput"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              class="hidden"
              @change="onAvatarChange"
            >
          </label>
        </div>
        <div class="flex-1 flex flex-col gap-2">
          <div
            class="h-24 w-full bg-muted rounded-md bg-cover bg-center"
            :style="bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined"
          />
          <UButton
            size="xs"
            variant="soft"
            class="w-fit"
            :loading="bannerUploading"
            @click="bannerInput?.click()"
          >
            Change banner
          </UButton>
          <input
            ref="bannerInput"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            class="hidden"
            @change="onBannerChange"
          >
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="font-semibold">
          Account
        </h2>
      </template>
      <UForm
        :schema="accountSchema"
        :state="accountState"
        class="space-y-4"
        @submit="saveAccount"
      >
        <UFormField
          label="Name"
          name="name"
        >
          <UInput
            v-model="accountState.name"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Username"
          name="username"
        >
          <UInput
            v-model="accountState.username"
            class="w-full"
          />
        </UFormField>
        <UButton
          type="submit"
          :loading="accountLoading"
        >
          Save
        </UButton>
      </UForm>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="font-semibold">
          Public profile
        </h2>
      </template>
      <div class="space-y-4">
        <UFormField label="Biography">
          <UTextarea
            v-model="profileState.biography"
            :rows="3"
            class="w-full"
            placeholder="Tell others about yourself"
          />
        </UFormField>
        <div class="grid sm:grid-cols-2 gap-4">
          <UFormField label="Birth date">
            <UInput
              v-model="profileState.birth_date"
              type="date"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Sex">
            <USelect
              v-model="profileState.sex"
              :items="[{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }]"
              class="w-full"
            />
          </UFormField>
        </div>
        <UFormField
          v-if="enrollmentYears?.data?.length"
          label="Enrollment year"
        >
          <USelect
            v-model="profileState.enrollment_year_id"
            :items="enrollmentYears.data.map((y) => ({ label: String(y.year), value: y.id }))"
            class="w-full"
          />
        </UFormField>
        <UButton
          :loading="profileLoading"
          @click="saveProfile"
        >
          Save profile
        </UButton>
      </div>
    </UCard>
  </UContainer>
</template>

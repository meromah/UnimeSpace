<script setup lang="ts">
const route = useRoute()
const api = useApi()
const auth = useAuthStore()
const toast = useToast()
const config = useRuntimeConfig()

const name = computed(() => route.params.name as string)

const { data, refresh } = await useAsyncData(`desc-${name.value}`, () =>
  api<{ data: Desc, subscribed: boolean }>(`/descs/${name.value}`)
)

if (!data.value?.data) {
  throw createError({ statusCode: 404, statusMessage: 'Desc not found' })
}

useSeoMeta({
  title: () => data.value?.data?.name,
  description: () => data.value?.data?.description ?? undefined
})

const { data: testsData, status: testsStatus, refresh: refreshTests } = await useAsyncData(
  `desc-${name.value}-tests`,
  () => api<{ data: Test[] }>(`/descs/${name.value}/tests`, { query: { limit: 30 } })
)

const isAuthor = computed(() => auth.isLoggedIn && auth.user?.id === data.value?.data?.author_id)

const { data: draftsData } = await useAsyncData(
  `desc-${name.value}-drafts`,
  () => isAuthor.value ? api<{ data: Test[] }>(`/descs/${name.value}/tests/drafts`) : Promise.resolve({ data: [] }),
  { watch: [isAuthor] }
)

const banner = computed(() => {
  const hash = (data.value?.data?.banner as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) : null
})
const avatar = computed(() => {
  const hash = (data.value?.data?.avatar as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) ?? undefined : undefined
})

const subscribing = ref(false)
async function toggleSubscribe() {
  if (!auth.isLoggedIn) return navigateTo(`/login?redirect=/descs/${name.value}`)
  subscribing.value = true
  try {
    if (data.value?.subscribed) {
      await api(`/descs/${name.value}/subscribe`, { method: 'DELETE' })
    } else {
      await api(`/descs/${name.value}/subscribe`, { method: 'POST' })
    }
    await refresh()
  } catch (error) {
    toast.add({ title: 'Could not update subscription', description: apiErrorMessage(error), color: 'error' })
  } finally {
    subscribing.value = false
  }
}
</script>

<template>
  <div v-if="data?.data">
    <UContainer class="pt-4">
      <UButton
        to="/descs"
        variant="link"
        color="neutral"
        size="sm"
        icon="i-lucide-arrow-left"
        class="p-0"
      >
        All tests
      </UButton>
    </UContainer>
    <div
      class="h-40 sm:h-56 bg-elevated bg-cover bg-center"
      :style="banner ? `background-image:url(${banner})` : ''"
    />
    <UContainer class="py-6 space-y-6">
      <div class="flex flex-wrap items-start justify-between gap-4 -mt-12">
        <div class="flex items-end gap-4">
          <UAvatar
            :src="avatar"
            :alt="data.data.name"
            icon="i-lucide-code-2"
            size="3xl"
            class="ring-4 ring-default"
          />
          <div>
            <h1 class="text-2xl font-bold">
              {{ data.data.name }}
            </h1>
            <p class="text-sm text-muted">
              {{ data.data.tests_count }} tests · {{ data.data.subscribers_count }} subscribers
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <UButton
            v-if="isAuthor"
            :to="`/descs/${name}/edit`"
            variant="subtle"
            color="neutral"
            icon="i-lucide-settings"
          >
            Manage
          </UButton>
          <UButton
            :color="data.subscribed ? 'neutral' : 'primary'"
            :variant="data.subscribed ? 'subtle' : 'solid'"
            :loading="subscribing"
            @click="toggleSubscribe"
          >
            {{ data.subscribed ? 'Subscribed' : 'Subscribe' }}
          </UButton>
          <UButton
            v-if="auth.isLoggedIn"
            :to="`/descs/${name}/tests/create`"
            icon="i-lucide-plus"
          >
            New test
          </UButton>
        </div>
      </div>

      <p
        v-if="data.data.description"
        class="text-muted"
      >
        {{ data.data.description }}
      </p>

      <UAlert
        v-if="isAuthor && draftsData?.data?.length"
        icon="i-lucide-file-edit"
        color="warning"
        variant="subtle"
        :title="`You have ${draftsData.data.length} draft test(s) in this desc`"
      >
        <template #description>
          <div class="flex flex-wrap gap-2 mt-2">
            <UButton
              v-for="draft in draftsData.data"
              :key="draft.id"
              :to="`/descs/${name}/tests/${draft.id}/edit`"
              size="xs"
              variant="subtle"
            >
              {{ draft.title }}
            </UButton>
          </div>
        </template>
      </UAlert>

      <USeparator label="Tests" />

      <div
        v-if="testsStatus === 'pending'"
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-36"
        />
      </div>
      <div
        v-else-if="testsData?.data?.length"
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <TestCard
          v-for="test in testsData.data"
          :key="test.id"
          :test="test"
        />
      </div>
      <UAlert
        v-else
        icon="i-lucide-info"
        color="neutral"
        variant="subtle"
        title="No published tests yet"
      />
    </UContainer>
  </div>
</template>

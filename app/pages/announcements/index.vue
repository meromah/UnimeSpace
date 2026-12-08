<script setup lang="ts">
useSeoMeta({ title: 'Announcements', description: 'Official announcements from the Unime Space team.' })

const api = useApi()
const page = ref(1)

const { data, status, error } = await useAsyncData(
  () => `announcements-${page.value}`,
  () => api<{ data: LaravelPaginator<Announcement> | Announcement[] }>('/announcements', { query: { page: page.value, limit: 10 } }),
  { watch: [page] }
)

const announcements = computed<Announcement[]>(() => {
  const d = data.value?.data
  if (!d) return []
  return Array.isArray(d) ? d : (d as unknown as { data: Announcement[] }).data ?? []
})
</script>

<template>
  <UContainer class="py-8 max-w-2xl">
    <h1 class="text-2xl font-bold mb-6">
      Announcements
    </h1>

    <div
      v-if="status === 'pending'"
      class="space-y-4"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-24 w-full"
      />
    </div>

    <AppErrorDisplay
      v-else-if="error"
      :error="error"
      title="Could not load the announcements"
    />

    <div
      v-else-if="announcements.length"
      class="space-y-4"
    >
      <UCard
        v-for="a in announcements"
        :key="a.id"
      >
        <template #header>
          <h2 class="font-semibold">
            {{ a.title }}
          </h2>
        </template>
        <p class="whitespace-pre-line text-sm">
          {{ a.body }}
        </p>
        <template #footer>
          <p class="text-xs text-muted">
            {{ new Date(a.created_at).toLocaleDateString() }}
          </p>
        </template>
      </UCard>
    </div>

    <p
      v-else
      class="text-muted text-sm"
    >
      No announcements right now.
    </p>
  </UContainer>
</template>

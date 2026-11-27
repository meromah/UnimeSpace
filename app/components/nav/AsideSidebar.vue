<script setup lang="ts">
const api = useApi()

const search = ref('')
function onSearch() {
  if (search.value.trim()) {
    navigateTo(`/boards?search=${encodeURIComponent(search.value.trim())}`)
  }
}

const { data: announcements } = await useAsyncData('aside-announcements', () =>
  api<{ data: Announcement[] }>('/announcements', { query: { limit: 2 } })
)

interface RecommendedCommunity {
  id: number
  name: string
  description: string | null
  subscribers_count: number
  tests_count?: number
  posts_count?: number
}

const { data: recommended } = await useAsyncData('aside-recommended', () =>
  api<{ data: RecommendedCommunity[] }>('/recommended/communities')
)

function communityHref(c: RecommendedCommunity) {
  return c.tests_count !== undefined ? `/descs/${c.name}` : `/boards/${c.name}`
}
function communityLabel(c: RecommendedCommunity) {
  return c.tests_count !== undefined ? 'Test category' : 'Board'
}
</script>

<template>
  <div class="p-4 space-y-5">
    <UInput
      v-model="search"
      icon="i-lucide-search"
      placeholder="Search boards..."
      class="w-full"
      @keyup.enter="onSearch"
    />

    <div v-if="announcements?.data?.length">
      <h2 class="text-sm font-semibold text-highlighted mb-2">
        Announcements
      </h2>
      <div class="space-y-2">
        <NuxtLink
          v-for="a in announcements.data"
          :key="a.id"
          to="/announcements"
          class="block rounded-lg border border-default p-3 hover:border-primary transition-colors"
        >
          <p class="text-sm font-medium text-highlighted line-clamp-1">
            {{ a.title }}
          </p>
          <p class="text-xs text-muted line-clamp-2 mt-1">
            {{ a.body }}
          </p>
        </NuxtLink>
      </div>
    </div>

    <div v-if="recommended?.data?.length">
      <h2 class="text-sm font-semibold text-highlighted mb-2">
        Recommended communities
      </h2>
      <div class="space-y-2">
        <NuxtLink
          v-for="c in recommended.data"
          :key="c.name"
          :to="communityHref(c)"
          class="flex items-start justify-between gap-2 rounded-lg p-2 hover:bg-elevated transition-colors"
        >
          <div class="min-w-0">
            <p class="text-sm font-medium text-highlighted truncate">
              {{ c.name }}
            </p>
            <p class="text-xs text-muted line-clamp-1">
              {{ c.description || 'No description yet.' }}
            </p>
          </div>
          <UBadge
            size="sm"
            variant="subtle"
            color="neutral"
            class="shrink-0"
          >
            {{ communityLabel(c) }}
          </UBadge>
        </NuxtLink>
      </div>
    </div>

    <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted pt-2 border-t border-default">
      <NuxtLink
        to="/terms"
        class="hover:underline"
      >
        Terms
      </NuxtLink>
      <NuxtLink
        to="/contact"
        class="hover:underline"
      >
        Contact
      </NuxtLink>
      <span>&copy; {{ new Date().getFullYear() }} Unime Space</span>
    </div>
  </div>
</template>

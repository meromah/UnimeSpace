<script setup lang="ts">
const props = defineProps<{
  board: Board
  subscribed?: boolean
}>()

const config = useRuntimeConfig()
const avatarSrc = computed(() =>
  props.board.avatar?.file_hash ? fileUrl(props.board.avatar.file_hash, config.public.apiBase) ?? undefined : undefined
)
</script>

<template>
  <NuxtLink
    :to="`/boards/${board.name}`"
    class="block"
  >
  <UCard class="hover:ring-primary transition-shadow">
    <div class="flex items-start gap-3">
      <UAvatar
        :src="avatarSrc"
        :alt="board.name"
        size="lg"
      />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <h3 class="font-semibold truncate">
            {{ board.name }}
          </h3>
          <UBadge
            v-if="subscribed"
            size="sm"
            color="primary"
            variant="subtle"
          >
            Subscribed
          </UBadge>
        </div>
        <p class="text-sm text-muted line-clamp-2 mt-1">
          {{ board.description || 'No description yet.' }}
        </p>
        <div class="flex items-center gap-4 text-xs text-muted mt-2">
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-file-text" />{{ board.posts_count }} posts
          </span>
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-list-checks" />{{ board.tests_count }} tests
          </span>
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-users" />{{ board.subscribers_count }} subscribers
          </span>
        </div>
      </div>
    </div>
  </UCard>
  </NuxtLink>
</template>

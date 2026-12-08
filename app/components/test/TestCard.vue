<script setup lang="ts">
const props = defineProps<{ test: Test, showBoard?: boolean }>()
const config = useRuntimeConfig()

// Note: author.avatar is a lightweight UserFile pivot ({file_hash} only).
const avatar = computed(() => {
  const hash = (props.test.author?.avatar as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) ?? undefined : undefined
})

const durationLabel = computed(() => {
  if (!props.test.duration) return null
  const minutes = Math.round(props.test.duration / 60)
  return `${minutes} min`
})
</script>

<template>
  <NuxtLink
    :to="`/boards/${test.board?.name}/tests/${test.id}`"
    class="block"
  >
  <UCard class="hover:ring-primary transition-shadow">
    <div class="flex items-center gap-2 mb-2">
      <UAvatar
        :src="avatar"
        :alt="test.author?.username"
        size="xs"
      />
      <span class="text-sm text-muted truncate">{{ test.author?.username }}</span>
      <UBadge
        v-if="showBoard"
        variant="subtle"
        color="neutral"
        size="sm"
      >
        {{ test.board?.name }}
      </UBadge>
    </div>
    <h3 class="font-semibold line-clamp-2">
      {{ test.title }}
    </h3>
    <p
      v-if="test.description"
      class="text-sm text-muted line-clamp-2 mt-1"
    >
      {{ test.description }}
    </p>
    <div class="flex items-center gap-4 text-xs text-muted mt-3">
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-list-checks" />{{ test.questions_count }}
      </span>
      <span
        v-if="durationLabel"
        class="flex items-center gap-1"
      >
        <UIcon name="i-lucide-clock" />{{ durationLabel }}
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-heart" />{{ test.likes_count }}
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-users" />{{ test.submissions_count }}
      </span>
    </div>
  </UCard>
  </NuxtLink>
</template>

<script setup lang="ts">
const props = defineProps<{ desc: Desc }>()
const config = useRuntimeConfig()

// Note: desc.avatar/banner is a lightweight DescFile pivot ({file_hash} only),
// not the full File shape ({hash, filename, ...}) used by post/question files[].
const avatar = computed(() => {
  const hash = (props.desc.avatar as unknown as { file_hash?: string } | null)?.file_hash
  return hash ? fileUrl(hash, config.public.apiBase) ?? undefined : undefined
})
</script>

<template>
  <NuxtLink
    :to="`/descs/${desc.name}`"
    class="block"
  >
  <UCard class="hover:ring-primary transition-shadow">
    <div class="flex items-center gap-3 mb-2">
      <UAvatar
        :src="avatar"
        :alt="desc.name"
        icon="i-lucide-code-2"
        size="md"
      />
      <div class="min-w-0">
        <h3 class="font-semibold truncate">
          {{ desc.name }}
        </h3>
        <p class="text-xs text-muted truncate">
          by {{ desc.author?.username ?? 'unknown' }}
        </p>
      </div>
    </div>
    <p
      v-if="desc.description"
      class="text-sm text-muted line-clamp-2"
    >
      {{ desc.description }}
    </p>
    <div class="flex items-center gap-4 text-xs text-muted mt-3">
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-list-checks" />{{ desc.tests_count }} tests
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-users" />{{ desc.subscribers_count }}
      </span>
    </div>
  </UCard>
  </NuxtLink>
</template>

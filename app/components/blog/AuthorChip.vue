<script setup lang="ts">
const props = defineProps<{
  author: BoardAuthorRef | null
  size?: 'xs' | 'sm' | 'md'
  date?: string
}>()

const config = useRuntimeConfig()

const avatarSrc = computed(() =>
  props.author?.avatar?.file_hash
    ? fileUrl(props.author.avatar.file_hash, config.public.apiBase) ?? undefined
    : undefined
)
</script>

<template>
  <NuxtLink
    v-if="author"
    :to="`/users/${author.username}`"
    class="flex items-center gap-2 min-w-0 hover:opacity-80"
  >
    <UAvatar
      :src="avatarSrc"
      :alt="author.username"
      :size="size ?? 'sm'"
    />
    <span class="text-sm font-medium truncate">{{ author.username }}</span>
    <span
      v-if="date"
      class="text-xs text-muted shrink-0"
    >· {{ useDayjs()(date).fromNow() }}</span>
  </NuxtLink>
  <div
    v-else
    class="flex items-center gap-2 min-w-0 text-muted"
  >
    <UAvatar
      alt="?"
      :size="size ?? 'sm'"
    />
    <span class="text-sm italic">deleted user</span>
    <span
      v-if="date"
      class="text-xs shrink-0"
    >· {{ useDayjs()(date).fromNow() }}</span>
  </div>
</template>

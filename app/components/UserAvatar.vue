<script setup lang="ts">
// Port of UserAvatar.jsx: plain <img>, falls back to the default avatar when
// there is no hash or the file 404s.
const DEFAULT_USER_AVATAR = '/images/default/user-avatar.svg'

const props = withDefaults(defineProps<{
  hash?: string | null
  alt?: string
  loading?: 'lazy' | 'eager'
}>(), {
  hash: null,
  alt: 'User avatar',
  loading: undefined
})

const config = useRuntimeConfig()
const src = computed(() => fileUrl(props.hash, config.public.apiBase) ?? DEFAULT_USER_AVATAR)

function onError(e: Event) {
  const img = e.currentTarget as HTMLImageElement
  if (!img.src.endsWith(DEFAULT_USER_AVATAR)) img.src = DEFAULT_USER_AVATAR
}
</script>

<template>
  <img
    :src="src"
    :alt="alt"
    :loading="loading"
    @error="onError"
  >
</template>

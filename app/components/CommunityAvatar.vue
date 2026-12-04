<script setup lang="ts">
// 1:1 port of CommunityAvatar.jsx: the image, or the name's initials on a gradient.
const props = withDefaults(defineProps<{
  hash?: string | null
  name?: string | null
  alt?: string
  gradientClass?: string
  sizeClass?: string
}>(), {
  hash: null,
  name: '',
  alt: 'Community avatar',
  gradientClass: 'bg-gradient-to-br from-blue-500 to-purple-600',
  sizeClass: 'font-black text-xl'
})

const config = useRuntimeConfig()
const failed = ref(false)
watch(() => props.hash, () => {
  failed.value = false
})

const initials = computed(() => (props.name ?? '')
  .split(' ')
  .map(word => word[0] ?? '')
  .join('')
  .toUpperCase()
  .slice(0, 2))
</script>

<template>
  <div
    v-if="!hash || failed"
    class="w-full h-full flex items-center justify-center text-white"
    :class="[sizeClass, gradientClass]"
  >
    {{ initials }}
  </div>
  <img
    v-else
    :src="fileUrl(hash, config.public.apiBase) ?? undefined"
    :alt="alt"
    class="w-full h-full object-cover"
    @error="failed = true"
  >
</template>

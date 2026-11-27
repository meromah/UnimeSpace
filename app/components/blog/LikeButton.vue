<script setup lang="ts">
defineProps<{
  liked: boolean
  count: number
  size?: 'xs' | 'sm' | 'md'
  disabled?: boolean
}>()

const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <UButton
    :color="liked ? 'error' : 'neutral'"
    :variant="liked ? 'subtle' : 'ghost'"
    :size="size ?? 'sm'"
    icon="i-lucide-heart"
    :disabled="disabled"
    @click="emit('toggle')"
  >
    {{ count }}
  </UButton>
</template>

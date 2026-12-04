<script setup lang="ts">
// Port of RelativeTime.jsx. Rendered on the client only: the text depends on
// the viewer's clock and timezone, which the server doesn't know.
defineOptions({ inheritAttrs: false })
const props = defineProps<{ date?: string | null }>()

const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 60_000)

const text = computed(() => formatRelativeTime(props.date, now.value))
</script>

<template>
  <ClientOnly>
    <span v-bind="$attrs">{{ text }}</span>
    <template #fallback>
      <span v-bind="$attrs" />
    </template>
  </ClientOnly>
</template>

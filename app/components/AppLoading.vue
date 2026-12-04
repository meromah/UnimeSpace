<script setup lang="ts">
// 1:1 port of Loading.jsx. Tailwind's stock indigo is written out because
// main.css repoints indigo-* at the Nuxt UI primary colour.
withDefaults(defineProps<{ message?: string }>(), { message: 'Loading...' })
</script>

<template>
  <div class="flex min-h-[50vh] items-center justify-center">
    <div class="flex flex-col items-center gap-4 text-center">
      <UIcon
        name="i-lucide-loader-2"
        class="h-10 w-10 animate-spin text-[oklch(58.5%_0.233_277.117)] dark:text-[oklch(67.3%_0.182_276.935)]"
        aria-hidden="true"
      />
      <p class="text-sm text-gray-500 dark:text-neutral-400">
        {{ message }}
      </p>
    </div>
  </div>
</template>

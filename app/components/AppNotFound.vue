<script setup lang="ts">
// 1:1 port of NotFound.jsx (rendered inside a page, not as the Nuxt error page).
</script>

<template>
  <div class="relative flex min-h-[60vh] items-center justify-center px-4">
    <div class="flex flex-col items-center text-center max-w-md">
      <UIcon
        name="i-lucide-triangle-alert"
        class="mb-4 h-12 w-12 text-rose-500 dark:text-rose-400"
        aria-hidden="true"
      />

      <h1 class="text-2xl font-semibold text-gray-900 dark:text-neutral-100">
        Page not found
      </h1>

      <p class="mt-2 text-gray-500 dark:text-neutral-400">
        The page you requested doesn't exist or has been moved.
      </p>

      <NuxtLink
        to="/"
        class="mt-6 inline-block text-sm font-medium text-rose-600 dark:text-rose-400 hover:underline"
      >
        Go back home
      </NuxtLink>
    </div>
  </div>
</template>

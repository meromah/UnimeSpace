<script setup lang="ts">
// "My boards" is a filter of the explore page, as in React (/b/all?sort=my).
definePageMeta({ middleware: 'auth' })
await navigateTo('/boards?sort=my', { replace: true })
</script>

<template>
  <div />
</template>

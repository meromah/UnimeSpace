<script setup lang="ts">
// "My descs" is a filter of the explore page, as in React (/d/all?sort=my).
definePageMeta({ middleware: 'auth' })
await navigateTo('/descs?sort=my', { replace: true })
</script>

<template>
  <div />
</template>

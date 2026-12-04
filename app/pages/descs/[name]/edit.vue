<script setup lang="ts">
// React route d/:id/edit → EditDesc.jsx (EditCommunity).
definePageMeta({ middleware: 'auth' })
const route = useRoute()
</script>

<template>
  <CommunityEdit
    :key="String(route.params.name)"
    kind="desc"
    :name="String(route.params.name)"
  />
</template>

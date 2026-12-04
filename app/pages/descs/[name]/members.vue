<script setup lang="ts">
// React route d/:id/members → DescMembers.jsx (CommunityMembers).
definePageMeta({ middleware: 'auth' })
const route = useRoute()
</script>

<template>
  <CommunityMembers
    :key="String(route.params.name)"
    kind="desc"
    :name="String(route.params.name)"
  />
</template>

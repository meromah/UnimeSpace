<script setup lang="ts">
// React route b/:id/members → BoardMembers.jsx (CommunityMembers).
definePageMeta({ middleware: 'auth' })
const route = useRoute()
</script>

<template>
  <CommunityMembers
    :key="String(route.params.name)"
    kind="board"
    :name="String(route.params.name)"
  />
</template>

<script setup lang="ts">
// React route b/:id/edit → EditBoard.jsx (EditCommunity).
definePageMeta({ middleware: 'auth' })
const route = useRoute()
</script>

<template>
  <CommunityEdit
    :key="String(route.params.name)"
    kind="board"
    :name="String(route.params.name)"
  />
</template>

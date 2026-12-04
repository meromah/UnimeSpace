<script setup lang="ts">
// React route b/:boardId → BoardPage.jsx.
const route = useRoute()
</script>

<template>
  <CommunityPage
    :key="`${route.params.name}:${route.query.page ?? 1}`"
    kind="board"
    :name="String(route.params.name)"
  />
</template>

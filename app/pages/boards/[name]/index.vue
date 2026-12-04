<script setup lang="ts">
// React route b/:boardId → BoardPage.jsx.
const route = useRoute()
</script>

<template>
  <CommunityPage
    :key="String(route.params.name)"
    kind="board"
    :name="String(route.params.name)"
  />
</template>

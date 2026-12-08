<script setup lang="ts">
// React route b/:boardId → BoardPage.jsx.
const route = useRoute()
</script>

<template>
  <CommunityPage
    :key="String(route.params.name)"
    :name="String(route.params.name)"
  />
</template>

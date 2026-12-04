<script setup lang="ts">
// React route d/:descId → DescPage.jsx.
const route = useRoute()
</script>

<template>
  <CommunityPage
    :key="`${route.params.name}:${route.query.page ?? 1}`"
    kind="desc"
    :name="String(route.params.name)"
  />
</template>

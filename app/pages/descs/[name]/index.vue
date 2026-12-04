<script setup lang="ts">
// React route d/:descId → DescPage.jsx.
const route = useRoute()
</script>

<template>
  <CommunityPage
    :key="String(route.params.name)"
    kind="desc"
    :name="String(route.params.name)"
  />
</template>

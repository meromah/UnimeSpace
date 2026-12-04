<script setup lang="ts">
// React route b/:community/post/:itemId → Post.jsx with itemType="post".
const route = useRoute()
</script>

<template>
  <PostItemPage
    :key="`${route.params.name}/${route.params.post}`"
    item-type="post"
    :community="String(route.params.name)"
    :item-id="String(route.params.post)"
  />
</template>

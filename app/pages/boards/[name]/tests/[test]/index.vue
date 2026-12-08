<script setup lang="ts">
// React route b/:community/test/:itemId → Post.jsx with itemType="test".
const route = useRoute()
</script>

<template>
  <PostItemPage
    :key="`${route.params.name}/${route.params.test}`"
    item-type="test"
    :community="String(route.params.name)"
    :item-id="String(route.params.test)"
  />
</template>

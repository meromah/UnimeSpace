<script setup lang="ts">
// React route b/:community/post/:itemId → Post.jsx with itemType="post".
// Posts are edited in a dialog on this page; the former edit URL still opens it.
definePageMeta({ alias: '/boards/:name/posts/:post/edit' })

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

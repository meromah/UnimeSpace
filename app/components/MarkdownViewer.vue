<script setup lang="ts">
// Port of markdownViewer/MarkdownViewer.jsx. The per-element classes live in
// main.css under `.md-viewer`, since the HTML comes from renderMarkdown().
const props = defineProps<{ source?: string | null }>()
const html = computed(() => renderMarkdown(props.source))
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- sanitized by renderMarkdown (DOMPurify) -->
  <div
    class="md-viewer"
    v-html="html"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>

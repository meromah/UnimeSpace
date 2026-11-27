<script setup lang="ts">
import DOMPurify from 'dompurify'

useSeoMeta({ title: 'Terms & Conditions' })

const api = useApi()
const { data: rawHtml } = await useAsyncData('terms', () => api<string>('/terms', { parseResponse: (txt) => txt }))

const safeHtml = computed(() => (import.meta.client ? DOMPurify.sanitize(rawHtml.value ?? '') : rawHtml.value ?? ''))
</script>

<template>
  <UContainer class="py-8 max-w-3xl">
    <div
      class="prose dark:prose-invert max-w-none"
      v-html="safeHtml"
    />
  </UContainer>
</template>

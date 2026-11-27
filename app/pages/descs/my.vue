<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'My descs' })

const api = useApi()
const { data, status } = await useAsyncData('my-descs', () => api<{ data: Desc[] }>('/descs/my'))
</script>

<template>
  <UContainer class="py-8 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-bold">
        My descs
      </h1>
      <UButton
        to="/descs/create"
        icon="i-lucide-plus"
      >
        New desc
      </UButton>
    </div>

    <div
      v-if="status === 'pending'"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-36"
      />
    </div>
    <div
      v-else-if="data?.data?.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <TestDescCard
        v-for="desc in data.data"
        :key="desc.id"
        :desc="desc"
      />
    </div>
    <UAlert
      v-else
      icon="i-lucide-info"
      color="neutral"
      variant="subtle"
      title="You haven't created any descs yet"
    />
  </UContainer>
</template>

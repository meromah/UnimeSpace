<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'My boards' })

const boards = useBoards()
const { data, status } = await useAsyncData('boards-my', () => boards.myBoards())
</script>

<template>
  <UContainer class="py-8 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        My boards
      </h1>
      <UButton
        to="/boards/create"
        icon="i-lucide-plus"
      >
        Create board
      </UButton>
    </div>

    <div
      v-if="status === 'pending'"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-32"
      />
    </div>
    <div
      v-else-if="data?.data?.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <BlogBoardCard
        v-for="board in data.data"
        :key="board.id"
        :board="board"
      />
    </div>
    <UAlert
      v-else
      icon="i-lucide-info"
      title="You haven't created any boards yet"
      description="Create one to start a community."
    />
  </UContainer>
</template>

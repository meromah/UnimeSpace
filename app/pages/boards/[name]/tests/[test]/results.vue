<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const api = useApi()

const boardName = route.params.name as string
const testId = Number(route.params.test)

// Independent requests: run them at the same time (the server render waits for the slower one).
// The logs endpoint returns a raw Laravel paginator directly (not the {data, extra}
// wrapper style used elsewhere), so it's handled with its own shape here.
const [{ data: testData }, { data: logs, status, error: logsError }] = await Promise.all([
  useAsyncData(`results-test-${testId}`, () =>
    api<{ data: Test }>(`/boards/${boardName}/tests/${testId}`)
  ),
  useAsyncData(`results-test-${testId}-logs`, () =>
    api<LaravelPaginator<{ id: number, success_rate: number, created_at: string }>>('/test-progress-logs/me', {
      query: { test_id: testId, limit: 20 }
    })
  )
])

useSeoMeta({ title: () => `My attempts: ${testData.value?.data?.title ?? ''}` })
</script>

<template>
  <UContainer class="py-8 max-w-2xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        My attempts
      </h1>
      <UButton
        :to="`/boards/${boardName}/tests/${testId}`"
        variant="ghost"
        color="neutral"
      >
        Back to test
      </UButton>
    </div>

    <div
      v-if="status === 'pending'"
      class="space-y-2"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-12"
      />
    </div>
    <AppErrorDisplay
      v-else-if="logsError"
      :error="logsError"
      title="Could not load your attempts"
    />
    <UTable
      v-else-if="logs?.data?.length"
      :data="logs.data"
      :columns="[
        { accessorKey: 'created_at', header: 'Date' },
        { accessorKey: 'success_rate', header: 'Score' }
      ]"
    />
    <UAlert
      v-else
      icon="i-lucide-info"
      color="neutral"
      variant="subtle"
      title="No attempts yet"
      description="Start the test to see your progress here."
    />
  </UContainer>
</template>

<script setup lang="ts">
const props = defineProps<{
  question: Question
  modelValue: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const api = useApi()
const toast = useToast()
const running = ref(false)
const runResult = ref<{ success: boolean, output?: unknown, expected?: unknown, error?: string }[] | null>(null)

const code = computed({
  get: () => props.modelValue,
  set: (value: string) => emit('update:modelValue', value)
})

function stubCode() {
  const name = props.question.signature?.signature ?? 'solve'
  const argCount = props.question.signature?.arg_nums ?? 1
  const args = Array.from({ length: argCount }, (_, i) => `arg${i + 1}`).join(', ')
  return `def ${name}(${args}):\n    pass\n`
}

if (!code.value) {
  code.value = stubCode()
}

async function runAgainstTestcases() {
  running.value = true
  runResult.value = null
  try {
    const res = await api<{ data: { stdout?: { success: boolean, output?: unknown, expected?: unknown, error?: string } }[] }>(
      '/solutions/old-dsa/check',
      { method: 'POST', body: { question_id: props.question.id, user_solution: code.value } }
    )
    runResult.value = (res.data ?? []).map(r => r.stdout ?? { success: false, error: 'No output.' })
  } catch (error) {
    toast.add({
      title: 'Could not run your code',
      description: apiErrorMessage(error, 'The code execution service is unavailable right now. Please try again later.'),
      color: 'error'
    })
  } finally {
    running.value = false
  }
}
</script>

<template>
  <div class="space-y-2">
    <UAlert
      icon="i-lucide-info"
      color="neutral"
      variant="subtle"
      :title="`Define a function named \`${question.signature?.signature ?? 'solve'}\` — the grader calls it directly with the test's inputs.`"
    />

    <ClientOnly>
      <MonacoEditor
        v-model="code"
        lang="python"
        :options="{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true }"
        style="height: 320px; border-radius: 0.5rem; overflow: hidden;"
        class="border border-default"
      />
      <template #fallback>
        <div class="h-80 flex items-center justify-center border border-default rounded-lg text-muted text-sm">
          Loading editor...
        </div>
      </template>
    </ClientOnly>

    <div class="flex items-center justify-between">
      <UButton
        icon="i-lucide-play"
        variant="subtle"
        :loading="running"
        @click="runAgainstTestcases"
      >
        Run against test cases
      </UButton>
      <UButton
        variant="ghost"
        color="neutral"
        size="sm"
        @click="code = stubCode()"
      >
        Reset to stub
      </UButton>
    </div>

    <div
      v-if="runResult"
      class="space-y-1"
    >
      <div
        v-for="(result, i) in runResult"
        :key="i"
        class="text-sm flex items-center gap-2"
      >
        <UIcon
          :name="result.success ? 'i-lucide-check-circle' : 'i-lucide-x-circle'"
          :class="result.success ? 'text-success' : 'text-error'"
        />
        <span>Test case {{ i + 1 }}: {{ result.success ? 'Passed' : 'Failed' }}</span>
        <span
          v-if="!result.success && result.error"
          class="text-muted font-mono text-xs"
        >{{ result.error }}</span>
      </div>
    </div>
  </div>
</template>

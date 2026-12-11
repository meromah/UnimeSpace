<script setup lang="ts">
// Runs a short Python script on the code runner and shows what it printed.
useSeoMeta({ title: 'Python Playground', description: 'Write a short Python script and run it in the browser.' })

// The API rejects longer input (it counts characters after trimming).
const MAX_LENGTH = 1024

// The runner's (Jobe) reply, passed through by the API.
interface RunReply {
  outcome: number
  cmpinfo?: string
  stdout?: string
  stderr?: string
}
const OUTCOMES: Record<number, string> = {
  11: 'Compile error',
  12: 'Runtime error',
  13: 'Time limit exceeded',
  15: 'Finished',
  17: 'Memory limit exceeded',
  19: 'Not allowed: the code tried a forbidden system call',
  20: 'The code runner had an internal error',
  21: 'The code runner is busy. Try again in a moment.'
}

const api = useApi()
const colorMode = useColorMode()

const code = ref('print("Hello, UnimeSpace!")\n')
const length = computed(() => [...code.value.trim()].length)
const tooLong = computed(() => length.value > MAX_LENGTH)

const running = ref(false)
const reply = ref<RunReply | null>(null)
const failure = ref('')

async function run() {
  if (running.value || !length.value || tooLong.value) return
  running.value = true
  reply.value = null
  failure.value = ''
  try {
    const res = await api<RunReply | null>('/solutions/python-playground', { method: 'POST', body: { input: code.value } })
    if (typeof res?.outcome === 'number') reply.value = res
    else failure.value = 'The code runner sent an unexpected reply. Try again later.'
  } catch (error) {
    failure.value = (error as { statusCode?: number }).statusCode === 429
      ? 'Too many runs. Wait a moment and try again.'
      : apiErrorMessage(error, 'The code runner is unavailable right now. Try again later.')
  } finally {
    running.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-3xl space-y-4">
    <h1 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
      Python Playground
    </h1>

    <ClientOnly>
      <MonacoEditor
        v-model="code"
        lang="python"
        :options="{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true, theme: colorMode.value === 'dark' ? 'vs-dark' : 'vs' }"
        style="height: 320px; border-radius: 0.5rem; overflow: hidden;"
        class="border border-default"
      />
      <template #fallback>
        <div class="h-80 flex items-center justify-center border border-default rounded-lg text-muted text-sm">
          Loading editor...
        </div>
      </template>
    </ClientOnly>

    <div class="flex items-center justify-between gap-3">
      <UButton
        icon="i-lucide-play"
        :loading="running"
        :disabled="!length || tooLong"
        @click="run"
      >
        Run
      </UButton>
      <span
        class="text-sm"
        :class="tooLong ? 'text-error' : 'text-muted'"
      >
        {{ length }} / {{ MAX_LENGTH }} characters
      </span>
    </div>

    <section
      aria-live="polite"
      class="space-y-2"
    >
      <UAlert
        v-if="failure"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :title="failure"
      />
      <template v-else-if="reply">
        <h2
          class="text-sm font-semibold"
          :class="reply.outcome === 15 ? 'text-success' : 'text-error'"
        >
          {{ OUTCOMES[reply.outcome] ?? `The run ended with code ${reply.outcome}` }}
        </h2>
        <template
          v-for="block in [
            { label: 'Compile messages', text: reply.cmpinfo },
            { label: 'Output', text: reply.stdout },
            { label: 'Errors', text: reply.stderr }
          ]"
          :key="block.label"
        >
          <div v-if="block.text">
            <h3 class="text-xs text-muted mb-1">
              {{ block.label }}
            </h3>
            <pre class="max-h-80 overflow-auto rounded-lg border border-default p-3 text-xs whitespace-pre-wrap">{{ block.text }}</pre>
          </div>
        </template>
        <p
          v-if="reply.outcome === 15 && !reply.stdout && !reply.stderr"
          class="text-sm text-muted"
        >
          The script printed nothing.
        </p>
      </template>
    </section>
  </UContainer>
</template>

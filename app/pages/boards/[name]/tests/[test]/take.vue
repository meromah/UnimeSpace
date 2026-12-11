<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const api = useApi()
const toast = useToast()

const boardName = route.params.name as string
const testId = Number(route.params.test)

// Independent requests: run them at the same time (the server render waits for the slower one).
const [{ data: testData, error: testError }, { data: questionsData, error: questionsError }] = await Promise.all([
  useAsyncData(`take-test-${testId}`, () =>
    api<{ data: Test }>(`/boards/${boardName}/tests/${testId}`)
  ),
  useAsyncData(`take-test-${testId}-questions`, () =>
    api<{ data: Question[] }>(`/tests/${testId}/questions`)
  )
])
if (!testData.value?.data) {
  throw pageLoadError(testError.value, 'Test not found')
}
const test = computed(() => testData.value!.data)
useSeoMeta({ title: () => `Taking: ${test.value.title}` })

const questions = computed(() => questionsData.value?.data ?? [])

const attemptKey = `unime:attempt:${testId}`
const answersKey = `unime:answers:${testId}`

const startedAt = ref<number | null>(null)
const answers = reactive<Record<number, number[] | string>>({})
const currentIndex = ref(0)
const submitting = ref(false)
const quitting = ref(false)
const submitResult = ref<SubmitTestResponse | null>(null)
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

onMounted(async () => {
  // Never start the clock on a test whose questions did not load.
  if (questionsError.value) return
  const savedAnswers = localStorage.getItem(answersKey)
  if (savedAnswers) {
    try {
      Object.assign(answers, JSON.parse(savedAnswers))
    } catch {
      // ignore corrupt local state
    }
  }
  // Save only from here on: a code editor writes its stub into `answers` while
  // it is set up, and saving that first would overwrite what was stored.
  watch(answers, () => {
    localStorage.setItem(answersKey, JSON.stringify(answers))
  }, { deep: true })

  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)

  const savedAttempt = localStorage.getItem(attemptKey)
  if (savedAttempt) {
    startedAt.value = JSON.parse(savedAttempt).startedAt
  } else {
    try {
      await api(`/boards/${boardName}/tests/${testId}/start`, { method: 'POST', body: {} })
    } catch {
      // Continue anyway — the local timer is our source of truth for the UI regardless.
    }
    startedAt.value = Date.now()
    localStorage.setItem(attemptKey, JSON.stringify({ startedAt: startedAt.value }))
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const deadline = computed(() => (test.value.duration && startedAt.value) ? startedAt.value + test.value.duration * 1000 : null)
const remainingMs = computed(() => deadline.value ? Math.max(0, deadline.value - now.value) : null)
const timeUp = computed(() => remainingMs.value !== null && remainingMs.value <= 0)
const remainingLabel = computed(() => {
  if (remainingMs.value === null) return null
  const totalSeconds = Math.floor(remainingMs.value / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

const currentQuestion = computed(() => questions.value[currentIndex.value])

function isSelected(question: Question, optionId: number) {
  return ((answers[question.id] as number[]) ?? []).includes(optionId)
}

function toggleOption(question: Question, optionId: number) {
  const current = (answers[question.id] as number[]) ?? []
  answers[question.id] = current.includes(optionId)
    ? current.filter(id => id !== optionId)
    : [...current, optionId]
}

function answeredCount() {
  return questions.value.filter((q) => {
    const a = answers[q.id]
    if (q.question_type_id === QUESTION_TYPE.MCQ) return Array.isArray(a) && a.length > 0
    // the editor fills in the stub by itself: that is not an answer
    const code = typeof a === 'string' ? a.trim() : ''
    return !!code && code !== codeStub(q).trim()
  }).length
}

const showSubmitConfirm = ref(false)

// MCQ review: cross-reference against the options already fetched via
// indexByTest (no is_correct field for non-authors) rather than re-fetching
// from the raw options endpoint, which is author-gated and would leak the
// answer key to every test-taker if it weren't.
function mcqOptionStatus(questionId: number, optionId: number): 'correct' | 'incorrect' | 'missed' | 'neutral' {
  const result = submitResult.value?.data[questionId] as { correct_options?: number[], incorrect_options?: number[], missed_options?: number[] } | undefined
  if (!result) return 'neutral'
  if (result.correct_options?.includes(optionId)) return 'correct'
  if (result.incorrect_options?.includes(optionId)) return 'incorrect'
  if (result.missed_options?.includes(optionId)) return 'missed'
  return 'neutral'
}

interface CodeTestcaseResult { stdout?: { success: boolean, output?: unknown, expected?: unknown, error?: string } }

function codeTestcaseResults(questionId: number): CodeTestcaseResult[] {
  const result = submitResult.value?.data[questionId]
  return Array.isArray(result) ? result as CodeTestcaseResult[] : []
}

async function submitTest() {
  submitting.value = true
  try {
    const submission: Record<number, number[] | string> = {}
    for (const q of questions.value) {
      const answer = answers[q.id]
      if (q.question_type_id === QUESTION_TYPE.MCQ) submission[q.id] = answer ?? []
      // the API fails the whole submission on blank code (UnimeSpaceApi#61)
      else submission[q.id] = typeof answer === 'string' && answer.trim() ? answer : codeStub(q)
    }
    const res = await api<SubmitTestResponse>(`/boards/${boardName}/tests/${testId}/submit`, {
      method: 'POST',
      body: { submission }
    })
    submitResult.value = res
    localStorage.removeItem(attemptKey)
    localStorage.removeItem(answersKey)
  } catch (error) {
    toast.add({
      title: 'Could not submit',
      description: apiErrorMessage(error, 'Your time may have expired, or something went wrong. Please try again.'),
      color: 'error'
    })
  } finally {
    submitting.value = false
    showSubmitConfirm.value = false
  }
}

async function quitTest() {
  quitting.value = true
  try {
    await api(`/boards/${boardName}/tests/${testId}/quit`, { method: 'POST', body: {} })
  } catch {
    // best-effort
  } finally {
    localStorage.removeItem(attemptKey)
    localStorage.removeItem(answersKey)
    await navigateTo(`/boards/${boardName}/tests/${testId}`)
  }
}
</script>

<template>
  <AppErrorDisplay
    v-if="questionsError"
    :error="questionsError"
    title="Could not load the questions"
  />
  <UContainer
    v-else-if="test"
    class="py-8 max-w-3xl space-y-6"
  >
    <div
      v-if="!submitResult"
      class="space-y-6"
    >
      <div class="flex items-center justify-between sticky top-0 bg-default/95 backdrop-blur z-10 py-2">
        <div>
          <h1 class="text-lg font-bold">
            {{ test.title }}
          </h1>
          <p class="text-xs text-muted">
            {{ answeredCount() }} / {{ questions.length }} answered
          </p>
        </div>
        <div class="flex items-center gap-3">
          <UBadge
            v-if="remainingLabel"
            :color="timeUp ? 'error' : 'neutral'"
            variant="subtle"
            size="lg"
          >
            <UIcon
              name="i-lucide-clock"
              class="mr-1"
            />{{ remainingLabel }}
          </UBadge>
          <UButton
            variant="ghost"
            color="neutral"
            :loading="quitting"
            @click="quitTest"
          >
            Quit
          </UButton>
        </div>
      </div>

      <UAlert
        v-if="timeUp"
        icon="i-lucide-alarm-clock"
        color="error"
        variant="subtle"
        title="Time's up"
        description="Submit now — your answers are saved locally but the server may reject a late submission."
      />

      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="(q, i) in questions"
          :key="q.id"
          size="sm"
          :variant="i === currentIndex ? 'solid' : 'subtle'"
          :color="(q.question_type_id === QUESTION_TYPE.MCQ ? Array.isArray(answers[q.id]) && (answers[q.id] as number[]).length > 0 : !!answers[q.id]) ? 'success' : 'neutral'"
          @click="currentIndex = i"
        >
          {{ i + 1 }}
        </UButton>
      </div>

      <UCard v-if="currentQuestion">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-medium">Question {{ currentIndex + 1 }} of {{ questions.length }}</span>
            <UBadge variant="subtle">
              {{ currentQuestion.point }} pt
            </UBadge>
          </div>
        </template>

        <p class="whitespace-pre-wrap mb-4">
          {{ currentQuestion.body }}
        </p>

        <div
          v-if="currentQuestion.question_type_id === QUESTION_TYPE.MCQ"
          class="space-y-2"
        >
          <label
            v-for="option in currentQuestion.options"
            :key="option.id"
            class="flex items-center gap-2 p-2 rounded-lg border border-default cursor-pointer hover:bg-elevated"
          >
            <UCheckbox
              :model-value="isSelected(currentQuestion, option.id)"
              @update:model-value="toggleOption(currentQuestion, option.id)"
            />
            <span>{{ option.body }}</span>
          </label>
        </div>

        <TestCodeAnswerEditor
          v-else-if="currentQuestion.question_type_id === QUESTION_TYPE.CODE"
          :key="currentQuestion.id"
          v-model="answers[currentQuestion.id] as string"
          :question="currentQuestion"
        />

        <div class="flex items-center justify-between mt-6">
          <UButton
            variant="subtle"
            color="neutral"
            icon="i-lucide-arrow-left"
            :disabled="currentIndex === 0"
            @click="currentIndex--"
          >
            Previous
          </UButton>
          <UButton
            v-if="currentIndex < questions.length - 1"
            trailing-icon="i-lucide-arrow-right"
            @click="currentIndex++"
          >
            Next
          </UButton>
          <UButton
            v-else
            color="primary"
            icon="i-lucide-check"
            @click="showSubmitConfirm = true"
          >
            Submit test
          </UButton>
        </div>
      </UCard>
    </div>

    <div
      v-else
      class="space-y-6"
    >
      <UCard>
        <template #header>
          <h1 class="text-xl font-bold">
            Results
          </h1>
        </template>
        <div class="flex items-center gap-6">
          <div class="text-center">
            <p class="text-3xl font-bold">
              {{ Math.round(submitResult.score) }}%
            </p>
            <p class="text-xs text-muted">
              Score
            </p>
          </div>
          <div class="text-center">
            <p class="text-3xl font-bold">
              {{ submitResult.num_correct_answers }}
            </p>
            <p class="text-xs text-muted">
              Correct
            </p>
          </div>
        </div>
      </UCard>

      <UCard
        v-for="question in questions"
        :key="question.id"
      >
        <template #header>
          <span class="font-medium">{{ question.body }}</span>
        </template>

        <!-- MCQ: show each option with correct/incorrect/missed status -->
        <div
          v-if="question.question_type_id === QUESTION_TYPE.MCQ"
          class="space-y-2"
        >
          <div
            v-for="option in question.options"
            :key="option.id"
            class="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
            :class="{
              'border-success bg-success/10': mcqOptionStatus(question.id, option.id) === 'correct',
              'border-error bg-error/10': mcqOptionStatus(question.id, option.id) === 'incorrect',
              'border-warning bg-warning/10': mcqOptionStatus(question.id, option.id) === 'missed',
              'border-default': mcqOptionStatus(question.id, option.id) === 'neutral'
            }"
          >
            <UIcon
              v-if="mcqOptionStatus(question.id, option.id) === 'correct'"
              name="i-lucide-check-circle"
              class="text-success shrink-0"
            />
            <UIcon
              v-else-if="mcqOptionStatus(question.id, option.id) === 'incorrect'"
              name="i-lucide-x-circle"
              class="text-error shrink-0"
            />
            <UIcon
              v-else-if="mcqOptionStatus(question.id, option.id) === 'missed'"
              name="i-lucide-circle-alert"
              class="text-warning shrink-0"
            />
            <UIcon
              v-else
              name="i-lucide-circle"
              class="text-muted shrink-0"
            />
            <span>{{ option.body }}</span>
            <UBadge
              v-if="mcqOptionStatus(question.id, option.id) === 'missed'"
              size="sm"
              color="warning"
              variant="subtle"
              class="ml-auto"
            >
              Correct answer — not selected
            </UBadge>
          </div>
        </div>

        <!-- Code: per-testcase pass/fail -->
        <div
          v-else
          class="space-y-1"
        >
          <div
            v-for="(result, i) in codeTestcaseResults(question.id)"
            :key="i"
            class="text-sm flex items-center gap-2"
          >
            <UIcon
              :name="result.stdout?.success ? 'i-lucide-check-circle' : 'i-lucide-x-circle'"
              :class="result.stdout?.success ? 'text-success' : 'text-error'"
            />
            <span>Test case {{ i + 1 }}: {{ result.stdout?.success ? 'Passed' : 'Failed' }}</span>
            <span
              v-if="!result.stdout?.success && result.stdout?.error"
              class="text-muted font-mono text-xs"
            >{{ result.stdout.error }}</span>
          </div>
          <p
            v-if="!codeTestcaseResults(question.id).length"
            class="text-sm text-muted"
          >
            No result recorded for this question.
          </p>
        </div>
      </UCard>

      <UButton
        :to="`/boards/${boardName}/tests/${testId}`"
        variant="subtle"
        color="neutral"
      >
        Back to test
      </UButton>
    </div>

    <UModal
      v-model:open="showSubmitConfirm"
      title="Submit this test?"
    >
      <template #body>
        <p class="text-sm text-muted">
          You've answered {{ answeredCount() }} of {{ questions.length }} questions. Once submitted, you can't
          change your answers.
        </p>
      </template>
      <template #footer>
        <UButton
          variant="ghost"
          color="neutral"
          @click="showSubmitConfirm = false"
        >
          Keep working
        </UButton>
        <UButton
          :loading="submitting"
          @click="submitTest"
        >
          Submit
        </UButton>
      </template>
    </UModal>
  </UContainer>
</template>

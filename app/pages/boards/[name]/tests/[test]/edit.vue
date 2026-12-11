<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const api = useApi()
const auth = useAuthStore()
const toast = useToast()

const boardName = route.params.name as string
const testId = Number(route.params.test)

// Independent requests: run them at the same time (the server render waits for the slower one).
const [{ data: testData, error: testError, refresh: refreshTest }, { data: questionsData, error: questionsError, refresh: refreshQuestions }] = await Promise.all([
  useAsyncData(`test-edit-${testId}`, () =>
    api<{ data: Test }>(`/boards/${boardName}/tests/${testId}`)
  ),
  useAsyncData(
    `test-edit-${testId}-questions`,
    () => api<{ data: Question[] }>(`/tests/${testId}/questions`)
  )
])

if (!testData.value?.data) {
  throw pageLoadError(testError.value, 'Test not found')
}
if (auth.user?.id !== testData.value.data.author_id) {
  throw createError({ statusCode: 403, statusMessage: 'Only the test author can manage this page.' })
}

useSeoMeta({ title: () => `Manage ${testData.value?.data?.title}` })

// Detail fields
const detailState = reactive({
  title: testData.value.data.title,
  description: testData.value.data.description ?? '',
  duration: testData.value.data.duration ?? undefined
})
const savingDetails = ref(false)

async function saveDetails() {
  // the API rejects an empty description (UnimeSpaceApi#23)
  if (!detailState.description.trim()) {
    toast.add({ title: 'A description is required', color: 'error' })
    return
  }
  savingDetails.value = true
  try {
    await api(`/boards/${boardName}/tests/${testId}`, { method: 'PUT', body: detailState })
    toast.add({ title: 'Saved', color: 'success' })
    await refreshTest()
  } catch (error) {
    toast.add({ title: 'Could not save', description: apiErrorMessage(error), color: 'error' })
  } finally {
    savingDetails.value = false
  }
}

const publishAction = ref<'idle' | 'publishing' | 'unpublishing'>('idle')
const showPublishConfirm = ref(false)

async function confirmPublish() {
  publishAction.value = 'publishing'
  try {
    await api(`/boards/${boardName}/tests/${testId}`, { method: 'PUT', body: { status: 'published' } })
    await refreshTest()
    toast.add({ title: 'Test published', description: 'Subscribers of this board have been notified.', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Could not publish', description: apiErrorMessage(error), color: 'error' })
  } finally {
    publishAction.value = 'idle'
    showPublishConfirm.value = false
  }
}

async function setToDraft() {
  publishAction.value = 'unpublishing'
  try {
    await api(`/boards/${boardName}/tests/${testId}`, { method: 'PUT', body: { status: 'draft' } })
    await refreshTest()
    toast.add({ title: 'Test set back to draft', color: 'success' })
  } catch (error) {
    toast.add({ title: 'Could not update', description: apiErrorMessage(error), color: 'error' })
  } finally {
    publishAction.value = 'idle'
  }
}

// Questions
const newQuestionBody = ref('')
const newQuestionType = ref<typeof QUESTION_TYPE[keyof typeof QUESTION_TYPE]>(QUESTION_TYPE.MCQ)
const newQuestionPoint = ref(1)
const addingQuestion = ref(false)
const expandedId = ref<number | null>(null)

async function addQuestion() {
  if (!newQuestionBody.value.trim()) return
  addingQuestion.value = true
  try {
    const res = await api<{ data: Question }>(`/tests/${testId}/questions`, {
      method: 'POST',
      body: {
        body: newQuestionBody.value,
        question_type_id: newQuestionType.value,
        point: newQuestionPoint.value
      }
    })
    newQuestionBody.value = ''
    await refreshQuestions()
    expandedId.value = res.data.id
  } catch (error) {
    toast.add({ title: 'Could not add question', description: apiErrorMessage(error), color: 'error' })
  } finally {
    addingQuestion.value = false
  }
}

async function updateQuestionBody(question: Question, body: string) {
  if (body === question.body) return
  try {
    await api(`/tests/${testId}/questions/${question.id}`, { method: 'PUT', body: { body } })
    await refreshQuestions()
  } catch (error) {
    toast.add({ title: 'Could not update question', description: apiErrorMessage(error), color: 'error' })
  }
}

async function deleteQuestion(question: Question) {
  try {
    await api(`/tests/${testId}/questions/${question.id}`, { method: 'DELETE' })
    await refreshQuestions()
  } catch (error) {
    toast.add({ title: 'Could not delete question', description: apiErrorMessage(error), color: 'error' })
  }
}

function questionTypeLabel(id: number) {
  return id === QUESTION_TYPE.CODE ? 'Code' : id === QUESTION_TYPE.MCQ ? 'Multiple choice' : `Type ${id}`
}
</script>

<template>
  <UContainer
    v-if="testData?.data"
    class="py-8 max-w-3xl space-y-6"
  >
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        Manage test
      </h1>
      <UButton
        :to="`/boards/${boardName}/tests/${testId}`"
        variant="ghost"
        color="neutral"
        icon="i-lucide-arrow-left"
      >
        Back to test
      </UButton>
    </div>

    <UCard>
      <template #header>
        Details
      </template>
      <div class="space-y-4">
        <UFormField label="Title">
          <UInput
            v-model="detailState.title"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Description">
          <UTextarea
            v-model="detailState.description"
            class="w-full"
            :rows="3"
          />
        </UFormField>
        <UFormField
          label="Time limit (seconds)"
          help="Leave empty for no time limit"
        >
          <UInputNumber
            v-model="detailState.duration"
            :min="1"
            :max="3600"
            class="w-40"
          />
        </UFormField>
        <UButton
          :loading="savingDetails"
          @click="saveDetails"
        >
          Save details
        </UButton>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <span>Publishing</span>
          <UBadge
            :color="testData?.data.status === 'published' ? 'success' : 'neutral'"
            variant="subtle"
          >
            {{ testData?.data.status ?? 'draft' }}
          </UBadge>
        </div>
      </template>
      <p class="text-sm text-muted mb-3">
        A newly created test starts as a draft and is only visible to you. Publish it once your questions and
        answer keys are complete to make it available to everyone.
      </p>
      <div class="flex items-center gap-2">
        <UButton
          :loading="publishAction === 'publishing'"
          :disabled="!!questionsError"
          @click="showPublishConfirm = true"
        >
          Publish test
        </UButton>
        <UButton
          variant="subtle"
          color="neutral"
          :loading="publishAction === 'unpublishing'"
          @click="setToDraft"
        >
          Set to draft
        </UButton>
      </div>
    </UCard>

    <UModal
      v-model:open="showPublishConfirm"
      title="Publish this test?"
    >
      <template #body>
        <p class="text-sm text-muted">
          Publishing notifies everyone subscribed to <strong>{{ boardName }}</strong> and makes the test publicly
          available. Make sure your questions and answer keys are complete first.
        </p>
      </template>
      <template #footer>
        <UButton
          variant="ghost"
          color="neutral"
          @click="showPublishConfirm = false"
        >
          Cancel
        </UButton>
        <UButton
          :loading="publishAction === 'publishing'"
          @click="confirmPublish"
        >
          Yes, publish
        </UButton>
      </template>
    </UModal>

    <UCard>
      <template #header>
        Questions<template v-if="!questionsError">
          ({{ questionsData?.data?.length ?? 0 }})
        </template>
      </template>

      <AppErrorDisplay
        v-if="questionsError"
        :error="questionsError"
        title="Could not load the questions"
      />
      <div
        v-else
        class="space-y-3"
      >
        <UCard
          v-for="question in questionsData?.data"
          :key="question.id"
          :ui="{ body: 'space-y-3' }"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2">
              <UBadge
                :color="question.question_type_id === QUESTION_TYPE.CODE ? 'primary' : 'neutral'"
                variant="subtle"
              >
                {{ questionTypeLabel(question.question_type_id) }}
              </UBadge>
              <span class="text-xs text-muted">{{ question.point }} pt</span>
            </div>
            <div class="flex items-center gap-1">
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                :icon="expandedId === question.id ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                @click="expandedId = expandedId === question.id ? null : question.id"
              />
              <UButton
                size="xs"
                variant="ghost"
                color="error"
                icon="i-lucide-trash-2"
                @click="deleteQuestion(question)"
              />
            </div>
          </div>

          <UTextarea
            :model-value="question.body"
            class="w-full"
            autoresize
            @change="(e: Event) => updateQuestionBody(question, (e.target as HTMLTextAreaElement).value)"
          />

          <div
            v-if="expandedId === question.id"
            class="pt-2 border-t border-default"
          >
            <TestMcqOptionsEditor
              v-if="question.question_type_id === QUESTION_TYPE.MCQ"
              :test-id="testId"
              :question="question"
              @changed="refreshQuestions"
            />
            <TestDsaQuestionEditor
              v-else-if="question.question_type_id === QUESTION_TYPE.CODE"
              :test-id="testId"
              :question="question"
              @changed="refreshQuestions"
            />
          </div>
        </UCard>

        <UCard :ui="{ body: 'space-y-3' }">
          <p class="text-sm font-medium">
            Add a question
          </p>
          <UTextarea
            v-model="newQuestionBody"
            placeholder="Question text..."
            class="w-full"
            autoresize
          />
          <div class="flex items-center gap-3">
            <USelect
              v-model="newQuestionType"
              :items="[
                { label: 'Multiple choice', value: QUESTION_TYPE.MCQ },
                { label: 'Code', value: QUESTION_TYPE.CODE }
              ]"
              class="w-48"
            />
            <UInputNumber
              v-model="newQuestionPoint"
              :min="1"
              :max="1000"
              class="w-28"
            />
            <UButton
              :loading="addingQuestion"
              @click="addQuestion"
            >
              Add question
            </UButton>
          </div>
        </UCard>
      </div>
    </UCard>
  </UContainer>
</template>

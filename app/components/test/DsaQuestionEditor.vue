<script setup lang="ts">
const props = defineProps<{
  testId: number
  question: Question
}>()

const emit = defineEmits<{ changed: [] }>()

const api = useApi()
const toast = useToast()
const saving = ref(false)

// --- Signature ---
const sigName = ref(props.question.signature?.signature ?? '')
const sigArgs = ref(props.question.signature?.arg_nums ?? 1)

watch(() => props.question.signature, (sig) => {
  sigName.value = sig?.signature ?? ''
  sigArgs.value = sig?.arg_nums ?? 1
})

async function saveSignature() {
  if (!sigName.value.trim()) {
    toast.add({ title: 'Function name is required', color: 'error' })
    return
  }
  saving.value = true
  try {
    const base = `/tests/${props.testId}/questions/${props.question.id}/signatures`
    if (props.question.signature) {
      await api(`${base}/${props.question.signature.id}`, {
        method: 'PUT',
        body: { signature: sigName.value, arg_nums: sigArgs.value }
      })
    } else {
      await api(base, {
        method: 'POST',
        body: { signature: sigName.value, arg_nums: sigArgs.value }
      })
    }
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not save signature', description: apiErrorMessage(error), color: 'error' })
  } finally {
    saving.value = false
  }
}

// --- Testcases ---
const newExpectedOutput = ref('')

async function addTestcase() {
  if (!newExpectedOutput.value.trim()) return
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases`, {
      method: 'POST',
      body: { expected_output: newExpectedOutput.value }
    })
    newExpectedOutput.value = ''
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not add test case', description: apiErrorMessage(error), color: 'error' })
  }
}

async function updateTestcase(testcase: DSATestcase, expectedOutput: string) {
  if (expectedOutput === testcase.expected_output) return
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases/${testcase.id}`, {
      method: 'PUT',
      body: { expected_output: expectedOutput }
    })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not update test case', description: apiErrorMessage(error), color: 'error' })
  }
}

async function removeTestcase(testcase: DSATestcase) {
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases/${testcase.id}`, { method: 'DELETE' })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not delete test case', description: apiErrorMessage(error), color: 'error' })
  }
}

// --- Arguments ---
const newArgBody = reactive<Record<number, string>>({})

async function addArgument(testcase: DSATestcase) {
  const body = newArgBody[testcase.id]
  if (!body?.trim()) return
  const nextOrder = (testcase.arguments?.length ?? 0) + 1
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases/${testcase.id}/arguments`, {
      method: 'POST',
      body: { arg_order: nextOrder, body }
    })
    newArgBody[testcase.id] = ''
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not add argument', description: apiErrorMessage(error), color: 'error' })
  }
}

async function updateArgument(testcase: DSATestcase, argument: DSAArgument, body: string) {
  if (body === argument.body) return
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases/${testcase.id}/arguments/${argument.id}`, {
      method: 'PUT',
      body: { body }
    })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not update argument', description: apiErrorMessage(error), color: 'error' })
  }
}

async function removeArgument(testcase: DSATestcase, argument: DSAArgument) {
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/testcases/${testcase.id}/arguments/${argument.id}`, { method: 'DELETE' })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not delete argument', description: apiErrorMessage(error), color: 'error' })
  }
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <p class="text-xs font-medium text-muted mb-2">
        Function signature
      </p>
      <div class="flex items-center gap-2">
        <span class="text-sm text-muted font-mono">def</span>
        <UInput
          v-model="sigName"
          placeholder="solve"
          class="w-40 font-mono"
        />
        <span class="text-sm text-muted font-mono">( x</span>
        <span class="text-sm text-muted">args:</span>
        <UInputNumber
          v-model="sigArgs"
          :min="1"
          :max="10"
          class="w-24"
        />
        <span class="text-sm text-muted font-mono">)</span>
        <UButton
          size="sm"
          :loading="saving"
          @click="saveSignature"
        >
          Save
        </UButton>
      </div>
      <p class="text-xs text-muted mt-1">
        The grader calls this function by name with the arguments from each test case, in order.
      </p>
    </div>

    <USeparator />

    <div>
      <p class="text-xs font-medium text-muted mb-2">
        Test cases (answer key)
      </p>
      <div class="space-y-3">
        <UCard
          v-for="testcase in question.testcases"
          :key="testcase.id"
          :ui="{ body: 'space-y-2' }"
        >
          <div class="flex items-center gap-2">
            <span class="text-xs text-muted">expected output:</span>
            <UInput
              :model-value="testcase.expected_output"
              class="flex-1 font-mono"
              @change="(e: Event) => updateTestcase(testcase, (e.target as HTMLInputElement).value)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="sm"
              @click="removeTestcase(testcase)"
            />
          </div>

          <div class="pl-4 space-y-1">
            <div
              v-for="argument in testcase.arguments"
              :key="argument.id"
              class="flex items-center gap-2"
            >
              <span class="text-xs text-muted w-6">#{{ argument.arg_order }}</span>
              <UInput
                :model-value="argument.body"
                size="sm"
                class="flex-1 font-mono"
                @change="(e: Event) => updateArgument(testcase, argument, (e.target as HTMLInputElement).value)"
              />
              <UButton
                icon="i-lucide-x"
                color="error"
                variant="ghost"
                size="xs"
                @click="removeArgument(testcase, argument)"
              />
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs text-muted w-6">#{{ (testcase.arguments?.length ?? 0) + 1 }}</span>
              <UInput
                v-model="newArgBody[testcase.id]"
                size="sm"
                placeholder="argument value, e.g. [1, 2, 3]"
                class="flex-1 font-mono"
                @keyup.enter="addArgument(testcase)"
              />
              <UButton
                icon="i-lucide-plus"
                variant="ghost"
                size="xs"
                @click="addArgument(testcase)"
              />
            </div>
          </div>
        </UCard>

        <div class="flex items-center gap-2">
          <UInput
            v-model="newExpectedOutput"
            placeholder="expected output for a new test case, e.g. 7"
            class="flex-1 font-mono"
            @keyup.enter="addTestcase"
          />
          <UButton
            icon="i-lucide-plus"
            @click="addTestcase"
          >
            Add test case
          </UButton>
        </div>
      </div>
    </div>
  </div>
</template>

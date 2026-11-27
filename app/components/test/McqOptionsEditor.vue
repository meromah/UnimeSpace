<script setup lang="ts">
const props = defineProps<{
  testId: number
  question: Question
}>()

const emit = defineEmits<{ changed: [] }>()

const api = useApi()
const toast = useToast()

const newBody = ref('')
const newIsCorrect = ref(false)
const saving = ref(false)

async function addOption() {
  if (!newBody.value.trim()) return
  saving.value = true
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/options`, {
      method: 'POST',
      body: { body: newBody.value, is_correct: newIsCorrect.value }
    })
    newBody.value = ''
    newIsCorrect.value = false
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not add option', description: apiErrorMessage(error), color: 'error' })
  } finally {
    saving.value = false
  }
}

async function toggleCorrect(option: QuestionOption) {
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/options/${option.id}`, {
      method: 'PUT',
      body: { is_correct: !option.is_correct }
    })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not update option', description: apiErrorMessage(error), color: 'error' })
  }
}

async function updateBody(option: QuestionOption, body: string) {
  if (body === option.body) return
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/options/${option.id}`, {
      method: 'PUT',
      body: { body }
    })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not update option', description: apiErrorMessage(error), color: 'error' })
  }
}

async function removeOption(option: QuestionOption) {
  try {
    await api(`/tests/${props.testId}/questions/${props.question.id}/options/${option.id}`, { method: 'DELETE' })
    emit('changed')
  } catch (error) {
    toast.add({ title: 'Could not delete option', description: apiErrorMessage(error), color: 'error' })
  }
}
</script>

<template>
  <div class="space-y-2">
    <p class="text-xs text-muted">
      Check the box next to every correct answer. Test-takers must select exactly this set to get credit.
    </p>
    <div
      v-for="option in question.options"
      :key="option.id"
      class="flex items-center gap-2"
    >
      <UCheckbox
        :model-value="!!option.is_correct"
        @update:model-value="toggleCorrect(option)"
      />
      <UInput
        :model-value="option.body"
        class="flex-1"
        @change="(e: Event) => updateBody(option, (e.target as HTMLInputElement).value)"
      />
      <UButton
        icon="i-lucide-trash-2"
        color="error"
        variant="ghost"
        size="sm"
        @click="removeOption(option)"
      />
    </div>

    <div class="flex items-center gap-2 pt-2">
      <UCheckbox v-model="newIsCorrect" />
      <UInput
        v-model="newBody"
        placeholder="New option text"
        class="flex-1"
        @keyup.enter="addOption"
      />
      <UButton
        icon="i-lucide-plus"
        :loading="saving"
        @click="addOption"
      >
        Add
      </UButton>
    </div>
  </div>
</template>

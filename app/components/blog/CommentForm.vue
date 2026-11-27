<script setup lang="ts">
const props = defineProps<{
  initialValue?: string
  submitLabel?: string
  autofocus?: boolean
}>()

const emit = defineEmits<{
  submit: [body: string]
  cancel: []
}>()

const body = ref(props.initialValue ?? '')
const loading = ref(false)

async function handleSubmit() {
  if (!body.value.trim()) return
  loading.value = true
  try {
    emit('submit', body.value.trim())
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="space-y-2">
    <UTextarea
      v-model="body"
      :autofocus="autofocus"
      :rows="2"
      placeholder="Write a comment..."
      class="w-full"
      @keydown.meta.enter="handleSubmit"
      @keydown.ctrl.enter="handleSubmit"
    />
    <div class="flex gap-2 justify-end">
      <UButton
        v-if="initialValue !== undefined"
        variant="ghost"
        color="neutral"
        size="sm"
        @click="emit('cancel')"
      >
        Cancel
      </UButton>
      <UButton
        size="sm"
        :loading="loading"
        @click="handleSubmit"
      >
        {{ submitLabel ?? 'Comment' }}
      </UButton>
    </div>
  </div>
</template>

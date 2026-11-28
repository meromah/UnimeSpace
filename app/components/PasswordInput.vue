<script setup lang="ts">
import type { InputProps } from '@nuxt/ui'

defineProps<{
  modelValue: string
  placeholder?: string
  autocomplete?: string
  ui?: InputProps['ui']
}>()
defineEmits<{ 'update:modelValue': [value: string] }>()

const visible = ref(false)
</script>

<template>
  <UInput
    :model-value="modelValue"
    :type="visible ? 'text' : 'password'"
    :placeholder="placeholder"
    :autocomplete="autocomplete"
    :ui="ui"
    class="w-full"
    @update:model-value="$emit('update:modelValue', String($event))"
  >
    <template #trailing>
      <UButton
        color="neutral"
        variant="link"
        size="sm"
        :icon="visible ? 'i-lucide-eye-off' : 'i-lucide-eye'"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        tabindex="-1"
        @click="visible = !visible"
      />
    </template>
  </UInput>
</template>

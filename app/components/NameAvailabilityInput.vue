<script setup lang="ts">
// 1:1 port of NameAvailabilityInput.jsx. `checkUrl` is the availability
// endpoint (e.g. /users/isUsernameAvailable), called with ?value=.
const MIN_LENGTH = 3
const MAX_LENGTH = 20

const props = withDefaults(defineProps<{
  checkUrl: string
  label?: string
  placeholder?: string
  urlPrefix?: string | null
  originalName?: string | null
  allowUppercase?: boolean
}>(), {
  label: 'Name',
  placeholder: 'e.g., My-Name',
  urlPrefix: null,
  originalName: null,
  allowUppercase: false
})

const model = defineModel<string>({ required: true })

const emit = defineEmits<{
  validationChange: [isValid: boolean]
  specialCharDetected: [hasSpecialChar: boolean]
  availabilityChange: [isAvailable: boolean]
}>()

const api = useApi()
const hasSpecialChar = ref(false)
const isChecking = ref(false)
const availability = ref<{ value: string, isAvailable: boolean } | null>(null)

const trimmed = computed(() => model.value.trim())
const shouldSkipCheck = computed(() =>
  !trimmed.value
  || (!!props.originalName && trimmed.value === props.originalName)
  || trimmed.value.length < MIN_LENGTH
  || trimmed.value.length > MAX_LENGTH
)

let requestId = 0
const runCheck = useDebounceFn(async (value: string) => {
  const id = ++requestId
  try {
    const res = await api<{ isAvailable: boolean }>(props.checkUrl, { query: { value } })
    if (id === requestId) availability.value = { value, isAvailable: res.isAvailable }
  } catch {
    if (id === requestId) availability.value = { value, isAvailable: false }
  } finally {
    if (id === requestId) isChecking.value = false
  }
}, 300)

watch(model, (value) => {
  if (shouldSkipCheck.value) {
    requestId++
    isChecking.value = false
    return
  }
  isChecking.value = true
  runCheck(value)
}, { immediate: true })

const isAvailable = computed(() => {
  if (!trimmed.value) return true
  if (props.originalName && trimmed.value === props.originalName) return true
  return availability.value?.value === model.value ? availability.value.isAvailable : false
})

const errorMessage = computed(() => {
  if (!trimmed.value) return null
  if (props.originalName && trimmed.value === props.originalName) return null
  if (trimmed.value.length < MIN_LENGTH) return `${props.label} must be at least ${MIN_LENGTH} characters long`
  if (trimmed.value.length > MAX_LENGTH) return `${props.label} must be ${MAX_LENGTH} characters or less`
  if (!isAvailable.value && !isChecking.value) return 'This name is already taken, please choose another'
  return null
})

function onInput(e: Event) {
  const input = e.target as HTMLInputElement
  const inputValue = input.value
  if (inputValue.length === 0) {
    hasSpecialChar.value = false
    model.value = inputValue
    return
  }
  const processed = props.allowUppercase ? inputValue : inputValue.toLowerCase()
  const regex = props.allowUppercase ? /^[a-zA-Z0-9 _]+$/ : /^[a-z0-9 _]+$/
  const isValid = regex.test(processed)
  hasSpecialChar.value = !isValid
  if (isValid) {
    model.value = processed.replace(/\s+/g, '_')
  }
  // React kept the input controlled, so rejected keystrokes never show up.
  input.value = model.value
}

watch(isAvailable, v => emit('availabilityChange', v), { immediate: true })
watch([errorMessage, isChecking, model], () => {
  emit('validationChange', !errorMessage.value && !isChecking.value && trimmed.value.length > 0)
}, { immediate: true })
watch(hasSpecialChar, v => emit('specialCharDetected', v), { immediate: true })

const showPreview = computed(() => !!props.urlPrefix && !!model.value && !errorMessage.value && model.value !== props.originalName)
</script>

<template>
  <div class="flex flex-col">
    <label class="font-medium text-neutral-800 dark:text-neutral-100">{{ `${label} *` }}</label>
    <input
      type="text"
      :value="model"
      :placeholder="placeholder"
      required
      autocomplete="off"
      class="w-full px-3 py-2 mt-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 rounded-lg focus:outline-none transition"
      :class="errorMessage
        ? 'border border-red-500 dark:border-red-600 focus:border-red-500 dark:focus:border-red-500 focus:ring-4 focus:ring-red-100 dark:focus:ring-0'
        : 'border border-neutral-200 dark:border-neutral-700 focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0'"
      @input="onInput"
    >
    <div
      v-if="urlPrefix"
      class="text-xs text-slate-500 dark:text-neutral-400 transition-all duration-300 ease-in-out"
      :class="showPreview ? 'mt-1.5 max-h-10 opacity-100 translate-y-0' : 'mt-0 max-h-0 opacity-0 -translate-y-1 overflow-hidden'"
    >
      {{ urlPrefix }}{{ model }}
    </div>
    <div
      class="text-xs text-red-500 font-medium transition-all duration-300 ease-in-out"
      :class="errorMessage ? 'mt-1.5 max-h-10 opacity-100 translate-y-0' : 'mt-0 max-h-0 opacity-0 -translate-y-1 overflow-hidden'"
    >
      {{ errorMessage }}
    </div>
  </div>
</template>

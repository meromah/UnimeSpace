<script setup lang="ts">
// 1:1 port of the SortByComponent returned by React's useSortBy hook.
// Options that need an account are hidden when logged out.
export interface SortOption {
  id: string
  label: string
  requiresAuth?: boolean
}

const props = defineProps<{ options: readonly SortOption[] }>()
const model = defineModel<string>({ required: true })

const auth = useAuthStore()
const open = ref(false)

const current = computed(() => props.options.find(o => o.id === model.value) ?? props.options[0])
const available = computed(() => props.options.filter(o => !o.requiresAuth || auth.isLoggedIn))

// React: an auth-only selection falls back to the first public option on logout.
watch(() => auth.isLoggedIn, (loggedIn) => {
  if (!loggedIn && current.value?.requiresAuth) {
    const first = props.options.find(o => !o.requiresAuth)
    if (first) model.value = first.id
  }
})

function select(id: string) {
  model.value = id
  open.value = false
}
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="flex items-center gap-2 px-4 py-2 text-sm text-neutral-700 dark:text-neutral-900 bg-white dark:bg-neutral-100 border border-neutral-200 dark:border-neutral-100 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 transition-colors duration-150 ease-in-out"
      @click="open = !open"
    >
      <span>{{ current?.label }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="block w-4 h-4 transition-transform"
        :class="open ? 'rotate-180' : ''"
      />
    </button>

    <template v-if="open">
      <div
        class="fixed inset-0 z-10"
        @click="open = false"
      />
      <div class="absolute right-0 mt-2 w-40 bg-white dark:bg-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-lg z-20">
        <button
          v-for="option in available"
          :key="option.id"
          type="button"
          class="w-full text-left px-4 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
          :class="model === option.id
            ? 'text-primary-blue dark:text-neutral-100 font-medium bg-primary-blue/5 dark:bg-neutral-700'
            : 'text-neutral-700 dark:text-neutral-400'"
          @click="select(option.id)"
        >
          {{ option.label }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
// 1:1 port of Toast.jsx from the original React app (see useAppToast).
const { toasts, remove } = useAppToast()

const styles = {
  success: {
    bg: 'bg-green-50 dark:bg-green-900 border-green-500 dark:border-green-700',
    icon: 'i-lucide-circle-check',
    iconClass: 'text-green-500 dark:text-neutral-200',
    text: 'text-green-800 dark:text-neutral-200'
  },
  info: {
    bg: 'bg-blue-50 dark:bg-blue-900 border-blue-500 dark:border-blue-700',
    icon: 'i-lucide-info',
    iconClass: 'text-blue-500 dark:text-neutral-200',
    text: 'text-blue-800 dark:text-neutral-200'
  },
  error: {
    bg: 'bg-red-50 dark:bg-red-900 border-red-500 dark:border-red-700',
    icon: 'i-lucide-circle-alert',
    iconClass: 'text-red-500 dark:text-neutral-200',
    text: 'text-red-800 dark:text-neutral-200'
  }
} as const

const timers = new Map<number, ReturnType<typeof setTimeout>>()
watch(toasts, (list) => {
  for (const t of list) {
    if (!timers.has(t.id)) {
      timers.set(t.id, setTimeout(() => {
        timers.delete(t.id)
        remove(t.id)
      }, t.time))
    }
  }
}, { immediate: true, deep: true })

onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  timers.clear()
})

function close(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  remove(id)
}
</script>

<template>
  <div class="fixed top-4 right-4 z-[90] flex flex-col gap-2">
    <div
      v-for="t in toasts"
      :key="t.id"
      class="animate-slide-in"
    >
      <div
        class="border-l-4 rounded-lg shadow-lg p-4 max-w-md flex items-start gap-3"
        :class="styles[t.type].bg"
      >
        <UIcon
          :name="styles[t.type].icon"
          class="block w-6 h-6 shrink-0"
          :class="styles[t.type].iconClass"
        />
        <div class="flex-1">
          <p
            class="font-medium text-sm"
            :class="styles[t.type].text"
          >
            <template v-if="typeof t.message === 'string'">
              {{ t.message }}
            </template>
            <template
              v-for="(part, i) in t.message"
              v-else
              :key="i"
            >
              <strong v-if="part.strong">{{ part.text }}</strong>
              <template v-else>
                {{ part.text }}
              </template>
            </template>
          </p>
        </div>
        <button
          type="button"
          class="hover:opacity-70 transition-opacity cursor-pointer"
          :class="styles[t.type].text"
          @click.prevent="close(t.id)"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>
      </div>
    </div>
  </div>
</template>

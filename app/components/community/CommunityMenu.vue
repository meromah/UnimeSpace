<script setup lang="ts">
// 1:1 port of BoardMenu.jsx / DescMenu.jsx. The desc menu in React had no
// dark-mode classes (gray-*), and its trigger is white until hovered; both kept.
const props = withDefaults(defineProps<{
  kind: 'board' | 'desc'
  community: { name: string, author_id?: number | null, author?: { id?: number, username?: string } | null }
  class?: string
}>(), {
  class: ''
})

const emit = defineEmits<{ delete: [], report: [] }>()

const auth = useAuthStore()
const isOpen = ref(false)
const rootRef = useTemplateRef('rootRef')
onClickOutside(rootRef, () => {
  isOpen.value = false
})
onKeyStroke('Escape', () => {
  isOpen.value = false
})

const isBoard = computed(() => props.kind === 'board')
const base = computed(() => `/${isBoard.value ? 'boards' : 'descs'}/${props.community.name}`)
const isAuthor = computed(() => !!auth.user && (
  auth.user.id === props.community.author_id
  || auth.user.username === props.community.author?.username
  || auth.user.id === props.community.author?.id
))
const hasPrivileges = computed(() => !!auth.user?.has_privileges)

const itemClass = computed(() => (isBoard.value
  ? 'w-full text-left px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50 dark:text-neutral-100 dark:hover:bg-neutral-700 transition-colors duration-150 cursor-pointer'
  : 'w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150 cursor-pointer'))
const dangerClass = computed(() => (isBoard.value
  ? 'w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-600 dark:hover:text-neutral-100 transition-colors duration-150 cursor-pointer'
  : 'w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150 cursor-pointer'))

function go(path: string) {
  isOpen.value = false
  navigateTo(path)
}
function run(action: 'delete' | 'report') {
  isOpen.value = false
  if (action === 'delete') emit('delete')
  else emit('report')
}
</script>

<template>
  <div
    ref="rootRef"
    class="absolute"
    :class="props.class"
  >
    <button
      type="button"
      :class="isBoard
        ? 'p-1.5 rounded-full hover:bg-neutral-100 text-white hover:text-neutral-900 dark:text-neutral-100 transition-colors duration-200 focus:outline-none cursor-pointer'
        : 'p-1.5 rounded-full hover:bg-gray-100 text-white hover:text-gray-900 transition-colors duration-200 focus:outline-none cursor-pointer'"
      :aria-label="isBoard ? 'Board options' : 'Desc options'"
      :aria-expanded="isOpen"
      @click.prevent.stop="isOpen = !isOpen"
    >
      <UIcon
        name="i-lucide-more-vertical"
        class="block w-5 h-5"
      />
    </button>

    <div
      v-if="isOpen"
      :class="isBoard
        ? 'absolute right-0 top-full mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-lg border border-neutral-200 dark:border-neutral-700 z-50 min-w-[160px] overflow-hidden'
        : 'absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 z-50 min-w-[160px] overflow-hidden'"
      @click.stop
    >
      <template v-if="isAuthor">
        <button
          type="button"
          :class="itemClass"
          @click.prevent.stop="go(`${base}/edit`)"
        >
          Edit {{ kind }}
        </button>
        <button
          type="button"
          :class="isBoard ? itemClass : 'w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-red-50 transition-colors duration-150 cursor-pointer'"
          @click.prevent.stop="go(`${base}/members`)"
        >
          {{ isBoard ? 'Board' : 'Desc' }} members
        </button>
        <button
          type="button"
          :class="dangerClass"
          @click.prevent.stop="run('delete')"
        >
          Delete {{ kind }}
        </button>
      </template>
      <template v-else-if="hasPrivileges">
        <button
          type="button"
          :class="dangerClass"
          @click.prevent.stop="run('delete')"
        >
          Delete {{ kind }}
        </button>
        <button
          type="button"
          :class="itemClass"
          @click.prevent.stop="run('report')"
        >
          Report {{ kind }}
        </button>
      </template>
      <button
        v-else
        type="button"
        :class="itemClass"
        @click.prevent.stop="run('report')"
      >
        Report {{ kind }}
      </button>
    </div>
  </div>
</template>

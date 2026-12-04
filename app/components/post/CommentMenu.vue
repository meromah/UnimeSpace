<script setup lang="ts">
// 1:1 port of CommentMenu.jsx. The trigger really is text-white in light mode
// in the React app, so it only shows on hover there; kept as is.
const props = defineProps<{
  comment: { author_id?: number | null, author?: { id?: number, username?: string } | null }
}>()

const emit = defineEmits<{ edit: [], delete: [], report: [] }>()

const auth = useAuthStore()
const isOpen = ref(false)
const rootRef = useTemplateRef('rootRef')
onClickOutside(rootRef, () => {
  isOpen.value = false
})
onKeyStroke('Escape', () => {
  isOpen.value = false
})

const isAuthor = computed(() => !!auth.user && (
  auth.user.id === props.comment.author_id
  || auth.user.username === props.comment.author?.username
  || auth.user.id === props.comment.author?.id
))
const hasPrivileges = computed(() => !!auth.user?.has_privileges)

function run(action: 'edit' | 'delete' | 'report') {
  isOpen.value = false
  if (action === 'edit') emit('edit')
  else if (action === 'delete') emit('delete')
  else emit('report')
}
</script>

<template>
  <div
    ref="rootRef"
    class="relative"
  >
    <button
      type="button"
      class="p-1.5 rounded-full hover:bg-neutral-100 text-white hover:text-neutral-900 dark:text-neutral-100 transition-colors duration-200 focus:outline-none cursor-pointer"
      aria-label="Comment options"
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
      class="absolute right-0 top-full mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-lg border border-neutral-200 dark:border-neutral-700 py-1 z-50 min-w-[160px]"
      @click.stop
    >
      <template v-if="isAuthor">
        <button
          type="button"
          class="w-full text-left px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50 dark:text-neutral-100 dark:hover:bg-neutral-700 transition-colors duration-150 cursor-pointer"
          @click.prevent.stop="run('edit')"
        >
          Edit comment
        </button>
        <button
          type="button"
          class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-600 dark:hover:text-neutral-100 transition-colors duration-150 cursor-pointer"
          @click.prevent.stop="run('delete')"
        >
          Delete comment
        </button>
      </template>
      <template v-else-if="hasPrivileges">
        <button
          type="button"
          class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-600 dark:hover:text-neutral-100 transition-colors duration-150 cursor-pointer"
          @click.prevent.stop="run('delete')"
        >
          Delete comment
        </button>
        <button
          type="button"
          class="w-full text-left px-4 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-150 cursor-pointer"
          @click.prevent.stop="run('report')"
        >
          Report comment
        </button>
      </template>
      <button
        v-else
        type="button"
        class="w-full text-left px-4 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-150 cursor-pointer"
        @click.prevent.stop="run('report')"
      >
        Report comment
      </button>
    </div>
  </div>
</template>

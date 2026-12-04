<script setup lang="ts">
// 1:1 port of PostMenu.jsx. Author: Edit / Delete. Privileged: Delete / Report.
// Everyone else: Report.
const props = withDefaults(defineProps<{
  item: { author_id?: number | null, author?: { id?: number, username?: string } | null }
  itemType?: string
}>(), {
  itemType: 'post'
})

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
  auth.user.id === props.item.author_id
  || auth.user.username === props.item.author?.username
  || auth.user.id === props.item.author?.id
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
      class="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 cursor-pointer"
      aria-label="Post options"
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
      role="menu"
      class="absolute right-0 top-full mt-1 bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 py-1 z-50 min-w-[180px]"
      @click.stop
    >
      <template v-if="isAuthor">
        <button
          type="button"
          role="menuitem"
          class="w-full text-left px-4 py-2 text-sm text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-150"
          @click.prevent.stop="run('edit')"
        >
          Edit {{ itemType }}
        </button>
        <div class="my-1 border-t border-neutral-200 dark:border-neutral-700" />
        <button
          type="button"
          role="menuitem"
          class="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors duration-150"
          @click.prevent.stop="run('delete')"
        >
          Delete {{ itemType }}
        </button>
      </template>
      <template v-else-if="hasPrivileges">
        <button
          type="button"
          role="menuitem"
          class="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors duration-150"
          @click.prevent.stop="run('delete')"
        >
          Delete {{ itemType }}
        </button>
        <button
          type="button"
          role="menuitem"
          class="w-full text-left px-4 py-2 text-sm text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-150"
          @click.prevent.stop="run('report')"
        >
          Report {{ itemType }}
        </button>
      </template>
      <button
        v-else
        type="button"
        role="menuitem"
        class="w-full text-left px-4 py-2 text-sm text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-150"
        @click.prevent.stop="run('report')"
      >
        Report {{ itemType }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// Port of ExpandableSection.jsx from the original React app.
const MAX_ITEMS_NUM = 5

const props = defineProps<{
  id: string
  title: string
  icon?: string
  items: { name: string, to: string }[]
  expanded: boolean
  viewAllTo?: string
  emptyText?: string
}>()

const emit = defineEmits<{ toggle: [id: string], navigate: [] }>()

const visibleItems = computed(() => props.items.slice(0, MAX_ITEMS_NUM))
</script>

<template>
  <div>
    <button
      type="button"
      class="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-all cursor-pointer"
      @click="emit('toggle', id)"
    >
      <UIcon
        v-if="icon"
        :name="icon"
        class="w-4 h-4 text-neutral-400 dark:text-neutral-500"
      />
      <span class="flex-1 text-left">{{ title }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="w-4 h-4 text-neutral-400 dark:text-neutral-500 transition-transform duration-200"
        :class="{ 'rotate-180': expanded }"
      />
    </button>

    <div
      class="transition-all duration-200 ease-out overflow-hidden"
      :class="expanded ? 'max-h-96 opacity-100 mt-0.5' : 'max-h-0 opacity-0'"
    >
      <div class="space-y-0.5 pl-1">
        <template v-if="visibleItems.length">
          <NuxtLink
            v-for="(item, i) in visibleItems"
            :key="`${item.name}-${i}`"
            :to="item.to"
            class="w-full flex text-left px-3 py-1.5 text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-700 dark:hover:text-neutral-100 dark:text-neutral-100 rounded-md transition-all"
            @click="emit('navigate'); emit('toggle', id)"
          >
            <span class="truncate">{{ item.name }}</span>
          </NuxtLink>
        </template>
        <p
          v-else
          class="text-neutral-500 dark:text-neutral-400 text-xs py-1"
        >
          {{ emptyText ?? `No ${id} exists.` }}
        </p>

        <NuxtLink
          v-if="viewAllTo && items.length > MAX_ITEMS_NUM"
          :to="viewAllTo"
          class="block w-full text-left px-3 py-1.5 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md dark:hover:bg-neutral-700 dark:hover:text-blue-100 dark:text-blue-400 transition-all"
          @click="emit('navigate')"
        >
          View all
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

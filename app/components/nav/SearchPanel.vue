<script setup lang="ts">
// 1:1 port of SearchPanel.jsx. The React app sent Enter to /search, which this
// app doesn't have yet, so Enter goes to the boards list search instead.
const api = useApi()

const panelRef = useTemplateRef('panelRef')
const inputRef = useTemplateRef('inputRef')

const searchQuery = ref('')
const showDropdown = ref(false)
const expanded = reactive({ boards: true, descs: true })

const debouncedQuery = refDebounced(computed(() => searchQuery.value.trim()), 300)

const { data: results, status } = useAsyncData(
  'aside-search',
  async () => {
    if (!debouncedQuery.value) return { boards: [] as Board[], descs: [] as Desc[] }
    const [boards, descs] = await Promise.all([
      api<{ data: Board[] }>('/boards/search', { query: { search: debouncedQuery.value } }),
      api<{ data: Desc[] }>('/descs/search', { query: { search: debouncedQuery.value } })
    ])
    return { boards: boards.data, descs: descs.data }
  },
  { server: false, lazy: true, watch: [debouncedQuery] }
)

const isLoading = computed(() => status.value === 'pending')

const sections = computed(() => [
  { id: 'boards' as const, title: 'Boards', prefix: '/boards/', items: results.value?.boards ?? [] },
  { id: 'descs' as const, title: 'Descs', prefix: '/descs/', items: results.value?.descs ?? [] }
])

onClickOutside(panelRef, () => {
  showDropdown.value = false
})

function onInput() {
  showDropdown.value = true
}

function clearSearch() {
  searchQuery.value = ''
  showDropdown.value = false
  inputRef.value?.focus()
}

function handleSearch() {
  if (!debouncedQuery.value) return
  navigateTo(`/boards?search=${encodeURIComponent(debouncedQuery.value)}`)
}

function selectItem(to: string) {
  clearSearch()
  navigateTo(to)
}
</script>

<template>
  <section
    ref="panelRef"
    class="relative w-full"
  >
    <div class="pt-4">
      <div class="relative">
        <UIcon
          name="i-lucide-search"
          class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 dark:text-neutral-500"
        />
        <input
          ref="inputRef"
          v-model="searchQuery"
          type="text"
          placeholder="Search anything"
          class="w-full py-3 pl-10 pr-10 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition"
          @input="onInput"
          @focus="showDropdown = true"
          @keydown.enter.prevent="handleSearch"
        >
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition dark:text-neutral-100"
          @click="clearSearch"
        >
          <UIcon
            name="i-lucide-x"
            class="block size-6"
          />
        </button>
      </div>
    </div>

    <div
      v-if="showDropdown && debouncedQuery"
      class="absolute z-50 w-full mt-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg"
    >
      <div class="max-h-[60vh] overflow-y-auto grid gap-2 py-2">
        <p
          class="flex items-center gap-2 px-4 py-4 text-sm text-neutral-500 dark:text-neutral-400 cursor-pointer select-none hover:text-neutral-800 dark:hover:text-neutral-100"
          @click="handleSearch"
        >
          <span class="text-lg text-neutral-900 dark:text-neutral-100">
            <UIcon
              name="i-lucide-search"
              class="block size-6"
            />
          </span>
          <span>{{ debouncedQuery }}</span>
        </p>

        <template v-if="!isLoading && sections[0]!.items.length > 0 && sections[1]!.items.length > 0">
          <div
            v-for="section in sections"
            :key="section.id"
          >
            <button
              type="button"
              class="w-full flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-lg transition"
              @click="expanded[section.id] = !expanded[section.id]"
            >
              <span class="flex-1 text-left">{{ section.title }}</span>
              <UIcon
                name="i-lucide-chevron-down"
                class="w-4 h-4 text-neutral-400 dark:text-neutral-500 transition-transform duration-200"
                :class="{ 'rotate-180': expanded[section.id] }"
              />
            </button>
            <div
              class="overflow-hidden transition-all duration-200 ease-out"
              :class="expanded[section.id] ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'"
            >
              <ul class="space-y-0.5 px-2">
                <li
                  v-for="item in section.items"
                  :key="`${section.prefix}${item.id}`"
                >
                  <button
                    type="button"
                    class="w-full flex items-center px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition text-left"
                    @click="selectItem(`${section.prefix}${item.name}`)"
                  >
                    <span class="text-sm text-neutral-900 dark:text-neutral-100 truncate">
                      {{ item.name }}
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

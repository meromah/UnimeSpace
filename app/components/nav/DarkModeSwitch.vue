<script setup lang="ts">
// Port of DarkModeSwitch.jsx from the original React app.
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

function toggle() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="isDark"
    class="w-full flex dark:bg-neutral-900 items-center justify-between px-4 py-3 text-sm transition-colors duration-200"
    @click="toggle"
  >
    <span class="font-medium text-neutral-700 dark:text-neutral-200">
      Dark Mode
    </span>

    <div class="relative w-11 h-6 flex items-center rounded-full p-0.5 transition-colors duration-300 bg-neutral-300">
      <ClientOnly>
        <span
          class="w-5 h-5 bg-white dark:bg-neutral-900 rounded-full shadow-md transform transition-transform duration-300 ease-in-out"
          :class="isDark ? 'translate-x-5' : 'translate-x-0'"
        />
        <template #fallback>
          <span class="w-5 h-5 bg-white dark:bg-neutral-900 rounded-full shadow-md" />
        </template>
      </ClientOnly>
    </div>
  </button>
</template>

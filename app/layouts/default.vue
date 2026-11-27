<script setup lang="ts">
const mobileNavOpen = ref(false)
</script>

<template>
  <UApp>
    <div class="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-default text-default">
      <div class="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b border-default bg-default">
        <NuxtLink
          to="/"
          class="flex items-center gap-2"
        >
          <UIcon
            name="i-lucide-braces"
            class="size-5 text-primary"
          />
          <span class="font-semibold text-highlighted">Unime Space</span>
        </NuxtLink>
        <UButton
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          aria-label="Open menu"
          @click="mobileNavOpen = true"
        />
      </div>

      <USlideover
        v-model:open="mobileNavOpen"
        side="left"
      >
        <template #content>
          <NavSidebarNav />
        </template>
      </USlideover>

      <aside class="hidden md:block md:col-span-4 lg:col-span-3 border-r border-default md:h-screen md:sticky md:top-0 overflow-y-auto">
        <NavSidebarNav />
      </aside>

      <main class="col-span-1 md:col-span-8 lg:col-span-6 border-r border-default min-h-screen">
        <NuxtPage />
      </main>

      <aside class="hidden lg:block lg:col-span-3 lg:h-screen lg:sticky lg:top-0 overflow-y-auto">
        <NavAsideSidebar />
      </aside>
    </div>
  </UApp>
</template>

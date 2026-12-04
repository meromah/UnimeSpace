<template>
  <UApp>
    <!-- 1:1 port of UserPage.jsx from the original React app -->
    <div class="relative h-full md:min-h-screen grid grid-cols-12 bg-primary-bg dark:bg-neutral-950 font-sans text-sm text-neutral-900 dark:text-neutral-100">
      <aside class="col-span-12 md:col-span-4 lg:col-span-3 xl:col-span-3 border-r border-neutral-200 dark:border-neutral-700 md:h-screen md:sticky md:top-0 overflow-y-scroll scrollbar-hide">
        <NavSidebarNav />
      </aside>

      <main class="col-span-12 md:col-span-8 lg:col-span-9 xl:col-span-6 min-w-0">
        <NuxtPage />
      </main>

      <aside class="hidden xl:block xl:col-span-3 border-l border-neutral-200 dark:border-neutral-700">
        <NavAsideSidebar />
      </aside>
    </div>
    <AppToaster />
  </UApp>
</template>

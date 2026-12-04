<template>
  <UApp>
    <!-- The React auth pages had no layout: just <main> on the body's
         bg-primary-bg. No background here on purpose — the register/reset
         step indicator's progress line sits at -z-10 and must show through. -->
    <div class="min-h-screen font-sans text-sm text-neutral-900 dark:text-neutral-100">
      <NuxtPage />
    </div>
    <AppToaster />
  </UApp>
</template>

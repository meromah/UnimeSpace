<template>
  <UApp>
    <div class="min-h-screen flex flex-col bg-default text-default">
      <div class="p-4">
        <NuxtLink
          to="/"
          class="flex items-center gap-2 font-bold text-lg text-highlighted w-fit"
        >
          <UIcon
            name="i-lucide-braces"
            class="size-6 text-primary"
          />
          Unime Space
        </NuxtLink>
      </div>
      <div class="flex-1 flex items-center justify-center p-4">
        <div class="w-full max-w-md">
          <NuxtPage />
        </div>
      </div>
    </div>
  </UApp>
</template>

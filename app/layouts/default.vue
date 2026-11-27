<script setup lang="ts">
const auth = useAuthStore()
const route = useRoute()

const navLinks = computed(() => [
  { label: 'Home', to: '/', active: route.path === '/' },
  { label: 'Boards', to: '/boards', active: route.path.startsWith('/boards') },
  { label: 'Tests', to: '/descs', active: route.path.startsWith('/descs') },
  { label: 'Announcements', to: '/announcements', active: route.path.startsWith('/announcements') }
])

const accountMenuItems = computed(() => [
  [
    { label: auth.user?.name ?? '', type: 'label' as const }
  ],
  [
    { label: 'My profile', icon: 'i-lucide-user', to: `/users/${auth.user?.username}` },
    { label: 'Account settings', icon: 'i-lucide-settings', to: '/me' },
    { label: 'My boards', icon: 'i-lucide-message-square', to: '/boards/my' },
    { label: 'My tests', icon: 'i-lucide-code-2', to: '/descs/my' }
  ],
  [
    { label: 'Log out', icon: 'i-lucide-log-out', onSelect: () => handleLogout() }
  ]
])

async function handleLogout() {
  await auth.logout()
  await navigateTo('/')
}
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <NuxtLink
          to="/"
          class="flex items-center gap-2 font-bold text-lg text-highlighted"
        >
          <UIcon
            name="i-lucide-braces"
            class="size-6 text-primary"
          />
          Unime Space
        </NuxtLink>
      </template>

      <UNavigationMenu :items="navLinks" />

      <template #right>
        <UColorModeButton />

        <template v-if="auth.isLoggedIn">
          <UDropdownMenu
            :items="accountMenuItems"
            :content="{ align: 'end' }"
          >
            <UButton
              variant="ghost"
              color="neutral"
            >
              <UAvatar
                :src="auth.user?.avatar?.file_hash ? fileUrl(auth.user.avatar.file_hash, useRuntimeConfig().public.apiBase) ?? undefined : undefined"
                :alt="auth.user?.name"
                size="sm"
              />
              <span class="hidden sm:inline">{{ auth.user?.username }}</span>
            </UButton>
          </UDropdownMenu>
        </template>
        <template v-else>
          <UButton
            to="/login"
            color="neutral"
            variant="ghost"
          >
            Log in
          </UButton>
          <UButton to="/register">
            Sign up
          </UButton>
        </template>
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">
          © {{ new Date().getFullYear() }} Unime Space
        </p>
      </template>
      <template #right>
        <UButton
          to="/terms"
          variant="link"
          color="neutral"
          size="sm"
        >
          Terms
        </UButton>
        <UButton
          to="/contact"
          variant="link"
          color="neutral"
          size="sm"
        >
          Contact
        </UButton>
      </template>
    </UFooter>
  </UApp>
</template>

<script setup lang="ts">
const route = useRoute()
const api = useApi()
const config = useRuntimeConfig()
const username = route.params.username as string

const { data, error } = await useAsyncData(`user-${username}`, () =>
  api<{ user: User, profile: UserProfile }>(`/users/${username}`)
)

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'User not found', fatal: true })
}

const user = computed(() => data.value?.user)
const profile = computed(() => data.value?.profile)

useSeoMeta({
  title: () => user.value?.name ?? username,
  description: () => profile.value?.biography || `${username}'s profile on Unime Space`
})

const bannerUrl = computed(() => fileUrl(user.value?.banner?.file_hash, config.public.apiBase))
const avatarUrl = computed(() => fileUrl(user.value?.avatar?.file_hash, config.public.apiBase))
</script>

<template>
  <div v-if="user">
    <div
      class="h-40 sm:h-56 w-full bg-muted rounded-b-lg bg-cover bg-center"
      :style="bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined"
    />

    <UContainer class="-mt-12">
      <div class="flex flex-col sm:flex-row sm:items-end gap-4">
        <UAvatar
          :src="avatarUrl ?? undefined"
          :alt="user.name"
          size="3xl"
          class="ring-4 ring-default bg-default"
        />
        <div class="flex-1">
          <h1 class="text-2xl font-bold">
            {{ user.name }}
          </h1>
          <p class="text-muted">
            @{{ user.username }}
          </p>
        </div>
      </div>

      <UCard class="mt-6">
        <div class="space-y-4">
          <p v-if="profile?.biography">
            {{ profile.biography }}
          </p>
          <p
            v-else
            class="text-muted text-sm"
          >
            This user hasn't written a bio yet.
          </p>

          <div class="flex flex-wrap gap-4 text-sm text-muted">
            <span
              v-if="user.joined_on"
              class="flex items-center gap-1"
            >
              <UIcon name="i-lucide-calendar" />
              Joined {{ user.joined_on }}
            </span>
          </div>
        </div>
      </UCard>
    </UContainer>
  </div>
</template>

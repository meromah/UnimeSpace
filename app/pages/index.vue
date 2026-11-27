<script setup lang="ts">
useSeoMeta({
  title: 'Unime Space',
  description: 'A community for blogs and boards, and a coding-test platform to sharpen your skills.'
})

const api = useApi()
const config = useRuntimeConfig()

const { data: posts } = await useAsyncData('home-posts', () =>
  api<{ data: Post[] }>('/posts', { query: { limit: 6, latest: true } })
)

const { data: tests } = await useAsyncData('home-tests', () =>
  api<{ data: Test[] }>('/tests', { query: { limit: 6, latest: true } })
)

function avatarUrl(author?: AuthorRef) {
  return author?.avatar?.file_hash ? fileUrl(author.avatar.file_hash, config.public.apiBase) ?? undefined : undefined
}
</script>

<template>
  <div>
    <UPageHero
      title="Write. Discuss. Solve."
      description="Unime Space is a community for blogs and boards, plus a coding-test platform to sharpen your skills — LeetCode-style questions with a live editor and instant grading."
      :links="[{
        label: 'Browse boards',
        to: '/boards',
        trailingIcon: 'i-lucide-arrow-right',
        size: 'xl'
      }, {
        label: 'Browse tests',
        to: '/descs',
        icon: 'i-lucide-code-2',
        size: 'xl',
        color: 'neutral',
        variant: 'subtle'
      }]"
    />

    <UPageSection
      title="Latest posts"
      :ui="{ container: 'py-8 sm:py-12' }"
    >
      <template #links>
        <UButton
          to="/boards"
          variant="link"
          trailing-icon="i-lucide-arrow-right"
        >
          All boards
        </UButton>
      </template>

      <div
        v-if="posts?.data?.length"
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <NuxtLink
          v-for="post in posts.data"
          :key="post.id"
          :to="`/boards/${post.board?.name}/posts/${post.id}`"
          class="block"
        >
        <UCard class="hover:ring-primary transition-shadow">
          <div class="flex items-center gap-2 mb-2">
            <UAvatar
              :src="avatarUrl(post.author)"
              :alt="post.author?.username"
              size="xs"
            />
            <span class="text-sm text-muted truncate">{{ post.author?.username }}</span>
            <UBadge
              variant="subtle"
              color="neutral"
              size="sm"
            >
              {{ post.board?.name }}
            </UBadge>
          </div>
          <h3 class="font-semibold line-clamp-2">
            {{ post.title }}
          </h3>
          <p
            v-if="post.body"
            class="text-sm text-muted line-clamp-3 mt-1"
          >
            {{ post.body }}
          </p>
          <div class="flex items-center gap-4 text-xs text-muted mt-3">
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-heart" />{{ post.likes_count }}
            </span>
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-message-circle" />{{ post.comments_count }}
            </span>
          </div>
        </UCard>
        </NuxtLink>
      </div>
      <p
        v-else
        class="text-muted text-sm"
      >
        No posts yet. Be the first to write one!
      </p>
    </UPageSection>

    <USeparator />

    <UPageSection
      title="Latest coding tests"
      :ui="{ container: 'py-8 sm:py-12' }"
    >
      <template #links>
        <UButton
          to="/descs"
          variant="link"
          trailing-icon="i-lucide-arrow-right"
        >
          All tests
        </UButton>
      </template>

      <div
        v-if="tests?.data?.length"
        class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <NuxtLink
          v-for="test in tests.data"
          :key="test.id"
          :to="`/descs/${test.desc?.name}/tests/${test.id}`"
          class="block"
        >
        <UCard class="hover:ring-primary transition-shadow">
          <div class="flex items-center gap-2 mb-2">
            <UAvatar
              :src="avatarUrl(test.author)"
              :alt="test.author?.username"
              size="xs"
            />
            <span class="text-sm text-muted truncate">{{ test.author?.username }}</span>
            <UBadge
              variant="subtle"
              color="neutral"
              size="sm"
            >
              {{ test.desc?.name }}
            </UBadge>
          </div>
          <h3 class="font-semibold line-clamp-2">
            {{ test.title }}
          </h3>
          <p
            v-if="test.description"
            class="text-sm text-muted line-clamp-3 mt-1"
          >
            {{ test.description }}
          </p>
          <div class="flex items-center gap-4 text-xs text-muted mt-3">
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-list-checks" />{{ test.questions_count }} questions
            </span>
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-heart" />{{ test.likes_count }}
            </span>
          </div>
        </UCard>
        </NuxtLink>
      </div>
      <p
        v-else
        class="text-muted text-sm"
      >
        No tests published yet.
      </p>
    </UPageSection>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  post: Post
  boardName: string
  showBoard?: boolean
}>()
</script>

<template>
  <UCard class="hover:ring-primary transition-shadow relative">
    <NuxtLink
      :to="`/boards/${boardName}/posts/${post.id}`"
      class="absolute inset-0"
      :aria-label="post.title"
    />
    <div class="flex items-center justify-between gap-2 mb-2">
      <div class="relative z-10 w-fit">
        <BlogAuthorChip
          :author="post.author"
          :date="post.created_at"
          size="xs"
        />
      </div>
      <UBadge
        v-if="showBoard && post.board?.name"
        variant="subtle"
        color="neutral"
        size="sm"
        class="relative z-10"
      >
        {{ post.board.name }}
      </UBadge>
    </div>
    <h3 class="font-semibold line-clamp-2">
      {{ post.title }}
    </h3>
    <p
      v-if="post.body"
      class="text-sm text-muted line-clamp-3 mt-1 whitespace-pre-line"
    >
      {{ post.body }}
    </p>
    <div class="flex items-center gap-4 text-xs text-muted mt-3">
      <span class="flex items-center gap-1">
        <UIcon
          :name="post.youLiked ? 'i-lucide-heart' : 'i-lucide-heart'"
          :class="post.youLiked ? 'text-error' : ''"
        />{{ post.likes_count }}
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-message-circle" />{{ post.comments_count }}
      </span>
      <span
        v-if="post.files?.length"
        class="flex items-center gap-1"
      >
        <UIcon name="i-lucide-paperclip" />{{ post.files.length }}
      </span>
    </div>
  </UCard>
</template>

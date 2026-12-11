<script setup lang="ts">
useSeoMeta({
  title: 'About us',
  description: 'UnimeSpace is a place for boards, posts and tests, including coding exercises.'
})
</script>

<template>
  <UContainer class="py-8 max-w-3xl">
    <h1 class="text-2xl font-bold mb-6 text-neutral-900 dark:text-neutral-100">
      About UnimeSpace
    </h1>

    <div class="prose dark:prose-invert max-w-none">
      <p>
        UnimeSpace is a place to share posts and to practise with tests, including coding exercises.
      </p>

      <h2>Boards</h2>
      <p>
        Everything is organised in boards, one for each subject or topic. A board holds posts and tests.
        Join a board to follow it, or create one if the subject you want is missing.
      </p>

      <h2>Posts and discussion</h2>
      <p>
        Post a question, notes or files, and talk about them in the comments.
      </p>

      <h2>Tests</h2>
      <p>
        You can write your own tests too: a test stays a draft until you publish it.
      </p>

      <h2>Get in touch</h2>
      <p>
        See the <NuxtLink to="/faq">frequently asked questions</NuxtLink>, or
        <NuxtLink to="/contact">send us a message</NuxtLink>.
      </p>
    </div>
  </UContainer>
</template>

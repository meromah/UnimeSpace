<script setup lang="ts">
useSeoMeta({ title: 'FAQ', description: 'Common questions about boards, posts, tests and your account.' })

interface Entry {
  question: string
  answer: string
  link?: { label: string, to: string }
}

const sections: { title: string, entries: Entry[] }[] = [
  {
    title: 'Boards and posts',
    entries: [
      {
        question: 'What is a board?',
        answer: 'A board is a space for one subject or topic. It holds posts and tests. Join a board to follow it; the boards you join are listed in the sidebar.',
        link: { label: 'Browse all boards', to: '/boards' }
      },
      {
        question: 'How do I post something?',
        answer: 'Log in, open the board you want to post in and use the box at the top of its Posts tab.'
      },
      {
        question: 'What shows up on my home page?',
        answer: 'When you are logged in, posts from the boards you joined. Until you have joined at least three, you see posts from across the site.'
      }
    ]
  },
  {
    title: 'Tests',
    entries: [
      {
        question: 'Where are the tests?',
        answer: 'Each board has a Tests tab. The home page also has one. You need to be logged in to take a test, and some tests have a time limit.'
      },
      {
        question: 'How do I create a test?',
        answer: 'Open a board, switch to its Tests tab and choose Create Test. A new test starts as a draft: add questions, then publish it.',
        link: { label: 'Your test drafts', to: '/me/drafts' }
      }
    ]
  },
  {
    title: 'Your account',
    entries: [
      {
        question: 'How do I create an account?',
        answer: 'Enter your email address, type the code we send to it, then choose a name, username and password. Some email domains are not accepted.',
        link: { label: 'Register', to: '/register' }
      },
      {
        question: 'How do I log in?',
        answer: 'With your email address and password. Logging in with your username is not supported.',
        link: { label: 'Log in', to: '/login' }
      },
      {
        question: 'I forgot my password',
        answer: 'Ask for a reset code with your email address, then choose a new password.',
        link: { label: 'Reset your password', to: '/reset-password' }
      }
    ]
  },
  {
    title: 'Help and safety',
    entries: [
      {
        question: 'How do I report something?',
        answer: 'Open the menu on a post, test, comment or board and choose Report.'
      },
      {
        question: 'How do I contact you?',
        answer: 'Send us a message with the contact form.',
        link: { label: 'Contact us', to: '/contact' }
      }
    ]
  }
]
</script>

<template>
  <UContainer class="py-8 max-w-3xl">
    <h1 class="text-2xl font-bold mb-6 text-neutral-900 dark:text-neutral-100">
      Frequently asked questions
    </h1>

    <section
      v-for="section in sections"
      :key="section.title"
      class="mb-8"
    >
      <h2 class="text-lg font-semibold mb-3 text-neutral-900 dark:text-neutral-100">
        {{ section.title }}
      </h2>
      <div class="rounded-lg border border-neutral-200 dark:border-neutral-700 divide-y divide-neutral-200 dark:divide-neutral-700">
        <details
          v-for="entry in section.entries"
          :key="entry.question"
          class="group"
        >
          <summary class="flex items-center justify-between gap-3 p-4 cursor-pointer list-none text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {{ entry.question }}
            <UIcon
              name="i-lucide-chevron-down"
              class="shrink-0 size-4 text-neutral-400 transition-transform group-open:rotate-180"
            />
          </summary>
          <div class="px-4 pb-4 text-sm text-neutral-600 dark:text-neutral-300">
            <p>{{ entry.answer }}</p>
            <NuxtLink
              v-if="entry.link"
              :to="entry.link.to"
              class="inline-block mt-2 text-primary-blue dark:text-neutral-100 underline"
            >
              {{ entry.link.label }}
            </NuxtLink>
          </div>
        </details>
      </div>
    </section>
  </UContainer>
</template>

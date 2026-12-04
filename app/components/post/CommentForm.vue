<script setup lang="ts">
// 1:1 port of CommentForm.jsx. Hidden when logged out, like in React.
const auth = useAuthStore()
const ctx = useCommentThread()

const text = ref('')
const submitting = ref(false)
const textareaRef = useTemplateRef('textareaRef')

function autoResize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`
}

async function submit() {
  if (!text.value.trim() || submitting.value) return
  submitting.value = true
  try {
    if (await ctx.submitComment(null, text.value)) {
      text.value = ''
      nextTick(autoResize)
    }
  } finally {
    submitting.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submit()
  }
}
</script>

<template>
  <div
    v-if="auth.isLoggedIn"
    class="flex gap-3"
  >
    <div class="flex-shrink-0">
      <div class="w-9 h-9 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs font-semibold">
        U
      </div>
    </div>
    <div class="flex-1 flex items-end gap-2">
      <textarea
        ref="textareaRef"
        v-model="text"
        placeholder="Add a comment..."
        rows="1"
        class="flex-1 px-4 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition resize-none overflow-hidden"
        style="min-height: 40px; max-height: 120px"
        @keydown="onKeydown"
        @input="autoResize"
      />
      <button
        type="button"
        :disabled="!text.trim() || submitting"
        class="px-4 h-10 bg-primary-blue dark:bg-neutral-100 dark:border dark:border-neutral-100 text-white dark:text-neutral-900 rounded-lg hover:bg-primary-blue/90 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 dark:disabled:text-neutral-400 dark:disabled:border-neutral-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center text-sm font-medium flex-shrink-0"
        aria-label="Send comment"
        @click="submit"
      >
        <UIcon
          name="i-lucide-send"
          class="block w-4 h-4"
        />
      </button>
    </div>
  </div>
</template>

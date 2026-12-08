<script setup lang="ts">
// 1:1 port of pages/main/ResetPassword.jsx from the original React app.
definePageMeta({ layout: 'auth', middleware: 'guest', alias: ['/forgot-password'] })
useSeoMeta({ title: 'Reset your password' })

const auth = useAuthStore()
const { show: showToast } = useAppToast()

const step = ref(1)
const email = ref('')
const otp = ref('')
const newPassword = ref('')
const newPasswordConfirmation = ref('')
const errors = ref<Record<string, string>>({})
const isPasswordMatch = ref(true)
const showSuccessModal = ref(false)
const isVerifyingEmail = ref(false)
const isResetting = ref(false)

const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const validatePassword = (value: string) => value.length >= 8

function clearError(key: string) {
  if (errors.value[key]) errors.value = { ...errors.value, [key]: '' }
}

async function handleEmailVerification() {
  errors.value = {}
  if (!validateEmail(email.value)) {
    errors.value = { email: 'Please enter a valid email address' }
    return
  }
  isVerifyingEmail.value = true
  try {
    const res = await auth.requestPasswordReset(email.value)
    if (res?.message) showToast(res.message, 'info', 20000)
    step.value = 2
  } catch (error) {
    showToast(apiErrorMessage(error, 'Failed to send verification code. Please try again.'), 'error', 20000)
  } finally {
    isVerifyingEmail.value = false
  }
}

async function handleReset() {
  const newErrors: Record<string, string> = {}
  if (!validatePassword(newPassword.value)) newErrors.newPassword = 'Password must be at least 8 characters'
  if (!isPasswordMatch.value) newErrors.newPasswordConfirmation = 'Passwords do not match'
  if (otp.value.length < 6) {
    errors.value = { otp: 'Please enter a valid OTP code' }
    return
  }
  if (Object.keys(newErrors).length > 0) {
    errors.value = newErrors
    return
  }
  isResetting.value = true
  try {
    await auth.confirmPasswordReset({
      email: email.value,
      otp: otp.value,
      new_password: newPassword.value,
      new_password_confirmation: newPasswordConfirmation.value
    })
    showSuccessModal.value = true
  } catch (error) {
    showToast(apiErrorMessage(error, 'Reset process failed. Please try again.'), 'error', 20000)
  } finally {
    isResetting.value = false
  }
}

watch([newPassword, newPasswordConfirmation], () => {
  if (newPasswordConfirmation.value) isPasswordMatch.value = newPasswordConfirmation.value === newPassword.value
})

function onPasswordConfirmationInput() {
  isPasswordMatch.value = newPasswordConfirmation.value === newPassword.value
  clearError('newPasswordConfirmation')
}

function handleBack() {
  errors.value = {}
  if (step.value === 2) {
    otp.value = ''
    newPassword.value = ''
    newPasswordConfirmation.value = ''
    step.value = 1
  }
}

async function handleResendCode() {
  isVerifyingEmail.value = true
  try {
    await auth.requestPasswordReset(email.value)
    showToast('Verification code resent successfully!', 'info', 20000)
  } catch (error) {
    showToast(apiErrorMessage(error, 'Failed to resend code. Please try again.'), 'error', 20000)
  } finally {
    isVerifyingEmail.value = false
  }
}

const steps = [{ label: 'Verify Email' }, { label: 'Reset Password' }]

const inputBase = 'px-2 pt-1 pb-1.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 rounded-md focus:outline-none transition'
const inputOk = 'border border-neutral-200 dark:border-neutral-700 focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0'
const inputErr = 'border border-red-300 dark:border-red-600 focus:border-red-500 dark:focus:border-red-500 focus:ring-4 focus:ring-red-100 dark:focus:ring-0'
const inputClass = (hasError: unknown) => [inputBase, hasError ? inputErr : inputOk]

const ctaClass = 'btn-cta bg-primary-yellow text-neutral-900 font-semibold hover:bg-primary-yellow/90 w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all'
</script>

<template>
  <div>
    <AuthSuccessModal
      v-if="showSuccessModal"
      header="Welcome to UnimeSpace!"
      message="Your password has been reset successfully. Redirecting you to login..."
      path="/login"
      @close="showSuccessModal = false"
    />

    <main class="px-4 py-16 max-w-md mx-auto dark:bg-neutral-950">
      <header class="text-center mb-8">
        <h1 class="text-4xl font-black text-neutral-900 dark:text-neutral-100 mb-2">
          Reset Your Password
        </h1>
        <p class="text-neutral-700 dark:text-neutral-200">
          Enter a new password to regain access to your UnimeSpace account.
        </p>
      </header>

      <AuthStepIndicator
        :step="step"
        :steps="steps"
      />

      <!-- Step 1: email -->
      <form
        v-if="step === 1"
        class="bg-white dark:bg-neutral-900 rounded-2xl p-6 sm:p-8 shadow"
        @submit.prevent="handleEmailVerification"
      >
        <div class="grid gap-6">
          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-100">Email</span>
            <input
              v-model="email"
              type="email"
              placeholder="you@example.com"
              autocomplete="email"
              :class="inputClass(errors.email)"
              required
              @input="clearError('email')"
            >
            <span
              v-if="errors.email"
              class="text-red-500 text-sm"
            >{{ errors.email }}</span>
          </label>
          <button
            type="submit"
            :disabled="isVerifyingEmail"
            :class="ctaClass"
          >
            <UIcon
              v-if="isVerifyingEmail"
              name="i-lucide-loader-2"
              class="block animate-spin h-5 w-5"
            />
            {{ isVerifyingEmail ? 'Sending Code...' : 'Verify Email' }}
          </button>
        </div>
      </form>

      <!-- Step 2: code + new password -->
      <form
        v-else
        class="bg-white dark:bg-neutral-900 rounded-2xl p-6 sm:p-8 shadow"
        @submit.prevent="handleReset"
      >
        <div class="grid gap-6">
          <div class="flex flex-col gap-2">
            <div class="flex justify-between items-center">
              <label
                for="otp"
                class="font-medium text-neutral-800 dark:text-neutral-200"
              >Verification Code</label>
              <button
                type="button"
                :disabled="isVerifyingEmail"
                class="text-sm text-primary-blue dark:text-blue-400 underline hover:no-underline disabled:opacity-50 cursor-pointer"
                @click="handleResendCode"
              >
                {{ isVerifyingEmail ? 'Sending...' : 'Resend Code' }}
              </button>
            </div>
            <input
              id="otp"
              v-model="otp"
              type="text"
              placeholder="Enter 6-digit code"
              autocomplete="one-time-code"
              maxlength="6"
              :class="inputClass(errors.otp)"
              required
              @input="clearError('otp')"
            >
            <span
              v-if="errors.otp"
              class="text-red-500 text-sm"
            >{{ errors.otp }}</span>
          </div>

          <!-- Tells password managers which account the new password belongs to -->
          <input
            :value="email"
            type="email"
            name="email"
            autocomplete="username"
            class="sr-only"
            tabindex="-1"
            aria-hidden="true"
            readonly
          >

          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-200">Password</span>
            <input
              v-model="newPassword"
              type="password"
              placeholder="••••••••"
              autocomplete="new-password"
              :class="inputClass(errors.newPassword)"
              required
              @input="clearError('newPassword')"
            >
            <span
              v-if="errors.newPassword"
              class="text-red-500 text-sm"
            >{{ errors.newPassword }}</span>
          </label>

          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-200">Confirm Password</span>
            <input
              v-model="newPasswordConfirmation"
              type="password"
              placeholder="••••••••"
              autocomplete="new-password"
              :class="inputClass(!isPasswordMatch || errors.newPasswordConfirmation)"
              required
              @input="onPasswordConfirmationInput"
            >
            <span
              v-if="!isPasswordMatch"
              class="text-red-500 text-sm"
            >Passwords do not match</span>
            <span
              v-if="errors.newPasswordConfirmation"
              class="text-red-500 text-sm"
            >{{ errors.newPasswordConfirmation }}</span>
          </label>

          <div class="flex gap-3">
            <button
              type="button"
              class="px-4 py-2.5 rounded-lg border border-gray-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-all"
              @click="handleBack"
            >
              Back
            </button>
            <button
              type="submit"
              :disabled="isResetting || !isPasswordMatch"
              :class="ctaClass"
            >
              <UIcon
                v-if="isResetting"
                name="i-lucide-loader-2"
                class="block animate-spin h-5 w-5"
              />
              {{ isResetting ? 'Resetting Password...' : 'Reset Password' }}
            </button>
          </div>
        </div>
      </form>

      <p class="flex items-center gap-2 justify-center text-center text-neutral-700 dark:text-neutral-200 mt-4">
        <span>New here?</span>
        <NuxtLink
          to="/register"
          class="text-primary-blue dark:text-neutral-100 dark:font-semibold underline hover:no-underline"
        >
          Create an account
        </NuxtLink>
      </p>
    </main>
  </div>
</template>

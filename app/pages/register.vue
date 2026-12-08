<script setup lang="ts">
// 1:1 port of pages/main/Register.jsx from the original React app.
definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Sign up' })

const auth = useAuthStore()
const { show: showToast, remove: removeToast } = useAppToast()

const DEFAULT_FORM_VAL = { name: '', username: '', password: '', password_confirmation: '' }

const step = ref(1)
const email = ref('')
const otp = ref('')
const form = reactive({ ...DEFAULT_FORM_VAL })
const errors = ref<Record<string, string>>({})
const isPasswordMatch = ref(true)
const isUsernameValid = ref(false)
const showSuccessModal = ref(false)

const isVerifyingEmail = ref(false)
const isVerifyingOtp = ref(false)
const isRegistering = ref(false)

// API errors stay up for 20s, as in React.
function showApiError(error: unknown, fallback: string) {
  showToast(apiErrorMessage(error, fallback), 'error', 20000)
}

// React showed this toast for as long as the username had a bad character.
let specialCharToastId: number | null = null
function onSpecialCharDetected(hasSpecialChar: boolean) {
  if (hasSpecialChar && specialCharToastId === null) {
    specialCharToastId = showToast([
      { text: 'Oops!', strong: true },
      { text: ' Username can only contain ' },
      { text: 'letters, numbers, and underscores (_).', strong: true }
    ], 'error')
  } else if (!hasSpecialChar && specialCharToastId !== null) {
    removeToast(specialCharToastId)
    specialCharToastId = null
  }
}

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
    const res = await auth.sendRegistrationOtp(email.value)
    if (res?.message) showToast(res.message, 'info', 20000)
    step.value = 2
  } catch (error) {
    showApiError(error, 'Failed to send verification code. Please try again.')
  } finally {
    isVerifyingEmail.value = false
  }
}

async function handleOtpVerification() {
  errors.value = {}
  if (otp.value.length < 6) {
    errors.value = { otp: 'Please enter a valid OTP code' }
    return
  }
  isVerifyingOtp.value = true
  try {
    await auth.verifyRegistrationOtp(email.value, otp.value)
    step.value = 3
  } catch (error) {
    showApiError(error, 'Invalid verification code. Please try again.')
  } finally {
    isVerifyingOtp.value = false
  }
}

async function handleRegistration() {
  const newErrors: Record<string, string> = {}
  if (form.name.length < 2) newErrors.name = 'Name must be at least 2 characters'
  if (!isUsernameValid.value) newErrors.username = 'Please enter a valid and available username'
  if (!validatePassword(form.password)) newErrors.password = 'Password must be at least 8 characters'
  if (!isPasswordMatch.value) newErrors.password_confirmation = 'Passwords do not match'
  if (Object.keys(newErrors).length > 0) {
    errors.value = newErrors
    return
  }
  isRegistering.value = true
  try {
    await auth.register({ ...form, email: email.value })
    showSuccessModal.value = true
  } catch (error) {
    showApiError(error, 'Registration failed. Please try again.')
  } finally {
    isRegistering.value = false
  }
}

function onPasswordConfirmationInput() {
  isPasswordMatch.value = form.password_confirmation === form.password
  clearError('password_confirmation')
}

function handleBack() {
  errors.value = {}
  if (step.value === 2) {
    otp.value = ''
    step.value = 1
  } else if (step.value === 3) {
    Object.assign(form, DEFAULT_FORM_VAL)
    step.value = 2
  }
}

async function handleResendCode() {
  isVerifyingEmail.value = true
  try {
    await auth.sendRegistrationOtp(email.value)
    showToast('Verification code resent successfully!', 'info', 20000)
  } catch (error) {
    showApiError(error, 'Failed to resend code. Please try again.')
  } finally {
    isVerifyingEmail.value = false
  }
}

const steps = [
  { label: 'Verify Email' },
  { label: 'Enter Code', inactiveClass: 'bg-gray-200 text-gray-500' },
  { label: 'Create Account', inactiveClass: 'bg-gray-200 text-gray-500' }
]

const inputBase = 'px-2 pt-1 pb-1.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 rounded-md focus:outline-none transition'
const inputOk = 'border border-neutral-200 dark:border-neutral-700 focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0'
const inputErr = 'border border-red-300 dark:border-red-600 focus:border-red-500 dark:focus:border-red-500 focus:ring-4 focus:ring-red-100 dark:focus:ring-0'
const inputClass = (hasError: unknown) => [inputBase, hasError ? inputErr : inputOk]

const ctaClass = 'btn-cta bg-primary-yellow text-neutral-900 font-semibold hover:bg-primary-yellow/90 w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all'
const backClass = 'px-4 py-2.5 rounded-lg border border-gray-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-all'
</script>

<template>
  <div>
    <AuthSuccessModal
      v-if="showSuccessModal"
      header="Welcome to UnimeSpace!"
      message="Your account has been created successfully. Redirecting you to home..."
      path="/"
      @close="showSuccessModal = false"
    />

    <main class="px-4 py-16 max-w-md mx-auto dark:bg-neutral-950">
      <header class="text-center mb-8">
        <h1 class="text-4xl font-black text-neutral-900 dark:text-neutral-100 mb-2">
          Join UnimeSpace
        </h1>
        <p class="text-neutral-700 dark:text-neutral-200">
          Create your account and start learning, sharing, and vibing.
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

      <!-- Step 2: code -->
      <form
        v-else-if="step === 2"
        class="bg-white dark:bg-neutral-900 rounded-2xl p-6 sm:p-8 shadow"
        @submit.prevent="handleOtpVerification"
      >
        <div class="grid gap-6">
          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-200">Verification Code</span>
            <input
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
          </label>

          <div class="flex gap-3">
            <button
              type="button"
              :class="backClass"
              @click="handleBack"
            >
              Back
            </button>
            <button
              type="submit"
              :disabled="isVerifyingOtp"
              :class="ctaClass"
            >
              <UIcon
                v-if="isVerifyingOtp"
                name="i-lucide-loader-2"
                class="block animate-spin h-5 w-5"
              />
              {{ isVerifyingOtp ? 'Verifying...' : 'Verify Code' }}
            </button>
          </div>

          <button
            type="button"
            :disabled="isVerifyingEmail"
            class="text-sm text-primary-blue dark:text-blue-400 underline hover:no-underline disabled:opacity-50"
            @click="handleResendCode"
          >
            {{ isVerifyingEmail ? 'Sending...' : 'Resend Code' }}
          </button>
        </div>
      </form>

      <!-- Step 3: account details -->
      <form
        v-else
        class="bg-white dark:bg-neutral-900 rounded-2xl p-6 sm:p-8 shadow"
        @submit.prevent="handleRegistration"
      >
        <div class="grid gap-6">
          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-200">Name</span>
            <input
              v-model="form.name"
              type="text"
              placeholder="John Doe"
              autocomplete="name"
              :class="inputClass(errors.name)"
              required
              @input="clearError('name')"
            >
            <span
              v-if="errors.name"
              class="text-red-500 text-sm"
            >{{ errors.name }}</span>
          </label>

          <div>
            <NameAvailabilityInput
              v-model="form.username"
              check-url="/users/isUsernameAvailable"
              label="Username"
              placeholder="johndoe"
              @update:model-value="clearError('username')"
              @validation-change="isUsernameValid = $event"
              @special-char-detected="onSpecialCharDetected"
            />
            <span
              v-if="errors.username"
              class="text-red-500 text-sm mt-1 block"
            >{{ errors.username }}</span>
          </div>

          <!-- Password managers save this as the account name, not the username above -->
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
              v-model="form.password"
              type="password"
              placeholder="••••••••"
              autocomplete="new-password"
              :class="inputClass(errors.password)"
              required
              @input="clearError('password')"
            >
            <span
              v-if="errors.password"
              class="text-red-500 text-sm"
            >{{ errors.password }}</span>
          </label>

          <label class="flex flex-col gap-2">
            <span class="font-medium text-neutral-800 dark:text-neutral-200">Confirm Password</span>
            <input
              v-model="form.password_confirmation"
              type="password"
              placeholder="••••••••"
              autocomplete="new-password"
              :class="inputClass(!isPasswordMatch || errors.password_confirmation)"
              required
              @input="onPasswordConfirmationInput"
            >
            <span
              v-if="!isPasswordMatch"
              class="text-red-500 text-sm"
            >Passwords do not match</span>
            <span
              v-if="errors.password_confirmation"
              class="text-red-500 text-sm"
            >{{ errors.password_confirmation }}</span>
          </label>

          <div class="rounded-md bg-yellow-50 dark:bg-neutral-900/70 border border-yellow-200 dark:border-neutral-700 p-4 my-2 flex items-start gap-2 text-sm">
            <UIcon
              name="i-lucide-circle-alert"
              class="block h-5 w-5 mt-0.5 text-yellow-500 dark:text-yellow-400 flex-shrink-0"
              aria-hidden="true"
            />
            <div>
              <p class="text-neutral-800 dark:text-neutral-200 mb-1">
                Please review our
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-primary-blue dark:text-neutral-100 font-semibold underline hover:text-primary-yellow dark:hover:text-primary-yellow transition"
                >Terms &amp; Conditions</a>
                before completing your registration.
              </p>
              <p class="text-xs text-neutral-600 dark:text-neutral-400">
                By registering, you agree to our platform's terms and conditions.
              </p>
            </div>
          </div>

          <div class="flex gap-3">
            <button
              type="button"
              :class="backClass"
              @click="handleBack"
            >
              Back
            </button>
            <button
              type="submit"
              :disabled="isRegistering || !isPasswordMatch"
              :class="ctaClass"
            >
              <UIcon
                v-if="isRegistering"
                name="i-lucide-loader-2"
                class="block animate-spin h-5 w-5"
              />
              {{ isRegistering ? 'Creating Account...' : 'Create Account' }}
            </button>
          </div>
        </div>
      </form>

      <p class="text-center text-neutral-700 dark:text-neutral-200 mt-6">
        Already have an account?
        <NuxtLink
          to="/login"
          class="text-primary-blue dark:text-neutral-100 dark:font-semibold underline hover:no-underline"
        >
          Login
        </NuxtLink>
      </p>
    </main>
  </div>
</template>

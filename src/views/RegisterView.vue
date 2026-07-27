<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { goToBiznes } from '../config'
import AppIcon from '../components/AppIcon.vue'
import GoogleButton from '../components/ui/GoogleButton.vue'

const ui = useUiStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const fullName = ref('')
const phone = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')
const showPassword = ref(false)

const loading = ref(false)
const googleLoading = ref(false)
const error = ref('')
const needsConfirm = ref(false)

async function submit() {
  error.value = ''
  if (!fullName.value.trim() || !email.value.trim() || !password.value) {
    error.value = ui.t('auth.errRequired')
    return
  }
  if (password.value.length < 6) {
    error.value = ui.t('auth.errPasswordShort')
    return
  }
  if (password.value !== passwordConfirm.value) {
    error.value = ui.t('auth.errPasswordMatch')
    return
  }

  loading.value = true
  try {
    const data = await auth.signUpStudent({
      email: email.value.trim(),
      password: password.value,
      fullName: fullName.value.trim(),
      phone: phone.value.trim(),
    })
    if (!data.session) {
      // Email tasdiqlash yoqilgan — pochtani tekshirish kerak
      needsConfirm.value = true
      return
    }
    const redirect = route.query.redirect
    router.replace(typeof redirect === 'string' && redirect ? redirect : { name: 'home' })
  } catch (e) {
    error.value = e?.message ?? ui.t('common.error')
  } finally {
    loading.value = false
  }
}

async function google() {
  error.value = ''
  googleLoading.value = true
  try {
    await auth.signInWithGoogle()
  } catch (e) {
    error.value = e?.message ?? ui.t('common.error')
    googleLoading.value = false
  }
}
</script>

<template>
  <div class="ftw-rise">
    <RouterLink
      to="/"
      class="inline-flex items-center gap-1.5 text-sm font-semibold opacity-55 transition-opacity hover:opacity-100">
      <AppIcon name="arrowLeft" :size="16" />
      {{ ui.t('nav.home') }}
    </RouterLink>

    <!-- Emailni tasdiqlash kerak -->
    <div v-if="needsConfirm" class="ftw-pop mt-8 text-center">
      <span
        class="mx-auto flex size-16 items-center justify-center rounded-2xl bg-success/12 text-success">
        <AppIcon name="mail" :size="30" />
      </span>
      <h1 class="mt-5 text-2xl font-black tracking-tight">{{ ui.t('auth.registerTitle') }}</h1>
      <p class="mx-auto mt-2 max-w-sm text-sm leading-relaxed opacity-65">
        {{ ui.t('auth.successRegister') }}
      </p>
      <RouterLink :to="{ name: 'login' }" class="btn btn-primary mt-6 rounded-xl">
        {{ ui.t('auth.goLogin') }}
      </RouterLink>
    </div>

    <template v-else>
      <h1 class="mt-6 text-3xl font-black tracking-tight">{{ ui.t('auth.registerTitle') }}</h1>
      <p class="mt-1.5 text-sm leading-relaxed opacity-60">{{ ui.t('auth.registerSubtitle') }}</p>

      <form class="mt-7 space-y-4" @submit.prevent="submit">
        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
            {{ ui.t('auth.fullName') }}
          </label>
          <div class="relative">
            <AppIcon
              name="user"
              :size="17"
              class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-40" />
            <input
              v-model="fullName"
              type="text"
              autocomplete="name"
              class="input input-bordered h-12 w-full rounded-xl pl-11"
              :placeholder="ui.t('auth.fullNamePlaceholder')" />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
            {{ ui.t('auth.phone') }}
            <span class="normal-case opacity-60">({{ ui.t('common.optional') }})</span>
          </label>
          <div class="relative">
            <AppIcon
              name="phone"
              :size="17"
              class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-40" />
            <input
              v-model="phone"
              type="tel"
              autocomplete="tel"
              class="input input-bordered h-12 w-full rounded-xl pl-11"
              :placeholder="ui.t('auth.phonePlaceholder')" />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
            {{ ui.t('auth.email') }}
          </label>
          <div class="relative">
            <AppIcon
              name="mail"
              :size="17"
              class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-40" />
            <input
              v-model="email"
              type="email"
              autocomplete="email"
              class="input input-bordered h-12 w-full rounded-xl pl-11"
              :placeholder="ui.t('auth.emailPlaceholder')" />
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
              {{ ui.t('auth.password') }}
            </label>
            <div class="relative">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                class="input input-bordered h-12 w-full rounded-xl pr-11"
                :placeholder="ui.t('auth.passwordPlaceholder')" />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 opacity-45 transition-opacity hover:opacity-90"
                :aria-label="ui.t('auth.password')"
                @click="showPassword = !showPassword">
                <AppIcon :name="showPassword ? 'eyeOff' : 'eye'" :size="17" />
              </button>
            </div>
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
              {{ ui.t('auth.passwordConfirm') }}
            </label>
            <input
              v-model="passwordConfirm"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              class="input input-bordered h-12 w-full rounded-xl" />
          </div>
        </div>

        <p v-if="error" class="flex items-start gap-2 text-sm font-semibold text-error">
          <AppIcon name="alert" :size="15" class="mt-px shrink-0" />
          {{ error }}
        </p>

        <button
          type="submit"
          class="btn btn-primary ftw-press h-12 w-full rounded-xl"
          :disabled="loading">
          <span v-if="loading" class="loading loading-spinner loading-sm" />
          {{ ui.t('auth.submitRegister') }}
        </button>

        <div class="flex items-center gap-3 py-1">
          <span class="h-px flex-1 bg-base-content/12" />
          <span class="text-xs font-semibold uppercase tracking-wider opacity-40">
            {{ ui.t('auth.or') }}
          </span>
          <span class="h-px flex-1 bg-base-content/12" />
        </div>

        <GoogleButton :label="ui.t('auth.google')" :loading="googleLoading" @click="google" />

        <p class="pt-2 text-center text-sm opacity-70">
          {{ ui.t('auth.haveAccount') }}
          <RouterLink
            :to="{ name: 'login', query: route.query }"
            class="font-bold text-primary hover:underline">
            {{ ui.t('auth.goLogin') }}
          </RouterLink>
        </p>

        <!-- Markaz egalari uchun -->
        <p class="text-center text-xs opacity-50">
          {{ ui.t('nav.forCenters') }} —
          <button
            type="button"
            class="font-bold text-primary hover:underline"
            @click="goToBiznes('/register')">
            {{ ui.t('home.ctaButton') }}
          </button>
        </p>
      </form>
    </template>
  </div>
</template>

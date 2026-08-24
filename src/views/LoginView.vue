<script setup>
import { ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useUiStore } from "../stores/ui";
import { useAuthStore } from "../stores/auth";
import { bridgeSession, BIZNES_URL } from "../config";
import AppIcon from "../components/AppIcon.vue";
import GoogleButton from "../components/ui/GoogleButton.vue";

const ui = useUiStore();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const email = ref("");
const password = ref("");
const showPassword = ref(false);
const loading = ref(false);
const googleLoading = ref(false);
const error = ref("");
const ownerNotice = ref(false);

async function submit() {
  error.value = "";
  ownerNotice.value = false;
  if (!email.value.trim() || !password.value) {
    error.value = ui.t("auth.errRequired");
    return;
  }
  loading.value = true;
  try {
    await auth.signInWithPassword(email.value.trim(), password.value);
    // Markaz egasi bo'lsa uni o'z paneliga uzatamiz
    if (auth.isOwner) {
      ownerNotice.value = true;
      setTimeout(() => bridgeSession(BIZNES_URL, auth.session), 1400);
      return;
    }
    const redirect = route.query.redirect;
    router.replace(
      typeof redirect === "string" && redirect ? redirect : { name: "home" },
    );
  } catch (e) {
    error.value = e?.message ?? ui.t("common.error");
  } finally {
    loading.value = false;
  }
}

async function google() {
  error.value = "";
  googleLoading.value = true;
  try {
    await auth.signInWithGoogle();
  } catch (e) {
    error.value = e?.message ?? ui.t("common.error");
    googleLoading.value = false;
  }
}
</script>

<template>
  <div class="ftw-rise">
    <RouterLink
      to="/"
      class="inline-flex items-center gap-1.5 text-sm font-semibold opacity-55 transition-opacity hover:opacity-100">
      <AppIcon name="arrowLeft" :size="16" />
      {{ ui.t("nav.home") }}
    </RouterLink>

    <h1 class="mt-6 text-3xl font-black tracking-tight">
      {{ ui.t("auth.loginTitle") }}
    </h1>
    <p class="mt-1.5 text-sm opacity-60">{{ ui.t("auth.loginSubtitle") }}</p>

    <!-- Markaz egasi aniqlandi -->
    <div
      v-if="ownerNotice"
      class="ftw-pop mt-6 rounded-2xl bg-info/10 p-5 text-center text-info">
      <AppIcon name="building" :size="26" class="mx-auto" />
      <p class="mt-3 text-sm font-bold">{{ ui.t("auth.ownerHint") }}</p>
      <p class="mt-1 text-xs opacity-80">{{ ui.t("auth.redirectBiznes") }}</p>
      <button
        type="button"
        class="btn btn-info btn-sm mt-4 rounded-xl"
        @click="bridgeSession(BIZNES_URL, auth.session)">
        {{ ui.t("auth.goBiznes") }}
      </button>
    </div>

    <form v-else class="mt-7 space-y-4" @submit.prevent="submit">
      <div>
        <label
          class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
          {{ ui.t("auth.email") }}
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

      <div>
        <label
          class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
          {{ ui.t("auth.password") }}
        </label>
        <div class="relative">
          <AppIcon
            name="lock"
            :size="17"
            class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-40" />
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            class="input input-bordered h-12 w-full rounded-xl pl-11 pr-11"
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

      <p
        v-if="error"
        class="flex items-start gap-2 text-sm font-semibold text-error">
        <AppIcon name="alert" :size="15" class="mt-px shrink-0" />
        {{ error }}
      </p>

      <button
        type="submit"
        class="btn btn-primary ftw-press h-12 w-full rounded-xl"
        :disabled="loading">
        <span v-if="loading" class="loading loading-spinner loading-sm" />
        {{ ui.t("auth.submitLogin") }}
      </button>

      <div class="flex items-center gap-3 py-1">
        <span class="h-px flex-1 bg-base-content/12" />
        <span class="text-xs font-semibold uppercase tracking-wider opacity-40">
          {{ ui.t("auth.or") }}
        </span>
        <span class="h-px flex-1 bg-base-content/12" />
      </div>

      <GoogleButton
        :label="ui.t('auth.google')"
        :loading="googleLoading"
        @click="google" />

      <p class="pt-2 text-center text-sm opacity-70">
        {{ ui.t("auth.noAccount") }}
        <RouterLink
          :to="{ name: 'register', query: route.query }"
          class="font-bold text-primary hover:underline">
          {{ ui.t("auth.goRegister") }}
        </RouterLink>
      </p>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { usePlanStore } from '../stores/plan'
import { goToBiznes } from '../config'
import AppIcon from '../components/AppIcon.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const plan = usePlanStore()
const router = useRouter()

const fullName = ref('')
const phone = ref('')
const savingProfile = ref(false)
const profileSaved = ref(false)
const profileError = ref('')

const newPassword = ref('')
const savingPassword = ref(false)
const passwordSaved = ref(false)
const passwordError = ref('')

const planFile = ref(null)
const planMessage = ref('')

const planUntilText = computed(() =>
  plan.plan?.paid_until
    ? new Date(plan.plan.paid_until).toLocaleDateString('uz-UZ')
    : '',
)

const stats = computed(() => [
  {
    key: 'apps',
    labelKey: 'profile.statApplications',
    value: catalog.applications.length,
    icon: 'inbox',
    tone: 'text-primary bg-primary/12',
  },
  {
    key: 'saved',
    labelKey: 'profile.statSaved',
    value: catalog.favoriteIds.length,
    icon: 'heart',
    tone: 'text-secondary bg-secondary/12',
  },
  {
    key: 'accepted',
    labelKey: 'profile.statAccepted',
    value: catalog.acceptedCount,
    icon: 'checkCircle',
    tone: 'text-success bg-success/12',
  },
])

async function saveProfile() {
  profileError.value = ''
  profileSaved.value = false
  savingProfile.value = true
  try {
    await auth.updateProfile({ fullName: fullName.value.trim(), phone: phone.value.trim() })
    profileSaved.value = true
    setTimeout(() => (profileSaved.value = false), 2500)
  } catch (e) {
    profileError.value = e?.message ?? ui.t('common.error')
  } finally {
    savingProfile.value = false
  }
}

async function savePassword() {
  passwordError.value = ''
  passwordSaved.value = false
  if (newPassword.value.length < 6) {
    passwordError.value = ui.t('auth.errPasswordShort')
    return
  }
  savingPassword.value = true
  try {
    await auth.updatePassword(newPassword.value)
    newPassword.value = ''
    passwordSaved.value = true
    setTimeout(() => (passwordSaved.value = false), 2500)
  } catch (e) {
    passwordError.value = e?.message ?? ui.t('common.error')
  } finally {
    savingPassword.value = false
  }
}

async function logout() {
  await auth.signOut()
  router.push({ name: 'home' })
}

function choosePlanFile(event) {
  planFile.value = event.target.files?.[0] || null
  planMessage.value = ''
}

async function submitPlanReceipt() {
  if (!planFile.value) {
    planMessage.value = 'Chek rasmini tanlang.'
    return
  }
  plan.lastError = ''
  planMessage.value = ''
  try {
    await plan.uploadReceipt(planFile.value)
    planMessage.value = "Chek yuborildi. Admin tasdiqlashini kuting."
    planFile.value = null
  } catch (error) {
    plan.lastError = error?.message || String(error)
  }
}

onMounted(() => {
  fullName.value = auth.displayName || ''
  phone.value = auth.phone || ''
  catalog.loadApplications()
  catalog.loadFavorites()
  plan.ensure()
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
    <!-- Sarlavha -->
    <div class="ftw-rise flex items-center gap-4">
      <span
        class="ftw-pop flex size-16 items-center justify-center rounded-2xl bg-primary/12 text-xl font-black text-primary">
        {{ auth.initials }}
      </span>
      <div class="min-w-0">
        <h1 class="truncate text-2xl font-black tracking-tight sm:text-3xl">
          {{ auth.displayName || ui.t('profile.title') }}
        </h1>
        <p class="truncate text-sm opacity-60">{{ auth.email }}</p>
      </div>
    </div>

    <!-- Statistika -->
    <div class="ftw-rise ftw-delay-1 mt-6 grid grid-cols-3 gap-3">
      <div v-for="item in stats" :key="item.key" class="ftw-card rounded-2xl p-4 text-center">
        <span
          class="mx-auto flex size-10 items-center justify-center rounded-xl"
          :class="item.tone">
          <AppIcon :name="item.icon" :size="18" />
        </span>
        <p class="mt-2.5 text-2xl font-black tabular-nums">{{ item.value }}</p>
        <p class="mt-0.5 text-[11px] font-semibold uppercase tracking-wider opacity-50">
          {{ ui.t(item.labelKey) }}
        </p>
      </div>
    </div>

    <!-- Pro reja -->
    <section
      class="ftw-card ftw-rise ftw-delay-1 mt-6 overflow-hidden rounded-2xl"
      :class="plan.isPro ? 'border border-primary/30' : ''">
      <div
        class="flex flex-wrap items-center justify-between gap-3 p-6 pb-4"
        :class="plan.isPro ? 'bg-primary/8' : ''">
        <div class="flex items-center gap-3">
          <span
            class="flex size-11 items-center justify-center rounded-xl"
            :class="plan.isPro ? 'bg-primary text-primary-content' : 'bg-base-200'"
          >
            <AppIcon name="sparkles" :size="20" />
          </span>
          <div>
            <h2 class="text-base font-extrabold tracking-tight">
              O'quvchi rejasi
              <span
                v-if="plan.isPro"
                class="badge badge-primary badge-sm ml-1.5 align-middle">PRO</span>
            </h2>
            <p class="mt-0.5 text-xs opacity-60">
              <template v-if="plan.isPro">Pro faol — {{ planUntilText }}gacha</template>
              <template v-else-if="plan.isPending">Chek tekshirilmoqda…</template>
              <template v-else>30 000 so'm / oy</template>
            </p>
          </div>
        </div>
      </div>

      <div class="px-6 pb-5">
        <p v-if="planMessage" class="text-sm font-semibold text-success">{{ planMessage }}</p>
        <p v-if="plan.lastError" class="text-sm text-error">{{ plan.lastError }}</p>

        <ul class="mt-3 space-y-2 text-sm">
          <li class="flex items-center gap-2">
            <AppIcon
              :name="plan.isPro ? 'checkCircle' : 'xCircle'"
              :size="15"
              :class="plan.isPro ? 'text-success' : 'opacity-40'" />
            Cheksiz arizalar
            <span v-if="!plan.isPro" class="ml-auto text-xs opacity-50">bepulda 3 ta</span>
          </li>
          <li class="flex items-center gap-2">
            <AppIcon
              :name="plan.isPro ? 'checkCircle' : 'xCircle'"
              :size="15"
              :class="plan.isPro ? 'text-success' : 'opacity-40'" />
            Cheksiz saqlanganlar
            <span v-if="!plan.isPro" class="ml-auto text-xs opacity-50">bepulda 10 ta</span>
          </li>
          <li class="flex items-center gap-2">
            <AppIcon
              :name="plan.isPro ? 'checkCircle' : 'xCircle'"
              :size="15"
              :class="plan.isPro ? 'text-success' : 'opacity-40'" />
            Arizalaringizda PRO belgisi — markazlar birinchi ko'radi
          </li>
          <li class="flex items-center gap-2">
            <AppIcon
              :name="plan.isPro ? 'checkCircle' : 'xCircle'"
              :size="15"
              :class="plan.isPro ? 'text-success' : 'opacity-40'" />
            Reklamasiz rejim (qachon reklama chiqsa)
          </li>
        </ul>

        <div
          v-if="!plan.isPro"
          class="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-base-200/50 p-3.5">
          <label
            class="btn btn-primary btn-sm rounded-lg"
            :class="plan.uploading ? 'btn-disabled' : ''">
            {{ planFile ? 'Fayl tanlandi' : 'Chek yuklash' }}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              class="hidden"
              :disabled="plan.uploading"
              @change="choosePlanFile" />
          </label>
          <button
            type="button"
            class="btn btn-primary btn-sm rounded-lg"
            :disabled="!planFile || plan.uploading"
            @click="submitPlanReceipt">
            <span v-if="plan.uploading" class="loading loading-spinner loading-sm" />
            Yuborish
          </button>
          <p class="text-xs opacity-55">
            To'lov: 30 000 so'm — Click/Payme/Humo chek rasmini yuboring.
          </p>
        </div>
      </div>
    </section>

    <!-- Hisob ma'lumotlari -->
    <section class="ftw-card ftw-rise ftw-delay-2 mt-6 rounded-2xl p-6">
      <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('profile.account') }}</h2>

      <form class="mt-5 space-y-4" @submit.prevent="saveProfile">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
              {{ ui.t('profile.fullName') }}
            </label>
            <input
              v-model="fullName"
              type="text"
              class="input input-bordered w-full rounded-xl"
              :placeholder="ui.t('auth.fullNamePlaceholder')" />
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
              {{ ui.t('profile.phone') }}
            </label>
            <input
              v-model="phone"
              type="tel"
              class="input input-bordered w-full rounded-xl"
              :placeholder="ui.t('auth.phonePlaceholder')" />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
            {{ ui.t('profile.email') }}
          </label>
          <input
            :value="auth.email"
            type="email"
            disabled
            class="input input-bordered w-full rounded-xl opacity-60" />
          <p class="mt-1.5 text-xs opacity-50">{{ ui.t('profile.emailHint') }}</p>
        </div>

        <p v-if="profileError" class="flex items-center gap-2 text-sm font-semibold text-error">
          <AppIcon name="alert" :size="15" />
          {{ profileError }}
        </p>

        <div class="flex items-center gap-3">
          <button
            type="submit"
            class="btn btn-primary ftw-press rounded-xl"
            :disabled="savingProfile">
            <span v-if="savingProfile" class="loading loading-spinner loading-sm" />
            {{ savingProfile ? ui.t('common.saving') : ui.t('common.save') }}
          </button>
          <Transition name="ftw-fade">
            <span
              v-if="profileSaved"
              class="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
              <AppIcon name="checkCircle" :size="16" />
              {{ ui.t('common.saved') }}
            </span>
          </Transition>
        </div>
      </form>
    </section>

    <!-- Ko'rinish -->
    <section class="ftw-card ftw-rise ftw-delay-3 mt-6 rounded-2xl p-6">
      <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('profile.appearance') }}</h2>
      <p class="mt-1 text-sm opacity-60">{{ ui.t('profile.appearanceText') }}</p>

      <div class="mt-5">
        <p class="mb-2 text-xs font-bold uppercase tracking-wider opacity-50">
          {{ ui.t('nav.language') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="item in ui.locales"
            :key="item.code"
            type="button"
            class="ftw-press inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors"
            :class="ui.locale === item.code ? 'bg-primary text-primary-content' : 'bg-base-content/6 hover:bg-base-content/12'"
            @click="ui.setLocale(item.code)">
            <span>{{ item.flag }}</span>
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="mt-5">
        <p class="mb-2 text-xs font-bold uppercase tracking-wider opacity-50">
          {{ ui.t('nav.theme') }}
        </p>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            v-for="item in ui.themes"
            :key="item.name"
            type="button"
            class="ftw-press flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors"
            :class="ui.theme === item.name ? 'border-primary bg-primary/10 text-primary' : 'border-base-content/10 hover:border-base-content/25'"
            @click="ui.setTheme(item.name)">
            <span class="flex gap-1">
              <span
                v-for="(color, i) in item.swatch"
                :key="i"
                class="size-3.5 rounded-full ring-1 ring-base-content/10"
                :style="{ background: color }" />
            </span>
            {{ ui.t(item.labelKey) }}
          </button>
        </div>
      </div>
    </section>

    <!-- Xavfsizlik -->
    <section class="ftw-card ftw-rise ftw-delay-4 mt-6 rounded-2xl p-6">
      <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('profile.security') }}</h2>

      <form class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="savePassword">
        <div class="flex-1">
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
            {{ ui.t('profile.newPassword') }}
          </label>
          <input
            v-model="newPassword"
            type="password"
            autocomplete="new-password"
            class="input input-bordered w-full rounded-xl"
            :placeholder="ui.t('profile.newPasswordPlaceholder')" />
        </div>
        <button
          type="submit"
          class="btn btn-outline ftw-press rounded-xl"
          :disabled="savingPassword || !newPassword">
          <span v-if="savingPassword" class="loading loading-spinner loading-sm" />
          <AppIcon v-else name="lock" :size="16" />
          {{ ui.t('profile.updatePassword') }}
        </button>
      </form>

      <p v-if="passwordError" class="mt-3 flex items-center gap-2 text-sm font-semibold text-error">
        <AppIcon name="alert" :size="15" />
        {{ passwordError }}
      </p>
      <p
        v-else-if="passwordSaved"
        class="mt-3 flex items-center gap-2 text-sm font-semibold text-success">
        <AppIcon name="checkCircle" :size="16" />
        {{ ui.t('profile.passwordUpdated') }}
      </p>
    </section>

    <!-- Markaz egasi bo'lsa -->
    <section
      v-if="auth.isOwner"
      class="ftw-card ftw-rise ftw-delay-5 mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
      <div class="min-w-0">
        <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('nav.forCenters') }}</h2>
        <p class="mt-1 text-sm opacity-60">{{ ui.t('auth.ownerHint') }}</p>
      </div>
      <button type="button" class="btn btn-primary ftw-press rounded-xl" @click="goToBiznes()">
        <AppIcon name="building" :size="17" />
        {{ ui.t('auth.goBiznes') }}
      </button>
    </section>

    <!-- Chiqish -->
    <section
      class="ftw-card ftw-rise ftw-delay-5 mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
      <div class="min-w-0">
        <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('profile.danger') }}</h2>
        <p class="mt-1 text-sm opacity-60">{{ ui.t('profile.dangerText') }}</p>
      </div>
      <button type="button" class="btn btn-ghost ftw-press rounded-xl text-error" @click="logout">
        <AppIcon name="logout" :size="17" />
        {{ ui.t('profile.logout') }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.ftw-fade-enter-active,
.ftw-fade-leave-active {
  transition: opacity 0.25s ease;
}
.ftw-fade-enter-from,
.ftw-fade-leave-to {
  opacity: 0;
}
</style>

<script setup>
import { ref, computed, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { goToBiznes, goToDesktop } from '../config'
import AppIcon from '../components/AppIcon.vue'
import LocaleSwitcher from '../components/LocaleSwitcher.vue'
import ThemeSwitcher from '../components/ThemeSwitcher.vue'
import BaseDropdown from '../components/BaseDropdown.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const route = useRoute()

const mobileMenu = ref(false)

const NAV = [
  { name: 'home', to: '/', labelKey: 'nav.home', icon: 'home' },
  { name: 'explore', to: '/markazlar', labelKey: 'nav.explore', icon: 'search' },
  { name: 'applications', to: '/arizalarim', labelKey: 'nav.applications', icon: 'inbox' },
  { name: 'needs', to: '/so-rovlar', labelKey: 'nav.market', icon: 'message' },
  { name: 'saved', to: '/saqlanganlar', labelKey: 'nav.saved', icon: 'heart' },
]

const savedCount = computed(() => catalog.favoriteIds.length)
const newCount = computed(
  () => catalog.applications.filter((a) => a.status === 'accepted' || a.status === 'contacted').length,
)

function isActive(item) {
  if (item.to === '/') return route.path === '/'
  return route.path.startsWith(item.to)
}

watch(
  () => route.fullPath,
  () => {
    mobileMenu.value = false
  },
)

async function handleLogout() {
  try {
    await auth.signOut()
  } catch {
    /* jim o'tamiz */
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-base-100">
    <!-- ================= Yuqori panel ================= -->
    <header
      class="ftw-glass sticky top-0 z-40 border-b border-base-content/10">
      <div class="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <RouterLink to="/" class="ftw-press flex shrink-0 items-center gap-2.5">
          <span
            class="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-content">
            <AppIcon name="compass" :size="19" />
          </span>
          <span class="text-base font-extrabold tracking-tight sm:text-lg">
            {{ ui.t('brand.name') }}
          </span>
        </RouterLink>

        <!-- Katta ekran menyusi -->
        <nav class="ml-4 hidden items-center gap-1 lg:flex">
          <RouterLink
            v-for="item in NAV"
            :key="item.name"
            :to="item.to"
            class="relative whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors"
            :class="
              isActive(item)
                ? 'bg-primary/12 text-primary'
                : 'opacity-70 hover:bg-base-content/5 hover:opacity-100'
            ">
            {{ ui.t(item.labelKey) }}
            <span
              v-if="item.name === 'saved' && savedCount"
              class="ml-1 rounded-md bg-primary/20 px-1.5 py-0.5 text-[10px] font-black text-primary">
              {{ savedCount }}
            </span>
          </RouterLink>
        </nav>

        <div class="ml-auto flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeSwitcher />

          <!-- Hisob -->
          <template v-if="auth.isAuthenticated">
            <BaseDropdown width="w-60" class="hidden sm:block">
              <template #trigger>
                <span
                  class="flex size-6 items-center justify-center rounded-lg bg-primary/15 text-[11px] font-black text-primary">
                  {{ auth.initials }}
                </span>
                <span class="max-w-24 truncate text-sm font-semibold">
                  {{ auth.displayName }}
                </span>
                <AppIcon name="chevronDown" :size="14" class="opacity-50" />
              </template>

              <div class="mb-1 border-b border-base-content/10 px-3 pb-2.5 pt-1.5">
                <p class="truncate text-sm font-bold">{{ auth.displayName }}</p>
                <p class="truncate text-xs opacity-55">{{ auth.email }}</p>
              </div>
              <RouterLink
                to="/profil"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-base-200">
                <AppIcon name="user" :size="16" class="opacity-60" />
                {{ ui.t('nav.profile') }}
              </RouterLink>
              <RouterLink
                to="/arizalarim"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-base-200">
                <AppIcon name="inbox" :size="16" class="opacity-60" />
                {{ ui.t('nav.applications') }}
              </RouterLink>
              <RouterLink
                to="/yordam"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-base-200">
                <AppIcon name="mail" :size="16" class="opacity-60" />
                Yordam
              </RouterLink>
              <button
                v-if="auth.isOwner"
                type="button"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-base-200"
                @click="goToBiznes()">
                <AppIcon name="building" :size="16" class="opacity-60" />
                {{ ui.t('auth.goBiznes') }}
              </button>
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error/10"
                @click="handleLogout">
                <AppIcon name="logout" :size="16" />
                {{ ui.t('nav.logout') }}
              </button>
            </BaseDropdown>
          </template>

          <template v-else>
            <RouterLink
              to="/login"
              class="hidden rounded-xl px-3.5 py-2 text-sm font-semibold opacity-75 transition-opacity hover:opacity-100 sm:block">
              {{ ui.t('nav.login') }}
            </RouterLink>
            <RouterLink
              to="/register"
              class="btn btn-primary btn-sm ftw-press hidden h-10 rounded-xl px-4 sm:inline-flex">
              {{ ui.t('nav.register') }}
            </RouterLink>
          </template>

          <!-- Mobil menyu tugmasi -->
          <button
            class="ftw-press flex size-10 items-center justify-center rounded-xl transition-colors hover:bg-base-content/5 lg:hidden"
            :aria-label="ui.t('nav.menu')"
            @click="mobileMenu = !mobileMenu">
            <AppIcon :name="mobileMenu ? 'close' : 'menu'" :size="20" />
          </button>
        </div>
      </div>

      <!-- Mobil ochiladigan menyu -->
      <Transition
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        leave-active-class="transition-all duration-150 ease-in"
        leave-to-class="opacity-0 -translate-y-2">
        <div
          v-if="mobileMenu"
          class="border-t border-base-content/10 bg-base-100 px-4 py-3 lg:hidden">
          <RouterLink
            v-for="item in NAV"
            :key="item.name"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors"
            :class="isActive(item) ? 'bg-primary/12 text-primary' : 'hover:bg-base-content/5'">
            <AppIcon :name="item.icon" :size="18" />
            {{ ui.t(item.labelKey) }}
          </RouterLink>

          <div class="mt-2 border-t border-base-content/10 pt-2">
            <template v-if="auth.isAuthenticated">
              <RouterLink
                to="/profil"
                class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors hover:bg-base-content/5">
                <AppIcon name="user" :size="18" />
                {{ ui.t('nav.profile') }}
              </RouterLink>
              <button
                class="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-error transition-colors hover:bg-error/10"
                @click="handleLogout">
                <AppIcon name="logout" :size="18" />
                {{ ui.t('nav.logout') }}
              </button>
            </template>
            <template v-else>
              <RouterLink
                to="/login"
                class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors hover:bg-base-content/5">
                <AppIcon name="user" :size="18" />
                {{ ui.t('nav.login') }}
              </RouterLink>
              <RouterLink to="/register" class="btn btn-primary mt-2 w-full rounded-xl">
                {{ ui.t('nav.register') }}
              </RouterLink>
            </template>
          </div>
        </div>
      </Transition>
    </header>

    <!-- ================= Sahifa ================= -->
    <main class="flex-1 pb-20 lg:pb-0">
      <slot />
    </main>

    <!-- ================= Pastki qism ================= -->
    <footer class="border-t border-base-content/10 bg-base-200/40">
      <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div class="flex items-center gap-2.5">
              <span
                class="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-content">
                <AppIcon name="compass" :size="19" />
              </span>
              <span class="text-base font-extrabold tracking-tight">
                {{ ui.t('brand.name') }}
              </span>
            </div>
            <p class="mt-3 max-w-xs text-sm leading-relaxed opacity-60">
              {{ ui.t('footer.text') }}
            </p>
          </div>

          <div>
            <p class="text-xs font-bold uppercase tracking-wider opacity-50">
              {{ ui.t('footer.product') }}
            </p>
            <ul class="mt-3 space-y-2 text-sm">
              <li>
                <RouterLink to="/markazlar" class="opacity-70 transition-opacity hover:opacity-100">
                  {{ ui.t('nav.explore') }}
                </RouterLink>
              </li>
              <li>
                <RouterLink to="/arizalarim" class="opacity-70 transition-opacity hover:opacity-100">
                  {{ ui.t('nav.applications') }}
                </RouterLink>
              </li>
              <li>
                <RouterLink to="/saqlanganlar" class="opacity-70 transition-opacity hover:opacity-100">
                  {{ ui.t('nav.saved') }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <p class="text-xs font-bold uppercase tracking-wider opacity-50">
              {{ ui.t('footer.company') }}
            </p>
            <ul class="mt-3 space-y-2 text-sm">
              <li>
                <button class="opacity-70 transition-opacity hover:opacity-100" @click="goToDesktop()">
                  {{ ui.t('nav.about') }}
                </button>
              </li>
              <li>
                <button class="opacity-70 transition-opacity hover:opacity-100" @click="goToBiznes()">
                  {{ ui.t('nav.forCenters') }}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p class="text-xs font-bold uppercase tracking-wider opacity-50">
              {{ ui.t('footer.legal') }}
            </p>
            <ul class="mt-3 space-y-2 text-sm">
              <li><span class="opacity-70">{{ ui.t('footer.terms') }}</span></li>
              <li><span class="opacity-70">{{ ui.t('footer.privacy') }}</span></li>
            </ul>
          </div>
        </div>

        <p class="mt-10 border-t border-base-content/10 pt-6 text-xs opacity-45">
          © 2026 FindTheWay. {{ ui.t('footer.rights') }}
        </p>
      </div>
    </footer>

    <!-- ================= Mobil pastki menyu ================= -->
    <nav
      class="ftw-glass ftw-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-base-content/10 lg:hidden">
      <div class="mx-auto flex max-w-lg items-stretch">
        <RouterLink
          v-for="item in NAV"
          :key="item.name"
          :to="item.to"
          class="relative flex flex-1 flex-col items-center gap-1 py-2.5 transition-colors"
          :class="isActive(item) ? 'text-primary' : 'opacity-55'">
          <span class="relative">
            <AppIcon :name="item.icon" :size="21" :filled="isActive(item) && item.name === 'saved'" />
            <span
              v-if="item.name === 'saved' && savedCount"
              class="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-black text-primary-content">
              {{ savedCount }}
            </span>
            <span
              v-else-if="item.name === 'applications' && newCount"
              class="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-success text-[9px] font-black text-success-content">
              {{ newCount }}
            </span>
          </span>
          <span class="text-[10px] font-bold">{{ ui.t(item.labelKey) }}</span>
          <span
            v-if="isActive(item)"
            class="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary" />
        </RouterLink>

        <RouterLink
          :to="auth.isAuthenticated ? '/profil' : '/login'"
          class="relative flex flex-1 flex-col items-center gap-1 py-2.5 transition-colors"
          :class="route.path === '/profil' ? 'text-primary' : 'opacity-55'">
          <AppIcon name="user" :size="21" />
          <span class="text-[10px] font-bold">
            {{ auth.isAuthenticated ? ui.t('nav.profile') : ui.t('nav.login') }}
          </span>
          <span
            v-if="route.path === '/profil'"
            class="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary" />
        </RouterLink>
      </div>
    </nav>
  </div>
</template>

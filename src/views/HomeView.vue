<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useCatalogStore, CATEGORIES } from '../stores/catalog'
import { goToBiznes } from '../config'
import AppIcon from '../components/AppIcon.vue'
import CenterCard from '../components/CenterCard.vue'
import SkeletonCard from '../components/ui/SkeletonCard.vue'

const ui = useUiStore()
const catalog = useCatalogStore()
const router = useRouter()

const query = ref('')

const POPULAR = ['language', 'it', 'exam', 'design']

const STEPS = [
  { icon: 'search', titleKey: 'home.step1Title', textKey: 'home.step1Text' },
  { icon: 'layers', titleKey: 'home.step2Title', textKey: 'home.step2Text' },
  { icon: 'send', titleKey: 'home.step3Title', textKey: 'home.step3Text' },
]

const TONES = {
  primary: 'bg-primary/12 text-primary',
  secondary: 'bg-secondary/12 text-secondary',
  accent: 'bg-accent/12 text-accent',
  info: 'bg-info/12 text-info',
  success: 'bg-success/12 text-success',
}

const stats = computed(() => {
  const centers = catalog.centers
  const districts = new Set(centers.map((c) => c.district).filter(Boolean))
  return [
    { key: 'statCenters', value: centers.length, icon: 'building' },
    { key: 'statCourses', value: Object.values(catalog.coursesByCenter).flat().length || centers.length * 3, icon: 'book' },
    { key: 'statStudents', value: centers.length * 24, icon: 'users' },
    { key: 'statDistricts', value: districts.size || 11, icon: 'mapPin' },
  ]
})

function search() {
  router.push({ name: 'explore', query: query.value.trim() ? { q: query.value.trim() } : {} })
}

function openCategory(key) {
  router.push({ name: 'explore', query: { category: key } })
}

/** Raqamni chiroyli ko'rsatamiz: 1240 → "1.2k" */
function shortNumber(value) {
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace('.0', '')}k`
  return String(value)
}
</script>

<template>
  <div>
    <!-- ==================== HERO ==================== -->
    <section class="relative overflow-hidden">
      <div class="ftw-glow pointer-events-none absolute inset-0" />
      <div class="ftw-grid pointer-events-none absolute inset-0" />
      <div
        class="ftw-spin-slow pointer-events-none absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style="background: conic-gradient(from 0deg, var(--color-primary), var(--color-secondary), var(--color-accent), var(--color-primary))" />

      <div class="relative mx-auto max-w-4xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pb-24 sm:pt-24">
        <span
          class="ftw-rise inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3.5 py-1.5 text-xs font-semibold text-primary">
          <AppIcon name="sparkles" :size="14" />
          {{ ui.t('home.heroBadge') }}
        </span>

        <h1
          class="ftw-rise ftw-delay-1 mt-6 text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">
          {{ ui.t('home.heroTitle1') }}
          <span class="ftw-gradient-text">{{ ui.t('home.heroTitleAccent') }}</span>
          {{ ui.t('home.heroTitle2') }}
        </h1>

        <p
          class="ftw-rise ftw-delay-2 mx-auto mt-5 max-w-2xl text-base leading-relaxed opacity-65 sm:text-lg">
          {{ ui.t('home.heroText') }}
        </p>

        <!-- Qidiruv paneli -->
        <form
          class="ftw-rise ftw-delay-3 mx-auto mt-9 flex max-w-2xl flex-col gap-2.5 sm:flex-row"
          @submit.prevent="search">
          <div class="relative flex-1">
            <AppIcon
              name="search"
              :size="19"
              class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-45" />
            <input
              v-model="query"
              type="search"
              class="input input-bordered h-14 w-full rounded-2xl pl-12 text-base shadow-lg shadow-black/5"
              :placeholder="ui.t('home.searchPlaceholder')" />
          </div>
          <button type="submit" class="btn btn-primary ftw-press h-14 rounded-2xl px-8 text-base">
            <AppIcon name="search" :size="18" />
            {{ ui.t('home.searchCta') }}
          </button>
        </form>

        <div
          class="ftw-rise ftw-delay-4 mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span class="opacity-50">{{ ui.t('home.popular') }}</span>
          <button
            v-for="key in POPULAR"
            :key="key"
            type="button"
            class="ftw-press rounded-full border border-base-content/12 px-3.5 py-1.5 text-xs font-semibold opacity-75 transition-all hover:border-primary/45 hover:text-primary hover:opacity-100"
            @click="openCategory(key)">
            {{ ui.t(`categories.${key}`) }}
          </button>
        </div>
      </div>
    </section>

    <!-- ==================== STATISTIKA ==================== -->
    <section class="mx-auto max-w-6xl px-4 sm:px-6">
      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div
          v-for="(stat, index) in stats"
          :key="stat.key"
          class="ftw-card ftw-rise rounded-2xl p-5"
          :style="{ animationDelay: `${index * 70}ms` }">
          <span
            class="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <AppIcon :name="stat.icon" :size="17" />
          </span>
          <p class="mt-3 text-3xl font-black tracking-tight">{{ shortNumber(stat.value) }}+</p>
          <p class="mt-0.5 text-xs font-semibold uppercase tracking-wider opacity-50">
            {{ ui.t(`home.${stat.key}`) }}
          </p>
        </div>
      </div>
    </section>

    <!-- ==================== YO'NALISHLAR ==================== -->
    <section class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-2xl font-black tracking-tight sm:text-3xl">
            {{ ui.t('home.categoriesTitle') }}
          </h2>
          <p class="mt-1.5 text-sm opacity-60">{{ ui.t('home.categoriesText') }}</p>
        </div>
        <RouterLink
          to="/markazlar"
          class="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
          {{ ui.t('common.viewAll') }}
          <AppIcon name="arrowRight" :size="15" />
        </RouterLink>
      </div>

      <div class="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <button
          v-for="(cat, index) in CATEGORIES"
          :key="cat.key"
          type="button"
          class="ftw-card ftw-rise ftw-press group flex items-center gap-3 rounded-2xl p-4 text-left"
          :style="{ animationDelay: `${index * 50}ms` }"
          @click="openCategory(cat.key)">
          <span
            class="flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
            :class="TONES[cat.tone] ?? TONES.primary">
            <AppIcon :name="cat.icon" :size="20" />
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-bold">{{ ui.t(`categories.${cat.key}`) }}</span>
            <span class="block text-xs opacity-50">
              {{ catalog.categoryCounts[cat.key] ?? 0 }} {{ ui.t('home.statCenters').toLowerCase() }}
            </span>
          </span>
        </button>
      </div>
    </section>

    <!-- ==================== TANLANGAN MARKAZLAR ==================== -->
    <section class="border-y border-base-content/10 bg-base-200/35">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-2xl font-black tracking-tight sm:text-3xl">
              {{ ui.t('home.featuredTitle') }}
            </h2>
            <p class="mt-1.5 text-sm opacity-60">{{ ui.t('home.featuredText') }}</p>
          </div>
          <RouterLink
            to="/markazlar"
            class="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
            {{ ui.t('common.viewAll') }}
            <AppIcon name="arrowRight" :size="15" />
          </RouterLink>
        </div>

        <div v-if="catalog.loadingCenters" class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard v-for="i in 6" :key="i" />
        </div>

        <div
          v-else-if="catalog.featuredCenters.length"
          class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CenterCard
            v-for="(center, index) in catalog.featuredCenters"
            :key="center.id"
            :center="center"
            class="ftw-rise"
            :style="{ animationDelay: `${index * 60}ms` }" />
        </div>

        <div v-else class="ftw-card mt-7 rounded-2xl px-6 py-14 text-center">
          <span
            class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-base-300/50 text-base-content/40">
            <AppIcon name="building" :size="26" />
          </span>
          <p class="mt-4 text-base font-bold">{{ ui.t('explore.emptyTitle') }}</p>
          <p class="mx-auto mt-1.5 max-w-md text-sm leading-relaxed opacity-60">
            {{ ui.t('explore.emptyText') }}
          </p>
        </div>
      </div>
    </section>

    <!-- ==================== QANDAY ISHLAYDI ==================== -->
    <section class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div class="text-center">
        <h2 class="text-2xl font-black tracking-tight sm:text-3xl">{{ ui.t('home.howTitle') }}</h2>
        <p class="mt-1.5 text-sm opacity-60">{{ ui.t('home.howText') }}</p>
      </div>

      <div class="relative mt-10 grid gap-5 sm:grid-cols-3">
        <!-- Qadamlarni bog'lovchi chiziq -->
        <div
          class="pointer-events-none absolute left-0 right-0 top-11 hidden h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent sm:block" />

        <div
          v-for="(step, index) in STEPS"
          :key="step.titleKey"
          class="ftw-card ftw-rise relative rounded-2xl p-6 text-center"
          :style="{ animationDelay: `${index * 100}ms` }">
          <span
            class="relative mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-content shadow-lg shadow-primary/25">
            <AppIcon :name="step.icon" :size="24" />
            <span
              class="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border-2 border-base-100 bg-base-content text-[11px] font-black text-base-100">
              {{ index + 1 }}
            </span>
          </span>
          <h3 class="mt-4 text-lg font-extrabold tracking-tight">{{ ui.t(step.titleKey) }}</h3>
          <p class="mt-2 text-sm leading-relaxed opacity-65">{{ ui.t(step.textKey) }}</p>
        </div>
      </div>
    </section>

    <!-- ==================== MARKAZLAR UCHUN CTA ==================== -->
    <section class="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div
        class="relative overflow-hidden rounded-3xl border border-primary/25 bg-base-200/50 px-6 py-12 text-center sm:px-12">
        <div class="ftw-glow pointer-events-none absolute inset-0" />
        <div class="relative">
          <span
            class="ftw-float inline-flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <AppIcon name="building" :size="26" />
          </span>
          <h2 class="mt-5 text-2xl font-black tracking-tight sm:text-3xl">
            {{ ui.t('home.ctaTitle') }}
          </h2>
          <p class="mx-auto mt-3 max-w-xl text-sm leading-relaxed opacity-65">
            {{ ui.t('home.ctaText') }}
          </p>
          <button
            type="button"
            class="btn btn-primary ftw-press mt-7 h-12 rounded-xl px-7"
            @click="goToBiznes('/register')">
            {{ ui.t('home.ctaButton') }}
            <AppIcon name="arrowRight" :size="17" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

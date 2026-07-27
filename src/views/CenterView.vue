<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { formatPrice } from '../utils/format'
import AppIcon from '../components/AppIcon.vue'
import RatingStars from '../components/ui/RatingStars.vue'
import CenterCard from '../components/CenterCard.vue'
import ApplyModal from '../components/ApplyModal.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const route = useRoute()
const router = useRouter()

const center = ref(null)
const loading = ref(true)
const applyOpen = ref(false)
const presetCourseId = ref('')
const copied = ref(false)
const beating = ref(false)

const centerId = computed(() => route.params.id)
const courses = computed(() => catalog.coursesByCenter[centerId.value] ?? [])
const saved = computed(() => (center.value ? catalog.isFavorite(center.value.id) : false))
const applied = computed(() => (center.value ? catalog.hasAppliedTo(center.value.id) : false))

const initials = computed(() => {
  const name = (center.value?.name ?? '').trim()
  if (!name) return '?'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
})

const categoryLabel = computed(() =>
  center.value?.category ? ui.t(`categories.${center.value.category}`) : '',
)

// Kurslar orasidagi eng arzon narx — sarlavhada ko'rsatiladi
const priceFrom = computed(() => {
  if (center.value?.price_from) return center.value.price_from
  const prices = courses.value.map((c) => c.price).filter(Boolean)
  return prices.length ? Math.min(...prices) : null
})

const similar = computed(() => {
  if (!center.value) return []
  return catalog.centers
    .filter(
      (c) =>
        c.id !== center.value.id &&
        (c.category === center.value.category || c.district === center.value.district),
    )
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 3)
})

async function load() {
  loading.value = true
  center.value = await catalog.fetchCenter(centerId.value)
  loading.value = false
  if (center.value) catalog.loadCourses(center.value.id)
}

function openApply(courseId = '') {
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  presetCourseId.value = courseId
  applyOpen.value = true
}

async function toggleSave() {
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  beating.value = true
  setTimeout(() => (beating.value = false), 450)
  try {
    await catalog.toggleFavorite(center.value.id)
  } catch {
    /* holat allaqachon orqaga qaytarilgan */
  }
}

async function share() {
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({ title: center.value?.name, url })
      return
    }
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* foydalanuvchi bekor qildi — jim o'tkazamiz */
  }
}

watch(centerId, load)
onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- ===== Yuklanmoqda ===== -->
    <div v-if="loading" class="space-y-4">
      <div class="ftw-skeleton h-40 rounded-3xl" />
      <div class="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div class="ftw-card space-y-3 rounded-2xl p-6">
          <div class="ftw-skeleton h-4 w-1/3 rounded-md" />
          <div class="ftw-skeleton h-3 w-full rounded-md" />
          <div class="ftw-skeleton h-3 w-4/5 rounded-md" />
        </div>
        <div class="ftw-skeleton h-48 rounded-2xl" />
      </div>
    </div>

    <!-- ===== Topilmadi ===== -->
    <div v-else-if="!center" class="ftw-card ftw-rise rounded-3xl px-6 py-20 text-center">
      <span
        class="mx-auto flex size-16 items-center justify-center rounded-2xl bg-base-300/50 text-base-content/40">
        <AppIcon name="compass" :size="30" />
      </span>
      <h1 class="mt-5 text-xl font-black">{{ ui.t('center.notFound') }}</h1>
      <p class="mx-auto mt-2 max-w-sm text-sm leading-relaxed opacity-60">
        {{ ui.t('center.notFoundText') }}
      </p>
      <RouterLink to="/markazlar" class="btn btn-primary mt-6 rounded-xl">
        {{ ui.t('center.backToList') }}
      </RouterLink>
    </div>

    <!-- ===== Markaz ===== -->
    <template v-else>
      <RouterLink
        to="/markazlar"
        class="ftw-rise inline-flex items-center gap-1.5 text-sm font-semibold opacity-60 transition-opacity hover:opacity-100">
        <AppIcon name="arrowLeft" :size="16" />
        {{ ui.t('center.backToList') }}
      </RouterLink>

      <!-- Sarlavha kartasi -->
      <header
        class="ftw-card ftw-rise ftw-delay-1 relative mt-4 overflow-hidden rounded-3xl p-6 sm:p-8">
        <div class="ftw-glow pointer-events-none absolute -right-24 -top-24 size-72 opacity-60" />

        <div class="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <span
            class="ftw-pop flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-xl font-black text-primary sm:size-20 sm:text-2xl">
            {{ initials }}
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                v-if="center.is_verified"
                class="inline-flex items-center gap-1 rounded-lg bg-success/12 px-2 py-1 text-[10px] font-bold text-success">
                <AppIcon name="shield" :size="11" />
                {{ ui.t('center.verified') }}
              </span>
              <span
                v-else
                class="inline-flex items-center gap-1 rounded-lg bg-base-content/8 px-2 py-1 text-[10px] font-bold opacity-60">
                <AppIcon name="hourglass" :size="11" />
                {{ ui.t('center.notVerified') }}
              </span>
              <span
                v-if="categoryLabel"
                class="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                <AppIcon name="book" :size="11" />
                {{ categoryLabel }}
              </span>
            </div>

            <h1 class="mt-2.5 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
              {{ center.name }}
            </h1>

            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm opacity-65">
              <RatingStars :value="center.rating" :size="15" />
              <span v-if="center.district" class="inline-flex items-center gap-1.5">
                <AppIcon name="mapPin" :size="14" />
                {{ center.district }}
              </span>
              <span v-if="priceFrom" class="inline-flex items-center gap-1.5">
                <AppIcon name="wallet" :size="14" />
                {{ ui.t('common.from') }} {{ formatPrice(priceFrom) }} {{ ui.t('common.soum') }}
              </span>
            </div>

            <div class="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                class="btn btn-primary ftw-press rounded-xl"
                @click="openApply()">
                <AppIcon name="send" :size="17" />
                {{ applied ? ui.t('center.applyShort') : ui.t('center.apply') }}
              </button>

              <button
                type="button"
                class="btn ftw-press rounded-xl"
                :class="saved ? 'btn-primary btn-outline' : 'btn-ghost'"
                @click="toggleSave">
                <AppIcon
                  name="heart"
                  :size="17"
                  :filled="saved"
                  :class="beating ? 'ftw-heart-beat' : ''" />
                {{ saved ? ui.t('center.unsave') : ui.t('center.save') }}
              </button>

              <button type="button" class="btn btn-ghost ftw-press rounded-xl" @click="share">
                <AppIcon :name="copied ? 'check' : 'share'" :size="17" />
                {{ copied ? ui.t('center.copied') : ui.t('center.share') }}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <!-- ========== Chap ustun ========== -->
        <div class="space-y-6">
          <!-- Haqida -->
          <section class="ftw-card ftw-rise ftw-delay-2 rounded-2xl p-6">
            <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.about') }}</h2>
            <p class="mt-3 whitespace-pre-line text-sm leading-relaxed opacity-70">
              {{ center.description || ui.t('center.noDescription') }}
            </p>
          </section>

          <!-- Kurslar -->
          <section class="ftw-card ftw-rise ftw-delay-3 rounded-2xl p-6">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.courses') }}</h2>
              <span v-if="courses.length" class="badge badge-ghost badge-sm">
                {{ courses.length }}
              </span>
            </div>

            <div v-if="catalog.loadingCourses && !courses.length" class="mt-4 space-y-3">
              <div v-for="i in 3" :key="i" class="ftw-skeleton h-20 rounded-xl" />
            </div>

            <div v-else-if="courses.length" class="mt-4 space-y-3">
              <article
                v-for="(course, index) in courses"
                :key="course.id"
                class="ftw-rise group rounded-xl border border-base-content/8 bg-base-content/2 p-4 transition-colors hover:border-primary/30"
                :style="{ animationDelay: `${Math.min(index, 6) * 50}ms` }">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="min-w-0">
                    <h3 class="text-sm font-extrabold">{{ course.name }}</h3>
                    <div
                      class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs opacity-60">
                      <span v-if="course.level" class="inline-flex items-center gap-1.5">
                        <AppIcon name="trending" :size="13" />
                        {{ course.level }}
                      </span>
                      <span v-if="course.duration" class="inline-flex items-center gap-1.5">
                        <AppIcon name="clock" :size="13" />
                        {{ course.duration }}
                      </span>
                      <span v-if="course.group_size" class="inline-flex items-center gap-1.5">
                        <AppIcon name="users" :size="13" />
                        {{ course.group_size }}
                      </span>
                      <span v-if="course.schedule" class="inline-flex items-center gap-1.5">
                        <AppIcon name="calendar" :size="13" />
                        {{ course.schedule }}
                      </span>
                    </div>
                  </div>

                  <div class="text-right">
                    <p v-if="course.price" class="text-sm font-black">
                      {{ formatPrice(course.price) }}
                      <span class="text-[10px] font-semibold opacity-50">
                        {{ ui.t('common.soum') }}/{{ ui.t('common.month') }}
                      </span>
                    </p>
                    <button
                      type="button"
                      class="btn btn-primary btn-xs ftw-press mt-2 rounded-lg"
                      @click="openApply(course.id)">
                      {{ ui.t('center.applyShort') }}
                    </button>
                  </div>
                </div>
              </article>
            </div>

            <p v-else class="mt-4 text-sm opacity-55">{{ ui.t('center.coursesEmpty') }}</p>
          </section>

          <!-- O'xshash markazlar -->
          <section v-if="similar.length" class="ftw-rise ftw-delay-4">
            <h2 class="mb-3 text-base font-extrabold tracking-tight">{{ ui.t('center.similar') }}</h2>
            <div class="grid gap-4 sm:grid-cols-2">
              <CenterCard v-for="item in similar" :key="item.id" :center="item" compact />
            </div>
          </section>
        </div>

        <!-- ========== O'ng ustun ========== -->
        <aside class="lg:sticky lg:top-24 lg:self-start">
          <div class="ftw-card ftw-rise ftw-delay-2 rounded-2xl p-6">
            <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.contact') }}</h2>

            <dl class="mt-4 space-y-4 text-sm">
              <div v-if="center.address" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="mapPin" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.address') }}
                  </dt>
                  <dd class="mt-0.5 font-semibold leading-snug">{{ center.address }}</dd>
                </div>
              </div>

              <div v-if="center.phone" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="phone" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.phone') }}
                  </dt>
                  <dd class="mt-0.5">
                    <a :href="`tel:${center.phone}`" class="font-semibold hover:text-primary">
                      {{ center.phone }}
                    </a>
                  </dd>
                </div>
              </div>

              <div v-if="center.website" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="external" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.website') }}
                  </dt>
                  <dd class="mt-0.5 truncate">
                    <a
                      :href="center.website"
                      target="_blank"
                      rel="noopener"
                      class="font-semibold hover:text-primary">
                      {{ center.website }}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            <button
              type="button"
              class="btn btn-primary ftw-press mt-6 w-full rounded-xl"
              @click="openApply()">
              <AppIcon name="send" :size="17" />
              {{ ui.t('center.apply') }}
            </button>

            <p
              v-if="applied"
              class="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-info">
              <AppIcon name="checkCircle" :size="14" />
              {{ ui.t('apply.already') }}
            </p>
          </div>
        </aside>
      </div>

      <ApplyModal
        :open="applyOpen"
        :center="center"
        :courses="courses"
        :preset-course-id="presetCourseId"
        @close="applyOpen = false" />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useCatalogStore, CATEGORIES } from '../stores/catalog'
import { formatPrice } from '../utils/format'
import AppIcon from '../components/AppIcon.vue'
import CenterCard from '../components/CenterCard.vue'
import SkeletonCard from '../components/ui/SkeletonCard.vue'

const ui = useUiStore()
const catalog = useCatalogStore()
const route = useRoute()
const router = useRouter()

const query = ref(route.query.q ?? '')
const category = ref(route.query.category ?? '')
const district = ref(route.query.district ?? '')
const maxPrice = ref(Number(route.query.price) || 0)
const verifiedOnly = ref(route.query.verified === '1')
const sort = ref(route.query.sort ?? 'rating')
const showFilters = ref(false)

const SORTS = [
  { key: 'rating', labelKey: 'explore.sortRating' },
  { key: 'price-asc', labelKey: 'explore.sortPriceAsc' },
  { key: 'price-desc', labelKey: 'explore.sortPriceDesc' },
  { key: 'newest', labelKey: 'explore.sortNewest' },
]

// Filtr uchun narx chegarasi — bazadagi eng qimmat markazdan olinadi
const priceCeiling = computed(() => {
  const values = catalog.centers.map((c) => c.price_from ?? 0).filter(Boolean)
  if (!values.length) return 3000000
  return Math.ceil(Math.max(...values) / 100000) * 100000
})

const activeFilterCount = computed(() => {
  let n = 0
  if (category.value) n += 1
  if (district.value) n += 1
  if (maxPrice.value) n += 1
  if (verifiedOnly.value) n += 1
  return n
})

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  let list = catalog.centers.filter((center) => {
    if (verifiedOnly.value && !center.is_verified) return false
    if (category.value && center.category !== category.value) return false
    if (district.value && center.district !== district.value) return false
    if (maxPrice.value && (center.price_from ?? 0) > maxPrice.value) return false
    if (q) {
      const haystack = [center.name, center.description, center.district, center.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      const categoryText = center.category ? ui.t(`categories.${center.category}`).toLowerCase() : ''
      if (!haystack.includes(q) && !categoryText.includes(q)) return false
    }
    return true
  })

  list = [...list]
  if (sort.value === 'price-asc') {
    list.sort((a, b) => (a.price_from ?? Infinity) - (b.price_from ?? Infinity))
  } else if (sort.value === 'price-desc') {
    list.sort((a, b) => (b.price_from ?? 0) - (a.price_from ?? 0))
  } else if (sort.value === 'newest') {
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } else {
    list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  }
  return list
})

function resetFilters() {
  query.value = ''
  category.value = ''
  district.value = ''
  maxPrice.value = 0
  verifiedOnly.value = false
  sort.value = 'rating'
}

// Filtrlarni URL ga yozamiz — havolani ulashish mumkin bo'lsin
watch(
  [query, category, district, maxPrice, verifiedOnly, sort],
  () => {
    const q = {}
    if (query.value.trim()) q.q = query.value.trim()
    if (category.value) q.category = category.value
    if (district.value) q.district = district.value
    if (maxPrice.value) q.price = String(maxPrice.value)
    if (verifiedOnly.value) q.verified = '1'
    if (sort.value !== 'rating') q.sort = sort.value
    router.replace({ name: 'explore', query: q })
  },
)

// Boshqa sahifadan yo'nalish bosib kelinsa filtrni yangilaymiz
watch(
  () => route.query,
  (next) => {
    if (route.name !== 'explore') return
    if ((next.category ?? '') !== category.value) category.value = next.category ?? ''
    if ((next.q ?? '') !== query.value) query.value = next.q ?? ''
  },
)

onMounted(() => {
  catalog.loadCenters()
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <!-- Sarlavha -->
    <div class="ftw-rise">
      <h1 class="text-2xl font-black tracking-tight sm:text-4xl">{{ ui.t('explore.title') }}</h1>
      <p class="mt-1.5 text-sm opacity-60">{{ ui.t('explore.subtitle') }}</p>
    </div>

    <!-- Qidiruv qatori -->
    <div class="ftw-rise ftw-delay-1 mt-6 flex flex-col gap-2.5 sm:flex-row">
      <div class="relative flex-1">
        <AppIcon
          name="search"
          :size="18"
          class="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-45" />
        <input
          v-model="query"
          type="search"
          class="input input-bordered h-12 w-full rounded-xl pl-11"
          :placeholder="ui.t('explore.searchPlaceholder')" />
      </div>

      <select v-model="sort" class="select select-bordered h-12 rounded-xl sm:w-52">
        <option v-for="item in SORTS" :key="item.key" :value="item.key">
          {{ ui.t(item.labelKey) }}
        </option>
      </select>

      <button
        type="button"
        class="btn ftw-press h-12 rounded-xl lg:hidden"
        :class="activeFilterCount ? 'btn-primary' : 'btn-outline'"
        @click="showFilters = !showFilters">
        <AppIcon name="sliders" :size="17" />
        {{ ui.t('explore.filters') }}
        <span v-if="activeFilterCount" class="badge badge-sm">{{ activeFilterCount }}</span>
      </button>
    </div>

    <div class="mt-6 gap-6 lg:grid lg:grid-cols-[16rem_1fr]">
      <!-- ============ Filtrlar ============ -->
      <aside
        class="lg:sticky lg:top-24 lg:self-start"
        :class="showFilters ? 'block' : 'hidden lg:block'">
        <div class="ftw-card ftw-rise rounded-2xl p-5">
          <div class="flex items-center justify-between">
            <p class="text-sm font-bold">{{ ui.t('explore.filters') }}</p>
            <button
              v-if="activeFilterCount"
              type="button"
              class="text-xs font-semibold text-primary hover:underline"
              @click="resetFilters">
              {{ ui.t('common.reset') }}
            </button>
          </div>

          <!-- Yo'nalish -->
          <div class="mt-5">
            <p class="mb-2 text-xs font-bold uppercase tracking-wider opacity-50">
              {{ ui.t('explore.category') }}
            </p>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                class="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
                :class="category === '' ? 'bg-primary text-primary-content' : 'bg-base-content/6 hover:bg-base-content/12'"
                @click="category = ''">
                {{ ui.t('common.all') }}
              </button>
              <button
                v-for="cat in CATEGORIES"
                :key="cat.key"
                type="button"
                class="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
                :class="category === cat.key ? 'bg-primary text-primary-content' : 'bg-base-content/6 hover:bg-base-content/12'"
                @click="category = category === cat.key ? '' : cat.key">
                {{ ui.t(`categories.${cat.key}`) }}
              </button>
            </div>
          </div>

          <!-- Tuman -->
          <div class="mt-5">
            <p class="mb-2 text-xs font-bold uppercase tracking-wider opacity-50">
              {{ ui.t('explore.district') }}
            </p>
            <select v-model="district" class="select select-bordered select-sm w-full rounded-xl">
              <option value="">{{ ui.t('districts.all') }}</option>
              <option v-for="item in catalog.districtOptions" :key="item" :value="item">
                {{ item }}
              </option>
            </select>
          </div>

          <!-- Narx -->
          <div class="mt-5">
            <div class="mb-2 flex items-center justify-between">
              <p class="text-xs font-bold uppercase tracking-wider opacity-50">
                {{ ui.t('explore.priceMax') }}
              </p>
              <p class="text-xs font-bold text-primary">
                {{ maxPrice ? formatPrice(maxPrice) : ui.t('common.all') }}
              </p>
            </div>
            <input
              v-model.number="maxPrice"
              type="range"
              min="0"
              :max="priceCeiling"
              :step="Math.max(50000, Math.round(priceCeiling / 20))"
              class="range range-primary range-xs" />
          </div>

          <!-- Tasdiqlangan -->
          <label class="mt-5 flex cursor-pointer items-center gap-2.5">
            <input v-model="verifiedOnly" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
            <span class="text-sm font-semibold">{{ ui.t('explore.verifiedOnly') }}</span>
          </label>
        </div>
      </aside>

      <!-- ============ Natijalar ============ -->
      <div class="mt-6 lg:mt-0">
        <p v-if="!catalog.loadingCenters" class="mb-4 text-sm font-semibold opacity-55">
          <span class="text-base-content">{{ results.length }}</span> {{ ui.t('explore.found') }}
        </p>

        <div v-if="catalog.loadingCenters" class="grid gap-4 sm:grid-cols-2">
          <SkeletonCard v-for="i in 4" :key="i" />
        </div>

        <div v-else-if="results.length" class="grid gap-4 sm:grid-cols-2">
          <CenterCard
            v-for="(center, index) in results"
            :key="center.id"
            :center="center"
            class="ftw-rise"
            :style="{ animationDelay: `${Math.min(index, 8) * 50}ms` }" />
        </div>

        <div v-else class="ftw-card rounded-2xl px-6 py-16 text-center">
          <span
            class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-base-300/50 text-base-content/40">
            <AppIcon name="search" :size="26" />
          </span>
          <p class="mt-4 text-base font-bold">{{ ui.t('explore.emptyTitle') }}</p>
          <p class="mx-auto mt-1.5 max-w-md text-sm leading-relaxed opacity-60">
            {{ ui.t('explore.emptyText') }}
          </p>
          <button type="button" class="btn btn-primary btn-sm mt-5 rounded-xl" @click="resetFilters">
            {{ ui.t('explore.resetFilters') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

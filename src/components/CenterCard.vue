<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { formatPrice } from '../utils/format'
import AppIcon from './AppIcon.vue'
import RatingStars from './ui/RatingStars.vue'

const props = defineProps({
  center: { type: Object, required: true },
  compact: { type: Boolean, default: false },
})

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const router = useRouter()

const beating = ref(false)

const saved = computed(() => catalog.isFavorite(props.center.id))
const applied = computed(() => catalog.hasAppliedTo(props.center.id))

// Markaz nomining birinchi ikki harfi — logotip o'rniga
const initials = computed(() => {
  const name = (props.center.name ?? '').trim()
  if (!name) return '?'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
})

const categoryLabel = computed(() =>
  props.center.category ? ui.t(`categories.${props.center.category}`) : '',
)

const priceLabel = computed(() =>
  props.center.price_from ? `${formatPrice(props.center.price_from)} ${ui.t('common.soum')}` : null,
)

async function toggleSave() {
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: `/markaz/${props.center.id}` } })
    return
  }
  beating.value = true
  setTimeout(() => (beating.value = false), 450)
  try {
    await catalog.toggleFavorite(props.center.id)
  } catch {
    /* xatoni jimgina o'tkazamiz — holat allaqachon qaytarilgan */
  }
}
</script>

<template>
  <article class="ftw-card group relative flex flex-col rounded-2xl p-5">
    <!-- Saqlash tugmasi -->
    <button
      type="button"
      class="ftw-press absolute right-3.5 top-3.5 z-10 flex size-9 items-center justify-center rounded-xl transition-colors"
      :class="saved ? 'bg-primary/15 text-primary' : 'text-base-content/35 hover:bg-base-content/5 hover:text-base-content/70'"
      :aria-label="saved ? ui.t('center.unsave') : ui.t('center.save')"
      @click.prevent.stop="toggleSave">
      <AppIcon name="heart" :size="18" :filled="saved" :class="beating ? 'ftw-heart-beat' : ''" />
    </button>

    <RouterLink :to="`/markaz/${center.id}`" class="flex flex-1 flex-col">
      <div class="flex items-start gap-3 pr-10">
        <span
          class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-sm font-black text-primary transition-transform duration-300 group-hover:scale-105">
          {{ initials }}
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="truncate text-base font-extrabold leading-snug tracking-tight">
            {{ center.name }}
          </h3>
          <div class="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs opacity-60">
            <span v-if="center.district" class="inline-flex items-center gap-1">
              <AppIcon name="mapPin" :size="12" />
              {{ center.district }}
            </span>
            <span v-if="categoryLabel" class="inline-flex items-center gap-1">
              <AppIcon name="book" :size="12" />
              {{ categoryLabel }}
            </span>
          </div>
        </div>
      </div>

      <p
        v-if="!compact"
        class="mt-3.5 line-clamp-2 text-sm leading-relaxed opacity-65">
        {{ center.description || ui.t('center.noDescription') }}
      </p>

      <div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <div class="flex flex-wrap items-center gap-2">
          <RatingStars :value="center.rating" />
          <span
            v-if="center.is_verified"
            class="inline-flex items-center gap-1 rounded-lg bg-success/12 px-2 py-1 text-[10px] font-bold text-success">
            <AppIcon name="shield" :size="11" />
            {{ ui.t('center.verified') }}
          </span>
          <span
            v-if="applied"
            class="inline-flex items-center gap-1 rounded-lg bg-info/12 px-2 py-1 text-[10px] font-bold text-info">
            <AppIcon name="check" :size="11" :stroke="3" />
            {{ ui.t('applications.statusNew') }}
          </span>
        </div>

        <p v-if="priceLabel" class="text-right text-sm font-black">
          <span class="mr-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">
            {{ ui.t('common.from') }}
          </span>
          {{ priceLabel }}
        </p>
      </div>
    </RouterLink>
  </article>
</template>

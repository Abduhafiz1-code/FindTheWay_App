<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useCatalogStore, APPLICATION_STATUSES, STATUS_META } from '../stores/catalog'
import { formatDateTime } from '../utils/format'
import AppIcon from '../components/AppIcon.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import RatingStars from '../components/ui/RatingStars.vue'

const ui = useUiStore()
const catalog = useCatalogStore()

const filter = ref('all')
const busyId = ref('')

const counts = computed(() => {
  const map = { all: catalog.applications.length }
  for (const status of APPLICATION_STATUSES) {
    map[status] = catalog.applications.filter((a) => a.status === status).length
  }
  return map
})

const visible = computed(() =>
  filter.value === 'all'
    ? catalog.applications
    : catalog.applications.filter((a) => a.status === filter.value),
)

function meta(status) {
  return STATUS_META[status] ?? STATUS_META.new
}

async function cancel(application) {
  if (!window.confirm(ui.t('applications.cancelConfirm'))) return
  busyId.value = application.id
  try {
    await catalog.cancelApplication(application.id)
  } catch {
    /* xato bo'lsa ro'yxat o'zgarmaydi */
  } finally {
    busyId.value = ''
  }
}

onMounted(() => {
  catalog.loadApplications()
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="ftw-rise">
      <h1 class="text-2xl font-black tracking-tight sm:text-4xl">
        {{ ui.t('applications.title') }}
      </h1>
      <p class="mt-1.5 text-sm opacity-60">{{ ui.t('applications.subtitle') }}</p>
    </div>

    <!-- Holat bo'yicha filtr -->
    <div
      v-if="catalog.applications.length"
      class="ftw-rise ftw-delay-1 mt-6 flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        class="ftw-press shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors"
        :class="filter === 'all' ? 'bg-primary text-primary-content' : 'bg-base-content/6 hover:bg-base-content/12'"
        @click="filter = 'all'">
        {{ ui.t('applications.filterAll') }}
        <span class="ml-1 opacity-60">{{ counts.all }}</span>
      </button>
      <button
        v-for="status in APPLICATION_STATUSES"
        :key="status"
        v-show="counts[status]"
        type="button"
        class="ftw-press shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors"
        :class="filter === status ? 'bg-primary text-primary-content' : 'bg-base-content/6 hover:bg-base-content/12'"
        @click="filter = status">
        {{ ui.t(meta(status).labelKey) }}
        <span class="ml-1 opacity-60">{{ counts[status] }}</span>
      </button>
    </div>

    <!-- Yuklanmoqda -->
    <div v-if="catalog.loadingApplications && !catalog.applications.length" class="mt-6 space-y-4">
      <div v-for="i in 3" :key="i" class="ftw-skeleton h-32 rounded-2xl" />
    </div>

    <!-- Ro'yxat -->
    <div v-else-if="visible.length" class="mt-6 space-y-4">
      <article
        v-for="(application, index) in visible"
        :key="application.id"
        class="ftw-card ftw-rise relative overflow-hidden rounded-2xl p-5"
        :style="{ animationDelay: `${Math.min(index, 8) * 50}ms` }">
        <!-- Chapdagi holat chizig'i -->
        <span class="absolute inset-y-0 left-0 w-1" :class="meta(application.status).dot" />

        <div class="flex flex-wrap items-start justify-between gap-3 pl-2">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-extrabold tracking-tight">
                {{ application.centers?.name ?? '—' }}
              </h2>
              <span
                v-if="application.centers?.is_verified"
                class="inline-flex items-center gap-1 rounded-lg bg-success/12 px-1.5 py-0.5 text-[10px] font-bold text-success">
                <AppIcon name="shield" :size="10" />
                {{ ui.t('center.verified') }}
              </span>
            </div>

            <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-60">
              <span v-if="application.centers?.district" class="inline-flex items-center gap-1">
                <AppIcon name="mapPin" :size="12" />
                {{ application.centers.district }}
              </span>
              <span v-if="application.course_name" class="inline-flex items-center gap-1">
                <AppIcon name="book" :size="12" />
                {{ application.course_name }}
              </span>
              <span class="inline-flex items-center gap-1">
                <AppIcon name="clock" :size="12" />
                {{ ui.t('applications.sent') }}:
                {{ formatDateTime(application.created_at, ui.locale) }}
              </span>
            </div>
          </div>

          <span
            class="badge gap-1.5 rounded-lg py-3 text-[11px] font-bold"
            :class="meta(application.status).badge">
            <AppIcon :name="meta(application.status).icon" :size="12" />
            {{ ui.t(meta(application.status).labelKey) }}
          </span>
        </div>

        <p class="mt-3 pl-2 text-xs font-semibold opacity-55">
          {{ ui.t(meta(application.status).hintKey) }}
        </p>

        <p
          v-if="application.message"
          class="mt-3 ml-2 rounded-xl bg-base-content/4 px-3.5 py-2.5 text-sm leading-relaxed opacity-70">
          {{ application.message }}
        </p>

        <div class="mt-4 flex flex-wrap items-center gap-2 pl-2">
          <RatingStars
            v-if="application.centers?.rating"
            :value="application.centers.rating"
            :size="13" />
          <span class="flex-1" />
          <RouterLink
            v-if="application.center_id"
            :to="`/markaz/${application.center_id}`"
            class="btn btn-ghost btn-xs rounded-lg">
            <AppIcon name="external" :size="13" />
            {{ ui.t('applications.openCenter') }}
          </RouterLink>
          <button
            v-if="application.status === 'new' || application.status === 'seen'"
            type="button"
            class="btn btn-ghost btn-xs rounded-lg text-error"
            :disabled="busyId === application.id"
            @click="cancel(application)">
            <span v-if="busyId === application.id" class="loading loading-spinner loading-xs" />
            <AppIcon v-else name="trash" :size="13" />
            {{ ui.t('applications.cancel') }}
          </button>
        </div>
      </article>
    </div>

    <!-- Bo'sh -->
    <div v-else class="ftw-card ftw-rise mt-6 rounded-2xl">
      <EmptyState
        icon="inbox"
        :title="ui.t('applications.emptyTitle')"
        :text="ui.t('applications.emptyText')">
        <RouterLink to="/markazlar" class="btn btn-primary btn-sm rounded-xl">
          <AppIcon name="search" :size="15" />
          {{ ui.t('applications.emptyCta') }}
        </RouterLink>
      </EmptyState>
    </div>
  </div>
</template>

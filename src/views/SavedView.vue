<script setup>
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import AppIcon from '../components/AppIcon.vue'
import CenterCard from '../components/CenterCard.vue'
import SkeletonCard from '../components/ui/SkeletonCard.vue'
import EmptyState from '../components/ui/EmptyState.vue'

const ui = useUiStore()
const catalog = useCatalogStore()

onMounted(() => {
  catalog.loadCenters()
  catalog.loadFavorites()
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="ftw-rise">
      <h1 class="text-2xl font-black tracking-tight sm:text-4xl">{{ ui.t('saved.title') }}</h1>
      <p class="mt-1.5 text-sm opacity-60">{{ ui.t('saved.subtitle') }}</p>
    </div>

    <div
      v-if="catalog.loadingCenters || catalog.loadingFavorites"
      class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <SkeletonCard v-for="i in 3" :key="i" />
    </div>

    <div
      v-else-if="catalog.savedCenters.length"
      class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <CenterCard
        v-for="(center, index) in catalog.savedCenters"
        :key="center.id"
        :center="center"
        class="ftw-rise"
        :style="{ animationDelay: `${Math.min(index, 8) * 50}ms` }" />
    </div>

    <div v-else class="ftw-card ftw-rise mt-6 rounded-2xl">
      <EmptyState
        icon="heart"
        :title="ui.t('saved.emptyTitle')"
        :text="ui.t('saved.emptyText')">
        <RouterLink to="/markazlar" class="btn btn-primary btn-sm rounded-xl">
          <AppIcon name="search" :size="15" />
          {{ ui.t('saved.emptyCta') }}
        </RouterLink>
      </EmptyState>
    </div>
  </div>
</template>

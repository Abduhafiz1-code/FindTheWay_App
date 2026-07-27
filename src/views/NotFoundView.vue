<script setup>
import { RouterLink } from 'vue-router'
import { useUiStore } from '../stores/ui'
import AppIcon from '../components/AppIcon.vue'

const ui = useUiStore()
</script>

<template>
  <div class="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
    <div class="ftw-glow pointer-events-none absolute inset-x-0 top-10 h-64 opacity-70" />

    <p class="ftw-rise relative text-7xl font-black tracking-tighter text-primary sm:text-9xl">404</p>
    <h1 class="ftw-rise ftw-delay-1 relative mt-4 text-2xl font-black tracking-tight sm:text-3xl">
      {{ ui.t('notFound.title') }}
    </h1>
    <p class="ftw-rise ftw-delay-2 relative mt-2.5 max-w-md text-sm leading-relaxed opacity-60">
      {{ ui.t('notFound.text') }}
    </p>

    <div class="ftw-rise ftw-delay-3 relative mt-7 flex flex-wrap justify-center gap-2.5">
      <RouterLink to="/" class="btn btn-primary ftw-press rounded-xl">
        <AppIcon name="home" :size="17" />
        {{ ui.t('notFound.cta') }}
      </RouterLink>
      <RouterLink to="/markazlar" class="btn btn-ghost ftw-press rounded-xl">
        <AppIcon name="search" :size="17" />
        {{ ui.t('nav.explore') }}
      </RouterLink>
    </div>
  </div>
</template>

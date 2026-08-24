<script setup>
import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "./stores/auth";
import { useCatalogStore } from "./stores/catalog";
import { goToBiznes, readPendingRole, clearPendingRole } from "./config";
import MainLayout from "./layouts/MainLayout.vue";
import AuthLayout from "./layouts/AuthLayout.vue";

const route = useRoute();
const auth = useAuthStore();
const catalog = useCatalogStore();

const isMain = computed(() => route.meta?.layout === "main");

// Foydalanuvchi kirgach arizalar va saqlanganlarni yuklaymiz
watch(
  () => auth.user?.id,
  (id, previous) => {
    if (id && id !== previous) {
      catalog.bootstrapUser();

      // Google orqali "markaz egasi" sifatida kirgan bo'lsa —
      // uni Biznes paneliga qaytaramiz.
      const pending = readPendingRole();
      if (pending === "owner" && auth.isOwner) {
        clearPendingRole();
        goToBiznes();
        return;
      }
      if (pending) clearPendingRole();
    }
    if (!id) catalog.resetUser();
  },
  { immediate: true },
);

// Markazlar ro'yxati hamma sahifada kerak — bir marta yuklaymiz
catalog.loadCenters();
</script>

<template>
  <component :is="isMain ? MainLayout : AuthLayout">
    <RouterView v-slot="{ Component }">
      <Transition
        mode="out-in"
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 translate-y-2"
        leave-active-class="transition-all duration-150 ease-in"
        leave-to-class="opacity-0">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </component>
</template>

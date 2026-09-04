import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";

const routes = [
  {
    path: "/",
    name: "home",
    component: () => import("../views/HomeView.vue"),
    meta: { layout: "main", title: "FindTheWay — o'quv markazingizni toping" },
  },
  {
    path: "/markazlar",
    name: "explore",
    component: () => import("../views/ExploreView.vue"),
    meta: { layout: "main", title: "O'quv markazlar · FindTheWay" },
  },
  {
    path: "/markaz/:id",
    name: "center",
    component: () => import("../views/CenterView.vue"),
    meta: { layout: "main", title: "Markaz · FindTheWay" },
  },
  {
    path: "/arizalarim",
    name: "applications",
    component: () => import("../views/ApplicationsView.vue"),
    meta: {
      layout: "main",
      requiresAuth: true,
      title: "Arizalarim · FindTheWay",
    },
  },
  {
    path: "/so-rovlar",
    name: "needs",
    component: () => import("../views/NeedsView.vue"),
    meta: {
      layout: "main",
      requiresAuth: true,
      title: "So'rovlar · FindTheWay",
    },
  },
  {
    path: "/yordam",
    name: "support",
    component: () => import("../views/SupportView.vue"),
    meta: {
      layout: "main",
      requiresAuth: true,
      title: "Yordam · FindTheWay",
    },
  },
  {
    path: "/saqlanganlar",
    name: "saved",
    component: () => import("../views/SavedView.vue"),
    meta: {
      layout: "main",
      requiresAuth: true,
      title: "Saqlanganlar · FindTheWay",
    },
  },
  {
    path: "/profil",
    name: "profile",
    component: () => import("../views/ProfileView.vue"),
    meta: { layout: "main", requiresAuth: true, title: "Profil · FindTheWay" },
  },
  {
    path: "/login",
    name: "login",
    component: () => import("../views/LoginView.vue"),
    meta: { layout: "auth", guest: true, title: "Kirish · FindTheWay" },
  },
  {
    path: "/register",
    name: "register",
    component: () => import("../views/RegisterView.vue"),
    meta: {
      layout: "auth",
      guest: true,
      title: "Ro'yxatdan o'tish · FindTheWay",
    },
  },
  {
    path: "/auth-bridge",
    name: "auth-bridge",
    component: () => import("../views/AuthBridgeView.vue"),
    meta: { layout: "blank", title: "Sessiya · FindTheWay" },
  },
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: () => import("../views/NotFoundView.vue"),
    meta: { layout: "main", title: "404 · FindTheWay" },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: "smooth", top: 80 };
    if (to.path === from.path) return false;
    return { top: 0, behavior: "smooth" };
  },
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.waitUntilReady();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  if (to.meta.guest && auth.isAuthenticated) {
    return { name: "home" };
  }

  return true;
});

router.afterEach((to) => {
  if (to.meta?.title) document.title = to.meta.title;
});

export default router;

import { ref, computed } from "vue";
import { defineStore } from "pinia";
import { supabase } from "../supabase";
import { useAuthStore } from "./auth";
import {
  usePlanStore,
  FREE_APPLICATION_LIMIT,
  FREE_SAVED_LIMIT,
} from "./plan";

// Yo'nalishlar — `centers.category` ustunidagi qiymatlar bilan bir xil
export const CATEGORIES = [
  { key: "language", icon: "globe", tone: "primary" },
  { key: "it", icon: "columns", tone: "accent" },
  { key: "math", icon: "target", tone: "secondary" },
  { key: "exam", icon: "cap", tone: "info" },
  { key: "design", icon: "palette", tone: "primary" },
  { key: "business", icon: "trending", tone: "success" },
  { key: "music", icon: "sparkles", tone: "accent" },
  { key: "sport", icon: "award", tone: "secondary" },
];

// Toshkent tumanlari — markaz qo'shganda shu ro'yxatdan tanlanadi
export const DISTRICTS = [
  "Bektemir",
  "Chilonzor",
  "Mirobod",
  "Mirzo Ulug‘bek",
  "Olmazor",
  "Sergeli",
  "Shayxontohur",
  "Uchtepa",
  "Yakkasaroy",
  "Yashnobod",
  "Yunusobod",
];

export const APPLICATION_STATUSES = [
  "new",
  "seen",
  "contacted",
  "accepted",
  "rejected",
];

export const STATUS_META = {
  new: {
    labelKey: "applications.statusNew",
    hintKey: "applications.statusNewHint",
    badge: "badge-primary",
    dot: "bg-primary",
    icon: "send",
  },
  seen: {
    labelKey: "applications.statusSeen",
    hintKey: "applications.statusSeenHint",
    badge: "badge-ghost",
    dot: "bg-base-content/40",
    icon: "eyeSolid",
  },
  contacted: {
    labelKey: "applications.statusContacted",
    hintKey: "applications.statusContactedHint",
    badge: "badge-info",
    dot: "bg-info",
    icon: "phone",
  },
  accepted: {
    labelKey: "applications.statusAccepted",
    hintKey: "applications.statusAcceptedHint",
    badge: "badge-success",
    dot: "bg-success",
    icon: "checkCircle",
  },
  rejected: {
    labelKey: "applications.statusRejected",
    hintKey: "applications.statusRejectedHint",
    badge: "badge-error",
    dot: "bg-error",
    icon: "xCircle",
  },
};

const CENTER_FIELDS =
  "id, name, description, district, address, phone, website, category, price_from, rating, is_verified, created_at, subscription_status, trial_ends_at, paid_until";

function subscriptionIsAvailable(center) {
  if (!center) return false;
  if (center.subscription_status === "active") {
    return center.paid_until && new Date(center.paid_until) > new Date();
  }
  return (
    center.subscription_status === "trial" &&
    center.trial_ends_at &&
    new Date(center.trial_ends_at) > new Date()
  );
}
export const useCatalogStore = defineStore("catalog", () => {
  const centers = ref([]);
  const centersLoaded = ref(false);
  const loadingCenters = ref(false);

  const coursesByCenter = ref({});
  const loadingCourses = ref(false);

  const applications = ref([]);
  const loadingApplications = ref(false);

  const favoriteIds = ref([]);
  const loadingFavorites = ref(false);

  const lastError = ref("");

  const verifiedCenters = computed(() =>
    centers.value.filter((c) => c.is_verified),
  );

  const featuredCenters = computed(() =>
    [...centers.value]
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 6),
  );

  const savedCenters = computed(() =>
    centers.value.filter((c) => favoriteIds.value.includes(c.id)),
  );

  const acceptedCount = computed(
    () => applications.value.filter((a) => a.status === "accepted").length,
  );

  // Har bir yo'nalishdagi markazlar soni
  const categoryCounts = computed(() => {
    const map = {};
    for (const center of centers.value) {
      if (!center.category) continue;
      map[center.category] = (map[center.category] ?? 0) + 1;
    }
    return map;
  });

  const districtOptions = computed(() => {
    const used = new Set(centers.value.map((c) => c.district).filter(Boolean));
    // Bazadagi tumanlar birinchi, qolganlari standart ro'yxatdan
    return [...new Set([...used, ...DISTRICTS])];
  });

  function centerById(id) {
    return centers.value.find((c) => c.id === id) ?? null;
  }

  async function loadCenters(force = false) {
    if (centersLoaded.value && !force) return centers.value;
    loadingCenters.value = true;
    lastError.value = "";
    try {
      const { data, error } = await supabase
        .from("centers")
        .select(CENTER_FIELDS)
        .order("rating", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      centers.value = (data ?? []).filter((center) =>
        subscriptionIsAvailable(center),
      );
      centersLoaded.value = true;
      return centers.value;
    } catch (error) {
      lastError.value = error?.message ?? String(error);
      console.warn(
        "[FindTheWay] Markazlarni yuklab bo'lmadi:",
        lastError.value,
      );
      return [];
    } finally {
      loadingCenters.value = false;
    }
  }

  /** Bitta markazni id bo'yicha olib keladi (to'g'ridan-to'g'ri havola uchun). */
  async function fetchCenter(id) {
    const cached = centerById(id);
    if (cached) return cached;
    const { data, error } = await supabase
      .from("centers")
      .select(CENTER_FIELDS)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      lastError.value = error.message;
      return null;
    }
    const available = data && subscriptionIsAvailable(data) ? data : null;
    if (available && !centerById(available.id))
      centers.value = [...centers.value, available];
    return available;
  }

  async function loadCourses(centerId) {
    if (!centerId) return [];
    if (coursesByCenter.value[centerId]) return coursesByCenter.value[centerId];
    loadingCourses.value = true;
    try {
      const { data, error } = await supabase
        .from("courses")
        .select(
          "id, center_id, name, level, price, duration, group_size, schedule, is_active",
        )
        .eq("center_id", centerId)
        .eq("is_active", true)
        .order("price", { ascending: true });
      if (error) throw error;
      coursesByCenter.value = {
        ...coursesByCenter.value,
        [centerId]: data ?? [],
      };
      return data ?? [];
    } catch (error) {
      lastError.value = error?.message ?? String(error);
      coursesByCenter.value = { ...coursesByCenter.value, [centerId]: [] };
      return [];
    } finally {
      loadingCourses.value = false;
    }
  }

  async function loadApplications() {
    const auth = useAuthStore();
    if (!auth.user) {
      applications.value = [];
      return [];
    }
    loadingApplications.value = true;
    try {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "id, center_id, course_id, course_name, student_name, student_phone, student_email, message, status, created_at, updated_at, centers ( id, name, district, rating, is_verified )",
        )
        .eq("student_id", auth.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      applications.value = data ?? [];
      return applications.value;
    } catch (error) {
      lastError.value = error?.message ?? String(error);
      console.warn("[FindTheWay] Arizalarni yuklab bo'lmadi:", lastError.value);
      return [];
    } finally {
      loadingApplications.value = false;
    }
  }

  function hasAppliedTo(centerId) {
    return applications.value.some((a) => a.center_id === centerId);
  }

  async function sendApplication(payload) {
    const auth = useAuthStore();
    if (!auth.user) throw new Error("Avval tizimga kiring.");

    // Bepul tarifda faol arizalar limiti (3 ta), Pro da cheksiz
    const plan = usePlanStore();
    await plan.ensure();
    const activeCount = applications.value.filter((a) =>
      ["new", "seen", "contacted"].includes(a.status),
    ).length;
    if (!plan.isPro && activeCount >= FREE_APPLICATION_LIMIT) {
      throw new Error(
        "Bepul tarifda bir vaqtda 3 tadan ko'p faol ariza bo'lishi mumkin emas. " +
          "Pro rejaga o'ting (30 000 so'm/oy) — Profil sahifasidagi 'O'quvchi rejasi'.",
      );
    }

    const row = {
      center_id: payload.centerId,
      course_id: payload.courseId || null,
      course_name: payload.courseName || null,
      student_id: auth.user.id,
      student_name: payload.name,
      student_phone: payload.phone || null,
      student_email: payload.email || auth.user.email || null,
      message: payload.message || null,
      status: "new",
      student_is_pro: plan.isPro,
    };

    const { data, error } = await supabase
      .from("applications")
      .insert(row)
      .select(
        "id, center_id, course_id, course_name, student_name, student_phone, student_email, message, status, created_at, updated_at, centers ( id, name, district, rating, is_verified )",
      )
      .single();
    if (error) throw error;
    applications.value = [data, ...applications.value];
    return data;
  }

  async function cancelApplication(id) {
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) throw error;
    applications.value = applications.value.filter((a) => a.id !== id);
  }

  async function loadFavorites() {
    const auth = useAuthStore();
    if (!auth.user) {
      favoriteIds.value = [];
      return [];
    }
    loadingFavorites.value = true;
    try {
      const { data, error } = await supabase
        .from("favorites")
        .select("center_id")
        .eq("student_id", auth.user.id);
      if (error) throw error;
      favoriteIds.value = (data ?? []).map((r) => r.center_id);
      return favoriteIds.value;
    } catch (error) {
      lastError.value = error?.message ?? String(error);
      return [];
    } finally {
      loadingFavorites.value = false;
    }
  }

  function isFavorite(centerId) {
    return favoriteIds.value.includes(centerId);
  }

  async function toggleFavorite(centerId) {
    const auth = useAuthStore();
    if (!auth.user) throw new Error("guest");

    const already = isFavorite(centerId);
    if (!already) {
      // Bepul tarifda saqlanganlar limiti (10 ta), Pro da cheksiz
      const plan = usePlanStore();
      await plan.ensure();
      if (!plan.isPro && favoriteIds.value.length >= FREE_SAVED_LIMIT) {
        throw new Error(
          `Saqlanganlar chegarasi — ${FREE_SAVED_LIMIT} ta. Pro rejada cheksiz ` +
            "(30 000 so'm/oy) — Profil sahifasidagi 'O'quvchi rejasi'.",
        );
      }
    }
    // Avval ekranda o'zgartiramiz — bosish darhol sezilsin
    favoriteIds.value = already
      ? favoriteIds.value.filter((id) => id !== centerId)
      : [...favoriteIds.value, centerId];

    try {
      if (already) {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("student_id", auth.user.id)
          .eq("center_id", centerId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("favorites")
          .insert({ student_id: auth.user.id, center_id: centerId });
        if (error) throw error;
      }
    } catch (error) {
      // Xato bo'lsa holatni orqaga qaytaramiz
      favoriteIds.value = already
        ? [...favoriteIds.value, centerId]
        : favoriteIds.value.filter((id) => id !== centerId);
      lastError.value = error?.message ?? String(error);
      throw error;
    }
  }

  /** Foydalanuvchi kirgach shaxsiy ma'lumotlarni yuklaymiz. */
  async function bootstrapUser() {
    await Promise.all([loadApplications(), loadFavorites()]);
  }

  function resetUser() {
    applications.value = [];
    favoriteIds.value = [];
  }

  return {
    centers,
    centersLoaded,
    loadingCenters,
    coursesByCenter,
    loadingCourses,
    applications,
    loadingApplications,
    favoriteIds,
    loadingFavorites,
    lastError,
    verifiedCenters,
    featuredCenters,
    savedCenters,
    acceptedCount,
    categoryCounts,
    districtOptions,
    centerById,
    loadCenters,
    fetchCenter,
    loadCourses,
    loadApplications,
    hasAppliedTo,
    sendApplication,
    cancelApplication,
    loadFavorites,
    isFavorite,
    toggleFavorite,
    bootstrapUser,
    resetUser,
  };
});

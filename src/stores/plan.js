import { ref, computed } from "vue";
import { defineStore } from "pinia";
import { supabase } from "../supabase";
import { useAuthStore } from "./auth";

export const FREE_APPLICATION_LIMIT = 3;
export const FREE_SAVED_LIMIT = 10;

/**
 * O'quvchi rejasi: Free yoki Pro (30 000 so'm/oy).
 * Pro: cheksiz arizalar, cheksiz saqlanganlar, PRO belgisi.
 */
export const usePlanStore = defineStore("plan", () => {
  const plan = ref(null);
  const loading = ref(false);
  const uploading = ref(false);
  const lastError = ref("");

  const isPro = computed(
    () =>
      plan.value?.tier === "pro" &&
      (!plan.value?.paid_until || new Date(plan.value.paid_until) > new Date()),
  );
  const isPending = computed(() => plan.value?.status === "pending");
  const isFree = computed(() => !isPro.value && !isPending.value);

  async function ensure() {
    const auth = useAuthStore();
    if (!auth.user) {
      plan.value = null;
      return null;
    }
    const { data, error } = await supabase
      .from("student_plans")
      .upsert({ student_id: auth.user.id }, { onConflict: "student_id" })
      .select("*")
      .maybeSingle();
    if (error) {
      lastError.value = error.message;
      console.warn("[FindTheWay] Reja yuklanmadi:", error.message);
      return plan.value;
    }
    plan.value = data;
    return data;
  }

  async function uploadReceipt(file) {
    const auth = useAuthStore();
    if (!auth.user) throw new Error("Avval tizimga kiring.");
    if (!file?.type?.startsWith("image/"))
      throw new Error("Faqat rasm faylini yuklang");
    if (file.size > 5 * 1024 * 1024)
      throw new Error("Rasm hajmi 5 MB dan oshmasin");

    const row = await ensure();
    if (!row) throw new Error("Reja yaratib bo'lmadi");

    const path = `${auth.user.id}/${Date.now()}-student-pro-receipt${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const { error: uploadError } = await supabase.storage
      .from("subscription-receipts")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) throw uploadError;

    uploading.value = true;
    try {
      const { data, error } = await supabase
        .from("student_plans")
        .update({ status: "pending", receipt_url: path })
        .eq("student_id", auth.user.id)
        .select("*")
        .single();
      if (error) throw error;
      plan.value = data;
      return data;
    } finally {
      uploading.value = false;
    }
  }

  return {
    plan,
    loading,
    uploading,
    lastError,
    isPro,
    isPending,
    isFree,
    ensure,
    uploadReceipt,
  };
});

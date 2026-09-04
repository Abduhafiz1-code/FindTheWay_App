import { ref } from "vue";
import { defineStore } from "pinia";
import { supabase } from "../supabase";
import { useAuthStore } from "./auth";

/**
 * Markaz sahifasidagi "Savol-javob" — o'quvchi markazga savol
 * yozadi, markaz egasi javob beradi (realtime chat).
 */
export const useCenterChatStore = defineStore("centerChat", () => {
  const threads = ref([]);
  const activeThread = ref(null);
  const messages = ref([]);
  const loading = ref(false);
  const loadingMessages = ref(false);
  const sending = ref(false);
  const lastError = ref("");

  let listChannel = null;
  let msgChannel = null;

  function note(error, context) {
    if (!error) return;
    lastError.value = error.message || String(error);
    console.warn(`[FindTheWay] ${context}:`, lastError.value);
  }

  /** Shu markazga o'quvchining o'z savollari */
  async function loadThreads(centerId) {
    const auth = useAuthStore();
    if (!auth.user || !centerId) {
      threads.value = [];
      return [];
    }
    loading.value = true;
    const { data, error } = await supabase
      .from("requests")
      .select("*")
      .eq("student_id", auth.user.id)
      .eq("center_id", centerId)
      .order("updated_at", { ascending: false })
      .limit(50);
    loading.value = false;
    if (error) {
      note(error, "Savollarni yuklash");
      return [];
    }
    threads.value = data ?? [];
    return threads.value;
  }

  async function createQuestion(centerId, { title, message }) {
    const auth = useAuthStore();
    const titleText = String(title ?? "").trim();
    const messageText = String(message ?? "").trim();
    if (!auth.user) throw new Error("Avval tizimga kiring.");
    if (!titleText || !messageText) throw new Error("Savolni to'liq yozing.");

    const { data, error } = await supabase
      .from("requests")
      .insert({
        center_id: centerId,
        student_id: auth.user.id,
        student_name: auth.displayName || "O'quvchi",
        title: titleText,
        message: messageText,
        priority: "normal",
      })
      .select("*")
      .single();
    if (error) throw error;
    threads.value = [data, ...threads.value];
    return data;
  }

  async function openThread(thread) {
    unsubscribeMessages();
    activeThread.value = thread;
    messages.value = [];
    loadingMessages.value = true;
    const { data, error } = await supabase
      .from("request_messages")
      .select("*")
      .eq("request_id", thread.id)
      .order("created_at", { ascending: true });
    loadingMessages.value = false;
    if (error) {
      note(error, "Xabarlarni yuklash");
      return [];
    }
    messages.value = data ?? [];
    subscribeMessages(thread.id);
    return messages.value;
  }

  async function sendMessage(text) {
    const auth = useAuthStore();
    const thread = activeThread.value;
    const trimmed = String(text ?? "").trim();
    if (!thread || !trimmed) return null;

    sending.value = true;
    try {
      const { data, error } = await supabase
        .from("request_messages")
        .insert({
          request_id: thread.id,
          sender_id: auth.user.id,
          sender_name: auth.displayName || "O'quvchi",
          message: trimmed,
        })
        .select("*")
        .single();
      if (error) throw error;
      if (data && !messages.value.some((m) => m.id === data.id)) {
        messages.value = [...messages.value, data];
      }
      return data;
    } catch (error) {
      note(error, "Xabar yuborish");
      throw error;
    } finally {
      sending.value = false;
    }
  }

  // Holat o'zgarsa (markaz javob berganda) ro'yxat yangilanadi
  function subscribeList(studentId) {
    if (!studentId || listChannel) return;
    listChannel = supabase
      .channel("centerchat-list")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "requests",
          filter: `student_id=eq.${studentId}`,
        },
        (payload) => {
          if (!payload.new) return;
          const index = threads.value.findIndex((t) => t.id === payload.new.id);
          if (index !== -1) {
            threads.value[index] = payload.new;
            if (activeThread.value?.id === payload.new.id) {
              activeThread.value = payload.new;
            }
          }
        },
      )
      .subscribe();
  }

  function subscribeMessages(threadId) {
    if (!threadId || msgChannel) return;
    msgChannel = supabase
      .channel(`centerchat-${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "request_messages",
          filter: `request_id=eq.${threadId}`,
        },
        (payload) => {
          if (
            payload.new &&
            !messages.value.some((m) => m.id === payload.new.id)
          ) {
            messages.value = [...messages.value, payload.new];
          }
        },
      )
      .subscribe();
  }

  function unsubscribeAll() {
    if (listChannel) {
      supabase.removeChannel(listChannel);
      listChannel = null;
    }
    if (msgChannel) {
      supabase.removeChannel(msgChannel);
      msgChannel = null;
    }
  }

  async function init(centerId) {
    unsubscribeAll();
    activeThread.value = null;
    messages.value = [];
    const auth = useAuthStore();
    if (!auth.user || !centerId) return;
    await loadThreads(centerId);
    subscribeList(auth.user.id);
  }

  function dispose() {
    unsubscribeAll();
  }

  return {
    threads,
    activeThread,
    messages,
    loading,
    loadingMessages,
    sending,
    lastError,
    loadThreads,
    createQuestion,
    openThread,
    sendMessage,
    init,
    dispose,
  };
});

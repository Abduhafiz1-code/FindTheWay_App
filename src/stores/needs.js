import { ref } from "vue";
import { defineStore } from "pinia";
import { supabase } from "../supabase";
import { useAuthStore } from "./auth";

/**
 * "So'rovlar" — o'quvchi o'zi kerakli kursni topolmasa, e'lon qiladi.
 * Markazlar e'lonni ko'rib javob yozsa, shaxsiy chat ochiladi.
 */
export const useNeedsStore = defineStore("needs", () => {
  const requests = ref([]); // o'quvchining o'z e'lonlari
  const conversations = ref([]); // markazlar bilan suhbatlar
  const messages = ref([]);
  const activeConversation = ref(null);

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

  async function loadMine() {
    const auth = useAuthStore();
    if (!auth.user) {
      requests.value = [];
      conversations.value = [];
      return;
    }
    loading.value = true;
    lastError.value = "";
    try {
      const [r, c] = await Promise.all([
        supabase
          .from("market_requests")
          .select("*")
          .eq("student_id", auth.user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("market_conversations")
          .select(
            "id, request_id, center_id, student_id, created_at, last_message_at, market_requests ( id, title, category, district, status ), centers ( id, name, district, rating, is_verified )",
          )
          .eq("student_id", auth.user.id)
          .order("last_message_at", { ascending: false }),
      ]);
      if (r.error) throw r.error;
      if (c.error) throw c.error;
      requests.value = r.data ?? [];
      conversations.value = c.data ?? [];
    } catch (error) {
      note(error, "So'rovlarni yuklash");
    } finally {
      loading.value = false;
    }
  }

  async function createRequest({ title, description, category, district, phone }) {
    const auth = useAuthStore();
    if (!auth.user) throw new Error("Avval tizimga kiring.");
    const text = String(title ?? "").trim();
    if (!text) throw new Error("E'lon matnini kiriting.");

    const { data, error } = await supabase
      .from("market_requests")
      .insert({
        student_id: auth.user.id,
        student_name: auth.displayName || "O'quvchi",
        student_phone: String(phone ?? "").trim() || auth.phone || null,
        title: text,
        description: String(description ?? "").trim() || null,
        category: category || null,
        district: district || null,
      })
      .select("*")
      .single();
    if (error) throw error;
    requests.value = [data, ...requests.value];
    return data;
  }

  async function closeRequest(id) {
    const { error } = await supabase
      .from("market_requests")
      .update({ status: "closed" })
      .eq("id", id);
    if (error) throw error;
    const index = requests.value.findIndex((r) => r.id === id);
    if (index !== -1) requests.value[index] = { ...requests.value[index], status: "closed" };
  }

  async function openConversation(conversation) {
    unsubscribeMessages();
    activeConversation.value = conversation;
    messages.value = [];
    loadingMessages.value = true;
    const { data, error } = await supabase
      .from("market_messages")
      .select("*")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });
    loadingMessages.value = false;
    if (error) {
      note(error, "Xabarlarni yuklash");
      return [];
    }
    messages.value = data ?? [];
    subscribeMessages(conversation.id);
    return messages.value;
  }

  async function sendMessage(text) {
    const auth = useAuthStore();
    const conv = activeConversation.value;
    const trimmed = String(text ?? "").trim();
    if (!conv || !trimmed) return null;

    sending.value = true;
    try {
      const { data, error } = await supabase
        .from("market_messages")
        .insert({
          conversation_id: conv.id,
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

  // Yangi suhbat ochilganda ro'yxat jonli yangilanadi
  function subscribeConversations() {
    const auth = useAuthStore();
    if (!auth.user || listChannel) return;
    listChannel = supabase
      .channel("needs-conversations")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "market_conversations",
          filter: `student_id=eq.${auth.user.id}`,
        },
        async () => {
          await loadMine();
        },
      )
      .subscribe();
  }

  function subscribeMessages(conversationId) {
    if (!conversationId || msgChannel) return;
    msgChannel = supabase
      .channel(`needs-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "market_messages",
          filter: `conversation_id=eq.${conversationId}`,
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

  function unsubscribeConversations() {
    if (listChannel) {
      supabase.removeChannel(listChannel);
      listChannel = null;
    }
  }

  function unsubscribeMessages() {
    if (msgChannel) {
      supabase.removeChannel(msgChannel);
      msgChannel = null;
    }
  }

  async function init() {
    await loadMine();
    subscribeConversations();
  }

  function dispose() {
    unsubscribeConversations();
    unsubscribeMessages();
    activeConversation.value = null;
  }

  return {
    requests,
    conversations,
    messages,
    activeConversation,
    loading,
    loadingMessages,
    sending,
    lastError,
    loadMine,
    createRequest,
    closeRequest,
    openConversation,
    sendMessage,
    init,
    dispose,
  };
});

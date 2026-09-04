<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import { useUiStore } from "../stores/ui";
import { useAuthStore } from "../stores/auth";
import { useNeedsStore } from "../stores/needs";
import { CATEGORIES, DISTRICTS } from "../stores/catalog";
import { formatDateTime } from "../utils/format";
import AppIcon from "../components/AppIcon.vue";
import EmptyState from "../components/ui/EmptyState.vue";

const ui = useUiStore();
const auth = useAuthStore();
const needs = useNeedsStore();

const showForm = ref(false);
const creating = ref(false);
const form = ref({ title: "", description: "", category: "", district: "" });
const draft = ref("");
const chatBox = ref(null);

const CATEGORY_LABELS = {
  language: { uz: "Til", en: "Languages" },
  it: { uz: "IT", en: "IT" },
  math: { uz: "Matematika", en: "Math" },
  exam: { uz: "Imtihon", en: "Exams" },
  design: { uz: "Dizayn", en: "Design" },
  business: { uz: "Biznes", en: "Business" },
  music: { uz: "Musiqa", en: "Music" },
  sport: { uz: "Sport", en: "Sports" },
};

function labelOf(key) {
  if (!key) return null;
  return CATEGORY_LABELS[key]?.[ui.locale] ?? CATEGORY_LABELS[key]?.uz ?? null;
}

const openRequests = computed(
  () => needs.requests.filter((r) => r.status === "open").length,
);

const active = computed(() => needs.activeConversation);

function shortTime(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleString("uz-UZ", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function submitRequest() {
  creating.value = true;
  needs.lastError = "";
  try {
    await needs.createRequest({
      title: form.value.title,
      description: form.value.description,
      category: form.value.category || null,
      district: form.value.district || null,
    });
    form.value = { title: "", description: "", category: "", district: "" };
    showForm.value = false;
  } catch (error) {
    needs.lastError = error?.message || String(error);
  } finally {
    creating.value = false;
  }
}

async function toggleConversation(conversation) {
  if (active.value?.id === conversation.id) {
    needs.activeConversation = null;
    needs.messages = [];
    return;
  }
  await needs.openConversation(conversation);
  await scrollDown();
}

async function submitChat() {
  const text = draft.value.trim();
  if (!text || needs.sending) return;
  try {
    await needs.sendMessage(text);
    draft.value = "";
    await scrollDown();
  } catch (error) {
    needs.lastError = error?.message || String(error);
  }
}

async function scrollDown() {
  await nextTick();
  if (chatBox.value) chatBox.value.scrollTop = chatBox.value.scrollHeight;
}

async function closeRequest(request) {
  if (!window.confirm("Bu e'lonni yopasizmi? Markazlar endi ko'ra olmaydi.")) return;
  try {
    await needs.closeRequest(request.id);
  } catch (error) {
    needs.lastError = error?.message || String(error);
  }
}

onMounted(async () => {
  await needs.init();
  await scrollDown();
});

onUnmounted(() => {
  needs.dispose();
});
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="ftw-rise">
        <h1 class="text-2xl font-black tracking-tight sm:text-4xl">
          So'rovlar
        </h1>
        <p class="mt-1.5 text-sm opacity-60">
          Kerakli kursni topolmayapsizmi? E'lon qiling — barcha markazlar
          ko'radi va sizga yozadi.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-primary ftw-press rounded-xl"
        @click="showForm = !showForm">
        <AppIcon :name="showForm ? 'close' : 'plus'" :size="16" />
        {{ showForm ? "Yopish" : "Yangi e'lon" }}
      </button>
    </div>

    <p
      v-if="needs.lastError"
      class="mt-4 rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-sm text-error">
      {{ needs.lastError }}
    </p>

    <!-- Yangi e'lon formasi -->
    <form
      v-if="showForm"
      class="ftw-card ftw-rise mt-6 space-y-4 rounded-2xl p-5"
      @submit.prevent="submitRequest">
      <div>
        <label class="mb-1.5 block text-sm font-semibold">
          Nima kerak? <span class="text-error">*</span>
        </label>
        <input
          v-model="form.title"
          type="text"
          class="input input-bordered h-12 w-full rounded-xl"
          placeholder="Masalan: IELTS 7.0 tayyorlaydigan guruh, kechki vaqt"
          required />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1.5 block text-sm font-semibold">Yo'nalish</label>
          <select
            v-model="form.category"
            class="select select-bordered h-12 w-full rounded-xl">
            <option value="">Istalgan</option>
            <option v-for="cat in CATEGORIES" :key="cat.key" :value="cat.key">
              {{ labelOf(cat.key) }}
            </option>
          </select>
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-semibold">Tuman</label>
          <select
            v-model="form.district"
            class="select select-bordered h-12 w-full rounded-xl">
            <option value="">Istalgan</option>
            <option v-for="district in DISTRICTS" :key="district" :value="district">
              {{ district }}
            </option>
          </select>
        </div>
      </div>

      <div>
        <label class="mb-1.5 block text-sm font-semibold">
          Qo'shimcha ma'lumot
        </label>
        <textarea
          v-model="form.description"
          rows="3"
          class="textarea textarea-bordered w-full rounded-xl"
          placeholder="Narx chegarasi, haftalik kunlar, sinf yoki yosh…" />
      </div>

      <p class="text-xs opacity-55">
        <AppIcon name="phone" :size="12" class="mr-1 inline" />
        Telefon: {{ auth.phone || "qo'shilmagan" }} — markazlar qo'ng'iroq
        qilishi uchun profilga raqam qo'shing.
      </p>

      <button type="submit" class="btn btn-primary rounded-xl" :disabled="creating">
        <span v-if="creating" class="loading loading-spinner loading-sm" />
        {{ creating ? "Joylanmoqda…" : "E'lonni joylash" }}
      </button>
    </form>

    <!-- Yuklanmoqda -->
    <div v-if="needs.loading && !needs.requests.length" class="mt-6 space-y-4">
      <div v-for="i in 2" :key="i" class="ftw-skeleton h-28 rounded-2xl" />
    </div>

    <template v-else>
      <!-- Markazlar bilan suhbatlar -->
      <section v-if="needs.conversations.length" class="mt-8">
        <h2 class="text-sm font-black uppercase tracking-wider opacity-50">
          Markazlardan xabarlar
        </h2>
        <div class="mt-3 space-y-3">
          <article
            v-for="conversation in needs.conversations"
            :key="conversation.id"
            class="ftw-card ftw-rise overflow-hidden rounded-2xl">
            <button
              type="button"
              class="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-base-200/50"
              @click="toggleConversation(conversation)">
              <span
                class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <AppIcon name="building" :size="18" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="flex flex-wrap items-center gap-1.5">
                  <span class="text-sm font-extrabold">{{
                    conversation.centers?.name || "Markaz"
                  }}</span>
                  <AppIcon
                    v-if="conversation.centers?.is_verified"
                    name="shield"
                    :size="12"
                    class="text-success" />
                </span>
                <span class="block truncate text-xs opacity-55">
                  {{ conversation.market_requests?.title }}
                </span>
              </span>
              <span class="shrink-0 text-[11px] opacity-45">{{
                shortTime(conversation.last_message_at)
              }}</span>
              <AppIcon
                :name="active?.id === conversation.id ? 'chevronDown' : 'chevronRight'"
                :size="16"
                class="shrink-0 opacity-40" />
            </button>

            <!-- Chat -->
            <div
              v-if="active?.id === conversation.id"
              class="border-t border-base-content/10 bg-base-200/25">
              <div
                ref="chatBox"
                class="h-72 space-y-3 overflow-y-auto p-4">
                <p
                  v-if="!needs.messages.length"
                  class="py-8 text-center text-xs opacity-50">
                  Suhbat boshlanmoqda…
                </p>
                <div
                  v-for="message in needs.messages"
                  :key="message.id"
                  class="flex"
                  :class="message.sender_id === auth.user?.id ? 'justify-end' : 'justify-start'">
                  <div
                    class="max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
                    :class="
                      message.sender_id === auth.user?.id
                        ? 'rounded-br-md bg-primary text-primary-content'
                        : 'rounded-bl-md bg-base-100'
                    ">
                    <p class="text-[10px] font-bold opacity-60">{{
                      message.sender_name
                    }}</p>
                    <p class="mt-0.5 whitespace-pre-wrap">{{ message.message }}</p>
                    <p class="mt-1 text-[10px] opacity-40">{{
                      shortTime(message.created_at)
                    }}</p>
                  </div>
                </div>
              </div>
              <form
                class="flex items-end gap-2 border-t border-base-content/10 bg-base-100 p-3"
                @submit.prevent="submitChat">
                <textarea
                  v-model="draft"
                  rows="1"
                  class="textarea textarea-bordered max-h-28 flex-1 resize-none rounded-xl text-sm"
                  placeholder="Xabar yozing…"
                  @keydown.enter.exact.prevent="submitChat" />
                <button
                  type="submit"
                  class="btn btn-primary btn-circle shrink-0"
                  :disabled="!draft.trim() || needs.sending">
                  <span v-if="needs.sending" class="loading loading-spinner loading-sm" />
                  <AppIcon v-else name="send" :size="16" />
                </button>
              </form>
            </div>
          </article>
        </div>
      </section>

      <!-- O'quvchining e'lonlari -->
      <section class="mt-8">
        <h2
          class="flex items-center gap-2 text-sm font-black uppercase tracking-wider opacity-50">
          Mening e'lonlarim
          <span v-if="openRequests" class="badge badge-primary badge-sm">{{
            openRequests
          }}</span>
        </h2>

        <div v-if="!needs.requests.length" class="ftw-card ftw-rise mt-3 rounded-2xl">
          <EmptyState
            icon="send"
            title="Hozircha e'lon yo'q"
            text="Kerakli kurs topilmasa, e'lon qiling — markazlar o'zlari bog'lanadi.">
            <button
              type="button"
              class="btn btn-primary btn-sm rounded-xl"
              @click="showForm = true">
              <AppIcon name="plus" :size="14" />
              Birinchi e'lon
            </button>
          </EmptyState>
        </div>

        <div v-else class="mt-3 space-y-3">
          <article
            v-for="request in needs.requests"
            :key="request.id"
            class="ftw-card ftw-rise rounded-2xl p-4">
            <div class="flex items-start gap-3">
              <span class="min-w-0 flex-1">
                <p class="font-extrabold leading-snug">{{ request.title }}</p>
                <p
                  v-if="request.description"
                  class="mt-1 text-sm leading-relaxed opacity-60">
                  {{ request.description }}
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] opacity-60">
                  <span
                    v-if="labelOf(request.category)"
                    class="badge badge-ghost badge-sm">
                    {{ labelOf(request.category) }}
                  </span>
                  <span
                    v-if="request.district"
                    class="badge badge-ghost badge-sm">
                    <AppIcon name="mapPin" :size="10" class="mr-1" />
                    {{ request.district }}
                  </span>
                  <span>{{ formatDateTime(request.created_at, ui.locale) }}</span>
                </div>
              </span>
              <span
                class="badge shrink-0"
                :class="request.status === 'open' ? 'badge-success' : 'badge-ghost'">
                {{ request.status === "open" ? "ochiq" : "yopilgan" }}
              </span>
            </div>
            <button
              v-if="request.status === 'open'"
              type="button"
              class="mt-3 text-xs font-bold text-error hover:underline"
              @click="closeRequest(request)">
              E'lonni yopish
            </button>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

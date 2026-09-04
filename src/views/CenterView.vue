<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { useCenterChatStore } from '../stores/centerChat'
import { formatPrice } from '../utils/format'
import AppIcon from '../components/AppIcon.vue'
import RatingStars from '../components/ui/RatingStars.vue'
import CenterCard from '../components/CenterCard.vue'
import ApplyModal from '../components/ApplyModal.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const chat = useCenterChatStore()
const route = useRoute()
const router = useRouter()

const center = ref(null)
const loading = ref(true)
const applyOpen = ref(false)
const presetCourseId = ref('')
const copied = ref(false)
const beating = ref(false)
const saveNote = ref('')
const showAskForm = ref(false)
const askTitle = ref('')
const askMessage = ref('')
const chatDraft = ref('')
const chatBox = ref(null)

const centerId = computed(() => route.params.id)
const courses = computed(() => catalog.coursesByCenter[centerId.value] ?? [])
const saved = computed(() => (center.value ? catalog.isFavorite(center.value.id) : false))
const applied = computed(() => (center.value ? catalog.hasAppliedTo(center.value.id) : false))

const initials = computed(() => {
  const name = (center.value?.name ?? '').trim()
  if (!name) return '?'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
})

const categoryLabel = computed(() =>
  center.value?.category ? ui.t(`categories.${center.value.category}`) : '',
)

// Kurslar orasidagi eng arzon narx — sarlavhada ko'rsatiladi
const priceFrom = computed(() => {
  if (center.value?.price_from) return center.value.price_from
  const prices = courses.value.map((c) => c.price).filter(Boolean)
  return prices.length ? Math.min(...prices) : null
})

const similar = computed(() => {
  if (!center.value) return []
  return catalog.centers
    .filter(
      (c) =>
        c.id !== center.value.id &&
        (c.category === center.value.category || c.district === center.value.district),
    )
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 3)
})

async function load() {
  loading.value = true
  center.value = await catalog.fetchCenter(centerId.value)
  loading.value = false
  if (center.value) {
    catalog.loadCourses(center.value.id)
    chat.init(center.value.id)
  }
}

// ---------- Savol-javob ----------
const STATUS_LABELS = {
  open: 'Yangi',
  in_progress: 'Jarayonda',
  resolved: 'Hal qilindi',
  closed: 'Yopilgan',
}

const isMine = (message) => message.sender_id === auth.user?.id

function askLogin() {
  router.push({ name: 'login', query: { redirect: route.fullPath } })
}

async function openAsk() {
  if (!auth.isAuthenticated) {
    askLogin()
    return
  }
  showAskForm.value = !showAskForm.value
}

async function submitQuestion() {
  if (!center.value) return
  try {
    const thread = await chat.createQuestion(center.value.id, {
      title: askTitle.value,
      message: askMessage.value,
    })
    askTitle.value = ''
    askMessage.value = ''
    showAskForm.value = false
    await chat.openThread(thread)
    await scrollChat()
  } catch (error) {
    chat.lastError = error?.message || String(error)
  }
}

async function toggleThread(thread) {
  if (chat.activeThread?.id === thread.id) {
    chat.activeThread = null
    chat.messages = []
    return
  }
  await chat.openThread(thread)
  await scrollChat()
}

async function submitChat() {
  const text = chatDraft.value.trim()
  if (!text || chat.sending || chat.activeThread?.status === 'closed') return
  try {
    await chat.sendMessage(text)
    chatDraft.value = ''
    await scrollChat()
  } catch (error) {
    chat.lastError = error?.message || String(error)
  }
}

async function scrollChat() {
  await nextTick()
  if (chatBox.value) chatBox.value.scrollTop = chatBox.value.scrollHeight
}

watch(
  () => [chat.messages.length, chat.activeThread?.id],
  () => scrollChat(),
)

function shortDate(value) {
  if (!value) return ''
  const d = new Date(value)
  return d.toLocaleString('uz-UZ', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function openApply(courseId = '') {
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  presetCourseId.value = courseId
  applyOpen.value = true
}

async function toggleSave() {
  if (!auth.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  beating.value = true
  setTimeout(() => (beating.value = false), 450)
  try {
    await catalog.toggleFavorite(center.value.id)
  } catch (error) {
    if (error?.message && error.message !== 'guest') {
      saveNote.value = error.message
      setTimeout(() => (saveNote.value = ''), 5000)
    }
  }
}

async function share() {
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({ title: center.value?.name, url })
      return
    }
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* foydalanuvchi bekor qildi — jim o'tkazamiz */
  }
}

watch(centerId, load)
onMounted(load)
onUnmounted(() => chat.dispose())
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- ===== Yuklanmoqda ===== -->
    <div v-if="loading" class="space-y-4">
      <div class="ftw-skeleton h-40 rounded-3xl" />
      <div class="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div class="ftw-card space-y-3 rounded-2xl p-6">
          <div class="ftw-skeleton h-4 w-1/3 rounded-md" />
          <div class="ftw-skeleton h-3 w-full rounded-md" />
          <div class="ftw-skeleton h-3 w-4/5 rounded-md" />
        </div>
        <div class="ftw-skeleton h-48 rounded-2xl" />
      </div>
    </div>

    <!-- ===== Topilmadi ===== -->
    <div v-else-if="!center" class="ftw-card ftw-rise rounded-3xl px-6 py-20 text-center">
      <span
        class="mx-auto flex size-16 items-center justify-center rounded-2xl bg-base-300/50 text-base-content/40">
        <AppIcon name="compass" :size="30" />
      </span>
      <h1 class="mt-5 text-xl font-black">{{ ui.t('center.notFound') }}</h1>
      <p class="mx-auto mt-2 max-w-sm text-sm leading-relaxed opacity-60">
        {{ ui.t('center.notFoundText') }}
      </p>
      <RouterLink to="/markazlar" class="btn btn-primary mt-6 rounded-xl">
        {{ ui.t('center.backToList') }}
      </RouterLink>
    </div>

    <!-- ===== Markaz ===== -->
    <template v-else>
      <RouterLink
        to="/markazlar"
        class="ftw-rise inline-flex items-center gap-1.5 text-sm font-semibold opacity-60 transition-opacity hover:opacity-100">
        <AppIcon name="arrowLeft" :size="16" />
        {{ ui.t('center.backToList') }}
      </RouterLink>

      <!-- Sarlavha kartasi -->
      <header
        class="ftw-card ftw-rise ftw-delay-1 relative mt-4 overflow-hidden rounded-3xl p-6 sm:p-8">
        <div class="ftw-glow pointer-events-none absolute -right-24 -top-24 size-72 opacity-60" />

        <div class="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <span
            class="ftw-pop flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-xl font-black text-primary sm:size-20 sm:text-2xl">
            {{ initials }}
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                v-if="center.is_verified"
                class="inline-flex items-center gap-1 rounded-lg bg-success/12 px-2 py-1 text-[10px] font-bold text-success">
                <AppIcon name="shield" :size="11" />
                {{ ui.t('center.verified') }}
              </span>
              <span
                v-else
                class="inline-flex items-center gap-1 rounded-lg bg-base-content/8 px-2 py-1 text-[10px] font-bold opacity-60">
                <AppIcon name="hourglass" :size="11" />
                {{ ui.t('center.notVerified') }}
              </span>
              <span
                v-if="categoryLabel"
                class="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                <AppIcon name="book" :size="11" />
                {{ categoryLabel }}
              </span>
            </div>

            <h1 class="mt-2.5 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
              {{ center.name }}
            </h1>

            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm opacity-65">
              <RatingStars :value="center.rating" :size="15" />
              <span v-if="center.district" class="inline-flex items-center gap-1.5">
                <AppIcon name="mapPin" :size="14" />
                {{ center.district }}
              </span>
              <span v-if="priceFrom" class="inline-flex items-center gap-1.5">
                <AppIcon name="wallet" :size="14" />
                {{ ui.t('common.from') }} {{ formatPrice(priceFrom) }} {{ ui.t('common.soum') }}
              </span>
            </div>

            <div class="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                class="btn btn-primary ftw-press rounded-xl"
                @click="openApply()">
                <AppIcon name="send" :size="17" />
                {{ applied ? ui.t('center.applyShort') : ui.t('center.apply') }}
              </button>

              <button
                type="button"
                class="btn ftw-press rounded-xl"
                :class="saved ? 'btn-primary btn-outline' : 'btn-ghost'"
                @click="toggleSave">
                <AppIcon
                  name="heart"
                  :size="17"
                  :filled="saved"
                  :class="beating ? 'ftw-heart-beat' : ''" />
                {{ saved ? ui.t('center.unsave') : ui.t('center.save') }}
              </button>              <button
                type="button"
                class="btn btn-ghost ftw-press rounded-xl"
                @click="share">
                <AppIcon :name="copied ? 'check' : 'share'" :size="17" />
                {{ copied ? ui.t('center.copied') : ui.t('center.share') }}
              </button>

              <p v-if="saveNote" class="w-full text-xs font-semibold text-error">{{
                saveNote
              }}</p>
            </div>
          </div>
        </div>
      </header>

      <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <!-- ========== Chap ustun ========== -->
        <div class="space-y-6">
          <!-- Haqida -->
          <section class="ftw-card ftw-rise ftw-delay-2 rounded-2xl p-6">
            <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.about') }}</h2>
            <p class="mt-3 whitespace-pre-line text-sm leading-relaxed opacity-70">
              {{ center.description || ui.t('center.noDescription') }}
            </p>
          </section>

          <!-- Kurslar -->
          <section class="ftw-card ftw-rise ftw-delay-3 rounded-2xl p-6">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.courses') }}</h2>
              <span v-if="courses.length" class="badge badge-ghost badge-sm">
                {{ courses.length }}
              </span>
            </div>

            <div v-if="catalog.loadingCourses && !courses.length" class="mt-4 space-y-3">
              <div v-for="i in 3" :key="i" class="ftw-skeleton h-20 rounded-xl" />
            </div>

            <div v-else-if="courses.length" class="mt-4 space-y-3">
              <article
                v-for="(course, index) in courses"
                :key="course.id"
                class="ftw-rise group rounded-xl border border-base-content/8 bg-base-content/2 p-4 transition-colors hover:border-primary/30"
                :style="{ animationDelay: `${Math.min(index, 6) * 50}ms` }">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="min-w-0">
                    <h3 class="text-sm font-extrabold">{{ course.name }}</h3>
                    <div
                      class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs opacity-60">
                      <span v-if="course.level" class="inline-flex items-center gap-1.5">
                        <AppIcon name="trending" :size="13" />
                        {{ course.level }}
                      </span>
                      <span v-if="course.duration" class="inline-flex items-center gap-1.5">
                        <AppIcon name="clock" :size="13" />
                        {{ course.duration }}
                      </span>
                      <span v-if="course.group_size" class="inline-flex items-center gap-1.5">
                        <AppIcon name="users" :size="13" />
                        {{ course.group_size }}
                      </span>
                      <span v-if="course.schedule" class="inline-flex items-center gap-1.5">
                        <AppIcon name="calendar" :size="13" />
                        {{ course.schedule }}
                      </span>
                    </div>
                  </div>

                  <div class="text-right">
                    <p v-if="course.price" class="text-sm font-black">
                      {{ formatPrice(course.price) }}
                      <span class="text-[10px] font-semibold opacity-50">
                        {{ ui.t('common.soum') }}/{{ ui.t('common.month') }}
                      </span>
                    </p>
                    <button
                      type="button"
                      class="btn btn-primary btn-xs ftw-press mt-2 rounded-lg"
                      @click="openApply(course.id)">
                      {{ ui.t('center.applyShort') }}
                    </button>
                  </div>
                </div>
              </article>
            </div>

            <p v-else class="mt-4 text-sm opacity-55">{{ ui.t('center.coursesEmpty') }}</p>
          </section>

          <!-- Savol-javob -->
          <section
            class="ftw-card ftw-rise ftw-delay-3 rounded-2xl p-6">
            <div class="flex items-center justify-between gap-3">
              <h2 class="flex items-center gap-2 text-base font-extrabold tracking-tight">
                <AppIcon name="message" :size="17" class="text-primary" />
                Savol-javob
              </h2>
              <button
                v-if="auth.isAuthenticated"
                type="button"
                class="btn btn-ghost btn-sm rounded-lg text-primary"
                @click="openAsk">
                <AppIcon :name="showAskForm ? 'close' : 'plus'" :size="14" />
                {{ showAskForm ? 'Yopish' : 'Savol berish' }}
              </button>
            </div>

            <p v-if="chat.lastError" class="mt-3 text-xs text-error">{{
              chat.lastError
            }}</p>

            <!-- Kirilmagan -->
            <p
              v-if="!auth.isAuthenticated"
              class="mt-3 rounded-xl bg-base-200/50 p-4 text-sm leading-relaxed opacity-70">
              Kurslar, guruhlar va narxlar haqida savol bermoqchimisiz? Tizimga
              kiring va markazga bevosita yozing.
            </p>
            <button
              v-if="!auth.isAuthenticated"
              type="button"
              class="btn btn-primary btn-sm mt-3 rounded-lg"
              @click="askLogin">
              Kirish / Ro'yxatdan o'tish
            </button>

            <template v-else>
              <!-- Savol formasi -->
              <form
                v-if="showAskForm"
                class="mt-4 space-y-3 rounded-xl border border-base-content/10 bg-base-200/40 p-4"
                @submit.prevent="submitQuestion">
                <input
                  v-model="askTitle"
                  type="text"
                  class="input input-bordered h-11 w-full rounded-xl text-sm"
                  placeholder="Savol mavzusi — masalan: Kechki guruh bormi?"
                  required />
                <textarea
                  v-model="askMessage"
                  rows="3"
                  class="textarea textarea-bordered w-full rounded-xl text-sm"
                  placeholder="Savolingizni yozing…"
                  required />
                <div class="flex gap-2">
                  <button type="submit" class="btn btn-primary btn-sm rounded-lg">
                    <AppIcon name="send" :size="14" />
                    Yuborish
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm rounded-lg"
                    @click="showAskForm = false">
                    Bekor qilish
                  </button>
                </div>
              </form>

              <!-- Savollar ro'yxati -->
              <p
                v-if="!chat.threads.length && !showAskForm"
                class="mt-3 rounded-xl bg-base-200/50 p-4 text-sm leading-relaxed opacity-70">
                Savol qoldiring — markaz egasi shu yerda javob yozadi.
              </p>

              <div v-else-if="chat.threads.length" class="mt-4 space-y-2">
                <button
                  v-for="thread in chat.threads"
                  :key="thread.id"
                  type="button"
                  class="flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors"
                  :class="
                    chat.activeThread?.id === thread.id
                      ? 'border-primary/40 bg-primary/8'
                      : 'border-base-content/10 hover:bg-base-200/60'
                  "
                  @click="toggleThread(thread)">
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-bold">{{
                      thread.title
                    }}</span>
                    <span class="mt-0.5 block text-[11px] opacity-50">{{
                      shortDate(thread.updated_at)
                    }}</span>
                  </span>
                  <span
                    class="badge badge-sm shrink-0"
                    :class="
                      thread.status === 'resolved'
                        ? 'badge-success'
                        : thread.status === 'closed'
                          ? 'badge-ghost'
                          : 'badge-primary'
                    ">
                    {{ STATUS_LABELS[thread.status] ?? thread.status }}
                  </span>
                  <AppIcon
                    :name="
                      chat.activeThread?.id === thread.id
                        ? 'chevronDown'
                        : 'chevronRight'
                    "
                    :size="15"
                    class="shrink-0 opacity-40" />
                </button>

                <!-- Faol chat -->
                <div
                  v-if="chat.activeThread"
                  class="overflow-hidden rounded-xl border border-base-content/10">
                  <div
                    ref="chatBox"
                    class="h-72 space-y-3 overflow-y-auto bg-base-200/30 p-3">
                    <div class="flex justify-start">
                      <div
                        class="max-w-[85%] rounded-2xl rounded-bl-md bg-base-100 px-3.5 py-2.5 text-sm leading-relaxed">
                        <p class="text-[10px] font-bold opacity-55">Siz</p>
                        <p class="mt-0.5 whitespace-pre-wrap">{{
                          chat.activeThread.message
                        }}</p>
                        <p class="mt-1 text-[10px] opacity-40">{{
                          shortDate(chat.activeThread.created_at)
                        }}</p>
                      </div>
                    </div>
                    <div
                      v-for="message in chat.messages"
                      :key="message.id"
                      class="flex"
                      :class="isMine(message) ? 'justify-end' : 'justify-start'">
                      <div
                        class="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
                        :class="
                          isMine(message)
                            ? 'rounded-br-md bg-primary text-primary-content'
                            : 'rounded-bl-md bg-base-100'
                        ">
                        <p class="text-[10px] font-bold opacity-60">{{
                          message.sender_name
                        }}</p>
                        <p class="mt-0.5 whitespace-pre-wrap">{{
                          message.message
                        }}</p>
                        <p class="mt-1 text-[10px] opacity-40">{{
                          shortDate(message.created_at)
                        }}</p>
                      </div>
                    </div>
                  </div>
                  <form
                    v-if="chat.activeThread.status !== 'closed'"
                    class="flex items-end gap-2 border-t border-base-content/10 bg-base-100 p-2.5"
                    @submit.prevent="submitChat">
                    <textarea
                      v-model="chatDraft"
                      rows="1"
                      class="textarea textarea-bordered max-h-28 flex-1 resize-none rounded-xl text-sm"
                      placeholder="Javob yozish…"
                      @keydown.enter.exact.prevent="submitChat" />
                    <button
                      type="submit"
                      class="btn btn-primary btn-circle shrink-0"
                      :disabled="!chatDraft.trim() || chat.sending">
                      <span
                        v-if="chat.sending"
                        class="loading loading-spinner loading-sm" />
                      <AppIcon v-else name="send" :size="16" />
                    </button>
                  </form>
                </div>
              </div>
            </template>
          </section>

          <!-- O'xshash markazlar -->
          <section v-if="similar.length" class="ftw-rise ftw-delay-4">
            <h2 class="mb-3 text-base font-extrabold tracking-tight">{{ ui.t('center.similar') }}</h2>
            <div class="grid gap-4 sm:grid-cols-2">
              <CenterCard v-for="item in similar" :key="item.id" :center="item" compact />
            </div>
          </section>
        </div>

        <!-- ========== O'ng ustun ========== -->
        <aside class="lg:sticky lg:top-24 lg:self-start">
          <div class="ftw-card ftw-rise ftw-delay-2 rounded-2xl p-6">
            <h2 class="text-base font-extrabold tracking-tight">{{ ui.t('center.contact') }}</h2>

            <dl class="mt-4 space-y-4 text-sm">
              <div v-if="center.address" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="mapPin" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.address') }}
                  </dt>
                  <dd class="mt-0.5 font-semibold leading-snug">{{ center.address }}</dd>
                </div>
              </div>

              <div v-if="center.phone" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="phone" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.phone') }}
                  </dt>
                  <dd class="mt-0.5">
                    <a :href="`tel:${center.phone}`" class="font-semibold hover:text-primary">
                      {{ center.phone }}
                    </a>
                  </dd>
                </div>
              </div>

              <div v-if="center.website" class="flex items-start gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AppIcon name="external" :size="16" />
                </span>
                <div class="min-w-0">
                  <dt class="text-[11px] font-bold uppercase tracking-wider opacity-50">
                    {{ ui.t('center.website') }}
                  </dt>
                  <dd class="mt-0.5 truncate">
                    <a
                      :href="center.website"
                      target="_blank"
                      rel="noopener"
                      class="font-semibold hover:text-primary">
                      {{ center.website }}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            <button
              type="button"
              class="btn btn-primary ftw-press mt-6 w-full rounded-xl"
              @click="openApply()">
              <AppIcon name="send" :size="17" />
              {{ ui.t('center.apply') }}
            </button>

            <p
              v-if="applied"
              class="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-info">
              <AppIcon name="checkCircle" :size="14" />
              {{ ui.t('apply.already') }}
            </p>
          </div>
        </aside>
      </div>

      <ApplyModal
        :open="applyOpen"
        :center="center"
        :courses="courses"
        :preset-course-id="presetCourseId"
        @close="applyOpen = false" />
    </template>
  </div>
</template>

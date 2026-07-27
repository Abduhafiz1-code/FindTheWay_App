<script setup>
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { formatPrice } from '../utils/format'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  center: { type: Object, required: true },
  courses: { type: Array, default: () => [] },
  presetCourseId: { type: String, default: '' },
})

const emit = defineEmits(['close'])

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const router = useRouter()

const name = ref('')
const phone = ref('')
const email = ref('')
const courseId = ref('')
const message = ref('')

const sending = ref(false)
const error = ref('')
const done = ref(false)

const alreadyApplied = computed(() => catalog.hasAppliedTo(props.center?.id))

// Modal ochilganda maydonlarni profildan to'ldiramiz
watch(
  () => props.open,
  (open) => {
    if (!open) return
    done.value = false
    error.value = ''
    sending.value = false
    name.value = auth.displayName || ''
    phone.value = auth.phone || ''
    email.value = auth.email || ''
    courseId.value = props.presetCourseId || ''
    message.value = ''
  },
)

function close() {
  if (sending.value) return
  emit('close')
}

async function submit() {
  error.value = ''
  if (!name.value.trim() || !phone.value.trim()) {
    error.value = ui.t('apply.errRequired')
    return
  }
  sending.value = true
  try {
    const course = props.courses.find((c) => c.id === courseId.value)
    await catalog.sendApplication({
      centerId: props.center.id,
      courseId: courseId.value || null,
      courseName: course?.name ?? null,
      name: name.value.trim(),
      phone: phone.value.trim(),
      email: email.value.trim(),
      message: message.value.trim(),
    })
    done.value = true
  } catch (e) {
    error.value = e?.message ?? ui.t('common.error')
  } finally {
    sending.value = false
  }
}

function goApplications() {
  emit('close')
  router.push({ name: 'applications' })
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ftw-modal">
      <div v-if="open" class="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
        <!-- Fon -->
        <div class="absolute inset-0 bg-base-300/70 backdrop-blur-sm" @click="close" />

        <div
          class="ftw-card ftw-modal-panel relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-6 sm:max-w-lg sm:rounded-3xl">
          <button
            type="button"
            class="btn btn-ghost btn-circle btn-sm absolute right-4 top-4"
            :aria-label="ui.t('common.close')"
            @click="close">
            <AppIcon name="close" :size="18" />
          </button>

          <!-- ===== Muvaffaqiyat ===== -->
          <div v-if="done" class="py-6 text-center">
            <span
              class="ftw-pop mx-auto flex size-16 items-center justify-center rounded-2xl bg-success/15 text-success">
              <AppIcon name="checkCircle" :size="32" />
            </span>
            <h3 class="mt-5 text-xl font-black tracking-tight">{{ ui.t('apply.successTitle') }}</h3>
            <p class="mx-auto mt-2 max-w-sm text-sm leading-relaxed opacity-65">
              {{ ui.t('apply.successText') }}
            </p>
            <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button type="button" class="btn btn-primary rounded-xl" @click="goApplications">
                {{ ui.t('apply.goApplications') }}
              </button>
              <button type="button" class="btn btn-ghost rounded-xl" @click="close">
                {{ ui.t('common.close') }}
              </button>
            </div>
          </div>

          <!-- ===== Forma ===== -->
          <form v-else class="pr-8" @submit.prevent="submit">
            <h3 class="text-xl font-black tracking-tight">{{ ui.t('apply.title') }}</h3>
            <p class="mt-1 text-sm opacity-60">
              <span class="font-semibold text-base-content/80">{{ center.name }}</span>
              — {{ ui.t('apply.subtitle') }}
            </p>

            <div
              v-if="alreadyApplied"
              class="mt-4 flex items-start gap-2.5 rounded-xl bg-info/10 px-3.5 py-3 text-xs font-semibold text-info">
              <AppIcon name="alert" :size="15" class="mt-px shrink-0" />
              {{ ui.t('apply.already') }}
            </div>

            <div class="-mr-8 mt-5 space-y-4">
              <div v-if="courses.length">
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
                  {{ ui.t('apply.course') }}
                </label>
                <select v-model="courseId" class="select select-bordered w-full rounded-xl">
                  <option value="">{{ ui.t('apply.courseAny') }}</option>
                  <option v-for="course in courses" :key="course.id" :value="course.id">
                    {{ course.name }}<template v-if="course.price">
                      — {{ formatPrice(course.price) }} {{ ui.t('common.soum') }}</template>
                  </option>
                </select>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
                    {{ ui.t('apply.name') }}
                  </label>
                  <input v-model="name" type="text" class="input input-bordered w-full rounded-xl" />
                </div>
                <div>
                  <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
                    {{ ui.t('apply.phone') }}
                  </label>
                  <input
                    v-model="phone"
                    type="tel"
                    class="input input-bordered w-full rounded-xl"
                    :placeholder="ui.t('auth.phonePlaceholder')" />
                </div>
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
                  {{ ui.t('apply.email') }}
                  <span class="normal-case opacity-60">({{ ui.t('common.optional') }})</span>
                </label>
                <input v-model="email" type="email" class="input input-bordered w-full rounded-xl" />
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider opacity-55">
                  {{ ui.t('apply.message') }}
                  <span class="normal-case opacity-60">({{ ui.t('common.optional') }})</span>
                </label>
                <textarea
                  v-model="message"
                  rows="3"
                  class="textarea textarea-bordered w-full rounded-xl"
                  :placeholder="ui.t('apply.messagePlaceholder')" />
              </div>

              <p v-if="error" class="flex items-center gap-2 text-sm font-semibold text-error">
                <AppIcon name="alert" :size="15" />
                {{ error }}
              </p>

              <button
                type="submit"
                class="btn btn-primary ftw-press w-full rounded-xl"
                :disabled="sending">
                <span v-if="sending" class="loading loading-spinner loading-sm" />
                <AppIcon v-else name="send" :size="17" />
                {{ sending ? ui.t('common.sending') : ui.t('apply.submit') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ftw-modal-enter-active,
.ftw-modal-leave-active {
  transition: opacity 0.22s ease;
}
.ftw-modal-enter-from,
.ftw-modal-leave-to {
  opacity: 0;
}
.ftw-modal-enter-active .ftw-modal-panel {
  transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
}
.ftw-modal-enter-from .ftw-modal-panel {
  transform: translateY(24px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .ftw-modal-enter-active .ftw-modal-panel {
    transition: none;
  }
  .ftw-modal-enter-from .ftw-modal-panel {
    transform: none;
  }
}
</style>

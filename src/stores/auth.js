import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../supabase'

// FindTheWay App — o'quvchilar uchun autentifikatsiya store
export const useAuthStore = defineStore('auth', () => {
  const session = ref(null)
  const profile = ref(null)
  const loading = ref(true)
  const ready = ref(false)

  const user = computed(() => session.value?.user ?? null)
  const isAuthenticated = computed(() => !!session.value)
  const role = computed(() => profile.value?.role ?? user.value?.user_metadata?.role ?? null)
  const isOwner = computed(() => role.value === 'owner')

  const displayName = computed(
    () =>
      profile.value?.full_name ||
      user.value?.user_metadata?.full_name ||
      user.value?.user_metadata?.name ||
      user.value?.email?.split('@')[0] ||
      '',
  )

  const initials = computed(() => {
    const name = displayName.value.trim()
    if (!name) return '?'
    const parts = name.split(/\s+/).slice(0, 2)
    return parts.map((p) => p[0]?.toUpperCase() ?? '').join('')
  })

  const phone = computed(() => profile.value?.phone || user.value?.user_metadata?.phone || '')
  const email = computed(() => user.value?.email ?? '')

  async function fetchProfile() {
    if (!user.value) {
      profile.value = null
      return null
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, full_name, center_name, phone, avatar_url')
      .eq('id', user.value.id)
      .maybeSingle()

    if (error) {
      console.warn('[FindTheWay] Profilni yuklab bo\'lmadi:', error.message)
      profile.value = null
      return null
    }
    profile.value = data
    return data
  }

  /**
   * Trigger ishlamay qolgan bo'lsa profil qatorini o'zimiz yaratamiz.
   * Rolni hech qachon 'owner' dan 'student' ga tushirmaymiz — markaz
   * egasi shu ilovaga kirsa ham hisobi buzilmasligi kerak.
   */
  async function ensureProfile() {
    if (!user.value) return null
    if (profile.value) return profile.value
    const meta = user.value.user_metadata ?? {}
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.value.id,
          role: meta.role === 'owner' ? 'owner' : 'student',
          full_name: meta.full_name ?? meta.name ?? null,
          phone: meta.phone ?? null,
        },
        { onConflict: 'id' },
      )
      .select('id, role, full_name, center_name, phone, avatar_url')
      .single()

    if (error) {
      console.warn('[FindTheWay] Profil yaratilmadi:', error.message)
      return null
    }
    profile.value = data
    return data
  }

  async function updateProfile({ fullName, phone: newPhone }) {
    if (!user.value) throw new Error('Avval tizimga kiring.')
    const payload = {
      id: user.value.id,
      role: profile.value?.role ?? 'student',
      full_name: fullName ?? null,
      phone: newPhone ?? null,
    }
    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })
      .select('id, role, full_name, center_name, phone, avatar_url')
      .single()
    if (error) throw error
    profile.value = data

    const meta = user.value.user_metadata ?? {}
    await supabase.auth.updateUser({
      data: { ...meta, full_name: fullName ?? null, phone: newPhone ?? null },
    })
    return data
  }

  async function init() {
    try {
      const { data } = await supabase.auth.getSession()
      session.value = data.session
      if (session.value) {
        await fetchProfile()
        await ensureProfile()
      }
    } finally {
      // Xato bo'lsa ham ilova qotib qolmasligi kerak
      loading.value = false
      ready.value = true
    }

    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      session.value = newSession
      if (newSession) {
        await fetchProfile()
        await ensureProfile()
      } else {
        profile.value = null
      }
    })
  }

  // Store tayyor bo'lguncha kutish — router guard shuni ishlatadi
  async function waitUntilReady() {
    if (ready.value) return
    await new Promise((resolve) => {
      const timer = setInterval(() => {
        if (ready.value) {
          clearInterval(timer)
          resolve()
        }
      }, 30)
    })
  }

  async function signInWithPassword(emailValue, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailValue,
      password,
    })
    if (error) throw error
    session.value = data.session
    await fetchProfile()
    await ensureProfile()
    return data
  }

  async function signUpStudent({ email: emailValue, password, fullName, phone: phoneValue }) {
    const { data, error } = await supabase.auth.signUp({
      email: emailValue,
      password,
      options: {
        data: {
          role: 'student',
          full_name: fullName ?? null,
          phone: phoneValue ?? null,
        },
        emailRedirectTo: `${window.location.origin}/`,
      },
    })
    if (error) throw error
    if (data.session) {
      session.value = data.session
      await fetchProfile()
      await ensureProfile()
    }
    return data
  }

  async function signInWithGoogle() {
    try {
      localStorage.setItem('ftw-pending-role', 'student')
    } catch {
      /* e'tiborsiz */
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) throw error
    return data
  }

  async function updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    session.value = null
    profile.value = null
  }

  return {
    session,
    profile,
    user,
    loading,
    ready,
    role,
    isOwner,
    isAuthenticated,
    displayName,
    initials,
    phone,
    email,
    init,
    waitUntilReady,
    fetchProfile,
    ensureProfile,
    updateProfile,
    signInWithPassword,
    signUpStudent,
    signInWithGoogle,
    updatePassword,
    signOut,
  }
})

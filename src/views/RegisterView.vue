<template>
  <div class="min-h-screen flex items-center justify-center bg-[var(--c-inset)]">
    <div class="fixed top-4 right-4 z-10"><ThemeToggle /></div>
    <div class="w-full max-w-md px-6">

      <!-- Logo / Brand -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--c-accent-solid)] mb-4">
          <i class="pi pi-map text-[var(--c-on-accent)] text-3xl" />
        </div>
        <h1 class="text-3xl font-bold text-[var(--c-text)]">{{ APP_NAME }}</h1>
        <p class="text-[var(--c-muted)] mt-1">{{ APP_TAGLINE }}</p>
      </div>

      <!-- Card -->
      <div class="bg-[var(--c-panel)] rounded-2xl p-8 border border-[var(--c-border)]">
        <h2 class="text-xl font-semibold text-[var(--c-text)] mb-6">Create an account</h2>

        <form @submit.prevent="handleRegister" class="flex flex-col gap-4">

          <div class="flex flex-col gap-1">
            <label class="text-sm text-[var(--c-muted)]">Username</label>
            <InputText
                v-model="form.username"
                placeholder="e.g. diana"
                class="w-full"
                :disabled="loading"
            />
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-sm text-[var(--c-muted)]">Email</label>
            <InputText
                v-model="form.email"
                type="email"
                placeholder="you@example.com"
                class="w-full"
                :disabled="loading"
            />
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-sm text-[var(--c-muted)]">Password</label>
            <Password
                v-model="form.password"
                placeholder="Create a password"
                toggleMask
                class="w-full"
                fluid
                :disabled="loading"
            />
          </div>

          <Button
              type="submit"
              label="Create Account"
              icon="pi pi-user-plus"
              class="w-full mt-2"
              :loading="loading"
          />

        </form>

        <p class="text-center text-[var(--c-faint)] text-sm mt-6">
          Already have an account?
          <RouterLink to="/login" class="text-[var(--c-accent)] hover:text-[var(--c-accent)] font-medium">
            Sign in
          </RouterLink>
        </p>
      </div>

    </div>
  </div>
</template>

<script setup>
import ThemeToggle from '@/components/ThemeToggle.vue'
import { describeApiError } from '@/utils/apiError'
import { APP_NAME, APP_TAGLINE } from '@/constants/brand'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'

const router    = useRouter()
const toast     = useToast()
const authStore = useAuthStore()

const loading = ref(false)
const form = ref({
  username: '',
  email: '',
  password: ''
})

async function handleRegister() {
  if (!form.value.username || !form.value.email || !form.value.password) {
    toast.add({ severity: 'warn', summary: 'Required', detail: 'Please fill in all fields', life: 3000 })
    return
  }

  loading.value = true
  try {
    const { confirmation_sent: sent } = await authStore.register(form.value)
    if (sent) {
      toast.add({ severity: 'success', summary: 'Account created!', detail: `Open the link we sent to ${form.value.email} to confirm it, then sign in.`, life: 10000 })
    } else if (sent === false) {
      toast.add({ severity: 'warn', summary: 'Account created', detail: 'We could not send the confirmation email. Sign in to ask for it again.', life: 10000 })
    } else {
      toast.add({ severity: 'success', summary: 'Account created!', detail: 'Please sign in', life: 2000 })
    }
    router.push({ name: 'Login' })
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Registration failed',
               detail: describeApiError(err), life: 6000 })
  } finally {
    loading.value = false
  }
}
</script>
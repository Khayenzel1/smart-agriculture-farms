<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-[var(--c-inset)] relative">
    <div class="fixed top-4 right-4 z-10"><ThemeToggle /></div>

    <main class="w-full max-w-md px-4">

      <!-- Brand Header -->
      <div class="mb-8 text-center">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[var(--c-accent-solid)] mb-6 shadow-lg shadow-green-900/40">
          <i class="pi pi-map text-[var(--c-on-accent)] text-4xl" />
        </div>
        <h1 class="text-[30px] leading-[38px] font-bold text-[var(--c-text)] tracking-tight">
          {{ APP_NAME }}
        </h1>
        <p class="text-sm text-[var(--c-muted)] mt-1">{{ APP_TAGLINE }}</p>
      </div>

      <!-- Card -->
      <div class="bg-[var(--c-inset)] border border-[var(--c-border-soft)] rounded-xl shadow-2xl p-8 flex flex-col items-center">

        <form @submit.prevent="handleLogin" class="w-full flex flex-col gap-6">

          <!-- Email -->
          <div class="flex flex-col gap-2">
            <label class="text-[11px] font-medium tracking-[0.05em] uppercase text-[var(--c-muted)]">
              Email Address
            </label>
            <div class="relative">
              <i class="pi pi-envelope absolute left-3 top-1/2 -translate-y-1/2 text-[var(--c-muted)] text-sm pointer-events-none" />
              <InputText
                  v-model="form.email"
                  type="email"
                  placeholder="you@example.com"
                  :disabled="loading"
                  class="w-full !pl-10 !pr-4 !py-3 !rounded !bg-[var(--c-field)] !border-[var(--c-border-soft)]
                       !text-[var(--c-text)] text-sm
                       focus:!border-[var(--c-accent-solid)] focus:!ring-1 focus:!ring-[var(--c-accent-solid)]
                       placeholder:!text-[var(--c-faint)] transition-all"
              />
            </div>
          </div>

          <!-- Password -->
          <div class="flex flex-col gap-2">
            <div class="flex justify-between items-center">
              <label class="text-[11px] font-medium tracking-[0.05em] uppercase text-[var(--c-muted)]">
                Password
              </label>
              <a href="#" class="text-[var(--c-accent)] text-[11px] font-medium hover:underline">
                Forgot?
              </a>
            </div>
            <Password
                v-model="form.password"
                placeholder="••••••••"
                :feedback="false"
                toggleMask
                :disabled="loading"
                class="w-full"
                :pt="{
                root: { class: 'w-full' },
                input: {
                  class: 'w-full !pl-10 !pr-10 !py-3 !rounded !bg-[var(--c-field)] !border-[var(--c-border-soft)] !text-[var(--c-text)] text-sm focus:!border-[var(--c-accent-solid)] focus:!ring-1 focus:!ring-[var(--c-accent-solid)] placeholder:!text-[var(--c-faint)] transition-all'
                }
              }"
            >
              <template #prefix>
                <i class="pi pi-lock text-[var(--c-muted)] text-sm" />
              </template>
            </Password>
          </div>

          <!-- Remember me -->
          <div class="flex items-center gap-2 -mt-2">
            <Checkbox v-model="rememberMe" :binary="true" inputId="remember"
                      :pt="{ box: { class: '!bg-[var(--c-field)] !border-[var(--c-border)]' } }"
            />
            <label for="remember" class="text-sm text-[var(--c-muted)] cursor-pointer select-none">
              Remember device for 30 days
            </label>
          </div>

          <!-- Submit -->
          <Button
              type="submit"
              :loading="loading"
              class="w-full !bg-[var(--c-accent-solid)] !text-[var(--c-on-accent)] !border-0 !font-semibold !text-base
                   !py-4 !rounded-lg hover:!brightness-110 active:!scale-[0.98] transition-all"
          >
            <template #default>
              <span class="flex items-center justify-center gap-2">
                <span>Sign In</span>
                <i class="pi pi-arrow-right transition-transform group-hover:translate-x-1" />
              </span>
            </template>
          </Button>

        </form>

        <!-- Register link -->
        <div class="mt-8 pt-6 border-t border-[var(--c-border)] w-full text-center">
          <p class="text-sm text-[var(--c-muted)]">
            New to the platform?
            <RouterLink
                to="/register"
                class="text-[var(--c-accent)] font-semibold ml-1 hover:underline"
            >
              Register
            </RouterLink>
          </p>
        </div>
      </div>

      <!-- Footer links -->
      <div class="mt-8 flex justify-center gap-6">
        <a href="#"
           class="text-[var(--c-muted)] text-[11px] tracking-wide hover:text-[var(--c-text)] transition-colors flex items-center gap-1">
          <i class="pi pi-question-circle text-xs" /> Support
        </a>
        <a href="#"
           class="text-[var(--c-muted)] text-[11px] tracking-wide hover:text-[var(--c-text)] transition-colors flex items-center gap-1">
          <i class="pi pi-shield text-xs" /> Privacy
        </a>
        <a href="#"
           class="text-[var(--c-muted)] text-[11px] tracking-wide hover:text-[var(--c-text)] transition-colors flex items-center gap-1">
          <i class="pi pi-globe text-xs" /> EN
        </a>
      </div>
    </main>

    <!-- Coordinate watermark (bottom-left, like the stitch) -->
    <div class="fixed bottom-0 left-0 w-full p-4 pointer-events-none opacity-20">
      <div class="flex justify-between items-end font-mono text-[11px] text-[var(--c-muted)]">
        <span>Lat: 0.2827° N, Lon: 34.7519° E</span>
        <span>V 4.2.0-GIS</span>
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
import Checkbox from 'primevue/checkbox'

const router    = useRouter()
const toast     = useToast()
const authStore = useAuthStore()

const loading    = ref(false)
const rememberMe = ref(false)
const form = ref({ email: '', password: '' })

async function handleLogin() {
  if (!form.value.email || !form.value.password) {
    toast.add({ severity: 'warn', summary: 'Required', detail: 'Please fill in all fields', life: 3000 })
    return
  }
  loading.value = true
  try {
    await authStore.login(form.value)
    toast.add({ severity: 'success', summary: 'Welcome back!', detail: 'Logged in successfully', life: 2000 })
    router.push({ name: 'Dashboard' })
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Login failed',
               detail: describeApiError(err), life: 6000 })
  } finally {
    loading.value = false
  }
}
</script>
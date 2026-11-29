<template>
  <div class="p-6 pb-24 lg:pb-8">
    <div class="max-w-3xl mx-auto">
      <div class="mb-8">
        <h1 class="text-[30px] font-bold text-[var(--c-text)] tracking-tight">Settings</h1>
        <p class="text-[14px] text-[var(--c-muted)] mt-1">Account and application preferences.</p>
      </div>

      <!-- Account section -->
      <div class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-6 mb-6">
        <h2 class="text-[16px] font-semibold text-[var(--c-text)] mb-4">Account</h2>
        <div class="flex items-center gap-4 mb-6">
          <div class="w-14 h-14 rounded-full bg-[var(--c-accent-solid)]/20 border border-[var(--c-border)]
                      flex items-center justify-center">
            <i class="pi pi-user text-[var(--c-accent)] text-xl" />
          </div>
          <div>
            <p class="text-[var(--c-text)] font-semibold">
              {{ authStore.user?.username || 'Operator' }}
            </p>
            <p class="text-[12px] text-[var(--c-muted)]">{{ authStore.user?.email || '—' }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--c-muted)]">
              Username
            </label>
            <InputText
                :value="authStore.user?.username"
                disabled
                class="!bg-[var(--c-inset)] !border-[var(--c-border)] !text-[var(--c-faint)]"
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--c-muted)]">
              Email
            </label>
            <InputText
                :value="authStore.user?.email"
                disabled
                class="!bg-[var(--c-inset)] !border-[var(--c-border)] !text-[var(--c-faint)]"
            />
          </div>
        </div>
      </div>

      <!-- Danger zone -->
      <div class="bg-[var(--c-panel)] border border-[var(--c-danger)]/40 rounded-xl p-6">
        <h2 class="text-[16px] font-semibold text-[var(--c-danger-text)] mb-1">Danger Zone</h2>
        <p class="text-[12px] text-[var(--c-muted)] mb-4">
          This will end your session immediately.
        </p>
        <button
            class="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--c-danger)]
                 text-[var(--c-danger-text)] text-[12px] font-bold uppercase
                 hover:bg-[#b91c1c] transition-all"
            @click="handleLogout"
        >
          <i class="pi pi-sign-out" /> Sign Out
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'

const router    = useRouter()
const toast     = useToast()
const authStore = useAuthStore()

function handleLogout() {
  authStore.logout()
  toast.add({ severity: 'info', summary: 'Logged out', detail: 'See you next time!', life: 2000 })
  router.push({ name: 'Login' })
}
</script>
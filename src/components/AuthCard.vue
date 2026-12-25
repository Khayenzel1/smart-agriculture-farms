<template>
  <div class="min-h-screen flex items-center justify-center bg-[var(--c-inset)]">
    <div class="fixed top-4 right-4 z-10"><ThemeToggle /></div>
    <div class="w-full max-w-md px-6">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--c-accent-solid)] mb-4">
          <i class="pi pi-map text-[var(--c-on-accent)] text-3xl" />
        </div>
        <h1 class="text-3xl font-bold text-[var(--c-text)]">{{ APP_NAME }}</h1>
      </div>
      <div class="bg-[var(--c-panel)] rounded-2xl p-8 border border-[var(--c-border)]">
        <h2 class="text-xl font-semibold text-[var(--c-text)] mb-4">{{ title }}</h2>
        <slot />
        <p class="text-center text-sm mt-6">
          <RouterLink to="/login" class="text-[var(--c-accent)] font-medium">Go to sign in</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import ThemeToggle from '@/components/ThemeToggle.vue'
import { APP_NAME } from '@/constants/brand'

defineProps({ title: { type: String, required: true } })
</script>

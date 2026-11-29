<template>
  <button
      type="button"
      class="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--c-border)]
             text-[var(--c-muted)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover)] transition-colors"
      :title="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      :aria-pressed="theme === 'dark'"
      @click="toggleTheme"
  >
    <i class="pi text-sm" :class="theme === 'dark' ? 'pi-sun' : 'pi-moon'" />
  </button>
</template>

<script setup>
import { useTheme } from '@/composables/useTheme'

const { theme, toggleTheme } = useTheme()
</script>

<template>
  <div class="rounded-lg p-2.5 border-l-[3px]" style="background:rgba(0,0,0,0.15);" :style="{ borderColor: color }">
    <div class="flex items-center justify-between mb-1">
      <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold" :style="{ background: tint(color), color }">
        {{ advice.priority }}
      </span>
      <span class="text-[10px] text-[var(--c-faint)]">{{ savedTime(advice.generated_at) }}</span>
    </div>
    <p class="text-[12px] text-[var(--c-muted)]">{{ advice.text }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { tint } from '@/composables/useTheme'
import { savedTime } from '@/utils/time'

const props = defineProps({ advice: { type: Object, required: true } })

const COLORS = { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }
const color  = computed(() => COLORS[props.advice.priority] || 'var(--c-accent)')
</script>

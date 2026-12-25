<template>
  <div>
    <p class="text-[11px] text-[var(--c-faint)] mb-2">Latest advice, {{ savedTime(latestAt) }}</p>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
      <AdviceCard v-for="r in latest" :key="r.id" :advice="r" />
    </div>
    <details v-if="older.length" class="mt-3">
      <summary class="text-[12px] text-[var(--c-muted)] cursor-pointer select-none">
        Older advice ({{ older.length }})
      </summary>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
        <AdviceCard v-for="r in older" :key="r.id" :advice="r" />
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AdviceCard from '@/components/AdviceCard.vue'
import { savedTime } from '@/utils/time'

// Saved recommendations for one feature, newest first, at least one.
const props = defineProps({ history: { type: Array, required: true } })

// Everything saved by one run carries the same time.
const latestAt = computed(() => props.history[0].generated_at)
const latest   = computed(() => props.history.filter(r => r.generated_at === latestAt.value))
const older    = computed(() => props.history.filter(r => r.generated_at !== latestAt.value))
</script>

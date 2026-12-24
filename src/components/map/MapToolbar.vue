<template>
  <div class="min-h-12 flex-wrap bg-[var(--c-panel)] border-b border-[var(--c-border)] flex items-center justify-between px-3 gap-2 shrink-0 z-[100]">

    <!-- Left: back + project name -->
    <div class="flex items-center gap-1.5 min-w-[180px]">
      <button class="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                     text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
              @click="$emit('go-back')">
        <i class="pi pi-arrow-left" />
      </button>
      <div class="flex items-center gap-1.5 text-[var(--c-text)] text-[13px] font-medium">
        <i class="pi pi-map text-[var(--c-accent)] text-sm" />
        <span>{{ projectName }}</span>
      </div>
    </div>

    <!-- Center: tools -->
    <div class="flex flex-wrap items-center gap-1 flex-1 justify-center">

      <!-- Draw -->
      <div class="flex items-center gap-0.5 bg-[var(--c-raised)] rounded-lg p-0.5">
        <button v-for="tool in drawTools" :key="tool.id"
                class="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                       text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
                :class="activeTool === tool.id ? 'bg-[var(--c-accent)]/15 !text-[var(--c-accent)]' : ''"
                :title="tool.label"
                @click="$emit('set-tool', tool.id)">
          <i :class="`pi ${tool.icon}`" />
        </button>
      </div>

      <div class="w-px h-6 bg-[var(--c-hover)] mx-1" />

      <!-- Zoom -->
      <div class="flex items-center gap-0.5 bg-[var(--c-raised)] rounded-lg p-0.5">
        <button class="flex items-center justify-center px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                       text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
                title="Zoom In" @click="$emit('zoom-in')">
          <i class="pi pi-plus" />
        </button>
        <button class="flex items-center justify-center px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                       text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
                title="Zoom Out" @click="$emit('zoom-out')">
          <i class="pi pi-minus" />
        </button>
        <button class="flex items-center justify-center px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                       text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
                title="Zoom to Extent" @click="$emit('zoom-extent')">
          <i class="pi pi-expand" />
        </button>
      </div>

      <div class="w-px h-6 bg-[var(--c-hover)] mx-1" />

      <!-- Basemap -->
      <Select :model-value="basemap" :options="basemaps" option-label="name" option-value="id"
              class="!h-8 !text-[13px] !bg-[var(--c-raised)] !border-[var(--c-border)] !text-[var(--c-muted)] w-44"
              @update:model-value="(id) => $emit('set-basemap', id)" />
    </div>

    <!-- Right: panel toggles -->
    <div class="flex items-center gap-1.5 min-w-[180px] justify-end">
      <button class="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                     text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
              @click="$emit('toggle-layers')">
        <i class="pi pi-th-large" />
        <span class="text-xs ml-1">Layers</span>
      </button>
      <button class="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent text-[var(--c-muted)]
                     text-[13px] transition-all hover:bg-[var(--c-hover)] hover:text-[var(--c-text)]"
              :class="hasFeature ? 'bg-[var(--c-accent)]/15 !text-[var(--c-accent)]' : ''"
              @click="$emit('toggle-analytics')">
        <i class="pi pi-chart-bar" />
        <span class="text-xs ml-1">Analytics</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import Select from 'primevue/select'

defineProps({
  projectName: String,
  activeTool:  String,
  basemap:     String,
  basemaps:    { type: Array, default: () => [] },
  hasFeature:  Boolean,
})

defineEmits(['go-back', 'set-tool', 'zoom-in', 'zoom-out', 'zoom-extent',
  'set-basemap', 'toggle-layers', 'toggle-analytics'])

const drawTools = [
  { id: 'pan',          icon: 'pi-arrows-alt', label: 'Pan' },
  { id: 'draw-point',   icon: 'pi-map-marker', label: 'Draw Point' },
  { id: 'draw-polygon', icon: 'pi-stop',     label: 'Draw Polygon' },
  { id: 'draw-line',    icon: 'pi-minus',      label: 'Draw Line' },
]
</script>
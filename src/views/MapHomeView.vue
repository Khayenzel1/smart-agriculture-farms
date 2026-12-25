<template>
  <div class="p-6 pb-24 lg:pb-8">
    <div class="max-w-7xl mx-auto">
      <div class="mb-8">
        <h1 class="text-[30px] font-bold text-[var(--c-text)] tracking-tight">Map</h1>
        <p class="text-[14px] text-[var(--c-muted)] mt-1">
          Choose a project to open its map, layer groups, and layers.
        </p>
      </div>

      <!-- Loading -->
      <div v-if="projectsStore.loading" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div v-for="n in 3" :key="n"
             class="h-40 rounded-xl bg-[var(--c-panel-2)] border border-[var(--c-border)] animate-pulse" />
      </div>

      <!-- Empty -->
      <div v-else-if="projectsStore.projects.length === 0"
           class="flex flex-col items-center justify-center py-24 text-center">
        <div class="w-20 h-20 rounded-2xl bg-[var(--c-raised)] border border-[var(--c-border)]
                    flex items-center justify-center mb-4">
          <i class="pi pi-map text-4xl text-[var(--c-faint)]" />
        </div>
        <h3 class="text-[var(--c-text)] text-lg font-semibold">No projects yet</h3>
        <p class="text-[var(--c-muted)] text-sm mt-1 mb-6">
          Create a project from the Dashboard before opening the map.
        </p>
        <RouterLink :to="{ name: 'Dashboard' }"
                    class="px-6 py-3 rounded-xl bg-[var(--c-accent-solid)] text-[var(--c-on-accent)] text-[12px] font-bold uppercase hover:brightness-110 transition-all">
          Go to Dashboard
        </RouterLink>
      </div>

      <!-- Project picker grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <button
            v-for="project in projectsStore.projects"
            :key="project.uuid"
            class="text-left bg-[var(--c-panel-2)] border border-[var(--c-border)] rounded-xl p-6
                   hover:border-[var(--c-accent)]/50 hover:shadow-xl hover:shadow-black/30
                   transition-all flex flex-col gap-3"
            @click="openProject(project)"
        >
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                 :style="{ background: getProjectColor(project.uuid) + '22' }">
              <i class="pi pi-map" :style="{ color: getProjectColor(project.uuid) }" />
            </div>
            <h3 class="text-[16px] font-semibold text-[var(--c-text)] leading-snug truncate">
              {{ project.name }}
            </h3>
          </div>
          <p class="text-[13px] text-[var(--c-muted)] line-clamp-2 flex-1">
            {{ project.description || 'No description provided.' }}
          </p>
          <div class="flex items-center gap-4 text-[var(--c-faint)]">
            <div class="flex items-center gap-1.5">
              <i class="pi pi-th-large text-xs" />
              <span class="text-[12px]">{{ project.layer_count ?? '-' }} Layers</span>
            </div>
            <div class="flex items-center gap-1.5">
              <i class="pi pi-sitemap text-xs" />
              <span class="text-[12px]">{{ project.group_count ?? '-' }} Groups</span>
            </div>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useProjectsStore } from '@/stores/projects'

const router = useRouter()
const projectsStore = useProjectsStore()

onMounted(() => {
  // fetchProjects rethrows; the message is already on projectsStore.error
  if (!projectsStore.projects.length) projectsStore.fetchProjects().catch(() => {})
})

const PROJECT_COLORS = ['#4be277', '#adc6ff', '#ffba61', '#ef9900', '#22c55e', '#3b82f6']
function getProjectColor(uuid) {
  if (!uuid) return PROJECT_COLORS[0]
  const hash = uuid.split('').reduce((a, c) => Math.imul(31, a) + c.charCodeAt(0) | 0, 0)
  return PROJECT_COLORS[Math.abs(hash) % PROJECT_COLORS.length]
}

function openProject(project) {
  router.push({ name: 'MapView', params: { projectUuid: project.uuid } })
}
</script>

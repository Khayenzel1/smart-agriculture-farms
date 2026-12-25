<template>
  <div class="relative flex flex-col h-[calc(100vh-64px)] bg-[var(--c-inset)] overflow-hidden">

    <MapToolbar
        :project-name="projectName"
        :active-tool="activeTool"
        :basemap="basemap"
        :basemaps="basemapsList"
        :has-feature="!!selectedFeature"
        @go-back="router.push({ name: 'Dashboard' })"
        @set-tool="(t) => setTool(t, activeLayerUuid)"
        @zoom-in="zoomIn"
        @zoom-out="zoomOut"
        @zoom-extent="zoomToActiveExtent"
        @set-basemap="setBasemap"
        @toggle-layers="showLayerPanel = !showLayerPanel"
        @toggle-analytics="showAnalyticsPanel = !showAnalyticsPanel"
    />

    <!-- Main body -->
    <div class="flex flex-1 overflow-hidden relative"
         :class="showAttributeTable ? 'mb-[220px]' : ''">

      <!-- Left: Layer Panel -->
      <transition enter-active-class="transition-all duration-250 ease"
                  leave-active-class="transition-all duration-250 ease"
                  enter-from-class="-translate-x-full"
                  leave-to-class="-translate-x-full">
        <div v-show="showLayerPanel"
             class="w-[280px] min-w-[280px] bg-[var(--c-panel)] border-r border-[var(--c-border)] overflow-y-auto z-10">
          <LayerPanel
              ref="layerPanelRef"
              :project-uuid="projectUuid"
              :active-layer-uuid="activeLayerUuid"
              @layer-selected="onLayerSelected"
              @layer-toggled="onLayerToggled"
              @open-attribute-table="onOpenAttributeTable"
              @layers-loaded="onLayersLoaded"
          />
        </div>
      </transition>

      <!-- Map -->
      <div ref="mapContainer" class="flex-1 relative">
        <!-- Edit session bar -->
        <div v-if="isEditing"
             class="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2
                    bg-[var(--c-raised)] border border-[var(--c-border)] rounded-lg px-3 py-2 shadow-lg">
          <span class="text-xs text-[var(--c-muted)]">Editing geometry — drag vertices to reshape</span>
          <Button label="Save" size="small" :loading="savingEdit" @click="handleSaveEdit"
                  class="bg-emerald-600 border-emerald-600" />
          <Button label="Cancel" size="small" text severity="secondary" @click="cancelEdit" />
        </div>
      </div>

      <!-- Popup -->
      <MapPopup
          :popup="popup"
          @close="popup.visible = false"
          @analytics="onViewAnalytics"
          @edit="onEditFeature"
          @edit-attributes="onEditAttributes"
          @delete="onDeleteFeature"
      />

      <!-- Right: Analytics Panel -->
      <transition enter-active-class="transition-all duration-250 ease"
                  leave-active-class="transition-all duration-250 ease"
                  enter-from-class="translate-x-full"
                  leave-to-class="translate-x-full">
        <div v-if="showAnalyticsPanel && selectedFeature"
             class="absolute inset-0 md:static md:w-[400px] md:min-w-[400px] bg-[var(--c-panel)] border-l border-[var(--c-border)] z-20 flex flex-col">
          <AnalyticsPanel
              :key="`${selectedFeature.layerUuid}-${selectedFeature.id}`"
              :layer-uuid="selectedFeature.layerUuid"
              :project-uuid="projectUuid"
              :feature="selectedFeature"
              @close="showAnalyticsPanel = false"
          />
        </div>
      </transition>
    </div>

    <!-- Bottom: Attribute Table -->
    <transition enter-active-class="transition-all duration-250 ease"
                leave-active-class="transition-all duration-250 ease"
                enter-from-class="translate-y-full"
                leave-to-class="translate-y-full">
      <div v-if="showAttributeTable && activeLayerUuid"
           class="absolute bottom-0 left-0 right-0 h-[220px] bg-[var(--c-panel)] border-t border-[var(--c-border)] z-50">
        <AttributeTable
            :key="activeLayerUuid"
            :layer-uuid="activeLayerUuid"
            :features="layerFeatures"
            :selected-gid="selectedFeature?.id"
            @feature-selected="onTableFeatureSelected"
            @edit-feature="(f) => onEditAttributes({ ...f, layerUuid: activeLayerUuid })"
            @bulk-edit="onBulkEdit"
            @bulk-delete="onBulkDelete"
            @close="showAttributeTable = false"
        />
      </div>
    </transition>

    <!-- Draw Dialog -->
    <FeatureFormDialog
        v-if="showDrawDialog"
        :layer-uuid="activeLayerUuid"
        :geometry="drawnGeometry"
        :attributes="activeLayerAttributes"
        @saved="onFeatureSaved"
        @cancel="showDrawDialog = false"
    />

    <!-- Edit attribute values -->
    <FeatureFormDialog
        v-if="editingAttributesFeature"
        :layer-uuid="editingAttributesFeature.layerUuid"
        :feature="editingAttributesFeature"
        :attributes="editingAttributesSchema"
        @saved="onAttributesSaved"
        @cancel="editingAttributesFeature = null"
    />

    <!-- Bulk edit -->
    <BulkEditFeaturesDialog
        v-if="bulkEditGids"
        :layer-uuid="activeLayerUuid"
        :gids="bulkEditGids"
        :attributes="activeLayerAttributes"
        @saved="onBulkEditSaved"
        @cancel="bulkEditGids = null"
    />

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import bbox from '@turf/bbox'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { describeApiError } from '@/utils/apiError'
import { loadLayerVisibility } from '@/utils/layerVisibility'

import { useMap }       from '@/composables/map/useMap'
import { useMapLayers } from '@/composables/map/useMapLayers'
import { useMapTools }  from '@/composables/map/useMapTools'

import MapToolbar         from '@/components/map/MapToolbar.vue'
import MapPopup           from '@/components/map/MapPopup.vue'
import LayerPanel          from '@/components/map/LayerPanel.vue'
import AnalyticsPanel     from '@/components/map/AnalyticsPanel.vue'
import AttributeTable         from '@/components/map/AttributeTable.vue'
import FeatureFormDialog      from '@/components/map/FeatureFormDialog.vue'
import BulkEditFeaturesDialog from '@/components/map/BulkEditFeaturesDialog.vue'

import { getProjects, getAttributes, getNdvi, deleteFeature, bulkDeleteFeatures } from '@/services/api'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const projectUuid = route.params.projectUuid
const projectName = ref('Map')

const mapContainer  = ref(null)
const layerPanelRef = ref(null)

// ── UI state ──────────────────────────────────────────────────
// On a phone the panel would cover the map, so it starts closed there.
const showLayerPanel     = ref(window.innerWidth >= 768)
const showAnalyticsPanel = ref(false)
const showAttributeTable = ref(false)

const activeLayerUuid       = ref(null)
const activeLayerAttributes = ref([])
const layerFeatures          = ref([])
const selectedFeature       = ref(null)
const popup = ref({ visible: false, x: 0, y: 0, feature: null, ndvi: null })
const savingEdit = ref(false)
const basemapsList = ref([])
const editingAttributesFeature = ref(null)
const editingAttributesSchema  = ref([])
const bulkEditGids = ref(null)

// ── Composables ───────────────────────────────────────────────
const {
  basemap,
  initMap, destroyMap, whenReady,
  loadProjectBasemaps, setBasemap, zoomIn, zoomOut, fitBounds,
  setHighlight, clearHighlight,
  getMap,
} = useMap(mapContainer)

const {
  addOrUpdateLayer, refreshLayer, removeLayer,
  setLayerVisibility,
  getLayerFeatures, getLayerBbox, getAllBbox, getRegisteredUuids, getLayerProblem,
  queryFeaturesAt,
} = useMapLayers(getMap, whenReady)

const {
  activeTool, drawnGeometry, showDrawDialog, isEditing,
  setTool, startEditFeature, saveEdit, cancelEdit,
} = useMapTools(getMap, whenReady)

// ── Init ──────────────────────────────────────────────────────
onMounted(async () => {
  const map = initMap()
  map.on('click', onMapClick)
  map.on('mousemove', onMapMouseMove)

  getProjects()
      .then(({ data }) => { projectName.value = data.find(p => p.uuid === projectUuid)?.name || 'Map' })
      .catch(() => { /* the title is cosmetic */ })

  try {
    basemapsList.value = await loadProjectBasemaps(projectUuid)
  } catch (err) {
    reportError('Could not load basemaps', err)
  }
})

onUnmounted(destroyMap)

function reportError(summary, err) {
  console.error(summary, err)
  toast.add({ severity: 'error', summary, detail: describeApiError(err), life: 6000 })
}

// ── Layers ────────────────────────────────────────────────────
let hasFitted = false

async function onLayersLoaded(layers) {
  const incomingUuids = new Set(layers.map(l => l.uuid))
  getRegisteredUuids().forEach(uuid => { if (!incomingUuids.has(uuid)) removeLayer(uuid) })

  // One layer failing must not stop the others from drawing, and must not
  // fail silently: say which layer and why.
  const results = await Promise.allSettled(layers.map(l => addOrUpdateLayer(l)))
  results.forEach((r, i) => {
    if (r.status !== 'rejected') return
    console.error('Layer failed to load', layers[i], r.reason)
    const isHttp = r.reason?.isAxiosError
    toast.add({
      severity: 'error',
      summary: `Couldn't load "${layerLabel(layers[i])}"`,
      detail: isHttp ? describeApiError(r.reason) : (r.reason?.message || 'Unknown error'),
      life: 10000,
    })
  })
  // Layers that loaded but can't be drawn (e.g. wrong coordinate system).
  // An empty layer is normal, so that one is only reported on "Zoom to layer".
  layers.forEach(l => {
    const problem = getLayerProblem(l.uuid, { ignoreEmpty: true })
    if (problem) {
      toast.add({ severity: 'warn', summary: `"${layerLabel(l)}" can't be shown`, detail: problem, life: 12000 })
    }
  })

  Object.keys(loadLayerVisibility()).forEach(uuid => setLayerVisibility(uuid, false))

  // Only on arrival: refreshing after an edit must not move the map away from it.
  if (hasFitted) return
  const box = getAllBbox()
  if (box) {
    fitBounds(box)
    hasFitted = true
  }
}

const layerLabel = (layer) => layer?.display_name || layer?.name || 'Layer'

function onLayerToggled({ uuid, visible }) {
  setLayerVisibility(uuid, visible)
}

// The attribute table and analytics panel follow the active layer; leaving the
// old layer's rows in them would edit or delete the wrong features.
function activateLayer(layerUuid) {
  if (selectedFeature.value?.layerUuid !== layerUuid) selectedFeature.value = null
  activeLayerUuid.value = layerUuid
  layerFeatures.value   = getLayerFeatures(layerUuid)
}

async function onLayerSelected(layer) {
  activateLayer(layer.uuid)

  // Zoom first: it doesn't depend on the attribute schema loading.
  const box = getLayerBbox(layer.uuid)
  if (box) {
    fitBounds(box)
  } else {
    toast.add({
      severity: 'warn',
      summary: `Nothing to zoom to in "${layerLabel(layer)}"`,
      detail: getLayerProblem(layer.uuid)
          || 'The features for this layer did not load. Reload the page; if it keeps happening, the server is rejecting the request.',
      life: 10000,
    })
  }

  try {
    activeLayerAttributes.value = (await getAttributes(layer.uuid)).data || []
  } catch (err) {
    activeLayerAttributes.value = []
    toast.add({ severity: 'error', summary: 'Could not load layer attributes', detail: describeApiError(err), life: 6000 })
  }
}

async function onOpenAttributeTable(layer) {
  activateLayer(layer.uuid)
  showAttributeTable.value = true
  try {
    activeLayerAttributes.value = (await getAttributes(layer.uuid)).data || []
  } catch (err) {
    activeLayerAttributes.value = []
    reportError('Could not load layer attributes', err)
  }
}

function zoomToActiveExtent() {
  const box = activeLayerUuid.value ? getLayerBbox(activeLayerUuid.value) : getAllBbox()
  if (box) fitBounds(box)
}

async function refreshAfterMutation(layerUuid) {
  try {
    await refreshLayer(layerUuid)
  } catch (err) {
    reportError('Saved, but the map could not be refreshed', err)
  }
  await layerPanelRef.value?.refresh()
  if (showAttributeTable.value && activeLayerUuid.value === layerUuid) {
    layerFeatures.value = getLayerFeatures(layerUuid)
  }
}

// ── Map click / popup ───────────────────────────────────────────
async function onMapClick(evt) {
  if (activeTool.value !== 'pan') return

  const hit = queryFeaturesAt(evt.point)
  if (!hit) {
    popup.value.visible = false
    clearHighlight()
    return
  }

  popup.value = {
    visible: true,
    x: evt.point.x,
    y: evt.point.y - 10,
    feature: { id: hit.gid, layerUuid: hit.layerUuid, properties: hit.properties, geometry: hit.geometry },
    ndvi: null,
  }
  setHighlight({ type: 'Feature', geometry: hit.geometry, properties: {} })

  if (hit.layerUuid && hit.gid != null) {
    try {
      const res = await getNdvi(hit.layerUuid, hit.gid)
      popup.value.ndvi = res.data.ndvi
    } catch { /* no ndvi yet */ }
  }
}

function onMapMouseMove(evt) {
  const map = getMap()
  if (activeTool.value !== 'pan') {
    map.getCanvas().style.cursor = ''
    return
  }
  const hit = queryFeaturesAt(evt.point)
  map.getCanvas().style.cursor = hit ? 'pointer' : ''
}

// ── Analytics ─────────────────────────────────────────────────
function onViewAnalytics(feature) {
  selectedFeature.value    = feature
  showAnalyticsPanel.value = true
  popup.value.visible      = false
}

// ── Edit / delete ───────────────────────────────────────────────
function onEditFeature(feature) {
  popup.value.visible = false
  startEditFeature(feature, feature.layerUuid)
}

async function handleSaveEdit() {
  savingEdit.value = true
  try {
    const layerUuid = await saveEdit()
    clearHighlight()
    if (layerUuid) await refreshAfterMutation(layerUuid)
  } catch (err) {
    reportError('Could not save the new shape', err)
  } finally {
    savingEdit.value = false
  }
}

async function onEditAttributes(feature) {
  popup.value.visible = false
  try {
    editingAttributesSchema.value = (await getAttributes(feature.layerUuid)).data || []
    editingAttributesFeature.value = feature
  } catch (err) {
    reportError('Could not load layer attributes', err)
  }
}

async function onAttributesSaved() {
  const layerUuid = editingAttributesFeature.value.layerUuid
  editingAttributesFeature.value = null
  await refreshAfterMutation(layerUuid)
}

async function onDeleteFeature(feature) {
  if (!confirm(`Delete feature ${feature.id}?`)) return
  try {
    await deleteFeature(feature.layerUuid, feature.id)
    popup.value.visible = false
    clearHighlight()
    if (selectedFeature.value?.layerUuid === feature.layerUuid && selectedFeature.value.id === feature.id) {
      selectedFeature.value = null
    }
    await refreshAfterMutation(feature.layerUuid)
  } catch (err) {
    reportError('Could not delete the feature', err)
  }
}

// ── Bulk operations ───────────────────────────────────────────
function onBulkEdit(gids) {
  bulkEditGids.value = gids
}

async function onBulkEditSaved() {
  bulkEditGids.value = null
  await refreshAfterMutation(activeLayerUuid.value)
}

async function onBulkDelete(gids) {
  try {
    await bulkDeleteFeatures(activeLayerUuid.value, gids)
    clearHighlight()
    if (gids.includes(selectedFeature.value?.id)) selectedFeature.value = null
    await refreshAfterMutation(activeLayerUuid.value)
  } catch (err) {
    reportError('Could not delete the selected features', err)
  }
}

// ── Attribute table ───────────────────────────────────────────
function onTableFeatureSelected(feature) {
  selectedFeature.value = { ...feature, layerUuid: activeLayerUuid.value }
  setHighlight({ type: 'Feature', geometry: feature.geometry, properties: {} })
  fitBounds(bbox(feature), { maxZoom: 16, duration: 600 })
}

// ── Draw ──────────────────────────────────────────────────────
async function onFeatureSaved() {
  showDrawDialog.value = false
  await refreshAfterMutation(activeLayerUuid.value)
}
</script>

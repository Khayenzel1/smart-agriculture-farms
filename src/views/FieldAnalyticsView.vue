<template>
  <div class="p-6 pb-24 lg:pb-8">
    <div class="max-w-7xl mx-auto">
      <div class="mb-6">
        <h1 class="text-[30px] font-bold text-[var(--c-text)] tracking-tight">Field Analytics</h1>
        <p class="text-[14px] text-[var(--c-muted)] mt-1">
          NDVI trends, soil health, land cover, disaster alerts, and recommendations for a farm feature.
        </p>
      </div>

      <!-- Picker bar -->
      <div class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5 mb-6 flex flex-wrap items-end gap-4">
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-semibold tracking-widest uppercase text-[var(--c-faint)]">Project</label>
          <Select v-model="picker.selectedProjectUuid.value" :options="picker.projects.value"
                  option-label="name" option-value="uuid" placeholder="Choose a project…" class="w-56" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-[10px] font-semibold tracking-widest uppercase text-[var(--c-faint)]">Layer</label>
          <Select v-model="picker.selectedLayerUuid.value" :options="picker.layers.value"
                  option-label="display_name" option-value="uuid" placeholder="Choose a layer…" class="w-56"
                  :disabled="!picker.selectedProjectUuid.value" :loading="picker.loadingLayers.value" />
        </div>
        <div v-if="picker.selectedFeature.value" class="flex flex-col gap-1.5">
          <span class="text-[10px] font-semibold tracking-widest uppercase text-[var(--c-faint)]">Feature</span>
          <div class="flex items-center gap-2 h-[38px]">
            <span class="text-[14px] font-semibold text-[var(--c-text)]">{{ featureLabel(picker.selectedFeature.value) }}</span>
            <Button :label="choosingFeature ? 'Close list' : 'Change'" size="small" text
                    @click="choosingFeature = !choosingFeature" />
          </div>
        </div>
        <div v-if="picker.selectedFeature.value" class="flex items-end gap-2">
          <Select v-model="demoCropType" :options="cropTypes" class="w-32" size="small" />
          <Button label="Generate Demo Data" icon="pi pi-sparkles" :loading="generatingDemo"
                  class="!bg-[var(--c-accent-solid)] !border-[var(--c-accent-solid)] !text-[var(--c-on-accent)] font-bold" size="small"
                  @click="handleGenerateDemoData" />
          <ExportAnalysisButton :build-report="buildReport" label="Export" size="small" outlined />
        </div>
        <FeatureTablePicker v-if="picker.selectedLayerUuid.value && (choosingFeature || !picker.selectedFeature.value)"
                            :key="picker.selectedLayerUuid.value" class="w-full"
                            :features="picker.features.value" :selected="picker.selectedFeature.value"
                            :loading="picker.loadingFeatures.value" @select="chooseFeature" />
      </div>

      <!-- No feature selected -->
      <div v-if="!picker.selectedFeature.value" class="flex flex-col items-center justify-center py-24 text-center">
        <div class="w-20 h-20 rounded-2xl bg-[var(--c-raised)] border border-[var(--c-border)] flex items-center justify-center mb-4">
          <i class="pi pi-chart-bar text-4xl text-[var(--c-accent)]" />
        </div>
        <p class="text-[var(--c-muted)] text-sm">{{ picker.selectedLayerUuid.value ? 'Click a feature in the table to view its analytics.' : 'Pick a project and layer above, then choose a feature.' }}</p>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-5">

        <!-- NDVI -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2">
              <i class="pi pi-chart-line text-[var(--c-accent)]" /> NDVI history
            </h3>
            <div class="flex items-center">
              <Button label="Get past month" size="small" text @click="fetchNdviMonth" :loading="ndviMonthLoading" />
              <Button label="Refresh from satellite" size="small" text @click="refreshNdvi" :loading="ndviRefreshing" />
            </div>
          </div>
          <div v-if="ndviLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="ndviHistory.length" class="h-[180px]">
            <Line :data="ndviChartData" :options="lineChartOptions" />
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">
            No NDVI history yet. Use Get past month to load the last 30 days.
          </p>
        </section>

        <!-- Soil -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2">
              <i class="pi pi-stop-circle text-[var(--c-info)]" /> Soil history
            </h3>
            <div class="flex items-center">
              <Button label="Get past month" size="small" text @click="fetchSoilMonth" :loading="soilMonthLoading" />
              <Button label="Refresh from satellite" size="small" text @click="refreshSoil" :loading="soilRefreshing" />
            </div>
          </div>
          <div v-if="soilLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="soilHistory.length" class="h-[180px]">
            <Line :data="soilChartData" :options="lineChartOptions" />
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">No soil history yet. Use Get past month to load the last 30 days of moisture.</p>

          <div v-if="soilProperties" class="mt-4 grid grid-cols-2 gap-2 text-[12px]">
            <div class="bg-[var(--c-inset)] border border-[var(--c-border)] rounded-lg p-2.5">
              <span class="block text-[10px] text-[var(--c-faint)] uppercase">Texture</span>
              <span class="text-[var(--c-text)] font-semibold">{{ soilProperties.texture_class }}</span>
            </div>
            <div class="bg-[var(--c-inset)] border border-[var(--c-border)] rounded-lg p-2.5">
              <span class="block text-[10px] text-[var(--c-faint)] uppercase">pH</span>
              <span class="text-[var(--c-text)] font-semibold">{{ soilProperties.ph_estimate }}
                <span class="text-[10px] text-[var(--c-faint)]">{{ soilProperties.ph_status?.label }}</span>
              </span>
            </div>
          </div>
        </section>

        <!-- LULC -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2">
              <i class="pi pi-map text-[var(--c-yellow)]" /> Land cover history
            </h3>
            <Button label="Refresh from satellite" size="small" text @click="refreshLulc" :loading="lulcRefreshing" />
          </div>
          <div v-if="lulcLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="lulcHistory.length" class="space-y-1.5 max-h-[180px] overflow-y-auto">
            <div v-for="r in lulcHistory" :key="r.id"
                 class="flex items-center justify-between text-[12px] border-b border-[var(--c-border)] pb-1.5">
              <span class="text-[var(--c-text)] font-medium capitalize">{{ lulcLabel(r.dominant_class) }}</span>
              <span class="text-[var(--c-faint)]">{{ r.date_start }} → {{ r.date_end }}</span>
              <span class="text-[var(--c-accent)] font-mono">{{ r.confidence_pct?.toFixed(0) }}%</span>
            </div>
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">No land cover history yet. Use Refresh from satellite to record it.</p>

          <div v-if="lulcBreakdown.length" class="mt-4 h-[140px]">
            <Bar :data="lulcBarData" :options="barChartOptions" />
          </div>
        </section>

        <!-- Disaster alerts -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2">
              <i class="pi pi-exclamation-triangle text-[var(--c-danger-text)]" /> Disaster alerts
            </h3>
            <div class="flex items-center gap-2">
              <button class="text-[11px] text-[var(--c-faint)] hover:text-[var(--c-text)] underline"
                      @click="showLayerAlerts = !showLayerAlerts">
                {{ showLayerAlerts ? 'This feature only' : 'Whole layer' }}
              </button>
              <Button label="Check now" size="small" text @click="refreshAlerts" :loading="alertsRefreshing" />
            </div>
          </div>
          <div v-if="alertsLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="displayedAlerts.length" class="space-y-2 max-h-[220px] overflow-y-auto">
            <div v-for="a in displayedAlerts" :key="a.id"
                 class="rounded-lg p-2.5 border-l-[3px]" style="background:rgba(0,0,0,0.15);"
                 :style="{ borderColor: severityColor(a.severity) }">
              <div class="flex items-center justify-between">
                <span class="text-[12px] font-semibold text-[var(--c-text)] capitalize">{{ a.disaster_type }}</span>
                <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold"
                      :style="{ background: tint(severityColor(a.severity)), color: severityColor(a.severity) }">
                  {{ a.severity }}
                </span>
              </div>
              <p class="text-[11px] text-[var(--c-muted)] mt-0.5">{{ a.description || a.title }}</p>
              <span class="text-[10px] text-[var(--c-faint)]">{{ a.detected_at }}</span>
            </div>
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">No alerts recorded.</p>
        </section>

        <!-- Recommendations -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5 lg:col-span-2">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2">
              <i class="pi pi-lightbulb text-[var(--c-accent)]" /> Recommendations
            </h3>
            <div class="flex items-center">
              <Button label="Generate for this feature" size="small" text :loading="recsRefreshing"
                      @click="refreshRecommendations" />
              <Button label="Generate for whole layer" size="small" text :loading="generatingBatchRecs"
                      @click="handleGenerateBatchRecommendations" />
            </div>
          </div>
          <div v-if="recsLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="recHistory.length" class="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div v-for="r in recHistory" :key="r.id"
                 class="rounded-lg p-2.5 border-l-[3px]" style="background:rgba(0,0,0,0.15);"
                 :style="{ borderColor: priorityColor(r.priority) }">
              <div class="flex items-center justify-between mb-1">
                <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold"
                      :style="{ background: tint(priorityColor(r.priority)), color: priorityColor(r.priority) }">
                  {{ r.priority }}
                </span>
                <span class="text-[10px] text-[var(--c-faint)]">{{ r.generated_at }}</span>
              </div>
              <p class="text-[12px] text-[var(--c-muted)]">{{ r.text }}</p>
            </div>
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">No recommendations recorded yet.</p>
        </section>

        <!-- Weather history -->
        <section class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5 lg:col-span-2">
          <h3 class="text-[14px] font-semibold text-[var(--c-text)] flex items-center gap-2 mb-3">
            <i class="pi pi-cloud text-[var(--c-info)]" /> Weather history (project location)
          </h3>
          <div v-if="weatherLoading" class="py-8 text-center text-[var(--c-faint)] text-sm">Loading…</div>
          <div v-else-if="weatherHistory?.monthly_data?.length" class="h-[180px]">
            <Line :data="weatherChartData" :options="lineChartOptions" />
          </div>
          <p v-else class="text-[var(--c-faint)] text-sm py-6 text-center">
            {{ weatherError || 'No weather history yet.' }}
          </p>
        </section>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { cssVar, tint } from '@/composables/useTheme'
import { useToast } from 'primevue/usetoast'
import Select from 'primevue/select'
import Button from 'primevue/button'
import { Line, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Filler
} from 'chart.js'
import { useFeaturePicker } from '@/composables/useFeaturePicker'
import ExportAnalysisButton from '@/components/ExportAnalysisButton.vue'
import FeatureTablePicker from '@/components/FeatureTablePicker.vue'
import { fmt, section, table } from '@/utils/analysisExport'
import { ok, lulcLabel, lulcBreakdownOf } from '@/utils/analytics'
import { featureLabel } from '@/utils/features'
import { describeApiError } from '@/utils/apiError'
import {
  getNdviHistory, getNdvi, addNdviHistory,
  getSoilHistory, getSoilProfile, addSoilHistory,
  getLulcHistory, getLulcClassify,
  getFeatureAlerts, getDisasterAlerts, getDisasterScan,
  getRecommendationHistory, getFeatureRecommendation, generateRecommendations,
  getWeatherHistorical,
  generateDemoData,
} from '@/services/api'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Filler)

const toast = useToast()
const picker = useFeaturePicker()
const cropTypes = ['maize', 'tea', 'beans', 'sugarcane']
const demoCropType = ref('maize')
const generatingDemo = ref(false)

const choosingFeature = ref(false)

function chooseFeature(feature) {
  picker.selectedFeature.value = feature
  choosingFeature.value = false
}

// ── NDVI ──────────────────────────────────────────────────────
const ndviHistory = ref([])
const ndviLoading = ref(false)
const ndviRefreshing = ref(false)
const ndviMonthLoading = ref(false)

// ── Soil ──────────────────────────────────────────────────────
const soilHistory = ref([])
const soilLoading = ref(false)
const soilProperties = ref(null)
const soilRefreshing = ref(false)
const soilMonthLoading = ref(false)

// ── LULC ──────────────────────────────────────────────────────
const lulcHistory = ref([])
const lulcLoading = ref(false)
const lulcBreakdown = ref([])
const lulcRefreshing = ref(false)

// ── Disaster alerts ───────────────────────────────────────────
const featureAlerts = ref([])
const layerAlerts = ref([])
const alertsLoading = ref(false)
const alertsRefreshing = ref(false)
const showLayerAlerts = ref(false)
const displayedAlerts = computed(() => showLayerAlerts.value ? layerAlerts.value : featureAlerts.value)

// ── Recommendations ───────────────────────────────────────────
const recHistory = ref([])
const recsLoading = ref(false)
const recsRefreshing = ref(false)
const generatingBatchRecs = ref(false)

// ── Weather ───────────────────────────────────────────────────
const weatherHistory = ref(null)
const weatherLoading = ref(false)
const weatherError = ref('')

const layerUuid = () => picker.selectedLayerUuid.value
const gid       = () => picker.selectedFeature.value?.id

async function fetchNdviHistory() {
  if (!layerUuid() || gid() == null) return
  ndviLoading.value = true
  try {
    ndviHistory.value = (await getNdviHistory(layerUuid(), gid())).data.readings || []
  } catch (err) { ndviHistory.value = []; reportError('Could not load NDVI history', err) }
  finally { ndviLoading.value = false }
}

// Runs a satellite check that the backend also saves, then reloads that history.
// A field changed meanwhile keeps its own data on screen.
async function refreshFromSatellite(busy, request, reload, done) {
  const feature = gid()
  if (!layerUuid() || feature == null) return
  busy.value = true
  try {
    const data = ok(await request(layerUuid(), feature))
    if (gid() !== feature) return
    done(data)
    await reload()
  } catch (err) {
    reportError('Satellite check failed', err)
  } finally { busy.value = false }
}

const reportError = (summary, err) =>
    toast.add({ severity: 'error', summary, detail: err.response?.data?.error || (err.response || err.request ? describeApiError(err) : err.message), life: 6000 })
const saved = (summary) => toast.add({ severity: 'success', summary, life: 3000 })

const refreshNdvi = () => refreshFromSatellite(ndviRefreshing, getNdvi, fetchNdviHistory,
    () => saved('Latest satellite NDVI recorded'))

async function fetchSoilHistory() {
  if (!layerUuid() || gid() == null) return
  soilLoading.value = true
  try {
    soilHistory.value = (await getSoilHistory(layerUuid(), gid())).data.readings || []
  } catch (err) { soilHistory.value = []; reportError('Could not load soil history', err) }
  finally { soilLoading.value = false }
}

function reportMonth({ found, added }, what, none) {
  if (!found) throw new Error(none)
  saved(added ? `${added} ${what} added from the past month` : 'The past month is already up to date')
}

const fetchNdviMonth = () => refreshFromSatellite(ndviMonthLoading, addNdviHistory, fetchNdviHistory,
    (data) => reportMonth(data, 'NDVI reading(s)', 'No cloud-free satellite pass over this feature in the past month'))
const fetchSoilMonth = () => refreshFromSatellite(soilMonthLoading, addSoilHistory, fetchSoilHistory,
    (data) => reportMonth(data, 'day(s) of soil moisture', 'No soil moisture data for this place in the past month'))

const refreshSoil = () => refreshFromSatellite(soilRefreshing, getSoilProfile, fetchSoilHistory, (data) => {
  const { properties, moisture } = data
  if (!properties?.success && !moisture?.success) {
    throw new Error(properties?.error || moisture?.error || 'No soil data available for this place')
  }
  soilProperties.value = properties?.success ? properties : null
  saved('Soil reading recorded')
})

async function fetchLulcHistory() {
  if (!layerUuid() || gid() == null) return
  lulcLoading.value = true
  try {
    lulcHistory.value = (await getLulcHistory(layerUuid(), gid())).data.records || []
  } catch (err) { lulcHistory.value = []; reportError('Could not load land cover history', err) }
  finally { lulcLoading.value = false }
}

const refreshLulc = () => refreshFromSatellite(lulcRefreshing, getLulcClassify, fetchLulcHistory, (data) => {
  lulcBreakdown.value = lulcBreakdownOf(data.statistics)
  saved('Land cover recorded')
})

async function fetchAlerts() {
  if (!layerUuid() || gid() == null) return
  alertsLoading.value = true
  try {
    const [featRes, layerRes] = await Promise.all([
      getFeatureAlerts(layerUuid(), gid()),
      getDisasterAlerts(layerUuid()),
    ])
    featureAlerts.value = featRes.data.alerts || []
    layerAlerts.value   = layerRes.data.alerts || []
  } catch (err) { featureAlerts.value = []; layerAlerts.value = []; reportError('Could not load alerts', err) }
  finally { alertsLoading.value = false }
}

async function fetchRecHistory() {
  if (!layerUuid() || gid() == null) return
  recsLoading.value = true
  try {
    recHistory.value = (await getRecommendationHistory(layerUuid(), gid())).data || []
  } catch (err) { recHistory.value = []; reportError('Could not load recommendations', err) }
  finally { recsLoading.value = false }
}

const refreshAlerts = () => refreshFromSatellite(alertsRefreshing, getDisasterScan, fetchAlerts, (data) => {
  const failed = ['flood', 'drought', 'fire'].filter(type => !data[type] || data[type].success === false)
  if (failed.length === 3) throw new Error(data.flood?.error || 'No data available to check for hazards')
  const result = data.alerts_saved ? `${data.alerts_saved} alert(s) recorded` : 'Checked: no alerts for this feature'
  saved(failed.length ? `${result} (could not check ${failed.join(' and ')})` : result)
})

const refreshRecommendations = () => refreshFromSatellite(recsRefreshing,
    (layer, feature) => getFeatureRecommendation(layer, feature, { crop_type: demoCropType.value }), fetchRecHistory,
    (data) => saved(`${data.recommendations?.length || 0} recommendation(s) recorded`))

async function handleGenerateBatchRecommendations() {
  if (!layerUuid()) return
  generatingBatchRecs.value = true
  try {
    const res = await generateRecommendations(layerUuid(), { crop_type: demoCropType.value, days: 30, limit: 10 })
    toast.add({ severity: 'success', summary: `${res.data.recommendations_saved} recommendations generated across ${res.data.features_processed} features`, life: 3000 })
    await fetchRecHistory()
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Failed to generate recommendations', life: 3000 })
  } finally { generatingBatchRecs.value = false }
}

async function fetchWeatherHistory() {
  if (!picker.selectedProjectUuid.value) return
  weatherLoading.value = true
  weatherError.value = ''
  try {
    weatherHistory.value = ok(await getWeatherHistorical(picker.selectedProjectUuid.value, 12))
  } catch (err) {
    weatherHistory.value = null
    weatherError.value = err.response?.data?.error || err.message
  } finally { weatherLoading.value = false }
}

async function handleGenerateDemoData() {
  if (!layerUuid() || gid() == null) return
  generatingDemo.value = true
  try {
    const res = await generateDemoData(layerUuid(), gid(), demoCropType.value)
    const c = res.data.inserted
    toast.add({
      severity: 'success',
      summary: `Demo data generated: ${c.ndvi} NDVI, ${c.soil} soil, ${c.lulc} LULC, ${c.yield_records} yield records, ${c.disaster_alerts} alerts, ${c.recommendations} recommendations`,
      life: 5000,
    })
    await refreshAll()
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Failed to generate demo data', life: 3000 })
  } finally { generatingDemo.value = false }
}

async function refreshAll() {
  await Promise.all([
    fetchNdviHistory(), fetchSoilHistory(), fetchLulcHistory(),
    fetchAlerts(), fetchRecHistory(), fetchWeatherHistory(),
  ])
}

watch(() => picker.selectedFeature.value, (f) => {
  soilProperties.value = null
  lulcBreakdown.value = []
  if (f) refreshAll()
})

watch(() => picker.selectedProjectUuid.value, () => {
  if (picker.selectedProjectUuid.value) fetchWeatherHistory()
})

// ── Export ─────────────────────────────────────────────────────
// What the page currently shows for the picked feature, in the shape
// utils/analysisExport.js turns into a PDF or CSV. Empty sections are left out.
function buildReport() {
  const feature = picker.selectedFeature.value
  const p = feature?.properties || {}
  const project = picker.projects.value.find(x => x.uuid === picker.selectedProjectUuid.value)
  const soil = soilProperties.value

  return {
    title: 'Field analytics',
    subtitle: featureLabel(feature),
    meta: [
      ['Project', project?.name],
      ['Layer', picker.selectedLayer.value?.display_name],
      ['Feature ID', feature?.id],
      ['Crop', p.crop_type],
    ],
    sections: [
      section('NDVI history', [], [
        table('NDVI history', ['Date', 'NDVI'], ndviHistory.value.map(r => [r.date, fmt(r.ndvi, 3)])),
      ]),
      section('Soil', soil ? [
        ['Texture', soil.texture_class],
        ['pH', soil.ph_estimate],
        ['pH status', soil.ph_status?.label],
      ] : [], [
        table('Soil history', ['Date', 'Moisture (%)', 'pH'],
            soilHistory.value.map(r => [r.date, fmt(r.moisture_pct), fmt(r.ph_estimate)])),
      ]),
      section('Land cover', [], [
        table('Land cover history', ['Dominant class', 'From', 'To', 'Confidence'],
            lulcHistory.value.map(r => [lulcLabel(r.dominant_class), r.date_start, r.date_end,
              r.confidence_pct != null ? `${r.confidence_pct.toFixed(0)}%` : null])),
        table('Current breakdown', ['Class', 'Share'],
            lulcBreakdown.value.map(b => [b.label, `${fmt(b.percentage)}%`])),
      ]),
      section(showLayerAlerts.value ? 'Disaster alerts (whole layer)' : 'Disaster alerts', [], [
        table('Disaster alerts', ['Type', 'Severity', 'Description', 'Detected'],
            displayedAlerts.value.map(a => [a.disaster_type, a.severity, a.description || a.title, a.detected_at])),
      ]),
      section('Recommendations', [], [
        table('Recommendations', ['Priority', 'Generated', 'Recommendation'],
            recHistory.value.map(r => [r.priority, r.generated_at, r.text])),
      ]),
      section('Weather history (project location)', [], [
        table('Weather history', ['Month', 'Temperature (°C)', 'Rainfall (mm)'],
            (weatherHistory.value?.monthly_data || []).map(m => [m.month, fmt(m.temperature_c), fmt(m.rainfall_mm)])),
      ]),
    ],
  }
}

// ── Chart data ─────────────────────────────────────────────────
const lineChartOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
    y: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
  },
}))
const barChartOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { display: false } },
    y: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
  },
}))

const ndviChartData = computed(() => {
  const sorted = [...ndviHistory.value].reverse()
  return {
    labels: sorted.map(r => r.date?.slice(5)),
    datasets: [{
      label: 'NDVI', data: sorted.map(r => r.ndvi),
      borderColor: cssVar('--c-accent'), backgroundColor: cssVar('--c-accent', 0.08),
      fill: true, tension: 0.4, pointRadius: 2, pointBackgroundColor: cssVar('--c-accent'),
    }],
  }
})

const soilChartData = computed(() => {
  const sorted = [...soilHistory.value].reverse()
  return {
    labels: sorted.map(r => r.date?.slice(5)),
    datasets: [
      { label: 'Moisture %', data: sorted.map(r => r.moisture_pct), borderColor: cssVar('--c-blue'), tension: 0.4, pointRadius: 2 },
      { label: 'pH', data: sorted.map(r => r.ph_estimate), borderColor: cssVar('--c-yellow'), tension: 0.4, pointRadius: 2, spanGaps: true },
    ],
  }
})

const lulcBarData = computed(() => {
  const breakdown = lulcBreakdown.value
  return {
    labels: breakdown.map(b => b.label),
    datasets: [{ label: '%', data: breakdown.map(b => b.percentage), backgroundColor: breakdown.map(b => b.color) }],
  }
})

const weatherChartData = computed(() => {
  const monthly = weatherHistory.value?.monthly_data || []
  return {
    labels: monthly.map(m => m.month),
    datasets: [
      { label: 'Temp °C', data: monthly.map(m => m.temperature_c), borderColor: cssVar('--c-warn'), tension: 0.4, pointRadius: 2 },
      { label: 'Rainfall mm', data: monthly.map(m => m.rainfall_mm), borderColor: cssVar('--c-blue'), tension: 0.4, pointRadius: 2 },
    ],
  }
})

function severityColor(s) {
  return { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }[s] || 'var(--c-muted)'
}
function priorityColor(p) {
  return { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }[p] || 'var(--c-accent)'
}
</script>

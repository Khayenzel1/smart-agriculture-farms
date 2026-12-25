<template>
  <div class="min-h-full" style="background:var(--c-inset); color:var(--c-text);">

    <!-- Header -->
    <div class="sticky top-0 z-10 border-b" style="border-color:var(--c-border); background:var(--c-panel-2);">
      <div class="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
        <button class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 hover:bg-[var(--c-hover)] transition-colors"
                @click="goBack" title="Back to map">
          <i class="pi pi-arrow-left" style="color:var(--c-muted);" />
        </button>
        <div class="flex items-center gap-2.5 shrink-0">
          <span class="material-symbols-outlined text-[22px]" :style="{ color: config.color }">{{ config.icon }}</span>
          <h1 class="text-[20px] font-bold leading-tight">{{ config.title }}</h1>
        </div>
        <span class="text-[13px] truncate" style="color:var(--c-faint);">
          {{ feature?.properties?.farm_name || feature?.properties?.name || `Feature ${gid}` }}
        </span>
      </div>
    </div>

    <div class="max-w-5xl mx-auto px-6 py-6 space-y-6">

      <!-- Explanation -->
      <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
        <h2 class="text-[13px] font-semibold uppercase tracking-wider mb-2" style="color:var(--c-muted);">What this is</h2>
        <p class="text-[14px] leading-relaxed" style="color:var(--c-text);">{{ config.explanation }}</p>
      </section>

      <div v-if="loading" class="flex items-center gap-2 py-16 justify-center text-[14px]" style="color:var(--c-faint);">
        <i class="pi pi-spin pi-spinner" /> Loading {{ config.title.toLowerCase() }}…
      </div>

      <section v-else-if="loadError" class="rounded-xl border p-8 text-center" style="background:var(--c-panel); border-color:var(--c-border);">
        <p class="text-[13px]" style="color:var(--c-danger-text);">{{ loadError }}</p>
        <button class="text-[12px] underline mt-3" style="color:var(--c-muted);" @click="load">Try again</button>
      </section>

      <!-- ── VEGETATION ───────────────────────────────────────── -->
      <template v-else-if="metric === 'vegetation'">
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div v-for="idx in vegIndices" :key="idx.key" class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">{{ idx.label }}</span>
            <span class="block text-[24px] font-bold" :style="{ color: idx.color }">{{ ndvi?.[idx.key]?.toFixed(3) ?? '-' }}</span>
            <p class="text-[11px] mt-1 leading-relaxed" style="color:var(--c-faint);">{{ idx.help }}</p>
          </div>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold">NDVI trend (180 days)</h3>
            <span class="text-[11px] px-2 py-0.5 rounded-full" :style="trendBadgeStyle">{{ ndviChange?.trend ?? '-' }}</span>
          </div>
          <div v-if="ndviTrend.length" class="h-[220px]">
            <Line :data="trendChartData" :options="lineOptions" />
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No trend data yet.</p>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Full history</h3>
          <div v-if="ndviHistory.length" class="h-[180px]">
            <Line :data="historyChartData" :options="lineOptions" />
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No history yet. Use Generate Demo Data on the map.</p>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Stress hotspots (30d, 5×5)</h3>
          <template v-if="stressCells.length">
            <div class="grid grid-cols-5 gap-1.5 max-w-sm">
              <div v-for="(cell, i) in stressCells" :key="i" class="aspect-square rounded"
                   :style="{ background: cell.color, opacity: cell.opacity }" :title="cell.value" />
            </div>
            <p class="text-[11px] mt-3" style="color:var(--c-faint);">
              Mean NDVI measured in each part of the field. Green is healthy (0.5 and above), amber moderate, red stressed (below 0.3), grey no data.
            </p>
          </template>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No stress grid available for this field.</p>
        </section>
      </template>

      <!-- ── SOIL ─────────────────────────────────────────────── -->
      <template v-else-if="metric === 'soil'">
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Moisture</span>
            <span class="block text-[22px] font-bold" style="color:var(--c-text);">{{ withUnit(soilProfile?.moisture?.surface_pct, '%') }}</span>
            <span class="block text-[11px]" style="color:var(--c-accent);">{{ soilProfile?.moisture?.status?.label || soilProfile?.moisture?.error }}</span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">pH</span>
            <span class="block text-[22px] font-bold" style="color:var(--c-text);">{{ soilProperties?.ph_estimate ?? '-' }}</span>
            <span class="block text-[11px]" :style="{ color: soilProperties?.ph_status?.color }">{{ soilProperties?.ph_status?.label }}</span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Organic carbon</span>
            <span class="block text-[22px] font-bold" style="color:var(--c-text);">{{ soilProperties?.organic_carbon ?? '-' }}</span>
            <span class="block text-[11px]" style="color:var(--c-faint);">g/kg</span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Texture</span>
            <span class="block text-[16px] font-bold" style="color:var(--c-text);">{{ soilProperties?.texture_class ?? '-' }}</span>
            <span class="block text-[11px]" style="color:var(--c-faint);">Clay {{ withUnit(soilProperties?.clay_pct, '%') }} · Sand {{ withUnit(soilProperties?.sand_pct, '%') }}</span>
          </div>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Moisture &amp; pH history</h3>
          <div v-if="soilHistory.length" class="h-[200px]">
            <Line :data="soilChartData" :options="lineOptions" />
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No soil history yet.</p>
        </section>

        <section v-if="lulcClassify" class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Land cover breakdown</h3>
          <div class="space-y-2">
            <div v-for="cls in lulcClasses" :key="cls.name" class="flex items-center gap-2">
              <span class="text-[12px] w-24 truncate" style="color:var(--c-muted);">{{ cls.name }}</span>
              <div class="flex-1 h-2 rounded-full overflow-hidden" style="background:var(--c-hover);">
                <div class="h-full rounded-full" :style="{ width: cls.pct + '%', background: cls.color }"></div>
              </div>
              <span class="text-[12px] font-mono w-10 text-right">{{ cls.pct }}%</span>
            </div>
          </div>
        </section>
      </template>

      <!-- ── DISASTER ─────────────────────────────────────────── -->
      <template v-else-if="metric === 'disaster'">
        <section class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div v-for="type in disasterTypes" :key="type.key" class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <div class="flex items-center gap-2 mb-2">
              <span class="material-symbols-outlined text-[18px]" :style="{ color: type.color }">{{ type.icon }}</span>
              <span class="text-[13px] font-semibold capitalize">{{ type.key }}</span>
              <span class="ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold uppercase"
                    :style="riskBadgeStyle(hazardRisk(disasterScan, type.key))">
                {{ hazardRisk(disasterScan, type.key) }}
              </span>
            </div>
            <p class="text-[12px] leading-relaxed" style="color:var(--c-muted);">{{ type.help }}</p>
            <p v-if="disasterScan?.[type.key]" class="text-[11px] mt-2"
               :style="{ color: disasterScan[type.key].should_alert ? 'var(--c-danger-text)' : 'var(--c-text)' }">
              {{ disasterScan[type.key].alert_message || disasterScan[type.key].error }}
            </p>
          </div>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[14px] font-semibold">Alert history</h3>
            <button class="text-[11px] underline" style="color:var(--c-faint);" @click="showLayerAlerts = !showLayerAlerts">
              {{ showLayerAlerts ? 'This feature only' : 'Whole layer' }}
            </button>
          </div>
          <div v-if="displayedAlerts.length" class="space-y-2 max-h-[300px] overflow-y-auto">
            <div v-for="a in displayedAlerts" :key="a.id" class="rounded-lg p-3 border-l-[3px]"
                 style="background:rgba(0,0,0,0.15);" :style="{ borderColor: severityColor(a.severity) }">
              <div class="flex items-center justify-between">
                <span class="text-[12px] font-semibold capitalize">{{ a.disaster_type }}</span>
                <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold"
                      :style="{ background: tint(severityColor(a.severity)), color: severityColor(a.severity) }">{{ a.severity }}</span>
              </div>
              <p class="text-[11px] mt-0.5" style="color:var(--c-muted);">{{ a.description || a.title }}</p>
              <span class="text-[10px]" style="color:var(--c-faint);">{{ a.detected_at }}</span>
            </div>
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No alerts recorded.</p>
        </section>
      </template>

      <!-- ── YIELD / AI INSIGHTS ──────────────────────────────── -->
      <template v-else-if="metric === 'yield'">
        <section class="rounded-xl border p-5 flex items-end gap-3" style="background:var(--c-panel); border-color:var(--c-border);">
          <div class="flex flex-col gap-1.5">
            <label class="text-[10px] uppercase tracking-wider" style="color:var(--c-faint);">Crop type</label>
            <Select v-model="cropType" :options="cropTypes" class="w-40" size="small" @change="refreshYield" />
          </div>
          <div v-if="yieldData" class="ml-4">
            <span class="text-[24px] font-bold">{{ yieldData.predicted_yield }}</span>
            <span class="text-[12px] ml-1" style="color:var(--c-faint);">{{ yieldData.yield_unit }}</span>
            <span class="text-[11px] ml-2 px-2 py-0.5 rounded-full"
                  :style="yieldData.ground_truth_validated === false
                    ? 'background:color-mix(in srgb, var(--c-yellow) 14%, transparent); color:var(--c-yellow);'
                    : 'background:color-mix(in srgb, var(--c-accent) 12%, transparent); color:var(--c-accent);'"
                  :title="yieldData.confidence_basis || ''">
              {{ yieldData.confidence_pct }}% confidence{{
                yieldData.ground_truth_validated === false ? ' (modelled)' : '' }}
            </span>
          </div>
          <p v-else-if="yieldError" class="text-[12px]" style="color:var(--c-danger-text);">{{ yieldError }}</p>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Recorded &amp; predicted yield history</h3>
          <div v-if="yieldChartData.labels.length" class="h-[200px]">
            <Line :data="yieldChartData" :options="lineOptions" />
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No {{ cropType }} yield history yet.</p>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">Recommendation history</h3>
          <div v-if="recHistory.length" class="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div v-for="r in recHistory" :key="r.id" class="rounded-lg p-2.5 border-l-[3px]"
                 style="background:rgba(0,0,0,0.15);" :style="{ borderColor: priorityColor(r.priority) }">
              <div class="flex items-center justify-between mb-1">
                <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold"
                      :style="{ background: tint(priorityColor(r.priority)), color: priorityColor(r.priority) }">{{ r.priority }}</span>
                <span class="text-[10px]" style="color:var(--c-faint);">{{ r.generated_at }}</span>
              </div>
              <p class="text-[12px]" style="color:var(--c-muted);">{{ r.text }}</p>
            </div>
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No recommendations recorded yet.</p>
        </section>
      </template>

      <!-- ── WEATHER ──────────────────────────────────────────── -->
      <template v-else-if="metric === 'weather'">
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3" v-if="weatherCurrent">
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Temp</span>
            <span class="block text-[22px] font-bold">{{ weatherCurrent.temperature.current }}°C</span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Humidity</span>
            <span class="block text-[22px] font-bold">{{ weatherCurrent.humidity }}%</span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Wind</span>
            <span class="block text-[22px] font-bold">{{ weatherCurrent.wind.speed }} <span class="text-[12px]">{{ weatherCurrent.wind.unit }}</span></span>
          </div>
          <div class="rounded-xl border p-4" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Condition</span>
            <span class="block text-[16px] font-bold">{{ weatherCurrent.weather.description }}</span>
          </div>
        </section>

        <p v-if="weatherError" class="text-[12px]" style="color:var(--c-danger-text);">Live weather: {{ weatherError }}</p>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">5-day forecast</h3>
          <div v-if="weatherForecast.length" class="flex justify-between">
            <div v-for="day in weatherForecast" :key="day.date" class="flex flex-col items-center gap-1 px-1">
              <span class="text-[11px]" style="color:var(--c-muted);">{{ day.day }}</span>
              <span class="text-[14px] font-bold">{{ day.temp }}°</span>
              <span class="text-[10px]" style="color:var(--c-faint);">{{ day.rain }}mm</span>
            </div>
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No forecast available.</p>
        </section>

        <section class="rounded-xl border p-5" style="background:var(--c-panel); border-color:var(--c-border);">
          <h3 class="text-[14px] font-semibold mb-3">24-month history</h3>
          <div v-if="weatherHistory?.monthly_data?.length" class="h-[200px]">
            <Line :data="weatherChartData" :options="lineOptions" />
          </div>
          <p v-else class="text-[13px] text-center py-8" style="color:var(--c-faint);">No historical weather yet.</p>
        </section>

        <section v-if="plantingAdvice" class="rounded-xl border p-4 flex items-start gap-2.5"
                 style="background:rgba(5,102,217,0.08); border-color:rgba(5,102,217,0.25);">
          <span class="material-symbols-outlined text-[18px] mt-0.5" style="color:var(--c-info);">info</span>
          <p class="text-[12px] leading-relaxed">{{ plantingAdvice }}</p>
        </section>
      </template>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { cssVar, tint } from '@/composables/useTheme'
import { useRoute, useRouter } from 'vue-router'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler
} from 'chart.js'
import Select from 'primevue/select'
import {
  getFeature,
  getNdvi, getNdviTrend, getNdviChange, getNdviHotspots, getNdviHistory,
  getSoilProfile, getSoilHistory, getLulcClassify,
  getDisasterScan, getFeatureAlerts, getDisasterAlerts,
  predictYield, getYieldHistory, getFeatureRecommendation, getRecommendationHistory,
  getWeatherSummary, getWeatherHistorical,
} from '@/services/api'
import { ok, lulcClasses as readLulc, hotspotCells, forecastDays, hazardRisk, yieldUnit } from '@/utils/analytics'
import { describeApiError } from '@/utils/apiError'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const route  = useRoute()
const router = useRouter()

const metric      = route.params.metric
const projectUuid = route.params.projectUuid
const layerUuid   = route.params.layerUuid
const gid         = route.params.gid

const feature = ref(null)
const loading = ref(true)
const loadError = ref('')

const withUnit = (v, unit) => (v == null ? '-' : `${v}${unit}`)
const describe = (err) => (err.isAxiosError ? describeApiError(err) : err.message)

/** Body of a settled request, or `fallback` when it failed or had no data. */
function settled(result, fallback = null) {
  return result.status === 'fulfilled' && result.value.data?.success !== false ? result.value.data : fallback
}

/** The page is about this one request, so its failure is the page's failure. */
function required(result) {
  if (result.status === 'rejected') throw result.reason
  return ok(result.value)
}

const METRIC_CONFIG = {
  vegetation: {
    title: 'Vegetation Health', icon: 'monitoring', color: 'var(--c-accent)',
    explanation: 'Satellite vegetation indices (NDVI, SAVI, NDWI, LAI) derived from Sentinel-2 imagery describe how healthy, dense, and water-stressed the crop canopy is across this field, tracked over time to catch stress before it is visible on the ground.',
  },
  soil: {
    title: 'Soil & Land Cover', icon: 'opacity', color: 'var(--c-blue)',
    explanation: 'Soil moisture, pH, organic carbon and texture are estimated from satellite and modeled soil data, alongside a land-use/land-cover classification showing what portion of the field is cropland, bare soil, or other cover types.',
  },
  disaster: {
    title: 'Disaster Risk', icon: 'report', color: 'var(--c-danger-text)',
    explanation: 'Automated scans for flood, drought, and fire risk based on recent rainfall, soil moisture, vegetation stress and thermal anomalies, with a history of alerts raised for this feature and its layer.',
  },
  yield: {
    title: 'Yield & AI Recommendations', icon: 'auto_awesome', color: 'var(--c-accent)',
    explanation: 'A predictive model estimates expected yield for the selected crop from vegetation, soil and weather signals, and the recommendation engine turns current field conditions into prioritized actions.',
  },
  weather: {
    title: 'Weather', icon: 'cloud', color: 'var(--c-info)',
    explanation: 'Current conditions, a 5-day forecast, and long-run historical weather for this project’s location, plus a farming-suitability note generated from the forecast.',
  },
}
const config = computed(() => METRIC_CONFIG[metric] || METRIC_CONFIG.vegetation)

function goBack() {
  router.push({ name: 'MapView', params: { projectUuid } })
}

// ── Vegetation state ──────────────────────────────────────────
const ndvi        = ref(null)
const ndviTrend   = ref([])
const ndviChange  = ref(null)
const ndviHistory = ref([])
const hotspots    = ref(null)

const vegIndices = [
  { key: 'ndvi', label: 'NDVI', color: 'var(--c-accent)', help: 'Overall vegetation greenness/health' },
  { key: 'savi', label: 'SAVI', color: 'var(--c-yellow)', help: 'Vegetation index adjusted for exposed soil' },
  { key: 'ndwi', label: 'NDWI', color: 'var(--c-blue)', help: 'Canopy water content' },
  { key: 'lai',  label: 'LAI',  color: 'var(--c-violet)', help: 'Leaf area index: canopy density' },
]

const trendChartData = computed(() => ({
  labels: ndviTrend.value.map(d => d.date?.slice(5)),
  datasets: [{ label: 'NDVI', data: ndviTrend.value.map(d => d.ndvi), borderColor: cssVar('--c-accent'), backgroundColor: cssVar('--c-accent', 0.08), fill: true, tension: 0.4, pointRadius: 2 }],
}))
const historyChartData = computed(() => {
  const sorted = [...ndviHistory.value].reverse()
  return { labels: sorted.map(r => r.date?.slice(5)), datasets: [{ label: 'NDVI', data: sorted.map(r => r.ndvi), borderColor: cssVar('--c-accent'), tension: 0.4, pointRadius: 2 }] }
})
const trendBadgeStyle = computed(() => {
  const t = ndviChange.value?.trend
  if (t === 'improving') return 'background:color-mix(in srgb, var(--c-accent) 15%, transparent); color:var(--c-accent);'
  if (!t || t === 'stable') return 'background:color-mix(in srgb, var(--c-faint) 15%, transparent); color:var(--c-muted);'
  return 'background:color-mix(in srgb, var(--c-danger-text) 15%, transparent); color:var(--c-danger-text);'
})
const stressCells = computed(() => hotspotCells(hotspots.value))

async function loadVegetation() {
  const [ndviRes, trendRes, changeRes, historyRes, hotspotsRes] = await Promise.allSettled([
    getNdvi(layerUuid, gid),
    getNdviTrend(layerUuid, gid, 180),
    getNdviChange(layerUuid, gid, 30),
    getNdviHistory(layerUuid, gid),
    getNdviHotspots(layerUuid, gid, 30, 5),
  ])
  ndviTrend.value   = settled(trendRes)?.series || []
  ndviChange.value  = settled(changeRes)
  ndviHistory.value = settled(historyRes)?.readings || []
  hotspots.value    = settled(hotspotsRes)
  ndvi.value        = required(ndviRes)
}

// ── Soil state ─────────────────────────────────────────────────
const soilProfile    = ref(null)
const soilProperties = computed(() => soilProfile.value?.properties)
const soilHistory    = ref([])
const lulcClassify   = ref(null)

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
const lulcClasses = computed(() => readLulc(lulcClassify.value))

async function loadSoil() {
  // The profile includes the soil properties, so they are not fetched again.
  const [profileRes, historyRes, lulcRes] = await Promise.allSettled([
    getSoilProfile(layerUuid, gid, 14),
    getSoilHistory(layerUuid, gid),
    getLulcClassify(layerUuid, gid, 90),
  ])
  soilHistory.value  = settled(historyRes)?.readings || []
  lulcClassify.value = settled(lulcRes)
  soilProfile.value  = required(profileRes)
}

// ── Disaster state ────────────────────────────────────────────
const disasterScan    = ref(null)
const featureAlerts   = ref([])
const layerAlerts     = ref([])
const showLayerAlerts = ref(false)
const displayedAlerts = computed(() => showLayerAlerts.value ? layerAlerts.value : featureAlerts.value)

const disasterTypes = [
  { key: 'flood',   icon: 'water',                   color: 'var(--c-blue)', help: 'Risk of waterlogging or inundation from heavy rainfall and poor drainage.' },
  { key: 'drought', icon: 'wb_sunny',                 color: 'var(--c-warn)', help: 'Risk of water stress from extended low rainfall and declining soil moisture.' },
  { key: 'fire',    icon: 'local_fire_department',    color: 'var(--c-danger-text)', help: 'Risk of fire from dry vegetation, high temperatures, and low humidity.' },
]

async function loadDisaster() {
  // One scan runs all three hazard checks.
  const [scanRes, featRes, layerRes] = await Promise.allSettled([
    getDisasterScan(layerUuid, gid, 60),
    getFeatureAlerts(layerUuid, gid),
    getDisasterAlerts(layerUuid),
  ])
  featureAlerts.value = settled(featRes)?.alerts || []
  layerAlerts.value   = settled(layerRes)?.alerts || []
  disasterScan.value  = required(scanRes)
}

function severityColor(s) { return { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }[s] || 'var(--c-muted)' }
function riskBadgeStyle(risk) {
  if (!risk || risk === 'none' || risk === 'no data') return 'background:color-mix(in srgb, var(--c-faint) 15%, transparent); color:var(--c-muted);'
  if (risk === 'low')    return 'background:color-mix(in srgb, var(--c-accent) 15%, transparent); color:var(--c-accent);'
  if (risk === 'medium') return 'background:color-mix(in srgb, var(--c-warn) 15%, transparent); color:var(--c-warn);'
  return 'background:color-mix(in srgb, var(--c-danger-text) 15%, transparent); color:var(--c-danger-text);'
}

// ── Yield state ────────────────────────────────────────────────
const cropTypes   = ['maize', 'tea', 'beans', 'sugarcane']
const cropType    = ref('maize')
const yieldData   = ref(null)
const yieldError  = ref('')
const yieldHistory = ref({ predictions: [], actuals: [] })
const recHistory  = ref([])

const yieldChartData = computed(() => {
  // One crop at a time: crops are measured in different units
  const unit = yieldUnit(cropType.value)
  const comparable = r => r.crop_type?.toLowerCase() === cropType.value && r.yield_unit === unit
  const points = [
    ...yieldHistory.value.predictions.filter(comparable).map(p => ({ at: p.predicted_at, predicted: p.predicted_yield })),
    ...yieldHistory.value.actuals.filter(comparable).map(a => ({ at: a.created_at, actual: a.actual_yield })),
  ].sort((a, b) => a.at.localeCompare(b.at))
  const series = (label, key, color) => ({
    label, data: points.map(p => p[key] ?? null), borderColor: cssVar(color), spanGaps: true, tension: 0.4, pointRadius: 3,
  })
  return {
    labels: points.map(p => p.at.slice(0, 10)),
    datasets: [
      series(`Predicted (${unit})`, 'predicted', '--c-accent'),
      series(`Recorded (${unit})`, 'actual', '--c-info'),
    ],
  }
})

async function loadYieldHistory() {
  try { yieldHistory.value = (await getYieldHistory(layerUuid, gid)).data } catch { /* the chart shows its empty state */ }
}

async function refreshYield() {
  yieldError.value = ''
  try {
    yieldData.value = ok(await predictYield(layerUuid, gid, { crop_type: cropType.value }))
  } catch (err) {
    yieldData.value  = null
    yieldError.value = describe(err)
  }
  await loadYieldHistory()
}

async function loadYield() {
  const crop = String(feature.value?.properties?.crop_type || '').toLowerCase()
  if (cropTypes.includes(crop)) cropType.value = crop

  await Promise.all([
    refreshYield(),
    // Evaluating the field records its recommendations, so read them after.
    getFeatureRecommendation(layerUuid, gid, { crop_type: cropType.value })
        .catch(() => { /* history below still loads */ })
        .then(() => getRecommendationHistory(layerUuid, gid))
        .then(({ data }) => { recHistory.value = data || [] })
        .catch(() => { recHistory.value = [] }),
  ])
}

function priorityColor(p) { return { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }[p] || 'var(--c-accent)' }

// ── Weather state ──────────────────────────────────────────────
const weatherCurrent  = ref(null)
const weatherForecast = ref([])
const weatherError    = ref('')
const plantingAdvice  = ref('')
const weatherHistory  = ref(null)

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

async function loadWeather() {
  // The summary carries both the current conditions and the forecast.
  const [sumRes, histRes] = await Promise.allSettled([
    getWeatherSummary(projectUuid),
    getWeatherHistorical(projectUuid, 24),
  ])
  weatherHistory.value = settled(histRes)
  const { current, forecast } = required(sumRes)
  weatherCurrent.value  = current?.success === false ? null : current
  weatherForecast.value = forecastDays(forecast)
  plantingAdvice.value  = forecast?.planting_window?.message || ''
  weatherError.value    = current?.error || forecast?.error || ''
}

// ── Chart options ──────────────────────────────────────────────
const lineOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: true, labels: { color: cssVar('--c-muted'), font: { size: 10 } } } },
  scales: {
    x: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
    y: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
  },
}))

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    if (metric === 'vegetation') await loadVegetation()
    else if (metric === 'soil') await loadSoil()
    else if (metric === 'disaster') await loadDisaster()
    else if (metric === 'yield') await loadYield()
    else if (metric === 'weather') await loadWeather()
  } catch (err) {
    loadError.value = describe(err)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try { feature.value = (await getFeature(layerUuid, gid)).data } catch { /* best-effort: only names the field */ }
  await load()
})
</script>

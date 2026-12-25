<template>
  <div class="flex flex-col h-full overflow-hidden" style="background:var(--c-inset); color:var(--c-text);">

    <!-- ── HEADER ─────────────────────────────────────────────── -->
    <div class="shrink-0 border-b" style="border-color:var(--c-border); background:var(--c-panel-2);">
      <div class="px-5 pt-4 pb-3">
        <div class="flex items-start justify-between mb-3">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                    style="background:color-mix(in srgb, var(--c-accent) 12%, transparent); color:var(--c-accent);">Active Sector</span>
              <span class="font-mono text-[11px]" style="color:var(--c-faint);">
                ID: {{ feature?.id || '-' }}
              </span>
            </div>
            <h2 class="text-[20px] font-bold leading-tight" style="color:var(--c-text);">
              {{ feature?.properties?.farm_name || 'Unknown Farm' }}
            </h2>
            <div class="flex items-center gap-4 mt-1.5">
              <div v-if="feature?.properties?.crop_type" class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px]" style="color:var(--c-accent);">grass</span>
                <span class="text-[13px]" style="color:var(--c-muted);">{{ feature.properties.crop_type }}</span>
              </div>
              <div v-if="feature?.properties?.area_ha" class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px]" style="color:var(--c-accent);">square_foot</span>
                <span class="text-[13px]" style="color:var(--c-muted);">{{ feature.properties.area_ha }} ha</span>
              </div>
              <div v-if="feature?.properties?.owner" class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px]" style="color:var(--c-accent);">person</span>
                <span class="text-[13px]" style="color:var(--c-muted);">{{ feature.properties.owner }}</span>
              </div>
            </div>
          </div>
          <button class="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-[var(--c-hover)]"
                  @click="$emit('close')">
            <span class="material-symbols-outlined text-[18px]" style="color:var(--c-faint);">close</span>
          </button>
        </div>

        <!-- Quick Stats Strip -->
        <div class="grid grid-cols-4 gap-2">
          <div class="rounded p-2 text-center border" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[9px] font-bold uppercase tracking-wider mb-1" style="color:var(--c-muted);">NDVI</span>
            <span class="block text-[15px] font-bold" style="color:var(--c-accent);">
              {{ ndviData?.ndvi?.toFixed(2) ?? (ndviLoading ? '…' : '-') }}
            </span>
          </div>
          <div class="rounded p-2 text-center border" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[9px] font-bold uppercase tracking-wider mb-1" style="color:var(--c-muted);">Temp</span>
            <span class="block text-[15px] font-bold" style="color:var(--c-text);">
              {{ currentTemp != null ? `${currentTemp}°C` : (weatherLoading ? '…' : '-') }}
            </span>
          </div>
          <div class="rounded p-2 text-center border" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[9px] font-bold uppercase tracking-wider mb-1" style="color:var(--c-muted);">Risk</span>
            <span class="block text-[15px] font-bold" :style="{ color: overallRiskColor }">
              {{ disasterData?.overall_risk ? capitalize(disasterData.overall_risk) : (disasterLoading ? '…' : '-') }}
            </span>
          </div>
          <div class="rounded p-2 text-center border" style="background:var(--c-panel); border-color:var(--c-border);">
            <span class="block text-[9px] font-bold uppercase tracking-wider mb-1" style="color:var(--c-muted);">Health</span>
            <span class="block text-[15px] font-bold" style="color:var(--c-accent);">
              {{ healthScore !== null ? healthScore + '%' : (recsLoading ? '…' : '-') }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── SCROLLABLE CONTENT ──────────────────────────────────── -->
    <div class="flex-1 overflow-y-auto px-5 py-5 space-y-7" style="scrollbar-width:thin; scrollbar-color:var(--c-border) transparent;">

      <!-- ── 1. VEGETATION HEALTH ── -->
      <section>
        <div class="flex items-center justify-between mb-3 cursor-pointer group"
             @click="goToDetail('vegetation')" title="Open full vegetation analysis">
          <h3 class="flex items-center gap-2 text-[14px] font-semibold group-hover:underline" style="color:var(--c-text);">
            <span class="material-symbols-outlined text-[18px]" style="color:var(--c-accent);">monitoring</span>
            Vegetation health
            <span class="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity" style="color:var(--c-faint);">chevron_right</span>
          </h3>
          <span class="text-[10px]" style="color:var(--c-faint);">Sentinel-2 · 90d</span>
        </div>

        <div v-if="ndviLoading" class="flex items-center gap-2 py-6 justify-center text-[13px]" style="color:var(--c-faint);">
          <ProgressSpinner style="width:18px;height:18px;" strokeWidth="4" /> Fetching satellite data…
        </div>

        <div v-else-if="ndviData" class="space-y-3">
          <!-- Indices Grid -->
          <div class="grid grid-cols-2 gap-2">
            <div v-for="idx in indices" :key="idx.key" class="rounded-xl p-3 border" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">{{ idx.label }}</span>
              <span class="block text-[20px] font-bold" :style="{ color: idx.color }">
                {{ ndviData[idx.key]?.toFixed(3) ?? '-' }}
              </span>
              <span class="block text-[10px] mt-0.5" style="color:var(--c-faint);">{{ idx.sub }}</span>
            </div>
          </div>

          <!-- NDVI Trend Chart -->
          <div v-if="ndviTrend.length" class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-semibold uppercase tracking-wider" style="color:var(--c-muted);">NDVI trend</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full"
                    :style="trendBadgeStyle">{{ ndviChange?.trend ?? '' }}</span>
            </div>
            <div class="h-[100px]">
              <Line :data="trendChartData" :options="trendChartOptions" />
            </div>
          </div>

          <!-- Stress Hotspots + Zonal Stats side by side -->
          <div class="grid grid-cols-2 gap-2">
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-2" style="color:var(--c-muted);">Stress hotspots</span>
              <p v-if="!stressCells.length" class="text-[11px]" style="color:var(--c-faint);">
                {{ recsLoading ? 'Checking…' : 'No stress grid available' }}
              </p>
              <div v-else class="grid grid-cols-3 gap-1">
                <div v-for="(cell, i) in stressCells" :key="i" :title="cell.value"
                     class="h-6 rounded-sm"
                     :style="{ background: cell.color, opacity: cell.opacity }"></div>
              </div>
            </div>
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-2" style="color:var(--c-muted);">Zonal stats</span>
              <div class="space-y-1.5">
                <div v-for="stat in zonalStats" :key="stat.label"
                     class="flex justify-between text-[11px] border-b pb-1" style="border-color:var(--c-border-soft);">
                  <span style="color:var(--c-muted);">{{ stat.label }}</span>
                  <span class="font-mono" style="color:var(--c-text);">{{ stat.value }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="flex flex-col items-center gap-2 py-6">
          <p v-if="ndviError" class="text-[11px] text-center max-w-[260px]" style="color:var(--c-danger-text);">{{ ndviError }}</p>
          <Button label="Fetch NDVI data" icon="pi pi-refresh" size="small" outlined @click="fetchNdvi" />
        </div>
      </section>

      <div class="border-t" style="border-color:var(--c-border);"></div>

      <!-- ── 2. SOIL & LAND COVER ── -->
      <section>
        <h3 class="flex items-center gap-2 text-[14px] font-semibold mb-3 cursor-pointer group w-fit" style="color:var(--c-text);"
            @click="goToDetail('soil')" title="Open full soil &amp; land cover analysis">
          <span class="material-symbols-outlined text-[18px]" style="color:var(--c-accent);">opacity</span>
          Soil &amp; land cover
          <span class="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity" style="color:var(--c-faint);">chevron_right</span>
        </h3>

        <div v-if="soilLoading" class="flex items-center gap-2 py-6 justify-center text-[13px]" style="color:var(--c-faint);">
          <ProgressSpinner style="width:18px;height:18px;" strokeWidth="4" /> Fetching soil data…
        </div>

        <div v-else-if="soilData" class="space-y-3">
          <div class="grid grid-cols-2 gap-2">
            <!-- Moisture -->
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Moisture</span>
              <div class="flex items-end gap-2">
                <span class="text-[20px] font-bold" style="color:var(--c-text);">{{ withUnit(soilData.moisture?.surface_pct, '%') }}</span>
                <span class="text-[10px] mb-1" style="color:var(--c-accent);">{{ soilData.moisture?.status?.label || soilData.moisture?.error }}</span>
              </div>
              <div class="w-full h-1.5 rounded-full mt-2 overflow-hidden" style="background:var(--c-hover);">
                <div class="h-full rounded-full transition-all duration-500"
                     :style="{ width: (soilData.moisture?.surface_pct ?? 0) + '%', background: 'var(--c-accent)' }"></div>
              </div>
            </div>
            <!-- pH -->
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">pH</span>
              <div class="flex items-end gap-2">
                <span class="text-[20px] font-bold" style="color:var(--c-text);">{{ soilData.properties?.ph_estimate ?? '-' }}</span>
                <span class="text-[10px] mb-1" :style="{ color: soilData.properties?.ph_status?.color }">
                  {{ soilData.properties?.ph_status?.label }}
                </span>
              </div>
            </div>
          </div>

          <!-- OC + Texture -->
          <div class="grid grid-cols-2 gap-2">
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Organic carbon</span>
              <span class="block text-[15px] font-bold" style="color:var(--c-text);">{{ withUnit(soilData.properties?.organic_carbon, ' g/kg') }}</span>
              <span class="block text-[10px] mt-0.5" :style="{ color: soilData.properties?.oc_status?.color }">
                {{ soilData.properties?.oc_status?.label }}
              </span>
            </div>
            <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
              <span class="block text-[10px] uppercase tracking-wider mb-1" style="color:var(--c-muted);">Texture</span>
              <span class="block text-[15px] font-bold" style="color:var(--c-text);">{{ soilData.properties?.texture_class ?? '-' }}</span>
              <span class="block text-[10px] mt-0.5" style="color:var(--c-faint);">
                Clay {{ withUnit(soilData.properties?.clay_pct, '%') }} · Sand {{ withUnit(soilData.properties?.sand_pct, '%') }}
              </span>
            </div>
          </div>

          <!-- LULC -->
          <div v-if="lulcData" class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[10px] uppercase tracking-wider font-semibold" style="color:var(--c-muted);">LULC class</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full font-bold"
                    style="background:color-mix(in srgb, var(--c-accent) 12%, transparent); color:var(--c-accent);">
                {{ lulcLabel(lulcData.dominant_class) }}
              </span>
            </div>
            <div class="space-y-1.5">
              <div v-for="cls in lulcClasses" :key="cls.name" class="flex items-center gap-2">
                <span class="text-[11px] w-20 truncate" style="color:var(--c-muted);">{{ cls.name }}</span>
                <div class="flex-1 h-1.5 rounded-full overflow-hidden" style="background:var(--c-hover);">
                  <div class="h-full rounded-full" :style="{ width: cls.pct + '%', background: cls.color }"></div>
                </div>
                <span class="text-[11px] font-mono w-8 text-right" style="color:var(--c-text);">{{ cls.pct }}%</span>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="flex flex-col items-center gap-2 py-6">
          <p v-if="soilError" class="text-[11px] text-center max-w-[260px]" style="color:var(--c-danger-text);">{{ soilError }}</p>
          <Button label="Fetch soil data" icon="pi pi-refresh" size="small" outlined @click="fetchSoil" />
        </div>
      </section>

      <div class="border-t" style="border-color:var(--c-border);"></div>

      <!-- ── 3. DISASTER RISK ── -->
      <section>
        <h3 class="flex items-center gap-2 text-[14px] font-semibold mb-3 cursor-pointer group w-fit" style="color:var(--c-text);"
            @click="goToDetail('disaster')" title="Open full disaster risk analysis">
          <span class="material-symbols-outlined text-[18px]" style="color:var(--c-danger-text);">report</span>
          Disaster risk
          <span class="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity" style="color:var(--c-faint);">chevron_right</span>
        </h3>

        <div v-if="disasterLoading" class="flex items-center gap-2 py-6 justify-center text-[13px]" style="color:var(--c-faint);">
          <ProgressSpinner style="width:18px;height:18px;" strokeWidth="4" /> Scanning…
        </div>

        <div v-else-if="disasterData" class="space-y-2">
          <div v-for="type in disasterTypes" :key="type.key"
               class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
            <div class="flex items-center justify-between mb-1">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[16px]" :style="{ color: type.color }">
                  {{ type.icon }}
                </span>
                <span class="text-[13px] font-semibold capitalize" style="color:var(--c-text);">{{ type.key }}</span>
              </div>
              <span class="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase"
                    :style="riskBadgeStyle(getRisk(type.key))">
                {{ getRisk(type.key) }}
              </span>
            </div>
            <p class="text-[11px] leading-relaxed" style="color:var(--c-muted);">
              {{ disasterData[type.key]?.alert_message || disasterData[type.key]?.error || '-' }}
            </p>
          </div>
        </div>

        <div v-else class="flex flex-col items-center gap-2 py-6">
          <p v-if="disasterError" class="text-[11px] text-center max-w-[260px]" style="color:var(--c-danger-text);">{{ disasterError }}</p>
          <Button label="Scan for risks" icon="pi pi-search" size="small" outlined @click="fetchDisasters" />
        </div>
      </section>

      <div class="border-t" style="border-color:var(--c-border);"></div>

      <!-- ── 4. YIELD & AI RECOMMENDATIONS ── -->
      <section>
        <div class="rounded-xl border p-4 relative overflow-hidden" style="background:color-mix(in srgb, var(--c-accent) 5%, transparent); border-color:color-mix(in srgb, var(--c-accent) 20%, transparent);">
          <span class="material-symbols-outlined absolute -right-2 -top-2 text-[72px] pointer-events-none"
                style="color:color-mix(in srgb, var(--c-accent) 7%, transparent);">psychology</span>

          <h3 class="flex items-center gap-2 text-[14px] font-semibold mb-3 cursor-pointer group w-fit" style="color:var(--c-accent);"
              @click="goToDetail('yield')" title="Open full yield &amp; recommendations analysis">
            <span class="material-symbols-outlined text-[18px]">auto_awesome</span>
            AI insights
            <span class="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
          </h3>

          <div v-if="recsLoading" class="flex items-center gap-2 py-4 justify-center text-[13px]" style="color:var(--c-faint);">
            <ProgressSpinner style="width:18px;height:18px;" strokeWidth="4" /> Generating…
          </div>

          <div v-else-if="recommendations.length || yieldData">
            <!-- Yield + Health Score row -->
            <div class="flex items-center gap-4 mb-4">
              <!-- Health Ring -->
              <div v-if="healthScore !== null" class="relative w-16 h-16 shrink-0">
                <svg viewBox="0 0 64 64" class="w-16 h-16 -rotate-90">
                  <circle cx="32" cy="32" r="26" fill="none" style="stroke:var(--c-hover)" stroke-width="6" />
                  <circle cx="32" cy="32" r="26" fill="none"
                          :style="{ stroke: getHealthColor(healthScore) }" stroke-width="6"
                          stroke-dasharray="163"
                          :stroke-dashoffset="163 - (163 * healthScore / 100)"
                          stroke-linecap="round" />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span class="text-[14px] font-bold" style="color:var(--c-text);">{{ healthScore }}</span>
                  <span class="text-[9px]" style="color:var(--c-faint);">/100</span>
                </div>
              </div>
              <div>
                <p class="text-[13px] font-semibold" :style="{ color: getHealthColor(healthScore) }">{{ healthStatus }}</p>
                <p class="text-[11px]" style="color:var(--c-muted);">Farm health score</p>
                <div v-if="yieldData" class="mt-1">
                  <span class="text-[15px] font-bold" style="color:var(--c-text);">{{ yieldData.predicted_yield }}</span>
                  <span class="text-[11px] ml-1" style="color:var(--c-faint);">{{ yieldData.yield_unit }}</span>
                  <span class="text-[10px] ml-1.5 px-1.5 py-0.5 rounded-full"
                        :style="yieldData.ground_truth_validated === false
                          ? 'background:color-mix(in srgb, var(--c-yellow) 14%, transparent); color:var(--c-yellow);'
                          : 'background:color-mix(in srgb, var(--c-accent) 12%, transparent); color:var(--c-accent);'"
                        :title="yieldData.confidence_basis || ''">
                    {{ yieldData.confidence_pct }}% confidence{{
                      yieldData.ground_truth_validated === false ? ' (modelled)' : '' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Crop selector + Predict button -->
            <div v-if="!yieldData" class="flex gap-2 mb-3">
              <Select v-model="selectedCropType" :options="cropTypes" placeholder="Crop type"
                      class="flex-1 text-[12px]" size="small" />
              <Button label="Predict yield" icon="pi pi-chart-line" size="small" outlined :loading="yieldLoading" @click="fetchYield" />
            </div>

            <p v-if="yieldError || recsError" class="text-[11px] mb-3" style="color:var(--c-danger-text);">{{ yieldError || recsError }}</p>

            <!-- Recommendations -->
            <div class="space-y-2">
              <div v-for="rec in recommendations" :key="rec.title"
                   class="rounded-lg p-2.5 border-l-[3px]"
                   style="background:rgba(0,0,0,0.2);"
                   :style="{ borderColor: priorityColor(rec.priority) }">
                <div class="flex items-center gap-2 mb-1">
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :style="{ background: priorityColor(rec.priority) }"></span>
                  <span class="flex-1 text-[12px] font-semibold" style="color:var(--c-text);">{{ rec.title }}</span>
                  <span class="text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold"
                        :style="priorityBadgeStyle(rec.priority)">{{ rec.priority }}</span>
                </div>
                <p class="text-[11px] leading-relaxed" style="color:var(--c-muted);">{{ rec.detail }}</p>
              </div>
            </div>
          </div>

          <div v-else class="flex flex-col items-center gap-2 py-4">
            <p v-if="recsError || yieldError" class="text-[11px] text-center max-w-[260px]" style="color:var(--c-danger-text);">{{ recsError || yieldError }}</p>
            <div class="flex gap-2">
              <Select v-model="selectedCropType" :options="cropTypes" placeholder="Crop type"
                      class="text-[12px]" size="small" />
              <Button label="Generate" icon="pi pi-lightbulb" size="small" outlined @click="fetchBoth" />
            </div>
          </div>
        </div>
      </section>

      <div class="border-t" style="border-color:var(--c-border);"></div>

      <!-- ── 5. WEATHER ── -->
      <section>
        <h3 class="flex items-center gap-2 text-[14px] font-semibold mb-3 cursor-pointer group w-fit" style="color:var(--c-text);"
            @click="goToDetail('weather')" title="Open full weather analysis">
          <span class="material-symbols-outlined text-[18px]" style="color:var(--c-accent);">cloud</span>
          5-day outlook
          <span class="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity" style="color:var(--c-faint);">chevron_right</span>
        </h3>

        <div v-if="weatherLoading" class="flex items-center gap-2 py-6 justify-center text-[13px]" style="color:var(--c-faint);">
          <ProgressSpinner style="width:18px;height:18px;" strokeWidth="4" /> Fetching weather…
        </div>

        <div v-else-if="weatherForecast.length" class="space-y-3">
          <!-- Forecast Strip -->
          <div class="rounded-xl border p-3" style="background:var(--c-panel); border-color:var(--c-border);">
            <div class="flex justify-between">
              <div v-for="day in weatherForecast" :key="day.date"
                   class="flex flex-col items-center gap-1 px-1">
                <span class="text-[10px]" style="color:var(--c-muted);">{{ day.day }}</span>
                <span class="material-symbols-outlined text-[20px]" :style="{ color: day.iconColor }">
                  {{ day.icon }}
                </span>
                <span class="text-[12px] font-bold" style="color:var(--c-text);">{{ day.temp }}°</span>
                <span class="text-[9px]" style="color:var(--c-faint);">{{ day.rain }}mm</span>
              </div>
            </div>
          </div>

          <!-- Suitability note -->
          <div v-if="plantingAdvice" class="flex items-start gap-2.5 rounded-lg p-3 border"
               style="background:rgba(5,102,217,0.08); border-color:rgba(5,102,217,0.25);">
            <span class="material-symbols-outlined text-[16px] mt-0.5" style="color:var(--c-info);">info</span>
            <p class="text-[11px] leading-relaxed" style="color:var(--c-text);">
              {{ plantingAdvice }}
            </p>
          </div>
        </div>

        <div v-else class="flex flex-col items-center gap-2 py-6">
          <p v-if="weatherError" class="text-[11px] text-center max-w-[260px]" style="color:var(--c-danger-text);">{{ weatherError }}</p>
          <Button label="Load weather" icon="pi pi-cloud" size="small" outlined @click="fetchWeather" />
        </div>
      </section>

      <!-- Bottom spacer for action bar -->
      <div class="h-16"></div>
    </div>

    <!-- ── FOOTER ACTION BAR ──────────────────────────────────── -->
    <div class="shrink-0 flex gap-2 p-3 border-t" style="border-color:var(--c-border); background:var(--c-inset);">
      <ExportAnalysisButton :build-report="buildReport" class="flex-1"
              style="background:var(--c-accent-solid); color:var(--c-on-accent); border:none; font-weight:600;" />
      <Button icon="pi pi-share-alt" outlined title="Copy link to this analysis" @click="copyLink" style="border-color:var(--c-border); color:var(--c-muted); width:44px;" />
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { cssVar } from '@/composables/useTheme'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { Line } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js'
import Button from 'primevue/button'
import Select from 'primevue/select'
import ProgressSpinner from 'primevue/progressspinner'
import ExportAnalysisButton from '@/components/ExportAnalysisButton.vue'
import { fmt, section, table } from '@/utils/analysisExport'
import {
  getNdvi, getNdviTrend, getNdviChange,
  getSoilProfile, getFeatureRecommendation,
  predictYield, getDisasterScan,
  getLulcClassify, getWeatherSummary
} from '@/services/api'
import { ok, lulcLabel, lulcClasses as readLulc, hotspotCells, forecastDays, hazardRisk } from '@/utils/analytics'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const props = defineProps({
  layerUuid:   String,
  projectUuid: String,
  feature:     Object,
})
defineEmits(['close'])

const router = useRouter()
const toast  = useToast()

const detailRoute = (metric) => ({
  name: 'AnalyticDetail',
  params: {
    projectUuid: props.projectUuid,
    metric,
    layerUuid: props.layerUuid,
    gid: props.feature.id,
  },
})

function goToDetail(metric) {
  if (!props.layerUuid || props.feature?.id == null) return
  router.push(detailRoute(metric))
}

async function copyLink() {
  const url = window.location.origin + router.resolve(detailRoute('vegetation')).href
  try {
    await navigator.clipboard.writeText(url)
    toast.add({ severity: 'success', summary: 'Link copied', detail: 'Anyone with access to this project can open it.', life: 3000 })
  } catch {
    toast.add({ severity: 'info', summary: 'Copy this link', detail: url, life: 15000 })
  }
}

// ── State ──────────────────────────────────────────────────────
const ndviData       = ref(null)
const ndviTrend      = ref([])
const ndviChange     = ref(null)
const soilData       = ref(null)
const lulcData       = ref(null)
const recommendations = ref([])
const healthScore    = ref(null)
const healthStatus   = ref('')
const yieldData      = ref(null)
const disasterData   = ref(null)
const weatherForecast = ref([])
const hotspot         = ref(null)
const weatherSummary  = ref(null)

const selectedCropType = ref('maize')
const cropTypes = ['maize', 'tea', 'beans', 'sugarcane']

const ndviLoading     = ref(false)
const soilLoading     = ref(false)
const recsLoading     = ref(false)
const yieldLoading    = ref(false)
const disasterLoading = ref(false)
const weatherLoading  = ref(false)

const ndviError     = ref('')
const soilError     = ref('')
const recsError     = ref('')
const yieldError    = ref('')
const disasterError = ref('')
const weatherError  = ref('')

function describeError(e) {
  return e.response?.data?.error || e.message || 'Request failed'
}

// Reset + auto-fetch on feature change
watch(() => props.feature, () => {
  ndviData.value = null; ndviTrend.value = []; ndviChange.value = null
  soilData.value = null; lulcData.value = null
  recommendations.value = []; healthScore.value = null
  yieldData.value = null; disasterData.value = null
  weatherForecast.value = []; weatherSummary.value = null; hotspot.value = null
  ndviError.value = ''; soilError.value = ''; recsError.value = ''
  yieldError.value = ''; disasterError.value = ''; weatherError.value = ''

  const crop = String(props.feature?.properties?.crop_type || '').toLowerCase()
  selectedCropType.value = cropTypes.includes(crop) ? crop : 'maize'

  fetchNdvi()
  fetchSoil()
  fetchDisasters()
  fetchRecommendations()
  fetchWeather()
}, { immediate: true })

// ── Fetchers ───────────────────────────────────────────────────
async function fetchNdvi() {
  if (!props.layerUuid || !props.feature?.id) return
  ndviLoading.value = true
  ndviError.value = ''
  try {
    // The trend and change are extras: losing one must not hide the reading.
    const [ndviRes, trendRes, changeRes] = await Promise.allSettled([
      getNdvi(props.layerUuid, props.feature.id),
      getNdviTrend(props.layerUuid, props.feature.id, 90),
      getNdviChange(props.layerUuid, props.feature.id, 30),
    ])
    if (trendRes.status === 'fulfilled')  ndviTrend.value  = trendRes.value.data.series || []
    if (changeRes.status === 'fulfilled') ndviChange.value = changeRes.value.data
    if (ndviRes.status === 'rejected') throw ndviRes.reason
    ndviData.value = ok(ndviRes.value)
  } catch (e) { console.error('NDVI', e); ndviError.value = describeError(e) }
  finally { ndviLoading.value = false }
}

async function fetchSoil() {
  if (!props.layerUuid || !props.feature?.id) return
  soilLoading.value = true
  soilError.value = ''
  try {
    const [soilRes, lulcRes] = await Promise.allSettled([
      getSoilProfile(props.layerUuid, props.feature.id),
      getLulcClassify(props.layerUuid, props.feature.id),
    ])
    if (lulcRes.status === 'fulfilled' && lulcRes.value.data.success !== false) lulcData.value = lulcRes.value.data
    if (soilRes.status === 'rejected') throw soilRes.reason
    soilData.value = ok(soilRes.value)
  } catch (e) { console.error('Soil', e); soilError.value = describeError(e) }
  finally { soilLoading.value = false }
}

async function fetchRecommendations() {
  if (!props.layerUuid || !props.feature?.id) return
  recsLoading.value = true
  recsError.value = ''
  try {
    const cropType = props.feature?.properties?.crop_type || selectedCropType.value
    const res = await getFeatureRecommendation(props.layerUuid, props.feature.id, { crop_type: cropType })
    ok(res)
    recommendations.value = res.data.recommendations || []
    hotspot.value = res.data.raw?.hotspot || null
    healthScore.value  = res.data.health_score
    healthStatus.value = res.data.health_status
  } catch (e) { console.error('Recs', e); recsError.value = describeError(e) }
  finally { recsLoading.value = false }
}

async function fetchYield() {
  if (!props.layerUuid || !props.feature?.id) return
  yieldLoading.value = true
  yieldError.value = ''
  try {
    const res = await predictYield(props.layerUuid, props.feature.id, { crop_type: selectedCropType.value })
    yieldData.value = ok(res)
  } catch (e) { console.error('Yield', e); yieldError.value = describeError(e) }
  finally { yieldLoading.value = false }
}

async function fetchDisasters() {
  if (!props.layerUuid || !props.feature?.id) return
  disasterLoading.value = true
  disasterError.value = ''
  try {
    const res = await getDisasterScan(props.layerUuid, props.feature.id)
    disasterData.value = ok(res)
  } catch (e) { console.error('Disasters', e); disasterError.value = describeError(e) }
  finally { disasterLoading.value = false }
}

async function fetchWeather() {
  if (!props.projectUuid) return
  weatherLoading.value = true
  weatherError.value = ''
  try {
    // The summary already carries the forecast; no need to request it twice.
    const summary = ok(await getWeatherSummary(props.projectUuid))
    weatherSummary.value = summary
    if (summary.forecast?.success === false) throw new Error(summary.forecast.error)
    weatherForecast.value = forecastDays(summary.forecast).map(d => ({
      ...d, icon: weatherIcon(d.condition), iconColor: weatherIconColor(d.condition),
    }))
  } catch (e) { console.error('Weather', e); weatherError.value = describeError(e) }
  finally { weatherLoading.value = false }
}

async function fetchBoth() {
  await Promise.all([fetchRecommendations(), fetchYield()])
}

// ── Export ─────────────────────────────────────────────────────
// Everything currently loaded in the panel, in the shape utils/analysisExport.js
// turns into a PDF or CSV. Sections that haven't been fetched are left out.
function buildReport() {
  const p = props.feature?.properties || {}
  const ndvi = ndviData.value
  const soil = soilData.value
  const lulc = lulcData.value
  const y = yieldData.value
  const pct = (v) => (v == null ? null : `${v}%`)

  return {
    title: 'Field analysis',
    subtitle: p.farm_name || p.name || `Feature ${props.feature?.id ?? ''}`.trim(),
    meta: [
      ['Feature ID', props.feature?.id],
      ['Crop', p.crop_type],
      ['Area', p.area_ha != null ? `${p.area_ha} ha` : null],
      ['Owner', p.owner],
    ],
    sections: [
      section('Vegetation health', ndvi ? [
        ['NDVI', fmt(ndvi.ndvi, 3)],
        ['NDVI status', getNdviLabel(ndvi.ndvi)],
        ['SAVI (soil adjusted)', fmt(ndvi.savi, 3)],
        ['NDWI (water index)', fmt(ndvi.ndwi, 3)],
        ['LAI (leaf area index)', fmt(ndvi.lai, 3)],
        ['30-day trend', ndviChange.value?.trend],
      ] : [], [
        table('NDVI trend (90 days)', ['Date', 'NDVI'], ndviTrend.value.map(d => [d.date, fmt(d.ndvi, 3)])),
      ]),
      section('Soil', soil ? [
        ['Surface moisture', pct(soil.moisture?.surface_pct)],
        ['Moisture status', soil.moisture?.status?.label],
        ['pH', soil.properties?.ph_estimate],
        ['pH status', soil.properties?.ph_status?.label],
        ['Organic carbon', soil.properties?.organic_carbon != null ? `${soil.properties.organic_carbon} g/kg` : null],
        ['Organic carbon status', soil.properties?.oc_status?.label],
        ['Texture', soil.properties?.texture_class],
        ['Clay', pct(soil.properties?.clay_pct)],
        ['Sand', pct(soil.properties?.sand_pct)],
      ] : []),
      section('Land cover', lulc ? [['Dominant class', lulcLabel(lulc.dominant_class)]] : [], [
        table('Class shares', ['Class', 'Share'],
            readLulc(lulc, 9).map(cls => [cls.name, `${cls.pct}%`])),
      ]),
      section('Disaster risk', [], [
        table('Disaster risk', ['Hazard', 'Risk', 'Assessment'], disasterData.value
            ? disasterTypes.map(t => [capitalize(t.key), getRisk(t.key), disasterData.value[t.key]?.alert_message])
            : []),
      ]),
      section('Yield & farm health', [
        ['Farm health score', healthScore.value != null ? `${healthScore.value} / 100` : null],
        ['Health status', healthScore.value != null ? healthStatus.value : null],
        ['Predicted yield', y ? `${y.predicted_yield} ${y.yield_unit}` : null],
        ['Confidence', y?.confidence_pct != null
            ? `${y.confidence_pct}%${y.ground_truth_validated === false ? ' (modelled)' : ''}` : null],
        ['Confidence basis', y?.confidence_basis],
      ]),
      section('Recommendations', [], [
        table('Recommendations', ['Priority', 'Recommendation', 'Detail'],
            recommendations.value.map(r => [r.priority, r.title, r.detail])),
      ]),
      section('Weather outlook', [['Planting window', plantingAdvice.value]], [
        table('5-day forecast', ['Date', 'Day', 'Max temp (°C)', 'Rain (mm)'],
            weatherForecast.value.map(d => [d.date, d.day, d.temp, d.rain])),
      ]),
    ],
  }
}

// ── Computed helpers ───────────────────────────────────────────
const indices = computed(() => [
  { key: 'ndvi', label: 'NDVI',  color: 'var(--c-accent)', sub: getNdviLabel(ndviData.value?.ndvi) },
  { key: 'savi', label: 'SAVI',  color: 'var(--c-yellow)', sub: 'Soil adjusted' },
  { key: 'ndwi', label: 'NDWI',  color: 'var(--c-blue)', sub: 'Water index' },
  { key: 'lai',  label: 'LAI',   color: 'var(--c-violet)', sub: 'Leaf area index' },
])

const currentTemp    = computed(() => weatherSummary.value?.current?.temperature?.current)
const plantingAdvice = computed(() => weatherSummary.value?.forecast?.planting_window?.message)
const stressCells    = computed(() => hotspotCells(hotspot.value))
const lulcClasses    = computed(() => readLulc(lulcData.value, 5))

const withUnit = (v, unit) => (v == null ? '-' : `${v}${unit}`)

const zonalStats = computed(() => ndviData.value ? [
  { label: 'Mean NDVI', value: ndviData.value.ndvi?.toFixed(3) },
  { label: 'SAVI',      value: ndviData.value.savi?.toFixed(3) },
  { label: 'NDWI',      value: ndviData.value.ndwi?.toFixed(3) },
] : [])

const trendChartData = computed(() => ({
  labels: ndviTrend.value.map(d => d.date?.slice(5)),
  datasets: [{
    label: 'NDVI',
    data: ndviTrend.value.map(d => d.ndvi),
    borderColor: cssVar('--c-accent'),
    backgroundColor: cssVar('--c-accent', 0.08),
    fill: true, tension: 0.4, pointRadius: 2,
    pointBackgroundColor: cssVar('--c-accent'),
  }]
}))

const trendChartOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') } },
    y: { ticks: { color: cssVar('--c-faint'), font: { size: 9 } }, grid: { color: cssVar('--c-border-soft') }, min: 0, max: 1 },
  }
}))

const trendBadgeStyle = computed(() => {
  const t = ndviChange.value?.trend
  if (t === 'improving') return 'background:color-mix(in srgb, var(--c-accent) 15%, transparent); color:var(--c-accent);'
  if (!t || t === 'stable') return 'background:color-mix(in srgb, var(--c-faint) 15%, transparent); color:var(--c-muted);'
  return 'background:color-mix(in srgb, var(--c-danger-text) 15%, transparent); color:var(--c-danger-text);'
})

const overallRiskColor = computed(() => {
  const r = disasterData.value?.overall_risk
  if (!r || r === 'unknown') return 'var(--c-muted)'
  if (r === 'none')       return 'var(--c-accent)'
  if (r === 'low')        return 'var(--c-accent)'
  if (r === 'medium')     return 'var(--c-warn)'
  return 'var(--c-danger-text)'
})

const disasterTypes = [
  { key: 'flood',   icon: 'water',              color: 'var(--c-blue)' },
  { key: 'drought', icon: 'wb_sunny',            color: 'var(--c-warn)' },
  { key: 'fire',    icon: 'local_fire_department', color: 'var(--c-danger-text)' },
]

// ── Style helpers ──────────────────────────────────────────────
function riskBadgeStyle(risk) {
  if (!risk || risk === 'none' || risk === 'no data') return 'background:color-mix(in srgb, var(--c-faint) 15%, transparent); color:var(--c-muted);'
  if (risk === 'low')           return 'background:color-mix(in srgb, var(--c-accent) 15%, transparent); color:var(--c-accent);'
  if (risk === 'medium')        return 'background:color-mix(in srgb, var(--c-warn) 15%, transparent); color:var(--c-warn);'
  return 'background:color-mix(in srgb, var(--c-danger-text) 15%, transparent); color:var(--c-danger-text);'
}

function priorityColor(p) {
  return { critical: 'var(--c-danger-text)', high: 'var(--c-orange)', medium: 'var(--c-warn)', low: 'var(--c-accent)' }[p] || 'var(--c-accent)'
}

function priorityBadgeStyle(p) {
  const c = priorityColor(p)
  return `background:color-mix(in srgb, ${c} 13%, transparent); color:${c};`
}

function getHealthColor(v) {
  if (v == null) return 'var(--c-faint)'
  if (v >= 70) return 'var(--c-accent)'
  if (v >= 50) return 'var(--c-warn)'
  return 'var(--c-danger-text)'
}

function getNdviLabel(v) {
  if (v == null) return '-'
  if (v >= 0.6) return 'Healthy'
  if (v >= 0.4) return 'Moderate'
  return 'Stressed'
}

function getRisk(type) {
  return hazardRisk(disasterData.value, type)
}

function weatherIcon(condition = '') {
  const c = condition.toLowerCase()
  if (c.includes('rain'))  return 'rainy'
  if (c.includes('cloud')) return 'partly_cloudy_day'
  if (c.includes('storm')) return 'thunderstorm'
  return 'sunny'
}

function weatherIconColor(condition = '') {
  const c = condition.toLowerCase()
  if (c.includes('rain'))  return 'var(--c-info)'
  if (c.includes('storm')) return 'var(--c-danger-text)'
  return 'var(--c-accent)'
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}
</script>

<style scoped>
::-webkit-scrollbar { width: 3px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--c-border); border-radius: 10px; }
</style>
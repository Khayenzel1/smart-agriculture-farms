// Shared readers for the analytics endpoints, used by the map's AnalyticsPanel,
// the detail pages and the field reports, so they all interpret a response alike.

/**
 * Response body, or throw. Satellite and weather endpoints answer 200 with
 * `{ success: false, error }` when there is simply no data for a place.
 */
export function ok(res) {
    if (res.data?.success === false) throw new Error(res.data.error || 'No data available')
    return res.data
}

const LULC_COLORS = {
    crops: '#4be277', trees: '#22c55e', grass: '#a3e635', shrub_and_scrub: '#facc15',
    flooded_vegetation: '#60a5fa', built: '#9ca3af', bare: '#d97706',
    snow_and_ice: '#e0e7ff', water: '#3b82f6',
}

export function lulcLabel(name) {
    const text = (name || '').replaceAll('_', ' ')
    return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Land cover classes, largest first. The API's shares are already percentages. */
export function lulcClasses(lulc, limit = 6) {
    return Object.entries(lulc?.class_probabilities || {})
        .map(([key, share]) => ({ name: lulcLabel(key), pct: Math.round(share), color: LULC_COLORS[key] || 'var(--c-accent)' }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, limit)
}

const LULC_SHARES = {
    crop_pct: 'crops', tree_pct: 'trees', grass_pct: 'grass', shrub_pct: 'shrub_and_scrub',
    flooded_veg_pct: 'flooded_vegetation', built_pct: 'built', bare_pct: 'bare',
    snow_pct: 'snow_and_ice', water_pct: 'water',
}

/** How much of the area each class covers, largest first, leaving out absent ones. */
export function lulcBreakdownOf(statistics) {
    return Object.entries(LULC_SHARES)
        .map(([key, name]) => ({ label: lulcLabel(name), percentage: statistics?.[key] || 0, color: LULC_COLORS[name] }))
        .filter(c => c.percentage > 0)
        .sort((a, b) => b.percentage - a.percentage)
}

/** The measured stress grid as coloured cells; empty when there is none. */
export function hotspotCells(hotspot) {
    return (hotspot?.hotspots || []).map(({ ndvi }) => {
        if (ndvi == null) return { value: 'No data', color: 'var(--c-hover)', opacity: 1 }
        return {
            value: ndvi.toFixed(2),
            color: ndvi >= 0.5 ? 'var(--c-accent)' : ndvi >= 0.3 ? 'var(--c-warn)' : 'var(--c-danger-text)',
            opacity: 0.9,
        }
    })
}

/** Unit a crop's yield is given in; matches the API. Cane is weighed per farm. */
export function yieldUnit(crop) {
    return (crop || '').toLowerCase() === 'sugarcane' ? 'tonnes/farm' : 'bags/acre'
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function forecastDays(forecast, limit = 5) {
    return (forecast?.forecast || []).slice(0, limit).map(d => ({
        date: d.date,
        day:  DAYS[parseDate(d.date).getDay()],
        temp: Math.round(d.temp_max),
        rain: d.rainfall_mm,
        condition: d.description || '',
    }))
}

/** Risk level for one hazard of a disaster scan; 'no data' if its check failed. */
export function hazardRisk(scan, type) {
    const result = scan?.[type]
    if (!result || result.success === false) return 'no data'
    return result[`${type}_risk`] || 'none'
}

/** A calendar date ('2026-05-01') as local midnight, not UTC. */
export function parseDate(value) {
    if (value instanceof Date) return value
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number)
    return new Date(y, m - 1, d)
}

/** Calendar date the user picked. toISOString() would give the day before in Kenya. */
export function toISODate(value) {
    const d = parseDate(value)
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

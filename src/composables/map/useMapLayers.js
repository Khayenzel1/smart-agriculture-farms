import bbox from '@turf/bbox'
import { getFeatures } from '@/services/api'
import { getLayerColor } from '@/utils/layerColors'

const MAX_FEATURES_PER_LAYER = 5000

const sourceId  = (uuid) => `src-${uuid}`
const fillId    = (uuid) => `lyr-${uuid}-fill`
const outlineId = (uuid) => `lyr-${uuid}-outline`
const lineId    = (uuid) => `lyr-${uuid}-line`
const circleId  = (uuid) => `lyr-${uuid}-circle`

// The API can emit bare NaN/Infinity for numeric attributes (Python's JSON
// encoder allows them). That is not valid JSON, so axios hands the body back as
// a string and the layer would silently load as empty. Null them out and parse.
function parseLenient(body) {
    if (typeof body !== 'string') return body
    return JSON.parse(body.replace(/([:[,]\s*)(-?Infinity|NaN)\b/g, '$1null'))
}

// A layer whose coordinates are not lon/lat (uploaded in a projected CRS such as
// UTM) can't be drawn, and would make fitBounds throw for every other layer too.
function outsideLonLat(box) {
    if (!box || box.some(v => !Number.isFinite(v))) return true
    const [minX, minY, maxX, maxY] = box
    return minX < -180 || maxX > 180 || minY < -90 || maxY > 90
}

// Why a layer that loaded without error still shows nothing, or null if it is drawable.
function diagnose(geojson, total) {
    if (!geojson.features.length) {
        return total > 0
            ? `This layer has ${total} record(s) but none of them has a geometry.`
            : 'This layer has no features yet. Upload data or draw a feature to see it on the map.'
    }
    if (outsideLonLat(bbox(geojson))) {
        return 'The coordinates in this layer are not longitude/latitude, so it cannot be drawn. '
            + 'It was probably uploaded in a projected coordinate system (e.g. UTM). '
            + 'Re-export the file as WGS84 (EPSG:4326) and upload it again.'
    }
    return null
}

export function useMapLayers(getMap, whenReady) {
    // uuid -> { geojson, allLayerIds, interactiveLayerIds, problem }
    const registry      = new Map()
    const layerIdToUuid = new Map()

    async function fetchAllFeatures(layerUuid) {
        let page = 1
        let all  = []
        let pagination = null
        do {
            const res = await getFeatures(layerUuid, { page, page_size: 1000 })
            const geoJson = parseLenient(res.data)
            if (!geoJson || !Array.isArray(geoJson.features)) {
                throw new Error('The server returned an unexpected response for this layer.')
            }
            all = all.concat(geoJson.features || [])
            pagination = geoJson.pagination
            page += 1
        } while (pagination?.has_next && all.length < MAX_FEATURES_PER_LAYER)

        if (pagination?.has_next) {
            console.warn(`Layer ${layerUuid}: more than ${MAX_FEATURES_PER_LAYER} features, truncating for map display`)
        }
        return {
            geojson: { type: 'FeatureCollection', features: all },
            total: pagination?.total_features ?? all.length,
        }
    }

    function addStyleLayers(map, layer) {
        const uuid  = layer.uuid
        const type  = (layer.geometry_type || '').toUpperCase()
        const color = getLayerColor(uuid)

        let allLayerIds, interactiveLayerIds

        if (type.includes('POLYGON')) {
            map.addLayer({ id: fillId(uuid), type: 'fill', source: sourceId(uuid),
                paint: { 'fill-color': color, 'fill-opacity': 0.15 } })
            map.addLayer({ id: outlineId(uuid), type: 'line', source: sourceId(uuid),
                paint: { 'line-color': color, 'line-width': 2 } })
            allLayerIds = [fillId(uuid), outlineId(uuid)]
            interactiveLayerIds = [fillId(uuid)]
        } else if (type.includes('LINE')) {
            map.addLayer({ id: lineId(uuid), type: 'line', source: sourceId(uuid),
                paint: { 'line-color': color, 'line-width': 3 } })
            allLayerIds = [lineId(uuid)]
            interactiveLayerIds = [lineId(uuid)]
        } else {
            map.addLayer({ id: circleId(uuid), type: 'circle', source: sourceId(uuid),
                paint: { 'circle-radius': 6, 'circle-color': color, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } })
            allLayerIds = [circleId(uuid)]
            interactiveLayerIds = [circleId(uuid)]
        }

        allLayerIds.forEach(id => layerIdToUuid.set(id, uuid))

        // Keep the highlight ring above every newly added data layer.
        if (map.getLayer('highlight-outline')) map.moveLayer('highlight-outline')
        if (map.getLayer('highlight-circle')) map.moveLayer('highlight-circle')

        return { allLayerIds, interactiveLayerIds }
    }

    function removeStyleLayers(map, uuid) {
        [fillId(uuid), outlineId(uuid), lineId(uuid), circleId(uuid)].forEach(id => {
            if (map.getLayer(id)) map.removeLayer(id)
            layerIdToUuid.delete(id)
        })
    }

    async function addOrUpdateLayer(layer) {
        const { geojson: fetched, total } = await fetchAllFeatures(layer.uuid)
        const problem = diagnose(fetched, total)
        // Undrawable coordinates are kept out of the map source entirely.
        const undrawable = !!problem && (fetched.features.length > 0 || total > 0)
        const geojson = problem && fetched.features.length
            ? { type: 'FeatureCollection', features: [] }
            : fetched

        await new Promise(resolve => whenReady(resolve))
        const map = getMap()

        const existing = registry.get(layer.uuid)
        if (existing) {
            map.getSource(sourceId(layer.uuid))?.setData(geojson)
            existing.geojson = geojson
            existing.problem = problem
            existing.undrawable = undrawable
        } else {
            map.addSource(sourceId(layer.uuid), { type: 'geojson', data: geojson })
            const { allLayerIds, interactiveLayerIds } = addStyleLayers(map, layer)
            registry.set(layer.uuid, { geojson, allLayerIds, interactiveLayerIds, problem, undrawable })
        }
        return geojson
    }

    function refreshLayer(uuid) {
        return addOrUpdateLayer({ uuid })
    }

    function removeLayer(uuid) {
        const map = getMap()
        if (!registry.has(uuid)) return
        removeStyleLayers(map, uuid)
        if (map.getSource(sourceId(uuid))) map.removeSource(sourceId(uuid))
        registry.delete(uuid)
    }

    function setLayerVisibility(uuid, visible) {
        const map = getMap()
        const entry = registry.get(uuid)
        if (!entry) return
        entry.allLayerIds.forEach(id => map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none'))
    }

    function getRegisteredUuids() {
        return Array.from(registry.keys())
    }

    /** Why a loaded layer shows nothing on the map, or null if it is fine. */
    function getLayerProblem(uuid, { ignoreEmpty = false } = {}) {
        const entry = registry.get(uuid)
        if (!entry?.problem) return null
        // An empty layer is normal; "undrawable" means it had features we dropped.
        if (ignoreEmpty && !entry.undrawable) return null
        return entry.problem
    }

    function getLayerFeatures(uuid) {
        return registry.get(uuid)?.geojson.features || []
    }

    function getLayerBbox(uuid) {
        const geojson = registry.get(uuid)?.geojson
        if (!geojson?.features?.length) return null
        return bbox(geojson)
    }

    function getAllBbox() {
        const features = Array.from(registry.values()).flatMap(e => e.geojson.features)
        if (!features.length) return null
        return bbox({ type: 'FeatureCollection', features })
    }

    function queryFeaturesAt(point) {
        const map = getMap()
        const layers = Array.from(registry.values()).flatMap(e => e.interactiveLayerIds)
        if (!layers.length) return null

        const hits = map.queryRenderedFeatures(point, { layers })
        if (!hits.length) return null

        const { id: gid, layer } = hits[0]
        const layerUuid = layerIdToUuid.get(layer.id)
        // MapLibre hands back the shape as drawn: clipped to a map tile and
        // simplified for the zoom. Saving an edit of that would damage the
        // stored geometry, so return the original feature instead.
        const original = getLayerFeatures(layerUuid).find(f => f.id === gid)
        if (!original) return null
        return { layerUuid, gid, properties: original.properties, geometry: original.geometry }
    }

    return {
        addOrUpdateLayer, refreshLayer, removeLayer,
        setLayerVisibility,
        getLayerFeatures, getLayerBbox, getAllBbox, getRegisteredUuids, getLayerProblem,
        queryFeaturesAt,
    }
}

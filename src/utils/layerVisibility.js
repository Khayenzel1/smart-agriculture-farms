// Which layers are switched off, remembered on this device so the choice made
// in Layer Management and the one made on the map are the same choice.
const KEY = 'hiddenLayers'

/** { [layerUuid]: false } for every hidden layer. */
export function loadLayerVisibility() {
    try {
        return JSON.parse(localStorage.getItem(KEY)) || {}
    } catch {
        return {}
    }
}

export function saveLayerVisibility(uuid, visible) {
    const hidden = loadLayerVisibility()
    if (visible) delete hidden[uuid]
    else hidden[uuid] = false
    try { localStorage.setItem(KEY, JSON.stringify(hidden)) } catch { /* private mode */ }
}

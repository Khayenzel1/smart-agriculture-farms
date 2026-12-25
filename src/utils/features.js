/** What to call a feature: its own name when it has one, else its ID. */
export function featureLabel(feature) {
    const p = feature?.properties || {}
    return p.farm_name || p.name || `Feature ${feature?.id ?? ''}`.trim()
}

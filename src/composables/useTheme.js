import { ref } from 'vue'

const KEY = 'theme'

function stored() {
    try {
        const v = localStorage.getItem(KEY)
        return v === 'dark' || v === 'light' ? v : null
    } catch {
        return null
    }
}

// Module-level so every component that calls useTheme() shares one value.
// Light unless the user has chosen dark on this device.
const theme = ref(stored() || 'light')

function apply(value) {
    document.documentElement.dataset.theme = value
}
apply(theme.value)

/** Light/dark theme, remembered per device. See src/style.css for the palette. */
export function useTheme() {
    function setTheme(value) {
        theme.value = value === 'dark' ? 'dark' : 'light'
        apply(theme.value)
        try { localStorage.setItem(KEY, theme.value) } catch { /* private mode: lasts for this visit */ }
    }
    const toggleTheme = () => setTheme(theme.value === 'dark' ? 'light' : 'dark')
    return { theme, setTheme, toggleTheme }
}

/**
 * Resolve a palette variable to a concrete colour, for consumers that can't
 * read CSS variables (Chart.js draws on a canvas). Reads the theme ref, so a
 * computed() that calls this re-runs when the theme is toggled.
 * `alpha` (0-1) is appended as a hex alpha channel.
 */
export function cssVar(name, alpha) {
    void theme.value
    const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    if (alpha == null) return hex
    return hex + Math.round(alpha * 255).toString(16).padStart(2, '0')
}

/** A faint wash of a CSS colour (hex or var()), for badge backgrounds. */
export function tint(color, pct = 13) {
    return `color-mix(in srgb, ${color} ${pct}%, transparent)`
}

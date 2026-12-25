const KENYA = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
})

/** A saved time as 'YYYY-MM-DD HH:MM' in Kenya. The API sends UTC without saying so. */
export function savedTime(value) {
    const date = new Date(`${String(value).replace(' ', 'T')}Z`)
    if (isNaN(date)) return '-'
    const p = Object.fromEntries(KENYA.formatToParts(date).map(({ type, value }) => [type, value]))
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
}

/** The Kenyan date of a saved time, 'YYYY-MM-DD'. */
export const savedDate = (value) => savedTime(value).slice(0, 10)

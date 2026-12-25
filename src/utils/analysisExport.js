import { APP_NAME } from '@/constants/brand'

/**
 * Export a feature's analysis as CSV or PDF.
 *
 * Both exporters take the same plain "report" object, so a view only has to
 * describe what it is showing once:
 *
 *   {
 *     title:    'Field analysis',
 *     subtitle: 'North Block',                       // usually the feature name
 *     meta:     [['Feature ID', 12], ['Crop', 'maize']],
 *     sections: [{
 *       title:  'Vegetation health',
 *       rows:   [['NDVI', '0.712'], ...],            // label / value pairs
 *       tables: [{ title: 'NDVI trend', columns: ['Date', 'NDVI'], rows: [[...], ...] }],
 *     }],
 *   }
 *
 * Use section() / table() below to build these: they drop empty rows, tables
 * and sections, so a report only contains what has actually been loaded.
 */

const MISSING = '-'

/** Format a value for a report cell; numbers can be fixed to `digits` places. */
export function fmt(value, digits) {
    if (value === null || value === undefined || value === '') return MISSING
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return MISSING
        return digits == null ? String(value) : value.toFixed(digits)
    }
    return String(value)
}

/** A table, or null when it has no rows. */
export function table(title, columns, rows) {
    return rows?.length ? { title, columns, rows } : null
}

/**
 * A section, or null when it would be empty. `rows` whose value is missing are
 * dropped, as are null tables.
 */
export function section(title, rows = [], tables = []) {
    const keptRows = rows.filter(r => r && r[1] !== null && r[1] !== undefined && r[1] !== '' && r[1] !== MISSING)
    const keptTables = tables.filter(Boolean)
    return keptRows.length || keptTables.length ? { title, rows: keptRows, tables: keptTables } : null
}

/** True when the report has at least one non-empty section. */
export function hasContent(report) {
    return !!report?.sections?.some(Boolean)
}

function fileBase(report) {
    const slug = String(report.subtitle || report.title || 'analysis')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'analysis'
    return `analysis-${slug}-${new Date().toISOString().slice(0, 10)}`
}

function download(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ── CSV ────────────────────────────────────────────────────────
function csvCell(value) {
    let s = fmt(value)
    if (s === MISSING) s = ''
    // Farm names and notes are user-entered: stop a spreadsheet treating one
    // that starts with = + - @ as a formula. Plain numbers are left alone.
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportAnalysisCsv(report) {
    const lines = []
    const push = (...cells) => lines.push(cells.map(csvCell).join(','))

    push(report.title, report.subtitle || '')
    for (const [k, v] of report.meta || []) push(k, v)
    push('Generated', new Date().toLocaleString())

    for (const s of report.sections.filter(Boolean)) {
        lines.push('')
        push(s.title)
        for (const [k, v] of s.rows) push(k, v)
        for (const t of s.tables) {
            if (s.rows.length || t !== s.tables[0]) lines.push('')
            if (t.title && t.title !== s.title) push(t.title)
            push(...t.columns)
            for (const r of t.rows) push(...r)
        }
    }

    // BOM so Excel opens it as UTF-8.
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    download(blob, `${fileBase(report)}.csv`)
}

// ── PDF ────────────────────────────────────────────────────────
// The built-in PDF fonts only cover Latin-1, so swap the few symbols the app
// uses and drop anything else outside that range (emoji etc.).
function pdfText(value) {
    return fmt(value)
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/→/g, 'to')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/…/g, '...')
        .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
}

export async function exportAnalysisPdf(report) {
    // Loaded on demand: the PDF library is large and most visits never export.
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
    ])

    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    const margin = 40
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const GREEN = [21, 128, 61]
    const INK = [15, 23, 42]
    const MUTED = [100, 116, 139]
    let y = margin

    const ensureRoom = (needed) => {
        if (y + needed > pageH - margin) { doc.addPage(); y = margin }
    }

    // Header
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...INK)
    doc.text(pdfText(report.title), margin, y + 6)
    y += 26
    if (report.subtitle) {
        doc.setFontSize(13).setTextColor(...GREEN)
        doc.text(pdfText(report.subtitle), margin, y)
        y += 18
    }
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...MUTED)
    const meta = [...(report.meta || []), ['Generated', new Date().toLocaleString()]]
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .map(([k, v]) => `${k}: ${pdfText(v)}`)
    for (const line of doc.splitTextToSize(meta.join('   |   '), pageW - margin * 2)) {
        doc.text(line, margin, y)
        y += 12
    }
    y += 4
    doc.setDrawColor(213, 220, 230).line(margin, y, pageW - margin, y)
    y += 18

    const tableDefaults = {
        margin: { left: margin, right: margin },
        styles: { font: 'helvetica', fontSize: 9, cellPadding: 4, textColor: INK, lineColor: [226, 232, 240], lineWidth: 0.5, overflow: 'linebreak' },
        headStyles: { fillColor: GREEN, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 247, 250] },
    }

    for (const s of report.sections.filter(Boolean)) {
        ensureRoom(60)
        doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...INK)
        doc.text(pdfText(s.title), margin, y)
        y += 8

        if (s.rows.length) {
            autoTable(doc, {
                ...tableDefaults,
                startY: y,
                theme: 'grid',
                body: s.rows.map(([k, v]) => [pdfText(k), pdfText(v)]),
                columnStyles: { 0: { cellWidth: 170, fontStyle: 'bold', textColor: MUTED } },
                alternateRowStyles: {},
            })
            y = doc.lastAutoTable.finalY + 12
        }

        for (const t of s.tables) {
            if (t.title && t.title !== s.title) {
                ensureRoom(50)
                doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...MUTED)
                doc.text(pdfText(t.title), margin, y + 4)
                y += 10
            }
            autoTable(doc, {
                ...tableDefaults,
                startY: y,
                theme: 'striped',
                head: [t.columns.map(pdfText)],
                body: t.rows.map(r => r.map(pdfText)),
            })
            y = doc.lastAutoTable.finalY + 12
        }
        y += 10
    }

    // Footer on every page
    const pages = doc.getNumberOfPages()
    for (let i = 1; i <= pages; i++) {
        doc.setPage(i)
        doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUTED)
        doc.text(pdfText(APP_NAME), margin, pageH - 20)
        doc.text(`Page ${i} of ${pages}`, pageW - margin, pageH - 20, { align: 'right' })
    }

    doc.save(`${fileBase(report)}.pdf`)
}

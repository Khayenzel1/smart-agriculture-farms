<template>
  <Button v-bind="$attrs" :label="label" icon="pi pi-download" :loading="busy"
          aria-haspopup="true" @click="(e) => menu.toggle(e)" />
  <Menu ref="menu" :model="items" :popup="true" />
</template>

<script setup>
/**
 * "Export analysis" button with a PDF / CSV menu. The parent passes
 * `buildReport`, a function returning the report object described in
 * utils/analysisExport.js for whatever it currently has loaded.
 */
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import { exportAnalysisCsv, exportAnalysisPdf, hasContent } from '@/utils/analysisExport'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  buildReport: { type: Function, required: true },
  label:       { type: String, default: 'Export analysis' },
})

const toast = useToast()
const menu  = ref(null)
const busy  = ref(false)

const items = [
  { label: 'PDF report', icon: 'pi pi-file-pdf', command: () => run('pdf') },
  { label: 'CSV data',   icon: 'pi pi-table',    command: () => run('csv') },
]

async function run(format) {
  const report = props.buildReport()
  if (!hasContent(report)) {
    toast.add({ severity: 'warn', summary: 'Nothing to export yet',
                detail: 'Wait for the analysis to load, or fetch it first.', life: 4000 })
    return
  }
  busy.value = true
  try {
    if (format === 'pdf') await exportAnalysisPdf(report)
    else exportAnalysisCsv(report)
    toast.add({ severity: 'success', summary: `${format.toUpperCase()} exported`, life: 2500 })
  } catch (err) {
    console.error('Export failed', err)
    toast.add({ severity: 'error', summary: 'Export failed',
                detail: err?.message || 'Could not create the file.', life: 5000 })
  } finally {
    busy.value = false
  }
}
</script>

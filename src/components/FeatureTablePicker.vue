<template>
  <DataTable v-model:filters="filters" :value="rows" data-key="id" :loading="loading"
             :global-filter-fields="searchFields" selection-mode="single" :selection="selectedRow"
             size="small" scrollable paginator :rows="10" :rows-per-page-options="[10, 25, 50]"
             sort-field="id" :sort-order="1" removable-sort
             paginator-template="RowsPerPageDropdown FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
             current-page-report-template="{first} to {last} of {totalRecords}"
             @update:selection="row => row && $emit('select', row.feature)">
    <template #header>
      <IconField>
        <InputIcon class="pi pi-search" />
        <InputText v-model="filters.global.value" placeholder="Search by ID, name or any column"
                   aria-label="Search features" class="w-full sm:w-80" size="small" />
      </IconField>
    </template>
    <template #empty>
      {{ filters.global.value ? 'No features match your search.' : 'This layer has no features yet.' }}
    </template>
    <Column field="id" header="ID" sortable />
    <Column field="label" header="Feature" sortable />
    <Column v-for="(name, i) in columns" :key="name" :field="`c${i}`" :header="name" sortable>
      <template #body="{ data }">{{ data[`c${i}`] ?? '-' }}</template>
    </Column>
  </DataTable>
</template>

<script setup>
import { computed, ref } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import { featureLabel } from '@/utils/features'

const props = defineProps({
  features: { type: Array, required: true },
  selected: { type: Object, default: null },
  loading:  { type: Boolean, default: false },
})
defineEmits(['select'])

const filters = ref({ global: { value: null, matchMode: 'contains' } })

const columns = computed(() => [...new Set(props.features.flatMap(f => Object.keys(f.properties || {})))])

// Layer columns can have any name, including ones with dots that DataTable would
// read as a path, so rows carry them as c0, c1, ...
const rows = computed(() => props.features.map(f => ({
  id: f.id,
  label: featureLabel(f),
  feature: f,
  ...Object.fromEntries(columns.value.map((name, i) => [`c${i}`, f.properties?.[name]])),
})))
const searchFields = computed(() => ['id', 'label', ...columns.value.map((_, i) => `c${i}`)])
const selectedRow = computed(() => rows.value.find(r => r.id === props.selected?.id) || null)
</script>

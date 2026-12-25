import { ref, computed, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useProjectsStore } from '@/stores/projects'
import { getLayers, getFeatures } from '@/services/api'
import { describeApiError } from '@/utils/apiError'

/**
 * Shared "pick a project -> pick a layer -> pick a feature" cascade used by
 * Field Analytics and Yield Reports — both need the same entry flow into a
 * specific feature's history without duplicating three cascading dropdowns.
 */
export function useFeaturePicker() {
    const projectsStore = useProjectsStore()
    const toast = useToast()
    const report = (summary) => (err) =>
        toast.add({ severity: 'error', summary, detail: describeApiError(err), life: 6000 })

    if (!projectsStore.projects.length) {
        projectsStore.fetchProjects().catch(report('Could not load projects'))
    }

    const selectedProjectUuid = ref(null)
    const selectedLayerUuid   = ref(null)
    const selectedFeature     = ref(null)

    const layers   = ref([])
    const features = ref([])
    const loadingLayers   = ref(false)
    const loadingFeatures = ref(false)

    const selectedLayer = computed(() => layers.value.find(l => l.uuid === selectedLayerUuid.value) || null)

    watch(selectedProjectUuid, async (uuid) => {
        selectedLayerUuid.value = null
        layers.value = []
        if (!uuid) return
        loadingLayers.value = true
        try {
            const list = (await getLayers(uuid)).data || []
            if (selectedProjectUuid.value === uuid) layers.value = list
        } catch (err) {
            report('Could not load layers')(err)
        } finally {
            loadingLayers.value = false
        }
    })

    watch(selectedLayerUuid, async (uuid) => {
        selectedFeature.value = null
        features.value = []
        if (!uuid) return
        loadingFeatures.value = true
        try {
            // Every page, so a search can't miss a feature
            const all = []
            let page = 1, hasNext = true
            while (hasNext && selectedLayerUuid.value === uuid) {
                const { data } = await getFeatures(uuid, { page, page_size: 1000 })
                all.push(...(data?.features || []))
                hasNext = !!data?.pagination?.has_next
                page += 1
            }
            if (selectedLayerUuid.value === uuid) features.value = all
        } catch (err) {
            report('Could not load features')(err)
        } finally {
            if (selectedLayerUuid.value === uuid) loadingFeatures.value = false
        }
    })

    return {
        projects: computed(() => projectsStore.projects),
        loadingProjects: computed(() => projectsStore.loading),
        layers, features, selectedLayer,
        loadingLayers, loadingFeatures,
        selectedProjectUuid, selectedLayerUuid, selectedFeature,
    }
}

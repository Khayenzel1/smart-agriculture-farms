<template>
  <div class="p-6 pb-24 lg:pb-8">
    <div class="max-w-7xl mx-auto">

      <!-- Page Header -->
      <div class="mb-6">
        <h1 class="text-[30px] font-bold text-[var(--c-text)] tracking-tight">Layer Management</h1>
        <p class="text-[14px] text-[var(--c-muted)] mt-1">
          Control visibility, data structures, and uploads for geospatial assets.
        </p>
      </div>

      <!-- Project Selector Bar -->
      <div class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl p-5 mb-6">
        <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div class="flex flex-col gap-1.5 flex-1">
            <label class="text-[10px] font-semibold tracking-widest uppercase text-[var(--c-faint)]">
              Select Project
            </label>
            <Select
                v-model="selectedProjectUuid"
                :options="projectOptions"
                option-label="name"
                option-value="uuid"
                placeholder="Choose a project..."
                class="w-full sm:w-80"
            />
          </div>
          <div v-if="selectedProjectUuid" class="flex gap-2 sm:mt-5">
            <Button
                label="New Group"
                icon="pi pi-folder-plus"
                severity="secondary"
                outlined
                size="small"
                @click="openCreateGroup"
            />
            <Button
                label="New Layer"
                icon="pi pi-plus"
                size="small"
                class="!bg-[var(--c-accent-solid)] !border-[var(--c-accent-solid)] !text-[var(--c-on-accent)] font-bold"
                @click="openCreateLayer(null)"
            />
          </div>
        </div>
      </div>

      <!-- No project selected -->
      <div v-if="!selectedProjectUuid"
           class="flex flex-col items-center justify-center py-28 text-center">
        <div class="w-16 h-16 rounded-2xl bg-[var(--c-raised)] border border-[var(--c-border)]
                    flex items-center justify-center mb-4">
          <i class="pi pi-th-large text-3xl text-[var(--c-faint)]" />
        </div>
        <p class="text-[var(--c-muted)] text-sm">Select a project to manage its layers</p>
      </div>

      <template v-else>
        <!-- Section tabs -->
        <div class="flex gap-1 mb-5 bg-[var(--c-panel)] border border-[var(--c-border)] rounded-lg p-1 w-fit">
          <button v-for="section in sections" :key="section.key"
                  class="px-4 py-2 rounded-md text-[12px] font-semibold transition-all"
                  :class="mainSection === section.key
                    ? 'bg-[var(--c-accent-solid)] text-[var(--c-on-accent)]'
                    : 'text-[var(--c-faint)] hover:text-[var(--c-text)]'"
                  @click="mainSection = section.key">
            {{ section.label }}
          </button>
        </div>

        <!-- Basemaps section -->
        <div v-if="mainSection === 'basemaps'"
             class="bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--c-border)]">
            <span class="text-[13px] font-semibold text-[var(--c-text)]">Basemaps</span>
            <Button label="Add Basemap" icon="pi pi-plus" size="small"
                    class="!bg-[var(--c-accent-solid)] !border-[var(--c-accent-solid)] !text-[var(--c-on-accent)] font-bold"
                    @click="openCreateBasemap" />
          </div>

          <div v-if="loadingBasemaps" class="flex items-center gap-2 p-5 text-[var(--c-faint)] text-[13px]">
            <i class="pi pi-spin pi-spinner text-[var(--c-accent-solid)]" />
            <span>Loading basemaps...</span>
          </div>

          <div v-else-if="basemaps.length" class="divide-y divide-[var(--c-border)]">
            <div v-for="bm in basemaps" :key="bm.uuid"
                 class="flex items-center gap-3 px-4 py-3 hover:bg-[var(--c-raised)]/50 transition-colors">
              <i class="pi pi-map text-[var(--c-accent-solid)]" />
              <div class="flex-1 min-w-0">
                <p class="text-[13px] text-[var(--c-text)] font-medium">{{ bm.name }}</p>
                <p class="text-[11px] text-[var(--c-faint)] font-mono truncate">{{ bm.url_template }}</p>
              </div>
              <span class="text-[10px] text-[var(--c-faint)] shrink-0">max z{{ bm.max_zoom }}</span>
              <Button icon="pi pi-pencil" text severity="secondary" size="small"
                      @click="openEditBasemap(bm)" />
              <Button icon="pi pi-trash" text severity="danger" size="small"
                      @click="confirmDeleteBasemap(bm)" />
            </div>
          </div>

          <div v-else class="flex flex-col items-center justify-center py-16 gap-2 text-[var(--c-faint)] text-center px-8">
            <i class="pi pi-map text-2xl" />
            <p class="text-[13px]">
              No custom basemaps yet — the default OpenStreetMap layer is always available on the map.
            </p>
            <button class="text-[var(--c-accent-solid)] hover:underline text-[12px]" @click="openCreateBasemap">
              + Add basemap
            </button>
          </div>
        </div>

      <!-- Main content: sidebar + detail panel -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-5">

        <!-- LEFT: Layer Tree -->
        <div class="lg:col-span-4 bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl overflow-hidden flex flex-col">

          <!-- Sidebar Header -->
          <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--c-border)]">
            <span class="text-[13px] font-semibold text-[var(--c-text)]">Layers</span>
            <button class="p-1 px-1.5 rounded text-[var(--c-faint)] hover:bg-[var(--c-raised)] hover:text-[var(--c-text)] transition-colors"
                    title="New Group" @click="openCreateGroup">
              <i class="pi pi-plus text-xs" />
            </button>
          </div>

          <!-- Loading -->
          <div v-if="loading" class="flex items-center gap-2 p-5 text-[var(--c-faint)] text-[13px]">
            <i class="pi pi-spin pi-spinner text-[var(--c-accent-solid)]" />
            <span>Loading layers...</span>
          </div>

          <!-- Layer Groups -->
          <div v-else class="flex-1 overflow-y-auto py-2">

            <div v-for="group in groups" :key="group.uuid" class="group/folder">
              <!-- Group Row -->
              <div class="flex items-center gap-2 py-2 px-3 cursor-pointer select-none
                          hover:bg-[var(--c-raised)] transition-colors"
                   @click="toggleGroup(group.uuid)">
                <i class="pi text-[10px] text-[var(--c-faint)] transition-transform duration-200"
                   :class="expandedGroups[group.uuid] ? 'pi-chevron-down' : 'pi-chevron-right'" />
                <i class="pi pi-folder text-[var(--c-yellow)] text-xs" />
                <span class="flex-1 text-[12px] font-medium text-[var(--c-muted)]">{{ group.name }}</span>
                <span class="text-[10px] bg-[var(--c-raised)] text-[var(--c-faint)] px-1.5 py-0.5 rounded-full">
                  {{ group.layers?.length || 0 }}
                </span>
                <button class="opacity-0 group-hover/folder:opacity-100 p-1 rounded
                               text-[var(--c-faint)] hover:bg-[var(--c-hover)] hover:text-[var(--c-text)] transition-all"
                        @click.stop="openCreateLayer(group.uuid)" title="Add Layer">
                  <i class="pi pi-plus text-[10px]" />
                </button>
              </div>

              <!-- Layers inside group -->
              <div v-if="expandedGroups[group.uuid]" class="pl-4 pb-1">
                <div v-for="layer in group.layers" :key="layer.uuid"
                     class="group/layer flex items-center gap-2 py-1.5 px-3 rounded-l-md
                            transition-colors m-0.5 cursor-pointer"
                     :class="selectedLayer?.uuid === layer.uuid
                       ? 'bg-[var(--c-accent)]/20 border-l-2 border-[var(--c-accent-solid)]'
                       : 'hover:bg-[var(--c-raised)]'"
                     @click="selectLayer(layer)">
                  <input type="checkbox"
                         :checked="visibleLayers[layer.uuid] !== false"
                         @change="toggleLayerVisibility(layer.uuid, $event.target.checked)"
                         @click.stop
                         class="w-3.5 h-3.5 accent-[var(--c-accent-solid)] cursor-pointer shrink-0" />
                  <i class="pi text-[10px] shrink-0"
                     :class="getGeomIcon(layer.geometry_type)"
                     :style="{ color: getLayerColor(layer.uuid) }" />
                  <span class="flex-1 text-[12px] text-[var(--c-text)] truncate select-none">
                    {{ layer.display_name || layer.name }}
                  </span>
                  <span class="text-[10px] text-[var(--c-faint)] shrink-0">{{ layer.feature_count }}</span>
                  <button class="opacity-0 group-hover/layer:opacity-100 p-1 rounded
                                 text-[var(--c-faint)] hover:bg-[var(--c-hover)] hover:text-[var(--c-text)] transition-all shrink-0"
                          @click.stop="openLayerMenu($event, layer)" title="Options">
                    <i class="pi pi-ellipsis-v text-[11px]" />
                  </button>
                </div>

                <div v-if="!group.layers?.length"
                     class="flex items-center gap-2 py-2 px-3 text-[var(--c-faint)] text-[12px] italic">
                  <span>No layers</span>
                  <button class="text-[var(--c-accent-solid)] hover:underline"
                          @click="openCreateLayer(group.uuid)">+ Add layer</button>
                </div>
              </div>
            </div>

            <!-- No groups -->
            <div v-if="!groups.length"
                 class="flex flex-col items-center justify-center p-8 gap-2 text-[var(--c-faint)]">
              <i class="pi pi-folder text-2xl" />
              <p class="text-[13px]">No layer groups yet</p>
              <button class="text-[var(--c-accent-solid)] hover:underline text-[12px]"
                      @click="openCreateGroup">Create group</button>
            </div>

            <!-- Ungrouped layers -->
            <div v-if="ungroupedLayers.length" class="border-t border-[var(--c-border)] py-2 mt-1">
              <div class="flex justify-between items-center px-3 py-1.5
                          text-[10px] text-[var(--c-faint)] uppercase tracking-widest">
                <span>Ungrouped</span>
                <button class="p-1 hover:text-[var(--c-accent-solid)]" @click="openCreateLayer(null)">
                  <i class="pi pi-plus" />
                </button>
              </div>
              <div v-for="layer in ungroupedLayers" :key="layer.uuid"
                   class="group/layer flex items-center gap-2 py-1.5 px-3 transition-colors
                          hover:bg-[var(--c-raised)] cursor-pointer"
                   :class="selectedLayer?.uuid === layer.uuid
                     ? 'bg-[var(--c-accent)]/15 border-l-2 border-[var(--c-accent-solid)]' : ''"
                   @click="selectLayer(layer)">
                <input type="checkbox"
                       :checked="visibleLayers[layer.uuid] !== false"
                       @change="toggleLayerVisibility(layer.uuid, $event.target.checked)"
                       @click.stop
                       class="w-3.5 h-3.5 accent-[var(--c-accent-solid)] shrink-0" />
                <i class="pi text-[10px] shrink-0"
                   :class="getGeomIcon(layer.geometry_type)"
                   :style="{ color: getLayerColor(layer.uuid) }" />
                <span class="flex-1 text-[12px] text-[var(--c-text)] truncate select-none">
                  {{ layer.display_name || layer.name }}
                </span>
                <span class="text-[10px] text-[var(--c-faint)] shrink-0">{{ layer.feature_count }}</span>
                <button class="opacity-0 group-hover/layer:opacity-100 p-1 rounded
                               text-[var(--c-faint)] hover:bg-[var(--c-hover)] hover:text-[var(--c-text)] transition-all shrink-0"
                        @click.stop="openLayerMenu($event, layer)" title="Options">
                  <i class="pi pi-ellipsis-v text-[11px]" />
                </button>
              </div>
            </div>
          </div>

          <!-- Bottom actions -->
          <div class="flex gap-2 p-3 border-t border-[var(--c-border)]">
            <button @click="openCreateLayer(null)"
                    class="flex-1 flex items-center justify-center gap-2 p-2 rounded-md
                           border border-[var(--c-border)] bg-[var(--c-raised)] text-[var(--c-muted)] text-[12px]
                           hover:bg-[var(--c-hover)] hover:text-[var(--c-text)] transition-all">
              <i class="pi pi-plus" /> New Layer
            </button>
            <button @click="openUpload(null)"
                    class="flex-1 flex items-center justify-center gap-2 p-2 rounded-md
                           border border-[var(--c-border)] bg-[var(--c-raised)] text-[var(--c-muted)] text-[12px]
                           hover:bg-[var(--c-hover)] hover:text-[var(--c-text)] transition-all">
              <i class="pi pi-upload" /> Upload
            </button>
          </div>
        </div>

        <!-- RIGHT: Detail Panel -->
        <div class="lg:col-span-8 bg-[var(--c-panel)] border border-[var(--c-border)] rounded-xl
                    overflow-hidden flex flex-col min-h-[520px]">

          <!-- No layer selected -->
          <div v-if="!selectedLayer"
               class="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
            <div class="w-14 h-14 rounded-2xl bg-[var(--c-raised)] border border-[var(--c-border)]
                        flex items-center justify-center">
              <i class="pi pi-map text-2xl text-[var(--c-faint)]" />
            </div>
            <p class="text-[var(--c-muted)] text-sm">Select a layer to view its details</p>
          </div>

          <!-- Layer Detail -->
          <template v-else>
            <!-- Detail Header -->
            <div class="px-5 py-4 border-b border-[var(--c-border)] bg-[var(--c-panel)]
                        flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/30
                            flex items-center justify-center">
                  <i class="pi text-[var(--c-accent-solid)]"
                     :class="getGeomIcon(selectedLayer.geometry_type)" />
                </div>
                <div>
                  <h3 class="text-[15px] font-semibold text-[var(--c-text)]">
                    {{ selectedLayer.display_name || selectedLayer.name }}
                  </h3>
                  <p class="text-[11px] text-[var(--c-faint)] mt-0.5">
                    {{ selectedLayer.geometry_type }} &nbsp;·&nbsp;
                    {{ selectedLayer.feature_count ?? 0 }} features
                  </p>
                </div>
              </div>
              <div class="flex gap-2">
                <Button label="Rename" icon="pi pi-pencil" severity="secondary"
                        outlined size="small" @click="openRename" />
                <Button label="Delete" icon="pi pi-trash" severity="danger"
                        outlined size="small" @click="confirmDelete" />
              </div>
            </div>

            <!-- Tabs -->
            <div class="flex border-b border-[var(--c-border)] bg-[var(--c-panel)] px-4">
              <button v-for="tab in tabs" :key="tab.key"
                      class="py-3 px-5 text-[12px] font-semibold tracking-wide transition-all border-b-2"
                      :class="activeTab === tab.key
                        ? 'border-[var(--c-accent-solid)] text-[var(--c-accent-solid)]'
                        : 'border-transparent text-[var(--c-faint)] hover:text-[var(--c-muted)]'"
                      @click="activeTab = tab.key">
                {{ tab.label }}
              </button>
            </div>

            <!-- Tab: Overview -->
            <div v-if="activeTab === 'overview'" class="p-5 flex-1 overflow-y-auto space-y-4">
              <div class="grid grid-cols-3 gap-3">
                <div v-for="stat in overviewStats" :key="stat.label"
                     class="bg-[var(--c-inset)] border border-[var(--c-border)] rounded-lg p-4 flex flex-col gap-1">
                  <span class="text-[10px] text-[var(--c-faint)] uppercase tracking-wider">{{ stat.label }}</span>
                  <span class="text-[22px] font-bold text-[var(--c-text)]">{{ stat.value }}</span>
                  <span class="text-[10px] text-[var(--c-faint)]">{{ stat.sub }}</span>
                </div>
              </div>
              <div class="bg-[var(--c-inset)] border border-[var(--c-border)] rounded-lg overflow-hidden">
                <div class="px-4 py-3 border-b border-[var(--c-border)] flex justify-between items-center">
                  <span class="text-[11px] font-semibold text-[var(--c-muted)] uppercase tracking-wider">
                    Layer Info
                  </span>
                </div>
                <div class="p-4 grid grid-cols-2 gap-3 text-[13px]">
                  <div>
                    <span class="text-[10px] text-[var(--c-faint)] uppercase tracking-wide block mb-1">Table Name</span>
                    <span class="font-mono text-[var(--c-text)]">{{ selectedLayer.name }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] text-[var(--c-faint)] uppercase tracking-wide block mb-1">Geometry</span>
                    <span class="text-[var(--c-text)]">{{ selectedLayer.geometry_type }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] text-[var(--c-faint)] uppercase tracking-wide block mb-1">Project</span>
                    <span class="text-[var(--c-text)]">{{ currentProjectName }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] text-[var(--c-faint)] uppercase tracking-wide block mb-1">UUID</span>
                    <span class="font-mono text-[11px] text-[var(--c-muted)] truncate block">
                      {{ selectedLayer.uuid }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Tab: Attributes -->
            <div v-if="activeTab === 'attributes'" class="p-5 flex-1 overflow-y-auto space-y-4">
              <div class="flex justify-between items-center">
                <span class="text-[12px] font-semibold text-[var(--c-muted)]">
                  Attributes ({{ attributes.length }})
                </span>
                <button class="flex items-center gap-1.5 text-[11px] text-[var(--c-accent-solid)]
                               bg-[var(--c-accent)]/10 border border-[var(--c-accent)]/30 px-3 py-1.5
                               rounded hover:bg-[var(--c-accent)]/20 transition-colors"
                        @click="showAddAttribute = true">
                  <i class="pi pi-plus text-[10px]" /> Add Attribute
                </button>
              </div>

              <div v-if="loadingAttributes"
                   class="flex items-center gap-2 py-6 text-[var(--c-faint)] text-[13px]">
                <i class="pi pi-spin pi-spinner text-[var(--c-accent-solid)]" />
                <span>Loading attributes...</span>
              </div>

              <div v-else-if="attributes.length"
                   class="border border-[var(--c-border)] rounded-lg overflow-x-auto">
                <table class="w-full text-left">
                  <thead>
                  <tr class="bg-[var(--c-raised)] border-b border-[var(--c-border)]">
                    <th class="p-3 text-[10px] font-semibold text-[var(--c-faint)] uppercase tracking-wider">Name</th>
                    <th class="p-3 text-[10px] font-semibold text-[var(--c-faint)] uppercase tracking-wider">Type</th>
                    <th class="p-3 text-[10px] font-semibold text-[var(--c-faint)] uppercase tracking-wider">Required</th>
                    <th class="p-3 text-[10px] font-semibold text-[var(--c-faint)] uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                  </thead>
                  <tbody>
                  <tr v-for="attr in attributes" :key="attr.id"
                      class="border-b border-[var(--c-border)] hover:bg-[var(--c-raised)]/50 transition-colors">
                    <td class="p-3 font-mono text-[12px] text-[var(--c-text)]">{{ attr.name }}</td>
                    <td class="p-3">
                        <span class="bg-[var(--c-raised)] text-[var(--c-muted)] text-[10px] px-2 py-0.5 rounded">
                          {{ attr.type }}
                        </span>
                    </td>
                    <td class="p-3">
                      <i :class="attr.required ? 'pi-check text-[var(--c-accent-solid)]' : 'pi-minus text-[var(--c-faint)]'"
                         class="pi text-[12px]" />
                    </td>
                    <td class="p-3 text-right">
                      <button class="text-[var(--c-faint)] hover:text-[var(--c-danger-text)] transition-colors"
                              @click="deleteAttr(attr.id)">
                        <i class="pi pi-trash text-[12px]" />
                      </button>
                    </td>
                  </tr>
                  </tbody>
                </table>
              </div>

              <div v-else class="flex flex-col items-center justify-center py-12 text-[var(--c-faint)]">
                <i class="pi pi-list text-2xl mb-2" />
                <p class="text-[13px]">No attributes defined yet</p>
              </div>
            </div>

            <!-- Tab: Upload -->
            <div v-if="activeTab === 'upload'"
                 class="p-5 flex-1 flex flex-col items-center justify-center">
              <div class="w-full max-w-md border-2 border-dashed border-[var(--c-border)] rounded-xl
                          p-10 flex flex-col items-center gap-4
                          hover:border-[var(--c-accent-solid)] hover:bg-[var(--c-accent)]/5 transition-all cursor-pointer"
                   @dragover.prevent @drop.prevent="onFileDrop"
                   @click="$refs.fileInput.click()">
                <div class="w-14 h-14 rounded-full bg-[var(--c-raised)] flex items-center justify-center">
                  <i class="pi pi-upload text-2xl text-[var(--c-accent-solid)]" />
                </div>
                <div class="text-center">
                  <p class="text-[14px] font-semibold text-[var(--c-text)]">
                    Click to upload or drag and drop
                  </p>
                  <p class="text-[12px] text-[var(--c-faint)] mt-1">
                    GeoJSON, Shapefile (.zip), KML, KMZ, GPX, CSV
                  </p>
                </div>
                <span v-if="pendingFile" class="text-[12px] text-[var(--c-accent-solid)] font-medium">
                  {{ pendingFile.name }}
                </span>
              </div>
              <input ref="fileInput" type="file" class="hidden"
                     accept=".geojson,.json,.kml,.kmz,.zip,.gpx,.csv"
                     @change="onFileSelected" />
              <Button v-if="pendingFile" label="Upload" icon="pi pi-upload"
                      :loading="uploading"
                      class="mt-4 !bg-[var(--c-accent-solid)] !border-[var(--c-accent-solid)] !text-[var(--c-on-accent)] font-bold"
                      @click="handleUpload" />
            </div>
          </template>
        </div>
      </div>
      </template>
    </div>

    <!-- Context Menu -->
    <Menu ref="layerMenu" :model="menuItems" popup />

    <!-- Dialogs -->
    <CreateGroupDialog
        v-model="showCreateGroup"
        :project-uuid="selectedProjectUuid"
        @created="handleGroupCreated"
    />

    <CreateLayerDialog
        v-model="showCreateLayer"
        :project-uuid="selectedProjectUuid"
        :group-options="groupOptions"
        :preset-group-uuid="presetGroupUuid"
        @created="handleLayerCreated"
    />

    <CreateBasemapDialog
        v-model="showBasemapDialog"
        :initial="editingBasemap"
        @submit="handleBasemapSubmit"
    />

    <UploadMappingDialog
        v-model="showMappingDialog"
        :layer-uuid="selectedLayer?.uuid"
        :attributes-found="attributesFound"
        @applied="fetchAll(selectedProjectUuid)"
    />

    <RenameLayerDialog
        v-model="showRenameDialog"
        :initial-value="renameInitialValue"
        @renamed="handleRenamed"
    />

    <AddAttributeDialog
        v-model="showAddAttribute"
        @created="handleAttributeCreated"
    />

    <DeleteLayerDialog
        v-model="showDeleteDialog"
        :layer-name="deleteTargetName"
        @confirmed="handleDeleteLayer"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useProjectsStore } from '@/stores/projects'
import {
  getLayerGroups, createLayerGroup,
  getLayers, createLayer, updateLayer, deleteLayer,
  getAttributes, addAttributes, deleteAttribute,
  uploadFile as uploadLayerFile,
  getBasemaps, createBasemap, updateBasemap, deleteBasemap,
} from '@/services/api'
import { loadLayerVisibility, saveLayerVisibility } from '@/utils/layerVisibility'

import Select  from 'primevue/select'
import Button  from 'primevue/button'
import Menu    from 'primevue/menu'

import CreateGroupDialog   from '@/components/Dialog/CreateGroupDialog.vue'
import CreateLayerDialog   from '@/components/Dialog/CreateLayerDialog.vue'
import RenameLayerDialog   from '@/components/Dialog/RenameLayerDialog.vue'
import AddAttributeDialog  from '@/components/Dialog/AddAttributeDialog.vue'
import DeleteLayerDialog   from '@/components/Dialog/DeleteLayerDialog.vue'
import CreateBasemapDialog from '@/components/Dialog/CreateBasemapDialog.vue'
import UploadMappingDialog from '@/components/Dialog/UploadMappingDialog.vue'

const toast         = useToast()
const projectsStore = useProjectsStore()

// ── State ──────────────────────────────────────────────────────
const selectedProjectUuid = ref(null)
const loading             = ref(false)
const groups              = ref([])
const ungroupedLayers     = ref([])
const expandedGroups      = ref({})
const visibleLayers       = ref(loadLayerVisibility())
const selectedLayer       = ref(null)
const activeTab           = ref('overview')
const mainSection         = ref('layers')

const basemaps        = ref([])
const loadingBasemaps  = ref(false)
const showBasemapDialog = ref(false)
const editingBasemap    = ref(null)

const uploading         = ref(false)
const loadingAttributes = ref(false)

// Dialogs
const showCreateGroup  = ref(false)
const showCreateLayer  = ref(false)
const showRenameDialog = ref(false)
const showDeleteDialog = ref(false)
const showAddAttribute = ref(false)

// Dialog state
const presetGroupUuid    = ref(null)
const renameInitialValue = ref('')
const deleteTargetName   = ref('')

// Attributes
const attributes = ref([])

// Upload
const pendingFile = ref(null)
const fileInput   = ref(null)
const showMappingDialog = ref(false)
const attributesFound   = ref([])

// Context menu
const layerMenu = ref(null)

// ── Constants ──────────────────────────────────────────────────
const tabs = [
  { key: 'overview',   label: 'Overview' },
  { key: 'attributes', label: 'Attributes' },
  { key: 'upload',     label: 'Upload' },
]

const sections = [
  { key: 'layers',   label: 'Layers' },
  { key: 'basemaps', label: 'Basemaps' },
]

const LAYER_COLORS = ['#22c55e','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899']
const geomIcons = {
  POINT: 'pi-map-marker', MULTIPOINT: 'pi-map-marker',
  LINESTRING: 'pi-minus', MULTILINESTRING: 'pi-minus',
  POLYGON: 'pi-stop',   MULTIPOLYGON: 'pi-stop',
}

// ── Computed ───────────────────────────────────────────────────
const projectOptions = computed(() =>
    projectsStore.projects.map(p => ({ name: p.name, uuid: p.uuid }))
)

const groupOptions = computed(() =>
    groups.value.map(g => ({ name: g.name, uuid: g.uuid }))
)

const currentProjectName = computed(() =>
    projectsStore.projects.find(p => p.uuid === selectedProjectUuid.value)?.name ?? '—'
)

const overviewStats = computed(() => [
  { label: 'Features',   value: selectedLayer.value?.feature_count ?? 0, sub: 'total features' },
  { label: 'Geometry',   value: selectedLayer.value?.geometry_type ?? '—', sub: 'geometry type' },
  { label: 'Attributes', value: attributes.value.length, sub: 'defined fields' },
])

const menuItems = computed(() => [
  {
    label: 'Rename',
    icon: 'pi pi-pencil',
    command: () => openRename(),
  },
  {
    label: 'Upload data',
    icon: 'pi pi-upload',
    command: () => { activeTab.value = 'upload' },
  },
  { separator: true },
  {
    label: 'Delete',
    icon: 'pi pi-trash',
    class: 'text-[var(--c-danger-text)]',
    command: () => confirmDelete(),
  },
])

// ── Watchers ───────────────────────────────────────────────────
watch(selectedProjectUuid, (uuid) => {
  if (uuid) {
    selectedLayer.value = null
    fetchAll(uuid)
    fetchBasemaps(uuid)
  }
})

watch(selectedLayer, async (layer, previous) => {
  if (layer) {
    if (layer.uuid !== previous?.uuid) activeTab.value = 'overview'
    await fetchAttributes(layer.uuid)
  }
})

// ── Helpers ────────────────────────────────────────────────────
function hashCode(str) {
  return str.split('').reduce((a, c) => Math.imul(31, a) + c.charCodeAt(0) | 0, 0)
}
const getLayerColor = (uuid) => LAYER_COLORS[Math.abs(hashCode(uuid)) % LAYER_COLORS.length]
const getGeomIcon   = (type) => geomIcons[type?.toUpperCase()] || 'pi-map'

function toggleGroup(uuid) {
  expandedGroups.value[uuid] = !expandedGroups.value[uuid]
}

function toggleLayerVisibility(uuid, visible) {
  visibleLayers.value[uuid] = visible
  saveLayerVisibility(uuid, visible)
}

function selectLayer(layer) {
  selectedLayer.value = layer
}

// ── Data ───────────────────────────────────────────────────────
async function fetchAll(projectUuid) {
  loading.value = true
  try {
    const [groupsRes, layersRes] = await Promise.all([
      getLayerGroups(projectUuid),
      getLayers(projectUuid),
    ])
    const allLayers = layersRes.data || []
    groups.value    = groupsRes.data || []
    groups.value.forEach(g => {
      g.layers = allLayers.filter(l => l.layergroup_uuid === g.uuid)
      expandedGroups.value[g.uuid] = true
    })
    const groupedUuids = groups.value.flatMap(g => (g.layers || []).map(l => l.uuid))
    ungroupedLayers.value = allLayers.filter(l => !groupedUuids.includes(l.uuid))
    // Point the open detail panel at the fresh copy (name, feature count).
    if (selectedLayer.value) {
      selectedLayer.value = allLayers.find(l => l.uuid === selectedLayer.value.uuid) || null
    }
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to load layers', life: 3000 })
  } finally {
    loading.value = false
  }
}

async function fetchAttributes(layerUuid) {
  loadingAttributes.value = true
  try {
    const res = await getAttributes(layerUuid)
    attributes.value = res.data || []
  } catch {
    attributes.value = []
  } finally {
    loadingAttributes.value = false
  }
}

async function fetchBasemaps(projectUuid) {
  loadingBasemaps.value = true
  try {
    const res = await getBasemaps(projectUuid)
    basemaps.value = res.data || []
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to load basemaps', life: 3000 })
  } finally {
    loadingBasemaps.value = false
  }
}

// ── Openers ────────────────────────────────────────────────────
function openCreateGroup() {
  showCreateGroup.value = true
}

function openCreateLayer(groupUuid) {
  presetGroupUuid.value = groupUuid
  showCreateLayer.value = true
}

function openRename() {
  const layer = selectedLayer.value
  renameInitialValue.value = layer?.display_name || layer?.name || ''
  showRenameDialog.value = true
}

function confirmDelete() {
  const layer = selectedLayer.value
  deleteTargetName.value = layer?.display_name || layer?.name || ''
  showDeleteDialog.value = true
}

function openUpload(layer) {
  if (layer) selectLayer(layer)
  if (!selectedLayer.value) {
    toast.add({ severity: 'info', summary: 'Select the layer to upload into first', life: 3000 })
    return
  }
  activeTab.value = 'upload'
}

function openCreateBasemap() {
  editingBasemap.value = null
  showBasemapDialog.value = true
}

function openEditBasemap(basemap) {
  editingBasemap.value = basemap
  showBasemapDialog.value = true
}

function confirmDeleteBasemap(basemap) {
  if (!confirm(`Delete basemap "${basemap.name}"?`)) return
  handleDeleteBasemap(basemap)
}

function openLayerMenu(event, layer) {
  selectLayer(layer)
  layerMenu.value.show(event)
}

// ── Handlers ───────────────────────────────────────────────────
async function handleGroupCreated(data) {
  try {
    await createLayerGroup(data)
    toast.add({ severity: 'success', summary: 'Group created', life: 2000 })
    await fetchAll(selectedProjectUuid.value)
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to create group', life: 3000 })
  }
}

async function handleLayerCreated(data) {
  try {
    await createLayer(data)
    toast.add({ severity: 'success', summary: 'Layer created', life: 2000 })
    await fetchAll(selectedProjectUuid.value)
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Failed to create layer', life: 3000 })
  }
}

async function handleRenamed(newName) {
  const layer = selectedLayer.value
  if (!layer) return
  try {
    await updateLayer(layer.uuid, { display_name: newName })
    toast.add({ severity: 'success', summary: 'Layer renamed', life: 2000 })
    await fetchAll(selectedProjectUuid.value)
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Rename failed', life: 3000 })
  }
}

async function handleDeleteLayer() {
  const layer = selectedLayer.value
  if (!layer) return
  try {
    await deleteLayer(layer.uuid)
    toast.add({ severity: 'success', summary: 'Layer deleted', life: 2000 })
    if (selectedLayer.value?.uuid === layer.uuid) selectedLayer.value = null
    await fetchAll(selectedProjectUuid.value)
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to delete layer', life: 3000 })
  }
}

async function handleAttributeCreated(attr) {
  if (!selectedLayer.value) return
  try {
    await addAttributes(selectedLayer.value.uuid, { attributes: [attr] })
    toast.add({ severity: 'success', summary: 'Attribute added', life: 2000 })
    await fetchAttributes(selectedLayer.value.uuid)
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Failed to add attribute', life: 3000 })
  }
}

async function handleBasemapSubmit(data) {
  try {
    if (editingBasemap.value) {
      await updateBasemap(editingBasemap.value.uuid, data)
      toast.add({ severity: 'success', summary: 'Basemap updated', life: 2000 })
    } else {
      await createBasemap({ ...data, project_uuid: selectedProjectUuid.value })
      toast.add({ severity: 'success', summary: 'Basemap created', life: 2000 })
    }
    await fetchBasemaps(selectedProjectUuid.value)
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Failed to save basemap', life: 3000 })
  }
}

async function handleDeleteBasemap(basemap) {
  try {
    await deleteBasemap(basemap.uuid)
    toast.add({ severity: 'success', summary: 'Basemap deleted', life: 2000 })
    await fetchBasemaps(selectedProjectUuid.value)
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to delete basemap', life: 3000 })
  }
}

async function deleteAttr(attrId) {
  if (!selectedLayer.value) return
  try {
    await deleteAttribute(selectedLayer.value.uuid, attrId)
    toast.add({ severity: 'success', summary: 'Attribute deleted', life: 2000 })
    await fetchAttributes(selectedLayer.value.uuid)
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to delete attribute', life: 3000 })
  }
}

function onFileSelected(evt) { pendingFile.value = evt.target.files[0] }
function onFileDrop(evt)     { pendingFile.value = evt.dataTransfer.files[0] }

async function handleUpload() {
  if (!pendingFile.value || !selectedLayer.value) return
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('file', pendingFile.value)
    const res = await uploadLayerFile(selectedLayer.value.uuid, formData)
    toast.add({ severity: 'success', summary: 'Upload successful', life: 2000 })
    pendingFile.value = null

    // Backend returns { column_name: type }; the mapping dialog wants the names.
    attributesFound.value = Object.keys(res.data?.attributes_found || {})
    if (attributesFound.value.length) {
      showMappingDialog.value = true
    } else {
      await fetchAll(selectedProjectUuid.value)
    }
  } catch (err) {
    toast.add({ severity: 'error', summary: err.response?.data?.error || 'Upload failed', life: 3000 })
  } finally {
    uploading.value = false
  }
}

// ── Init ───────────────────────────────────────────────────────
onMounted(() => {
  // fetchProjects rethrows; the message is already on projectsStore.error
  if (!projectsStore.projects.length) projectsStore.fetchProjects().catch(() => {})
})
</script>
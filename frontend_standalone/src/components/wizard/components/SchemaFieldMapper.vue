<template>
  <div class="schema-field-mapper">
    <div class="mapping-container">
      <!-- Source fields panel -->
      <div class="source-fields-panel">
        <div class="panel-header">
          <div class="title">
            <q-icon name="code" class="q-mr-sm" />
            <span>Source JSON Fields</span>
          </div>
          <q-input
            v-model="sourceFieldFilter"
            dense
            outlined
            placeholder="Filter fields..."
            class="filter-input"
            clearable
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <q-scroll-area class="source-fields-list">
          <q-tree
            :nodes="filteredSourceFields"
            node-key="path"
            :selected.sync="selectedSourceField"
            :expanded.sync="expandedNodes"
            :filter="sourceFieldFilter"
          >
            <template v-slot:default-header="prop">
              <div class="source-field-item" @click="selectSourceField(prop.node)">
                <q-icon
                  :name="getFieldIcon(prop.node)"
                  :color="getFieldIconColor(prop.node)"
                  size="18px"
                  class="q-mr-xs"
                />
                <div class="field-name">{{ prop.node.label }}</div>
                <div class="field-path text-caption text-grey-6" :title="prop.node.path">{{ truncatePath(prop.node.path) }}</div>
                <div class="field-actions">
                  <q-btn
                    v-if="!isFieldMapped(prop.node.path)"
                    flat
                    round
                    dense
                    icon="add"
                    color="primary"
                    @click.stop="quickAddMapping(prop.node)"
                  >
                    <q-tooltip>Quick add mapping</q-tooltip>
                  </q-btn>
                  <q-chip
                    v-else
                    dense
                    color="positive"
                    text-color="white"
                    icon="check"
                    size="sm"
                    class="field-mapped-chip"
                  >
                    Mapped
                  </q-chip>
                </div>
              </div>
            </template>
          </q-tree>

          <div v-if="filteredSourceFields.length === 0" class="no-results">
            <q-icon name="search_off" size="24px" color="grey-6" />
            <p>No fields match your filter</p>
          </div>
        </q-scroll-area>
      </div>

      <!-- Mapping configuration panel -->
      <div class="mapping-config-panel">
        <div class="panel-header">
          <div class="title">
            <q-icon name="account_tree" class="q-mr-sm" />
            <span>Mapping Configuration</span>
          </div>
          <q-btn
            outline
            color="primary"
            label="Add Mapping"
            icon-right="add"
            :disable="!selectedSourceField"
            @click="addNewMapping"
            class="add-btn"
            no-caps
          />
        </div>

        <div v-if="selectedSourceField" class="mapping-form">
          <div class="form-section">
            <div class="section-title">
              <q-icon name="input" size="18px" class="q-mr-xs" />
              Selected Source Field
            </div>
            <div class="selected-field">
              <div class="field-path-chip">
                <q-chip
                  outline
                  :color="getFieldChipColor(selectedSourceFieldData.type)"
                >
                  <q-avatar>
                    <q-icon :name="getFieldTypeIcon(selectedSourceFieldData.type)" />
                  </q-avatar>
                  {{ truncatePath(selectedSourceFieldData.path, 40) }}
                </q-chip>
              </div>

              <div class="field-preview">
                <div class="preview-label">Sample Value:</div>
                <div class="preview-value">{{ selectedSourceFieldData.sampleValue || 'N/A' }}</div>
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="section-title">
              <q-icon name="settings" size="18px" class="q-mr-xs" />
              Mapping Properties
            </div>

            <!-- LR Schema Field -->
            <div class="field-row">
              <q-select
                v-model="mappingForm.lrSchemaField"
                :options="lrSchemaFieldOptions"
                label="LogRhythm Schema Field *"
                outlined
                dense
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                @filter="filterLrFields"
                class="full-width"
              >
                <template v-slot:no-option>
                  <q-item>
                    <q-item-section class="text-grey">
                      No results
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>

            <!-- Data Type -->
            <div class="field-row">
              <q-select
                v-model="mappingForm.type"
                :options="dataTypeOptions"
                label="Data Type *"
                outlined
                dense
                emit-value
                map-options
                option-label="label"
                option-value="value"
                class="full-width"
              >
                <template v-slot:option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section avatar>
                      <q-icon :name="scope.opt.icon" :color="scope.opt.color" />
                    </q-item-section>
                    <q-item-section>
                      <q-item-label>{{ scope.opt.label }}</q-item-label>
                      <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>

            <!-- Format -->
            <div class="field-row">
              <q-input
                v-model="mappingForm.format"
                label="Format (optional)"
                outlined
                dense
                :hint="getFormatHint()"
                class="full-width"
              />
            </div>

            <!-- Default Value -->
            <div class="field-row">
              <q-input
                v-model="mappingForm.default"
                label="Default Value (optional)"
                outlined
                dense
                hint="Value to use if field is missing"
                class="full-width"
              />
            </div>

            <!-- Alternative Fields -->
            <div class="field-row">
              <q-select
                v-model="mappingForm.alternativeFields"
                :options="sourceFieldPaths"
                label="Alternative Fields (optional)"
                hint="Backup fields if primary is missing"
                outlined
                dense
                use-chips
                multiple
                class="full-width"
              />
            </div>

            <div class="field-row actions">
              <q-space />
              <q-btn
                flat
                label="Cancel"
                color="grey-5"
                @click="clearSelection"
                class="q-mr-sm"
                no-caps
              />
              <q-btn
                unelevated
                label="Apply Mapping"
                color="primary"
                icon-right="done"
                @click="saveMapping"
                :disable="!isMappingValid"
                no-caps
              />
            </div>
          </div>
        </div>

        <div v-else class="no-selection">
          <img src="../../../assets/select-fields.svg" alt="Select field" class="select-image" />
          <p>Select a source field to configure mapping</p>
        </div>
      </div>
    </div>

    <!-- Configured Mappings -->
    <div class="configured-mappings">
      <div class="section-header">
        <div class="title">
          <q-icon name="list" class="q-mr-sm" />
          <span>Configured Field Mappings</span>
        </div>
        <q-chip color="primary" text-color="white">
          {{ mappings.length }} mappings
        </q-chip>
      </div>

      <q-table
        :data="mappings"
        :columns="mappingColumns"
        row-key="id"
        bordered
        flat
        :pagination="{ rowsPerPage: 10 }"
        class="mapping-table"
      >
        <template v-slot:body="props">
          <q-tr :props="props">
            <q-td key="inputRule" :props="props">
              <div class="json-path-cell">{{ props.row.inputRule }}</div>
            </q-td>

            <q-td key="lrSchemaField" :props="props">
              <div class="schema-field-cell">{{ props.row.lrSchemaField }}</div>
            </q-td>

            <q-td key="type" :props="props">
              <q-badge :color="getTypeColor(props.row.type)">
                {{ props.row.type }}
              </q-badge>
            </q-td>

            <q-td key="operations" :props="props">
              <div class="operations-cell">
                <q-chip v-if="props.row.format" size="sm" outline color="secondary">
                  Format: {{ props.row.format }}
                </q-chip>
                <q-chip v-if="props.row.default" size="sm" outline color="accent">
                  Default: {{ props.row.default }}
                </q-chip>
              </div>
            </q-td>

            <q-td key="actions" :props="props">
              <div class="action-buttons">
                <q-btn
                  flat
                  round
                  size="sm"
                  color="info"
                  icon="edit"
                  @click="editMapping(props.row)"
                >
                  <q-tooltip>Edit mapping</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  round
                  size="sm"
                  color="negative"
                  icon="delete"
                  @click="deleteMapping(props.row.id)"
                >
                  <q-tooltip>Remove mapping</q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </q-tr>
        </template>

        <template v-slot:no-data>
          <div class="no-mappings">
            <q-icon name="info" size="2rem" color="grey-7" />
            <p class="q-mt-sm">No field mappings defined yet</p>
          </div>
        </template>
      </q-table>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SchemaFieldMapper',

  props: {
    // Source JSON data structure
    sourceFields: {
      type: Array,
      default: () => []
    },

    // Existing mappings (if editing)
    existingMappings: {
      type: Array,
      default: () => []
    },

    // Available schema fields
    schemaFields: {
      type: Array,
      default: () => [
        'normal_msg_date', 'login', 'srcip', 'srcport', 'dstip', 'dstport',
        'session_id', 'domain', 'subject', 'object', 'action', 'status',
        'process_id', 'process_name', 'hash', 'url', 'user_agent', 'command',
        'result_code', 'parent_process_id', 'parent_process_name', 'vendor_msg_id'
      ]
    },

    // Sample JSON data for showing field previews
    sampleData: {
      type: Object,
      default: () => ({})
    }
  },

  data () {
    return {
      // UI state
      selectedSourceField: null,
      sourceFieldFilter: '',
      expandedNodes: [],
      lrSchemaFieldOptions: [...this.schemaFields],

      // Mapping form
      mappingForm: {
        inputRule: '',
        lrSchemaField: '',
        type: 'String',
        format: null,
        default: null,
        alternativeFields: [],
        fanoutParentElement: null
      },

      // Local copy of mappings
      mappings: [...this.existingMappings],

      // Table columns
      mappingColumns: [
        { name: 'inputRule', label: 'JSON Path', field: 'inputRule', align: 'left', sortable: true },
        { name: 'lrSchemaField', label: 'LR Schema Field', field: 'lrSchemaField', align: 'left', sortable: true },
        { name: 'type', label: 'Type', field: 'type', align: 'center', sortable: true },
        { name: 'operations', label: 'Operations', field: 'operations', align: 'left' },
        { name: 'actions', label: 'Actions', field: 'actions', align: 'center' }
      ],

      // Data type options with icons and descriptions
      dataTypeOptions: [
        {
          label: 'String',
          value: 'String',
          icon: 'text_fields',
          color: 'primary',
          description: 'Text values'
        },
        {
          label: 'DateTime',
          value: 'DateTime',
          icon: 'calendar_today',
          color: 'secondary',
          description: 'Date and time values'
        },
        {
          label: 'Number',
          value: 'Number',
          icon: 'tag',
          color: 'accent',
          description: 'Integer values'
        },
        {
          label: 'Decimal',
          value: 'Decimal',
          icon: 'percent',
          color: 'positive',
          description: 'Floating point values'
        },
        {
          label: 'Boolean',
          value: 'Boolean',
          icon: 'toggle_on',
          color: 'warning',
          description: 'True/false values'
        }
      ],

      // Current mapping being edited
      editingMapping: null
    }
  },

  computed: {
    // Transform source fields into a tree structure for q-tree
    treeSourceFields () {
      return this.buildFieldTree(this.sourceFields || [])
    },

    // Filtered tree based on search term
    filteredSourceFields () {
      if (!this.sourceFieldFilter) {
        return this.treeSourceFields
      }

      return this.filterTree(this.treeSourceFields, this.sourceFieldFilter.toLowerCase())
    },

    // Flat array of all source field paths
    sourceFieldPaths () {
      return this.flattenFieldPaths(this.treeSourceFields)
    },

    // Selected source field data with sample value
    selectedSourceFieldData () {
      if (!this.selectedSourceField) {
        return { path: '', type: '', sampleValue: null }
      }

      // Find the selected node
      const node = this.findNodeByPath(this.treeSourceFields, this.selectedSourceField)

      if (!node) {
        return { path: '', type: '', sampleValue: null }
      }

      // Extract sample value from sample data if available
      let sampleValue = null
      try {
        // Handle JSON path notation by stripping $ and converting to property access
        const path = node.path.replace(/^\$\./, '').split('.')
        let value = this.sampleData

        for (const key of path) {
          if (value && typeof value === 'object' && key in value) {
            value = value[key]
          } else {
            value = null
            break
          }
        }

        if (value !== null && value !== undefined) {
          if (typeof value === 'object') {
            sampleValue = JSON.stringify(value)
          } else {
            sampleValue = String(value)
          }
        }
      } catch (e) {
        console.error('Error extracting sample value:', e)
      }

      return {
        path: node.path,
        type: this.detectFieldType(node),
        sampleValue
      }
    },

    // Check if mapping form is valid
    isMappingValid () {
      return this.mappingForm.inputRule && this.mappingForm.lrSchemaField
    }
  },

  watch: {
    // Update local mappings when props change
    existingMappings: {
      handler (newValue) {
        this.mappings = [...newValue]
      },
      deep: true
    },

    // When source field is selected, update input rule
    selectedSourceField (newValue) {
      if (newValue) {
        const node = this.findNodeByPath(this.treeSourceFields, newValue)
        if (node) {
          this.mappingForm.inputRule = node.path

          // Auto-detect data type based on field name and sample value
          this.mappingForm.type = this.detectFieldType(node)

          // For DateTime type, suggest a format
          if (this.mappingForm.type === 'DateTime') {
            this.mappingForm.format = 'yyyy-MM-dd HH:mm:ss.SSS'
          } else {
            this.mappingForm.format = null
          }
        }
      }
    }
  },

  methods: {
    // Tree manipulation methods
    buildFieldTree (fields) {
      const tree = []
      const rootPrefix = '$'

      fields.forEach(field => {
        const path = field.startsWith('$') ? field : `${rootPrefix}.${field}`
        const parts = path.split('.')

        // Skip the root ($) part
        let currentLevel = tree
        const pathParts = []

        for (let i = 0; i < parts.length; i++) {
          const part = parts[i]
          pathParts.push(part)

          const currentPath = pathParts.join('.')
          const isLeaf = i === parts.length - 1

          let existingNode = currentLevel.find(node => node.label === part)

          if (!existingNode) {
            const newNode = {
              label: part,
              path: currentPath,
              children: [],
              selectable: isLeaf,
              icon: isLeaf ? this.getFieldTypeIcon(this.inferTypeFromFieldName(path)) : 'folder'
            }

            currentLevel.push(newNode)
            existingNode = newNode
          }

          if (!isLeaf) {
            currentLevel = existingNode.children
          }
        }
      })

      return tree
    },

    filterTree (nodes, filter) {
      return nodes.filter(node => {
        // Check if this node matches
        const nodeMatches =
          node.label.toLowerCase().includes(filter) ||
          node.path.toLowerCase().includes(filter)

        // Check if any children match
        let childrenMatch = false
        if (node.children && node.children.length) {
          const filteredChildren = this.filterTree(node.children, filter)
          childrenMatch = filteredChildren.length > 0

          if (childrenMatch) {
            // If any children match, include this node with only matching children
            node.children = filteredChildren
          }
        }

        return nodeMatches || childrenMatch
      })
    },

    flattenFieldPaths (nodes, paths = []) {
      nodes.forEach(node => {
        if (node.selectable) {
          paths.push(node.path)
        }

        if (node.children && node.children.length) {
          this.flattenFieldPaths(node.children, paths)
        }
      })

      return paths
    },

    findNodeByPath (nodes, path) {
      for (const node of nodes) {
        if (node.path === path) {
          return node
        }

        if (node.children && node.children.length) {
          const found = this.findNodeByPath(node.children, path)
          if (found) {
            return found
          }
        }
      }

      return null
    },

    // UI related methods
    selectSourceField (node) {
      if (node.selectable) {
        this.selectedSourceField = node.path
      }
    },

    getFieldIcon (node) {
      if (!node.children || node.children.length === 0) {
        return this.getFieldTypeIcon(this.inferTypeFromFieldName(node.path))
      }

      return node.expanded ? 'folder_open' : 'folder'
    },

    getFieldIconColor (node) {
      if (!node.children || node.children.length === 0) {
        const type = this.inferTypeFromFieldName(node.path)
        return this.getTypeColor(type)
      }

      return 'amber'
    },

    getFieldTypeIcon (type) {
      const iconMap = {
        String: 'text_fields',
        DateTime: 'calendar_today',
        Number: 'tag',
        Decimal: 'percent',
        Boolean: 'toggle_on'
      }

      return iconMap[type] || 'data_object'
    },

    getTypeColor (type) {
      const colorMap = {
        String: 'primary',
        DateTime: 'secondary',
        Number: 'accent',
        Decimal: 'positive',
        Boolean: 'warning'
      }

      return colorMap[type] || 'grey'
    },

    getFieldChipColor (type) {
      return this.getTypeColor(type)
    },

    // Field type detection
    inferTypeFromFieldName (fieldPath) {
      const name = fieldPath.toLowerCase()

      // Check for common date/time field patterns
      if (
        name.includes('date') ||
        name.includes('time') ||
        name.includes('timestamp') ||
        name.includes('created_at') ||
        name.includes('updated_at')
      ) {
        return 'DateTime'
      }

      // Check for number field patterns
      if (
        name.includes('count') ||
        name.includes('num') ||
        name.includes('id') ||
        name.includes('port') ||
        name.includes('age') ||
        name.includes('size')
      ) {
        return 'Number'
      }

      // Check for boolean field patterns
      if (
        name.includes('is_') ||
        name.includes('has_') ||
        name.includes('enabled') ||
        name.includes('active') ||
        name.includes('flag')
      ) {
        return 'Boolean'
      }

      // Check for decimal field patterns
      if (
        name.includes('price') ||
        name.includes('amount') ||
        name.includes('percentage') ||
        name.includes('ratio') ||
        name.includes('rate')
      ) {
        return 'Decimal'
      }

      // Default to string
      return 'String'
    },

    detectFieldType (node) {
      // Start with inferred type from field name
      let type = this.inferTypeFromFieldName(node.path)

      // If we have sample data, try to refine the type
      const sampleValue = this.selectedSourceFieldData?.sampleValue

      if (sampleValue !== null && sampleValue !== undefined) {
        // Check if it's a number
        if (!isNaN(sampleValue) && sampleValue.trim() !== '') {
          if (sampleValue.includes('.')) {
            type = 'Decimal'
          } else {
            type = 'Number'
          }
        } else if (['true', 'false', '1', '0'].includes(sampleValue.toLowerCase())) { // Check if it's a boolean (['true', 'false', '1', '0'].includes(sampleValue.toLowerCase())) {
          type = 'Boolean'
        } else if ( // Check if it looks like a date (
          // ISO date pattern
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(sampleValue) ||
          // Common date formats
          /^\d{4}-\d{2}-\d{2}/.test(sampleValue) ||
          /^\d{2}\/\d{2}\/\d{4}/.test(sampleValue)
        ) {
          type = 'DateTime'
        }
      }

      return type
    },

    // Mapping methods
    isFieldMapped (path) {
      return this.mappings.some(mapping => mapping.inputRule === path)
    },

    addNewMapping () {
      if (!this.selectedSourceField) return

      const node = this.findNodeByPath(this.treeSourceFields, this.selectedSourceField)
      if (!node) return

      // Reset editing state
      this.editingMapping = null

      // Set up form with defaults based on selected field
      this.mappingForm = {
        inputRule: node.path,
        lrSchemaField: '',
        type: this.detectFieldType(node),
        format: this.mappingForm.type === 'DateTime' ? 'yyyy-MM-dd HH:mm:ss.SSS' : null,
        default: null,
        alternativeFields: [],
        fanoutParentElement: null
      }
    },

    quickAddMapping (node) {
      if (!node || !node.path) return

      // Guess a suitable schema field based on field name
      const schemaField = this.guessSchemaField(node.path)

      // Create new mapping
      const newId = this.mappings.length > 0
        ? Math.max(...this.mappings.map(m => m.id)) + 1
        : 1

      const type = this.detectFieldType(node)

      const newMapping = {
        id: newId,
        inputRule: node.path,
        lrSchemaField: schemaField,
        type: type,
        format: type === 'DateTime' ? 'yyyy-MM-dd HH:mm:ss.SSS' : null,
        default: null,
        alternativeFields: [],
        fanoutParentElement: null
      }

      this.mappings.push(newMapping)

      // Notify parent component
      this.$emit('update:mappings', this.mappings)
      this.$emit('mapping-added', newMapping)

      // Show notification
      this.$q.notify({
        message: `Mapping created for ${node.path} → ${schemaField}`,
        color: 'positive',
        icon: 'check_circle',
        position: 'top',
        timeout: 2000
      })
    },

    guessSchemaField (path) {
      const fieldPath = path.toLowerCase().replace(/^\$\./, '')

      // Common mapping patterns
      const mappings = {
        timestamp: 'normal_msg_date',
        time: 'normal_msg_date',
        date: 'normal_msg_date',
        user: 'login',
        username: 'login',
        'user.name': 'login',
        user_name: 'login',
        'user.email': 'login',
        'source.ip': 'srcip',
        'src.ip': 'srcip',
        source_ip: 'srcip',
        src_ip: 'srcip',
        client_ip: 'srcip',
        'source.port': 'srcport',
        'src.port': 'srcport',
        source_port: 'srcport',
        src_port: 'srcport',
        'destination.ip': 'dstip',
        'dst.ip': 'dstip',
        destination_ip: 'dstip',
        dst_ip: 'dstip',
        server_ip: 'dstip',
        'destination.port': 'dstport',
        'dst.port': 'dstport',
        destination_port: 'dstport',
        dst_port: 'dstport',
        server_port: 'dstport',
        'session.id': 'session_id',
        session_id: 'session_id',
        domain: 'domain',
        'domain.name': 'domain',
        domain_name: 'domain',
        subject: 'subject',
        object: 'object',
        action: 'action',
        status: 'status',
        'process.id': 'process_id',
        process_id: 'process_id',
        pid: 'process_id',
        'process.name': 'process_name',
        process_name: 'process_name',
        process: 'process_name',
        hash: 'hash',
        sha256: 'hash',
        sha1: 'hash',
        md5: 'hash',
        url: 'url',
        uri: 'url',
        user_agent: 'user_agent',
        useragent: 'user_agent',
        command: 'command',
        cmd: 'command',
        'result.code': 'result_code',
        result_code: 'result_code',
        status_code: 'result_code',
        'parent.process.id': 'parent_process_id',
        parent_process_id: 'parent_process_id',
        'parent.process.name': 'parent_process_name',
        parent_process_name: 'parent_process_name',
        'event.id': 'vendor_msg_id',
        event_id: 'vendor_msg_id',
        message_id: 'vendor_msg_id'
      }

      // Check for exact matches first
      for (const [key, value] of Object.entries(mappings)) {
        if (fieldPath === key) {
          return value
        }
      }

      // Check for partial matches
      for (const [key, value] of Object.entries(mappings)) {
        if (fieldPath.includes(key)) {
          return value
        }
      }

      // Default to a reasonable field if no match found
      return fieldPath.includes('time') || fieldPath.includes('date')
        ? 'normal_msg_date'
        : 'subject'
    },

    saveMapping () {
      if (!this.mappingForm.inputRule || !this.mappingForm.lrSchemaField) {
        this.$q.notify({
          message: 'JSON Path and Schema Field are required',
          color: 'negative',
          icon: 'warning',
          position: 'top',
          timeout: 2000
        })
        return
      }

      if (this.editingMapping) {
        // Update existing mapping
        const index = this.mappings.findIndex(m => m.id === this.editingMapping.id)
        if (index !== -1) {
          this.mappings[index] = { ...this.mappingForm, id: this.editingMapping.id }
        }

        this.$q.notify({
          message: `Mapping updated for ${this.mappingForm.inputRule}`,
          color: 'positive',
          icon: 'update',
          position: 'top',
          timeout: 2000
        })
      } else {
        // Add new mapping
        const newId = this.mappings.length > 0
          ? Math.max(...this.mappings.map(m => m.id)) + 1
          : 1

        this.mappings.push({ ...this.mappingForm, id: newId })

        this.$q.notify({
          message: `New mapping created for ${this.mappingForm.inputRule}`,
          color: 'positive',
          icon: 'add_circle',
          position: 'top',
          timeout: 2000
        })
      }

      // Notify parent component
      this.$emit('update:mappings', this.mappings)

      // Clear form and selection
      this.clearSelection()
    },

    editMapping (mapping) {
      this.editingMapping = mapping
      this.mappingForm = { ...mapping }
      this.selectedSourceField = mapping.inputRule

      // Ensure the node is in view
      this.$nextTick(() => {
        // Expand parent nodes
        const parts = mapping.inputRule.split('.')
        let path = ''

        for (let i = 0; i < parts.length - 1; i++) {
          path = path ? path + '.' + parts[i] : parts[i]
          if (!this.expandedNodes.includes(path)) {
            this.expandedNodes.push(path)
          }
        }
      })
    },

    deleteMapping (id) {
      this.$q.dialog({
        title: 'Confirm Deletion',
        message: 'Are you sure you want to delete this mapping?',
        cancel: true,
        persistent: true
      }).onOk(() => {
        const index = this.mappings.findIndex(m => m.id === id)
        if (index !== -1) {
          this.mappings.splice(index, 1)

          // Notify parent component
          this.$emit('update:mappings', this.mappings)

          this.$q.notify({
            message: 'Mapping deleted successfully',
            color: 'info',
            icon: 'delete',
            position: 'top',
            timeout: 2000
          })
        }
      })
    },

    clearSelection () {
      this.selectedSourceField = null
      this.mappingForm = {
        inputRule: '',
        lrSchemaField: '',
        type: 'String',
        format: null,
        default: null,
        alternativeFields: [],
        fanoutParentElement: null
      }
      this.editingMapping = null
    },

    // Schema field filtering
    filterLrFields (val, update) {
      if (val === '') {
        update(() => {
          this.lrSchemaFieldOptions = [...this.schemaFields]
        })
        return
      }

      update(() => {
        const needle = val.toLowerCase()
        this.lrSchemaFieldOptions = this.schemaFields.filter(v => v.toLowerCase().includes(needle))
      })
    },

    // Get format hint based on selected data type
    getFormatHint () {
      const hints = {
        DateTime: 'e.g., yyyy-MM-dd HH:mm:ss or MM/dd/yyyy',
        String: 'e.g., trim, lowercase, uppercase',
        Number: 'e.g., integer, decimal places',
        Decimal: 'e.g., number of decimal places',
        Boolean: 'e.g., true/false values'
      }

      return hints[this.mappingForm.type] || ''
    },

    // Truncate long paths for display
    truncatePath (path, maxLength = 25) {
      if (!path) return ''
      if (path.length <= maxLength) return path

      // Split the path into segments
      const segments = path.split('.')

      // If we have just one segment, truncate in the middle
      if (segments.length <= 1) {
        const half = Math.floor(maxLength / 2)
        return path.substring(0, half) + '...' + path.substring(path.length - half)
      }

      // Keep first and last segments intact, truncate middle segments
      const firstSegment = segments[0]
      const lastSegment = segments[segments.length - 1]

      // Calculate how many segments we can keep
      let remainingLength = maxLength - (firstSegment.length + lastSegment.length + 3) // 3 for '...'
      const middleSegments = []

      if (remainingLength > 0) {
        // Try to keep some middle segments
        for (let i = 1; i < segments.length - 1; i++) {
          if (segments[i].length + 1 <= remainingLength) { // +1 for the dot
            middleSegments.push(segments[i])
            remainingLength -= (segments[i].length + 1)
          } else {
            break
          }
        }
      }

      if (middleSegments.length === segments.length - 2) {
        // All segments fit, return full path
        return path
      }

      // Build truncated path
      let result = firstSegment
      if (middleSegments.length > 0) {
        result += '.' + middleSegments.join('.')
      }
      result += '...' + lastSegment

      return result
    }
  }
}
</script>

<style lang="scss" scoped>
.schema-field-mapper {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.mapping-container {
  display: flex;
  gap: 1.5rem;
  min-height: 400px;

  @media (max-width: 1024px) {
    flex-direction: column;
  }
}

.source-fields-panel,
.mapping-config-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--q-color-grey-3);
  border-radius: 8px;
  background: white;
  overflow: hidden;

  .dark-theme & {
    background: var(--q-dark);
    border-color: var(--q-color-grey-8);
  }
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--q-color-grey-3);
  background: var(--q-color-grey-1);

  .dark-theme & {
    background: var(--q-dark);
    border-color: var(--q-color-grey-8);
  }

  .title {
    display: flex;
    align-items: center;
    font-weight: 600;
    font-size: 1rem;
  }

  .filter-input {
    width: 200px;
  }

  .add-btn {
    min-width: 130px;
  }

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;

    .filter-input,
    .add-btn {
      width: 100%;
    }
  }
}

.source-fields-list {
  flex: 1;
  height: 400px;
  padding: 1rem;

  :deep(.q-tree) {
    font-size: 0.875rem;

    .q-tree__node--link {
      border-radius: 4px;

      &:hover {
        background: var(--q-color-grey-2);
      }
    }

    .q-tree__node--selected {
      background: rgba(25, 118, 210, 0.12);
    }
  }
}

.source-field-item {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 4px 0;

  .field-name {
    font-weight: 500;
    margin-right: 8px;
  }

  .field-path {
    flex: 1;
    opacity: 0.7;
    font-family: monospace;
    font-size: 0.75rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-right: 8px;
    max-width: 200px;
  }

  .field-actions {
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  &:hover .field-actions {
    opacity: 1;
  }

  .field-mapped-chip {
    transform: scale(0.8);
  }
}

.mapping-form {
  padding: 1rem;
  overflow-y: auto;
  flex: 1;
}

.form-section {
  margin-bottom: 1.5rem;

  &:last-child {
    margin-bottom: 0;
  }

  .section-title {
    display: flex;
    align-items: center;
    font-weight: 600;
    margin-bottom: 1rem;
    font-size: 0.875rem;
    color: var(--q-color-grey-5);
  }
}

.selected-field {
  background: var(--q-color-grey-1);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;

  .dark-theme & {
    background: rgba(255, 255, 255, 0.15);
  }

  .field-path-chip {
    margin-bottom: 0.5rem;
  }

  .field-preview {
    display: flex;
    align-items: flex-start;

    .preview-label {
      font-weight: 500;
      margin-right: 0.5rem;
      color: var(--q-color-grey-5);
      font-size: 0.75rem;
    }

    .preview-value {
      font-family: monospace;
      background: var(--q-color-grey-2);
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 0.75rem;
      word-break: break-all;

      .dark-theme & {
        background: rgba(255, 255, 255, 0.2);
      }
    }
  }
}

.field-row {
  margin-bottom: 1rem;

  &:last-child {
    margin-bottom: 0;
  }

  &.actions {
    display: flex;
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px dashed var(--q-color-grey-6);
  }
}

.no-selection {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--q-color-grey-4);
  padding: 2rem;
  text-align: center;

  .select-image {
    width: 120px;
    height: auto;
    margin-bottom: 1rem;
    opacity: 0.6;
  }
}

.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  color: var(--q-color-grey-5);

  p {
    margin-top: 0.5rem;
  }
}

.configured-mappings {
  border: 1px solid var(--q-color-grey-3);
  border-radius: 8px;
  background: white;
  overflow: hidden;

  .dark-theme & {
    background: var(--q-dark);
    border-color: var(--q-color-grey-8);
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    background: var(--q-color-grey-1);
    border-bottom: 1px solid var(--q-color-grey-3);

    .dark-theme & {
      background: var(--q-dark);
      border-color: var(--q-color-grey-8);
    }

    .title {
      display: flex;
      align-items: center;
      font-weight: 600;
      font-size: 1rem;
    }
  }
}

.mapping-table {
  width: 100%;
}

.json-path-cell {
  font-family: monospace;
  color: var(--q-primary);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 250px;
}

.schema-field-cell {
  font-weight: 500;
  color: var(--q-secondary);
}

.operations-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.action-buttons {
  white-space: nowrap;
}

.no-mappings {
  padding: 2rem 0;
  text-align: center;
  color: var(--q-color-grey-5);
}
</style>

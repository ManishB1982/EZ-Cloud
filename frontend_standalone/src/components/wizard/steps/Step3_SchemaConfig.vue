<template>
  <div class="step-schema-config">
    <div class="step-header">
      <div class="step-icon">
        <q-icon name="schema" size="48px" class="text-primary" />
      </div>
      <div class="step-title-section">
        <h2 class="step-title">Schema Rule Configuration</h2>
        <p class="step-subtitle">
          Configure rules for JSON parsing and array processing (fanout).
        </p>
      </div>
    </div>

    <div class="step-content">
      <!-- Convert to JSON Card -->
      <q-card class="wizard-card convert-json-card">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="code" class="q-mr-sm" />
            Convert to JSON
          </div>
          <p class="card-description">
            Select JSON attributes that contain stringified JSON to convert them to proper JSON objects.
          </p>
        </q-card-section>

        <q-card-section>
          <div class="json-fields-selection">
            <div class="selection-header">
              <h6>Available Fields</h6>
              <q-chip color="primary" text-color="white" icon="info">
                Select fields to convert
              </q-chip>
            </div>

            <q-list bordered separator class="json-field-list">
              <q-item v-if="detectedJsonFields.length === 0" class="text-grey-8">
                <q-item-section>
                  No stringified JSON fields detected in your data.
                  You can manually select string fields from the JSON structure below.
                </q-item-section>
              </q-item>

              <q-item
                tag="label"
                v-ripple
                v-for="field in detectedJsonFields"
                :key="field"
              >
                <q-item-section side>
                  <q-checkbox v-model="selectedJsonFields" :val="field" />
                </q-item-section>
                <q-item-section>
                  <q-item-label>{{ formatFieldPath(field) }}</q-item-label>
                  <q-item-label caption>Contains stringified JSON</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-badge color="primary">string</q-badge>
                </q-item-section>
              </q-item>
            </q-list>
          </div>

          <div class="selected-fields" v-if="selectedJsonFields.length > 0">
            <div class="selection-header q-mt-md">
              <h6>Selected Fields ({{ selectedJsonFields.length }})</h6>
            </div>

            <q-list bordered separator>
              <q-item v-for="field in selectedJsonFields" :key="field">
                <q-item-section>
                  <q-item-label>{{ formatFieldPath(field) }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-btn
                    flat
                    round
                    color="negative"
                    icon="delete"
                    size="sm"
                    @click="removeField(field)"
                  >
                    <q-tooltip>Remove field</q-tooltip>
                  </q-btn>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </q-card-section>
      </q-card>

      <!-- Fanout Configuration Card -->
      <q-card class="wizard-card fanout-card q-mt-lg">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="account_tree" class="q-mr-sm" />
            Array Fanout Processing
          </div>
          <p class="card-description">
            Select JSON array elements that should be processed individually. Each selected array will create separate events for each array element.
          </p>
        </q-card-section>

        <q-card-section>
          <div class="json-structure-view">
            <div class="structure-header">
              <h6>JSON Structure</h6>
              <div class="structure-actions">
                <q-chip color="secondary" text-color="white" icon="info">
                  Check arrays to include
                </q-chip>
                <q-btn-group flat dense class="q-ml-md">
                  <q-btn
                    flat
                    dense
                    icon="unfold_more"
                    label="Expand All"
                    @click="expandAllNodes"
                    size="sm"
                  />
                  <q-btn
                    flat
                    dense
                    icon="unfold_less"
                    label="Collapse All"
                    @click="collapseAllNodes"
                    size="sm"
                  />
                  <q-btn
                    flat
                    dense
                    icon="refresh"
                    label="Reset View"
                    @click="resetJsonView"
                    size="sm"
                    color="primary"
                  />
                </q-btn-group>
              </div>
            </div>

            <div class="json-tree-container">
              <div v-if="jsonData" class="json-tree-header q-mb-sm">
                <q-icon name="info" size="16px" color="info" class="q-mr-sm" />
                <span class="text-caption">Click on array elements to select them for processing. Arrays are indicated with <q-badge color="blue" class="q-mx-xs">Array Path</q-badge> label.</span>
              </div>
              <div v-if="jsonData" class="json-tree">
                <JsonTreeViewer
                  :data="getFanoutJsonData"
                  :selection-mode="'both'"
                  :initial-selected-paths="[...selectedJsonFields, ...selectedArrays]"
                  @toggle-node="toggleNode"
                  @select-field="onFieldSelect"
                  @field-selected="onFieldSelect"
                />
              </div>
              <div v-else class="json-tree-empty">
                <q-icon name="error_outline" size="24px" class="q-mr-sm text-warning" />
                No JSON structure available. Please return to the Data Upload step and provide valid JSON data.
              </div>
            </div>
          </div>

          <div class="selected-arrays">
            <div class="selection-header q-mt-md">
              <h6>Selected Arrays for Fanout ({{ selectedArrays.length }})</h6>
            </div>

            <div v-if="selectedArrays.length === 0" class="text-grey-6 q-pa-md text-center">
              No arrays selected. Select arrays from the JSON structure above to enable fanout processing.
            </div>

            <q-list bordered separator v-else>
              <q-item v-for="array in selectedArrays" :key="array">
                <q-item-section>
                  <q-item-label>{{ formatFieldPath(array) }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-btn
                    flat
                    round
                    color="negative"
                    icon="delete"
                    size="sm"
                    @click="removeArray(array)"
                  >
                    <q-tooltip>Remove array</q-tooltip>
                  </q-btn>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </q-card-section>
      </q-card>
    </div>

    <div class="step-actions">
      <q-btn
        flat
        icon="arrow_back"
        label="Previous"
        @click="$emit('prev-step')"
        class="wizard-btn wizard-btn--secondary"
      />

      <q-btn
        unelevated
        color="primary"
        icon-right="arrow_forward"
        label="Continue to Filter Rules"
        @click="proceedToNext"
        class="wizard-btn wizard-btn--primary"
      />
    </div>
  </div>
</template>

<script>
import { mapGetters, mapState } from 'vuex'
import JsonTreeViewer from '../JsonTreeViewer.vue'

export default {
  name: 'Step3_SchemaConfig',

  components: {
    JsonTreeViewer
  },

  data () {
    return {
      selectedJsonFields: [],
      selectedArrays: [],
      expandedNodes: new Set()
    }
  },

  computed: {
    ...mapState('wizard', ['sampleData', 'schemaRules']),
    ...mapGetters('wizard', ['getParsedDataStructure', 'getDetectedJsonFields']),

    jsonData () {
      // Ensure we always return a parsed array/object from data.json
      const ds = this.sampleData?.dataStructure
      if (Array.isArray(ds) || (ds && typeof ds === 'object')) {
        // Check if this is a metadata object with type/children properties
        if (typeof ds === 'object' && !Array.isArray(ds) && ds.type && ds.children) {
          console.warn('dataStructure appears to be a metadata object:', ds)

          // Try to get raw data from parsedData in the store
          if (this.sampleData?.parsedData) {
            try {
              const parsedData = this.sampleData.parsedData
              const data = typeof parsedData === 'string' ? JSON.parse(parsedData) : parsedData
              console.log('Using parsedData instead of metadata object:', data)
              return data
            } catch (e) {
              console.error('Error parsing data:', e)
            }
          }
        }
        return ds
      }
      if (typeof ds === 'string') {
        try {
          const parsed = JSON.parse(ds)
          return parsed
        } catch {
          return null
        }
      }
      return null
    },

    detectedJsonFields () {
      return this.getDetectedJsonFields || this.schemaRules?.detectedStringifiedJson || []
    },

    getFanoutJsonData () {
      // Deep clone to avoid mutating original data
      if (!this.jsonData) {
        console.warn('jsonData is null or undefined')
        // Return a sample structure to help debug
        return [
          {
            event: {
              id: 'sample-123',
              timestamp: '2023-01-01T12:00:00Z',
              data: {
                message: 'Sample log event',
                severity: 'info'
              },
              metadata: [
                { key: 'source', value: 'application' },
                { key: 'host', value: 'server-01' }
              ]
            }
          }
        ]
      }

      // Log the input structure to help debug
      console.log('getFanoutJsonData input:', this.jsonData)

      // Ensure we're working with the actual JSON data
      let rawData = this.jsonData

      // Check if jsonData is already a metadata structure with type/children/path
      // This would indicate we're getting a pre-processed structure rather than raw JSON
      if (typeof rawData === 'object' && rawData !== null && !Array.isArray(rawData) &&
          rawData.type && rawData.children && (rawData.path || rawData.key)) {
        console.warn('Detected metadata object structure instead of raw JSON:', rawData)

        // Get the actual data from Vuex store instead
        const storeData = this.$store.state.wizard?.sampleData?.dataStructure
        if (storeData && (Array.isArray(storeData) || (typeof storeData === 'object' && storeData !== null))) {
          // Use the data structure from the store if available
          console.log('Using dataStructure from store instead:', storeData)
          rawData = storeData
        } else if (this.$store.state.wizard?.sampleData?.parsedData) {
          // If no dataStructure, try using parsedData
          try {
            const parsedData = this.$store.state.wizard.sampleData.parsedData
            console.log('Using parsedData from store instead:', parsedData)
            rawData = typeof parsedData === 'string' ? JSON.parse(parsedData) : parsedData
          } catch (e) {
            console.error('Error parsing data from store:', e)
          }
        } else {
          // Extract useful data from the metadata if possible
          const extractedData = {}
          if (Array.isArray(rawData.children)) {
            rawData.children.forEach(child => {
              if (child && child.key) {
                extractedData[child.key] = child.value !== undefined ? child.value : child
              }
            })
          }

          // If we have extracted data, use it
          if (Object.keys(extractedData).length > 0) {
            rawData = extractedData
            console.log('Using extracted data from metadata:', rawData)
          } else {
            // Create a sample structure that shows arrays for fanout
            rawData = [
              {
                event: {
                  id: 'sample-123',
                  timestamp: '2023-01-01T12:00:00Z',
                  data: {
                    message: 'Sample log event',
                    severity: 'info'
                  },
                  metadata: [
                    { key: 'source', value: 'application' },
                    { key: 'host', value: 'server-01' }
                  ]
                }
              }
            ]
          }
        }
      }

      // Make a deep clone of the data
      const data = JSON.parse(JSON.stringify(rawData))

      // Recursively parse stringified JSON fields if selected
      const parseStringifiedJson = (obj, path = '') => {
        if (Array.isArray(obj)) {
          return obj.map((item, idx) => parseStringifiedJson(item, `${path}[${idx}]`))
        } else if (obj && typeof obj === 'object') {
          for (const key of Object.keys(obj)) {
            const currentPath = path ? `${path}.${key}` : key
            if (
              this.selectedJsonFields.includes(currentPath) &&
              typeof obj[key] === 'string'
            ) {
              try {
                obj[key] = JSON.parse(obj[key])
              } catch (e) {
                // Ignore parse errors
              }
            }
            obj[key] = parseStringifiedJson(obj[key], currentPath)
          }
        }
        return obj
      }

      const result = parseStringifiedJson(data)
      console.log('getFanoutJsonData result:', result)
      return result
    }

    // Removed getFanoutJsonTree as it's not needed and may be causing confusion
  },

  methods: {
    // Format field paths for display in a more readable way
    formatFieldPath (path) {
      if (!path) return path

      // Convert array notation like "[0].json_string" to "json_string (in array)"
      if (path.match(/^\[\d+\]\.\w+/)) {
        const fieldName = path.split('.')[1]
        return `${fieldName} (in array)`
      }

      return path
    },

    proceedToNext () {
      // Update Vuex store with schema configuration
      this.$store.commit('wizard/UPDATE_SCHEMA_RULES', {
        convertToJson: this.selectedJsonFields,
        fanout: this.selectedArrays
      })

      this.$emit('step-valid')
      this.$emit('next-step')
    },

    removeField (field) {
      const index = this.selectedJsonFields.indexOf(field)
      if (index !== -1) {
        this.selectedJsonFields.splice(index, 1)
      }
    },

    removeArray (array) {
      const index = this.selectedArrays.indexOf(array)
      if (index !== -1) {
        this.selectedArrays.splice(index, 1)
      }
    },

    toggleNode (path) {
      if (this.expandedNodes.has(path)) {
        this.expandedNodes.delete(path)
      } else {
        this.expandedNodes.add(path)
      }
    },

    onFieldSelect (path, node) {
      console.log('Field selected:', path, node)

      // Handle case where node is directly passed or from field-selected event
      let selectionType, isArrayNode, isPotentialJsonNode

      if (typeof node === 'object' && node !== null) {
        // If node is an object with type property (from JsonTreeNode)
        selectionType = node.type || 'unknown'
        isArrayNode = node.isArray || selectionType === 'array'
        isPotentialJsonNode = node.isPotentialJson || selectionType === 'json'

        // Check if this is a metadata object (has type, key, children properties)
        if (node.type && node.children && !isArrayNode && !isPotentialJsonNode) {
          console.warn('Detected metadata object in onFieldSelect, attempting to handle', node)

          // Try to infer the correct type from the metadata structure
          if (node.type === 'array' || (Array.isArray(node.children) && node.children.length > 0)) {
            isArrayNode = true
            console.log('Inferred array type from metadata object')
          } else if (typeof node.value === 'string' &&
                    (node.value.startsWith('{') || node.value.startsWith('[')) &&
                    (node.value.endsWith('}') || node.value.endsWith(']'))) {
            isPotentialJsonNode = true
            console.log('Inferred JSON type from metadata object')
          }
        }
      } else if (typeof node === 'string') {
        // If node is a string (direct type)
        selectionType = node
        isArrayNode = node === 'array'
        isPotentialJsonNode = node === 'json'
      } else if (path && path.selected !== undefined) {
        // Handle event object format from field-selected event
        selectionType = path.type
        path = path.path
        isArrayNode = selectionType === 'array'
        isPotentialJsonNode = selectionType === 'json'
      }

      // Handle array selection
      if (selectionType === 'array' || isArrayNode) {
        if (this.selectedArrays.includes(path)) {
          console.log(`Removing array path: ${path}`)
          this.removeArray(path)
        } else {
          console.log(`Adding array path: ${path}`)
          this.selectedArrays.push(path)
        }
        console.log('Current selectedArrays:', this.selectedArrays)
      } else if (selectionType === 'json' || isPotentialJsonNode) { // Handle JSON string selection
        if (this.selectedJsonFields.includes(path)) {
          console.log(`Removing JSON field: ${path}`)
          this.removeField(path)
        } else {
          console.log(`Adding JSON field: ${path}`)
          this.selectedJsonFields.push(path)
        }
        console.log('Current selectedJsonFields:', this.selectedJsonFields)
      }

      // Force component update to reflect changes in the tree view
      this.$nextTick(() => {
        this.$forceUpdate()
      })
    },

    expandAllNodes () {
      if (this.jsonData) {
        const paths = this.getAllNodePaths(this.jsonData)
        console.log('Expanding all nodes:', paths)
        this.expandedNodes = new Set(paths)
        // Add a special root node path
        this.expandedNodes.add('root')
      }
    },

    collapseAllNodes () {
      this.expandedNodes.clear()
    },

    resetJsonView () {
      // Clear and initialize essential nodes
      this.expandedNodes.clear()
      this.expandedNodes.add('root')

      // Force reload of the JSON data structure
      this.$nextTick(() => {
        console.log('Resetting JSON view with fresh data')
        // Force component refresh
        this.$forceUpdate()
      })
    },

    getAllNodePaths (node, path = '') {
      let paths = []

      // Handle the metadata structure with path/children properties
      if (node && typeof node === 'object') {
        if (node.path) {
          paths.push(node.path)
        }

        if (node.children && Array.isArray(node.children)) {
          node.children.forEach(child => {
            paths = paths.concat(this.getAllNodePaths(child))
          })
          return paths
        }
      }

      // Handle regular objects and arrays
      if (Array.isArray(node)) {
        // For arrays, process first few elements to avoid processing everything
        const maxItems = Math.min(node.length, 5)
        for (let i = 0; i < maxItems; i++) {
          const childPath = path ? `${path}[${i}]` : `[${i}]`
          paths.push(childPath)
          if (typeof node[i] === 'object' && node[i] !== null) {
            paths = paths.concat(this.getAllNodePaths(node[i], childPath))
          }
        }
      } else if (node && typeof node === 'object' && node !== null) {
        // For objects, process each property
        for (const key in node) {
          const childPath = path ? `${path}.${key}` : key
          paths.push(childPath)
          if (typeof node[key] === 'object' && node[key] !== null) {
            paths = paths.concat(this.getAllNodePaths(node[key], childPath))
          }
        }
      }

      return paths
    }
  },

  created () {
    // Initialize from store state if available
    const storeSchemaRules = this.$store.state.wizard?.schemaRules
    if (storeSchemaRules) {
      // Make sure we have arrays even if the data is null
      const convertToJson = Array.isArray(storeSchemaRules.convertToJson) ? storeSchemaRules.convertToJson : []
      const fanout = Array.isArray(storeSchemaRules.fanout) ? storeSchemaRules.fanout : []

      this.selectedJsonFields = [...convertToJson]
      this.selectedArrays = [...fanout]

      console.log('Schema rules loaded:', {
        convertToJson: this.selectedJsonFields,
        fanout: this.selectedArrays
      })
    }

    // Check if we have data structure from Step2
    const sampleData = this.$store.state.wizard?.sampleData
    if (sampleData && !sampleData.dataStructure && sampleData.parsedData) {
      // If we don't have a data structure but we do have parsed data,
      // it means the data structure wasn't properly generated
      console.warn('Data structure not found but parsed data exists. Attempting to analyze structure...')

      // Use the store action to analyze the data
      this.$store.dispatch('wizard/processSampleData', {
        rawData: sampleData.rawData,
        inputMethod: sampleData.inputMethod
      })
    }
  },

  mounted () {
    // Always expand the root node by default
    this.expandedNodes.add('root')

    // Auto-expand array paths to make them more visible
    if (this.jsonData) {
      console.log('JSON data loaded, expanding nodes')

      // Auto-expand first level nodes for better visibility
      if (typeof this.jsonData === 'object' && this.jsonData !== null) {
        if (Array.isArray(this.jsonData)) {
          // If it's an array, expand first few items
          const maxItems = Math.min(3, this.jsonData.length)
          for (let i = 0; i < maxItems; i++) {
            this.expandedNodes.add(`root[${i}]`)

            // If the item is an object, expand its properties too
            if (typeof this.jsonData[i] === 'object' && this.jsonData[i] !== null) {
              const itemKeys = Object.keys(this.jsonData[i]).slice(0, 3)
              itemKeys.forEach(key => {
                this.expandedNodes.add(`root[${i}].${key}`)
              })
            }
          }
        } else {
          // If it's an object, expand its first level properties
          const keys = Object.keys(this.jsonData).slice(0, 5)
          keys.forEach(key => {
            this.expandedNodes.add(`root.${key}`)

            // If the property is an array, expand its first item
            if (Array.isArray(this.jsonData[key]) && this.jsonData[key].length > 0) {
              this.expandedNodes.add(`root.${key}[0]`)
            } else if (typeof this.jsonData[key] === 'object' && this.jsonData[key] !== null) { // If the property is an object, expand it
              const subKeys = Object.keys(this.jsonData[key]).slice(0, 2)
              subKeys.forEach(subKey => {
                this.expandedNodes.add(`root.${key}.${subKey}`)
              })
            }
          })
        }
      }
    }

    // Auto-expand paths to detected JSON fields
    if (this.getDetectedJsonFields) {
      this.getDetectedJsonFields.forEach(path => {
        const parts = path.split('.')
        let currentPath = ''

        // Expand each parent path leading to the JSON field
        parts.forEach((part, index) => {
          currentPath = index === 0 ? part : `${currentPath}.${part}`
          this.expandedNodes.add(currentPath)
        })
      })
    }

    // Also expand paths to detected array paths
    if (this.schemaRules && this.schemaRules.fanout) {
      this.schemaRules.fanout.forEach(path => {
        const parts = path.split('.')
        let currentPath = ''
        parts.forEach((part, index) => {
          currentPath = index === 0 ? part : `${currentPath}.${part}`
          this.expandedNodes.add(currentPath)
        })
      })
    }

    // If there are detected JSON fields, auto-select them
    if (this.detectedJsonFields && this.detectedJsonFields.length > 0) {
      // Only auto-select if nothing is already selected
      if (this.selectedJsonFields.length === 0) {
        this.selectedJsonFields = [...this.detectedJsonFields]
      }
    }

    // Set a small delay to check data and force refresh if needed
    setTimeout(() => {
      if (this.jsonData) {
        console.log('JsonData ready, refreshing component')
        this.$forceUpdate()
      } else if (this.sampleData?.dataStructure) {
        console.log('Forcing component refresh to load data structure')
        this.$forceUpdate()
      }
    }, 300)
  }
}
</script>

<style lang="scss" scoped>
.step-schema-config {
  max-width: 900px;
  margin: 0 auto;
}

.step-header {
  display: flex;
  align-items: flex-start;
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--q-color-grey-3);
}

.step-icon {
  margin-right: 1.5rem;
  padding: 1rem;
  background: rgba(25, 118, 210, 0.1);
  border-radius: 12px;
}

.step-title {
  font-size: 2rem;
  font-weight: 600;
  margin: 0 0 0.5rem 0;
}

.step-subtitle {
  font-size: 1.125rem;
  color: var(--q-color-grey-7);
  margin: 0;
}

.step-content {
  margin-bottom: 3rem;
}

.step-actions {
  display: flex;
  justify-content: space-between;
  padding-top: 2rem;
  border-top: 1px solid var(--q-color-grey-3);
}

.wizard-btn {
  padding: 8px 16px;
  border-radius: 6px;
}

/* New Styles for Schema Config */
.card-header {
  background: var(--q-color-grey-1);
  border-bottom: 1px solid var(--q-color-grey-3);
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--q-color-grey-9);
  display: flex;
  align-items: center;
  margin-bottom: 0.5rem;
}

.card-description {
  color: var(--q-color-grey-6);
  margin: 0;
  line-height: 1.4;
}

.selection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;

  h6 {
    margin: 0;
    font-size: 1.1rem;
    color: var(--q-color-grey-8);
  }
}

.json-field-list {
  border-radius: 8px;
  margin-bottom: 1rem;
}

.json-structure-view {
  border: none;
  border-radius: 8px;
  background-color: var(--q-color-grey-1);
  padding: 1rem;
}

.structure-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;

  h6 {
    margin: 0;
    font-size: 1.1rem;
    color: var(--q-color-grey-8);
  }

  .structure-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }
}

.json-tree-container {
  background-color: white;
  border: none;
  border-radius: 6px;
  padding: 1rem;
  max-height: 400px;
  overflow-y: auto;
  font-family: monospace;
}

.json-tree-header {
  background-color: rgba(25, 118, 210, 0.05);
  padding: 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
}

.json-tree {
  line-height: 1.6;
}

.json-tree-empty {
  padding: 20px;
  text-align: center;
  color: var(--q-color-grey-7);
  font-style: italic;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tree-node {
  white-space: nowrap;
}

.indented {
  padding-left: 20px;
}

.double-indented {
  padding-left: 40px;
}

.triple-indented {
  padding-left: 60px;
}

.quadruple-indented {
  padding-left: 80px;
}

.node-key {
  color: #0b7285;
  font-weight: bold;
  margin-right: 5px;
}

.node-bracket {
  color: #868e96;
  font-weight: normal;
}

.node-type {
  color: #868e96;
  font-style: italic;
  margin-left: 5px;
}

.inline-checkbox {
  display: inline-block;
  margin: 0 8px;
}
</style>

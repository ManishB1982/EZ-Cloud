<template>
  <div class="json-tree-viewer q-pa-sm">
    <div v-if="!data || Object.keys(data).length === 0" class="text-grey q-pa-md">
      No data to display
    </div>
    <div v-else-if="isMetadataObject" class="text-negative q-pa-md">
      <q-icon name="error" size="24px" class="q-mr-sm" />
      Error: Received metadata object instead of JSON data. Please check console for details.
    </div>
    <div v-else class="tree-container">
      <div class="json-tree">
        <json-tree-node
          :node="processedData"
          :path="'root'"
          :level="0"
          :is-root="true"
          :selected-paths="selectedPaths"
          :potential-json-paths="potentialJsonPaths"
          :array-paths="arrayPaths"
          @toggle-node="toggleNode"
          @select-field="selectField"
        />
        <!-- No debug info needed here -->
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed, watch, provide } from 'vue'
import JsonTreeNode from './JsonTreeNode.vue'

export default defineComponent({
  name: 'JsonTreeViewer',

  components: {
    JsonTreeNode
  },

  props: {
    /**
     * The JSON data to display in the tree view
     */
    data: {
      type: [Object, Array],
      required: true
    },

    /**
     * Mode of selection ('array' for array fanout, 'json' for stringified JSON)
     */
    selectionMode: {
      type: String,
      default: 'array',
      validator: (value) => ['array', 'json', 'both'].includes(value)
    },

    /**
     * Initially selected field paths
     */
    initialSelectedPaths: {
      type: Array,
      default: () => []
    }
  },

  emits: ['update:selected', 'node-toggled', 'field-selected', 'select-field'],

  setup (props, { emit }) {
    // Track expanded nodes
    const expandedNodes = ref(new Set())

    // Track selected field paths
    const selectedPaths = ref([...props.initialSelectedPaths])

    // Track parsed JSON strings
    const parsedJsonFields = ref(new Map())

    // Check if we received a metadata object instead of raw JSON
    const isMetadataObject = computed(() => {
      const data = props.data
      if (!data || typeof data !== 'object') return false

      // Check for typical metadata structure patterns
      // More robust check for metadata objects - must have type, children, and either path or key properties
      const hasMetadataStructure = typeof data === 'object' &&
                                 !Array.isArray(data) &&
                                 data.type &&
                                 data.children &&
                                 (data.path || data.key)

      if (hasMetadataStructure) {
        console.error('JsonTreeViewer received metadata object instead of raw JSON', data)
      }

      return hasMetadataStructure
    })

    // Processed data with parsed JSON
    const processedData = computed(() => {
      // Check if the input data is valid
      if (!props.data) {
        console.warn('Empty data provided to JsonTreeViewer')
        return {}
      }

      // Handle different types of data
      const dataToProcess = props.data

      // Check if we got a metadata object instead of raw JSON
      if (isMetadataObject.value) {
        console.warn('Received metadata object instead of raw JSON in JsonTreeViewer', props.data)

        // Return a simple structure rather than trying to process the metadata
        return { error: 'Invalid data format. Please check the console for details.' }
      }

      // Handle primitive types (convert to object representation)
      if (typeof dataToProcess !== 'object' || dataToProcess === null) {
        console.warn('Non-object data provided to JsonTreeViewer:', dataToProcess)
        return { value: dataToProcess }
      }

      // Start with a deep copy of the original data
      let processed
      try {
        processed = JSON.parse(JSON.stringify(dataToProcess))
      } catch (e) {
        console.error('Error cloning data for JsonTreeViewer:', e)
        return { error: 'Could not process data structure' }
      }

      console.log('JsonTreeViewer processedData input:', dataToProcess)

      // Apply all JSON parsing based on selected fields
      selectedPaths.value.forEach(path => {
        if (potentialJsonPaths.value.includes(path)) {
          const value = getFieldValueByPath(processed, path)
          if (typeof value === 'string') {
            try {
              // Parse the JSON string
              const parsedValue = JSON.parse(value)
              // Store the parsed result
              parsedJsonFields.value.set(path, parsedValue)
              // Update the processed data
              processed = setFieldValueByPath(processed, path, parsedValue)
            } catch (error) {
              console.error(`Error parsing JSON at ${path}:`, error)
            }
          }
        }
      })

      console.log('JsonTreeViewer processedData output:', processed)
      return processed
    })

    // Detect array paths and potential JSON string paths
    const arrayPaths = computed(() => {
      const paths = []
      const processedPaths = new Set() // Track processed paths to avoid duplicates

      const traverse = (obj, path = '', normalizedPath = '') => {
        if (obj === null || obj === undefined) return

        // Skip metadata objects with type/children structure
        if (typeof obj === 'object' && obj !== null && !Array.isArray(obj) &&
            obj.type && obj.children && (obj.path || obj.key)) {
          console.warn('Skipping metadata object in arrayPaths:', obj)
          return
        }

        // Use normalized path for uniqueness checks
        const pathForCheck = normalizedPath || path

        if (Array.isArray(obj)) {
          // Only add the path if we haven't processed this structure yet
          // Make sure the path exists and isn't empty before adding it
          if (path && path.trim() !== '' && !processedPaths.has(pathForCheck)) {
            // Add to paths array and mark as processed
            console.log('Adding array path:', path)
            paths.push(path)
            processedPaths.add(pathForCheck)
          }

          if (obj.length > 0) {
            // Check if array items have consistent structure
            const hasSameStructure = obj.length >= 2 &&
                                   checkArrayItemsHaveSameStructure(obj.slice(0, Math.min(5, obj.length)))

            if (hasSameStructure && obj.every(item => typeof item === 'object' && item !== null)) {
              // Process just the first item but with a normalized path
              const firstItem = obj[0]
              const itemNormalizedPath = path ? `${path}[*]` : '[*]' // Using * to indicate any array index
              const itemPath = path ? `${path}[0]` : '[0]' // Use first item for actual reference

              traverse(firstItem, itemPath, itemNormalizedPath)
            } else {
              // If items have different structures, process each separately
              const maxItems = Math.min(obj.length, 5)
              for (let i = 0; i < maxItems; i++) {
                if (typeof obj[i] === 'object' && obj[i] !== null) {
                  traverse(obj[i], `${path}[${i}]`)
                }
              }
            }
          }
        } else if (typeof obj === 'object') {
          for (const key in obj) {
            const nextPath = path ? `${path}.${key}` : key
            const nextNormalizedPath = normalizedPath ? `${normalizedPath}.${key}` : key
            traverse(obj[key], nextPath, nextNormalizedPath)
          }
        }
      }

      // Helper to check if array items have the same structure
      function checkArrayItemsHaveSameStructure (items) {
        if (!items || items.length < 2) return true
        if (!items.every(item => item && typeof item === 'object')) return false

        // Compare object keys of first two items to check for structural similarity
        const firstItemKeys = Object.keys(items[0]).sort().join(',')
        return items.slice(1).every(item => {
          return Object.keys(item).sort().join(',') === firstItemKeys
        })
      }

      // Start traversal with props.data
      traverse(props.data)
      console.log('Detected array paths:', paths)
      return paths
    })

    const potentialJsonPaths = computed(() => {
      const paths = []
      // const uniqueStructures = new Map() // Map to track unique structures in arrays (unused)

      const traverse = (obj, path = '', normalizedPath = '') => {
        if (obj === null || obj === undefined) return

        // Skip metadata objects with type/children structure
        if (typeof obj === 'object' && obj !== null && !Array.isArray(obj) &&
            obj.type && obj.children && (obj.path || obj.key)) {
          console.warn('Skipping metadata object in potentialJsonPaths:', obj)
          return
        }

        // Use normalized path for uniqueness checks
        // const pathForCheck = normalizedPath || path // Currently unused

        if (typeof obj === 'string') {
          // Check if the string might be JSON
          if ((obj.startsWith('{') && obj.endsWith('}')) ||
              (obj.startsWith('[') && obj.endsWith(']'))) {
            try {
              JSON.parse(obj)
              paths.push(path)
            } catch (e) {
              // Not valid JSON, ignore
            }
          }
        } else if (Array.isArray(obj)) {
          if (obj.length > 0) {
            // Check if array items have the same structure
            const hasSameStructure = checkArrayItemsHaveSameStructure(obj)

            if (hasSameStructure && obj.every(item => typeof item === 'object' && item !== null)) {
              // Process just the first item but use a normalized path for structure analysis
              const firstItem = obj[0]
              const itemNormalizedPath = path ? `${path}[*]` : '[*]' // Using * to indicate any array index
              const itemPath = path ? `${path}[0]` : '[0]' // Use first item's path for actual reference

              traverse(firstItem, itemPath, itemNormalizedPath)
            } else {
              // If items have different structures, process each separately
              const maxItems = Math.min(obj.length, 5)
              for (let i = 0; i < maxItems; i++) {
                if (typeof obj[i] === 'object' && obj[i] !== null) {
                  traverse(obj[i], `${path}[${i}]`)
                }
              }
            }
          }
        } else if (typeof obj === 'object') {
          for (const key in obj) {
            const nextPath = path ? `${path}.${key}` : key
            const nextNormalizedPath = normalizedPath ? `${normalizedPath}.${key}` : key
            traverse(obj[key], nextPath, nextNormalizedPath)
          }
        }
      }

      // Helper to check if array items have the same structure
      function checkArrayItemsHaveSameStructure (items) {
        if (items.length < 2) return true
        if (!items.every(item => item && typeof item === 'object')) return false

        // Compare object keys of first two items to check for structural similarity
        const firstItemKeys = Object.keys(items[0]).sort().join(',')
        return items.slice(1, 5).every(item => {
          return Object.keys(item).sort().join(',') === firstItemKeys
        })
      }

      traverse(props.data)
      return paths
    })

    // Toggle node expansion
    const toggleNode = (path) => {
      if (expandedNodes.value.has(path)) {
        expandedNodes.value.delete(path)
      } else {
        expandedNodes.value.add(path)
      }

      emit('node-toggled', {
        path,
        expanded: expandedNodes.value.has(path)
      })
    }

    // Provide expandedNodes to child components to prevent infinite recursion
    provide('expandedNodes', expandedNodes)
    // Provide selectionMode to child components
    provide('selectionMode', props.selectionMode)

    /**
     * Get a field value from an object by path
     */
    const getFieldValueByPath = (obj, path) => {
      if (!obj || !path || path === 'root') return obj

      try {
        // Handle array indices in path
        const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.')
        let current = obj

        for (const part of parts) {
          if (current === undefined || current === null) return undefined
          if (typeof current !== 'object') return undefined

          // Handle numeric indices properly
          const index = /^\d+$/.test(part) ? parseInt(part) : part
          current = current[index]
        }

        return current
      } catch (e) {
        console.error(`Error getting value at path '${path}':`, e)
        return undefined
      }
    }

    /**
     * Set a field value in an object by path
     */
    const setFieldValueByPath = (obj, path, value) => {
      if (!obj || !path || path === 'root') {
        return value // Replace the entire object
      }

      try {
        // Create a deep copy first
        const result = JSON.parse(JSON.stringify(obj))

        // Handle array indices in path
        const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.')
        const lastPart = parts.pop()

        // Navigate to the parent object
        let current = result
        for (const part of parts) {
          // Handle numeric indices properly
          const index = /^\d+$/.test(part) ? parseInt(part) : part

          if (current[index] === undefined) {
            // Create missing objects/arrays in the path
            const nextPartRaw = parts[parts.indexOf(part) + 1] || lastPart
            const isNextNumeric = /^\d+$/.test(nextPartRaw)
            current[index] = isNextNumeric ? [] : {}
          }
          current = current[index]
        }

        // Set the value - handle numeric indices for the last part too
        const finalIndex = /^\d+$/.test(lastPart) ? parseInt(lastPart) : lastPart
        current[finalIndex] = value
        return result
      } catch (e) {
        console.error(`Error setting value at path '${path}':`, e)
        return obj // Return original object unchanged on error
      }
    }

    // Select/deselect a field
    const selectField = (path, type) => {
      // Handle both formats - object with type property and direct type string
      const typeValue = typeof type === 'object' ? type.type : type
      const nodePath = typeof type === 'object' ? path : path
      const nodeInfo = typeof type === 'object' ? type : { type: type }

      console.log('JsonTreeViewer selectField:', nodePath, nodeInfo)

      const index = selectedPaths.value.findIndex(p => p === nodePath)
      let existingPathIndex = -1 // Initialize existingPathIndex with a default value

      // Check if the selection mode matches the field type
      const isValidSelection = (
        (props.selectionMode === 'array' && typeValue === 'array') ||
        (props.selectionMode === 'json' && typeValue === 'json') ||
        (props.selectionMode === 'both')
      )

      if (!isValidSelection) {
        return
      }

      // Check if we're dealing with an array item path like [0].field_name
      if (nodePath && nodePath.match(/^\[\d+\]\.\w+/)) {
        const fieldName = nodePath.split('.')[1]
        console.log(`Selected array item field: ${nodePath}, field name: ${fieldName}`)

        // Check if another array item with the same field is already selected
        // and use that existing selection rather than adding a duplicate
        existingPathIndex = selectedPaths.value.findIndex(p => {
          // Match other array indices for the same field name
          return p.match(/^\[\d+\]\.\w+/) && p.split('.')[1] === fieldName
        })

        if (existingPathIndex >= 0 && index < 0) {
          // If another instance is selected, use that one's path instead
          // This ensures we don't add duplicates but still track the selection
          console.log(`Using existing selection: ${selectedPaths.value[existingPathIndex]}`)
          path = selectedPaths.value[existingPathIndex]
        }
      }

      // Check which index to use - either the original one or existingPathIndex if applicable
      const effectiveIndex = (nodePath.match(/^\[\d+\]\.\w+/) && existingPathIndex >= 0 && index < 0) ? existingPathIndex : index

      if (effectiveIndex >= 0) {
        // Deselect
        selectedPaths.value.splice(effectiveIndex, 1)
      } else {
        // Select
        selectedPaths.value.push(nodePath)
      }

      // Emit events for different handlers
      emit('update:selected', [...selectedPaths.value])
      emit('field-selected', {
        path: nodePath,
        selected: index < 0,
        type: typeValue
      })
      emit('select-field', nodePath, nodeInfo)
    }

    // Watch for changes in initial selected paths
    watch(() => props.initialSelectedPaths, (newPaths) => {
      selectedPaths.value = [...newPaths]
    })

    return {
      expandedNodes,
      selectedPaths,
      arrayPaths,
      potentialJsonPaths,
      processedData,
      parsedJsonFields,
      toggleNode,
      selectField,
      isMetadataObject
    }
  }
})
</script>

<style lang="scss" scoped>
.json-tree-viewer {
  max-height: 60vh;
  overflow: auto;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 4px;
  background-color: #fff;

  .body--dark & {
    background-color: var(--q-dark);
    border-color: var(--q-color-grey-8, #424242);
  }

  /* Make sure checkboxes are visible */
  .q-checkbox {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  /* Highlight array rows */
  .json-tree-node:has(.debug-indicator) {
    background-color: rgba(25, 118, 210, 0.05);
  }
}

.tree-container {
  font-family: monospace;
  font-size: 14px;
  line-height: 1.5;
}

.json-tree {
  padding: 0.5rem;
  overflow-x: auto; /* Add horizontal scrolling for wide structures */
}
</style>

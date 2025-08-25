<template>
  <div class="step-data-upload">
    <!-- Step Header -->
    <div class="step-header">
      <div class="step-icon">
        <q-icon name="cloud_upload" size="48px" class="text-primary" />
      </div>
      <div class="step-title-section">
        <h2 class="step-title">Sample Data Input</h2>
        <p class="step-subtitle">
          Provide representative JSON samples that your policy will process.
          This data will be analyzed to identify structure patterns and suggest optimal parsing rules.
        </p>
      </div>
    </div>

    <div class="step-content">
      <!-- Input Method Selection -->
      <q-card class="method-selection-card wizard-card">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="input" class="q-mr-sm" />
            Data Input Method
          </div>
          <p class="card-description">
            Choose how you want to provide your sample JSON data.
          </p>
        </q-card-section>

        <q-card-section class="card-content">
          <q-tabs
            v-model="sampleData.inputMethod"
            dense
            class="input-method-tabs"
            active-color="primary"
            indicator-color="primary"
            @input="onInputMethodChange"
          >
            <q-tab name="manual" icon="edit" label="Manual Input" />
            <q-tab name="file" icon="upload_file" label="File Upload" />
            <q-tab name="multiple" icon="format_list_bulleted" label="Multiple Logs" />
          </q-tabs>

          <q-tab-panels
            v-model="sampleData.inputMethod"
            animated
            transition-prev="jump-up"
            transition-next="jump-down"
            class="input-panels"
          >
            <!-- Manual Input Tab -->
            <q-tab-panel name="manual" class="input-panel">
              <div class="panel-header">
                <q-icon name="edit" class="q-mr-sm" />
                <span class="text-h6">Paste JSON Data</span>
              </div>
              <p class="panel-description">
                Paste a single JSON object or array that represents your log data.
              </p>

              <div class="json-input-container">
                <q-input
                  v-model="sampleData.rawData"
                  type="textarea"
                  outlined
                  dense
                  placeholder="Paste your JSON data here..."
                  rows="12"
                  :error="hasValidationError"
                  :error-message="validationErrorMessage"
                  @input="onDataInput"
                  @blur="validateJsonData"
                  class="json-textarea"
                  :class="{ 'has-valid-json': isValidJson, 'has-invalid-json': hasValidationError }"
                >
                  <template v-slot:append>
                    <q-btn
                      flat
                      dense
                      icon="content_paste"
                      @click="pasteFromClipboard"
                      class="paste-btn"
                    >
                      <q-tooltip>Paste from clipboard</q-tooltip>
                    </q-btn>
                  </template>
                </q-input>

                <!-- Format Helper -->
                <div class="format-actions">
                  <q-btn
                    flat
                    dense
                    icon="auto_fix_high"
                    label="Format JSON"
                    :disable="!isValidJson"
                    @click="formatJson"
                    class="format-btn"
                  />
                  <q-btn
                    v-if="isValidJson && canConvertToMultiple"
                    flat
                    dense
                    icon="transform"
                    label="Convert to Multiple Logs"
                    color="primary"
                    @click="convertToMultilineFormat"
                    class="convert-btn"
                  />
                  <q-btn
                    flat
                    dense
                    icon="clear"
                    label="Clear"
                    @click="clearData"
                    class="clear-btn"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- File Upload Tab -->
            <q-tab-panel name="file" class="input-panel">
              <div class="panel-header">
                <q-icon name="upload_file" class="q-mr-sm" />
                <span class="text-h6">Upload File</span>
              </div>
              <p class="panel-description">
                Upload a .json or .txt file containing your sample data. Both single JSON objects and multiple JSON objects (one per line) are supported.
              </p>

              <!-- Info banner about multiple JSON support -->
              <q-banner class="bg-info text-white q-mb-md">
                <template v-slot:avatar>
                  <q-icon name="info" />
                </template>
                <strong>Multiple JSON logs supported!</strong> Your file can contain either a single JSON object/array or multiple JSON objects (one per line). The system will automatically detect and process the format accordingly.
              </q-banner>

              <div class="file-upload-area">
                <q-file
                  v-model="uploadedFile"
                  accept=".json,.txt"
                  outlined
                  dense
                  label="Choose file (.json or .txt)"
                  hint="Maximum file size: 10MB"
                  :error="hasFileError"
                  :error-message="fileErrorMessage"
                  @input="onFileUpload"
                  class="file-input"
                >
                  <template v-slot:prepend>
                    <q-icon name="attach_file" />
                  </template>
                </q-file>

                <!-- Drag & Drop Zone -->
                <div
                  class="drop-zone"
                  :class="{ 'drag-over': isDragOver, 'has-file': uploadedFile }"
                  @drop="onFileDrop"
                  @dragover.prevent="isDragOver = true"
                  @dragleave.prevent="handleDragLeave"
                  @dragenter.prevent="handleDragEnter"
                  ref="dropZone"
                >
                  <div class="drop-zone-content">
                    <q-icon
                      :name="uploadedFile ? 'check_circle' : 'cloud_upload'"
                      size="48px"
                      :class="uploadedFile ? 'text-positive' : 'text-grey-5'"
                    />
                    <div class="drop-text">
                      <span v-if="!uploadedFile">
                        Drop your JSON or text file here or click to browse
                      </span>
                      <span v-else class="text-positive">
                        {{ uploadedFile.name }} uploaded successfully
                      </span>
                    </div>

                    <div v-if="!uploadedFile" class="file-format-hint q-mt-md">
                      <q-badge color="primary" class="q-mr-sm">SINGLE JSON</q-badge>
                      <q-badge color="primary">MULTIPLE JSON LOGS</q-badge>
                    </div>
                  </div>
                </div>
              </div>
            </q-tab-panel>

            <!-- Multiple Logs Tab -->
            <q-tab-panel name="multiple" class="input-panel">
              <div class="panel-header">
                <q-icon name="format_list_bulleted" class="q-mr-sm" />
                <span class="text-h6">Multiple JSON Objects</span>
              </div>
              <p class="panel-description">
                Paste multiple JSON objects, one per line. Each line should be a complete JSON object.
              </p>

              <!-- Warning when formatted multi-line JSON is detected -->
              <q-banner v-if="formattedJsonDetected" rounded dense class="bg-warning text-white q-mb-md">
                <template v-slot:avatar>
                  <q-icon name="warning" />
                </template>
                <strong>Formatted multi-line JSON objects detected!</strong> Please remove formatting and ensure each JSON object is on a single line for proper processing.
                <template v-slot:action>
                  <q-btn flat dense label="Format Correctly" @click="convertToMultilineFormat" />
                </template>
              </q-banner>

              <!-- Info about multiple JSON format -->
              <q-banner v-else rounded dense class="bg-info text-white q-mb-md">
                <template v-slot:avatar>
                  <q-icon name="info" />
                </template>
                <strong>Multiple JSON logs mode</strong> - Each line should contain exactly one complete JSON object. This format is ideal for processing multiple log entries.
              </q-banner>

              <div class="multiple-input-container">
                <q-input
                  v-model="sampleData.rawData"
                  type="textarea"
                  outlined
                  dense
                  placeholder='{"event": "log1"}\n{"event": "log2"}\n{"event": "log3"}'
                  rows="12"
                  :error="hasValidationError"
                  :error-message="validationErrorMessage"
                  @input="onDataInput"
                  @blur="validateJsonData"
                  class="json-textarea multiple-logs"
                  :class="{ 'has-valid-json': isValidJson, 'has-invalid-json': hasValidationError }"
                />

                <div class="multiple-format-actions">
                  <div class="line-count-info">
                    <q-chip
                      dense
                      color="primary"
                      text-color="white"
                      icon="format_list_numbered"
                    >
                      {{ lineCount }} lines
                    </q-chip>
                    <q-chip
                      v-if="validLogCount > 0"
                      dense
                      color="positive"
                      text-color="white"
                      icon="check"
                    >
                      {{ validLogCount }} valid JSON objects
                    </q-chip>
                  </div>

                  <div class="format-actions">
                    <q-btn
                      flat
                      dense
                      icon="format_align_justify"
                      label="Format One Per Line"
                      :disable="!isValidJson"
                      @click="convertToMultilineFormat"
                      class="format-btn"
                      size="sm"
                    />
                    <q-btn
                      v-if="isValidJson && validLogCount > 0"
                      flat
                      dense
                      icon="transform"
                      label="Convert to Array"
                      color="primary"
                      @click="convertToArrayFormat"
                      class="convert-btn"
                      size="sm"
                    />
                  </div>
                </div>
              </div>
            </q-tab-panel>
          </q-tab-panels>
        </q-card-section>
      </q-card>

      <!-- Validation Results -->
      <transition name="slide-fade">
        <q-card
          v-if="sampleData.validationResult.errors.length || sampleData.validationResult.warnings.length"
          class="validation-card wizard-card"
        >
          <q-card-section class="card-header">
            <div class="card-title">
              <q-icon name="rule" class="q-mr-sm" />
              Validation Results
            </div>
          </q-card-section>

          <q-card-section class="card-content">
            <!-- Errors -->
            <div v-if="sampleData.validationResult.errors.length" class="validation-errors">
              <h6 class="text-negative q-mb-md">Errors</h6>
              <q-list dense>
                <q-item
                  v-for="(error, index) in sampleData.validationResult.errors"
                  :key="`error-${index}`"
                  class="error-item"
                >
                  <q-item-section avatar>
                    <q-icon name="error" color="negative" />
                  </q-item-section>
                  <q-item-section>{{ error }}</q-item-section>
                </q-item>
              </q-list>
            </div>

            <!-- Warnings -->
            <div v-if="sampleData.validationResult.warnings.length" class="validation-warnings q-mt-md">
              <h6 class="text-warning q-mb-md">Warnings</h6>
              <q-list dense>
                <q-item
                  v-for="(warning, index) in sampleData.validationResult.warnings"
                  :key="`warning-${index}`"
                  class="warning-item"
                >
                  <q-item-section avatar>
                    <q-icon name="warning" color="warning" />
                  </q-item-section>
                  <q-item-section>{{ warning }}</q-item-section>
                </q-item>
              </q-list>
            </div>
          </q-card-section>
        </q-card>
      </transition>

      <!-- Data Preview -->
      <transition name="slide-fade">
        <q-card v-if="sampleData.parsedData" class="data-preview-card wizard-card">
          <q-card-section class="card-header">
            <div class="card-title">
              <q-icon name="preview" class="q-mr-sm" />
              Data Preview & Analysis
            </div>
            <p class="card-description">
              Preview of your parsed JSON data with structural analysis.
            </p>
          </q-card-section>

          <q-card-section class="card-content">
            <!-- Data Statistics -->
            <div class="data-stats">
              <div class="stats-grid">
                <q-card flat bordered class="stat-card">
                  <q-card-section class="stat-content">
                    <div class="stat-value">{{ sampleData.dataStats.recordCount }}</div>
                    <div class="stat-label">Records</div>
                  </q-card-section>
                </q-card>

                <q-card flat bordered class="stat-card">
                  <q-card-section class="stat-content">
                    <div class="stat-value">{{ sampleData.dataStats.fieldCount }}</div>
                    <div class="stat-label">Unique Fields</div>
                  </q-card-section>
                </q-card>

                <q-card flat bordered class="stat-card">
                  <q-card-section class="stat-content">
                    <div class="stat-value">{{ sampleData.dataStats.nestedLevels }}</div>
                    <div class="stat-label">Nesting Levels</div>
                  </q-card-section>
                </q-card>

                <q-card flat bordered class="stat-card">
                  <q-card-section class="stat-content">
                    <div class="stat-value">{{ detectedArrays.length }}</div>
                    <div class="stat-label">Arrays Found</div>
                  </q-card-section>
                </q-card>
              </div>
            </div>

            <!-- JSON Structure Tree -->
            <div class="structure-section">
              <div class="section-header">
                <q-icon name="account_tree" class="q-mr-sm" />
                <span class="text-h6">JSON Structure</span>
                <q-space />
                <q-btn-group flat dense>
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
                </q-btn-group>
              </div>

              <div class="json-tree-container">
                <JsonTreeViewer
                  :data="sampleData.dataStructure"
                  :expanded-nodes="expandedNodes"
                  @toggle-node="toggleNode"
                  @select-field="onFieldSelect"
                  class="json-tree"
                />
              </div>
            </div>

            <!-- Raw Data Preview -->
            <div class="raw-preview-section">
              <q-expansion-item
                icon="code"
                label="Raw Data Preview"
                header-class="text-h6"
                class="raw-expansion"
              >
                <div class="raw-data-container">
                  <pre class="raw-json">{{ formattedPreviewData }}</pre>
                </div>
              </q-expansion-item>
            </div>

            <!-- Auto-detected Insights -->
            <!-- Always show the insights section but handle empty state inside -->
            <div class="insights-section">
              <div class="section-header insights-header">
                <q-icon name="lightbulb" class="q-mr-sm text-amber" />
                <span class="text-h6">Detected Insights</span>
                <q-tooltip>
                  Automatically detected patterns and suggestions based on your data structure
                </q-tooltip>
              </div>

              <div v-if="dataInsights && dataInsights.length > 0" class="insights-list">
                <q-banner
                  v-for="(insight, index) in dataInsights"
                  :key="index"
                  :icon="insight.icon"
                  :color="insight.color"
                  class="insight-banner q-mb-sm"
                >
                  <template v-slot:avatar>
                    <q-icon :name="insight.icon" color="white" />
                  </template>
                  <span class="insight-message">{{ insight.message }}</span>
                  <template v-if="insight.action" v-slot:action>
                    <q-btn
                      flat
                      dense
                      :label="insight.action.label"
                      @click="handleInsightAction(insight.action)"
                      class="insight-action-btn"
                    />
                  </template>
                </q-banner>
              </div>

              <!-- Empty state message when no insights are available -->
              <div v-else class="no-insights-message">
                <q-icon name="lightbulb_outline" size="24px" class="q-mr-sm" />
                No insights detected for this data sample
              </div>
            </div>
          </q-card-section>
        </q-card>
      </transition>
    </div>

    <!-- Step Actions -->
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
        label="Continue to Schema Rules"
        :disable="!isStepValid"
        @click="proceedToNext"
        class="wizard-btn wizard-btn--primary"
      >
        <q-tooltip v-if="!isStepValid" anchor="top middle" self="bottom middle">
          Please provide valid JSON data to continue
        </q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions, mapMutations } from 'vuex'
import JsonTreeViewer from '../components/JsonTreeViewer.vue'

export default {
  name: 'Step2_DataUpload',

  components: {
    JsonTreeViewer
  },

  data () {
    return {
      uploadedFile: null,
      isDragOver: false,
      expandedNodes: new Set(),
      selectedFields: new Set(),
      fileErrorMessage: '',
      validationErrorMessage: '',
      processingData: false,
      dragCounter: 0,
      formattedJsonDetected: false
    }
  },

  computed: {
    ...mapState('wizard', ['sampleData']),

    isValidJson () {
      return this.sampleData.validationResult.isValid && this.sampleData.parsedData
    },

    hasValidationError () {
      return this.sampleData.validationResult.errors.length > 0
    },

    hasFileError () {
      return Boolean(this.fileErrorMessage)
    },

    isStepValid () {
      return this.isValidJson && this.sampleData.rawData?.trim()
    },

    // Check if data can be converted to multiple logs format
    canConvertToMultiple () {
      // Only offer conversion in file/manual mode and when we have an array
      return this.sampleData.inputMethod !== 'multiple' &&
             this.sampleData.parsedData &&
             Array.isArray(this.sampleData.parsedData) &&
             this.sampleData.parsedData.length > 1 &&
             this.sampleData.parsedData.every(item => typeof item === 'object' && item !== null)
    },

    lineCount () {
      if (!this.sampleData.rawData) return 0
      return this.sampleData.rawData.trim().split('\n').filter(line => line.trim()).length
    },

    validLogCount () {
      if (this.sampleData.inputMethod !== 'multiple' || !this.sampleData.rawData) return 0

      const lines = this.sampleData.rawData.trim().split('\n').filter(line => line.trim())
      let validCount = 0

      lines.forEach(line => {
        try {
          JSON.parse(line)
          validCount++
        } catch (e) {
          // Invalid JSON line
        }
      })

      return validCount
    },

    formattedPreviewData () {
      if (!this.sampleData.parsedData) return ''

      const data = Array.isArray(this.sampleData.parsedData)
        ? this.sampleData.parsedData.slice(0, 3) // Show first 3 items
        : this.sampleData.parsedData

      return JSON.stringify(data, null, 2)
    },

    detectedArrays () {
      if (!this.sampleData.dataStructure) return []
      return this.findArrayFields(this.sampleData.dataStructure)
    },

    dataInsights () {
      const insights = []

      // Only proceed if we have valid data to analyze
      if (!this.sampleData.parsedData) {
        return []
      }

      try {
        if (this.detectedArrays && this.detectedArrays.length > 0) {
          insights.push({
            icon: 'data_array',
            color: 'info',
            message: `Found ${this.detectedArrays.length} array field(s) that may benefit from fanout processing.`,
            action: {
              label: 'Auto-select',
              type: 'select-arrays'
            }
          })
        }

        if (this.sampleData.dataStats && this.sampleData.dataStats.nestedLevels > 3) {
          insights.push({
            icon: 'warning',
            color: 'warning',
            message: 'Deep nesting detected. Consider flattening some structures for better performance.'
          })
        }

        const stringifiedJsonFields = this.findStringifiedJsonFields(this.sampleData.parsedData)
        if (stringifiedJsonFields && stringifiedJsonFields.length > 0) {
          insights.push({
            icon: 'auto_fix_high',
            color: 'positive',
            message: `Found ${stringifiedJsonFields.length} field(s) containing stringified JSON that can be parsed.`,
            action: {
              label: 'Auto-select',
              type: 'select-json-strings'
            }
          })
        }
      } catch (error) {
        console.error('Error generating data insights:', error)
      }

      return insights
    }
  },

  watch: {
    'sampleData.inputMethod' (newMethod, oldMethod) {
      // If we're changing from file upload to multiple logs, preserve the data
      if (oldMethod === 'file' && newMethod === 'multiple' && this.sampleData.rawData) {
        // Don't clear data, just make sure the UI updates
        this.$nextTick(() => {
          this.$forceUpdate()
        })
      } else {
        // Otherwise clear data when switching methods
        this.clearData()
      }
    }
  },

  mounted () {
    // Auto-focus on input area
    this.$nextTick(() => {
      const textarea = this.$el.querySelector('textarea')
      if (textarea) textarea.focus()
    })
  },

  methods: {
    ...mapActions('wizard', ['processSampleData']),
    ...mapMutations('wizard', ['SET_SAMPLE_DATA', 'UPDATE_SCHEMA_RULES']),

    /**
     * Compares the schema structure of multiple JSON objects to detect differences
     * @param {Array} jsonObjects - Array of parsed JSON objects to compare
     * @returns {boolean} - True if different schema structures are detected
     */
    checkSchemaStructureDifferences (jsonObjects) {
      if (!Array.isArray(jsonObjects) || jsonObjects.length <= 1) return false

      // Get the first JSON object to use as reference
      const referenceObject = jsonObjects[0]

      // Function to extract schema keys and their types
      const extractSchema = (obj, prefix = '') => {
        const schema = {}

        if (!obj || typeof obj !== 'object') return schema

        // For arrays, check the first item's schema
        if (Array.isArray(obj)) {
          schema[prefix] = 'array'

          // If array has items, extract schema from the first one
          if (obj.length > 0) {
            const itemSchema = extractSchema(obj[0], `${prefix}[0]`)
            Object.assign(schema, itemSchema)
          }
          return schema
        }

        // For objects, extract all keys and their types
        Object.keys(obj).forEach(key => {
          const fullPath = prefix ? `${prefix}.${key}` : key
          const value = obj[key]

          if (value === null) {
            schema[fullPath] = 'null'
          } else if (Array.isArray(value)) {
            schema[fullPath] = 'array'
            // Extract schema from first array item if available
            if (value.length > 0) {
              const itemSchema = extractSchema(value[0], `${fullPath}[0]`)
              Object.assign(schema, itemSchema)
            }
          } else if (typeof value === 'object') {
            schema[fullPath] = 'object'
            // Recursively extract schema from nested object
            const nestedSchema = extractSchema(value, fullPath)
            Object.assign(schema, nestedSchema)
          } else {
            schema[fullPath] = typeof value
          }
        })

        return schema
      }

      // Extract schema from reference object
      const referenceSchema = extractSchema(referenceObject)
      const referenceKeys = Object.keys(referenceSchema)

      // Compare each JSON object against the reference schema
      for (let i = 1; i < jsonObjects.length; i++) {
        const currentObject = jsonObjects[i]
        const currentSchema = extractSchema(currentObject)
        const currentKeys = Object.keys(currentSchema)

        // Check if key count differs
        if (referenceKeys.length !== currentKeys.length) return true

        // Check if any key or type differs
        for (const key of referenceKeys) {
          if (!currentSchema[key] || currentSchema[key] !== referenceSchema[key]) {
            return true
          }
        }

        // Check if there are additional keys in the current schema
        for (const key of currentKeys) {
          if (!referenceSchema[key]) {
            return true
          }
        }
      }

      return false
    },

    /**
     * Detects if the content contains multiple JSON objects (one per line)
     * @param {string} data - The raw input string
     * @returns {boolean} - True if the content contains multiple JSON objects
     */
    detectMultipleJsonObjects (data) {
      if (!data || typeof data !== 'string') return false

      // First check if we can parse the entire content as a single JSON object or array
      try {
        JSON.parse(data)
        // If we successfully parsed the entire content as JSON, it's a single JSON object or array
        // We should ALWAYS treat successfully parsed JSON as a single entity, regardless of content
        return false
      } catch (e) {
        // If parsing the whole content fails, continue with multi-log detection
      }

      const lines = data.trim().split('\n').filter(line => line.trim())

      // If there's only one line, check if it begins with '[' to detect a JSON array
      // which should be handled as a single JSON object
      if (lines.length === 1) {
        const trimmedContent = lines[0].trim()
        return !(trimmedContent.startsWith('{') || trimmedContent.startsWith('['))
      }

      // If there are multiple lines, check if each line looks like a complete JSON object
      if (lines.length > 1) {
        // Check if we have a pattern of formatted multiple JSON objects
        // Look for patterns like: closing brace followed by opening brace (possibly with whitespace between)
        const contentWithoutLinebreaks = data.replace(/\n\s*/g, ' ')
        const formattedMultiJsonPattern = /}\s*{/g
        if (contentWithoutLinebreaks.match(formattedMultiJsonPattern)) {
          return true
        }

        // Check for a series of complete JSON objects with formatting
        let braceCount = 0
        let objectCount = 0
        let inObject = false

        for (const line of lines) {
          // Count braces to detect complete objects
          for (const char of line) {
            if (char === '{') {
              if (braceCount === 0 && !inObject) {
                inObject = true
              }
              braceCount++
            } else if (char === '}') {
              braceCount--
              if (braceCount === 0 && inObject) {
                objectCount++
                inObject = false
              }
            }
          }
        }

        // If we found multiple complete objects, treat as multiple JSON
        if (objectCount > 1) {
          return true
        }

        // Check if individual lines can be parsed as JSON
        let validJsonCount = 0
        for (const line of lines) {
          try {
            if (line.trim()) {
              JSON.parse(line.trim())
              validJsonCount++
            }
          } catch (err) {
            // Not a valid JSON line
          }
        }

        // If we have at least one valid JSON line and it's more than 50% of non-empty lines,
        // consider it as multiple JSON objects format
        return validJsonCount > 0 && (validJsonCount / lines.length) >= 0.5
      }

      return false
    },

    /**
     * Detects if the input contains formatted multi-line JSON objects
     * @param {string} data - The raw input string
     * @returns {boolean} - True if formatted multi-line JSON objects are detected
     */
    detectFormattedMultilineJson (data) {
      if (!data || typeof data !== 'string') return false

      const lines = data.trim().split('\n')

      // Early check - if there's only one line, it can't be multi-line formatted JSON
      if (lines.length <= 1) return false

      // Patterns that indicate formatted JSON
      const patterns = [
        // Line starting with whitespace followed by a closing bracket
        /^\s+[}\]]\s*$/,
        // Line starting with whitespace followed by property
        /^\s+"[^"]+"\s*:/,
        // Line containing only an opening bracket with possible whitespace
        /^\s*[{[]\s*$/,
        // Line with comma at the end followed by whitespace
        /,\s*$/
      ]

      // Count lines matching formatted JSON patterns
      let formattedLines = 0
      let jsonObjectCount = 0
      let inObject = false
      let braceCount = 0

      for (const line of lines) {
        // Skip empty lines
        if (!line.trim()) continue

        // Count opening and closing braces to track JSON structure
        for (const char of line) {
          if (char === '{' || char === '[') braceCount++
          if (char === '}' || char === ']') braceCount--
        }

        // Try to detect the beginning of a JSON object
        if (line.trim().startsWith('{') || line.trim().startsWith('[')) {
          if (!inObject) {
            inObject = true
            jsonObjectCount++
          }
        }

        // When braces balance out, we've completed a JSON object
        if (braceCount === 0 && inObject) {
          inObject = false
        }

        // Check if line matches any formatted JSON patterns
        for (const pattern of patterns) {
          if (pattern.test(line)) {
            formattedLines++
            break
          }
        }
      }

      // If we have multiple JSON objects (as intended in multiple mode)
      // and a significant number of lines match formatting patterns,
      // we likely have formatted multi-line JSON objects
      return jsonObjectCount > 0 && formattedLines >= 3
    },

    async onDataInput () {
      this.validationErrorMessage = ''
      this.debounceValidation()
    },

    debounceValidation () {
      // Debounce validation to avoid excessive processing
      clearTimeout(this.validationTimer)
      this.validationTimer = setTimeout(() => {
        this.validateJsonData()
      }, 800)
    },

    async validateJsonData () {
      if (!this.sampleData.rawData?.trim()) {
        this.SET_SAMPLE_DATA({
          validationResult: { isValid: false, errors: [], warnings: [] },
          parsedData: null,
          dataStructure: null
        })
        return
      }

      // First, try to parse the entire content as a JSON object or array
      let isJsonArray = false
      let parsedJson = null

      try {
        parsedJson = JSON.parse(this.sampleData.rawData)

        // If it's an array, it should be treated as a single JSON object
        if (Array.isArray(parsedJson)) {
          isJsonArray = true

          // If we're in multiple mode but the content is actually a JSON array,
          // switch back to file mode
          if (this.sampleData.inputMethod === 'multiple') {
            this.SET_SAMPLE_DATA({
              inputMethod: 'file'
            })

            this.$q.notify({
              type: 'info',
              message: 'JSON array format detected',
              caption: `Processing as a single JSON array with ${parsedJson.length} items`,
              position: 'top',
              timeout: 3000
            })
          }
        }
      } catch (e) {
        // Not a valid complete JSON, continue with standard validation
        parsedJson = null
      }

      // If it's not a JSON array, continue with the multi-log detection
      if (!isJsonArray) {
        // Check for formatted multi-JSON files and switch to multiple mode if needed
        if (this.sampleData.inputMethod === 'file') {
          const isMultiJson = this.detectMultipleJsonObjects(this.sampleData.rawData)
          if (isMultiJson) {
            // Switch to multiple mode for better processing of formatted multi-JSON files
            this.SET_SAMPLE_DATA({
              inputMethod: 'multiple'
            })

            // Show notification about auto-detected multiple JSON
            this.$q.notify({
              type: 'info',
              message: 'Formatted multiple JSON logs detected',
              caption: 'Switched to multiple logs mode for better processing',
              position: 'top',
              timeout: 3000
            })
          }
        }

        // Check for formatted multi-line JSON objects when in 'multiple' mode or if auto-detecting multiple objects
        if (this.sampleData.inputMethod === 'multiple' || (this.sampleData.inputMethod === 'file' && this.detectMultipleJsonObjects(this.sampleData.rawData))) {
          this.formattedJsonDetected = this.detectFormattedMultilineJson(this.sampleData.rawData)
        } else {
          this.formattedJsonDetected = false
        }
      } else {
        this.formattedJsonDetected = false
      }

      // For file uploads, notifications are now shown in the onFileUpload method

      this.processingData = true

      try {
        const result = await this.processSampleData({
          rawData: this.sampleData.rawData,
          inputMethod: this.sampleData.inputMethod
        })

        if (result.errors.length > 0) {
          this.validationErrorMessage = result.errors[0]
        }

        // Add warning about formatted multi-line JSON if detected
        if (this.formattedJsonDetected && this.sampleData.inputMethod === 'multiple') {
          if (!result.warnings.includes('Formatted multi-line JSON objects detected. Please ensure each JSON object is on a single line.')) {
            result.warnings.push('Formatted multi-line JSON objects detected. Please ensure each JSON object is on a single line.')

            // Update the validation result with our new warning
            this.SET_SAMPLE_DATA({
              validationResult: result
            })
          }
        }

        // Check schema structure differences for multiple logs input method
        if (this.sampleData.inputMethod === 'multiple' && result.isValid && Array.isArray(this.sampleData.parsedData) && this.sampleData.parsedData.length > 1) {
          const hasDifferentSchemas = this.checkSchemaStructureDifferences(this.sampleData.parsedData)
          if (hasDifferentSchemas) {
            // Add warning about different schema structures
            if (!result.warnings.includes('Different JSON schema structures detected. It is recommended to have a different policy for JSON objects with different schemas.')) {
              result.warnings.push('Different JSON schema structures detected. It is recommended to have a different policy for JSON objects with different schemas.')

              // Update the validation result with our new warning
              this.SET_SAMPLE_DATA({
                validationResult: result
              })
            }
          }
        }

        // Emit step validation status
        this.$emit('step-valid', result.isValid)
      } catch (error) {
        console.error('Error validating JSON data:', error)
        this.validationErrorMessage = 'Failed to process JSON data'
      } finally {
        this.processingData = false
      }
    },

    async pasteFromClipboard () {
      try {
        const text = await navigator.clipboard.readText()
        this.SET_SAMPLE_DATA({
          rawData: text,
          inputMethod: this.sampleData.inputMethod
        })
        this.validateJsonData()
      } catch (error) {
        this.$q.notify({
          type: 'negative',
          message: 'Failed to paste from clipboard'
        })
      }
    },

    formatJson () {
      if (!this.isValidJson) return

      try {
        // For multiple JSON mode, format each object on a separate line
        if (this.sampleData.inputMethod === 'multiple') {
          this.convertToMultilineFormat()
        } else {
          const formatted = JSON.stringify(this.sampleData.parsedData, null, 2)
          this.SET_SAMPLE_DATA({
            rawData: formatted,
            inputMethod: this.sampleData.inputMethod
          })
        }
      } catch (error) {
        console.error('Failed to format JSON:', error)
      }
    },

    /**
     * Converts the current data to a multi-line format (one JSON object per line)
     */
    convertToMultilineFormat () {
      if (!this.sampleData.parsedData) return

      try {
        const objects = Array.isArray(this.sampleData.parsedData)
          ? this.sampleData.parsedData
          : [this.sampleData.parsedData]

        // Convert each object to a single-line JSON string
        const lines = objects.map(obj => JSON.stringify(obj))
        const multilineData = lines.join('\n')

        this.SET_SAMPLE_DATA({
          rawData: multilineData,
          inputMethod: 'multiple'
        })

        // Validate the new format
        this.validateJsonData()

        this.$q.notify({
          type: 'positive',
          message: 'Converted to multiple logs format',
          caption: `${lines.length} JSON objects, one per line`,
          position: 'top',
          timeout: 3000
        })
      } catch (error) {
        console.error('Failed to convert to multiline format:', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to convert to multiple logs format',
          position: 'top'
        })
      }
    },

    /**
     * Converts multiple JSON objects (one per line) to a JSON array format
     */
    convertToArrayFormat () {
      if (!this.sampleData.parsedData || !Array.isArray(this.sampleData.parsedData)) return

      try {
        // Convert the array to a formatted JSON string
        const arrayFormatted = JSON.stringify(this.sampleData.parsedData, null, 2)

        this.SET_SAMPLE_DATA({
          rawData: arrayFormatted,
          inputMethod: 'file' // Change back to file mode for single JSON array
        })

        // Validate the new format
        this.validateJsonData()

        this.$q.notify({
          type: 'positive',
          message: 'Converted to JSON array format',
          caption: `${this.sampleData.parsedData.length} objects in array`,
          position: 'top',
          timeout: 3000
        })
      } catch (error) {
        console.error('Failed to convert to array format:', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to convert to array format',
          position: 'top'
        })
      }
    },

    clearData () {
      this.SET_SAMPLE_DATA({
        rawData: '',
        parsedData: null,
        dataStructure: null,
        validationResult: { isValid: false, errors: [], warnings: [] },
        dataStats: { recordCount: 0, fieldCount: 0, nestedLevels: 0 }
      })
      this.uploadedFile = null
      this.validationErrorMessage = ''
      this.fileErrorMessage = ''
      this.formattedJsonDetected = false
      this.$emit('step-invalid')
    },

    onInputMethodChange () {
      // Store previous method to handle auto-conversion
      const previousMethod = this.sampleData.inputMethod
      const newMethod = this.sampleData.inputMethod

      // Check if this is an auto-detected switch from file upload to multiple logs
      // In this case, we want to preserve the data without showing a conversion dialog
      const isAutoDetectedMultipleSwitch = (previousMethod === 'file' || previousMethod === 'manual') &&
                                          newMethod === 'multiple' &&
                                          this.uploadedFile !== null

      // Check if we have valid data that could be preserved but converted
      if (this.isValidJson && this.sampleData.parsedData) {
        if (isAutoDetectedMultipleSwitch) {
          // Don't clear data or show dialog - the data has already been processed
          // Just force a UI update to make sure the content appears
          this.$nextTick(() => {
            this.$forceUpdate()
          })
        } else if ((previousMethod === 'file' || previousMethod === 'manual') && newMethod === 'multiple') {
          // We're switching to multiple format with existing data - offer to convert it
          if (Array.isArray(this.sampleData.parsedData) && this.sampleData.parsedData.length > 0) {
            this.$q.dialog({
              title: 'Convert Format',
              message: 'Would you like to convert your existing JSON data to multiple logs format (one object per line)?',
              cancel: true,
              persistent: true
            }).onOk(() => {
              // User confirmed - convert the data
              this.convertToMultilineFormat()
            }).onCancel(() => {
              // User cancelled - just clear the data
              this.clearData()
            })
          } else {
            this.clearData()
          }
        } else if (newMethod !== 'multiple' && previousMethod === 'multiple') {
          // We're switching from multiple to single format
          if (Array.isArray(this.sampleData.parsedData) && this.sampleData.parsedData.length > 0) {
            this.$q.dialog({
              title: 'Convert Format',
              message: 'Would you like to convert your multiple JSON logs to a single JSON array?',
              cancel: true,
              persistent: true
            }).onOk(() => {
              // User confirmed - convert multiple logs to array
              this.convertToArrayFormat()
            }).onCancel(() => {
              // User cancelled - just clear the data
              this.clearData()
            })
          } else {
            this.clearData()
          }
        } else {
          // Any other tab change just clears the data
          this.clearData()
        }
      } else if (!isAutoDetectedMultipleSwitch) {
        // Only clear if not an auto-detected switch
        this.clearData()
      }

      // Only update input method if not already set by auto-detection
      if (!isAutoDetectedMultipleSwitch) {
        this.SET_SAMPLE_DATA({
          inputMethod: newMethod
        })
      }

      // Reset formatted JSON detection when switching input methods
      this.formattedJsonDetected = false
    },

    async onFileUpload (file) {
      this.fileErrorMessage = ''

      if (!file) return

      try {
        // Validate file
        const fileExtension = file.name.toLowerCase().split('.').pop()
        if (fileExtension !== 'json' && fileExtension !== 'txt') {
          throw new Error('Please select a JSON or text file (.json or .txt)')
        }

        if (file.size > 10 * 1024 * 1024) { // 10MB limit
          throw new Error('File size must be less than 10MB')
        }

        // Read file content
        const fileContent = await this.readFileAsText(file)

        // Always try to parse the entire content as valid JSON first
        let isValidJson = false
        let isJsonArray = false
        let parsedJson = null

        try {
          parsedJson = JSON.parse(fileContent)
          isValidJson = true
          // If it's an array, it should be treated as a single JSON object
          if (Array.isArray(parsedJson)) {
            isJsonArray = true
          }
        } catch (e) {
          // Not a valid complete JSON, continue with multi-log detection
          isValidJson = false
        }

        // If it's valid JSON (object or array), always treat it as a single file
        if (isValidJson) {
          // Process as a single JSON file, not multiple logs
          this.SET_SAMPLE_DATA({
            rawData: fileContent,
            inputMethod: 'file'
          })

          if (isJsonArray) {
            this.$q.notify({
              type: 'info',
              message: 'JSON array format detected',
              caption: `Processing as a single JSON array with ${parsedJson.length} items`,
              position: 'top',
              timeout: 3000
            })
          } else {
            this.$q.notify({
              type: 'info',
              message: 'Single JSON object detected',
              caption: 'Processing content as a single JSON object',
              position: 'top',
              timeout: 3000
            })
          }
        } else {
          // Not valid JSON, use the detection logic for multiple JSON objects
          const containsMultipleJsonLines = this.detectMultipleJsonObjects(fileContent)
          const inputMethod = containsMultipleJsonLines ? 'multiple' : 'file'

          // Check if this is formatted multi-JSON (not already one-per-line)
          let isFormattedMultiJson = false
          if (containsMultipleJsonLines) {
            isFormattedMultiJson = this.detectFormattedMultilineJson(fileContent)
          }

          // Process the file content
          this.SET_SAMPLE_DATA({
            rawData: fileContent,
            inputMethod: inputMethod
          })

          // Check for formatted multi-line JSON if we've determined this is multiple JSON logs
          if (inputMethod === 'multiple') {
            this.formattedJsonDetected = isFormattedMultiJson || this.detectFormattedMultilineJson(fileContent)

            // Make sure the textarea in 'multiple' tab gets updated with the content
            // This ensures the content is displayed when the tab switches
            this.$nextTick(() => {
              // Force update the component after view has been updated
              this.$forceUpdate()
            })

            // Show notification about detected format
            if (isFormattedMultiJson) {
              this.$q.notify({
                type: 'info',
                message: 'Formatted multiple JSON logs detected in file',
                caption: 'Processing content as multiple logs with formatting',
                position: 'top',
                timeout: 3000
              })
            } else {
              this.$q.notify({
                type: 'info',
                message: 'Multiple JSON logs detected in file',
                caption: 'Processing content as multiple logs (one per line)',
                position: 'top',
                timeout: 3000
              })
            }
          } else {
            // Show notification about detected format for single JSON object
            this.$q.notify({
              type: 'info',
              message: 'Single JSON format detected',
              caption: 'Processing content as a single JSON object',
              position: 'top',
              timeout: 3000
            })
          }
        }

        await this.validateJsonData()
      } catch (error) {
        this.fileErrorMessage = error.message
        this.uploadedFile = null
      }
    },

    onFileDrop (event) {
      event.preventDefault()
      this.isDragOver = false
      this.dragCounter = 0

      const files = event.dataTransfer.files
      if (files.length > 0) {
        const file = files[0]
        this.uploadedFile = file
        this.onFileUpload(file)
      }
    },

    handleDragLeave (event) {
      // Only set isDragOver to false if we're actually leaving the drop zone
      // and not just entering a child element
      if (event.target === this.$refs.dropZone || this.dragCounter > 0) {
        this.dragCounter--
        if (this.dragCounter <= 0) {
          this.isDragOver = false
          this.dragCounter = 0
        }
      }
    },

    handleDragEnter (event) {
      this.dragCounter++
      this.isDragOver = true
    },

    readFileAsText (file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()

        reader.onload = (event) => {
          resolve(event.target.result)
        }

        reader.onerror = () => {
          reject(new Error('Failed to read file'))
        }

        reader.readAsText(file)
      })
    },

    // Tree navigation methods
    expandAllNodes () {
      this.expandedNodes = new Set(this.getAllNodePaths())
    },

    collapseAllNodes () {
      this.expandedNodes.clear()
    },

    toggleNode (path) {
      if (this.expandedNodes.has(path)) {
        this.expandedNodes.delete(path)
      } else {
        this.expandedNodes.add(path)
      }
    },

    onFieldSelect (path) {
      if (this.selectedFields.has(path)) {
        this.selectedFields.delete(path)
      } else {
        this.selectedFields.add(path)
      }
    },

    getAllNodePaths () {
      // Implementation would traverse the data structure and return all paths
      return []
    },

    findArrayFields (structure, parentPath = '') {
      // Find fields that contain arrays
      const arrays = []

      // Recursively search for array fields
      const traverse = (node, path = '') => {
        // Skip if null or undefined
        if (!node) return

        // Check if this node is an array
        if (node.type === 'array' && node.path) {
          arrays.push(node.path)
        }

        // Process all child nodes
        if (node.children && Array.isArray(node.children)) {
          node.children.forEach(child => traverse(child))
        }
      }

      traverse(structure)
      return arrays
    },

    findStringifiedJsonFields (data) {
      // Find fields that contain stringified JSON
      if (!data) return []

      const jsonFields = []

      // Helper to check if a string is likely JSON
      const isLikelyJson = (str) => {
        if (typeof str !== 'string') return false
        str = str.trim()
        if (!str || str.length < 2) return false

        // Quick check for JSON-like patterns
        const jsonStart = str.startsWith('{') || str.startsWith('[')
        const jsonEnd = str.endsWith('}') || str.endsWith(']')

        if (jsonStart && jsonEnd) {
          try {
            JSON.parse(str)
            return true
          } catch (e) {
            // Check for key-value patterns despite parse failure
            return /("[^"]+"|'[^']+')\s*:\s*["'{}[\d]/.test(str)
          }
        }
        return false
      }

      // Recursively scan data for stringified JSON fields
      const scanForJsonStrings = (obj, path = '') => {
        if (!obj || typeof obj !== 'object') return

        if (Array.isArray(obj)) {
          // For arrays, check first few items
          const sampleSize = Math.min(obj.length, 3)
          for (let i = 0; i < sampleSize; i++) {
            scanForJsonStrings(obj[i], path ? `${path}[${i}]` : `[${i}]`)
          }
        } else {
          // For objects, check each property
          for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
              const value = obj[key]
              const currentPath = path ? `${path}.${key}` : key

              if (typeof value === 'string' && isLikelyJson(value)) {
                jsonFields.push(currentPath)
              } else if (value && typeof value === 'object') {
                scanForJsonStrings(value, currentPath)
              }
            }
          }
        }
      }

      try {
        scanForJsonStrings(data)
      } catch (error) {
        console.error('Error scanning for JSON strings:', error)
      }

      return jsonFields
    },

    handleInsightAction (action) {
      switch (action.type) {
        case 'select-arrays': {
          // Auto-select array fields for fanout
          const arrayFields = this.detectedArrays
          this.UPDATE_SCHEMA_RULES({ fanout: arrayFields })
          break
        }
        case 'select-json-strings': {
          // Auto-select stringified JSON fields
          const jsonFields = this.findStringifiedJsonFields(this.sampleData.parsedData)
          this.UPDATE_SCHEMA_RULES({ convertToJson: jsonFields })
          break
        }
      }
    },

    async proceedToNext () {
      if (!this.isStepValid) {
        this.$emit('step-invalid', 'Please provide valid JSON data')
        return
      }

      // Mark step as valid and proceed
      this.$emit('step-valid')
      this.$emit('next-step')
    }
  },

  beforeDestroy () {
    if (this.validationTimer) {
      clearTimeout(this.validationTimer)
    }
  }
}
</script>

<style lang="scss" scoped>
.step-data-upload {
  max-width: 1000px;
  margin: 0 auto;
}

.step-header {
  display: flex;
  align-items: flex-start;
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--q-color-grey-3);

  .body--dark & {
    border-color: var(--q-color-grey-8);
  }
}

.step-icon {
  margin-right: 1.5rem;
  padding: 1rem;
  background: rgba(25, 118, 210, 0.1);
  border-radius: 12px;
}

.step-title-section {
  flex: 1;
}

.step-title {
  font-size: 2rem;
  font-weight: 600;
  color: var(--q-color-grey-9);
  margin: 0 0 0.5rem 0;

  .body--dark & {
    color: var(--q-color-grey-2);
  }
}

.step-subtitle {
  font-size: 1.125rem;
  color: var(--q-color-grey-7);
  margin: 0;
  line-height: 1.5;

  .body--dark & {
    color: var(--q-color-grey-4);
  }
}

.step-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  margin-bottom: 3rem;
}

.wizard-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 300ms ease;

  &:hover {
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
    transform: translateY(-2px);
  }

  .body--dark & {
    background: var(--q-dark);
  }
}

.method-selection-card {
  width: 100%;
}

.validation-card {
  width: 100%;
}

.data-preview-card {
  width: 100%;

  .body--dark & {
    /* Add subtle glow effect to make the card stand out in dark mode */
    box-shadow: 0 4px 20px rgba(66, 165, 245, 0.15);
  }
}

.card-header {
  background: var(--q-color-grey-1);
  border-bottom: 1px solid var(--q-color-grey-3);

  .body--dark & {
    background: var(--q-color-grey-9);
    border-color: var(--q-color-grey-8);
  }
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--q-color-grey-9);
  display: flex;
  align-items: center;
  margin-bottom: 0.5rem;

  .body--dark & {
    color: var(--q-color-grey-2);
  }
}

.card-description {
  color: var(--q-color-grey-6);
  margin: 0;
  line-height: 1.4;

  .body--dark & {
    color: var(--q-color-grey-5);
  }
}

.card-content {
  padding: 2rem;
}

.input-method-tabs {
  margin-bottom: 1.5rem;
}

.input-panels {
  background: transparent;
}

.input-panel {
  padding: 0;
}

.panel-header {
  display: flex;
  align-items: center;
  margin-bottom: 1rem;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--q-color-grey-9);

  .body--dark & {
    color: var(--q-color-grey-2);
  }
}

.panel-description {
  color: var(--q-color-grey-6);
  margin-bottom: 1.5rem;
  line-height: 1.4;

  .body--dark & {
    color: var(--q-color-grey-5);
  }
}

.json-input-container,
.multiple-input-container {
  position: relative;
}

.json-textarea {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;

  &.has-valid-json .q-field__control {
    border-color: var(--q-positive);
    background: rgba(33, 186, 69, 0.02);
  }

  &.has-invalid-json .q-field__control {
    border-color: var(--q-negative);
    background: rgba(244, 67, 54, 0.02);
  }

  &.multiple-logs {
    .q-field__control {
      border: 2px dashed var(--q-color-grey-4);

      .body--dark & {
        border-color: var(--q-color-grey-7);
      }
    }
  }
}

.format-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
  justify-content: flex-end;
}

.format-btn,
.clear-btn {
  font-size: 12px;
}

.file-upload-area {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.drop-zone {
  border: 2px dashed var(--q-color-grey-4);
  border-radius: 8px;
  padding: 2rem;
  text-align: center;
  transition: all 300ms ease;
  cursor: pointer;
  background: var(--q-color-grey-1);

  &.drag-over {
    border-color: var(--q-primary);
    background: rgba(25, 118, 210, 0.04);
    transform: scale(1.02);
  }

  &.has-file {
    border-color: var(--q-positive);
    background: rgba(33, 186, 69, 0.04);
  }

  .body--dark & {
    background: var(--q-color-grey-9);
    border-color: var(--q-color-grey-7);
  }
}

.drop-zone-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.drop-text {
  font-size: 1rem;
  color: var(--q-color-grey-7);

  .body--dark & {
    color: var(--q-color-grey-4);
  }
}

.file-format-hint {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 0.5rem;
  font-size: 0.85rem;

  .q-badge {
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;
  }
}

.multiple-format-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 1rem;
  flex-wrap: wrap;
}

.line-count-info {
  display: flex;
  gap: 0.5rem;
  margin-right: 1rem;
}

.data-stats {
  margin-bottom: 2rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
}

.stat-card {
  text-align: center;
  background: linear-gradient(135deg, rgba(25, 118, 210, 0.05) 0%, rgba(156, 39, 176, 0.05) 100%);
  border-radius: 8px;
  overflow: hidden;

  .body--dark & {
    background: linear-gradient(135deg, rgba(25, 118, 210, 0.15) 0%, rgba(156, 39, 176, 0.15) 100%);
    border: 1px solid var(--q-color-grey-8);
  }
}

.stat-content {
  padding: 1.5rem 1rem;
  background-color: transparent;

  .body--dark & {
    background-color: transparent; /* Keep transparent but override any unwanted background */
  }
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--q-primary);
  line-height: 1;
  background-color: transparent;

  .body--dark & {
    color: #42a5f5; /* Use explicit sky blue color for high visibility in dark mode */
    text-shadow: 0px 1px 2px rgba(0, 0, 0, 0.3); /* Enhanced text shadow for better contrast in dark mode */
  }
}

.stat-label {
  font-size: 0.875rem;
  color: var(--q-color-grey-6);
  margin-top: 0.25rem;
  background-color: transparent;

  .body--dark & {
    color: var(--q-color-grey-3); /* Lighter color for better visibility in dark mode */
  }
}

.structure-section {
  margin-bottom: 2rem;
}

.section-header {
  display: flex;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--q-color-grey-3);

  .body--dark & {
    border-color: var(--q-color-grey-8);
  }

  /* Special styling for insights header */
  &.insights-header {
    color: var(--q-color-grey-9);

    .body--dark & {
      color: var(--q-color-grey-1);
    }

    .q-icon {
      font-size: 1.5rem;
      /* Add subtle glow effect to the icon in both light and dark mode */
      filter: drop-shadow(0 0 3px rgba(255, 193, 7, 0.4));
    }
  }
}

.json-tree-container {
  border: 1px solid var(--q-color-grey-3);
  border-radius: 8px;
  background: white;
  max-height: 400px;
  overflow-y: auto;

  .body--dark & {
    background: var(--q-dark);
    border-color: var(--q-color-grey-8);
  }
}

.json-tree {
  padding: 1rem;
}

.raw-preview-section {
  margin-top: 2rem;
}

.raw-data-container {
  background: var(--q-color-grey-1);
  border-radius: 8px;
  padding: 1rem;

  .body--dark & {
    background: var(--q-color-grey-9);
  }
}

.raw-json {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  line-height: 1.4;
  color: var(--q-color-grey-8);
  margin: 0;
  max-height: 300px;
  overflow-y: auto;

  .body--dark & {
    color: var(--q-color-grey-3);
  }
}

.insights-section {
  margin-top: 2rem;
  min-height: 120px; /* Ensure consistent height even when empty */
  background: rgba(0, 0, 0, 0.02); /* Very subtle background for section */
  border-radius: 8px;
  padding: 1rem;
  border: 1px solid var(--q-color-grey-3);

  .body--dark & {
    background: rgba(255, 255, 255, 0.03); /* Subtle light background in dark mode */
    border-color: var(--q-color-grey-8);
  }
}

.insights-list {
  margin-top: 1rem;
}

.no-insights-message {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  color: var(--q-color-grey-6);
  font-style: italic;
  text-align: center;
  background: var(--q-color-grey-2);
  border-radius: 8px;

  .body--dark & {
    color: var(--q-color-grey-5);
    background: var(--q-color-grey-9);
  }
}

.insight-banner {
  border-radius: 8px;
  color: white;
  border: 1px solid transparent; /* Add border for better visibility */
  margin-bottom: 0.5rem !important; /* Ensure spacing between banners */
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); /* Add subtle shadow for depth */

  .body--dark & {
    /* Enhanced visibility in dark mode */
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.15);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    /* Add glow effect in dark mode */
    &.bg-info { box-shadow: 0 0 8px rgba(33, 150, 243, 0.3); }
    &.bg-warning { box-shadow: 0 0 8px rgba(255, 152, 0, 0.3); }
    &.bg-positive { box-shadow: 0 0 8px rgba(76, 175, 80, 0.3); }
  }

  /* Ensure text is white in all color variants */
  &.bg-info,
  &.bg-warning,
  &.bg-positive,
  &.bg-negative {
    .insight-message {
      color: white !important;
      font-weight: 500;
    }
  }

  .insight-message {
    color: white !important; /* Force white text for all themes */
    font-weight: 500;
  }

  .insight-action-btn {
    color: white !important; /* Force white text for all themes */
    font-weight: 500;
    background: rgba(255, 255, 255, 0.15); /* Add background for better visibility */
    border-radius: 4px; /* Round corners on button */
    margin-left: 8px; /* Add spacing */

    &:hover {
      background: rgba(255, 255, 255, 0.25);
    }
  }
}

.bg-warning {
  background-color: #f57c00 !important;
  color: white !important;
}

.validation-card {
  border-left: 4px solid var(--q-negative);
  margin-top: 0;
}

.step-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 2rem;
  border-top: 1px solid var(--q-color-grey-3);

  .body--dark & {
    border-color: var(--q-color-grey-8);
  }
}

.wizard-btn {
  border-radius: 6px;
  font-weight: 500;
  padding: 8px 16px;
  transition: all 200ms ease;

  &--primary {
    box-shadow: 0 2px 4px rgba(25, 118, 210, 0.3);

    &:hover:not(:disabled) {
      box-shadow: 0 4px 8px rgba(25, 118, 210, 0.4);
      transform: translateY(-1px);
    }
  }

  &--secondary {
    &:hover:not(:disabled) {
      background: rgba(25, 118, 210, 0.04);
    }
  }
}

// Transition animations
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 400ms ease;
}

.slide-fade-enter {
  opacity: 0;
  transform: translateY(-20px);
}

.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

// Responsive design
@media (max-width: 1200px) {
  .method-selection-card,
  .data-preview-card,
  .validation-card {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .step-header {
    flex-direction: column;
    text-align: center;

    .step-icon {
      align-self: center;
      margin-right: 0;
      margin-bottom: 1rem;
    }
  }

  .step-title {
    font-size: 1.5rem;
  }

  .step-subtitle {
    font-size: 1rem;
  }

  .card-content {
    padding: 1.5rem;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .json-textarea {
    font-size: 12px;
  }
}
</style>

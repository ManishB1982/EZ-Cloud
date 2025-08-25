<template>
  <div class="filter-rule-builder">
    <div class="filter-operator-selector">
      <q-btn-toggle
        v-model="localFilterOperator"
        toggle-color="primary"
        :options="[
          { label: 'All conditions (AND)', value: 'AND' },
          { label: 'Any condition (OR)', value: 'OR' }
        ]"
        class="full-width q-mb-md"
        unelevated
        dense
        @input="updateFilterExpression"
      />
    </div>

    <div class="filter-conditions">
      <h6 class="conditions-title">Filter Conditions</h6>
      <div v-if="localFilterConditions.length === 0" class="empty-state q-pa-md text-center">
        <q-icon name="filter_alt_off" size="48px" color="grey-7" />
        <p class="text-grey-6 q-mt-sm">No filter conditions defined yet.</p>
        <p class="text-grey-5">Add a condition to start building your filter.</p>
      </div>

      <div v-for="(condition, index) in localFilterConditions" :key="index" class="filter-condition q-mb-md">
        <q-card flat bordered :class="{ 'condition-card-invalid': !isConditionValid(condition) }">
          <q-card-section>
            <div class="condition-row">
              <q-select
                v-model="condition.field"
                :options="fieldOptions"
                outlined
                dense
                label="Field"
                class="condition-field"
                emit-value
                map-options
                options-dense
                :rules="[val => !!val || 'Field is required']"
                @input="updateFilterExpression"
              />

              <q-select
                v-model="condition.operator"
                :options="operatorOptions"
                outlined
                dense
                label="Operator"
                class="condition-operator"
                emit-value
                map-options
                options-dense
                :rules="[val => !!val || 'Operator is required']"
                @input="updateFilterExpression"
              />

              <q-input
                v-model="condition.value"
                outlined
                dense
                label="Value"
                class="condition-value"
                :rules="[val => !!val || 'Value is required']"
                @input="updateFilterExpression"
              />

              <div class="condition-actions">
                <q-btn
                  flat
                  round
                  color="negative"
                  icon="delete"
                  @click="removeCondition(index)"
                >
                  <q-tooltip>Remove condition</q-tooltip>
                </q-btn>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="q-mt-md q-mb-lg">
        <q-btn
          unelevated
          color="primary"
          icon="add"
          label="Add Condition"
          @click="addCondition"
          no-caps
        />
      </div>
    </div>

    <q-separator class="q-my-md" />

    <div class="filter-preview">
      <h6 class="preview-title">Generated Filter Expression</h6>

      <q-card flat bordered class="expression-card">
        <q-card-section>
          <code class="filter-expression">{{ generatedFilterExpression }}</code>
        </q-card-section>
      </q-card>

      <div class="preview-actions q-mt-md">
        <q-btn
          outline
          color="primary"
          icon="play_arrow"
          label="Test Filter"
          @click="testFilter"
          no-caps
          :disabled="!canTestFilter"
        />
        <q-btn
          outline
          color="secondary"
          icon="content_copy"
          label="Copy to Clipboard"
          @click="copyExpression"
          no-caps
          :disabled="!canCopyExpression"
          class="q-ml-sm"
        />
      </div>
    </div>

    <!-- Test Filter Dialog -->
    <q-dialog v-model="showTestDialog" persistent max-width="800px">
      <q-card class="test-filter-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6">Test Filter</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>
        <q-separator />

        <q-card-section>
          <p class="text-subtitle1 q-mb-md">
            Test your filter against sample data:
          </p>
            <q-tabs
            v-model="testTab"
            dense
            class="text-grey-6"
            active-color="primary"
            indicator-color="primary"
            align="justify"
            narrow-indicator
          >
            <q-tab name="sample" label="Sample Data" />
            <q-tab name="custom" label="Custom Data" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="testTab" animated>
            <q-tab-panel name="sample">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-select
                    v-model="selectedSampleData"
                    :options="sampleDataOptions"
                    label="Select sample data"
                    outlined
                    dense
                    emit-value
                    map-options
                    @input="updateTestResults"
                  />
                </div>
                        <div class="col-12">
                  <q-card flat bordered>
                    <q-card-section>
                      <pre class="sample-data-preview">{{ formatSampleData }}</pre>
                    </q-card-section>
                  </q-card>
                </div>
              </div>
            </q-tab-panel>

            <q-tab-panel name="custom">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-input
                    v-model="customTestData"
                    type="textarea"
                    label="Enter JSON data"
                    outlined
                    autogrow
                    :rules="[
                      val => {
                        try {
                          if (val) JSON.parse(val);
                          return true;
                        } catch (e) {
                          return 'Invalid JSON format';
                        }
                      }
                    ]"
                    @input="updateTestResults"
                  />
                </div>
              </div>
            </q-tab-panel>
          </q-tab-panels>
        </q-card-section>

        <q-separator />

        <q-card-section>
          <div class="text-subtitle1 q-mb-md">Test Results:</div>
            <div v-if="testResults !== null">
            <div class="test-result" :class="testResults.matches ? 'test-result-match' : 'test-result-nomatch'">
              <q-icon
                :name="testResults.matches ? 'check_circle' : 'cancel'"
                :color="testResults.matches ? 'positive' : 'negative'"
                size="24px"
              />
              <span class="q-ml-sm">{{ testResults.message }}</span>
            </div>
                <div v-if="testResults.details" class="test-details q-mt-md">
              <div class="text-subtitle2">Details:</div>
              <pre class="test-details-content">{{ testResults.details }}</pre>
            </div>
          </div>
            <div v-else class="test-result test-result-pending">
            <q-icon name="info" color="info" size="24px" />
            <span class="q-ml-sm">Run test to see results</span>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Close" color="primary" v-close-popup />
          <q-btn
            unelevated
            label="Run Test"
            color="primary"
            :disabled="!canRunTest"
            @click="runTest"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script>
export default {
  name: 'FilterRuleBuilder',

  props: {
    // Initial filter operator (AND/OR)
    filterOperator: {
      type: String,
      default: 'AND'
    },

    // Initial filter conditions
    filterConditions: {
      type: Array,
      default: () => []
    },

    // Field options for the dropdown
    fields: {
      type: Array,
      default: () => []
    }
  },

  data () {
    return {
      localFilterOperator: this.filterOperator,
      localFilterConditions: this.cloneConditions(this.filterConditions),
      operatorOptions: [
        { label: 'Equals (==)', value: '==' },
        { label: 'Not Equals (!=)', value: '!=' },
        { label: 'Contains', value: 'contains' },
        { label: 'Starts With', value: 'startsWith' },
        { label: 'Ends With', value: 'endsWith' },
        { label: 'Greater Than (>)', value: '>' },
        { label: 'Less Than (<)', value: '<' },
        { label: 'Greater Than or Equal (>=)', value: '>=' },
        { label: 'Less Than or Equal (<=)', value: '<=' },
        { label: 'Exists', value: 'exists' },
        { label: 'Not Exists', value: 'notExists' },
        { label: 'Matches Regex', value: 'regex' }
      ],
      showTestDialog: false,
      testTab: 'sample',
      selectedSampleData: 'sample1',
      customTestData: '',
      testResults: null,
      sampleDataOptions: [
        { label: 'Sample 1: EventHub Log', value: 'sample1' },
        { label: 'Sample 2: Azure Activity Log', value: 'sample2' },
        { label: 'Sample 3: AWS CloudTrail', value: 'sample3' }
      ],
      sampleData: {
        sample1: {
          '@metadata': {
            beat: 'eventhubbeat'
          },
          response: {
            category: 'FrontDoorAccessLog'
          },
          message: 'Sample event hub message',
          level: 'info',
          source: 'azure-eventhub'
        },
        sample2: {
          '@metadata': {
            beat: 'filebeat'
          },
          response: {
            category: 'AzureActivityLogs'
          },
          message: 'Azure Activity log message',
          level: 'notice',
          source: 'azure-activity'
        },
        sample3: {
          '@metadata': {
            beat: 'filebeat'
          },
          response: {
            category: 'AWSLogs'
          },
          message: 'AWS CloudTrail log',
          level: 'info',
          source: 'aws-cloudtrail'
        }
      }
    }
  },

  computed: {
    fieldOptions () {
      // If fields are provided via props, use them; otherwise use default fields
      if (this.fields && this.fields.length > 0) {
        return this.fields.map(field => {
          if (typeof field === 'string') {
            return {
              label: this.formatFieldLabel(field),
              value: field,
              title: field // For tooltips
            }
          } else if (field.value) {
            return {
              ...field,
              label: this.formatFieldLabel(field.label || field.value),
              title: field.value // For tooltips
            }
          }
          return field
        })
      }

      return [
        { label: '@.@metadata.beat', value: '@.@metadata.beat', title: '@.@metadata.beat' },
        { label: '@.response.category', value: '@.response.category', title: '@.response.category' },
        { label: '@.message', value: '@.message', title: '@.message' },
        { label: '@.level', value: '@.level', title: '@.level' },
        { label: '@.source', value: '@.source', title: '@.source' },
        { label: '@.type', value: '@.type', title: '@.type' }
      ]
    },

    generatedFilterExpression () {
      if (this.localFilterConditions.length === 0) {
        return 'No filter conditions defined'
      }

      return this.localFilterConditions
        .map(condition => {
          // Special handling for exists/notExists operators
          if (condition.operator === 'exists') {
            return `${condition.field} exists`
          } else if (condition.operator === 'notExists') {
            return `${condition.field} not exists`
          }
          return `${condition.field} ${condition.operator} '${condition.value}'`
        })
        .join(` ${this.localFilterOperator} `)
    },

    canTestFilter () {
      return this.localFilterConditions.length > 0 &&
        this.localFilterConditions.every(condition => this.isConditionValid(condition))
    },

    canCopyExpression () {
      return this.localFilterConditions.length > 0
    },

    canRunTest () {
      if (this.testTab === 'sample') {
        return !!this.selectedSampleData
      } else {
        try {
          if (!this.customTestData) return false
          JSON.parse(this.customTestData)
          return true
        } catch (e) {
          return false
        }
      }
    },

    formatSampleData () {
      const sample = this.sampleData[this.selectedSampleData]
      return sample ? JSON.stringify(sample, null, 2) : '{}'
    }
  },

  watch: {
    filterOperator (newVal) {
      this.localFilterOperator = newVal
    },

    filterConditions (newVal) {
      this.localFilterConditions = this.cloneConditions(newVal)
    }
  },

  methods: {
    cloneConditions (conditions) {
      if (!conditions || !Array.isArray(conditions)) {
        return []
      }

      // Create a new array with deeply cloned condition objects
      return conditions.map(condition => ({
        field: condition.field,
        operator: condition.operator,
        value: condition.value
      }))
    },

    isConditionValid (condition) {
      // For exists/notExists operators, we only need the field
      if (condition.operator === 'exists' || condition.operator === 'notExists') {
        return !!condition.field
      }
      return !!condition.field && !!condition.operator && condition.value !== undefined && condition.value !== ''
    },

    addCondition () {
      this.localFilterConditions.push({ field: '', operator: '==', value: '' })
    },

    removeCondition (index) {
      this.localFilterConditions.splice(index, 1)
      this.updateFilterExpression()
    },

    updateFilterExpression () {
      // Emit the updated filter configuration
      this.$emit('update:filter-operator', this.localFilterOperator)
      this.$emit('update:filter-conditions', this.cloneConditions(this.localFilterConditions))
      this.$emit('filter-changed', {
        operator: this.localFilterOperator,
        conditions: this.cloneConditions(this.localFilterConditions),
        expression: this.generatedFilterExpression
      })
    },

    testFilter () {
      this.showTestDialog = true
      this.testResults = null
      // If we have sample data selected, update test results
      if (this.testTab === 'sample' && this.selectedSampleData) {
        this.updateTestResults()
      }
    },

    updateTestResults () {
      this.testResults = null // Reset results
    },

    runTest () {
      try {
        let testData
        if (this.testTab === 'sample') {
          testData = this.sampleData[this.selectedSampleData]
        } else {
          testData = JSON.parse(this.customTestData)
        }
        // Evaluate the filter conditions against the test data
        const result = this.evaluateFilter(testData)
        this.testResults = {
          matches: result.matches,
          message: result.matches
            ? 'Filter matches the provided data!'
            : 'Filter does not match the provided data.',
          details: result.details
        }
      } catch (error) {
        this.testResults = {
          matches: false,
          message: 'Error evaluating filter',
          details: error.message
        }
      }
    },

    evaluateFilter (data) {
      const results = this.localFilterConditions.map(condition => {
        try {
          // Get the value from the data using the field path
          const fieldPath = condition.field.startsWith('@.')
            ? condition.field.substring(2)
            : condition.field
            // Split the path and navigate through the object
          const parts = fieldPath.split('.')
          let value = data
          for (const part of parts) {
            if (value === undefined || value === null) {
              return {
                matches: false,
                detail: `Field ${fieldPath} does not exist in data`
              }
            }
            value = value[part]
          }
          // Special handling for exists/notExists
          if (condition.operator === 'exists') {
            return {
              matches: value !== undefined && value !== null,
              detail: `${fieldPath} ${value !== undefined && value !== null ? 'exists' : 'does not exist'}`
            }
          }
          if (condition.operator === 'notExists') {
            return {
              matches: value === undefined || value === null,
              detail: `${fieldPath} ${value === undefined || value === null ? 'does not exist' : 'exists'}`
            }
          }
          // For all other operators, apply them
          let matches = false
          switch (condition.operator) {
            case '==':
              matches = String(value) === condition.value
              break
            case '!=':
              matches = String(value) !== condition.value
              break
            case 'contains':
              matches = String(value).includes(condition.value)
              break
            case 'startsWith':
              matches = String(value).startsWith(condition.value)
              break
            case 'endsWith':
              matches = String(value).endsWith(condition.value)
              break
            case '>':
              matches = Number(value) > Number(condition.value)
              break
            case '<':
              matches = Number(value) < Number(condition.value)
              break
            case '>=':
              matches = Number(value) >= Number(condition.value)
              break
            case '<=':
              matches = Number(value) <= Number(condition.value)
              break
            case 'regex':
              try {
                const regex = new RegExp(condition.value)
                matches = regex.test(String(value))
              } catch (e) {
                return {
                  matches: false,
                  detail: `Invalid regex: ${e.message}`
                }
              }
              break
            default:
              return {
                matches: false,
                detail: `Unknown operator: ${condition.operator}`
              }
          }
          return {
            matches,
            detail: `${fieldPath} ${condition.operator} '${condition.value}' => ${matches ? 'match' : 'no match'}`
          }
        } catch (error) {
          return {
            matches: false,
            detail: `Error evaluating condition: ${error.message}`
          }
        }
      })

      // Combine results based on operator (AND/OR)
      const matches = this.localFilterOperator === 'AND'
        ? results.every(r => r.matches)
        : results.some(r => r.matches)

      return {
        matches,
        details: results.map((r, i) => {
          return `Condition ${i + 1}: ${r.detail}`
        }).join('\n')
      }
    },

    copyExpression () {
      const textToCopy = this.generatedFilterExpression

      // Check if Clipboard API is available
      if (!navigator.clipboard) {
        this.copyExpressionFallback(textToCopy)
        return
      }

      // First check for permissions if available in the browser
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'clipboard-write' })
          .then(permissionStatus => {
            if (permissionStatus.state === 'granted' || permissionStatus.state === 'prompt') {
              // Permission granted or will be prompted, try to write
              this.copyExpressionModern(textToCopy)
            } else {
              // Permission denied, use fallback
              this.copyExpressionFallback(textToCopy)
            }
          })
          .catch(error => {
            // Permission API error or unsupported, try direct approach
            console.warn('Clipboard permission check failed:', error)
            this.copyExpressionModern(textToCopy)
          })
      } else {
        // Permission API not available, try direct approach
        this.copyExpressionModern(textToCopy)
      }
    },

    copyExpressionModern (text) {
      try {
        // Modern clipboard API with proper error handling
        navigator.clipboard.writeText(text)
          .then(() => {
            this.$q.notify({
              message: 'Filter expression copied to clipboard',
              color: 'info',
              icon: 'content_copy',
              position: 'top',
              timeout: 2000
            })
          })
          .catch(err => {
            console.error('Clipboard writeText failed:', err)
            // Provide more specific error messages based on the error
            let errorMessage = 'Failed to copy expression'

            if (err.name === 'NotAllowedError') {
              errorMessage = 'Permission denied: Please use keyboard shortcut instead'
            } else if (err.name === 'SecurityError') {
              errorMessage = 'Clipboard access blocked by browser security'
            }

            this.$q.notify({
              message: errorMessage,
              color: 'negative',
              icon: 'error',
              position: 'top',
              timeout: 3000
            })

            // Try fallback method
            this.copyExpressionFallback(text)
          })
      } catch (error) {
        console.error('Clipboard API error:', error)
        this.copyExpressionFallback(text)
      }
    },

    copyExpressionFallback (text) {
      try {
        // Create temporary textarea element
        const textArea = document.createElement('textarea')
        textArea.value = text

        // Make the textarea out of viewport
        textArea.style.position = 'fixed'
        textArea.style.left = '-999999px'
        textArea.style.top = '-999999px'
        document.body.appendChild(textArea)

        // Preserve scroll position
        const scrollPos = {
          top: window.pageYOffset || document.documentElement.scrollTop,
          left: window.pageXOffset || document.documentElement.scrollLeft
        }

        // Select the content
        textArea.focus()
        textArea.select()

        // Execute copy command
        let successful = false
        try {
          successful = document.execCommand('copy')
        } catch (err) {
          console.error('execCommand error:', err)
        }

        // Remove the temporary element
        document.body.removeChild(textArea)

        // Restore scroll position
        window.scrollTo(scrollPos.left, scrollPos.top)

        // Notify user based on success
        if (successful) {
          this.$q.notify({
            message: 'Filter expression copied to clipboard',
            color: 'info',
            icon: 'content_copy',
            position: 'top',
            timeout: 2000
          })
        } else {
          this.$q.notify({
            message: 'Copy failed. Use keyboard shortcut Ctrl+C/Cmd+C',
            color: 'warning',
            icon: 'content_copy',
            position: 'top',
            timeout: 3000
          })
        }
      } catch (err) {
        console.error('Fallback clipboard copy failed:', err)
        this.$q.notify({
          message: 'Unable to copy text. Please try keyboard shortcut.',
          color: 'negative',
          icon: 'error',
          position: 'top',
          timeout: 3000
        })
      }
    },

    // Format field labels to display them more nicely in UI
    formatFieldLabel (fieldPath) {
      if (!fieldPath) return ''

      // If the path is too long, truncate it
      if (fieldPath.length > 30) {
        // Split by segments
        const segments = fieldPath.split('.')

        // If only one segment, just truncate the middle
        if (segments.length <= 1) {
          const half = Math.floor(15)
          return fieldPath.substring(0, half) + '...' + fieldPath.substring(fieldPath.length - half)
        }

        // Keep first and last segments, truncate middle
        const firstSegment = segments[0]
        const lastSegment = segments[segments.length - 1]

        return `${firstSegment}...${lastSegment}`
      }

      return fieldPath
    }
  }
}
</script>

<style lang="scss" scoped>
.filter-rule-builder {
  width: 100%;
}

.conditions-title,
.preview-title {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.1rem;
  color: var(--q-color-grey-8);
}

.filter-condition {
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  }
}

.condition-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.condition-field {
  flex: 2;
  min-width: 150px;

  :deep(.q-field__native) {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  :deep(.q-field__control) {
    overflow: hidden;
  }
}

.condition-operator {
  flex: 1;
  min-width: 120px;
}

.condition-value {
  flex: 2;
  min-width: 150px;
}

.condition-actions {
  display: flex;
  align-items: center;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  border: 2px dashed var(--q-color-grey-4);
  border-radius: 8px;
  background-color: var(--q-color-grey-1);
}

.expression-card {
  background-color: var(--q-color-grey-1);
  border-radius: 6px;
}

.filter-expression {
  font-family: monospace;
  font-size: 1rem;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--q-color-primary);
  max-height: 200px;
  overflow-y: auto;
}

.condition-card-invalid {
  border: 1px solid var(--q-color-negative);
  background-color: rgba(var(--q-color-negative-rgb), 0.05);
}

.test-filter-dialog {
  min-width: 600px;
  max-width: 800px;
}

.sample-data-preview {
  font-family: monospace;
  font-size: 0.9rem;
  white-space: pre-wrap;
  overflow-x: auto;
  background-color: var(--q-color-grey-1);
  padding: 0.5rem;
  border-radius: 4px;
  margin: 0;
}

.test-result {
  display: flex;
  align-items: center;
  padding: 1rem;
  border-radius: 8px;
}

.test-result-match {
  background-color: rgba(var(--q-color-positive-rgb), 0.1);
  border: 1px solid var(--q-color-positive);
}

.test-result-nomatch {
  background-color: rgba(var(--q-color-negative-rgb), 0.1);
  border: 1px solid var(--q-color-negative);
}

.test-result-pending {
  background-color: rgba(var(--q-color-info-rgb), 0.1);
  border: 1px solid var(--q-color-info);
}

.test-details {
  padding: 1rem;
  background-color: var(--q-color-grey-1);
  border-radius: 8px;
  border: 1px solid var(--q-color-grey-4);
}

.test-details-content {
  font-family: monospace;
  font-size: 0.9rem;
  white-space: pre-wrap;
  overflow-x: auto;
  margin: 0.5rem 0 0;
}

@media (max-width: 768px) {
  .condition-row {
    flex-direction: column;
    align-items: stretch;
  }

  .condition-field,
  .condition-operator,
  .condition-value {
    width: 100%;
  }

  .condition-actions {
    justify-content: flex-end;
    margin-top: 0.5rem;
  }

  .test-filter-dialog {
    min-width: 90vw;
  }
}
</style>

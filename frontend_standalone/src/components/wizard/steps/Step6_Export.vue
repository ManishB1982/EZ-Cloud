<template>
  <div class="step-export">
    <div class="step-header">
      <div class="step-icon">
        <q-icon name="preview" size="48px" class="text-primary" />
      </div>
      <div class="step-title-section">
        <h2 class="step-title">Review & Export</h2>
        <p class="step-subtitle">
          Review your complete policy and export it for use.
        </p>
      </div>
    </div>

    <div class="step-content">
      <q-card class="wizard-card">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="check_circle" class="q-mr-sm" />
            Policy Complete
          </div>
          <p class="card-description">
            Your JSON policy has been successfully generated and is ready for export.
          </p>
        </q-card-section>

        <q-card-section class="card-content">
          <div class="completion-message">
            <q-icon name="check_circle" size="64px" class="completion-icon text-positive" />
            <h3 class="completion-title">Policy Generated</h3>
            <p class="completion-text">
              Your JSON Policy Builder wizard is now complete. The policy has been generated
              based on your configuration and is ready to be exported and implemented.
            </p>
          </div>

          <!-- Policy Configuration Summary -->
          <q-tabs
            v-model="activeTab"
            class="summary-tabs"
            align="left"
            narrow-indicator
            dense
          >
            <q-tab name="summary" icon="summarize" label="Summary" />
            <q-tab name="schema" icon="schema" label="Schema Rules" />
            <q-tab name="filters" icon="filter_alt" label="Filter Rules" />
            <q-tab name="mappings" icon="swap_horiz" label="Field Mappings" />
            <q-tab name="preview" icon="code" label="JSON Preview" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="activeTab" animated class="summary-panels">
            <!-- Summary Tab -->
            <q-tab-panel name="summary" class="summary-panel">
              <h6 class="section-title">Policy Summary</h6>
              <div class="summary-grid">
                <div class="summary-item">
                  <span class="summary-label">Project Name:</span>
                  <span class="summary-value">{{ projectConfig.name || 'Untitled Project' }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Description:</span>
                  <span class="summary-value">{{ projectConfig.description || 'No description' }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Created:</span>
                  <span class="summary-value">{{ formatDate(projectConfig.createdAt) }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Created By:</span>
                  <span class="summary-value">{{ projectConfig.createdBy || 'Unknown' }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Records Processed:</span>
                  <span class="summary-value">{{ sampleData.dataStats?.recordCount || 0 }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Schema Rules:</span>
                  <span class="summary-value">{{ schemaConfig.rules?.length || 0 }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Filter Rules:</span>
                  <span class="summary-value">{{ filterConfig.filters?.length || 0 }}</span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Fields Mapped:</span>
                  <span class="summary-value">{{ fieldMappings.mappings?.length || 0 }}</span>
                </div>
              </div>
            </q-tab-panel>

            <!-- Schema Rules Tab -->
            <q-tab-panel name="schema" class="summary-panel">
              <h6 class="section-title">Schema Configuration</h6>
              <div v-if="schemaConfig && schemaConfig.rules && schemaConfig.rules.length > 0" class="rules-list">
                <q-list bordered separator class="rounded-borders">
                  <q-item v-for="(rule, index) in schemaConfig.rules" :key="index">
                    <q-item-section>
                      <q-item-label class="rule-name">{{ rule.name || `Rule ${index + 1}` }}</q-item-label>
                      <q-item-label caption>
                        <strong>Type:</strong> {{ rule.type || 'Not specified' }}
                      </q-item-label>
                      <q-item-label caption v-if="rule.path">
                        <strong>Path:</strong> {{ rule.path }}
                      </q-item-label>
                      <q-item-label caption v-if="rule.pattern">
                        <strong>Pattern:</strong> {{ rule.pattern }}
                      </q-item-label>
                    </q-item-section>
                    <q-item-section side>
                      <q-badge :color="rule.enabled ? 'positive' : 'grey'">
                        {{ rule.enabled ? 'Enabled' : 'Disabled' }}
                      </q-badge>
                    </q-item-section>
                  </q-item>
                </q-list>
              </div>
              <q-banner v-else dense class="bg-grey-3 text-grey-8">
                No schema rules have been configured.
              </q-banner>
            </q-tab-panel>

            <!-- Filter Rules Tab -->
            <q-tab-panel name="filters" class="summary-panel">
              <h6 class="section-title">Filter Rules</h6>
              <div v-if="filterConfig && filterConfig.filters && filterConfig.filters.length > 0" class="rules-list">
                <q-list bordered separator class="rounded-borders">
                  <q-item v-for="(filter, index) in filterConfig.filters" :key="index">
                    <q-item-section>
                      <q-item-label class="rule-name">{{ filter.name || `Filter ${index + 1}` }}</q-item-label>
                      <q-item-label caption>
                        <strong>Field:</strong> {{ filter.field || 'Not specified' }}
                      </q-item-label>
                      <q-item-label caption>
                        <strong>Operator:</strong> {{ filter.operator || 'Not specified' }}
                      </q-item-label>
                      <q-item-label caption v-if="filter.value">
                        <strong>Value:</strong> {{ filter.value }}
                      </q-item-label>
                    </q-item-section>
                    <q-item-section side>
                      <q-badge :color="filter.enabled ? 'positive' : 'grey'">
                        {{ filter.enabled ? 'Enabled' : 'Disabled' }}
                      </q-badge>
                    </q-item-section>
                  </q-item>
                </q-list>
              </div>
              <q-banner v-else dense class="bg-grey-3 text-grey-8">
                No filter rules have been configured.
              </q-banner>
            </q-tab-panel>

            <!-- Field Mappings Tab -->
            <q-tab-panel name="mappings" class="summary-panel">
              <h6 class="section-title">Field Mappings</h6>
              <div v-if="fieldMappings.mappings && fieldMappings.mappings.length > 0" class="mappings-list">
                <q-table
                  :rows="fieldMappings.mappings"
                  :columns="mappingColumns"
                  row-key="id"
                  dense
                  flat
                  bordered
                  class="mapping-table"
                >
                  <template v-slot:body="props">
                    <q-tr :props="props">
                      <q-td key="sourcePath" :props="props">
                        <div class="text-weight-medium">{{ props.row.sourcePath }}</div>
                      </q-td>
                      <q-td key="targetField" :props="props">
                        <div class="text-weight-medium">{{ props.row.targetField }}</div>
                      </q-td>
                      <q-td key="transformType" :props="props">
                        <q-badge color="primary" text-color="white">{{ props.row.transformType }}</q-badge>
                      </q-td>
                    </q-tr>
                  </template>
                </q-table>
              </div>
              <q-banner v-else dense class="bg-grey-3 text-grey-8">
                No field mappings have been configured.
              </q-banner>
            </q-tab-panel>

            <!-- JSON Preview Tab -->
            <q-tab-panel name="preview" class="summary-panel">
              <h6 class="section-title">Generated JSON Policy</h6>
              <div class="json-preview">
                <q-btn
                  flat
                  round
                  icon="content_copy"
                  size="sm"
                  class="copy-btn"
                  @click="copyToClipboard"
                >
                  <q-tooltip>Copy JSON</q-tooltip>
                </q-btn>
                <pre><code>{{ formattedPolicyJson }}</code></pre>
              </div>
            </q-tab-panel>
          </q-tab-panels>

          <!-- Export Options -->
          <div class="export-section">
            <h6 class="section-title">Export Options</h6>
            <div class="export-actions">
              <q-btn
                unelevated
                color="primary"
                icon="file_download"
                label="Download Policy JSON"
                @click="downloadPolicy"
                class="export-btn"
              />
              <q-btn
                flat
                color="secondary"
                icon="content_copy"
                label="Copy to Clipboard"
                @click="copyToClipboard"
                class="export-btn"
              />
              <q-btn
                flat
                color="accent"
                icon="open_in_new"
                label="Open in Main Editor"
                @click="openInEditor"
                class="export-btn"
              />
            </div>
          </div>

          <!-- Deployment Guide -->
          <div class="deployment-guide">
            <h6 class="section-title">Deployment Guide</h6>
            <q-expansion-item
              expand-separator
              icon="build"
              label="Installation Instructions"
              header-class="text-weight-medium"
              default-opened
            >
              <q-card>
                <q-card-section>
                  <ol class="steps-list">
                    <li><strong>Download</strong> or <strong>copy</strong> your generated policy</li>
                    <li><strong>Open</strong> your LogRhythm admin console</li>
                    <li>Navigate to <strong>Deployment Manager</strong> > <strong>Log Sources</strong></li>
                    <li>Select the appropriate log source and click <strong>Edit</strong></li>
                    <li>Navigate to the <strong>Parsing Configuration</strong> tab</li>
                    <li><strong>Import</strong> your JSON policy file or <strong>paste</strong> the JSON content</li>
                    <li><strong>Save</strong> your changes and <strong>deploy</strong> the updated configuration</li>
                  </ol>
                </q-card-section>
              </q-card>
            </q-expansion-item>

            <q-expansion-item
              expand-separator
              icon="bug_report"
              label="Testing & Validation"
              header-class="text-weight-medium"
            >
              <q-card>
                <q-card-section>
                  <ol class="steps-list">
                    <li><strong>Validate</strong> the policy using test log data</li>
                    <li><strong>Check</strong> that all mapped fields are correctly populated</li>
                    <li><strong>Verify</strong> that filter rules are correctly applied</li>
                    <li><strong>Monitor</strong> the system for any parsing errors</li>
                    <li><strong>Fine-tune</strong> field mappings if necessary</li>
                  </ol>
                </q-card-section>
              </q-card>
            </q-expansion-item>

            <q-expansion-item
              expand-separator
              icon="tips_and_updates"
              label="Best Practices"
              header-class="text-weight-medium"
            >
              <q-card>
                <q-card-section>
                  <ul class="tips-list">
                    <li>Test your policy with a variety of log formats to ensure robustness</li>
                    <li>Document any custom mappings for future reference</li>
                    <li>Consider performance impact when implementing complex parsing rules</li>
                    <li>Regularly review and update your policies as log formats change</li>
                    <li>Create backup copies of working policies before making significant changes</li>
                  </ul>
                </q-card-section>
              </q-card>
            </q-expansion-item>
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

      <div class="final-actions">
        <q-btn
          flat
          icon="refresh"
          label="Start New Policy"
          @click="startNewPolicy"
          class="wizard-btn wizard-btn--ghost"
        />
        <q-btn
          unelevated
          color="positive"
          icon="check"
          label="Complete Wizard"
          @click="completeWizard"
          class="wizard-btn wizard-btn--success"
        />
      </div>
    </div>

    <!-- Copy Success Dialog -->
    <q-dialog v-model="showCopySuccess" position="top">
      <q-card class="copy-success-card">
        <q-card-section class="row items-center">
          <q-avatar icon="check" color="positive" text-color="white" />
          <span class="q-ml-sm">Policy copied to clipboard successfully!</span>
        </q-card-section>
      </q-card>
    </q-dialog>
  </div>
</template>

<script>
import { mapState } from 'vuex'

export default {
  name: 'Step6_Export',

  data () {
    return {
      activeTab: 'summary',
      showCopySuccess: false,
      mappingColumns: [
        {
          name: 'sourcePath',
          label: 'Source Path',
          align: 'left',
          field: 'sourcePath',
          sortable: true
        },
        {
          name: 'targetField',
          label: 'Target Field',
          align: 'left',
          field: 'targetField',
          sortable: true
        },
        {
          name: 'transformType',
          label: 'Transform Type',
          align: 'left',
          field: 'transformType',
          sortable: true
        }
      ]
    }
  },

  computed: {
    ...mapState('wizard', [
      'projectConfig',
      'sampleData',
      'schemaRules',
      'filterRules',
      'fieldMappings'
    ]),

    // Map store structure to expected props
    schemaConfig () {
      return {
        rules: this.schemaRules?.convertToJson || []
      }
    },

    filterConfig () {
      return {
        filters: this.filterRules?.conditions || []
      }
    },

    // Generate the complete policy object
    generatedPolicy () {
      return {
        name: this.projectConfig.name || 'Untitled Policy',
        description: this.projectConfig.description || '',
        metadata: {
          created: this.projectConfig.createdAt,
          createdBy: this.projectConfig.createdBy,
          version: '1.0',
          source: 'JSON Policy Builder Wizard'
        },
        schemaRules: this.schemaConfig.rules || [],
        filters: this.filterConfig.filters || [],
        transforms: this.fieldMappings.mappings || [],
        settings: this.projectConfig.settings || {}
      }
    },

    // Pretty-formatted JSON for display
    formattedPolicyJson () {
      try {
        return JSON.stringify(this.generatedPolicy, null, 2)
      } catch (error) {
        console.error('Error formatting policy JSON:', error)
        return '{ "error": "Unable to format policy JSON" }'
      }
    }
  },

  methods: {
    formatDate (dateString) {
      if (!dateString) return 'Not set'
      return new Date(dateString).toLocaleDateString()
    },

    async downloadPolicy () {
      try {
        const jsonString = JSON.stringify(this.generatedPolicy, null, 2)
        const blob = new Blob([jsonString], { type: 'application/json' })
        const url = URL.createObjectURL(blob)

        const filename = `${this.projectConfig.name || 'policy'}_${this.formatFileDate(new Date())}.json`

        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)

        this.$q.notify({
          type: 'positive',
          message: `Policy downloaded as ${filename}`,
          timeout: 2000
        })
      } catch (error) {
        console.error('Download error:', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to download policy',
          caption: error.message,
          timeout: 3000
        })
      }
    },

    async copyToClipboard () {
      try {
        const jsonString = JSON.stringify(this.generatedPolicy, null, 2)
        await navigator.clipboard.writeText(jsonString)

        // Show success dialog instead of notification
        this.showCopySuccess = true
        setTimeout(() => {
          this.showCopySuccess = false
        }, 2000)
      } catch (error) {
        console.error('Copy error:', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to copy to clipboard',
          caption: error.message,
          timeout: 3000
        })
      }
    },

    openInEditor () {
      // Store the current policy in temporary storage for the editor
      try {
        localStorage.setItem('temp_policy', JSON.stringify(this.generatedPolicy))

        // Navigate to the main mapping editor with a query parameter
        this.$router.push({
          path: '/',
          query: { loadTempPolicy: 'true' }
        })
      } catch (error) {
        console.error('Error opening in editor:', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to open policy in editor',
          timeout: 3000
        })
      }
    },

    startNewPolicy () {
      // Confirm before resetting
      this.$q.dialog({
        title: 'Start New Policy',
        message: 'This will clear all current data and start a fresh policy. Are you sure?',
        cancel: true,
        persistent: true
      }).onOk(() => {
        // Reset wizard and start over
        this.$store.dispatch('wizard/clearState')
        this.$store.commit('wizard/SET_CURRENT_STEP', 0)
      })
    },

    completeWizard () {
      // Complete wizard and navigate away
      this.$q.notify({
        type: 'positive',
        message: 'Wizard completed successfully!',
        timeout: 2000
      })

      // Save policy to recent policies storage
      this.saveToRecentPolicies()

      setTimeout(() => {
        this.$router.push('/')
      }, 1000)
    },

    formatFileDate (date) {
      // Format date for filename: YYYYMMDD_HHMMSS
      return date.toISOString()
        .replace(/[-:T.Z]/g, '')
        .substring(0, 14)
    },

    saveToRecentPolicies () {
      try {
        // Get existing recent policies or initialize
        const storedPolicies = localStorage.getItem('recent_policies')
        let recentPolicies = storedPolicies ? JSON.parse(storedPolicies) : []

        // Add current policy with timestamp
        const policyToSave = {
          id: Date.now().toString(),
          name: this.projectConfig.name || 'Untitled Policy',
          description: this.projectConfig.description || '',
          createdAt: new Date().toISOString(),
          mappingCount: this.fieldMappings.mappings?.length || 0
        }

        // Add to beginning of array
        recentPolicies.unshift(policyToSave)

        // Limit to 10 most recent
        if (recentPolicies.length > 10) {
          recentPolicies = recentPolicies.slice(0, 10)
        }

        // Save back to localStorage
        localStorage.setItem('recent_policies', JSON.stringify(recentPolicies))
      } catch (error) {
        console.error('Error saving recent policy:', error)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.step-export {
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

.wizard-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.card-header {
  background: linear-gradient(135deg, rgba(33, 186, 69, 0.1) 0%, rgba(25, 118, 210, 0.1) 100%);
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
}

.card-content {
  padding: 2rem;
}

.completion-message {
  text-align: center;
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: linear-gradient(135deg, rgba(33, 186, 69, 0.05) 0%, rgba(25, 118, 210, 0.05) 100%);
  border-radius: 12px;
}

.completion-icon {
  margin-bottom: 1rem;
  animation: bounce 2s infinite;
}

.completion-title {
  color: var(--q-positive);
  margin-bottom: 1rem;
}

.completion-text {
  color: var(--q-color-grey-7);
  font-size: 1.125rem;
  line-height: 1.6;
  max-width: 600px;
  margin: 0 auto;
}

// Tab styling
.summary-tabs {
  margin-bottom: 1rem;
}

.summary-panels {
  margin-bottom: 2rem;
}

.summary-panel {
  padding: 1rem 0;
}

.section-title {
  color: var(--q-color-grey-9);
  margin: 0 0 1rem 0;
  font-size: 1.125rem;
  font-weight: 600;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.summary-item {
  display: flex;
  flex-direction: column;
  padding: 1rem;
  background: var(--q-color-grey-1);
  border-radius: 8px;
  border-left: 3px solid var(--q-primary);
}

.summary-label {
  font-weight: 500;
  color: var(--q-color-grey-7);
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
}

.summary-value {
  font-weight: 600;
  color: var(--q-color-grey-9);
  font-size: 1rem;
}

// Rules styling
.rules-list {
  margin-bottom: 1.5rem;
}

.rule-name {
  font-weight: 600;
  font-size: 1rem;
}

// JSON Preview
.json-preview {
  position: relative;
  background: #f5f5f5;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  overflow: auto;
  max-height: 400px;
  font-family: monospace;

  pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
  }

  code {
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .copy-btn {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 1;
    background: rgba(255, 255, 255, 0.8);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
}

.dark-theme .json-preview {
  background: #1d1d1d;
  color: #e0e0e0;

  .copy-btn {
    background: rgba(0, 0, 0, 0.5);
  }
}

// Export section
.export-section,
.deployment-guide {
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid var(--q-color-grey-3);
}

.export-actions {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.export-btn {
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  font-weight: 500;
}

// Steps and tips lists
.steps-list,
.tips-list {
  color: var(--q-color-grey-7);
  line-height: 1.6;
  padding-left: 1.5rem;
  margin: 0.5rem 0;

  li {
    margin-bottom: 0.75rem;
  }

  strong {
    color: var(--q-color-grey-9);
  }
}

// Navigation actions
.step-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 2rem;
  border-top: 1px solid var(--q-color-grey-3);
}

.final-actions {
  display: flex;
  gap: 1rem;
}

.wizard-btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 500;

  &--success {
    box-shadow: 0 2px 4px rgba(33, 186, 69, 0.3);

    &:hover {
      box-shadow: 0 4px 8px rgba(33, 186, 69, 0.4);
      transform: translateY(-1px);
    }
  }
}

// Copy success dialog
.copy-success-card {
  background: var(--q-positive);
  color: white;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

// Animation keyframes
@keyframes bounce {
  0%, 20%, 53%, 80%, 100% {
    transform: translate3d(0, 0, 0);
  }
  40%, 43% {
    transform: translate3d(0, -10px, 0);
  }
  70% {
    transform: translate3d(0, -5px, 0);
  }
  90% {
    transform: translate3d(0, -2px, 0);
  }
}

// Responsive design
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

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .export-actions {
    flex-direction: column;
  }

  .final-actions {
    flex-direction: column;
  }

  // Adjust tabs for mobile
  .summary-tabs .q-tab {
    padding: 0 10px;
    min-height: 40px;
  }

  .q-tab__label {
    font-size: 0.8rem;
  }
}

// Mapping table responsive
.mapping-table {
  overflow-x: auto;

  @media (max-width: 600px) {
    font-size: 0.8rem;

    th, td {
      padding: 4px 8px;
    }
  }
}
</style>

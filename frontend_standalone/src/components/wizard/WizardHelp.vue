<template>
  <div class="wizard-help">
    <div class="help-content">
      <!-- Context-specific help content -->
      <component :is="helpComponent" />

      <!-- Common help content shown for all steps -->
      <div class="help-section common-help" v-if="showCommonHelp">
        <q-separator class="q-my-md" />
        <div class="common-help-header">
          <h6>General Tips</h6>
          <q-btn flat dense round size="sm" :icon="showCommonTips ? 'expand_less' : 'expand_more'" @click="showCommonTips = !showCommonTips" />
        </div>

        <q-slide-transition>
          <div v-show="showCommonTips">
            <ul>
              <li>Click the help icon <q-icon name="help_outline" size="xs" /> at any time to access contextual help</li>
              <li>Your progress is saved automatically</li>
              <li>Use the navigation sidebar to jump between completed steps</li>
            </ul>

            <q-expansion-item
              group="help-support"
              icon="support_agent"
              label="Need more help?"
              header-class="text-primary"
              class="q-mt-md"
            >
              <q-card>
                <q-card-section>
                  <p class="text-body2">
                    For additional assistance with the JSON Policy Builder, consult the following resources:
                  </p>
                  <ul class="q-ml-md">
                    <li>LogRhythm Documentation</li>
                    <li>Knowledge Base Articles</li>
                    <li>Contact Support</li>
                  </ul>
                </q-card-section>
              </q-card>
            </q-expansion-item>
          </div>
        </q-slide-transition>
      </div>
    </div>
  </div>
</template>

<script>
// Help components for each step
const IntroductionHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Introduction & Project Setup</h6>
      <p>Start by giving your policy a descriptive name and explaining its purpose.</p>
      
      <div class="help-subsection">
        <h7>Creating a New Policy</h7>
        <ul>
          <li>Choose clear, descriptive names that identify the source system</li>
          <li>Include data source information (vendor, product, version)</li>
          <li>Mention key parsing objectives in the description</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Updating an Existing Policy</h7>
        <ul>
          <li>Upload a valid JSON policy file (.json format)</li>
          <li>The wizard will analyze the file structure</li>
          <li>You can modify and enhance existing settings</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Policy naming:</b> Use format <code>[Vendor]-[Product]-[Function]</code></li>
          <li><b>Prepare samples:</b> Gather diverse, representative JSON logs</li>
          <li><b>Know your goal:</b> Understand the fields you want to extract</li>
        </ul>
      </div>
    </div>
  `
})

const DataUploadHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Sample Data Input</h6>
      <p>Provide representative JSON samples for the wizard to analyze.</p>
      
      <div class="help-subsection">
        <h7>Sample Data Requirements</h7>
        <ul>
          <li>Include both typical and edge cases in your samples</li>
          <li>Ensure data is complete and valid JSON format</li>
          <li>Multiple samples improve detection accuracy</li>
          <li>Include samples with all data structures you want to parse</li>
          <li>Sanitize any sensitive information from samples</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Input Methods</h7>
        <ul>
          <li><b>File upload:</b> Select one or more JSON files</li>
          <li><b>Text input:</b> Paste JSON samples directly</li>
          <li><b>Sample library:</b> Use built-in sample templates</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Data variety:</b> Include examples with different field values</li>
          <li><b>Data quality:</b> Use real-world logs, not simplified examples</li>
          <li><b>Structure coverage:</b> Ensure samples contain all array structures</li>
        </ul>
      </div>

      <div class="help-tip">
        <q-icon name="tips_and_updates" color="amber" />
        <span>The better your samples represent your actual data, the more accurate your policy will be.</span>
      </div>
    </div>
  `
})

const SchemaJsonHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Schema Rule Configuration - Convert to JSON</h6>
      <p>Configure rules for converting stringified JSON fields into proper JSON objects.</p>
      
      <div class="help-subsection">
        <h7>What are JSON Schema Rules?</h7>
        <p>Schema rules tell LogRhythm how to parse nested JSON structures:</p>
        <ul>
          <li><b>Convert to JSON:</b> Parse stringified JSON fields into proper objects</li>
          <li><b>Fanout:</b> Process array elements individually (configured in next section)</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Selecting Fields to Convert</h7>
        <ul>
          <li>Check fields that contain escaped JSON strings</li>
          <li>Look for fields with content that starts with <code>{</code> or <code>[</code></li>
          <li>Common examples include: <code>message</code>, <code>payload</code>, <code>data</code></li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="code-example">
        <h7>Example:</h7>
        <pre><code>{
  "timestamp": "2023-01-15T12:30:45Z",
  "message": "{"action":"login","userId":123}"
}</code></pre>
        <p>In this example, you would select <code>$.message</code> to convert the stringified JSON to a proper object.</p>
      </div>

      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Analyze carefully:</b> Only select fields that contain actual JSON strings</li>
          <li><b>Validate conversion:</b> Test with sample data to confirm correct parsing</li>
          <li><b>Check depth:</b> Consider if nested conversion is needed</li>
        </ul>
      </div>
    </div>
  `
})

const SchemaFanoutHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Schema Rule Configuration - Fanout</h6>
      <p>Configure rules for processing JSON arrays individually (fanout).</p>
      
      <div class="help-subsection">
        <h7>What is Fanout Processing?</h7>
        <p>Fanout rules determine how to handle arrays in your JSON data:</p>
        <ul>
          <li>When an array is selected for fanout, each array element creates a separate log message</li>
          <li>This allows you to process each array element independently</li>
          <li>Useful for logs that contain multiple events in a single message</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Selecting Arrays for Fanout</h7>
        <ul>
          <li>Check arrays that contain individual events or records</li>
          <li>Consider the expected volume - fanout multiplies the number of messages</li>
          <li>Common examples: event arrays, alert lists, user activity logs</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="code-example">
        <h7>Example:</h7>
        <pre><code>{
  "timestamp": "2023-01-15T12:30:45Z",
  "events": [
    {"id": 1, "type": "login"},
    {"id": 2, "type": "access"},
    {"id": 3, "type": "logout"}
  ]
}</code></pre>
        <p>Selecting <code>$.events</code> for fanout would create three separate messages, one for each event.</p>
      </div>

      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Consider volume:</b> Fanout increases the number of processed messages</li>
          <li><b>Hierarchy awareness:</b> Understand how nested arrays will be processed</li>
          <li><b>Be selective:</b> Only fanout arrays that contain distinct logical events</li>
        </ul>
      </div>

      <div class="help-tip">
        <q-icon name="warning" color="amber" />
        <span>Applying fanout to large arrays can significantly increase processing load and message volume.</span>
      </div>
    </div>
  `
})

const FilterConfigHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Filter Rule Configuration</h6>
      <p>Create rules to include or exclude specific log messages based on field values.</p>
      
      <div class="help-subsection">
        <h7>Understanding Filter Rules</h7>
        <p>Filter rules determine which messages should be processed:</p>
        <ul>
          <li><b>Include filters:</b> Only process messages that match these conditions</li>
          <li><b>Exclude filters:</b> Skip messages that match these conditions</li>
          <li>Filters can be combined using logical operators (AND, OR)</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Creating Filter Conditions</h7>
        <ul>
          <li>Select a field to filter on (e.g., severity, event type)</li>
          <li>Choose an operator (equals, contains, greater than, etc.)</li>
          <li>Specify the comparison value</li>
          <li>Add multiple conditions for complex filtering</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="code-example">
        <h7>Example Filter Conditions:</h7>
        <ul>
          <li><code>$.severity = "ERROR"</code> - Match only error messages</li>
          <li><code>$.user CONTAINS "admin"</code> - Match messages related to admin users</li>
          <li><code>$.timestamp > "2023-01-01"</code> - Match messages after a certain date</li>
        </ul>
      </div>

      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Be specific:</b> Target exactly what you need to include/exclude</li>
          <li><b>Test thoroughly:</b> Validate filters against sample data</li>
          <li><b>Consider defaults:</b> Decide whether to include or exclude by default</li>
          <li><b>Performance:</b> Place high-efficiency filters first in your chain</li>
        </ul>
      </div>

      <div class="help-tip">
        <q-icon name="tips_and_updates" color="amber" />
        <span>Start with broader filters and refine as needed rather than being too restrictive initially.</span>
      </div>
    </div>
  `
})

const MappingHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Schema Mapping Creation</h6>
      <p>Map JSON fields to LogRhythm metadata fields for analysis and reporting.</p>
      
      <div class="help-subsection">
        <h7>Understanding Field Mapping</h7>
        <p>Mapping connects your JSON fields to LogRhythm's metadata structure:</p>
        <ul>
          <li>Mapped fields become searchable in LogRhythm</li>
          <li>Proper mapping enables analytics, dashboards, and rules</li>
          <li>Standard fields ensure consistency across different log sources</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Common Field Mappings</h7>
        <ul>
          <li><b>Common Event:</b> timestamp, severity, message</li>
          <li><b>Network:</b> srcIP, dstIP, srcPort, dstPort, protocol</li>
          <li><b>Identity:</b> account, domain, sessionID</li>
          <li><b>Application:</b> application, object, command</li>
          <li><b>Additional:</b> Custom metadata fields for special use cases</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="code-example">
        <h7>Example Mappings:</h7>
        <ul>
          <li><code>$.timestamp</code> → <code>CommonEventTime</code></li>
          <li><code>$.source_ip</code> → <code>NetworkSrcIP</code></li>
          <li><code>$.event.user</code> → <code>IdentityAccount</code></li>
        </ul>
      </div>

      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Map essential fields:</b> Timestamp, severity, message are most important</li>
          <li><b>Use precise mapping:</b> Match field semantics closely</li>
          <li><b>Consider normalization:</b> Use modifiers when data formats don't match exactly</li>
          <li><b>Test mappings:</b> Verify fields appear correctly in LogRhythm</li>
        </ul>
      </div>

      <div class="help-tip">
        <q-icon name="tips_and_updates" color="amber" />
        <span>Focus on mapping fields that will be used for searching, alerting or analytics.</span>
      </div>
    </div>
  `
})

const ExportHelp = () => ({
  template: `
    <div class="help-section">
      <h6>Review & Export</h6>
      <p>Review your configuration and generate the final policy.</p>
      
      <div class="help-subsection">
        <h7>Final Review Process</h7>
        <p>Before generating your policy, review each component:</p>
        <ul>
          <li>Verify all schema rules are correctly configured</li>
          <li>Check filter rules for accuracy</li>
          <li>Ensure all important fields are properly mapped</li>
          <li>Consider any performance implications</li>
        </ul>
      </div>

      <div class="help-subsection">
        <h7>Export Options</h7>
        <ul>
          <li><b>Download JSON:</b> Save the policy as a JSON file</li>
          <li><b>Direct deployment:</b> Apply directly to a LogRhythm environment</li>
          <li><b>Save as template:</b> Store for future use as a starting point</li>
        </ul>
      </div>

      <q-separator class="q-my-md" />
      
      <div class="help-subsection">
        <h7>After Export</h7>
        <ul>
          <li>Deploy the policy to your LogRhythm environment</li>
          <li>Test with real data to verify parsing results</li>
          <li>Monitor for any performance issues or parsing errors</li>
          <li>Refine the policy if needed based on results</li>
        </ul>
      </div>

      <div class="help-best-practices">
        <h7><q-icon name="lightbulb" /> Best Practices</h7>
        <ul>
          <li><b>Document your policy:</b> Add comments about design decisions</li>
          <li><b>Version control:</b> Maintain history of policy changes</li>
          <li><b>Test thoroughly:</b> Verify with various data samples</li>
          <li><b>Consider scale:</b> Think about how the policy will perform at production volume</li>
        </ul>
      </div>
    </div>
  `
})

const DefaultHelp = () => ({
  template: `
    <div class="help-section">
      <h6>JSON Policy Builder</h6>
      <p>This wizard guides you through creating LogRhythm JSON parsing policies step by step.</p>
      
      <div class="help-subsection">
        <h7>Wizard Steps</h7>
        <ol>
          <li><b>Introduction:</b> Configure your project settings</li>
          <li><b>Data Upload:</b> Provide sample JSON data</li>
          <li><b>Schema Rules:</b> Configure JSON parsing and array handling</li>
          <li><b>Filter Rules:</b> Set conditions for including/excluding messages</li>
          <li><b>Field Mapping:</b> Connect JSON fields to LogRhythm metadata</li>
          <li><b>Export:</b> Review and generate your policy</li>
        </ol>
      </div>

      <div class="help-tip">
        <q-icon name="info" color="primary" />
        <span>Select a specific wizard step to see contextual help for that step.</span>
      </div>
    </div>
  `
})

export default {
  name: 'WizardHelp',

  props: {
    currentStep: {
      type: String,
      default: 'default'
    }
  },

  data () {
    return {
      showCommonHelp: true,
      showCommonTips: true
    }
  },

  computed: {
    helpComponent () {
      const components = {
        introduction: IntroductionHelp,
        dataupload: DataUploadHelp,
        schemaconfig: SchemaJsonHelp, // Main schema ID from store
        filterconfig: FilterConfigHelp, // Match store IDs
        mapping: MappingHelp,
        review: ExportHelp, // Last step is 'review' in store
        // Additional IDs for sub-sections if needed
        schemajson: SchemaJsonHelp,
        schemafanout: SchemaFanoutHelp,
        default: DefaultHelp
      }

      return components[this.currentStep] || DefaultHelp
    }
  }
}
</script>

<style lang="scss" scoped>
.wizard-help {
  height: 100%;
  overflow-y: auto;
}

.help-content {
  padding: 1rem;
  font-size: 0.95rem;
}

.help-section {
  h6 {
    color: var(--q-primary);
    margin-bottom: 1rem;
    font-weight: 600;
    font-size: 1.1rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--q-color-grey-3);

    .dark-theme & {
      border-color: var(--q-color-grey-8);
    }
  }

  h7 {
    display: block;
    color: var(--q-color-grey-8);
    font-weight: 600;
    font-size: 1rem;
    margin-bottom: 0.5rem;

    .dark-theme & {
      color: var(--q-color-grey-3);
    }
  }

  p {
    color: var(--q-color-grey-7);
    line-height: 1.5;
    margin-bottom: 1rem;

    .dark-theme & {
      color: var(--q-color-grey-5);
    }
  }

  ul, ol {
    color: var(--q-color-grey-7);
    font-size: 0.875rem;
    line-height: 1.4;
    margin-bottom: 1rem;

    li {
      margin-bottom: 0.5rem;
    }

    .dark-theme & {
      color: var(--q-color-grey-5);
    }
  }
}

.help-subsection {
  margin-bottom: 1.5rem;
}

.help-best-practices {
  background: var(--q-color-grey-1);
  padding: 1rem;
  border-radius: 6px;
  border-left: 4px solid var(--q-primary);
  margin-bottom: 1rem;

  h7 {
    color: var(--q-primary);
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  ul {
    margin-bottom: 0;
  }

  .dark-theme & {
    background: var(--q-color-grey-9);
  }
}

.help-tip {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 6px;
  background-color: rgba(255, 193, 7, 0.1);
  font-size: 0.875rem;
  color: var(--q-color-grey-8);

  .dark-theme & {
    background-color: rgba(255, 193, 7, 0.05);
    color: var(--q-color-grey-4);
  }
}

.code-example {
  margin-bottom: 1rem;

  pre {
    background: var(--q-color-grey-1);
    padding: 0.75rem;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 0.85rem;
    border: none;
    margin: 0.5rem 0;

    .dark-theme & {
      background: var(--q-dark);
      border: none;
    }
  }

  code {
    font-family: 'Monaco', 'Menlo', monospace;
    color: var(--q-primary);
  }
}

.common-help {
  margin-top: 2rem;
  padding-top: 1rem;
  opacity: 0.9;
}

.common-help-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;

  h6 {
    margin: 0;
    border-bottom: none;
    padding-bottom: 0;
  }
}
</style>

<template>
  <div class="step-mapping">
    <div class="step-header">
      <div class="step-icon">
        <q-icon name="account_tree" size="48px" class="text-primary" />
      </div>
      <div class="step-title-section">
        <h2 class="step-title">Field Mapping</h2>
        <p class="step-subtitle">
          Map JSON fields to LogRhythm schema fields.
        </p>
      </div>
    </div>

    <div class="step-content">
      <q-card class="wizard-card">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="account_tree" class="q-mr-sm" />
            Field Mapping Configuration
          </div>
          <p class="card-description">
            Map JSON fields to LogRhythm schema fields and configure transformations.
          </p>
        </q-card-section>

        <q-card-section>
          <!-- Schema Field Mapper Component -->
          <SchemaFieldMapper
            :source-fields="jsonPathOptions"
            :existing-mappings="mappings"
            :schema-fields="lrSchemaFields"
            :sample-data="sampleJsonData"
            @update:mappings="updateMappings"
            @mapping-added="handleMappingAdded"
          />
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
        label="Continue to Review"
        @click="proceedToNext"
        class="wizard-btn wizard-btn--primary"
      />
    </div>
  </div>
</template>

<script>
import SchemaFieldMapper from '../components/SchemaFieldMapper.vue'
import { mapState, mapGetters, mapMutations } from 'vuex'

export default {
  name: 'Step5_Mapping',

  components: {
    SchemaFieldMapper
  },

  data () {
    return {
      // Mapping table data
      mappings: [
        {
          id: 1,
          inputRule: '$.timestamp',
          lrSchemaField: 'normal_msg_date',
          type: 'DateTime',
          format: 'yyyy-MM-dd HH:mm:ss.SSS',
          default: null,
          alternativeFields: ['$.event_time', '$.created_at'],
          fanoutParentElement: null
        },
        {
          id: 2,
          inputRule: '$.user.name',
          lrSchemaField: 'login',
          type: 'String',
          format: null,
          default: 'unknown',
          alternativeFields: ['$.username'],
          fanoutParentElement: null
        },
        {
          id: 3,
          inputRule: '$.source.ip',
          lrSchemaField: 'srcip',
          type: 'String',
          format: null,
          default: null,
          alternativeFields: ['$.client_ip', '$.origin'],
          fanoutParentElement: null
        }
      ],

      // Options
      lrSchemaFields: [
        'normal_msg_date', 'login', 'srcip', 'srcport', 'dstip', 'dstport',
        'session_id', 'domain', 'subject', 'object', 'action', 'status',
        'process_id', 'process_name', 'hash', 'url', 'user_agent', 'command',
        'result_code', 'parent_process_id', 'parent_process_name', 'vendor_msg_id'
      ],
      jsonPathOptions: [
        '$.timestamp', '$.user.name', '$.source.ip', '$.destination.ip',
        '$.event.id', '$.event.type', '$.event.action', '$.message',
        '$.level', '$.metadata.source', '$.tags', '$.host.name',
        '$.agent.type', '$.agent.version', '$.log.level'
      ],
      dataTypeOptions: [
        'String', 'DateTime', 'Number', 'Decimal', 'Boolean'
      ],

      // Sample JSON data for previewing fields
      sampleJsonData: this.$store.state.wizard?.sampleData?.parsedData || {
        timestamp: '2023-07-15T10:30:45.123Z',
        user: {
          name: 'jsmith',
          id: 12345,
          role: 'admin'
        },
        source: {
          ip: '192.168.1.100',
          port: 4567
        },
        destination: {
          ip: '10.0.0.5',
          port: 8080
        },
        event: {
          id: 'EVT-9876',
          type: 'authentication',
          action: 'login',
          status: 'success'
        },
        message: 'User login successful',
        level: 'info',
        metadata: {
          source: 'web-app'
        },
        tags: ['security', 'authentication'],
        host: {
          name: 'webserver-01'
        },
        agent: {
          type: 'browser',
          version: 'v1.2.3'
        },
        log: {
          level: 'INFO'
        }
      },

      // Stats
      unmappedFieldsCount: 12
    }
  },

  computed: {
    ...mapState('wizard', ['fieldMappings', 'sampleData']),
    ...mapGetters('wizard', ['getFieldPaths'])
  },

  created () {
    // Load mappings from store if available
    if (this.fieldMappings && Array.isArray(this.fieldMappings.mappings)) {
      this.mappings = [...this.fieldMappings.mappings]
    }

    // Load field paths from store
    if (this.getFieldPaths && this.getFieldPaths.length > 0) {
      this.jsonPathOptions = [...this.getFieldPaths]
    }

    // Update unmapped fields count
    this.updateUnmappedFieldsCount()
  },

  methods: {
    ...mapMutations('wizard', ['UPDATE_FIELD_MAPPINGS']),

    proceedToNext () {
      this.$emit('step-valid')
      this.$emit('next-step')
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

    // Update mappings from the SchemaFieldMapper component
    updateMappings (newMappings) {
      this.mappings = [...newMappings]

      // Update unmapped fields count
      this.updateUnmappedFieldsCount()

      // Save to store or parent component if needed
      this.saveMappingsToStore()
    },

    handleMappingAdded (newMapping) {
      // Update UI stats
      this.updateUnmappedFieldsCount()

      // Additional logic if needed when a mapping is added
      console.log('New mapping added:', newMapping)
    },

    updateUnmappedFieldsCount () {
      // Calculate unmapped fields by comparing source fields to mapped fields
      const mappedPaths = this.mappings.map(m => m.inputRule)
      const unmappedCount = this.jsonPathOptions.filter(path => !mappedPaths.includes(path)).length
      this.unmappedFieldsCount = unmappedCount
    },

    saveMappingsToStore () {
      // Save mappings to Vuex store
      this.UPDATE_FIELD_MAPPINGS({ mappings: this.mappings })
    }
  }
}
</script>

<style lang="scss" scoped>
.step-mapping {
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

/* New Styles for Mapping */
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

.mapping-tools {
  margin-bottom: 1.5rem;
}

.mapping-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.schema-field-selector {
  flex: 1;
  min-width: 200px;
}

.add-mapping-btn {
  min-width: 150px;
}

.mapping-table-container {
  overflow-x: auto;
}

.mapping-table {
  width: 100%;
}

.json-path-cell {
  font-family: monospace;
  color: var(--q-primary);
  font-weight: 500;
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

.mapping-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.no-mappings {
  padding: 2rem 0;
  text-align: center;
  color: var(--q-color-grey-7);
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

@media (max-width: 768px) {
  .mapping-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .schema-field-selector,
  .add-mapping-btn {
    width: 100%;
  }

  .mapping-table .q-table__grid-content {
    min-height: 2em;
  }
}
</style>

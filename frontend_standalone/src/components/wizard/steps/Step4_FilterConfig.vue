<template>
  <div class="step-filter-config">
    <div class="step-header">
      <div class="step-icon">
        <q-icon name="filter_alt" size="48px" class="text-primary" />
      </div>
      <div class="step-title-section">
        <h2 class="step-title">Filter Rule Configuration</h2>
        <p class="step-subtitle">
          Define filtering conditions to select relevant data.
        </p>
      </div>
    </div>

    <div class="step-content">
      <q-card class="wizard-card filter-builder-card">
        <q-card-section class="card-header">
          <div class="card-title">
            <q-icon name="filter_list" class="q-mr-sm" />
            Filter Rule Builder
          </div>
          <p class="card-description">
            Create filter conditions to determine when parsing rules apply.
          </p>
        </q-card-section>

        <q-card-section>
          <FilterRuleBuilder
            :filter-operator.sync="filterOperator"
            :filter-conditions.sync="filterConditions"
            :fields="fieldOptions"
            @filter-changed="handleFilterChanged"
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
        label="Continue to Field Mapping"
        @click="proceedToNext"
        class="wizard-btn wizard-btn--primary"
      />
    </div>
  </div>
</template>

<script>
import FilterRuleBuilder from '../components/FilterRuleBuilder.vue'

export default {
  name: 'Step4_FilterConfig',

  components: {
    FilterRuleBuilder
  },

  data () {
    return {
      filterOperator: 'AND',
      filterConditions: [
        { field: '@.@metadata.beat', operator: '==', value: 'eventhubbeat' },
        { field: '@.response.category', operator: '==', value: 'FrontDoorAccessLog' }
      ],
      fieldOptions: [
        { label: '@.@metadata.beat', value: '@.@metadata.beat' },
        { label: '@.response.category', value: '@.response.category' },
        { label: '@.message', value: '@.message' },
        { label: '@.level', value: '@.level' },
        { label: '@.source', value: '@.source' },
        { label: '@.type', value: '@.type' }
      ],
      generatedExpression: ''
    }
  },

  methods: {
    proceedToNext () {
      // Store filter configuration in Vuex store if needed
      // this.$store.commit('wizard/UPDATE_FILTER_CONFIG', {
      //   operator: this.filterOperator,
      //   conditions: this.filterConditions,
      //   expression: this.generatedExpression
      // });

      this.$emit('step-valid')
      this.$emit('next-step')
    },

    handleFilterChanged (filterData) {
      // Update local state if needed
      this.generatedExpression = filterData.expression

      // You could also update Vuex store here
      // this.$store.commit('wizard/UPDATE_FILTER_CONFIG', filterData);
    }
  }
}
</script>

<style lang="scss" scoped>
.step-filter-config {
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

/* Card Header Styles */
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
</style>

// JSON Policy Builder Wizard - Vuex Store Module
// Manages state for the wizard steps, form data, and navigation

const STORAGE_KEY = 'json-policy-wizard-state'

// Step definitions with metadata
const WIZARD_STEPS = [
  {
    id: 'introduction',
    title: 'Introduction',
    description: 'Project setup and mode selection',
    icon: 'play_circle_outline',
    order: 0,
    required: true
  },
  {
    id: 'dataupload',
    title: 'Sample Data',
    description: 'Upload or input sample JSON data',
    icon: 'cloud_upload',
    order: 1,
    required: true
  },
  {
    id: 'schemaconfig',
    title: 'Schema Rules',
    description: 'Configure JSON parsing rules',
    icon: 'schema',
    order: 2,
    required: false
  },
  {
    id: 'filterconfig',
    title: 'Filter Rules',
    description: 'Define data filtering conditions',
    icon: 'filter_alt',
    order: 3,
    required: false
  },
  {
    id: 'mapping',
    title: 'Field Mapping',
    description: 'Map fields to LogRhythm schema',
    icon: 'account_tree',
    order: 4,
    required: true
  },
  {
    id: 'review',
    title: 'Review & Export',
    description: 'Review policy and export',
    icon: 'preview',
    order: 5,
    required: true
  }
]

// Initial state factory
const getInitialState = () => ({
  // Navigation state
  currentStep: 0,
  completedSteps: [],
  stepValidation: {},
  canNavigateToStep: {},

  // Step status tracking
  steps: WIZARD_STEPS.map(step => ({
    ...step,
    status: 'pending', // pending, in_progress, completed, error
    isValid: false,
    validationErrors: []
  })),

  // Project configuration (Step 1)
  projectConfig: {
    name: '',
    description: '',
    mode: 'create', // create, update
    existingPolicy: null,
    createdBy: '',
    createdAt: null,
    lastModified: null
  },

  // Sample data (Step 2)
  sampleData: {
    inputMethod: 'manual', // manual, file, multiple
    rawData: '',
    parsedData: null,
    validationResult: {
      isValid: false,
      errors: [],
      warnings: []
    },
    dataStructure: null, // Analyzed structure for UI display
    dataStats: {
      recordCount: 0,
      fieldCount: 0,
      nestedLevels: 0
    }
  },

  // Schema rules (Step 3)
  schemaRules: {
    convertToJson: [], // Fields to parse as JSON
    fanout: [], // Array fields for fanout processing
    detectedStringifiedJson: [], // Auto-detected stringified JSON fields
    manualSelections: [], // User manual selections
    processedSample: null, // Sample of data after processing
    appliedRules: 0 // Count of applied rules
  },

  // Filter rules (Step 4)
  filterRules: {
    conditions: [], // Filter conditions
    operator: 'AND', // AND, OR
    expression: '', // Generated filter expression
    testResults: null, // Results of testing filter against sample data
    savedFilters: [], // User-saved filter configurations
    activeFilterSet: null // Currently active saved filter set
  },

  // Field mapping (Step 5)
  fieldMappings: {
    mappings: [], // Individual field mappings
    unmappedFields: [], // Fields without mappings
    validationIssues: [], // Mapping validation issues
    previewResults: null, // Preview of mapping results
    suggestedMappings: [], // Auto-suggested mappings based on field names
    transformationTemplates: [], // User-saved transformation templates
    mappingHistory: [] // History of mappings for undo/redo
  },

  // Generated policy (Step 6)
  generatedPolicy: {
    policy: null, // Complete SMA policy object
    policyJson: '', // JSON string representation
    exportOptions: {
      format: 'json', // json, yaml
      includeComments: true,
      minify: false,
      includeMetadata: true
    },
    validationResult: null, // Validation results
    exportHistory: [] // History of exported policies
  },

  // UI state
  ui: {
    isLoading: false,
    loadingMessage: '',
    showHelp: false,
    helpContext: '',
    sidebarCollapsed: false,
    autoSave: true,
    lastSaved: null,
    darkMode: false, // Synced with theme service
    viewMode: 'standard', // standard, compact, detailed
    expandedSections: {} // Tracks expanded/collapsed sections by ID
  },

  // Error handling
  errors: {
    global: [],
    byStep: {},
    recovery: null // Recovery suggestions
  }
})

// State
const state = getInitialState()

// Getters
const getters = {
  // Navigation getters
  getCurrentStep: (state) => state.steps[state.currentStep],
  getStepById: (state) => (stepId) => state.steps.find(step => step.id === stepId),
  getStepByIndex: (state) => (index) => state.steps[index],
  getStepIndex: (state) => (stepId) => state.steps.findIndex(step => step.id === stepId),
  getProgressPercentage: (state) => {
    const completedCount = state.completedSteps.length
    const totalCount = state.steps.length
    return totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  },

  // Step status getters
  isStepCompleted: (state) => (stepIndex) => state.completedSteps.includes(stepIndex),
  isStepValid: (state) => (stepIndex) => state.steps[stepIndex]?.isValid || false,
  canNavigateToStep: (state) => (targetIndex) => {
    // Can navigate to current step, previous steps, or next step if current is complete
    return targetIndex <= state.currentStep ||
           (targetIndex === state.currentStep + 1 && state.steps[state.currentStep]?.isValid)
  },
  requiredStepsCompleted: (state) => {
    const requiredSteps = state.steps
      .filter(step => step.required)
      .map(step => state.steps.findIndex(s => s.id === step.id))

    return requiredSteps.every(index => state.completedSteps.includes(index))
  },

  // Data getters
  hasValidSampleData: (state) => state.sampleData.validationResult.isValid,
  getParsedDataStructure: (state) => state.sampleData.dataStructure,
  getDataStats: (state) => state.sampleData.dataStats,
  getFieldPaths: (state) => {
    if (!state.sampleData.dataStructure) return []
    return extractFieldPaths(state.sampleData.dataStructure)
  },

  // Schema rule getters
  getConvertToJsonFields: (state) => state.schemaRules.convertToJson,
  getFanoutFields: (state) => state.schemaRules.fanout,
  getDetectedJsonFields: (state) => state.schemaRules.detectedStringifiedJson,
  hasSchemaRules: (state) =>
    state.schemaRules.convertToJson.length > 0 ||
    state.schemaRules.fanout.length > 0,

  // Filter getters
  getFilterConditions: (state) => state.filterRules.conditions,
  getFilterOperator: (state) => state.filterRules.operator,
  getFilterExpression: (state) => state.filterRules.expression,
  getFilterTestResults: (state) => state.filterRules.testResults,
  getSavedFilters: (state) => state.filterRules.savedFilters,
  hasActiveFilter: (state) => state.filterRules.conditions.length > 0,

  // Field mapping getters
  getFieldMappings: (state) => state.fieldMappings.mappings,
  getFieldMappingCount: (state) => state.fieldMappings.mappings.length,
  getUnmappedFieldCount: (state) => state.fieldMappings.unmappedFields.length,
  getUnmappedFields: (state) => state.fieldMappings.unmappedFields,
  getMappingSuggestions: (state) => state.fieldMappings.suggestedMappings,
  getMappingValidationIssues: (state) => state.fieldMappings.validationIssues,
  getMappingsBySourceField: (state) => (sourceField) => {
    return state.fieldMappings.mappings.filter(m => m.sourceField === sourceField)
  },
  getMappingsByDestinationField: (state) => (destinationField) => {
    return state.fieldMappings.mappings.filter(m => m.destinationField === destinationField)
  },

  // Policy generation getters
  getGeneratedPolicy: (state) => state.generatedPolicy.policy,
  getPolicyJson: (state) => state.generatedPolicy.policyJson,
  getExportOptions: (state) => state.generatedPolicy.exportOptions,
  isReadyForExport: (state) => {
    // Less strict check to allow export button to be enabled more easily
    return (state.projectConfig.name || 'Unnamed Policy') &&
           (state.sampleData.validationResult && state.sampleData.validationResult.isValid) &&
           (state.fieldMappings.mappings && state.fieldMappings.mappings.length > 0)
  },
  getGeneratedPolicySize: (state) => {
    return state.generatedPolicy.policyJson
      ? new Blob([state.generatedPolicy.policyJson]).size
      : 0
  },
  getPolicyValidationResult: (state) => state.generatedPolicy.validationResult,

  // Error getters
  getStepErrors: (state) => (stepIndex) => {
    const step = state.steps[stepIndex]
    return step ? step.validationErrors : []
  },
  hasGlobalErrors: (state) => state.errors.global.length > 0,
  getRecoveryOptions: (state) => state.errors.recovery
}

// Mutations
const mutations = {
  // Navigation mutations
  SET_CURRENT_STEP (state, stepIndex) {
    if (stepIndex >= 0 && stepIndex < state.steps.length) {
      state.currentStep = stepIndex
      // Ensure the step exists before setting its status
      if (state.steps[stepIndex]) {
        state.steps[stepIndex].status = 'in_progress'
      }
    }
  },

  COMPLETE_STEP (state, stepIndex) {
    if (stepIndex >= 0 && stepIndex < state.steps.length) {
      if (!state.completedSteps.includes(stepIndex)) {
        state.completedSteps.push(stepIndex)
      }

      // Ensure the step exists before setting its properties
      if (state.steps[stepIndex]) {
        state.steps[stepIndex].status = 'completed'
        state.steps[stepIndex].isValid = true
        state.steps[stepIndex].validationErrors = []
      }
    }
  },

  MARK_STEP_ERROR (state, { stepIndex, errors = [] }) {
    if (stepIndex >= 0 && stepIndex < state.steps.length) {
      // Ensure the step exists before setting its properties
      if (state.steps[stepIndex]) {
        state.steps[stepIndex].status = 'error'
        state.steps[stepIndex].isValid = false
        state.steps[stepIndex].validationErrors = Array.isArray(errors) ? errors : [errors]
      }
    }
  },

  RESET_STEP_STATUS (state, stepIndex) {
    if (stepIndex >= 0 && stepIndex < state.steps.length) {
      // Ensure the step exists before setting its properties
      if (state.steps[stepIndex]) {
        state.steps[stepIndex].status = 'pending'
        state.steps[stepIndex].isValid = false
        state.steps[stepIndex].validationErrors = []
      }

      // Remove from completed steps
      const completedIndex = state.completedSteps.indexOf(stepIndex)
      if (completedIndex > -1) {
        state.completedSteps.splice(completedIndex, 1)
      }
    }
  },

  // Project config mutations
  UPDATE_PROJECT_CONFIG (state, config) {
    state.projectConfig = { ...state.projectConfig, ...config }
    state.projectConfig.lastModified = new Date().toISOString()
  },

  // Sample data mutations
  SET_SAMPLE_DATA (state, data) {
    state.sampleData = { ...state.sampleData, ...data }
  },

  SET_PARSED_DATA (state, { parsedData, dataStructure, dataStats }) {
    state.sampleData.parsedData = parsedData
    state.sampleData.dataStructure = dataStructure
    state.sampleData.dataStats = dataStats || state.sampleData.dataStats
  },

  UPDATE_DATA_VALIDATION (state, validationResult) {
    state.sampleData.validationResult = validationResult
  },

  // Schema rules mutations
  UPDATE_SCHEMA_RULES (state, rules) {
    state.schemaRules = { ...state.schemaRules, ...rules }
  },

  ADD_CONVERT_TO_JSON_FIELD (state, fieldPath) {
    if (!state.schemaRules.convertToJson.includes(fieldPath)) {
      state.schemaRules.convertToJson.push(fieldPath)
    }
  },

  REMOVE_CONVERT_TO_JSON_FIELD (state, fieldPath) {
    const index = state.schemaRules.convertToJson.indexOf(fieldPath)
    if (index > -1) {
      state.schemaRules.convertToJson.splice(index, 1)
    }
  },

  ADD_FANOUT_FIELD (state, fieldPath) {
    if (!state.schemaRules.fanout.includes(fieldPath)) {
      state.schemaRules.fanout.push(fieldPath)
    }
  },

  REMOVE_FANOUT_FIELD (state, fieldPath) {
    const index = state.schemaRules.fanout.indexOf(fieldPath)
    if (index > -1) {
      state.schemaRules.fanout.splice(index, 1)
    }
  },

  SET_PROCESSED_SAMPLE (state, processedSample) {
    state.schemaRules.processedSample = processedSample
    state.schemaRules.appliedRules =
      state.schemaRules.convertToJson.length +
      state.schemaRules.fanout.length
  },

  // Filter rules mutations
  UPDATE_FILTER_RULES (state, rules) {
    state.filterRules = { ...state.filterRules, ...rules }
  },

  ADD_FILTER_CONDITION (state, condition) {
    state.filterRules.conditions.push(condition)
  },

  UPDATE_FILTER_CONDITION (state, { index, condition }) {
    if (index >= 0 && index < state.filterRules.conditions.length) {
      state.filterRules.conditions[index] = condition
    }
  },

  REMOVE_FILTER_CONDITION (state, index) {
    if (index >= 0 && index < state.filterRules.conditions.length) {
      state.filterRules.conditions.splice(index, 1)
    }
  },

  SET_FILTER_OPERATOR (state, operator) {
    state.filterRules.operator = operator
  },

  ADD_SAVED_FILTER (state, filter) {
    state.filterRules.savedFilters.push(filter)
  },

  REMOVE_SAVED_FILTER (state, index) {
    if (index >= 0 && index < state.filterRules.savedFilters.length) {
      state.filterRules.savedFilters.splice(index, 1)
    }
  },

  SET_ACTIVE_FILTER_SET (state, filterSetId) {
    state.filterRules.activeFilterSet = filterSetId
  },

  // Field mapping mutations
  UPDATE_FIELD_MAPPINGS (state, mappings) {
    state.fieldMappings = { ...state.fieldMappings, ...mappings }
  },

  ADD_FIELD_MAPPING (state, mapping) {
    // Save current state for undo
    const currentMappings = [...state.fieldMappings.mappings]
    state.fieldMappings.mappingHistory.push(currentMappings)

    // Add the new mapping
    state.fieldMappings.mappings.push(mapping)

    // Update unmapped fields list
    const index = state.fieldMappings.unmappedFields.indexOf(mapping.sourceField)
    if (index > -1) {
      state.fieldMappings.unmappedFields.splice(index, 1)
    }
  },

  UPDATE_FIELD_MAPPING (state, { index, mapping }) {
    if (index >= 0 && index < state.fieldMappings.mappings.length) {
      // Save current state for undo
      const currentMappings = [...state.fieldMappings.mappings]
      state.fieldMappings.mappingHistory.push(currentMappings)

      // Update the mapping
      state.fieldMappings.mappings[index] = mapping
    }
  },

  REMOVE_FIELD_MAPPING (state, index) {
    if (index >= 0 && index < state.fieldMappings.mappings.length) {
      // Save current state for undo
      const currentMappings = [...state.fieldMappings.mappings]
      state.fieldMappings.mappingHistory.push(currentMappings)

      // Get the source field from the mapping being removed
      const sourceField = state.fieldMappings.mappings[index].sourceField

      // Remove the mapping
      state.fieldMappings.mappings.splice(index, 1)

      // Add the field back to unmapped fields if not mapped elsewhere
      if (!state.fieldMappings.mappings.some(m => m.sourceField === sourceField)) {
        state.fieldMappings.unmappedFields.push(sourceField)
      }
    }
  },

  SET_UNMAPPED_FIELDS (state, fields) {
    state.fieldMappings.unmappedFields = fields
  },

  SET_SUGGESTED_MAPPINGS (state, suggestions) {
    state.fieldMappings.suggestedMappings = suggestions
  },

  ADD_TRANSFORMATION_TEMPLATE (state, template) {
    state.fieldMappings.transformationTemplates.push(template)
  },

  REMOVE_TRANSFORMATION_TEMPLATE (state, index) {
    if (index >= 0 && index < state.fieldMappings.transformationTemplates.length) {
      state.fieldMappings.transformationTemplates.splice(index, 1)
    }
  },

  UNDO_MAPPING_CHANGE (state) {
    if (state.fieldMappings.mappingHistory.length > 0) {
      // Get the last mapping state
      const previousMappings = state.fieldMappings.mappingHistory.pop()

      // Restore unmapped fields based on the new mappings
      if (previousMappings && state.sampleData.dataStructure) {
        const allFields = extractFieldPaths(state.sampleData.dataStructure)
        const mappedFields = previousMappings.map(m => m.sourceField)
        state.fieldMappings.unmappedFields = allFields.filter(f => !mappedFields.includes(f))
      }

      // Restore the previous mappings
      state.fieldMappings.mappings = previousMappings || []
    }
  },

  // Generated policy mutations
  SET_GENERATED_POLICY (state, { policy, policyJson }) {
    state.generatedPolicy.policy = policy
    state.generatedPolicy.policyJson = policyJson
  },

  UPDATE_EXPORT_OPTIONS (state, options) {
    state.generatedPolicy.exportOptions = { ...state.generatedPolicy.exportOptions, ...options }
  },

  SET_POLICY_VALIDATION_RESULT (state, validationResult) {
    state.generatedPolicy.validationResult = validationResult
  },

  ADD_EXPORT_HISTORY (state, exportEntry) {
    state.generatedPolicy.exportHistory.unshift({
      ...exportEntry,
      timestamp: new Date().toISOString()
    })

    // Limit history size
    if (state.generatedPolicy.exportHistory.length > 10) {
      state.generatedPolicy.exportHistory.pop()
    }
  },

  // UI state mutations
  SET_LOADING (state, { isLoading, message = '' }) {
    state.ui.isLoading = isLoading
    state.ui.loadingMessage = message
  },

  TOGGLE_HELP (state, { show = null, context = '' } = {}) {
    state.ui.showHelp = show !== null ? show : !state.ui.showHelp
    if (context) state.ui.helpContext = context
  },

  TOGGLE_SIDEBAR (state) {
    state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed
  },

  UPDATE_LAST_SAVED (state) {
    state.ui.lastSaved = new Date().toISOString()
  },

  UPDATE_UI_STATE (state, uiState) {
    state.ui = { ...state.ui, ...uiState }
  },

  SET_VIEW_MODE (state, mode) {
    state.ui.viewMode = mode
  },

  TOGGLE_SECTION (state, sectionId) {
    state.ui.expandedSections = {
      ...state.ui.expandedSections,
      [sectionId]: !state.ui.expandedSections[sectionId]
    }
  },

  // Error handling mutations
  ADD_GLOBAL_ERROR (state, error) {
    state.errors.global.push({
      id: Date.now(),
      message: error.message || error,
      type: error.type || 'error',
      timestamp: new Date().toISOString(),
      recoverable: error.recoverable !== false
    })
  },

  CLEAR_GLOBAL_ERRORS (state) {
    state.errors.global = []
  },

  CLEAR_GLOBAL_ERROR (state, errorId) {
    state.errors.global = state.errors.global.filter(error => error.id !== errorId)
  },

  SET_RECOVERY_OPTIONS (state, recovery) {
    state.errors.recovery = recovery
  },

  ADD_STEP_ERROR (state, { stepIndex, error }) {
    if (!state.errors.byStep[stepIndex]) {
      state.errors.byStep[stepIndex] = []
    }

    state.errors.byStep[stepIndex].push({
      id: Date.now(),
      message: error.message || error,
      type: error.type || 'error',
      timestamp: new Date().toISOString()
    })
  },

  CLEAR_STEP_ERRORS (state, stepIndex) {
    state.errors.byStep[stepIndex] = []
  },

  // State management
  RESET_WIZARD (state) {
    Object.assign(state, getInitialState())
  },

  RESTORE_STATE (state, savedState) {
    Object.assign(state, savedState)
  }
}

// Actions
const actions = {
  // Navigation actions
  async navigateToStep ({ commit, getters, state }, stepIndex) {
    try {
      // Validate navigation is allowed
      if (!getters.canNavigateToStep(stepIndex)) {
        throw new Error(`Cannot navigate to step ${stepIndex}`)
      }

      // Mark previous step status
      if (state.currentStep !== stepIndex && getters.isStepValid(state.currentStep)) {
        commit('COMPLETE_STEP', state.currentStep)
      }

      commit('SET_CURRENT_STEP', stepIndex)

      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  async nextStep ({ dispatch, state }) {
    const nextIndex = state.currentStep + 1
    if (nextIndex < state.steps.length) {
      return await dispatch('navigateToStep', nextIndex)
    }
    return false
  },

  async previousStep ({ dispatch, state }) {
    const prevIndex = state.currentStep - 1
    if (prevIndex >= 0) {
      return await dispatch('navigateToStep', prevIndex)
    }
    return false
  },

  // Step validation actions
  async validateCurrentStep ({ commit, state, getters }) {
    const currentStep = getters.getCurrentStep
    let isValid = true
    let errors = []

    try {
      switch (currentStep.id) {
        case 'introduction':
          isValid = Boolean(state.projectConfig.name && state.projectConfig.description)
          if (!isValid) errors.push('Project name and description are required')
          break

        case 'dataupload':
          isValid = state.sampleData.validationResult.isValid
          if (!isValid) errors = state.sampleData.validationResult.errors
          break

        case 'schemaconfig':
          // Schema config is optional, so it's valid by default
          isValid = true
          break

        case 'filterconfig':
          // Filter config is optional, so it's valid by default
          isValid = true
          break

        case 'mapping':
          isValid = state.fieldMappings.mappings.length > 0
          if (!isValid) errors.push('At least one field mapping is required')
          break

        case 'review':
          isValid = getters.isReadyForExport
          if (!isValid) errors.push('Required information is missing to generate the policy')
          break
      }

      if (isValid) {
        commit('COMPLETE_STEP', state.currentStep)
      } else {
        commit('MARK_STEP_ERROR', { stepIndex: state.currentStep, errors })
      }

      return { isValid, errors }
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return { isValid: false, errors: [error.message] }
    }
  },

  // Project config actions
  async updateProjectConfig ({ commit }, config) {
    commit('UPDATE_PROJECT_CONFIG', config)

    // If existing policy is selected, load its data
    if (config.mode === 'update' && config.existingPolicy) {
      try {
        // In a real implementation, this would load the existing policy
        // and populate the wizard state with its data

        commit('UPDATE_PROJECT_CONFIG', {
          name: config.existingPolicy.name || config.name,
          description: config.existingPolicy.description || config.description
        })

        return true
      } catch (error) {
        commit('ADD_GLOBAL_ERROR', {
          message: `Failed to load existing policy: ${error.message}`,
          type: 'error'
        })
        return false
      }
    }

    return true
  },

  // Data processing actions
  async processSampleData ({ commit, state }, { rawData, inputMethod = 'manual' }) {
    commit('SET_LOADING', { isLoading: true, message: 'Processing sample data...' })

    try {
      let parsedData
      let dataStructure
      const validationResult = { isValid: false, errors: [], warnings: [] }
      const dataStats = { recordCount: 0, fieldCount: 0, nestedLevels: 0 }

      // Parse JSON data
      try {
        if (inputMethod === 'multiple') {
          // Handle multiple JSON objects (one per line)
          const lines = rawData.trim().split('\n').filter(line => line.trim())

          // Process each line as a JSON object
          parsedData = []
          const invalidLines = []

          for (let i = 0; i < lines.length; i++) {
            try {
              if (lines[i].trim()) {
                parsedData.push(JSON.parse(lines[i].trim()))
              }
            } catch (parseError) {
              invalidLines.push({
                line: i + 1,
                content: lines[i].trim(),
                error: parseError.message
              })
            }
          }

          dataStats.recordCount = parsedData.length

          // Handle validation messages
          if (parsedData.length === 0) {
            validationResult.errors.push('No valid JSON objects found in input')
          } else if (invalidLines.length > 0) {
            // Add warning about invalid lines
            validationResult.warnings.push(
              `${invalidLines.length} invalid JSON line(s) were skipped. Valid objects: ${parsedData.length}`
            )
          }
        } else {
          // Handle single JSON object or array
          try {
            parsedData = JSON.parse(rawData)

            // Special case: if we have an array of objects and it's not in multiple mode,
            // check if it should be treated as multiple JSON logs
            if (Array.isArray(parsedData) && parsedData.length > 1 &&
                parsedData.every(item => typeof item === 'object' && item !== null)) {
              // It's an array of objects - we can process these as multiple logs
              dataStats.recordCount = parsedData.length

              // If array is large, suggest using multiple logs format
              if (parsedData.length > 3) {
                validationResult.warnings.push(
                  `Detected array with ${parsedData.length} objects. Consider using 'Multiple Logs' mode for better processing.`
                )
              }
            } else {
              // Regular JSON object or small array
              dataStats.recordCount = Array.isArray(parsedData) ? parsedData.length : 1
            }
          } catch (parseError) {
            validationResult.errors.push(`Invalid JSON: ${parseError.message}`)
          }
        }

        // Check if parsing was successful
        if (!validationResult.errors.length) {
          validationResult.isValid = true

          // Analyze data structure
          dataStructure = analyzeDataStructure(parsedData)
          dataStats.fieldCount = countFields(dataStructure)
          dataStats.nestedLevels = getMaxNestingLevel(dataStructure)

          // Auto-detect stringified JSON fields
          const detectedFields = findStringifiedJsonFields(parsedData)
          if (detectedFields.length > 0) {
            commit('UPDATE_SCHEMA_RULES', { detectedStringifiedJson: detectedFields })
            validationResult.warnings.push(`Detected ${detectedFields.length} potential JSON string field(s) that might need conversion`)
          }
        }
      } catch (parseError) {
        validationResult.errors.push(`Invalid JSON: ${parseError.message}`)
      }

      // Update state
      commit('SET_SAMPLE_DATA', { rawData, inputMethod })
      if (validationResult.isValid) {
        commit('SET_PARSED_DATA', { parsedData, dataStructure, dataStats })

        // Extract field paths and set as unmapped fields
        const fieldPaths = extractFieldPaths(dataStructure)
        commit('SET_UNMAPPED_FIELDS', fieldPaths)

        // Generate mapping suggestions
        const suggestions = generateMappingSuggestions(fieldPaths)
        commit('SET_SUGGESTED_MAPPINGS', suggestions)
      }
      commit('UPDATE_DATA_VALIDATION', validationResult)

      return validationResult
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return { isValid: false, errors: [error.message], warnings: [] }
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Tests a filter against sample data
   */
  async testFilterRules ({ commit, state }) {
    if (!state.sampleData.parsedData) {
      return { matched: 0, total: 0, results: [] }
    }

    commit('SET_LOADING', { isLoading: true, message: 'Testing filter rules...' })

    try {
      const { conditions, operator } = state.filterRules
      const sampleData = Array.isArray(state.sampleData.parsedData)
        ? state.sampleData.parsedData
        : [state.sampleData.parsedData]

      const results = sampleData.map((record, index) => {
        // Apply each condition to the record
        const conditionResults = conditions.map(condition => {
          return {
            condition,
            passed: testFilterCondition(condition, record)
          }
        })

        // Determine if record passes all conditions based on operator
        const passed = operator === 'AND'
          ? conditionResults.every(r => r.passed)
          : conditionResults.some(r => r.passed)

        return {
          index,
          passed,
          conditionResults
        }
      })

      const testResults = {
        matched: results.filter(r => r.passed).length,
        total: results.length,
        results
      }

      // Update filter expression based on conditions
      const filterExpression = buildFilterExpression(conditions, operator)

      // Update state
      commit('UPDATE_FILTER_RULES', {
        testResults,
        expression: filterExpression
      })

      return testResults
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return { matched: 0, total: 0, results: [], error: error.message }
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Save current filter configuration
   */
  async saveFilterSet ({ commit, state }, { name, description }) {
    try {
      const newFilter = {
        id: Date.now().toString(),
        name: name || `Filter Set ${state.filterRules.savedFilters.length + 1}`,
        description: description || '',
        conditions: [...state.filterRules.conditions],
        operator: state.filterRules.operator,
        expression: state.filterRules.expression,
        createdAt: new Date().toISOString()
      }

      commit('ADD_SAVED_FILTER', newFilter)
      commit('SET_ACTIVE_FILTER_SET', newFilter.id)

      return newFilter
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return null
    }
  },

  /**
   * Load a saved filter set
   */
  async loadFilterSet ({ commit, state }, filterId) {
    try {
      const filterSet = state.filterRules.savedFilters.find(f => f.id === filterId)
      if (!filterSet) {
        throw new Error('Filter set not found')
      }

      commit('UPDATE_FILTER_RULES', {
        conditions: [...filterSet.conditions],
        operator: filterSet.operator,
        expression: filterSet.expression
      })

      commit('SET_ACTIVE_FILTER_SET', filterId)

      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  /**
   * Analyzes data for schema rule suggestions
   */
  async analyzeDataForSchemaRules ({ commit, state }) {
    if (!state.sampleData.parsedData) {
      return { convertToJson: [], fanout: [] }
    }

    commit('SET_LOADING', { isLoading: true, message: 'Analyzing data structure...' })

    try {
      const data = state.sampleData.parsedData

      // Find potential JSON string fields to convert
      const jsonFields = findStringifiedJsonFields(data)

      // Find potential array fields for fanout
      const arrayFields = findArrayFields(data)

      const suggestions = {
        convertToJson: jsonFields,
        fanout: arrayFields
      }

      return suggestions
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return { convertToJson: [], fanout: [] }
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Applies schema rules to sample data for preview
   */
  async applySchemaRulesToSample ({ commit, state }) {
    if (!state.sampleData.parsedData) {
      return null
    }

    commit('SET_LOADING', { isLoading: true, message: 'Applying schema rules...' })

    try {
      const { convertToJson } = state.schemaRules
      let processedData = JSON.parse(JSON.stringify(state.sampleData.parsedData))

      // Apply convertToJson rules
      if (convertToJson && convertToJson.length > 0) {
        processedData = applyConvertToJsonRules(processedData, convertToJson)
      }

      // Apply fanout rules
      // In a real implementation, this would create multiple records from array fields
      // For preview purposes, we just return the processed data

      commit('SET_PROCESSED_SAMPLE', processedData)

      return processedData
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return null
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Adds a field mapping
   */
  async addFieldMapping ({ commit, state }, mapping) {
    try {
      commit('ADD_FIELD_MAPPING', mapping)
      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  /**
   * Updates an existing field mapping
   */
  async updateFieldMapping ({ commit }, { index, mapping }) {
    try {
      commit('UPDATE_FIELD_MAPPING', { index, mapping })
      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  /**
   * Removes a field mapping
   */
  async removeFieldMapping ({ commit }, index) {
    try {
      commit('REMOVE_FIELD_MAPPING', index)
      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  /**
   * Undo last mapping change
   */
  async undoMappingChange ({ commit }) {
    try {
      commit('UNDO_MAPPING_CHANGE')
      return true
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return false
    }
  },

  /**
   * Previews how field mappings would transform the data
   */
  async previewFieldMappings ({ commit, state }) {
    if (!state.sampleData.parsedData || !state.fieldMappings.mappings.length) {
      return null
    }

    commit('SET_LOADING', { isLoading: true, message: 'Generating mapping preview...' })

    try {
      // Get a sample record from the data
      const sampleRecord = Array.isArray(state.sampleData.parsedData)
        ? state.sampleData.parsedData[0]
        : state.sampleData.parsedData

      if (!sampleRecord) return null

      // Apply each mapping to the sample record
      const mappedRecord = {}
      const mappingResults = []

      for (const mapping of state.fieldMappings.mappings) {
        try {
          const sourceValue = getFieldValueByPath(sampleRecord, mapping.sourceField)
          const transformedValue = applyTransformation(sourceValue, mapping)

          // Store the result
          mappedRecord[mapping.destinationField] = transformedValue
          mappingResults.push({
            sourceField: mapping.sourceField,
            destinationField: mapping.destinationField,
            sourceValue,
            transformedValue,
            success: true
          })
        } catch (error) {
          mappingResults.push({
            sourceField: mapping.sourceField,
            destinationField: mapping.destinationField,
            error: error.message,
            success: false
          })
        }
      }

      const previewResults = {
        mappedRecord,
        mappingResults
      }

      // Update state
      commit('UPDATE_FIELD_MAPPINGS', { previewResults })

      return previewResults
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return null
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Applies mappings to all sample data
   */
  async applyMappingsToAllData ({ commit, state }) {
    if (!state.sampleData.parsedData || !state.fieldMappings.mappings.length) {
      return []
    }

    commit('SET_LOADING', { isLoading: true, message: 'Applying mappings to all data...' })

    try {
      const records = Array.isArray(state.sampleData.parsedData)
        ? state.sampleData.parsedData
        : [state.sampleData.parsedData]

      const transformedRecords = records.map(record => {
        const result = {}

        // Apply each mapping to the record
        state.fieldMappings.mappings.forEach(mapping => {
          try {
            const sourceValue = getFieldValueByPath(record, mapping.sourceField)
            result[mapping.destinationField] = applyTransformation(sourceValue, mapping)
          } catch (error) {
            console.warn(`Error applying mapping for ${mapping.sourceField}:`, error)
          }
        })

        return result
      })

      return transformedRecords
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return []
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  },

  /**
   * Save current mapping as a template
   */
  async saveTransformationTemplate ({ commit, state }, { name, description, mapping }) {
    try {
      const template = {
        id: Date.now().toString(),
        name: name || `Template ${state.fieldMappings.transformationTemplates.length + 1}`,
        description: description || '',
        mapping: { ...mapping },
        createdAt: new Date().toISOString()
      }

      commit('ADD_TRANSFORMATION_TEMPLATE', template)
      return template
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      return null
    }
  },

  // State persistence actions
  async saveState ({ state, commit }) {
    try {
      const stateToSave = {
        ...state,
        ui: {
          ...state.ui,
          lastSaved: new Date().toISOString()
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave))
      commit('UPDATE_LAST_SAVED')
      return true
    } catch (error) {
      console.error('Failed to save wizard state:', error)
      commit('ADD_GLOBAL_ERROR', {
        message: 'Failed to save wizard progress',
        type: 'warning',
        recoverable: true
      })
      return false
    }
  },

  async loadState ({ commit }) {
    try {
      const savedState = localStorage.getItem(STORAGE_KEY)
      if (savedState) {
        const parsedState = JSON.parse(savedState)

        // Make sure schemaRules are properly preserved
        if (parsedState.schemaRules) {
          // Ensure all array fields are initialized properly to avoid undefined issues
          parsedState.schemaRules.convertToJson = Array.isArray(parsedState.schemaRules.convertToJson)
            ? parsedState.schemaRules.convertToJson
            : []

          parsedState.schemaRules.fanout = Array.isArray(parsedState.schemaRules.fanout)
            ? parsedState.schemaRules.fanout
            : []

          parsedState.schemaRules.detectedStringifiedJson = Array.isArray(parsedState.schemaRules.detectedStringifiedJson)
            ? parsedState.schemaRules.detectedStringifiedJson
            : []

          parsedState.schemaRules.manualSelections = Array.isArray(parsedState.schemaRules.manualSelections)
            ? parsedState.schemaRules.manualSelections
            : []
        }

        // Ensure field mappings are properly initialized
        if (parsedState.fieldMappings) {
          parsedState.fieldMappings.mappings = Array.isArray(parsedState.fieldMappings.mappings)
            ? parsedState.fieldMappings.mappings
            : []

          parsedState.fieldMappings.unmappedFields = Array.isArray(parsedState.fieldMappings.unmappedFields)
            ? parsedState.fieldMappings.unmappedFields
            : []
        }

        // Restore the state with validated data structures
        commit('RESTORE_STATE', parsedState)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to load wizard state:', error)
      commit('ADD_GLOBAL_ERROR', {
        message: 'Failed to load saved wizard progress. Starting fresh.',
        type: 'warning',
        recoverable: false
      })
      return false
    }
  },

  async clearState ({ commit }) {
    try {
      localStorage.removeItem(STORAGE_KEY)
      commit('RESET_WIZARD')
      return true
    } catch (error) {
      console.error('Failed to clear wizard state:', error)
      commit('ADD_GLOBAL_ERROR', {
        message: 'Failed to reset wizard state',
        type: 'error',
        recoverable: true
      })
      return false
    }
  },

  // Policy generation actions
  async generatePolicy ({ commit, state, dispatch }) {
    commit('SET_LOADING', { isLoading: true, message: 'Generating policy...' })

    try {
      // Generate timestamps
      const now = new Date().toISOString()

      // Create a structured policy object with all wizard data
      const policy = {
        name: state.projectConfig.name,
        description: state.projectConfig.description,
        metadata: {
          createdBy: state.projectConfig.createdBy || 'unknown',
          createdAt: state.projectConfig.createdAt || now,
          lastModified: now,
          version: '1.0.0'
        },
        filter: state.filterRules.expression || null,
        schemarule: {
          ConvertToJson: state.schemaRules.convertToJson.length ? state.schemaRules.convertToJson : null,
          fanout: {
            InputField: state.schemaRules.fanout.length ? state.schemaRules.fanout : null
          }
        },
        transforms: state.fieldMappings.mappings.map(mapping => {
          return {
            sourceField: mapping.sourceField,
            destinationField: mapping.destinationField,
            transformType: mapping.transformType || 'copy',
            transformOptions: mapping.transformOptions || null
          }
        })
      }

      // Generate policy in selected format
      let policyJson
      const { format, includeComments, minify } = state.generatedPolicy.exportOptions

      if (format === 'json') {
        policyJson = minify
          ? JSON.stringify(policy)
          : JSON.stringify(policy, null, 2)

        if (includeComments) {
          // Add comments to JSON - in practice this requires a special formatter
          // since JSON doesn't support comments natively
          policyJson = `// JSON Policy Generated by LogRhythm Wizard\n// Created: ${now}\n\n${policyJson}`
        }
      } else if (format === 'yaml') {
        // In a real implementation, we would use js-yaml or similar
        // For this prototype, we'll just use JSON
        policyJson = JSON.stringify(policy, null, 2)
        policyJson = `# YAML Policy Generated by LogRhythm Wizard\n# Created: ${now}\n\n${policyJson}`
      }

      // Validate the policy
      const validationResult = validatePolicy(policy)

      // Add to export history
      const exportEntry = {
        name: policy.name,
        format: format,
        size: new Blob([policyJson]).size,
        validationResult: validationResult
      }
      commit('ADD_EXPORT_HISTORY', exportEntry)

      // Update state
      commit('SET_GENERATED_POLICY', { policy, policyJson })
      commit('SET_POLICY_VALIDATION_RESULT', validationResult)

      return {
        policy,
        policyJson,
        validationResult
      }
    } catch (error) {
      commit('ADD_GLOBAL_ERROR', error)
      throw error
    } finally {
      commit('SET_LOADING', { isLoading: false })
    }
  }
}

// Helper functions

/**
 * Analyzes JSON data structure to create a tree representation for UI display
 * @param {object|array} data - The parsed JSON data to analyze
 * @returns {object} - Tree representation of the data structure
 */
function analyzeDataStructure (data) {
  // Handle null or undefined data
  if (data === null || data === undefined) {
    return { type: 'null', path: '', children: [] }
  }

  // Create root node
  const rootNode = { type: Array.isArray(data) ? 'array' : typeof data, children: [] }

  // Process the data structure recursively
  function processNode (node, currentData, path = '') {
    if (Array.isArray(currentData)) {
      node.type = 'array'
      node.count = currentData.length

      // Sample array items (up to 3) to determine structure
      const sampleSize = Math.min(3, currentData.length)
      const samples = currentData.slice(0, sampleSize)

      // Check if array has items
      if (samples.length > 0) {
        // Check if all items are of the same type
        const allSameType = samples.every(item => typeof item === typeof samples[0])
        node.uniform = allSameType

        // For array items, process multiple samples to provide a better representation
        // of the array content in the structure tree
        for (let i = 0; i < samples.length; i++) {
          const sample = samples[i]
          const samplePath = path ? `${path}[${i}]` : `[${i}]`

          // Create a node for this array item
          const sampleNode = {
            type: typeof sample,
            path: samplePath,
            isArrayItem: true,
            arrayIndex: i,
            children: []
          }

          // Process this sample item if it's an object
          if (typeof sample === 'object' && sample !== null) {
            processNode(sampleNode, sample, samplePath)
          } else {
            // For primitive types, add sample value
            sampleNode.sampleValue = sample
            // Detect if the field looks like stringified JSON
            if (typeof sample === 'string') {
              sampleNode.potentialJson = isLikelyJson(sample)
            }
          }

          node.children.push(sampleNode)
        }
      }
    } else if (typeof currentData === 'object' && currentData !== null) {
      node.type = 'object'

      // Process each property in the object
      for (const [key, value] of Object.entries(currentData)) {
        const childPath = path ? `${path}.${key}` : key
        const childNode = {
          key,
          type: Array.isArray(value) ? 'array' : typeof value,
          path: childPath,
          children: []
        }

        // For nested objects or arrays, process recursively
        if ((typeof value === 'object' || Array.isArray(value)) && value !== null) {
          processNode(childNode, value, childPath)
        }

        // Add value samples for primitive types
        if (typeof value !== 'object' || value === null) {
          childNode.sampleValue = value
          // Detect if the field looks like stringified JSON
          if (typeof value === 'string') {
            childNode.potentialJson = isLikelyJson(value)
          }
        }

        node.children.push(childNode)
      }
    }
  }

  // Start processing from the root
  processNode(rootNode, data)
  return rootNode
}

/**
 * Extracts all field paths from a data structure
 * @param {object} structure - Data structure from analyzeDataStructure
 * @returns {array} - Array of field paths
 */
function extractFieldPaths (structure) {
  const paths = []

  function traverse (node) {
    if (node.path) {
      paths.push(node.path)
    }

    if (node.children && Array.isArray(node.children)) {
      node.children.forEach(traverse)
    }
  }

  traverse(structure)
  return paths
}

/**
 * Generates suggested mappings based on field names
 * @param {array} fieldPaths - Array of field paths
 * @returns {array} - Array of mapping suggestions
 */
function generateMappingSuggestions (fieldPaths) {
  const commonMappings = {
    id: 'CommonEventId',
    user: 'Subject',
    'user.id': 'SubjectId',
    'user.name': 'SubjectName',
    username: 'SubjectName',
    user_id: 'SubjectId',
    source: 'Origin',
    'source.ip': 'OriginIPAddress',
    src: 'Origin',
    'src.ip': 'OriginIPAddress',
    src_ip: 'OriginIPAddress',
    destination: 'Target',
    'destination.ip': 'TargetIPAddress',
    dst: 'Target',
    'dst.ip': 'TargetIPAddress',
    dst_ip: 'TargetIPAddress',
    time: 'CommonEventTime',
    timestamp: 'CommonEventTime',
    event_time: 'CommonEventTime',
    message: 'Message',
    msg: 'Message',
    description: 'Message',
    action: 'Action',
    status: 'Status',
    type: 'EventType',
    event_type: 'EventType',
    category: 'EventCategory',
    event_category: 'EventCategory',
    severity: 'Severity',
    priority: 'Priority',
    level: 'Severity',
    host: 'SystemHost',
    host_name: 'SystemHost',
    hostname: 'SystemHost',
    application: 'ApplicationName',
    app: 'ApplicationName',
    app_name: 'ApplicationName',
    protocol: 'NetworkProtocol',
    port: 'NetworkPort',
    url: 'URL',
    method: 'HTTPMethod',
    command: 'Command',
    result: 'Result',
    error: 'Error',
    success: 'Success'
  }

  // Generate suggestions
  const suggestions = []

  fieldPaths.forEach(path => {
    // Clean up path for matching
    const cleanPath = path.replace(/\[\*\]/g, '').replace(/^\.|\.$/g, '')
    const pathParts = cleanPath.split('.')
    const lastPart = pathParts[pathParts.length - 1]

    // Check for exact matches
    if (commonMappings[cleanPath]) {
      suggestions.push({
        sourceField: path,
        destinationField: commonMappings[cleanPath],
        confidence: 'high',
        transformType: 'copy'
      })
    } else if (commonMappings[lastPart]) { // Check for last part matches (commonMappings[lastPart]) {
      suggestions.push({
        sourceField: path,
        destinationField: commonMappings[lastPart],
        confidence: 'medium',
        transformType: 'copy'
      })
    }
  })

  return suggestions
}

/**
 * Counts total number of fields in the data structure
 * @param {object} structure - Data structure tree from analyzeDataStructure
 * @returns {number} - Total field count
 */
function countFields (structure) {
  if (!structure) return 0

  // Count this node if it has a path (is an actual field)
  let count = structure.path ? 1 : 0

  // Add counts from all children
  if (structure.children && Array.isArray(structure.children)) {
    count += structure.children.reduce((total, child) => {
      return total + countFields(child)
    }, 0)
  }

  return count
}

/**
 * Calculates maximum nesting depth in the data structure
 * @param {object} structure - Data structure tree from analyzeDataStructure
 * @param {number} currentDepth - Current depth in recursion
 * @returns {number} - Maximum nesting level
 */
function getMaxNestingLevel (structure, currentDepth = 0) {
  if (!structure || !structure.children || !Array.isArray(structure.children) || structure.children.length === 0) {
    return currentDepth
  }

  // Get max depth from all children
  const childDepths = structure.children.map(child => {
    return getMaxNestingLevel(child, currentDepth + 1)
  })

  return Math.max(...childDepths)
}

/**
 * Checks if a string is likely to be JSON
 * @param {string} str - String to check
 * @returns {boolean} - True if the string is likely JSON
 */
function isLikelyJson (str) {
  if (typeof str !== 'string') return false

  // Quick initial checks
  str = str.trim()
  if (str === '') return false

  // Check for JSON-like patterns
  const jsonStart = str.startsWith('{') || str.startsWith('[')
  const jsonEnd = str.endsWith('}') || str.endsWith(']')

  // If it has JSON brackets, attempt to parse
  if (jsonStart && jsonEnd) {
    try {
      JSON.parse(str)
      return true
    } catch (e) {
      // Check if it contains key-value patterns despite parse failure
      return /"[^"]+"\s*:\s*["{}[]/.test(str)
    }
  }

  return false
}

/**
 * Extracts a field value from an object using a path string
 * @param {object} obj - Source object
 * @param {string} path - Dot notation path (e.g. 'user.address.street')
 * @returns {*} - Field value or undefined if not found
 */
function getFieldValueByPath (obj, path) {
  if (!obj || !path) return undefined

  const parts = path.replace(/\[([^\]]*)\]/g, '.$1').split('.')
  let current = obj

  for (const part of parts) {
    if (part === '*' && Array.isArray(current)) {
      // For wildcard array paths, return the first item as sample
      current = current[0]
      continue
    }

    if (current === undefined || current === null) return undefined
    current = current[part]
  }

  return current
}

/**
 * Sets a field value in an object using a path string
 * @param {object} obj - Target object
 * @param {string} path - Dot notation path
 * @param {*} value - Value to set
 * @returns {object} - Modified object
 */
function setFieldValueByPath (obj, path, value) {
  if (!obj || !path) return obj

  const root = JSON.parse(JSON.stringify(obj)) // Deep clone
  const parts = path.replace(/\[([^\]]*)\]/g, '.$1').split('.')
  const lastKey = parts.pop()
  let current = root

  for (const part of parts) {
    if (part === '*' && Array.isArray(current)) {
      // For wildcard array paths, apply to all items
      // This is a simplified implementation - in a real app we'd need more complex logic
      current.forEach(item => {
        if (item && typeof item === 'object') {
          const remaining = parts.slice(parts.indexOf(part) + 1).join('.')
          setFieldValueByPath(item, remaining, value)
        }
      })
      return root
    }

    if (current[part] === undefined) {
      // Create nested objects/arrays as needed
      current[part] = /^\d+$/.test(parts[parts.indexOf(part) + 1] || '') ? [] : {}
    }
    current = current[part]
  }

  current[lastKey] = value
  return root
}

/**
 * Tests a filter condition against sample data
 * @param {object} condition - Filter condition
 * @param {object} data - Sample data object
 * @returns {boolean} - True if condition matches
 */
function testFilterCondition (condition, data) {
  if (!condition || !condition.field) return true

  const fieldValue = getFieldValueByPath(data, condition.field)

  // Handle undefined values
  if (fieldValue === undefined) {
    return condition.operator === 'isEmpty' || condition.operator === 'notExists'
  }

  switch (condition.operator) {
    case 'equals': return fieldValue === condition.value
    case 'notEquals': return fieldValue !== condition.value
    case 'contains': return String(fieldValue).includes(condition.value)
    case 'notContains': return !String(fieldValue).includes(condition.value)
    case 'startsWith': return String(fieldValue).startsWith(condition.value)
    case 'endsWith': return String(fieldValue).endsWith(condition.value)
    case 'greaterThan': return fieldValue > condition.value
    case 'lessThan': return fieldValue < condition.value
    case 'isEmpty': return fieldValue === '' || fieldValue === null || fieldValue === undefined
    case 'exists': return fieldValue !== undefined
    case 'notExists': return fieldValue === undefined
    case 'isType': {
      const typeVal = condition.value.toString()
      // Compare with string literals as required by ESLint valid-typeof
      if (typeVal === 'string') return typeof fieldValue === 'string'
      if (typeVal === 'number') return typeof fieldValue === 'number'
      if (typeVal === 'boolean') return typeof fieldValue === 'boolean'
      if (typeVal === 'object') return typeof fieldValue === 'object'
      if (typeVal === 'function') return typeof fieldValue === 'function'
      if (typeVal === 'undefined') return typeof fieldValue === 'undefined'
      if (typeVal === 'symbol') return typeof fieldValue === 'symbol'
      if (typeVal === 'bigint') return typeof fieldValue === 'bigint'
      // For unrecognized types, return false as we can only safely compare with standard types
      return false
    }
    case 'matches':
      try {
        const regex = new RegExp(condition.value)
        return regex.test(String(fieldValue))
      } catch (e) {
        return false
      }
    default: return true
  }
}

/**
 * Builds filter expression from conditions
 * @param {Array} conditions - Array of filter conditions
 * @param {string} operator - Logical operator (AND, OR)
 * @returns {string} - Filter expression
 */
function buildFilterExpression (conditions, operator = 'AND') {
  if (!conditions || conditions.length === 0) return ''

  const expressions = conditions.map(condition => {
    const { field, operator: condOp, value } = condition

    switch (condOp) {
      case 'equals': return `${field} == ${JSON.stringify(value)}`
      case 'notEquals': return `${field} != ${JSON.stringify(value)}`
      case 'contains': return `${field}.contains(${JSON.stringify(value)})`
      case 'notContains': return `!${field}.contains(${JSON.stringify(value)})`
      case 'startsWith': return `${field}.startsWith(${JSON.stringify(value)})`
      case 'endsWith': return `${field}.endsWith(${JSON.stringify(value)})`
      case 'greaterThan': return `${field} > ${JSON.stringify(value)}`
      case 'lessThan': return `${field} < ${JSON.stringify(value)}`
      case 'isEmpty': return `${field}.isEmpty()`
      case 'exists': return `${field}.exists()`
      case 'notExists': return `!${field}.exists()`
      case 'isType': return `${field}.type() == ${JSON.stringify(value)}`
      case 'matches': return `${field}.matches(${JSON.stringify(value)})`
      default: return ''
    }
  }).filter(expr => expr !== '')

  if (expressions.length === 0) return ''
  if (expressions.length === 1) return expressions[0]

  return `(${expressions.join(` ${operator} `)})`
}

/**
 * Finds all potentially stringified JSON fields in data
 * @param {object|array} data - Data to analyze
 * @returns {array} - Array of field paths
 */
function findStringifiedJsonFields (data) {
  const jsonFields = []
  const uniquePathsMap = new Map() // Map to track unique field structures by normalized path

  function scan (obj, path = '') {
    if (!obj || typeof obj !== 'object') return

    if (Array.isArray(obj)) {
      // For arrays, check all items up to a reasonable limit
      const sampleSize = Math.min(obj.length, 5)

      // First check if this is an array of objects with identical structure
      if (obj.length > 0 && sampleSize >= 2) {
        const allSameStructure = checkArrayItemsHaveSameStructure(obj.slice(0, sampleSize))

        // If objects have the same structure, process the first item for structure analysis
        // but normalize the path to represent the array pattern rather than specific indices
        if (allSameStructure) {
          const item = obj[0]
          const fields = []

          // Collect fields from the first item and normalize paths for deduplication
          const collectFields = (itemObj, itemPath = '', normalizedPath = '') => {
            if (typeof itemObj === 'string' && isLikelyJson(itemObj)) {
              // The normalizedPath doesn't include array indices like [0], [1], etc.
              const fieldSignature = {
                path: itemPath, // Actual path with index for selection
                normalizedPath: normalizedPath, // Path without specific indices
                sample: itemObj.substring(0, 50) // Sample of the content for verification
              }
              fields.push(fieldSignature)
            } else if (itemObj && typeof itemObj === 'object') {
              if (Array.isArray(itemObj)) {
                if (itemObj.length > 0) {
                  const nestedItemPath = `${itemPath}[0]`
                  const nestedNormalPath = `${normalizedPath}[*]`
                  collectFields(itemObj[0], nestedItemPath, nestedNormalPath)
                }
              } else {
                // Process object properties
                for (const [key, value] of Object.entries(itemObj)) {
                  const nestedPath = itemPath ? `${itemPath}.${key}` : key
                  const nestedNormalPath = normalizedPath ? `${normalizedPath}.${key}` : key
                  collectFields(value, nestedPath, nestedNormalPath)
                }
              }
            }
          }

          // Start collection from the first array item
          collectFields(item, path ? `${path}[0]` : '[0]', path ? `${path}[*]` : '[*]')

          // Add normalized paths to the result and update uniquePathsMap
          fields.forEach(field => {
            if (!uniquePathsMap.has(field.normalizedPath)) {
              uniquePathsMap.set(field.normalizedPath, field.path)
              jsonFields.push(field.path)
            }
          })

          // We've already processed the array items in a normalized way, so return
          return
        }
      }

      // If array items don't have the same structure, process each individually
      for (let i = 0; i < sampleSize; i++) {
        const itemPath = path ? `${path}[${i}]` : `[${i}]`
        const item = obj[i]

        // First check if this array item itself is a stringified JSON
        if (typeof item === 'string' && isLikelyJson(item)) {
          jsonFields.push(itemPath)
        }

        // Then recursively scan the item if it's an object
        if (item && typeof item === 'object') {
          scan(item, itemPath)
        }
      }
    } else {
      // For objects, check each property
      for (const [key, value] of Object.entries(obj)) {
        const currentPath = path ? `${path}.${key}` : key

        if (typeof value === 'string' && isLikelyJson(value)) {
          jsonFields.push(currentPath)
        } else if (value && typeof value === 'object') {
          scan(value, currentPath)
        }
      }
    }
  }

  // Helper function to check if array items have the same structure
  function checkArrayItemsHaveSameStructure (items) {
    if (!items || items.length < 2) return true

    // Only apply to arrays of objects
    if (!items.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
      return false
    }

    // Compare the first item with others
    const firstItem = items[0]
    const firstKeys = Object.keys(firstItem).sort().toString()

    // Check if all items have the same keys
    return items.every(item => {
      const itemKeys = Object.keys(item).sort().toString()
      return itemKeys === firstKeys
    })
  }

  scan(data)
  return jsonFields
}

/**
 * Finds all array fields that could be candidates for fanout
 * @param {object|array} data - Data to analyze
 * @returns {array} - Array of field paths
 */
function findArrayFields (data) {
  const arrayFields = []

  function scan (obj, path = '') {
    if (!obj || typeof obj !== 'object') return

    if (Array.isArray(obj)) {
      if (path) {
        // Only add arrays with at least one element
        if (obj.length > 0) {
          arrayFields.push(path)
        }
      }

      // Continue scanning array items
      const sampleSize = Math.min(obj.length, 3)
      for (let i = 0; i < sampleSize; i++) {
        scan(obj[i], path ? `${path}[${i}]` : `[${i}]`)
      }
    } else {
      // For objects, check each property
      for (const [key, value] of Object.entries(obj)) {
        if (value && typeof value === 'object') {
          const currentPath = path ? `${path}.${key}` : key
          scan(value, currentPath)
        }
      }
    }
  }

  scan(data)
  return arrayFields
}

/**
 * Applies convertToJson rules to data
 * @param {object|array} data - Data to process
 * @param {array} rules - Array of field paths to convert
 * @returns {object|array} - Processed data
 */
function applyConvertToJsonRules (data, rules) {
  if (!data || !rules || !rules.length) return data

  // For arrays, process each item
  if (Array.isArray(data)) {
    return data.map(item => applyConvertToJsonRules(item, rules))
  }

  // Deep clone to avoid mutations
  let result = JSON.parse(JSON.stringify(data))

  // Apply each rule
  for (const path of rules) {
    try {
      const value = getFieldValueByPath(result, path)

      if (typeof value === 'string') {
        try {
          const parsedValue = JSON.parse(value)
          result = setFieldValueByPath(result, path, parsedValue)
        } catch (e) {
          // Skip if parsing fails
          console.warn(`Failed to parse JSON at path ${path}:`, e)
        }
      }
    } catch (e) {
      console.warn(`Error applying convertToJson rule for path ${path}:`, e)
    }
  }

  return result
}

/**
 * Applies a transformation to a field value based on mapping
 * @param {*} value - Source field value
 * @param {object} mapping - Field mapping configuration
 * @returns {*} - Transformed value
 */
function applyTransformation (value, mapping) {
  if (value === undefined) return null

  const { transformType, transformOptions } = mapping

  switch (transformType) {
    case 'copy':
      return value

    case 'toString':
      return value !== null ? String(value) : ''

    case 'toNumber':
      return Number(value)

    case 'toLowerCase':
      return typeof value === 'string' ? value.toLowerCase() : String(value).toLowerCase()

    case 'toUpperCase':
      return typeof value === 'string' ? value.toUpperCase() : String(value).toUpperCase()

    case 'replace':
      if (typeof value !== 'string') return value
      if (!transformOptions || !transformOptions.search) return value
      return value.replace(
        new RegExp(transformOptions.search, transformOptions.regexFlags || 'g'),
        transformOptions.replacement || ''
      )

    case 'trim':
      return typeof value === 'string' ? value.trim() : value

    case 'substring':
      if (typeof value !== 'string') return value
      if (!transformOptions) return value
      { const start = transformOptions.start || 0
        const end = transformOptions.end !== undefined ? transformOptions.end : value.length
        return value.substring(start, end) }

    case 'format':
      if (!transformOptions || !transformOptions.template) return value
      return transformOptions.template.replace(/\{value\}/g, value)

    case 'default':
      if (value === null || value === undefined || value === '') {
        return transformOptions?.defaultValue || ''
      }
      return value

    case 'toDate':
      try {
        if (typeof value === 'string' || typeof value === 'number') {
          const date = new Date(value)
          return !isNaN(date) ? date.toISOString() : null
        }
        return null
      } catch (e) {
        return null
      }

    case 'jsonStringify':
      try {
        return typeof value === 'object' && value !== null
          ? JSON.stringify(value)
          : String(value)
      } catch (e) {
        return String(value)
      }

    case 'conditional':
      if (!transformOptions || !transformOptions.conditions) return value
      // Apply conditional transformations
      for (const condition of transformOptions.conditions) {
        const { operator, compareValue, result } = condition
        let matches = false

        switch (operator) {
          case 'equals': matches = value === compareValue; break
          case 'contains': matches = String(value).includes(compareValue); break
          case 'startsWith': matches = String(value).startsWith(compareValue); break
          case 'endsWith': matches = String(value).endsWith(compareValue); break
          case 'greaterThan': matches = value > compareValue; break
          case 'lessThan': matches = value < compareValue; break
        }

        if (matches) return result
      }

      // Return default value if no conditions match
      return transformOptions.defaultResult || value

    default:
      return value
  }
}

/**
 * Validates a policy structure
 * @param {object} policy - Policy object
 * @returns {object} - Validation result
 */
function validatePolicy (policy) {
  const errors = []
  const warnings = []

  // Basic validation
  if (!policy.name) {
    errors.push('Policy must have a name')
  }

  if (!policy.transforms || !policy.transforms.length) {
    errors.push('Policy must have at least one field mapping')
  } else {
    // Check transforms
    policy.transforms.forEach((transform, index) => {
      if (!transform.sourceField) {
        errors.push(`Transform ${index + 1} missing source field`)
      }
      if (!transform.destinationField) {
        errors.push(`Transform ${index + 1} missing destination field`)
      }
    })
  }

  // Check for duplicate destination fields
  const destinationFields = policy.transforms.map(t => t.destinationField)
  const duplicateFields = destinationFields.filter((field, index) =>
    destinationFields.indexOf(field) !== index
  )

  if (duplicateFields.length > 0) {
    warnings.push(`Duplicate destination fields found: ${[...new Set(duplicateFields)].join(', ')}`)
  }

  // Check for potential issues
  if (policy.schemarule?.ConvertToJson?.length && !policy.transforms.some(
    t => policy.schemarule.ConvertToJson.includes(t.sourceField)
  )) {
    warnings.push('ConvertToJson fields are not used in any transforms')
  }

  if (policy.schemarule?.fanout?.InputField?.length && !policy.transforms.some(
    t => policy.schemarule.fanout.InputField.some(field => t.sourceField.startsWith(field))
  )) {
    warnings.push('Fanout fields are not used in any transforms')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}

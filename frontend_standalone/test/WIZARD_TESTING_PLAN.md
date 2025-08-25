# JSON Policy Builder Wizard Testing Plan

## Overview
This document outlines the testing plan for the LogRhythm JSON Policy Builder Wizard implementation. The plan covers functional, UI/UX, and responsiveness testing across all wizard steps.

## Testing Environment Setup
Before proceeding with testing, ensure the testing environment is properly set up:

1. Set `NODE_OPTIONS=--openssl-legacy-provider` to prevent OpenSSL errors
2. Fix linting issues using the provided `fix-lint-issues.js` script
3. Build the application with `npm run build`
4. Serve the built files using `python -m http.server 8080` from the `dist/spa` directory
5. Run tests using the provided test scripts or manually

Alternatively, use the provided `run-wizard-tests.sh` script to automate these steps.

## Test Categories

### 1. Wizard Navigation Testing

#### 1.1 Basic Navigation
- Verify forward navigation through all wizard steps
- Verify backward navigation through all wizard steps
- Verify direct navigation using the sidebar menu
- Verify disabled states for incomplete steps
- Verify progress indicators and completion status

#### 1.2 Persistence Testing
- Verify state persistence when navigating forward and backward
- Verify auto-save functionality
- Test manual save functionality
- Test session recovery after page reload

### 2. Step-by-Step Functional Testing

#### 2.1 Step 1: Introduction
- Verify project name and description input
- Verify mode selection (create/update)
- Verify validation rules
- Test next button enablement logic

#### 2.2 Step 2: Data Upload
- Test manual JSON input
- Test file upload functionality
- Test multiple JSON object handling
- Verify JSON validation
- Test error handling for invalid JSON

#### 2.3 Step 3: Schema Configuration
- Test JSON string field detection
- Test conversion rule application
- Verify fanout field selection
- Test processed sample preview
- Verify rule application counter

#### 2.4 Step 4: Filter Configuration
- Test condition building interface
- Test operator selection (AND/OR)
- Verify filter expression generation
- Test filter testing against sample data
- Verify saved filter functionality

#### 2.5 Step 5: Field Mapping
- Test source to destination field mapping
- Verify transformation selection and configuration
- Test mapping preview functionality
- Verify unmapped fields list
- Test mapping suggestions

#### 2.6 Step 6: Export
- Verify policy generation
- Test export options (format, comments, minify)
- Verify validation results display
- Test download functionality
- Verify export history

### 3. UI/UX Testing

#### 3.1 Theme Testing
- Verify light mode UI consistency
- Verify dark mode UI consistency
- Test theme switching
- Verify theme persistence

#### 3.2 Help Panel Testing
- Verify help panel visibility toggle
- Test context-sensitive help content
- Verify help panel layout and styling

#### 3.3 Accessibility Testing
- Verify keyboard navigation
- Test screen reader compatibility
- Verify color contrast
- Test focus indicators

### 4. Responsive Design Testing

Test the application across three viewports:
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

For each viewport:
- Verify layout adjustments
- Test control visibility and usability
- Verify no horizontal overflow
- Test touch targets on mobile viewport

### 5. Error Handling Testing

- Verify error message display
- Test validation error handling
- Verify recovery options for errors
- Test server connection error handling

## Test Reporting

For each test category, document:
1. Test case description
2. Expected behavior
3. Actual behavior
4. Pass/Fail status
5. Screenshots (for UI issues)
6. Steps to reproduce (for failures)

## Issue Prioritization

Categorize identified issues by:
1. **Critical** - Blocks core functionality
2. **Major** - Significantly impacts user experience
3. **Minor** - Cosmetic or non-essential functionality issues

## Automation

Where possible, use the Playwright test suite to automate:
- Navigation testing
- Theme switching testing
- Responsive design testing
- Accessibility testing

## Final Acceptance Criteria

The wizard implementation will be considered ready for deployment when:
1. All critical and major issues are resolved
2. Navigation through all steps works consistently
3. Data processing functions correctly
4. UI is consistent across themes and device sizes
5. Generated policies match the expected format
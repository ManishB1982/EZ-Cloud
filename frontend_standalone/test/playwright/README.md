# Wizard Application Tests

This directory contains automated tests for the EZ-Cloud-Fresh Wizard application. The tests use Playwright to validate functional aspects of the wizard, including navigation, filter configuration, field mapping, export functionality, theme switching, and data persistence.

## Test Structure

The tests are organized into the following files:

- `navigation.spec.js`: Tests for wizard navigation between steps, sidebar usage, and help/exit functionality
- `filter-config.spec.js`: Tests for the filter configuration step functionality
- `field-mapping.spec.js`: Tests for field mapping functionality
- `export.spec.js`: Tests for the export/review step functionality
- `theme-switching.spec.js`: Tests for dark/light theme switching
- `persistence.spec.js`: Tests for data persistence between steps and sessions
- `helpers/wizard-test-helpers.js`: Common helper functions used across tests

## Running Tests

You can run the tests using the following npm scripts:

```bash
# Run all tests
npm test

# Run tests with UI mode for debugging
npm run test:ui

# Run tests with debugging
npm run test:debug

# View test reports
npm run test:report
```

## Test Requirements

- Tests expect the wizard application to be running at `http://localhost:8080/#/wizard`
- If the server is not already running, it will be started automatically
- These tests are designed to run in Chromium, Firefox, and WebKit browsers

## Adding New Tests

When adding new tests:

1. Use the existing test structure as a template
2. Leverage helper functions in `wizard-test-helpers.js` for common operations
3. Keep tests focused on specific functionality
4. Use descriptive test names
5. Add appropriate assertions

## Known Issues

- Some tests may require adjustments based on component selectors if the UI structure changes
- Clipboard operations require permissions that might not be available in headless mode
- Theme detection is based on CSS classes which may change in future versions
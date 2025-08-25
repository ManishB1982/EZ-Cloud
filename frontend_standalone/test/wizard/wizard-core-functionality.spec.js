// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('EZ-Cloud-Fresh Wizard Core Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('http://localhost:8080/#/wizard');
    // Wait for the page to load completely
    await page.waitForSelector('.wizard-container', { state: 'visible' });
  });

  test('Test wizard navigation flow (next/back buttons)', async ({ page }) => {
    // Step 1 to Step 2
    await expect(page.locator('h2:has-text("Welcome to EZ-Cloud-Fresh")')).toBeVisible();
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Data Upload")')).toBeVisible();
    
    // Step 2 to Step 3
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Schema Configuration")')).toBeVisible();
    
    // Step 3 to Step 4
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Filter Configuration")')).toBeVisible();
    
    // Step 4 to Step 5
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Mapping")')).toBeVisible();
    
    // Step 5 to Step 6
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Export")')).toBeVisible();
    
    // Test back navigation
    await page.locator('button:has-text("Back")').click();
    await expect(page.locator('h3:has-text("Mapping")')).toBeVisible();
    
    await page.locator('button:has-text("Back")').click();
    await expect(page.locator('h3:has-text("Filter Configuration")')).toBeVisible();
    
    await page.locator('button:has-text("Back")').click();
    await expect(page.locator('h3:has-text("Schema Configuration")')).toBeVisible();
    
    await page.locator('button:has-text("Back")').click();
    await expect(page.locator('h3:has-text("Data Upload")')).toBeVisible();
    
    await page.locator('button:has-text("Back")').click();
    await expect(page.locator('h2:has-text("Welcome to EZ-Cloud-Fresh")')).toBeVisible();
  });

  test('Test Step 2: Data Upload functionality', async ({ page }) => {
    // Navigate to Step 2
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Data Upload")')).toBeVisible();
    
    // Check for file upload component
    const fileUploadArea = page.locator('.file-upload-area');
    await expect(fileUploadArea).toBeVisible();
    
    // Check for sample data option
    const useSampleDataBtn = page.locator('button:has-text("Use Sample Data")');
    await expect(useSampleDataBtn).toBeVisible();
    
    // Test sample data functionality
    await useSampleDataBtn.click();
    // Verify data is loaded (should see preview or confirmation)
    await expect(page.locator('.data-preview')).toBeVisible();
  });

  test('Test Step 3: Schema Configuration', async ({ page }) => {
    // Navigate to Step 3 (with sample data)
    await page.locator('button:has-text("Next")').click();
    await page.locator('button:has-text("Use Sample Data")').click();
    await page.locator('button:has-text("Next")').click();
    await expect(page.locator('h3:has-text("Schema Configuration")')).toBeVisible();
    
    // Check for schema configuration components
    await expect(page.locator('.schema-config')).toBeVisible();
    
    // Test field detection functionality
    const autoDetectBtn = page.locator('button:has-text("Auto-Detect Fields")');
    if (await autoDetectBtn.isVisible()) {
      await autoDetectBtn.click();
      // Verify fields are detected and displayed
      await expect(page.locator('.schema-field-list')).toBeVisible();
    }
  });

  test('Test Step 4: Filter Configuration', async ({ page }) => {
    // Navigate to Step 4 (with sample data)
    await page.locator('button:has-text("Next")').click();
    await page.locator('button:has-text("Use Sample Data")').click();
    await page.locator('button:has-text("Next")').click(); // to Step 3
    await page.locator('button:has-text("Next")').click(); // to Step 4
    await expect(page.locator('h3:has-text("Filter Configuration")')).toBeVisible();
    
    // Check for filter components
    await expect(page.locator('.filter-config')).toBeVisible();
    
    // Test adding a filter rule
    const addFilterBtn = page.locator('button:has-text("Add Filter")');
    if (await addFilterBtn.isVisible()) {
      await addFilterBtn.click();
      // Verify filter rule builder is displayed
      await expect(page.locator('.filter-rule-builder')).toBeVisible();
    }
  });

  test('Test Step 5: Mapping functionality', async ({ page }) => {
    // Navigate to Step 5 (with sample data)
    await page.locator('button:has-text("Next")').click();
    await page.locator('button:has-text("Use Sample Data")').click();
    await page.locator('button:has-text("Next")').click(); // to Step 3
    await page.locator('button:has-text("Next")').click(); // to Step 4
    await page.locator('button:has-text("Next")').click(); // to Step 5
    await expect(page.locator('h3:has-text("Mapping")')).toBeVisible();
    
    // Check for mapping components
    await expect(page.locator('.field-mapping')).toBeVisible();
    
    // Test field mapping functionality
    const mapFieldBtn = page.locator('button:has-text("Map Field")');
    if (await mapFieldBtn.isVisible()) {
      await mapFieldBtn.click();
      // Verify mapping interface is displayed
      await expect(page.locator('.mapping-interface')).toBeVisible();
    }
  });

  test('Test Step 6: Export functionality', async ({ page }) => {
    // Navigate to Step 6 (with sample data)
    await page.locator('button:has-text("Next")').click();
    await page.locator('button:has-text("Use Sample Data")').click();
    await page.locator('button:has-text("Next")').click(); // to Step 3
    await page.locator('button:has-text("Next")').click(); // to Step 4
    await page.locator('button:has-text("Next")').click(); // to Step 5
    await page.locator('button:has-text("Next")').click(); // to Step 6
    await expect(page.locator('h3:has-text("Export")')).toBeVisible();
    
    // Check for export components
    await expect(page.locator('.export-options')).toBeVisible();
    
    // Test export functionality
    const exportBtn = page.locator('button:has-text("Export")');
    if (await exportBtn.isVisible()) {
      // Don't actually click export as it may trigger download
      // Just verify it's present and enabled
      await expect(exportBtn).toBeEnabled();
    }
  });

  test('Check for console errors throughout wizard flow', async ({ page }) => {
    // Enable console error logging
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    
    // Navigate through all steps
    await page.locator('button:has-text("Next")').click(); // to Step 2
    await page.locator('button:has-text("Use Sample Data")').click();
    await page.locator('button:has-text("Next")').click(); // to Step 3
    await page.locator('button:has-text("Next")').click(); // to Step 4
    await page.locator('button:has-text("Next")').click(); // to Step 5
    await page.locator('button:has-text("Next")').click(); // to Step 6
    
    // Verify no console errors were encountered
    expect(consoleErrors.length).toBe(0, `Console errors found: ${consoleErrors.join('\n')}`);
  });
});
// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Export Step', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Navigate to step 6 (Export)
    // Navigate through steps 1-5
    await page.locator('.controls-right .wizard-btn').click(); // Step 1 -> 2
    await page.locator('.controls-right .wizard-btn').click(); // Step 2 -> 3
    await page.locator('.controls-right .wizard-btn').click(); // Step 3 -> 4
    await page.locator('.controls-right .wizard-btn').click(); // Step 4 -> 5
    await page.locator('.controls-right .wizard-btn').click(); // Step 5 -> 6
    
    // Verify we're on the export step
    await expect(page.locator('.step-title')).toContainText('Review & Export');
  });

  test('should display policy completion message', async ({ page }) => {
    // Check if the completion message is displayed
    await expect(page.locator('.completion-message')).toBeVisible();
    await expect(page.locator('.completion-title')).toContainText('Policy Generated');
  });

  test('should have tabs for different views', async ({ page }) => {
    // Check if tabs are present
    await expect(page.locator('.summary-tabs')).toBeVisible();
    
    // Verify all expected tabs are present
    const tabLabels = ['Summary', 'Schema Rules', 'Filter Rules', 'Field Mappings', 'JSON Preview'];
    
    for (const label of tabLabels) {
      await expect(page.locator(`.summary-tabs .q-tab:has-text("${label}")`)).toBeVisible();
    }
  });

  test('should switch between tabs', async ({ page }) => {
    // Initially the Summary tab should be active
    await expect(page.locator('.summary-panel')).toContainText('Policy Summary');
    
    // Click on Schema Rules tab
    await page.locator('.summary-tabs .q-tab:has-text("Schema Rules")').click();
    await expect(page.locator('.summary-panel')).toContainText('Schema Configuration');
    
    // Click on Filter Rules tab
    await page.locator('.summary-tabs .q-tab:has-text("Filter Rules")').click();
    await expect(page.locator('.summary-panel')).toContainText('Filter Rules');
    
    // Click on Field Mappings tab
    await page.locator('.summary-tabs .q-tab:has-text("Field Mappings")').click();
    await expect(page.locator('.summary-panel')).toContainText('Field Mappings');
    
    // Click on JSON Preview tab
    await page.locator('.summary-tabs .q-tab:has-text("JSON Preview")').click();
    await expect(page.locator('.json-preview')).toBeVisible();
    await expect(page.locator('.summary-panel')).toContainText('Generated JSON Policy');
  });

  test('should display policy summary information', async ({ page }) => {
    // Ensure the Summary tab is active
    await page.locator('.summary-tabs .q-tab:has-text("Summary")').click();
    
    // Check if summary grid is displayed
    await expect(page.locator('.summary-grid')).toBeVisible();
    
    // Check for key summary items
    const summaryItems = [
      'Project Name', 'Description', 'Created', 'Created By',
      'Records Processed', 'Schema Rules', 'Filter Rules', 'Fields Mapped'
    ];
    
    for (const item of summaryItems) {
      await expect(page.locator(`.summary-item:has-text("${item}")`)).toBeVisible();
    }
  });

  test('should display JSON preview with valid JSON', async ({ page }) => {
    // Switch to JSON Preview tab
    await page.locator('.summary-tabs .q-tab:has-text("JSON Preview")').click();
    
    // Check if JSON preview is visible
    await expect(page.locator('.json-preview')).toBeVisible();
    
    // Get the JSON content
    const jsonContent = await page.locator('.json-preview pre code').textContent();
    
    // Verify it's valid JSON by parsing it
    let isValidJson = true;
    try {
      JSON.parse(jsonContent);
    } catch (e) {
      isValidJson = false;
    }
    
    expect(isValidJson).toBe(true);
    
    // Check for required JSON structure elements
    await expect(page.locator('.json-preview pre code')).toContainText('"name":');
    await expect(page.locator('.json-preview pre code')).toContainText('"description":');
    await expect(page.locator('.json-preview pre code')).toContainText('"metadata":');
    await expect(page.locator('.json-preview pre code')).toContainText('"schemaRules":');
    await expect(page.locator('.json-preview pre code')).toContainText('"filters":');
    await expect(page.locator('.json-preview pre code')).toContainText('"transforms":');
  });

  test('should have working export buttons', async ({ page }) => {
    // Check if export buttons are present
    await expect(page.locator('button:has-text("Download Policy JSON")')).toBeVisible();
    await expect(page.locator('button:has-text("Copy to Clipboard")')).toBeVisible();
    await expect(page.locator('button:has-text("Open in Main Editor")')).toBeVisible();
    
    // Test copy to clipboard functionality
    // Note: This will require permissions that might not be available in headless mode
    // We'll just check if clicking the button doesn't throw an error
    
    // Mock clipboard permissions
    await page.context().grantPermissions(['clipboard-write']);
    
    // Click the copy button
    await page.locator('button:has-text("Copy to Clipboard")').click();
    
    // Check if success message appears
    await expect(page.locator('.copy-success-card')).toBeVisible();
  });

  test('should have deployment guide sections', async ({ page }) => {
    // Check if deployment guide is visible
    await expect(page.locator('.deployment-guide')).toBeVisible();
    
    // Check if all guide sections are present
    await expect(page.locator('.q-expansion-item:has-text("Installation Instructions")')).toBeVisible();
    await expect(page.locator('.q-expansion-item:has-text("Testing & Validation")')).toBeVisible();
    await expect(page.locator('.q-expansion-item:has-text("Best Practices")')).toBeVisible();
    
    // Expand Testing & Validation section
    await page.locator('.q-expansion-item:has-text("Testing & Validation")').click();
    
    // Check if content is visible
    await expect(page.locator('.steps-list')).toBeVisible();
    await expect(page.locator('.steps-list li')).toContainText('Validate');
  });

  test('should have working final action buttons', async ({ page }) => {
    // Check if the buttons are visible
    await expect(page.locator('button:has-text("Start New Policy")')).toBeVisible();
    await expect(page.locator('button:has-text("Complete Wizard")')).toBeVisible();
    
    // Test Start New Policy button (clicking will show confirmation dialog)
    await page.locator('button:has-text("Start New Policy")').click();
    
    // Check if confirmation dialog appears
    await expect(page.getByText('This will clear all current data and start a fresh policy.')).toBeVisible();
    
    // Click cancel to dismiss dialog
    await page.locator('.q-dialog button:has-text("Cancel")').click();
  });
});
// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Field Mapping Step', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Navigate to step 5 (Field Mapping)
    // Navigate through steps 1-4
    await page.locator('.controls-right .wizard-btn').click(); // Step 1 -> 2
    await page.locator('.controls-right .wizard-btn').click(); // Step 2 -> 3
    await page.locator('.controls-right .wizard-btn').click(); // Step 3 -> 4
    await page.locator('.controls-right .wizard-btn').click(); // Step 4 -> 5
    
    // Verify we're on the field mapping step
    await expect(page.locator('.step-title')).toContainText('Field Mapping');
  });

  test('should display field mapping component', async ({ page }) => {
    // Check if the mapping component is loaded
    await expect(page.locator('.step-mapping')).toBeVisible();
    await expect(page.locator('.card-title')).toContainText('Field Mapping Configuration');
  });

  test('should have default mappings loaded', async ({ page }) => {
    // The component has initial mappings from Step5_Mapping.vue:
    // - $.timestamp -> normal_msg_date
    // - $.user.name -> login
    // - $.source.ip -> srcip
    
    // Wait for the mapping table to be rendered
    await page.waitForSelector('.mapping-table');
    
    // Check if mapping rows are visible
    const mappingRows = page.locator('.mapping-table .q-tr');
    
    // Verify default mappings
    await expect(page.locator('text=$.timestamp')).toBeVisible();
    await expect(page.locator('text=normal_msg_date')).toBeVisible();
    
    await expect(page.locator('text=$.user.name')).toBeVisible();
    await expect(page.locator('text=login')).toBeVisible();
    
    await expect(page.locator('text=$.source.ip')).toBeVisible();
    await expect(page.locator('text=srcip')).toBeVisible();
  });

  test('should be able to add new field mapping', async ({ page }) => {
    // Find and click the add mapping button
    const addButton = page.locator('button:has-text("Add Mapping")');
    await addButton.click();
    
    // A mapping dialog should appear
    await expect(page.locator('.mapping-dialog')).toBeVisible();
    
    // Select source field
    await page.locator('.mapping-dialog select').first().selectOption('$.event.type');
    
    // Select target schema field
    await page.locator('.mapping-dialog select').nth(1).selectOption('action');
    
    // Select transform type
    await page.locator('.mapping-dialog select').nth(2).selectOption('String');
    
    // Save the mapping
    await page.locator('.mapping-dialog button:has-text("Save")').click();
    
    // Dialog should close
    await expect(page.locator('.mapping-dialog')).not.toBeVisible();
    
    // New mapping should be in the table
    await expect(page.locator('text=$.event.type')).toBeVisible();
    await expect(page.locator('text=action')).toBeVisible();
  });

  test('should be able to edit existing field mapping', async ({ page }) => {
    // Click edit button on the first mapping
    await page.locator('.mapping-table .q-tr').first().locator('button:has-text("Edit")').click();
    
    // Mapping dialog should appear
    await expect(page.locator('.mapping-dialog')).toBeVisible();
    
    // Change the format
    await page.locator('.mapping-dialog input[placeholder="Format"]').fill('yyyy-MM-dd');
    
    // Save the changes
    await page.locator('.mapping-dialog button:has-text("Save")').click();
    
    // Dialog should close
    await expect(page.locator('.mapping-dialog')).not.toBeVisible();
    
    // Format should be updated in the table
    await expect(page.locator('text=yyyy-MM-dd')).toBeVisible();
  });

  test('should be able to delete field mapping', async ({ page }) => {
    // Count the initial number of mappings
    const initialCount = await page.locator('.mapping-table .q-tr').count();
    
    // Click delete button on the last mapping
    await page.locator('.mapping-table .q-tr').last().locator('button:has-text("Delete")').click();
    
    // Confirm deletion in the dialog
    await page.locator('.delete-dialog button:has-text("Delete")').click();
    
    // Count the final number of mappings
    const finalCount = await page.locator('.mapping-table .q-tr').count();
    
    // Check that one mapping was deleted
    expect(finalCount).toBe(initialCount - 1);
  });

  test('should show sample data preview', async ({ page }) => {
    // Click on the preview button for a mapping
    await page.locator('.mapping-table .q-tr').first().locator('button:has-text("Preview")').click();
    
    // Preview dialog should appear
    await expect(page.locator('.preview-dialog')).toBeVisible();
    
    // Check if sample data is displayed
    await expect(page.locator('.preview-dialog .preview-content')).toContainText('2023-07-15T10:30:45.123Z');
    
    // Close the preview
    await page.locator('.preview-dialog button:has-text("Close")').click();
    
    // Dialog should close
    await expect(page.locator('.preview-dialog')).not.toBeVisible();
  });

  test('should validate and proceed to next step', async ({ page }) => {
    // Attempt to proceed to the next step
    await page.locator('button:has-text("Continue to Review")').click();
    
    // Verify we've moved to the next step (Step 6: Export)
    await expect(page.locator('.step-title')).toContainText('Review & Export');
  });
});
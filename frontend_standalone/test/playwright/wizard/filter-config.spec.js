// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Filter Configuration Step', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Navigate to step 4 (Filter Configuration)
    // Ideally, we'd complete the previous steps properly, but for this test we'll just navigate
    // Step 1 -> Step 2
    await page.locator('.controls-right .wizard-btn').click();
    // Step 2 -> Step 3
    await page.locator('.controls-right .wizard-btn').click();
    // Step 3 -> Step 4
    await page.locator('.controls-right .wizard-btn').click();
    
    // Verify we're on the filter configuration step
    await expect(page.locator('.step-title')).toContainText('Filter Rule Configuration');
  });

  test('should display filter rule builder component', async ({ page }) => {
    // Check if the filter builder component is loaded
    await expect(page.locator('.filter-builder-card')).toBeVisible();
    await expect(page.locator('.card-title')).toContainText('Filter Rule Builder');
  });

  test('should have default filter conditions', async ({ page }) => {
    // The component has initial filter conditions that should be visible
    // The default conditions from the code were:
    // { field: '@.@metadata.beat', operator: '==', value: 'eventhubbeat' }
    // { field: '@.response.category', operator: '==', value: 'FrontDoorAccessLog' }
    
    // Wait for the filter conditions to be rendered
    await page.waitForSelector('.filter-builder-card');
    
    // Check if filter operator is visible (AND/OR selector)
    const filterOperator = page.locator('text=AND').first();
    await expect(filterOperator).toBeVisible();
    
    // Check that at least one filter condition is visible with a field
    await expect(page.locator('text=@.@metadata.beat')).toBeVisible();
    
    // Check for operator dropdown
    await expect(page.locator('text===')).toBeVisible();
    
    // Check for value field with expected default
    await expect(page.locator('text=eventhubbeat')).toBeVisible();
    
    // Check for the second condition
    await expect(page.locator('text=@.response.category')).toBeVisible();
    await expect(page.locator('text=FrontDoorAccessLog')).toBeVisible();
  });

  test('should be able to add new filter condition', async ({ page }) => {
    // Find the add filter button and click it
    const addButton = page.locator('button:has-text("Add Condition")');
    await addButton.click();
    
    // A new filter row should appear
    // Count the number of filter rows
    const filterRowsCountBefore = await page.locator('.filter-row').count();
    await expect(filterRowsCountBefore).toBeGreaterThan(2); // We had 2 by default
    
    // Select a field from the dropdown
    await page.locator('.filter-row').last().locator('select').first().selectOption('@.message');
    
    // Select an operator
    await page.locator('.filter-row').last().locator('select').nth(1).selectOption('contains');
    
    // Enter a value
    await page.locator('.filter-row').last().locator('input[type="text"]').fill('error');
  });

  test('should be able to remove filter condition', async ({ page }) => {
    // Count the number of filter rows initially
    const filterRowsCountBefore = await page.locator('.filter-row').count();
    
    // Click delete button on the last filter row
    await page.locator('.filter-row').last().locator('button.delete-btn').click();
    
    // Count should decrease by 1
    const filterRowsCountAfter = await page.locator('.filter-row').count();
    await expect(filterRowsCountAfter).toBe(filterRowsCountBefore - 1);
  });

  test('should be able to change filter operator', async ({ page }) => {
    // Toggle between AND and OR
    await page.locator('button:has-text("AND")').click();
    
    // Check if it changed to OR
    await expect(page.locator('button:has-text("OR")')).toBeVisible();
    
    // Toggle back to AND
    await page.locator('button:has-text("OR")').click();
    
    // Check if it changed back to AND
    await expect(page.locator('button:has-text("AND")')).toBeVisible();
  });

  test('should validate and proceed to next step', async ({ page }) => {
    // Attempt to proceed to the next step
    await page.locator('button:has-text("Continue to Field Mapping")').click();
    
    // Verify we've moved to the next step (Step 5: Mapping)
    await expect(page.locator('.step-title')).toContainText('Field Mapping');
  });
});
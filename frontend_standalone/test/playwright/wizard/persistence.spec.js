// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Data Persistence', () => {
  test('should auto-save data between steps', async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Wait for the wizard to load
    await page.waitForSelector('.wizard-container', { state: 'visible' });
    
    // Navigate to the second step
    await page.locator('.controls-right .wizard-btn').click();
    
    // Fill some form data (mock input data)
    // Find input field and enter test data
    await page.locator('input[placeholder="Project Name"]').fill('Test Project');
    await page.locator('textarea[placeholder="Project Description"]').fill('This is a test project');
    
    // Navigate to step 3
    await page.locator('.controls-right .wizard-btn').click();
    
    // Navigate back to step 2
    await page.locator('.controls-left .wizard-btn').click();
    
    // Check if data was persisted
    await expect(page.locator('input[placeholder="Project Name"]')).toHaveValue('Test Project');
    await expect(page.locator('textarea[placeholder="Project Description"]')).toHaveValue('This is a test project');
  });

  test('should show save indicator after auto-save', async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Navigate to step 2
    await page.locator('.controls-right .wizard-btn').click();
    
    // Make a change that should trigger auto-save
    await page.locator('input[placeholder="Project Name"]').fill('Auto-save Test');
    
    // Wait for auto-save debounce (we need to wait longer than the debounce period)
    await page.waitForTimeout(3000);
    
    // Check for the save indicator
    await expect(page.locator('.save-indicator')).toBeVisible();
  });

  test('should manually save wizard state when save button clicked', async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Click save button (third button in the header actions)
    await page.locator('.header-actions button').nth(2).click();
    
    // Check for success notification
    await expect(page.locator('text=Wizard progress saved')).toBeVisible();
  });

  test('should load persisted state when wizard reopens', async ({ page }) => {
    // First visit and set some data
    await page.goto('/#/wizard');
    await page.locator('.controls-right .wizard-btn').click(); // Go to step 2
    await page.locator('input[placeholder="Project Name"]').fill('Persistence Test');
    
    // Save explicitly
    await page.locator('.header-actions button').nth(2).click();
    
    // Exit the wizard
    await page.locator('.header-actions button').nth(3).click();
    await page.locator('.dialog-actions button').last().click(); // Click Exit button
    
    // Wait for redirect
    await page.waitForURL('/#/');
    
    // Reopen wizard
    await page.goto('/#/wizard');
    
    // Navigate to step 2
    await page.locator('.controls-right .wizard-btn').click();
    
    // Check if data was loaded
    await expect(page.locator('input[placeholder="Project Name"]')).toHaveValue('Persistence Test');
  });

  test('should persist completed steps status', async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Complete first step
    await page.locator('.controls-right .wizard-btn').click();
    
    // Complete second step
    // Fill required fields
    await page.locator('input[placeholder="Project Name"]').fill('Step Persistence Test');
    await page.locator('.controls-right .wizard-btn').click();
    
    // Go back to first step
    await page.locator('.wizard-sidebar .q-item').first().click();
    
    // Check if sidebar shows first and second steps as completed
    // This would typically show with a checkmark or different styling
    await expect(page.locator('.wizard-sidebar .q-item').first()).toHaveClass(/completed/);
    await expect(page.locator('.wizard-sidebar .q-item').nth(1)).toHaveClass(/completed/);
  });

  test('should handle browser refresh and maintain state', async ({ page }) => {
    // Navigate to wizard
    await page.goto('/#/wizard');
    
    // Go to step 2
    await page.locator('.controls-right .wizard-btn').click();
    
    // Set some data
    await page.locator('input[placeholder="Project Name"]').fill('Refresh Test');
    
    // Trigger save
    await page.locator('.header-actions button').nth(2).click();
    
    // Refresh the page
    await page.reload();
    
    // Check if we're still on step 2
    await expect(page.locator('.progress-info')).toContainText('Step 2 of');
    
    // Check if data was maintained
    await expect(page.locator('input[placeholder="Project Name"]')).toHaveValue('Refresh Test');
  });
});
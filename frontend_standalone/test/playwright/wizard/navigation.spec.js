// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Wizard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page before each test
    await page.goto('/#/wizard');
    
    // Wait for the wizard container to be visible
    await page.waitForSelector('.wizard-container', { state: 'visible' });
  });

  test('should have correct initial state', async ({ page }) => {
    // Verify the title is correct
    await expect(page.locator('.wizard-title h1')).toContainText('JSON Policy Builder Wizard');
    
    // Verify we're on the first step
    await expect(page.locator('.progress-info')).toContainText('Step 1 of');
    
    // Back button should be disabled on the first step
    await expect(page.locator('.controls-left .wizard-btn')).toBeDisabled();
    
    // Next button should be visible
    await expect(page.locator('.controls-right .wizard-btn')).toBeVisible();
  });

  test('should navigate through all steps with next and back buttons', async ({ page }) => {
    // Step 1 -> Step 2
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 2 of');
    
    // Step 2 -> Step 3
    // Normally we'd need to complete step 2 requirements, but for basic navigation we'll just proceed
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 3 of');
    
    // Step 3 -> Step 4
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 4 of');
    
    // Step 4 -> Step 5
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 5 of');
    
    // Step 5 -> Step 6
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 6 of');
    
    // Back Step 6 -> Step 5
    await page.locator('.controls-left .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 5 of');
    
    // Back Step 5 -> Step 4
    await page.locator('.controls-left .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 4 of');
  });

  test('should navigate through sidebar', async ({ page }) => {
    // First, navigate to step 2 to enable sidebar navigation to step 1
    await page.locator('.controls-right .wizard-btn').click();
    await expect(page.locator('.progress-info')).toContainText('Step 2 of');
    
    // Click on step 1 in the sidebar
    await page.locator('.wizard-sidebar .q-item').first().click();
    await expect(page.locator('.progress-info')).toContainText('Step 1 of');
    
    // Click on step 2 in the sidebar
    await page.locator('.wizard-sidebar .q-item').nth(1).click();
    await expect(page.locator('.progress-info')).toContainText('Step 2 of');
  });

  test('should show help panel when help button is clicked', async ({ page }) => {
    // Initially help panel should not be visible
    await expect(page.locator('.wizard-help.visible')).not.toBeVisible();
    
    // Click the help button
    await page.locator('.header-actions button').nth(1).click();
    
    // Help panel should now be visible
    await expect(page.locator('.wizard-help.visible')).toBeVisible();
    
    // Close help panel
    await page.locator('.help-header button').click();
    
    // Help panel should not be visible anymore
    await expect(page.locator('.wizard-help.visible')).not.toBeVisible();
  });

  test('should show exit confirmation dialog', async ({ page }) => {
    // Click the exit button
    await page.locator('.header-actions button').nth(3).click();
    
    // Exit dialog should be visible
    await expect(page.locator('.wizard-dialog')).toBeVisible();
    await expect(page.locator('.wizard-dialog .text-h6')).toContainText('Exit Wizard');
    
    // Cancel exit
    await page.locator('.dialog-actions button').first().click();
    
    // Dialog should be closed
    await expect(page.locator('.wizard-dialog')).not.toBeVisible();
  });
});
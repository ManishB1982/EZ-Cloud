// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Theme Switching', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('/#/wizard');
    
    // Wait for the wizard container to be visible
    await page.waitForSelector('.wizard-container', { state: 'visible' });
  });

  test('should default to light theme', async ({ page }) => {
    // Check if the container doesn't have the dark-theme class initially
    const hasLightTheme = await page.locator('.wizard-container').evaluate(el => {
      return !el.classList.contains('dark-theme');
    });
    
    expect(hasLightTheme).toBe(true);
  });

  test('should switch to dark theme when toggle is clicked', async ({ page }) => {
    // Find and click the theme toggle button
    // Based on the component hierarchy, it's the first button in header-actions
    await page.locator('.header-actions button').first().click();
    
    // Check if dark-theme class was added
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
    
    // Visual verification that background color changed
    // Get the computed background color
    const bgColor = await page.locator('.wizard-container').evaluate(el => {
      return window.getComputedStyle(el).backgroundColor;
    });
    
    // Dark mode should have a dark background (checking if it's darker than light gray)
    // This might be brittle depending on how colors are implemented
    const isDarkColor = await page.locator('.wizard-container').evaluate(el => {
      const style = window.getComputedStyle(el);
      const rgb = style.backgroundColor.match(/\d+/g).map(Number);
      // Check if color components are all less than 128 (darker than mid-gray)
      return rgb[0] < 128 && rgb[1] < 128 && rgb[2] < 128;
    });
    
    expect(isDarkColor).toBe(true);
  });

  test('should switch back to light theme when toggle is clicked again', async ({ page }) => {
    // First switch to dark theme
    await page.locator('.header-actions button').first().click();
    
    // Verify we're in dark theme
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
    
    // Click toggle again to switch back to light
    await page.locator('.header-actions button').first().click();
    
    // Verify dark-theme class was removed
    const hasLightTheme = await page.locator('.wizard-container').evaluate(el => {
      return !el.classList.contains('dark-theme');
    });
    
    expect(hasLightTheme).toBe(true);
    
    // Visual verification that background color changed back
    const isDarkColor = await page.locator('.wizard-container').evaluate(el => {
      const style = window.getComputedStyle(el);
      const rgb = style.backgroundColor.match(/\d+/g).map(Number);
      // Check if color components are all less than 128 (darker than mid-gray)
      return rgb[0] < 128 && rgb[1] < 128 && rgb[2] < 128;
    });
    
    expect(isDarkColor).toBe(false);
  });

  test('should persist theme preference across navigation', async ({ page }) => {
    // Switch to dark theme
    await page.locator('.header-actions button').first().click();
    
    // Verify we're in dark theme
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
    
    // Navigate to next step
    await page.locator('.controls-right .wizard-btn').click();
    
    // Verify we're still in dark theme
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
    
    // Navigate back
    await page.locator('.controls-left .wizard-btn').click();
    
    // Verify we're still in dark theme
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
  });

  test('should apply appropriate styles in dark mode', async ({ page }) => {
    // Switch to dark theme
    await page.locator('.header-actions button').first().click();
    
    // Wait for dark theme to be applied
    await expect(page.locator('.wizard-container.dark-theme')).toBeVisible();
    
    // Check various elements for dark mode styling
    
    // Header background should be darker
    const headerBg = await page.locator('.wizard-header').evaluate(el => {
      return window.getComputedStyle(el).backgroundColor;
    });
    
    // Text color should be light
    const textColor = await page.locator('.wizard-title h1').evaluate(el => {
      const style = window.getComputedStyle(el);
      const color = style.color;
      const rgb = color.match(/\d+/g).map(Number);
      // Check if color components are all greater than 128 (lighter than mid-gray)
      return rgb[0] > 128 || rgb[1] > 128 || rgb[2] > 128;
    });
    
    expect(textColor).toBe(true);
    
    // Card backgrounds should be dark
    const cardBg = await page.locator('.wizard-card').evaluate(el => {
      const style = window.getComputedStyle(el);
      const rgb = style.backgroundColor.match(/\d+/g).map(Number);
      // Check if color components are all less than 128 (darker than mid-gray)
      return rgb[0] < 128 && rgb[1] < 128 && rgb[2] < 128;
    });
    
    expect(cardBg).toBe(true);
  });
});
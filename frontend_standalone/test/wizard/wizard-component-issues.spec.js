// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('EZ-Cloud-Fresh Wizard Component Issues', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the wizard page
    await page.goto('http://localhost:8080/#/wizard');
    
    // Wait for the page to load completely
    await page.waitForSelector('.wizard-container', { state: 'visible' });
    
    // Enter a policy name (required for navigation)
    await page.locator('input[aria-label="Policy Name *"]').fill('Test Policy');
    
    // Monitor console errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`BROWSER CONSOLE ERROR: ${msg.text()}`);
      }
    });
  });

  test('Issue: Initialization errors on wizard load', async ({ page }) => {
    // This test captures initial errors on wizard load
    const errors = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Refresh the page to see initialization errors
    await page.reload();
    await page.waitForSelector('.wizard-container', { state: 'visible' });
    
    // Check if we have the specific initialization errors
    const hasInitErrors = errors.some(error => 
      error.includes('addListener is not a function') || 
      error.includes('debouncedSave is not a function')
    );
    
    // This is an informational test to document the errors
    console.log('Initialization errors found:', errors);
  });

  test('Issue: Data persistence between wizard steps', async ({ page }) => {
    // Start building policy
    await page.locator('button:has-text("Start Building Policy")').click();
    
    // Enter JSON data in Step 2
    const testJson = '{"event": {"id": "12345","type": "security_alert","severity": "high","timestamp": "2025-08-21T12:30:45Z"}}';
    await page.locator('.monaco-editor textarea').fill(testJson);
    
    // Proceed to Step 3
    await page.locator('button:has-text("Continue to Schema Rules")').click();
    
    // Go back to Step 2
    await page.locator('button:has-text("Previous")').click();
    
    // Check if our JSON data is still there
    const editorContent = await page.locator('.monaco-editor textarea').inputValue();
    
    // This checks if data persistence is working
    expect(editorContent).toBe(testJson);
  });

  test('Issue: Field mapping functionality broken', async ({ page }) => {
    // Navigate to field mapping step
    await page.locator('button:has-text("Start Building Policy")').click();
    
    // Enter JSON data in Step 2
    const testJson = '{"event": {"id": "12345","type": "security_alert"}}';
    await page.locator('.monaco-editor textarea').fill(testJson);
    
    // Navigate to field mapping step
    await page.locator('button:has-text("Continue to Schema Rules")').click();
    await page.locator('button:has-text("Continue to Filter Rules")').click();
    await page.locator('button:has-text("Continue to Field Mapping")').click();
    
    // Capture console errors when interacting with field mapping
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Try to expand a field which triggers the recursion error
    try {
      await page.locator('text=event').first().click();
      await page.waitForTimeout(1000); // Wait to collect any errors
    } catch (e) {
      // Expect error, but we want to continue the test
      console.log('Expected error when clicking field:', e.message);
    }
    
    // Check for the specific recursion error
    const hasRecursionError = errors.some(error => error.includes('Maximum call stack size exceeded'));
    
    // This is an informational test to document the field mapping issue
    console.log('Field mapping errors:', errors);
    expect(hasRecursionError).toBeTruthy();
  });

  test('Issue: Export view missing content', async ({ page }) => {
    // Navigate to export step
    await page.locator('button:has-text("Start Building Policy")').click();
    
    // Add JSON data
    const testJson = '{"event": {"id": "12345","type": "security_alert"}}';
    await page.locator('.monaco-editor textarea').fill(testJson);
    
    // Navigate to export step
    await page.locator('button:has-text("Continue to Schema Rules")').click();
    await page.locator('button:has-text("Continue to Filter Rules")').click();
    await page.locator('button:has-text("Continue to Field Mapping")').click();
    await page.locator('button:has-text("Continue to Review")').click();
    
    // Check if Generate Policy button is disabled
    const isDisabled = await page.locator('button:has-text("Generate Policy")').isDisabled();
    expect(isDisabled).toBeTruthy();
    
    // Check if there are missing UI components in export view
    const exportContent = await page.locator('.step-container').textContent();
    
    // There should be content in the export view but it appears empty
    console.log('Export step content:', exportContent);
  });

  test('Issue: Console errors during navigation', async ({ page }) => {
    const navigationErrors = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        navigationErrors.push(msg.text());
      }
    });
    
    // Start policy creation
    await page.locator('button:has-text("Start Building Policy")').click();
    
    // Add JSON data
    const testJson = '{"event": {"id": "12345","type": "security_alert"}}';
    await page.locator('.monaco-editor textarea').fill(testJson);
    
    // Navigate through all steps
    await page.locator('button:has-text("Continue to Schema Rules")').click();
    await page.locator('button:has-text("Continue to Filter Rules")').click();
    await page.locator('button:has-text("Continue to Field Mapping")').click();
    await page.locator('button:has-text("Continue to Review")').click();
    
    // Go back to step 1
    await page.locator('button:has-text("Back")').click();
    await page.locator('button:has-text("Back")').click();
    await page.locator('button:has-text("Back")').click();
    await page.locator('button:has-text("Back")').click();
    
    // Document all navigation errors
    console.log('Navigation errors:', navigationErrors);
    
    // Verify we have the expected error types
    const hasDebouncedError = navigationErrors.some(error => error.includes('debouncedSave is not a function'));
    const hasStatusError = navigationErrors.some(error => error.includes('setting \'status\''));
    
    expect(hasDebouncedError || hasStatusError).toBeTruthy();
  });
});
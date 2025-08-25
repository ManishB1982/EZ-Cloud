// @ts-check

/**
 * Helper functions for wizard tests
 */

/**
 * Navigate to a specific step in the wizard
 * @param {import('@playwright/test').Page} page - Playwright page
 * @param {number} stepNumber - The step number to navigate to (1-6)
 */
async function navigateToStep(page, stepNumber) {
  // First navigate to wizard if needed
  const currentUrl = page.url();
  if (!currentUrl.includes('#/wizard')) {
    await page.goto('/#/wizard');
    await page.waitForSelector('.wizard-container', { state: 'visible' });
  }
  
  // Get current step
  const currentStepText = await page.locator('.progress-info').textContent();
  const currentStep = parseInt(currentStepText.match(/Step (\d+)/)[1]);
  
  // Navigate to requested step
  if (currentStep < stepNumber) {
    // Need to move forward
    for (let i = currentStep; i < stepNumber; i++) {
      await page.locator('.controls-right .wizard-btn').click();
      await page.waitForTimeout(500); // Wait for transition
    }
  } else if (currentStep > stepNumber) {
    // Try using sidebar navigation if possible
    try {
      await page.locator('.wizard-sidebar .q-item').nth(stepNumber - 1).click();
      await page.waitForTimeout(500);
    } catch (e) {
      // Fallback to using back button
      for (let i = currentStep; i > stepNumber; i--) {
        await page.locator('.controls-left .wizard-btn').click();
        await page.waitForTimeout(500);
      }
    }
  }
  
  // Verify we reached the correct step
  await page.waitForFunction(
    (targetStep) => {
      const text = document.querySelector('.progress-info').textContent;
      return text.includes(`Step ${targetStep} of`);
    },
    stepNumber
  );
}

/**
 * Fill wizard step 2 data (Project details)
 * @param {import('@playwright/test').Page} page - Playwright page
 * @param {Object} data - Project data
 * @param {string} data.name - Project name
 * @param {string} data.description - Project description
 */
async function fillProjectDetails(page, { name, description }) {
  await navigateToStep(page, 2);
  
  if (name) {
    await page.locator('input[placeholder="Project Name"]').fill(name);
  }
  
  if (description) {
    await page.locator('textarea[placeholder="Project Description"]').fill(description);
  }
}

/**
 * Add a filter condition in step 4
 * @param {import('@playwright/test').Page} page - Playwright page
 * @param {Object} condition - Filter condition
 * @param {string} condition.field - Field name
 * @param {string} condition.operator - Operator (==, !=, etc)
 * @param {string} condition.value - Value
 */
async function addFilterCondition(page, { field, operator, value }) {
  await navigateToStep(page, 4);
  
  // Click add condition button
  await page.locator('button:has-text("Add Condition")').click();
  
  // Get the newest filter row
  const filterRow = page.locator('.filter-row').last();
  
  // Set field
  await filterRow.locator('select').first().selectOption(field);
  
  // Set operator
  await filterRow.locator('select').nth(1).selectOption(operator);
  
  // Set value
  await filterRow.locator('input[type="text"]').fill(value);
}

/**
 * Add a field mapping in step 5
 * @param {import('@playwright/test').Page} page - Playwright page
 * @param {Object} mapping - Field mapping
 * @param {string} mapping.sourcePath - Source path
 * @param {string} mapping.targetField - Target field
 * @param {string} mapping.transformType - Transform type
 */
async function addFieldMapping(page, { sourcePath, targetField, transformType }) {
  await navigateToStep(page, 5);
  
  // Click add mapping button
  await page.locator('button:has-text("Add Mapping")').click();
  
  // Wait for mapping dialog
  await page.waitForSelector('.mapping-dialog');
  
  // Set source field
  await page.locator('.mapping-dialog select').first().selectOption(sourcePath);
  
  // Set target field
  await page.locator('.mapping-dialog select').nth(1).selectOption(targetField);
  
  // Set transform type
  await page.locator('.mapping-dialog select').nth(2).selectOption(transformType);
  
  // Save mapping
  await page.locator('.mapping-dialog button:has-text("Save")').click();
  
  // Wait for dialog to close
  await page.waitForSelector('.mapping-dialog', { state: 'detached' });
}

/**
 * Toggle theme between light and dark mode
 * @param {import('@playwright/test').Page} page - Playwright page
 * @param {('dark'|'light')} targetTheme - Target theme
 */
async function switchTheme(page, targetTheme) {
  // Get current theme
  const isDarkTheme = await page.locator('.wizard-container').evaluate(el => {
    return el.classList.contains('dark-theme');
  });
  
  // Only toggle if needed
  if ((targetTheme === 'dark' && !isDarkTheme) || 
      (targetTheme === 'light' && isDarkTheme)) {
    // Click theme toggle button
    await page.locator('.header-actions button').first().click();
    
    // Wait for theme to change
    if (targetTheme === 'dark') {
      await page.waitForSelector('.wizard-container.dark-theme');
    } else {
      await page.waitForFunction(() => {
        return !document.querySelector('.wizard-container').classList.contains('dark-theme');
      });
    }
  }
}

/**
 * Save wizard state manually
 * @param {import('@playwright/test').Page} page - Playwright page
 */
async function saveWizardState(page) {
  // Click save button (third button in header actions)
  await page.locator('.header-actions button').nth(2).click();
  
  // Wait for success notification
  await page.waitForSelector('text=Wizard progress saved');
}

module.exports = {
  navigateToStep,
  fillProjectDetails,
  addFilterCondition,
  addFieldMapping,
  switchTheme,
  saveWizardState
};
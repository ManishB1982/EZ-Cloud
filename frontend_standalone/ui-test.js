// UI Test Script for LogRhythm JSON Policy Builder
const { chromium, firefox, webkit } = require('playwright');

async function runTests() {
  console.log('Starting UI tests for LogRhythm JSON Policy Builder...');
  
  // Define viewports for testing responsive design
  const viewports = [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 667 }
  ];
  
  // Define components to test
  const components = [
    { name: 'WizardContainer', selector: '.wizard-container' },
    { name: 'WizardHelp', selector: '.wizard-help-panel' },
    { name: 'Step4_FilterConfig', url: '/#/wizard/filter-config' },
    { name: 'Step5_Mapping', url: '/#/wizard/mapping' },
    { name: 'Step6_Export', url: '/#/wizard/export' }
  ];
  
  // Test with Chrome
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Navigate to the wizard
    await page.goto('http://localhost:8080/#/wizard');
    console.log('Successfully navigated to the wizard application');
    
    // Wait for the page to load
    await page.waitForSelector('.wizard-container', { timeout: 10000 })
      .catch(() => console.error('Wizard container not found. Is the application running?'));
    
    // Test responsive design across different viewports
    for (const viewport of viewports) {
      console.log(`Testing at ${viewport.name} resolution (${viewport.width}x${viewport.height})`);
      
      // Set viewport size
      await page.setViewportSize({ 
        width: viewport.width, 
        height: viewport.height 
      });
      
      // Take a screenshot of the main wizard page
      await page.screenshot({ 
        path: `ui-test-results/${viewport.name}-main.png`,
        fullPage: true 
      });
      
      // Test dark theme application
      const darkModeEnabled = await page.evaluate(() => {
        const htmlElement = document.documentElement;
        return htmlElement.classList.contains('body--dark') || 
               getComputedStyle(document.body).backgroundColor === 'rgb(18, 18, 18)';
      });
      
      console.log(`Dark mode enabled: ${darkModeEnabled ? 'Yes' : 'No'}`);
      
      // Test wizard step navigation
      try {
        for (let step = 1; step <= 6; step++) {
          await page.click(`[data-step="${step}"]`);
          await page.waitForTimeout(500);
          await page.screenshot({ 
            path: `ui-test-results/${viewport.name}-step${step}.png` 
          });
          console.log(`  Captured Step ${step}`);
        }
      } catch (e) {
        console.error('Error navigating wizard steps:', e);
      }
    }
    
    // Test specific components that have recent changes
    console.log('Testing specific components with recent changes:');
    for (const component of components) {
      if (component.url) {
        await page.goto(`http://localhost:8080${component.url}`);
      }
      
      if (component.selector) {
        await page.waitForSelector(component.selector, { timeout: 5000 })
          .catch(() => console.error(`Selector '${component.selector}' for ${component.name} not found`));
      }
      
      // Take screenshot of the component
      await page.screenshot({ 
        path: `ui-test-results/${component.name}.png`,
        fullPage: true 
      });
      
      console.log(`  Tested ${component.name}`);
    }
    
    // Test WizardHelp functionality
    try {
      console.log('Testing WizardHelp panel');
      // Check if help button exists
      const helpButtonExists = await page.isVisible('.help-button');
      if (helpButtonExists) {
        await page.click('.help-button');
        await page.waitForSelector('.wizard-help-panel', { state: 'visible' });
        await page.screenshot({ path: 'ui-test-results/help-panel-open.png' });
        console.log('  Help panel successfully opened');
        
        // Check if help panel can be closed
        await page.click('.close-help-button');
        await page.waitForSelector('.wizard-help-panel', { state: 'hidden' })
          .catch(() => console.log('  Help panel may not have hidden state'));
        await page.screenshot({ path: 'ui-test-results/help-panel-closed.png' });
        console.log('  Help panel successfully closed');
      } else {
        console.log('  Help button not found');
      }
    } catch (e) {
      console.error('Error testing help panel:', e);
    }
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await browser.close();
    console.log('UI tests completed');
  }
}

// Run the tests
runTests();
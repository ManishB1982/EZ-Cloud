// UI Test Script for LogRhythm JSON Policy Builder using Puppeteer
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Create directory for screenshots if it doesn't exist
const outputDir = path.join(__dirname, 'ui-test-results');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function runTests() {
  console.log('Starting UI tests for LogRhythm JSON Policy Builder...');
  
  // Define viewports for testing responsive design
  const viewports = [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 667 }
  ];
  
  // Define wizard steps to test
  const wizardSteps = [
    { name: 'Introduction', path: '#/wizard' },
    { name: 'DataUpload', path: '#/wizard/data-upload' },
    { name: 'SchemaConfig', path: '#/wizard/schema-config' },
    { name: 'FilterConfig', path: '#/wizard/filter-config' },
    { name: 'Mapping', path: '#/wizard/mapping' },
    { name: 'Export', path: '#/wizard/export' }
  ];
  
  // Launch browser
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    // Create a report object to store our findings
    const report = {
      timestamp: new Date().toISOString(),
      viewportTests: [],
      componentTests: [],
      accessibilityIssues: [],
      themeConsistencyIssues: [],
      visualFeedbackIssues: [],
      usabilityIssues: []
    };
    
    // Test on different viewports
    for (const viewport of viewports) {
      const viewportReport = {
        viewport: viewport.name,
        size: `${viewport.width}x${viewport.height}`,
        screenshots: [],
        issues: []
      };
      
      console.log(`\nTesting on ${viewport.name} (${viewport.width}x${viewport.height})`);
      
      // Create a new page for each viewport test
      const page = await browser.newPage();
      await page.setViewport({ width: viewport.width, height: viewport.height });
      
      // Navigate through all wizard steps
      for (const step of wizardSteps) {
        try {
          const url = `http://localhost:8080/${step.path}`;
          console.log(`  Navigating to ${step.name} step: ${url}`);
          
          // Navigate to the step
          await page.goto(url, { waitUntil: 'networkidle2', timeout: 10000 });
          
          // Wait for the wizard container to be visible
          await page.waitForSelector('.wizard-container', { timeout: 5000 })
            .catch(() => {
              const issue = `Wizard container not found on ${step.name} step`;
              console.error(`  ERROR: ${issue}`);
              viewportReport.issues.push(issue);
            });
          
          // Take screenshot
          const screenshotPath = path.join(outputDir, `${viewport.name}-${step.name}.png`);
          await page.screenshot({ path: screenshotPath, fullPage: true });
          console.log(`  Screenshot saved: ${screenshotPath}`);
          viewportReport.screenshots.push(`${viewport.name}-${step.name}.png`);
          
          // Check dark theme
          const darkModeEnabled = await page.evaluate(() => {
            const htmlEl = document.documentElement;
            const bodyEl = document.body;
            return (
              htmlEl.classList.contains('body--dark') || 
              bodyEl.classList.contains('body--dark') ||
              getComputedStyle(bodyEl).backgroundColor === 'rgb(18, 18, 18)' ||
              getComputedStyle(bodyEl).backgroundColor === 'rgb(30, 30, 30)'
            );
          });
          
          if (!darkModeEnabled) {
            const issue = `Dark theme not properly applied on ${step.name} step`;
            console.error(`  WARNING: ${issue}`);
            report.themeConsistencyIssues.push({
              viewport: viewport.name,
              step: step.name,
              issue: issue
            });
          }
          
          // Test help panel functionality if on first step
          if (step.name === 'Introduction') {
            await testHelpPanel(page, viewport, report);
          }
          
          // Test component-specific features
          if (step.name === 'FilterConfig') {
            await testFilterConfig(page, viewport, report);
          } else if (step.name === 'Mapping') {
            await testMapping(page, viewport, report);
          } else if (step.name === 'Export') {
            await testExport(page, viewport, report);
          }
          
          // Check for visual issues
          const visualIssues = await checkForVisualIssues(page, step.name);
          viewportReport.issues.push(...visualIssues);
          
        } catch (error) {
          console.error(`  ERROR testing ${step.name} on ${viewport.name}:`, error.message);
          viewportReport.issues.push(`Error on ${step.name}: ${error.message}`);
        }
      }
      
      report.viewportTests.push(viewportReport);
      await page.close();
    }
    
    // Save report
    fs.writeFileSync(
      path.join(outputDir, 'ui-test-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\nTest Summary:');
    console.log(`- Theme consistency issues: ${report.themeConsistencyIssues.length}`);
    console.log(`- Visual feedback issues: ${report.visualFeedbackIssues.length}`);
    console.log(`- Accessibility issues: ${report.accessibilityIssues.length}`);
    console.log(`- Usability issues: ${report.usabilityIssues.length}`);
    console.log(`\nDetailed report saved to: ${path.join(outputDir, 'ui-test-report.json')}`);
    
  } catch (error) {
    console.error('Test failed with error:', error);
  } finally {
    await browser.close();
    console.log('\nUI tests completed');
  }
}

// Test the WizardHelp component
async function testHelpPanel(page, viewport, report) {
  console.log('  Testing help panel functionality');
  try {
    // Check if help button exists
    const helpButtonSelector = '.help-button, .q-btn.help-button, button:has-text("Help"), [aria-label="Help"]';
    const helpButtonExists = await page.evaluate((selector) => {
      return !!document.querySelector(selector);
    }, helpButtonSelector);
    
    if (!helpButtonExists) {
      const issue = 'Help button not found';
      console.error(`  ERROR: ${issue}`);
      report.usabilityIssues.push({
        viewport: viewport.name,
        component: 'WizardHelp',
        issue: issue
      });
      return;
    }
    
    // Click the help button
    await page.click(helpButtonSelector);
    console.log('  Clicked help button');
    
    // Wait for help panel to appear
    await page.waitForSelector('.wizard-help-panel, .help-panel', { timeout: 5000 })
      .then(() => console.log('  Help panel opened successfully'))
      .catch(() => {
        const issue = 'Help panel did not open after clicking help button';
        console.error(`  ERROR: ${issue}`);
        report.usabilityIssues.push({
          viewport: viewport.name,
          component: 'WizardHelp',
          issue: issue
        });
      });
    
    // Take screenshot of open help panel
    const helpPanelScreenshotPath = path.join(
      path.dirname(page.screenshot({ path: '' })), 
      `${viewport.name}-HelpPanel-Open.png`
    );
    await page.screenshot({ path: helpPanelScreenshotPath });
    
    // Test closing the help panel
    const closeButtonSelector = '.close-help-button, .close-button, button:has-text("Close"), [aria-label="Close"]';
    await page.click(closeButtonSelector)
      .then(() => console.log('  Clicked close button on help panel'))
      .catch(() => {
        const issue = 'Close button not found on help panel';
        console.error(`  ERROR: ${issue}`);
        report.usabilityIssues.push({
          viewport: viewport.name,
          component: 'WizardHelp',
          issue: issue
        });
      });
    
  } catch (error) {
    console.error('  Error testing help panel:', error.message);
    report.usabilityIssues.push({
      viewport: viewport.name,
      component: 'WizardHelp',
      issue: `Error: ${error.message}`
    });
  }
}

// Test FilterConfig functionality
async function testFilterConfig(page, viewport, report) {
  console.log('  Testing FilterConfig component');
  try {
    // Check for filter rule builder
    await page.waitForSelector('.filter-rule-builder, .rule-builder', { timeout: 5000 })
      .then(() => console.log('  FilterRuleBuilder component found'))
      .catch(() => {
        const issue = 'FilterRuleBuilder component not found';
        console.error(`  ERROR: ${issue}`);
        report.usabilityIssues.push({
          viewport: viewport.name,
          component: 'FilterConfig',
          issue: issue
        });
      });
      
    // Take a screenshot
    const filterConfigScreenshotPath = path.join(
      path.dirname(page.screenshot({ path: '' })), 
      `${viewport.name}-FilterConfig-Component.png`
    );
    await page.screenshot({ path: filterConfigScreenshotPath });
    
  } catch (error) {
    console.error('  Error testing FilterConfig component:', error.message);
    report.usabilityIssues.push({
      viewport: viewport.name,
      component: 'FilterConfig',
      issue: `Error: ${error.message}`
    });
  }
}

// Test Mapping functionality
async function testMapping(page, viewport, report) {
  console.log('  Testing Mapping component');
  try {
    // Check for SchemaFieldMapper
    await page.waitForSelector('.schema-field-mapper, .mapping-container', { timeout: 5000 })
      .then(() => console.log('  SchemaFieldMapper component found'))
      .catch(() => {
        const issue = 'SchemaFieldMapper component not found';
        console.error(`  ERROR: ${issue}`);
        report.usabilityIssues.push({
          viewport: viewport.name,
          component: 'Mapping',
          issue: issue
        });
      });
      
    // Take a screenshot
    const mappingScreenshotPath = path.join(
      path.dirname(page.screenshot({ path: '' })), 
      `${viewport.name}-Mapping-Component.png`
    );
    await page.screenshot({ path: mappingScreenshotPath });
    
  } catch (error) {
    console.error('  Error testing Mapping component:', error.message);
    report.usabilityIssues.push({
      viewport: viewport.name,
      component: 'Mapping',
      issue: `Error: ${error.message}`
    });
  }
}

// Test Export functionality
async function testExport(page, viewport, report) {
  console.log('  Testing Export component');
  try {
    // Check for export options
    await page.waitForSelector('.export-container, .export-options', { timeout: 5000 })
      .then(() => console.log('  Export component found'))
      .catch(() => {
        const issue = 'Export component or options not found';
        console.error(`  ERROR: ${issue}`);
        report.usabilityIssues.push({
          viewport: viewport.name,
          component: 'Export',
          issue: issue
        });
      });
      
    // Take a screenshot
    const exportScreenshotPath = path.join(
      path.dirname(page.screenshot({ path: '' })), 
      `${viewport.name}-Export-Component.png`
    );
    await page.screenshot({ path: exportScreenshotPath });
    
  } catch (error) {
    console.error('  Error testing Export component:', error.message);
    report.usabilityIssues.push({
      viewport: viewport.name,
      component: 'Export',
      issue: `Error: ${error.message}`
    });
  }
}

// Check for common visual issues
async function checkForVisualIssues(page, stepName) {
  const issues = [];
  
  // Check for overflowing content
  const hasOverflow = await page.evaluate(() => {
    const body = document.body;
    return window.innerWidth < body.scrollWidth;
  });
  
  if (hasOverflow) {
    issues.push(`Horizontal overflow detected on ${stepName} step`);
  }
  
  // Check for cut-off content
  const cutOffElements = await page.evaluate(() => {
    const elements = Array.from(document.querySelectorAll('p, h1, h2, h3, h4, h5, button, .q-card'));
    return elements.filter(el => {
      const rect = el.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(el);
      const hasOverflow = 
        computedStyle.overflow === 'hidden' &&
        ((el.scrollWidth > el.clientWidth) || (el.scrollHeight > el.clientHeight));
      const isPartiallyOffscreen = 
        rect.right > window.innerWidth || rect.bottom > window.innerHeight;
      return hasOverflow || isPartiallyOffscreen;
    }).map(el => ({
      tagName: el.tagName,
      className: el.className,
      text: el.innerText.substring(0, 20) + (el.innerText.length > 20 ? '...' : '')
    }));
  });
  
  if (cutOffElements.length > 0) {
    issues.push(`${cutOffElements.length} elements with potentially cut-off content on ${stepName} step`);
  }
  
  return issues;
}

// Run the tests
runTests();
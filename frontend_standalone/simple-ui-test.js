// Simple UI Test Script for LogRhythm JSON Policy Builder
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Create directory for screenshots if it doesn't exist
const outputDir = path.join(__dirname, 'ui-test-results');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function captureScreenshots() {
  console.log('Starting UI screenshot capture for LogRhythm JSON Policy Builder...');
  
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
    // Store test results
    const results = {
      timestamp: new Date().toISOString(),
      screenshots: [],
      issues: []
    };
    
    // Test each viewport
    for (const viewport of viewports) {
      console.log(`\nTesting on ${viewport.name} (${viewport.width}x${viewport.height})`);
      
      // Create a new page for each viewport
      const page = await browser.newPage();
      await page.setViewport({ width: viewport.width, height: viewport.height });
      
      // Navigate through all wizard steps
      for (const step of wizardSteps) {
        try {
          console.log(`  Capturing ${step.name} step...`);
          
          // Navigate to the step
          await page.goto(`http://localhost:8080/${step.path}`, { 
            waitUntil: 'networkidle0', 
            timeout: 30000 
          });
          
          // Take a screenshot
          const screenshotFile = `${viewport.name}-${step.name}.png`;
          const screenshotPath = path.join(outputDir, screenshotFile);
          await page.screenshot({ path: screenshotPath, fullPage: true });
          console.log(`  Screenshot saved: ${screenshotPath}`);
          
          results.screenshots.push({
            viewport: viewport.name,
            step: step.name,
            file: screenshotFile
          });
          
          // Check if dark theme is applied
          const darkThemeApplied = await page.evaluate(() => {
            return document.documentElement.classList.contains('body--dark') || 
                   document.body.classList.contains('body--dark');
          });
          
          if (!darkThemeApplied) {
            const issue = `Dark theme not properly applied on ${step.name} step (${viewport.name})`;
            results.issues.push(issue);
            console.warn(`  WARNING: ${issue}`);
          }
          
          // Check for horizontal overflow (a common responsive design issue)
          const hasHorizontalOverflow = await page.evaluate(() => {
            return document.body.scrollWidth > window.innerWidth;
          });
          
          if (hasHorizontalOverflow) {
            const issue = `Horizontal overflow detected on ${step.name} step (${viewport.name})`;
            results.issues.push(issue);
            console.warn(`  WARNING: ${issue}`);
          }
          
        } catch (error) {
          console.error(`  ERROR on ${step.name} step (${viewport.name}):`, error.message);
          results.issues.push(`Error on ${step.name} step (${viewport.name}): ${error.message}`);
        }
      }
      
      await page.close();
    }
    
    // Save test results
    fs.writeFileSync(
      path.join(outputDir, 'ui-test-results.json'),
      JSON.stringify(results, null, 2)
    );
    
    // Print summary
    console.log('\nTest Summary:');
    console.log(`- Screenshots captured: ${results.screenshots.length}`);
    console.log(`- Issues found: ${results.issues.length}`);
    
    if (results.issues.length > 0) {
      console.log('\nIssues found:');
      results.issues.forEach((issue, i) => {
        console.log(`${i+1}. ${issue}`);
      });
    }
    
    console.log(`\nResults saved to: ${path.join(outputDir, 'ui-test-results.json')}`);
    
  } catch (error) {
    console.error('Test failed with error:', error);
  } finally {
    await browser.close();
    console.log('\nScreenshot capture completed');
  }
}

// Run the tests
captureScreenshots();